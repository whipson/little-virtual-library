/* Admiring the shelves: the bars fade after a while with no input, except while a pop-up or other work is open. */
import {test, expect, library, importCSV, book} from './helpers.js';
import {csv, records} from './fixtures.js';

const idle = page => page.evaluate(() => document.body.classList.contains('idle'));
const bars = page => page.evaluate(() => ['.bar', '.hint', '.cart-bar'].map(s => getComputedStyle(document.querySelector(s)).opacity));
/* the page's clock is ours: ten seconds pass at once */
async function setup(page, rows = records(30)) {
  await page.clock.install();
  await library(page, rows);
}
const wait = (page, ms = 11000) => page.clock.fastForward(ms);

test('after ten seconds of nothing the bars fade, and a mouse move brings them back', async ({page}) => {
  await setup(page);
  expect(await idle(page)).toBe(false);
  await wait(page, 9000);
  expect(await idle(page)).toBe(false);
  await wait(page, 2000);
  expect(await idle(page)).toBe(true);
  await expect.poll(() => bars(page)).toEqual(['0', '0', '0']);
  /* the layout is left alone, so the shelves do not shift */
  const before = await book(page, (await page.locator('#wall .book').first().getAttribute('data-id'))).boundingBox();
  await page.mouse.move(400, 400);
  expect(await idle(page)).toBe(false);
  await expect.poll(() => bars(page)).toEqual(['1', '1', '1']);
  const after = await book(page, (await page.locator('#wall .book').first().getAttribute('data-id'))).boundingBox();
  expect(after).toEqual(before);
});

test('activity keeps them, and a key press or the wheel brings them back', async ({page}) => {
  await setup(page);
  await wait(page, 8000);
  await page.mouse.move(300, 300);
  await wait(page, 8000);
  expect(await idle(page)).toBe(false);
  await wait(page, 3000);
  expect(await idle(page)).toBe(true);
  await page.keyboard.press('ArrowRight');
  expect(await idle(page)).toBe(false);
  await wait(page);
  expect(await idle(page)).toBe(true);
  await page.mouse.wheel(0, 50);
  expect(await idle(page)).toBe(false);
});

test('they stay while a pop-up is open, and fade after it is closed', async ({page}) => {
  await setup(page);
  /* the book panel */
  await page.locator('#wall .book').first().click();
  await expect(page.locator('#detail')).toBeVisible();
  await wait(page, 30000);
  expect(await idle(page)).toBe(false);
  await page.keyboard.press('Escape');
  await wait(page);
  expect(await idle(page)).toBe(true);
  /* the search box, the Add book form, the menu and a bookcase's settings */
  await page.keyboard.press('/');
  await expect(page.locator('#search')).toBeVisible();
  await wait(page, 30000);
  expect(await idle(page)).toBe(false);
  await page.keyboard.press('Escape');
  await page.locator('#addbook').click();
  await expect(page.locator('#adder')).toBeVisible();
  await wait(page, 30000);
  expect(await idle(page)).toBe(false);
  await page.keyboard.press('Escape');
  await page.locator('#menubtn').click();
  await wait(page, 30000);
  expect(await idle(page)).toBe(false);
  await page.keyboard.press('Escape');
  await page.locator('#wall .plate').first().click();
  await expect(page.locator('#editor')).toBeVisible();
  await wait(page, 30000);
  expect(await idle(page)).toBe(false);
  await page.keyboard.press('Escape');
  await wait(page);
  expect(await idle(page)).toBe(true);
});

test('selected books keep them too', async ({page}) => {
  await setup(page);
  await page.locator('#wall .book').first().click({modifiers: ['Shift']});
  await wait(page, 30000);
  expect(await idle(page)).toBe(false);
  await page.keyboard.press('Escape');
  await wait(page);
  expect(await idle(page)).toBe(true);
});

test('a message that appears while they are faded brings them back', async ({page}) => {
  await setup(page, records(12));
  await wait(page);
  expect(await idle(page)).toBe(true);
  await importCSV(page, csv(records(12)));
  await expect(page.locator('#msg')).toContainText('Imported');
  expect(await idle(page)).toBe(false);
});

test.describe('on a touch screen', () => {
  test.use({hasTouch: true});
  test('a tap where a faded button was only brings the bars back; the next tap presses it', async ({page}) => {
    await setup(page);
    await wait(page);
    expect(await idle(page)).toBe(true);
    const b = await page.locator('#searchbtn').boundingBox();
    const at = {x: b.x + b.width / 2, y: b.y + b.height / 2};
    await page.touchscreen.tap(at.x, at.y);
    expect(await idle(page)).toBe(false);
    await expect(page.locator('#search')).toBeHidden();
    await page.touchscreen.tap(at.x, at.y);
    await expect(page.locator('#search')).toBeVisible();
  });

  test('a tap on a book is not swallowed, since nothing there is faded', async ({page}) => {
    await setup(page);
    await wait(page);
    expect(await idle(page)).toBe(true);
    const b = await page.locator('#wall .book').nth(3).boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    await expect(page.locator('#detail')).toBeVisible();
  });
});
