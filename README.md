# Virtual Library

A walkable virtual library for the books you've read. Spines are generated (not real covers): thickness from page count, a slightly varied height, and a seeded mix of fonts, palettes and designs. Shelve books by dragging; click one to pull it out.

Use it at <https://whipson.github.io/little-virtual-library/>. What changed in each version is in [NEWS.md](NEWS.md).

> **Sign-in is not available.** The ☰ menu has a "Sign in with Google" button, but syncing between devices works only for the app's owner: the database accepts one account. Everyone else uses the app signed out. Your library is kept in your own browser, so use **Back up** and **Restore** to keep a copy or move it to another device.

## The room

The library opens as a 3D room you move along rather than explore freely. Swipe, drag or scroll sideways to walk; a touch swipe glides on and a tap stops it. **Lean in**, pinch or scroll to come close; **◀ ▶** step between bookcases. Choose **Flat shelves** under View in the ☰ menu for the two-dimensional shelves, which also stand in on devices without WebGL 2.

## Getting your books in

Choose **Add book** to enter one by hand, or **Import CSV** from the ☰ menu. Required CSV columns: `Title`, `Spine Title`, `Author`,
`Publication Year`, `Page Count`, `Date Read`, `Star Rating`. `Book Id` is optional but recommended.

- `Spine Title` goes on spines and covers; `Title` shows in the book details. A book with no `Spine Title` uses its title up to the colon.
- Half-star ratings are supported, negative years show as BCE, and a blank page count gets the median width.
- **Edit details**, in a book's panel, changes what Add book asks for. Your changes are kept over the CSV's values when you import again.
- **Add book** needs a title and author; the other fields are optional. If a later CSV has the same title and author, the CSV's version replaces the hand-added one.
- The first import shelves everything by author. Later imports keep your arrangement and put new books in the unshelved section.
- Don't commit your CSV or backup files.

## Shelving

- Drag a book to move it; drop it away from the shelves to unshelve it. **Undo** takes back the last move.
- Shift+click selects a range, Ctrl/⌘+click adds single books; drag a selection to move it. Not yet on touch screens.
- Books stand at the left of a shelf. Open a book and choose **Snap right** to slide it right as far as it can go without passing another book (the books after it come along), or select several and use **Snap right** at the bottom; **Snap left** slides back. It is a position, not a style, so Undo covers it and the style tools never copy it.
- **Arrange shelves by…** in the ☰ menu sorts by author, title, date read, rating or length, flowing across unlocked bookcases. It also puts snapped books back at the left; locked bookcases keep them.
- Click a name plate to style, resize, lock, move or remove that bookcase. **Add bookcase** is in the ☰ menu.
- Click the front edge of a shelf to add a placard (left, centre or right); click one to rename or remove it, or drag it elsewhere.
- After ten seconds with no input the top bar, message line and unshelved header fade away so you can admire the shelves; move, touch or press a key to bring them back. They stay while a pop-up is open.
- Pinch resizes the shelves. With a mouse, hold Ctrl and scroll; on a trackpad, pinch (in Chrome); or use the Zoom buttons. The zoom is smooth, not in steps.
- **Search** (the magnifying glass on a phone held upright, or press `/`) finds a book by title, author or words from both, for example `dickens expectations`. Accents, capitals and punctuation do not matter, and part of a word is enough. Results scroll in the panel; choose one, or press Enter for the first, and the room walks to that book and lights it up (a book in the unshelved section opens that section). The light stays until your next click, tap or key press, so tap the book to open it. This works the same with the style brush on, when a tap gives the book the style.
- **Gradient overlay** (the ☰ menu, under View) washes every book with a colour that follows **date read**, **publication year**, **page count** or **rating**: dark purple for the lowest through blue, teal and green to yellow for the highest. Books are placed by rank, so a few very old or very long books do not turn everything else the same colour (ratings, which take only a few values, are spread evenly from the lowest to the highest star count instead, so equal ratings match); the key under the shelves names the lowest value, the quarter points and the highest, so you can read it. Books with no value for it (no date read, say) are dimmed, and the key counts them. Hovering a book names its value. **Swap colours** reverses the gradient and **Turn off** removes it. It is a way of looking, not part of the library: nothing is saved, and the app opens without it.

## Styling books

Click a book to pull it out, then open **Design**. Each choice can also be shuffled with its ⟳ button.

- **Format**: hardcover or softcover. **Texture**: smooth, cloth, linen or leather for hardcovers; matte or glossy for softcovers. **Height**: a slider that stops on tick marks so books can be matched. **Spacing**: seven steps from tight to wide for the gap between title and author (on spines, and on the windowed and author-first covers). **Text size**: seven steps (60% to 150%, the middle one being the usual size) for all the lettering on that book's spine and cover; text still never grows past the space it has.
- **Font** and **Palette** are shared by the spine and the cover. Fonts are grouped Classic, Contemporary and Bookish; books are dealt the first two, and the Bookish ones (Garamond, Caslon, Bodoni and others) are for choosing by hand. Palettes include strong reds, yellows, blues and greens, black with white, white with black (plus black or white paired with a colour, either way round), and cloth colours.
- **Spine**: typesetting (sideways, spaced capitals or stacked), author name (full name, initial and surname, surname only, initials or none), author position (below or above the title) and motif.
- **Cover**: typesetting and motif.
- **Motifs** are grouped by what is drawn. The newest are floral, trees, female bust, male bust, flower, crescent moon, starry, eagle, triangles, dotted, sun, light bulb and skyline.
- **Editions** motifs, for black-jacketed classics and cloth-bound editions, are listed under their own heading in the motif pickers. Pair a **Black classic** motif with the black palette, or a **Clothbound** pattern with a cloth colour.
- Select several books and choose **Style N books** to change any of these for all of them at once.
- **Copy style** (in a book's details) picks up that book's look; then tap other books to give it to them. Chips choose what is copied: font, palette, spine, cover, format, texture, text size and spacing (height is off at first). Done or Esc puts the brush down; each tap is one Undo step. Shift or Ctrl/⌘+click still selects books, and then **Apply to N selected** (or **Paste copied style** in Style N books) styles them together. Width always follows page count.
- **Undo design choices** returns a book to the design it was dealt.

## On a phone

Add the site to your Home Screen to use it like an app; once opened online it also opens without a connection. Held upright it shows one bookcase per screen; held sideways the shelves fill the screen and panels open at the side. On iPhone, the Home Screen app keeps its own library: **Back up** in the browser, then **Restore** inside it.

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

If Chromium can't be downloaded, set `CHROMIUM_PATH` to an installed Chrome or Chromium.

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
| `designs.js`, `look.js`, `spine.js`, `cover.js`, `editions.js`, `materials.js` | how books and bookcases look; `editions.js` draws the cloth patterns |
| `render.js`, `fit.js`, `shelved.js`, `walk.js` | redrawing after a change, fitting text, and moving around |
| `room.js`, `three/` | the 3D room: it reads the shelves the page has laid out (kept hidden) and paints them in three.js |
| other files | one feature each: dragging, book details, bookcase settings, placards, backup and so on |

The order of the lists in `designs.js` decides each book's dealt design, so add to the end of a list rather than reordering. A new design choice is a new key in `PARTS`: saved libraries without it keep working, because `layout.js` only reads the keys it knows and `look.js` falls back to the dealt design.
