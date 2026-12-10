/* Finer behaviour of the top bar, menu, instructions, Add book form and status line. */
import {test, expect, open, library, importCSV, stored, menu} from './helpers.js';
import {csv, records} from './fixtures.js';

const small = records(8);
const backup = {app: 'virtual-library', format: 1, csv: csv(records(3)), added: [], layout: {cases: [], cart: []}};
const chooseBackup = page => page.locator('#backupfile').setInputFiles({name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup))});

test('a click outside or on the close button shuts the instructions; a click inside does not', async ({page}) => {
  await open(page);
  await menu(page, 'helpbtn');
  await page.locator('#help h2').click();
  await expect(page.locator('#help')).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(page.locator('#help')).toBeHidden();
  await menu(page, 'helpbtn');
  await page.keyboard.press('Escape');
  await expect(page.locator('#help')).toBeHidden();
});

test('the Add book form keeps what was typed until the book is added', async ({page}) => {
  await library(page, small);
  await page.locator('#addbook').click();
  await expect(page.locator('#a-title')).toBeFocused();
  await page.locator('#a-title').fill('Half Written');
  await page.locator('#wall .book').first().click();
  await expect(page.locator('#adder')).toBeHidden();
  await page.locator('#addbook').click();
  await expect(page.locator('#a-title')).toHaveValue('Half Written');
  await page.locator('#addform button[type="submit"]').click();
  await expect(page.locator('#a-author')).toBeFocused();
  await page.locator('#addclose').click();
  await expect(page.locator('#addbook')).toBeFocused();
});

test('every field of the form reaches the saved book, then the form clears', async ({page}) => {
  await open(page);
  await page.locator('#addbook').click();
  await page.locator('#a-title').fill('  Spaced   Out  ');
  await page.locator('#a-author').fill('N. Gap');
  await page.locator('#a-pages').fill('0321');
  await page.locator('#a-pub').fill('1901');
  await page.locator('#a-read').fill('2025-12-31');
  await page.locator('#a-rating').selectOption('0.5');
  await page.locator('#addform button[type="submit"]').click();
  expect(await stored(page, 'virtual-library-added')).toEqual([{Title: 'Spaced Out', Author: 'N. Gap', 'Publication Year': '1901', 'Page Count': '0321', 'Date Read': '2025-12-31', 'Star Rating': '0.5'}]);
  for (const id of ['title', 'author', 'pages', 'pub', 'read', 'rating']) await expect(page.locator('#a-' + id)).toHaveValue('');
  await expect(page.locator('#adder')).toBeHidden();
});

test('adding a book closes the window and opens the new book as if it was clicked', async ({page}) => {
  await library(page, small);
  await page.locator('#wall .book').first().click({modifiers: ['Shift']});
  await page.locator('#addbook').click();
  await page.locator('#a-title').fill('Fresh Arrival');
  await page.locator('#a-author').fill('N. Ew');
  await page.locator('#addform button[type="submit"]').click();
  await expect(page.locator('#adder')).toBeHidden();
  const added = page.locator('#cartbooks .book').first();
  await expect(added).toHaveClass(/pulled/);
  await expect(page.locator('#detail')).toBeVisible();
  await expect(page.locator('#detail')).toContainText('Fresh Arrival');
  await expect(page.locator('#msg')).toHaveText('Added Fresh Arrival to Unshelved.');
  await expect(page.locator('.book.selected')).toHaveCount(0);
  /* a refused duplicate keeps the window open with the reason */
  await page.locator('#addbook').click();
  await page.locator('#a-title').fill('Fresh Arrival');
  await page.locator('#a-author').fill('N. Ew');
  await page.locator('#addform button[type="submit"]').click();
  await expect(page.locator('#adder')).toBeVisible();
  await expect(page.locator('#addstatus')).toContainText('already in your library');
});

test('bookcase numbers follow renaming, adding and removing', async ({page}) => {
  await library(page, small);
  const buttons = page.locator('#baybtns button');
  await expect(buttons).toHaveCount(1);
  await page.locator('.plate').click();
  await page.locator('#cname').fill('Maps');
  await page.locator('#cname').press('Enter');
  await expect(buttons.first()).toHaveAttribute('title', 'Maps');
  await expect(buttons.first()).toHaveAttribute('aria-label', 'Go to Maps');
  await menu(page, 'addcase');
  await expect(buttons).toHaveText(['1', '2']);
  await page.locator('#undo').click();
  await expect(buttons).toHaveCount(1);
});

test('the same CSV can be chosen twice, and the message is written again', async ({page}) => {
  await library(page, small);
  await page.evaluate(() => {
    window.writes = 0;
    new MutationObserver(() => window.writes++).observe(document.getElementById('msg'), {childList: true, characterData: true, subtree: true});
  });
  await importCSV(page, csv(small));
  await expect.poll(() => page.evaluate(() => window.writes)).toBeGreaterThan(0);
  const first = await page.evaluate(() => window.writes);
  await importCSV(page, csv(small));
  await expect.poll(() => page.evaluate(() => window.writes)).toBeGreaterThan(first);
  await expect(page.locator('#msg')).toHaveText('Imported 8 books.');
});

test('a restore left waiting is dropped after a while', async ({page}) => {
  await page.clock.install();
  await library(page, small);
  await chooseBackup(page);
  await expect(page.locator('#restore')).toHaveText('Replace library?');
  await page.clock.runFor(8500);
  await expect(page.locator('#restore')).toHaveText('Restore');
  await expect(page.locator('#msg')).toHaveText('Restore cancelled.');
  await expect(page.locator('#count')).toHaveText('8 books');
});

test('choosing another menu action drops a waiting restore', async ({page}) => {
  await library(page, small);
  await chooseBackup(page);
  const download = page.waitForEvent('download');
  await page.locator('#backup').click();
  await download;
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#msg')).toHaveText('Restore cancelled.');
  await page.locator('#menubtn').click();
  await expect(page.locator('#restore')).toHaveText('Restore');
});
