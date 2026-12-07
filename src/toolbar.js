import {closeEditor, fillEditor} from './bookcases.js';
import {fillDetail} from './detail.js';
import {arrange, save, say, snapshot} from './layout.js';
import {setMenu} from './menu.js';
import {render} from './render.js';
import {SORTS} from './sorting.js';
import {app, state} from './state.js';
import {$} from './util.js';



export function setupToolbar(){
  /* ---------- arranging, undo ---------- */
  $('arrange').onchange=function(){
    var m=this.value;this.value='';if(m)setMenu(false);if(!m||!app.books.length)return;
    snapshot();arrange(app.books.slice().sort(SORTS[m]));save();render();if(app.pulled)fillDetail();if(app.editing!==null)fillEditor();
    var n=state.cases.filter(function(c){return c.locked;}).length;
    say(n?'Arranged. '+n+' locked '+(n===1?'bookcase':'bookcases')+' left as '+(n===1?'it was.':'they were.'):'Arranged.');
  };
  $('undo').onclick=function(){
    if(!app.undoStack.length)return;var u=app.undoStack.pop();state.cases=u.cases;state.cart=u.cart;$('undo').disabled=!app.undoStack.length;
    save();render();if(app.pulled)fillDetail();
    if(app.editing!==null){if(app.editing<state.cases.length)fillEditor();else closeEditor();}
  };
}
