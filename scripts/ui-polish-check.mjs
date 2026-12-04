import {spawn} from "node:child_process";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {join} from "node:path";
import assert from "node:assert/strict";
const dir=process.env.QA_DIR;if(!dir)throw Error("QA_DIR required");
const {chromium,webkit,devices}=await import("file://"+join(dir,"node_modules/playwright/index.mjs"));
const out="artifacts/quality",url="http://127.0.0.1:4181";await mkdir(out,{recursive:true});
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,SERVE_PORT:"4181"},stdio:"inherit"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const results=[];
try{
 for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break;}catch{}await sleep(200);}
 for(const [name,engine,options] of [["desktop",chromium,{viewport:{width:1440,height:1000}}],["android",chromium,devices["Pixel 7"]],["ios",webkit,devices["iPhone 13"]]]){
  const browser=await engine.launch({headless:true});
  try{
   const ctx=await browser.newContext({...options,acceptDownloads:true,reducedMotion:"no-preference"});const page=await ctx.newPage();let errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(url+"/");await page.locator("#pitch svg").waitFor();const mobile=name!=="desktop";
   await page.evaluate(()=>scrollTo(0,0));
   await page.screenshot({path:join(out,"pro-studio-"+name+"-first-screen.png"),fullPage:false,animations:"disabled"});
   assert.equal(await page.locator("#pitch svg #studio-pitch-light").count(),1);
   assert.equal(await page.locator("#pitch [data-player][aria-pressed=true] circle[stroke='#c9fb72']").count(),1);
   if(mobile){
    await page.locator("#edit-selected").tap();
    assert.equal(await page.locator(".player-sheet").evaluate(e=>e.open),true);
    assert.equal(await page.locator(".player-sheet #name").isVisible(),true);
    await page.screenshot({path:join(out,"pro-studio-"+name+"-player-sheet.png"),fullPage:false,animations:"disabled"});
    await page.locator("#close-player-sheet").tap();
    assert.equal(await page.locator(".player-sheet").evaluate(e=>e.open),false);
    assert.equal(await page.locator("#studio").getAttribute("data-tab"),"pitch");
    assert.equal(await page.locator("#squad-builder #player-editor").count(),1);
   }else{
    const layout=await page.evaluate(()=>{const p=document.querySelector("#pitch svg").getBoundingClientRect(),d=document.querySelector(".canvas-dock").getBoundingClientRect();return {pitchHeight:p.height,below:d.top>=p.bottom-2,dockVisible:d.bottom<=innerHeight+2};});
    assert.ok(layout.pitchHeight>=550&&layout.below&&layout.dockVisible,JSON.stringify(layout));
   }
   const choose=mobile?".mobile-tabs button[data-tab=tools]":".inspector-tabs button[data-inspector=style]",other=mobile?".mobile-tabs button[data-tab=export]":".inspector-tabs button[data-inspector=export]";
   await page.locator(choose).click();await page.locator(other).click();
   await page.waitForFunction(()=>document.querySelector("#studio").dataset.inspector==="export");
   assert.equal(await page.locator("[data-pane=export]").isVisible(),true);
   const animated=await page.locator("[data-pane=export]").evaluate(el=>getComputedStyle(el).animationName);
   // The short animation may finish before remote evaluation; verify its CSS contract separately.
   const declared=await page.locator("[data-pane=export]").evaluate(el=>{el.dataset.panelEnter="true";const n=getComputedStyle(el).animationName;el.removeAttribute("data-panel-enter");return n;});
   assert.equal(declared,"studio-panel-in");assert.ok(["none","studio-panel-in"].includes(animated));
   if(mobile)await page.locator(".mobile-tabs button[data-tab=pitch]").click();
   await page.locator("#theme").click();assert.ok(await page.locator("body").evaluate(el=>el.classList.contains("light")));
   await page.screenshot({path:join(out,"matchday-"+name+"-light.png"),fullPage:false,animations:"disabled"});
   await page.locator("#theme").click();assert.equal(await page.locator("body").evaluate(el=>el.classList.contains("light")),false);
   await page.screenshot({path:join(out,"matchday-"+name+"-dark.png"),fullPage:false,animations:"disabled"});
   await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:join(out,"pro-studio-"+name+"-theme-dark.png"),fullPage:false,animations:"disabled"});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   const pending=page.waitForEvent("download",{timeout:30000});await page.locator("#png").click();const file=await pending;
   await page.waitForFunction(()=>document.querySelector("#status").dataset.feedback==="exported");
   assert.equal((await readFile(await file.path())).subarray(0,8).toString("hex"),"89504e470d0a1a0a");
   await page.emulateMedia({reducedMotion:"reduce"});const animation=await page.locator("[data-pane=export]").evaluate(el=>{el.dataset.panelEnter="true";const v=getComputedStyle(el).animationName;el.removeAttribute("data-panel-enter");return v;});
   assert.equal(animation,"none");
   assert.deepEqual(errors,[]);results.push({name,passed:true,theme:true,panelMotion:true,reducedMotion:true,png:true,noOverflow:true});await ctx.close();
  }finally{await browser.close();}
 }
 console.log("UI POLISH VERIFIED",JSON.stringify(results));
}finally{server.kill();await writeFile(join(out,"ui-polish.json"),JSON.stringify(results,null,2));}
