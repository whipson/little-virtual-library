/*
  Measure after layout and shrink any text that overflows its box (font widths are only estimates).
  Books ask to be measured as they are drawn; they are then all measured in one pass.
*/
var waiting=new Set();

export function fitSoon(book){
  if(!waiting.size)queueMicrotask(fitNow);
  waiting.add(book);
}
export function fitNow(){
  if(!waiting.size)return;
  var todo=[];
  waiting.forEach(function(book){
    Array.prototype.forEach.call(book.querySelectorAll('span'),function(sp){
      var box=sp.parentNode,k=Math.min(1,(box.clientHeight-1)/sp.offsetHeight,(box.clientWidth-1)/sp.offsetWidth);
      if(box.children.length>1)k=Math.min(1,(box.clientWidth-1)/sp.offsetWidth,(box.clientHeight-1)/(sp.offsetHeight*box.children.length));
      if(k<1)todo.push([box.children.length>1?box:sp,k]);
    });
  });
  waiting.clear();
  var min=new Map();todo.forEach(function(t){min.set(t[0],Math.min(t[1],min.has(t[0])?min.get(t[0]):1));});
  min.forEach(function(k,el){el.style.fontSize=(parseFloat(el.style.fontSize)*k*.98)+'px';});
}
