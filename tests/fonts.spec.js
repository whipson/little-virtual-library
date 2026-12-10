/* The bookish fonts (v0.0.28): offered in their own group, never dealt, and the older lists keep their order. */
import {test, expect, library, stored, book, shelf} from './helpers.js';
import {records} from './fixtures.js';
import {BOOKFONTS, FONTS, MODFONTS, PARTS, fontName} from '../src/designs.js';

/* the lists as v0.0.27 had them: dealing and saved choices depend on this order */
const OLD = ['Playfair Display', 'Bebas Neue', 'Cormorant Garamond', 'Oswald', 'Abril Fatface', 'Libre Baskerville', 'DM Serif Display', 'Special Elite', 'Space Mono', 'Alfa Slab One', 'Josefin Sans', 'Cinzel', 'Archivo Black', 'Lora', 'Italiana', 'Marcellus', 'Righteous', 'Rozha One',
  'Bricolage Grotesque', 'Syne', 'Space Grotesk', 'Fraunces', 'Unbounded', 'Anton', 'DM Sans', 'Gloock', 'Shrikhand'];

test('the older fonts keep their places and the new ones come last, in their own group', () => {
  expect(PARTS.font.list.slice(0, OLD.length).map(o => o[0])).toEqual(OLD);
  expect(FONTS.concat(MODFONTS).map(fontName)).toEqual(OLD);
  expect(BOOKFONTS.length).toBeGreaterThanOrEqual(8);
  const groups = PARTS.font.list.map(o => o[2]);
  expect(groups.slice(OLD.length)).toEqual(BOOKFONTS.map(() => 'Bookish'));
  expect(new Set(PARTS.font.list.map(o => o[0])).size).toBe(PARTS.font.list.length);
  for (const f of BOOKFONTS) expect(f.f).toBeGreaterThan(.3);
});

test('no book is dealt a bookish font', async ({page}) => {
  await library(page, records(60));
  const used = await page.locator('#wall .book, #cartbooks .book').evaluateAll(els => {
    const names = new Set();
    for (const el of els) for (const n of [el, ...el.querySelectorAll('*')]) {
      const m = /font-family:\s*"?'?([^,;"']+)/.exec(n.getAttribute('style') || '');
      if (m) names.add(m[1].trim());
    }
    return [...names];
  });
  expect(used.length).toBeGreaterThan(5);
  for (const name of BOOKFONTS.map(fontName)) expect(used).not.toContain(name);
});

test('the font list shows a Bookish group and a chosen bookish font is saved and drawn', async ({page}) => {
  await library(page);
  const id = (await shelf(page, 0, 0).locator('.book').evaluateAll(els => els.map(e => e.dataset.id)))[0];
  await book(page, id).click();
  await page.locator('#detail summary').click();
  await page.locator('#d-font').click();
  await expect(page.locator('#detail .fontlist h4')).toHaveText(['Classic', 'Contemporary', 'Bookish']);
  await page.locator('#detail [data-font="EB Garamond"]').click();
  await expect(page.locator('#d-font')).toHaveText('EB Garamond');
  expect((await stored(page)).designs[id].font).toBe('EB Garamond');
  const family = await book(page, id).evaluate(el => [...el.querySelectorAll('*')].map(n => n.style.fontFamily).join('|'));
  expect(family).toContain('EB Garamond');
  /* every bookish font can be chosen */
  for (const f of BOOKFONTS.map(fontName)) {
    await page.locator(`#detail [data-font="${f}"]`).click();
    await expect(page.locator('#d-font')).toHaveText(f);
  }
});
