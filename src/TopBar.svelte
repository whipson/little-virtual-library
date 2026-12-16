<script>
  import {flushSync} from 'svelte';
  import {prepareAccount, signIn, signOut} from './account.js';
  import {canRoom, toggleRoom} from './room.js';
  import {downloadBackup, disarmRestore, restoreFile, restorePending} from './backup.js';
  import {addBookcase} from './bookcases.js';
  import {importFile} from './importing.js';
  import {caseName} from './layout.js';
  import {OVERLAYS, OVERLAY_KEYS, setOverlay} from './overlay.svelte.js';
  import {screen} from './screen.js';
  import {say} from './status.js';
  /* renamed: a variable called `state` would clash with the $state rune */
  import {app, state as layout} from './store.svelte.js';
  import {arrangeShelves, undoLast} from './toolbar.js';
  import {goBay, walk, zoomBy} from './walk.js';

  let open=$state(false);
  let addButton, searchButton, menuButton, menu, restoreButton, csvInput, backupInput;

  export function menuIsOpen(){return open;}
  export function openMenu(){
    prepareAccount();
    open=true;flushSync();
    /* when the bar wraps, the button can sit near the left edge: slide the menu back on screen */
    menu.style.right='0';
    const over=8-menu.getBoundingClientRect().left;
    if(over>0)menu.style.right=-over+'px';
  }
  export function closeMenu(){
    open=false;flushSync();
    /* closing the menu drops a restore that was waiting to be confirmed */
    if(app.pending){disarmRestore();say('Restore cancelled.');}
  }
  export function focusMenuButton(){menuButton.focus();}
  export function focusAddButton(){addButton.focus();}
  export function focusSearchButton(){searchButton.focus();}

  /* Choosing an action closes the menu. Restore stays open for its second click. */
  function chosen(e){
    const button=e.target.closest('button');
    if(button&&button!==restoreButton)closeMenu();
  }
  function outside(e){if(open&&!e.target.closest('.menu-wrap'))closeMenu();}
  function arrange(e){
    const by=e.currentTarget.value;
    e.currentTarget.value='';
    if(!by)return;
    closeMenu();arrangeShelves(by);
  }
  function overlaid(e){
    setOverlay(e.currentTarget.value);
    closeMenu();
  }
  function restore(){
    if(app.pending){restorePending();return;}
    closeMenu();backupInput.click();
  }
  /* hand over the chosen file and clear the input, so the same file can be chosen again */
  function picked(e,use){
    const file=e.currentTarget.files[0];
    e.currentTarget.value='';
    if(file)use(file);
  }
</script>

<svelte:document onpointerdown={outside}/>

<header class="bar">
  <div class="brand">Virtual Library<small id="count">{app.books.length?app.books.length+' books':''}</small></div>
  <div class="group actions">
    <button id="addbook" bind:this={addButton} onclick={()=>screen.adder.open()}>Add book</button>
    <button id="undo" disabled={!app.undoStack.length} onclick={undoLast}>Undo</button>
  </div>
  <div class="group search">
    <!-- on a phone held upright the word gives way to a magnifying glass, so the title keeps its room -->
    <button id="searchbtn" bind:this={searchButton} aria-label="Search books" title="Search by title or author" disabled={!app.books.length} onclick={()=>screen.search.open()}>
      <span class="word">Search</span>
      <svg class="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><circle cx="6.5" cy="6.5" r="4.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 10l4.5 4.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
    </button>
  </div>
  <div class="group bays" id="bays">
    <span class="lbl">Walk</span>
    <button id="prev" aria-label="Walk left" onclick={()=>walk(-1)}>&#8249;</button>
    <span id="baybtns" class="group bays">
      {#each layout.cases as c, i}
        <button data-bay={i} title={caseName(i)} aria-label={'Go to '+caseName(i)} aria-current={String(app.bay===i)} onclick={()=>goBay(i)}>{i+1}</button>
      {/each}
    </span>
    <button id="next" aria-label="Walk right" onclick={()=>walk(1)}>&#8250;</button>
  </div>
  <div class="group zoom">
    <span class="lbl">Zoom</span>
    <button id="zout" aria-label="Zoom out" onclick={()=>zoomBy(-.05)}>&minus;</button><button id="zin" aria-label="Zoom in" onclick={()=>zoomBy(.05)}>+</button>
  </div>
  <div class="menu-wrap">
    <button id="menubtn" bind:this={menuButton} aria-label="Menu" aria-expanded={open} aria-controls="menu" title="Menu" onclick={()=>open?closeMenu():openMenu()}>&#9776;</button>
    <!-- the buttons inside take the keyboard; this only closes the menu after one is chosen -->
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
    <div id="menu" bind:this={menu} role="group" aria-label="Library menu" hidden={!open} onclick={chosen}>
      <span class="lbl">Shelves</span>
      <select id="arrange" aria-label="Arrange all shelves" onchange={arrange}>
        <option value="">Arrange shelves by…</option>
        <option value="author">Author</option>
        <option value="title">Title</option>
        <option value="read">Date read</option>
        <option value="rating">Rating</option>
        <option value="length">Length</option>
      </select>
      <button id="addcase" disabled={!app.books.length} onclick={addBookcase}>Add bookcase</button>
      <span class="lbl">View</span>
      {#if canRoom()}<button id="roombtn" onclick={toggleRoom}>{app.room?'Flat shelves':'3D room'}</button>{/if}
      <select id="overlayselect" aria-label="Gradient overlay" title="Colour every book along a gradient" disabled={!app.books.length} value={app.overlay||''} onchange={overlaid}>
        <option value="">No gradient overlay</option>
        {#each OVERLAY_KEYS as key}<option value={key}>Gradient by {OVERLAYS[key].name.toLowerCase()}</option>{/each}
      </select>
      <span class="lbl">Library</span>
      <button id="import" onclick={()=>csvInput.click()}>Import CSV</button>
      <button id="backup" disabled={!app.books.length} title="Download your books and layout as one file" onclick={downloadBackup}>Back up</button>
      <button id="restore" bind:this={restoreButton} title="Load a backup file, replacing the library in this browser" onclick={restore}>{app.pending?'Replace library?':'Restore'}</button>
      <span class="lbl">Account</span>
      {#if app.user}
        <span class="who" id="who">Signed in as {app.user.email}</span>
        <span class="who" id="syncline" role="status">{app.sync}</span>
        {#if app.clash}<button id="choose" onclick={()=>screen.clash.show()}>Choose which to keep</button>{/if}
        <button id="signout" onclick={signOut}>Sign out</button>
      {:else if app.account==='failed'}
        <!-- a browser remembers a failed load, so only a fresh page can try again -->
        <button id="signin" onclick={()=>location.reload()}>Sign-in did not load: reload</button>
      {:else}
        <button id="signin" disabled={app.account!=='ready'} onclick={signIn}>Sign in with Google</button>
      {/if}
      <span class="lbl">Help</span>
      <!-- focus the menu button first, so closing the pop-up returns there -->
      <button id="helpbtn" onclick={()=>{menuButton.focus();screen.help.show();}}>How to use</button>
    </div>
  </div>
  <input type="file" id="file" bind:this={csvInput} accept=".csv,text/csv" hidden onchange={e=>picked(e,importFile)}>
  <input type="file" id="backupfile" bind:this={backupInput} accept=".json,application/json" hidden onchange={e=>picked(e,restoreFile)}>
</header>
