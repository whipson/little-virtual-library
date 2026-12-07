import {closeAdder} from './adding.js';
import {closeDetail} from './detail.js';
import {editor, wall} from './dom.js';
import {caseName, newCase, save, say, snapshot, usedUnits} from './layout.js';
import {FINISHES, MATERIALS, ORNAMENTS, ROWS, WIDTHS, styleOf, surface, takesOrnament} from './materials.js';
import {autoZoom, render} from './render.js';
import {app, state} from './state.js';
import {$, esc} from './util.js';
import {goBay} from './walk.js';

/* ---------- bookcases ---------- */
function openEditor(i){closeDetail();closeAdder();app.editing=i;fillEditor();editor.hidden=false;}
export function closeEditor(){app.editing=null;editor.hidden=true;editor.innerHTML='';closeAdder();}
export function fillEditor(){
  var c=state.cases[app.editing];if(!c)return;
  function options(list,current){return list.map(function(o){return '<option value="'+o[0]+'"'+(o[0]===current?' selected':'')+'>'+o[1]+'</option>';}).join('');}
  var count=c.shelves.reduce(function(a,r){return a+r.length;},0);
  var set=FINISHES[MATERIALS[c.material].kind],keepScroll=editor.scrollTop;
  editor.innerHTML=
    '<button class="x" data-act="close" aria-label="Close bookcase settings">✕</button>'+
    '<h2>'+esc(caseName(app.editing))+'</h2>'+
    '<label for="cname">Name plate</label><input type="text" id="cname" maxlength="40" value="'+esc(c.name)+'" placeholder="Bookcase '+(app.editing+1)+'">'+
    '<label for="cmaterial">Material</label><select id="cmaterial">'+options(Object.keys(MATERIALS).map(function(k){return [k,MATERIALS[k].name];}),c.material)+'</select>'+
    '<label>Finish: '+set[c.finish].name+'</label><div class="swatches">'+Object.keys(set).map(function(k){
      var look_=surface({material:c.material,finish:k});
      return '<button data-finish="'+k+'" title="'+set[k].name+'" aria-label="'+set[k].name+'" aria-pressed="'+(k===c.finish)+'" style="--frame:'+look_.frame+'"></button>';
    }).join('')+'</div>'+
    '<label>Ornamentation</label>'+(takesOrnament(c.material)?'<div class="checks">'+ORNAMENTS.map(function(o){
      return '<label><input type="checkbox" data-trim="'+o[0]+'"'+(c.trim.indexOf(o[0])>-1?' checked':'')+'>'+o[1]+'</label>';
    }).join('')+'</div>':'<p class="note">Carved trim is only offered on wood and MDF.</p>')+
    '<div class="row"><div><label for="cwidth">Width</label><select id="cwidth">'+options(Object.keys(WIDTHS).map(function(k){return [WIDTHS[k],k];}),c.width)+'</select></div>'+
    '<div><label for="crows">Shelves</label><select id="crows">'+options(ROWS.map(function(n){return [n,n];}),c.shelves.length)+'</select></div></div>'+
    '<dl><dt>Books</dt><dd>'+count+'</dd></dl>'+
    '<div class="acts">'+
    '<button data-act="lock" aria-pressed="'+c.locked+'">'+(c.locked?'🔒 Locked: unlock':'Lock books here')+'</button>'+
    '<button data-act="earlier"'+(app.editing===0?' disabled':'')+'>← Move</button>'+
    '<button data-act="later"'+(app.editing===state.cases.length-1?' disabled':'')+'>Move →</button>'+
    '<button data-act="remove"'+(state.cases.length===1?' disabled':'')+'>Remove bookcase</button></div>';
  editor.scrollTop=keepScroll;
}
/* Change width or shelf count; books that no longer fit go to the cart. */
function resize(c,width,rows){
  var out=[];
  while(c.shelves.length>rows)out=c.shelves.pop().concat(out);
  while(c.shelves.length<rows)c.shelves.push([]);
  c.width=width;
  c.placards=c.placards.filter(function(p){return p.r<rows;});
  c.shelves.forEach(function(r){while(usedUnits(r)>width+.01)out.unshift(r.pop());});
  state.cart=state.cart.concat(out);
  return out.length;
}
function changed(){save();render();fillEditor();}

export function setupBookcases(){
  editor.addEventListener('change',function(e){
    var c=state.cases[app.editing];if(!c)return;
    if(e.target.id==='cname'){
      var v=e.target.value.trim();if(v===c.name)return;
      snapshot();c.name=v;save();render();
      editor.querySelector('h2').textContent=caseName(app.editing);
    }else if(e.target.id==='cmaterial'){
      snapshot();
      var st=styleOf({material:e.target.value,finish:c.finish,trim:c.trim});
      c.material=st.material;c.finish=st.finish;
      autoZoom();changed();$('cmaterial').focus();
    }else if(e.target.dataset.trim){
      var t=e.target.dataset.trim,on=e.target.checked;
      /* one pediment at a time */
      var drop=on&&t==='arch'?'pediment':(on&&t==='pediment'?'arch':'');
      snapshot();c.trim=c.trim.filter(function(x){return x!==t&&x!==drop;});
      if(on)c.trim.push(t);
      autoZoom();changed();editor.querySelector('[data-trim="'+t+'"]').focus();
    }else if(e.target.id==='cwidth'||e.target.id==='crows'){
      snapshot();
      var had=c.placards.length,n=resize(c,+$('cwidth').value,+$('crows').value),gone=had-c.placards.length;
      autoZoom();changed();
      say((n?n+(n===1?' book':' books')+' no longer fit and were unshelved. ':'')+(gone?gone+(gone===1?' placard':' placards')+' removed with the shelves; Undo brings '+(gone===1?'it':'them')+' back.':''));
    }
  });
  editor.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.id==='cname')e.target.blur();});
  editor.addEventListener('click',function(e){
    var t=e.target,c=state.cases[app.editing];if(!c||t.tagName!=='BUTTON')return;
    var act=t.dataset.act,finish=t.dataset.finish;
    if(act==='close'){closeEditor();return;}
    if(finish){snapshot();c.finish=finish;}
    else if(act==='lock'){snapshot();c.locked=!c.locked;}
    else if(act==='earlier'||act==='later'){
      var j=app.editing+(act==='earlier'?-1:1);if(j<0||j>=state.cases.length)return;
      snapshot();state.cases.splice(app.editing,1);state.cases.splice(j,0,c);app.editing=j;
      changed();goBay(j);return;
    }else if(act==='remove'){
      if(state.cases.length===1)return;
      snapshot();c.shelves.forEach(function(r){state.cart=state.cart.concat(r);});
      state.cases.splice(app.editing,1);closeEditor();save();render();say('Bookcase removed. Undo brings it back.');return;
    }else return;
    changed();
  });
  wall.addEventListener('click',function(e){var p=e.target.closest&&e.target.closest('.plate');if(p)openEditor(+p.dataset.c);});
  $('addcase').onclick=function(){
    if(!app.books.length)return;snapshot();state.cases.push(newCase());save();render();
    openEditor(state.cases.length-1);goBay(state.cases.length-1);
  };
}
