import {spawn} from "node:child_process";
import {mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
import assert from "node:assert/strict";
const dir=process.env.QA_DIR;if(!dir)throw Error("QA_DIR required");
const {chromium}=await import("file://"+join(dir,"node_modules/playwright/index.mjs"));
const out="artifacts/quality/mobile-slow",origin="http://127.0.0.1:4195";
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,SERVE_PORT:"4195"},stdio:"inherit"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),rows=[],failures=[];let browser;
try{
 let ready=false;for(let i=0;i<60;i++){try{if((await fetch(origin)).ok){ready=true;break}}catch{}await sleep(200)}assert.ok(ready);
 browser=await chromium.launch({headless:true});
 for(const [profile,cpu,latency,down,up] of [["mobile4x",4,150,200000,93750],["low-end6x",6,200,100000,62500]]){
  for(const route of ["/","/tactics-board/","/lineup-templates/"]){
   const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:"no-preference"});
   const page=await context.newPage(),errors=[],requests=[];
   page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>requests.push(r.url()));
   try{
    const cdp=await context.newCDPSession(page);await cdp.send("Network.enable");await cdp.send("Network.setCacheDisabled",{cacheDisabled:true});await cdp.send("Network.emulateNetworkConditions",{offline:false,latency,downloadThroughput:down,uploadThroughput:up});await cdp.send("Emulation.setCPUThrottlingRate",{rate:cpu});
    await page.addInitScript(()=>{window.__qaPerf={lcp:[],events:[],long:[],cls:0};for(const [type,k] of [["largest-contentful-paint","lcp"],["event","events"],["longtask","long"],["layout-shift","cls"]])try{new PerformanceObserver(list=>{for(const e of list.getEntries()){if(k==="cls"){if(!e.hadRecentInput)window.__qaPerf.cls+=e.value;}else window.__qaPerf[k].push({name:e.name,startTime:e.startTime,duration:e.duration,renderTime:e.renderTime,loadTime:e.loadTime,interactionId:e.interactionId||0,tag:e.element?.tagName||null});}}).observe({type,buffered:true,...(type==="event"?{durationThreshold:16}:{})});}catch{}});
    await page.goto(origin+route,{waitUntil:"domcontentloaded",timeout:60000});await page.locator("#pitch svg").waitFor({timeout:60000});await page.waitForFunction(()=>!document.querySelector("#app")?.hasAttribute("data-loading"),{},{timeout:60000});
    const startup=await page.evaluate(()=>({ready:performance.getEntriesByName("lineup-editor-ready").at(-1)?.startTime??null,work:performance.getEntriesByName("lineup-editor-startup").at(-1)?.duration??null,resources:performance.getEntriesByType("resource").map(x=>({name:new URL(x.name).pathname,bytes:x.transferSize,duration:Math.round(x.duration)}))}));
    assert.ok(startup.ready!==null);assert.ok(!requests.some(x=>x.endsWith("/video.mjs")),"Animation encoder requested before export");
    // Measure actual trusted user interactions. A two-rAF latency is a lab action proxy, not field INP.
    const tasks=[];
    async function action(name,fn,verify){await page.evaluate(()=>{window.__qaStart=performance.now()});await fn();await verify();const elapsed=await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(performance.now()-window.__qaStart)))));tasks.push({name,elapsedMs:Math.round(elapsed)});}
    const preset=page.locator("#preset"),old=await preset.inputValue(),next=await preset.locator("option").evaluateAll((els,current)=>els.find(e=>!e.disabled&&e.value!==current)?.value,old);
    await action("formation",()=>preset.selectOption(next),async()=>assert.equal(await preset.inputValue(),next));
    await action("open-player",()=>page.locator("#edit-selected").tap(),async()=>assert.ok(await page.locator("#name").isVisible()));
    await action("rename",async()=>{await page.locator("#name").fill("QA Slow Device");await page.locator("#name").press("Tab");},async()=>assert.ok((await page.locator("#pitch svg").innerHTML()).includes("QA Slow Device")));
    const player=page.locator("#pitch [data-player][aria-pressed=true]"),before=await player.getAttribute("transform");
    await action("move-button",()=>page.locator("#player-editor [data-move=right]").tap(),async()=>assert.notEqual(await player.getAttribute("transform"),before));
    if(await page.locator(".player-sheet").evaluate(e=>e.open))await page.locator("#close-player-sheet").tap();else await page.locator(".arena-rail [data-tab=pitch]").tap();
    await action("select-drawing-tool",()=>page.locator(".canvas-dock [data-tool=pass]").tap(),async()=>assert.equal(await page.locator(".canvas-dock [data-tool=pass]").getAttribute("aria-pressed"),"true"));
    const svg=page.locator("#pitch svg"),b=await svg.boundingBox();assert.ok(b&&b.width>50&&b.height>50);
    const marks=await page.locator("#pitch [data-mark]").count();
    await action("draw-pass",async()=>{await page.touchscreen.tap(b.x+b.width*.3,b.y+b.height*.45);await page.touchscreen.tap(b.x+b.width*.7,b.y+b.height*.3);},async()=>assert.ok(await page.locator("#pitch [data-mark]").count()>marks));
    await page.locator(".canvas-dock [data-tool=select]").tap();const dragPlayer=page.locator("#pitch [data-player][aria-pressed=true]"),dragBefore=await dragPlayer.getAttribute("transform");const pb=await dragPlayer.boundingBox();assert.ok(pb);await action("drag-player",async()=>{await page.mouse.move(pb.x+pb.width/2,pb.y+pb.height/2);await page.mouse.down();await page.mouse.move(pb.x+pb.width/2+18,pb.y+pb.height/2-12,{steps:6});await page.mouse.up();},async()=>assert.notEqual(await page.locator("#pitch [data-player][aria-pressed=true]").getAttribute("transform"),dragBefore));const metrics=await page.evaluate(()=>window.__qaPerf);assert.deepEqual(errors,[]);assert.ok(metrics.cls<=.1);
    const eventDurations=metrics.events.filter(e=>e.interactionId>0).map(e=>e.duration);
    rows.push({profile,route,cpu,latency,downloadBps:down,uploadBps:up,startup,metrics,tasks,maxObservedEventDuration:eventDurations.length?Math.max(...eventDurations):null,passed:true,physicalDevice:false,meaning:"Real throttled browser lab. Playwright action wall-clock plus two frames is not INP; Event Timing only sampled interactions."});
    await page.screenshot({path:join(out,profile+"-"+(route==="/"?"home":route.replaceAll("/",""))+".png"),animations:"disabled"});
   }catch(e){failures.push({profile,route,error:String(e),errors});await page.screenshot({path:join(out,profile+"-failure-"+route.replaceAll("/","")+".png")}).catch(()=>{});}
   finally{await context.close()}
  }
 }
}finally{await browser?.close();server.kill();const report={rows,failures,limitations:["Not field CWV; no physical device","Do not treat unavailable Event Timing as zero or passing","Retain slow samples and investigate threshold failures"]};await writeFile(join(out,"mobile-slow-report.json"),JSON.stringify(report,null,2));console.log("MOBILE SLOW LAB",JSON.stringify({passed:rows.length,failures,profiles:rows.map(r=>({profile:r.profile,route:r.route,ready:Math.round(r.startup.ready),lcp:Math.round(r.metrics.lcp.at(-1)?.startTime??0),maxObservedEventDuration:r.maxObservedEventDuration,tasks:r.tasks}))}));}
assert.equal(failures.length,0);assert.equal(rows.length,6);
