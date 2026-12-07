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
  <h3>Books</h3>
  <ul>
    <li>Click a book to pull it out.</li>
    <li>Drag a book to reshelve it (press and hold on touch).</li>
    <li>Drop it away from the shelves to unshelve it.</li>
    <li>Shift+click selects a range; Ctrl/⌘+click picks single books.</li>
  </ul>
  <h3>Shelves</h3>
  <ul>
    <li>Click a name plate to style its bookcase.</li>
    <li>Click a shelf’s front edge to add a placard.</li>
    <li>Arrow keys walk the room.</li>
  </ul>
  <h3>Keeping your library</h3>
  <ul>
    <li>Everything is saved in this browser only.</li>
    <li>Use Back up in the &#9776; menu to keep a copy, and Restore to load it.</li>
  </ul>
</dialog>
