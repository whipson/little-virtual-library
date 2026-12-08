/* Two fingers on the wall resize the shelves only. The page itself does not zoom on touch screens
   (see styles.css), so the panels and the top bar keep their size. */
import {endDrag} from './drag.js';
import {scroller} from './dom.js';
import {endPlacardDrag} from './placards.js';
import {app} from './store.svelte.js';
import {zoomAt, zoomLimits} from './walk.js';

var pinch=null;
function apart(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);}

function start(e){
  if(e.touches.length!==2||pinch)return;
  /* a book already being carried stays with the first finger */
  if((app.drag&&app.drag.started)||(app.plDrag&&app.plDrag.started))return;
  /* otherwise neither finger is a tap or the start of a drag */
  if(app.drag)endDrag(false);
  if(app.plDrag)endPlacardDrag(false);
  var t=e.touches,inner=scroller.firstElementChild,r=inner.getBoundingClientRect();
  var x=(t[0].clientX+t[1].clientX)/2,y=(t[0].clientY+t[1].clientY)/2;
  pinch={x:x,y:y,from:apart(t)||1,to:app.S,inner:inner};
  inner.style.transformOrigin=(x-r.left)+'px '+(y-r.top)+'px';
}
/* While the fingers move, the picture is only stretched; the shelves are redrawn once, at the end. */
function move(e){
  if(!pinch||e.touches.length<2)return;
  e.preventDefault();
  pinch.to=zoomLimits(app.S*apart(e.touches)/pinch.from);
  pinch.inner.style.transform='scale('+(pinch.to/app.S)+')';
}
function end(e){
  if(!pinch||e.touches.length>=2)return;
  var p=pinch;pinch=null;
  p.inner.style.transform=p.inner.style.transformOrigin='';
  zoomAt(p.to,p.x,p.y);
}

export function setupPinch(){
  scroller.addEventListener('touchstart',start,{passive:true});
  scroller.addEventListener('touchmove',move,{passive:false});
  scroller.addEventListener('touchend',end);
  scroller.addEventListener('touchcancel',end);
  /* Safari's own pinch events: refused everywhere, so the page never zooms */
  ['gesturestart','gesturechange'].forEach(function(t){document.addEventListener(t,function(e){e.preventDefault();},{passive:false});});
}
