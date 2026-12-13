/* The "Pictorial" designs: small original drawings, shared by spines and covers.
   Each is drawn in a 100 x 100 box in one colour (c), with details cut out in the ground colour (bg). */
function el(d,fill){return '<path d="'+d+'" fill="'+fill+'"/>';}
/* a five-petalled blossom centred at x,y */
export function blossom(x,y,r,c,eye,turn){
  var s='';
  for(var i=0;i<5;i++)s+='<ellipse cx="'+x+'" cy="'+(y-r*.56)+'" rx="'+r*.4+'" ry="'+r*.55+'" fill="'+c+'" transform="rotate('+((turn||0)+i*72)+' '+x+' '+y+')"/>';
  return s+'<circle cx="'+x+'" cy="'+y+'" r="'+r*.24+'" fill="'+eye+'"/>';
}
export function leaf(x,y,len,c,turn){return '<path d="M'+x+' '+y+'q'+len*.5+' '+(-len*.38)+' '+len+' 0q'+(-len*.5)+' '+len*.38+' '+(-len)+' 0Z" fill="'+c+'" transform="rotate('+turn+' '+x+' '+y+')"/>';}
/* a star with four drawn-in points */
export function star(x,y,k,c){return el('M'+x+' '+(y-k)+'Q'+x+' '+y+' '+(x+k)+' '+y+'Q'+x+' '+y+' '+x+' '+(y+k)+'Q'+x+' '+y+' '+(x-k)+' '+y+'Q'+x+' '+y+' '+x+' '+(y-k)+'Z',c);}
export var FIGURES={
  /* two heads in profile, facing left: her hair gathered in a chignon, */
  bustf:function(c,bg){
    return el('M47 8C62 6 74 15 75 30C76 36 74 42 71 46C80 44 87 50 85 58C83 65 74 66 69 60C67 65 66 69 67 73C76 77 85 83 88 96H16C18 86 27 79 40 76C42 72 42 68 41 65C36 66 30 65 30 60L31 56L28 54L30 51L24 48C23 46 27 42 30 37C30 33 28 30 30 25C32 15 38 9 47 8Z',c)+
      '<path d="M33 24C43 25 50 18 52 11M52 11C51 27 58 40 71 46M40 76C49 84 60 82 67 73" fill="none" stroke="'+bg+'" stroke-width="2.2" stroke-linecap="round"/>';
  },
  /* his with a rolled side curl and a ribboned queue, a high collar and lapels */
  bustm:function(c,bg){
    return el('M48 9C64 7 76 17 76 32C76 40 73 46 70 50L69 62C78 67 88 77 90 96H14C17 81 26 73 40 69L42 64C35 65 30 63 31 58L32 55L29 53L31 50L25 47C24 45 29 41 31 37C31 34 29 31 31 27C33 16 39 10 48 9Z',c)+
      el('M70 46C78 44 82 50 80 57L88 72L82 71L79 78L72 58C69 54 68 49 70 46Z',c)+el('M70 49L86 42L83 52L89 59L74 55Z',c)+
      '<path d="M34 24C44 26 54 20 58 14M51 35C60 33 66 40 63 47C60 52 52 50 53 44C54 41 58 41 59 44M40 69C48 77 60 75 69 62M42 72L38 96M62 72L50 96M70 50C71 53 72 55 74 56" fill="none" stroke="'+bg+'" stroke-width="2.2" stroke-linecap="round"/>';
  },
  flower:function(c,bg){
    return '<path d="M50 48C47 66 53 80 50 98" fill="none" stroke="'+c+'" stroke-width="3.5" stroke-linecap="round"/>'+
      leaf(50,80,30,c,-32)+leaf(50,88,28,c,212)+
      (function(){var s='';for(var i=0;i<10;i++)s+='<ellipse cx="50" cy="17" rx="7.5" ry="17" fill="'+c+'" transform="rotate('+i*36+' 50 36)"/>';return s;})()+
      '<circle cx="50" cy="36" r="12" fill="'+bg+'"/><circle cx="50" cy="36" r="8" fill="'+c+'"/>';
  },
  moon:function(c){return el('M62 6A45 45 0 1 0 92 72A36 36 0 1 1 62 6Z',c);},
  sun:function(c){
    var s='<circle cx="50" cy="50" r="23" fill="'+c+'"/>';
    for(var i=0;i<12;i++)s+='<path d="M45 22L50 '+(i%2?9:1)+'L55 22Z" fill="'+c+'" transform="rotate('+i*30+' 50 50)"/>';
    return s;
  },
  /* a lit bulb: glass, filament, screw base and rays */
  bulb:function(c,bg){
    var s=el('M50 18C34 18 24 30 24 43C24 52 29 57 34 63C37 67 39 70 39 74H61C61 70 63 67 66 63C71 57 76 52 76 43C76 30 66 18 50 18Z',c)+
      '<path d="M44 73L42 48L46 53L50 47L54 53L58 48L56 73" fill="none" stroke="'+bg+'" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>'+
      '<path d="M40 79H60M40 85H60" stroke="'+c+'" stroke-width="4" stroke-linecap="round"/>'+el('M43 90H57L53 96H47Z',c);
    return s+'<path d="M50 3V11M22 14L28 20M78 14L72 20M9 42H17M83 42H91M15 66L22 62M85 66L78 62" stroke="'+c+'" stroke-width="3.5" stroke-linecap="round"/>';
  },
  /* an eagle's head and neck in profile, facing left, with a hooked beak */
  eagle:function(c,bg){
    return el('M14 56C11 43 18 34 33 31C39 18 54 11 68 15C82 20 87 34 85 48C84 62 88 76 95 90L82 86L81 97L70 88L64 98L56 87L45 95C47 80 46 68 37 58C32 55 27 54 24 55C21 58 20 63 21 68C17 65 15 61 14 56Z',c)+
      '<path d="M41 27C38 36 39 44 44 49C36 48 28 47 20 50" fill="none" stroke="'+bg+'" stroke-width="2.4" stroke-linecap="round"/>'+
      '<path d="M46 31L63 29" stroke="'+bg+'" stroke-width="3.2" stroke-linecap="round"/><circle cx="54" cy="36" r="4" fill="'+bg+'"/>'+
      '<path d="M66 56q4 10 2 18M76 62q4 8 3 15M56 66q3 8 1 14" fill="none" stroke="'+bg+'" stroke-width="2" stroke-linecap="round"/>';
  }
};
/* an inline SVG of one figure, filling its box without stretching */
export function figureSvg(name,c,bg){return '<svg viewBox="0 0 100 100" width="100%" height="100%" style="display:block" aria-hidden="true">'+FIGURES[name](c,bg)+'</svg>';}
/* a conifer with stepped boughs: tip at x,y, reaching down to base */
function fir(x,y,half,base,c){
  var h=base-y;
  return el('M'+x+' '+y+'L'+(x+half*.55)+' '+(y+h*.34)+'H'+(x+half*.28)+'L'+(x+half*.8)+' '+(y+h*.64)+'H'+(x+half*.48)+'L'+(x+half)+' '+base+'H'+(x-half)+'L'+(x-half*.48)+' '+(y+h*.64)+'H'+(x-half*.8)+'L'+(x-half*.28)+' '+(y+h*.34)+'H'+(x-half*.55)+'Z',c);
}
/* two rows of tree tops across a w x h box */
export function treeline(w,h,c,bg,r){
  var back='',front='',n=Math.max(2,Math.round(w/(h*.34))),step=w/n,i;
  for(i=0;i<=n;i++)back+=fir(i*step,h*(.02+r()*.22),step*.72,h,c);
  for(i=0;i<n;i++)front+=fir((i+.5)*step,h*(.3+r()*.22),step*.68,h,c);
  return '<g opacity=".55">'+back+'</g><g stroke="'+bg+'" stroke-width="'+Math.max(.5,step*.05)+'">'+front+'</g>';
}
/* a chain of triangles down one edge, base to base, each pointing inward from x; a negative depth points left */
export function triangleRun(x,h,depth,c,fg){
  var side=Math.abs(depth)*1.25,n=Math.max(3,Math.round(h/side)),step=h/n,s='';
  for(var i=0;i<n;i++)s+=el('M'+x+' '+i*step+'L'+(x+depth)+' '+(i+.5)*step+'L'+x+' '+(i+1)*step+'Z',i%2?fg:c);
  return s;
}
/* rows of dots across a w x h box, large at the foot and shrinking upwards; alternate rows are staggered */
export function dotFade(w,h,cols,c){
  var gap=w/cols,rows=Math.max(3,Math.round(h/(gap*.9))),step=h/rows,s='';
  for(var j=0;j<rows;j++){
    var r=Math.min(gap,step)*(.08+.44*j/(rows-1));
    for(var i=0;i<cols+(j%2?1:0);i++)s+='<circle cx="'+(i*gap+(j%2?0:gap/2))+'" cy="'+(j+.5)*step+'" r="'+r+'" fill="'+c+'"/>';
  }
  return s;
}
/* a row of buildings standing on the foot of a w x h box, with lit windows */
export function skyline(w,h,c,bg,r){
  var s='',x=0,unit=Math.min(h*.24,w/3),n=0;
  while(x<w-.5){
    var bw=unit*(.75+r()*.6);if(w-x-bw<unit*.6)bw=w-x;
    var top=h*(n%2?.34+r()*.3:.1+r()*.28),kind=Math.floor(r()*4),mid=x+bw/2;
    s+='<rect x="'+x+'" y="'+top+'" width="'+bw+'" height="'+(h-top)+'" fill="'+c+'"/>';
    if(kind===1)s+=el('M'+x+' '+top+'L'+mid+' '+(top-h*.09)+'L'+(x+bw)+' '+top+'Z',c);
    else if(kind===2)s+='<rect x="'+(x+bw*.2)+'" y="'+(top-h*.05)+'" width="'+bw*.6+'" height="'+h*.06+'" fill="'+c+'"/>';
    else if(kind===3)s+='<rect x="'+(mid-bw*.03)+'" y="'+(top-h*.1)+'" width="'+bw*.06+'" height="'+h*.11+'" fill="'+c+'"/>';
    var cols=Math.max(2,Math.round(bw/(unit*.36))),gx=bw/cols,gy=gx*1.35;
    for(var y=top+gy*.4;y<h-gy;y+=gy)for(var i=0;i<cols;i++)if(r()<.55)s+='<rect x="'+(x+i*gx+gx*.3)+'" y="'+y+'" width="'+gx*.4+'" height="'+gy*.45+'" fill="'+bg+'"/>';
    x+=bw;n++;
  }
  return s;
}
/* Cover art for the Pictorial motifs (200 x 300 viewBox): 0 floral, 1 trees, 2 female bust, 3 male bust, 4 flower, 5 crescent moon, 6 starry, 7 eagle, 8 triangles, 9 dotted, 10 sun, 11 light bulb, 12 skyline. */
export function pictorialArt(n,L,r){
  var a=L.ac,bg=L.bg,fg=L.fg,s='',i,j;
  function place(name,x,y,size){return '<g transform="translate('+x+' '+y+') scale('+size/100+')">'+FIGURES[name](a,bg)+'</g>';}
  if(n===0){
    for(j=0;j<9;j++)for(i=0;i<6;i++){
      var x=i*38+(j%2?19:0)+r()*10-5,y=j*36+r()*10-5;
      s+='<g opacity="'+(y<150?.3:.95)+'">'+leaf(x+9,y+9,15,a,30+r()*60)+blossom(x,y,9+r()*5,(i+j)%3?a:fg,bg,r()*72)+'</g>';
    }
    return s;
  }
  if(n===1)return '<g transform="translate(0 170)">'+treeline(200,130,a,bg,r)+'</g>';
  if(n===2||n===3)return '<ellipse cx="100" cy="213" rx="44" ry="54" fill="none" stroke="'+a+'" stroke-width="2.5"/><ellipse cx="100" cy="213" rx="39" ry="49" fill="none" stroke="'+a+'" stroke-width="1"/>'+place(n===2?'bustf':'bustm',66,176,68);
  if(n===4)return place('flower',55,166,100);
  if(n===5)return place('moon',62,172,82);
  if(n===6){
    for(i=0;i<55;i++){var sy=8+r()*284,k=i%9===0?7+r()*3:1.5+r()*3;s+=star(8+r()*184,sy,k,i%4?a:fg).replace('/>',' opacity="'+(sy<150?.55:1)+'"/>');}
    return s;
  }
  if(n===8)return triangleRun(0,300,16,a,fg)+triangleRun(200,300,-16,a,fg);
  if(n===9)return '<g transform="translate(0 155)">'+dotFade(200,145,9,a)+'</g>';
  if(n===10)return place('sun',55,168,90);
  if(n===11)return place('bulb',55,166,92);
  if(n===12)return '<g transform="translate(0 175)">'+skyline(200,125,a,bg,r)+'</g>';
  return place('eagle',52,166,100);
}
