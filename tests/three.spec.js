/* The 3D room. It draws to a canvas, so these read the app's own state and the small window.__three hook. */
import {test as base, expect} from '@playwright/test';
import {book, importCSV, library, menu, stored} from './helpers.js';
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

/* hold back the 3D code, to look at the page while it is still on its way */
async function held(page) {
  let release;
  const gate = new Promise(r => release = r);
  await page.route(/\/assets\/view-.*\.js$/, async r => { await gate; await r.continue(); });
  return release;
}

test('the flat shelves do not show while the room loads', async ({page}) => {
  await room(page);
  const release = await held(page);
  await page.reload({waitUntil: 'commit'});
  await expect(page.locator('#addbook')).toBeVisible();
  await expect(page.locator('#wall .book').first()).toBeAttached();
  await expect(page.locator('#wall .book').first()).toBeHidden();
  release();
  await expect(page.locator('body')).toHaveClass(/three/);
  await expect(page.locator('body')).not.toHaveClass(/opening/);
});

test('a room that cannot load leaves the flat shelves showing', async ({page}) => {
  await room(page);
  await page.route(/\/assets\/view-.*\.js$/, r => r.abort());
  await page.reload();
  await expect(page.locator('#wall .book').first()).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/opening/);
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

/* add a book by hand: it goes to the unshelved section */
async function addLoose(page, title = 'A New Arrival') {
  await page.locator('#addbook').click();
  await page.locator('#adder input').first().fill(title);
  await page.locator('#adder input').nth(1).fill('Someone');
  await page.locator('#adder input').nth(1).press('Enter');
  await expect(page.locator('#detail')).toContainText(title);
  await page.keyboard.press('Escape');
  await expect(page.locator('#detail')).toBeHidden();
  return (await stored(page)).cart[0];
}
const shelved = page => page.evaluate(() => JSON.parse(localStorage.getItem('virtual-library-v3')).cases.flatMap(c => c.shelves.flat()));
const centre = async loc => { const r = await loc.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
async function drag(page, from, to) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(from[0] + 12, from[1] + 12);
  await page.mouse.move(...to, {steps: 8});
}

test('an unshelved book stands in the section below the room, as on the flat shelves', async ({page}) => {
  await room(page);
  const id = await addLoose(page);
  await expect(page.locator('#cartbar')).toContainText('1 book');
  await expect(book(page, id)).toBeInViewport();
  await expect.poll(() => count(page)).toBe(12);
  await book(page, id).click();
  await expect(page.locator('#detail')).toContainText('A New Arrival');
});

test('an unshelved book can be dragged onto a shelf in the room', async ({page}) => {
  await room(page);
  const id = await addLoose(page);
  await page.waitForTimeout(1500);
  const other = (await shelved(page))[0];
  const target = await page.evaluate(id => window.__three.screen(id), other);
  await drag(page, await centre(book(page, id)), target);
  await page.mouse.up();
  await expect.poll(() => shelved(page)).toContain(id);
  expect((await stored(page)).cart).toEqual([]);
  await expect.poll(() => count(page)).toBe(13);
});

test('a book dragged off a room shelf lands in the unshelved section', async ({page}) => {
  await room(page);
  const loose = await addLoose(page);
  await page.waitForTimeout(1500);
  const id = (await shelved(page))[2];
  const from = await page.evaluate(id => window.__three.screen(id), id);
  const [x, y] = await centre(book(page, loose));
  await drag(page, from, [x + 60, y]);
  await expect(page.locator('#cartbooks .gap')).toHaveCount(1);
  await expect(page.locator('.book.ghost')).toBeVisible();
  await expect(page.locator('#cartbar')).toContainText('Release to unshelve');
  await page.mouse.up();
  await expect.poll(async () => (await stored(page)).cart).toEqual([loose, id]);
  await expect.poll(() => count(page)).toBe(11);
  await expect(page.locator('.ghost, .gap')).toHaveCount(0);
});

test('Escape puts a carried book back, from either place', async ({page}) => {
  await room(page);
  const loose = await addLoose(page);
  await page.waitForTimeout(1500);
  const before = await shelved(page);
  const from = await page.evaluate(id => window.__three.screen(id), before[0]);
  for (const start of [from, await centre(book(page, loose))]) {
    await drag(page, start, [700, 300]);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(page.locator('.ghost, .gap')).toHaveCount(0);
  }
  expect(await shelved(page)).toEqual(before);
  expect((await stored(page)).cart).toEqual([loose]);
  await expect.poll(() => count(page)).toBe(12);
  await expect(page.locator('#detail')).toBeHidden();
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

/* ---------- shelf placards ---------- */
const placards = async page => (await stored(page)).cases[0].placards;
const slotAt = (page, r, s) => page.evaluate(([r, s]) => window.__three.slot(0, r, s), [r, s]);
const shown = page => page.evaluate(() => Math.max(...window.__three.hints().map(h => h.opacity)));
async function label(page, r, s, text) {
  await page.mouse.click(...await slotAt(page, r, s));
  await page.locator('#plbox input').fill(text);
  await page.locator('#plbox input').press('Enter');
  await expect.poll(async () => (await placards(page)).map(p => p.text)).toContain(text);
}

test('free placard places show faintly while there is activity, then fade', async ({page}) => {
  await room(page);
  await page.waitForTimeout(1500);
  await page.mouse.move(200, 120);
  await expect.poll(() => shown(page)).toBeCloseTo(.38, 2);
  await expect.poll(() => shown(page), {timeout: 15_000}).toBe(0);
  await page.mouse.move(...await slotAt(page, 0, 1));
  await expect.poll(() => shown(page)).toBe(1);
});

test('a placard can be dragged to another place, but not onto another placard', async ({page}) => {
  await room(page);
  await page.waitForTimeout(1500);
  await label(page, 0, 0, 'Classics');
  await label(page, 1, 1, 'Poetry');
  await page.waitForTimeout(500);
  await drag(page, await slotAt(page, 0, 0), await slotAt(page, 2, 2));
  await expect(page.locator('.placard.ghost')).toHaveText('Classics');
  await page.mouse.up();
  await expect.poll(async () => (await placards(page)).find(p => p.text === 'Classics')).toMatchObject({r: 2, slot: 2});
  await expect(page.locator('#plbox')).toBeHidden();
  await drag(page, await slotAt(page, 2, 2), await slotAt(page, 1, 1));
  await page.mouse.up();
  await expect(page.locator('#msg')).toContainText('already a placard');
  await drag(page, await slotAt(page, 2, 2), await slotAt(page, 0, 1));
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(page.locator('.placard.ghost')).toHaveCount(0);
  expect((await placards(page)).find(p => p.text === 'Classics')).toMatchObject({r: 2, slot: 2});
  await page.mouse.click(...await slotAt(page, 2, 2));
  await expect(page.locator('#plbox input')).toHaveValue('Classics');
});
