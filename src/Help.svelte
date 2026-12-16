<script>
  let dialog;

  export function show(){dialog.showModal();}
  export function isOpen(){return dialog.open;}

  /* a click on the dimmed surround closes it */
  function surround(e){
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog id="help" bind:this={dialog} aria-labelledby="helph" onclick={surround}>
  <button type="button" class="x" id="helpclose" aria-label="Close instructions" onclick={()=>dialog.close()}>✕</button>
  <h2 id="helph">How to use</h2>
  <h3>The room</h3>
  <ul>
    <li>The library opens as a room in 3D. To go back to flat shelves, open the &#9776; menu and choose Flat shelves; 3D room returns. Each device remembers its own choice.</li>
    <li>Lean in brings you close to the books; ◀ and ▶ walk from bookcase to bookcase.</li>
    <li class="touch-only">Swipe and let go to glide along the room; tap to stop.</li>
  </ul>
  <h3>Books</h3>
  <ul>
    <li class="mouse-only">Click a book to pull it out. To look closer, use the Zoom buttons, or hold Ctrl and scroll (on a trackpad, pinch).</li>
    <li class="touch-only">Tap a book to pull it out; pinch the shelves to look closer.</li>
    <li>To correct a book’s title, author, pages, year, date read or rating, open it and choose Edit details.</li>
    <li class="mouse-only">Drag a book to reshelve it.</li>
    <li class="touch-only">Press and hold a book, then drag to reshelve it.</li>
    <li>Drop it away from the shelves to unshelve it.</li>
    <li class="mouse-only">Shift+click selects a range; Ctrl/⌘+click picks single books.</li>
    <li class="mouse-only">With books selected, use Style at the bottom to restyle them together.</li>
    <li>Open a book and choose Snap right to slide it right as far as it can go without passing another book (the books after it come along); Snap left slides it back. With books selected, Snap left and Snap right are at the bottom too.</li>
    <li>To copy one book’s style to others, open it and choose Copy style, then tap the books that should match. Done stops.</li>
  </ul>
  <h3>Shelves</h3>
  <ul>
    <li class="mouse-only">Click a name plate to style its bookcase.</li>
    <li class="touch-only">Tap a name plate to style its bookcase.</li>
    <li>To remove a bookcase’s name plate, untick Show the name plate in its settings. The bare top rail still opens the settings, so you can bring the plate back.</li>
    <li class="mouse-only">Click a shelf’s front edge to add a placard.</li>
    <li class="touch-only">Tap a shelf’s front edge to add a placard.</li>
    <li>To find a book, choose Search (the magnifying glass on a phone held upright) and type part of its title, its author, or words from both. Choose a result and the room walks to that book and lights it up; tap it to open it.<span class="mouse-only"> Pressing / opens Search too.</span></li>
    <li>To see your library as a gradient, open the &#9776; menu and choose a gradient under View: by date read, publication year, page count or rating. Every book is washed with a colour from dark purple (lowest) through teal and green to yellow (highest), and a key under the shelves names the values. Books with nothing to place are dimmed. Swap colours reverses it; Turn off puts the books back.</li>
    <li class="mouse-only">Arrow keys walk the room.</li>
    <li class="touch-only">Swipe to walk the room.</li>
  </ul>
  <h3>Keeping your library</h3>
  <ul>
    <li>Everything is saved in this browser.</li>
    <li>Sign in with Google, from the &#9776; menu, to keep your devices in step. If two have changed, you choose which library to keep.</li>
    <li>Use Back up in the &#9776; menu to keep a copy, and Restore to load it.</li>
    <li class="touch-only">On iPhone, choose Share, then Add to Home Screen. The home screen app keeps its own library, so use Restore inside it.</li>
  </ul>
</dialog>
