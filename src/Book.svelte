<script>
  import {untrack} from 'svelte';
  import {fitSoon} from './fit.js';
  import {buildSpine, formatOf, textureClass} from './spine.js';
  import {overlay} from './overlay.svelte.js';
  import {app} from './store.svelte.js';

  /* edge marks the first book snapped to the right end of its shelf: the space before it is what pushes it there */
  /* shown is false while the unshelved section is folded away: the text is fitted again when it reopens */
  let {id, shown=true, edge=false}=$props();
  let el=$state();
  let book=$derived(app.byId[id]);
  /* the gradient overlay's colour for this book, if the overlay is on */
  let tint=$derived(overlay.scale.tints.get(id));

  /* The spine is drawn by spine.js; it runs again when anything it read about this book changes. */
  $effect(()=>{
    app.fonts; /* measure again once web fonts arrive */
    if(!el||!book)return;
    const drawn=buildSpine(book);
    el.style.cssText=drawn.style.cssText;
    el.replaceChildren(...drawn.childNodes);
    /* drawing replaces the book's whole style, wash included, so the wash is put back (not tracked: a new wash must not redraw the spine) */
    wash(untrack(()=>tint));
    if(shown)fitSoon(el);
  });
  /* The gradient overlay's wash is a custom property on the book; the second effect follows changes to it alone. */
  function wash(t){
    if(!el)return;
    if(t)el.style.setProperty('--tint',t.colour);else el.style.removeProperty('--tint');
  }
  $effect(()=>wash(tint));
</script>

{#if book}
  <div bind:this={el} class={['book',formatOf(book),textureClass(book)]} class:pulled={app.pulled===id} class:found={app.found===id} class:selected={!!app.selected[id]} class:dragging={!!app.dragging[id]} class:flash={app.flash===id} class:edge={edge} class:tinted={!!tint}
    data-id={id} tabindex="0" role="button" aria-label={book.title+', '+book.author} title={book.title+' by '+book.author+(tint?' ('+tint.label+')':'')}></div>
{/if}
