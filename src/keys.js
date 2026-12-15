/* The page's keyboard handler: what Escape, Enter, space and the arrow keys do, in one place.
   Keys that only matter inside one control (a bookcase's name, the height slider) stay with that component. */
import {closeEditor} from './bookcases.js';
import {brushApply, endBrush} from './brush.js';
import {closeDetail, openDetail} from './detail.js';
import {endDrag} from './drag.js';
import {endPlacardDrag, placardKey} from './placards.js';
import {screen} from './screen.js';
import {clearSelection, closeStyling} from './selection.js';
import {app} from './store.svelte.js';
import {walk} from './walk.js';

function escape(){
  if(screen.topbar.menuIsOpen()){screen.topbar.closeMenu();screen.topbar.focusMenuButton();return;}
  if(app.drag&&app.drag.started){endDrag(false);return;}
  if(app.plDrag&&app.plDrag.started){endPlacardDrag(false);return;}
  /* the first press puts the style brush down */
  if(app.brush){endBrush();return;}
  /* then the styling panel goes away and keeps the books selected */
  if(app.styling){closeStyling();return;}
  closeDetail();closeEditor();clearSelection();
}
function press(e){
  /* a placard being typed has first claim, and nothing else hears the key */
  if(placardKey(e)){e.preventDefault();e.stopPropagation();return;}
  if(screen.help.isOpen())return;
  if(e.key==='Escape'){escape();return;}
  var tn=e.target&&e.target.tagName;
  if(tn==='SELECT'||tn==='INPUT')return;
  if(tn==='BUTTON'&&(e.key==='Enter'||e.key===' '))return;
  if(e.key==='ArrowLeft')walk(-1);
  else if(e.key==='ArrowRight')walk(1);
  /* the slash key opens Search (the key press itself is swallowed below, so it is not typed into the box) */
  else if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&app.books.length)screen.search.open();
  else if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('book')){if(app.brush)brushApply(e.target.dataset.id);else openDetail(e.target.dataset.id);}
  else return;
  e.preventDefault();
}
/* The light on a book that Search went to goes out at the next click, tap or key press, but not at the one that chose it. */
function clearFound(e){if(app.found&&e.timeStamp>app.foundAt)app.found=null;}
export function setupKeys(){
  document.addEventListener('keydown',press);
  document.addEventListener('keydown',clearFound,true);
  document.addEventListener('pointerdown',clearFound,true);
}
