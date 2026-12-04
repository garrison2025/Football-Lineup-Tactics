import {spawn} from "node:child_process";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {join} from "node:path";
import assert from "node:assert/strict";
const dir=process.env.QA_DIR;if(!dir)throw Error("QA_DIR required");
const {chromium,devices}=await import("file://"+join(dir,"node_modules/playwright/index.mjs"));
const out="artifacts/ui-prototype-lab",url="http://127.0.0.1:4193";
await mkdir(out,{recursive:true});
const css=await readFile("docs/ui-engineering/prototype.css","utf8");
const module=await readFile("docs/ui-engineering/prototype.mjs","utf8");
const script=module.replace("export function mountPrototype","function mountPrototype");
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,SERVE_PORT:"4193"},stdio:"inherit"});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const results=[];
try{
 let ready=false;for(let i=0;i<50;i++){try{if((await fetch(url)).ok){ready=true;break}}catch{}await sleep(200)}assert.ok(ready,"Prototype server ready");
 const browser=await chromium.launch({headless:true});
 try{
 for(const [viewport,options] of [["desktop",{viewport:{width:1440,height:1000},deviceScaleFactor:1}],["mobile",{...devices["Pixel 7"],viewport:{width:390,height:844},deviceScaleFactor:1}]]){
 for(const mode of ["incumbent","arena","split","broadcast"]){
  const ctx=await browser.newContext({...options,acceptDownloads:true,reducedMotion:"reduce"});let page=await ctx.newPage();const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  try{
   await page.goto(url);await page.locator("#pitch svg").waitFor();await page.waitForFunction(()=>!document.querySelector("#app").hasAttribute("data-loading"));
   if(mode!=="incumbent"){await page.addStyleTag({content:css});await page.addScriptTag({content:script+"\nmountPrototype("+JSON.stringify(mode)+");"});}
   await page.evaluate(async()=>{await document.fonts.ready;scrollTo(0,0)});await page.screenshot({path:join(out,mode+"-"+viewport+"-first.png"),animations:"disabled"});
   await page.screenshot({path:join(out,mode+"-"+viewport+"-full.png"),fullPage:true,animations:"disabled"});
   const initial=await page.evaluate(()=>{const b=document.querySelector("#pitch svg").getBoundingClientRect(),v=document.querySelector("#pitch svg").viewBox.baseVal,m=document.querySelector("#pitch svg").getScreenCTM();return {width:innerWidth,height:innerHeight,viewportPitchHeight:v.height*Math.abs(m.d),pitchTop:b.top,pitchBottom:b.bottom,overflow:document.documentElement.scrollWidth>innerWidth+1,initialPlayers:document.querySelectorAll("#pitch [data-player]").length,panels:[...document.querySelectorAll(".workspace .sidebar")].filter(x=>x.getClientRects().length).length}});
   assert.equal(initial.overflow,false);assert.equal(initial.initialPlayers,11);
   const preset=page.locator("#preset"),old=await preset.inputValue(),next=await preset.locator("option").evaluateAll((options,current)=>options.find(o=>!o.disabled&&o.value!==current)?.value,old);assert.ok(next);await preset.selectOption(next);assert.notEqual(await preset.inputValue(),old);
   await page.locator("#edit-selected").click();
   await page.locator("#name").fill("Alex Morgan");await page.locator("#name").press("Tab");
   assert.ok(await page.locator("#pitch svg").innerHTML().then(x=>x.includes("Alex Morgan")));
   const selected=page.locator("#pitch [data-player][aria-pressed=true]");const before=await selected.getAttribute("transform");await page.locator("#player-editor [data-move=right]").click();assert.notEqual(await selected.getAttribute("transform"),before);
   await page.screenshot({path:join(out,mode+"-"+viewport+"-editing.png"),animations:"disabled"});
   if(viewport==="mobile"&&await page.locator(".player-sheet").evaluate(x=>x.open))await page.locator("#close-player-sheet").click();
   const d=page.waitForEvent("download",{timeout:30000});await page.locator("#png").click();const file=await d;const data=await readFile(await file.path());assert.equal(data.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
   assert.deepEqual(errors,[]);results.push({mode,viewport,initial,formation:true,rename:true,move:true,png:true,pngBytes:data.length,errors,passed:true});
  }catch(error){await page.screenshot({path:join(out,mode+"-"+viewport+"-failure.png"),animations:"disabled"}).catch(()=>{});results.push({mode,viewport,passed:false,error:String(error),errors});}
  finally{await ctx.close()}
 }
 }
 }finally{await browser.close()}
}finally{server.kill();await writeFile(join(out,"prototype-results.json"),JSON.stringify(results,null,2));console.log("UI PROTOTYPE LAB",JSON.stringify(results));}
assert.equal(results.length,8);assert.ok(results.every(x=>x.passed),"All prototype and incumbent representative tasks must execute");
