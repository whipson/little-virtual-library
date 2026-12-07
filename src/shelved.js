/* What the shelves and the unshelved section have in common. */
import {app} from './store.svelte.js';

/* A CSV can repeat a Book Id, so the same book may stand twice: give each standing its own key. */
export function standing(ids){
  var seen=new Map();
  return ids.map(function(id){
    var n=seen.get(id)||0;seen.set(id,n+1);
    return {id:id,key:n?id+'\n'+n:id};
  });
}
/*
  Stand the drop gap among a row's books when the drag is aimed there (c is null for the unshelved section).
  The gap is moved on its own, so no book is moved while one of them is being dragged.
*/
export function placeGap(row,c,r){
  var g=app.gap;
  if(!g||g.c!==c||g.r!==r)return;
  var books=Array.prototype.filter.call(row.children,function(x){return x.classList.contains('book')&&!x.classList.contains('dragging');});
  row.insertBefore(g.el,books[g.index]||null);
}
