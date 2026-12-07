import {closeEditor} from './bookcases.js';
import {buildBooks, setBooks, titleKey} from './books.js';
import {ADDED, CART_PREF, STORE} from './constants.js';
import {closeDetail} from './detail.js';
import {newCase, save, say, takeOut} from './layout.js';
import {autoZoom, render} from './render.js';
import {clearSelection} from './selection.js';
import {app, state} from './state.js';
import {$} from './util.js';

/* ---------- adding books by hand ---------- */
var adder=$('adder');
export function closeAdder(){adder.hidden=true;}
function keepAdded(){try{localStorage.setItem(ADDED,JSON.stringify(app.added));return true;}catch(e){return false;}}
export function removeAdded(id){
  var b=app.byId[id];if(!b||!b.added)return;
  app.added=app.added.filter(function(o){return titleKey(o)!==titleKey({Title:b.title,Author:b.author});});
  keepAdded();closeDetail();takeOut(id);delete app.selected[id];if(app.anchor===id)app.anchor=null;
  [state.variants,state.formats,state.heights,state.designs].forEach(function(m){delete m[id];});
  app.undoStack.forEach(function(u){
    function other(x){return x!==id;}
    u.cart=u.cart.filter(other);
    u.cases.forEach(function(c){c.shelves=c.shelves.map(function(r){return r.filter(other);});});
  });
  setBooks(buildBooks(app.csvRows));
  if(app.books.length)save();
  else{state.cases=[];state.cart=[];app.undoStack=[];$('undo').disabled=true;try{localStorage.removeItem(STORE);}catch(e){}}
  autoZoom();render();say('Removed '+b.title+'.');
}

export function setupAdding(){
  $('a-rating').innerHTML='<option value="">Not rated</option>'+[5,4.5,4,3.5,3,2.5,2,1.5,1,.5].map(function(n){
    return '<option value="'+n+'">'+n+(n===1?' star':' stars')+'</option>';
  }).join('');
  $('addbook').onclick=function(){
    closeDetail();closeEditor();clearSelection();
    $('addstatus').textContent='';adder.hidden=false;$('a-title').focus();
  };
  $('addclose').onclick=function(){closeAdder();$('addbook').focus();};
  $('addform').onsubmit=function(e){
    e.preventDefault();
    function clean(id){return $(id).value.replace(/\s+/g,' ').trim();}
    var o={Title:clean('a-title'),Author:clean('a-author'),'Publication Year':$('a-pub').value,'Page Count':$('a-pages').value,'Date Read':$('a-read').value,'Star Rating':$('a-rating').value};
    if(!o.Title||!o.Author){$('addstatus').textContent='Enter a title and an author.';$(o.Title?'a-author':'a-title').focus();return;}
    if(app.books.some(function(b){return titleKey({Title:b.title,Author:b.author})===titleKey(o);})){
      $('addstatus').textContent=o.Title+' by '+o.Author+' is already in your library.';return;
    }
    /* write dates the way the CSV does */
    if(app.csvRows.some(function(r){return /^\d{4}\//.test(r['Date Read']);}))o['Date Read']=o['Date Read'].replace(/-/g,'/');
    var had={};app.books.forEach(function(b){had[b.id]=1;});
    var first=!state.cases.length;
    app.added.push(o);
    var kept=keepAdded();
    setBooks(buildBooks(app.csvRows));
    var id=app.books.filter(function(b){return !had[b.id];})[0].id;
    if(first)state.cases.push(newCase());
    state.cart.unshift(id);
    /* Undo steps taken before this book existed must not make it vanish */
    app.undoStack.forEach(function(u){u.cart.unshift(id);});
    app.cartClosed=false;try{localStorage.setItem(CART_PREF,'0');}catch(err){}
    save();autoZoom();render();$('cartbooks').scrollLeft=0;
    $('addform').reset();$('a-title').focus();
    $('addstatus').textContent=kept?'Added '+o.Title+' to Unshelved.':'Added, but this browser could not save it.';
  };
}
