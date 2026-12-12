/*
  The style brush: copy one book's look, then give it to other books by tapping them.
  What is copied is the look as it is drawn now, written onto each book as explicit choices, so a book
  that was only ever dealt its design copies just as well as one you have styled.
  The copied style lives in app.brush, in memory; nothing here is saved.
*/
import {applyStyle} from './actions.js';
import {closeEditor} from './bookcases.js';
import {closeDetail} from './detail.js';
import {look, partValues} from './look.js';
import {render} from './render.js';
import {selection} from './selection.js';
import {formatOf, gapOf, heightOf, sizeOf, textureOf} from './spine.js';
import {say} from './status.js';
import {app} from './store.svelte.js';

/* what can be copied: [key, name]. Height is off at first: it is closer to a book's shape than its style */
export const BRUSH_PARTS=[['font','Font'],['pal','Palette'],['spine','Spine'],['cover','Cover'],['format','Format'],['texture','Texture'],['size','Text size'],['gap','Spacing'],['height','Height']];
/* the design choices each group carries */
const GROUPS={font:['font'],pal:['pal'],spine:['spineType','spineAuthor','spineOrder','spineMotif'],cover:['coverType','coverMotif']};
const DEFAULT_ON={font:true,pal:true,spine:true,cover:true,format:true,texture:true,size:true,gap:true,height:false};
/* the parts last switched on or off, kept for the next copy */
var remembered=Object.assign({},DEFAULT_ON);

/* Copy a book's style and leave its details, so the shelves are free to tap. */
export function copyStyle(id){
  var b=app.byId[id],L=look(b);
  app.brush={
    id:id,title:b.title,look:partValues(L),colours:{bg:L.bg,fg:L.fg,ac:L.ac},
    format:formatOf(b),texture:textureOf(b),height:heightOf(b),size:sizeOf(b),gap:gapOf(b),on:Object.assign({},remembered)
  };
  app.styling=false;closeEditor();closeDetail();
  render();
  say('Tap a book to give it the style of '+b.title+'. Done, or Esc, stops.');
}
export function endBrush(){
  if(!app.brush)return;
  app.brush=null;app.flash=null;
  render();say('');
}
export function toggleBrushPart(key){
  if(!app.brush)return;
  app.brush.on[key]=!app.brush.on[key];
  remembered[key]=app.brush.on[key];
}
/* The copied style as applyStyle takes it, limited to the parts switched on. */
function chosenStyle(br){
  var designs={};
  Object.keys(GROUPS).forEach(function(g){if(br.on[g])GROUPS[g].forEach(function(k){designs[k]=br.look[k];});});
  return {designs:designs,format:br.on.format?br.format:null,texture:br.on.texture?br.texture:null,textureFormat:br.format,height:br.on.height?br.height:null,size:br.on.size?br.size:null,gap:br.on.gap?br.gap:null};
}
function anyOn(br){return BRUSH_PARTS.some(function(p){return br.on[p[0]];});}

/* Give the copied style to some books (never the one it came from). Says what happened. */
export function giveStyle(ids){
  var br=app.brush;if(!br)return;
  var targets=ids.filter(function(id){return id!==br.id&&app.byId[id];});
  if(!targets.length){say('That is the book the style came from.');return;}
  if(!anyOn(br)){say('Pick at least one part to copy.');return;}
  var n=applyStyle(targets,chosenStyle(br));
  if(targets.length===1){app.flash=targets[0];var id=targets[0];setTimeout(function(){if(app.flash===id)app.flash=null;},800);}
  render();
  if(!n)say(targets.length===1?'Already has that style.':'Those books already have that style.');
  else say('Styled '+(targets.length===1?app.byId[targets[0]].title:n+(n===1?' book':' books'))+'. Undo takes it back.');
}
/* a tap or click on a book while the brush is on */
export function brushApply(id){giveStyle([id]);}
/* the books picked with Shift or Ctrl/Cmd click */
export function giveStyleToSelection(){giveStyle(selection());}
