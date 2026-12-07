import {closeEditor} from './bookcases.js';
import {closeDetail} from './detail.js';
import {scroller, wall} from './dom.js';
import {shelfAt} from './drag.js';
import {caseName, save, say, snapshot} from './layout.js';
import {render} from './render.js';
import {clearSelection} from './selection.js';
import {app, state} from './state.js';

/* ---------- shelf placards ---------- */
/* Stored on the bookcase as {r: shelf, slot: 0 left, 1 centre, 2 right, text}; they belong to the shelf, not its books. */
export var PLACARD_MAX=40;
var SLOT_NAMES=['left','centre','right'];
export function placardAt(c,r,slot){return c.placards.filter(function(p){return p.r===r&&p.slot===slot;})[0]||null;}
export function slotEl(ci,r,slot){
  var p=placardAt(state.cases[ci],r,slot),box=document.createElement('div');
  box.className='slot';box.dataset.c=ci;box.dataset.r=r;box.dataset.s=slot;box.style.left=(slot*100/3)+'%';
  var where=SLOT_NAMES[slot]+' of shelf '+(r+1)+', '+caseName(ci);
  function make(tag,cls,text,label){
    var el=document.createElement(tag);el.className=cls;el.textContent=text;el.setAttribute('aria-label',label);box.appendChild(el);return el;
  }
  if(app.plEdit&&app.plEdit.c===ci&&app.plEdit.r===r&&app.plEdit.slot===slot){
    var input=make('input','','','Placard text, '+where);input.type='text';input.maxLength=PLACARD_MAX;input.placeholder='Label';
    input.value=app.plEdit.value;
    if(p){var del=make('button','del','✕','Remove placard');del.title='Remove placard';}
  }else if(p){
    var tag=make('button','placard',p.text,'Placard: '+p.text+', '+where);tag.title=p.text+' (click to edit, drag to move)';
  }else{
    var add=make('button','add','+','Add a placard, '+where);add.title='Add a placard';
  }
  return box;
}
function slotNode(c,r,slot){return wall.querySelector('.slot[data-c="'+c+'"][data-r="'+r+'"][data-s="'+slot+'"]');}
function redrawSlot(c,r,slot){var old=slotNode(c,r,slot);if(old)old.parentNode.replaceChild(slotEl(c,r,slot),old);}
function editPlacard(c,r,slot){
  var p=placardAt(state.cases[c],r,slot);
  closeDetail();closeEditor();clearSelection();
  app.plEdit={c:c,r:r,slot:slot,value:p?p.text:''};redrawSlot(c,r,slot);
  var input=slotNode(c,r,slot).querySelector('input');input.focus({preventScroll:true});input.select();
}
/* Close the text box. Keeping an empty label removes the placard; Escape (keep=false) changes nothing. */
function finishPlacard(keep,remove){
  var e=app.plEdit;if(!e)return;
  var input=wall.querySelector('.slot input'),text=remove?'':(input?input.value:e.value).trim();
  app.plEdit=null;
  var c=state.cases[e.c],p=c&&placardAt(c,e.r,e.slot);
  if(c&&(keep||remove)&&text!==(p?p.text:'')){
    snapshot();
    if(!text)c.placards.splice(c.placards.indexOf(p),1);
    else if(p)p.text=text;
    else c.placards.push({r:e.r,slot:e.slot,text:text});
    save();
    if(!text)say('Placard removed. Undo brings it back.');
  }
  redrawSlot(e.c,e.r,e.slot);
}
function refocusSlot(c,r,slot){var el=slotNode(c,r,slot);if(el)el.querySelector('button').focus({preventScroll:true});}
/* "+" hints show while there is activity and fade after a short pause */
var idleT=0, IDLE_MS=2000;
function stirred(){
  wall.classList.add('active');
  clearTimeout(idleT);idleT=setTimeout(function(){wall.classList.remove('active');},IDLE_MS);
}
function placardTarget(){
  var d=app.plDrag;
  Array.prototype.forEach.call(wall.querySelectorAll('.slot'),function(s){s.classList.remove('drop','taken');});
  d.to=null;
  var sec=shelfAt(d.x,d.y);if(!sec)return;
  var rect=sec.getBoundingClientRect(),slot=Math.max(0,Math.min(2,Math.floor((d.x-rect.left)/rect.width*3)));
  var c=+sec.dataset.c,r=+sec.dataset.r,own=c===d.c&&r===d.r&&slot===d.slot;
  var taken=!own&&!!placardAt(state.cases[c],r,slot);
  slotNode(c,r,slot).classList.add(taken?'taken':'drop');
  d.to={c:c,r:r,slot:slot,taken:taken,own:own};
}
function placardTick(){
  if(!app.plDrag||!app.plDrag.started)return;
  var sr=scroller.getBoundingClientRect(),d=app.plDrag;
  if(d.x<sr.left+70)scroller.scrollLeft-=Math.ceil((sr.left+70-d.x)/6);
  else if(d.x>sr.right-70)scroller.scrollLeft+=Math.ceil((d.x-(sr.right-70))/6);
  if(d.y>sr.top&&d.y<sr.top+40)scroller.scrollTop-=8;
  else if(d.y<sr.bottom&&d.y>sr.bottom-40)scroller.scrollTop+=8;
  d.ghost.style.left=(d.x-d.offX)+'px';d.ghost.style.top=(d.y-d.offY)+'px';
  placardTarget();
  d.raf=requestAnimationFrame(placardTick);
}
export function endPlacardDrag(commit){
  var d=app.plDrag;app.plDrag=null;if(!d||!d.started)return;
  cancelAnimationFrame(d.raf);d.ghost.remove();
  var to=d.to;
  if(commit&&to&&!to.taken&&!to.own){
    snapshot();
    var from=state.cases[d.c],p=placardAt(from,d.r,d.slot);
    from.placards.splice(from.placards.indexOf(p),1);
    state.cases[to.c].placards.push({r:to.r,slot:to.slot,text:p.text});
    save();
  }
  render();
  if(commit&&to&&to.taken)say('There is already a placard there.');
}

export function setupPlacards(){
  wall.addEventListener('focusout',function(e){
    if(app.redrawing||!app.plEdit||e.target.tagName!=='INPUT')return;
    var box=e.target.parentNode;
    if(e.relatedTarget&&box.contains(e.relatedTarget))return;
    /* wait for the focus change to finish before swapping elements */
    var mine=app.plEdit;setTimeout(function(){if(app.plEdit===mine&&!box.contains(document.activeElement))finishPlacard(true);},0);
  });
  wall.addEventListener('keydown',function(e){
    if(!app.plEdit||!e.target.closest('.slot'))return;
    var at=app.plEdit;
    if(e.key==='Escape'){finishPlacard(false);}
    else if(e.key==='Enter'&&e.target.tagName==='INPUT'){finishPlacard(true);}
    else return;
    e.preventDefault();e.stopPropagation();refocusSlot(at.c,at.r,at.slot);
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
    d.el.parentNode.classList.add('moving');
    placardTick();
  });
  window.addEventListener('pointerup',function(e){
    var d=app.plDrag;if(!d)return;
    if(!d.started){app.plDrag=null;editPlacard(d.c,d.r,d.slot);return;}
    d.x=e.clientX;d.y=e.clientY;placardTarget();endPlacardDrag(true);
  });
  window.addEventListener('pointercancel',function(){endPlacardDrag(false);});
}
