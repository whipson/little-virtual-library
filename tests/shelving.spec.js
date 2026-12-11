/* Moving things: drag and drop, multi-select, arranging, bookcase settings, placards and undo. */
import {test, expect, open, library, stored, book, shelf, slot, menu, arrange, drag, point, KEYS} from './helpers.js';
import {csv, records, idOf} from './fixtures.js';

const rows = records();
const row = async (page, c, r) => (await stored(page)).cases[c].shelves[r];
const cart = async page => (await stored(page)).cart;
const undo = page => page.locator('#undo').click();

/* a small library leaves room on the first bookcase for books to move into */
const small = rows.slice(0, 12);

async function setup(page) {
  await library(page, small);
  const first = await row(page, 0, 0);
  expect(first.length).toBeGreaterThan(3);
  return first;
}

test('drag within a shelf, then undo', async ({page}) => {
  const first = await setup(page);
  /* the drop position counts the widths of the other books from the left edge, ignoring the gap */
  const widths = [];
  for (const id of first.slice(1, 3)) widths.push((await book(page, id).boundingBox()).width);
  const left = (await shelf(page, 0, 0).locator('.books').boundingBox()).x;
  const to = {x: left + widths[0] + widths[1], y: (await point(book(page, first[0]))).y};
  await drag(page, book(page, first[0]), to);
  expect(await row(page, 0, 0)).toEqual([first[1], first[2], first[0], ...first.slice(3)]);
  await undo(page);
  expect(await row(page, 0, 0)).toEqual(first);
  await expect(page.locator('#undo')).toBeDisabled();
});

test('drag to another shelf', async ({page}) => {
  const first = await setup(page);
  await drag(page, book(page, first[0]), await point(shelf(page, 0, 2), .9));
  expect(await row(page, 0, 0)).toEqual(first.slice(1));
  expect((await row(page, 0, 2)).at(-1)).toBe(first[0]);
  await expect(page.locator('.gap, .ghost')).toHaveCount(0);
});

test('a full shelf refuses a book', async ({page}) => {
  /* 1000-page books are 63 units wide: six fill a narrow shelf and a seventh cannot fit */
  const fat = rows.slice(0, 8).map(r => [...r.slice(0, 4), '1000', ...r.slice(5)]);
  const ids = fat.map(idOf);
  const shelves = [ids.slice(0, 6), ids.slice(6), []];
  await open(page, {[KEYS.csv]: csv(fat), [KEYS.layout]: {cases: [{width: 400, shelves}], cart: []}});
  await drag(page, book(page, ids[6]), await point(shelf(page, 0, 0)));
  expect((await stored(page)).cases[0].shelves).toEqual(shelves);
  await expect(page.locator('#msg')).toHaveText('That book does not fit on that shelf.');
  await expect(page.locator('#undo')).toBeDisabled();
});

test('drag away from the shelves to unshelve, then back', async ({page}) => {
  const first = await setup(page);
  await drag(page, book(page, first[1]), await point(page.locator('#cartbar')));
  expect(await cart(page)).toEqual([first[1]]);
  await expect(page.locator('#msg')).toHaveText('Book unshelved. Undo brings it back.');
  await drag(page, book(page, first[1]), await point(shelf(page, 0, 1), .95));
  expect(await cart(page)).toEqual([]);
  expect((await row(page, 0, 1)).at(-1)).toBe(first[1]);
});

test('Escape cancels a drag', async ({page}) => {
  const first = await setup(page);
  await drag(page, book(page, first[0]), await point(shelf(page, 0, 2)), {release: false});
  await page.keyboard.press('Escape');
  await page.mouse.up();
  expect(await row(page, 0, 0)).toEqual(first);
  await expect(page.locator('.gap, .ghost')).toHaveCount(0);
});

test('Shift+click picks a range and it moves together in order', async ({page}) => {
  const first = await setup(page);
  await book(page, first[0]).click({modifiers: ['Control']});
  await book(page, first[2]).click({modifiers: ['Shift']});
  await expect(page.locator('.book.selected')).toHaveCount(3);
  await expect(page.locator('#msg')).toHaveText('3 books selected. Drag one to move them; Esc clears.');
  await drag(page, book(page, first[1]), await point(shelf(page, 0, 2), .95));
  expect((await row(page, 0, 2)).slice(-3)).toEqual(first.slice(0, 3));
  await page.keyboard.press('Escape');
  await expect(page.locator('.book.selected')).toHaveCount(0);
});

test('Ctrl+click adds and removes single books', async ({page}) => {
  const first = await setup(page);
  for (const id of [first[0], first[2], first[3]]) await book(page, id).click({modifiers: ['Control']});
  await expect(page.locator('.book.selected')).toHaveCount(3);
  await book(page, first[2]).click({modifiers: ['Control']});
  await expect(page.locator('.book.selected')).toHaveCount(2);
});

test('the buttons in book details move the book', async ({page}) => {
  const first = await setup(page);
  await book(page, first[0]).click();
  await page.locator('#detail [data-act="right"]').click();
  expect((await row(page, 0, 0)).slice(0, 2)).toEqual([first[1], first[0]]);
  await page.locator('#detail [data-act="left"]').click();
  await page.locator('#detail [data-act="down"]').click();
  expect((await row(page, 0, 1)).at(-1)).toBe(first[0]);
  await undo(page);
  expect(await row(page, 0, 0)).toEqual(first);
});

test('format, height and design choices are saved and shown', async ({page}) => {
  const [id] = await setup(page);
  await book(page, id).click();
  await page.locator('#detail [data-act="hard"]').click();
  await expect(book(page, id)).toHaveClass(/hard/);
  const slider = page.locator('#bookh');
  await slider.focus();
  await slider.press('ArrowRight');
  const height = (await stored(page)).heights[id];
  expect((height - 140) % 6).toBe(0);
  await expect(slider).toBeFocused();
  await slider.press('ArrowRight');
  expect((await stored(page)).heights[id]).toBe(Math.min(206, height + 6));
  await page.locator('#detail summary').click();
  await page.locator('#d-spineMotif').focus();
  await page.locator('#d-spineMotif').selectOption('chevron');
  await expect(page.locator('#d-spineMotif')).toBeFocused();
  await page.locator('#detail [data-act="swatches"]').click();
  await page.locator('#detail [data-pal="Blue 2"]').click();
  await page.locator('#d-font').click();
  await page.locator('#detail [data-font="Syne"]').click();
  expect((await stored(page)).designs[id]).toEqual({spineMotif: 'chevron', pal: 'Blue 2', font: 'Syne'});
  await expect(page.locator('#detail details')).toHaveAttribute('open', '');
  const was = await page.locator('#d-coverMotif').inputValue();
  await page.locator('#detail [data-shuffle="coverMotif"]').click();
  expect((await stored(page)).designs[id].coverMotif).not.toBe(was);
  await page.locator('#detail [data-act="dealt"]').click();
  expect((await stored(page)).designs[id]).toBeUndefined();
  await page.locator('#detail [data-act="autoh"]').click();
  expect((await stored(page)).heights[id]).toBeUndefined();
});

for (const by of ['author', 'title', 'read', 'rating', 'length']) {
  test('arrange by ' + by, async ({page}) => {
    await library(page);
    await arrange(page, by);
    await expect(page.locator('#msg')).toHaveText('Arranged.');
    const order = (await stored(page)).cases.flatMap(c => c.shelves.flat());
    expect(order.join('\n') + '\n').toMatchSnapshot(`order-${by}.txt`);
  });
}

test('arranging leaves a locked bookcase alone', async ({page}) => {
  await library(page);
  await page.locator('.plate').first().click();
  await page.locator('#editor [data-act="lock"]').click();
  const held = (await stored(page)).cases[0].shelves;
  await arrange(page, 'title');
  const after = await stored(page);
  expect(after.cases[0].shelves).toEqual(held);
  /* every book is still in exactly one place */
  const all = [...after.cases.flatMap(c => c.shelves.flat()), ...after.cart];
  expect(all).toHaveLength(60);
  expect(new Set(all).size).toBe(60);
  await expect(page.locator('#msg')).toHaveText('Arranged. 1 locked bookcase left as it was.');
});

test('bookcase settings: name, material, pediments, move, add, remove, undo', async ({page}) => {
  await library(page);
  const cases = async () => (await stored(page)).cases;
  const count = (await cases()).length;
  await page.locator('.plate').first().click();
  await page.locator('#cname').fill('  Novels  ');
  await page.locator('#cname').press('Enter');
  expect((await cases())[0].name).toBe('Novels');
  await page.locator('#editor [data-trim="pediment"]').check();
  await page.locator('#editor [data-trim="arch"]').check();
  expect((await cases())[0].trim).toEqual(['arch']);
  await page.locator('#cmaterial').selectOption('steel');
  expect((await cases())[0]).toMatchObject({material: 'steel', finish: 'black'});
  await expect(page.locator('#editor [data-trim]')).toHaveCount(0);
  await page.locator('#editor [data-act="later"]').click();
  expect((await cases())[1].name).toBe('Novels');
  await menu(page, 'addcase');
  expect(await cases()).toHaveLength(count + 1);
  await page.locator('#editor [data-act="remove"]').click();
  expect(await cases()).toHaveLength(count);
  await undo(page);
  expect(await cases()).toHaveLength(count + 1);
});

test('shrinking a bookcase unshelves books and drops placards; undo brings them back', async ({page}) => {
  await library(page);
  await slot(page, 0, 2, 0).locator('.add').click();
  await page.keyboard.type('Bottom');
  await page.keyboard.press('Enter');
  const before = await stored(page);
  await page.locator('.plate').first().click();
  await page.locator('#crows').selectOption('2');
  const after = await stored(page);
  expect(after.cases[0].shelves).toHaveLength(2);
  expect(after.cases[0].placards).toEqual([]);
  expect(after.cart.length).toBeGreaterThan(0);
  await expect(page.locator('#msg')).toContainText('no longer fit and were unshelved. 1 placard removed');
  await undo(page);
  const back = await stored(page);
  expect([back.cases, back.cart]).toEqual([before.cases, before.cart]);
});

test('placards: add, edit, move, refuse a taken slot, remove, undo', async ({page}) => {
  await library(page, small);
  const placards = async () => (await stored(page)).cases[0].placards;
  await slot(page, 0, 0, 0).locator('.add').click();
  await page.keyboard.type('Poetry');
  await page.keyboard.press('Enter');
  await expect(slot(page, 0, 0, 0).locator('.placard')).toHaveText('Poetry');
  await slot(page, 0, 0, 0).locator('.placard').click();
  await page.locator('.slot input').fill('Plays');
  await page.keyboard.press('Enter');
  await slot(page, 0, 0, 0).locator('.placard').click();
  await page.locator('.slot input').fill('Discard me');
  await page.keyboard.press('Escape');
  expect(await placards()).toEqual([{r: 0, slot: 0, text: 'Plays'}]);
  await drag(page, slot(page, 0, 0, 0).locator('.placard'), await point(shelf(page, 0, 1), .5));
  expect(await placards()).toEqual([{r: 1, slot: 1, text: 'Plays'}]);
  await slot(page, 0, 0, 2).locator('.add').click();
  await page.keyboard.type('Maps');
  await page.keyboard.press('Enter');
  await drag(page, slot(page, 0, 0, 2).locator('.placard'), await point(shelf(page, 0, 1), .5));
  await expect(page.locator('#msg')).toHaveText('There is already a placard there.');
  expect(await placards()).toHaveLength(2);
  await slot(page, 0, 0, 2).locator('.placard').click();
  await page.locator('.slot .del').click();
  expect(await placards()).toHaveLength(1);
  await undo(page);
  expect(await placards()).toHaveLength(2);
});

test('a half-typed placard survives a window resize', async ({page}) => {
  await library(page, small);
  await slot(page, 0, 0, 1).locator('.add').click();
  await page.keyboard.type('Half');
  await page.setViewportSize({width: 1100, height: 800});
  await page.waitForTimeout(400);
  await expect(page.locator('.slot input')).toHaveValue('Half');
  await expect(page.locator('.slot input')).toBeFocused();
});

test('a held book puts the page in drag mode, which ends with the drag', async ({page}) => {
  const first = await setup(page);
  const cls = () => page.evaluate(() => document.body.className);
  expect(await cls()).not.toContain('drag');
  await drag(page, book(page, first[0]), await point(shelf(page, 0, 2), .9), {release: false});
  expect(await cls()).toContain('drag');
  /* the blurred case shadow and the hover lift are off while a book is held, and the wall is not hit-tested */
  expect(await page.locator('.case').first().evaluate(el => getComputedStyle(el).filter)).toBe('none');
  expect(await page.locator('#wall').evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none');
  expect(await book(page, first[1]).evaluate(el => getComputedStyle(el).transitionDuration)).toBe('0s');
  await page.mouse.up();
  await expect(page.locator('.gap, .ghost')).toHaveCount(0);
  expect(await cls()).not.toContain('drag');
  expect(await page.locator('.case').first().evaluate(el => getComputedStyle(el).filter)).toContain('drop-shadow');
  expect(await page.locator('#wall').evaluate(el => getComputedStyle(el).pointerEvents)).not.toBe('none');
});

test('Esc during a drag also leaves drag mode', async ({page}) => {
  const first = await setup(page);
  await drag(page, book(page, first[0]), await point(shelf(page, 0, 2), .9), {release: false});
  await expect(page.locator('body.drag')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('body.drag')).toHaveCount(0);
  await page.mouse.up();
});
