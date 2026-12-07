import {arrangeBy, undo} from './actions.js';
import {closeEditor, fillEditor} from './bookcases.js';
import {fillDetail} from './detail.js';
import {render} from './render.js';
import {say} from './status.js';
import {app, state} from './store.svelte.js';

/* ---------- arranging, undo ---------- */
export function arrangeShelves(by){
  if(!app.books.length)return;
  arrangeBy(by);render();if(app.pulled)fillDetail();if(app.editing!==null)fillEditor();
  var n=state.cases.filter(function(c){return c.locked;}).length;
  say(n?'Arranged. '+n+' locked '+(n===1?'bookcase':'bookcases')+' left as '+(n===1?'it was.':'they were.'):'Arranged.');
}
export function undoLast(){
  if(!undo())return;
  render();if(app.pulled)fillDetail();
  if(app.editing!==null){if(app.editing<state.cases.length)fillEditor();else closeEditor();}
}
