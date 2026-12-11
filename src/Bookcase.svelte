<script>
  import Book from './Book.svelte';
  import {SIDE} from './constants.js';
  import {MATERIALS, surface, takesOrnament} from './materials.js';
  import {rightOf} from './layout.js';
  import {placeGap, standing} from './shelved.js';
  import Slot from './Slot.svelte';
  import {app} from './store.svelte.js';

  let {bookcase, c}=$props();

  let name=$derived(bookcase.name||'Bookcase '+(c+1));
  let colours=$derived(surface(bookcase));
  let trim=$derived(takesOrnament(bookcase.material)?bookcase.trim:[]);
  const has=t=>trim.includes(t);
  let style=$derived('width:'+((bookcase.width+2*SIDE)*app.S)+'px;--frame:'+colours.frame+';--plank:'+colours.plank+';--back:'+colours.back+
    ';--grain-h:'+colours.h+';--grain-v:'+colours.v);
  /* the first book snapped right that is not held in a drag (the space moves on to the next one while it is held) */
  function firstRight(ids,r,i){
    const from=ids.length-rightOf(bookcase,r);
    if(i<from||app.dragging[ids[i]])return false;
    for(let j=from;j<i;j++)if(!app.dragging[ids[j]])return false;
    return true;
  }
  const aimed=r=>app.aim&&app.aim.c===c&&app.aim.r===r?app.aim:null;
</script>

<section class={['case',MATERIALS[bookcase.material].kind,{beadboard:has('beadboard')}]} data-c={c} aria-label={name} {style}>
  {#if has('pediment')}<div class="pediment" aria-hidden="true"></div>{/if}
  {#if has('arch')}<div class="pediment arch" aria-hidden="true"></div>{/if}
  {#if has('crown')}<div class="crown" aria-hidden="true"></div>{/if}
  <div class="plate-row">
    {#if bookcase.noPlate}
      <!-- plate hidden: the bare rail still opens the settings, so the bookcase can be styled and the plate brought back -->
      <button class="plate bare" data-c={c} title="Style this bookcase" aria-label={name+(bookcase.locked?' (locked)':'')+': bookcase settings'}></button>
    {:else}
      <button class="plate" data-c={c} title="Style this bookcase">{name+(bookcase.locked?' 🔒':'')}</button>
    {/if}
  </div>
  {#if has('dentil')}<div class="dentil" aria-hidden="true"></div>{/if}
  <div class="body">
    {#each ['l','r'] as side}
      <div class={['side',side,{fluted:has('pilasters')}]} aria-hidden="true"></div>
      {#if has('corbels')}<div class={['corbel',side]} aria-hidden="true"></div>{/if}
    {/each}
    {#each bookcase.shelves as ids, r}
      <div class={['shelf',{target:aimed(r)&&!aimed(r).full,full:aimed(r)?.full}]} data-c={c} data-r={r}>
        <div class="books" {@attach row=>placeGap(row,c,r)}>
          {#each standing(ids) as book, i (book.key)}<Book id={book.id} edge={firstRight(ids,r,i)}/>{/each}
        </div>
        <div class="plank"></div>
        {#each [0,1,2] as slot}<Slot {bookcase} {name} {c} {r} {slot}/>{/each}
      </div>
    {/each}
  </div>
  {#if has('plinth')}<div class="plinth" aria-hidden="true"></div>{/if}
</section>
