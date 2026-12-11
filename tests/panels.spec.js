/* Finer behaviour of the book details and bookcase settings panels. */
import {test, expect, library, stored, book, arrange} from './helpers.js';
import {records, idOf} from './fixtures.js';

const small = records(8);
const [first, second] = [idOf(small[0]), idOf(small[1])];
const detail = page => page.locator('#detail');
const editor = page => page.locator('#editor');
const plate = page => page.locator('#wall .plate').first();

test('open design sections stay open from one book to the next', async ({page}) => {
  await library(page, small);
  await book(page, first).click();
  await page.locator('#detail summary').click();
  await page.locator('#detail [data-act="swatches"]').click();
  await page.locator('#d-font').click();
  await page.locator('#detail [data-act="close"]').click();
  await book(page, second).click();
  await expect(page.locator('#detail h2')).toHaveText(small[1][0]);
  await expect(page.locator('#detail details')).toHaveAttribute('open', '');
  await expect(page.locator('#detail .chips')).toBeVisible();
  await expect(page.locator('#detail .fontlist')).toBeVisible();
});

test('opening the font list shows the chosen font', async ({page}) => {
  await library(page, small);
  await book(page, first).click();
  await page.locator('#detail summary').click();
  await page.locator('#d-font').click();
  await page.locator('#detail [data-font="Syne"]').click();
  await page.locator('#d-font').click();
  await page.locator('#d-font').click();
  await expect(page.locator('#detail [data-font="Syne"]')).toBeInViewport();
  expect(await page.locator('#detail .fontlist').evaluate(e => e.scrollTop)).toBeGreaterThan(0);
});

test('a keyboard shuffle keeps focus on its button', async ({page}) => {
  await library(page, small);
  await book(page, first).click();
  await page.locator('#detail summary').click();
  const shuffle = page.locator('#detail [data-shuffle="pal"]');
  await shuffle.focus();
  await page.keyboard.press('Enter');
  await expect(shuffle).toBeFocused();
  await page.keyboard.press('Enter');
  expect((await stored(page)).designs[first].pal).toBeTruthy();
});

test('undo updates the open book details', async ({page}) => {
  await library(page, small);
  await book(page, first).click();
  const shelved = page.locator('#detail dd').last();
  const before = await shelved.textContent();
  await page.locator('#detail [data-act="down"]').click();
  await expect(shelved).not.toHaveText(before);
  await page.locator('#undo').click();
  await expect(shelved).toHaveText(before);
});

test('the height slider shows each book’s own height', async ({page}) => {
  await library(page, small);
  await book(page, first).click();
  const slider = page.locator('#bookh');
  const own = await slider.inputValue();
  await slider.focus();
  await slider.press('ArrowRight');
  await slider.press('ArrowRight');
  const set = await slider.inputValue();
  await book(page, second).click();
  await book(page, first).click();
  await expect(slider).toHaveValue(set);
  await page.locator('#detail [data-act="autoh"]').click();
  await expect(slider).toHaveValue(own);
});

test('a waiting book removal is forgotten after doing something else', async ({page}) => {
  await library(page, small);
  await page.locator('#addbook').click();
  await page.locator('#a-title').fill('Brief Stay');
  await page.locator('#a-author').fill('A. Guest');
  await page.locator('#addform button[type="submit"]').click();
  await expect(page.locator('#adder')).toBeHidden();
  const added = page.locator('#cartbooks .book').first();
  const remove = page.locator('#detail [data-act="delete"]');
  await expect(remove).toBeVisible();
  await remove.click();
  await expect(remove).toHaveText('Click again to remove');
  await page.locator('#detail [data-act="hard"]').click();
  await expect(remove).toHaveText('Remove book');
  await remove.click();
  await book(page, first).click();
  await expect(remove).toHaveCount(0);
  await added.click();
  await expect(remove).toHaveText('Remove book');
});

test('undo updates the open bookcase settings', async ({page}) => {
  await library(page, small);
  await plate(page).click();
  await page.locator('#cname').fill('Front Room');
  await page.locator('#cname').press('Enter');
  await expect(page.locator('#editor h2')).toHaveText('Front Room');
  await page.locator('#undo').click();
  await expect(page.locator('#editor h2')).toHaveText('Bookcase 1');
  await expect(page.locator('#cname')).toHaveValue('');
});

test('undoing away the bookcase being styled closes its settings', async ({page}) => {
  await library(page, small);
  await page.locator('#menubtn').click();
  await page.locator('#addcase').click();
  await expect(editor(page)).toBeVisible();
  await page.locator('#undo').click();
  await expect(editor(page)).toBeHidden();
});

test('arranging updates the open settings, and the book count follows', async ({page}) => {
  await library(page, small);
  await page.locator('#menubtn').click();
  await page.locator('#addcase').click();
  await expect(page.locator('#editor dd')).toHaveText('0');
  await arrange(page, 'title');
  await page.locator('#menubtn').click();
  await plate(page).click();
  await expect(page.locator('#editor dd')).toHaveText('8');
});

test('moving a bookcase keeps its settings open on it', async ({page}) => {
  await library(page, small);
  await page.locator('#menubtn').click();
  await page.locator('#addcase').click();
  await page.locator('#cname').fill('Traveller');
  await page.locator('#cname').press('Enter');
  await page.locator('#editor [data-act="earlier"]').click();
  await expect(page.locator('#editor h2')).toHaveText('Traveller');
  await expect(page.locator('#editor [data-act="earlier"]')).toBeDisabled();
  await expect(page.locator('#wall .plate').first()).toContainText('Traveller');
});

test('a name still being typed is kept when the settings close', async ({page}) => {
  await library(page, small);
  await plate(page).click();
  await page.locator('#cname').fill('Unfinished');
  await page.locator('#editor [data-act="close"]').click();
  await expect(plate(page)).toContainText('Unfinished');
});

test('a bookcase name plate can be hidden, still opens the settings, and comes back', async ({page}) => {
  await library(page, small);
  await plate(page).click();
  await page.locator('#cname').fill('Favourites');
  await page.locator('#cname').press('Enter');
  await expect(plate(page)).toHaveText('Favourites');
  expect((await stored(page)).cases[0].noPlate).toBeUndefined();

  await editor(page).locator('#cplate').uncheck();
  await expect(plate(page)).toHaveText('');
  await expect(plate(page)).toHaveClass(/bare/);
  expect((await stored(page)).cases[0].noPlate).toBe(true);
  expect((await stored(page)).cases[0].name).toBe('Favourites');

  /* the bare rail still opens the settings */
  await page.locator('#editor [data-act="close"]').click();
  await expect(editor(page)).toBeHidden();
  await plate(page).click();
  await expect(editor(page)).toBeVisible();
  await expect(editor(page).locator('#cplate')).not.toBeChecked();

  /* shelf placards are untouched and the hidden plate survives a reload */
  await page.reload();
  await expect(plate(page)).toHaveClass(/bare/);

  await plate(page).click();
  await editor(page).locator('#cplate').check();
  await expect(plate(page)).toHaveText('Favourites');
  expect((await stored(page)).cases[0].noPlate).toBeUndefined();
});

test('hiding a name plate is covered by Undo', async ({page}) => {
  await library(page, small);
  await plate(page).click();
  await editor(page).locator('#cplate').uncheck();
  await expect(plate(page)).toHaveClass(/bare/);
  await page.locator('#undo').click();
  await expect(plate(page)).not.toHaveClass(/bare/);
});
