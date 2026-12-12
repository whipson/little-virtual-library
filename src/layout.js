import {DESIGNS_V, FILL, GAP_DEFAULT, GAP_STEPS, MAX_H, MIN_H, OLD_STORE, STORE, TEXT_DEFAULT, TEXT_SIZES} from './constants.js';
import {PARTS, isOption} from './designs.js';
import {styleOf} from './materials.js';
import {isTexture} from './textures.js';
import {byAuthor} from './sorting.js';
import {FIELDS, buildBooks, setBooks} from './books.js';
import {app, hooks, plain, state} from './store.svelte.js';

/* shelf placards: {r: shelf, slot: 0 left, 1 centre, 2 right, text} on a bookcase */
export var PLACARD_MAX=40;
export function placardAt(c,r,slot){return c.placards.filter(function(p){return p.r===r&&p.slot===slot;})[0]||null;}

export function usedUnits(ids,skip){return ids.reduce(function(a,id){return id===skip?a:a+app.byId[id].w;},0);}
function emptyRows(n){var a=[];while(n--)a.push([]);return a;}
/* Snapped right: a case's `right` lists, per shelf, how many books at the end of the shelf are snapped to its right end.
   Where a book stands is part of the layout, not of a book's style. A missing or bad value means none. */
export function rightOf(c,r){
  var n=c.right?c.right[r]:0,len=c.shelves[r].length;
  return Number.isInteger(n)&&n>0?Math.min(n,len):0;
}
export function setRight(c,r,n){
  if(!c.right)c.right=c.shelves.map(function(){return 0;});
  c.right[r]=n;
}
/* keep only some of a shelf's books, and keep the right-hand count true */
export function keepOnShelf(c,r,keep){
  var row=c.shelves[r],from=row.length-rightOf(c,r),k=0;
  c.shelves[r]=row.filter(function(id,i){var ok=keep(id);if(ok&&i>=from)k++;return ok;});
  setRight(c,r,k);
}
export function newCase(o){
  o=o||{};
  var n=1;while(state.cases.some(function(c){return c.id==='c'+n;}))n++;
  var st=styleOf(o),rows=o.rows||3;
  var c={id:'c'+n,name:o.name||'',material:st.material,finish:st.finish,trim:st.trim,width:o.width||600,locked:!!o.locked,shelves:emptyRows(rows),right:emptyRows(rows).map(function(){return 0;}),placards:[]};
  /* stored only when the name plate is hidden, so saved libraries and backups without it load as before */
  if(o.noPlate===true)c.noPlate=true;
  return c;
}
export function caseName(i){return state.cases[i].name||'Bookcase '+(i+1);}
/* Pour books, in order, into the given cases (left to right, top to bottom). Returns the ones that did not fit. */
function pour(ids,cases,fill){
  var k=0;
  cases.forEach(function(c){
    c.shelves.forEach(function(row){
      var used=usedUnits(row);
      while(k<ids.length&&used+app.byId[ids[k]].w<=c.width*fill){row.push(ids[k]);used+=app.byId[ids[k]].w;k++;}
    });
  });
  return ids.slice(k);
}
/* Locked cases keep their books; everything else flows across the unlocked ones, adding cases if needed. */
export function arrange(list){
  var held={};
  state.cases.forEach(function(c){if(c.locked)c.shelves.forEach(function(r){r.forEach(function(id){held[id]=1;});});});
  var ids=list.filter(function(b){return !held[b.id];}).map(function(b){return b.id;});
  var open=state.cases.filter(function(c){return !c.locked;});
  function clear(){open.forEach(function(c){c.shelves=emptyRows(c.shelves.length);c.right=c.shelves.map(function(){return 0;});});}
  clear();
  var left=pour(ids,open,FILL);
  if(left.length){clear();left=pour(ids,open,1);}
  while(left.length){
    /* fill the case before adding it: the store wraps what it is given, so don't change the original afterwards */
    var c=newCase(),before=left.length;
    left=pour(left,[c],FILL);
    state.cases.push(c);
    if(left.length===before)break;
  }
  state.cart=left;
}
function copyPlaces(){return JSON.parse(JSON.stringify({cases:state.cases,cart:state.cart}));}
export function snapshot(){app.undoStack.push(copyPlaces());if(app.undoStack.length>30)app.undoStack.shift();}
export function layoutData(){
  var keys={};app.books.forEach(function(b){keys[b.id]=b.key;});
  var data={cases:state.cases,cart:state.cart,variants:state.variants,formats:state.formats,heights:state.heights,sizes:state.sizes,gaps:state.gaps,designs:state.designs,designsV:DESIGNS_V,keys:keys};
  /* stored only when used, so libraries without edits or textures save as before */
  if(Object.keys(state.edits).length)data.edits=state.edits;
  if(Object.keys(state.textures).length)data.textures=state.textures;
  return plain(data);
}
export function save(){if(!app.books.length)return;try{localStorage.setItem(STORE,JSON.stringify(layoutData()));}catch(e){hooks.saveFailed();return;}hooks.saved();}
export function isLayout(d){return !!d&&(Array.isArray(d.cases)||Array.isArray(d.shelves));}
export function loadSaved(){
  var names=[STORE,OLD_STORE];
  for(var i=0;i<names.length;i++){try{var d=JSON.parse(localStorage.getItem(names[i])||'null');if(isLayout(d))return d;}catch(e){}}
  return null;
}
/* A v0.0.2 layout is three long rows. Cut them into standard cases, keeping order and shelf number. */
function fromLongShelves(rows){
  var cases=[];
  function at(i){while(cases.length<=i)cases.push({name:'',width:600,shelves:[[],[],[]]});return cases[i];}
  rows.slice(0,3).forEach(function(row,r){
    var i=0,used=0;
    row.forEach(function(item){
      if(used+item.w>600){i++;used=0;}
      at(i).shelves[r].push(item.id);used+=item.w;
    });
  });
  return cases;
}
/* Before v0.0.25 the spine typesetting also said how the author was named (v0.0.22 folded a separate Author name into it).
   Each old value becomes the typesetting and author name that drew the same spine. A v0.0.21 `spineName: full` is read the same way. */
var OLD_SPINE_TYPES={surname:['side','surname'],full:['side','full'],capsfull:['caps','full'],initials:['side','initials'],title:['side','none'],stacked:['stacked','none'],stackedby:['stacked','short']};
function upgradeDesign(d){
  var o=Object.assign({},d),t=d.spineType,full=d.spineName==='full';
  if(OLD_SPINE_TYPES[t]){o.spineType=OLD_SPINE_TYPES[t][0];o.spineAuthor=OLD_SPINE_TYPES[t][1];}
  else if(t==='side'||t==='caps'){o.spineAuthor=full?'full':'short';}
  else if(!t&&full){o.spineType='side';o.spineAuthor='full';}
  return o;
}
/* Saved edits: text values for the known fields only, and never an empty title or author. */
function readEdits(saved){
  var out={};
  Object.keys(saved||{}).forEach(function(id){
    var e={};
    FIELDS.forEach(function(f){var v=saved[id]&&saved[id][f];if(typeof v==='string'&&(v||(f!=='Title'&&f!=='Author')))e[f]=v;});
    if(Object.keys(e).length)out[id]=e;
  });
  return out;
}
/* Fit a saved layout to the current book list: keep what still exists, send the rest to the cart. */
export function restore(saved){
  app.undoStack=[];
  state.cases=[];state.cart=[];state.variants={};state.formats={};state.heights={};state.sizes={};state.gaps={};state.textures={};state.designs={};
  /* edits first: page counts set the widths the shelves are filled by */
  state.edits=readEdits(saved&&saved.edits);
  setBooks(buildBooks(app.csvRows));
  if(!saved){arrange(app.books.slice().sort(byAuthor));return;}
  var byKey={};app.books.forEach(function(b){byKey[b.key]=b.id;});
  function now(old){return app.byId[old]?old:byKey[(saved.keys||{})[old]];}
  var placed={},cart=[];
  Object.keys(saved.variants||{}).forEach(function(old){var id=now(old);if(id)state.variants[id]=saved.variants[old];});
  Object.keys(saved.formats||{}).forEach(function(old){var id=now(old);if(id)state.formats[id]=saved.formats[old];});
  Object.keys(saved.heights||{}).forEach(function(old){var id=now(old),h=saved.heights[old];if(id&&isFinite(h))state.heights[id]=Math.max(MIN_H,Math.min(MAX_H,+h));});
  Object.keys(saved.sizes||{}).forEach(function(old){var id=now(old),n=saved.sizes[old];if(id&&Number.isInteger(n)&&n>=0&&n<TEXT_SIZES.length&&n!==TEXT_DEFAULT)state.sizes[id]=n;});
  Object.keys(saved.gaps||{}).forEach(function(old){var id=now(old),n=saved.gaps[old];if(id&&Number.isInteger(n)&&n>=0&&n<GAP_STEPS.length&&n!==GAP_DEFAULT)state.gaps[id]=n;});
  Object.keys(saved.textures||{}).forEach(function(old){var id=now(old),t=saved.textures[old];if(id&&isTexture(t))state.textures[id]=t;});
  Object.keys(saved.designs||{}).forEach(function(old){
    var id=now(old);if(!id)return;
    var raw=saved.designsV>=DESIGNS_V?saved.designs[old]:upgradeDesign(saved.designs[old]);
    var d={};Object.keys(PARTS).forEach(function(k){var v=raw[k];if(isOption(k,v))d[k]=v;});
    state.designs[id]=d;
  });
  function keep(old){var id=now(old);if(!id||placed[id])return null;placed[id]=1;return id;}
  var source=saved.cases||fromLongShelves(saved.shelves.map(function(row){
    return row.map(function(old){var id=now(old);return id?{id:old,w:app.byId[id].w}:null;}).filter(Boolean);
  }));
  source.forEach(function(sc){
    var c=newCase({name:sc.name,material:sc.material,finish:sc.finish,trim:sc.trim,width:sc.width,locked:sc.locked,noPlate:sc.noPlate,rows:sc.shelves.length});
    sc.shelves.forEach(function(row,r){
      var used=0,k=0,from=row.length-(Number.isInteger(sc.right&&sc.right[r])&&sc.right[r]>0?Math.min(sc.right[r],row.length):0);
      row.forEach(function(old,i){
        var id=keep(old);if(!id)return;
        if(used+app.byId[id].w>c.width+.01)cart.push(id);else{c.shelves[r].push(id);used+=app.byId[id].w;if(i>=from)k++;}
      });
      c.right[r]=k;
    });
    (sc.placards||[]).forEach(function(p){
      if(!p||typeof p.text!=='string'||!p.text.trim())return;
      if(!(p.r>=0&&p.r<c.shelves.length&&p.r%1===0)||[0,1,2].indexOf(p.slot)<0||placardAt(c,p.r,p.slot))return;
      c.placards.push({r:p.r,slot:p.slot,text:p.text.slice(0,PLACARD_MAX)});
    });
    state.cases.push(c);
  });
  (saved.cart||[]).forEach(function(old){var id=keep(old);if(id)cart.push(id);});
  app.books.forEach(function(b){if(!placed[b.id])cart.push(b.id);});
  state.cart=cart;
  if(!state.cases.length)state.cases.push(newCase());
}
/* Where a book sits: case, shelf and position indexes. */
export function locate(id){
  for(var c=0;c<state.cases.length;c++)for(var r=0;r<state.cases[c].shelves.length;r++){
    var p=state.cases[c].shelves[r].indexOf(id);if(p>-1)return {c:c,r:r,p:p};
  }
  return null;
}
export function takeOut(id){
  var at=locate(id);
  if(at){
    var c=state.cases[at.c],n=rightOf(c,at.r);
    if(at.p>=c.shelves[at.r].length-n)setRight(c,at.r,n-1);
    c.shelves[at.r].splice(at.p,1);
  }
  var k=state.cart.indexOf(id);if(k>-1)state.cart.splice(k,1);
}
export function hasRoom(c,r,id){return usedUnits(state.cases[c].shelves[r],id)+app.byId[id].w<=state.cases[c].width+.01;}
export function hasRoomFor(c,r,ids){
  var stay=state.cases[c].shelves[r].filter(function(id){return ids.indexOf(id)<0;});
  return usedUnits(stay.concat(ids))<=state.cases[c].width+.01;
}
