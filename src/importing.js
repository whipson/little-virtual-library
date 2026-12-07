import {closeEditor} from './bookcases.js';
import {buildBooks, readRecords, setBooks} from './books.js';
import {DATA} from './constants.js';
import {closeDetail} from './detail.js';
import {arrange, layoutData, loadSaved, restore, save, say} from './layout.js';
import {autoZoom, render} from './render.js';
import {wallOrder} from './selection.js';
import {byAuthor} from './sorting.js';
import {app, state} from './state.js';
import {$} from './util.js';

/* ---------- import ---------- */
function importText(text){
  var rows,list;
  try{rows=readRecords(text);list=buildBooks(rows);}catch(e){say('Import failed. '+e.message);return;}
  var prev=app.books.length?layoutData():loadSaved();
  var firstCSV=!app.csvRows.length;
  app.csvRows=rows;app.csvText=text;
  closeDetail();closeEditor();app.plEdit=null;app.selected={};app.anchor=null;setBooks(list);restore(prev);
  /* a first CSV still shelves everything if only unshelved, hand-added books came before it */
  if(firstCSV&&app.added.length&&!wallOrder().length)arrange(app.books.slice().sort(byAuthor));
  save();app.rendered=false;
  try{localStorage.setItem(DATA,text);}catch(e){say('Imported, but the browser could not keep a copy.');autoZoom();render();return;}
  say('Imported '+list.length+' books'+(state.cart.length?', '+state.cart.length+' unshelved.':'.'));
  autoZoom();render();
}

export function setupImporting(){
  $('import').onclick=function(){$('file').click();};
  $('file').onchange=function(){
    var f=this.files[0];this.value='';if(!f)return;
    var fr=new FileReader();fr.onload=function(){importText(fr.result);};fr.readAsText(f);
  };
}
