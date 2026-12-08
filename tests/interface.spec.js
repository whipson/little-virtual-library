/* Menu, instructions, keyboard, zoom and walking. */
import {test, expect, open, library, book, menu, stored, shelf, slot, point} from './helpers.js';
import {records, idOf} from './fixtures.js';

test('menu opens, closes on Escape and on an outside click', async ({page}) => {
  await library(page);
  await page.locator('#menubtn').click();
  await expect(page.locator('#menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#menubtn')).toBeFocused();
  await page.locator('#menubtn').click();
  await page.mouse.click(300, 400);
  await expect(page.locator('#menu')).toBeHidden();
});

test('instructions open and close', async ({page}) => {
  await open(page);
  await menu(page, 'helpbtn');
  await expect(page.locator('#help')).toBeVisible();
  await page.locator('#helpclose').click();
  await expect(page.locator('#help')).toBeHidden();
  await expect(page.locator('#menubtn')).toBeFocused();
});

test('Enter pulls out a focused book, Escape puts it back', async ({page}) => {
  await library(page);
  await page.locator('#wall .book').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#detail')).toBeVisible();
  await expect(page.locator('#wall .book').first()).toHaveClass(/pulled/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#detail')).toBeHidden();
});

test('space pulls out a book; Escape clears a selection, closes a panel and drops a held placard', async ({page}) => {
  await library(page);
  const first = page.locator('#wall .book').first();
  await first.focus();
  await page.keyboard.press(' ');
  await expect(page.locator('#detail')).toBeVisible();
  await page.keyboard.press('Escape');
  await first.click({modifiers: ['ControlOrMeta']});
  await expect(page.locator('.book.selected')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('.book.selected')).toHaveCount(0);
  await page.locator('.plate').first().click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#editor')).toBeHidden();

  await slot(page, 0, 0, 0).locator('.add').click({force: true});
  await page.keyboard.type('Held');
  await page.keyboard.press('Enter');
  const from = await point(slot(page, 0, 0, 0).locator('.placard'));
  const to = await point(shelf(page, 0, 1), .5);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, {steps: 8});
  await expect(page.locator('.placard.ghost')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(page.locator('.placard.ghost')).toHaveCount(0);
  await expect(slot(page, 0, 0, 0).locator('.placard')).toHaveText('Held');
});

test('keys do nothing to the wall while the instructions are open, and left walks back', async ({page}) => {
  await library(page, records(180));
  const x = () => page.locator('#scroller').evaluate(e => e.scrollLeft);
  await page.keyboard.press('ArrowRight');
  await expect.poll(x).toBeGreaterThan(300);
  await page.waitForTimeout(600);
  const far = await x();
  await menu(page, 'helpbtn');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(600);
  expect(await x()).toBe(far);
  await page.keyboard.press('Escape');
  await expect(page.locator('#help')).toBeHidden();
  await page.locator('#scroller').click({position: {x: 5, y: 5}});
  await page.keyboard.press('ArrowLeft');
  await expect.poll(x).toBeLessThan(far);
});

test('only one panel is open at a time', async ({page}) => {
  await library(page);
  const visible = async () => [await page.locator('#detail').isVisible(), await page.locator('#editor').isVisible(), await page.locator('#adder').isVisible()];
  await page.locator('#wall .book').first().click();
  expect(await visible()).toEqual([true, false, false]);
  await page.locator('.plate').first().click();
  expect(await visible()).toEqual([false, true, false]);
  await page.locator('#addbook').click();
  expect(await visible()).toEqual([false, false, true]);
  await page.locator('#wall .book').first().click();
  expect(await visible()).toEqual([true, false, false]);
});

test('arrow keys, walk buttons and bookcase numbers move along the wall', async ({page}) => {
  await library(page, records(180));
  const x = () => page.locator('#scroller').evaluate(e => e.scrollLeft);
  await page.keyboard.press('ArrowRight');
  await expect.poll(x).toBeGreaterThan(0);
  /* the number lit is the bookcase nearest the middle, so use one that can be centred */
  await page.locator('[data-bay="2"]').click();
  await expect(page.locator('[data-bay="2"]')).toHaveAttribute('aria-current', 'true');
  await page.locator('[data-bay="3"]').click();
  await expect(page.locator('[data-bay="3"]')).toHaveAttribute('aria-current', 'true');
  const far = await x();
  await page.locator('#prev').click();
  await expect.poll(x).toBeLessThan(far);
});

test('zoom changes the size of books', async ({page}) => {
  await library(page);
  const width = () => page.locator('#wall .book').first().evaluate(e => e.getBoundingClientRect().width);
  const before = await width();
  await page.locator('#zin').click();
  expect(await width()).toBeGreaterThan(before);
  await page.locator('#zout').click();
  await page.locator('#zout').click();
  expect(await width()).toBeLessThan(before);
});
