import {flushSync} from 'svelte';

import {FLOOR, PLANK, PLATE, SH, SIDE, SIDEWAYS, TOP, UPRIGHT} from './constants.js';
import {scroller} from './dom.js';
import {fitNow} from './fit.js';
import {takesOrnament} from './materials.js';
import {screen} from './screen.js';
import {app, state} from './store.svelte.js';
import {$} from './util.js';
import {updateBays} from './walk.js';

/* ---------- rendering ---------- */
/* How wide the text actually is, in layout pixels. scrollWidth cannot be used: it counts the padding, so a long word could run through it into a cover's frame. */
function textWidth(el){
  var r=document.createRange(),l=1e9,rt=-1e9,k=el.offsetWidth?el.getBoundingClientRect().width/el.offsetWidth:1;
  r.selectNodeContents(el);
  Array.prototype.forEach.call(r.getClientRects(),function(q){if(q.width>0){l=Math.min(l,q.left);rt=Math.max(rt,q.right);}});
  return rt<l?0:(rt-l)/(k||1);
}
function contentWidth(el){var cs=getComputedStyle(el);return el.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);}
/* Titles in the book details never break inside a word: shrink until the longest word fits inside the padding (and so inside a cover's frame). */
export function fitDetail(){
  var panel=screen.detail&&screen.detail.element();
  if(!panel||panel.hidden)return;
  fitTitles(panel);
}
export function fitTitles(root){
  Array.prototype.forEach.call(root.querySelectorAll('.cover .ct,.cover .ca,.info h2'),function(el){
    if(el.dataset.fs==null)el.dataset.fs=el.style.fontSize;
    el.style.fontSize=el.dataset.fs;
    var fs=parseFloat(getComputedStyle(el).fontSize);
    var max=el.classList.contains('ct')?el.parentNode.clientHeight*(+el.dataset.max||.5):1e9;
    var up=el.classList.contains('ct')&&getComputedStyle(el).writingMode==='vertical-rl';
    function tooBig(){
      if(up)return el.scrollHeight>el.clientHeight||el.offsetWidth>el.parentNode.clientWidth*.68;
      return textWidth(el)>contentWidth(el)+.5||el.offsetHeight>max;
    }
    while(tooBig()&&fs>6){fs-=.5;el.style.fontSize=fs+'px';}
  });
}
/*
  Call after changing the library: the components redraw, then text is fitted and the view is kept in place.
*/
export function render(){
  document.documentElement.style.setProperty('--S',app.S);
  /* stay anchored to the floor when case heights change */
  var fromFloor=scroller.scrollHeight-scroller.clientHeight-scroller.scrollTop;
  flushSync();
  fitNow();
  $('empty').hidden=!!app.books.length;
  fitDetail();
  scroller.scrollTop=scroller.scrollHeight-scroller.clientHeight-fromFloor;
  var fit=fitWidth();
  scroller.classList.toggle('zoomed',!!fit&&app.S>fit);
  updateBays();
  /* keep the bottom shelves and floor in view when a case is taller than the window */
  if(!app.rendered&&state.cases.length){app.rendered=true;scroller.scrollTop=scroller.scrollHeight;}
}
export function bookEl(id){return Array.prototype.filter.call(document.querySelectorAll('.book:not(.ghost)'),function(e){return e.dataset.id===id;})[0]||null;}
/* On a phone held upright, the scale at which the widest bookcase fits across the screen; otherwise null. */
export function fitWidth(){
  if(!window.matchMedia(UPRIGHT).matches)return null;
  var widest=state.cases.reduce(function(a,c){return Math.max(a,c.width);},0)||600;
  return Math.min(1.1,Math.floor((document.documentElement.clientWidth-12)/(widest+2*SIDE)*100)/100);
}
export function autoZoom(){
  /* the 3D room measures the shelves at full size and moves a camera instead */
  app.S=app.room?1:flatZoom();
}
/* The scale the flat shelves open at. The 3D room draws its unshelved section at this scale too. */
export function flatZoom(){
  var fit=fitWidth();
  if(fit)return fit;
  /* a phone on its side is too short for a whole bookcase: keep books readable and let the wall scroll */
  if(window.matchMedia(SIDEWAYS).matches)return .5;
  /* what the window leaves for the wall: the top bar and hint line, room for a horizontal scrollbar, and the unshelved bar */
  var avail=window.innerHeight-document.querySelector('.bar').offsetHeight-document.querySelector('.hint').offsetHeight-16;
  var rows=state.cases.reduce(function(a,c){return Math.max(a,c.shelves.length);},3);
  var extra=state.cases.reduce(function(a,c){
    if(!takesOrnament(c.material))return a;
    var h={pediment:34,arch:34,crown:13,dentil:8,plinth:16};
    return Math.max(a,c.trim.reduce(function(x,t){return x+(h[t]||0);},0));
  },0);
  var total=TOP+PLATE+extra+rows*(SH+PLANK)+FLOOR;
  if(app.books.length)avail-=30;
  if(state.cart.length&&!app.cartClosed)total+=SH;
  /* round down, so the tallest bookcase always fits without scrolling */
  return Math.max(.6,Math.min(1.1,Math.floor(avail/total*100+1e-6)/100));
}
