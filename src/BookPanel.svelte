<script>
  import {canNudge, changeShelf, commitGap, commitHeight, commitSize, nudge, previewGap, previewHeight, previewSize, resetDesign, resetGap, resetHeight, resetSize, setDesign, setFormat, setTexture, shelveAnywhere, snap} from './actions.js';
  import {removeAdded} from './adding.js';
  import {stars, year} from './books.js';
  import {MAX_H, MIN_H} from './constants.js';
  import {coverHTML} from './cover.js';
  import {shuffled} from './designs.js';
  import {screen} from './screen.js';
  import DesignParts from './DesignParts.svelte';
  import {closeDetail} from './detail.js';
  import {caseName, locate, rightOf} from './layout.js';
  import {look, partValue, partValues} from './look.js';
  import {copyStyle} from './brush.js';
  import {bookEl, fitDetail, render} from './render.js';
  import HeightSlider from './HeightSlider.svelte';
  import TextSizeSlider from './TextSizeSlider.svelte';
  import GapSlider from './GapSlider.svelte';
  import {coverTakesGap, formatOf, gapOf, heightOf, sizeOf, spineTakesGap, textureOf} from './spine.js';
  /* renamed: a variable called `state` would clash with the $state rune */
  import {app, state as layout} from './store.svelte.js';

  import {TEXTURES} from './textures.js';

  const FORMATS=[['hard','Hardcover'],['soft','Softcover']];

  /* which sections are open; kept from one book to the next */
  let designOpen=$state(false), swatchesOpen=$state(false), fontsOpen=$state(false);
  let panel;

  let book=$derived(app.pulled?app.byId[app.pulled]:null);
  let design=$derived(book?look(book):null);
  let cover=$derived(book?coverHTML(book):'');
  /* where the spacing slider does something for this book */
  let gapWhere=$derived(!design?[]:[spineTakesGap(design)?'spine':'',coverTakesGap(design)?'cover':''].filter(Boolean));
  let at=$derived(book?locate(book.id):null);
  let shelf=$derived(at?layout.cases[at.c].shelves[at.r]:null);
  /* snapped to the right end of its shelf */
  let snapped=$derived(at?at.p>=shelf.length-rightOf(layout.cases[at.c],at.r):false);

  export function element(){return panel;}

  /* titles are shrunk to fit once they are on the page */
  $effect(()=>{
    if(book&&cover)fitDetail();
  });

  function choose(part,value){
    app.confirmRemove=false;
    setDesign(app.pulled,part,value);
    render();
  }
  function shuffle(part){choose(part,shuffled(part,partValue(design,part)));}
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
    else if(what==='snapl'||what==='snapr')snap([id],what==='snapl'?-1:1);
    else if(what==='place')app.lastStatus=shelveAnywhere(id);
    else if(what==='hard'||what==='soft')setFormat(id,what);
    else if(what==='autoh')resetHeight(id);
    else if(what==='autotext')resetSize(id);
    else if(what==='autogap')resetGap(id);
    else if(what==='dealt')resetDesign(id);
    render();
    const el=bookEl(id);
    if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});
  }

  function slide(value){
    if(app.pulled)previewHeight(app.pulled,value);
  }
</script>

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
      <div class="format texture">
        <label for="d-texture">Texture</label>
        <select id="d-texture" value={textureOf(book)} onchange={e=>{app.confirmRemove=false;setTexture(book.id,e.currentTarget.value);render();}}>
          {#each TEXTURES[formatOf(book)] as [key,name]}<option value={key}>{name}</option>{/each}
        </select>
      </div>
      <HeightSlider value={heightOf(book)} canReset={!!layout.heights[book.id]} onslide={slide} oncommit={commitHeight} onreset={()=>act('autoh')}/>
      <TextSizeSlider value={sizeOf(book)} canReset={layout.sizes[book.id]!=null} onslide={i=>{previewSize(book.id,i);render();}} oncommit={commitSize} onreset={()=>act('autotext')}/>
      <GapSlider value={gapOf(book)} canReset={layout.gaps[book.id]!=null} disabled={!gapWhere.length} hint={gapWhere.length?'Space between title and author on the '+gapWhere.join(' and '):'This design shows no author, or has no room to move it'}
        onslide={i=>{previewGap(book.id,i);render();}} oncommit={commitGap} onreset={()=>act('autogap')}/>
      <details class="design" bind:open={designOpen}>
        <summary>Design</summary>
        <DesignParts values={partValues(design)} chosen={design} bind:swatchesOpen bind:fontsOpen onchoose={choose} onshuffle={shuffle} ontoggle={()=>app.confirmRemove=false}/>
      </details>
      <div class="acts">
        {#if at}
          <button data-act="left" disabled={!canNudge(at,-1)} onclick={()=>act('left')}>← Left</button>
          <button data-act="right" disabled={!canNudge(at,1)} onclick={()=>act('right')}>Right →</button>
          <button data-act="snapl" disabled={!snapped} title="Slide this book left as far as it can go without passing a book" onclick={()=>act('snapl')}>Snap left</button>
          <button data-act="snapr" disabled={snapped} title="Slide this book right as far as it can go without passing a book (the books after it come along)" onclick={()=>act('snapr')}>Snap right</button>
          <button data-act="up" disabled={at.r===0} onclick={()=>act('up')}>Shelf ↑</button>
          <button data-act="down" disabled={at.r===layout.cases[at.c].shelves.length-1} onclick={()=>act('down')}>Shelf ↓</button>
        {:else}
          <button data-act="place" onclick={()=>act('place')}>Put on a shelf</button>
        {/if}
        <button data-act="edit" onclick={()=>screen.adder.edit(book.id)}>Edit details</button>
        <button data-act="copy" title="Copy this book's style, then tap other books to give it to them" onclick={()=>copyStyle(book.id)}>Copy style</button>
        <button data-act="dealt" disabled={!layout.designs[book.id]} onclick={()=>act('dealt')}>Undo design choices</button>
        {#if book.added}
          <button data-act="delete" onclick={()=>act('delete')}>{app.confirmRemove?'Click again to remove':'Remove book'}</button>
        {/if}
      </div>
      <p class="status" aria-live="polite">{app.lastStatus}</p>
    {/key}
  {/if}
</aside>
