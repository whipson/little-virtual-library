# Virtual Library

A walkable virtual library for the books you've read. Spines are generated (not real covers): thickness from page count, a slightly varied height, and a seeded mix of fonts, palettes and layouts. Shelve books by dragging; click one to pull it out.

Use it at <https://whipson.github.io/little-virtual-library/>.

## v0.0.20

- Removed the strip of arched windows above the shelves; the bookcases get that space

## v0.0.19

- With books selected, **Style N books** changes format, height, font, palette, typesetting or motif for all of them at once
- Only the part you choose changes; where the books differ, the control reads "Mixed"
- Undo takes back a change to several books in one step

## v0.0.18

- Sign in with Google from the ☰ menu to sync your library between devices
- Changes are sent shortly after you make them, and picked up when you return to the app; offline changes go up later
- If two devices both changed, you choose which library to keep; nothing is merged
- The browser's own copy stays: the app works signed out and offline
- Access is limited by the database rules in `firestore.rules`

## v0.0.17

- A phone layout: compact top bar, one bookcase across the screen held upright, panels as sheets
- Pinching resizes the shelves only; panels and the top bar keep their size
- Held sideways, the shelves take most of the screen and panels open at the side
- Touch fixes: no leftover hover lift or long-press callout, narrower scroll edges while dragging, touch wording in How to use
- Add to Home Screen, with its own icon; once opened online, the app also opens without a connection
- On iPhone the home screen app keeps its own library: **Back up** elsewhere, then **Restore** inside it
- Not yet on touch screens: selecting several books

## v0.0.16

- No visible changes: the interface is now built from Svelte 5 components that draw from one central store
- Browser tests cover how the app looks and behaves
- Saved libraries and backup files carry over unchanged

## v0.0.15

- No visible changes: the single page is split into modules under `src/`, built with Vite
- Published with GitHub Pages on every push to `main`
- Opening `index.html` straight from disk no longer works

### Moving a library from an opened file to the website

The website does not see what was saved while opening the file from disk. In the old copy (the `v0.0.14` branch has it) choose **Back up** from the ☰ menu, then choose **Restore** on the website.

## v0.0.14

- **Back up** downloads your books, hand-added books and layout as one JSON file
- **Restore** loads that file, on this or another browser; replacing an existing library takes a second click
- A ☰ menu holds arranging, adding a bookcase, importing, backup and restore, leaving a shorter top bar
- The instructions moved from the bottom of the page into a **How to use** pop-up in the menu
- **Add book** has an optional publication year (negative for BCE)

## v0.0.13

- More design options: 8 spine motifs, 7 cover motifs, 3 cover typesettings and 1 spine typesetting
- 16 stronger palettes (four each of red, yellow, blue and green), listed first among the swatches
- The font list shows each name in its own typeface
- New look is removed; each part's shuffle button now draws from everything in its picker (Plain excepted)
- Existing books are unchanged, including any look picked with New look before

## v0.0.12

- Add a book by hand: title, author, page count, date read and rating; it lands in the unshelved section
- Hand-added books are kept through later CSV imports, and can be removed from their book details
- Warmer, softer look: umber walls, lamplight, muted book colours and gentler edges

## v0.0.11

- Drop a book (or a selection) anywhere away from the shelves to unshelve it; Undo brings it back
- The unshelved section is always there as a drop target, and collapses to a single bar
- Books can be reordered within the unshelved section

## v0.0.10

- Placards on any shelf: click the front edge of a shelf to add one, in a left, centre or right position
- Faint plus marks show the free positions while you move or scroll, and fade when you pause
- Click a placard to rename or remove it; drag it to another position, shelf or bookcase

## v0.0.9

- Each book's design is split into parts you can change in the book details: font and palette (shared by spine and cover), then typesetting and motif for the spine and for the cover
- Pick a part from its list or shuffle it alone; New look still redeals everything

## v0.0.8

- A contemporary family of book designs alongside the classic one: flat colour, large soft shapes, gradients, bold modern type and left-set covers
- About half of books take a contemporary look; the rest look as before. New look redraws from both

## v0.0.7

- Resize a book's height with a slider in the book details; it stops on tick marks so books can be matched, and Reset restores the original
- Larger author names on spines: they turn upright or wrap when that reads bigger, falling back to the surname

## v0.0.6

- Each book can be a hardcover (rounded corners, visible boards) or a softcover (square corners, pages flush with the cover); choose in the book details
- Books start as softcovers
- More variety: new colour palettes, spine designs, cover patterns, ornaments and fonts (existing books are restyled)

## v0.0.5

- Titles in the book details no longer break in the middle of a word; the type shrinks to fit instead

## v0.0.4

- Bookcase style is split into material, finish and ornamentation
- Materials: seven wood species, MDF, steel, and glass shelves on a metal frame
- Finishes depend on the material: clear coat, stains, paint, powder coat or metal
- Ornamentation (wood and MDF): crown and dentil moulding, pediments, fluted pilasters, corbels, beadboard back, plinth
- v0.0.3 finishes carry over

## v0.0.3

- Separate bookcases in place of three long shelves, each with its own width, shelf count, finish and name plate
- Add, reorder, remove and lock bookcases; arranging flows books across the unlocked ones
- A v0.0.2 layout is carried over into standard bookcases
- Multi-select: Shift+click for a range, Ctrl/⌘+click for single books, drag to move them together

## v0.0.2

- CSV import from a refined Goodreads export, replacing the generated sample books
- Spine titles, half stars, BCE years, median width for blank page counts
- Wall grows to fit the library; layout survives re-imports, with an unshelved cart for new books
- Spine text shrinks to fit

## Developing

Needs Node 20.19+ or 22.12+.

Built with Vite and Svelte 5 (without SvelteKit), in plain JavaScript.

```sh
npm install
npm run dev      # local server that reloads as you edit
npm run build    # writes the site to dist/
```

### Tests

Browser tests of the built site, using made-up books.

```sh
npx playwright install chromium   # once
npm test
```

`tests/snapshots/` records how v0.0.15 draws the wall, spines, covers and panels, and what it saves. A difference
there is a change in the app. Only after a change you meant, run `npx playwright test --update-snapshots` and read the diff.
Web fonts are blocked and font sizes are left out of the snapshots. Phone layout, touch and offline use are tested only in Chromium, not on a real phone.

| In `src/` | Holds |
| --- | --- |
| `main.js` | start-up, and the order listeners are attached |
| `Wall.svelte`, `Bookcase.svelte`, `Book.svelte`, `Slot.svelte`, `Cart.svelte` | the bookcases, books, placard slots and unshelved section |
| `TopBar.svelte`, `BookPanel.svelte`, `BookcasePanel.svelte`, `AddBook.svelte`, `Help.svelte`, `Status.svelte` | the controls and panels |
| `screen.js` | the mounted components, for code outside them |
| `store.svelte.js` | every shared value that changes |
| `keys.js` | what the keyboard does across the page |
| `pinch.js` | two-finger zoom of the shelves |
| `account.js`, `sync.js`, `Clash.svelte` | signing in and syncing |
| `firebase.js`, `firebase-config.js` | the only use of the Firebase SDK |
| `offline.js`, `sw.js` | keeping the app on the device for use without a connection |
| `actions.js` | the only way the saved library is changed; each action saves |
| `constants.js`, `dom.js`, `util.js`, `status.js` | shared values and helpers |
| `books.js`, `layout.js`, `sorting.js` | CSV reading, shelf layout and saving |
| `designs.js`, `look.js`, `spine.js`, `cover.js`, `materials.js` | how books and bookcases look |
| `render.js`, `fit.js`, `shelved.js`, `walk.js` | redrawing after a change, fitting text, and moving around |
| other files | one feature each: dragging, book details, bookcase settings, placards, backup and so on |

The order of the lists in `designs.js` decides each book's dealt design, so add to the end of a list rather than reordering.

## Using it

Open the site and choose **Add book**, or **Import CSV** from the ☰ menu. Required columns: `Title`, `Spine Title`, `Author`,
`Publication Year`, `Page Count`, `Date Read`, `Star Rating`. `Book Id` is optional but recommended.

- `Spine Title` goes on spines and covers; `Title` shows in the book details.
- Half-star ratings are supported, negative years show as BCE, and a blank page count gets the median width.
- Click a name plate to style, resize, lock, move or remove that bookcase.
- The first import shelves everything by author. Later imports keep your arrangement and put new books in the unshelved section.
- **Add book** needs a title and author; the other fields are optional. If a later CSV has the same title and author, the CSV's version replaces the hand-added one.
- The books and layout are stored in this browser, and in your own Firebase project if you sign in. Don't commit your CSV or backup files.

Not yet: editing book data.
