/* v0.0.35: a texture per book, offered by format. */
import {test, expect, library, book, stored, shelf} from './helpers.js';

const pick = (page, sel, value) => page.locator(sel).selectOption(value);
const layers = (page, id) => book(page, id).evaluate(el => getComputedStyle(el, '::after').backgroundImage);
const first = (page, n) => shelf(page, 0, 0).locator('.book').evaluateAll((els, n) => els.slice(0, n).map(e => e.dataset.id), n);

test('one book: textures follow the format, show on spine and cover, and are saved', async ({page}) => {
  await library(page);
  const [id] = await first(page, 1);
  expect((await stored(page)).textures).toBeUndefined();
  await book(page, id).click();
  const select = page.locator('#detail #d-texture');
  await expect(select.locator('option')).toHaveText(['Matte', 'Glossy']);
  const matte = await layers(page, id);

  await pick(page, '#detail #d-texture', 'gloss');
  await expect(book(page, id)).toHaveClass(/tex-gloss/);
  expect(await layers(page, id)).not.toBe(matte);
  await expect(page.locator('#detail .cover .grain.tex-gloss')).toHaveCount(1);

  /* a hardcover offers its own list; the softcover choice comes back with the format */
  await page.locator('#detail [data-act="hard"]').click();
  await expect(select.locator('option')).toHaveText(['Smooth', 'Cloth', 'Linen', 'Leather']);
  await expect(select).toHaveValue('smooth');
  await expect(page.locator('#detail .cover .grain')).toHaveCount(0);
  await page.locator('#detail [data-act="soft"]').click();
  await expect(select).toHaveValue('gloss');

  await page.locator('#detail [data-act="hard"]').click();
  await pick(page, '#detail #d-texture', 'leather');
  await page.reload();
  await expect(book(page, id)).toHaveClass(/tex-leather/);
  expect((await stored(page)).textures[id]).toBe('leather');

  await book(page, id).click();
  await pick(page, '#detail #d-texture', 'smooth');
  expect((await stored(page)).textures).toBeUndefined();
});

test('several books: needs one format, one Undo step, and the brush copies it', async ({page}) => {
  await library(page);
  const [a, b, c] = await first(page, 3);
  await book(page, a).click();
  await page.locator('#detail [data-act="hard"]').click();
  await page.keyboard.press('Escape');
  for (const id of [a, b]) await book(page, id).click({modifiers: ['ControlOrMeta']});
  await page.locator('#stylebtn').click();
  await expect(page.locator('#restyle #s-texture')).toBeDisabled();
  await page.locator('#restyle [data-act="hard"]').click();
  await pick(page, '#restyle #s-texture', 'linen');
  expect((await stored(page)).textures).toEqual({[a]: 'linen', [b]: 'linen'});
  await page.locator('#undo').click();
  expect((await stored(page)).textures).toBeUndefined();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

  await book(page, a).click();
  await pick(page, '#detail #d-texture', 'cloth');
  await page.locator('#detail [data-act="copy"]').click();
  await book(page, c).click();
  await expect(book(page, c)).toHaveClass(/hard/);
  await expect(book(page, c)).toHaveClass(/tex-cloth/);
});
