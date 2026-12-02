# Virtual Library

A walkable virtual library for the books you've read. Spines are generated (not real covers): thickness from page count, height from format, and a seeded mix of fonts, palettes and layouts. Shelve books by dragging; click one to pull it out.

Single self-contained page: open `index.html` in a browser.

## v0.0.1

First prototype, running on generated sample data (84 invented books).

- 2.5D bookcase wall: 3 shelves, 3 bays, sideways walking, parallax window frieze
- Seeded spine generator with 6 layouts, 14 fonts, genre-keyed palettes
- Snap-to-shelf drag and drop with capacity checks; keyboard and button alternatives
- Detail panel with generated cover, move/nudge buttons, and "New look"
- Arrange by genre, author, title, date read, rating or length; undo; zoom
- Layout saved to localStorage

Not yet: Goodreads CSV import, page-count fallback for blank values, per-book edits, cross-device persistence.
