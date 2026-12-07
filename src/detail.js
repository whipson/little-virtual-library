import {removeAdded} from './adding.js';
import {closeEditor} from './bookcases.js';
import {stars, year} from './books.js';
import {MAX_H, MIN_H, TICK_H} from './constants.js';
import {coverHTML} from './cover.js';
import {ALLFONTS, BOLD, FONTS, PALETTES, PARTS, fontName, shuffled} from './designs.js';
import {detail} from './dom.js';
import {caseName, hasRoom, locate, save, snapshot, takeOut} from './layout.js';
import {look, partValue} from './look.js';
import {bookEl, fitDetail, fitText, render} from './render.js';
import {markSelected} from './selection.js';
import {buildSpine, formatOf, heightOf} from './spine.js';
import {app, state} from './state.js';
import {esc} from './util.js';

/* the slider stops only on ticks, so two books set to the same tick match exactly */
function toTick(v){return Math.max(MIN_H,Math.min(MAX_H,MIN_H+Math.round((v-MIN_H)/TICK_H)*TICK_H));}
function ticks(){var s='';for(var v=MIN_H;v<=MAX_H;v+=TICK_H)s+='<i></i>';return '<div class="ticks" aria-hidden="true">'+s+'</div>';}
/* ---------- detail panel ---------- */
var designOpen=false, swatchesOpen=false, fontsOpen=false;
function designHTML(b){
  var L=look(b);
  function shuffle(part,label){return '<button data-shuffle="'+part+'" title="Shuffle '+label+'" aria-label="Shuffle '+label+'">⟳</button>';}
  function row(part,label){
    var cur=partValue(L,part),groups=[],by={};
    PARTS[part].list.forEach(function(o){
      var g=o[2]||'';if(!by[g]){by[g]='';groups.push(g);}
      by[g]+='<option value="'+o[0]+'"'+(o[0]===cur?' selected':'')+'>'+o[1]+'</option>';
    });
    if(part==='coverType')groups=[''],by={'':PARTS[part].list.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===cur?' selected':'')+'>'+o[1]+'</option>';}).join('')};
    return '<label for="d-'+part+'">'+PARTS[part].name+'</label><select id="d-'+part+'" data-part="'+part+'">'+
      groups.map(function(g){return g?'<optgroup label="'+g+'">'+by[g]+'</optgroup>':by[g];}).join('')+'</select>'+shuffle(part,label);
  }
  function chip(p){return 'background:linear-gradient(90deg,'+p.bg+' 0 50%,'+p.fg+' 50% 72%,'+p.ac+' 72%)';}
  function face(f){return 'font-family:&quot;'+fontName(f)+'&quot;;font-weight:'+f.w;}
  var cur=fontName(L.font);
  var fontList=!fontsOpen?'':'<div class="fontlist" role="group" aria-label="Fonts">'+ALLFONTS.map(function(f,i){
    var head=i===0?'Classic':i===FONTS.length?'Contemporary':'';
    return (head?'<h4>'+head+'</h4>':'')+'<button data-font="'+fontName(f)+'" aria-pressed="'+(fontName(f)===cur)+'" style="'+face(f)+'">'+fontName(f)+'</button>';
  }).join('')+'</div>';
  return '<details class="design"'+(designOpen?' open':'')+'><summary>Design</summary><div class="parts">'+
    '<label for="d-font">Font</label><button id="d-font" data-act="fonts" class="face" aria-expanded="'+fontsOpen+'" style="'+face(L.font)+'">'+cur+'</button>'+shuffle('font','font')+fontList+
    '<label>Palette</label><button data-act="swatches" class="pal" aria-expanded="'+swatchesOpen+'"><i style="'+chip(L)+'"></i>'+L.pal+'</button>'+shuffle('pal','palette')+
    (swatchesOpen?'<div class="chips">'+BOLD.concat(PALETTES.filter(function(p){return BOLD.indexOf(p)<0;})).map(function(p){
      return '<button data-pal="'+p.key+'" title="'+p.key+'" aria-label="'+p.key+'" aria-pressed="'+(p.key===L.pal)+'" style="'+chip(p)+'"></button>';
    }).join('')+'</div>':'')+
    '<h3>Spine</h3>'+row('spineType','spine typesetting')+row('spineMotif','spine motif')+
    '<h3>Cover</h3>'+row('coverType','cover typesetting')+row('coverMotif','cover motif')+
    '</div></details>';
}
function choose(part,value){
  (state.designs[app.pulled]=state.designs[app.pulled]||{})[part]=value;
}
/* Redraw after a design change without losing the panel's scroll position or focus. */
function redesigned(selector){
  var top=detail.scrollTop,old=detail.querySelector('.fontlist'),at=old?old.scrollTop:null;
  save();render();fillDetail();detail.scrollTop=top;
  var list=detail.querySelector('.fontlist');
  if(list){
    if(at!==null)list.scrollTop=at;
    else{var on=list.querySelector('[aria-pressed="true"]');if(on)list.scrollTop=on.offsetTop-list.clientHeight/2;}
  }
  var el=selector&&detail.querySelector(selector);if(el)el.focus({preventScroll:true});
}
export function openDetail(id){
  closeEditor();
  if(app.pulled){var o=bookEl(app.pulled);if(o)o.classList.remove('pulled');}
  app.pulled=id;app.lastStatus='';var el=bookEl(id);if(el)el.classList.add('pulled');
  detail.hidden=false;fillDetail();
}
export function closeDetail(){
  if(app.pulled){var o=bookEl(app.pulled);if(o)o.classList.remove('pulled');}
  app.pulled=null;detail.hidden=true;detail.innerHTML='';
}
export function fillDetail(){
  var b=app.byId[app.pulled];if(!b)return;
  var at=locate(b.id),on=!!at,rows=on?state.cases[at.c].shelves:null,n=on?rows[at.r].length:0;
  detail.innerHTML=
   '<button class="x" data-act="close" aria-label="Put the book back">✕</button>'+
   '<div class="cover-wrap">'+coverHTML(b)+'<div class="info"><h2>'+esc(b.title)+'</h2><p class="au">'+esc(b.author)+'</p>'+
   stars(b.rating)+'</div></div>'+
   '<dl><dt>Pages</dt><dd>'+(b.pages||'Unknown')+'</dd><dt>Published</dt><dd>'+year(b.pub)+'</dd>'+
   '<dt>Read</dt><dd>'+esc(b.read||'Unknown')+'</dd><dt>Shelved</dt><dd>'+(on?esc(caseName(at.c))+', shelf '+(at.r+1)+', position '+(at.p+1)+' of '+n:'Unshelved')+'</dd></dl>'+
   '<div class="format" role="group" aria-label="Format"><span>Format</span>'+[['hard','Hardcover'],['soft','Softcover']].map(function(f){
     return '<button data-act="'+f[0]+'" aria-pressed="'+(formatOf(b)===f[0])+'">'+f[1]+'</button>';
   }).join('')+'</div>'+
   '<div class="height"><label for="bookh">Height</label><div class="scale"><input type="range" id="bookh" min="'+MIN_H+'" max="'+MAX_H+'" step="0.5" value="'+heightOf(b)+'">'+ticks()+'</div>'+
   '<button data-act="autoh"'+(state.heights[b.id]?'':' disabled')+'>Reset</button></div>'+
   designHTML(b)+
   '<div class="acts">'+(on?
   '<button data-act="left"'+(at.p===0?' disabled':'')+'>← Left</button><button data-act="right"'+(at.p===n-1?' disabled':'')+'>Right →</button>'+
   '<button data-act="up"'+(at.r===0?' disabled':'')+'>Shelf ↑</button><button data-act="down"'+(at.r===rows.length-1?' disabled':'')+'>Shelf ↓</button>':
   '<button data-act="place">Put on a shelf</button>')+
   '<button data-act="dealt"'+(state.designs[b.id]?'':' disabled')+'>Undo design choices</button>'+
   (b.added?'<button data-act="delete">Remove book</button>':'')+'</div><p class="status" aria-live="polite">'+esc(app.lastStatus)+'</p>';
  fitDetail();
}

export function setupDetail(){
  detail.addEventListener('toggle',function(e){if(e.target.classList.contains('design'))designOpen=e.target.open;},true);
  detail.addEventListener('change',function(e){
    var part=e.target.dataset.part;if(!part||!app.pulled)return;
    choose(part,e.target.value);redesigned('#d-'+part);
  });
  detail.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('button');if(!t||!app.pulled)return;
    var part=t.dataset.shuffle,pal=t.dataset.pal,font=t.dataset.font;
    if(part){choose(part,shuffled(part,partValue(look(app.byId[app.pulled]),part)));redesigned('[data-shuffle="'+part+'"]');}
    else if(pal){choose('pal',pal);redesigned('[data-pal="'+pal+'"]');}
    else if(font){choose('font',font);redesigned('[data-font="'+font+'"]');}
    else if(t.dataset.act==='fonts'){fontsOpen=!fontsOpen;redesigned('#d-font');}
    else if(t.dataset.act==='swatches'){swatchesOpen=!swatchesOpen;redesigned('[data-act="swatches"]');}
  });
  detail.addEventListener('click',function(e){
    var act=e.target.getAttribute&&e.target.getAttribute('data-act');if(!act||act==='swatches'||act==='fonts')return;
    var id=app.pulled,at=locate(id);
    app.lastStatus='';
    if(act==='close'){closeDetail();return;}
    /* removing cannot be undone, so it takes a second click */
    if(act==='delete'){
      if(e.target.dataset.sure)removeAdded(id);
      else{e.target.dataset.sure='1';e.target.textContent='Click again to remove';}
      return;
    }
    if(act==='left'||act==='right'){
      var a=state.cases[at.c].shelves[at.r],j=at.p+(act==='left'?-1:1);
      if(j>=0&&j<a.length){snapshot();var t=a[at.p];a[at.p]=a[j];a[j]=t;}
    }else if(act==='up'||act==='down'){
      var ts=at.r+(act==='up'?-1:1);
      if(ts>=0&&ts<state.cases[at.c].shelves.length){
        if(!hasRoom(at.c,ts,id)){app.lastStatus='Shelf '+(ts+1)+' has no room for this book.';}
        else{snapshot();takeOut(id);state.cases[at.c].shelves[ts].push(id);}
      }
    }else if(act==='place'){
      var spot=null;
      state.cases.some(function(c,ci){return c.shelves.some(function(r,ri){if(hasRoom(ci,ri,id)){spot={c:ci,r:ri};return true;}return false;});});
      if(!spot)app.lastStatus='No shelf has room. Add a bookcase.';
      else{snapshot();takeOut(id);state.cases[spot.c].shelves[spot.r].push(id);}
    }else if(act==='hard'||act==='soft'){
      state.formats[id]=act;
    }else if(act==='autoh'){
      delete state.heights[id];
    }else if(act==='dealt'){
      delete state.designs[id];
    }
    save();render();fillDetail();
    var el=bookEl(id);if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});
  });
  /* Resize the spine live while the slider moves; only that book is rebuilt, so the slider keeps focus. */
  detail.addEventListener('input',function(e){
    if(e.target.id!=='bookh'||!app.pulled)return;
    e.target.value=toTick(+e.target.value);
    state.heights[app.pulled]=+e.target.value;
    var old=bookEl(app.pulled);
    if(old){var el=buildSpine(app.byId[app.pulled]);el.classList.add('pulled');old.parentNode.replaceChild(el,old);fitText();markSelected();}
    detail.querySelector('[data-act="autoh"]').disabled=false;
  });
  detail.addEventListener('change',function(e){if(e.target.id==='bookh')save();});
  /* arrow keys step from tick to tick, including from a generated height that sits between two */
  detail.addEventListener('keydown',function(e){
    var dir={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
    if(e.target.id!=='bookh'||!dir)return;
    e.preventDefault();
    var at=(+e.target.value-MIN_H)/TICK_H,next=dir>0?Math.floor(at)+1:Math.ceil(at)-1;
    e.target.value=toTick(MIN_H+next*TICK_H);
    e.target.dispatchEvent(new Event('input',{bubbles:true}));save();
  });
}
