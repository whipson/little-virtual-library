/* Pulling a book out and putting it back; the panel itself is BookPanel.svelte. */
import {flushSync} from 'svelte';

import {closeEditor} from './bookcases.js';
import {bookEl, fitText} from './render.js';
import {markSelected} from './selection.js';
import {buildSpine} from './spine.js';
import {app} from './store.svelte.js';

export function openDetail(id){
  closeEditor();
  if(app.pulled){var o=bookEl(app.pulled);if(o)o.classList.remove('pulled');}
  app.pulled=id;app.lastStatus='';app.confirmRemove=false;
  var el=bookEl(id);if(el)el.classList.add('pulled');
  flushSync();
}
export function closeDetail(){
  if(app.pulled){var o=bookEl(app.pulled);if(o)o.classList.remove('pulled');}
  app.pulled=null;app.confirmRemove=false;
  flushSync();
}
/* Rebuild only the pulled-out book's spine, for the height slider while it moves. */
export function redrawPulled(){
  var old=bookEl(app.pulled);if(!old)return;
  var el=buildSpine(app.byId[app.pulled]);el.classList.add('pulled');old.parentNode.replaceChild(el,old);
  fitText();markSelected();
}
