import {app, state} from './store.svelte.js';
import {hash, rng} from './util.js';

function parseCSV(t){
  var rows=[],row=[],f='',q=false,i,c;
  t=t.replace(/^﻿/,'');
  for(i=0;i<t.length;i++){
    c=t[i];
    if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++;}else q=false;}else f+=c;}
    else if(c==='"')q=true;
    else if(c===','){row.push(f);f='';}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&t[i+1]==='\n')i++;row.push(f);rows.push(row);row=[];f='';}
    else f+=c;
  }
  if(f!==''||row.length){row.push(f);rows.push(row);}
  return rows.filter(function(r){return r.some(function(x){return x.trim()!=='';});});
}
function norm(s){return s.toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').trim();}
function num(v){var n=parseFloat(v);return isFinite(n)?n:null;}
export function readRecords(text){
  var rows=parseCSV(text),head=(rows.shift()||[]).map(function(h){return h.trim();});
  var need=['Title','Spine Title','Author','Publication Year','Page Count','Date Read','Star Rating'];
  var miss=need.filter(function(n){return head.indexOf(n)<0;});
  if(miss.length)throw new Error('Missing column(s): '+miss.join(', '));
  if(!rows.length)throw new Error('The file has no books.');
  return rows.map(function(r){var o={};head.forEach(function(h,i){o[h]=(r[i]||'').trim();});return o;});
}
/* for a book with no Spine Title of its own: the title without its subtitle. The space keeps times and names such as 3:10 whole */
export function shortTitle(t){return t.split(/\s*:\s/)[0]||t;}
export function titleKey(o){return norm(o.Title)+'|'+norm(o.Author);}
/* The details that can be edited: the ones the Add book form asks for. */
export var FIELDS=['Title','Spine Title','Author','Publication Year','Page Count','Date Read','Star Rating'];
/* The CSV rows, then any hand-added book the CSV does not have yet.
   Edits are laid over each record. A book keeps the id and key of the record as it came, so it stays where it is, looking as it did. */
export function buildBooks(csv){
  var inCSV={};csv.forEach(function(o){inCSV[titleKey(o)]=1;});
  var mine=app.added.filter(function(o){return !inCSV[titleKey(o)];});
  var recs=csv.concat(mine);
  /* the median comes from the CSV where there is one, so adding a book does not resize others */
  var known=(csv.length?csv:mine).map(function(o){return num(o['Page Count']);}).filter(function(n){return n>0;}).sort(function(a,b){return a-b;});
  var m=known.length>>1, median=!known.length?300:(known.length%2?known[m]:(known[m-1]+known[m])/2);
  var seen={};
  function unique(k){seen[k]=(seen[k]||0)+1;return seen[k]>1?k+'#'+seen[k]:k;}
  return recs.map(function(o,i){
    var key=unique('t:'+norm(o.Title)+'|'+norm(o.Author)), id=o['Book Id']?'g:'+o['Book Id']:key;
    /* a hand-added book that later arrives in the CSV gains a Book Id: its edits are still under the key */
    var rec=o, edit=state.edits[id]||state.edits[key];
    if(edit)o=Object.assign({},rec,edit);
    var pages=num(o['Page Count']);
    if(!(pages>0))pages=null;
    var r=rng(hash(key+'size'));
    return {
      id:id, key:key, added:i>=csv.length, rec:rec,
      title:o.Title, spine:(edit&&edit.Title&&edit['Spine Title']===undefined?'':o['Spine Title'])||shortTitle(o.Title), author:o.Author,
      pub:num(o['Publication Year']), pages:pages, sizePages:pages||median,
      read:o['Date Read'], rating:num(o['Star Rating']),
      w:Math.round((11+(pages||median)*.052)*2)/2,
      h:Math.round((164+r()*38)*2)/2
    };
  });
}
export function setBooks(list){var byId={};list.forEach(function(b){byId[b.id]=b;});app.byId=byId;app.books=list;}
export function year(y){return y===null?'Unknown':(y<0?(-y)+' BCE':String(y));}
export function stars(n){
  if(n===null||n===0)return 'Not rated';
  return '<div class="stars" role="img" aria-label="'+n+' out of 5">★★★★★<span aria-hidden="true" style="width:'+(n/5*100)+'%">★★★★★</span></div>';
}
