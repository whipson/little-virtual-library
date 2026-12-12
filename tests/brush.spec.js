import {book, expect, library, shelf, stored, test} from './helpers.js';

const bar = page => page.locator('#brush');
const PART_KEYS = ['coverMotif', 'coverType', 'font', 'pal', 'spineAuthor', 'spineMotif', 'spineOrder', 'spineType'];

/* the ids of the first n books on the first shelf */
const firstIds = (page, n = 3) => shelf(page, 0, 0).locator('.book').evaluateAll((els, k) => els.slice(0, k).map(e => e.dataset.id), n);

async function openBook(page, id) {
  await book(page, id).click();
  await expect(page.locator('#detail')).toBeVisible();
  const design = page.locator('#detail details.design');
  if (!(await design.evaluate(d => d.open))) await design.locator('summary').click();
}
/* what the pickers in an open book's details show */
const shown = page => page.evaluate(() => {
  const d = document.querySelector('#detail');
  const v = {};
  d.querySelectorAll('select[data-part]').forEach(s => { v[s.dataset.part] = s.value; });
  v.font = d.querySelector('#d-font').textContent.trim();
  v.pal = d.querySelector('[data-act="swatches"]').textContent.trim();
  return v;
});
const designs = async (page, ids) => { const d = (await stored(page)).designs; return ids.map(id => d[id] ?? null); };

test('copying a styled book and tapping another gives it that style; Undo takes it back in one step', async ({page}) => {
  await library(page);
  const [a, b, c] = await firstIds(page);
  await openBook(page, a);
  await page.locator('#detail [data-part="spineType"]').selectOption('caps');
  await page.locator('#detail [data-act="swatches"]').click();
  await page.locator('#detail [data-pal="Red 1"]').click();
  await page.locator('#detail [data-act="copy"]').click();
  await expect(bar(page)).toBeVisible();
  await expect(page.locator('#detail')).toBeHidden();
  await expect(bar(page)).toContainText('Style from');

  await book(page, b).click();
  await expect(page.locator('#detail')).toBeHidden();            /* a tap gives the style; it does not open the book */
  const [source, first] = await designs(page, [a, b]);
  expect(source).toEqual({spineType: 'caps', pal: 'Red 1'});       /* the book it came from is not touched */
  expect(Object.keys(first).sort()).toEqual(PART_KEYS);
  expect(first.spineType).toBe('caps');
  expect(first.pal).toBe('Red 1');
  await expect(page.locator('#msg')).toContainText('Undo takes it back');

  await book(page, c).click();
  await page.locator('#undo').click();
  expect(await designs(page, [b, c])).toEqual([first, null]);      /* one tap, one step */
  await page.locator('#undo').click();
  expect(await designs(page, [b, c])).toEqual([null, null]);
  await expect(page.locator('#undo')).toBeDisabled();

  await page.reload();                                              /* the copied style is not saved */
  await expect(page.locator('#addbook')).toBeVisible();
  await expect(bar(page)).toBeHidden();
});

test('a book that was only ever dealt its design copies exactly as it looks', async ({page}) => {
  await library(page);
  const [a, b] = await firstIds(page);
  await openBook(page, a);
  expect(await designs(page, [a])).toEqual([null]);
  const looks = await shown(page);
  await page.locator('#detail [data-act="copy"]').click();
  await book(page, b).click();
  const saved = (await designs(page, [b]))[0];
  expect(Object.keys(saved).sort()).toEqual(PART_KEYS);
  await page.keyboard.press('Escape');
  await expect(bar(page)).toBeHidden();
  await openBook(page, b);
  expect(await shown(page)).toEqual(looks);
});

test('format and text size are copied, parts can be switched off, and height only when switched on', async ({page}) => {
  await library(page);
  const [a, b, c] = await firstIds(page);
  await openBook(page, a);
  await page.locator('#detail [data-act="hard"]').click();
  await page.locator('#detail #booktext').fill('5');
  await page.locator('#detail #bookh').press('ArrowRight');
  const s = await stored(page);
  expect(s.formats[a]).toBe('hard');
  expect(s.sizes[a]).toBe(5);
  const height = s.heights[a];
  await page.locator('#detail [data-act="copy"]').click();
  /* height is off at first; palette is switched off here */
  await expect(bar(page).locator('[data-brush="height"]')).toHaveAttribute('aria-pressed', 'false');
  await bar(page).locator('[data-brush="pal"]').click();
  await book(page, b).click();
  let d = await stored(page);
  expect(d.formats[b]).toBe('hard');
  expect(d.sizes[b]).toBe(5);
  expect(d.heights[b]).toBeUndefined();
  expect(d.designs[b].pal).toBeUndefined();
  expect(d.designs[b].font).toBeTruthy();

  await bar(page).locator('[data-brush="height"]').click();
  await book(page, c).click();
  d = await stored(page);
  expect(d.heights[c]).toBe(height);
  await page.locator('#undo').click();
  expect((await stored(page)).heights[c]).toBeUndefined();
  expect((await stored(page)).formats[c]).toBeUndefined();
});

test('switching every part off says so and changes nothing', async ({page}) => {
  await library(page);
  const [a, b] = await firstIds(page);
  await openBook(page, a);
  await page.locator('#detail [data-act="copy"]').click();
  for (const key of ['font', 'pal', 'spine', 'cover', 'format', 'texture', 'size', 'gap']) await bar(page).locator(`[data-brush="${key}"]`).click();
  await book(page, b).click();
  await expect(page.locator('#msg')).toContainText('at least one part');
  expect(await designs(page, [b])).toEqual([null]);
  await expect(page.locator('#undo')).toBeDisabled();
});

test('tapping the source says so, Done and Esc put the brush down, and taps open books again', async ({page}) => {
  await library(page);
  const [a, b] = await firstIds(page);
  await openBook(page, a);
  await page.locator('#detail [data-act="copy"]').click();
  await book(page, a).click();
  await expect(page.locator('#msg')).toContainText('came from');
  await expect(page.locator('#undo')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(bar(page)).toBeHidden();
  await book(page, b).click();
  await expect(page.locator('#detail')).toBeVisible();
  await page.locator('#detail [data-act="copy"]').click();
  await bar(page).locator('[data-act="done"]').click();
  await expect(bar(page)).toBeHidden();
});

test('the keyboard can give the style: Enter on a focused book', async ({page}) => {
  await library(page);
  const [a, b] = await firstIds(page);
  await openBook(page, a);
  await page.locator('#detail [data-act="copy"]').click();
  await book(page, b).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#detail')).toBeHidden();
  expect(Object.keys((await designs(page, [b]))[0]).sort()).toEqual(PART_KEYS);
});

test('Ctrl-click picks books while the brush is on, and one button styles them all in one Undo step', async ({page}) => {
  await library(page);
  const [a, b, c] = await firstIds(page);
  await openBook(page, a);
  await page.locator('#detail [data-act="copy"]').click();
  await expect(bar(page).locator('[data-act="applysel"]')).toHaveCount(0);
  await book(page, b).click({modifiers: ['ControlOrMeta']});
  await book(page, c).click({modifiers: ['ControlOrMeta']});
  await expect(page.locator('#detail')).toBeHidden();
  expect(await designs(page, [b, c])).toEqual([null, null]);
  await bar(page).locator('[data-act="applysel"]').click();
  const both = await designs(page, [b, c]);
  expect(both.map(x => Object.keys(x).sort())).toEqual([PART_KEYS, PART_KEYS]);
  await expect(page.locator('#msg')).toContainText('Styled 2 books');
  await page.locator('#undo').click();
  expect(await designs(page, [b, c])).toEqual([null, null]);
});

test('Paste copied style in the Style books panel is off until a style is copied', async ({page}) => {
  await library(page);
  const [a, b, c] = await firstIds(page);
  await book(page, b).click({modifiers: ['ControlOrMeta']});
  await book(page, c).click({modifiers: ['ControlOrMeta']});
  await page.locator('#stylebtn').click();
  await expect(page.locator('#restyle [data-act="paste"]')).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await openBook(page, a);
  await page.locator('#detail [data-act="copy"]').click();
  await book(page, b).click({modifiers: ['ControlOrMeta']});
  await book(page, c).click({modifiers: ['ControlOrMeta']});
  await page.locator('#stylebtn').click();
  await page.locator('#restyle [data-act="paste"]').click();
  expect((await designs(page, [b, c])).every(x => x && Object.keys(x).length === PART_KEYS.length)).toBe(true);
  await page.locator('#undo').click();
  expect(await designs(page, [b, c])).toEqual([null, null]);
});

test.describe('on a phone', () => {
  test.use({viewport: {width: 390, height: 750}, hasTouch: true, isMobile: true});

  test('tap to copy from the sheet, tap books to style them, and the bar fits the screen', async ({page}) => {
    await library(page);
    const [a, b] = await firstIds(page);
    await book(page, a).tap();
    await expect(page.locator('#detail')).toBeVisible();
    await page.locator('#detail [data-act="copy"]').tap();
    await expect(page.locator('#detail')).toBeHidden();
    await expect(bar(page)).toBeVisible();
    const box = await bar(page).boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    /* the chips scroll sideways inside the bar, never past the screen */
    for (const key of ['font', 'height']) {
      const chip = await bar(page).locator(`[data-brush="${key}"]`).boundingBox();
      expect(chip.height).toBeGreaterThanOrEqual(36);
    }
    await book(page, b).tap();
    await expect(page.locator('#detail')).toBeHidden();
    expect(Object.keys((await designs(page, [b]))[0]).sort()).toEqual(PART_KEYS);
    await bar(page).locator('[data-act="done"]').tap();
    await expect(bar(page)).toBeHidden();
  });
});

test.describe('on a phone held sideways', () => {
  test.use({viewport: {width: 852, height: 393}, hasTouch: true, isMobile: true});

  test('the bar is one short row', async ({page}) => {
    await library(page);
    const [a] = await firstIds(page);
    await book(page, a).tap();
    await page.locator('#detail [data-act="copy"]').tap();
    const box = await bar(page).boundingBox();
    expect(box.height).toBeLessThanOrEqual(64);
    expect(box.x + box.width).toBeLessThanOrEqual(852);
    /* the message line must not float over the bar */
    const msg = await page.locator('.hint').boundingBox();
    expect(msg.y).toBeGreaterThanOrEqual(box.y + box.height - 1);
    expect(msg.y + msg.height).toBeLessThanOrEqual(393 + 1);
    for (const key of ['font', 'height']) await expect(bar(page).locator(`[data-brush="${key}"]`)).toBeVisible();
    await expect(bar(page).locator('[data-act="done"]')).toBeInViewport();
  });
});
