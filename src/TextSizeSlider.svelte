<script>
  import {TEXT_DEFAULT, TEXT_SIZES} from './constants.js';

  /* value is a step number (0 to 6); the middle step is the usual size */
  let {value, canReset, onslide, oncommit, onreset, note=''}=$props();
  const label=i=>Math.round(TEXT_SIZES[i]*100)+'%';
</script>

<div class="height textsize">
  <label for="booktext">Text size</label>
  <div class="scale">
    <input type="range" id="booktext" min="0" max={TEXT_SIZES.length-1} step="1" {value} aria-valuetext={note||label(value)}
      oninput={e=>onslide(+e.currentTarget.value)} onchange={oncommit}>
    <div class="ticks" aria-hidden="true">{#each TEXT_SIZES as _}<i></i>{/each}</div>
  </div>
  <span class={note?'mixed':'pct'}>{note||label(value)}</span>
  <button data-act="autotext" disabled={!canReset} onclick={onreset}>Reset</button>
</div>
