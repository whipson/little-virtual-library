import {editionArt} from './editions.js';
import {look} from './look.js';
import {pictorialArt} from './motifs.js';
import {formatOf, gapStep, textScale, textureClass} from './spine.js';
import {state} from './store.svelte.js';
import {esc, hash, rng} from './util.js';

/* contemporary cover art, kept to the lower part of a 200 x 300 cover so the title stays clear */
function modernArt(L,r){
  var a=L.ac,c=L.a2,i,s='';
  function blob(d,fill){return '<path d="'+d+'" fill="'+fill+'"/>';}
  if(L.pat===0)return blob('M-10 215 C30 150 95 165 110 215 S190 250 175 320 L-10 320Z',a)+blob('M120 175 C160 135 225 160 215 215 S160 265 130 240 S95 200 120 175Z',c);
  if(L.pat===1){
    [[55,215,95,a],[160,250,100,c]].forEach(function(o,n){
      s+='<radialGradient id="orb'+n+'"><stop offset="35%" stop-color="'+o[3]+'"/><stop offset="100%" stop-color="'+o[3]+'" stop-opacity="0"/></radialGradient><circle cx="'+o[0]+'" cy="'+o[1]+'" r="'+o[2]+'" fill="url(#orb'+n+')"/>';});
    return s;
  }
  if(L.pat===2)return '<circle cx="'+(60+r()*80)+'" cy="285" r="120" fill="'+a+'"/><circle cx="'+(60+r()*80)+'" cy="300" r="70" fill="'+c+'"/>';
  if(L.pat===3){
    for(i=0;i<12;i++){
      var x=(i%4)*50,y=150+Math.floor(i/4)*50,q=Math.floor(r()*4),fill=r()<.5?a:c;
      var cx=x+(q===1||q===2?50:0),cy=y+(q>1?50:0),sx=q===1||q===2?-1:1,sy=q>1?-1:1;
      s+=blob('M'+cx+' '+cy+' h'+(50*sx)+' A50 50 0 0 '+(sx*sy>0?1:0)+' '+cx+' '+(cy+50*sy)+'Z',fill);
    }
    return s;
  }
  if(L.pat===6){[[185,10],[201,13],[220,17],[244,22],[274,26]].forEach(function(o,n){s+='<rect x="0" y="'+o[0]+'" width="200" height="'+o[1]+'" fill="'+(n%2?c:a)+'"/>';});return s;}
  if(L.pat===7){for(i=0;i<32;i++)if((i%8+Math.floor(i/8))%2===0)s+='<rect x="'+((i%8)*25)+'" y="'+(200+Math.floor(i/8)*25)+'" width="25" height="25" fill="'+(i>15?c:a)+'"/>';return s;}
  if(L.pat===8){for(i=0;i<8;i++)s+='<ellipse cx="100" cy="188" rx="17" ry="40" fill="'+(i%2?c:a)+'" transform="rotate('+(i*45)+' 100 228)"/>';return s+'<circle cx="100" cy="228" r="17" fill="'+L.fg+'"/>';}
  if(L.pat===4)return blob('M0 185 C50 150 100 225 200 170 V300 H0Z',a)+blob('M0 232 C70 205 120 285 200 225 V300 H0Z',c);
  return '<rect x="0" y="165" width="118" height="135" fill="'+a+'"/><rect x="118" y="210" width="82" height="90" fill="'+c+'"/><circle cx="150" cy="178" r="30" fill="'+c+'"/>';
}
export function coverHTML(b){
  var L=look(b),r=rng(hash(b.key+'cover'+(state.variants[b.id]||0))),art='',ac=L.ac,i,j;
  var fam=L.coverMotif.charAt(0),pat=fam==='p'?-1:+L.coverMotif.slice(1);
  if(fam==='p'){}
  else if(fam==='m'){art=modernArt({ac:L.ac,a2:L.a2,fg:L.fg,pat:pat},r);}
  else if(fam==='e'){art=editionArt(pat,L);}
  else if(fam==='i'){art=pictorialArt(pat,L,r);}
  else if(pat===10){for(i=0;i<28;i++){var sx=18+r()*164,sy=165+r()*105,k=1.5+r()*(i<5?8:3);art+='<path d="M'+sx+' '+(sy-k)+' Q'+sx+' '+sy+' '+(sx+k)+' '+sy+' Q'+sx+' '+sy+' '+sx+' '+(sy+k)+' Q'+sx+' '+sy+' '+(sx-k)+' '+sy+' Q'+sx+' '+sy+' '+sx+' '+(sy-k)+'Z" fill="'+ac+'"/>';}}
  else if(pat===11){for(j=0;j<3;j++)for(i=0;i<(j%2?4:5);i++){var fx=(j%2?40:20)+i*40,fy=215+j*28;[20,14,8].forEach(function(q){art+='<path d="M'+(fx-q)+' '+fy+' A'+q+' '+q+' 0 0 1 '+(fx+q)+' '+fy+'" fill="none" stroke="'+ac+'" stroke-width="2"/>';});}}
  else if(pat===12){for(i=0;i<5;i++)for(j=0;j<7;j++){var lx=40+j*20,ly=175+i*20;art+='<path d="M'+lx+' '+(ly-10)+' L'+(lx+10)+' '+ly+' L'+lx+' '+(ly+10)+' L'+(lx-10)+' '+ly+'Z" fill="none" stroke="'+ac+'" stroke-width="1.5"/>';}}
  else if(pat===13){[-1,1].forEach(function(side){for(i=0;i<8;i++){var an=.25+i*.32,px=100+side*Math.sin(an)*52,py=220+Math.cos(an)*44;art+='<ellipse cx="'+px+'" cy="'+py+'" rx="5" ry="13" fill="'+ac+'" transform="rotate('+(side*(90-an*57.3+28))+' '+px+' '+py+')"/>';}});art+='<circle cx="100" cy="220" r="7" fill="'+ac+'"/>';}
  else if(pat===0){for(i=0;i<6;i++)art+='<circle cx="100" cy="195" r="'+(22+i*17)+'" fill="none" stroke="'+ac+'" stroke-width="'+(i%2?1:3)+'" opacity="'+(.95-i*.1)+'"/>';}
  else if(pat===1){for(i=0;i<7;i++){var wd=40+r()*120;art+='<rect x="'+(i%2?200-wd:0)+'" y="'+(172+i*16)+'" width="'+wd+'" height="9" fill="'+ac+'" opacity="'+(.5+r()*.5)+'"/>';}}
  else if(pat===2){for(i=-4;i<16;i++)art+='<line x1="'+(i*16)+'" y1="300" x2="'+(i*16+110)+'" y2="170" stroke="'+ac+'" stroke-width="2" opacity=".6"/>';}
  else if(pat===4){for(i=0;i<13;i++){var an=Math.PI*(i+.5)/13;art+='<line x1="100" y1="262" x2="'+(100-Math.cos(an)*95)+'" y2="'+(262-Math.sin(an)*85)+'" stroke="'+ac+'" stroke-width="3" opacity=".75"/>';}art+='<circle cx="100" cy="262" r="26" fill="'+ac+'"/>';}
  else if(pat===5){for(i=0;i<40;i++)art+='<circle cx="'+(30+(i%8)*20)+'" cy="'+(185+Math.floor(i/8)*18)+'" r="'+(2+r()*5)+'" fill="'+ac+'"/>';}
  else if(pat===6){for(i=0;i<6;i++){var y=182+i*18;art+='<path d="M0 '+y+' q25 -14 50 0 t50 0 t50 0 t50 0" fill="none" stroke="'+ac+'" stroke-width="3" opacity="'+(.95-i*.1)+'"/>';}}
  else if(pat===7){art+='<rect x="12" y="12" width="176" height="276" fill="none" stroke="'+ac+'" stroke-width="3"/><rect x="19" y="19" width="162" height="262" fill="none" stroke="'+ac+'" stroke-width="1"/><polygon points="100,185 118,215 100,245 82,215" fill="'+ac+'"/>';}
  else if(pat===8){for(i=0;i<4;i++){var rr=62-i*15;art+='<path d="M'+(100-rr)+' 248 V'+(218-(3-i)*3)+' a'+rr+' '+rr+' 0 0 1 '+(rr*2)+' 0 V248" fill="none" stroke="'+ac+'" stroke-width="5" opacity="'+(1-i*.18)+'"/>';}}
  else if(pat===9){for(i=0;i<24;i++)if(r()<.7)art+='<rect x="'+(40+(i%6)*20)+'" y="'+(180+Math.floor(i/6)*20)+'" width="18" height="18" fill="'+ac+'" opacity="'+(.4+r()*.6)+'"/>';}
  else{for(i=0;i<5;i++)art+='<polygon points="'+(i*40)+',300 '+(i*40+20)+','+(200+r()*60)+' '+(i*40+40)+',300" fill="'+ac+'" opacity="'+(.5+r()*.5)+'"/>';}
  var win=fam==='e'&&pat===5;
  var f=L.font,type=win&&L.coverType!=='caps'?'centred':L.coverType,t=f.up||type==='caps'?b.spine.toUpperCase():b.spine;
  var fs=Math.max(11,Math.min(22,22-Math.max(0,b.spine.length-16)*.5));
  if(type==='left')fs=Math.max(14,Math.min(27,27-Math.max(0,b.spine.length-10)*.6));
  if(type==='stacked')fs=Math.max(16,Math.min(30,30-Math.max(0,b.spine.length-8)*.8));
  if(type==='caps')fs*=.82;
  if(type==='label')fs*=.82;
  if(type==='vertical')fs=30;
  if(win)fs=Math.min(fs,15);
  var sc=textScale(b);fs*=sc;
  /* Spacing between title and author, only where they sit close enough to move. The windowed cover moves both
     (tight: much closer; wide: a little, the window is small); author-first moves the title away from or towards the author. */
  var gs=gapStep(b),ctTop=null,caBottom=null,maxAttr='';
  if(gs&&win){var shift=gs<0?-gs*2.5:-gs*.3;ctTop=31+shift;caBottom=33+shift;maxAttr=' data-max="'+(shift>0?Math.min(.3,(28-2*shift)/100):.3)+'"';}
  else if(gs&&type==='author'){ctTop=24+(gs<0?gs*2:gs*2.5);if(gs>0)maxAttr=' data-max="'+(.5-gs*.025)+'"';}
  var caStyle=[];if(sc!==1)caStyle.push('font-size:'+(win?7:type==='left'?9:8)*sc+'px');if(caBottom!=null)caStyle.push('bottom:'+caBottom+'%');
  var ink=win?';color:'+L.bg:type==='band'?';background:'+L.fg+';color:'+L.bg:type==='label'?';background:'+L.bg+';border-color:'+L.ac:'';
  var words=type==='stacked'?t.split(' ').map(esc).join('<br>'):esc(t);
  var grain=textureClass(b)?'<i class="grain '+textureClass(b)+'"></i>':'';
  return '<div class="vol '+formatOf(b)+' set-'+type+(win?' window':fam==='e'&&pat>0?' cloth':'')+'"><div class="board" style="background:'+L.bg+'"></div><div class="leaves"></div><div class="cover" style="background:'+L.bg+';color:'+L.fg+'"><svg viewBox="0 0 200 300" preserveAspectRatio="none" aria-hidden="true">'+art+'</svg>'+
    '<div class="ct"'+(maxAttr||(win?' data-max=".3"':''))+' style="font-family:'+f.name+';font-weight:'+f.w+';font-size:'+fs+'px'+ink+(ctTop!=null?';top:'+ctTop+'%':'')+'">'+words+'</div>'+
    '<div class="ca"'+(caStyle.length?' style="'+caStyle.join(';')+'"':'')+'><span style="background:'+(win?L.fg+';color:'+L.bg:L.bg)+'">'+esc(b.author)+'</span></div>'+grain+'</div></div>';
}
