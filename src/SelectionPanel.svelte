<!-- Styling every selected book at once. Each control changes only its own part; Undo covers it. -->
<script>
  import {commitGaps, commitHeights, commitSizes, previewGaps, previewHeights, previewSizes, resetDesigns, resetGaps, resetHeights, resetSizes, setDesigns, setFormats, setTextures} from './actions.js';
  import {giveStyle} from './brush.js';
  import DesignParts from './DesignParts.svelte';
  import {shuffled} from './designs.js';
  import HeightSlider from './HeightSlider.svelte';
  import TextSizeSlider from './TextSizeSlider.svelte';
  import GapSlider from './GapSlider.svelte';
  import {look, partValues} from './look.js';
  import {render} from './render.js';
  import {closeStyling, selection} from './selection.js';
  import {coverTakesGap, formatOf, gapOf, heightOf, sizeOf, spineTakesGap, textureOf} from './spine.js';
  /* renamed: a variable called `state` would clash with the $state rune */
  import {app, state as layout} from './store.svelte.js';

  import {TEXTURES} from './textures.js';

  const FORMATS=[['hard','Hardcover'],['soft','Softcover']];
  let swatchesOpen=$state(false), fontsOpen=$state(false);

  let ids=$derived(app.styling?selection():[]);
  let books=$derived(ids.map(id=>app.byId[id]).filter(Boolean));
  let looks=$derived(books.map(look));
  /* a value every book shares, or '' when they differ */
  const shared=list=>list.length&&list.every(v=>v===list[0])?list[0]:'';
  let values=$derived.by(()=>{
    const each=looks.map(partValues), v={};
    for(const part in each[0]||{})v[part]=shared(each.map(x=>x[part]));
    return v;
  });
  let chosen=$derived.by(()=>{
    const first=looks[0];
    if(!first)return {};
    return {font:values.font?first.font:null,bg:first.bg,fg:first.fg,ac:first.ac};
  });
  let format=$derived(shared(books.map(formatOf)));
  let texture=$derived(shared(books.map(textureOf)));
  let height=$derived(shared(books.map(heightOf)));
  let textSize=$derived(shared(books.map(sizeOf)));
  let gap=$derived(shared(books.map(gapOf)));
  let gapUseful=$derived(looks.some(l=>spineTakesGap(l)||coverTakesGap(l)));

  /* nothing left selected: the panel has nothing to act on */
  $effect(()=>{if(app.styling&&!ids.length)app.styling=false;});

  function choose(part,value){setDesigns(ids,part,value);render();}
  /* one draw for all of them, so they still match */
  function shuffle(part){choose(part,shuffled(part,values[part]));}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<aside id="restyle" role="dialog" aria-label="Style selected books" hidden={!books.length}>
  {#if books.length}
    <button class="x" data-act="close" aria-label="Close styling" onclick={closeStyling}>✕</button>
    <h2>Style {books.length===1?'1 book':books.length+' books'}</h2>
    <p class="note">A choice here applies to every selected book. Anything you leave alone stays as it is.</p>
    <div class="format" role="group" aria-label="Format">
      <span>Format</span>
      {#each FORMATS as [key,name]}
        <button data-act={key} aria-pressed={format===key} onclick={()=>{setFormats(ids,key);render();}}>{name}</button>
      {/each}
    </div>
    <div class="format texture">
      <label for="s-texture">Texture</label>
      <select id="s-texture" value={format?texture:''} disabled={!format} title={format?null:'Textures depend on the format: choose Hardcover or Softcover first'}
        onchange={e=>{setTextures(ids,e.currentTarget.value);render();}}>
        {#if !format||!texture}<option value="" disabled>Mixed</option>{/if}
        {#if format}{#each TEXTURES[format] as [key,name]}<option value={key}>{name}</option>{/each}{/if}
      </select>
    </div>
    <HeightSlider value={height||heightOf(books[0])} note={height?'':'Mixed'} canReset={books.some(b=>layout.heights[b.id])}
      onslide={h=>previewHeights(ids,h)} oncommit={()=>{commitHeights();render();}} onreset={()=>{resetHeights(ids);render();}}/>
    <TextSizeSlider value={textSize===''?sizeOf(books[0]):textSize} note={textSize===''?'Mixed':''} canReset={books.some(b=>layout.sizes[b.id]!=null)}
      onslide={i=>{previewSizes(ids,i);render();}} oncommit={commitSizes} onreset={()=>{resetSizes(ids);render();}}/>
    <GapSlider value={gap===''?gapOf(books[0]):gap} note={gap===''?'Mixed':''} canReset={books.some(b=>layout.gaps[b.id]!=null)} disabled={!gapUseful} hint="Space between title and author, where the design has room for it"
      onslide={i=>{previewGaps(ids,i);render();}} oncommit={commitGaps} onreset={()=>{resetGaps(ids);render();}}/>
    <div class="design">
      <DesignParts {values} {chosen} bind:swatchesOpen bind:fontsOpen onchoose={choose} onshuffle={shuffle}/>
    </div>
    <div class="acts">
      <button data-act="paste" disabled={!app.brush} title={app.brush?'Give these books the style copied from '+app.brush.title:'Copy a style from a book\'s details first'} onclick={()=>giveStyle(ids)}>Paste copied style</button>
      <button data-act="dealt" disabled={!books.some(b=>layout.designs[b.id])} onclick={()=>{resetDesigns(ids);render();}}>Undo design choices</button>
    </div>
  {/if}
</aside>
