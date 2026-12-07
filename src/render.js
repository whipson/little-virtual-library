import {CART_PREF, FLOOR, PLANK, PLATE, SH, SIDE, TOP} from './constants.js';
import {detail, scroller, wall} from './dom.js';
import {caseName} from './layout.js';
import {MATERIALS, surface, takesOrnament} from './materials.js';
import {slotEl} from './placards.js';
import {markSelected} from './selection.js';
import {buildSpine} from './spine.js';
import {app, state} from './state.js';
import {$} from './util.js';
import {buildBayButtons, updateBays} from './walk.js';

/* ---------- rendering ---------- */
/* Measure after layout and shrink any text that overflows its box (font widths are only estimates). */
export function fitText(){
  var todo=[];
  Array.prototype.forEach.call(document.querySelectorAll('.book span'),function(sp){
    var box=sp.parentNode,k=Math.min(1,(box.clientHeight-1)/sp.offsetHeight,(box.clientWidth-1)/sp.offsetWidth);
    if(box.children.length>1)k=Math.min(1,(box.clientWidth-1)/sp.offsetWidth,(box.clientHeight-1)/(sp.offsetHeight*box.children.length));
    if(k<1)todo.push([box.children.length>1?box:sp,k]);
  });
  var min=new Map();todo.forEach(function(t){min.set(t[0],Math.min(t[1],min.has(t[0])?min.get(t[0]):1));});
  min.forEach(function(k,el){el.style.fontSize=(parseFloat(el.style.fontSize)*k*.98)+'px';});
}
/* Titles in the book details never break inside a word: shrink until the longest word fits. */
export function fitDetail(){
  if(detail.hidden)return;
  Array.prototype.forEach.call(detail.querySelectorAll('.cover .ct,.info h2'),function(el){
    if(el.dataset.fs==null)el.dataset.fs=el.style.fontSize;
    el.style.fontSize=el.dataset.fs;
    var fs=parseFloat(getComputedStyle(el).fontSize);
    var max=el.classList.contains('ct')?el.parentNode.clientHeight*.5:1e9;
    var up=el.classList.contains('ct')&&getComputedStyle(el).writingMode==='vertical-rl';
    function tooBig(){
      if(up)return el.scrollHeight>el.clientHeight||el.offsetWidth>el.parentNode.clientWidth*.68;
      return el.scrollWidth>el.clientWidth||el.offsetHeight>max;
    }
    while(tooBig()&&fs>6){fs-=.5;el.style.fontSize=fs+'px';}
  });
}
/* whether the unshelved panel is folded away: a view preference, not part of the layout */
try{app.cartClosed=localStorage.getItem(CART_PREF)==='1';}catch(e){}
export function cartLabel(){
  var n=state.cart.length;
  $('cartlbl').textContent='Unshelved · '+n+(n===1?' book':' books')+(app.cartClosed||!n?'':'. Drag onto a shelf.');
}
function showCart(){
  $('cart').hidden=!app.books.length;
  $('cartbar').setAttribute('aria-expanded',String(!app.cartClosed));
  $('cartbooks').hidden=app.cartClosed||!state.cart.length;
  $('cart').classList.toggle('closed',$('cartbooks').hidden);
  $('cartbar').title=app.cartClosed?'Show unshelved books':'Hide unshelved books';
  cartLabel();
}
export function render(){
  document.documentElement.style.setProperty('--S',app.S);
  /* stay anchored to the floor when case heights change */
  var fromFloor=scroller.scrollHeight-scroller.clientHeight-scroller.scrollTop;
  /* keep a half-typed placard across redraws (fonts arriving, window resizing) */
  if(app.plEdit){var typing=wall.querySelector('.slot input');if(typing)app.plEdit.value=typing.value;}
  app.redrawing=true;wall.textContent='';app.redrawing=false;
  state.cases.forEach(function(c,ci){
    var look_=surface(c),m=MATERIALS[c.material],box=document.createElement('section');
    var trim={};if(takesOrnament(c.material))c.trim.forEach(function(t){trim[t]=1;});
    box.className='case '+m.kind+(trim.beadboard?' beadboard':'');box.dataset.c=ci;box.setAttribute('aria-label',caseName(ci));
    box.style.cssText='width:'+((c.width+2*SIDE)*app.S)+'px;--frame:'+look_.frame+';--plank:'+look_.plank+';--back:'+look_.back;
    box.style.setProperty('--grain-h',look_.h);box.style.setProperty('--grain-v',look_.v);
    function part(cls,parent){var d=document.createElement('div');d.className=cls;d.setAttribute('aria-hidden','true');(parent||box).appendChild(d);return d;}
    if(trim.pediment)part('pediment');
    if(trim.arch)part('pediment arch');
    if(trim.crown)part('crown');
    var top=document.createElement('div');top.className='plate-row';
    var plate=document.createElement('button');plate.className='plate';plate.dataset.c=ci;
    plate.textContent=caseName(ci)+(c.locked?' 🔒':'');
    plate.title='Style this bookcase';
    top.appendChild(plate);box.appendChild(top);
    if(trim.dentil)part('dentil');
    var body=part('body');body.removeAttribute('aria-hidden');
    ['l','r'].forEach(function(side){
      part('side '+side+(trim.pilasters?' fluted':''),body);
      if(trim.corbels)part('corbel '+side,body);
    });
    c.shelves.forEach(function(ids,r){
      var sec=document.createElement('div');sec.className='shelf';sec.dataset.c=ci;sec.dataset.r=r;
      var bk=document.createElement('div');bk.className='books';
      ids.forEach(function(id){bk.appendChild(buildSpine(app.byId[id]));});
      var pl=document.createElement('div');pl.className='plank';
      sec.appendChild(bk);sec.appendChild(pl);
      for(var s=0;s<3;s++)sec.appendChild(slotEl(ci,r,s));
      body.appendChild(sec);
    });
    if(trim.plinth)part('plinth');
    wall.appendChild(box);
  });
  var cb=$('cartbooks'),cartAt=cb.scrollLeft;cb.textContent='';cb.style.minHeight='';
  state.cart.forEach(function(id){cb.appendChild(buildSpine(app.byId[id]));});
  $('cart').classList.remove('target');
  showCart();
  cb.scrollLeft=cartAt;
  $('empty').hidden=!!app.books.length;
  buildBayButtons();
  $('addcase').disabled=!app.books.length;
  $('backup').disabled=!app.books.length;
  fitText();
  fitDetail();
  if(app.pulled){var el=bookEl(app.pulled);if(el)el.classList.add('pulled');}
  markSelected();
  var field=wall.querySelector('.slot input');if(field)field.focus({preventScroll:true});
  $('count').textContent=app.books.length?app.books.length+' books':'';
  scroller.scrollTop=scroller.scrollHeight-scroller.clientHeight-fromFloor;
  updateBays();
  /* keep the bottom shelves and floor in view when a case is taller than the window */
  if(!app.rendered&&state.cases.length){app.rendered=true;scroller.scrollTop=scroller.scrollHeight;}
}
export function bookEl(id){return Array.prototype.filter.call(document.querySelectorAll('.book:not(.ghost)'),function(e){return e.dataset.id===id;})[0]||null;}
export function autoZoom(){
  var avail=window.innerHeight-document.querySelector('.bar').offsetHeight-92-7-document.querySelector('.hint').offsetHeight-6;
  var rows=state.cases.reduce(function(a,c){return Math.max(a,c.shelves.length);},3);
  var extra=state.cases.reduce(function(a,c){
    if(!takesOrnament(c.material))return a;
    var h={pediment:34,arch:34,crown:13,dentil:8,plinth:16};
    return Math.max(a,c.trim.reduce(function(x,t){return x+(h[t]||0);},0));
  },0);
  var total=TOP+PLATE+extra+rows*(SH+PLANK)+FLOOR;
  if(app.books.length)avail-=30;
  if(state.cart.length&&!app.cartClosed)total+=SH;
  app.S=Math.max(.6,Math.min(1.1,Math.round(avail/total*20)/20));
}
