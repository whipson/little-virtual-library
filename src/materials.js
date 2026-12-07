import {mix} from './util.js';

export var WIDTHS={Narrow:400,Standard:600,Wide:900}, ROWS=[2,3,4,5];
/* wood species and their natural colour; MDF is paint grade; steel and glass take metal finishes */
export var MATERIALS={
  ash:{name:'Ash',kind:'wood',color:'#ad9370',grain:.1},
  oak:{name:'Oak',kind:'wood',color:'#a8743c',grain:.18},
  maple:{name:'Maple',kind:'wood',color:'#caa472',grain:.07},
  cherry:{name:'Cherry',kind:'wood',color:'#93482c',grain:.1},
  walnut:{name:'Walnut',kind:'wood',color:'#553725',grain:.17},
  mahogany:{name:'Mahogany',kind:'wood',color:'#6e2c20',grain:.13},
  pine:{name:'Knotty pine',kind:'wood',color:'#c99a55',grain:.2,knots:1},
  mdf:{name:'MDF (paint grade)',kind:'mdf'},
  steel:{name:'Steel',kind:'steel'},
  glass:{name:'Glass shelves, metal frame',kind:'glass'}
};
var PAINTS={chalk:['Chalk white','#e6e3da'],sage:['Sage','#7d9479'],navy:['Navy','#243a5e'],oxblood:['Oxblood','#6b2a2c'],charcoal:['Charcoal','#34383b'],ochre:['Ochre','#b5852f']};
function paints(prefix){var o={};Object.keys(PAINTS).forEach(function(k){o[k]={name:prefix+PAINTS[k][0].toLowerCase(),color:PAINTS[k][1],type:'solid'};});return o;}
/* finishes on offer for each kind of material; the first is the default */
export var FINISHES={
  wood:Object.assign({
    natural:{name:'Natural clear coat',type:'clear'},
    golden:{name:'Golden oak stain',color:'#b9771f',type:'stain'},
    espresso:{name:'Espresso stain',color:'#2b1a12',type:'stain'},
    ebonized:{name:'Ebonized',color:'#141212',type:'stain',strength:.86},
    limed:{name:'Whitewash',color:'#e9e4d8',type:'stain'}
  },paints('Painted ')),
  mdf:paints('Painted '),
  steel:Object.assign({
    black:{name:'Matte black powder coat',color:'#222426',type:'solid'},
    brushed:{name:'Brushed steel',color:'#9aa1a6',type:'brushed'}
  },paints('Powder coat, ')),
  glass:{
    chrome:{name:'Chrome frame',color:'#b9c1c7',type:'brushed'},
    brass:{name:'Brass frame',color:'#b08d4c',type:'brushed'},
    black:{name:'Matte black frame',color:'#222426',type:'solid'}
  }
};
export var ORNAMENTS=[
  ['crown','Crown moulding'],['dentil','Dentil moulding'],['pediment','Triangular pediment'],['arch','Arched pediment'],
  ['pilasters','Fluted pilasters'],['corbels','Corbels'],['beadboard','Beadboard back'],['plinth','Plinth base']
];
/* carved trim only suits wood and MDF */
export function takesOrnament(material){var k=MATERIALS[material].kind;return k==='wood'||k==='mdf';}
/* v0.0.3 stored a single finish per case */
var OLD_FINISH={ash:['ash','natural'],oak:['oak','natural'],walnut:['walnut','natural'],sage:['mdf','sage'],navy:['mdf','navy'],oxblood:['mdf','oxblood'],white:['mdf','chalk']};
export function styleOf(o){
  var material=o.material,finish=o.finish;
  if(!material&&OLD_FINISH[finish]){material=OLD_FINISH[finish][0];finish=OLD_FINISH[finish][1];}
  if(!MATERIALS[material])material='ash';
  var set=FINISHES[MATERIALS[material].kind];
  if(!set[finish])finish=Object.keys(set)[0];
  var trim=(o.trim||[]).filter(function(t){return ORNAMENTS.some(function(x){return x[0]===t;});});
  return {material:material,finish:finish,trim:trim};
}
/* colours and surface texture for a case */
export function surface(c){
  var m=MATERIALS[c.material],f=FINISHES[m.kind][c.finish];
  var base=f.type==='clear'?m.color:(f.type==='stain'?mix(m.color,f.color,f.strength||.65):f.color);
  var h='linear-gradient(transparent,transparent)',v=h,a;
  if(f.type==='clear'||f.type==='stain'){
    a=m.grain;
    function grain(deg){
      var g='repeating-linear-gradient('+deg+'deg,transparent 0 3px,rgba(45,22,6,'+a+') 3px 4px,transparent 4px 9px,rgba(255,240,210,'+a*.6+') 9px 10px,transparent 10px 13px)';
      return m.knots?'radial-gradient(ellipse 5px 3px at 50% 50%,rgba(60,28,5,.6) 60%,transparent) 0 0/'+(deg?'61px 47px':'23px 71px')+','+g:g;
    }
    h=grain(0);v=grain(90);
  }else if(f.type==='brushed'){
    h='repeating-linear-gradient(0deg,rgba(255,255,255,.22) 0 1px,transparent 1px 3px)';
    v='repeating-linear-gradient(90deg,rgba(255,255,255,.22) 0 1px,transparent 1px 3px)';
  }
  return {frame:base,plank:m.kind==='glass'?'rgba(190,232,236,.42)':mix(base,'#ffffff',.14),back:mix(base,'#1c0d05',m.kind==='glass'?.82:.56),h:h,v:v};
}
