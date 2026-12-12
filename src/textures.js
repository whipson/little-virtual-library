/*
  Cover textures: the surface of a book, offered by format. The first of each list is the usual surface,
  which is how books looked before textures existed; it is never stored.
  A stored texture that does not belong to the book's format is kept but not shown, so switching the
  format back brings it back.
*/
export var TEXTURES={
  hard:[['smooth','Smooth'],['cloth','Cloth'],['linen','Linen'],['leather','Leather']],
  soft:[['matte','Matte'],['gloss','Glossy']]
};
export function isTexture(key){return Object.keys(TEXTURES).some(function(f){return TEXTURES[f].slice(1).some(function(t){return t[0]===key;});});}
/* the texture a book of this format shows, given what is stored for it */
export function textureFor(format,stored){
  var list=TEXTURES[format];
  return list.some(function(t){return t[0]===stored;})?stored:list[0][0];
}
/* what to store for a choice: null for the usual surface */
export function textureValue(key){return isTexture(key)?key:null;}
