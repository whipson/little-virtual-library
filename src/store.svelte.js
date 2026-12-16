/*
  The store: every value that changes and is shared between modules.
  Saved library data is changed only by the functions in actions.js.
*/
import {ADDED, CART_PREF} from './constants.js';

class App {
  /* the books: replaced as a whole, never edited in place */
  books=$state.raw([]);
  byId=$state.raw({});
  csvRows=$state.raw([]);
  csvText=$state.raw(null);
  added=$state.raw([]);
  /* undo history */
  undoStack=$state([]);
  /* view: zoom, the unshelved panel, and what is open or picked */
  S=$state(1);
  cartClosed=$state(false);
  /* the 3D room is showing */
  room=$state(false);
  pulled=$state(null);
  editing=$state(null);
  plEdit=$state(null);
  selected=$state({});
  anchor=$state(null);
  /* whether the panel for styling the selected books is open */
  styling=$state(false);
  /* the style brush: a copied style waiting to be given out (null when off), and the book that just took it, for a brief flash.
     Held in memory only; it is not part of the saved library */
  brush=$state(null);
  flash=$state(null);
  /* the book Search just went to: lit until the next click or key press (foundAt is when, to tell that click or key apart). Memory only */
  found=$state(null);
  foundAt=0;
  /* the gradient overlay: which thing the colour follows (a key of OVERLAYS, or null for none) and whether the colours are swapped.
     A way of looking at the library, so memory only, like the brush */
  overlay=$state(null);
  overlayFlip=$state(false);
  /* the status line, the bookcase nearest the middle, and a restore waiting to be confirmed */
  message=$state.raw({text:''});
  bay=$state(0);
  pending=$state.raw(null);
  /* in the book details: the line under the buttons, and a removal waiting for its second click */
  lastStatus=$state('');
  confirmRemove=$state(false);
  /* what a drag shows: the books lifted, the shelf aimed at, the drop gap, how many would be unshelved,
     the height the unshelved section keeps meanwhile, and a placard's move */
  /* changed one book at a time, so lifting a book does not redraw the others */
  dragging=$state({});
  aim=$state.raw(null);
  gap=$state.raw(null);
  unshelving=$state(0);
  cartHold=$state(0);
  plAim=$state.raw(null);
  /* who is signed in ({email} or null), and whether the sign-in code is idle, loading, ready or failed */
  user=$state.raw(null);
  account=$state('idle');
  /* sync: a line for the menu, two copies waiting for a choice, and whether another tab has moved on */
  sync=$state('');
  clash=$state.raw(null);
  stale=false;
  /* counts web fonts arriving, so that spines are measured again */
  fonts=$state(0);
  /* passing details of the current drawing and gestures: deliberately not reactive */
  rendered=false;
  drag=null;
  plDrag=null;
}
export var app=new App();

/* the layout: where everything stands, and each book's choices */
export var state=$state({cases:[],cart:[],variants:{},formats:{},heights:{},sizes:{},gaps:{},textures:{},designs:{},edits:{}});

/* a plain copy, with no reactive wrappers */
export function plain(value){return $state.snapshot(value);}

/* the screen sets this, so the store never touches the page */
export var hooks={saveFailed:function(){},saved:function(){}};

/* Books typed into the app are kept apart from the CSV, so importing again does not lose them. */
try{app.added=JSON.parse(localStorage.getItem(ADDED)||'[]').filter(function(o){return o&&o.Title&&o.Author;});}catch(e){app.added=[];}
/* whether the unshelved panel is folded away: a view preference, not part of the layout */
try{app.cartClosed=localStorage.getItem(CART_PREF)==='1';}catch(e){}
