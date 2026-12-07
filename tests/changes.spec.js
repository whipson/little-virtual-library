/* Less travelled ways of changing the library, each checked against what ends up saved. */
import {test, expect, open, library, importCSV, stored, book, shelf, slot, menu, arrange, KEYS} from './helpers.js';
import {csv, records, idOf} from './fixtures.js';

const rows = records();
const everywhere = layout => [...layout.cases.flatMap(c => c.shelves.flat()), ...layout.cart];

async function addBook(page, title) {
  await page.locator('#addbook').click();
  await page.locator('#a-title').fill(title);
  await page.locator('#a-author').fill('Ivy Penn');
  await page.locator('#addform button[type="submit"]').click();
  await expect(page.locator('#addstatus')).toContainText('Added');
  await page.locator('#addclose').click();
}

test('arranging adds bookcases when there are too few, and they keep their books', async ({page}) => {
  /* one small bookcase, with every book still unshelved */
  await open(page, {[KEYS.csv]: csv(), [KEYS.layout]: {cases: [{width: 400, shelves: [[], []]}], cart: rows.map(idOf)}});
  await arrange(page, 'title');
  const after = await stored(page);
  expect(after.cases.length).toBeGreaterThan(1);
  expect(after.cart).toEqual([]);
  expect(new Set(everywhere(after)).size).toBe(60);
  await expect(page.locator('#wall .book')).toHaveCount(60);
});

test('the first CSV shelves everything even after books were added by hand', async ({page}) => {
  await open(page);
  await addBook(page, 'Early Bird');
  await importCSV(page, csv(rows.slice(0, 8)));
  await expect(page.locator('#count')).toHaveText('9 books');
  const layout = await stored(page);
  expect(layout.cart).toEqual([]);
  expect(everywhere(layout)).toHaveLength(9);
});

test('undo keeps a book added after the step being undone', async ({page}) => {
  await library(page, rows.slice(0, 8));
  const start = (await stored(page)).cases[0].shelves[0];
  await book(page, start[0]).click();
  await page.locator('#detail [data-act="right"]').click();
  await addBook(page, 'Late Arrival');
  await page.locator('#undo').click();
  const layout = await stored(page);
  expect(layout.cases[0].shelves[0]).toEqual(start);
  expect(layout.cart).toEqual(['t:late arrival|ivy penn']);
});

test('removing the only book empties the library', async ({page}) => {
  await open(page);
  await addBook(page, 'Only One');
  await book(page, 't:only one|ivy penn').click();
  await page.locator('#detail [data-act="delete"]').click();
  await page.locator('#detail [data-act="delete"]').click();
  await expect(page.locator('#empty')).toBeVisible();
  await expect(page.locator('#wall .case')).toHaveCount(0);
  await expect(page.locator('#undo')).toBeDisabled();
  expect(await stored(page)).toBeNull();
});

test('putting an unshelved book on a shelf from its details', async ({page}) => {
  await library(page, rows.slice(0, 8));
  await addBook(page, 'Waiting');
  await book(page, 't:waiting|ivy penn').click();
  await page.locator('#detail [data-act="place"]').click();
  const layout = await stored(page);
  expect(layout.cart).toEqual([]);
  expect(layout.cases[0].shelves[0].at(-1)).toBe('t:waiting|ivy penn');
});

test('a new placard can be undone at once, and clicking away keeps it', async ({page}) => {
  await library(page, rows.slice(0, 8));
  await expect(page.locator('#undo')).toBeDisabled();
  await slot(page, 0, 0, 0).locator('.add').click();
  await page.keyboard.type('Kept');
  await page.locator('#count').click();
  await expect(slot(page, 0, 0, 0).locator('.placard')).toHaveText('Kept');
  await expect(page.locator('#undo')).toBeEnabled();
  await page.locator('#undo').click();
  expect((await stored(page)).cases[0].placards).toEqual([]);
});

/* make the browser refuse to write one key, as a full store would */
const refuse = (page, key) => page.evaluate(k => {
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (name, value) {
    if (name === k) throw new Error('full');
    return set.call(this, name, value);
  };
}, key);

test('a layout the browser cannot save is reported', async ({page}) => {
  await library(page, rows.slice(0, 8));
  await refuse(page, KEYS.layout);
  await book(page, idOf(rows[0])).click();
  await page.locator('#detail [data-act="hard"]').click();
  await expect(page.locator('#msg')).toHaveText('Could not save the layout in this browser.');
});

test('a CSV the browser cannot keep is reported', async ({page}) => {
  await open(page);
  await refuse(page, KEYS.csv);
  await importCSV(page, csv(rows.slice(0, 8)));
  await expect(page.locator('#msg')).toHaveText('Imported, but the browser could not keep a copy.');
  await expect(page.locator('#wall .book')).toHaveCount(8);
});

test('a restore the browser cannot hold changes nothing', async ({page}) => {
  await library(page, rows.slice(0, 8));
  const before = await stored(page);
  const backup = {app: 'virtual-library', format: 1, csv: csv(rows.slice(0, 3)), added: [], layout: {cases: [], cart: []}};
  await page.locator('#backupfile').setInputFiles({name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup))});
  await refuse(page, KEYS.added);
  await page.locator('#restore').click();
  await expect(page.locator('#msg')).toContainText('Restore failed: this browser could not save');
  await expect(page.locator('#count')).toHaveText('8 books');
  expect(await stored(page)).toEqual(before);
});
