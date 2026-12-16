/* What is saved, and what must keep loading: browser storage, CSV import, backups and old layouts. */
import {readFile} from 'node:fs/promises';
import {test, expect, open, library, importCSV, stored, book, shelf, menu, outline, flatShelves, KEYS} from './helpers.js';
import {csv, records, idOf} from './fixtures.js';

const rows = records();
const shelved = layout => layout.cases.flatMap(c => c.shelves.flat());

test('first import saves the layout, shelved by author', async ({page}) => {
  await library(page);
  const layout = await stored(page);
  expect(JSON.stringify(layout, null, 1) + '\n').toMatchSnapshot('layout-first-import.json');
  expect(await page.evaluate(k => localStorage.getItem(k), KEYS.csv)).toBe(csv());
});

test('a reload shows the same wall and changes nothing saved', async ({page}) => {
  await library(page);
  const before = {wall: await outline(page, '#wall'), layout: await stored(page)};
  await page.reload();
  await expect(page.locator('#wall .book').first()).toBeVisible();
  expect(await outline(page, '#wall')).toBe(before.wall);
  expect(await stored(page)).toEqual(before.layout);
});

test('importing again keeps the arrangement and unshelves new books', async ({page}) => {
  await library(page, rows.slice(0, 40));
  const before = shelved(await stored(page));
  await importCSV(page, csv(rows));
  await expect(page.locator('#msg')).toHaveText('Imported 60 books, 20 unshelved.');
  const after = await stored(page);
  expect(shelved(after)).toEqual(before);
  expect(after.cart).toHaveLength(20);
});

test('a CSV with a missing column is refused and nothing changes', async ({page}) => {
  await library(page);
  const before = await stored(page);
  await importCSV(page, 'Title,Author\nX,Y\n');
  await expect(page.locator('#msg')).toContainText('Import failed. Missing column(s)');
  expect(await stored(page)).toEqual(before);
});

async function addBook(page, fields) {
  await page.locator('#addbook').click();
  for (const [id, value] of Object.entries(fields)) await page.locator('#a-' + id).fill(value);
  await page.locator('#addform button[type="submit"]').click();
}

test('adding by hand, refusing a duplicate, surviving a re-import, removing', async ({page}) => {
  await library(page);
  const mine = {title: 'Hand Made', author: 'Ivy Penn', pages: '321', pub: '-44', read: '2026-02-03'};
  await addBook(page, mine);
  await expect(page.locator('#msg')).toHaveText('Added Hand Made to Unshelved.');
  expect(await stored(page, KEYS.added)).toEqual([{Title: 'Hand Made', Author: 'Ivy Penn', 'Publication Year': '-44', 'Page Count': '321', 'Date Read': '2026/02/03', 'Star Rating': ''}]);
  const id = 't:hand made|ivy penn';
  expect((await stored(page)).cart).toEqual([id]);
  await addBook(page, mine);
  await expect(page.locator('#addstatus')).toContainText('already in your library');
  await importCSV(page);
  await expect(page.locator('#count')).toHaveText('61 books');
  await book(page, id).click();
  await expect(page.locator('#detail')).toContainText('44 BCE');
  await page.locator('#detail [data-act="delete"]').click();
  await expect(page.locator('#count')).toHaveText('61 books');
  await page.locator('#detail [data-act="delete"]').click();
  await expect(page.locator('#count')).toHaveText('60 books');
  expect(await stored(page, KEYS.added)).toEqual([]);
  expect((await stored(page)).cart).toEqual([]);
});

test('a first book added to an empty library creates a bookcase', async ({page}) => {
  await open(page);
  await addBook(page, {title: 'Only One', author: 'A. Writer'});
  await expect(page.locator('#cartbooks .book')).toHaveCount(1);
  await expect(page.locator('#wall .case')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#cartbooks .book')).toHaveCount(1);
});

async function backUp(page) {
  const download = page.waitForEvent('download');
  await menu(page, 'backup');
  return JSON.parse(await readFile(await (await download).path(), 'utf8'));
}
async function chooseBackup(page, data) {
  const buffer = Buffer.from(typeof data === 'string' ? data : JSON.stringify(data));
  await page.locator('#backupfile').setInputFiles({name: 'backup.json', mimeType: 'application/json', buffer});
}

/* a format 1 file written out by hand, so a change to the writer cannot hide a change to the reader */
const backup = {
  app: 'virtual-library', format: 1, saved: '2026-01-05T12:00:00.000Z', csv: csv(rows.slice(0, 6)),
  added: [{Title: 'From Backup', Author: 'Old Friend', 'Publication Year': '', 'Page Count': '200', 'Date Read': '', 'Star Rating': '4'}],
  layout: {
    cases: [{id: 'c1', name: 'Favourites', material: 'walnut', finish: 'natural', trim: ['crown'], width: 400, locked: true,
      shelves: [[idOf(rows[1]), idOf(rows[0])], [], ['t:from backup|old friend']], placards: [{r: 1, slot: 2, text: 'Keepers'}]}],
    cart: [idOf(rows[2])], variants: {}, formats: {[idOf(rows[0])]: 'hard'}, heights: {[idOf(rows[0])]: 200},
    designs: {[idOf(rows[0])]: {pal: 'Red 1', spineMotif: 'arch'}}, keys: {}
  },
  cartClosed: true
};

test('a format 1 backup restores into a fresh browser', async ({page}) => {
  await open(page);
  await chooseBackup(page, backup);
  await expect(page.locator('#msg')).toHaveText('Restored 7 books from the backup of 2026-01-05.');
  await expect(page.locator('.plate')).toContainText('Favourites');
  await expect(page.locator('.placard')).toHaveText('Keepers');
  await expect(book(page, idOf(rows[0]))).toHaveClass(/hard/);
  await expect(page.locator('#cartbooks')).toBeHidden();
  const layout = await stored(page);
  expect(layout.heights).toEqual(backup.layout.heights);
  expect(layout.formats).toEqual(backup.layout.formats);
  expect(layout.designs).toEqual(backup.layout.designs);
  expect(layout.cases[0].shelves[0]).toEqual([idOf(rows[1]), idOf(rows[0])]);
  /* books the backup's layout does not mention end up unshelved */
  expect(layout.cart).toEqual([idOf(rows[2]), idOf(rows[3]), idOf(rows[4]), idOf(rows[5])]);
});

test('backing up then restoring gives the same library', async ({page, browser}) => {
  await library(page);
  await page.locator('.plate').first().click();
  await page.locator('#cname').fill('Round trip');
  await page.locator('#cname').press('Enter');
  const file = await backUp(page);
  expect(file).toMatchObject({app: 'virtual-library', format: 1, csv: csv(), added: [], cartClosed: false});
  const fresh = await (await browser.newContext()).newPage();
  await flatShelves(fresh);
  await open(fresh);
  await chooseBackup(fresh, file);
  await expect(fresh.locator('#count')).toHaveText('60 books');
  expect(await stored(fresh)).toEqual(await stored(page));
  await fresh.context().close();
});

test('replacing a library needs a second click', async ({page}) => {
  await library(page);
  await chooseBackup(page, backup);
  await expect(page.locator('#restore')).toHaveText('Replace library?');
  await expect(page.locator('#count')).toHaveText('60 books');
  await page.locator('#restore').click();
  await expect(page.locator('#count')).toHaveText('7 books');
});

test('closing the menu cancels a waiting restore', async ({page}) => {
  await library(page);
  await chooseBackup(page, backup);
  await page.locator('#menubtn').click();
  await expect(page.locator('#msg')).toHaveText('Restore cancelled.');
  await expect(page.locator('#count')).toHaveText('60 books');
});

test('a damaged or foreign backup changes nothing', async ({page}) => {
  await library(page);
  const before = await stored(page);
  for (const [data, message] of [['not json', 'not a backup file'], [{app: 'other'}, 'not a backup file'],
    [{...backup, format: 2}, 'newer version'], [{...backup, layout: {cases: 'x'}}, 'damaged']]) {
    await chooseBackup(page, data);
    await expect(page.locator('#msg')).toContainText(message);
    expect(await stored(page)).toEqual(before);
  }
});

test('a v0.0.2 layout (three long shelves) is cut into bookcases', async ({page}) => {
  const ids = rows.map(idOf);
  await open(page, {[KEYS.csv]: csv(), [KEYS.old]: {shelves: [ids.slice(0, 25), ids.slice(25, 40), ids.slice(40, 50)]}});
  await expect(page.locator('#count')).toHaveText('60 books');
  const layout = await stored(page);
  expect(layout.cases.length).toBeGreaterThan(1);
  for (const [r, expected] of [[0, ids.slice(0, 25)], [1, ids.slice(25, 40)], [2, ids.slice(40, 50)]])
    expect(layout.cases.flatMap(c => c.shelves[r])).toEqual(expected);
  expect(layout.cart).toEqual(ids.slice(50));
});

test('v0.0.3 single finishes carry over', async ({page}) => {
  const cases = ['sage', 'walnut', 'white'].map(finish => ({name: finish, finish, width: 600, shelves: [[], [], []]}));
  await open(page, {[KEYS.csv]: csv(), [KEYS.layout]: {cases, cart: []}});
  await expect(page.locator('.plate')).toHaveCount(3);
  expect((await stored(page)).cases.map(c => [c.material, c.finish])).toEqual([['mdf', 'sage'], ['walnut', 'natural'], ['mdf', 'chalk']]);
});

test('saved book ids follow title and author when a Book Id appears', async ({page}) => {
  await library(page, rows.slice(0, 8));
  const before = (await stored(page)).cases[0].shelves.flat();
  const withIds = csv(rows.slice(0, 8)).trim().split('\n').map((l, i) => l + ',' + (i ? 100 + i : 'Book Id')).join('\n');
  await importCSV(page, withIds);
  await expect(page.locator('#msg')).toHaveText('Imported 8 books.');
  const after = (await stored(page)).cases[0].shelves.flat();
  expect(after).toHaveLength(before.length);
  expect(after.every(id => /^g:1\d\d$/.test(id))).toBe(true);
});

test('folding the unshelved section is remembered', async ({page}) => {
  await library(page);
  await page.locator('#cartbar').click();
  await expect(page.locator('#cartbar')).toHaveAttribute('aria-expanded', 'false');
  await page.reload();
  await expect(page.locator('#cartbar')).toHaveAttribute('aria-expanded', 'false');
});
