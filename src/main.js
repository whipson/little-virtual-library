import {mount} from 'svelte';

import {setupAccount} from './account.js';
import {loadLibrary} from './actions.js';
import AddBook from './AddBook.svelte';
import BookcasePanel from './BookcasePanel.svelte';
import {setupBookcases} from './bookcases.js';
import BookPanel from './BookPanel.svelte';
import Cart from './Cart.svelte';
import Clash from './Clash.svelte';
import {SIDEWAYS, UPRIGHT} from './constants.js';
import {frieze, wall} from './dom.js';
import {setupDrag} from './drag.js';
import Help from './Help.svelte';
import {setupKeys} from './keys.js';
import {setupOffline} from './offline.js';
import {setupPinch} from './pinch.js';
import {setupPlacards} from './placards.js';
import {autoZoom, render} from './render.js';
import {screen} from './screen.js';
import SelectionPanel from './SelectionPanel.svelte';
import {setupSelection} from './selection.js';
import {setupSync} from './sync.js';
import {say} from './status.js';
import Status from './Status.svelte';
import {app, hooks} from './store.svelte.js';
import TopBar from './TopBar.svelte';
import {setupWalk} from './walk.js';
import Wall from './Wall.svelte';

hooks.saveFailed=function(){say('Could not save the layout in this browser.');};

/* The components, each put where it sits in the page. */
var body=document.body, room=document.querySelector('main');
mount(Wall,{target:wall});
mount(Cart,{target:body,anchor:room.nextSibling});
screen.topbar=mount(TopBar,{target:body,anchor:room});
mount(Status,{target:body});
screen.help=mount(Help,{target:body});
screen.clash=mount(Clash,{target:body});
screen.detail=mount(BookPanel,{target:body});
mount(BookcasePanel,{target:body});
mount(SelectionPanel,{target:body});
screen.adder=mount(AddBook,{target:body});

/* Listeners are attached in this order; several share an event, so keep it. */
setupWalk();
setupBookcases();
setupPlacards();
setupSelection();
setupDrag();
setupKeys();
setupPinch();
setupOffline();
setupSync();
setupAccount();

/* ---------- boot ---------- */
var resizeT=0, width=window.innerWidth;
window.addEventListener('resize',function(){clearTimeout(resizeT);resizeT=setTimeout(function(){
  /* turning a phone changes the width, so fit again; its toolbars sliding away change only the height */
  if(window.innerWidth!==width&&(window.matchMedia(UPRIGHT).matches||window.matchMedia(SIDEWAYS).matches))autoZoom();
  width=window.innerWidth;render();
},150);});
/* web fonts change how wide text is: draw and measure the spines again */
function redraw(){app.fonts++;render();}
function start(){
  var problem=loadLibrary();
  if(problem)say(problem);
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="360" height="92"><rect width="360" height="92" fill="#2b201b"/>'+
    '<path d="M140 92V40a40 40 0 0 1 80 0V92Z" fill="#2e2a44" stroke="#8f7352" stroke-width="4"/>'+
    '<path d="M180 0V92M140 62H220" stroke="#8f7352" stroke-width="2" fill="none"/>'+
    '<circle cx="160" cy="46" r="7" fill="#f0d9ae"/><circle cx="162" cy="44" r="6" fill="#2e2a44"/>'+
    '<circle cx="198" cy="30" r="1.4" fill="#f0d9ae"/><circle cx="206" cy="52" r="1.2" fill="#f0d9ae"/><circle cx="170" cy="76" r="1.2" fill="#f0d9ae"/><circle cx="200" cy="78" r="1.5" fill="#f0d9ae"/></svg>';
  frieze.style.backgroundImage='url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
  autoZoom();render();
  if(document.fonts){document.fonts.ready.then(redraw);document.fonts.addEventListener('loadingdone',function(){if(!app.drag&&!app.plDrag)redraw();});}
}
start();
