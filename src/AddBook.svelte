<script>
  import {flushSync} from 'svelte';
  import {fieldValue} from './actions.js';
  import {submitBook, submitEdit} from './adding.js';
  import {closeEditor} from './bookcases.js';
  import {closeDetail, openDetail} from './detail.js';
  import {screen} from './screen.js';
  import {clearSelection} from './selection.js';
  import {say} from './status.js';
  import {app, state as layout} from './store.svelte.js';

  const RATINGS=[5,4.5,4,3.5,3,2.5,2,1.5,1,.5];
  let shown=$state(false);
  let status=$state('');
  /* the book being edited, or null when adding one */
  let editing=$state(null);
  let form, title, author, pages, pub, read, rating;

  function show(){
    closeDetail();closeEditor();clearSelection();
    status='';shown=true;flushSync();
    title.focus();
  }
  /* an edit's values are never left behind in the add form */
  function leaveEdit(){if(editing===null)return;editing=null;form.reset();}
  export function open(){leaveEdit();show();}
  export function edit(id){
    const b=app.byId[id], record={...b.rec,...layout.edits[id]??layout.edits[b.key]};
    show();editing=id;
    const inputs={Title:title,Author:author,'Publication Year':pub,'Page Count':pages,'Date Read':read,'Star Rating':rating};
    for(const [field,input] of Object.entries(inputs))input.value=fieldValue(field,record[field]);
  }
  export function close(){shown=false;}
  function dismiss(){
    const id=editing;close();
    if(id===null)screen.topbar.focusAddButton();
    else{leaveEdit();openDetail(id);}
  }

  function submit(e){
    e.preventDefault();
    const clean=input=>input.value.replace(/\s+/g,' ').trim();
    const book={Title:clean(title),Author:clean(author),'Publication Year':pub.value,'Page Count':pages.value,'Date Read':read.value,'Star Rating':rating.value};
    if(!book.Title||!book.Author){
      status='Enter a title and an author.';
      (book.Title?author:title).focus();
      return;
    }
    if(editing!==null){
      const id=editing, done=submitEdit(id,book);
      if(!done.saved){status=done.message;return;}
      close();leaveEdit();say(done.message);openDetail(id);
      return;
    }
    const result=submitBook(book);
    if(!result.added){status=result.message;return;}
    /* done: close the window and show the new book as if it had been clicked */
    form.reset();status='';close();
    say(result.message);
    clearSelection();app.anchor=result.id;openDetail(result.id);
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<aside id="adder" role="dialog" aria-label={editing===null?'Add a book':'Edit book details'} hidden={!shown}>
  <button type="button" class="x" id="addclose" aria-label={editing===null?'Close the add book form':'Close without saving'} onclick={dismiss}>✕</button>
  <h2>{editing===null?'Add a book':'Edit details'}</h2>
  <form id="addform" autocomplete="off" bind:this={form} onsubmit={submit}>
    <label for="a-title">Title</label><input type="text" id="a-title" bind:this={title} required>
    <label for="a-author">Author</label><input type="text" id="a-author" bind:this={author} required>
    <div class="row">
      <div><label for="a-pages">Page count</label><input type="number" id="a-pages" bind:this={pages} min="1" max="20000" step="1"></div>
      <div><label for="a-pub">Publication year</label><input type="number" id="a-pub" bind:this={pub} min="-4000" max="2100" step="1" placeholder="Negative for BCE"></div>
    </div>
    <div class="row">
      <div><label for="a-read">Date read</label><input type="date" id="a-read" bind:this={read}></div>
      <div>
        <label for="a-rating">Rating</label>
        <select id="a-rating" bind:this={rating}>
          <option value="">Not rated</option>
          {#each RATINGS as n}<option value={n}>{n}{n===1?' star':' stars'}</option>{/each}
        </select>
      </div>
    </div>
    <div class="acts"><button type="submit">{editing===null?'Add to library':'Save changes'}</button></div>
    <p class="status" id="addstatus" role="status">{status}</p>
  </form>
</aside>
