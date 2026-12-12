/* v0.0.21: author name and position, black and white palettes, the Editions designs, and two phone fixes. */
import {test, expect, open, library, book, stored, KEYS} from './helpers.js';
import {csv, records, idOf} from './fixtures.js';
import {PARTS, PALETTES} from '../src/designs.js';

const rows = records(8);
const ids = rows.map(idOf);
const seeded = designs => ({[KEYS.csv]: csv(rows), [KEYS.layout]: {cases: [], cart: ids, designs}});
const textBoxes = (page, id) => book(page, id).evaluate(el => [...el.querySelectorAll('span')].map(s => {
  const r = s.getBoundingClientRect();
  return {text: s.textContent, top: r.top};
}));

test('new design parts and options are offered', async ({page}) => {
  await library(page, rows);
  await book(page, ids[0]).click();
  await page.locator('#detail summary').click();
  await expect(page.locator('#d-spineType option')).toHaveText(['Sideways', 'Spaced capitals', 'Stacked']);
  await expect(page.locator('#d-spineAuthor option')).toHaveText(['Full name', 'Initial and surname', 'Surname only', 'Initials', 'No author']);
  await expect(page.locator('#d-spineName')).toHaveCount(0);
  await expect(page.locator('#d-spineOrder option')).toHaveText(['Below the title', 'Above the title']);
  await expect(page.locator('#d-spineMotif option', {hasText: 'Black classic'})).toHaveCount(1);
  await expect(page.locator('#d-coverMotif option', {hasText: 'Clothbound foliage'})).toHaveCount(1);
  await page.locator('#detail [data-act="swatches"]').click();
  await expect(page.locator('[data-pal="Black with white"]')).toBeVisible();
  await expect(page.locator('[data-pal="White with black"]')).toBeVisible();
  expect(PALETTES.filter(p => p.group === 'Clothbound')).toHaveLength(6);
});

test('black and white palettes and their reverses: all can be chosen, and earlier ones keep their places (v0.0.34)', async ({page}) => {
  const mono = PALETTES.filter(p => p.group === 'Monochrome');
  expect(mono.map(p => p.key).slice(0, 2)).toEqual(['Black with white', 'White with black']);
  expect(mono.map(p => p.key)).toEqual([
    'Black with white', 'White with black', 'Black with red', 'Black with gold', 'Black with emerald', 'Black with cobalt', 'Black with orange', 'Black with pink',
    'White with red', 'White with blue', 'White with green', 'White with orange', 'White with pink', 'White with teal',
    'Red with black', 'Gold with black', 'Emerald with black', 'Cobalt with black', 'Orange with black', 'Pink with black',
    'Red with white', 'Blue with white', 'Green with white', 'Orange with white', 'Pink with white', 'Teal with white']);
  /* each reverse swaps the two colours of its partner */
  for (const p of mono.slice(2, 14)) {
    const [ground, colour] = p.key.split(' with ');
    const name = colour[0].toUpperCase() + colour.slice(1) + ' with ' + ground.toLowerCase();
    const back = mono.find(q => q.key === name);
    expect([back.bg, back.fg]).toEqual([p.fg, p.bg]);
  }
  expect(new Set(PALETTES.map(p => p.key)).size).toBe(PALETTES.length);
  /* one of the two colours is always black or white */
  for (const p of mono) {
    expect([p.bg, p.fg].some(c => ['#0e0e0e', '#f8f6f0'].includes(c))).toBe(true);
    /* two colours only: the ground and one other, used for the text and the accent alike */
    expect(p.fg).toBe(p.ac);
    expect(p.fg).not.toBe(p.bg);
  }
  await library(page, rows);
  await book(page, ids[0]).click();
  await page.locator('#detail summary').click();
  await page.locator('#detail [data-act="swatches"]').click();
  await expect(page.locator('#detail .chips h4')).toHaveText(['Black with colour', 'Colour with black', 'White with colour', 'Colour with white', 'Clothbound', 'Bold', 'Classic', 'Contemporary']);
  await expect(page.locator('#detail .chips button')).toHaveCount(PALETTES.length);
  for (const p of mono) await expect(page.locator(`[data-pal="${p.key}"]`)).toBeVisible();
  await page.locator('[data-pal="Black with cobalt"]').click();
  await expect(page.locator('#detail [data-act="swatches"]')).toContainText('Black with cobalt');
  expect((await stored(page)).designs[ids[0]].pal).toBe('Black with cobalt');
  /* the swatches stay open for the next choice */
  await page.locator('[data-pal="White with teal"]').click();
  expect((await stored(page)).designs[ids[0]].pal).toBe('White with teal');
});

test('spine typesetting and author name are separate pickers, in that order (v0.0.25)', async ({page}) => {
  await library(page, rows);
  await book(page, ids[0]).click();
  await page.locator('#detail summary').click();
  await expect(page.locator('#d-spineType optgroup')).toHaveCount(0);
  const order = await page.locator('#detail .parts [data-part^="spine"]').evaluateAll(els => els.map(e => e.dataset.part));
  expect(order).toEqual(['spineType', 'spineAuthor', 'spineOrder', 'spineMotif']);
});

test('full author name and author above the title', async ({page}) => {
  const id = ids[0]; /* Ada Quill */
  await open(page, seeded({}));
  const before = await textBoxes(page, id);
  expect(before.map(t => t.text).join(' ')).toMatch(/A\.\s*Quill/i);

  await book(page, id).click();
  await page.locator('#detail summary').click();
  await page.locator('#d-spineMotif').selectOption('classic');
  await page.locator('#d-spineAuthor').selectOption('full');
  await page.locator('#detail .x').click();
  const full = await textBoxes(page, id);
  expect(full.map(t => t.text).join(' ')).toMatch(/Ada Quill|Ada\s*Quill/i);
  const below = full.find(t => /Quill/i.test(t.text)), title = full.find(t => /Lighthouse/i.test(t.text));
  expect(below.top).toBeGreaterThan(title.top);

  await book(page, id).click();
  await page.locator('#d-spineOrder').selectOption('above');
  await page.locator('#detail .x').click();
  const above = await textBoxes(page, id);
  const a = above.find(t => /Quill/i.test(t.text)), t = above.find(x => /Lighthouse/i.test(x.text));
  expect(a.top).toBeLessThan(t.top);
  const saved = (await stored(page)).designs[id];
  expect(saved).toMatchObject({spineAuthor: 'full', spineOrder: 'above'});
});

test('every pre-v0.0.25 typesetting becomes the typesetting and author name that drew the same spine', async ({page}) => {
  const old = {side: ['side', 'short'], surname: ['side', 'surname'], full: ['side', 'full'], caps: ['caps', 'short'], capsfull: ['caps', 'full'], initials: ['side', 'initials'], title: ['side', 'none'], stacked: ['stacked', 'none'], stackedby: ['stacked', 'short']};
  const keys = Object.keys(old);
  const more = records(keys.length + 3), ids2 = more.map(idOf);
  const designs = Object.fromEntries(keys.map((k, i) => [ids2[i], {spineType: k}]));
  /* a v0.0.21 full-name choice, alone and with spaced capitals, and a design with no typesetting at all */
  designs[ids2[keys.length]] = {spineName: 'full'};
  designs[ids2[keys.length + 1]] = {spineName: 'full', spineType: 'caps'};
  designs[ids2[keys.length + 2]] = {spineName: 'short', spineOrder: 'above'};
  await open(page, {[KEYS.csv]: csv(more), [KEYS.layout]: {cases: [], cart: ids2, designs}});
  await expect(page.locator('#cartbooks .book')).toHaveCount(ids2.length);
  const want = keys.map(k => old[k]).concat([['side', 'full'], ['caps', 'full']]);
  for (const [i, [type, name]] of want.entries()) {
    await book(page, ids2[i]).press('Enter');
    if (i === 0) await page.locator('#detail summary').click(); /* the section stays open from one book to the next */
    await expect(page.locator('#d-spineType'), keys[i]).toHaveValue(type);
    await expect(page.locator('#d-spineAuthor'), keys[i]).toHaveValue(name);
    await page.keyboard.press('Escape');
  }
  const saved = (await stored(page)).designs[ids2[keys.length + 2]];
  expect(saved).toEqual({spineOrder: 'above'});
});

test('a library saved by v0.0.25 is not upgraded again, and the two choices combine freely', async ({page}) => {
  const id = ids[0];
  /* stacked with the dealt author name (initial and surname) must stay stacked with an author, not become title only */
  await open(page, {[KEYS.csv]: csv(rows), [KEYS.layout]: {cases: [], cart: ids, designsV: 2, designs: {[id]: {spineType: 'stacked', spineMotif: 'classic'}, [ids[1]]: {spineType: 'caps', spineAuthor: 'initials', spineMotif: 'classic'}}}});
  const stackedText = (await textBoxes(page, id)).map(t => t.text).join(' ');
  expect(stackedText).toMatch(/Quill/i);
  await book(page, id).click();
  await page.locator('#detail summary').click();
  await expect(page.locator('#d-spineType')).toHaveValue('stacked');
  await expect(page.locator('#d-spineAuthor')).toHaveValue('short');
  await page.locator('#d-spineAuthor').selectOption('full');
  await page.locator('#detail .x').click();
  expect((await textBoxes(page, id)).map(t => t.text).join(' ')).toMatch(/Ada\s*Quill/i);
  expect((await stored(page)).designsV).toBe(2);
  const initials = (await textBoxes(page, ids[1])).map(t => t.text).join(' ');
  expect(initials).not.toMatch(/Quill|Ada|Bartholomew/i);
  await book(page, id).click();
  await page.locator('#d-spineAuthor').selectOption('none');
  await page.locator('#detail .x').click();
  expect((await textBoxes(page, id)).map(t => t.text).join(' ')).not.toMatch(/Quill|Ada/i);
});

test('author position leaves books with no author on the spine alone', async ({page}) => {
  const id = ids[0];
  await open(page, seeded({[id]: {spineAuthor: 'none'}}));
  const html = await book(page, id).evaluate(el => el.innerHTML);
  await page.evaluate(([k, id]) => {
    const l = JSON.parse(localStorage.getItem(k)); l.designs[id].spineOrder = 'above';
    localStorage.setItem(k, JSON.stringify(l));
  }, [KEYS.layout, id]);
  await page.reload();
  expect(await book(page, id).evaluate(el => el.innerHTML)).toBe(html);
});

test('every Editions motif and palette draws on a spine and a cover', async ({page}) => {
  const spine = PARTS.spineMotif.list.filter(o => o[2] === 'Editions').map(o => o[0]);
  const cover = PARTS.coverMotif.list.filter(o => o[2] === 'Editions').map(o => o[0]);
  const pals = PALETTES.filter(p => p.edition).map(p => p.key);
  expect(spine).toHaveLength(6);
  expect(cover).toHaveLength(6);
  const designs = Object.fromEntries(ids.map((id, i) => [id, {spineMotif: spine[i % 6], coverMotif: cover[i % 6], pal: pals[i % pals.length]}]));
  await open(page, seeded(designs));
  await expect(page.locator('#cartbooks .book')).toHaveCount(ids.length);
  for (const id of ids.slice(0, 5)) {
    await book(page, id).press('Enter');
    await expect(page.locator('#detail .vol svg')).toBeVisible();
    await page.keyboard.press('Escape');
  }
});

test('a library saved before these choices existed loads unchanged', async ({page}) => {
  const old = Object.fromEntries(ids.map(id => [id, {spineMotif: 'chevron', pal: 'Jewel 1'}]));
  await open(page, seeded(old));
  await expect(page.locator('#cartbooks .book')).toHaveCount(ids.length);
  expect((await stored(page)).designs[ids[0]]).toEqual({spineMotif: 'chevron', pal: 'Jewel 1'});
});

test.describe('phone fixes', () => {
  test.describe('on its side', () => {
    test.use({viewport: {width: 852, height: 393}, hasTouch: true, isMobile: true});
    test('the title stays at the top left of the bar', async ({page}) => {
      await library(page, rows);
      const brand = await page.locator('.brand').boundingBox(), bar = await page.locator('.bar').boundingBox();
      expect(brand.y).toBeGreaterThanOrEqual(bar.y);
      expect(brand.y + brand.height).toBeLessThanOrEqual(bar.y + bar.height);
      expect(brand.x).toBeLessThan(40);
      const full = await page.locator('.brand').evaluate(el => el.scrollWidth <= el.clientWidth);
      expect(full).toBe(true);
    });
  });
  test.describe('upright', () => {
    test.use({viewport: {width: 393, height: 852}, hasTouch: true, isMobile: true});
    test('Date read stays clear of Rating', async ({page}) => {
      await library(page, rows);
      await page.locator('#addbook').tap();
      const d = await page.locator('#a-read').boundingBox(), r = await page.locator('#a-rating').boundingBox();
      expect(d.x + d.width).toBeLessThanOrEqual(r.x);
      const panel = await page.locator('#adder').boundingBox();
      expect(d.x + d.width).toBeLessThanOrEqual(panel.x + panel.width);
    });
  });
});

test('stacked with author keeps the author, which stacked title only drops (v0.0.24)', async ({page}) => {
  const id = ids[0]; /* Ada Quill */
  await open(page, seeded({[id]: {spineType: 'stackedby', spineMotif: 'classic'}, [ids[1]]: {spineType: 'stacked', spineMotif: 'classic'}}));
  const withBy = await textBoxes(page, id);
  expect(withBy.map(t => t.text).join(' ')).toMatch(/Quill/i);
  const title = withBy.find(t => /Lighthouse/i.test(t.text)), by = withBy.find(t => /Quill/i.test(t.text));
  expect(by.top).toBeGreaterThan(title.top);
  expect((await textBoxes(page, ids[1])).map(t => t.text).join(' ')).not.toMatch(/Quill|Ada/i);
});

test('cover titles and authors stay inside the frame, however long the word (v0.0.24)', async ({page}) => {
  const id = ids[1]; /* Migratory Teacups, by Bartholomew Fennimore-Oakes */
  for (const [coverMotif, coverType, inset] of [['e5', 'caps', 18], ['e1', 'caps', 15], ['e5', 'centred', 18], ['e5', 'left', 18], ['e3', 'stacked', 15]]) {
    await open(page, seeded({[id]: {coverMotif, coverType}}));
    await book(page, id).click();
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const cover = document.querySelector('#detail .cover').getBoundingClientRect(), k = cover.width / document.querySelector('#detail .cover').offsetWidth;
      return [...document.querySelectorAll('#detail .cover .ct, #detail .cover .ca')].map(el => {
        const g = document.createRange(); g.selectNodeContents(el);
        const q = [...g.getClientRects()].filter(x => x.width > 0);
        return {left: (Math.min(...q.map(x => x.left)) - cover.left) / k, right: (cover.right - Math.max(...q.map(x => x.right))) / k};
      });
    });
    for (const m of r) { expect(m.left, coverMotif + coverType).toBeGreaterThanOrEqual(inset); expect(m.right, coverMotif + coverType).toBeGreaterThanOrEqual(inset); }
  }
});

test('stacked typesetting also stacks the author, one word per line (v0.0.25)', async ({page}) => {
  const id = ids[0]; /* Ada Quill */
  await open(page, {[KEYS.csv]: csv(rows), [KEYS.layout]: {cases: [], cart: ids, designsV: 2, designs: {[id]: {spineType: 'stacked', spineAuthor: 'full', spineMotif: 'classic'}}}});
  const boxes = await textBoxes(page, id);
  const ada = boxes.find(t => /^ada$/i.test(t.text)), quill = boxes.find(t => /^quill$/i.test(t.text));
  expect(ada, 'Ada on its own line').toBeTruthy();
  expect(quill, 'Quill on its own line').toBeTruthy();
  expect(quill.top).toBeGreaterThan(ada.top);
});
