/* The 3D room. The app still lays the library out in the (hidden) page; this reads that layout, builds the room
   from it, and sends taps and drags back through the app's own actions. */
import * as THREE from 'three';
import './three.css';
import {flushSync} from 'svelte';

import {setPlacard} from '../actions.js';
import {closeEditor} from '../bookcases.js';
import {brushApply} from '../brush.js';
import {closeDetail, openDetail} from '../detail.js';
import {coverHTML} from '../cover.js';
import {liftFromRoom, room as dragRoom} from '../drag.js';
import {hasRoomFor, locate, placardAt, PLACARD_MAX} from '../layout.js';
import {autoZoom, fitTitles, flatZoom, render} from '../render.js';
import {screen as panels} from '../screen.js';
import {plRoom} from '../placards.js';
import {clearSelection, selectClick, selection} from '../selection.js';
import {app, state} from '../store.svelte.js';
import {three} from '../walk.js';
import {paint} from './paint.js';

const U=.01, DEPTH=1.7, TEX=Math.min(devicePixelRatio,2)>1.4?2:1.6;
const $=id=>document.getElementById(id);
let renderer,scene,camera,host,room,furniture,bookGroup,hints,marker,slotMark,dirty=true,active=false;
const books=new Map();
const TOUCH=matchMedia('(pointer:coarse)').matches;
let cases=[], shelves=[], size={w:6,h:5}, tall=5;
const cam={x:0,y:2.5,lean:0}, at={x:0,y:2.5,lean:0};
let lastFound=null, started=false;

const std=o=>new THREE.MeshLambertMaterial(o);
const clothMats=new Map();
function cloth(colour){let m=clothMats.get(colour);if(!m){m=std({color:new THREE.Color(colour)});clothMats.set(colour,m);}return m;}
let paper;
function texture(canvas){
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t;
}
/* A book's picture holds its spine in the left four fifths, then a patch of board colour and a patch of paper. A book on
   the shelf is one box drawn in one go from that picture; only a book taken out gets a second look, with its cover. */
const SPINE=.8,PAPER='#e4d7ba';
/* faces in BoxGeometry's order: +x (front cover), -x, +y (pages), -y, +z (spine), -z */
function box(patches){
  const g=new THREE.BoxGeometry(1,1,1),uv=g.attributes.uv;
  for(let v=0;v<24;v++){
    const f=v>>2;
    if(f===4)uv.setX(v,uv.getX(v)*SPINE);
    else if(patches)uv.setXY(v,f===2?.95:.85,.5);
  }
  return g;
}
const flat=(()=>{const g=box(true);g.clearGroups();return g;})();
const unit=(()=>{
  const g=box(false),ix=g.index.array,face=i=>Array.from(ix.slice(i*6,i*6+6));
  g.setIndex([...face(4),...face(0),...face(2),...face(1),...face(3),...face(5)]);
  g.clearGroups();g.addGroup(0,6,0);g.addGroup(6,6,1);g.addGroup(12,6,2);g.addGroup(18,18,3);
  return g;
})();
function atlas(spine,colour){
  const c=document.createElement('canvas');c.width=Math.ceil(spine.width/SPINE);c.height=spine.height;
  const g=c.getContext('2d');g.fillStyle=colour;g.fillRect(0,0,c.width,c.height);
  g.drawImage(spine,0,0,c.width*SPINE,c.height);
  g.fillStyle=PAPER;g.fillRect(c.width*.9,0,c.width*.1,c.height);
  return c;
}

/* ---------- reading the page's layout ---------- */
function rel(el,base){const r=el.getBoundingClientRect(),b=base.getBoundingClientRect();return {x:r.left-b.left,y:r.top-b.top,w:r.width,h:r.height};}

/* a piece of furniture: a box wearing a painting of the element it stands for */
function slab(el,base,opts){
  const r=rel(el,base);if(!r.w||!r.h)return null;
  const {z=0,depth=DEPTH,flat=false,glass=false}=opts||{};
  const colour=getComputedStyle(el).backgroundColor;
  const side=std({color:colour==='rgba(0, 0, 0, 0)'?'#5a3a22':new THREE.Color(colour.replace(/rgba\(([^,]+,[^,]+,[^,]+),[^)]+\)/,'rgb($1)'))});
  const front=std({color:'#fff',transparent:true,alphaTest:.02});
  front.visible=false;
  if(glass){side.transparent=true;side.opacity=.4;}
  const mesh=new THREE.Mesh(flat?new THREE.PlaneGeometry(r.w*U,r.h*U):new THREE.BoxGeometry(r.w*U,r.h*U,depth),flat?front:[side,side,side,side,front,side]);
  mesh.position.set((r.x+r.w/2)*U,size.h-(r.y+r.h/2)*U,z);
  furniture.add(mesh);
  const gen=furniture.userData.gen;
  paint(el,TEX).then(c=>{if(gen!==furniture.userData.gen)return;front.map=texture(c);renderer.initTexture(front.map);front.visible=true;front.needsUpdate=true;dirty=true;});
  return mesh;
}
function clear(group){
  group.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();for(const m of [].concat(o.material)){m.map&&m.map.dispose();m.dispose();}});
  group.clear();
}
let furnitureSig='';
function buildFurniture(wall,found){
  const sig=JSON.stringify(state.cases.map(c=>[c.name,c.material,c.finish,c.trim,c.width,c.shelves.length,c.locked,c.noPlate,c.placards]))+app.fonts+'|'+size.w+'x'+size.h;
  if(sig===furnitureSig)return;
  furnitureSig=sig;clear(furniture);buildHints(wall);furniture.userData.gen=(furniture.userData.gen||0)+1;
  found.forEach(el=>{
    const body=el.querySelector('.body'),b=rel(body,wall),glass=el.classList.contains('glass');
    slab(body,wall,{z:-DEPTH/2,depth:.08});
    el.querySelectorAll('.side').forEach(s=>slab(s,wall,{}));
    el.querySelectorAll('.plank').forEach(p=>slab(p,wall,{glass}));
    el.querySelectorAll('.plate-row').forEach(p=>slab(p,wall,{depth:DEPTH+.06}));
    el.querySelectorAll('.plate:not(.bare)').forEach(p=>slab(p,wall,{z:DEPTH/2+.05,flat:true}));
    el.querySelectorAll('.crown,.dentil,.plinth').forEach(p=>slab(p,wall,{depth:DEPTH+(p.classList.contains('dentil')?.08:.22),z:.04}));
    el.querySelectorAll('.pediment,.corbel').forEach(p=>slab(p,wall,{z:DEPTH/2+.1,flat:true}));
    el.querySelectorAll('.slot .placard').forEach(p=>{
      const m=slab(p,wall,{z:DEPTH/2+.06,flat:true}),d=p.parentNode.dataset;
      if(m)m.userData.slot=slotKey(d.c,d.r,d.s);
    });
  });
}

/* ---------- shelf placards ---------- */
const slotKey=(c,r,slot)=>c+' '+r+' '+slot;
/* the faint "+" on each free slot: shown while there is activity, as on the flat shelves, and brightest under the mouse */
let plus=null,hovered='';
function plusPicture(){
  const c=document.createElement('canvas');c.width=112;c.height=64;
  const g=c.getContext('2d');g.fillStyle='rgba(246,221,164,.9)';g.beginPath();g.roundRect(0,0,112,64,8);g.fill();
  g.strokeStyle='#2a1d05';g.lineWidth=6;g.beginPath();g.moveTo(56,14);g.lineTo(56,50);g.moveTo(38,32);g.lineTo(74,32);g.stroke();
  return c;
}
function buildHints(wall){
  plus=plus||texture(plusPicture());
  for(const m of hints.children){m.geometry.dispose();m.material.dispose();}
  hints.clear();
  for(const el of wall.querySelectorAll('.slot')){
    if(!el.querySelector('.add'))continue;
    const r=rel(el,wall),d=el.dataset;
    const m=new THREE.Mesh(new THREE.PlaneGeometry(.28,.16),new THREE.MeshBasicMaterial({map:plus,transparent:true,opacity:0,depthWrite:false}));
    m.position.set((r.x+r.w/2)*U,size.h-(r.y+r.h/2)*U,DEPTH/2+.06);m.visible=false;m.userData.slot=slotKey(d.c,d.r,d.s);
    hints.add(m);
  }
}
/* the slot at (x, y) on the screen: a band along the front edge of a shelf board, a finger deep */
function slotAt(x,y){
  const view=host.getBoundingClientRect();
  if(x<view.left||x>=view.right||y<view.top||y>=view.bottom)return null;
  const p=onFront(x,y,DEPTH/2);if(!p)return null;
  for(const s of shelves)if(p.x>=s.x&&p.x<=s.x+s.w&&p.y>s.y+s.h-2&&p.y<s.y+s.h+22)return {c:s.c,r:s.r,slot:Math.max(0,Math.min(2,Math.floor((p.x-s.x)/s.w*3))),shelf:s};
  return null;
}
/* where a carried placard would hang, amber if it can and red if another is there */
function showSlot(to){
  slotMark.visible=!!to;dirty=true;
  if(!to)return;
  const s=shelves.find(s=>s.c===to.c&&s.r===to.r),w=s.w/3;
  slotMark.material.color.set(to.taken?'#e2573f':'#ffcf7a');
  slotMark.position.set((s.x+w*(to.slot+.5))*U,size.h-(s.y+s.h+8)*U,DEPTH/2+.08);slotMark.scale.set(w*U*.96,.2,1);
}
/* how many screen pixels a unit of the page covers at the shelf fronts */
const onScreen=()=>host.clientHeight*U/(2*tan()*(at.dist-DEPTH/2));

/* ---------- books ---------- */
function makeBook(id){
  const mat=std({color:'#fff',emissive:'#ffcf7a',emissiveIntensity:0});
  const mesh=new THREE.Mesh(flat,mat);mesh.userData={id,mat,coverMat:null,colour:'#444',sig:'',v:0,t:0,fresh:true,target:new THREE.Vector3(),size:new THREE.Vector3(),spin:0};
  bookGroup.add(mesh);books.set(id,mesh);return mesh;
}
function takeOut(mesh,out){
  const u=mesh.userData;if(out===!!u.coverMat)return;
  if(out){
    u.coverMat=std({color:u.colour,emissive:'#ffcf7a',emissiveIntensity:0});
    mesh.geometry=unit;mesh.material=[u.mat,u.coverMat,paper,cloth(u.colour)];
  }else{
    u.coverMat.map?.dispose();u.coverMat.dispose();u.coverMat=null;
    mesh.geometry=flat;mesh.material=u.mat;
  }
  u.cover='';
}
function dress(mesh,el){
  const u=mesh.userData,sig=el.getAttribute('style')+el.innerHTML+el.className.replace(/\b(pulled|found|selected|flash|edge|dragging)\b/g,'')+app.fonts;
  if(sig===u.sig)return;
  u.sig=sig;const v=++u.v;
  const colour=getComputedStyle(el).backgroundColor;
  u.colour=colour;
  if(!u.mat.map)u.mat.color.set(colour);
  takeOut(mesh,false);
  queue.push({mesh,el,v});pump();
}
/* paint a few spines at a time, so a big library does not freeze the page */
const queue=[];let pumping=0;
const u=mesh=>mesh.userData;
function pump(){
  while(pumping<6&&queue.length){
    const {mesh,el,v}=queue.shift();if(mesh.userData.v!==v||!el.isConnected)continue;
    pumping++;
    paint(el,TEX).then(c=>{
      if(mesh.userData.v!==v)return;
      const m=u(mesh).mat;if(m.map)m.map.dispose();m.map=texture(atlas(c,u(mesh).colour));m.color.set('#fff');m.needsUpdate=true;dirty=true;
      /* hand it to the graphics chip now, not the first time it scrolls into view */
      renderer.initTexture(m.map);
    }).catch(e=>console.warn('spine',e)).finally(()=>{pumping--;setTimeout(pump,0);});
  }
}
async function dressCover(mesh){
  const u=mesh.userData,b=app.byId[u.id];if(!b)return;
  const html=coverHTML(b),key=html+app.fonts;if(u.cover===key)return;
  u.cover=key;
  const hold=document.createElement('div');hold.className='cover-hold';hold.innerHTML=html;document.body.appendChild(hold);
  try{
    void hold.offsetWidth;
    await document.fonts.ready;
    fitTitles(hold);
    const c=await paint(hold.querySelector('.cover'),4);
    if(u.cover===key&&u.coverMat){const m=u.coverMat;if(m.map)m.map.dispose();m.map=texture(c);m.color.set('#fff');m.needsUpdate=true;dirty=true;}
  }finally{hold.remove();}
}

function sync(){
  if(!active)return;
  const wall=$('wall'),caseEls=Array.from(wall.querySelectorAll('.case'));
  const wr=wall.getBoundingClientRect();
  size={w:wr.width*U,h:wr.height*U};
  cases=caseEls.map(el=>rel(el,wall));
  shelves=Array.from(wall.querySelectorAll('.shelf')).map(el=>{
    const r=rel(el.querySelector('.books'),wall);return {c:+el.dataset.c,r:+el.dataset.r,x:r.x,y:r.y,w:r.w,h:r.h,el};});
  tall=cases.length?size.h-Math.min(...cases.map(c=>c.y))*U:size.h;
  buildFurniture(wall,caseEls);

  const seen=new Set();
  const stand=(el,x,y,w,h,z)=>{
    const id=el.dataset.id;if(seen.has(id))return;seen.add(id);
    const mesh=books.get(id)||makeBook(id),u=mesh.userData;
    const hu=h*U,d=Math.min(DEPTH-.25,hu*.626);
    u.size.set(w*U*.985,hu,d);mesh.scale.copy(u.size);
    u.target.set(x*U+w*U/2,y+hu/2,z-d/2);u.el=el;
    u.found=el.classList.contains('found');u.selected=el.classList.contains('selected');u.flash=el.classList.contains('flash');u.tinted=el.classList.contains('tinted');
    if(u.fresh){mesh.position.copy(u.target);u.fresh=false;}
    dress(mesh,el);
  };
  /* only shelved books stand in the room: unshelved ones stay in their section of the page, below it */
  for(const s of shelves)for(const el of s.el.querySelectorAll('.book:not(.ghost)')){
    const r=rel(el,wall);stand(el,r.x,size.h-(r.y+r.h)*U,r.w,r.h,DEPTH/2-.04);
  }
  for(const [id,mesh] of books)if(!seen.has(id)){bookGroup.remove(mesh);takeOut(mesh,false);mesh.userData.mat.map?.dispose();mesh.userData.mat.dispose();books.delete(id);}

  /* Search, or anything else that lights a book, brings the camera to it */
  if(app.found&&app.found!==lastFound){const m=books.get(app.found);if(m){cam.x=m.userData.target.x;cam.y=m.userData.target.y;cam.lean=.6;}}
  lastFound=app.found;
  if(!started&&cases.length){started=true;cam.x=at.x=(cases[0].x+cases[0].w/2)*U;cam.y=at.y=tall/2;}
  clamp();dirty=true;
}

/* ---------- camera ---------- */
const tan=()=>Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
function farDistance(){
  const widest=Math.max(4,...cases.map(c=>c.w*U));
  return Math.max((tall+1.1)/2/tan(),(widest+.5)/2/(tan()*camera.aspect))+DEPTH/2;
}
function left(){return cases[0]?(cases[0].x+cases[0].w/2)*U:0;}
function right(){const c=cases[cases.length-1];return c?(c.x+c.w/2)*U:0;}
function clamp(){
  cam.lean=Math.max(0,Math.min(1,cam.lean));
  /* leaning in gives room to either side of the end bookcases, as it does above and below */
  const aside=c=>c?c.w*U/2*cam.lean:0,lo=left()-aside(cases[0]),hi=Math.max(left(),right())+aside(cases[cases.length-1]);
  cam.x=Math.max(lo,Math.min(hi,cam.x));
  const spare=tall/2*cam.lean+.3;
  cam.y=Math.max(tall/2-spare,Math.min(tall/2+spare,cam.y));
}
function goCase(i){const c=cases[Math.max(0,Math.min(cases.length-1,i))];if(c){cam.x=(c.x+c.w/2)*U;cam.y=tall/2;cam.lean=0;closeDetail();}}
function nearest(){let best=0;cases.forEach((c,i)=>{if(Math.abs((c.x+c.w/2)*U-cam.x)<Math.abs((cases[best].x+cases[best].w/2)*U-cam.x))best=i;});return best;}

/* where the camera stands for a given view */
function aimCamera(v){
  const far=farDistance();v.dist=far+(Math.min(far,5.2+DEPTH/2)-far)*v.lean;
  camera.position.set(v.x,v.y+.35*(1-v.lean*.5),v.dist);camera.lookAt(v.x,v.y,0);camera.updateMatrixWorld();
}
/* Lean in or out with whatever is at (x, y) on the screen staying there, the middle of the view if not said. Two
   fingers that have travelled give where they were too, and what was under them follows. */
function leanBy(by,x,y,wasX=x,wasY=y){
  if(x===undefined){const r=host.getBoundingClientRect();x=wasX=r.left+r.width/2;y=wasY=r.top+r.height/2;}
  aimCamera(at);const was=onFront(wasX,wasY);
  cam.lean=Math.max(0,Math.min(1,cam.lean+by));
  aimCamera({x:cam.x,y:cam.y,lean:cam.lean});const now=onFront(x,y);
  if(was&&now){cam.x+=was.v.x-now.v.x;cam.y+=was.v.y-now.v.y;}
  clamp();aimCamera(at);dirty=true;
}

const cartRow=()=>$('cartbooks');
function layoutHost(){
  /* the unshelved section is the flat shelves' own, drawn at the size it has there */
  const zoom=String(flatZoom());if(cartRow().style.zoom!==zoom)cartRow().style.zoom=zoom;
  const r=document.querySelector('main').getBoundingClientRect();
  Object.assign(host.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
  $('threeui').style.top=(r.bottom-44)+'px';
  if(r.width&&r.height){renderer.setSize(r.width,r.height);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();dirty=true;}
}

/* Where a held book goes: the middle of whatever the panel leaves clear, and how much to shrink it. A small gap means
   standing it far off, which when leaning in is behind the shelves; so it comes no farther than just in front of them,
   made smaller by the same measure, and looks the same size. */
function spot(mesh){
  const view=host.getBoundingClientRect(),panel=panels.detail&&panels.detail.element();
  let x0=0,y0=0,x1=view.width,y1=view.height;
  if(panel&&!panel.hidden){
    const p=panel.getBoundingClientRect();
    if(p.width>view.width*.8)y1=Math.max(120,p.top-view.top);else x1=Math.max(160,p.left-view.left);
  }
  const cx=(x0+x1)/2/view.width*2-1,cy=1-(y0+y1)/2/view.height*2;
  const big=mesh.userData.size,share=Math.min(.78*(y1-y0)/view.height,.85*(x1-x0)/view.height*big.y/big.z);
  const far=big.y/(2*tan()*share),fit=Math.min(1,(at.dist-DEPTH/2-.25)/(far+big.z/2)),d=far*fit;
  return {at:new THREE.Vector3(cx*d*tan()*camera.aspect,cy*d*tan(),-d).applyMatrix4(camera.matrixWorld),fit};
}

/* ---------- pointer ---------- */
const ray=new THREE.Raycaster(),pointers=new Map();
function aim(x,y){const r=host.getBoundingClientRect();ray.setFromCamera({x:(x-r.left)/r.width*2-1,y:1-(y-r.top)/r.height*2},camera);}
function pickBook(x,y){aim(x,y);const hit=ray.intersectObjects([...bookGroup.children,...furniture.children],false)[0];return hit&&hit.object.userData.id?hit.object:null;}
/* a point of the shelf fronts, in the page's own pixels */
function onFront(x,y,z=DEPTH/2-.04){
  aim(x,y);const p=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,0,1),-z),new THREE.Vector3());
  return p?{x:p.x/U,y:(size.h-p.y)/U,v:p}:null;
}
let press=null,pinch=0,mid=null,aimed=null;
const middle=(a,b)=>({x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2});
/* momentum: a swipe let go of while still moving carries on and slows, as scrolling does on a phone */
let glide=null,trail=[];
const FRICTION=2.2,WINDOW=100,STILL=70;
function fling(t){
  const a=trail.find(s=>t-s.t<=WINDOW),b=trail[trail.length-1];
  if(!a||a===b||t-b.t>STILL)return;
  const sec=Math.max(16,t-a.t)/1000,cap=v=>Math.max(-45,Math.min(45,v));
  glide={vx:cap((b.x-a.x)/sec),vy:cap((b.y-a.y)/sec),x:cam.x,y:cam.y};
}
function coast(dt){
  /* anything else that moves the view (a button, the wheel, search) takes over */
  if(cam.x!==glide.x||cam.y!==glide.y){glide=null;return;}
  const left_=Math.exp(-dt*FRICTION),wx=cam.x+glide.vx*(1-left_)/FRICTION,wy=cam.y+glide.vy*(1-left_)/FRICTION;
  cam.x=wx;cam.y=wy;clamp();at.x=cam.x;at.y=cam.y;
  glide.vx=cam.x===wx?glide.vx*left_:0;glide.vy=cam.y===wy?glide.vy*left_:0;glide.x=cam.x;glide.y=cam.y;
  if(Math.hypot(glide.vx,glide.vy)<.12)glide=null;
}
function down(e){
  if(e.button>0||app.drag)return;
  renderer.domElement.setPointerCapture?.(e.pointerId);pointers.set(e.pointerId,e);
  if(app.plDrag?.started)return;
  if(pointers.size===2){app.plDrag=null;if(press){clearTimeout(press.timer);press.moved=true;press.pinched=true;}trail=[];const [a,b]=[...pointers.values()];pinch=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);mid=middle(a,b);return;}
  const caught=!!glide&&Math.hypot(glide.vx,glide.vy)>.8;glide=null;trail=[];
  const mesh=pickBook(e.clientX,e.clientY);
  /* a placard can be picked up: placards.js carries it from the first move */
  const slot=!mesh&&slotAt(e.clientX,e.clientY);
  const placard=slot&&$('wall').querySelector(`.slot[data-c="${slot.c}"][data-r="${slot.r}"][data-s="${slot.slot}"] .placard`);
  if(placard)app.plDrag={c:slot.c,r:slot.r,slot:slot.slot,el:placard,sx:e.clientX,sy:e.clientY,x:e.clientX,y:e.clientY,started:false,to:null};
  press={caught,t:e.timeStamp,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,mesh,moved:false,touch:e.pointerType==='touch',timer:0,range:e.shiftKey,toggle:e.ctrlKey||e.metaKey};
  if(mesh&&press.touch&&!caught)press.timer=setTimeout(()=>{if(press&&!press.moved&&app.pulled!==press.mesh.userData.id){navigator.vibrate?.(10);lift(press.x,press.y);}},320);
}
function move(e){
  if(!pointers.has(e.pointerId)){
    if(e.pointerType==='mouse'){
      const book=pickBook(e.clientX,e.clientY),slot=!book&&slotAt(e.clientX,e.clientY);
      hovered=slot?slotKey(slot.c,slot.r,slot.slot):'';
      renderer.domElement.style.cursor=book||slot?'pointer':'grab';dirty=true;
    }
    return;
  }
  pointers.set(e.pointerId,e);
  if(pointers.size===2){
    const [a,b]=[...pointers.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),m=middle(a,b);
    leanBy((d-pinch)/250,m.x,m.y,mid.x,mid.y);pinch=d;mid=m;
    Object.assign(at,cam);return;
  }
  if(!press||app.drag||app.plDrag)return;
  if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>(press.touch?9:5)&&!press.moved){
    press.moved=true;clearTimeout(press.timer);
    if(press.mesh&&!press.touch&&app.pulled!==press.mesh.userData.id){lift(e.clientX,e.clientY);return;}
  }
  if(!press.moved)return;
  const dx=e.clientX-press.lx,dy=e.clientY-press.ly;press.lx=e.clientX;press.ly=e.clientY;
  if(press.mesh&&app.pulled===press.mesh.userData.id){press.mesh.userData.spin+=dx*.012;dirty=true;return;}
  const per=2*tan()*(at.dist-DEPTH/2)/host.clientHeight;
  if(!trail.length)trail.push({t:press.t,x:cam.x,y:cam.y});
  cam.x-=dx*per;cam.y+=dy*per;clamp();at.x=cam.x;at.y=cam.y;dirty=true;
  trail.push({t:e.timeStamp,x:cam.x,y:cam.y});if(trail.length>12)trail.shift();
}
function up(e){
  if(!pointers.delete(e.pointerId))return;
  /* a carried book is put down by drag.js */
  if(app.drag){pointers.clear();press=null;return;}
  /* so is a placard by placards.js, unless it was only tapped */
  if(app.plDrag?.started){pointers.clear();press=null;return;}
  app.plDrag=null;
  if(pointers.size){
    /* a pinch is over: the finger still down drags on from where it is, not from where the first one began */
    if(press&&pointers.size===1){const [f]=[...pointers.values()];press.lx=f.clientX;press.ly=f.clientY;press.mesh=null;}
    return;
  }
  const p=press;press=null;if(!p)return;
  clearTimeout(p.timer);
  if(e.type!=='pointerup')return;
  if(!p.moved){if(!p.caught)tap(e,p);}
  else if(!p.pinched&&!(p.mesh&&app.pulled===p.mesh.userData.id))fling(e.timeStamp);
}
function tap(e,p){
  if(p.mesh){
    const id=p.mesh.userData.id;
    if(p.range||p.toggle)selectClick(id,p.range,p.toggle);
    else if(app.brush)brushApply(id);
    else if(app.pulled===id){closeDetail();}
    else{clearSelection();app.anchor=id;openDetail(id);}
    return;
  }
  /* a name plate opens the bookcase settings; the front edge of a shelf takes a placard */
  const at2=onFront(e.clientX,e.clientY,DEPTH/2);
  if(at2){
    const slot=slotAt(e.clientX,e.clientY);
    const wall=$('wall');
    for(const plate of wall.querySelectorAll('.plate')){
      const r=rel(plate.closest('.plate-row'),wall);
      if(at2.x>=r.x&&at2.x<=r.x+r.w&&at2.y>=r.y&&at2.y<=r.y+r.h){plate.click();return;}
    }
    if(slot&&!app.pulled){label(slot.c,slot.r,slot.slot);return;}
  }
  closeDetail();closeEditor();clearSelection();
}
/* a small box of our own for typing a shelf placard */
function label(c,r,slot){
  const old=placardAt(state.cases[c],r,slot),box=$('plbox'),input=box.querySelector('input');
  input.value=old?old.text:'';box.hidden=false;input.focus();
  box.onsubmit=ev=>{ev.preventDefault();setPlacard(c,r,slot,input.value.trim());box.hidden=true;render();later();};
}

/* ---------- carrying books ---------- */
function lift(x,y){
  if(!press||!press.mesh)return;
  const {id,el}=press.mesh.userData;
  press.moved=true;
  liftFromRoom(id,el,x,y,press.touch);
}
/* which shelf and place is under the pointer, for drag.js */
function aimShelf(x,y,ids){
  const view=host.getBoundingClientRect(),over=x>=view.left&&x<view.right&&y>=view.top&&y<view.bottom;
  const p=over?onFront(x,y):null;
  marker.visible=false;aimed=p&&p.v;dirty=true;
  let best=null,dist=40;
  if(p)for(const s of shelves){
    if(p.x<s.x-24||p.x>s.x+s.w+24)continue;
    const d=p.y<s.y?s.y-p.y:Math.max(0,p.y-s.y-s.h);
    if(d<dist){dist=d;best=s;}
  }
  if(!best)return {over,shelf:null};
  const others=Array.from(best.el.querySelectorAll('.book:not(.ghost)')).filter(el=>!ids.includes(el.dataset.id)).map(el=>rel(el,$('wall')));
  let index=0,at_=best.x;
  for(const r of others)if(p.x>r.x+r.w/2){index++;at_=r.x+r.w;}
  const fits=hasRoomFor(best.c,best.r,ids);
  marker.visible=true;marker.material.color.set(fits?'#ffcf7a':'#e2573f');
  marker.position.set(at_*U,size.h-(best.y+best.h/2)*U,DEPTH/2);marker.scale.y=best.h*U*.95;
  return {over,shelf:{c:best.c,r:best.r,index,full:!fits}};
}

/* ---------- frame ---------- */
/* while a phone scrolls, draw at three quarters of the resolution; sharpen again the moment it stops */
const sharp={moving:false,changed:false};
function sharpness(moving){
  if(moving===sharp.moving)return;
  sharp.moving=moving;sharp.changed=true;
  renderer.setPixelRatio(Math.min(devicePixelRatio,moving?1.5:2));
}
let last=performance.now();
function frame(now){
  requestAnimationFrame(frame);
  if(!active)return;
  const dt=Math.min(.05,(now-last)/1000);last=now;
  const k=1-Math.exp(-dt*7);
  const drag=app.drag&&app.drag.started?app.drag:null;
  let moving=dirty||!!drag;
  if(drag){
    const r=host.getBoundingClientRect(),edge=Math.min(70,r.width*.12);
    if(drag.y>=r.top&&drag.y<r.bottom){
      if(drag.x<r.left+edge){cam.x-=dt*6;clamp();}else if(drag.x>r.right-edge){cam.x+=dt*6;clamp();}
    }
  }
  const card=app.plDrag&&app.plDrag.started?app.plDrag:null;
  if(card){
    const r=host.getBoundingClientRect(),edge=Math.min(70,r.width*.12);
    if(card.x<r.left+edge){cam.x-=dt*6;clamp();moving=true;}else if(card.x>r.right-edge){cam.x+=dt*6;clamp();moving=true;}
  }
  const lively=$('wall').classList.contains('active');
  for(const m of hints.children){
    const want=m.userData.slot===hovered?1:lively?.38:0,now=m.material.opacity;
    if(now===want)continue;
    m.material.opacity=Math.abs(want-now)<.01?want:now+(want-now)*Math.min(1,dt*(want>now?12:3.5));
    m.visible=m.material.opacity>0;moving=true;
  }
  /* the placard being carried hangs faded where it was */
  const from=card?slotKey(card.c,card.r,card.slot):'';
  for(const m of furniture.children)if(m.userData.slot){
    const want=m.userData.slot===from?.35:1,front=[].concat(m.material)[0];
    if(front.opacity!==want){front.opacity=want;moving=true;}
  }
  if(glide){coast(dt);moving=true;}
  for(const key of ['x','y','lean'])if(Math.abs(cam[key]-at[key])>.0004){at[key]+=(cam[key]-at[key])*k;moving=true;}
  aimCamera(at);
  sharpness(TOUCH&&(!!glide||!!press?.moved));
  if(sharp.changed){sharp.changed=false;moving=true;}
  if(app.bay!==nearest())app.bay=nearest();
  for(const [id,mesh] of books){
    const u=mesh.userData,held=app.pulled===id;
    const carried=!!drag&&drag.ids.includes(id);
    /* off the room, or led by a book from the unshelved section, the held picture stands for them all */
    const shown=!carried||(drag.fromRoom&&!!aimed);
    if(mesh.visible!==shown){mesh.visible=shown;moving=true;}
    const want=held?1:0;
    takeOut(mesh,held||u.t>0);
    if(held)dressCover(mesh);
    if(u.t!==want){u.t=Math.max(0,Math.min(1,u.t+(want?dt:-dt)/.7));moving=true;}
    let goal=u.target.clone();
    if(u.selected)goal.z+=.22;
    if(u.found){goal.z+=.5;goal.y+=.06;}
    if(carried&&aimed){const n=drag.ids.indexOf(id);goal.set(aimed.x+n*mesh.scale.x*1.05,aimed.y,DEPTH/2+.8);}
    if(!u.pos)u.pos=mesh.position.clone();
    if(u.pos.distanceToSquared(goal)>1e-6){u.pos.lerp(goal,carried?Math.min(1,k*3):k*1.3);moving=true;}
    let turn=0;
    if(u.t>0){
      const out=u.pos.clone();out.z+=1.5;
      const a=Math.min(1,u.t/.4),b=Math.max(0,(u.t-.3)/.7),e=x=>x*x*(3-2*x);
      const place=spot(mesh);
      mesh.position.copy(u.pos).lerp(out,e(a)).lerp(place.at,e(b));
      mesh.scale.copy(u.size).multiplyScalar(1+(place.fit-1)*e(b));
      turn=e(b)*(-Math.PI/2+u.spin);
    }else{mesh.position.copy(u.pos);u.spin=0;}
    mesh.rotation.set(0,turn,0);
    const glow=u.flash?.5:u.selected?.3:u.found?.25:0;
    u.mat.emissiveIntensity=glow;if(u.coverMat)u.coverMat.emissiveIntensity=glow*.4;
  }
  if(moving){renderer.render(scene,camera);dirty=false;}
}

/* ---------- switching the room on and off ---------- */
let timer=0;
function later(){clearTimeout(timer);timer=setTimeout(()=>{if(!active)return;sync();},40);}
export function setOn(on){
  if(on===active)return;
  active=on;app.room=on;document.body.classList.toggle('three',on);
  if(on){
    dragRoom.aim=aimShelf;dragRoom.clear=()=>{marker.visible=false;aimed=null;dirty=true;};dragRoom.scale=flatZoom;
    plRoom.aim=slotAt;plRoom.show=showSlot;plRoom.scale=onScreen;
    app.S=1;render();layoutHost();sync();
    setTimeout(()=>{layoutHost();sync();},300);
  }else{cartRow().style.zoom='';autoZoom();render();}
}

function toScreen(v){const p=v.clone().project(camera),r=host.getBoundingClientRect();return [r.left+(p.x+1)/2*r.width,r.top+(1-p.y)/2*r.height];}

export function setupThree(){
  host=document.createElement('div');host.id='three';document.body.appendChild(host);
  const ui=document.createElement('div');ui.id='threeui';
  ui.innerHTML='<button id="tleft" aria-label="Previous bookcase">◀</button><button id="tright" aria-label="Next bookcase">▶</button><button id="tlean">Lean in</button>';
  document.body.appendChild(ui);
  const box=document.createElement('form');box.id='plbox';box.hidden=true;
  box.innerHTML=`<label>Shelf placard <input maxlength="${PLACARD_MAX}" placeholder="Label (empty removes)"></label><button>Save</button><button type="button">Cancel</button>`;
  document.body.appendChild(box);box.lastChild.onclick=()=>{box.hidden=true;};
  box.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')box.hidden=true;});

  renderer=new THREE.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  host.appendChild(renderer.domElement);
  scene=new THREE.Scene();scene.background=new THREE.Color('#231913');
  camera=new THREE.PerspectiveCamera(34,1,.1,300);
  paper=std({color:'#e4d7ba'});
  room=new THREE.Group();furniture=new THREE.Group();bookGroup=new THREE.Group();
  hints=new THREE.Group();
  scene.add(room,furniture,bookGroup,hints);
  const wall=new THREE.Mesh(new THREE.PlaneGeometry(400,60),std({color:'#566150'}));wall.position.set(0,30,-DEPTH/2-.1);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(400,40),std({color:'#4a2f1d'}));floor.rotation.x=-Math.PI/2;floor.position.z=10;
  room.add(wall,floor);
  for(let i=-60;i<=60;i++){const gap=new THREE.Mesh(new THREE.PlaneGeometry(.025,40),std({color:'#2a190e'}));gap.rotation.x=-Math.PI/2;gap.position.set(i*1.4,.003,10);room.add(gap);}
  /* two lights and no shadows: soft light from all round, and one from the upper front so faces differ */
  const key=new THREE.DirectionalLight('#ffe6c4',1.2);key.position.set(-3,6,8);
  scene.add(new THREE.HemisphereLight('#fff2df','#8a6a50',2.1),key);
  marker=new THREE.Mesh(new THREE.BoxGeometry(.05,1,.08),new THREE.MeshBasicMaterial());marker.visible=false;scene.add(marker);
  slotMark=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({transparent:true,opacity:.5,depthWrite:false}));slotMark.visible=false;scene.add(slotMark);
  renderer.domElement.addEventListener('pointerleave',()=>{hovered='';});

  const el=renderer.domElement;
  el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('contextmenu',e=>e.preventDefault());
  el.addEventListener('wheel',e=>{
    e.preventDefault();
    /* a wheel notch is a big number and a trackpad pinch a stream of small ones: no single event leaps */
    if(e.ctrlKey)leanBy(Math.max(-.15,Math.min(.15,-e.deltaY*.01)),e.clientX,e.clientY);
    else if(Math.abs(e.deltaX)>Math.abs(e.deltaY))cam.x+=e.deltaX*.012;
    else if(e.shiftKey)cam.x+=e.deltaY*.012;
    else leanBy(-e.deltaY*.0015,e.clientX,e.clientY);
    clamp();
  },{passive:false});
  $('tleft').onclick=()=>goCase(nearest()-1);
  $('tright').onclick=()=>goCase(nearest()+1);
  $('tlean').onclick=()=>leanBy((cam.lean>.3?0:.75)-cam.lean);
  three.go=i=>{if(!active)return false;goCase(i);return true;};
  three.zoom=step=>{if(!active)return false;leanBy(Math.sign(step)*.25);return true;};
  three.walk=d=>{if(!active)return false;goCase(nearest()+d);return true;};

  new MutationObserver(later).observe($('wall'),{subtree:true,childList:true,attributes:true,characterData:true});
  const resized=()=>{if(!active)return;layoutHost();clearTimeout(resized.t);resized.t=setTimeout(()=>{app.S=1;render();layoutHost();sync();},250);};
  addEventListener('resize',resized);
  new ResizeObserver(()=>{if(active)layoutHost();}).observe(document.querySelector('main'));
  document.fonts.addEventListener('loadingdone',later);
  window.__three={books,cam,hints:()=>hints.children.map(m=>({slot:m.userData.slot,opacity:m.material.opacity,at:toScreen(m.position)})),
    slot:(c,r,s)=>{const sh=shelves.find(x=>x.c===c&&x.r===r);return toScreen(new THREE.Vector3((sh.x+sh.w*(s+.5)/3)*U,size.h-(sh.y+sh.h+8)*U,DEPTH/2));},waiting:()=>queue.length+pumping,info:()=>renderer.info.render,screen:id=>{const p=books.get(id).position.clone();p.z+=books.get(id).scale.z/2;return toScreen(p);}};
  requestAnimationFrame(frame);
}
