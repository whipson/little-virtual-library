<script>
  import {downloadBackup} from './backup.js';
  import {app} from './store.svelte.js';
  import {keepThisDevice, useSyncedCopy} from './sync.js';

  let dialog;

  export function show(){if(app.clash&&!dialog.open)dialog.showModal();}
  /* opens by itself when the copies first differ, and closes once settled */
  let asked=false;
  $effect(()=>{
    if(!app.clash){asked=false;if(dialog.open)dialog.close();}
    else if(!asked){asked=true;show();}
  });
  const when=d=>d?d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):'at an unknown time';
</script>

<dialog id="clash" bind:this={dialog} aria-labelledby="clashh">
  <h2 id="clashh">Which library should be kept?</h2>
  {#if app.clash}
    <p>This device and your synced library are different. The one you keep replaces the other.</p>
    <ul>
      <li>This device: {app.clash.here} books</li>
      <li>Synced: {app.clash.there} books, saved {when(app.clash.saved)}</li>
    </ul>
    <div class="choices">
      <button type="button" id="keephere" onclick={keepThisDevice}>Keep this device’s</button>
      <button type="button" id="keepsynced" onclick={useSyncedCopy}>Use the synced one</button>
      <button type="button" id="clashbackup" onclick={downloadBackup}>Back up this device first</button>
      <button type="button" id="clashlater" onclick={()=>dialog.close()}>Decide later</button>
    </div>
  {/if}
</dialog>
