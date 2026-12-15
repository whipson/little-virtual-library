/*
  Admiring the bookcases: after a while with no input, the top bar, the message line and the unshelved section's header fade
  away (body.idle, see styles.css), and come back at the next move, touch or key. Nothing moves on the page, so the shelves stay where they are.
  They stay put while anything is under way: an open panel, menu or dialog, a book or placard being dragged or edited, a typed-in box,
  selected books, or the style brush.
*/
import {screen} from './screen.js';
import {app} from './store.svelte.js';

export var IDLE_AFTER=10000;
var timer=0;
/* what the faded controls cover, to tell a touch that only wakes the page from one meant for the book underneath */
var HIDDEN='.bar,.hint,.cart-bar';

function busy(){
  var el=document.activeElement,tn=el&&el.tagName;
  return !!(app.drag||app.plDrag||app.plEdit||app.brush||app.styling||app.pending||app.editing||app.pulled||
    Object.keys(app.selected).length||tn==='INPUT'||tn==='SELECT'||tn==='TEXTAREA'||
    (screen.topbar&&screen.topbar.menuIsOpen())||
    document.querySelector('dialog[open],#detail:not([hidden]),#restyle:not([hidden]),#editor:not([hidden]),#adder:not([hidden]),#search:not([hidden])'));
}
function tick(){
  if(busy()){timer=setTimeout(tick,1000);return;}
  document.body.classList.add('idle');
}
/* Anything that counts as someone being there. Also called when a message is shown. */
export function wake(){
  document.body.classList.remove('idle');
  clearTimeout(timer);timer=setTimeout(tick,IDLE_AFTER);
}
function overHidden(x,y){
  return Array.prototype.some.call(document.querySelectorAll(HIDDEN),function(el){
    var r=el.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
  });
}
function touched(e){
  /* a touch on a control that is faded away only brings the controls back: it is not a press on what is hidden */
  var was=document.body.classList.contains('idle');
  wake();
  if(!was||!overHidden(e.clientX,e.clientY))return;
  e.stopPropagation();e.preventDefault();
  document.addEventListener('click',function stop(c){c.stopPropagation();c.preventDefault();document.removeEventListener('click',stop,true);},true);
  setTimeout(function(){document.removeEventListener('click',stop,true);},600);
}
export function setupIdle(){
  document.addEventListener('pointerdown',touched,true);
  ['pointermove','keydown','wheel'].forEach(function(t){document.addEventListener(t,wake,{passive:true,capture:true});});
  wake();
}
