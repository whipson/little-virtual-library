/* Snap left and Snap right: where a book stands on its shelf (a position, never a style). */
import {test, expect, library, stored, book, shelf, arrange, drag, point} from './helpers.js';

const row = (page, c, r) => shelf(page, c, r).locator('.book').evaluateAll(els => els.map(e => e.dataset.id));
const rights = async page => (await stored(page)).cases.map(c => c.right);
/* the gap between a shelf's last book and the right end of its books */
const roomAtRight = async (page, c, r) => {
  const ids = await row(page, c, r);
  const end = (await shelf(page, c, r).locator('.books').boundingBox());
  const last = await book(page, ids[ids.length - 1]).boundingBox();
  return end.x + end.width - (last.x + last.width);
};
const open = (page, id) => book(page, id).click();
const panelButton = (page, act) => page.locator(`#detail [data-act="${act}"]`);

test('a book slides right without passing any book, carrying the books after it, and back; one Undo step each', async ({page}) => {
  await library(page);
  const first = await row(page, 0, 0);
  const n = first.length;
  const id = first[n - 3];
  const before = await book(page, first[n - 4]).boundingBox();
  const wasX = (await book(page, id).boundingBox()).x;
  expect(await roomAtRight(page, 0, 0)).toBeGreaterThan(20);
  await open(page, id);
  await expect(panelButton(page, 'snapl')).toBeDisabled();
  await panelButton(page, 'snapr').click();
  /* the order is untouched; the book and the two after it now stand at the right end */
  expect(await row(page, 0, 0)).toEqual(first);
  expect((await rights(page))[0][0]).toBe(3);
  expect(await roomAtRight(page, 0, 0)).toBeLessThan(2);
  expect((await book(page, id).boundingBox()).x).toBeGreaterThan(wasX + 20);
  expect((await book(page, first[n - 4]).boundingBox()).x).toBeCloseTo(before.x, 0);
  await expect(panelButton(page, 'snapr')).toBeDisabled();
  await expect(panelButton(page, 'snapl')).toBeEnabled();
  /* snapping the first of them left sends back only that book */
  await panelButton(page, 'snapl').click();
  expect(await row(page, 0, 0)).toEqual(first);
  expect((await rights(page))[0][0]).toBe(2);
  expect((await book(page, id).boundingBox()).x).toBeCloseTo(wasX, 0);
  await page.locator('#undo').click();
  expect((await rights(page))[0][0]).toBe(3);
  await page.locator('#undo').click();
  expect((await rights(page))[0][0]).toBe(0);
  expect(await roomAtRight(page, 0, 0)).toBeGreaterThan(20);
  await expect(page.locator('#undo')).toBeDisabled();
});

test('the last book alone snaps to the end of the shelf', async ({page}) => {
  await library(page);
  const first = await row(page, 0, 0);
  const last = first[first.length - 1];
  await open(page, last);
  await panelButton(page, 'snapr').click();
  expect((await rights(page))[0][0]).toBe(1);
  expect(await row(page, 0, 0)).toEqual(first);
  expect(await roomAtRight(page, 0, 0)).toBeLessThan(2);
});

test('selected books snap by the earliest (right) or latest (left) of them, without reordering', async ({page}) => {
  await library(page);
  const first = await row(page, 0, 0);
  const n = first.length;
  const picked = [first[n - 4], first[n - 2]];
  for (const id of picked) await book(page, id).click({modifiers: ['ControlOrMeta']});
  await page.locator('#snaprbtn').click();
  await expect(page.locator('#msg')).toContainText('4 books snapped right');
  expect(await row(page, 0, 0)).toEqual(first);
  expect((await rights(page))[0][0]).toBe(4);
  expect(await roomAtRight(page, 0, 0)).toBeLessThan(2);
  /* the selection is kept, and snapping right again changes nothing */
  await expect(page.locator('.book.selected')).toHaveCount(2);
  await page.locator('#snaprbtn').click();
  await expect(page.locator('#msg')).toContainText('Nothing to snap right');
  await page.locator('#snaplbtn').click();
  await expect(page.locator('#msg')).toContainText('3 books snapped left');
  expect((await rights(page))[0][0]).toBe(1);
  expect(await row(page, 0, 0)).toEqual(first);
  await page.locator('#undo').click();
  expect((await rights(page))[0][0]).toBe(4);
});

test('snapping is a position: no design is stored, and the style panels carry no snap controls', async ({page}) => {
  await library(page);
  const first = await row(page, 0, 0);
  await open(page, first[0]);
  await panelButton(page, 'snapr').click();
  expect((await stored(page)).designs).toEqual({});
  await expect(page.locator('#detail .design [data-act^="snap"]')).toHaveCount(0);
  await book(page, first[1]).click({modifiers: ['ControlOrMeta']});
  await book(page, first[2]).click({modifiers: ['ControlOrMeta']});
  await page.locator('#stylebtn').click();
  await expect(page.locator('#restyle')).not.toContainText('Snap');
  /* copying a style does not carry the position */
  await expect(page.locator('#restyle [data-act="paste"]')).toBeVisible();
});

test('books on either side of the gap do not swap places with Left and Right', async ({page}) => {
  await library(page);
  const first = await row(page, 0, 0);
  await open(page, first[first.length - 2]);
  await panelButton(page, 'snapr').click();
  await expect(panelButton(page, 'left')).toBeDisabled();
  await expect(panelButton(page, 'right')).toBeEnabled();
  /* the last book standing at the left */
  await open(page, first[first.length - 3]);
  await expect(panelButton(page, 'right')).toBeDisabled();
  await expect(panelButton(page, 'left')).toBeEnabled();
});

test('a book moved to another shelf with Shelf down stays snapped right', async ({page}) => {
  await library(page);
  const first = await row(page, 0, 0);
  const below = await row(page, 0, 1);
  const last = first[first.length - 1];
  await open(page, last);
  await panelButton(page, 'snapr').click();
  await panelButton(page, 'down').click();
  expect(await row(page, 0, 1)).toEqual([...below, last]);
  expect(await rights(page).then(r => r[0].slice(0, 2))).toEqual([0, 1]);
  expect(await roomAtRight(page, 0, 1)).toBeLessThan(2);
});

test('dropping among the snapped books joins them; dropping with the others does not', async ({page}) => {
  await library(page);
  const first = await row(page, 0, 0);
  const below = await row(page, 0, 1);
  await open(page, first[first.length - 2]);
  await panelButton(page, 'snapr').click();
  const snapped = first.slice(-2);
  /* onto the right half of the last snapped book: stands among them */
  await drag(page, book(page, below[0]), await point(book(page, snapped[1]), .75, .5));
  expect(await rights(page).then(r => r[0][0])).toBe(3);
  expect((await row(page, 0, 0)).slice(-3)).toContain(below[0]);
  expect(await roomAtRight(page, 0, 0)).toBeLessThan(2);
  /* onto the first book of the shelf: stands with the left-hand books */
  await drag(page, book(page, below[1]), await point(book(page, first[2]), .25, .5));
  expect(await rights(page).then(r => r[0][0])).toBe(3);
  expect((await row(page, 0, 0)).slice(0, 3)).toContain(below[1]);
});

test('Arrange starts again from the left', async ({page}) => {
  await library(page);
  const first = await row(page, 0, 0);
  await open(page, first[first.length - 1]);
  await panelButton(page, 'snapr').click();
  expect((await rights(page))[0][0]).toBe(1);
  await arrange(page, 'title');
  await expect(page.locator('#msg')).toHaveText('Arranged.');
  expect((await rights(page)).flat().every(n => n === 0)).toBe(true);
  await expect(page.locator('#wall .book.edge')).toHaveCount(0);
});

test('saved libraries: an old one loads at the left, a snapped one keeps its books, bad counts are ignored', async ({page}) => {
  await library(page);
  const first = await row(page, 0, 0);
  const layout = await stored(page);
  expect(layout.cases[0].right).toEqual([0, 0, 0]);
  const reopen = async right => {
    await page.evaluate(([l, r]) => {
      const d = JSON.parse(localStorage.getItem('virtual-library-v3'));
      if (r === undefined) delete d.cases[0].right; else d.cases[0].right = r;
      localStorage.setItem('virtual-library-v3', JSON.stringify(d));
    }, [layout, right]);
    await page.reload();
    await expect(page.locator('#addbook')).toBeVisible();
  };
  await reopen(undefined);
  await expect(page.locator('#wall .book.edge')).toHaveCount(0);
  expect(await row(page, 0, 0)).toEqual(first);
  await reopen([2, 0, 0]);
  await expect(shelf(page, 0, 0).locator('.book.edge')).toHaveCount(1);
  expect(await book(page, first[first.length - 2]).evaluate(e => e.classList.contains('edge'))).toBe(true);
  expect(await roomAtRight(page, 0, 0)).toBeLessThan(2);
  for (const bad of [['x', -1, null], [0.5, 1e9, {}], 'nope']) {
    await reopen(bad);
    expect(await row(page, 0, 0)).toEqual(first);
    await expect(page.locator('#wall .book.edge')).toHaveCount(bad[1] === 1e9 ? 1 : 0);
  }
});
