import {flushSync} from 'svelte';

import {closeEditor} from './bookcases.js';
import {closeDetail} from './detail.js';
import {scroller} from './dom.js';
import {say} from './status.js';
import {app, state} from './store.svelte.js';

/* ---------- multi-select ---------- */
/* Selected books in the order they stand: wall left to right, top to bottom, then the cart. */
export function wallOrder(){return state.cases.reduce(function(a,c){return c.shelves.reduce(function(x,r){return x.concat(r);},a);},[]);}
export function selection(){if(!Object.keys(app.selected).length)return []; /* nothing picked: no need to walk the whole library */
  return wallOrder().concat(state.cart).filter(function(id){return app.selected[id];});}
export function sayCount(){var n=selection().length;say(n?n+(n===1?' book':' books')+' selected. Drag one to move '+(n===1?'it':'them')+'; Esc clears.':'');}
export function clearSelection(){app.styling=false;if(!selection().length)return;app.selected={};say('');}
export function selectClick(id,range,toggle){
  var from=app.pulled||app.anchor;
  closeDetail();closeEditor();
  if(range){
    var list=state.cart.indexOf(id)>-1?state.cart:wallOrder(),i=list.indexOf(from),j=list.indexOf(id);
    if(!toggle)app.selected={};
    if(i<0){app.selected[id]=1;app.anchor=id;}
    else{list.slice(Math.min(i,j),Math.max(i,j)+1).forEach(function(x){app.selected[x]=1;});app.anchor=from;}
  }else{
    if(!selection().length&&from)app.selected[from]=1;
    if(app.selected[id])delete app.selected[id];else app.selected[id]=1;
    app.anchor=id;
  }
  sayCount();
}

/* The panel itself is SelectionPanel.svelte. */
export function openStyling(){
  closeDetail();closeEditor();
  app.styling=true;flushSync();
}
export function closeStyling(){app.styling=false;flushSync();}

export function setupSelection(){
  scroller.addEventListener('pointerdown',function(e){
    if(e.target===scroller||e.shiftKey||e.ctrlKey||e.metaKey||e.target.closest('.book,.plate,.slot'))return;
    clearSelection();
  });
}
