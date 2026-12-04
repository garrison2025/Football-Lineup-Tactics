import {createHash} from "node:crypto";
import {readFileSync,readdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
// Public application snapshots only. A prepared version is kept coherent until
// the next worker has installed successfully and all old tabs have closed.
export function writeSiteOffline(dist,routes){
 const assets=[];function walk(dir,prefix=""){for(const e of readdirSync(dir,{withFileTypes:true})){const p=prefix+"/"+e.name;if(e.isDirectory())walk(join(dir,e.name),p);else if(/\.(mjs|css|svg|png|webp|ico)$/.test(p))assets.push(p);}}
 walk(dist);
 const urls=[...new Set([...routes.map(r=>r.path),"/about/","/privacy/","/terms/","/licenses/","/contact/","/offline/",...assets])].sort();
 const hash=createHash("sha256");hash.update("offline-snapshot-v2");hash.update(workerBody);for(const url of urls){hash.update(url);hash.update(readFileSync(join(dist,url.endsWith("/")?url+"index.html":url)));}
 const cache="lineup-tactics-offline-"+hash.digest("hex").slice(0,24);
 const source='const CACHE='+JSON.stringify(cache)+',URLS='+JSON.stringify(urls)+',ALLOWED=new Set(URLS);\n'+workerBody;
 writeFileSync(join(dist,"sw.js"),source);writeFileSync(join(dist,"offline-manifest.json"),JSON.stringify({cache,urls,protocol:2}));
}
const workerBody=String.raw`
async function missing(c){const have=new Set((await c.keys()).map(r=>new URL(r.url).pathname));return URLS.filter(u=>!have.has(u));}
async function manifestMatches(){const r=await fetch("/offline-manifest.json",{cache:"no-store",credentials:"same-origin"});if(!r.ok)return false;const m=await r.json();return m.cache===CACHE&&m.protocol===2;}
async function fill(c,urls){for(let i=0;i<urls.length;i+=12)await c.addAll(urls.slice(i,i+12).map(url=>new Request(url,{cache:"reload",credentials:"same-origin"})));}
self.addEventListener("install",e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);try{if(!await manifestMatches())throw Error("Deployment changed during install");await fill(c,URLS);if((await missing(c)).length||!await manifestMatches())throw Error("Incomplete or changed deployment");}catch(err){await caches.delete(CACHE);throw err;}})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{const c=await caches.open(CACHE);if((await missing(c)).length)throw Error("Incomplete offline snapshot");for(const key of await caches.keys())if(key.startsWith("lineup-tactics-offline-")&&key!==CACHE)await caches.delete(key);await clients.claim();})()));
let repairTask=null;
async function repair(){if(repairTask)return repairTask;repairTask=(async()=>{const c=await caches.open(CACHE),absent=await missing(c);if(absent.length){if(!await manifestMatches())return {ok:false,update:true,missing:absent.length};const staged=[];try{for(let i=0;i<absent.length;i+=12){const batch=await Promise.all(absent.slice(i,i+12).map(async path=>{const response=await fetch(path,{cache:"reload",credentials:"same-origin"});if(!response.ok)throw Error("Offline repair HTTP "+response.status+" "+path);return [path,response];}));staged.push(...batch);}if(!await manifestMatches())return {ok:false,update:true};for(const [path,response] of staged)await c.put(path,response);if(!await manifestMatches()){for(const path of absent)await c.delete(path);return {ok:false,update:true};}}catch(err){await Promise.all(absent.map(path=>c.delete(path)));throw err;}}return {ok:!(await missing(c)).length,cache:CACHE};})();try{return await repairTask;}finally{repairTask=null;}}
self.addEventListener("message",e=>{const port=e.ports[0];if(!port||!["offline-status","offline-repair"].includes(e.data?.type))return;e.waitUntil((async()=>{try{if(e.data.type==="offline-repair"){port.postMessage(await repair());return;}const c=await caches.open(CACHE),absent=await missing(c);port.postMessage({ok:absent.length===0,missing:absent.length,cache:CACHE});}catch(err){port.postMessage({ok:false,error:String(err)});}})());});
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==self.location.origin||!ALLOWED.has(u.pathname)||(u.search&&r.mode!=="navigate"))return;e.respondWith((async()=>{if(repairTask)try{await repairTask;}catch{}const c=await caches.open(CACHE),cached=await c.match(u.pathname);if(cached)return cached;try{if(await manifestMatches()){const fresh=await fetch(r);if(fresh.ok&&await manifestMatches()){await c.put(u.pathname,fresh.clone());return fresh;}}}catch{}if(r.mode==="navigate"){const fallback=await c.match("/offline/");if(fallback)return fallback;}return new Response("Offline snapshot incomplete. Reconnect and prepare offline editing again.",{status:503,headers:{"Content-Type":"text/plain;charset=utf-8"}});})());});
`;
