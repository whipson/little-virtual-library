<script>
  import {snap} from './actions.js';
  import {render} from './render.js';
  import {openStyling, selection} from './selection.js';
  import {say} from './status.js';
  import {app} from './store.svelte.js';

  let picked=$derived(Object.keys(app.selected).length);
  /* where a book stands on its shelf is a position, not a style, so it has its own buttons */
  function snapSelected(side){
    const n=snap(selection(),side);
    render();
    const where=side>0?'right':'left';
    say(n?(n===1?'Book':n+' books')+' snapped '+where+'. Undo puts '+(n===1?'it':'them')+' back.':'Nothing to snap '+where+': the selected books are not on a shelf or are already there.');
  }
</script>

<!-- keyed, so that saying the same thing twice writes it afresh for screen readers -->
<div class="hint"><span id="msg" role="status">{#key app.message}{app.message.text}{/key}</span>{#if picked&&!app.styling}<button id="stylebtn" onclick={openStyling}>Style {picked===1?'1 book':picked+' books'}</button> <button id="snaplbtn" title="Slide the selected books left as far as they can go without passing a book" onclick={()=>snapSelected(-1)}>Snap left</button> <button id="snaprbtn" title="Slide the selected books right as far as they can go without passing a book" onclick={()=>snapSelected(1)}>Snap right</button>{/if}</div>
