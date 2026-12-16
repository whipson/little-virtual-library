# News

What changed in each release of Virtual Library, newest first. The README covers how to use it.

## v0.1.3

- **The app opens straight into the 3D room.** The flat shelves no longer show for a moment while the room loads. If it cannot start, or takes more than eight seconds, the flat shelves appear as before.
- **Spine titles for books you add.** Add book and Edit details have a **Spine title** box for what goes on the spine and cover. Left empty, it is the title up to the colon, so subtitles stay off. The details panel keeps the whole title.

## v0.1.2

- **The unshelved section is back in the 3D room.** Unshelved books no longer wait on a trolley beside the first bookcase: they sit in the same section below the room as on the flat shelves, which folds away the same way. Drag a book from it onto a shelf in the room, or drag one off a shelf down into it, at the spot you want.
- **Placards work again in the 3D room.** The faint + on each free place shows while you move about and fades when you stop, and a placard can be dragged to another place, shelf or bookcase.

## v0.1.1

- **Zooming in the 3D room holds its place.** The Zoom buttons and Lean in no longer jump back to mid-height, and the wheel or a pinch keeps what is under the pointer or fingers where it is.
- Lifting one finger after a pinch no longer throws the view sideways.
- On a phone, dragging a book no longer highlights text or the whole screen. Text outside the boxes you type in can no longer be selected on a touch screen.

## v0.1.0

- **A library room in 3D.** The shelves now stand in a room: bookcases with depth, a floor and a wall, and a camera that walks along them. A book you choose slides out and turns to show its cover.
- **Lean in** (or pinch) to come close to the spines; **◀ ▶**, the bookcase numbers and Search walk you there.
- On a touch screen a swipe **glides** on and slows, and a tap stops it.
- **Flat shelves** are still there: ☰ menu, under View. Each device remembers which it last used, and a device that cannot draw 3D stays flat.
- Your library, backups and sync are unchanged.

## v0.0.38

- **A closer default zoom** on desktop: the opening zoom now fills the window height with the tallest bookcase, instead of leaving about a hundred pixels of empty floor below it (for example 100% rather than 90% in a 900 pixel tall window). It still rounds down, so the whole bookcase fits without scrolling. Phones are unchanged
- **Smoother zoom**: the zoom is no longer held to steps of 0.05 (it is kept to the nearest hundredth), the Zoom buttons move by 0.05 instead of 0.1, and the opening zoom fits the window more exactly. On a mouse or trackpad, **Ctrl and scroll** or a **trackpad pinch** over the shelves zooms continuously: the shelves stretch as you go and are redrawn once, a moment after you stop, with the spot under the pointer kept in place. A wheel notch steps by a tenth. This takes over the browser's own page zoom over the shelves only; the panels and top bar still zoom as before
- **Search lights the book instead of opening it**: choosing a result (or pressing Enter) walks to the book and lifts it with a glowing outline, without opening the details panel, so nothing covers it and the book is no longer pushed behind the panel on a low or end shelf. It is brought to the middle of the whole window, as near as the ends of the wall allow. The light stays until your next click, tap or key press; clicking the lit book opens it. This is the same with the style brush on. Any book that was open is put away
- **The bars fade when you are just looking**: after ten seconds with no mouse move, touch, key or scroll, the top bar, the message line and the unshelved section's header fade away (and the mouse pointer hides), so the bookcases stand alone. A move, touch or key brings them back. Nothing shifts. They stay while any pop-up is open (a book's details, Add book, Search, a bookcase's settings, Style, the menu or a dialog), while books are selected or the style brush is on, and while you drag or type. A touch on a faded control only brings the bars back; it does not press the hidden button. A new message brings them back too

## v0.0.37

- **A tidier top bar on phones**: held upright, the title, Search, Add book and the menu share the first row, and the bookcase numbers get the second row with Undo, so they are no longer squeezed and clipped. The Zoom buttons are hidden on touch phones, upright or sideways; pinch the shelves to zoom

## v0.0.36

- The motif pickers are grouped by **what is drawn**, the same way for spines and covers: Rules and frames, Patterns, Shapes and colour, Sky, Nature, Figures and objects, and Editions. No book changes
- Thirteen **Pictorial** motifs for spines and covers: Floral, Trees, Female bust, Male bust, Flower, Crescent moon, Starry, Eagle, Triangles, Dotted, Sun, Light bulb and Skyline, added to the motif pickers. They work with any palette. No book changes until you choose one, though Shuffle can now pick them

## v0.0.35

- **Texture**: a new choice under Format in a book's details and in Style N books. Hardcovers offer Smooth, Cloth, Linen and Leather; softcovers offer Matte and Glossy. Smooth and Matte are how books already looked, so no book changes until you choose. The texture shows on the spine and the cover and works with any palette. A book remembers its choice if you switch format and back. The style brush has a Texture chip, which gives the texture only to books of the matching format. Textures are saved with the layout, so they are in backups and sync; an older copy of the app would drop them when it re-saves

## v0.0.34

- Twelve **reversed palettes**: every black or white palette with a colour now comes the other way round too (Red with black, Blue with white and so on), with the colour as the cover and spine
- The palette picker is grouped under **headings**: Black with colour, Colour with black, White with colour, Colour with white, Clothbound, Bold, Classic and Contemporary. No book changes its colours

## v0.0.33

- **Edit details**: open a book and choose Edit details to change its title, author, page count, publication year, date read or rating. The book stays where it is and keeps its design; a new page count changes its width, and if it no longer fits its shelf it moves to Unshelved. Edits are saved with the layout, so they are included in backups and sync and survive importing the CSV again (where you have changed a field, your value wins over the CSV's). The CSV itself is not changed. Editing is not covered by Undo, and an older copy of the app would drop the edits when it re-saves
- Books have a bit more **depth on the shelf**: a soft shade falls from the board above across the tops of the books, a thin shadow grounds them where they meet the shelf, and each casts a faint shadow on its neighbours, which shows most where a tall book stands beside a short one. It is only how the shelves are drawn: saved libraries, backups and synced copies are unchanged

## v0.0.32

- New **gradient overlay**. Open the ☰ menu and, under **View**, choose **Gradient by date read**, **by publication year**, **by page count** or **by rating**. Every book is washed with a colour from a gradient laid across that one thing: dark purple for the lowest, then blue, teal and green, to yellow for the highest (a colour-blind-friendly gradient). The spines underneath stay readable, and the hardcover and softcover shading and the selection glow still sit on top
- Books are placed on the gradient by **rank**, not by raw value: the book in the middle of your library is the middle colour. Otherwise one 380 BCE book or one 1,000-page book would stretch the scale and turn the rest the same colour. The cost is that equal steps of colour are not equal steps of date or length, so the **key** under the shelves names the real values at the lowest, the quarter points and the highest (for example `Jan 2010`, `Jul 2013`, `May 2017`, `Mar 2021`, `Sep 2024`). On a phone held upright it shows the lowest, the middle and the highest
- **Rating** is the exception to rank: it takes only ten half-star values, so many books tie and ranking would bunch them. It is spread evenly from the lowest star count given (the first colour) to the highest (the last), so books with the same rating match, and the key reads `1★ 2★ 3★ 4★ 5★` for a library rated 1 to 5. Unrated books (blank or 0) are dimmed
- Books with nothing to place (no date read, no publication year, no page count, no rating) are dimmed instead of coloured, and the key says how many (`1 without`). Date read understands both the CSV's `2020/01/15` and the Add book form's `2020-01-15`
- Hovering a book names its value in the tooltip, for example `(1040 pages)` or `(Read 15 Jan 2020)`
- **Swap colours** reverses the gradient (the key still runs lowest to highest, left to right); **Turn off** removes the overlay. It works on shelved and unshelved books alike, follows books you add, and stays on a book when you restyle it
- It is only a way of looking: nothing is saved or synced, the library, backups and synced copies are unchanged, and the app opens with the overlay off

## v0.0.31

- New **Search** button in the top bar (a magnifying glass on a phone held upright, in the second row beside Zoom). It opens a panel with a box and a scrolling list of results: type part of a title, part of an author's name, or words from both (`dickens expectations`). Every word typed has to appear in the title or the author; capitals, accents and punctuation are ignored, so `garcia marquez` finds García Márquez and `enders` finds Ender's Game. Results show the title, the author and where the book stands (bookcase and shelf, or Unshelved)
- Twelve more **black and white palettes**, listed after Black with white and White with black among the swatches: Black with red, gold, emerald, cobalt, orange and pink; White with red, blue, green, orange, pink and teal. Each is two colours only: the black or white ground, and the colour for both the text and the accent, as Black with white is (so the white ones no longer have black as a second colour). Like the other Editions palettes they are never dealt, so no book changes; choose one by hand, or the palette shuffle can land on one. Saved libraries are unaffected
- Pressing **/** anywhere (not while typing in a box) opens Search with the cursor ready
- Better matches come first: the words as typed, then words that start a word, then pieces of words (so `ann` lists Anna before Joanna); then by title. A list over 100 is cut there and says so; type more to narrow it
- Choosing a result (or pressing Enter for the first) closes the panel, opens that book as if you had clicked it, and walks the room to it, keeping it clear of the details panel. If the unshelved section is folded away it opens. The arrow keys move through the results, and Esc or ✕ closes the panel. What you typed is still there when you open it again, so a wrong pick is one click from the same list
- With the style brush on, choosing a result shows the book (it flashes) without opening its details, so you can tap it to give it the style
- Opening the panel puts away any other panel and lets go of selected books, like the Add book form
- On a phone held upright the details sheet covers the lower part of the screen, as it does when you tap a book, so a book on a low shelf can be behind it: close the sheet to see it standing out
- Nothing is saved or synced for this; saved libraries, backups and synced copies are unchanged

## v0.0.30

- A bookcase's name plate (the plate for the whole bookcase, not a shelf placard) can now be removed: untick Show the name plate in the bookcase's settings. The bookcase keeps its top rail, which still opens the settings when clicked or tapped (it lights faintly on hover), and ticking the box brings the plate back. The name is kept
- Covered by Undo. Saved only when hidden, so libraries and backups from earlier versions load unchanged with every plate showing; an older copy of the app would show the plate again when it re-saves

## v0.0.29

- Dragging a book should feel smoother. A Chrome performance recording showed the lag was graphics work, not the drag code: with a book held, the browser was re-blurring the drop shadow of every bookcase under it on every frame, and re-testing thousands of spines for the pointer
- While a book is held, the page now switches off the blurred bookcase shadow (a plain shadow stands in for it), the hover lift and its animation, and mouse hit-testing of the wall. Everything returns when the book is dropped or Esc is pressed. Nothing changes when no book is being held
- Touch drags keep hit-testing on (the held finger needs it); they get the shadow and hover changes only

## v0.0.28

- Adding a book now closes the Add a book window and opens the new book, shown lifted and outlined in Unshelved with its details panel, as if you had clicked it. Any selected books are deselected, and the "Added … to Unshelved" message appears in the message line at the bottom
- A book that is already in your library still keeps the window open, with the reason shown in it
- New **Snap right** and **Snap left**. Books stand at the left of a shelf; Snap right slides a book right as far as it can go without passing another book, leaving the space between. Books never change order, so a book with others to its right carries them along: snap the last book and only it moves, snap the third from last and the three stand at the right end together. Snap left is the reverse, sliding a book left and carrying any snapped books before it. They are in a book's details (next to Left, Right and Shelf up and down) and at the bottom of the screen while books are selected; with several selected, the earliest (for right) or latest (for left) on each shelf decides. On a phone, use the book's details
- It is a position, not a style: it is not in the Design options, Style books or Copy style, and Reset or Undo design choices do not touch it. Undo takes back each snap, like a move
- Dropping a book among the snapped books joins them; dropping it anywhere else on the shelf stands it with the left-hand books. Left and Right move a book within its own group only. Shelf up or down keeps a snapped book snapped
- **Arrange shelves by…** puts every book back at the left; locked bookcases keep theirs
- Saved libraries, backups and synced copies load unchanged (no snapped books) and carry a new per-shelf count from now on. An older copy of the app (such as a stale cached page) would show the books at the left again when it re-saves
- Ten more **bookish fonts**, in a new **Bookish** group at the end of the Font list: EB Garamond, Libre Caslon Text, Old Standard TT, Bodoni Moda, Spectral, Goudy Bookletter 1911, IM Fell English, Forum, UnifrakturCook (blackletter) and Cinzel Decorative (capitals). Books are never dealt them, so no book changes: choose one by hand, or shuffle can land on one. They load from Google Fonts like the rest, in their own request so a problem with them cannot affect the others
- Not seen in the real faces yet: how much room each takes is an estimate, so the first look may show a title a little too large or small until the fitting settles. Tell me which ones to adjust, drop or swap

## v0.0.27

- New **Spacing** slider in the book panel and in Style books: seven steps from tight to wide for the space between a book's title and author, the middle step being the usual layout. Saved with the layout; books you have not touched look exactly as before. Reset returns to the usual spacing
- On spines it works with every design that shows an author, including author above the title and the windowed library (its short rule stays midway between the two). Wide moves the author's area away from the title's, so long titles may get smaller; tight slides each line towards the other inside the space the design gave it, so it can never run into a rule, plate or the other line. Titles that already fill their space have little room to tighten
- On covers it applies only to the windowed library (tight brings title and author much closer; wide has little room in that small window) and to Author first (it moves the title). It is greyed out for other covers and for books with no author on the spine
- Style brush: a new **Spacing** chip (on at first) copies it; **Paste copied style** in Style N books covers it too
- Saved libraries, backups and synced copies load unchanged. An older copy of the app (such as a stale cached page) would drop the spacing when it re-saves

## v0.0.26

- New **Copy style** button in a book's details: it picks up that book's look, then tapping other books gives it to them (the style brush). It works by touch, so it is the way to style several books on a phone, where selecting several books is not available
- While the brush is on, a bar shows the copied style (font, colours) with chips for what to give: **Font**, **Palette**, **Spine**, **Cover**, **Format** and **Text size** are on; **Height** is off until you switch it on. Your chips are remembered for the next copy. **Done** or Esc puts the brush down
- Each tap is one Undo step. Tapping the book the style came from does nothing; the book itself is never changed
- A book that was only ever dealt its design copies exactly as it looks, because the style is written onto each book as explicit choices. One limit: a dealt book whose colours were randomly swapped (about one in six classic books) gives its palette's usual colours, as palettes have no swapped version
- With a mouse: Shift or Ctrl/⌘+click still selects books while the brush is on, and the bar offers **Apply to N selected**; **Paste copied style** is also in Style N books
- A book's width is never copied: it follows page count
- The copied style is not saved: it is gone when the page reloads. No saved data changes, so libraries, backups and synced copies load as before
- Sideways on a phone the message line sits under the bar rather than over it while the brush is on

## v0.0.25

- The spine **Typesetting** list is split in two: **Typesetting** (Sideways, Spaced capitals, Stacked) and a new **Author name** picker (Full name, Initial and surname, Surname only, Initials, No author), so any name style combines with any typesetting
- Books you have already set up look exactly as before: each old typesetting (for example "Spaced capitals, full name" or "Stacked, with author") becomes the matching typesetting and author name. This also covers books that were never styled
- "Title only" and "Stacked title only" are now the "No author" choice. Picking a new typesetting on a book that has no author on its spine keeps it that way until you choose an author name
- With **Stacked** typesetting the author's name is stacked as well, one word per line, instead of being set sideways
- Library copies saved by this version carry a format marker; an older copy of the app (such as a stale cached page) will show the new choices as plain typesetting and may drop the author name when it re-saves

## v0.0.24

- New spine **Typesetting** option, "Stacked, with author": the title one word per line, as in "Stacked title only", with the author kept on the spine
- The two stacked options now sit together under a "Stacked" heading
- New **Windowed library** motif for spines and covers (under Editions), inspired by black-jacketed library classics: a small light window holding the title and author, and a ring device at the foot of the spine. Original drawing, no publisher name or logo
- Cover titles and authors are now fitted inside a framed cover's margins, so a long word no longer runs into the frame (this was already the case before this release)
- New **Text size** slider in the book panel and in Style books: seven steps (60% to 150%) that scale all the lettering on a book's spine and cover; Reset returns to the usual size. Saved with the layout; books you have not touched look exactly as before

## v0.0.23

- The spine **Typesetting** list is grouped under headings (Sideways, Spaced capitals, Title and initials, Title only), so the variants sit together
- Display only: saved libraries, backups and synced copies are unchanged

## v0.0.22

- The author's full name is now part of the spine **Typesetting** list ("Sideways, full name" and "Spaced capitals, full name"), so the two no longer conflict; the separate **Author name** picker is gone
- **Author position** (below or above the title) stays its own choice
- A full-name choice made in v0.0.21 carries over to the matching typesetting

## v0.0.21

- Fixed: held sideways on a phone, the "Virtual Library" title was pushed into the bottom-left corner and cut off
- Fixed: in **Add book**, the Date read field no longer runs into the Rating field on iPhone
- Spine layouts: **Author name** (initial and surname, or the full name) and **Author position** (below or above the title), set in the Design pickers; they combine with any typesetting and motif
- New palettes: Black with white, White with black, and six Clothbound colours
- New "Editions" designs for spines and covers, inspired by black-jacketed classics and cloth-bound editions: a **Black classic** motif and four **Clothbound** patterns (lattice, scales, fleurons, foliage)
- Books you have already styled look exactly as before; the new choices are saved with the rest of the layout
- Release notes moved out of the README into this file (`NEWS.md`)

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
