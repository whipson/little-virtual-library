/* Syncing between devices, against a stand-in for Firebase (see playwright.config.js). Each browser
   context is a device; the real database and its rules are not covered here. */
import {test as base, expect} from '@playwright/test';
import {KEYS, arrange, flatShelves, importCSV, menu} from './helpers.js';
import {csv, records} from './fixtures.js';

const SITE = 'http://localhost:4174';

const test = base.extend({
  cloud: async ({}, use) => { await use({docs: {}, writes: 0, refuse: null}); },
  device: async ({browser, cloud}, use) => {
    const contexts = [], errors = [];
    await use(async () => {
      const context = await browser.newContext({baseURL: SITE, viewport: {width: 1400, height: 900}, serviceWorkers: 'block'});
      contexts.push(context);
      await context.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
      await context.route('**/__cloud/*', route => {
        const uid = route.request().url().split('/').pop(), have = cloud.docs[uid];
        if (cloud.refuse) return route.fulfill({json: {error: cloud.refuse}});
        if (route.request().method() === 'GET') return route.fulfill({json: have || null});
        const {seen, data} = route.request().postDataJSON();
        if ((have ? have.rev : 0) !== seen) return route.fulfill({json: {rev: null}});
        cloud.docs[uid] = {rev: seen + 1, data, saved: Date.now()};
        cloud.writes++;
        return route.fulfill({json: {rev: seen + 1}});
      });
      const page = await context.newPage();
      await flatShelves(page);
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('/');
      return page;
    });
    for (const c of contexts) await c.close();
    expect(errors, 'errors thrown by the page').toEqual([]);
  }
});

const COUNT = '#count';
const synced = cloud => JSON.parse(cloud.docs.u1.data);
async function load(page, n = 12) {
  await importCSV(page, csv(records(n)));
  await expect(page.locator(COUNT)).toHaveText(n + ' books');
}
async function signIn(page) {
  await menu(page, 'signin');
  await page.locator('#menubtn').click();
  await expect(page.locator('#syncline')).not.toHaveText(/^(Syncing…)?$/);
  await page.keyboard.press('Escape');
}
/* what returning to the app does */
const comeBack = page => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
const layout = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEYS.layout);

test('the first device sends its library, and a new one receives it', async ({device, cloud}) => {
  const mac = await device();
  await load(mac);
  await signIn(mac);
  await expect.poll(() => cloud.writes).toBe(1);
  const phone = await device();
  await signIn(phone);
  await expect(phone.locator(COUNT)).toHaveText('12 books');
  expect((await layout(phone)).cases.map(c => c.shelves)).toEqual((await layout(mac)).cases.map(c => c.shelves));
  expect(cloud.writes).toBe(1);
});

test('reloading and returning send nothing when nothing changed', async ({device, cloud}) => {
  const mac = await device();
  await load(mac);
  await signIn(mac);
  await expect.poll(() => cloud.writes).toBe(1);
  await mac.reload();
  await comeBack(mac);
  await mac.waitForTimeout(3000);
  expect(cloud.writes).toBe(1);
  await expect(mac.locator('#clash')).toBeHidden();
});

test('a change on one device reaches the other', async ({device, cloud}) => {
  const mac = await device();
  await load(mac);
  await signIn(mac);
  const phone = await device();
  await signIn(phone);
  await expect(phone.locator(COUNT)).toHaveText('12 books');
  await arrange(phone, 'title');
  await expect.poll(() => cloud.docs.u1.rev, {timeout: 10000}).toBe(2);
  await comeBack(mac);
  await expect(mac.locator('#msg')).toContainText('Updated from your synced library.');
  expect((await layout(mac)).cases[0].shelves).toEqual(synced(cloud).layout.cases[0].shelves);
  await mac.waitForTimeout(3000);
  expect(cloud.docs.u1.rev).toBe(2);
});

async function diverge(device, cloud) {
  const mac = await device();
  await load(mac);
  await signIn(mac);
  const phone = await device();
  await load(phone, 8);
  await menu(phone, 'signin');
  await expect(phone.locator('#clash')).toBeVisible();
  await expect(phone.locator('#clash')).toContainText('This device: 8 books');
  await expect(phone.locator('#clash')).toContainText('Synced: 12 books');
  return {mac, phone};
}

test('different libraries are not replaced until one is chosen', async ({device, cloud}) => {
  const {phone} = await diverge(device, cloud);
  await phone.locator('#clashlater').click();
  await arrange(phone, 'title');
  await comeBack(phone);
  await phone.waitForTimeout(3000);
  expect(cloud.writes).toBe(1);
  await expect(phone.locator(COUNT)).toHaveText('8 books');
  await menu(phone, 'choose');
  await expect(phone.locator('#clash')).toBeVisible();
});

test('choosing the synced copy replaces this device', async ({device, cloud}) => {
  const {phone} = await diverge(device, cloud);
  await phone.locator('#keepsynced').click();
  await expect(phone.locator(COUNT)).toHaveText('12 books');
  await expect(phone.locator('#clash')).toBeHidden();
  expect(cloud.writes).toBe(1);
});

test('choosing the synced copy works with a book open', async ({device, cloud}) => {
  const {phone} = await diverge(device, cloud);
  await phone.locator('#clashlater').click();
  await phone.locator('#wall .book').first().click();
  await menu(phone, 'choose');
  await phone.locator('#keepsynced').click();
  await expect(phone.locator(COUNT)).toHaveText('12 books');
});

test('choosing this device replaces the synced copy', async ({device, cloud}) => {
  const {mac, phone} = await diverge(device, cloud);
  await phone.locator('#keephere').click();
  await expect.poll(() => cloud.docs.u1.rev).toBe(2);
  await comeBack(mac);
  await expect(mac.locator(COUNT)).toHaveText('8 books');
});

test('changes made offline on both devices ask, rather than overwrite', async ({device, cloud}) => {
  const mac = await device();
  await load(mac);
  await signIn(mac);
  const phone = await device();
  await signIn(phone);
  await expect(phone.locator(COUNT)).toHaveText('12 books');
  await phone.context().setOffline(true);
  await arrange(phone, 'title');
  await arrange(mac, 'length');
  await expect.poll(() => cloud.docs.u1.rev, {timeout: 10000}).toBe(2);
  const kept = await layout(phone);
  await phone.context().setOffline(false);
  await expect(phone.locator('#clash')).toBeVisible();
  expect(await layout(phone)).toEqual(kept);
  expect(cloud.docs.u1.rev).toBe(2);
});

test('an open book holds back a download until it is closed', async ({device, cloud}) => {
  const mac = await device();
  await load(mac);
  await signIn(mac);
  const phone = await device();
  await signIn(phone);
  await expect(phone.locator(COUNT)).toHaveText('12 books');
  await mac.locator('#wall .book').first().click();
  await arrange(phone, 'title');
  await expect.poll(() => cloud.docs.u1.rev, {timeout: 10000}).toBe(2);
  const before = await layout(mac);
  await comeBack(mac);
  await mac.waitForTimeout(1000);
  expect(await layout(mac)).toEqual(before);
  await mac.keyboard.press('Escape');
  await expect(mac.locator('#msg')).toContainText('Updated from your synced library.', {timeout: 8000});
});

test('a tab left behind by another tab sends nothing', async ({device, cloud}) => {
  const first = await device();
  await load(first);
  await signIn(first);
  await expect.poll(() => cloud.writes).toBe(1);
  const second = await first.context().newPage();
  await flatShelves(second);
  await second.goto('/');
  await arrange(second, 'title');
  await expect.poll(() => cloud.docs.u1.rev, {timeout: 10000}).toBe(2);
  await comeBack(first);
  await first.waitForTimeout(3000);
  expect(cloud.docs.u1.rev).toBe(2);
  await first.locator('#menubtn').click();
  await expect(first.locator('#syncline')).toContainText('Reload this one');
});

test('signing out stops syncing and keeps the library; a refusal is reported', async ({device, cloud}) => {
  const mac = await device();
  await load(mac);
  await signIn(mac);
  await expect.poll(() => cloud.writes).toBe(1);
  await menu(mac, 'signout');
  await arrange(mac, 'title');
  await mac.waitForTimeout(3000);
  expect(cloud.writes).toBe(1);
  await expect(mac.locator(COUNT)).toHaveText('12 books');
  cloud.refuse = 'permission-denied';
  await signIn(mac);
  await mac.locator('#menubtn').click();
  await expect(mac.locator('#syncline')).toContainText('permission-denied');
});
