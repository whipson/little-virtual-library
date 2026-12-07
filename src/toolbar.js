import {arrangeBy, undo} from './actions.js';
import {closeEditor, fillEditor} from './bookcases.js';
import {fillDetail} from './detail.js';
import {setMenu} from './menu.js';
import {render} from './render.js';
import {say} from './status.js';
import {app, state} from './store.svelte.js';
import {$} from './util.js';

export function showUndo(){$('undo').disabled=!app.undoStack.length;}

export function setupToolbar(){
  /* ---------- arranging, undo ---------- */
  $('arrange').onchange=function(){
    var m=this.value;this.value='';if(m)setMenu(false);if(!m||!app.books.length)return;
    arrangeBy(m);render();if(app.pulled)fillDetail();if(app.editing!==null)fillEditor();
    var n=state.cases.filter(function(c){return c.locked;}).length;
    say(n?'Arranged. '+n+' locked '+(n===1?'bookcase':'bookcases')+' left as '+(n===1?'it was.':'they were.'):'Arranged.');
  };
  $('undo').onclick=function(){
    if(!undo())return;
    render();if(app.pulled)fillDetail();
    if(app.editing!==null){if(app.editing<state.cases.length)fillEditor();else closeEditor();}
  };
}
