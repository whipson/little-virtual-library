import {scroller, wall} from './dom.js';
import {fitWidth, render} from './render.js';
import {app} from './store.svelte.js';

/* ---------- walking ---------- */
/* the 3D room, when it is on, does the walking itself */
export var three={go:null,walk:null,zoom:null};
function caseEls(){return wall.querySelectorAll('.case');}
export function updateBays(){
  var sr=scroller.getBoundingClientRect(),mid=sr.left+sr.width/2,idx=0,best=1e9;
  Array.prototype.forEach.call(caseEls(),function(el,i){var r=el.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-mid);if(d<best){best=d;idx=i;}});
  app.bay=idx;
}
export function goBay(i){
  if(three.go&&three.go(i))return;
  var el=caseEls()[i];if(!el)return;
  var r=el.getBoundingClientRect(),sr=scroller.getBoundingClientRect();
  scroller.scrollBy({left:r.left+r.width/2-(sr.left+sr.width/2),behavior:'smooth'});
}
export function walk(dir){if(three.walk&&three.walk(dir))return;scroller.scrollBy({left:dir*Math.max(200,scroller.clientWidth*.7),behavior:'smooth'});}
export function zoomLimits(ns){
  /* a phone can zoom back out as far as one whole bookcase */
  var least=Math.min(.6,fitWidth()||.6);
  return Math.max(least,Math.min(1.4,ns));
}
/* Zoom is any value to the nearest hundredth (it used to move in steps of 0.05). */
function tidy(ns){return zoomLimits(Math.round(ns*100)/100);}
function setZoom(ns){
  ns=tidy(ns);if(ns===app.S)return;
  var frac=(scroller.scrollLeft+scroller.clientWidth/2)/wall.offsetWidth;app.S=ns;render();
  scroller.scrollLeft=frac*wall.offsetWidth-scroller.clientWidth/2;updateBays();
}

export function zoomBy(step){if(three.zoom&&three.zoom(step))return;setZoom(app.S+step);}
/* Zoom by a pinch: what was under (x, y) stays there. Heights are measured from the floor. */
export function zoomAt(ns,x,y){
  ns=tidy(ns);if(ns===app.S)return;
  var was=wall.getBoundingClientRect(),by=ns/app.S,across=(x-was.left)*by,up=(was.bottom-y)*by;
  app.S=ns;render();
  var now=wall.getBoundingClientRect();
  scroller.scrollLeft+=now.left+across-x;
  scroller.scrollTop+=now.bottom-up-y;
  updateBays();
}

/* Ctrl + wheel, or a pinch on a trackpad (which browsers send as the same thing): like a touch pinch, the shelves are
   only stretched while it goes on, and redrawn once about a tenth of a second after it stops. */
var wheelZoom=null,SETTLE=140;
function wheelFactor(dy){
  /* a notch of a wheel steps by a tenth; a trackpad sends many small amounts */
  if(Math.abs(dy)>=50)return dy<0?1.1:1/1.1;
  return Math.exp(-dy*.01);
}
function wheelEnd(){
  var z=wheelZoom;wheelZoom=null;if(!z)return;
  z.inner.style.transform=z.inner.style.transformOrigin='';
  zoomAt(z.to,z.x,z.y);
}
function wheelMove(e){
  e.preventDefault();
  /* a book being carried keeps the view still */
  if(app.drag&&app.drag.started)return;
  if(!wheelZoom){
    var inner=scroller.firstElementChild,r=inner.getBoundingClientRect();
    wheelZoom={x:e.clientX,y:e.clientY,to:app.S,inner:inner,timer:0};
    inner.style.transformOrigin=(e.clientX-r.left)+'px '+(e.clientY-r.top)+'px';
  }
  var z=wheelZoom;
  z.to=zoomLimits(z.to*wheelFactor(e.deltaMode===1?e.deltaY*16:e.deltaY));
  z.inner.style.transform='scale('+(z.to/app.S)+')';
  clearTimeout(z.timer);z.timer=setTimeout(wheelEnd,SETTLE);
}

export function setupWalk(){
  scroller.addEventListener('scroll',function(){requestAnimationFrame(updateBays);},{passive:true});
  scroller.addEventListener('wheel',function(e){
    if(e.ctrlKey){wheelMove(e);return;}
    if(Math.abs(e.deltaX)<Math.abs(e.deltaY)&&document.documentElement.scrollHeight<=window.innerHeight+2&&!e.ctrlKey){scroller.scrollLeft+=e.deltaY;e.preventDefault();}
  },{passive:false});
}
