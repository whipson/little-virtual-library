import {addBook, removeBook} from './actions.js';
import {closeEditor} from './bookcases.js';
import {closeDetail} from './detail.js';
import {autoZoom, render} from './render.js';
import {clearSelection} from './selection.js';
import {say} from './status.js';
import {app} from './store.svelte.js';
import {$} from './util.js';

/* ---------- adding books by hand ---------- */
var adder=$('adder');
export function closeAdder(){adder.hidden=true;}
export function removeAdded(id){
  var b=app.byId[id];if(!b||!b.added)return;
  closeDetail();removeBook(id);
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
    var added=addBook(o);
    if(!added){
      $('addstatus').textContent=o.Title+' by '+o.Author+' is already in your library.';return;
    }
    autoZoom();render();$('cartbooks').scrollLeft=0;
    $('addform').reset();$('a-title').focus();
    $('addstatus').textContent=added.kept?'Added '+o.Title+' to Unshelved.':'Added, but this browser could not save it.';
  };
}
