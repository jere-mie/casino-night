import { readdirSync, writeFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) =>
    (f.parentPath + "/" + f.name).replaceAll("\\", "/").split("dist/").pop(),
  );
const hash = createHash("sha256");
for (const path of files)
  hash.update(path).update(readFileSync("dist/" + path));
hash.update(readFileSync("cache.mjs"));
writeFileSync(
  "dist/sw.js",
  `
const key='casino-night-${hash.digest("hex").slice(0, 16)}'
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(files)}))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
for(const k of await caches.keys())if(k.startsWith('casino-night-')&&k!==key)await caches.delete(k)
await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
e.respondWith((async()=>{const cache=await caches.open(key)
return await cache.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true,ignoreVary:true})||fetch(e.request)})())
})
`,
);
