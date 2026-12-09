/* v0.0.27: spacing between title and author, seven steps from tight to wide, on spines and (where it applies) covers. */
import {test, expect, open, library, book, shelf, stored, KEYS} from './helpers.js';
import {csv, records, idOf} from './fixtures.js';

const rows = records(8);
const ids = rows.map(idOf);
const seeded = designs => ({[KEYS.csv]: csv(rows), [KEYS.layout]: {cases: [], cart: ids, designs}});
const setStep = (page, sel, n) => page.locator(sel).evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); }, n);
/* vertical space between the title text and the author text on a spine (first and last text, top to bottom) */
const spineGap = (page, id) => book(page, id).evaluate(el => {
  const r = [...el.querySelectorAll('span')].map(s => s.getBoundingClientRect()).sort((a, b) => a.top - b.top);
  return r[r.length - 1].top - r[0].bottom;
});
/* the same on the open cover: top of the author line less the bottom of the title */
const coverGap = page => page.locator('#detail .cover').evaluate(el => {
  const t = el.querySelector('.ct').getBoundingClientRect(), a = el.querySelector('.ca span').getBoundingClientRect();
  return a.top - t.bottom;
});
const coverTop = page => page.locator('#detail .cover').evaluate(el => {
  const t = el.querySelector('.ct').getBoundingClientRect(), c = el.getBoundingClientRect();
  return (t.top - c.top) / c.height;
});
const classic = {spineMotif: 'classic', spineType: 'side', spineAuthor: 'short', spineOrder: 'below'};

test('spine: tight, usual and wide give a smaller, the usual and a larger gap; saved; Reset returns to usual', async ({page}) => {
  /* a short title ("Onyx"): one that fills its space has nothing to tighten into */
  await open(page, seeded({[ids[3]]: classic}));
  const id = ids[3];
  const usual = await spineGap(page, id);
  await book(page, id).click();
  const slider = page.locator('#detail #bookgap');
  await expect(slider).toHaveAttribute('max', '6');
  await expect(slider).toHaveValue('3');
  await expect(page.locator('#detail [data-act="autogap"]')).toBeDisabled();

  await setStep(page, '#detail #bookgap', 0);
  const tight = await spineGap(page, id);
  expect(tight).toBeLessThan(usual);
  expect((await stored(page)).gaps[id]).toBe(0);
  await setStep(page, '#detail #bookgap', 6);
  const wide = await spineGap(page, id);
  expect(wide).toBeGreaterThan(usual);
  /* in-between steps are in between */
  await setStep(page, '#detail #bookgap', 2);
  expect(await spineGap(page, id)).toBeLessThan(usual);
  await setStep(page, '#detail #bookgap', 4);
  expect(await spineGap(page, id)).toBeGreaterThan(usual);

  await setStep(page, '#detail #bookgap', 6);
  await page.reload();
  expect((await stored(page)).gaps[id]).toBe(6);
  await book(page, id).click();
  await expect(page.locator('#detail #bookgap')).toHaveValue('6');
  await page.locator('#detail [data-act="autogap"]').click();
  expect((await stored(page)).gaps ?? {}).toEqual({});
  expect(await spineGap(page, id)).toBeCloseTo(usual, 1);
});

test('spine: the usual step does not move anything; author above the title works the same way', async ({page}) => {
  await open(page, seeded({[ids[0]]: {...classic, spineOrder: 'above'}}));
  const id = ids[0];
  const before = await book(page, id).evaluate(el => el.innerHTML);
  await book(page, id).click();
  await setStep(page, '#detail #bookgap', 6);
  const wide = await spineGap(page, id);
  await setStep(page, '#detail #bookgap', 3);
  expect(await book(page, id).evaluate(el => el.innerHTML)).toBe(before);
  expect(wide).toBeGreaterThan(await spineGap(page, id));
});

test('windowed spine: the rule stays between the title and the author at every step', async ({page}) => {
  await open(page, seeded({[ids[0]]: {spineMotif: 'window', spineType: 'side', spineAuthor: 'short'}}));
  const id = ids[0];
  await book(page, id).click();
  for (const step of [0, 1, 3, 5, 6]) {
    await setStep(page, '#detail #bookgap', step);
    const r = await book(page, id).evaluate(el => {
      const texts = [...el.querySelectorAll('span')].map(s => s.getBoundingClientRect()).sort((a, b) => a.top - b.top);
      const rule = [...el.querySelectorAll('div')].filter(d => d.style.opacity === '0.5').map(d => d.getBoundingClientRect())[0];
      return {titleEnd: texts[0].bottom, authorStart: texts[texts.length - 1].top, rule: rule.top};
    });
    expect(r.rule, 'step ' + step).toBeGreaterThanOrEqual(r.titleEnd - .5);
    expect(r.rule, 'step ' + step).toBeLessThanOrEqual(r.authorStart + .5);
  }
});

test('windowed cover: tight pulls the title and author together; author-first moves the title; other covers and no-author spines grey it out', async ({page}) => {
  await open(page, seeded({[ids[0]]: {coverMotif: 'e5'}, [ids[1]]: {coverType: 'author', coverMotif: 'p0'}, [ids[2]]: {coverType: 'centred', coverMotif: 'p0', spineAuthor: 'none'}}));
  await book(page, ids[0]).click();
  const usual = await coverGap(page);
  const words = () => page.locator('#detail .cover .ct').textContent();
  const title = await words();
  expect(title.toLowerCase()).toContain('lighthouse');
  await setStep(page, '#detail #bookgap', 0);
  expect(await coverGap(page)).toBeLessThan(usual - 5);
  expect(await words()).toBe(title);
  await setStep(page, '#detail #bookgap', 6);
  expect(await coverGap(page)).toBeGreaterThanOrEqual(usual);
  expect(await words()).toBe(title);
  await page.keyboard.press('Escape');

  await book(page, ids[1]).click();
  const top = await coverTop(page);
  await setStep(page, '#detail #bookgap', 6);
  expect(await coverTop(page)).toBeGreaterThan(top);
  await setStep(page, '#detail #bookgap', 0);
  expect(await coverTop(page)).toBeLessThan(top);
  await page.keyboard.press('Escape');

  await book(page, ids[2]).click();
  await expect(page.locator('#detail #bookgap')).toBeDisabled();
});

test('several books: one Undo step, Mixed when they differ, and the style brush copies it', async ({page}) => {
  await open(page, seeded({[ids[0]]: classic, [ids[1]]: classic, [ids[2]]: classic}));
  await book(page, ids[0]).click();
  await setStep(page, '#detail #bookgap', 1);
  await page.keyboard.press('Escape');
  for (const id of ids.slice(0, 3)) await book(page, id).click({modifiers: ['ControlOrMeta']});
  await page.locator('#stylebtn').click();
  const panel = page.locator('#restyle');
  await expect(panel.locator('.gapsize .mixed')).toHaveText('Mixed');
  await setStep(page, '#restyle #bookgap', 5);
  expect(Object.values((await stored(page)).gaps)).toEqual([5, 5, 5]);
  await page.locator('#undo').click();
  const after = (await stored(page)).gaps;
  expect(after[ids[0]]).toBe(1);
  expect(Object.keys(after)).toEqual([ids[0]]);
});

test('a library saved before spacing existed loads unchanged, and bad values are ignored', async ({page}) => {
  await open(page, seeded({[ids[0]]: classic}));
  const before = await spineGap(page, ids[0]);
  await open(page, {[KEYS.csv]: csv(rows), [KEYS.layout]: {cases: [], cart: ids, designs: {[ids[0]]: classic}, gaps: {[ids[0]]: 99, [ids[1]]: 2.5, [ids[2]]: 3, [ids[3]]: 'x', [ids[4]]: 5}}});
  expect(await spineGap(page, ids[0])).toBeCloseTo(before, 1);
  await book(page, ids[4]).click();
  await expect(page.locator('#detail #bookgap')).toHaveValue('5');
  await page.keyboard.press('Escape');
  await book(page, ids[0]).click();
  await setStep(page, '#detail #bookgap', 4);
  const g = (await stored(page)).gaps;
  expect(g[ids[0]]).toBe(4);
  expect(g[ids[4]]).toBe(5);
  for (const bad of [ids[1], ids[2], ids[3]]) expect(g[bad]).toBeUndefined();
});

test('the style brush copies spacing, and leaves it alone when that part is switched off', async ({page}) => {
  await open(page, seeded({[ids[0]]: classic, [ids[1]]: classic, [ids[2]]: classic}));
  await book(page, ids[0]).click();
  await setStep(page, '#detail #bookgap', 5);
  await page.locator('#detail [data-act="copy"]').click();
  await page.locator('#brush [data-brush="gap"]').click();
  await book(page, ids[1]).click();
  expect((await stored(page)).gaps[ids[1]]).toBeUndefined();
  await page.locator('#brush [data-brush="gap"]').click();
  await book(page, ids[2]).click();
  expect((await stored(page)).gaps[ids[2]]).toBe(5);
});
