import {mount} from 'svelte';

import {setupAccount} from './account.js';
import {loadLibrary} from './actions.js';
import AddBook from './AddBook.svelte';
import BookcasePanel from './BookcasePanel.svelte';
import {setupBookcases} from './bookcases.js';
import BookPanel from './BookPanel.svelte';
import BrushBar from './BrushBar.svelte';
import Cart from './Cart.svelte';
import Clash from './Clash.svelte';
import {SIDEWAYS, UPRIGHT} from './constants.js';
import {wall} from './dom.js';
import {setupDrag} from './drag.js';
import Help from './Help.svelte';
import {setupKeys} from './keys.js';
import {setupOffline} from './offline.js';
import OverlayBar from './OverlayBar.svelte';
import {setupPinch} from './pinch.js';
import {setupPlacards} from './placards.js';
import {autoZoom, render} from './render.js';
import {setupRoom} from './room.js';
import {screen} from './screen.js';
import Search from './Search.svelte';
import SelectionPanel from './SelectionPanel.svelte';
import {setupIdle} from './idle.js';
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
mount(BrushBar,{target:body});
mount(OverlayBar,{target:body});
mount(Status,{target:body});
screen.help=mount(Help,{target:body});
screen.clash=mount(Clash,{target:body});
screen.detail=mount(BookPanel,{target:body});
mount(BookcasePanel,{target:body});
mount(SelectionPanel,{target:body});
screen.adder=mount(AddBook,{target:body});
screen.search=mount(Search,{target:body});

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
setupIdle();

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
  autoZoom();render();
  if(document.fonts){document.fonts.ready.then(redraw);document.fonts.addEventListener('loadingdone',function(){if(!app.drag&&!app.plDrag)redraw();});}
}
start();
setupRoom();
