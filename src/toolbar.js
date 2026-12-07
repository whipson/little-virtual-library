import {arrangeBy, undo} from './actions.js';
import {closeEditor} from './bookcases.js';
import {render} from './render.js';
import {say} from './status.js';
import {app, state} from './store.svelte.js';

/* ---------- arranging, undo ---------- */
export function arrangeShelves(by){
  if(!app.books.length)return;
  arrangeBy(by);render();
  var n=state.cases.filter(function(c){return c.locked;}).length;
  say(n?'Arranged. '+n+' locked '+(n===1?'bookcase':'bookcases')+' left as '+(n===1?'it was.':'they were.'):'Arranged.');
}
export function undoLast(){
  if(!undo())return;
  /* redraw first, so the view is measured before anything changes */
  render();
  /* the bookcase being styled may be the one just undone away */
  if(app.editing!==null&&app.editing>=state.cases.length)closeEditor();
}
