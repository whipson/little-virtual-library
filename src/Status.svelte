<script>
  import {app} from './store.svelte.js';
</script>

<!-- keyed, so that saying the same thing twice writes it afresh for screen readers -->
<div class="hint"><span id="msg" role="status">{#key app.message}{app.message.text}{/key}</span></div>
