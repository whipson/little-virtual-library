/* Signing in. The real service is never reached, so the Google window and a completed
   sign-in are not covered here. */
import {test, expect, library, open, stored} from './helpers.js';

const scripts = page => page.evaluate(() => performance.getEntriesByType('resource').map(r => r.name).filter(n => /firebase[^/]*\.js$/.test(n)));

test('the sign-in code is not loaded until the menu is opened', async ({page}) => {
  await open(page);
  expect(await scripts(page)).toEqual([]);
  await page.locator('#menubtn').click();
  await expect(page.locator('#signin')).toBeEnabled();
  expect(await scripts(page)).toHaveLength(1);
});

test('a sign-in that cannot reach Google says so, and leaves the library alone', async ({page}) => {
  await library(page);
  const before = await stored(page);
  await page.locator('#menubtn').click();
  const asked = page.waitForRequest(/apis\.google\.com/);
  await page.locator('#signin').click();
  await asked;
  await expect(page.locator('#msg')).toContainText('Sign-in failed.');
  expect(await stored(page)).toEqual(before);
});
