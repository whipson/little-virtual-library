/* The 3D room. It draws to a canvas, so these read the app's own state and the small window.__three hook. */
import {test as base, expect} from '@playwright/test';
import {importCSV, library, menu, stored} from './helpers.js';
import {csv, records} from './fixtures.js';

/* no graphics card on the test machine: WebGL is drawn in software */
base.use({launchOptions: {executablePath: process.env.CHROMIUM_PATH, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}});
const test = base.extend({
  page: async ({page}, use) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await page.context().route(/(identitytoolkit|securetoken|www)\.googleapis\.com|apis\.google\.com|firebaseapp\.com/, r => r.abort());
    await use(page);
    expect(errors, 'errors thrown by the page').toEqual([]);
  }
});
test.describe.configure({timeout: 90_000});

const painted = page => page.waitForFunction(() => window.__three && window.__three.waiting() === 0, null, {timeout: 60_000});
const count = page => page.evaluate(() => window.__three.books.size);
async function room(page, rows = records(12)) {
  await page.goto('/');
  await painted(page);
  await importCSV(page, csv(rows));
  await expect.poll(() => count(page)).toBe(rows.length);
  await painted(page);
}
/* click the middle of a book's spine as the camera sees it, once the camera has come to rest */
async function tap(page, n = 0) {
  await page.waitForTimeout(1200);
  const [id, at] = await page.evaluate(n => { const id = [...window.__three.books.keys()][n]; return [id, window.__three.screen(id)]; }, n);
  await page.mouse.click(...at);
  return id;
}

test('the room opens by default, and the menu goes to the flat shelves and back, remembering', async ({page}) => {
  await room(page);
  await expect(page.locator('body')).toHaveClass(/three/);
  await menu(page, 'roombtn');
  await expect(page.locator('body')).not.toHaveClass(/three/);
  await expect(page.locator('#wall .book').first()).toBeVisible();
  await page.reload();
  await expect(page.locator('#wall .book').first()).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/three/);
  await menu(page, 'roombtn');
  await expect(page.locator('body')).toHaveClass(/three/);
});

test('an empty library can be filled from the room', async ({page}) => {
  await page.goto('/');
  await painted(page);
  expect(await count(page)).toBe(0);
  await importCSV(page, csv(records(5)));
  await expect.poll(() => count(page)).toBe(5);
});

test('clicking a book takes it out, and putting it away returns it', async ({page}) => {
  await room(page);
  const id = await tap(page);
  await expect(page.locator('#detail')).toBeVisible();
  await expect.poll(() => page.evaluate(id => !!window.__three.books.get(id).userData.coverMat?.map, id)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.locator('#detail')).toBeHidden();
  await expect.poll(() => page.evaluate(id => Array.isArray(window.__three.books.get(id).material), id)).toBe(false);
});

test('a book added by hand appears in the room', async ({page}) => {
  await room(page);
  await page.locator('#addbook').click();
  await page.locator('#adder input').first().fill('A New Arrival');
  await page.locator('#adder input').nth(1).fill('Someone');
  await page.locator('#adder input').nth(1).press('Enter');
  await expect.poll(() => count(page)).toBe(13);
  await expect(page.locator('#detail')).toContainText('A New Arrival');
});

test('several books can be selected and restyled together', async ({page}) => {
  await room(page);
  await page.keyboard.down('Control');
  await tap(page, 0);
  await tap(page, 2);
  await page.keyboard.up('Control');
  await expect(page.locator('body')).toContainText('2 books selected');
  await page.getByRole('button', {name: 'Style 2 books'}).click();
  await expect(page.locator('#restyle')).toBeVisible();
});

test('a copied style is given to the next book clicked', async ({page}) => {
  await room(page);
  await tap(page, 0);
  await page.getByRole('button', {name: 'Copy style'}).click();
  const target = await tap(page, 3);
  await expect.poll(async () => Object.keys((await stored(page)).designs || {})).toContain(target);
  await expect(page.locator('#detail')).toBeHidden();
});

test('the unshelved fold is left as it was', async ({page}) => {
  await library(page);
  await page.evaluate(() => localStorage.setItem('virtual-library-cart-closed', '1'));
  await page.reload();
  await painted(page);
  await menu(page, 'roombtn');
  await menu(page, 'roombtn');
  await menu(page, 'roombtn');
  expect(await page.evaluate(() => localStorage.getItem('virtual-library-cart-closed'))).toBe('1');
});

test.describe('offline', () => {
  test.use({serviceWorkers: 'allow'});
  test('the room opens without a connection', async ({page, context}) => {
    await context.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await room(page);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await context.setOffline(true);
    await page.reload();
    await painted(page);
    await expect.poll(() => count(page)).toBe(12);
    await expect(page.locator('body')).toHaveClass(/three/);
  });
});

/* where a book's spine is on screen once the camera has come to rest */
const rested = async (page, id) => { await page.waitForTimeout(1500); return page.evaluate(id => window.__three.screen(id), id); };
/* the leftmost book on the highest shelf of the first bookcase */
const high = page => page.evaluate(() => [...window.__three.books.keys()][0]);

test('zooming with the wheel keeps what is under the pointer there', async ({page}) => {
  await room(page, records(60));
  const id = await high(page), was = await rested(page, id);
  await page.mouse.move(...was);
  for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -100);
  const now = await rested(page, id);
  expect(await page.evaluate(() => window.__three.cam.lean)).toBeGreaterThan(.3);
  expect(Math.abs(now[0] - was[0])).toBeLessThan(6);
  expect(Math.abs(now[1] - was[1])).toBeLessThan(6);
});

test('the Zoom buttons keep the height being looked at', async ({page}) => {
  await room(page, records(60));
  await page.locator('#zin').click();
  await page.locator('#zin').click();
  await page.evaluate(() => { window.__three.cam.y += 1; });
  const y = await page.evaluate(() => window.__three.cam.y);
  await page.locator('#zin').click();
  expect(await page.evaluate(() => window.__three.cam.y)).toBeCloseTo(y, 1);
});

test('after a pinch, the finger still down does not throw the view', async ({page}) => {
  await room(page, records(200));
  await page.locator('#tright').click();
  await page.locator('#tlean').click();
  await page.waitForTimeout(1500);
  const touch = (type, pointerId, clientX) => page.evaluate(([type, pointerId, clientX]) => {
    const c = document.querySelector('#three canvas');
    c.setPointerCapture = () => {};
    c.dispatchEvent(new PointerEvent(type, {pointerId, pointerType: 'touch', clientX, clientY: 450, button: 0, bubbles: true}));
  }, [type, pointerId, clientX]);
  await touch('pointerdown', 11, 600);
  await touch('pointerdown', 12, 800);
  await touch('pointermove', 11, 575);
  await touch('pointermove', 12, 825);
  await touch('pointerup', 11, 575);
  const x = await page.evaluate(() => window.__three.cam.x);
  await touch('pointermove', 12, 827);
  expect(Math.abs(await page.evaluate(() => window.__three.cam.x) - x)).toBeLessThan(.05);
  await touch('pointerup', 12, 827);
});
