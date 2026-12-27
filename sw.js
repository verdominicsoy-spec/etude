// Plays offline, and always opens from the copy on the phone, so a bad signal can't hold it up. Opening it also checks every file for changes.
// A new version is fetched whole and waits as a second copy until the app is next opened, so old and new files never meet.
const F=['./','index.html','style.css','app.js','rules.js','worker.js','openings.js','news.js','wash.js','haptics.js','talk.js','teach.js','lessons.js','study.js','voices.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'];
// Copies are named by when they were made. Other apps share this address and keep things here too, so only ever touch our own
const ours=async()=>(await caches.keys()).filter(n=>/^etude-\d+$/.test(n)).sort();
// The whole ones, oldest first. './' is written last, so a copy without it was cut short
const copies=async()=>{const out=[];for(const n of await ours()){const c=await caches.open(n);if(await c.match('./'))out.push({n,c})}return out};
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]),bytes=async r=>new Uint8Array(await r.clone().arrayBuffer());
let going;
// True if there was something new
const refresh=()=>going||=(async()=>{
 const got=await Promise.all(F.map(async u=>{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Error(u);return{u,r,b:await bytes(r)}})),have=await copies(),last=have.at(-1);
 let fresh=!last;for(const{u,b}of got){if(fresh)break;const old=await last.c.match(u);fresh=!old||!same(b,await bytes(old))}
 if(!fresh)return false;
 const n='etude-'+Date.now(),c=await caches.open(n);for(const{u,r}of got.reverse())await c.put(u,r);
 for(const o of have.slice(1))await caches.delete(o.n);return true;
})().finally(()=>going=null);
const check=()=>refresh().then(async y=>{if(y)for(const c of await clients.matchAll())c.postMessage('new')}).catch(()=>{});
self.addEventListener('install',e=>e.waitUntil(refresh().then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.delete('etude').then(()=>self.clients.claim()))); // 'etude' is where versions up to 2.5 kept theirs
self.addEventListener('message',e=>{if(e.data==='check')e.waitUntil(check())});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),open=e.request.mode==='navigate';if(e.request.method!=='GET'||u.origin!==location.origin)return;
 // Opening takes the newest copy and drops the rest. Everything after that comes from the one that was opened
 const answer=(async()=>{try{const L=await copies(),c=open?L.at(-1):L[0],r=await c?.c.match(u.origin+u.pathname);if(open&&r)for(const n of await ours())if(n<c.n)await caches.delete(n);if(r)return r}catch{}return fetch(e.request)})();
 e.respondWith(answer);if(open)e.waitUntil(answer.catch(()=>{}).then(check));
});
