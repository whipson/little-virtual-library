/* The gradient overlay: a colour wash over every book by date read, publication year or page count. */
import {test, expect, open, library, book, stored} from './helpers.js';
import {records, idOf} from './fixtures.js';

const choose = async (page, key) => {
  await page.locator('#menubtn').click();
  await page.locator('#overlayselect').selectOption(key);
};
/* the colour a book carries: [r, g, b, alpha], or null when it carries none */
const tintFrom = el => el.evaluate(e => {
  const n = e.style.getPropertyValue('--tint').match(/[\d.]+/g);
  return n ? n.map(Number).concat(n.length < 4 ? [1] : []) : null;
});
const tintOf = (page, id) => tintFrom(book(page, id));
const luma = ([r, g, b]) => .2126 * r + .7152 * g + .0722 * b;
const day = text => { const m = /^(\d{4})[/-](\d{2})[/-](\d{2})/.exec(text); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; };
const rows = records(60);
const ids = rows.map(idOf);
const ticks = page => page.locator('#overlay .tick').allTextContents();

test('it is off until chosen, and the choice is in the menu under View', async ({page}) => {
  await open(page);
  await page.locator('#menubtn').click();
  await expect(page.locator('#overlayselect')).toBeDisabled();
  await page.keyboard.press('Escape');
  await library(page, rows);
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#wall .book.tinted')).toHaveCount(0);
  await page.locator('#menubtn').click();
  await expect(page.locator('#overlayselect')).toBeEnabled();
  await expect(page.locator('#overlayselect option')).toHaveText(['No gradient overlay', 'Gradient by date read', 'Gradient by publication year', 'Gradient by page count', 'Gradient by rating']);
  await expect(page.locator('#overlayselect')).toHaveValue('');
});

test('date read: later books are lighter, books with no date are dimmed, and the key says so', async ({page}) => {
  await library(page, rows);
  await choose(page, 'read');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#overlay')).toBeVisible();
  await expect(page.locator('#overlay .what b')).toHaveText('Date read');
  await expect(page.locator('#wall .book.tinted, #cartbooks .book.tinted')).toHaveCount(60);
  /* viridis grows lighter from low to high, so the wash follows the order of the dates */
  const dated = rows.filter(r => day(r[5]) !== null).sort((a, b) => day(a[5]) - day(b[5]));
  let last = -1, first = null, final = null;
  for (const r of dated) {
    const t = await tintOf(page, idOf(r));
    expect(t[3]).toBeCloseTo(.72);
    const l = luma(t);
    expect(l, r[0]).toBeGreaterThanOrEqual(last - .001);
    last = l;
    first ??= t; final = t;
  }
  /* the earliest is the deep purple end and the latest the yellow end */
  expect(first.slice(0, 3)).toEqual([68, 1, 84]);
  expect(final.slice(0, 3)).toEqual([253, 231, 37]);
  /* the one book with no date (Onyx) is dimmed, not coloured */
  const none = await tintOf(page, idOf(rows[3]));
  expect(none[3]).toBeGreaterThan(.72);
  expect(none.slice(0, 3)).toEqual([28, 20, 16]);
  await expect(page.locator('#overlaynone')).toHaveText('1 without');
  /* five values: the earliest, the quarter points, the latest */
  const t = await ticks(page);
  expect(t).toHaveLength(5);
  expect(t[0]).toBe('Jan 2010');
  expect(t[4]).toMatch(/^[A-Z][a-z]{2} 2024$/);
});

test('the quarter points in the key are the values at those ranks, however lopsided the library is', async ({page}) => {
  await library(page, rows);
  await choose(page, 'pub');
  /* publication years run from 380 BCE to 2019: by rank, the oldest is still just the first colour */
  const years = rows.map(r => r[3] === '' ? null : +r[3]).filter(v => v !== null).sort((a, b) => a - b);
  const at = q => years[Math.round(q * (years.length - 1))];
  const show = y => y < 0 ? -y + ' BCE' : String(y);
  expect(await ticks(page)).toEqual([0, .25, .5, .75, 1].map(q => show(at(q))));
  expect((await ticks(page))[0]).toBe('380 BCE');
  /* a book with no year (Onyx) is dimmed */
  expect((await tintOf(page, idOf(rows[3])))[3]).toBeGreaterThan(.72);
  /* the middle book of the library is the middle colour, teal, rather than lost at the dark end */
  const mid = rows.find(r => r[3] !== '' && +r[3] === at(.5));
  (await tintOf(page, idOf(mid))).slice(0, 3).forEach((c, i) => expect(Math.abs(c - [33, 145, 140][i])).toBeLessThan(8));
});

test('page count: tooltips name the value, and books with no page count are dimmed', async ({page}) => {
  await library(page, rows);
  await choose(page, 'pages');
  await expect(book(page, ids[0])).toHaveAttribute('title', 'The Lighthouse Ledger by Ada Quill (1040 pages)');
  await expect(book(page, ids[1])).toHaveAttribute('title', /\(96 pages\)$/);
  /* Salt & "Vinegar" has a blank page count */
  expect((await tintOf(page, ids[2]))[3]).toBeGreaterThan(.72);
  await expect(book(page, ids[2])).toHaveAttribute('title', /\(No page count\)$/);
  await expect(page.locator('#overlaynone')).toHaveText('1 without');
  expect((await ticks(page))[0]).toBe('96');
  /* the shortest book is the first colour, the longest the last */
  const pages = rows.map(r => r[4] === '' ? null : +r[4]);
  const shortest = rows[pages.indexOf(Math.min(...pages.filter(Boolean)))];
  const longest = rows[pages.indexOf(Math.max(...pages.filter(Boolean)))];
  expect((await tintOf(page, idOf(shortest))).slice(0, 3)).toEqual([68, 1, 84]);
  expect((await tintOf(page, idOf(longest))).slice(0, 3)).toEqual([253, 231, 37]);
});

test('rating: spread evenly over the stars given, so equal ratings match and unrated books are dimmed', async ({page}) => {
  await library(page, rows);
  await choose(page, 'rating');
  await expect(page.locator('#overlay .what b')).toHaveText('Rating');
  /* the lowest rating given is 1 and the highest 5: the first and last colours, with the quarter points between */
  expect(await ticks(page)).toEqual(['1★', '2★', '3★', '4★', '5★']);
  const rated = rows.filter(r => r[6] !== '' && +r[6] > 0);
  const colours = new Map();
  for (const r of rated) {
    const t = (await tintOf(page, idOf(r))).join();
    colours.set(r[6], colours.get(r[6]) ?? t);
    expect(t, r[0] + ' ' + r[6]).toBe(colours.get(r[6]));
  }
  expect(colours.get('1').split(',').slice(0, 3).map(Number)).toEqual([68, 1, 84]);
  expect(colours.get('5').split(',').slice(0, 3).map(Number)).toEqual([253, 231, 37]);
  /* 3 stars is halfway between 1 and 5, so the middle colour */
  expect(colours.get('3').split(',').slice(0, 3).map(Number)).toEqual([33, 145, 140]);
  /* Onyx has no rating */
  expect((await tintOf(page, idOf(rows[3])))[3]).toBeGreaterThan(.72);
  await expect(page.locator('#overlaynone')).toHaveText('1 without');
  await expect(book(page, ids[0])).toHaveAttribute('title', 'The Lighthouse Ledger by Ada Quill (Rated 4.5 of 5)');
  await expect(book(page, idOf(rows[3]))).toHaveAttribute('title', /\(No rating\)$/);
});

test('swap colours reverses the gradient but not the key, and turning it off clears everything', async ({page}) => {
  await library(page, rows);
  await choose(page, 'read');
  const before = await ticks(page);
  const earliest = rows.filter(r => day(r[5]) !== null).sort((a, b) => day(a[5]) - day(b[5]))[0];
  expect((await tintOf(page, idOf(earliest))).slice(0, 3)).toEqual([68, 1, 84]);
  await expect(page.locator('#overlayflip')).toHaveAttribute('aria-pressed', 'false');
  const barBefore = await page.locator('#overlay .bar').getAttribute('style');
  await page.locator('#overlayflip').click();
  await expect(page.locator('#overlayflip')).toHaveAttribute('aria-pressed', 'true');
  expect((await tintOf(page, idOf(earliest))).slice(0, 3)).toEqual([253, 231, 37]);
  expect(await ticks(page)).toEqual(before);
  expect(await page.locator('#overlay .bar').getAttribute('style')).not.toBe(barBefore);
  await page.locator('#overlayoff').click();
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#wall .book.tinted')).toHaveCount(0);
  expect(await tintOf(page, idOf(earliest))).toBeNull();
  await expect(book(page, ids[0])).toHaveAttribute('title', 'The Lighthouse Ledger by Ada Quill');
  await page.locator('#menubtn').click();
  await expect(page.locator('#overlayselect')).toHaveValue('');
  /* choosing again starts from the usual colours, with Swap still as it was left */
  await page.locator('#overlayselect').selectOption('read');
  await expect(page.locator('#overlayflip')).toHaveAttribute('aria-pressed', 'true');
});

test('switching between overlays recolours the books, and the menu shows the one in use', async ({page}) => {
  await library(page, rows);
  await choose(page, 'read');
  const byRead = await tintOf(page, ids[0]);
  await choose(page, 'pages');
  await expect(page.locator('#overlay .what b')).toHaveText('Page count');
  expect(await tintOf(page, ids[0])).not.toEqual(byRead);
  await page.locator('#menubtn').click();
  await expect(page.locator('#overlayselect')).toHaveValue('pages');
});

test('it is only a view: nothing is saved, and a reload starts without it', async ({page}) => {
  await library(page, rows);
  const layout = await stored(page);
  await choose(page, 'pub');
  await expect(page.locator('#wall .book.tinted').first()).toBeVisible();
  expect(await stored(page)).toEqual(layout);
  await page.reload();
  await expect(page.locator('#addbook')).toBeVisible();
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#wall .book.tinted')).toHaveCount(0);
});

test('the wash stays on a book when its spine is drawn again, and does not get in the way of using it', async ({page}) => {
  await library(page, rows);
  await choose(page, 'read');
  const before = await tintOf(page, ids[0]);
  await book(page, ids[0]).click();
  await expect(page.locator('#detail')).toBeVisible();
  await expect(book(page, ids[0])).toHaveClass(/pulled/);
  /* a new font redraws the spine, which replaces the book's whole style */
  await page.locator('#detail .design summary').click();
  await page.locator('#detail [data-shuffle="font"]').click();
  expect((await stored(page)).designs[ids[0]].font).toBeTruthy();
  expect(await tintOf(page, ids[0])).toEqual(before);
  await expect(book(page, ids[0])).toHaveClass(/tinted/);
  /* the wash sits over the spine but never takes a click: the book above it is the one pressed */
  const over = await book(page, ids[0]).evaluate(el => getComputedStyle(el, '::before').pointerEvents);
  expect(over).toBe('none');
});

test('books in the unshelved section and books added later are included, and the key follows', async ({page}) => {
  await library(page, rows.slice(0, 20));
  await choose(page, 'read');
  const before = await ticks(page);
  await page.locator('#addbook').click();
  await page.locator('#a-title').fill('Very Early Read');
  await page.locator('#a-author').fill('N. Ew');
  await page.locator('#a-read').fill('1999-01-01');
  await page.locator('#addform button[type="submit"]').click();
  const added = page.locator('#cartbooks .book').first();
  await expect(added).toHaveClass(/tinted/);
  /* the earliest read of all, so the first colour */
  expect((await tintFrom(added)).slice(0, 3)).toEqual([68, 1, 84]);
  expect(await ticks(page)).not.toEqual(before);
  expect((await ticks(page))[0]).toBe('Jan 1999');
});

test('the key says when no book has a value, and dims them all', async ({page}) => {
  const nothing = records(8).map(r => [...r.slice(0, 5), '', r[6]]);
  await library(page, nothing);
  await choose(page, 'read');
  await expect(page.locator('#overlay')).toBeVisible();
  await expect(page.locator('#overlay .tick')).toHaveCount(0);
  await expect(page.locator('#overlay .bar')).toHaveAttribute('aria-label', 'No books have a value');
  await expect(page.locator('#overlaynone')).toHaveText('8 without');
  await expect(page.locator('#wall .book.tinted, #cartbooks .book.tinted')).toHaveCount(8);
});

test('the date read reads both the CSV style and the Add book style of date', async ({page}) => {
  const two = records(6);
  two[0] = [...two[0].slice(0, 5), '2020-01-15', two[0][6]];
  await library(page, two);
  await choose(page, 'read');
  expect((await tintOf(page, idOf(two[0])))[3]).toBeCloseTo(.72);
  await expect(page.locator('#overlaynone')).toHaveText('1 without');
});

test.describe('on a phone held upright', () => {
  test.use({viewport: {width: 390, height: 750}, hasTouch: true, isMobile: true});

  test('the key fits the width, keeps the end values, and the buttons are touch sized', async ({page}) => {
    await library(page, rows);
    await choose(page, 'read');
    await expect(page.locator('#overlay')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    const box = await page.locator('#overlay').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    await expect(page.locator('#overlay .tick:visible')).toHaveCount(3);
    for (const id of ['#overlayflip', '#overlayoff']) {
      const b = await page.locator(id).boundingBox();
      expect(b.height, id).toBeGreaterThanOrEqual(36);
      expect(b.x + b.width, id).toBeLessThanOrEqual(390);
    }
    await page.locator('#overlayoff').tap();
    await expect(page.locator('#overlay')).toBeHidden();
  });
});
