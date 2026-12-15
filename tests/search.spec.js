/* Searching the library by title, author or both, and going to the book that was picked. */
import {test, expect, open, library, book} from './helpers.js';
import {records, idOf} from './fixtures.js';

const search = async (page, text) => {
  if (await page.locator('#search').isHidden()) await page.locator('#searchbtn').click();
  await page.locator('#s-query').fill(text);
};
const hits = page => page.locator('#searchresults .hit');
const titles = page => page.locator('#searchresults .hit .t').allTextContents();

/* the book is inside the room's window and not under the panel that is open */
async function inView(page, id) {
  const b = await book(page, id).boundingBox();
  const room = await page.locator('#scroller').boundingBox();
  const panel = await page.locator('#detail').boundingBox();
  const inside = b.x >= room.x && b.x + b.width <= room.x + room.width && b.y >= room.y && b.y + b.height <= room.y + room.height;
  const covered = !!panel && b.x < panel.x + panel.width && b.x + b.width > panel.x && b.y < panel.y + panel.height && b.y + b.height > panel.y;
  return inside && !covered;
}

test('the button is greyed out until there are books, then opens the box ready to type', async ({page}) => {
  await open(page);
  await expect(page.locator('#searchbtn')).toBeDisabled();
  await library(page, records(10));
  await page.locator('#searchbtn').click();
  await expect(page.locator('#search')).toBeVisible();
  await expect(page.locator('#s-query')).toBeFocused();
  await expect(page.locator('#searchresults')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#search')).toBeHidden();
  await page.locator('#searchbtn').click();
  await page.locator('#searchclose').click();
  await expect(page.locator('#search')).toBeHidden();
  await expect(page.locator('#searchbtn')).toBeFocused();
});

test('it matches the title, the author, or words from both, ignoring case, accents and punctuation', async ({page}) => {
  await library(page, records(60));
  /* title only */
  await search(page, 'lighthouse');
  expect(await titles(page)).toEqual(['The Lighthouse Ledger']);
  /* author only */
  await search(page, 'QUILL');
  expect(await titles(page)).toEqual(['The Lighthouse Ledger']);
  /* a word of the title and a word of the author */
  await search(page, 'ledger ada');
  expect(await titles(page)).toEqual(['The Lighthouse Ledger']);
  await search(page, 'ada brass');
  await expect(page.locator('#searchcount')).toHaveText('No book matches.');
  await expect(page.locator('#searchresults')).toBeHidden();
  /* accents and punctuation */
  await search(page, 'garcia marquez');
  expect(await titles(page)).toEqual(['Salt & "Vinegar" <Notes>']);
  await search(page, 'salt vinegar notes');
  expect(await titles(page)).toEqual(['Salt & "Vinegar" <Notes>']);
  /* parts of words, while typing */
  await search(page, 'lighth');
  expect(await titles(page)).toEqual(['The Lighthouse Ledger']);
  /* a blank box asks for nothing */
  await search(page, '   ');
  await expect(page.locator('#searchcount')).toHaveText('');
  await expect(hits(page)).toHaveCount(0);
});

test('every result says who wrote it and where it stands', async ({page}) => {
  await library(page, records(60));
  await search(page, 'onyx');
  await expect(hits(page)).toHaveCount(1);
  await expect(hits(page).first().locator('.a')).toHaveText('Dee');
  await expect(hits(page).first().locator('.w')).toHaveText(/^Bookcase \d+, shelf \d+$/);
  await expect(page.locator('#searchcount')).toHaveText('1 match');
});

test('better matches come first: the words as typed, then whole words, then pieces of words', async ({page}) => {
  const row = (title, author) => [title, title, author, '2000', '300', '2020/01/01', '3'];
  await library(page, [
    row('Joanna and the Moon', 'Zed Quick'),
    row('Anna Karenina', 'Leo Tolstoy'),
    row('Cannas in Winter', 'Ann Other'),
    row('The Ann Arbor Years', 'Pat Smith'),
    row('Zebra', 'Pat Smith')
  ]);
  await search(page, 'ann');
  /* words starting with ann first (in title order), a piece of a word last */
  expect(await titles(page)).toEqual(['Anna Karenina', 'Cannas in Winter', 'The Ann Arbor Years', 'Joanna and the Moon']);
  await search(page, 'pat ann');
  expect(await titles(page)).toEqual(['The Ann Arbor Years']);
});

test('a long list scrolls inside its own window and is cut at 100', async ({page}) => {
  await library(page, records(150));
  await search(page, 'e');
  await expect(hits(page)).toHaveCount(100);
  await expect(page.locator('#searchcount')).toContainText('Showing the first 100 of');
  const list = page.locator('#searchresults');
  const m = await list.evaluate(el => ({client: el.clientHeight, scroll: el.scrollHeight, overflow: getComputedStyle(el).overflowY}));
  expect(m.overflow).toBe('auto');
  expect(m.scroll).toBeGreaterThan(m.client);
  const panel = await page.locator('#search').boundingBox();
  expect(panel.y).toBeGreaterThanOrEqual(0);
  /* the panel itself does not scroll: the box above the results stays put */
  expect(await page.locator('#search').evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  await list.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect(hits(page).last()).toBeInViewport();
  await expect(page.locator('#s-query')).toBeInViewport();
});

test('clicking a result closes the box, lights that book without opening it, and brings it into view', async ({page}) => {
  await library(page, records(120));
  const last = page.locator('#wall .case').last().locator('.book').last();
  const id = await last.getAttribute('data-id');
  const label = await last.getAttribute('aria-label');
  const title = label.slice(0, label.lastIndexOf(', '));
  /* the library starts at its left end, so this book is out of sight */
  expect(await inView(page, id)).toBe(false);
  await search(page, title);
  await hits(page).first().click();
  await expect(page.locator('#search')).toBeHidden();
  await expect(book(page, id)).toHaveClass(/found/);
  await expect(book(page, id)).not.toHaveClass(/pulled/);
  await expect(page.locator('#detail')).toBeHidden();
  await expect.poll(() => inView(page, id)).toBe(true);
});

/* where the book's middle is, across the window */
const across = async (page, id) => {
  const b = await book(page, id).boundingBox(), room = await page.locator('#scroller').boundingBox();
  return (b.x + b.width / 2) - (room.x + room.width / 2);
};

test('a book away from the ends of the wall is brought to the middle of the window', async ({page}) => {
  await library(page, records(160));
  const cases = page.locator('#wall .case');
  const mid = cases.nth(Math.floor((await cases.count()) / 2)).locator('.book').nth(2);
  const id = await mid.getAttribute('data-id');
  const label = await mid.getAttribute('aria-label');
  await search(page, label.slice(0, label.lastIndexOf(', ')));
  await hits(page).first().click();
  await expect.poll(async () => Math.abs(await across(page, id)), {timeout: 4000}).toBeLessThan(8);
});

test('the light stays on the book until the next click or key, but not the one that chose it', async ({page}) => {
  await library(page, records(60));
  await search(page, 'ember');
  const first = await hits(page).first().getAttribute('data-id');
  await hits(page).first().click();
  await expect(book(page, first)).toHaveClass(/found/);
  /* scrolling and waiting do not put it out */
  await page.mouse.wheel(0, 200);
  await page.waitForTimeout(1200);
  await expect(book(page, first)).toHaveClass(/found/);
  await page.keyboard.press('ArrowRight');
  await expect(book(page, first)).not.toHaveClass(/found/);
  /* Enter in the box chooses a result, and the same key press does not put the light out */
  await search(page, 'ember');
  await page.locator('#s-query').press('Enter');
  await expect(book(page, first)).toHaveClass(/found/);
  await page.waitForTimeout(300);
  await expect(book(page, first)).toHaveClass(/found/);
  await page.locator('#room, #scroller').first().click({position: {x: 5, y: 5}});
  await expect(book(page, first)).not.toHaveClass(/found/);
  /* clicking the lit book opens it */
  await search(page, 'ember');
  await hits(page).first().click();
  await book(page, first).click();
  await expect(book(page, first)).toHaveClass(/pulled/);
  await expect(book(page, first)).not.toHaveClass(/found/);
});

test('searching again moves the light, and a book that was open is put away', async ({page}) => {
  await library(page, records(60));
  await search(page, 'ember');
  const a = await hits(page).nth(0).getAttribute('data-id'), b = await hits(page).nth(1).getAttribute('data-id');
  await hits(page).nth(0).click();
  await search(page, 'ember');
  await hits(page).nth(1).click();
  await expect(book(page, a)).not.toHaveClass(/found/);
  await expect(book(page, b)).toHaveClass(/found/);
});

test('a book in a different bookcase can be reached from a book already open, which is put away', async ({page}) => {
  await library(page, records(120));
  const first = page.locator('#wall .case').first().locator('.book').first();
  const firstId = await first.getAttribute('data-id');
  const label = await first.getAttribute('aria-label');
  const last = page.locator('#wall .case').last().locator('.book').last();
  const lastId = await last.getAttribute('data-id');
  const lastLabel = await last.getAttribute('aria-label');
  await first.click();
  await expect(book(page, firstId)).toHaveClass(/pulled/);
  await search(page, lastLabel.slice(0, lastLabel.lastIndexOf(', ')));
  await hits(page).first().click();
  await expect(book(page, firstId)).not.toHaveClass(/pulled/);
  await expect(book(page, lastId)).toHaveClass(/found/);
  await expect(page.locator('#detail')).toBeHidden();
  expect(label).toBeTruthy();
});

test('Enter goes to the best match, and the arrow keys walk the results', async ({page}) => {
  await library(page, records(60));
  await search(page, 'ember');
  const n = await hits(page).count();
  expect(n).toBeGreaterThan(2);
  await page.locator('#s-query').press('ArrowDown');
  await expect(hits(page).nth(0)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(hits(page).nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('#s-query')).toBeFocused();
  const first = await hits(page).first().getAttribute('data-id');
  await page.locator('#s-query').press('Enter');
  await expect(page.locator('#search')).toBeHidden();
  await expect(book(page, first)).toHaveClass(/found/);
});

test('the slash key opens the box without typing a slash, and does nothing while typing elsewhere', async ({page}) => {
  await open(page);
  await page.keyboard.press('/');
  await expect(page.locator('#search')).toBeHidden();
  await library(page, records(10));
  await page.keyboard.press('/');
  await expect(page.locator('#search')).toBeVisible();
  await expect(page.locator('#s-query')).toBeFocused();
  await expect(page.locator('#s-query')).toHaveValue('');
  await page.keyboard.type('a/b');
  await expect(page.locator('#s-query')).toHaveValue('a/b');
  await page.keyboard.press('Escape');
  await page.locator('#addbook').click();
  await page.locator('#a-title').press('/');
  await expect(page.locator('#a-title')).toHaveValue('/');
  await expect(page.locator('#search')).toBeHidden();
});

test('what was typed is still there when the box is opened again', async ({page}) => {
  await library(page, records(60));
  await search(page, 'copper');
  const before = await titles(page);
  await hits(page).first().click();
  await expect(page.locator('#search')).toBeHidden();
  await page.locator('#searchbtn').click();
  await expect(page.locator('#s-query')).toHaveValue('copper');
  expect(await titles(page)).toEqual(before);
  await expect(page.locator('#s-query')).toBeFocused();
});

test('opening the box or another panel puts the other away, and selected books are let go', async ({page}) => {
  await library(page, records(30));
  await page.locator('#wall .book').first().click({modifiers: ['Shift']});
  await expect(page.locator('#wall .book.selected')).toHaveCount(1);
  await page.locator('#searchbtn').click();
  await expect(page.locator('#wall .book.selected')).toHaveCount(0);
  await page.locator('#addbook').click();
  await expect(page.locator('#search')).toBeHidden();
  await expect(page.locator('#adder')).toBeVisible();
  await page.locator('#searchbtn').click();
  await expect(page.locator('#adder')).toBeHidden();
  await page.locator('#wall .plate').first().click();
  await expect(page.locator('#search')).toBeHidden();
  await expect(page.locator('#editor')).toBeVisible();
});

test('an unshelved book is found even when the unshelved section is folded away', async ({page}) => {
  await library(page, records(12));
  await page.locator('#addbook').click();
  await page.locator('#a-title').fill('Newly Arrived Wonder');
  await page.locator('#a-author').fill('Quentin Fresh');
  await page.locator('#addform button[type="submit"]').click();
  await page.keyboard.press('Escape');
  const id = idOf(['Newly Arrived Wonder', '', 'Quentin Fresh']);
  await page.locator('#cartbar').click();
  await expect(page.locator('#cartbooks')).toBeHidden();
  await search(page, 'fresh');
  await expect(hits(page).first().locator('.w')).toHaveText('Unshelved');
  await hits(page).first().click();
  await expect(page.locator('#cartbooks')).toBeVisible();
  await expect(book(page, id)).toHaveClass(/found/);
  await expect(book(page, id)).toBeInViewport();
  await expect(page.locator('#detail')).toBeHidden();
});

test('with the style brush on, a result lights the book but leaves the tap to you', async ({page}) => {
  await library(page, records(120));
  await page.locator('#wall .book').first().click();
  await page.locator('#detail [data-act="copy"]').click();
  await expect(page.locator('#brush')).toBeVisible();
  const last = page.locator('#wall .case').last().locator('.book').last();
  const id = await last.getAttribute('data-id');
  const label = await last.getAttribute('aria-label');
  await search(page, label.slice(0, label.lastIndexOf(', ')));
  await hits(page).first().click();
  await expect(page.locator('#search')).toBeHidden();
  await expect(page.locator('#detail')).toBeHidden();
  await expect(page.locator('#brush')).toBeVisible();
  await expect(book(page, id)).not.toHaveClass(/pulled/);
  await expect(book(page, id)).toHaveClass(/found/);
  await expect.poll(() => inView(page, id)).toBe(true);
});

test('searching sees books added by hand and books that were removed', async ({page}) => {
  await library(page, records(12));
  await page.locator('#addbook').click();
  await page.locator('#a-title').fill('Zanzibar Postcards');
  await page.locator('#a-author').fill('Imogen Voss');
  await page.locator('#addform button[type="submit"]').click();
  await search(page, 'zanzibar');
  await expect(hits(page)).toHaveCount(1);
  const found = await hits(page).first().getAttribute('data-id');
  await hits(page).first().click();
  /* the result only lights the book; clicking it opens it */
  await book(page, found).click();
  await page.locator('#detail [data-act="delete"]').click();
  await page.locator('#detail [data-act="delete"]').click();
  await page.locator('#searchbtn').click();
  await expect(page.locator('#searchcount')).toHaveText('No book matches.');
});

test.describe('upright phone', () => {
  test.use({viewport: {width: 390, height: 750}, hasTouch: true, isMobile: true});

  test('the button fits in the bar and the book is brought into the window', async ({page}) => {
    await library(page, records(120));
    for (const id of ['#addbook', '#searchbtn', '#undo', '#menubtn']) {
      const b = await page.locator(id).boundingBox();
      expect(b.x + b.width, id).toBeLessThanOrEqual(390);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    /* the title keeps its room: the button is a magnifying glass here, in the first row */
    expect(await page.locator('.brand').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await expect(page.locator('#searchbtn .word')).toBeHidden();
    await expect(page.locator('#searchbtn .icon')).toBeVisible();
    const row = async sel => Math.round((await page.locator(sel).boundingBox()).y);
    expect(await row('#searchbtn')).toBe(await row('#addbook'));
    const last = page.locator('#wall .case').last().locator('.book').last();
    const id = await last.getAttribute('data-id');
    const label = await last.getAttribute('aria-label');
    await page.locator('#searchbtn').tap();
    await page.locator('#s-query').fill(label.slice(0, label.lastIndexOf(', ')));
    const sheet = await page.locator('#search').boundingBox();
    expect(sheet.width).toBe(390);
    await hits(page).first().tap();
    await expect(page.locator('#search')).toBeHidden();
    await expect(book(page, id)).toHaveClass(/found/);
    /* no sheet opens, so nothing covers the book: it is wholly in the window, however low its shelf */
    await expect(page.locator('#detail')).toBeHidden();
    await expect.poll(async () => {
      const b = await book(page, id).boundingBox(), room = await page.locator('#scroller').boundingBox();
      return b.x >= 0 && b.x + b.width <= 390 && b.y >= room.y && b.y + b.height <= room.y + room.height;
    }).toBe(true);
  });
});
