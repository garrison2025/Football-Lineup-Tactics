import {createHash} from "node:crypto";
import {readFileSync,readdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
export function writeSiteOffline(dist,routes){
 const assets=[];function walk(dir,prefix=""){for(const e of readdirSync(dir,{withFileTypes:true})){const p=prefix+"/"+e.name;if(e.isDirectory())walk(join(dir,e.name),p);else if(/\.(mjs|css|svg|png|webp|ico)$/.test(p))assets.push(p);}}
 walk(dist);
 const urls=[...new Set([...routes.map(r=>r.path),"/about/","/privacy/","/terms/","/licenses/","/contact/","/offline/",...assets])].sort();
 const hash=createHash("sha256");for(const url of urls){hash.update(url);hash.update(readFileSync(join(dist,url.endsWith("/")?url+"index.html":url)));}
 const cache="lineup-tactics-offline-"+hash.digest("hex").slice(0,24);
 const source='const CACHE='+JSON.stringify(cache)+',URLS='+JSON.stringify(urls)+',ALLOWED=new Set(URLS);\n'+
 'self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);try{for(let i=0;i<URLS.length;i+=12)await c.addAll(URLS.slice(i,i+12).map(url=>new Request(url,{cache:"reload",credentials:"same-origin"})));}catch(err){await caches.delete(CACHE);throw err;}})()));\n'+
 'self.addEventListener("activate",e=>e.waitUntil((async()=>{for(const key of await caches.keys())if(key.startsWith("lineup-tactics-offline-")&&key!==CACHE)await caches.delete(key);await clients.claim();})()));\n'+
 'self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==self.location.origin||u.search||!ALLOWED.has(u.pathname))return;e.respondWith((async()=>{try{return await fetch(r);}catch(err){const c=await caches.open(CACHE),cached=await c.match(u.pathname);if(cached)return cached;if(r.mode==="navigate"){const fallback=await c.match("/offline/");if(fallback)return fallback;}throw err;}})());});\n';
 writeFileSync(join(dist,"sw.js"),source);writeFileSync(join(dist,"offline-manifest.json"),JSON.stringify({cache,urls}));
}
