import {flushSync} from 'svelte';

import {addCase} from './actions.js';
import {closeDetail} from './detail.js';
import {wall} from './dom.js';
import {render} from './render.js';
import {screen} from './screen.js';
import {app} from './store.svelte.js';
import {goBay} from './walk.js';

/* ---------- bookcases ---------- */
/* Opening and closing the settings panel; the panel itself is BookcasePanel.svelte. */
function openEditor(i){closeDetail();screen.adder.close();screen.search.close();app.styling=false;app.editing=i;flushSync();}
export function closeEditor(){app.editing=null;screen.adder.close();screen.search.close();flushSync();}

export function setupBookcases(){
  wall.addEventListener('click',function(e){var p=e.target.closest&&e.target.closest('.plate');if(p)openEditor(+p.dataset.c);});
}
export function addBookcase(){
  if(!app.books.length)return;var i=addCase();render();
  openEditor(i);goBay(i);
}
