/* v0.0.24: text size, seven steps per book, for the spine and the cover. */
import {test, expect, library, book, stored, shelf} from './helpers.js';

const spineSize = (page, id) => book(page, id).evaluate(el => Math.max(...[...el.querySelectorAll('span')].map(s => parseFloat(getComputedStyle(s).fontSize))));
const coverSize = page => page.locator('#detail .cover .ct').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
const setStep = (page, sel, n) => page.locator(sel).evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); }, n);

test('one book: seven steps change spine and cover text, are saved, and Reset returns to the usual size', async ({page}) => {
  await library(page);
  const id = await shelf(page, 0, 0).locator('.book').first().evaluate(e => e.dataset.id);
  await book(page, id).click();
  const slider = page.locator('#detail #booktext');
  await expect(slider).toHaveAttribute('max', '6');
  await expect(slider).toHaveValue('3');
  await expect(page.locator('#detail [data-act="autotext"]')).toBeDisabled();
  const usual = {spine: await spineSize(page, id), cover: await coverSize(page)};

  await setStep(page, '#detail #booktext', 0);
  expect(await spineSize(page, id)).toBeLessThan(usual.spine * .7);
  expect(await coverSize(page)).toBeLessThan(usual.cover * .7);
  expect((await stored(page)).sizes[id]).toBe(0);

  await setStep(page, '#detail #booktext', 6);
  expect(await spineSize(page, id)).toBeGreaterThanOrEqual(usual.spine);
  expect((await stored(page)).sizes[id]).toBe(6);

  await page.reload();
  expect((await stored(page)).sizes[id]).toBe(6);
  await book(page, id).click();
  await expect(page.locator('#detail #booktext')).toHaveValue('6');

  await page.locator('#detail [data-act="autotext"]').click();
  expect((await stored(page)).sizes ?? {}).toEqual({});
  expect(await spineSize(page, id)).toBeCloseTo(usual.spine, 1);
});

test('several books: one Undo step, and differences read Mixed', async ({page}) => {
  await library(page);
  const books = shelf(page, 0, 0).locator('.book');
  const ids = await books.evaluateAll(els => els.slice(0, 3).map(e => e.dataset.id));
  await book(page, ids[0]).click();
  await setStep(page, '#detail #booktext', 1);
  await page.keyboard.press('Escape');
  for (const id of ids) await book(page, id).click({modifiers: ['ControlOrMeta']});
  await page.locator('#stylebtn').click();
  const panel = page.locator('#restyle');
  await expect(panel.locator('.textsize .mixed')).toHaveText('Mixed');
  await setStep(page, '#restyle #booktext', 5);
  expect(Object.values((await stored(page)).sizes)).toEqual([5, 5, 5]);
  await expect(panel.locator('.textsize .pct')).toHaveText('130%');
  await page.locator('#undo').click();
  const after = (await stored(page)).sizes;
  expect(after[ids[0]]).toBe(1);
  expect(Object.keys(after)).toEqual([ids[0]]);
});

test('a library saved before text size existed loads unchanged, and bad values are ignored', async ({page}) => {
  await library(page);
  const id = await shelf(page, 0, 0).locator('.book').first().evaluate(e => e.dataset.id);
  const before = await spineSize(page, id);
  await page.evaluate(([k, id]) => {
    const l = JSON.parse(localStorage.getItem(k)); l.sizes = {[id]: 99}; localStorage.setItem(k, JSON.stringify(l));
  }, ['virtual-library-v3', id]);
  await page.reload();
  expect(await spineSize(page, id)).toBeCloseTo(before, 1);
  expect((await stored(page)).sizes ?? {}).toEqual({});
});
