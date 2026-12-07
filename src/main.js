import {setupAdding} from './adding.js';
import {setupBackup} from './backup.js';
import {setupBookcases} from './bookcases.js';
import {buildBooks, readRecords, setBooks} from './books.js';
import {DATA} from './constants.js';
import {setupDetail} from './detail.js';
import {frieze} from './dom.js';
import {setupDrag} from './drag.js';
import {setupImporting} from './importing.js';
import {isLayout, layoutData, loadSaved, restore, save, say} from './layout.js';
import {setupMenu} from './menu.js';
import {setupPlacards} from './placards.js';
import {autoZoom, render} from './render.js';
import {setupSelection} from './selection.js';
import {app} from './state.js';
import {setupToolbar} from './toolbar.js';
import {setupWalk} from './walk.js';

/* Listeners are attached in this order; several share an event, so keep it. */
setupWalk();
setupToolbar();
setupBookcases();
setupPlacards();
setupAdding();
setupImporting();
setupMenu();
setupBackup();
setupSelection();
setupDrag();
setupDetail();

/* ---------- boot ---------- */
var resizeT=0;
window.addEventListener('resize',function(){clearTimeout(resizeT);resizeT=setTimeout(function(){render();},150);});
function start(data){
  var text=null;try{text=localStorage.getItem(DATA);}catch(e){}
  app.csvText=text;
  if(text){try{app.csvRows=readRecords(text);}catch(e){say('Could not reload your books. Import the CSV again.');}}
  if(app.csvRows.length||app.added.length){
    setBooks(buildBooks(app.csvRows));
    var saved=isLayout(data)?data:loadSaved();
    /* if the CSV failed to load, leave the saved layout alone */
    if(!text||app.csvRows.length){restore(saved);save();}
    else setBooks([]);
  }
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="360" height="92"><rect width="360" height="92" fill="#2b201b"/>'+
    '<path d="M140 92V40a40 40 0 0 1 80 0V92Z" fill="#2e2a44" stroke="#8f7352" stroke-width="4"/>'+
    '<path d="M180 0V92M140 62H220" stroke="#8f7352" stroke-width="2" fill="none"/>'+
    '<circle cx="160" cy="46" r="7" fill="#f0d9ae"/><circle cx="162" cy="44" r="6" fill="#2e2a44"/>'+
    '<circle cx="198" cy="30" r="1.4" fill="#f0d9ae"/><circle cx="206" cy="52" r="1.2" fill="#f0d9ae"/><circle cx="170" cy="76" r="1.2" fill="#f0d9ae"/><circle cx="200" cy="78" r="1.5" fill="#f0d9ae"/></svg>';
  frieze.style.backgroundImage='url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
  autoZoom();render();
  if(document.fonts){document.fonts.ready.then(render);document.fonts.addEventListener('loadingdone',function(){if(!app.drag&&!app.plDrag)render();});}
}
var hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(function(){return layoutData();});
if(hot&&hot.ready)hot.ready(start);else start((hot&&hot.data)||{});
