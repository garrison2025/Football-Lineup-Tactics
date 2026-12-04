import {spawn} from "node:child_process";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {join} from "node:path";
import assert from "node:assert/strict";
const dir=process.env.QA_DIR;if(!dir)throw Error("QA_DIR required");
const {chromium,firefox,webkit}=await import("file://"+join(dir,"node_modules/playwright/index.mjs"));
const out="artifacts/quality/arena",url="http://127.0.0.1:4194",routes=["/","/tactics-board/","/lineup-templates/","/formations/","/es/","/pt/"];
await mkdir(out,{recursive:true});
const server=spawn(process.execPath,["scripts/serve.mjs"],{env:{...process.env,SERVE_PORT:"4194"},stdio:"inherit"});const sleep=ms=>new Promise(r=>setTimeout(r,ms));const rows=[],captures=[],failures=[];let privacy=null;
const slug=r=>r==="/"?"home":r.replace(/^\/|\/$/g,"").replaceAll("/","-");
async function capture(page,engine,width,route,state,full=false){const artifact=engine+"-"+width+"-"+slug(route)+"-"+state+".png";await page.screenshot({path:join(out,artifact),fullPage:full,animations:"disabled"});captures.push({engine,width,route,viewport:width===1440?"desktop":width===390?"mobile":"other",state,artifact});}
try{
 let ready=false;for(let i=0;i<60;i++){try{if((await fetch(url)).ok){ready=true;break}}catch{}await sleep(200)}assert.ok(ready);
 for(const [engine,api] of [["chromium",chromium],["firefox",firefox],["webkit",webkit]]){
  const browser=await api.launch({headless:true});
  try{for(const width of [360,390,768,1024,1440]){
   const height=width===360?800:width===390?844:width===768?1024:width===1024?768:1000,ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,acceptDownloads:true,reducedMotion:"no-preference"});const page=await ctx.newPage();const errors=[],requests=[];page.on("pageerror",e=>errors.push(e.message));page.on("request",r=>{if(/^https?:/.test(r.url())){const u=new URL(r.url());requests.push({origin:u.origin,path:u.pathname,method:r.method(),resourceType:r.resourceType()});}});
   try{for(const route of routes){
    errors.length=0;requests.length=0;
    try{
     const response=await page.goto(url+route,{waitUntil:"domcontentloaded"});assert.equal(response.status(),200);
     const editor=route!=="/formations/";if(editor){await page.locator("#pitch svg").waitFor();await page.waitForFunction(()=>!document.querySelector("#app").hasAttribute("data-loading"));}
     else await page.locator(".library-page .tile").first().waitFor();
     await page.evaluate(async()=>{await document.fonts.ready;scrollTo(0,0)});
     const initial=await page.evaluate(()=>{const studio=document.querySelector("#studio"),p=document.querySelector("#pitch svg"),dock=document.querySelector(".canvas-dock"),rail=document.querySelector(".arena-rail");return {overflow:document.documentElement.scrollWidth>innerWidth+1,documentWidth:document.documentElement.scrollWidth,overflowNodes:[...document.querySelectorAll("main *")].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1}).slice(0,12).map(e=>({tag:e.tagName,id:e.id,cls:String(e.className).slice(0,80),right:Math.round(e.getBoundingClientRect().right)})),railTop:rail?Math.round(rail.getBoundingClientRect().top):null,railBottom:rail?Math.round(rail.getBoundingClientRect().bottom):null,broken:[...document.images].filter(i=>i.getClientRects().length&&i.complete&&!i.naturalWidth).map(i=>i.getAttribute("src")),panels:studio?[...studio.querySelectorAll(".workspace .sidebar")].filter(x=>x.getClientRects().length).length:null,rail:rail?rail.getBoundingClientRect().width:0,pitch:p?p.getBoundingClientRect().height:0,dockBottom:dock?Math.round(dock.getBoundingClientRect().bottom):null,viewport:innerHeight};});
     assert.equal(initial.overflow,false,JSON.stringify(initial));assert.deepEqual(initial.broken,[]);if(editor){assert.equal(initial.panels,0);assert.ok(initial.rail>0&&initial.pitch>100);if(route==="/"&&width<=820){assert.ok(initial.railTop>=0&&initial.railBottom<=initial.viewport,JSON.stringify(initial));if([360,390].includes(width))assert.ok(initial.dockBottom<=initial.viewport+2,JSON.stringify(initial));}assert.equal(await page.locator("#png").isVisible(),true);}
     if([390,1440].includes(width)&&engine==="chromium"){await capture(page,engine,width,route,"first");await capture(page,engine,width,route,"full",true);}
     if(editor&&route==="/"){
      const format=page.locator("#preset"),old=await format.inputValue(),next=await format.locator("option").evaluateAll((opts,current)=>opts.find(o=>!o.disabled&&o.value!==current)?.value,old);assert.ok(next);await format.selectOption(next);assert.notEqual(await format.inputValue(),old);
      await page.locator(".arena-rail [data-tab=squad]").click();assert.equal(await page.locator("#squad-builder").isVisible(),true);
      await page.locator(".arena-rail [data-tab=pitch]").click();assert.equal(await page.locator("#squad-builder").isVisible(),false);
      await page.locator("#edit-selected").click();const name=page.locator("#name");assert.equal(await name.isVisible(),true);await name.fill("Álex João – José");await name.press("Tab");
      assert.ok(await page.locator("#pitch svg").innerHTML().then(v=>v.includes("Álex João")));
      const player=page.locator("#pitch [data-player][aria-pressed=true]"),before=await player.getAttribute("transform");await page.locator("#player-editor [data-move=right]").click();assert.notEqual(await player.getAttribute("transform"),before);
      if([390,1440].includes(width)&&engine==="chromium")await capture(page,engine,width,route,"player-edit");
      if(width<=820){if(await page.locator(".player-sheet").evaluate(e=>e.open))await page.locator("#close-player-sheet").click();else await page.locator(".arena-rail [data-tab=pitch]").click();}
      else{await page.locator(".right .arena-close-panel").click();assert.equal(await page.locator(".right").isVisible(),false);assert.equal(await page.locator(".arena-rail [data-tab=pitch]").evaluate(e=>e===document.activeElement),true);}
      await page.locator(".arena-rail [data-tab=export]").click();assert.equal(await page.locator("#export-preview-image").isVisible(),true);
      if([390,1440].includes(width)&&engine==="chromium")await capture(page,engine,width,route,"export");
      const pending=page.waitForEvent("download",{timeout:30000});await page.locator("#png").click();const file=await pending;assert.equal((await readFile(await file.path())).subarray(0,8).toString("hex"),"89504e470d0a1a0a");
      await page.locator(".arena-rail [data-tab=pitch]").click();assert.equal(await page.locator("#export-preview-image").getAttribute("src"),null);
      for(let i=0;i<3;i++){await page.locator(".arena-rail [data-tab=tools]").click();await page.locator(".arena-rail [data-tab=pitch]").click();}
      assert.equal(await page.locator(".right").isVisible(),false);
      if(engine==="chromium"&&width===390){
       if(!await page.locator("#save").isVisible())await page.locator("#more-actions").click();
       await page.locator("#save").click();await page.waitForFunction(()=>document.querySelector("#status").textContent.includes("Saved locally"));
       await page.reload();await page.locator("#pitch svg").waitFor();await page.waitForFunction(()=>!document.querySelector("#app").hasAttribute("data-loading"));
       assert.ok(await page.locator("#pitch svg").innerHTML().then(v=>v.includes("Álex João")));
       const unexpected=requests.filter(r=>r.origin!==url||!["GET","HEAD"].includes(r.method));
       const externalScripts=await page.locator("script[src]").evaluateAll((els,origin)=>els.map(x=>new URL(x.src,origin)).filter(x=>x.protocol.startsWith("http")&&x.origin!==origin).map(x=>x.origin),url);
       privacy={status:!unexpected.length&&!externalScripts.length?"PASS":"FAIL",scope:"Current no-ad candidate; local edit, real PNG, save and reload; not future ad vendor/CMP verification",engine,width,requests,unexpected,externalScripts,localPersistence:true};
       await writeFile(join(out,"privacy-report.json"),JSON.stringify(privacy,null,2));assert.equal(privacy.status,"PASS");
      }
      await page.emulateMedia({reducedMotion:"reduce"});assert.equal(await page.locator(".arena-rail [data-tab=pitch]").evaluate(e=>getComputedStyle(e).transitionDuration),"0s");
     }
     if(!editor){const search=page.locator("#formation-search"),reset=page.locator("#formation-reset"),empty=page.locator("#formation-empty");assert.ok(await reset.isDisabled());await search.fill("no-match-qa");assert.ok(await empty.isVisible());assert.equal(await page.locator("#formation-results").textContent(),"0 / 20");if(engine==="chromium"&&[390,1440].includes(width))await capture(page,engine,width,route,"no-results");await reset.click();assert.equal(await search.inputValue(),"");assert.ok(await empty.isHidden());assert.equal(await page.locator("#formation-results").textContent(),"20 / 20");assert.ok(await reset.isDisabled());assert.ok(await search.evaluate(e=>document.activeElement===e));await page.locator("#formation-defense").selectOption("4");assert.ok(await reset.isEnabled());await reset.click();assert.equal(await page.locator("#formation-results").textContent(),"20 / 20");}
     assert.deepEqual(errors,[]);rows.push({engine,browser:browser.version(),width,height,route,passed:true,initial,task:editor&&route==="/"?true:null,physicalDevice:false});
    }catch(e){failures.push({engine,width,route,error:String(e),errors:[...errors]});await capture(page,engine,width,route,"failure").catch(()=>{});}
   }}finally{await ctx.close()}
  }}finally{await browser.close()}
 }
}finally{server.kill();await writeFile(join(out,"browser-report.json"),JSON.stringify({rows,captures,failures},null,2));console.log("ARENA MATRIX",JSON.stringify({passed:rows.length,failures,captures:captures.length}));}
assert.equal(failures.length,0);assert.equal(rows.length,90);assert.equal(privacy?.status,"PASS");
