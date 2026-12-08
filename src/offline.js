/* Registers the service worker (sw.js) in the built site. */
var FONTS='vl-fonts'; /* the same cache sw.js reads */

/* Fonts fetched before the worker took charge are saved here, by the page: waiting on them
   inside the worker could hold back a newer version of the app. */
async function keepFonts(){
  await document.fonts.ready;
  var cache=await caches.open(FONTS);
  var used=performance.getEntriesByType('resource').map(function(r){return r.name;});
  document.querySelectorAll('link[rel="stylesheet"]').forEach(function(l){used.push(l.href);});
  await Promise.all(used.filter(function(url){return /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url);}).map(async function(url){
    if(!await cache.match(url,{ignoreVary:true}))await cache.add(url);
  }));
}
export function setupOffline(){
  if(!import.meta.env.PROD||!('serviceWorker' in navigator))return;
  window.addEventListener('load',async function(){
    try{
      var registration=await navigator.serviceWorker.register('./sw.js');
      /* look for a newer version now, rather than whenever the browser gets round to it */
      registration.update().catch(function(){});
      await navigator.serviceWorker.ready;
      await keepFonts();
    }catch(e){ /* without it the app still works online */ }
  });
}
