/* What the page looks like, recorded as text from v0.0.15. A rewrite must match these files. */
import {test, expect, open, library, outline, book, KEYS} from './helpers.js';
import {csv, records, idOf} from './fixtures.js';
import {PARTS} from '../src/designs.js';

test('empty library', async ({page}) => {
  await open(page);
  expect(await outline(page, 'body > header')).toMatchSnapshot('empty-header.txt');
  expect(await outline(page, 'body > main')).toMatchSnapshot('empty-room.txt');
});

test('first import: wall and unshelved section', async ({page}) => {
  await library(page);
  expect(await outline(page, '#wall')).toMatchSnapshot('wall.txt');
  expect(await outline(page, '#cart')).toMatchSnapshot('cart.txt');
  expect(await outline(page, '#baybtns')).toMatchSnapshot('bay-buttons.txt');
});

/* One book per option of every design part, so every branch of the drawing code is on screen. */
const parts = ['font', 'pal', 'spineType', 'spineMotif', 'coverType', 'coverMotif'];
/* Pictorial motifs (v0.0.36) are left out too; pictorial.spec.js covers them. */
/* The Editions options (v0.0.21) are left out, and the spine typesettings are the six of v0.0.20, so these snapshots still prove that every earlier design draws as it did; editions.spec.js covers the new ones. */
/* The spine typesettings are seeded as v0.0.20 saved them (no designsV), so this also proves that old saved designs are upgraded to spines that draw as before. */
const FIRST_SIX = ['side', 'surname', 'title', 'stacked', 'caps', 'initials'];
const options = p => p === 'spineType'
  ? FIRST_SIX.map(k => [k])
  : PARTS[p].list.filter(o => o[2] !== 'Editions' && o[2] !== 'Pictorial');
const total = Math.max(...parts.map(p => options(p).length));
const rows = records(total);
const designs = Object.fromEntries(rows.map((row, i) =>
  [idOf(row), Object.fromEntries(parts.map(p => [p, options(p)[i % options(p).length][0]]))]));
const formats = Object.fromEntries(rows.filter((_, i) => i % 3 === 0).map(row => [idOf(row), 'hard']));
const seeded = {[KEYS.csv]: csv(rows), [KEYS.layout]: {cases: [], cart: rows.map(idOf), designs, formats}};

test('every design option on spines', async ({page}) => {
  await open(page, seeded);
  await expect(page.locator('#cartbooks .book')).toHaveCount(total);
  expect(await outline(page, '#cartbooks')).toMatchSnapshot('spines-every-option.txt');
});

test('every design option on covers', async ({page}) => {
  await open(page, seeded);
  test.setTimeout(90_000);
  const covers = [];
  for (const row of rows) {
    /* by keyboard: the open panel can sit over books further along */
    await book(page, idOf(row)).press('Enter');
    covers.push(await outline(page, '#detail .vol'));
  }
  expect(covers.join('\n')).toMatchSnapshot('covers-every-option.txt');
});

test('book details panel, closed and with its design pickers open', async ({page}) => {
  await library(page);
  await book(page, idOf(records()[0])).click();
  expect(await outline(page, '#detail')).toMatchSnapshot('detail.txt');
  await page.locator('#detail summary').click();
  await page.locator('#d-font').click();
  await page.locator('#detail [data-act="swatches"]').click();
  expect(await outline(page, '#detail details')).toMatchSnapshot('detail-design.txt');
});

test('bookcase settings and an ornamented bookcase', async ({page}) => {
  await library(page);
  await page.locator('.plate').first().click();
  expect(await outline(page, '#editor')).toMatchSnapshot('editor.txt');
  for (const t of ['crown', 'dentil', 'arch', 'pilasters', 'corbels', 'beadboard', 'plinth'])
    await page.locator(`#editor [data-trim="${t}"]`).check();
  expect(await outline(page, '#wall .case >> nth=0')).toMatchSnapshot('case-ornamented.txt');
});

test('every material and finish', async ({page}) => {
  test.setTimeout(90_000);
  await library(page, records(6));
  await page.locator('.plate').first().click();
  const seen = [];
  const materials = await page.locator('#cmaterial option').evaluateAll(o => o.map(x => x.value));
  for (const m of materials) {
    await page.locator('#cmaterial').selectOption(m);
    const finishes = await page.locator('#editor [data-finish]').evaluateAll(b => b.map(x => x.dataset.finish));
    for (const f of finishes) {
      await page.locator(`#editor [data-finish="${f}"]`).click();
      /* compared as the browser reads it, not as the code happened to write it */
      const style = await page.locator('#wall .case').first().evaluate(el => {
        const probe = document.createElement('i');
        probe.style.cssText = el.getAttribute('style');
        return [...probe.style].sort().map(p => p + ':' + probe.style.getPropertyValue(p).trim()).join('; ');
      });
      seen.push(`${m} ${f}: ${style}`);
    }
  }
  expect(seen.join('\n') + '\n').toMatchSnapshot('materials.txt');
});

test('spine text stays inside its box', async ({page}) => {
  await open(page, seeded);
  const spilling = await page.evaluate(() => [...document.querySelectorAll('.book span')].filter(s => {
    const box = s.parentNode;
    /* a one-word stacked title is a known problem, noted below */
    if (box.children.length === 1 && !s.style.fontSize) return false;
    return s.offsetWidth > box.clientWidth + 1 || s.offsetHeight > box.clientHeight + 1;
  }).map(s => s.closest('.book').title));
  expect(spilling).toEqual([]);
});

/*
  Known in v0.0.15: when a stacked title is a single word, the text fitting (now fit.js) sets the size on the span,
  which has none to scale, so a word that is too wide stays clipped.
*/
test.fixme('a one-word stacked title is shrunk to fit', () => {});
