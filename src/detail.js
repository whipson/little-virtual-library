/* Pulling a book out and putting it back; the panel itself is BookPanel.svelte. */
import {flushSync} from 'svelte';

import {closeEditor} from './bookcases.js';
import {app} from './store.svelte.js';

export function openDetail(id){
  closeEditor();
  app.styling=false;
  app.pulled=id;app.lastStatus='';app.confirmRemove=false;
  flushSync();
}
export function closeDetail(){
  app.pulled=null;app.confirmRemove=false;
  flushSync();
}
