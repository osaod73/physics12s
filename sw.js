// غيّر رقم الإصدار عند تعديل أي ملف غير physics.csv و img/images.json
const VERSION="physics12-v1", DATA="physics12-data", IMGC="physics12-img", CSV="physics.csv", MAP="img/images.json";
const FILES=["fonts/AppArabic-400.woff","fonts/AppLatin-400.woff","fonts/AppLatin-700.woff","./","index.html","manifest.webmanifest","assets/physics.png","assets/physics12.png","assets/pass.png","assets/fail.png","assets/passlogo.png","assets/timeless.png","assets/click.mp3","assets/pass.mp3","assets/fail.mp3","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png"];
const fresh=url=>fetch(url,{cache:"reload"}).then(r=>{if(!r.ok)throw new Error(url);return r});
self.addEventListener("install",e=>e.waitUntil((async()=>{
 const shell=await caches.open(VERSION);
 await Promise.all(FILES.map(async f=>shell.put(f,await fresh(f))));
 const data=await caches.open(DATA);
 await data.put(CSV,await fresh(CSV));await data.put(MAP,await fresh(MAP));
 await self.skipWaiting()})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith("physics12-")&&k!==VERSION&&k!==DATA&&k!==IMGC)await caches.delete(k);
 await self.clients.claim()})()));
// الأسئلة وخريطة الصور: من الخادم أولاً، ومن النسخة المحفوظة عند انقطاع الاتصال أو بطئه
async function data(request,key){const cache=await caches.open(DATA);
 try{const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),4000);
  const res=await fetch(request.url,{cache:"no-store",signal:ctl.signal}),body=await res.arrayBuffer();clearTimeout(timer);
  const head=new TextDecoder().decode(body.slice(0,200));
  const good=key===CSV?/CH[^;,]*[;,]\s*L-3/.test(head):/^\s*\{/.test(head);
  if(!res.ok||!good)throw new Error("bad data");
  const make=()=>new Response(body,{headers:{"Content-Type":key===CSV?"text/csv; charset=utf-8":"application/json; charset=utf-8"}});
  await cache.put(key,make());return make()}
 catch(e){return(await cache.match(key))||Response.error()}}
// الصور: من النسخة المحفوظة أولاً، وتُحفظ تلقائياً عند أول تحميل
async function image(request){const cache=await caches.open(IMGC);
 const hit=await cache.match(request,{ignoreSearch:true});if(hit)return hit;
 const res=await fetch(request);if(res.ok)cache.put(request,res.clone());return res}
// باقي الملفات: من النسخة المحفوظة (مع دعم طلبات الصوت المجزأة في Safari)
async function asset(request){const cache=await caches.open(VERSION);
 const hit=await cache.match(request,{ignoreSearch:true});if(!hit)return fetch(request);
 const m=/bytes=(\d+)-(\d*)/.exec(request.headers.get("range")||"");if(!m)return hit;
 const buf=await hit.arrayBuffer(),start=+m[1],end=m[2]?Math.min(+m[2],buf.byteLength-1):buf.byteLength-1;
 return new Response(buf.slice(start,end+1),{status:206,headers:{"Content-Type":hit.headers.get("Content-Type")||"audio/mpeg","Content-Range":`bytes ${start}-${end}/${buf.byteLength}`,"Content-Length":String(end-start+1)}})}
self.addEventListener("fetch",e=>{const url=new URL(e.request.url);
 if(e.request.method!=="GET")return;
 if(url.origin!==location.origin)return;
 if(url.pathname.endsWith("/"+CSV)){if(!url.searchParams.has("fresh"))e.respondWith(data(e.request,CSV));return}
 if(url.pathname.endsWith("/"+MAP)){if(!url.searchParams.has("fresh"))e.respondWith(data(e.request,MAP));return}
 if(/\/img\/\d+\/[^/]+\.jpg$/.test(url.pathname)){e.respondWith(image(e.request));return}
 e.respondWith(asset(e.request))});
