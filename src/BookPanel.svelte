<script>
  import {flushSync} from 'svelte';
  import {changeShelf, commitHeight, nudge, previewHeight, resetDesign, resetHeight, setDesign, setFormat, shelveAnywhere} from './actions.js';
  import {removeAdded} from './adding.js';
  import {stars, year} from './books.js';
  import {MAX_H, MIN_H, TICK_H} from './constants.js';
  import {coverHTML} from './cover.js';
  import {ALLFONTS, BOLD, FONTS, PALETTES, PARTS, fontName, shuffled} from './designs.js';
  import {closeDetail, redrawPulled} from './detail.js';
  import {caseName, locate} from './layout.js';
  import {look, partValue} from './look.js';
  import {bookEl, fitDetail, render} from './render.js';
  import {formatOf, heightOf} from './spine.js';
  /* renamed: a variable called `state` would clash with the $state rune */
  import {app, state as layout} from './store.svelte.js';

  const TICKS=Array.from({length:Math.floor((MAX_H-MIN_H)/TICK_H)+1});
  const SWATCHES=BOLD.concat(PALETTES.filter(p=>BOLD.indexOf(p)<0));
  const FORMATS=[['hard','Hardcover'],['soft','Softcover']];

  /* which sections are open; kept from one book to the next */
  let designOpen=$state(false), swatchesOpen=$state(false), fontsOpen=$state(false);
  let panel, fontList=$state();

  let book=$derived(app.pulled?app.byId[app.pulled]:null);
  let design=$derived(book?look(book):null);
  let cover=$derived(book?coverHTML(book):'');
  let at=$derived(book?locate(book.id):null);
  let shelf=$derived(at?layout.cases[at.c].shelves[at.r]:null);

  export function element(){return panel;}

  /* titles are shrunk to fit once they are on the page */
  $effect(()=>{
    if(book&&cover)fitDetail();
  });

  const chip=p=>'background:linear-gradient(90deg,'+p.bg+' 0 50%,'+p.fg+' 50% 72%,'+p.ac+' 72%)';
  const face=f=>'font-family:"'+fontName(f)+'";font-weight:'+f.w;
  /* the choices for one part, under their family headings */
  function groups(part){
    if(part==='coverType')return [['',PARTS[part].list]];
    const found=new Map();
    for(const option of PARTS[part].list){
      const group=option[2]||'';
      if(!found.has(group))found.set(group,[]);
      found.get(group).push(option);
    }
    return [...found];
  }

  function choose(part,value){
    app.confirmRemove=false;
    setDesign(app.pulled,part,value);
    render();
  }
  function shuffle(part){choose(part,shuffled(part,partValue(design,part)));}
  function toggleFonts(){
    app.confirmRemove=false;
    fontsOpen=!fontsOpen;
    if(!fontsOpen)return;
    flushSync();
    const on=fontList.querySelector('[aria-pressed="true"]');
    if(on)fontList.scrollTop=on.offsetTop-fontList.clientHeight/2;
  }

  function act(what){
    const id=app.pulled;
    app.lastStatus='';
    /* removing cannot be undone, so it takes a second click */
    if(what==='delete'){
      if(app.confirmRemove)removeAdded(id);
      else app.confirmRemove=true;
      return;
    }
    app.confirmRemove=false;
    if(what==='left'||what==='right')nudge(id,what==='left'?-1:1);
    else if(what==='up'||what==='down')app.lastStatus=changeShelf(id,what==='up'?-1:1);
    else if(what==='place')app.lastStatus=shelveAnywhere(id);
    else if(what==='hard'||what==='soft')setFormat(id,what);
    else if(what==='autoh')resetHeight(id);
    else if(what==='dealt')resetDesign(id);
    render();
    const el=bookEl(id);
    if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});
  }

  /* the slider stops only on ticks, so two books set to the same tick match exactly */
  const toTick=v=>Math.max(MIN_H,Math.min(MAX_H,MIN_H+Math.round((v-MIN_H)/TICK_H)*TICK_H));
  function slide(input,value){
    if(!app.pulled)return;
    input.value=toTick(value);
    previewHeight(app.pulled,+input.value);
    redrawPulled();
  }
  /* arrow keys step from tick to tick, including from a generated height that sits between two */
  function step(e){
    const dir={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
    if(!dir)return;
    e.preventDefault();
    const now=(+e.currentTarget.value-MIN_H)/TICK_H,next=dir>0?Math.floor(now)+1:Math.ceil(now)-1;
    slide(e.currentTarget,MIN_H+next*TICK_H);
    commitHeight();
  }
</script>

{#snippet shuffleButton(part,label)}
  <button data-shuffle={part} title={'Shuffle '+label} aria-label={'Shuffle '+label} onclick={()=>shuffle(part)}>⟳</button>
{/snippet}

{#snippet picker(part,label)}
  <label for={'d-'+part}>{PARTS[part].name}</label>
  <select id={'d-'+part} data-part={part} value={partValue(design,part)} onchange={e=>choose(part,e.currentTarget.value)}>
    {#each groups(part) as [group,options]}
      {#if group}
        <optgroup label={group}>{#each options as o}<option value={o[0]}>{o[1]}</option>{/each}</optgroup>
      {:else}
        {#each options as o}<option value={o[0]}>{o[1]}</option>{/each}
      {/if}
    {/each}
  </select>
  {@render shuffleButton(part,label)}
{/snippet}

<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<aside id="detail" role="dialog" aria-label="Book details" bind:this={panel} hidden={!book}>
  {#if book}
    {#key book.id}
      <button class="x" data-act="close" aria-label="Put the book back" onclick={closeDetail}>✕</button>
      <div class="cover-wrap">
        {@html cover}
        <div class="info"><h2>{book.title}</h2><p class="au">{book.author}</p>{@html stars(book.rating)}</div>
      </div>
      <dl>
        <dt>Pages</dt><dd>{book.pages||'Unknown'}</dd>
        <dt>Published</dt><dd>{year(book.pub)}</dd>
        <dt>Read</dt><dd>{book.read||'Unknown'}</dd>
        <dt>Shelved</dt><dd>{at?caseName(at.c)+', shelf '+(at.r+1)+', position '+(at.p+1)+' of '+shelf.length:'Unshelved'}</dd>
      </dl>
      <div class="format" role="group" aria-label="Format">
        <span>Format</span>
        {#each FORMATS as [key,name]}
          <button data-act={key} aria-pressed={formatOf(book)===key} onclick={()=>act(key)}>{name}</button>
        {/each}
      </div>
      <div class="height">
        <label for="bookh">Height</label>
        <div class="scale">
          <input type="range" id="bookh" min={MIN_H} max={MAX_H} step="0.5" value={heightOf(book)}
            oninput={e=>slide(e.currentTarget,+e.currentTarget.value)} onchange={commitHeight} onkeydown={step}>
          <div class="ticks" aria-hidden="true">{#each TICKS as _}<i></i>{/each}</div>
        </div>
        <button data-act="autoh" disabled={!layout.heights[book.id]} onclick={()=>act('autoh')}>Reset</button>
      </div>
      <details class="design" bind:open={designOpen}>
        <summary>Design</summary>
        <div class="parts">
          <label for="d-font">Font</label>
          <button id="d-font" data-act="fonts" class="face" aria-expanded={fontsOpen} style={face(design.font)} onclick={toggleFonts}>{fontName(design.font)}</button>
          {@render shuffleButton('font','font')}
          {#if fontsOpen}
            <div class="fontlist" role="group" aria-label="Fonts" bind:this={fontList}>
              {#each ALLFONTS as f,i}
                {#if i===0}<h4>Classic</h4>{:else if i===FONTS.length}<h4>Contemporary</h4>{/if}
                <button data-font={fontName(f)} aria-pressed={fontName(f)===fontName(design.font)} style={face(f)} onclick={()=>choose('font',fontName(f))}>{fontName(f)}</button>
              {/each}
            </div>
          {/if}
          <!-- svelte-ignore a11y_label_has_associated_control -->
          <label>Palette</label>
          <button data-act="swatches" class="pal" aria-expanded={swatchesOpen} onclick={()=>{app.confirmRemove=false;swatchesOpen=!swatchesOpen;}}><i style={chip(design)}></i>{design.pal}</button>
          {@render shuffleButton('pal','palette')}
          {#if swatchesOpen}
            <div class="chips">
              {#each SWATCHES as p}
                <button data-pal={p.key} title={p.key} aria-label={p.key} aria-pressed={p.key===design.pal} style={chip(p)} onclick={()=>choose('pal',p.key)}></button>
              {/each}
            </div>
          {/if}
          <h3>Spine</h3>
          {@render picker('spineType','spine typesetting')}
          {@render picker('spineMotif','spine motif')}
          <h3>Cover</h3>
          {@render picker('coverType','cover typesetting')}
          {@render picker('coverMotif','cover motif')}
        </div>
      </details>
      <div class="acts">
        {#if at}
          <button data-act="left" disabled={at.p===0} onclick={()=>act('left')}>← Left</button>
          <button data-act="right" disabled={at.p===shelf.length-1} onclick={()=>act('right')}>Right →</button>
          <button data-act="up" disabled={at.r===0} onclick={()=>act('up')}>Shelf ↑</button>
          <button data-act="down" disabled={at.r===layout.cases[at.c].shelves.length-1} onclick={()=>act('down')}>Shelf ↓</button>
        {:else}
          <button data-act="place" onclick={()=>act('place')}>Put on a shelf</button>
        {/if}
        <button data-act="dealt" disabled={!layout.designs[book.id]} onclick={()=>act('dealt')}>Undo design choices</button>
        {#if book.added}
          <button data-act="delete" onclick={()=>act('delete')}>{app.confirmRemove?'Click again to remove':'Remove book'}</button>
        {/if}
      </div>
      <p class="status" aria-live="polite">{app.lastStatus}</p>
    {/key}
  {/if}
</aside>
