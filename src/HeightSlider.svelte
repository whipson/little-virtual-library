<script>
  import {MAX_H, MIN_H, TICK_H} from './constants.js';

  let {value, canReset, onslide, oncommit, onreset, note=''}=$props();
  const TICKS=Array.from({length:Math.floor((MAX_H-MIN_H)/TICK_H)+1});

  /* the slider stops only on ticks, so two books set to the same tick match exactly */
  const toTick=v=>Math.max(MIN_H,Math.min(MAX_H,MIN_H+Math.round((v-MIN_H)/TICK_H)*TICK_H));
  function slide(input,v){
    input.value=toTick(v);
    onslide(+input.value);
  }
  /* arrow keys step from tick to tick, including from a generated height that sits between two */
  function step(e){
    const dir={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
    if(!dir)return;
    e.preventDefault();
    const now=(+e.currentTarget.value-MIN_H)/TICK_H,next=dir>0?Math.floor(now)+1:Math.ceil(now)-1;
    slide(e.currentTarget,MIN_H+next*TICK_H);
    oncommit();
  }
</script>

<div class="height">
  <label for="bookh">Height</label>
  <div class="scale">
    <input type="range" id="bookh" min={MIN_H} max={MAX_H} step="0.5" {value} aria-valuetext={note||null}
      oninput={e=>slide(e.currentTarget,+e.currentTarget.value)} onchange={oncommit} onkeydown={step}>
    <div class="ticks" aria-hidden="true">{#each TICKS as _}<i></i>{/each}</div>
  </div>
  {#if note}<span class="mixed">{note}</span>{/if}
  <button data-act="autoh" disabled={!canReset} onclick={onreset}>Reset</button>
</div>
