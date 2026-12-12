import {addBook, editBook, removeBook} from './actions.js';
import {closeDetail} from './detail.js';
import {autoZoom, render} from './render.js';
import {say} from './status.js';
import {app} from './store.svelte.js';
import {$} from './util.js';

/* ---------- adding books by hand ---------- */
export function removeAdded(id){
  var b=app.byId[id];if(!b||!b.added)return;
  closeDetail();removeBook(id);
  autoZoom();render();say('Removed '+b.title+'.');
}
/* What the form sends in: returns whether it was added (and its id), and what to tell the reader. */
export function submitBook(o){
  var added=addBook(o);
  if(!added)return {added:false,message:o.Title+' by '+o.Author+' is already in your library.'};
  autoZoom();render();$('cartbooks').scrollLeft=0;
  return {added:true,id:added.id,message:added.kept?'Added '+o.Title+' to Unshelved.':'Added, but this browser could not save it.'};
}
/* The same form, saving changes to a book already in the library. */
export function submitEdit(id,o){
  var done=editBook(id,o);
  if(!done)return {saved:false,message:o.Title+' by '+o.Author+' is already in your library.'};
  autoZoom();render();
  return {saved:true,message:'Saved '+o.Title+(done.moved?'. It no longer fits its shelf, so it is in Unshelved.':'.')};
}
