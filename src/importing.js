import {importLibrary, readCSV} from './actions.js';
import {closeEditor} from './bookcases.js';
import {closeDetail} from './detail.js';
import {autoZoom, render} from './render.js';
import {say} from './status.js';
import {app, state} from './store.svelte.js';

/* ---------- import ---------- */
function importText(text){
  var csv;
  try{csv=readCSV(text);}catch(e){say('Import failed. '+e.message);return;}
  closeDetail();closeEditor();app.plEdit=null;app.selected={};app.anchor=null;
  var kept=importLibrary(csv);
  app.rendered=false;
  if(!kept)say('Imported, but the browser could not keep a copy.');
  else say('Imported '+csv.books.length+' books'+(state.cart.length?', '+state.cart.length+' unshelved.':'.'));
  autoZoom();render();
}

export function importFile(file){
  var fr=new FileReader();fr.onload=function(){importText(fr.result);};fr.readAsText(file);
}
