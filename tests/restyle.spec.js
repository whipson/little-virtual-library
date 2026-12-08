import {book, expect, library, shelf, stored, test} from './helpers.js';

/* the first n books on the first shelf, selected */
async function pick(page, n = 3) {
  const books = shelf(page, 0, 0).locator('.book');
  const ids = await books.evaluateAll((els, k) => els.slice(0, k).map(e => e.dataset.id), n);
  for (const id of ids) await book(page, id).click({modifiers: ['ControlOrMeta']});
  return ids;
}
const panel = page => page.locator('#restyle');
const choices = async (page, map, ids) => { const d = await stored(page); return ids.map(id => d[map][id] ?? null); };

test('a choice applies to every selected book and no other; Undo takes it back in one step', async ({page}) => {
  await library(page);
  const ids = await pick(page);
  await page.locator('#stylebtn').click();
  await expect(panel(page).locator('h2')).toHaveText('Style 3 books');
  await panel(page).locator('[data-part="spineType"]').selectOption('caps');
  await panel(page).locator('[data-act="swatches"]').click();
  await panel(page).locator('[data-pal="Red 1"]').click();
  expect(await choices(page, 'designs', ids)).toEqual(ids.map(() => ({spineType: 'caps', pal: 'Red 1'})));
  expect(Object.keys((await stored(page)).designs).sort()).toEqual([...ids].sort());
  await expect(panel(page).locator('[data-part="spineType"]')).toHaveValue('caps');
  await page.locator('#undo').click();
  expect(await choices(page, 'designs', ids)).toEqual(ids.map(() => ({spineType: 'caps'})));
  await page.locator('#undo').click();
  expect((await stored(page)).designs).toEqual({});
  await expect(page.locator('#undo')).toBeDisabled();
});

test('format and height apply together, differences read Mixed, and Undo restores each book', async ({page}) => {
  await library(page);
  const ids = await pick(page);
  /* give one book its own choices first */
  await page.keyboard.press('Escape');
  await book(page, ids[0]).click();
  await page.locator('#detail [data-act="hard"]').click();
  await page.keyboard.press('Escape');
  await pick(page);
  await page.locator('#stylebtn').click();
  await expect(panel(page).locator('[aria-pressed="true"]')).toHaveCount(0);
  await expect(panel(page).locator('.mixed')).toHaveText('Mixed');
  await panel(page).locator('[data-act="hard"]').click();
  expect(await choices(page, 'formats', ids)).toEqual(['hard', 'hard', 'hard']);
  await panel(page).locator('#bookh').press('ArrowRight');
  const heights = await choices(page, 'heights', ids);
  expect(new Set(heights).size).toBe(1);
  await expect(panel(page).locator('.mixed')).toHaveCount(0);
  await page.locator('#undo').click();
  expect(await choices(page, 'heights', ids)).toEqual([null, null, null]);
  await page.locator('#undo').click();
  expect(await choices(page, 'formats', ids)).toEqual(['hard', null, null]);
});

test('Escape closes the panel first, then clears the selection', async ({page}) => {
  await library(page);
  await pick(page);
  await page.locator('#stylebtn').click();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(page.locator('#wall .book.selected')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(page.locator('#wall .book.selected')).toHaveCount(0);
  await expect(page.locator('#stylebtn')).toHaveCount(0);
});

test('opening one book closes the panel, and undoing a move still works after a bulk change', async ({page}) => {
  await library(page);
  const ids = await pick(page);
  await page.locator('#stylebtn').click();
  await panel(page).locator('[data-shuffle="font"]').click();
  const fonts = await choices(page, 'designs', ids);
  expect(new Set(fonts.map(d => d.font)).size).toBe(1);
  await shelf(page, 0, 0).locator('.book').nth(5).click();
  await expect(panel(page)).toBeHidden();
  await expect(page.locator('#detail')).toBeVisible();
  await page.locator('#detail [data-act="right"]').click();
  await page.locator('#undo').click();
  expect(await choices(page, 'designs', ids)).toEqual(fonts);
  await page.locator('#undo').click();
  expect((await stored(page)).designs).toEqual({});
});
