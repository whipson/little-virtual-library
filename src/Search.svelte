<script>
  import {flushSync} from 'svelte';
  import {closeEditor} from './bookcases.js';
  import {closeDetail} from './detail.js';
  import {caseName, locate} from './layout.js';
  import {findBooks, focusBook} from './search.js';
  import {screen} from './screen.js';
  import {clearSelection} from './selection.js';
  import {app} from './store.svelte.js';

  /* a long list is cut here; typing more narrows it */
  const SHOWN=100;
  /* what was typed is kept when the panel closes, so a wrong pick is one click from the same results */
  let shown=$state(false);
  let query=$state('');
  let input, list;

  let found=$derived(findBooks(query,app.books));
  let visible=$derived(found.slice(0,SHOWN));
  let counted=$derived(!query.trim()?'':!found.length?'No book matches.'
    :found.length>SHOWN?'Showing the first '+SHOWN+' of '+found.length+' matches. Type more to narrow them.'
    :found.length+(found.length===1?' match':' matches'));

  export function open(){
    closeDetail();closeEditor();clearSelection();
    shown=true;flushSync();
    input.focus();input.select();
  }
  export function close(){shown=false;}
  export function isOpen(){return shown;}

  /* where a book stands, for the line under its title */
  function where(id){
    const at=locate(id);
    return at?caseName(at.c)+', shelf '+(at.r+1):'Unshelved';
  }
  function hits(){return Array.from(list.querySelectorAll('button'));}
  function typed(e){
    if(e.key==='Enter'&&visible.length){e.preventDefault();focusBook(visible[0].id);}
    else if(e.key==='ArrowDown'&&visible.length){e.preventDefault();hits()[0].focus();}
  }
  function walkList(e){
    const all=hits(),i=all.indexOf(document.activeElement);
    if(e.key==='ArrowDown'){e.preventDefault();(all[i+1]||all[i]).focus();}
    else if(e.key==='ArrowUp'){e.preventDefault();(i>0?all[i-1]:input).focus();}
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<aside id="search" role="dialog" aria-label="Search books" hidden={!shown}>
  <button type="button" class="x" id="searchclose" aria-label="Close search" onclick={()=>{close();screen.topbar.focusSearchButton();}}>✕</button>
  <h2>Search</h2>
  <label for="s-query">Title or author, or words from both</label>
  <input type="text" id="s-query" bind:this={input} bind:value={query} onkeydown={typed}
    autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Dickens, Expectations…">
  <p class="count" id="searchcount" role="status">{counted}</p>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <ul class="results" id="searchresults" aria-label="Search results" bind:this={list} hidden={!visible.length} onkeydown={walkList}>
    {#each visible as b (b.id)}
      <li><button type="button" class="hit" data-id={b.id} onclick={()=>focusBook(b.id)}>
        <span class="t">{b.title}</span><span class="a">{b.author}</span><span class="w">{where(b.id)}</span>
      </button></li>
    {/each}
  </ul>
</aside>
