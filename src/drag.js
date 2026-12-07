import {closeEditor} from './bookcases.js';
import {CART_PREF} from './constants.js';
import {closeDetail, openDetail} from './detail.js';
import {scroller, wall} from './dom.js';
import {hasRoomFor, locate, save, say, snapshot, takeOut, usedUnits} from './layout.js';
import {cartLabel, render} from './render.js';
import {clearSelection, markSelected, sayCount, selectClick, selection} from './selection.js';
import {app, state} from './state.js';
import {$} from './util.js';

/* ---------- drag to reshelve ---------- */
var raf=0;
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
function updateDrop(){
  if(!app.drag||!app.drag.started)return;
  var sec=shelfAt(app.drag.x,app.drag.y);
  Array.prototype.forEach.call(wall.querySelectorAll('.shelf'),function(s){s.classList.remove('target','full');});
  $('cart').classList.remove('target');app.drag.unshelve=false;
  if(!sec){app.drag.valid=false;app.drag.noRoom=false;aimUnshelved();return;}
  cartLabel();
  var ci=+sec.dataset.c,ri=+sec.dataset.r,books=sec.querySelector('.books');
  if(!hasRoomFor(ci,ri,app.drag.ids)){app.drag.valid=false;app.drag.noRoom=true;sec.classList.add('full');return;}
  app.drag.noRoom=false;
  var items=Array.prototype.filter.call(books.children,function(c){return c.classList.contains('book')&&!c.classList.contains('dragging');});
  var px=app.drag.x-books.getBoundingClientRect().left,pos=0,idx=0;
  for(var k=0;k<items.length;k++){var iw=items[k].offsetWidth;if(pos+iw/2<px)idx++;pos+=iw;}
  books.insertBefore(app.drag.gap,items[idx]||null);
  sec.classList.add('target');
  app.drag.valid=true;app.drag.c=ci;app.drag.r=ri;app.drag.index=idx;
}
/* Away from every shelf: the books will be unshelved. Over the open panel they can be placed among the others. */
function aimUnshelved(){
  var d=app.drag,cb=$('cartbooks'),open=!cb.hidden&&within(cb,d.x,d.y);
  var inside=d.x>=0&&d.y>=0&&d.x<window.innerWidth&&d.y<window.innerHeight;
  d.unshelve=inside&&(open||d.ids.some(function(id){return !!locate(id);}));
  d.cartIndex=null;
  if(open){
    var items=Array.prototype.filter.call(cb.children,function(c){return c.classList.contains('book')&&!c.classList.contains('dragging');});
    var idx=0;
    items.forEach(function(c){var r=c.getBoundingClientRect();if(r.left+r.width/2<d.x)idx++;});
    cb.insertBefore(d.gap,items[idx]||null);d.cartIndex=idx;
  }else if(d.gap.parentNode)d.gap.parentNode.removeChild(d.gap);
  if(d.unshelve){$('cart').classList.add('target');$('cartlbl').textContent='Release to unshelve '+(d.ids.length>1?d.ids.length+' books':'this book');}
  else cartLabel();
}
/* Over the open panel the books go where the gap is; anywhere else away from the shelves, to the front. */
function unshelve(d){
  var moving=d.cartIndex===null?d.ids.filter(function(id){return !!locate(id);}):d.ids;
  var before=JSON.stringify(state.cart),shelved=moving.some(function(id){return !!locate(id);});
  var next=state.cart.filter(function(id){return moving.indexOf(id)<0;});
  Array.prototype.splice.apply(next,[d.cartIndex||0,0].concat(moving));
  if(!shelved&&JSON.stringify(next)===before)return 0;
  snapshot();
  moving.forEach(takeOut);
  state.cart=next;
  save();
  return shelved?moving.length:0;
}
function startDrag(){
  var d=app.drag,rect=d.el.getBoundingClientRect();
  d.started=true;d.valid=false;closeEditor();
  d.offX=d.sx-rect.left;d.offY=d.sy-rect.top;
  if(!app.selected[d.id])clearSelection();
  d.ids=app.selected[d.id]?selection():[d.id];
  var total=usedUnits(d.ids)*app.S;
  var g=document.createElement('div');g.className='gap';g.style.width=total+'px';g.style.height=rect.height+'px';
  var cb=$('cartbooks');if(!cb.hidden)cb.style.minHeight=cb.offsetHeight+'px';
  d.gap=g;d.el.parentNode.insertBefore(g,d.el);
  var ghost=d.el.cloneNode(true);ghost.classList.remove('pulled');ghost.classList.add('ghost');ghost.style.width=rect.width+'px';ghost.style.height=rect.height+'px';
  document.body.appendChild(ghost);d.ghost=ghost;
  if(d.ids.length>1){var tag=document.createElement('div');tag.className='badge';tag.textContent=d.ids.length;ghost.appendChild(tag);}
  ghost.classList.remove('selected');
  Array.prototype.forEach.call(document.querySelectorAll('.book:not(.ghost)'),function(el){if(d.ids.indexOf(el.dataset.id)>-1)el.classList.add('dragging');});
  if(app.pulled)closeDetail();
  moveGhost();tick();
}
function moveGhost(){var d=app.drag;d.ghost.style.left=(d.x-d.offX)+'px';d.ghost.style.top=(d.y-d.offY)+'px';}
function tick(){
  if(!app.drag||!app.drag.started)return;
  var sr=scroller.getBoundingClientRect(),edge=70,v=0;
  if(app.drag.x<sr.left+edge)v=-Math.ceil((sr.left+edge-app.drag.x)/6);
  else if(app.drag.x>sr.right-edge)v=Math.ceil((app.drag.x-(sr.right-edge))/6);
  var cb=$('cartbooks');
  if(!cb.hidden&&within(cb,app.drag.x,app.drag.y)){
    var cr=cb.getBoundingClientRect();
    if(app.drag.x<cr.left+edge)cb.scrollLeft-=Math.ceil((cr.left+edge-app.drag.x)/6);
    else if(app.drag.x>cr.right-edge)cb.scrollLeft+=Math.ceil((app.drag.x-(cr.right-edge))/6);
  }else if(v)scroller.scrollLeft+=v;
  if(app.drag.y>sr.top&&app.drag.y<sr.top+40)scroller.scrollTop-=8;
  else if(app.drag.y<sr.bottom&&app.drag.y>sr.bottom-40)scroller.scrollTop+=8;
  updateDrop();
  raf=requestAnimationFrame(tick);
}
export function endDrag(commit){
  var d=app.drag;app.drag=null;cancelAnimationFrame(raf);
  if(d.timer)clearTimeout(d.timer);
  if(d.started){
    if(d.ghost)d.ghost.remove();
    var gone=0;
    if(commit&&d.unshelve){
      gone=unshelve(d);
      if(gone&&d.cartIndex===null)$('cartbooks').scrollLeft=0;
    }else if(commit&&d.valid){
      snapshot();
      d.ids.forEach(takeOut);
      Array.prototype.splice.apply(state.cases[d.c].shelves[d.r],[d.index,0].concat(d.ids));
      save();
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
  if(!bk||(e.pointerType==='mouse'&&e.button!==0))return;
  if(e.shiftKey)e.preventDefault();
  app.drag={id:bk.dataset.id,el:bk,range:e.shiftKey,toggle:e.ctrlKey||e.metaKey,sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,started:false,touch:e.pointerType==='touch',ready:e.pointerType!=='touch',timer:0};
  if(app.drag.touch){app.drag.timer=setTimeout(function(){if(app.drag&&!app.drag.started){app.drag.ready=true;startDrag();}},320);}
}

export function setupDrag(){
  wall.addEventListener('pointerdown',press);
  $('cartbooks').addEventListener('pointerdown',press);
  /* a stray text selection must not turn a book drag into the browser's own drag, which cancels it */
  window.addEventListener('dragstart',function(e){if(app.drag)e.preventDefault();});
  $('cartbar').onclick=function(){
    app.cartClosed=!app.cartClosed;
    try{localStorage.setItem(CART_PREF,app.cartClosed?'1':'0');}catch(e){}
    /* don't leave hidden books selected, where a drag would carry them along unseen */
    if(app.cartClosed){state.cart.forEach(function(id){delete app.selected[id];});markSelected();sayCount();}
    render();
  };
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
      if(d.range||d.toggle)selectClick(d.id,d.range,d.toggle);
      else{clearSelection();app.anchor=d.id;openDetail(d.id);}
      return;
    }
    app.drag.x=e.clientX;app.drag.y=e.clientY;updateDrop();endDrag(true);
  });
  window.addEventListener('pointercancel',function(){if(app.drag)endDrag(false);});
  window.addEventListener('touchmove',function(e){if(app.drag&&app.drag.started)e.preventDefault();},{passive:false});
}
