<script>
  import {fitSoon} from './fit.js';
  import {buildSpine, formatOf} from './spine.js';
  import {app} from './store.svelte.js';

  /* edge marks the first book snapped to the right end of its shelf: the space before it is what pushes it there */
  /* shown is false while the unshelved section is folded away: the text is fitted again when it reopens */
  let {id, shown=true, edge=false}=$props();
  let el=$state();
  let book=$derived(app.byId[id]);

  /* The spine is drawn by spine.js; it runs again when anything it read about this book changes. */
  $effect(()=>{
    app.fonts; /* measure again once web fonts arrive */
    if(!el||!book)return;
    const drawn=buildSpine(book);
    el.style.cssText=drawn.style.cssText;
    el.replaceChildren(...drawn.childNodes);
    if(shown)fitSoon(el);
  });
</script>

{#if book}
  <div bind:this={el} class={['book',formatOf(book)]} class:pulled={app.pulled===id} class:selected={!!app.selected[id]} class:dragging={!!app.dragging[id]} class:flash={app.flash===id} class:edge={edge}
    data-id={id} tabindex="0" role="button" aria-label={book.title+', '+book.author} title={book.title+' by '+book.author}></div>
{/if}
