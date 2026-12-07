<script>
  import {PLACARD_MAX, placardAt} from './layout.js';
  import {app} from './store.svelte.js';

  /* one of the three places for a placard under a shelf; clicks and drags are handled in placards.js */
  let {bookcase, name, c, r, slot}=$props();

  const NAMES=['left','centre','right'];
  const here=at=>!!at&&at.c===c&&at.r===r&&at.slot===slot;
  let placard=$derived(placardAt(bookcase,r,slot));
  let editing=$derived(here(app.plEdit));
  let where=$derived(NAMES[slot]+' of shelf '+(r+1)+', '+name);
  let to=$derived(here(app.plAim?.to)?app.plAim.to:null);
</script>

<div class={['slot',{moving:here(app.plAim?.from),drop:to&&!to.taken,taken:to?.taken}]} data-c={c} data-r={r} data-s={slot} style={'left:'+(slot*100/3)+'%'}>
  {#if editing}
    <input type="text" maxlength={PLACARD_MAX} placeholder="Label" aria-label={'Placard text, '+where}
      value={app.plEdit?.value} oninput={e=>{if(app.plEdit)app.plEdit.value=e.currentTarget.value;}}>
    {#if placard}<button class="del" aria-label="Remove placard" title="Remove placard">✕</button>{/if}
  {:else if placard}
    <button class="placard" aria-label={'Placard: '+placard.text+', '+where} title={placard.text+' (click to edit, drag to move)'}>{placard.text}</button>
  {:else}
    <button class="add" aria-label={'Add a placard, '+where} title="Add a placard">+</button>
  {/if}
</div>
