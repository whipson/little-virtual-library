import {frieze, scroller, wall} from './dom.js';
import {fitWidth, render} from './render.js';
import {app} from './store.svelte.js';

/* ---------- walking ---------- */
function caseEls(){return wall.querySelectorAll('.case');}
export function updateBays(){
  var sr=scroller.getBoundingClientRect(),mid=sr.left+sr.width/2,idx=0,best=1e9;
  Array.prototype.forEach.call(caseEls(),function(el,i){var r=el.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-mid);if(d<best){best=d;idx=i;}});
  app.bay=idx;
  frieze.style.backgroundPositionX=(-scroller.scrollLeft*.45)+'px';
}
export function goBay(i){
  var el=caseEls()[i];if(!el)return;
  var r=el.getBoundingClientRect(),sr=scroller.getBoundingClientRect();
  scroller.scrollBy({left:r.left+r.width/2-(sr.left+sr.width/2),behavior:'smooth'});
}
export function walk(dir){scroller.scrollBy({left:dir*Math.max(200,scroller.clientWidth*.7),behavior:'smooth'});}
export function zoomLimits(ns){
  /* a phone can zoom back out as far as one whole bookcase */
  var least=Math.min(.6,fitWidth()||.6);
  return Math.max(least,Math.min(1.4,ns));
}
function setZoom(ns){
  ns=zoomLimits(Math.round(ns*20)/20);if(ns===app.S)return;
  var frac=(scroller.scrollLeft+scroller.clientWidth/2)/wall.offsetWidth;app.S=ns;render();
  scroller.scrollLeft=frac*wall.offsetWidth-scroller.clientWidth/2;updateBays();
}

export function zoomBy(step){setZoom(app.S+step);}
/* Zoom by a pinch: what was under (x, y) stays there. Heights are measured from the floor. */
export function zoomAt(ns,x,y){
  ns=zoomLimits(ns);if(ns===app.S)return;
  var was=wall.getBoundingClientRect(),by=ns/app.S,across=(x-was.left)*by,up=(was.bottom-y)*by;
  app.S=ns;render();
  var now=wall.getBoundingClientRect();
  scroller.scrollLeft+=now.left+across-x;
  scroller.scrollTop+=now.bottom-up-y;
  updateBays();
}

export function setupWalk(){
  scroller.addEventListener('scroll',function(){requestAnimationFrame(updateBays);},{passive:true});
  scroller.addEventListener('wheel',function(e){
    if(Math.abs(e.deltaX)<Math.abs(e.deltaY)&&document.documentElement.scrollHeight<=window.innerHeight+2&&!e.ctrlKey){scroller.scrollLeft+=e.deltaY;e.preventDefault();}
  },{passive:false});
}
