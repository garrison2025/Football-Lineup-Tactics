import {spawn} from "node:child_process";
import {mkdtemp,readFile,readdir,rm,mkdir,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import assert from "node:assert/strict";
const dir=await mkdtemp(join(tmpdir(),"football-browser-"));let port;
const server=spawn(process.execPath,["scripts/serve.mjs"],{stdio:"inherit"});
const chrome=spawn(process.env.CHROME_BIN||"google-chrome",["--headless=new","--no-sandbox","--disable-dev-shm-usage","--disable-background-networking","--no-first-run","--no-default-browser-check","--remote-debugging-address=127.0.0.1","--remote-debugging-port=0","--user-data-dir="+dir,"about:blank"],{stdio:["ignore","ignore","pipe"]});
let chromeLog="";chrome.stderr.on("data",b=>{chromeLog=(chromeLog+b.toString()).slice(-6000);});
chrome.on("error",e=>console.error("Browser error",e.message));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let socket,seq=0;const pending=new Map();let errors=[];
async function until(fn,label,ms=12000){const end=Date.now()+ms;while(Date.now()<end){try{const x=await fn();if(x)return x;}catch{}await sleep(120);}throw Error("Timed out: "+label);}
async function send(method,params={}){const id=++seq;return new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{pending.delete(id);reject(Error(method+" timed out"));},15000);pending.set(id,{resolve,reject,timeout});socket.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||"JS exception");return r.result?.value;}
async function load(path,lib=false){errors=[];await send("Page.navigate",{url:"http://127.0.0.1:4173"+path});await until(async()=>await evaluate('location.pathname==='+JSON.stringify(path)+' && document.readyState==="complete" && '+(lib?'!!document.querySelector("[data-library-formation]")':'!!document.querySelector("#pitch svg") && !!document.querySelector("#project-list")')),"page "+path);await sleep(120);}
try{
 await until(async()=> (await fetch("http://127.0.0.1:4173/")).ok,"local server");
 port=await until(async()=>Number((await readFile(join(dir,"DevToolsActivePort"),"utf8")).split("\n")[0]),"Chrome DevTools port",60000);
 const targets=await until(async()=>{const r=await fetch("http://127.0.0.1:"+port+"/json/list");return (await r.json()).find(x=>x.type==="page");},"Chrome CDP",30000);
 socket=new WebSocket(targets.webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.addEventListener("open",resolve,{once:true});socket.addEventListener("error",reject,{once:true});});
 socket.addEventListener("message",e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const x=pending.get(m.id);clearTimeout(x.timeout);pending.delete(m.id);m.error?x.reject(Error(m.error.message)):x.resolve(m.result);}if(m.method==="Runtime.exceptionThrown")errors.push(m.params.exceptionDetails.text+" "+(m.params.exceptionDetails.exception?.description||""));if(m.method==="Page.javascriptDialogOpening")send("Page.handleJavaScriptDialog",{accept:true,promptText:"12"}).catch(()=>{});});
 await send("Runtime.enable");await send("Page.enable");await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await mkdir("artifacts/ui",{recursive:true});
 const capture=async name=>{const shot=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});await writeFile("artifacts/ui/"+name+".png",Buffer.from(shot.data,"base64"));};
 const routes=JSON.parse(await readFile("config/seo-routes.json","utf8")).routes;
 for(const r of routes){
  await load(r.path,r.toolMode==="formation-library");
  const result=await evaluate('({title:document.title,anchors:'+JSON.stringify(r.moduleAnchors)+'.filter(x=>!document.querySelector(x)),width:document.documentElement.scrollWidth,viewport:innerWidth,players:document.querySelectorAll("#pitch [data-player]").length})');
  assert.equal(result.title,r.title,r.path);assert.deepEqual(result.anchors,[],r.path+" missing actual anchors");assert.ok(result.width<=result.viewport+1,r.path+" horizontal overflow "+result.width+"/"+result.viewport);
  if(r.defaultPlayerCount)assert.equal(result.players,r.defaultPlayerCount,r.path+" player count");
  assert.deepEqual(errors,[],r.path+" uncaught exception");
 }
 console.log("Browser: 48/48 pages at 390px, expected defaults, runtime anchors and no page overflow.");
 for(const width of [320,430]){
  await send("Emulation.setDeviceMetricsOverride",{width,height:844,deviceScaleFactor:1,mobile:true});await load("/");
  assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
  for(const tab of ["squad","tools","tactics","export","pitch"]){
   await evaluate('document.querySelector("[data-tab="+ '+JSON.stringify(tab)+' +"]").click()');
   assert.equal(await evaluate('document.querySelector("#studio").dataset.tab'),tab);
   assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
  }
 }
 console.log("Browser: 320/430px mobile workspace tab navigation passed.");
 await evaluate('document.querySelector("#more-actions").click()');assert.equal(await evaluate('document.querySelector("#more-actions").getAttribute("aria-expanded")'),"true");assert.ok(await evaluate('document.querySelector("#save").getBoundingClientRect().height>0'));await evaluate('document.querySelector("#more-actions").click()');await evaluate('document.querySelector("#edit-selected").click()');assert.equal(await evaluate('document.querySelector("#studio").dataset.tab'),"squad");await evaluate('document.querySelector("[data-tab=pitch]").click()');await capture("mobile-lineup");
 await send("Emulation.setDeviceMetricsOverride",{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await load("/");
 const bounds=await evaluate('(()=>{const a=document.querySelector(".studio").getBoundingClientRect(),b=document.querySelector(".editorial-feature").getBoundingClientRect(),c=document.querySelector(".related-grid").getBoundingClientRect(),s=document.querySelector(".pitch-wrap>.pitch svg"),f=s.getBoundingClientRect(),stage=s.parentElement.getBoundingClientRect(),v=s.viewBox.baseVal,m=s.getScreenCTM(),p=new DOMPoint(v.x,v.y).matrixTransform(m),q=new DOMPoint(v.x+v.width,v.y+v.height).matrixTransform(m);return {a:[a.left,a.right],b:[b.left,b.right],c:[c.left,c.right],pitch:[q.x-p.x,q.y-p.y],fullyVisible:p.x>=stage.left-1&&p.y>=stage.top-1&&q.x<=stage.right+1&&q.y<=stage.bottom+1,dockBottom:document.querySelector(".canvas-dock").getBoundingClientRect().bottom,viewport:innerHeight}})()');assert.ok(Math.abs(bounds.a[0]-bounds.b[0])<=1&&Math.abs(bounds.a[1]-bounds.b[1])<=1,JSON.stringify(bounds));assert.ok(Math.abs(bounds.a[0]-bounds.c[0])<=1&&Math.abs(bounds.a[1]-bounds.c[1])<=1,JSON.stringify(bounds));assert.ok(bounds.fullyVisible&&bounds.pitch[1]>=550,JSON.stringify(bounds));assert.ok(bounds.dockBottom<=bounds.viewport,JSON.stringify(bounds));assert.equal(await evaluate('document.querySelector("#new").textContent'),"New");assert.equal(await evaluate('document.querySelector("#full").textContent'),"Full screen");assert.equal(await evaluate('document.querySelector("#hud-0").textContent'),"11/11");console.log("Unified page grid and pitch bounds",bounds);await capture("desktop-unified-grid");await evaluate('document.querySelector(".editorial-feature").scrollIntoView({block:"start",behavior:"instant"})');await capture("desktop-editorial");await evaluate('scrollTo({top:0,behavior:"instant"})');
 assert.equal(await evaluate('document.querySelectorAll("#pitch [data-kit-shape]").length'),11);assert.ok(await evaluate('document.querySelectorAll(".formation-card").length>=5'));assert.equal(await evaluate('document.querySelectorAll(".canvas-dock button").length'),8);await capture("desktop-lineup-dark");await evaluate('Array.from(document.querySelectorAll("[data-formation]")).find(b=>b.dataset.formation==="4-4-2").click()');assert.equal(await evaluate('document.querySelector("#preset").value'),"4-4-2");await evaluate('document.querySelector("#theme").click()');await capture("desktop-lineup-light");await evaluate('document.querySelector("#theme").click()');
 await evaluate('document.querySelector("[data-pitch-style=indoor]").click()');assert.equal(await evaluate('document.querySelector("#style").value'),"indoor");await evaluate('document.querySelector("[data-pitch-style=grass]").click()');await evaluate('document.querySelector(".palette-card").click()');
 const change=async(id,value)=>evaluate('(()=>{const el=document.getElementById('+JSON.stringify(id)+');el.value='+JSON.stringify(value)+';el.dispatchEvent(new Event("change",{bubbles:true}));return true})()');
 const click=async(id)=>evaluate('document.getElementById('+JSON.stringify(id)+').click()');
 await change("orientation","horizontal");assert.equal(await evaluate('document.querySelector("#studio").dataset.orientation'),"horizontal");await change("orientation","vertical");
 await change("name","Test goalkeeper");assert.match(await evaluate('document.querySelector("#starting-xi").textContent'),/Test goalkeeper/);
 await click("undo");assert.doesNotMatch(await evaluate('document.querySelector("#starting-xi").textContent'),/Test goalkeeper/);
 await click("redo");assert.match(await evaluate('document.querySelector("#starting-xi").textContent'),/Test goalkeeper/);
 await change("preset","4-4-2");assert.equal(await evaluate('document.querySelectorAll("#pitch [data-player]").length'),11);
 await click("save");await until(async()=>/Saved locally/.test(await evaluate('document.querySelector("#status").textContent')),"IndexedDB save");
 await load("/");assert.match(await evaluate('document.querySelector("#starting-xi").textContent'),/Test goalkeeper/);
 // Verify actual lineup download dimensions (not only the matchday renderer).
 await send("Page.setDownloadBehavior",{behavior:"allow",downloadPath:dir});
 await evaluate('document.querySelector("[data-inspector=export]").click()');assert.equal(await evaluate('document.querySelector("#export-lineup").hidden'),false);await change("resolution","1080x1350");assert.equal(await evaluate('document.querySelector("#export-preview-image").getAttribute("width")'),"1080");assert.equal(await evaluate('document.querySelector("#export-preview-image").getAttribute("height")'),"1350");assert.ok(await evaluate('document.querySelector("#export-preview-image").src.startsWith("data:image/svg+xml")'));await capture("desktop-export");await click("png");
 await until(async()=> (await readdir(dir)).includes("lineup-1080x1350.png"),"lineup portrait download",20000);
 const portrait=await readFile(join(dir,"lineup-1080x1350.png"));assert.equal(portrait.subarray(0,8).toString("hex"),"89504e470d0a1a0a");assert.equal(portrait.readUInt32BE(16),1080);assert.equal(portrait.readUInt32BE(20),1350);
 await change("resolution","4096");await click("png");
 await until(async()=> (await readdir(dir)).includes("lineup-2867x4096.png"),"lineup 4K download",30000);
 const fourK=await readFile(join(dir,"lineup-2867x4096.png"));assert.equal(fourK.readUInt32BE(16),2867);assert.equal(fourK.readUInt32BE(20),4096);
 console.log("Browser: lineup portrait and 4K longest-edge PNG downloads verified.");
 await load("/tactics-board/");await capture("desktop-tactics");
 assert.ok(await evaluate('document.querySelector(".brand-symbol").src.endsWith("/icon.svg")'));assert.ok(await evaluate('document.querySelector("#animation").open'));
 await click("frame");assert.equal(await evaluate('document.querySelectorAll(".timeline-card").length'),1);await evaluate('document.querySelector("[data-move=left]").click()');await click("frame");assert.equal(await evaluate('document.querySelectorAll(".timeline-card").length'),2);await evaluate('document.querySelector(".timeline-card").click()');assert.equal(await evaluate('document.querySelector("#timeline-range").value'),"0");await click("frame-apply");await click("play");await until(async()=>await evaluate('document.querySelector("#play").disabled===false'),"animation playback",5000);await evaluate('document.querySelector("#animation").scrollIntoView({block:"start",behavior:"instant"})');await capture("desktop-animation");await click("frame-delete");assert.equal(await evaluate('document.querySelectorAll(".timeline-card").length'),1);await click("clearframes");assert.equal(await evaluate('document.querySelectorAll(".timeline-card").length'),0);await evaluate('scrollTo({top:0,behavior:"instant"})');

 await change("orientation","horizontal");assert.equal(await evaluate('document.querySelector("#studio").dataset.orientation'),"horizontal");
 const field=await evaluate('(()=>{const s=document.querySelector("#pitch svg"),m=s.getScreenCTM(),a=s.createSVGPoint(),b=s.createSVGPoint();a.x=200;a.y=200;b.x=500;b.y=350;const x=a.matrixTransform(m),y=b.matrixTransform(m);return [x.x,x.y,y.x,y.y]})()');
 await evaluate('document.querySelector("[data-tool=run]").click()');
 const mouse=async(type,x,y,button="left")=>send("Input.dispatchMouseEvent",{type,x,y,button,clickCount:type==="mouseMoved"?0:1});
 await mouse("mousePressed",field[0],field[1]);await mouse("mouseReleased",field[0],field[1]);assert.equal(await evaluate('document.querySelectorAll("#pitch [data-draft]").length'),1);await mouse("mouseMoved",field[2],field[3],"none");await mouse("mousePressed",field[2],field[3]);await mouse("mouseReleased",field[2],field[3]);assert.equal(await evaluate('document.querySelectorAll("#pitch [data-draft]").length'),0);assert.ok(await evaluate('document.querySelectorAll("#pitch [marker-end]").length>=1'));await click("clear");await change("orientation","vertical");assert.equal(await evaluate('document.querySelectorAll("#training-templates .template-card").length'),6);await evaluate('document.querySelector("#training-templates .template-card").click()');assert.equal(await evaluate('document.querySelector("#drill-list").options.length'),36);await click("apply-drill");assert.match(await evaluate('document.querySelector("#pitch").innerHTML'),/Near-post run/);
 await until(async()=>/Saved locally/.test(await evaluate('document.querySelector("#status").textContent')),"tactics autosave");
 await load("/lineup-templates/");assert.equal(await evaluate('document.querySelectorAll("#matchday-studio .template-card").length'),5);await evaluate('document.querySelector("#matchday-studio .template-card").click()');await evaluate('document.querySelector("#matchday-studio").scrollIntoView({block:"start"})');await capture("template-gallery");assert.equal(await evaluate('document.querySelector("#graphic-list").options.length'),30);assert.ok(await evaluate('document.querySelector("#graphic-preview svg")!==null'));assert.equal(await evaluate('document.querySelectorAll("#sheet-table tbody tr").length'),11);
 await send("Page.setDownloadBehavior",{behavior:"allow",downloadPath:dir});await click("graphic-png");await until(async()=> (await readdir(dir)).includes("matchday.png"),"graphic PNG download",20000);
 const bytes=await readFile(join(dir,"matchday.png"));assert.equal(bytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a");assert.equal(bytes.readUInt32BE(16),1080);assert.equal(bytes.readUInt32BE(20),1080);
 assert.deepEqual(errors,[]);console.log("Browser: edit, undo/redo, formation, IndexedDB reload, drill application, matchday template rendering and valid 1080×1080 PNG export passed.");
}catch(e){console.error("Chrome diagnostics:",chromeLog);throw e;}finally{socket?.close();chrome.kill();server.kill();await sleep(500);await rm(dir,{recursive:true,force:true}).catch(()=>{});}
