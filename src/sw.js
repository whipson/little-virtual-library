/* The service worker: keeps a copy of the app on the device so it opens without a connection.
   The build fills in VERSION and FILES (see vite.config.js). Books and layout are not handled here. */
const VERSION='__VERSION__', FILES=__FILES__;
const APP='vl-app-'+VERSION, FONTS='vl-fonts';
const isFont=url=>/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url);

self.addEventListener('install',e=>{
  /* 'reload' skips the browser's own cache, which could still hold the previous page */
  e.waitUntil(caches.open(APP).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  /* only this app's old copies: other sites under the same address have caches of their own */
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('vl-app-')&&k!==APP).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

async function keep(name,request,response){
  if(response.ok||response.type==='opaque')await (await caches.open(name)).put(request,response.clone());
  return response;
}
async function fromCache(name,request){return (await caches.open(name)).match(request,{ignoreVary:true});}

/* The page itself: the network first, so a new version arrives; the saved copy if that fails or stalls. */
async function page(request){
  const saved=await fromCache(APP,'./index.html');
  const stop=new AbortController(), timer=saved?setTimeout(()=>stop.abort(),3000):0;
  try{
    const response=await fetch(request.url,{signal:stop.signal,cache:'no-cache'});
    if(response.ok)return response;
    return saved||response;
  }catch(e){
    if(saved)return saved;
    throw e;
  }finally{clearTimeout(timer);}
}
/* Everything else has a changing name or rarely changes: the saved copy first. */
async function asset(name,request){
  return await fromCache(name,request)||keep(name,request,await fetch(request));
}

self.addEventListener('fetch',e=>{
  const {request}=e;
  if(request.method!=='GET')return;
  if(isFont(request.url)){e.respondWith(asset(FONTS,request));return;}
  if(!request.url.startsWith(self.registration.scope))return;
  e.respondWith(request.mode==='navigate'?page(request):asset(APP,request));
});
