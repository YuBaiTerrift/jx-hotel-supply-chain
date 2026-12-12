// Cache a single anonymous static guide for installed visitors. Never store
// sessions, submitted forms, private pages, uploads, API responses or cart data.
const bucket='jx-public-booklet-v50',guide='/jx-hotel-supply-chain/go/handbook.html';
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(bucket);
  const response=await fetch(guide,{credentials:'omit',cache:'reload'});
  if(!response.ok||!response.headers.get('Content-Type')?.includes('text/html'))throw new Error('Guide unavailable');
  // Static hosting can canonicalise .html via 307. A redirected response
  // cannot satisfy a subsequent navigation in manual redirect mode.
  const html=await response.text();
  if(!html.includes('id="records"')||!html.includes('id="showList"'))throw new Error('Unexpected guide content');
  const snapshot=new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
  await cache.put(guide,snapshot);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('jx-public-booklet-')&&name!==bucket)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||req.mode!=='navigate'||url.origin!==self.location.origin)return;
  if(!['/jx-hotel-supply-chain/go/','/jx-hotel-supply-chain/go/mall.html','/jx-hotel-supply-chain/go/suppliers.html',guide].includes(url.pathname))return;
  if(url.pathname==='/hotel'&&url.searchParams.has('view'))return;
  event.respondWith(fetch(req).catch(async()=>{
    const cached=await caches.match(guide,{cacheName:bucket});
    if(!cached)return Response.error();
    return cached;
  }));
});
