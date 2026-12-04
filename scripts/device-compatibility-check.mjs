import {spawn} from "node:child_process";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {join} from "node:path";
import assert from "node:assert/strict";
const dir=process.env.QA_DIR;if(!dir)throw Error("QA_DIR required");
const {chromium,webkit,firefox,devices}=await import("file://"+join(dir,"node_modules/playwright/index.mjs"));
const out="artifacts/quality",url="http://127.0.0.1:4182";await mkdir(out,{recursive:true});
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,SERVE_PORT:"4182"},stdio:"inherit"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const results=[];
try{
 for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break;}catch{}await sleep(200);}
 for(const [name,engine,options,mobile] of [["Android Chromium",chromium,devices["Pixel 7"],true],["iOS WebKit",webkit,devices["iPhone 13"],true],["Compact Chromium",chromium,{viewport:{width:320,height:720},hasTouch:true,isMobile:true,deviceScaleFactor:1},true],["Desktop Firefox",firefox,{viewport:{width:1280,height:900}},false]]){
  const browser=await engine.launch({headless:true});let context;
  try{
   context=await browser.newContext({...options,acceptDownloads:true});const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(url+"/");await page.locator("#pitch svg").waitFor();await page.waitForFunction(()=>!document.querySelector("#app").hasAttribute("data-loading"));
   const startup=await page.evaluate(()=>({ready:performance.getEntriesByName("lineup-editor-ready").at(-1)?.startTime??null,work:performance.getEntriesByName("lineup-editor-startup").at(-1)?.duration??null,preview:document.querySelector("#export-preview-image").hasAttribute("src"),timeline:document.querySelector("#timeline-preview").hasAttribute("src"),reportRows:document.querySelectorAll("#report-minutes tbody tr").length}));
   assert.ok(Number.isFinite(startup.ready)&&Number.isFinite(startup.work));assert.equal(startup.preview,false);assert.equal(startup.timeline,false);assert.equal(startup.reportRows,0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   if(mobile){await page.locator(".mobile-tabs button[data-tab=squad]").tap();await page.locator("#starting-xi button").nth(1).tap();}else{await page.locator(".arena-rail [data-tab=squad]").click();await page.locator("#starting-xi button").nth(1).click();}
   await page.locator("#name").fill("Device QA player");await page.locator("#name").press("Tab");
   assert.ok(await page.locator("#starting-xi").innerText().then(x=>x.includes("Device QA player")));
   const selected=await page.locator("#pitch [data-player][aria-pressed=true]").getAttribute("data-player");
   const player=page.locator('#pitch [data-player="'+selected+'"]');const before=await player.getAttribute("transform");await page.locator('[data-move=right]').first().click();assert.notEqual(await player.getAttribute("transform"),before);
   if(mobile){await page.locator(".mobile-tabs button[data-tab=pitch]").tap();await player.tap();await page.locator(".mobile-tabs button[data-tab=export]").tap();}else{await player.focus();await page.locator(".inspector-tabs button[data-inspector=export]").click();}
   assert.ok(await page.locator("#export-preview-image").getAttribute("src").then(x=>x?.startsWith("data:image/svg+xml")));
   assert.equal(await page.locator("#export-preview-image").isVisible(),true);
   const download=page.waitForEvent("download",{timeout:30000});await page.locator("#png").click();const file=await download;assert.equal((await readFile(await file.path())).subarray(0,8).toString("hex"),"89504e470d0a1a0a");
   if(mobile&&!await page.locator("#save").isVisible())await page.locator("#more-actions").tap();await page.locator("#save").click();
   await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("Saved locally"));
   await page.reload();await page.locator("#pitch svg").waitFor();assert.ok(await page.locator("#pitch svg").innerHTML().then(x=>x.includes("Device QA player".slice(0,16))));
   if(mobile)await page.locator(".mobile-tabs button[data-tab=squad]").tap();assert.ok(await page.locator("#starting-xi").innerText().then(x=>x.includes("Device QA player")));
   if(name==="Desktop Firefox"){
    await page.locator(".arena-rail [data-tab=tactics]").click();await page.locator("#animation > summary").click();await page.locator("#frame").click();await page.locator("#frame").click();
    assert.equal(await page.locator(".timeline-card").count(),2);
    await page.locator("#save").click();await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("Saved locally"));
    await page.reload();await page.locator("#pitch svg").waitFor();await page.waitForFunction(()=>!document.querySelector("#app").hasAttribute("data-loading"));
    assert.equal(await page.locator("#animation").evaluate(el=>el.open),false);await page.locator(".arena-rail [data-tab=tactics]").click();
    assert.equal(await page.locator(".timeline-card").count(),0);assert.equal(await page.locator("#timeline-preview").evaluate(el=>el.hasAttribute("src")),false);
    await page.locator("#animation > summary").click();await page.waitForFunction(()=>document.querySelectorAll(".timeline-card").length===2&&document.querySelector("#timeline-preview").hasAttribute("src"));
    console.log("RESTORED TIMELINE LAZY VERIFIED");
   }
   await page.goto(url+"/tactics-board/#report-workbench");await page.locator("#pitch svg").waitFor();await page.waitForFunction(()=>document.querySelector("#report-workbench").open&&document.querySelectorAll("#report-minutes tbody tr").length>0);
   await page.goto(url+"/es/");await page.locator("#pitch svg").waitFor();assert.equal(await page.locator("html").getAttribute("lang"),"es");
   assert.deepEqual(errors,[]);results.push({name,engine:browser.version(),passed:true,mobileSimulation:mobile,physicalDevice:false,startup,keyboard:true,select:true,move:true,png:true,localPersistence:true,deepLinkReport:true,locale:true,noOverflow:true});
  }finally{await context?.close();await browser.close();}
 }
 console.log("DEVICE COMPATIBILITY VERIFIED",JSON.stringify(results));
}finally{server.kill();await writeFile(join(out,"device-compatibility.json"),JSON.stringify(results,null,2));}
