import {disarmRestore} from './backup.js';
import {say} from './status.js';
import {app} from './store.svelte.js';
import {$} from './util.js';

/* ---------- menu ---------- */
export var menu=$('menu'), menuBtn=$('menubtn');
export function setMenu(open){
  menu.hidden=!open;menuBtn.setAttribute('aria-expanded',String(open));
  /* when the bar wraps, the button can sit near the left edge: slide the menu back on screen */
  if(open){menu.style.right='0';var over=8-menu.getBoundingClientRect().left;if(over>0)menu.style.right=-over+'px';}
  /* closing the menu drops a restore that was waiting to be confirmed */
  if(!open&&app.pending){disarmRestore();say('Restore cancelled.');}
}
/* ---------- instructions ---------- */
export var help=$('help');

export function setupMenu(){
  menuBtn.onclick=function(){setMenu(menu.hidden);};
  /* Choosing an action closes the menu. Restore stays open for its second click. */
  menu.addEventListener('click',function(e){var t=e.target.closest('button');if(t&&t.id!=='restore')setMenu(false);});
  document.addEventListener('pointerdown',function(e){if(!menu.hidden&&!e.target.closest('.menu-wrap'))setMenu(false);});
  /* focus the menu button first, so closing the pop-up returns there */
  $('helpbtn').onclick=function(){menuBtn.focus();help.showModal();};
  $('helpclose').onclick=function(){help.close();};
  /* a click on the dimmed surround closes it */
  help.addEventListener('click',function(e){
    var r=help.getBoundingClientRect();
    if(e.target===help&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))help.close();
  });
}
