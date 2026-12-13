import {CLOTH} from './editions.js';
/* ---------- palettes [spine, text, accent] and fonts ---------- */
var PALSETS={
 'Literary':[['#2f3e46','#f2e8cf','#c8a86a'],['#7b2d26','#f6e7cb','#d9b26f'],['#e8dcc4','#2b2b2b','#a63d2f'],['#1f3a5f','#f0ebe0','#d1a054'],['#4a5d3a','#efe6d2','#d98b3a']],
 'Mystery':[['#16181d','#e8e3d5','#b8352c'],['#2a2433','#e4dccf','#d0a24a'],['#0f2a2e','#e8e0cc','#c4573a'],['#3a2a22','#efe0c8','#cf9e4a'],['#1b1b1b','#f2f2f2','#e0a526']],
 'Sci-Fi':[['#0d2b45','#d8f3ff','#ff6f59'],['#1d1a39','#e5e0ff','#35e0c1'],['#f2efe6','#16202a','#2a6df4'],['#0b3d3a','#e0fff6','#ffb43a'],['#2a2a2a','#eaeaea','#ff4f81']],
 'Fantasy':[['#3a1f4a','#f3e3b0','#c99a3b'],['#1f3d2b','#f1e6bf','#b5762f'],['#5a1e2b','#f4e2c2','#d7b25a'],['#233a5e','#f4ecd6','#c9a24d'],['#40302a','#f0e0bf','#9fc0a0']],
 'History':[['#5b4636','#f1e6d0','#c4a15a'],['#35432f','#ece3cc','#b88a44'],['#6a2c2c','#efe1c6','#c9a96a'],['#2e3a4a','#e9e2cf','#b9893d'],['#8a7a5a','#1f1a12','#f0e7d0']],
 'Science':[['#f4f1ea','#1c2a39','#e4572e'],['#0e6e6e','#f6f1e1','#f2c14e'],['#fdf3d0','#222222','#2e86ab'],['#233d4d','#fe7f2d','#fcca46'],['#e9ecef','#1b263b','#c1121f']],
 'Memoir':[['#e8c9b5','#3b2a25','#7a3b2e'],['#d9d2b8','#2f3b2a','#a65e2e'],['#c7d3d0','#27393a','#b4543a'],['#f0d98c','#3a2c1a','#9a3b26'],['#b9c2d9','#22304a','#c55a3b']],
 'Jewel':[['#0f5c4a','#f3ead2','#d8ab4c'],['#27348b','#f1eede','#e3b23c'],['#6d1f5c','#f7e6ee','#e0a458'],['#8f1438','#f8e9e0','#e9b872'],['#045a78','#eefaf8','#f28f3b']],
 'Bright':[['#d7263d','#fff6e9','#ffd23f'],['#f4b400','#23180a','#c1272d'],['#1565c0','#f5f9ff','#ffca3a'],['#2e8b57','#fbfff4','#ffdd57'],['#ff7a59','#2a1410','#fff1d6'],['#7b4fc9','#fbf7ff','#ffd166']],
 'Pastel':[['#f4c6cf','#43202a','#a8455c'],['#bfe3d0','#1d3b30','#3d8168'],['#cfe0f5','#1e2d4a','#5273b0'],['#e3d4f1','#33224a','#7d5ba6'],['#fbe7b2','#47350f','#c0812b']],
 'Earth':[['#a4542f','#fbeedd','#f0c987'],['#6b7a45','#f7f2dc','#e0a84e'],['#c8923f','#23180b','#5d2e1a'],['#7f6a55','#f8efe2','#e5b181'],['#3f5b5a','#eef1e6','#d68c5b']],
 'Neutral':[['#f7f5f0','#161616','#b0302a'],['#101010','#f5f2ea','#c9a227'],['#8d949a','#14181b','#f4f1ea'],['#3d4145','#eceae4','#8fc1b5'],['#d8d3c8','#26231e','#365f7d']]
};
/* f = average character width as a fraction of font size; up = set in capitals */
export var FONTS=[
 {name:"'Playfair Display'",w:700,f:.54},{name:"'Bebas Neue'",w:400,f:.40,up:1},{name:"'Cormorant Garamond'",w:700,f:.45},
 {name:"'Oswald'",w:500,f:.46,up:1},{name:"'Abril Fatface'",w:400,f:.55},{name:"'Libre Baskerville'",w:700,f:.58},
 {name:"'DM Serif Display'",w:400,f:.50},{name:"'Special Elite'",w:400,f:.60},{name:"'Space Mono'",w:700,f:.62},
 {name:"'Alfa Slab One'",w:400,f:.64},{name:"'Josefin Sans'",w:600,f:.50,up:1},{name:"'Cinzel'",w:700,f:.62,up:1},
 {name:"'Archivo Black'",w:400,f:.66},{name:"'Lora'",w:600,f:.52},
 {name:"'Italiana'",w:400,f:.48},{name:"'Marcellus'",w:400,f:.54},{name:"'Righteous'",w:400,f:.58},{name:"'Rozha One'",w:400,f:.54}
];
/* Contemporary family: [ground, text, shape, second shape], with its own faces */
export var MODPALS=[
 ['#ff5a36','#1c0f0a','#ffc6d9','#2438d6'],['#2438d6','#fff4e6','#ff8a5c','#c9f24d'],['#c9f24d','#14210f','#ff5fa2','#1f6f54'],
 ['#ffc6d9','#3a0d22','#ff4b2b','#7a3cff'],['#12372a','#f6f0dc','#ff9f68','#9fe0c0'],['#f3ecdf','#171717','#ff5a36','#2f6bff'],
 ['#7a3cff','#fdf7ff','#ffb000','#ff6fb5'],['#ffb000','#231500','#e8365d','#0f7c8c'],['#0f7c8c','#f2fffb','#ffd166','#ff7a66'],
 ['#161616','#f5f1e8','#c9f24d','#ff5fa2'],['#b9d8ff','#0d1b3d','#ff6b4a','#3d5afe'],['#8c1c3f','#ffe9dc','#ff8fa3','#f6b93b']
];
export var MODFONTS=[
 {name:"'Bricolage Grotesque'",w:800,f:.56},{name:"'Syne'",w:800,f:.66},{name:"'Space Grotesk'",w:700,f:.57},
 {name:"'Fraunces'",w:800,f:.58},{name:"'Unbounded'",w:700,f:.76},{name:"'Anton'",w:400,f:.46,up:1},
 {name:"'DM Sans'",w:800,f:.56},{name:"'Gloock'",w:400,f:.55},{name:"'Shrikhand'",w:400,f:.62}
];
/* Bookish faces, added in v0.0.28 after the other two lists, so no book is dealt one: they are chosen by hand or shuffled to.
   Dealing picks by position in FONTS and MODFONTS, which this does not change. f is an estimate until seen in the real face. */
export var BOOKFONTS=[
 {name:"'EB Garamond'",w:700,f:.46},{name:"'Libre Caslon Text'",w:700,f:.55},{name:"'Old Standard TT'",w:700,f:.55},
 {name:"'Bodoni Moda'",w:700,f:.54},{name:"'Spectral'",w:700,f:.50},{name:"'Goudy Bookletter 1911'",w:400,f:.47},
 {name:"'IM Fell English'",w:400,f:.46},{name:"'Forum'",w:400,f:.52},{name:"'UnifrakturCook'",w:700,f:.52},
 {name:"'Cinzel Decorative'",w:700,f:.66,up:1}
];
export var MODLAYOUTS=['sun','blocks','pebbles','wave','fade','tiles','poster'];
/* ---------- design parts ---------- */
/* A book's design is six choices: a font and palette shared by spine and cover, then typesetting and motif for each side. */
export var ALLFONTS=FONTS.concat(MODFONTS,BOOKFONTS);
export function fontGroup(i){return i<FONTS.length?'Classic':i<FONTS.length+MODFONTS.length?'Contemporary':'Bookish';}
export function fontName(f){return f.name.replace(/'/g,'');}
export var PALETTES=[];
Object.keys(PALSETS).forEach(function(g){PALSETS[g].forEach(function(p,i){PALETTES.push({key:g+' '+(i+1),group:g,bg:p[0],fg:p[1],ac:p[2]});});});
MODPALS.forEach(function(p,i){PALETTES.push({key:'Contemporary '+(i+1),group:'Contemporary',modern:true,bg:p[0],fg:p[1],ac:p[2],a2:p[3]});});
/* Strong colours, added after the dealt palettes: the random deal never reads these. They are pitched
   brighter than they appear, because the warm filter on the books mutes them. */
var BOLDPALS={
 'Red':[['#e00000','#fff6ec','#ffd000'],['#b00014','#fff1e6','#ff9d8a'],['#ff1a0a','#170200','#ffffff'],['#8a0010','#ffe9c2','#ffb300']],
 'Yellow':[['#ffd400','#171200','#d10000'],['#ffe600','#0a1a66','#0050e0'],['#ffb800','#1d0f00','#fff6c8'],['#fff04a','#10240f','#007a33']],
 'Blue':[['#0038e0','#ffffff','#ffd400'],['#001a8c','#eef4ff','#00b4ff'],['#0077f0','#ffffff','#001452'],['#00b0ff','#001233','#fff200']],
 'Green':[['#008a24','#ffffff','#ffe100'],['#005a1c','#f0fff0','#5cf04a'],['#2fc000','#041a00','#ffffff'],['#007a5c','#effff8','#ffb000']]
};
export var BOLD=[];
Object.keys(BOLDPALS).forEach(function(g){BOLDPALS[g].forEach(function(p,i){BOLD.push({key:g+' '+(i+1),group:g,bg:p[0],fg:p[1],ac:p[2]});});});
PALETTES=PALETTES.concat(BOLD);
/* Editions palettes, also added last: black and white, and six cloth colours with a foil-like accent. */
var EDPALS={
 /* black and white first, then (v0.0.31) black and white each with one colour, which is both the text and the accent (as Black with white is), so the colour is the only second colour */
 'Monochrome':[['#0e0e0e','#f8f6f0','#f8f6f0'],['#f8f6f0','#0e0e0e','#0e0e0e'],
  ['#0e0e0e','#e8232b','#e8232b'],['#0e0e0e','#d9ad3a','#d9ad3a'],['#0e0e0e','#1fb58a','#1fb58a'],['#0e0e0e','#3a7bff','#3a7bff'],['#0e0e0e','#ff8a24','#ff8a24'],['#0e0e0e','#ff4f9a','#ff4f9a'],
  ['#f8f6f0','#d8232a','#d8232a'],['#f8f6f0','#1f4fd8','#1f4fd8'],['#f8f6f0','#0f7a4a','#0f7a4a'],['#f8f6f0','#e8590c','#e8590c'],['#f8f6f0','#e0266f','#e0266f'],['#f8f6f0','#0b7f85','#0b7f85'],
  /* v0.0.34: each of those reversed, the colour as the ground */
  ['#e8232b','#0e0e0e','#0e0e0e'],['#d9ad3a','#0e0e0e','#0e0e0e'],['#1fb58a','#0e0e0e','#0e0e0e'],['#3a7bff','#0e0e0e','#0e0e0e'],['#ff8a24','#0e0e0e','#0e0e0e'],['#ff4f9a','#0e0e0e','#0e0e0e'],
  ['#d8232a','#f8f6f0','#f8f6f0'],['#1f4fd8','#f8f6f0','#f8f6f0'],['#0f7a4a','#f8f6f0','#f8f6f0'],['#e8590c','#f8f6f0','#f8f6f0'],['#e0266f','#f8f6f0','#f8f6f0'],['#0b7f85','#f8f6f0','#f8f6f0']],
 'Clothbound':[['#1f5f5b','#f3ead2','#e0c274'],['#6e1f2c','#f6ead6','#d9b46c'],['#1f2f5a','#f2ecdd','#c9a24d'],['#2e5236','#f1ead6','#d8b45a'],['#b9812c','#1d1608','#fff1cf'],['#6b3a5e','#f4e8ee','#e3bf7a']]
};
var MONONAMES=['Black with white','White with black','Black with red','Black with gold','Black with emerald','Black with cobalt','Black with orange','Black with pink','White with red','White with blue','White with green','White with orange','White with pink','White with teal',
 'Red with black','Gold with black','Emerald with black','Cobalt with black','Orange with black','Pink with black',
 'Red with white','Blue with white','Green with white','Orange with white','Pink with white','Teal with white'];
export var EDITIONS=[];
Object.keys(EDPALS).forEach(function(g){EDPALS[g].forEach(function(p,i){EDITIONS.push({key:g==='Monochrome'?MONONAMES[i]:g+' '+(i+1),group:g,edition:true,bg:p[0],fg:p[1],ac:p[2]});});});
PALETTES=PALETTES.concat(EDITIONS);
/* The palette picker's headings, in the order shown. Display only: books store the key, and dealing reads PALSETS. */
var monoHead=function(k){return /^Black with/.test(k)?'Black with colour':/^White with/.test(k)?'White with colour':/with black$/.test(k)?'Colour with black':'Colour with white';};
var headed=function(test){return PALETTES.filter(test);};
export var PALETTE_GROUPS=['Black with colour','Colour with black','White with colour','Colour with white'].map(function(h){
  return [h,headed(function(p){return p.group==='Monochrome'&&monoHead(p.key)===h;})];
}).concat([
  ['Clothbound',headed(function(p){return p.group==='Clothbound';})],
  ['Bold',BOLD],
  ['Classic',headed(function(p){return !p.modern&&!p.edition&&BOLD.indexOf(p)<0;})],
  ['Contemporary',headed(function(p){return p.modern;})]
]);
/* [key, name, family] */
/* Display order only: books store the key. Typesetting says how the title is set; the author's name is its own choice (SPINE_AUTHORS). */
var SPINE_TYPES=[['side','Sideways'],['caps','Spaced capitals'],['stacked','Stacked']];
/* how the author is named on the spine ('short' is the initial and surname every dealt spine uses; 'none' leaves the author off) */
var SPINE_AUTHORS=[['full','Full name'],['short','Initial and surname'],['surname','Surname only'],['initials','Initials'],['none','No author']];
var COVER_TYPES=[['centred','Centred','Classic'],['left','Left-set','Contemporary'],['author','Author first','Classic'],['stacked','Large stacked words','Contemporary'],['caps','Spaced capitals','Classic'],['label','Boxed label','Classic'],['band','Title band','Contemporary'],['vertical','Sideways title','Contemporary']];
var SPINE_MOTIFS=[['plain','Plain']].concat(
  [['classic','Double rules'],['banded','Banded head'],['split','Split block'],['ornate','Framed'],['minimal','Single dot'],['label','Title label'],['raised','Raised bands'],['stripes','Triple stripes'],['edge','Side bar'],['capped','Capped'],['diamond','Diamond'],['stack','Short rule'],['pinstripe','Pinstripes'],['arch','Arched head'],['chevron','Chevrons'],['medallion','Medallion']].map(function(m){return m.concat('Classic');}),
  [['sun','Half sun'],['blocks','Colour blocks'],['pebbles','Pebbles'],['wave','Wave'],['fade','Fade'],['tiles','Tiles'],['poster','Poster'],['confetti','Confetti'],['rainbow','Rainbow arches'],['checker','Checkerboard'],['slant','Slanted block']].map(function(m){return m.concat('Contemporary');}));
var COVER_MOTIFS=[['plain','Plain']].concat(
  ['Rings','Bars','Diagonals','Peaks','Sunburst','Dots','Waves','Frame and diamond','Arches','Mosaic','Starfield','Deco fan','Lattice','Laurel'].map(function(n,i){return ['c'+i,n,'Classic'];}),
  ['Blobs','Orbs','Rising circles','Quarter circles','Dunes','Blocks','Sunset stripes','Checkerboard','Petals'].map(function(n,i){return ['m'+i,n,'Contemporary'];}));
/* appended last: the "Editions" family */
SPINE_MOTIFS=SPINE_MOTIFS.concat([['blackclassic','Black classic','Editions']],CLOTH.map(function(n,i){return ['cloth'+i,'Clothbound '+n.toLowerCase(),'Editions'];}),[['window','Windowed library','Editions']]);
COVER_MOTIFS=COVER_MOTIFS.concat([['e0','Black classic','Editions']],CLOTH.map(function(n,i){return ['e'+(i+1),'Clothbound '+n.toLowerCase(),'Editions'];}),[['e5','Windowed library','Editions']]);
/* v0.0.36: the "Pictorial" family, appended after Editions so no dealt or saved design moves */
var PICTORIAL=[['floral','Floral'],['trees','Trees'],['bustf','Female bust'],['bustm','Male bust'],['flower','Flower'],['moon','Crescent moon'],['starry','Starry'],['eagle','Eagle'],['triangles','Triangles'],['dotted','Dotted'],['sun1','Sun'],['bulb','Light bulb'],['skyline','Skyline']];
SPINE_MOTIFS=SPINE_MOTIFS.concat(PICTORIAL.map(function(m){return m.concat('Pictorial');}));
COVER_MOTIFS=COVER_MOTIFS.concat(PICTORIAL.map(function(m,i){return ['i'+i,m[1],'Pictorial'];}));
export var PARTS={
  font:{name:'Font',list:ALLFONTS.map(function(f,i){return [fontName(f),fontName(f),fontGroup(i)];})},
  pal:{name:'Palette',list:PALETTES.map(function(p){return [p.key,p.key,p.modern?'Contemporary':p.edition?'Editions':'Classic'];})},
  spineType:{name:'Typesetting',list:SPINE_TYPES},
  spineAuthor:{name:'Author name',list:SPINE_AUTHORS},
  spineOrder:{name:'Author position',list:[['below','Below the title'],['above','Above the title']]},
  spineMotif:{name:'Motif',list:SPINE_MOTIFS},
  coverType:{name:'Typesetting',list:COVER_TYPES},
  coverMotif:{name:'Motif',list:COVER_MOTIFS}
};
/* The motif pickers' headings, by what is drawn, shared by spine and cover. Display only: the lists in PARTS keep their order,
   which cover ids and shuffling depend on. Plain stays above the headings. */
var MOTIF_HEADS=[
  ['Rules and frames',['Double rules','Banded head','Framed','Frame and diamond','Title label','Raised bands','Side bar','Capped','Short rule','Single dot','Diamond','Arched head','Medallion','Deco fan']],
  ['Patterns',['Triple stripes','Pinstripes','Bars','Diagonals','Chevrons','Triangles','Dots','Dotted','Wave','Waves','Checkerboard','Tiles','Mosaic','Lattice','Confetti','Sunset stripes']],
  ['Shapes and colour',['Split block','Colour blocks','Blocks','Slanted block','Poster','Fade','Pebbles','Blobs','Orbs','Rings','Rising circles','Quarter circles','Arches','Rainbow arches']],
  ['Sky',['Sun','Half sun','Sunburst','Crescent moon','Starry','Starfield']],
  ['Nature',['Floral','Flower','Petals','Laurel','Trees','Peaks','Dunes']],
  ['Figures and objects',['Female bust','Male bust','Eagle','Light bulb','Skyline']],
  ['Editions',['Black classic'].concat(CLOTH.map(function(n){return 'Clothbound '+n.toLowerCase();}),['Windowed library'])]
];
export function motifGroups(part){
  var list=PARTS[part].list;
  return [['',list.filter(function(o){return o[0]==='plain';})]].concat(MOTIF_HEADS.map(function(h){
    return [h[0],h[1].map(function(n){return list.filter(function(o){return o[1]===n;})[0];}).filter(Boolean)];
  }));
}
export function isOption(part,v){return PARTS[part].list.some(function(o){return o[0]===v;});}
/* A different option for one part, from anywhere in its picker. */
export function shuffled(part,current){
  var pool=PARTS[part].list.filter(function(o){return o[0]!==current&&o[0]!=='plain'&&o[0]!=='none';});
  return pool[Math.floor(Math.random()*pool.length)][0];
}
/* ---------- library data (from the CSV export) ---------- */
export var PAL=Object.keys(PALSETS).reduce(function(a,k){return a.concat(PALSETS[k]);},[]);
