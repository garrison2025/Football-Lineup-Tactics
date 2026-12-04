import {mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
const dir=process.env.QA_DIR;if(!dir)throw Error("QA_DIR required");
const {chromium}=await import("file://"+join(dir,"node_modules/playwright/index.mjs"));
const out="artifacts/ui-frontier";await mkdir(out,{recursive:true});
// Public interactive products only. No login, challenge bypass, account data, downloads, or uploads.
const refs=[
 {id:"excalidraw",url:"https://excalidraw.com/",domain:"creative drawing",analogous:true,selector:"canvas",learning:"Canvas-first tool dock and contextual editing"},
 {id:"desmos",url:"https://www.desmos.com/calculator",domain:"mathematics",analogous:true,selector:".dcg-graphpaper",learning:"Stable expression controls and graph hierarchy"},
 {id:"squoosh",url:"https://squoosh.app/",domain:"media compression",analogous:false,selector:"input[type=file]",learning:"Clear local file workflow and preview-first results"},
 {id:"osm",url:"https://www.openstreetmap.org/#map=12/51.505/-0.09",domain:"geospatial navigation",analogous:true,selector:".leaflet-container",learning:"Large canvas with compact independent controls"},
 {id:"tradingview",url:"https://www.tradingview.com/chart/",domain:"financial charting",analogous:true,selector:"canvas",learning:"Drawing tools grouped beside the primary chart"},
];
const rows=[],browser=await chromium.launch({headless:true});
try{for(const ref of refs){for(const [viewport,width,height] of [["desktop",1440,1000],["mobile",390,844]]){
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:"en-US",reducedMotion:"reduce",permissions:[]});
 const page=await context.newPage();let artifact="";
 try{
  const response=await page.goto(ref.url,{waitUntil:"domcontentloaded",timeout:25000});
  if(!response?.ok())throw Error("HTTP "+response?.status());
  if(!page.url().startsWith("https://"))throw Error("Unexpected redirect");
  const title=await page.title(),body=await page.locator("body").innerText({timeout:10000});
  if(/verify you are human|access denied|captcha|just a moment/i.test(title+" "+body.slice(0,400)))throw Error("Public access challenge; not bypassed");
  await page.locator(ref.selector).first().waitFor({state:"attached",timeout:18000});
  await page.waitForTimeout(1600);
  artifact=ref.id+"-"+viewport+".png";
  await page.screenshot({path:join(out,artifact),animations:"disabled",timeout:15000});
  rows.push({...ref,viewport,width,height,title,finalUrl:page.url(),http:response.status(),artifact,status:"CAPTURED_NOT_REVIEWED",checkedDate:new Date().toISOString().slice(0,10),releaseDate:"UNKNOWN"});
 }catch(e){rows.push({...ref,viewport,width,height,finalUrl:page.url(),status:"NOT RUN",error:String(e)});}
 finally{await context.close()}
}}}finally{await browser.close();await writeFile(join(out,"frontier-report.json"),JSON.stringify(rows,null,2));console.log("FRONTIER CAPTURE",JSON.stringify(rows.map(({id,viewport,status,error})=>({id,viewport,status,error}))));}
