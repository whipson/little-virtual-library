/*
  Every change to the library goes through here, and each one saves what it changed.
  Nothing in this file touches the page: callers redraw afterwards.
*/
import {FIELDS, buildBooks, readRecords, setBooks, titleKey} from './books.js';
import {ADDED, CART_PREF, DATA, GAP_DEFAULT, OLD_STORE, STORE, TEXT_DEFAULT} from './constants.js';
import {arrange, hasRoom, keepOnShelf, layoutData, loadSaved, locate, newCase, placardAt, restore, rightOf, save, setRight, snapshot, takeOut, usedUnits} from './layout.js';
import {styleOf} from './materials.js';
import {SORTS, byAuthor} from './sorting.js';
import {app, state} from './store.svelte.js';
import {textureValue} from './textures.js';

/* ---------- loading ---------- */
/* At start-up: the books kept in this browser, then their layout. Returns a message if something failed. */
export function loadLibrary(){
  var text=null,problem='';try{text=localStorage.getItem(DATA);}catch(e){}
  app.csvText=text;
  if(text){try{app.csvRows=readRecords(text);}catch(e){problem='Could not reload your books. Import the CSV again.';}}
  if(app.csvRows.length||app.added.length){
    setBooks(buildBooks(app.csvRows));
    /* if the CSV failed to load, leave the saved layout alone */
    if(!text||app.csvRows.length){restore(loadSaved());save();}
    else setBooks([]);
  }
  return problem;
}
/* Read a CSV without changing anything. Throws with a readable reason. */
export function readCSV(text){var rows=readRecords(text);return {text:text,rows:rows,books:buildBooks(rows)};}
/* Returns false if the layout was kept but the browser could not keep the CSV itself. */
export function importLibrary(csv){
  var prev=app.books.length?layoutData():loadSaved();
  var firstCSV=!app.csvRows.length;
  app.csvRows=csv.rows;app.csvText=csv.text;
  setBooks(csv.books);restore(prev);
  /* a first CSV still shelves everything if only unshelved, hand-added books came before it */
  if(firstCSV&&app.added.length&&!state.cases.some(function(c){return c.shelves.some(function(r){return r.length;});}))arrange(app.books.slice().sort(byAuthor));
  save();
  try{localStorage.setItem(DATA,csv.text);}catch(e){return false;}
  return true;
}
/* Write every key or none, so a full browser store cannot leave half a library. */
function storeAll(pairs){
  var old={};
  function put(k,v){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}
  try{
    Object.keys(pairs).forEach(function(k){old[k]=localStorage.getItem(k);});
    Object.keys(pairs).forEach(function(k){put(k,pairs[k]);});
    return true;
  }catch(e){
    Object.keys(old).forEach(function(k){try{put(k,null);}catch(err){}});
    Object.keys(old).forEach(function(k){try{put(k,old[k]);}catch(err){}});
    return false;
  }
}
/* Replace the library with a checked backup. beforeSwap runs once the browser has accepted it. */
export function restoreBackup(b,beforeSwap){
  var pairs={};
  pairs[DATA]=b.csv;pairs[ADDED]=JSON.stringify(b.added);pairs[STORE]=JSON.stringify(b.layout);
  pairs[OLD_STORE]=null;pairs[CART_PREF]=b.cartClosed?'1':'0';
  if(!storeAll(pairs))return false;
  beforeSwap();
  app.csvText=b.csv;app.csvRows=b.rows;app.added=b.added;app.cartClosed=b.cartClosed;
  setBooks(buildBooks(app.csvRows));restore(b.layout);save();
  return true;
}

/* ---------- books added by hand ---------- */
function keepAdded(){try{localStorage.setItem(ADDED,JSON.stringify(app.added));return true;}catch(e){return false;}}
/* Returns null for a duplicate; otherwise the new book's id and whether the browser could keep it. */
export function addBook(o){
  /* a duplicate of a book as it reads now, or as it first came in */
  if(app.books.some(function(b){return titleKey({Title:b.title,Author:b.author})===titleKey(o)||titleKey(b.rec)===titleKey(o);}))return null;
  /* write dates the way the CSV does */
  if(app.csvRows.some(function(r){return /^\d{4}\//.test(r['Date Read']);}))o['Date Read']=o['Date Read'].replace(/-/g,'/');
  var had={};app.books.forEach(function(b){had[b.id]=1;});
  var first=!state.cases.length;
  app.added=app.added.concat(o);
  var kept=keepAdded();
  setBooks(buildBooks(app.csvRows));
  var id=app.books.filter(function(b){return !had[b.id];})[0].id;
  if(first)state.cases.push(newCase());
  state.cart.unshift(id);
  /* Undo steps taken before this book existed must not make it vanish */
  app.undoStack.forEach(function(u){if(u.cart)u.cart.unshift(id);});
  setCartClosed(false);
  save();
  return {kept:kept,id:id};
}
export function removeBook(id){
  var b=app.byId[id];
  app.added=app.added.filter(function(o){return titleKey(o)!==titleKey(b.rec);});
  delete state.edits[id];delete state.edits[b.key];
  keepAdded();takeOut(id);delete app.selected[id];if(app.anchor===id)app.anchor=null;
  [state.variants,state.formats,state.heights,state.sizes,state.gaps,state.textures,state.designs].forEach(function(m){delete m[id];});
  app.undoStack.forEach(function(u){
    function other(x){return x!==id;}
    if(u.choices){u.choices=u.choices.filter(function(x){return x.id!==id;});return;}
    u.cart=u.cart.filter(other);
    u.cases.forEach(function(c){c.shelves.forEach(function(row,r){keepOnShelf(c,r,other);});});
  });
  setBooks(buildBooks(app.csvRows));
  if(app.books.length)save();
  else{state.cases=[];state.cart=[];app.undoStack=[];try{localStorage.removeItem(STORE);}catch(e){}}
}

/* ---------- editing a book's details (not covered by Undo) ---------- */
/* How a value is compared and filled into the form: dates with dashes, numbers plainly, "not rated" as empty. */
export function fieldValue(field,v){
  v=String(v==null?'':v).replace(/\s+/g,' ').trim();
  if(field==='Date Read')return v.replace(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/,function(m,y,mo,d){return y+'-'+mo.padStart(2,'0')+'-'+d.padStart(2,'0');});
  if(field==='Title'||field==='Spine Title'||field==='Author')return v;
  var n=parseFloat(v);
  return !isFinite(n)||(n===0&&field!=='Publication Year')?'':String(n);
}
/* o holds the form's values. Only what differs from the record as it came is kept.
   Returns null if another book already has that title and author; otherwise whether the book had to leave its shelf. */
export function editBook(id,o){
  var b=app.byId[id];
  if(app.books.some(function(x){return x.id!==id&&titleKey({Title:x.title,Author:x.author})===titleKey(o);}))return null;
  var edit={};
  FIELDS.forEach(function(f){
    var v=fieldValue(f,o[f]);
    /* the record's spine title belongs to its own title: a new title starts without one */
    var was=f==='Spine Title'&&edit.Title!==undefined?'':fieldValue(f,b.rec[f]);
    /* a date written some other way cannot be shown in the form, so leaving the box empty keeps it */
    if(v===was||(f==='Date Read'&&!v&&was&&!/^\d{4}-\d{2}-\d{2}$/.test(was)))return;
    /* write dates the way the CSV does */
    if(f==='Date Read'&&app.csvRows.some(function(r){return /^\d{4}\//.test(r['Date Read']);}))v=v.replace(/-/g,'/');
    edit[f]=v;
  });
  delete state.edits[b.key];
  if(Object.keys(edit).length)state.edits[id]=edit;else delete state.edits[id];
  setBooks(buildBooks(app.csvRows));
  /* a longer book is wider: if its shelf can no longer hold it, it goes to the front of Unshelved */
  var at=locate(id),moved=!!at&&usedUnits(state.cases[at.c].shelves[at.r])>state.cases[at.c].width+.01;
  if(moved){takeOut(id);state.cart.unshift(id);}
  save();
  return {moved:moved};
}

/* ---------- moving books ---------- */
export function moveToShelf(ids,c,r,index){
  snapshot();
  ids.forEach(takeOut);
  var cs=state.cases[c],row=cs.shelves[r],k=rightOf(cs,r);
  /* dropped among the books snapped to the right end, they join them; anywhere else they stand with the left-hand books */
  var joins=index>row.length-k;
  Array.prototype.splice.apply(row,[index,0].concat(ids));
  if(joins)setRight(cs,r,k+ids.length);
  save();
}
/* index is the place in the unshelved panel, or null for its front. Returns how many left the shelves. */
export function unshelve(ids,index){
  var moving=index===null?ids.filter(function(id){return !!locate(id);}):ids;
  var before=JSON.stringify(state.cart),shelved=moving.some(function(id){return !!locate(id);});
  var next=state.cart.filter(function(id){return moving.indexOf(id)<0;});
  Array.prototype.splice.apply(next,[index||0,0].concat(moving));
  if(!shelved&&JSON.stringify(next)===before)return 0;
  snapshot();
  moving.forEach(takeOut);
  state.cart=next;
  save();
  return shelved?moving.length:0;
}
/* A book steps within its own group: books snapped right and books snapped left do not swap places. */
export function canNudge(at,step){
  var c=state.cases[at.c],len=c.shelves[at.r].length,j=at.p+step;
  if(j<0||j>=len)return false;
  var edge=len-rightOf(c,at.r);
  return (at.p>=edge)===(j>=edge);
}
/* one place left (-1) or right (1) */
export function nudge(id,step){
  var at=locate(id),a=state.cases[at.c].shelves[at.r],j=at.p+step;
  if(!canNudge(at,step))return;
  snapshot();var t=a[at.p];a[at.p]=a[j];a[j]=t;
  save();
}
/* one shelf up (-1) or down (1). Returns a message if that shelf is full. */
export function changeShelf(id,step){
  var at=locate(id),r=at.r+step;
  if(r<0||r>=state.cases[at.c].shelves.length)return '';
  if(!hasRoom(at.c,r,id))return 'Shelf '+(r+1)+' has no room for this book.';
  var wasRight=at.p>=state.cases[at.c].shelves[at.r].length-rightOf(state.cases[at.c],at.r);
  snapshot();takeOut(id);
  /* a book snapped right stays snapped right on the next shelf; others join the left-hand books */
  standAtEnd(state.cases[at.c],r,id,wasRight);
  save();
  return '';
}
function standAtEnd(c,r,id,right){
  var row=c.shelves[r],k=rightOf(c,r);
  if(right){row.push(id);setRight(c,r,k+1);}
  else row.splice(row.length-k,0,id);
}
/* the first shelf with room. Returns a message if there is none. */
export function shelveAnywhere(id){
  var spot=null;
  state.cases.some(function(c,ci){return c.shelves.some(function(r,ri){if(hasRoom(ci,ri,id)){spot={c:ci,r:ri};return true;}return false;});});
  if(!spot)return 'No shelf has room. Add a bookcase.';
  snapshot();takeOut(id);standAtEnd(state.cases[spot.c],spot.r,id,false);
  save();
  return '';
}
/*
  Snap books to the right end of their shelf (side 1), or back to the left (side -1). Books never pass one another.
  A shelf has one gap, between the books at the left and the books snapped to the right end. Snapping a book right
  moves the gap to just before it, so it slides as far right as it can go and carries the books after it; snapping a
  book left moves the gap to just after it, carrying the snapped books before it. With several books chosen, the
  earliest (right) or latest (left) one on each shelf decides.
  Books that are not on a shelf, or already on the side they were sent to, are left alone. Returns how many books changed sides.
*/
export function snap(ids,side){
  var chosen={};ids.forEach(function(id){chosen[id]=1;});
  var plan=[];
  state.cases.forEach(function(c){
    c.shelves.forEach(function(row,r){
      var len=row.length,k=rightOf(c,r),from=len-k,next=k,i;
      if(side>0){
        for(i=0;i<from;i++)if(chosen[row[i]]){next=len-i;break;}
      }else{
        for(i=len-1;i>=from;i--)if(chosen[row[i]]){next=len-1-i;break;}
      }
      if(next!==k)plan.push({c:c,r:r,k:next,n:Math.abs(next-k)});
    });
  });
  if(!plan.length)return 0;
  snapshot();
  plan.forEach(function(p){setRight(p.c,p.r,p.k);});
  save();
  return plan.reduce(function(a,p){return a+p.n;},0);
}
export function arrangeBy(by){snapshot();arrange(app.books.slice().sort(SORTS[by]));save();}
export function undo(){
  if(!app.undoStack.length)return false;
  var u=app.undoStack.pop();
  if(u.choices)putBack(u.choices);
  else{state.cases=u.cases;state.cart=u.cart;}
  save();
  return true;
}

/* ---------- one book's choices (not covered by Undo) ---------- */
export function setFormat(id,format){state.formats[id]=format;save();}
export function setTexture(id,key){var v=textureValue(key);if(v)state.textures[id]=v;else delete state.textures[id];save();}
/* while the slider moves; commitHeight saves where it stops */
export function previewHeight(id,height){state.heights[id]=height;}
export function commitHeight(){save();}
export function resetHeight(id){delete state.heights[id];save();}
/* text size: a step number, where the default step is simply not stored */
const sizeValue=i=>i===TEXT_DEFAULT?null:i;
export function previewSize(id,i){if(i===TEXT_DEFAULT)delete state.sizes[id];else state.sizes[id]=i;}
export function commitSize(){save();}
export function resetSize(id){delete state.sizes[id];save();}
/* title and author spacing: a step number, where the default step is simply not stored */
const gapValue=i=>i===GAP_DEFAULT?null:i;
export function previewGap(id,i){if(i===GAP_DEFAULT)delete state.gaps[id];else state.gaps[id]=i;}
export function commitGap(){save();}
export function resetGap(id){delete state.gaps[id];save();}
export function setDesign(id,part,value){
  if(!state.designs[id])state.designs[id]={};
  state.designs[id][part]=value;
  save();
}
export function resetDesign(id){delete state.designs[id];save();}

/* ---------- several books' choices at once (covered by Undo) ---------- */
/* One record per value changed, so Undo puts back only what the change touched. */
function was(map,id,part){
  var v=part?(state[map][id]||{})[part]:state[map][id];
  return {map:map,id:id,part:part||null,value:v===undefined?null:v};
}
function put(map,id,part,value){
  if(!part){if(value===null)delete state[map][id];else state[map][id]=value;return;}
  if(value===null){
    if(!state[map][id])return;
    delete state[map][id][part];
    if(!Object.keys(state[map][id]).length)delete state[map][id];
  }else{
    if(!state[map][id])state[map][id]={};
    state[map][id][part]=value;
  }
}
function putBack(choices){choices.forEach(function(x){put(x.map,x.id,x.part,x.value);});}
/* Set (or, with null, clear) one value on each book; returns what was there before for those that changed. */
function setEach(ids,map,part,value){
  var before=[];
  ids.forEach(function(id){
    var old=was(map,id,part);
    if(old.value===value)return;
    before.push(old);put(map,id,part,value);
  });
  return before;
}
/* one Undo step for the whole change, or none if nothing changed */
function keepChange(before){
  if(!before.length)return;
  app.undoStack.push({choices:before});if(app.undoStack.length>30)app.undoStack.shift();
  save();
}
export function setFormats(ids,format){keepChange(setEach(ids,'formats',null,format));}
export function setTextures(ids,key){keepChange(setEach(ids,'textures',null,textureValue(key)));}
export function setDesigns(ids,part,value){keepChange(setEach(ids,'designs',part,value));}
export function resetDesigns(ids){
  var before=[];
  ids.forEach(function(id){Object.keys(state.designs[id]||{}).forEach(function(part){before=before.concat(setEach([id],'designs',part,null));});});
  keepChange(before);
}
/* Give every book in ids a copied style: {designs:{part:value}, format, texture, textureFormat, height, size, gap}, where a missing
   format, height or size is left alone. One Undo step. Returns how many books actually changed. */
export function applyStyle(ids,style){
  var before=[];
  Object.keys(style.designs).forEach(function(part){before=before.concat(setEach(ids,'designs',part,style.designs[part]));});
  if(style.format)before=before.concat(setEach(ids,'formats',null,style.format));
  /* a texture belongs to a format, so it only goes to books that are (now) that format */
  if(style.texture){
    var same=ids.filter(function(id){return (state.formats[id]==='hard'?'hard':'soft')===style.textureFormat;});
    before=before.concat(setEach(same,'textures',null,textureValue(style.texture)));
  }
  if(style.height!=null)before=before.concat(setEach(ids,'heights',null,style.height));
  if(style.size!=null)before=before.concat(setEach(ids,'sizes',null,sizeValue(style.size)));
  if(style.gap!=null)before=before.concat(setEach(ids,'gaps',null,gapValue(style.gap)));
  keepChange(before);
  var changed={};before.forEach(function(x){changed[x.id]=1;});
  return Object.keys(changed).length;
}
export function resetSizes(ids){keepChange(setEach(ids,'sizes',null,null));}
export function resetGaps(ids){keepChange(setEach(ids,'gaps',null,null));}
var gapping=null;
export function previewGaps(ids,i){
  if(!gapping)gapping={};
  setEach(ids,'gaps',null,gapValue(i)).forEach(function(old){if(!(old.id in gapping))gapping[old.id]=old;});
}
export function commitGaps(){
  var before=gapping?Object.keys(gapping).map(function(id){return gapping[id];}):[];
  gapping=null;
  keepChange(before);
}
var sizing=null;
export function previewSizes(ids,i){
  if(!sizing)sizing={};
  setEach(ids,'sizes',null,sizeValue(i)).forEach(function(old){if(!(old.id in sizing))sizing[old.id]=old;});
}
export function commitSizes(){
  var before=sizing?Object.keys(sizing).map(function(id){return sizing[id];}):[];
  sizing=null;
  keepChange(before);
}
export function resetHeights(ids){keepChange(setEach(ids,'heights',null,null));}
/* while the slider moves, remember where each book started; commitHeights makes it one step */
var sliding=null;
export function previewHeights(ids,height){
  if(!sliding)sliding={};
  setEach(ids,'heights',null,height).forEach(function(old){if(!(old.id in sliding))sliding[old.id]=old;});
}
export function commitHeights(){
  var before=sliding?Object.keys(sliding).map(function(id){return sliding[id];}):[];
  sliding=null;
  keepChange(before);
}

/* ---------- bookcases ---------- */
export function addCase(){snapshot();state.cases.push(newCase());save();return state.cases.length-1;}
/* returns false if the name was already that */
export function renameCase(i,name){
  var c=state.cases[i];if(name===c.name)return false;
  snapshot();c.name=name;save();return true;
}
export function setMaterial(i,material){
  var c=state.cases[i];
  snapshot();
  var st=styleOf({material:material,finish:c.finish,trim:c.trim});
  c.material=st.material;c.finish=st.finish;
  save();
}
export function setTrim(i,t,on){
  var c=state.cases[i];
  /* one pediment at a time */
  var drop=on&&t==='arch'?'pediment':(on&&t==='pediment'?'arch':'');
  snapshot();c.trim=c.trim.filter(function(x){return x!==t&&x!==drop;});
  if(on)c.trim.push(t);
  save();
}
/* Change width or shelf count; books that no longer fit go to the cart. Returns what was displaced. */
export function resizeCase(i,width,rows){
  var c=state.cases[i],had=c.placards.length,out=[];
  snapshot();
  while(c.shelves.length>rows)out=c.shelves.pop().concat(out);
  while(c.shelves.length<rows)c.shelves.push([]);
  c.width=width;
  c.placards=c.placards.filter(function(p){return p.r<rows;});
  c.shelves.forEach(function(r){while(usedUnits(r)>width+.01)out.unshift(r.pop());});
  state.cart=state.cart.concat(out);
  save();
  return {books:out.length,placards:had-c.placards.length};
}
export function setFinish(i,finish){snapshot();state.cases[i].finish=finish;save();}
/* show or hide a bookcase's name plate (the plate for the whole bookcase, not a shelf placard) */
export function setPlate(i,show){
  var c=state.cases[i];if(show!==!!c.noPlate)return false;
  snapshot();if(show)delete c.noPlate;else c.noPlate=true;save();return true;
}
export function toggleLock(i){snapshot();state.cases[i].locked=!state.cases[i].locked;save();}
export function moveCase(from,to){
  var c=state.cases[from];
  snapshot();state.cases.splice(from,1);state.cases.splice(to,0,c);
  save();
}
export function removeCase(i){
  snapshot();state.cases[i].shelves.forEach(function(r){state.cart=state.cart.concat(r);});
  state.cases.splice(i,1);
  save();
}

/* ---------- placards ---------- */
/* An empty text removes the placard. Returns false if nothing changed. */
export function setPlacard(ci,r,slot,text){
  var c=state.cases[ci],p=c&&placardAt(c,r,slot);
  if(!c||text===(p?p.text:''))return false;
  snapshot();
  if(!text)c.placards.splice(c.placards.indexOf(p),1);
  else if(p)p.text=text;
  else c.placards.push({r:r,slot:slot,text:text});
  save();
  return true;
}
export function movePlacard(from,to){
  snapshot();
  var c=state.cases[from.c],p=placardAt(c,from.r,from.slot);
  c.placards.splice(c.placards.indexOf(p),1);
  state.cases[to.c].placards.push({r:to.r,slot:to.slot,text:p.text});
  save();
}

/* ---------- view preference ---------- */
export function setCartClosed(closed){
  app.cartClosed=closed;
  try{localStorage.setItem(CART_PREF,closed?'1':'0');}catch(e){}
}
