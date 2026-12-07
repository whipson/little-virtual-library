import {closeEditor} from './bookcases.js';
import {closeDetail, openDetail} from './detail.js';
import {frieze, scroller, wall} from './dom.js';
import {endDrag} from './drag.js';
import {caseName} from './layout.js';
import {help, menu, menuBtn, setMenu} from './menu.js';
import {endPlacardDrag} from './placards.js';
import {render} from './render.js';
import {clearSelection} from './selection.js';
import {app, state} from './store.svelte.js';
import {$} from './util.js';

/* ---------- walking ---------- */
function caseEls(){return wall.querySelectorAll('.case');}
export function updateBays(){
  var sr=scroller.getBoundingClientRect(),mid=sr.left+sr.width/2,idx=0,best=1e9;
  Array.prototype.forEach.call(caseEls(),function(el,i){var r=el.getBoundingClientRect(),d=Math.abs(r.left+r.width/2-mid);if(d<best){best=d;idx=i;}});
  Array.prototype.forEach.call(document.querySelectorAll('[data-bay]'),function(b){b.setAttribute('aria-current',String(+b.dataset.bay===idx));});
  frieze.style.backgroundPositionX=(-scroller.scrollLeft*.45)+'px';
}
export function goBay(i){
  var el=caseEls()[i];if(!el)return;
  var r=el.getBoundingClientRect(),sr=scroller.getBoundingClientRect();
  scroller.scrollBy({left:r.left+r.width/2-(sr.left+sr.width/2),behavior:'smooth'});
}
function walk(dir){scroller.scrollBy({left:dir*Math.max(200,scroller.clientWidth*.7),behavior:'smooth'});}
export function buildBayButtons(){
  var box=$('baybtns');box.textContent='';
  state.cases.forEach(function(c,i){var b=document.createElement('button');b.dataset.bay=i;b.textContent=i+1;b.title=caseName(i);b.setAttribute('aria-label','Go to '+caseName(i));box.appendChild(b);});
}
function setZoom(ns){
  ns=Math.max(.6,Math.min(1.4,Math.round(ns*20)/20));if(ns===app.S)return;
  var frac=(scroller.scrollLeft+scroller.clientWidth/2)/wall.offsetWidth;app.S=ns;render();
  scroller.scrollLeft=frac*wall.offsetWidth-scroller.clientWidth/2;updateBays();
}

export function setupWalk(){
  scroller.addEventListener('scroll',function(){requestAnimationFrame(updateBays);},{passive:true});
  scroller.addEventListener('wheel',function(e){
    if(Math.abs(e.deltaX)<Math.abs(e.deltaY)&&document.documentElement.scrollHeight<=window.innerHeight+2&&!e.ctrlKey){scroller.scrollLeft+=e.deltaY;e.preventDefault();}
  },{passive:false});
  $('prev').onclick=function(){walk(-1);};
  $('next').onclick=function(){walk(1);};
  $('baybtns').onclick=function(e){if(e.target.dataset.bay!==undefined)goBay(+e.target.dataset.bay);};
  $('zin').onclick=function(){setZoom(app.S+.1);};
  $('zout').onclick=function(){setZoom(app.S-.1);};
  document.addEventListener('keydown',function(e){
    if(help.open)return;
    var tn=e.target&&e.target.tagName;
    if(e.key==='Escape'&&!menu.hidden){setMenu(false);menuBtn.focus();return;}
    if(e.key==='Escape'){if(app.drag&&app.drag.started){endDrag(false);return;}if(app.plDrag&&app.plDrag.started){endPlacardDrag(false);return;}closeDetail();closeEditor();clearSelection();return;}
    if(tn==='SELECT'||tn==='INPUT')return;
    if(tn==='BUTTON'&&(e.key==='Enter'||e.key===' '))return;
    if(e.key==='ArrowLeft'){walk(-1);e.preventDefault();}
    else if(e.key==='ArrowRight'){walk(1);e.preventDefault();}
    else if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('book')){openDetail(e.target.dataset.id);e.preventDefault();}
  });
}
