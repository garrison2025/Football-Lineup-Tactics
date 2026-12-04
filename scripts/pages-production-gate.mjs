import {execFileSync} from "node:child_process";
if(process.env.CF_PAGES==="1"&&process.env.CF_PAGES_BRANCH==="main"){
 const phase=process.argv[2];if(!["pre","post"].includes(phase))throw Error("Unknown production gate phase");
 execFileSync(process.execPath,phase==="pre"?["--test"]:["scripts/audit.mjs"],{stdio:"inherit",env:process.env});
 console.log("Cloudflare production "+phase+" gate passed");
}
