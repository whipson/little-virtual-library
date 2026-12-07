import {closeAdder} from './adding.js';
import {closeEditor} from './bookcases.js';
import {buildBooks, readRecords, setBooks} from './books.js';
import {ADDED, CART_PREF, DATA, OLD_STORE, STORE} from './constants.js';
import {closeDetail} from './detail.js';
import {layoutData, loadSaved, restore, save, say} from './layout.js';
import {ROWS, WIDTHS} from './materials.js';
import {setMenu} from './menu.js';
import {autoZoom, render} from './render.js';
import {app} from './state.js';
import {$} from './util.js';

/* ---------- backup and restore ---------- */
/* One file holding everything this browser keeps: the CSV, hand-added books and the layout. */
function backupData(){
  return {app:'virtual-library',format:1,saved:new Date().toISOString(),csv:app.csvText,added:app.added,layout:layoutData(),cartClosed:app.cartClosed};
}
function day(d){function pad(n){return (n<10?'0':'')+n;}return isNaN(d)?'':d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
/* Check the whole file before anything is replaced. Throws with a readable reason. */
function readBackup(text){
  var d;try{d=JSON.parse(text);}catch(e){throw new Error('That is not a backup file.');}
  if(!d||d.app!=='virtual-library')throw new Error('That is not a backup file.');
  if(d.format!==1)throw new Error('This backup is from a newer version of the app.');
  function bad(){throw new Error('The backup is damaged.');}
  var rows=[];
  if(d.csv!==null){if(typeof d.csv!=='string')bad();rows=readRecords(d.csv);}
  if(!Array.isArray(d.added))bad();
  var mine=d.added.map(function(o){
    if(!o||typeof o.Title!=='string'||typeof o.Author!=='string'||!o.Title||!o.Author)bad();
    var c={};['Title','Author','Publication Year','Page Count','Date Read','Star Rating'].forEach(function(k){c[k]=o[k]==null?'':String(o[k]);});
    return c;
  });
  if(!rows.length&&!mine.length)bad();
  var l=d.layout;
  function list(a){return Array.isArray(a)&&a.every(function(x){return typeof x==='string';});}
  if(!l||!Array.isArray(l.cases)||!list(l.cart))bad();
  l.cases.forEach(function(c){
    if(!c||!Array.isArray(c.shelves)||ROWS.indexOf(c.shelves.length)<0||!c.shelves.every(list))bad();
    if(Object.keys(WIDTHS).every(function(k){return WIDTHS[k]!==c.width;}))bad();
    if(c.placards!=null&&!Array.isArray(c.placards))bad();
  });
  return {csv:d.csv,rows:rows,added:mine,layout:l,cartClosed:!!d.cartClosed,saved:day(new Date(d.saved||NaN))};
}
/* Write every key or none, so a full browser store cannot leave half a library. */
function storeAll(pairs){
  var old={};
  function put(k,v){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}
  try{
    Object.keys(pairs).forEach(function(k){old[k]=localStorage.getItem(k);});
    Object.keys(pairs).forEach(function(k){put(k,pairs[k]);});
    return true;
  }catch(e){
    Object.keys(old).forEach(function(k){try{put(k,null);}catch(err){}});
    Object.keys(old).forEach(function(k){try{put(k,old[k]);}catch(err){}});
    return false;
  }
}
function applyBackup(b){
  var pairs={};
  pairs[DATA]=b.csv;pairs[ADDED]=JSON.stringify(b.added);pairs[STORE]=JSON.stringify(b.layout);
  pairs[OLD_STORE]=null;pairs[CART_PREF]=b.cartClosed?'1':'0';
  if(!storeAll(pairs)){say('Restore failed: this browser could not save the library. Nothing was changed.');return;}
  closeDetail();closeEditor();closeAdder();app.plEdit=null;app.selected={};app.anchor=null;
  app.csvText=b.csv;app.csvRows=b.rows;app.added=b.added;app.cartClosed=b.cartClosed;
  setBooks(buildBooks(app.csvRows));restore(b.layout);save();
  app.rendered=false;autoZoom();render();
  say('Restored '+app.books.length+' books'+(b.saved?' from the backup of '+b.saved:'')+'.');
}
/* Replacing a library cannot be undone, so it takes a second click. */
var pendingT=0;
export function disarmRestore(){app.pending=null;clearTimeout(pendingT);$('restore').textContent='Restore';}
function restoreText(text){
  var b;disarmRestore();
  try{b=readBackup(text);}catch(e){say('Restore failed. '+e.message);return;}
  if(!app.books.length&&!app.added.length&&!app.csvText&&!loadSaved()){applyBackup(b);return;}
  app.pending=b;setMenu(true);$('restore').textContent='Replace library?';
  say('Click \u201cReplace library?\u201d to swap the library in this browser for the backup'+(b.saved?' of '+b.saved:'')+'. This cannot be undone.');
  pendingT=setTimeout(function(){disarmRestore();say('Restore cancelled.');},8000);
}

export function setupBackup(){
  $('backup').onclick=function(){
    if(!app.books.length)return;
    var a=document.createElement('a');
    var url=URL.createObjectURL(new Blob([JSON.stringify(backupData())],{type:'application/json'}));
    a.href=url;a.download='virtual-library-backup-'+day(new Date())+'.json';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(url);},1000);
    say('Backup of '+app.books.length+' books sent to your downloads.');
  };
  $('restore').onclick=function(){
    if(app.pending){var b=app.pending;disarmRestore();setMenu(false);applyBackup(b);return;}
    setMenu(false);$('backupfile').click();
  };
  $('backupfile').onchange=function(){
    var f=this.files[0];this.value='';if(!f)return;
    var fr=new FileReader();fr.onload=function(){restoreText(fr.result);};fr.readAsText(f);
  };
}
