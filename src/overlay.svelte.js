/*
  The gradient overlay: a colour wash over every book, from a gradient laid across one thing about them
  (date read, publication year or page count). Nothing here is saved; it is a way of looking at the library.

  Books are placed on the gradient by rank, not by raw value, so that a few very old or very long books
  do not squeeze everything else into one colour: the book in the middle of the library is the middle
  colour. The legend names the values at the quarter points, which is what keeps this honest.
  Ratings are the exception: they take only a few values, so they are spread evenly between the lowest and highest given.
*/
import {year} from './books.js';
import {app} from './store.svelte.js';

const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
/* Date Read as days since 1970, or null when it is blank or not a date (a CSV writes 2020/01/15, the Add book form 2020-01-15) */
export function readDay(text){
  const m=/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec(String(text||'').trim());
  if(!m)return null;
  const d=Date.UTC(+m[1],+m[2]-1,+m[3]);
  return isFinite(d)?Math.round(d/864e5):null;
}
function dayText(day,full){
  const d=new Date(day*864e5);
  return (full?d.getUTCDate()+' ':'')+MONTHS[d.getUTCMonth()]+' '+d.getUTCFullYear();
}
export const OVERLAYS={
  read:{name:'Date read',value:b=>readDay(b.read),short:v=>dayText(v,false),long:v=>'Read '+dayText(v,true)},
  pub:{name:'Publication year',value:b=>b.pub,short:v=>year(v),long:v=>'Published '+year(v)},
  pages:{name:'Page count',value:b=>b.pages,short:v=>String(v),long:v=>v+(v===1?' page':' pages')},
  /* a rating is one of ten half-star steps, so many books tie: it is spread evenly over the stars given instead of by rank,
     and 0 means not rated */
  rating:{name:'Rating',value:b=>b.rating>0?b.rating:null,linear:true,short:v=>String(+v.toFixed(2))+'★',long:v=>'Rated '+v+' of 5'}
};
export const OVERLAY_KEYS=Object.keys(OVERLAYS);

/* viridis, which stays readable in the lamplight and for colour-blind eyes: dark purple, blue, teal, green, yellow */
const STOPS=[[68,1,84],[59,82,139],[33,145,140],[94,201,98],[253,231,37]];
export function ramp(t,alpha){
  const x=Math.min(1,Math.max(0,t))*(STOPS.length-1),i=Math.min(STOPS.length-2,Math.floor(x)),f=x-i;
  const c=STOPS[i].map((v,k)=>Math.round(v+(STOPS[i+1][k]-v)*f));
  return alpha<1?'rgb('+c.join(' ')+' / '+alpha+')':'rgb('+c.join(',')+')';
}
/* how strongly the gradient covers a spine, and how a book with nothing to place is dimmed instead */
const WASH=.72, DIM='rgb(28 20 16 / .8)';
/* where the legend names a value: the lowest, the quarter points and the highest */
const QUARTERS=[0,.25,.5,.75,1];

/* nothing shown: one shared object, so the books do not redraw while the overlay is off */
const OFF={on:false,tints:new Map(),name:'',ticks:[],missing:0,count:0,css:''};

export function buildScale(key,books,flip){
  const o=OVERLAYS[key];
  if(!o)return OFF;
  const mine=[],values=[];
  for(const b of books){
    /* a CSV can repeat a Book Id: only the book that stands in the library is coloured */
    if(app.byId[b.id]!==b)continue;
    mine.push(b);
    values.push(o.value(b));
  }
  const sorted=values.filter(v=>v!==null).sort((a,b)=>a-b);
  const n=sorted.length;
  /* the first and last place a value holds in the sorted list: tied books share the middle of them */
  const first=new Map(),last=new Map();
  sorted.forEach((v,i)=>{if(!first.has(v))first.set(v,i);last.set(v,i);});
  const tints=new Map();
  const low=sorted[0],high=sorted[n-1];
  let missing=0;
  mine.forEach((b,i)=>{
    const v=values[i];
    if(v===null){missing++;tints.set(b.id,{colour:DIM,label:'No '+o.name.toLowerCase()});return;}
    let t=o.linear?(high>low?(v-low)/(high-low):.5):n<2?.5:(first.get(v)+last.get(v))/2/(n-1);
    if(flip)t=1-t;
    tints.set(b.id,{colour:ramp(t,WASH),label:o.long(v)});
  });
  const ticks=n?QUARTERS.map(q=>({at:q,text:o.short(o.linear?low+q*(high-low):sorted[Math.round(q*(n-1))])})):[];
  const css='linear-gradient(90deg,'+[0,.125,.25,.375,.5,.625,.75,.875,1].map(p=>ramp(flip?1-p:p,1)+' '+p*100+'%').join(',')+')';
  /* the bar always runs from the lowest value on the left to the highest on the right; flipping swaps the colours */
  return {on:true,tints,name:o.name,ticks,missing,count:n,css};
}

class Overlay{
  /* the colour each book takes, the legend's numbers, and how many books have nothing to place */
  scale=$derived.by(()=>buildScale(app.overlay,app.books,app.overlayFlip));
}
export const overlay=new Overlay();

export function setOverlay(key){app.overlay=OVERLAYS[key]?key:null;}
export function flipOverlay(){app.overlayFlip=!app.overlayFlip;}
