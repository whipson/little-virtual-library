<!-- The gradient overlay's key: what the colours follow, the values at the quarter points, and how to turn it off or swap the colours. -->
<script>
  import {flipOverlay, overlay, setOverlay} from './overlay.svelte.js';
  import {app} from './store.svelte.js';

  let scale=$derived(overlay.scale);
</script>

<section id="overlay" aria-label="Gradient overlay" hidden={!scale.on||!app.books.length}>
  {#if scale.on}
    <div class="what"><b>{scale.name}</b><span class="dir">low to high</span></div>
    <div class="key">
      <div class="bar" style={'background:'+scale.css} role="img" aria-label={scale.count?'Gradient from '+scale.ticks[0].text+' to '+scale.ticks[scale.ticks.length-1].text:'No books have a value'}></div>
      {#if scale.count}
        <div class="ticks" aria-hidden="true">
          {#each scale.ticks as t}<span class={['tick',{mid:t.at>0&&t.at<1&&t.at!==.5}]} style={'left:'+t.at*100+'%'} data-at={t.at}>{t.text}</span>{/each}
        </div>
      {/if}
    </div>
    {#if scale.missing}<span class="none" id="overlaynone" title="These books have nothing to place on the gradient, so they are dimmed"><i aria-hidden="true"></i>{scale.missing} without</span>{/if}
    <div class="acts">
      <button id="overlayflip" aria-pressed={app.overlayFlip} title="Swap the colours" onclick={flipOverlay}>Swap colours</button>
      <button id="overlayoff" onclick={()=>setOverlay(null)}>Turn off</button>
    </div>
  {/if}
</section>
