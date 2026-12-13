<!-- The design choices, for one book or several. An empty value means the books differ. -->
<script>
  import {flushSync} from 'svelte';
  import {ALLFONTS, PALETTE_GROUPS, PARTS, fontGroup, fontName, motifGroups} from './designs.js';

  /* values: the current choice of each part; chosen: the shared font and palette colours, if any */
  let {values, chosen, swatchesOpen=$bindable(), fontsOpen=$bindable(), onchoose, onshuffle, ontoggle=()=>{}}=$props();
  let fontList=$state();

  const chip=p=>'background:linear-gradient(90deg,'+p.bg+' 0 50%,'+p.fg+' 50% 72%,'+p.ac+' 72%)';
  const face=f=>'font-family:"'+fontName(f)+'";font-weight:'+f.w;
  /* the choices for one part, under their family headings */
  function groups(part){
    if(part==='coverType')return [['',PARTS[part].list]];
    if(part==='spineMotif'||part==='coverMotif')return motifGroups(part);
    const found=new Map();
    for(const option of PARTS[part].list){
      const group=option[2]||'';
      if(!found.has(group))found.set(group,[]);
      found.get(group).push(option);
    }
    return [...found];
  }
  function toggleFonts(){
    ontoggle();
    fontsOpen=!fontsOpen;
    if(!fontsOpen)return;
    flushSync();
    const on=fontList.querySelector('[aria-pressed="true"]');
    if(on)fontList.scrollTop=on.offsetTop-fontList.clientHeight/2;
  }
</script>

{#snippet shuffleButton(part,label)}
  <button data-shuffle={part} title={'Shuffle '+label} aria-label={'Shuffle '+label} onclick={()=>onshuffle(part)}>⟳</button>
{/snippet}

{#snippet picker(part,label)}
  <label for={'d-'+part}>{PARTS[part].name}</label>
  <select id={'d-'+part} data-part={part} value={values[part]} onchange={e=>onchoose(part,e.currentTarget.value)}>
    {#if !values[part]}<option value="" disabled>Mixed</option>{/if}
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

  <div class="parts">
    <label for="d-font">Font</label>
    <button id="d-font" data-act="fonts" class="face" aria-expanded={fontsOpen} style={chosen.font?face(chosen.font):null} onclick={toggleFonts}>{values.font||'Mixed'}</button>
    {@render shuffleButton('font','font')}
    {#if fontsOpen}
      <div class="fontlist" role="group" aria-label="Fonts" bind:this={fontList}>
        {#each ALLFONTS as f,i}
          {#if i===0||fontGroup(i)!==fontGroup(i-1)}<h4>{fontGroup(i)}</h4>{/if}
          <button data-font={fontName(f)} aria-pressed={fontName(f)===values.font} style={face(f)} onclick={()=>onchoose('font',fontName(f))}>{fontName(f)}</button>
        {/each}
      </div>
    {/if}
    <!-- svelte-ignore a11y_label_has_associated_control -->
    <label>Palette</label>
    <button data-act="swatches" class="pal" aria-expanded={swatchesOpen} onclick={()=>{ontoggle();swatchesOpen=!swatchesOpen;}}>{#if values.pal}<i style={chip(chosen)}></i>{/if}{values.pal||'Mixed'}</button>
    {@render shuffleButton('pal','palette')}
    {#if swatchesOpen}
      <div class="chips" role="group" aria-label="Palettes">
        {#each PALETTE_GROUPS as [heading,palettes]}
          <h4>{heading}</h4>
          {#each palettes as p}
            <button data-pal={p.key} title={p.key} aria-label={p.key} aria-pressed={p.key===values.pal} style={chip(p)} onclick={()=>onchoose('pal',p.key)}></button>
          {/each}
        {/each}
      </div>
    {/if}
    <h3>Spine</h3>
    {@render picker('spineType','spine typesetting')}
    {@render picker('spineAuthor','spine author name')}
    {@render picker('spineOrder','spine author position')}
    {@render picker('spineMotif','spine motif')}
    <h3>Cover</h3>
    {@render picker('coverType','cover typesetting')}
    {@render picker('coverMotif','cover motif')}
  </div>
