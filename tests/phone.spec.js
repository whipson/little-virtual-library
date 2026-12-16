/* A phone-sized touch screen, upright and on its side. Chromium only: not a real iPhone. */
import {test, expect, open, library, book, shelf, point, stored, menu} from './helpers.js';
import {records} from './fixtures.js';

const box = (page, sel) => page.locator(sel).first().boundingBox();

test.describe('upright', () => {
  test.use({viewport: {width: 390, height: 750}, hasTouch: true, isMobile: true});

  test('a whole bookcase fits across the screen under a two-row bar', async ({page}) => {
    await library(page, records(120));
    const bookcase = await box(page, '#wall .case');
    expect(bookcase.x).toBeGreaterThanOrEqual(0);
    expect(bookcase.x + bookcase.width).toBeLessThanOrEqual(390);
    expect((await box(page, '.bar')).height).toBeLessThanOrEqual(100);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    for (const id of ['#addbook', '#searchbtn', '#undo', '#menubtn']) {
      const b = await box(page, id);
      expect(b.x + b.width, id).toBeLessThanOrEqual(390);
    }
  });

  test('the bookcase numbers share a row with Undo, and pinching replaces the zoom buttons', async ({page}) => {
    await library(page, records(475));
    await expect(page.locator('.zoom')).toBeHidden();
    const fourth = await box(page, '#baybtns button[data-bay="3"]'), bays = await box(page, '#bays'), undo = await box(page, '#undo');
    expect(fourth.x + fourth.width).toBeLessThanOrEqual(bays.x + bays.width);
    expect(bays.x + bays.width).toBeLessThanOrEqual(undo.x);
  });

  test('book details are a bottom sheet that closes', async ({page}) => {
    await library(page);
    await page.locator('#wall .book').first().tap();
    await expect.poll(async () => { const b = await box(page, '#detail'); return Math.round(b.y + b.height); }).toBe(750); /* it rises into place */
    const sheet = await box(page, '#detail');
    expect(sheet.width).toBe(390);
    expect(sheet.height).toBeLessThanOrEqual(750 * .65 + 1);
    await page.locator('#detail .x').tap();
    await expect(page.locator('#detail')).toBeHidden();
  });

  test('hold and drag moves a book to another shelf at the fitted size', async ({page}) => {
    await library(page, records(12));
    const first = (await stored(page)).cases[0].shelves[0];
    const from = await point(book(page, first[0])), to = await point(shelf(page, 0, 2), .9);
    const session = await page.context().newCDPSession(page);
    const send = (type, p) => session.send('Input.dispatchTouchEvent', {type, touchPoints: p ? [p] : []});
    await send('touchStart', from);
    await page.waitForTimeout(500);
    for (let i = 1; i <= 10; i++) await send('touchMove', {x: from.x + (to.x - from.x) * i / 10, y: from.y + (to.y - from.y) * i / 10});
    await page.waitForTimeout(100);
    await send('touchEnd');
    await expect.poll(async () => (await stored(page)).cases[0].shelves[2]).toContain(first[0]);
  });

  async function pinch(page, at, from, to) {
    const session = await page.context().newCDPSession(page);
    const send = (type, gap) => session.send('Input.dispatchTouchEvent', {type,
      touchPoints: gap ? [{x: at.x - gap / 2, y: at.y, id: 1}, {x: at.x + gap / 2, y: at.y, id: 2}] : []});
    await send('touchStart', from);
    for (let i = 1; i <= 8; i++) await send('touchMove', from + (to - from) * i / 8);
    await send('touchEnd');
  }
  test('pinching resizes the shelves and leaves the page and panels alone', async ({page}) => {
    await library(page);
    const width = async () => (await box(page, '#wall .case')).width;
    const fitted = await width(), bar = await box(page, '.bar');
    await pinch(page, await point(page.locator('#wall .book').nth(3)), 80, 180);
    await expect.poll(width).toBeGreaterThan(fitted * 1.5);
    expect(await page.evaluate(() => visualViewport.scale)).toBe(1);
    expect(await box(page, '.bar')).toEqual(bar);
    await expect(page.locator('#detail, .ghost, .gap')).toHaveCount(1); /* the hidden panel only */
    await expect(page.locator('#detail')).toBeHidden();
    await page.locator('#wall .book').nth(3).tap();
    await expect.poll(async () => (await box(page, '#detail')).width).toBe(390);
    await page.locator('#detail .x').tap();
    await pinch(page, {x: 195, y: 500}, 220, 40);
    await expect.poll(width).toBeCloseTo(fitted, 0);
  });

  test('the instructions describe touch', async ({page}) => {
    await open(page);
    await menu(page, 'helpbtn');
    await expect(page.getByText('Tap a book to pull it out')).toBeVisible();
    await expect(page.getByText('Shift+click')).toBeHidden();
  });
});

test.describe('on its side', () => {
  test.use({viewport: {width: 750, height: 340}, hasTouch: true, isMobile: true});

  test('most of the screen is shelves, and details sit to one side', async ({page}) => {
    await library(page);
    expect((await box(page, '#scroller')).height).toBeGreaterThanOrEqual(220);
    await page.locator('#wall .book').first().tap();
    const panel = await box(page, '#detail');
    expect(panel.x).toBeGreaterThan(300);
    expect(panel.height).toBeCloseTo(340, 0);
    await page.locator('#detail .x').tap(); /* not hidden under the top bar */
    await expect(page.locator('#detail')).toBeHidden();
  });

  test('turning the phone upright fits the bookcase again', async ({page}) => {
    await library(page);
    await page.setViewportSize({width: 390, height: 750});
    await expect.poll(async () => {
      const b = await box(page, '#wall .case');
      return b.width <= 390;
    }).toBe(true);
  });
});

test.describe('text selection by touch', () => {
  test.use({viewport: {width: 390, height: 750}, hasTouch: true, isMobile: true});
  test('nothing on the page can be selected except what is typed into', async ({page}) => {
    await library(page);
    const select = sel => page.locator(sel).first().evaluate(el => getComputedStyle(el).userSelect);
    for (const sel of ['body', 'header', '#wall .book']) expect(await select(sel)).toBe('none');
    await page.locator('#addbook').click();
    expect(await select('#adder input')).toBe('text');
  });
});
