import {flushSync} from 'svelte';

import {movePlacard, setPlacard} from './actions.js';
import {closeEditor} from './bookcases.js';
import {closeDetail} from './detail.js';
import {scroller, wall} from './dom.js';
import {shelfAt} from './drag.js';
import {placardAt} from './layout.js';
import {render} from './render.js';
import {clearSelection} from './selection.js';
import {say} from './status.js';
import {app, state} from './store.svelte.js';

/* ---------- shelf placards ---------- */
/* The slots are drawn by Slot.svelte; this file handles what is done to them. */
/* The 3D room fills this in while it is showing: aim(x, y) says which slot is under the pointer, show(to) marks it
   (nothing takes the mark away) and scale() is how big a placard looks there beside its size in the page. */
export var plRoom={aim:null,show:null,scale:null};
function slotNode(c,r,slot){return wall.querySelector('.slot[data-c="'+c+'"][data-r="'+r+'"][data-s="'+slot+'"]');}
function editPlacard(c,r,slot){
  var p=placardAt(state.cases[c],r,slot);
  closeDetail();closeEditor();clearSelection();
  app.plEdit={c:c,r:r,slot:slot,value:p?p.text:''};flushSync();
  var input=slotNode(c,r,slot).querySelector('input');input.focus({preventScroll:true});input.select();
}
/* Close the text box. Keeping an empty label removes the placard; Escape (keep=false) changes nothing. */
function finishPlacard(keep,remove){
  var e=app.plEdit;if(!e)return;
  var input=wall.querySelector('.slot input'),text=remove?'':(input?input.value:e.value).trim();
  app.plEdit=null;
  if((keep||remove)&&setPlacard(e.c,e.r,e.slot,text)){
    if(!text)say('Placard removed. Undo brings it back.');
  }
  flushSync();
}
function refocusSlot(c,r,slot){var el=slotNode(c,r,slot);if(el)el.querySelector('button').focus({preventScroll:true});}
/* A key pressed in the placard being typed: Escape leaves it as it was, Enter keeps it. True if it was one of those. */
export function placardKey(e){
  var at=app.plEdit;
  if(!at||!wall.contains(e.target)||!e.target.closest('.slot'))return false;
  if(e.key==='Escape')finishPlacard(false);
  else if(e.key==='Enter'&&e.target.tagName==='INPUT')finishPlacard(true);
  else return false;
  refocusSlot(at.c,at.r,at.slot);
  return true;
}
/* "+" hints show while there is activity and fade after a short pause */
var idleT=0, IDLE_MS=2000;
function stirred(){
  wall.classList.add('active');
  clearTimeout(idleT);idleT=setTimeout(function(){wall.classList.remove('active');},IDLE_MS);
}
function placardTarget(){
  var d=app.plDrag;
  d.to=null;
  var at=app.room?plRoom.aim(d.x,d.y):pageSlot(d.x,d.y);
  if(at){
    var own=at.c===d.c&&at.r===d.r&&at.slot===d.slot;
    d.to={c:at.c,r:at.r,slot:at.slot,own:own,taken:!own&&!!placardAt(state.cases[at.c],at.r,at.slot)};
  }
  if(app.room)plRoom.show(d.to);
  showPlacardAim();
}
function pageSlot(x,y){
  var sec=shelfAt(x,y);if(!sec)return null;
  var rect=sec.getBoundingClientRect();
  return {c:+sec.dataset.c,r:+sec.dataset.r,slot:Math.max(0,Math.min(2,Math.floor((x-rect.left)/rect.width*3)))};
}
function showPlacardAim(){
  var d=app.plDrag,a=app.plAim,to=d.to;
  if(a&&(a.to===to||(a.to&&to&&a.to.c===to.c&&a.to.r===to.r&&a.to.slot===to.slot&&a.to.taken===to.taken)))return;
  app.plAim={from:{c:d.c,r:d.r,slot:d.slot},to:to};
}
function placardTick(){
  if(!app.plDrag||!app.plDrag.started)return;
  var sr=scroller.getBoundingClientRect(),d=app.plDrag,edge=Math.min(70,sr.width*.08);
  /* the room moves its own view when a placard is held near a side */
  if(!app.room){
    if(d.x<sr.left+edge)scroller.scrollLeft-=Math.ceil((sr.left+edge-d.x)/6);
    else if(d.x>sr.right-edge)scroller.scrollLeft+=Math.ceil((d.x-(sr.right-edge))/6);
    if(d.y>sr.top&&d.y<sr.top+40)scroller.scrollTop-=8;
    else if(d.y<sr.bottom&&d.y>sr.bottom-40)scroller.scrollTop+=8;
  }
  d.ghost.style.left=(d.x-d.offX)+'px';d.ghost.style.top=(d.y-d.offY)+'px';
  placardTarget();
  d.raf=requestAnimationFrame(placardTick);
}
export function endPlacardDrag(commit){
  var d=app.plDrag;app.plDrag=null;if(!d||!d.started)return;
  cancelAnimationFrame(d.raf);d.ghost.remove();app.plAim=null;
  if(app.room)plRoom.show(null);
  var to=d.to;
  if(commit&&to&&!to.taken&&!to.own){
    movePlacard(d,to);
  }
  render();
  if(commit&&to&&to.taken)say('There is already a placard there.');
}

export function setupPlacards(){
  wall.addEventListener('focusout',function(e){
    if(!app.plEdit||e.target.tagName!=='INPUT')return;
    var box=e.target.parentNode;
    if(e.relatedTarget&&box.contains(e.relatedTarget))return;
    /* wait for the focus change to finish before swapping elements */
    var mine=app.plEdit;setTimeout(function(){if(app.plEdit===mine&&!box.contains(document.activeElement))finishPlacard(true);},0);
  });
  /* pressing ✕ must not blur the text box first */
  wall.addEventListener('pointerdown',function(e){if(e.target.classList.contains('del'))e.preventDefault();});
  wall.addEventListener('click',function(e){
    var t=e.target,box=t.closest&&t.closest('.slot');if(!box)return;
    var c=+box.dataset.c,r=+box.dataset.r,s=+box.dataset.s;
    if(t.classList.contains('del')){finishPlacard(false,true);return;}
    /* e.detail is 0 for keyboard clicks; pointer clicks on a placard are handled on pointerup */
    if(t.classList.contains('add')||(t.classList.contains('placard')&&e.detail===0)){
      if(app.plEdit)finishPlacard(true);
      editPlacard(c,r,s);
    }
  });
  ['pointermove','pointerdown','wheel','touchmove','keydown'].forEach(function(t){window.addEventListener(t,stirred,{passive:true});});
  scroller.addEventListener('scroll',stirred,{passive:true});
  /* dragging a placard: it snaps to whichever free slot is nearest */
  wall.addEventListener('pointerdown',function(e){
    if(!e.target.classList.contains('placard')||(e.pointerType==='mouse'&&e.button!==0))return;
    var box=e.target.parentNode;
    app.plDrag={c:+box.dataset.c,r:+box.dataset.r,slot:+box.dataset.s,el:e.target,sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,started:false,to:null};
  });
  window.addEventListener('pointermove',function(e){
    var d=app.plDrag;if(!d)return;
    d.x=e.clientX;d.y=e.clientY;
    if(d.started||Math.hypot(d.x-d.sx,d.y-d.sy)<=5)return;
    if(app.plEdit)finishPlacard(true);
    closeDetail();closeEditor();
    var rect=d.el.getBoundingClientRect(),cs=getComputedStyle(d.el),g=document.createElement('div');
    g.className='placard ghost';g.textContent=d.el.textContent;
    g.style.cssText='width:'+rect.width+'px;height:'+rect.height+'px;font:'+cs.fontWeight+' '+cs.fontSize+'/'+rect.height+'px '+cs.fontFamily;
    document.body.appendChild(g);
    d.ghost=g;d.offX=d.sx-rect.left;d.offY=d.sy-rect.top;d.started=true;
    if(app.room){
      var z=plRoom.scale();g.style.scale=z;g.style.transformOrigin='0 0';
      d.offX=rect.width*z/2;d.offY=rect.height*z/2;
    }
    showPlacardAim();
    placardTick();
  });
  window.addEventListener('pointerup',function(e){
    var d=app.plDrag;if(!d)return;
    if(!d.started){app.plDrag=null;editPlacard(d.c,d.r,d.slot);return;}
    d.x=e.clientX;d.y=e.clientY;placardTarget();endPlacardDrag(true);
  });
  window.addEventListener('pointercancel',function(){endPlacardDrag(false);});
}
