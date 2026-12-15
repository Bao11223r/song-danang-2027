// Dedicated scope upgrade-v2/; never touches original app caches.
const NAME="song-companion-v2-2";
const paths=["travel.html","companion.css","travel-entry.mjs","companion.mjs","agent.mjs","tools.mjs","travel.mjs","catalog.mjs","tool-choice.mjs","../app/hotel-data.js"];
const urls=paths.map(p=>new URL(p,self.registration.scope).href);
self.addEventListener("install",e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(urls)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith("song-companion-v2-")&&name!==NAME)await caches.delete(name);await self.clients.claim();})()));
self.addEventListener("fetch",e=>{if(e.request.method!=="GET"||!urls.includes(e.request.url))return;e.respondWith((async()=>{const c=await caches.open(NAME);try{const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone());return r;}catch{return (await c.match(e.request))||Response.error();}})());});
