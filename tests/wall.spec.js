/* What the wall and the unshelved section show while things are moved and changed. */
import {test, expect, open, library, stored, book, shelf, slot, drag, point, arrange, KEYS} from './helpers.js';
import {csv, records, idOf} from './fixtures.js';

const small = records(12);
const rows = records();
const row = async (page, c, r) => (await stored(page)).cases[c].shelves[r];
/* where the gap stands: its shelf (or 'cart') and how many unlifted books are before it */
const gap = page => page.evaluate(() => {
  const g = document.querySelector('.gap');
  if (!g) return null;
  const books = g.parentNode, before = [...books.children].slice(0, [...books.children].indexOf(g));
  const s = books.closest('.shelf');
  return {at: s ? s.dataset.c + ',' + s.dataset.r : 'cart', after: before.filter(x => x.matches('.book:not(.dragging)')).length};
});
/* spines whose text sticks out of its box */
const spilling = page => page.evaluate(() => [...document.querySelectorAll('.book span')].filter(s => {
  const box = s.parentNode;
  if (box.children.length === 1 && !s.style.fontSize) return false;
  return s.offsetWidth > box.clientWidth + 1 || s.offsetHeight > box.clientHeight + 1;
}).length);

test('the gap and the shelf highlight follow the pointer, then clear', async ({page}) => {
  await library(page, small);
  const first = await row(page, 0, 0);
  await drag(page, book(page, first[0]), await point(shelf(page, 0, 2), .95), {release: false});
  await expect(shelf(page, 0, 2)).toHaveClass(/target/);
  expect((await gap(page)).at).toBe('0,2');
  await expect(book(page, first[0])).toBeHidden();
  await expect(page.locator('.book.ghost')).toHaveCount(1);
  const to = await point(shelf(page, 0, 1), .01);
  await page.mouse.move(to.x, to.y, {steps: 5});
  await expect(shelf(page, 0, 1)).toHaveClass(/target/);
  await expect(shelf(page, 0, 2)).not.toHaveClass(/target/);
  await expect.poll(() => gap(page)).toEqual({at: '0,1', after: 0});
  await expect(page.locator('.gap')).toHaveCount(1);
  const away = await point(page.locator('#cartbar'));
  await page.mouse.move(away.x, away.y, {steps: 5});
  await expect(page.locator('#cart')).toHaveClass(/target/);
  await expect(page.locator('#cartlbl')).toHaveText('Release to unshelve this book');
  await expect(page.locator('.gap, .shelf.target')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(page.locator('#cartlbl')).toHaveText('Unshelved · 0 books');
  await expect(page.locator('.gap, .ghost, .dragging, .shelf.target, .cart.target')).toHaveCount(0);
  await expect(book(page, first[0])).toBeVisible();
});

test('a full shelf is marked while a book is held over it', async ({page}) => {
  const fat = rows.slice(0, 8).map(r => [...r.slice(0, 4), '1000', ...r.slice(5)]);
  const ids = fat.map(idOf);
  await open(page, {[KEYS.csv]: csv(fat), [KEYS.layout]: {cases: [{width: 400, shelves: [ids.slice(0, 6), ids.slice(6), []]}], cart: []}});
  await drag(page, book(page, ids[6]), await point(shelf(page, 0, 0)), {release: false});
  await expect(shelf(page, 0, 0)).toHaveClass(/full/);
  await page.mouse.up();
  await expect(page.locator('.shelf.full, .gap')).toHaveCount(0);
});

test('books can be put in order within the unshelved section', async ({page}) => {
  const ids = small.map(idOf);
  await open(page, {[KEYS.csv]: csv(small), [KEYS.layout]: {cases: [{width: 600, shelves: [[], [], []]}], cart: ids}});
  const last = await page.locator('#cartbooks .book').nth(3).boundingBox();
  await drag(page, book(page, ids[0]), {x: last.x + last.width - 1, y: last.y + last.height / 2}, {release: false});
  expect(await gap(page)).toEqual({at: 'cart', after: 3});
  await page.mouse.up();
  expect((await stored(page)).cart.slice(0, 5)).toEqual([ids[1], ids[2], ids[3], ids[0], ids[4]]);
  await expect(page.locator('#cartbooks .book')).toHaveCount(12);
  expect(await page.locator('#cartbooks .book').evaluateAll(b => b.map(x => x.dataset.id))).toEqual((await stored(page)).cart);
});

test('spines are fitted again when the unshelved section is reopened', async ({page}) => {
  const ids = rows.map(idOf);
  await open(page, {[KEYS.csv]: csv(rows), [KEYS.layout]: {cases: [{width: 600, shelves: [[], [], []]}], cart: ids}});
  await page.locator('#cartbar').click();
  await expect(page.locator('#cartbooks')).toBeHidden();
  await page.locator('#zin').click();
  await page.locator('#cartbar').click();
  await expect(page.locator('#cartbooks .book')).toHaveCount(60);
  expect(await spilling(page)).toBe(0);
});

test('zoom and the height slider redraw spines at the new size', async ({page}) => {
  await library(page, small);
  const first = await row(page, 0, 0);
  const size = () => book(page, first[0]).boundingBox();
  const was = await size();
  await page.locator('#zin').click();
  await expect.poll(async () => (await size()).width).toBeGreaterThan(was.width);
  expect(await spilling(page)).toBe(0);
  await book(page, first[0]).click();
  await page.locator('#bookh').fill('140');
  const low = (await size()).height;
  await page.locator('#bookh').fill('206');
  await expect.poll(async () => (await size()).height).toBeGreaterThan(low);
  await expect(book(page, first[0])).toHaveClass(/pulled/);
  expect(await spilling(page)).toBe(0);
});

test('selected books stay marked when the wall is rearranged', async ({page}) => {
  await library(page, small);
  const first = await row(page, 0, 0);
  await book(page, first[0]).click({modifiers: ['Control']});
  await book(page, first[1]).click({modifiers: ['Control']});
  await arrange(page, 'title');
  await expect(page.locator('.book.selected')).toHaveCount(2);
});

test('a CSV repeating a Book Id still shows both books', async ({page}) => {
  const header = 'Book Id,Title,Spine Title,Author,Publication Year,Page Count,Date Read,Star Rating\n';
  await open(page);
  await page.locator('#file').setInputFiles({name: 'b.csv', mimeType: 'text/csv',
    buffer: Buffer.from(header + '7,One,One,A. Able,2000,200,,3\n7,Two,Two,B. Baker,2001,300,,4\n8,Three,Three,C. Cole,2002,250,,5\n')});
  await expect(page.locator('#wall .book')).toHaveCount(3);
  await page.locator('#zin').click();
  await expect(page.locator('#wall .book')).toHaveCount(3);
});

test('a placard being dragged marks where it would go', async ({page}) => {
  await library(page, small);
  for (const [s, text] of [[0, 'One'], [2, 'Two']]) {
    await slot(page, 0, 0, s).locator('.add').click();
    await page.keyboard.type(text);
    await page.keyboard.press('Enter');
  }
  const from = slot(page, 0, 0, 0);
  await drag(page, from.locator('.placard'), await point(shelf(page, 0, 1), .5), {release: false});
  await expect(from).toHaveClass(/moving/);
  await expect(slot(page, 0, 1, 1)).toHaveClass(/drop/);
  const taken = await point(slot(page, 0, 0, 2));
  await page.mouse.move(taken.x, taken.y - 20, {steps: 5});
  await expect(slot(page, 0, 0, 2)).toHaveClass(/taken/);
  await expect(page.locator('.slot.drop')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(page.locator('.slot.moving, .slot.drop, .slot.taken, .placard.ghost')).toHaveCount(0);
});

test.describe('by touch', () => {
  test.use({hasTouch: true});
  /* Playwright has no touch drag, so the events are sent to the browser directly (Chromium only). */
  async function touchDrag(page, from, to, hold) {
    const session = await page.context().newCDPSession(page);
    const send = (type, p) => session.send('Input.dispatchTouchEvent', {type, touchPoints: p ? [p] : []});
    await send('touchStart', from);
    await page.waitForTimeout(hold);
    for (let i = 1; i <= 10; i++) await send('touchMove', {x: from.x + (to.x - from.x) * i / 10, y: from.y + (to.y - from.y) * i / 10});
    await page.waitForTimeout(100);
    await send('touchEnd');
  }
  test('hold then drag moves a book', async ({page}) => {
    await library(page, small);
    const first = await row(page, 0, 0);
    await touchDrag(page, await point(book(page, first[0])), await point(shelf(page, 0, 2), .9), 500);
    await expect.poll(() => row(page, 0, 2)).toContain(first[0]);
    await expect(page.locator('.gap, .ghost, .dragging')).toHaveCount(0);
  });
  test('a quick swipe over a book does not move it', async ({page}) => {
    await library(page, small);
    const first = await row(page, 0, 0);
    await touchDrag(page, await point(book(page, first[0])), await point(shelf(page, 0, 2), .9), 0);
    await page.waitForTimeout(500);
    expect(await row(page, 0, 0)).toEqual(first);
    await expect(page.locator('.ghost')).toHaveCount(0);
  });
});

test('the opening zoom fills the window height without scrolling', async ({page}) => {
  for (const height of [720, 900]) {
    await page.setViewportSize({width: 1400, height});
    await library(page);
    const m = await page.evaluate(() => {
      const sc = document.querySelector('.scroller'), cs = [...document.querySelectorAll('.case')];
      const top = Math.min(...cs.map(c => c.getBoundingClientRect().top)), bottom = Math.max(...cs.map(c => c.getBoundingClientRect().bottom));
      return {scrolls: sc.scrollHeight > sc.clientHeight, slack: sc.clientHeight - (bottom - top) - 18 * parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--S')) - 26 * parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--S')), S: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--S'))};
    });
    expect(m.scrolls).toBe(false);
    /* less than one zoom step (5% of the bookcase) is left over, plus the room kept for a scrollbar */
    expect(m.slack).toBeLessThan(765 * 0.05 + 16 + 8);
    expect(m.S).toBeGreaterThanOrEqual(height === 900 ? 1 : 0.75);
  }
});

const scale = page => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--S')));

test('zoom is not held to steps of 0.05, and the buttons move by 0.05', async ({page}) => {
  await library(page);
  const was = await scale(page);
  await page.locator('#zin').click();
  expect(await scale(page)).toBeCloseTo(Math.min(1.4, was + 0.05), 2);
  await page.locator('#zout').click();
  expect(await scale(page)).toBeCloseTo(was, 2);
  /* the opening zoom is not rounded to a step of 0.05 either */
  await page.setViewportSize({width: 1400, height: 873});
  await library(page);
  expect(Math.round((await scale(page)) * 100) % 5).not.toBe(0);
});

test('ctrl and wheel zoom the shelves: stretched while it goes on, redrawn once after, the spot under the pointer kept', async ({page}) => {
  await library(page);
  const target = book(page, (await row(page, 0, 0))[2]);
  const spot = async () => { const b = await target.boundingBox(); return {x: b.x + b.width / 2, y: b.y + b.height / 2}; };
  const at = await spot(), was = await scale(page);
  /* a trackpad pinch: many small amounts, all inside one settling time, so what the page does meanwhile is read at once */
  const during = await page.evaluate(({x, y}) => {
    const sc = document.querySelector('.scroller'), blocked = [];
    for (let i = 0; i < 12; i++) {
      const e = new WheelEvent('wheel', {ctrlKey: true, deltaY: -4, clientX: x, clientY: y, bubbles: true, cancelable: true});
      sc.dispatchEvent(e);
      blocked.push(e.defaultPrevented);
    }
    return {transform: sc.firstElementChild.style.transform, S: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--S')), blocked: blocked.every(Boolean)};
  }, at);
  expect(during.transform).toContain('scale(');
  expect(during.S).toBe(was);
  expect(during.blocked).toBe(true);
  await expect.poll(() => scale(page), {timeout: 3000}).toBeGreaterThan(was + 0.1);
  expect(await page.evaluate(() => document.querySelector('.scroller').firstElementChild.style.transform)).toBe('');
  const now = await spot();
  expect(Math.abs(now.x - at.x)).toBeLessThan(3);
  expect(Math.abs(now.y - at.y)).toBeLessThan(3);
  expect(await spilling(page)).toBe(0);
});

test('a wheel notch with ctrl steps the zoom by a tenth, and the limits hold', async ({page}) => {
  await library(page);
  await page.mouse.move(700, 400);
  await page.keyboard.down('Control');
  const was = await scale(page);
  await page.mouse.wheel(0, -100);
  await expect.poll(() => scale(page), {timeout: 3000}).toBeCloseTo(Math.min(1.4, was * 1.1), 1);
  for (let i = 0; i < 8; i++) await page.mouse.wheel(0, 100);
  await expect.poll(() => scale(page), {timeout: 3000}).toBe(0.6);
  for (let i = 0; i < 10; i++) await page.mouse.wheel(0, -100);
  await expect.poll(() => scale(page), {timeout: 3000}).toBe(1.4);
  await page.keyboard.up('Control');
});

test('at in-between zooms no text spills out of its book', async ({page}) => {
  await library(page);
  const seen = new Set();
  await page.mouse.move(700, 400);
  await page.keyboard.down('Control');
  for (const dy of [-13, 9, -7, 21, -30]) {
    await page.mouse.wheel(0, dy);
    await expect.poll(() => page.evaluate(() => document.querySelector('.scroller').firstElementChild.style.transform), {timeout: 3000}).toBe('');
    seen.add(await scale(page));
    expect(await spilling(page)).toBe(0);
  }
  await page.keyboard.up('Control');
  /* some of them are not on a step of 0.05 */
  expect([...seen].some(v => Math.round(v * 100) % 5 !== 0)).toBe(true);
});
