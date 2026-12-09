import {ALLFONTS, FONTS, MODFONTS, MODLAYOUTS, MODPALS, PAL, PALETTES, fontName} from './designs.js';
import {state} from './store.svelte.js';
import {hash, mix, pick, rng} from './util.js';

/* ---------- looks ---------- */
export function readable(hex){var n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255;return (0.299*r+0.587*g+0.114*b)/255>.58?'#14110c':'#f6f1e4';}
/* The design a book is dealt at random (its variant picks the deal). */
function dealt(b){
  /* a separate draw picks the family, so books that stay classic keep exactly the look they had */
  var d;
  if(rng(hash(b.key+':era:'+(state.variants[b.id]||0)))()<.5){
    var m=rng(hash(b.key+':mod:'+(state.variants[b.id]||0)));
    var mp=pick(MODPALS,m),mf=pick(MODFONTS,m),ml=pick(MODLAYOUTS,m);
    d={modern:true,bg:mp[0],fg:mp[1],ac:mp[2],a2:mp[3],pal:'Contemporary '+(MODPALS.indexOf(mp)+1),font:mf,layout:ml,mark:0,pat:Math.floor(m()*6)};
  }else{
    var r=rng(hash(b.key+':'+(state.variants[b.id]||0)));
    var pal=pick(PAL,r), font=pick(FONTS,r);
    var names=['classic','banded','split','ornate','minimal','label','raised','stripes','edge','capped','diamond'];
    if(b.w>=40&&b.spine.length<=24)names.push('stack','stack');
    var layout=pick(names,r), mark=Math.floor(r()*7), invert=r()<.16, pat=Math.floor(r()*10);
    var bg=pal[0],fg=pal[1],ac=pal[2];
    if(invert){var t=bg;bg=fg;fg=t;}
    d={bg:bg,fg:fg,ac:ac,a2:mix(ac,bg,.45),pal:PALETTES[PAL.indexOf(pal)].key,font:font,layout:layout,mark:mark,pat:pat};
  }
  d.spineMotif=d.layout;
  d.spineOrder='below';
  /* the stacked and banded layouts were dealt without an author on the spine */
  d.spineType=d.layout==='stack'?'stacked':'side';
  d.spineAuthor=d.layout==='stack'||d.layout==='banded'?'none':'short';
  d.coverType=d.modern?'left':'centred';
  d.coverMotif=(d.modern?'m':'c')+d.pat;
  return d;
}
/* The dealt design with the chosen parts laid over it. */
export function look(b){
  var L=dealt(b),o=state.designs[b.id]||{};
  if(o.font)L.font=ALLFONTS.filter(function(f){return fontName(f)===o.font;})[0];
  if(o.pal){
    var p=PALETTES.filter(function(x){return x.key===o.pal;})[0];
    L.pal=p.key;L.bg=p.bg;L.fg=p.fg;L.ac=p.ac;L.a2=p.a2||mix(p.ac,p.bg,.45);
  }
  ['spineType','spineAuthor','spineOrder','spineMotif','coverType','coverMotif'].forEach(function(k){if(o[k])L[k]=o[k];});
  return L;
}
/* what a picker shows as current */
export function partValue(L,part){return part==='font'?fontName(L.font):L[part];}
export function partValues(L){
  var v={};['font','pal','spineType','spineAuthor','spineOrder','spineMotif','coverType','coverMotif'].forEach(function(k){v[k]=partValue(L,k);});
  return v;
}
function splitLines(t){
  var w=t.split(' ');if(w.length<2)return [t];
  var best=null,bestMax=1e9;
  for(var k=1;k<w.length;k++){var a=w.slice(0,k).join(' '),b=w.slice(k).join(' '),m=Math.max(a.length,b.length);if(m<bestMax){bestMax=m;best=[a,b];}}
  return best;
}
export function typeset(text,len,wAvail,font,maxFs,u,noWrap){
  var f=font.f*(font.up?1.12:1), t=font.up?text.toUpperCase():text;
  var fs=Math.min(maxFs,wAvail*.72), lines=[t];
  if(t.length*f*fs>len){
    fs=len/(t.length*f);
    if(!noWrap&&fs<9*u&&wAvail>=24*u&&t.indexOf(' ')>-1){
      var L=splitLines(t), longest=Math.max(L[0].length,L[1].length);
      var fs2=Math.min(maxFs,len/(longest*f),wAvail/(L.length*1.1));
      if(fs2>fs){fs=fs2;lines=L;}
    }
  }
  return {lines:lines,fs:Math.max(fs,5.5*u)};
}
