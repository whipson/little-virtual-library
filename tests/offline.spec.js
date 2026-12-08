/* Add to home screen and offline use. */
import {test, expect, library} from './helpers.js';

test.use({serviceWorkers: 'allow'});

test('the manifest and icons are served', async ({page, request}) => {
  await page.goto('/');
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.display).toBe('standalone');
  for (const icon of [...manifest.icons.map(i => i.src), 'apple-touch-icon.png']) {
    expect((await request.get('/' + icon)).headers()['content-type'], icon).toBe('image/png');
  }
});

test('the app and the library open without a connection', async ({page, context}) => {
  /* the worker's own requests are not covered by the page's font block */
  await context.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await library(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#count')).toHaveText('60 books');
  await expect(page.locator('#wall .book')).toHaveCount(60);
});
