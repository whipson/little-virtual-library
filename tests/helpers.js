import {test as base, expect} from '@playwright/test';
import {csv, records} from './fixtures.js';

/* Web fonts are blocked so that text measures the same on every run. Page errors fail the test. */
export const test = base.extend({
  page: async ({page}, use) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await flatShelves(page);
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    /* no test talks to the real sign-in service */
    await page.context().route(/(identitytoolkit|securetoken|www)\.googleapis\.com|apis\.google\.com|firebaseapp\.com/, r => r.abort());
    await use(page);
    expect(errors, 'errors thrown by the page').toEqual([]);
  }
});
export {expect};

/* These tests read the flat shelves; three.spec.js covers the 3D room. Set on every load, as storage gets cleared. */
export const flatShelves = page => page.addInitScript(() => {
  if (!localStorage.getItem('virtual-library-view')) localStorage.setItem('virtual-library-view', 'flat');
});

export const KEYS = {layout: 'virtual-library-v3', old: 'virtual-library-v2', csv: 'virtual-library-csv', added: 'virtual-library-added', cart: 'virtual-library-cart-closed'};

/* Open the app, optionally with browser storage filled in first (once, so reloads keep later changes). */
export async function open(page, storage) {
  await page.goto('/');
  if (storage) {
    await page.evaluate(items => {
      localStorage.clear();
      for (const [k, v] of Object.entries(items)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    }, storage);
    await page.reload();
  }
  await expect(page.locator('#addbook')).toBeVisible();
}

export async function importCSV(page, text = csv()) {
  await page.locator('#file').setInputFiles({name: 'books.csv', mimeType: 'text/csv', buffer: Buffer.from(text)});
}

export async function library(page, rows = records()) {
  await open(page);
  await importCSV(page, csv(rows));
  await expect(page.locator('#msg')).toContainText('Imported ' + rows.length + ' books');
}

export const stored = (page, key = KEYS.layout) => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), key);
export const book = (page, id) => page.locator(`.book[data-id="${id.replace(/["\\]/g, '\\$&')}"]:not(.ghost)`);
export const shelf = (page, c, r) => page.locator(`#wall .shelf[data-c="${c}"][data-r="${r}"]`);
export const slot = (page, c, r, s) => page.locator(`#wall .slot[data-c="${c}"][data-r="${r}"][data-s="${s}"]`);

export async function menu(page, id) {
  await page.locator('#menubtn').click();
  await page.locator('#' + id).click();
}

export async function arrange(page, by) {
  await page.locator('#menubtn').click();
  await page.locator('#arrange').selectOption(by);
}

const frames = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));

/* Press on one element and release at a point, moving in steps as a hand would. */
export async function drag(page, from, to, {release = true} = {}) {
  await from.scrollIntoViewIfNeeded();
  const a = await from.boundingBox();
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2, {steps: 3});
  await page.mouse.move(to.x, to.y, {steps: 10});
  await frames(page);
  if (release) await page.mouse.up();
}

export async function point(locator, fx = .5, fy = .5) {
  const b = await locator.boundingBox();
  return {x: b.x + b.width * fx, y: b.y + b.height * fy};
}

/*
  A plain-text picture of part of the page: tags, classes, labels, styles and text.
  Framework comments and generated class names are left out, so a rewrite can match it.
  Font sizes are left out because they depend on the fonts installed on the machine.
*/
export async function outline(page, selector) {
  return page.locator(selector).evaluate(root => {
    const lines = [];
    const keep = ['id', 'type', 'title', 'role', 'aria-label', 'aria-pressed', 'aria-expanded', 'data-id', 'data-c', 'data-r', 'data-s', 'data-act'];
    /* styles are compared as the browser reads them, not as the code happened to write them */
    const probe = document.createElement('i');
    const tidy = s => { probe.style.cssText = s; return probe.style.cssText; };
    const style = s => tidy(s).split(/;\s+|;$/).map(x => x.trim()).filter(x => x && !x.startsWith('font-size')).sort()
      .join('; ').replace(/-?\d+\.\d+/g, n => String(Math.round(n * 10) / 10));
    (function walk(el, depth) {
      const pad = '  '.repeat(depth);
      const cls = [...el.classList].filter(c => !c.startsWith('svelte-') && c !== 'active').sort();
      let line = pad + el.tagName.toLowerCase() + cls.map(c => '.' + c).join('');
      for (const a of keep) if (el.hasAttribute(a)) line += ` ${a}="${el.getAttribute(a)}"`;
      if (el.hidden) line += ' hidden';
      if (el.disabled) line += ' disabled';
      if (el.checked) line += ' checked';
      if ('value' in el && /^(INPUT|SELECT)$/.test(el.tagName)) line += ` value="${el.value}"`;
      if (el.getAttribute('style')) line += ` {${style(el.getAttribute('style'))}}`;
      lines.push(line);
      if (el.namespaceURI.endsWith('svg')) {
        lines.push(pad + '  ' + el.innerHTML.replace(/<!--.*?-->/g, '').replace(/-?\d+\.\d+/g, n => String(Math.round(n * 10) / 10)));
        return;
      }
      for (const node of el.childNodes) {
        if (node.nodeType === 3 && node.textContent.trim()) lines.push(pad + '  "' + node.textContent.trim() + '"');
        else if (node.nodeType === 1) walk(node, depth + 1);
      }
    })(root, 0);
    return lines.join('\n') + '\n';
  });
}
