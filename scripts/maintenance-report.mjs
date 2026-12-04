import {readFileSync,writeFileSync,appendFileSync,mkdirSync} from "node:fs";
import {pathToFileURL} from "node:url";
const read=path=>{try{return JSON.parse(readFileSync(path,"utf8"));}catch{return null;}};
export function aggregate({sha,event,run,check,quality,live,q,l}){
 const jobs={check,quality,"live-release":live};
 const failures=Object.entries(jobs).filter(([,status])=>status!=="success").map(([job,status])=>job+": "+(status||"missing"));
 const warnings=[];
 if(quality==="success"&&!q)failures.push("Missing quality evidence");
 if(live==="success"&&(!l||l.commit!==sha||!l.checks||l.failed))failures.push("Missing or mismatched live evidence");
 if(q?.home?.allLcpWithinTarget===false)warnings.push("Mobile homepage LCP exceeds 2500 ms in one or more lab samples");
 if(q?.home?.coldScore!=null&&q.home.coldScore<90)warnings.push("First mobile performance score below 90");
 if(l?.redirects?.some(x=>!x.ok))warnings.push("External host redirect exceptions remain");
 return {sha,event,run,jobs,quality:q,live:l,failures,warnings,advisories:["Formal trademark clearance/registration deferred by owner; no legal clearance asserted"],external:["Physical devices and field CWV","Branch protection, Cloudflare dashboard and actual rollback","Search platform submission and actual indexing","Advertising verification when a provider is enabled","GitHub notification delivery and successive monthly runs"]};
}
function main(){
 const mode=process.argv[2];
 if(mode==="collect-quality"||mode==="collect-live"){
  const q=mode==="collect-quality"?read("artifacts/quality/summary.json"):null;
  const l=mode==="collect-live"?read("artifacts/release-audit/live-http.json"):null;
  const metrics=q?{home:q.homePerformance,offline:q.offline,lighthouse:q.lighthouse?.map(x=>({name:x.name,scores:x.scores,lcp:x.lcp,cls:x.cls})),liveSEO:q.liveSEO,failures:q.failures}:l?{commit:l.latest?.commit,checks:l.checks?.length,failed:l.failures?.length,redirects:l.externalRedirects??[],error:l.error}:null;
  appendFileSync(process.env.GITHUB_OUTPUT,"metrics="+JSON.stringify(metrics)+"\n");return;
 }
 if(mode!=="report")throw Error("Unknown report mode");
 const parse=value=>{try{return JSON.parse(value||"null");}catch{return null;}};
 const report=aggregate({sha:process.env.GITHUB_SHA,event:process.env.GITHUB_EVENT_NAME,run:process.env.GITHUB_RUN_ID,check:process.env.CHECK_RESULT,quality:process.env.QUALITY_RESULT,live:process.env.LIVE_RESULT,q:parse(process.env.QUALITY_METRICS),l:parse(process.env.LIVE_METRICS)});
 mkdirSync("artifacts/maintenance",{recursive:true});writeFileSync("artifacts/maintenance/report.json",JSON.stringify(report,null,2)+"\n");
 const md=["# Lineup Tactics release / monthly audit","", "Revision: `"+report.sha+"`","Trigger: "+report.event+" · Run "+report.run,"","| Job | Result |","|---|---|",...Object.entries(report.jobs).map(([k,v])=>"| "+k+" | "+v+" |"),"","Live HTTP checks: "+(report.live?.checks??"unavailable"),"Mobile performance samples: "+(report.quality?.home?.samples?.join(", ")??"unavailable"),"Mobile LCP (ms): "+(report.quality?.home?.lcpSamplesMs?.join(", ")??"unavailable"),"","## Failures",...(report.failures.length?report.failures.map(x=>"- "+x):["- None"]), "", "## Warnings",...(report.warnings.length?report.warnings.map(x=>"- "+x):["- None"]),"","## External acceptance (not certified)",...report.external.map(x=>"- "+x),"","## Optional commercialization advisory",...report.advisories.map(x=>"- "+x),"","Evidence: inspect the per-job quality-reports, live-http-report, dependency-audit and export artifacts. Native GitHub workflow failure alerts depend on account/repository notification settings; this job does not send external email."].join("\n")+"\n";
 writeFileSync("artifacts/maintenance/report.md",md);if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,md);
 for(const w of report.warnings)console.log("::warning::"+w);
 if(report.failures.length){console.log("::error::One or more audit jobs failed or evidence was missing");process.exitCode=1;}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
