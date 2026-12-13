import {isTexture, textureFor} from './textures.js';
import {GAP_DEFAULT, GAP_STEPS, TEXT_DEFAULT, TEXT_SIZES} from './constants.js';
import {clothUrl} from './editions.js';
import {look, readable, typeset} from './look.js';
import {lastName, shortName} from './sorting.js';
import {blossom, dotFade, figureSvg, leaf, skyline, star, treeline, triangleRun} from './motifs.js';
import {app, state} from './store.svelte.js';
import {esc, hash, rng} from './util.js';

function markCss(type,color,u){
  switch(type){
    case 0:return 'background:'+color+';border-radius:50%';
    case 1:return 'background:'+color+';clip-path:polygon(50% 0,100% 100%,0 100%)';
    case 2:return 'background:'+color;
    case 3:return 'background:'+color+';clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)';
    case 5:return 'background:'+color+';clip-path:polygon(50% 0,63% 36%,100% 38%,71% 61%,81% 98%,50% 77%,19% 98%,29% 61%,0 38%,37% 36%)';
    case 6:return 'background:'+color+';clip-path:polygon(35% 0,65% 0,65% 35%,100% 35%,100% 65%,65% 65%,65% 100%,35% 100%,35% 65%,0 65%,0 35%,35% 35%)';
    default:return 'border:'+Math.max(1.5,2*u)+'px solid '+color+';border-radius:50%';
  }
}
/* softcover unless the book has been marked as a hardcover */
export function formatOf(b){return state.formats[b.id]==='hard'?'hard':'soft';}
export function textureOf(b){return textureFor(formatOf(b),state.textures[b.id]);}
/* only a chosen surface gets a class: the usual one needs none */
export function textureClass(b){return isTexture(textureOf(b))?'tex-'+textureOf(b):'';}
/* the height chosen for a book, or its generated one */
export function heightOf(b){return state.heights[b.id]||b.h;}
/* the text size step chosen for a book (the middle one if none), and what it multiplies the type by */
export function sizeOf(b){var i=state.sizes[b.id];return i==null?TEXT_DEFAULT:i;}
export function textScale(b){return TEXT_SIZES[sizeOf(b)];}
/* the spacing step chosen for a book (the middle one if none): space between title and author, tight to wide */
export function gapOf(b){var i=state.gaps[b.id];return i==null?GAP_DEFAULT:i;}
export function gapStep(b){return GAP_STEPS[gapOf(b)];}
/* does the spacing do anything on this book's cover? Only where title and author sit close enough to move:
   the windowed library edition and the author-first typesetting. */
export function coverTakesGap(L){return L.coverMotif==='e5'||L.coverType==='author';}
/* does it do anything on this book's spine? Only if an author is shown. */
export function spineTakesGap(L){return L.spineAuthor!=='none';}
export function buildSpine(b){
  var L=look(b),u=app.S,w=b.w*u,h=heightOf(b)*u,font=L.font,type=L.spineType,sc=textScale(b);
  /* typesetting (sideways, spaced capitals, stacked) and the author's name (full, initial and surname, surname, initials, none) are separate choices */
  var caps=type==='caps',au=L.spineAuthor,full=au==='full';
  /* Spacing between title and author. Wide shrinks the two slots away from each other (the text is fitted to what is left).
     Tight slides each text towards the other inside its own slot, by a third, two thirds or all of the spare room (the slot less
     the text's estimated length), so it never leaves the space the motif gave it and so never meets a rule, plate or the other text.
     The middle step leaves the layout exactly as the motif draws it. */
  var gs=gapStep(b),spread=gs>0?gs*4*u:0,pull=gs<0?-gs/3:0;
  function slide(len,est){return pull?Math.max(0,(len-est*1.2)/2)*pull*.85:0;}
  if(caps)font={name:font.name,w:font.w,f:font.f*1.14,up:1};
  var el=document.createElement('div');
  el.className='book '+formatOf(b);
  el.dataset.id=b.id;el.tabIndex=0;el.setAttribute('role','button');
  el.setAttribute('aria-label',b.title+', '+b.author);
  el.title=b.title+' by '+b.author;
  el.style.cssText='width:'+w+'px;height:'+h+'px;background-color:'+L.bg+';color:'+L.fg;
  /* Author above the title: the whole design is drawn upside down, and each piece of text is turned back,
     so every motif works both ways. Books with no author on the spine are left as they are. */
  var above=L.spineOrder==='above'&&au!=='none',host=el,flip=above?';transform:scaleY(-1)':'';
  if(above){host=document.createElement('div');host.style.cssText='position:absolute;inset:0;transform:scaleY(-1)';el.appendChild(host);}
  function add(css,html){var d=document.createElement('div');d.style.cssText='position:absolute;'+css+(html!=null&&html.indexOf('<span')===0?flip:'');if(html!=null)d.innerHTML=html;host.appendChild(d);return d;}
  function spacing(){return caps?'text-transform:uppercase;letter-spacing:.08em;':'';}
  function vtext(y,len,text,maxFs,o){
    o=o||{};
    if(spread&&!noAuthor)len=Math.max(len*.45,len-spread);
    var t=typeset(text,len,w*(o.wf||.8),font,maxFs,u,o.noWrap);
    if(!noAuthor)y+=slide(len,Math.max.apply(null,t.lines.map(function(x){return x.length;}))*font.f*(font.up?1.12:1)*t.fs*sc);
    add('left:0;width:'+w+'px;top:'+y+'px;height:'+len+'px;display:flex;align-items:center;justify-content:center;overflow:hidden',
      '<span style="writing-mode:vertical-rl;white-space:nowrap;text-align:center;font-family:'+font.name+';font-weight:'+font.w+';font-size:'+t.fs*sc+'px;'+spacing()+'line-height:1.08;color:'+(o.color||L.fg)+';opacity:'+(o.op||1)+'">'+t.lines.map(esc).join('<br>')+'</span>');
  }
  /* The author goes whichever way reads largest: sideways on one line, sideways on two, or upright.
     If even that is tiny, only the surname is used. */
  function author(y,len,o){
    /* wide: the author's slot starts later (the title's ends sooner, see vtext) */
    var move=0;
    if(spread){move=Math.min(spread,len*.55);y+=move;len-=move;}
    var f=font.f*(font.up?1.12:1),max=11*u,wide=w*(o.wf?.82:1);
    function longest(l){return Math.max.apply(null,l.map(function(x){return x.length;}));}
    function best(name){
      var words=(font.up?name.toUpperCase():name).split(' ');
      var all=[{lines:[words.join(' ')],side:true}];
      if(words.length>1)all.push({lines:[words.slice(0,-1).join(' '),words[words.length-1]],side:true},{lines:words,side:false});
      else all.push({lines:words,side:false});
      /* stacked typesetting stacks the author too: one word per line, set horizontally */
      if(type==='stacked')all=[{lines:words,side:false}];
      all.forEach(function(c){
        var n=c.lines.length,l=longest(c.lines)*f;
        c.fs=c.side?Math.min(max,len/l,wide*.8/(n*1.1)):Math.min(max,wide*.84/l,len/(n*1.1));
      });
      return all.reduce(function(a,c){return c.fs>a.fs*1.05?c:a;});
    }
    var t=best(au==='surname'?lastName(b.author):A);
    if(au==='initials')t={lines:[initials],side:false,fs:Math.min(max,wide*.84/(initials.length*f),len/1.1)};
    else if(t.fs<(full?5.5:8)*u){var short=best(lastName(b.author));if(short.fs>t.fs)t=short;}
    y-=slide(len,t.side?longest(t.lines)*f*t.fs*sc:t.lines.length*1.08*t.fs*sc);
    var css='font-family:'+font.name+';font-weight:'+font.w+';font-size:'+Math.max(t.fs,5.5*u)*sc+'px;'+spacing()+'line-height:1.08;color:'+(o.color||L.fg)+';opacity:'+(o.op||1);
    var box='left:0;width:'+w+'px;top:'+y+'px;height:'+len+'px;display:flex;align-items:center;justify-content:center;overflow:hidden';
    if(t.side)return add(box,'<span style="writing-mode:vertical-rl;white-space:nowrap;text-align:center;'+css+'">'+t.lines.map(esc).join('<br>')+'</span>');
    return add(box+';flex-direction:column;'+css,t.lines.map(function(x){return '<span style="white-space:nowrap">'+esc(x)+'</span>';}).join(''));
  }
  function mark(y,size,color){add('left:'+((w-size)/2)+'px;top:'+y+'px;width:'+size+'px;height:'+size+'px;'+markCss(L.mark,color,u)+flip);}
  var T=b.spine,A=full?b.author:shortName(b.author);
  var initials=b.author.split(/[\s.]+/).filter(Boolean).map(function(x){return x.charAt(0).toUpperCase();}).slice(0,3).join('');
  var noAuthor=au==='none';
  /* Title horizontally, one word per line; sideways if the words would be too small to read.
     The author, if any, stays below it (or above, per Author position). */
  function stacked(y,len,color,wf){
    var words=(font.up?T.toUpperCase():T).split(' '),longest=Math.max.apply(null,words.map(function(x){return x.length;}));
    var f=font.f*(font.up?1.12:1);
    if(spread&&!noAuthor)len=Math.max(len*.45,len-spread);
    var fs=Math.min(w*(wf||.86)/(longest*f),15*u,len/(words.length*1.1));
    if(fs<6.5*u)return false;
    if(!noAuthor)y+=slide(len,words.length*1.05*fs*sc);
    add('left:0;width:'+w+'px;top:'+y+'px;height:'+len+'px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;overflow:hidden;line-height:1.05;font-family:'+font.name+';font-weight:'+font.w+';font-size:'+fs*sc+'px;color:'+(color||L.fg),
      words.map(function(x){return '<span>'+esc(x)+'</span>';}).join(''));
    return true;
  }
  /* A motif gives the title slot and the author slot; the typesetting decides what fills them. */
  function title(y,len,maxFs,o){
    o=o||{};
    if(type==='stacked'&&stacked(y,len,o.color,o.wf&&o.wf*1.05))return;
    vtext(y,len,T,maxFs,o);
  }
  function byline(y,len,o){if(!noAuthor)author(y,len,o);}
  var layouts={
    classic:function(){
      add('left:0;right:0;top:'+(.06*h)+'px;height:'+(3*u)+'px;background:'+L.ac);
      add('left:0;right:0;top:'+(.06*h+6*u)+'px;height:'+u+'px;background:'+L.ac);
      add('left:0;right:0;bottom:'+(.06*h)+'px;height:'+(3*u)+'px;background:'+L.ac);
      add('left:0;right:0;bottom:'+(.06*h+6*u)+'px;height:'+u+'px;background:'+L.ac);
      title(.15*h,.5*h,w*.6);
      byline(.69*h,.17*h,{op:.85});
    },
    banded:function(){
      add('left:0;right:0;top:0;height:'+(.2*h)+'px;background:'+L.ac);
      mark(.1*h-Math.min(w*.45,13*u)/2,Math.min(w*.45,13*u),readable(L.ac));
      title(.25*h,(noAuthor?.62:.46)*h,w*.62);
      byline(.73*h,.18*h,{op:.85});
      add('left:0;right:0;bottom:'+(.05*h)+'px;height:'+(2*u)+'px;background:'+L.ac);
    },
    split:function(){
      add('left:0;right:0;top:'+(.62*h)+'px;height:'+(.38*h)+'px;background:'+L.ac);
      add('left:0;right:0;top:'+(.62*h)+'px;height:'+(2*u)+'px;background:'+L.fg);
      title(.07*h,.52*h,w*.62);
      byline(.65*h,.31*h,{color:readable(L.ac)});
    },
    ornate:function(){
      add('left:'+(3*u)+'px;right:'+(3*u)+'px;top:'+(3*u)+'px;bottom:'+(3*u)+'px;border:'+Math.max(1,u)+'px solid '+L.ac);
      title(.11*h,.52*h,w*.55,{wf:.7});
      var s=Math.min(w*.3,6*u);
      add('left:'+((w-s)/2)+'px;top:'+(.67*h)+'px;width:'+s+'px;height:'+s+'px;background:'+L.ac+';clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)');
      byline(.73*h,.18*h,{wf:.7,op:.85});
    },
    minimal:function(){
      var d=Math.min(w*.35,7*u);
      add('left:'+((w-d)/2)+'px;top:'+(.06*h)+'px;width:'+d+'px;height:'+d+'px;border-radius:50%;background:'+L.ac);
      title(.14*h,.58*h,w*.66);
      byline(.76*h,.2*h,{op:.8});
    },
    label:function(){
      add('left:'+(w*.08)+'px;right:'+(w*.08)+'px;top:'+(.1*h)+'px;height:'+(.56*h)+'px;background:'+L.fg+';box-shadow:0 0 0 '+u+'px '+L.ac);
      title(.12*h,.52*h,w*.55,{wf:.7,color:L.bg});
      byline(.73*h,.22*h,{});
    },
    raised:function(){
      [.07,.22,.7,.85].forEach(function(y){
        add('left:0;right:0;top:'+(y*h)+'px;height:'+(5*u)+'px;background:linear-gradient(rgba(255,255,255,.35),rgba(0,0,0,.4)),'+L.bg);
        add('left:0;right:0;top:'+(y*h+7*u)+'px;height:'+u+'px;background:'+L.ac);
      });
      title(.27*h,.41*h,w*.58);
      byline(.74*h,.1*h,{op:.85});
    },
    stripes:function(){
      [0,1,2].forEach(function(i){
        add('left:0;right:0;top:'+(.05*h+i*5*u)+'px;height:'+(2.5*u)+'px;background:'+L.ac);
        add('left:0;right:0;bottom:'+(.04*h+i*5*u)+'px;height:'+(2.5*u)+'px;background:'+L.ac);
      });
      title(.17*h,.5*h,w*.64);
      byline(.69*h,.17*h,{op:.85});
    },
    edge:function(){
      add('left:0;top:0;bottom:0;width:'+(w*.18)+'px;background:'+L.ac);
      var inner='left:'+(w*.18)+'px;width:'+(w*.82)+'px;';
      title(.07*h,.62*h,w*.55,{wf:.65}); host.lastChild.style.cssText+=';'+inner;
      byline(.73*h,.22*h,{wf:.65,op:.85}); host.lastChild.style.cssText+=';'+inner;
    },
    capped:function(){
      add('left:0;right:0;top:0;height:'+(.08*h)+'px;background:'+L.ac);
      add('left:0;right:0;bottom:0;height:'+(.26*h)+'px;background:'+L.ac);
      title(.12*h,.58*h,w*.64);
      byline(.76*h,.22*h,{color:readable(L.ac)});
    },
    diamond:function(){
      var d=Math.min(w*.8,24*u);
      add('left:'+((w-d)/2)+'px;top:'+(.14*h-d/2)+'px;width:'+d+'px;height:'+d+'px;background:'+L.ac+';clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)');
      mark(.14*h-d*.18,d*.36,readable(L.ac));
      title(.24*h,.5*h,w*.62);
      add('left:'+(w*.2)+'px;right:'+(w*.2)+'px;top:'+(.76*h)+'px;height:'+u+'px;background:'+L.ac);
      byline(.78*h,.19*h,{op:.85});
    },
    stack:function(){
      /* a dealt stacked book whose words are too long for it falls back to double rules */
      if(type==='stacked'&&!(state.designs[b.id]||{}).spineType){
        if(!stacked(.07*h,(noAuthor?.62:.6)*h)){type='side';if(!(state.designs[b.id]||{}).spineAuthor){au='short';noAuthor=false;}layouts.classic();return;}
      }else title(.07*h,.62*h,w*.62);
      add('left:'+(w*.25)+'px;width:'+(w*.5)+'px;top:'+(.72*h)+'px;height:'+(2*u)+'px;background:'+L.ac);
      if(noAuthor){var ms=Math.min(w*.4,9*u);mark(.8*h,ms,L.ac);}
      else byline(.76*h,.2*h,{op:.85});
    },
    pinstripe:function(){
      [.1,.2,.8,.9].forEach(function(x){add('top:0;bottom:0;left:'+(w*x)+'px;width:'+Math.max(.75,.8*u)+'px;background:'+L.ac+';opacity:.75');});
      add('left:0;right:0;top:'+(.1*h)+'px;height:'+(.58*h)+'px;background:'+L.bg);
      title(.12*h,.54*h,w*.58);
      byline(.74*h,.2*h,{wf:.65,op:.9});
    },
    arch:function(){
      add('left:'+(w*.14)+'px;width:'+(w*.72)+'px;top:'+(.05*h)+'px;height:'+(.13*h)+'px;background:'+L.ac+';border-radius:'+(w*.36)+'px '+(w*.36)+'px 0 0');
      add('left:'+(w*.14)+'px;width:'+(w*.72)+'px;top:'+(.19*h)+'px;height:'+(1.5*u)+'px;background:'+L.ac);
      title(.23*h,.5*h,w*.62);
      byline(.76*h,.2*h,{op:.85});
    },
    chevron:function(){
      [0,1,2].forEach(function(i){
        add('left:0;width:'+w+'px;top:'+(.04*h+i*6*u)+'px;height:'+(9*u)+'px;background:'+L.ac+';clip-path:polygon(0 0,50% 55%,100% 0,100% 35%,50% 90%,0 35%)');
        add('left:0;width:'+w+'px;bottom:'+(.03*h+i*6*u)+'px;height:'+(9*u)+'px;background:'+L.ac+';clip-path:polygon(0 65%,50% 10%,100% 65%,100% 100%,50% 45%,0 100%)');
      });
      title(.2*h,.45*h,w*.62);
      byline(.67*h,.16*h,{op:.85});
    },
    medallion:function(){
      var d=Math.min(w*.82,28*u);
      add('left:'+((w-d)/2)+'px;top:'+(.15*h-d/2)+'px;width:'+d+'px;height:'+d+'px;border-radius:50%;border:'+Math.max(1,u)+'px solid '+L.ac);
      add('left:'+((w-d*.7)/2)+'px;top:'+(.15*h-d*.35)+'px;width:'+(d*.7)+'px;height:'+(d*.7)+'px;border-radius:50%;background:'+L.ac);
      mark(.15*h-d*.18,d*.36,readable(L.ac));
      title(.27*h,.47*h,w*.62);
      byline(.76*h,.2*h,{op:.85});
      add('left:0;right:0;bottom:'+(.025*h)+'px;height:'+u+'px;background:'+L.ac);
    },
    blackclassic:function(){
      var hair=Math.max(.8,.8*u),d=Math.min(w*.34,7*u);
      add('left:'+(w*.12)+'px;right:'+(w*.12)+'px;top:'+(.045*h)+'px;height:'+hair+'px;background:'+L.ac);
      title(.085*h,(noAuthor?.78:.55)*h,w*.64);
      if(!noAuthor){
        add('left:'+(w*.28)+'px;right:'+(w*.28)+'px;top:'+(.655*h)+'px;height:'+hair+'px;background:'+L.ac+';opacity:.8');
        byline(.68*h,.2*h,{op:.9});
      }
      add('left:'+((w-d)/2)+'px;top:'+(.94*h-d/2)+'px;width:'+d+'px;height:'+d+'px;border-radius:50%;border:'+hair+'px solid '+L.ac);
    },
    window:function(){
      /* black-jacketed library binding: a small light window holding the title and author, with a ring device at the foot */
      var hair=Math.max(.8,.8*u),r=Math.min(w*.34,6*u);
      add('left:'+(w*.1)+'px;width:'+(w*.8)+'px;top:'+(.05*h)+'px;height:'+(.76*h)+'px;background:'+L.fg);
      add('left:'+(w*.1+2*u)+'px;width:'+(w*.8-4*u)+'px;top:'+(.05*h+2*u)+'px;height:'+(.76*h-4*u)+'px;border:'+hair+'px solid '+L.bg+';opacity:.35');
      title(.08*h,(noAuthor?.7:.46)*h,w*.5,{wf:.55,color:L.bg});
      if(!noAuthor){
        add('left:'+(w*.3)+'px;width:'+(w*.4)+'px;top:'+(.565*h)+'px;height:'+hair+'px;background:'+L.bg+';opacity:.5');
        byline(.58*h,.2*h,{wf:.55,color:L.bg,op:.9});
      }
      add('left:'+((w-r)/2)+'px;top:'+(.9*h-r/2)+'px;width:'+r+'px;height:'+r+'px;border-radius:50%;border:'+hair+'px solid '+L.fg);
    },
    plain:function(){
      title(.06*h,(noAuthor?.88:.64)*h,w*.66);
      byline(.74*h,.22*h,{op:.85});
    }
  };
  /* clothbound: a pattern over the whole spine, with the title and author on framed plates */
  [0,1,2,3].forEach(function(kind){
    layouts['cloth'+kind]=function(){
      var tile=Math.max(7*u,Math.min(w*.55,14*u)),px=w*.1,pw=w*.8;
      add('inset:0;background-color:'+L.bg+';background-image:'+clothUrl(kind,L.ac,tile)+';background-size:'+tile+'px '+tile+'px');
      function plate(y,len){
        add('left:'+px+'px;width:'+pw+'px;top:'+y+'px;height:'+len+'px;background:'+L.bg+';box-shadow:inset 0 0 0 '+u+'px '+L.ac+',inset 0 0 0 '+3*u+'px '+L.bg+',inset 0 0 0 '+4*u+'px '+L.ac);
      }
      if(noAuthor){plate(.08*h,.84*h);title(.11*h,.78*h,w*.55,{wf:.66});}
      else{
        plate(.07*h,.56*h);title(.1*h,.5*h,w*.55,{wf:.66});
        plate(.67*h,.26*h);byline(.69*h,.22*h,{wf:.66});
      }
    };
  });
  /* contemporary spines: flat colour and large soft shapes, no rules or frames */
  function shape(x,y,sw,sh,color,radius,extra){add('left:'+x+'px;top:'+y+'px;width:'+sw+'px;height:'+sh+'px;background:'+color+';border-radius:'+(radius||0)+(extra?';'+extra:''));}
  var modern={
    sun:function(){
      var d=w*1.35;
      shape((w-d)/2,-d*.38,d,d,L.ac,'50%');
      title(.27*h,.48*h,w*.74,{wf:.9});
      byline(.77*h,.21*h,{});
    },
    blocks:function(){
      shape(0,0,w,.17*h,L.ac);
      shape(0,.17*h,w,.055*h,L.a2);
      title(.25*h,.5*h,w*.72,{wf:.9});
      shape(0,.76*h,w,.24*h,L.ac);
      byline(.77*h,.22*h,{color:readable(L.ac)});
    },
    pebbles:function(){
      title(.05*h,.5*h,w*.74,{wf:.9});
      byline(.56*h,.2*h,{});
      shape(-w*.25,.8*h,w*1.05,.17*h,L.ac,'60% 40% 55% 45%/50% 60% 40% 50%');
      shape(w*.4,.88*h,w*.85,.16*h,L.a2,'45% 55% 40% 60%/60% 45% 55% 40%');
    },
    wave:function(){
      shape(0,.73*h,w,.27*h,L.a2,0,'clip-path:polygon(0 22%,20% 12%,42% 5%,60% 10%,80% 20%,100% 16%,100% 100%,0 100%)');
      shape(0,.76*h,w,.24*h,L.ac,0,'clip-path:polygon(0 8%,22% 16%,45% 22%,65% 16%,85% 5%,100% 2%,100% 100%,0 100%)');
      title(.07*h,.62*h,w*.74,{wf:.9});
      byline(.81*h,.18*h,{color:readable(L.ac)});
    },
    fade:function(){
      shape(0,.45*h,w,.55*h,'linear-gradient(transparent,'+L.ac+' 62%)');
      var d=Math.min(w*.46,12*u);
      shape((w-d)/2,.05*h,d,d,L.a2,'50%');
      title(.15*h,.55*h,w*.74,{wf:.9});
      byline(.76*h,.22*h,{color:readable(L.ac)});
    },
    tiles:function(){
      var t=Math.min(w,.12*h);
      title(.05*h,.5*h,w*.74,{wf:.9});
      byline(.56*h,h-2*t-.58*h,{});
      shape(0,h-2*t,w,t,L.a2);
      shape(0,h-2*t,w,t,L.ac,'100% 0 0 0');
      shape(0,h-t,w,t,L.ac);
      shape(0,h-t,w,t,L.a2,'0 0 100% 0');
    },
    confetti:function(){
      var q=rng(hash(b.key+'confetti')),d=Math.max(2.5*u,w*.14);
      for(var i=0;i<14;i++){
        var top=i<7?.015+q()*.11:.84+q()*.13;
        shape(q()*(w-d),top*h,d,d*(i%3?1:.45),i%2?L.ac:L.a2,i%3===1?'50%':'1px','transform:rotate('+Math.round(q()*90)+'deg)');
      }
      title(.17*h,.46*h,w*.74,{wf:.9});
      byline(.65*h,.17*h,{});
    },
    rainbow:function(){
      var base=.96*h;
      [[1,L.ac],[.7,L.a2],[.4,L.ac]].forEach(function(o){var d=w*o[0]*.94;shape((w-d)/2,base-d/2,d,d/2,o[1],d+'px '+d+'px 0 0');shape((w-d*.78)/2,base-d*.39,d*.78,d*.39,L.bg,d+'px '+d+'px 0 0');});
      title(.06*h,.52*h,w*.74,{wf:.9});
      byline(.6*h,.96*h-w*.5-.61*h,{});
    },
    checker:function(){
      var c=w/3,rows=Math.max(2,Math.round(.15*h/c));
      for(var y=0;y<rows;y++)for(var x=0;x<3;x++)if((x+y)%2===0)shape(x*c,y*c,c,c,L.ac);
      var start=rows*c+.03*h;
      title(start,.72*h-start,w*.74,{wf:.9});
      byline(.75*h,.22*h,{});
    },
    slant:function(){
      shape(0,.66*h,w,.34*h,L.a2,0,'clip-path:polygon(0 24%,100% 0,100% 100%,0 100%)');
      shape(0,.7*h,w,.3*h,L.ac,0,'clip-path:polygon(0 24%,100% 0,100% 100%,0 100%)');
      title(.05*h,.58*h,w*.74,{wf:.9});
      byline(.79*h,.2*h,{color:readable(L.ac)});
    },
    poster:function(){
      title(.03*h,.74*h,w*.92,{wf:.98});
      shape(0,.79*h,w,.21*h,L.ac);
      byline(.8*h,.19*h,{color:readable(L.ac)});
    }
  };
  /* Pictorial spines. The pictures keep their place when the author goes above the title: the drawing is not
     flipped as other motifs are, the two text slots trade places instead. */
  function words(top,end,o){
    var len=end-top;o=o||{};
    if(noAuthor){title(top,len,w*.62,o);return;}
    var gap=.025*h,al=len*.3,tl=len-al-gap;
    title(above?top+al+gap:top,tl,w*.62,o);
    byline(above?top:top+tl+gap,al,o);
  }
  function svg(x,y,sw,sh,inner){add('left:'+x+'px;top:'+y+'px;width:'+sw+'px;height:'+sh+'px','<svg width="'+sw+'" height="'+sh+'" viewBox="0 0 '+sw+' '+sh+'" style="display:block" aria-hidden="true">'+inner+'</svg>');}
  function figure(name,x,y,size){add('left:'+x+'px;top:'+y+'px;width:'+size+'px;height:'+size+'px',figureSvg(name,L.ac,L.bg));}
  function rule(y){add('left:'+(w*.12)+'px;right:'+(w*.12)+'px;top:'+y+'px;height:'+Math.max(.8,.8*u)+'px;background:'+L.ac);}
  function bust(name){
    var ow=w*.86,oh=Math.min(ow*1.22,.22*h),top=.045*h,size=Math.min(ow*.84,oh*.78);
    add('left:'+((w-ow)/2)+'px;top:'+top+'px;width:'+ow+'px;height:'+oh+'px;box-sizing:border-box;border:'+Math.max(1,u)+'px solid '+L.ac+';border-radius:50%');
    figure(name,(w-size)/2,top+(oh-size)/2,size);
    words(top+oh+.035*h,.92*h);
    rule(.94*h);rule(.955*h);
  }
  var pictorial={
    floral:function(){
      var q=rng(hash(b.key+'floral')),r=Math.max(4*u,Math.min(w*.24,9*u)),s='',row=0,y,i;
      for(y=r*.6;y<h+r;y+=r*1.5,row++)for(i=0;i<3;i++){
        var x=w*(i*.5)+(row%2?w*.22:-w*.02)+(q()-.5)*r*.6,cy=y+(q()-.5)*r*.6;
        s+=leaf(x,cy,r*1.5,L.ac,20+q()*140)+blossom(x,cy,r*(.75+q()*.35),(row+i)%3?L.ac:L.fg,L.bg,q()*72);
      }
      svg(0,0,w,h,s);
      /* the text sits on a plain plate, so the blossoms show around it */
      add('left:'+(w*.13)+'px;width:'+(w*.74)+'px;top:'+(.1*h)+'px;height:'+(.76*h)+'px;background:'+L.bg+';box-shadow:0 0 0 '+Math.max(.8,.8*u)+'px '+L.ac);
      words(.12*h,.84*h,{wf:.66});
    },
    trees:function(){
      var th=.24*h;
      svg(0,h-th,w,th,treeline(w,th,L.ac,L.bg,rng(hash(b.key+'trees'))));
      words(.05*h,.74*h);
    },
    bustf:function(){bust('bustf');},
    bustm:function(){bust('bustm');},
    flower:function(){
      var size=Math.min(w*.92,.22*h);
      words(.05*h,.96*h-size-.025*h);
      figure('flower',(w-size)/2,.97*h-size,size);
    },
    moon:function(){
      var size=Math.min(w*.7,22*u);
      figure('moon',(w-size)/2,.05*h,size);
      words(.05*h+size+.04*h,.95*h);
    },
    starry:function(){
      var q=rng(hash(b.key+'starry')),s='',i,n=Math.round(h/(7*u)),big=Math.min(w*.24,6*u);
      /* small stars down both edges, with a cluster at the head and the foot */
      for(i=0;i<n;i++)s+=star((i%2?w*(.04+q()*.1):w*(.86+q()*.1)),h*(i+q())/n,big*(.3+q()*.35),i%3?L.ac:L.fg);
      [[.5,.06,1.3],[.24,.11,.7],[.74,.035,.6],[.72,.12,.85],[.5,.93,1.1],[.24,.89,.65],[.76,.96,.7]].forEach(function(p){s+=star(w*p[0],h*p[1],big*p[2],L.ac);});
      svg(0,0,w,h,s);
      words(.15*h,.85*h,{wf:.66});
    },
    triangles:function(){
      var d=Math.min(w*.2,8*u);
      svg(0,0,w,h,triangleRun(0,h,d,L.ac,L.fg)+triangleRun(w,h,-d,L.ac,L.fg));
      words(.05*h,.95*h,{wf:.58});
    },
    dotted:function(){
      var dh=.34*h;
      svg(0,h-dh,w,dh,dotFade(w,dh,w>34*u?4:3,L.ac));
      words(.05*h,.66*h);
    },
    sun1:function(){
      var size=Math.min(w*.8,24*u);
      figure('sun',(w-size)/2,.045*h,size);
      words(.045*h+size+.035*h,.95*h);
    },
    bulb:function(){
      var size=Math.min(w*.86,25*u);
      figure('bulb',(w-size)/2,.04*h,size);
      words(.04*h+size+.035*h,.95*h);
    },
    skyline:function(){
      var sh=.24*h;
      svg(0,h-sh,w,sh,skyline(w,sh,L.ac,L.bg,rng(hash(b.key+'skyline'))));
      words(.05*h,.74*h);
    },
    eagle:function(){
      var size=Math.min(w*.9,.2*h);
      figure('eagle',(w-size)/2,.04*h,size);
      rule(.05*h+size+.012*h);
      words(.05*h+size+.04*h,.91*h);
      rule(.935*h);rule(.95*h);
    }
  };
  if(pictorial[L.spineMotif]){
    if(above){el.removeChild(host);host=el;flip='';}
    pictorial[L.spineMotif]();
  }else (modern[L.spineMotif]||layouts[L.spineMotif])();
  return el;
}
