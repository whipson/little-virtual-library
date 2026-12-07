var COMPOUND=['García Márquez','Criado Pérez','Ruiz Zafón'];
export function lastName(a){
  for(var i=0;i<COMPOUND.length;i++)if(a.slice(-COMPOUND[i].length)===COMPOUND[i])return COMPOUND[i];
  var p=a.replace(/,? (Jr\.?|Sr\.?|III|II)$/,'').split(' '),n=p.length-1;
  while(n>1&&/^(le|la|de|del|van|von|el|st\.)$/i.test(p[n-1]))n--;
  return p.slice(n).join(' ');
}
export function shortName(a){var p=a.split(' ');return p.length<2?a:p[0].charAt(0)+'. '+p.slice(1).join(' ');}
function bare(t){return t.replace(/^(The|A|An) /,'');}
export function byAuthor(a,b){return lastName(a.author).localeCompare(lastName(b.author))||a.author.localeCompare(b.author)||a.pub-b.pub||a.title.localeCompare(b.title);}
export var SORTS={
  author:byAuthor,
  title:function(a,b){return bare(a.title).localeCompare(bare(b.title));},
  read:function(a,b){return a.read.replace(/\//g,'-').localeCompare(b.read.replace(/\//g,'-'))||byAuthor(a,b);},
  rating:function(a,b){return b.rating-a.rating||byAuthor(a,b);},
  length:function(a,b){return a.sizePages-b.sizePages||byAuthor(a,b);}
};
