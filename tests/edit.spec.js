/* Editing a book's details (v0.0.33). */
import {test, expect, library, importCSV, stored, book} from './helpers.js';
import {records, csv, idOf} from './fixtures.js';

const rows = records(8), id = idOf(rows[0]);
const openEdit = async (page, which = id) => {
  await book(page, which).click();
  await page.locator('#detail [data-act="edit"]').click();
};
const save = page => page.locator('#addform button[type="submit"]').click();

test('saving an edit changes the book in place and survives a reload and a re-import', async ({page}) => {
  await library(page, rows);
  const before = (await stored(page)).cases;
  await openEdit(page);
  await expect(page.locator('#a-title')).toHaveValue(rows[0][0]);
  await page.locator('#a-title').fill('A New Name');
  await page.locator('#a-read').fill('2001-02-03');
  await page.locator('#a-rating').selectOption('2.5');
  await save(page);
  await expect(page.locator('#detail h2')).toHaveText('A New Name');
  await expect(page.locator('#detail')).toContainText('2001/02/03');
  const saved = await stored(page);
  expect(saved.cases).toEqual(before);
  expect(saved.edits[id]).toEqual({Title: 'A New Name', 'Date Read': '2001/02/03', 'Star Rating': '2.5'});
  await page.reload();
  await expect(book(page, id)).toHaveAttribute('aria-label', 'A New Name, ' + rows[0][2]);
  await importCSV(page, csv(rows));
  await expect(book(page, id)).toHaveAttribute('aria-label', 'A New Name, ' + rows[0][2]);
});

test('saving without changes stores nothing, and closing discards', async ({page}) => {
  await library(page, rows);
  await openEdit(page);
  await save(page);
  expect((await stored(page)).edits).toBeUndefined();
  await page.locator('#detail [data-act="edit"]').click();
  await page.locator('#a-title').fill('Never Kept');
  await page.locator('#addclose').click();
  await expect(page.locator('#detail h2')).toHaveText(rows[0][0]);
  await page.locator('#addbook').click();
  await expect(page.locator('#a-title')).toHaveValue('');
});

test('another book’s title and author are refused', async ({page}) => {
  await library(page, rows);
  await openEdit(page);
  await page.locator('#a-title').fill(rows[1][0]);
  await page.locator('#a-author').fill(rows[1][2]);
  await save(page);
  await expect(page.locator('#addstatus')).toContainText('already in your library');
});

test('a hand-added book can be edited and then removed', async ({page}) => {
  await library(page, rows);
  await page.locator('#addbook').click();
  await page.locator('#a-title').fill('By Hand');
  await page.locator('#a-author').fill('Me');
  await save(page);
  await page.locator('#detail [data-act="edit"]').click();
  await page.locator('#a-title').fill('By Hand, Revised');
  await page.locator('#a-pages').fill('900');
  await save(page);
  await expect(page.locator('#detail h2')).toHaveText('By Hand, Revised');
  await page.locator('#detail [data-act="delete"]').click();
  await page.locator('#detail [data-act="delete"]').click();
  await expect(page.locator('.book[aria-label^="By Hand"]')).toHaveCount(0);
  const saved = await stored(page);
  expect(saved.edits).toBeUndefined();
  expect(await stored(page, 'virtual-library-added')).toEqual([]);
});

test('a new title drops its subtitle on the spine but not in the details', async ({page}) => {
  await library(page, rows);
  await openEdit(page);
  await page.locator('#a-title').fill('Salt at 3:10: A History');
  await save(page);
  await expect(page.locator('#detail h2')).toHaveText('Salt at 3:10: A History');
  await expect(book(page, id)).toContainText('Salt at 3:10', {ignoreCase: true});
  await expect(book(page, id)).not.toContainText('History', {ignoreCase: true});
});

test('a spine title can be given, and emptying it goes back to the title up to the colon', async ({page}) => {
  await library(page, rows);
  await openEdit(page);
  await page.locator('#a-title').fill('Salt: A History');
  await expect(page.locator('#a-spine')).toHaveValue('');
  await expect(page.locator('#a-spine')).toHaveAttribute('placeholder', 'Salt');
  await page.locator('#a-spine').fill('Salt: A History');
  await save(page);
  await expect(book(page, id)).toContainText('History', {ignoreCase: true});
  await page.reload();
  await expect(book(page, id)).toContainText('History', {ignoreCase: true});
  await openEdit(page);
  await expect(page.locator('#a-spine')).toHaveValue('Salt: A History');
  await page.locator('#a-spine').fill('');
  await save(page);
  await expect(book(page, id)).not.toContainText('History', {ignoreCase: true});
});

test('a book added with a subtitle keeps it off the spine, through a reload', async ({page}) => {
  await library(page, rows);
  await page.locator('#addbook').click();
  await page.locator('#a-title').fill('Braiding: Notes on Bread');
  await page.locator('#a-author').fill('A. Writer');
  await page.locator('#addform button[type="submit"]').click();
  await expect(page.locator('#detail h2')).toHaveText('Braiding: Notes on Bread');
  await page.reload();
  const spine = page.locator('#wall ~ * .book, .book').filter({hasText: 'Braiding'}).first();
  await expect(spine).not.toContainText('Notes on Bread', {ignoreCase: true});
});
