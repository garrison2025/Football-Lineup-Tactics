import {spawn} from "node:child_process";
import {cp,mkdtemp,readFile,writeFile,rm,rename} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import assert from "node:assert/strict";
import {writeSiteOffline} from "./site-offline.mjs";
const root=await mkdtemp(join(tmpdir(),"lineup-offline-")),dist=join(root,"site");
await cp("dist",dist,{recursive:true});
const routes=JSON.parse(await readFile("config/seo-routes.json","utf8")).routes;
const manifest=async()=>JSON.parse(await readFile(join(dist,"offline-manifest.json"),"utf8"));
const old=await manifest(),url="http://127.0.0.1:4180";
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,SERVE_DIST:dist,SERVE_PORT:"4180"},stdio:"inherit"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const {chromium}=await import("file://"+join(process.env.QA_DIR,"node_modules/playwright/index.mjs"));
let browser;const result={baseline:old.cache,query:false,recovery:false,partialRepairRolledBack:false,failedInstallPreserved:false,upgrade:false,projectPersisted:false,download:false};
try{
 for(let i=0;i<50;i++){try{if((await fetch(url+"/offline-manifest.json")).ok)break;}catch{}await sleep(200);}
 browser=await chromium.launch({headless:true});
 const ctx=await browser.newContext({acceptDownloads:true});let page=await ctx.newPage();
 const ask=(page,type)=>page.evaluate(type=>new Promise((resolve,reject)=>{const worker=navigator.serviceWorker.controller;if(!worker){reject(Error("No controller"));return;}const ch=new MessageChannel(),timer=setTimeout(()=>reject(Error("Worker message timeout")),15000);ch.port1.onmessage=e=>{clearTimeout(timer);ch.port1.close();resolve(e.data);};worker.postMessage({type},[ch.port2]);}),type);
 await page.goto(url+"/");await page.locator("#pitch svg").waitFor();
 await page.locator("[data-enable-offline]").click();await page.waitForFunction(()=>document.querySelector("[data-offline-status]")?.textContent.includes("is ready"),{},{timeout:100000});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
 assert.equal((await ask(page,"offline-status")).cache,old.cache);
 await page.locator(".arena-rail [data-tab=squad]").click();await page.locator("#title").fill("Offline upgrade QA lineup");await page.locator("#title").dispatchEvent("change");await page.locator("#save").click();await page.waitForFunction(()=>document.body.textContent.includes("Saved locally"));
 await ctx.setOffline(true);await page.goto(url+"/?utm_source=offline-qa");await page.locator("#pitch svg").waitFor();assert.equal(await page.locator("#title").inputValue(),"Offline upgrade QA lineup");result.query=true;
 await ctx.setOffline(false);
 // Remove a real cached module while keeping the current page and project intact.
 assert.equal(await page.evaluate(async key=>(await caches.open(key)).delete("/app.mjs"),old.cache),true);
 assert.equal((await ask(page,"offline-status")).ok,false);
 await page.locator("[data-enable-offline]").click();await page.waitForFunction(()=>document.querySelector("[data-offline-status]")?.textContent.includes("is ready"),{},{timeout:100000});assert.equal((await ask(page,"offline-status")).ok,true);result.recovery=true;
 // A second-batch HTTP failure must leave every missing entry absent, not a partial repair.
 const lost=old.urls.filter(path=>path.endsWith(".png")&&!path.startsWith("/brand-v3/")).slice(0,13);
 assert.equal(lost.length,13);const last=lost[12],lastFile=join(dist,last),savedFile=join(root,"repair-failure.png");
 await page.evaluate(async({key,paths})=>{const c=await caches.open(key);for(const path of paths)await c.delete(path);},{key:old.cache,paths:lost});
 await rename(lastFile,savedFile);
 try{const failed=await ask(page,"offline-repair");assert.equal(failed.ok,false);assert.match(failed.error,/HTTP 404/);
 const remaining=await page.evaluate(async({key,paths})=>{const c=await caches.open(key);return (await Promise.all(paths.map(async path=>!!await c.match(path)))).filter(Boolean).length;},{key:old.cache,paths:lost});
 assert.equal(remaining,0,"Failed repair must not leave partial entries");assert.equal((await ask(page,"offline-status")).cache,old.cache);result.partialRepairRolledBack=true;}finally{await rename(savedFile,lastFile);}
 assert.equal((await ask(page,"offline-repair")).ok,true);assert.equal((await ask(page,"offline-status")).ok,true);
 // A broken candidate must not displace the old active cache.
 const css=join(dist,"style.css"),originalCss=await readFile(css,"utf8");
 await writeFile(css,originalCss+"\n/* failed offline candidate */\n");writeSiteOffline(dist,routes);const broken=await manifest();
 const absent=join(dist,"brand-v3","icon-32.png"),backup=join(root,"icon-32.png");await rename(absent,backup);
 async function updateState(page){return page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration("/");return new Promise(async(resolve,reject)=>{let worker,timeout;const finish=(value)=>{clearTimeout(timeout);reg.removeEventListener("updatefound",found);worker?.removeEventListener("statechange",state);resolve(value);};const state=()=>{if(worker&&["installed","activated","redundant"].includes(worker.state))finish(worker.state);};const found=()=>{worker=reg.installing;if(worker){worker.addEventListener("statechange",state);state();}};reg.addEventListener("updatefound",found);timeout=setTimeout(()=>{reg.removeEventListener("updatefound",found);reject(Error("Update state timeout"));},90000);try{await reg.update();if(reg.installing&&!worker)found();if(reg.waiting&&!worker)finish("installed");}catch(e){clearTimeout(timeout);reject(e);}});});}
 assert.equal(await updateState(page),"redundant");assert.equal((await ask(page,"offline-status")).cache,old.cache);assert.equal(await page.evaluate(key=>caches.has(key),broken.cache),false);result.failedInstallPreserved=true;
 await rename(backup,absent);await writeFile(css,originalCss+"\n/* successful offline candidate */\n");writeSiteOffline(dist,routes);const next=await manifest();assert.notEqual(next.cache,old.cache);
 assert.equal(await updateState(page),"installed");assert.equal((await ask(page,"offline-status")).cache,old.cache);
 // Existing tab still uses coherent old resources. New version activates when all tabs close.
 assert.equal(await page.evaluate(async()=> (await fetch("/style.css")).text().then(s=>s.includes("successful offline candidate"))),false);
 await page.close();await sleep(1200);
 for(let i=0;i<8;i++){page=await ctx.newPage();await page.goto(url+"/");await page.locator("#pitch svg").waitFor();try{await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:5000});const status=await ask(page,"offline-status");if(status.cache===next.cache&&status.ok)break;}catch{}await page.close();page=null;await sleep(1000);}
 assert.ok(page,"New snapshot never activated");assert.equal((await ask(page,"offline-status")).cache,next.cache);assert.equal(await page.evaluate(key=>caches.has(key),old.cache),false);result.upgrade=true;
 await ctx.setOffline(true);await page.goto(url+"/?utm_source=upgrade-qa");await page.locator("#pitch svg").waitFor();assert.equal(await page.locator("#title").inputValue(),"Offline upgrade QA lineup");result.projectPersisted=true;
 const pending=page.waitForEvent("download",{timeout:30000});await page.locator("#png").click();const file=await pending;const bytes=await readFile(await file.path());assert.equal(bytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a");result.download=true;
 await ctx.close();console.log("OFFLINE UPGRADE VERIFIED",JSON.stringify(result));
}finally{await browser?.close();server.kill();await rm(root,{recursive:true,force:true});await writeFile("artifacts/quality/offline-upgrade.json",JSON.stringify(result,null,2));}
