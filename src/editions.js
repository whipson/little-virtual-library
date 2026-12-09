/* Patterns for the "Editions" designs: a black-jacketed classic and four cloth-bound patterns. Original drawings, not copies of any publisher's covers. */
export var CLOTH=['Lattice','Scales','Fleurons','Foliage'];
/* One square tile of pattern, size s, drawn in one colour; it repeats without a seam. */
export function clothTile(kind,c,s){
  var w=Math.max(.6,s*.045),h=s/2,o='fill="none" stroke="'+c+'" stroke-width="'+w+'"',x;
  if(kind===0)return '<path d="M0 0L'+s+' '+s+'M'+s+' 0L0 '+s+'" '+o+'/><circle cx="'+h+'" cy="'+h+'" r="'+s*.08+'" fill="'+c+'"/><circle cx="0" cy="'+h+'" r="'+s*.05+'" fill="'+c+'"/><circle cx="'+s+'" cy="'+h+'" r="'+s*.05+'" fill="'+c+'"/>';
  if(kind===1){
    /* two rows of overlapping scale arcs, the second row shifted half a scale */
    x='<path d="M0 '+h+'A'+h+' '+h+' 0 0 0 '+s+' '+h+'M'+(-h)+' '+s+'A'+h+' '+h+' 0 0 0 '+h+' '+s+'M'+h+' '+s+'A'+h+' '+h+' 0 0 0 '+(s+h)+' '+s+'" '+o+'/>';
    return x+'<path d="M0 0A'+h+' '+h+' 0 0 0 '+h+' '+h+'M'+s+' 0A'+h+' '+h+' 0 0 1 '+h+' '+h+'" '+o+'/>';
  }
  if(kind===2){
    var r=s*.12,d=s*.13;x='';
    [[-1,0],[1,0],[0,-1],[0,1]].forEach(function(v){x+='<circle cx="'+(h+v[0]*d)+'" cy="'+(h+v[1]*d)+'" r="'+r+'" '+o+'/>';});
    return x+'<circle cx="'+h+'" cy="'+h+'" r="'+s*.05+'" fill="'+c+'"/><circle cx="0" cy="0" r="'+s*.05+'" fill="'+c+'"/><circle cx="'+s+'" cy="0" r="'+s*.05+'" fill="'+c+'"/><circle cx="0" cy="'+s+'" r="'+s*.05+'" fill="'+c+'"/><circle cx="'+s+'" cy="'+s+'" r="'+s*.05+'" fill="'+c+'"/>';
  }
  x='<path d="M'+h+' 0C'+s*.85+' '+s*.25+' '+s*.15+' '+s*.75+' '+h+' '+s+'" '+o+'/>';
  [[.26,1],[.74,-1]].forEach(function(l){
    x+='<ellipse cx="'+(h+l[1]*s*.17)+'" cy="'+l[0]*s+'" rx="'+s*.14+'" ry="'+s*.06+'" fill="'+c+'" transform="rotate('+(l[1]*-35)+' '+(h+l[1]*s*.17)+' '+l[0]*s+')"/>';
  });
  return x;
}
/* the same tile as a CSS background image */
export function clothUrl(kind,c,s){
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+s+'" height="'+s+'" viewBox="0 0 '+s+' '+s+'">'+clothTile(kind,c,s)+'</svg>';
  return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
}
/* Cover art for the Editions motifs (200 x 300 viewBox). 0 is the black classic; 1 to 4 are the cloth patterns; 5 is the windowed library binding. */
export function editionArt(n,L){
  var a=L.ac,bg=L.bg,fg=L.fg;
  if(n===0){
    return '<rect x="26" y="186" width="148" height="1.5" fill="'+a+'"/><rect x="26" y="191" width="148" height="1" fill="'+a+'" opacity=".7"/>'+
      '<circle cx="100" cy="224" r="11" fill="none" stroke="'+a+'" stroke-width="1.5"/><circle cx="100" cy="224" r="3" fill="'+a+'"/>';
  }
  if(n===5){
    /* black-jacketed library binding: a centred light window; the title and author are set over it in the dark colour */
    return '<rect x="28" y="84" width="144" height="132" fill="'+fg+'"/><rect x="33" y="89" width="134" height="122" fill="none" stroke="'+bg+'" stroke-width=".8" opacity=".4"/><rect x="80" y="170" width="40" height=".8" fill="'+bg+'" opacity=".5"/>';
  }
  var s=26;
  return '<defs><pattern id="cloth" width="'+s+'" height="'+s+'" patternUnits="userSpaceOnUse">'+clothTile(n-1,a,s)+'</pattern></defs>'+
    '<rect width="200" height="300" fill="url(#cloth)" opacity=".6"/>'+
    '<rect x="14" y="14" width="172" height="146" fill="'+bg+'"/>'+
    '<rect x="19" y="19" width="162" height="136" fill="none" stroke="'+a+'" stroke-width="2.5"/>'+
    '<rect x="25" y="25" width="150" height="124" fill="none" stroke="'+a+'" stroke-width="1"/>';
}
