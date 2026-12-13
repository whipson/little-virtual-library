/* The Pictorial motifs (v0.0.36). */
import {test, expect, open, book, KEYS} from './helpers.js';
import {csv, records, idOf} from './fixtures.js';
import {PARTS, motifGroups} from '../src/designs.js';

const spine = PARTS.spineMotif.list.filter(o => o[2] === 'Pictorial').map(o => o[0]);
const cover = PARTS.coverMotif.list.filter(o => o[2] === 'Pictorial').map(o => o[0]);
const rows = records(spine.length * 2), ids = rows.map(idOf);
const designs = Object.fromEntries(ids.map((id, i) => [id, {spineMotif: spine[i % spine.length], coverMotif: cover[i % spine.length],
  ...(i >= spine.length ? {spineOrder: 'above', spineAuthor: 'short'} : {})}]));

test('every Pictorial motif draws on a spine and a cover', async ({page}) => {
  expect(spine.length).toBe(13);
  expect(cover.length).toBe(13);
  await open(page, {[KEYS.csv]: csv(rows), [KEYS.layout]: {cases: [], cart: ids, designsV: 2, designs}});
  for (const id of ids) await expect(book(page, id).locator('svg').first()).toBeAttached();
  for (const id of ids.slice(0, spine.length)) {
    await book(page, id).press('Enter');
    expect(await page.locator('#detail .vol svg *').count()).toBeGreaterThan(0);
  }
});

test('every motif is listed under exactly one heading', () => {
  for (const part of ['spineMotif', 'coverMotif']) {
    const shown = motifGroups(part).flatMap(g => g[1].map(o => o[0]));
    expect(shown.slice().sort()).toEqual(PARTS[part].list.map(o => o[0]).sort());
  }
});
