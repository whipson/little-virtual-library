<script>
  import {GAP_STEPS} from './constants.js';

  /* value is a step number (0 to 6); the middle step is the usual spacing. "disabled" greys it out where it would do nothing. */
  let {value, canReset, onslide, oncommit, onreset, note='', disabled=false, hint=''}=$props();
  const label=i=>GAP_STEPS[i]===0?'Usual':GAP_STEPS[i]<0?'Tight':'Wide';
</script>

<div class="height gapsize" title={hint}>
  <label for="bookgap">Spacing</label>
  <div class="scale">
    <input type="range" id="bookgap" min="0" max={GAP_STEPS.length-1} step="1" {value} {disabled} aria-valuetext={note||label(value)}
      oninput={e=>onslide(+e.currentTarget.value)} onchange={oncommit}>
    <div class="ticks" aria-hidden="true">{#each GAP_STEPS as _}<i></i>{/each}</div>
  </div>
  <span class={note?'mixed':'pct'}>{disabled?'n/a':note||label(value)}</span>
  <button data-act="autogap" disabled={!canReset} onclick={onreset}>Reset</button>
</div>
