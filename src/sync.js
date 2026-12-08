/*
  Keeping the library in this browser and the synced copy the same.

  The browser stays the working copy. For each person we remember the synced revision this device
  last matched, and a fingerprint of the library then. From those two:
    only this device changed   -> upload
    only the synced copy did   -> download
    both did                   -> ask which to keep (nothing is merged, nothing is replaced unasked)
*/
import {restoreBackup} from './actions.js';
import {backupData, readBackup} from './backup.js';
import {closeEditor} from './bookcases.js';
import {titleKey} from './books.js';
import {ADDED, DATA, OLD_STORE, STORE, SYNC} from './constants.js';
import {closeDetail} from './detail.js';
import {autoZoom, render} from './render.js';
import {say} from './status.js';
import {app, hooks} from './store.svelte.js';
import {hash} from './util.js';

/* the database refuses a document much larger than this */
var LIMIT=900000;
var remote=null, uid=null, timer=0, running=false, again=false;

/* ---------- comparing libraries ---------- */
/* the same text for the same library, whatever order its parts were written in */
function stable(v){
  if(Array.isArray(v))return '['+v.map(stable).join(',')+']';
  if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(function(k){return JSON.stringify(k)+':'+stable(v[k]);}).join(',')+'}';
  return JSON.stringify(v===undefined?null:v);
}
/* What counts as the library. When it was saved and whether the unshelved section is folded do not. */
function fingerprint(d){
  var layout=Object.assign({},d.layout);
  /* bookcases are renumbered as they load */
  layout.cases=(layout.cases||[]).map(function(c){var copy=Object.assign({},c);delete copy.id;return copy;});
  var text=stable({csv:d.csv,added:d.added,layout:layout});
  return hash(text)+':'+text.length;
}
function nothingHere(){return !app.books.length&&!app.csvText&&!app.added.length;}

function remembered(){
  try{var m=JSON.parse(localStorage.getItem(SYNC)||'null');if(m&&m.uid===uid)return m;}catch(e){}
  return null;
}
function remember(rev,print){try{localStorage.setItem(SYNC,JSON.stringify({uid:uid,rev:rev,print:print}));}catch(e){}}

function show(text){app.sync=text;}
/* applying a download redraws the wall and closes nothing, so wait until nothing is in hand or open */
function busy(){
  var adder=document.getElementById('adder');
  return !!(app.drag||app.plDrag||app.plEdit||app.pending||app.pulled!==null||app.editing!==null||app.styling||(adder&&!adder.hidden));
}

/* ---------- the two directions ---------- */
async function upload(seen){
  var d=backupData(), text=JSON.stringify(d), print=fingerprint(d), who=uid;
  if(new Blob([text]).size>LIMIT){show('Not synced: this library is too large.');return;}
  show('Syncing…');
  var rev=await remote.write(who,seen,text);
  if(who!==uid)return;
  if(rev===null){again=true;return;}
  remember(rev,print);app.clash=null;
  show('Synced');
}
/* Returns false if the download has to wait. */
function download(found,copy){
  if(busy()){show('Newer copy waiting: close what is open.');later(3000);return false;}
  var wasEmpty=!app.books.length;
  copy.cartClosed=app.cartClosed;
  app.selected={};app.anchor=null;
  if(!restoreBackup(copy,function(){})){show('Not synced: this browser could not save the library.');return false;}
  if(wasEmpty){app.rendered=false;autoZoom();}
  render();
  remember(found.rev,fingerprint(backupData()));app.clash=null;
  show('Synced');
  say('Updated from your synced library.');
  return true;
}
function countBooks(copy){
  var seen={};copy.rows.forEach(function(r){seen[titleKey(r)]=1;});
  return copy.rows.length+copy.added.filter(function(o){return !seen[titleKey(o)];}).length;
}

async function pass(){
  var who=uid;
  var found=await remote.read(who);
  if(who!==uid||app.stale)return;
  var m=remembered();
  /* a library that failed to load is not an empty one: leave both copies alone */
  if(!app.books.length&&!nothingHere()){show('Not synced: your books did not load.');return;}
  if(!found){
    if(app.books.length)await upload(0);else show('Nothing to sync yet');
    return;
  }
  var copy=readBackup(found.data);
  if(nothingHere()){
    /* a library emptied on this device is not sent up, and is not brought back until the synced copy changes */
    if(m&&m.rev===found.rev)show('Not synced: this library is empty.');
    else download(found,copy);
    return;
  }
  var here=backupData(), print=fingerprint(here);
  var changedHere=!m||m.print!==print, changedThere=!m||m.rev!==found.rev;
  if(fingerprint(JSON.parse(found.data))===print){remember(found.rev,print);app.clash=null;show('Synced');}
  else if(!changedThere)await upload(found.rev);
  else if(!changedHere)download(found,copy);
  else{
    app.clash={rev:found.rev,here:app.books.length,there:countBooks(copy),saved:found.saved};
    show('Paused: choose which library to keep.');
  }
}

function failed(error){
  var code=error&&error.code;
  if(!navigator.onLine||code==='unavailable')show('Offline: will sync later.');
  else if(code==='permission-denied')show('Not synced: the database refused (permission-denied).');
  else show('Not synced ('+(code||'unknown')+').');
}
/* one pass at a time; a request made during one runs another after it */
async function run(task){
  /* a choice made during a pass waits its turn rather than being dropped */
  if(running){if(task)setTimeout(function(){run(task);},300);else again=true;return;}
  if(!uid||app.stale)return;
  clearTimeout(timer);
  if(!navigator.onLine){show('Offline: will sync later.');return;}
  running=true;
  try{await (task||pass)();}catch(e){again=false;failed(e);}
  running=false;
  if(again){again=false;later(500);}
}
function later(ms){clearTimeout(timer);timer=setTimeout(run,ms);}

/* ---------- when two copies differ ---------- */
export function keepThisDevice(){
  var clash=app.clash;if(!clash)return;
  app.clash=null;
  run(function(){return upload(clash.rev);});
}
export function useSyncedCopy(){
  if(!app.clash)return;
  app.clash=null;
  /* this was asked for, so put away what is open rather than waiting for it */
  closeDetail();closeEditor();app.plEdit=null;app.styling=false;
  run(async function(){
    var who=uid, found=await remote.read(who);
    if(who!==uid||!found)return;
    download(found,readBackup(found.data));
  });
}

/* ---------- starting and stopping ---------- */
export function startSync(backend,user){
  remote=backend;
  if(uid===user)return;
  uid=user;app.clash=null;show('Syncing…');
  run();
}
export function stopSync(){uid=null;app.clash=null;clearTimeout(timer);show('');}

export function setupSync(){
  hooks.saved=function(){if(uid&&!app.clash)later(2000);};
  window.addEventListener('online',function(){run();});
  /* coming back to the app: another device may have changed things; leaving it: send what is waiting */
  document.addEventListener('visibilitychange',function(){run();});
  window.addEventListener('focus',function(){later(300);});
  /* another tab changed the library: this one holds an older copy and must not send it */
  window.addEventListener('storage',function(e){
    if(e.key===null||[STORE,OLD_STORE,DATA,ADDED].indexOf(e.key)>-1){
      app.stale=true;clearTimeout(timer);
      if(uid)show('Paused: changed in another tab. Reload this one.');
    }
  });
}
