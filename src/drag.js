import {flushSync} from 'svelte';

import {moveToShelf, unshelve} from './actions.js';
import {closeEditor} from './bookcases.js';
import {brushApply} from './brush.js';
import {closeDetail, openDetail} from './detail.js';
import {scroller, wall} from './dom.js';
import {hasRoomFor, locate, usedUnits} from './layout.js';
import {render} from './render.js';
import {clearSelection, sayCount, selectClick, selection} from './selection.js';
import {say} from './status.js';
import {app} from './store.svelte.js';
import {$} from './util.js';

/* ---------- drag to reshelve ---------- */
var raf=0;
/* The 3D room fills this in while it is showing: aim(x, y, ids) says which shelf and place is under the pointer and marks
   it, clear() takes the mark away, and scale() is how big the unshelved section is drawn. */
export var room={aim:null,clear:null,scale:null};
/* how far (in units) from a shelf a drop still counts as aimed at it */
var REACH=24;
function within(el,x,y){var r=el.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;}
export function shelfAt(x,y){
  var reach=REACH*app.S,sr=scroller.getBoundingClientRect();
  if(x<sr.left||x>sr.right||y<sr.top||y>sr.bottom)return null;
  var best=null,bd=1e9;
  Array.prototype.forEach.call(wall.querySelectorAll('.shelf'),function(sec){
    var r=sec.getBoundingClientRect();
    if(x<r.left-reach||x>r.right+reach)return;
    var d=y<r.top?r.top-y:(y>r.bottom?y-r.bottom:0);
    if(d<=reach&&d<bd){bd=d;best=sec;}
  });
  return best;
}
function otherBooks(row){return Array.prototype.filter.call(row.children,function(c){return c.classList.contains('book')&&!c.classList.contains('dragging');});}
/* The drag only describes what to show; the components draw it. */
function showAim(c,r,full){
  var a=app.aim;
  if(c===null){if(a)app.aim=null;}
  else if(!a||a.c!==c||a.r!==r||a.full!==full)app.aim={c:c,r:r,full:full};
}
function showGap(c,r,index){
  var g=app.gap;
  if(!g||g.c!==c||g.r!==r||g.index!==index)app.gap={el:app.drag.gap,c:c,r:r,index:index};
}
function hideGap(){app.gap=null;app.drag.gap.remove();}
function updateDrop(){
  var d=app.drag;
  if(!d||!d.started)return;
  app.unshelving=0;d.unshelve=false;
  if(app.room){aimRoom();flushSync();return;}
  var sec=shelfAt(d.x,d.y);
  if(!sec){d.valid=false;d.noRoom=false;showAim(null);aimUnshelved();flushSync();return;}
  var ci=+sec.dataset.c,ri=+sec.dataset.r,books=sec.querySelector('.books');
  if(!hasRoomFor(ci,ri,d.ids)){d.valid=false;d.noRoom=true;showAim(ci,ri,true);flushSync();return;}
  d.noRoom=false;
  var items=otherBooks(books);
  var px=d.x-books.getBoundingClientRect().left,pos=0,idx=0;
  for(var k=0;k<items.length;k++){var iw=items[k].offsetWidth;if(pos+iw/2<px)idx++;pos+=iw;}
  showAim(ci,ri,false);showGap(ci,ri,idx);
  d.valid=true;d.c=ci;d.r=ri;d.index=idx;
  flushSync();
}
/* The room's shelves are not where the page's are, so the room says which one is meant. */
function aimRoom(){
  var d=app.drag,to=room.aim(d.x,d.y,d.ids);
  /* over the room, a book taken off a shelf is shown by the room itself */
  d.ghost.style.visibility=d.fromRoom&&to.over?'hidden':'';
  if(!to.shelf){d.valid=false;d.noRoom=false;aimUnshelved();return;}
  hideGap();
  d.noRoom=to.shelf.full;d.valid=!to.shelf.full;d.c=to.shelf.c;d.r=to.shelf.r;d.index=to.shelf.index;
}
/* Away from every shelf: the books will be unshelved. Over the open panel they can be placed among the others. */
function aimUnshelved(){
  var d=app.drag,cb=$('cartbooks'),open=!cb.hidden&&within(cb,d.x,d.y);
  var inside=d.x>=0&&d.y>=0&&d.x<window.innerWidth&&d.y<window.innerHeight;
  d.unshelve=inside&&(open||d.ids.some(function(id){return !!locate(id);}));
  d.cartIndex=null;
  if(open){
    var idx=0;
    otherBooks(cb).forEach(function(c){var r=c.getBoundingClientRect();if(r.left+r.width/2<d.x)idx++;});
    showGap(null,null,idx);d.cartIndex=idx;
  }else hideGap();
  if(d.unshelve)app.unshelving=d.ids.length;
}
function startDrag(){
  var d=app.drag,rect=d.el.getBoundingClientRect();
  d.started=true;d.valid=false;closeEditor();
  /* in the room the unshelved section is scaled by itself, so its sizes on screen are not its sizes in the page */
  var z=app.room?room.scale():1,own=d.fromRoom?1:z;
  var w=rect.width/own,h=rect.height/own;
  d.offX=d.fromRoom?w*z/2:d.sx-rect.left;d.offY=d.fromRoom?h*z/2:d.sy-rect.top;
  if(!app.selected[d.id])clearSelection();
  d.ids=app.selected[d.id]?selection():[d.id];
  var total=usedUnits(d.ids)*app.S;
  var g=document.createElement('div');g.className='gap';g.style.width=total+'px';g.style.height=h+'px';
  var cb=$('cartbooks');if(!cb.hidden)app.cartHold=cb.offsetHeight;
  d.gap=g;if(!d.fromRoom)d.el.parentNode.insertBefore(g,d.el);
  var ghost=d.el.cloneNode(true);ghost.classList.remove('pulled');ghost.classList.add('ghost');ghost.style.width=w+'px';ghost.style.height=h+'px';
  if(z!==1){ghost.style.scale=z;ghost.style.transformOrigin='0 0';}
  document.body.appendChild(ghost);d.ghost=ghost;
  document.body.classList.add('drag');if(!d.touch)document.body.classList.add('drag-mouse');
  if(d.ids.length>1){var tag=document.createElement('div');tag.className='badge';tag.textContent=d.ids.length;ghost.appendChild(tag);}
  ghost.classList.remove('selected');
  /* the room's shelves stay as they are during a drag: it moves or hides the books it draws itself */
  d.ids.forEach(function(id){if(!app.room||!locate(id))app.dragging[id]=true;});
  if(app.pulled)closeDetail();
  flushSync();
  moveGhost();tick();
}
/* The room picked a book up: it is dragged from here on, as one from the page would be. */
export function liftFromRoom(id,el,x,y,touch){
  app.drag={id:id,el:el,sx:x,sy:y,x:x,y:y,started:false,touch:touch,ready:true,timer:0,fromRoom:true};
  startDrag();
}
/* translate, not left and top: the held book then moves without the page being laid out again */
function moveGhost(){var d=app.drag;d.ghost.style.translate=(d.x-d.offX)+'px '+(d.y-d.offY)+'px';}
function tick(){
  if(!app.drag||!app.drag.started)return;
  var sr=scroller.getBoundingClientRect(),edge=Math.min(70,sr.width*.08),v=0;
  if(app.drag.x<sr.left+edge)v=-Math.ceil((sr.left+edge-app.drag.x)/6);
  else if(app.drag.x>sr.right-edge)v=Math.ceil((app.drag.x-(sr.right-edge))/6);
  var cb=$('cartbooks');
  if(!cb.hidden&&within(cb,app.drag.x,app.drag.y)){
    var cr=cb.getBoundingClientRect();
    if(app.drag.x<cr.left+edge)cb.scrollLeft-=Math.ceil((cr.left+edge-app.drag.x)/6);
    else if(app.drag.x>cr.right-edge)cb.scrollLeft+=Math.ceil((app.drag.x-(cr.right-edge))/6);
  }else if(v&&!app.room)scroller.scrollLeft+=v;
  if(!app.room&&app.drag.y>sr.top&&app.drag.y<sr.top+40)scroller.scrollTop-=8;
  else if(!app.room&&app.drag.y<sr.bottom&&app.drag.y>sr.bottom-40)scroller.scrollTop+=8;
  updateDrop();
  raf=requestAnimationFrame(tick);
}
export function endDrag(commit){
  var d=app.drag;cancelAnimationFrame(raf);
  document.body.classList.remove('drag','drag-mouse');
  if(d.started){hideGap();if(room.clear)room.clear();}
  app.drag=null;
  if(d.timer)clearTimeout(d.timer);
  if(d.started){
    if(d.ghost)d.ghost.remove();
    d.ids.forEach(function(id){delete app.dragging[id];});app.aim=null;app.unshelving=0;app.cartHold=0;
    var gone=0;
    if(commit&&d.unshelve){
      gone=unshelve(d.ids,d.cartIndex);
      if(gone&&d.cartIndex===null)$('cartbooks').scrollLeft=0;
    }else if(commit&&d.valid){
      moveToShelf(d.ids,d.c,d.r,d.index);
    }
    render();
    if(gone&&d.cartIndex===null)$('cartbooks').scrollLeft=0;
    if(commit&&!d.valid&&d.noRoom)say(d.ids.length>1?'Those '+d.ids.length+' books do not fit on that shelf.':'That book does not fit on that shelf.');
    else if(gone)say((gone>1?gone+' books':'Book')+' unshelved. Undo brings '+(gone>1?'them':'it')+' back.');
    else if(d.ids.length>1)sayCount();
  }
}
function press(e){
  var bk=e.target.closest&&e.target.closest('.book');
  if(!bk||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;
  if(e.shiftKey)e.preventDefault();
  app.drag={id:bk.dataset.id,el:bk,range:e.shiftKey,toggle:e.ctrlKey||e.metaKey,sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,started:false,touch:e.pointerType==='touch',ready:e.pointerType!=='touch',timer:0};
  if(app.drag.touch){app.drag.timer=setTimeout(function(){if(app.drag&&!app.drag.started){app.drag.ready=true;startDrag();}},320);}
}

export function setupDrag(){
  wall.addEventListener('pointerdown',press);
  $('cartbooks').addEventListener('pointerdown',press);
  /* a stray text selection must not turn a book drag into the browser's own drag, which cancels it */
  window.addEventListener('dragstart',function(e){if(app.drag)e.preventDefault();});
  window.addEventListener('pointermove',function(e){
    if(!app.drag)return;
    app.drag.x=e.clientX;app.drag.y=e.clientY;
    if(!app.drag.started){
      var dist=Math.hypot(app.drag.x-app.drag.sx,app.drag.y-app.drag.sy);
      if(app.drag.touch&&!app.drag.ready){if(dist>8){clearTimeout(app.drag.timer);app.drag=null;}return;}
      if(dist>5)startDrag();
      return;
    }
    moveGhost();
  });
  window.addEventListener('pointerup',function(e){
    if(!app.drag)return;
    if(!app.drag.started){
      var d=app.drag;clearTimeout(d.timer);app.drag=null;
      /* with the style brush on, a plain tap gives the style; Shift or Ctrl/Cmd still select */
      if(d.range||d.toggle)selectClick(d.id,d.range,d.toggle);
      else if(app.brush)brushApply(d.id);
      else{clearSelection();app.anchor=d.id;openDetail(d.id);}
      return;
    }
    app.drag.x=e.clientX;app.drag.y=e.clientY;updateDrop();endDrag(true);
  });
  window.addEventListener('pointercancel',function(){if(app.drag)endDrag(false);});
  window.addEventListener('touchmove',function(e){if(app.drag&&app.drag.started)e.preventDefault();},{passive:false});
}
