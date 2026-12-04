# Virtual Library

A walkable virtual library for the books you've read. Spines are generated (not real covers): thickness from page count, a slightly varied height, and a seeded mix of fonts, palettes and layouts. Shelve books by dragging; click one to pull it out.

Single self-contained page: open `index.html` in a browser.

## v0.0.2

- CSV import from a refined Goodreads export, replacing the generated sample books
- Spine titles, half stars, BCE years, median width for blank page counts
- Wall grows to fit the library; layout survives re-imports, with an unshelved cart for new books
- Spine text shrinks to fit

## Using it

Open `index.html` and choose **Import CSV**. Required columns: `Title`, `Spine Title`, `Author`,
`Publication Year`, `Page Count`, `Date Read`, `Star Rating`. `Book Id` is optional but recommended.

- `Spine Title` goes on spines and covers; `Title` shows in the book details.
- Half-star ratings are supported, negative years show as BCE, and a blank page count gets the median width.
- The first import shelves everything by author. Later imports keep your arrangement and put new books in the cart.
- The books and layout are stored only in this browser. Don't commit your CSV.

Not yet: layout backup, per-book edits, cross-device persistence.
