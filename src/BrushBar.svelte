<!-- The style brush bar: shows the copied style, which parts of it to give, and how to stop. -->
<script>
  import {ALLFONTS, fontName} from './designs.js';
  import {BRUSH_PARTS, endBrush, giveStyleToSelection, toggleBrushPart} from './brush.js';
  import {app} from './store.svelte.js';

  let br=$derived(app.brush);
  let picked=$derived(br?Object.keys(app.selected).filter(id=>id!==br.id).length:0);
  /* the copied font and colours, shown as a small "Aa" tile */
  let tile=$derived.by(()=>{
    if(!br)return '';
    const f=ALLFONTS.filter(x=>fontName(x)===br.look.font)[0];
    return 'background:'+br.colours.bg+';color:'+br.colours.fg+';box-shadow:inset 0 -3px 0 '+br.colours.ac+(f?';font-family:"'+fontName(f)+'";font-weight:'+f.w:'');
  });
</script>

<section id="brush" aria-label="Style brush" hidden={!br}>
  {#if br}
    <div class="from">
      <i class="swatch" style={tile} aria-hidden="true">Aa</i>
      <span class="t">Style from <b>{br.title}</b>. Tap a book to give it this style.</span>
      <button data-act="done" onclick={endBrush}>Done</button>
    </div>
    <div class="parts2" role="group" aria-label="Parts to copy">
      {#each BRUSH_PARTS as [key,name]}
        <button data-brush={key} aria-pressed={!!br.on[key]} onclick={()=>toggleBrushPart(key)}>{name}</button>
      {/each}
    </div>
    {#if picked}<button data-act="applysel" onclick={giveStyleToSelection}>Apply to {picked===1?'1 selected':picked+' selected'}</button>{/if}
  {/if}
</section>
