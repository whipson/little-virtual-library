/*
  Searching the library by title, author or both, and going to the book that was picked.
  The panel itself is Search.svelte.
*/
import {setCartClosed} from './actions.js';
import {closeEditor} from './bookcases.js';
import {closeDetail} from './detail.js';
import {scroller} from './dom.js';
import {locate} from './layout.js';
import {bookEl, render} from './render.js';
import {clearSelection} from './selection.js';
import {app} from './store.svelte.js';

/* Letters and digits only, lower case, accents dropped, apostrophes dropped (so "enders" finds "Ender's"). */
export function plainText(s){
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()
    .replace(/['’‘`]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
/* what a book is searched on: its title and author, plain */
const searched=new WeakMap();
function text(book){
  let t=searched.get(book);
  if(t===undefined){t=plainText(book.title)+' | '+plainText(book.author);searched.set(book,t);}
  return t;
}

/*
  The books that match, best first. Every word typed has to appear somewhere in the title or the author, so
  "dickens expectations" finds Great Expectations by Charles Dickens, and a single word finds either kind.
  Parts of words match too, so results appear while typing. Better matches come first: the words as typed
  one after another, then every word starting a word, then the rest; then by title.
*/
export function findBooks(query,books){
  const q=plainText(query);
  if(!q)return [];
  const words=q.split(' ');
  const hits=[];
  for(const book of books){
    /* a CSV can repeat a Book Id: only the book the library stands on is offered */
    if(app.byId[book.id]!==book)continue;
    const t=text(book),at=' '+t.replace(' | ',' ')+' ';
    if(!words.every(w=>at.includes(w)))continue;
    const rank=at.includes(' '+q)?0:words.every(w=>at.includes(' '+w))?1:2;
    hits.push({book,rank});
  }
  hits.sort((a,b)=>a.rank-b.rank||a.book.title.localeCompare(b.book.title)||a.book.author.localeCompare(b.book.author));
  return hits.map(h=>h.book);
}

/* Show a book: unfold the unshelved section if it is there, bring the book to the middle of the window and light it up.
   Nothing is opened, so no panel covers it; the light stays until the next click or key press (see clearFound in keys.js). */
export function focusBook(id){
  const book=app.byId[id];
  if(!book)return;
  const shelved=!!locate(id);
  clearSelection();
  if(!shelved&&app.cartClosed)setCartClosed(false);
  app.anchor=id;
  closeDetail();closeEditor();
  app.found=id;app.foundAt=performance.now();
  render();
  const el=bookEl(id);
  if(!el)return;
  if(shelved)centre(el);
  else el.scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'});
}

/* Scroll the wall so the book sits in the middle of the window (as near as the ends of the wall allow). */
function centre(el){
  const view=scroller.getBoundingClientRect(),r=el.getBoundingClientRect();
  scroller.scrollBy({
    left:r.left+r.width/2-(view.left+view.right)/2,
    top:r.top+r.height/2-(view.top+view.bottom)/2,
    behavior:'smooth'
  });
}
