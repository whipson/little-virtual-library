<script>
  import {openStyling} from './selection.js';
  import {app} from './store.svelte.js';

  let picked=$derived(Object.keys(app.selected).length);
</script>

<!-- keyed, so that saying the same thing twice writes it afresh for screen readers -->
<div class="hint"><span id="msg" role="status">{#key app.message}{app.message.text}{/key}</span>{#if picked&&!app.styling}<button id="stylebtn" onclick={openStyling}>Style {picked===1?'1 book':picked+' books'}</button>{/if}</div>
