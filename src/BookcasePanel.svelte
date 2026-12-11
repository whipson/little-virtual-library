<script>
  import {moveCase, removeCase, renameCase, resizeCase, setFinish, setMaterial, setPlate, setTrim, toggleLock} from './actions.js';
  import {closeEditor} from './bookcases.js';
  import {caseName} from './layout.js';
  import {FINISHES, MATERIALS, ORNAMENTS, ROWS, WIDTHS, surface, takesOrnament} from './materials.js';
  import {autoZoom, render} from './render.js';
  import {say} from './status.js';
  /* renamed: a variable called `state` would clash with the $state rune */
  import {app, state as layout} from './store.svelte.js';
  import {goBay} from './walk.js';

  let bookcase=$derived(app.editing===null?null:layout.cases[app.editing]);
  let finishes=$derived(bookcase?FINISHES[MATERIALS[bookcase.material].kind]:{});
  let count=$derived(bookcase?bookcase.shelves.reduce((n,row)=>n+row.length,0):0);

  /* a field can report a change as the panel closes around it; there is then nothing to change */
  const gone=()=>app.editing===null||!layout.cases[app.editing];

  function rename(e){
    if(gone())return;
    if(renameCase(app.editing,e.currentTarget.value.trim()))render();
  }
  function plate(e){
    if(gone())return;
    if(setPlate(app.editing,e.currentTarget.checked))render();
  }
  function material(e){
    if(gone())return;
    setMaterial(app.editing,e.currentTarget.value);
    autoZoom();render();
  }
  function trim(e,key){
    if(gone())return;
    setTrim(app.editing,key,e.currentTarget.checked);
    autoZoom();render();
  }
  function resize(width,rows){
    if(gone())return;
    const out=resizeCase(app.editing,width,rows),n=out.books,lost=out.placards;
    autoZoom();render();
    say((n?n+(n===1?' book':' books')+' no longer fit and were unshelved. ':'')+(lost?lost+(lost===1?' placard':' placards')+' removed with the shelves; Undo brings '+(lost===1?'it':'them')+' back.':''));
  }
  function finish(key){setFinish(app.editing,key);render();}
  function lock(){toggleLock(app.editing);render();}
  function move(step){
    const to=app.editing+step;
    if(to<0||to>=layout.cases.length)return;
    moveCase(app.editing,to);app.editing=to;
    render();goBay(to);
  }
  function remove(){
    if(layout.cases.length===1)return;
    removeCase(app.editing);render();closeEditor();
    say('Bookcase removed. Undo brings it back.');
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<aside id="editor" role="dialog" aria-label="Bookcase settings" hidden={!bookcase}>
  {#if bookcase}
    {#key app.editing}
      <button class="x" data-act="close" aria-label="Close bookcase settings" onclick={closeEditor}>✕</button>
      <h2>{caseName(app.editing)}</h2>
      <label for="cname">Name plate</label>
      <input type="text" id="cname" maxlength="40" value={bookcase.name} placeholder={'Bookcase '+(app.editing+1)}
        onchange={rename} onkeydown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}>
      <div class="checks one"><label><input type="checkbox" id="cplate" checked={!bookcase.noPlate} onchange={plate}>Show the name plate</label></div>
      <label for="cmaterial">Material</label>
      <select id="cmaterial" value={bookcase.material} onchange={material}>
        {#each Object.entries(MATERIALS) as [key,m]}<option value={key}>{m.name}</option>{/each}
      </select>
      <!-- svelte-ignore a11y_label_has_associated_control -->
      <label>Finish: {finishes[bookcase.finish]?.name}</label>
      <div class="swatches">
        {#each Object.entries(finishes) as [key,f]}
          <button data-finish={key} title={f.name} aria-label={f.name} aria-pressed={key===bookcase.finish}
            style={'--frame:'+surface({material:bookcase.material,finish:key}).frame} onclick={()=>finish(key)}></button>
        {/each}
      </div>
      <!-- svelte-ignore a11y_label_has_associated_control -->
      <label>Ornamentation</label>
      {#if takesOrnament(bookcase.material)}
        <div class="checks">
          {#each ORNAMENTS as [key,name]}
            <label><input type="checkbox" data-trim={key} checked={bookcase.trim.includes(key)} onchange={e=>trim(e,key)}>{name}</label>
          {/each}
        </div>
      {:else}
        <p class="note">Carved trim is only offered on wood and MDF.</p>
      {/if}
      <div class="row">
        <div>
          <label for="cwidth">Width</label>
          <select id="cwidth" value={bookcase.width} onchange={e=>resize(+e.currentTarget.value,bookcase.shelves.length)}>
            {#each Object.entries(WIDTHS) as [name,units]}<option value={units}>{name}</option>{/each}
          </select>
        </div>
        <div>
          <label for="crows">Shelves</label>
          <select id="crows" value={bookcase.shelves.length} onchange={e=>resize(bookcase.width,+e.currentTarget.value)}>
            {#each ROWS as n}<option value={n}>{n}</option>{/each}
          </select>
        </div>
      </div>
      <dl><dt>Books</dt><dd>{count}</dd></dl>
      <div class="acts">
        <button data-act="lock" aria-pressed={bookcase.locked} onclick={lock}>{bookcase.locked?'🔒 Locked: unlock':'Lock books here'}</button>
        <button data-act="earlier" disabled={app.editing===0} onclick={()=>move(-1)}>← Move</button>
        <button data-act="later" disabled={app.editing===layout.cases.length-1} onclick={()=>move(1)}>Move →</button>
        <button data-act="remove" disabled={layout.cases.length===1} onclick={remove}>Remove bookcase</button>
      </div>
    {/key}
  {/if}
</aside>
