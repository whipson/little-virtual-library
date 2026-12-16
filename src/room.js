/* The 3D room: whether to show it, and loading it when first wanted. The flat shelves are always there underneath. */
import {say} from './status.js';
import {app} from './store.svelte.js';

/* per device, and not part of the library: nothing here is backed up or synced */
const PREF='virtual-library-view';
let mod=null, loading=null;

export function canRoom(){
  try{return !!document.createElement('canvas').getContext('webgl2');}catch(e){return false;}
}
async function open(){
  if(!mod){
    loading=loading||import('./three/view.js').then(m=>{m.setupThree();return m;});
    try{mod=await loading;}catch(e){loading=null;console.warn('3D room',e);say('The 3D room could not start, so here are the flat shelves.');return;}
  }
  mod.setOn(true);
}
export function toggleRoom(){
  const on=!app.room;
  try{localStorage.setItem(PREF,on?'room':'flat');}catch(e){}
  if(on)open();else mod.setOn(false);
}
/* index.html hides the flat shelves before they are first drawn, so they do not show ahead of the room */
const WAIT=8000; /* a load that stalls should not leave the page blank */
function reveal(){document.body.classList.remove('opening');}
export function setupRoom(){
  let want=null;
  try{want=localStorage.getItem(PREF);}catch(e){}
  if(want==='flat'||!canRoom()){reveal();return;}
  const timer=setTimeout(reveal,WAIT);
  open().finally(()=>{clearTimeout(timer);reveal();});
}
