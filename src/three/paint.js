/* Paints a laid-out piece of the app (a spine, a cover, a plank) onto a canvas, so it can be used as a texture.
   It covers what this app draws with: backgrounds, gradients, borders, shadows rings, clip paths, inline SVG and text. */
const images=new Map();
function image(url){
  let p=images.get(url);
  if(!p){p=new Promise(done=>{const i=new Image();i.onload=()=>done(i);i.onerror=()=>done(null);i.src=url;});images.set(url,p);if(images.size>600)images.delete(images.keys().next().value);}
  return p;
}
/* split on commas that are not inside brackets or quotes */
function split(s,sep=','){
  const out=[];let d=0,q='',cur='';
  for(const c of s){
    if(q){if(c===q)q='';}else if(c==='"'||c==="'")q=c;else if(c==='(')d++;else if(c===')')d--;
    if(!q&&!d&&c===sep){out.push(cur.trim());cur='';}else cur+=c;
  }
  if(cur.trim())out.push(cur.trim());
  return out.filter(Boolean);
}
/* "calc(100% - 4px)", "12px", "30%" as pixels of len */
function length(s,len){
  let total=0;
  for(const m of s.replace(/calc|\(|\)/g,'').matchAll(/([+-]\s+)?(-?[\d.]+)(px|%)?/g))total+=(m[1]&&m[1][0]==='-'?-1:1)*(m[3]==='%'?len*m[2]/100:+m[2]);
  return total;
}
function stopsOf(parts,len){
  const stops=[];
  for(const part of parts){
    const bits=split(part,' '),colour=bits.shift();
    if(!bits.length)stops.push({colour,at:null});else for(const b of bits)stops.push({colour,at:length(b,len)});
  }
  if(!stops.length)return stops;
  if(stops[0].at==null)stops[0].at=0;
  if(stops[stops.length-1].at==null)stops[stops.length-1].at=len;
  let max=stops[0].at;
  for(const s of stops){if(s.at!=null)s.at=max=Math.max(max,s.at);}
  for(let i=1;i<stops.length;i++)if(stops[i].at==null){let j=i;while(stops[j].at==null)j++;const a=stops[i-1].at;stops[i].at=a+(stops[j].at-a)/(j-i+1);}
  return stops;
}
function gradient(g,layer,w,h){
  const repeat=layer.startsWith('repeating-'),radial=layer.includes('radial-gradient');
  const parts=split(layer.slice(layer.indexOf('(')+1,layer.lastIndexOf(')')));
  if(radial){
    let cx=w/2,cy=h/2,rx=w*.7,ry=h*.7;
    if(!/^(rgb|#|transparent)/.test(parts[0])){
      const head=parts.shift(),m=head.match(/(?:ellipse|circle)?\s*(.*?)(?:\s*at\s+(.*))?$/);
      const size=split(m[1]||'',' ');if(size.length){rx=length(size[0],w);ry=length(size[1]||size[0],h);}
      if(m[2]){const at=split(m[2],' ');cx=length(at[0],w);cy=length(at[1]||'50%',h);}
    }
    if(!(rx>0&&ry>0))return;
    const gr=g.createRadialGradient(0,0,0,0,0,1);
    for(const s of stopsOf(parts,1))add(gr,s.at,s.colour);
    g.save();g.translate(cx,cy);g.scale(rx,ry);g.fillStyle=gr;g.fillRect(-cx/rx,-cy/ry,w/rx,h/ry);g.restore();return;
  }
  let angle=180;
  if(/deg$/.test(parts[0]))angle=parseFloat(parts.shift());
  else if(/^to /.test(parts[0]))angle={'to top':0,'to right':90,'to bottom':180,'to left':270}[parts.shift()]??180;
  const a=angle*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a),len=Math.abs(w*dx)+Math.abs(h*dy);
  let stops=stopsOf(parts,len);if(!stops.length||!len)return;
  if(repeat){
    const first=stops[0].at,period=stops[stops.length-1].at-first;
    if(period<.5)return;
    const all=[];for(let k=0;k<len/period+1&&k<300;k++)for(const s of stops)all.push({colour:s.colour,at:s.at+k*period});
    stops=all;
  }
  const x0=w/2-dx*len/2,y0=h/2-dy*len/2,gr=g.createLinearGradient(x0,y0,x0+dx*len,y0+dy*len);
  /* a canvas fades "transparent" through black: give it the neighbouring colour with no alpha instead */
  stops.forEach((s,i)=>{
    let c=s.colour;
    if(c==='transparent'||/rgba\(0, 0, 0, 0\)/.test(c)){const n=(stops[i+1]||stops[i-1]||s).colour.match(/[\d.]+/g);if(n)c=`rgba(${n[0]},${n[1]},${n[2]},0)`;}
    add(gr,s.at/len,c);
  });
  g.fillStyle=gr;g.fillRect(0,0,w,h);
}
function add(gr,at,colour){try{gr.addColorStop(Math.max(0,Math.min(1,at)),colour);}catch(e){}}

/* the layers of a background, the last listed at the bottom */
async function background(g,cs,w,h){
  if(cs.backgroundColor&&cs.backgroundColor!=='rgba(0, 0, 0, 0)'){g.fillStyle=cs.backgroundColor;g.fillRect(0,0,w,h);}
  if(!cs.backgroundImage||cs.backgroundImage==='none')return;
  const layers=split(cs.backgroundImage),sizes=split(cs.backgroundSize||'auto'),positions=split(cs.backgroundPosition||'0% 0%'),repeats=split(cs.backgroundRepeat||'repeat');
  for(let i=layers.length-1;i>=0;i--){
    const layer=layers[i],size=split(sizes[i%sizes.length],' ');
    const url=layer.match(/^url\((["']?)(.*)\1\)$/s);
    let img=null,tw=w,th=h;
    if(url){img=await image(url[2].replace(/\\"/g,'"'));if(!img)continue;tw=img.width;th=img.height;}
    if(size[0]!=='auto'){tw=length(size[0],w)||tw;th=size[1]&&size[1]!=='auto'?length(size[1],h):(img?tw*img.height/img.width:h);}
    if(!(tw>=.5&&th>=.5))continue;
    if(!img&&tw>=w&&th>=h){gradient(g,layer,w,h);continue;}
    const tile=document.createElement('canvas'),k=2;tile.width=Math.max(1,Math.round(tw*k));tile.height=Math.max(1,Math.round(th*k));
    const t=tile.getContext('2d');t.scale(tile.width/tw,tile.height/th);
    if(img)t.drawImage(img,0,0,tw,th);else gradient(t,layer,tw,th);
    const pos=split(positions[i%positions.length],' '),px=length(pos[0],w-tw),py=length(pos[1]||'50%',h-th);
    if(repeats[i%repeats.length]==='no-repeat')g.drawImage(tile,px,py,tw,th);
    else{const pat=g.createPattern(tile,'repeat');pat.setTransform(new DOMMatrix([tw/tile.width,0,0,th/tile.height,px,py]));g.fillStyle=pat;g.fillRect(0,0,w,h);}
  }
}
function shape(g,cs,w,h){
  const clip=cs.clipPath;
  g.beginPath();
  if(clip&&clip.startsWith('polygon(')){
    split(clip.slice(8,-1)).forEach((p,i)=>{const [x,y]=split(p,' ');g[i?'lineTo':'moveTo'](length(x,w),length(y,h));});
    g.closePath();return;
  }
  if(clip&&clip.startsWith('ellipse(')){g.ellipse(w/2,h,w/2,h,0,0,Math.PI*2);return;}
  const r=['borderTopLeftRadius','borderTopRightRadius','borderBottomRightRadius','borderBottomLeftRadius'].map(k=>{
    const v=split(cs[k],' ');return {x:length(v[0],w),y:length(v[1]||v[0],h)};});
  if(g.roundRect)g.roundRect(0,0,w,h,r);else g.rect(0,0,w,h);
}
function shadows(g,cs,w,h){
  if(!cs.boxShadow||cs.boxShadow==='none')return;
  for(const s of split(cs.boxShadow).reverse()){
    if(!s.includes('inset'))continue;
    const colour=(s.match(/rgba?\([^)]*\)/)||[])[0];if(!colour)continue;
    const n=s.replace(colour,'').replace('inset','').trim().split(/\s+/).map(parseFloat);
    const spread=n[3]||0;if(!spread||n[0]||n[1]||n[2])continue;
    g.strokeStyle=colour;g.lineWidth=spread;g.strokeRect(spread/2,spread/2,w-spread,h-spread);
  }
}
function matrixOf(el,above){
  const t=getComputedStyle(el).transform;
  if(!t||t==='none')return above;
  const m=new DOMMatrix(t);m.e=0;m.f=0;return above.multiply(m);
}
async function svgImage(svg,w,h){
  const copy=svg.cloneNode(true);copy.setAttribute('width',w*2);copy.setAttribute('height',h*2);
  copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.removeAttribute('style');
  return image('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy)));
}
function words(g,node,origin,cs){
  const vertical=cs.writingMode.startsWith('vertical'),text=node.textContent;
  const range=document.createRange();
  g.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  g.fillStyle=cs.color;g.textAlign='center';g.textBaseline='middle';
  if('letterSpacing' in g)g.letterSpacing=cs.letterSpacing==='normal'?'0px':cs.letterSpacing;
  /* a line can also break after a hyphen or dash, so each side of one is placed separately */
  for(const m of text.matchAll(/[^\s\-\u2010\u2013\u2014]*[\-\u2010\u2013\u2014]+|[^\s\-\u2010\u2013\u2014]+/g)){
    range.setStart(node,m.index);range.setEnd(node,m.index+m[0].length);
    const r=range.getBoundingClientRect();if(!r.width)continue;
    const word=cs.textTransform==='uppercase'?m[0].toUpperCase():m[0];
    g.save();g.translate(r.left+r.width/2-origin.left,r.top+r.height/2-origin.top);
    if(vertical)g.rotate(Math.PI/2);
    g.fillText(word,0,0,(vertical?r.height:r.width)*1.08);
    g.restore();
  }
}
async function element(g,el,origin,above,root){
  if(!root&&el.matches('.book.ghost,.gap'))return;
  const cs=getComputedStyle(el);
  if(cs.display==='none'||(!root&&+cs.opacity===0))return;
  const r=el.getBoundingClientRect(),m=matrixOf(el,above);
  const w=el.offsetWidth??r.width,h=el.offsetHeight??r.height;
  g.save();
  if(!root)g.globalAlpha*=+cs.opacity;
  const place=()=>{g.translate(r.left+r.width/2-origin.left,r.top+r.height/2-origin.top);g.transform(m.a,m.b,m.c,m.d,0,0);g.translate(-w/2,-h/2);};
  if(el.tagName==='svg'){
    const img=await svgImage(el,r.width,r.height);
    if(img){place();g.drawImage(img,0,0,w??r.width,h??r.height);}
    g.restore();return;
  }
  if(root&&el.classList.contains('book')){g.fillStyle=cs.backgroundColor;g.fillRect(0,0,w,h);}
  const saved=g.getTransform(),clip=cs.clipPath;
  g.save();
  place();shape(g,cs,w,h);g.clip();
  await background(g,cs,w,h);
  if(el.classList.contains('cover')){const after=getComputedStyle(el,'::after');if(after.content!=='none'){const x=length(after.left,w),aw=length(after.width,w);g.save();g.translate(x,0);await background(g,after,aw,h);g.restore();}}
  const bw=parseFloat(cs.borderTopWidth)||0;
  if(bw&&cs.borderTopStyle!=='none'){
    g.strokeStyle=cs.borderTopColor;
    if(cs.borderTopStyle==='double'){g.lineWidth=bw/3;g.strokeRect(bw/6,bw/6,w-bw/3,h-bw/3);g.strokeRect(bw*5/6,bw*5/6,w-bw*5/3,h-bw*5/3);}
    else{shape(g,cs,w,h);g.lineWidth=bw*2;g.stroke();}
  }
  shadows(g,cs,w,h);
  g.restore();
  /* as on the page, only an element that hides its overflow cuts off what is inside it: tight lines of type
     reach a little past their box */
  if(root||cs.overflow!=='visible'||(clip&&clip!=='none')){place();shape(g,cs,w,h);g.clip();g.setTransform(saved);}
  for(const child of el.childNodes){
    if(child.nodeType===3){if(child.textContent.trim())words(g,child,origin,cs);}
    else if(child.nodeType===1&&child.tagName!=='BR'&&!child.matches('.books,.slot,.plate'))await element(g,child,origin,m,false);
  }
  /* shading laid over a book: the gradient overlay's wash, then the boards or folds and any texture */
  if(root&&el.classList.contains('book'))for(const pseudo of ['::before','::after']){
    const ps=getComputedStyle(el,pseudo);
    if(ps.content!=='none'){g.save();place();await background(g,ps,w,h);g.restore();}
  }
  g.restore();
}
export async function paint(el,scale=2){
  const origin=el.getBoundingClientRect();
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(2,Math.round(origin.width*scale));canvas.height=Math.max(2,Math.round(origin.height*scale));
  const g=canvas.getContext('2d');g.scale(canvas.width/Math.max(1,origin.width),canvas.height/Math.max(1,origin.height));
  await element(g,el,origin,new DOMMatrix(),true);
  return canvas;
}
