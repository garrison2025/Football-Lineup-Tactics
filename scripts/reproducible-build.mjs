import {createHash} from "node:crypto";
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import assert from "node:assert/strict";
function manifest(root){const records=[];function walk(dir,prefix=""){for(const e of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){const name=prefix+e.name,path=join(dir,e.name);if(e.isDirectory())walk(path,name+"/");else if(e.isFile())records.push({path:name,sha256:createHash("sha256").update(readFileSync(path)).digest("hex")});else throw Error("Unexpected build output: "+name);}}walk(root);return records.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);}
const commit=process.env.GITHUB_SHA||"local",env={...process.env,CF_PAGES_COMMIT_SHA:commit,RELEASE_MODE:"preview",BUILD_TARGET:"site"};delete env.SITE_ORIGIN;delete env.EDITOR_ORIGIN;
const targets=[{name:"site",root:"dist",env},{name:"editor",root:"dist-editor",env:{...env,BUILD_TARGET:"editor",EDITOR_TEST:"1",EDITOR_ORIGIN:"http://127.0.0.1:4174",PUBLIC_SITE_ORIGIN:"http://127.0.0.1:4173"}}];
delete targets[1].env.CF_PAGES;
const report={commit,scope:"two clean builds on one runner with pinned lockfile; not cross-platform byte equality",targets:[]};mkdirSync("artifacts/release-audit",{recursive:true});
try{for(const t of targets){const results=[];for(let i=0;i<2;i++){const run=spawnSync(process.execPath,["scripts/build.mjs"],{env:t.env,stdio:"inherit",timeout:120000});if(run.status!==0)throw Error(t.name+" build failed");results.push(manifest(t.root));}const a=new Map(results[0].map(x=>[x.path,x.sha256])),b=new Map(results[1].map(x=>[x.path,x.sha256])),differences=[...new Set([...a.keys(),...b.keys()])].filter(path=>a.get(path)!==b.get(path));report.targets.push({target:t.name,files:a.size,sha256:createHash("sha256").update(JSON.stringify(results[0])).digest("hex"),differences});assert.deepEqual(differences,[],t.name+" output drift");}console.log("REPRODUCIBLE BUILD",JSON.stringify(report));}finally{writeFileSync("artifacts/release-audit/reproducibility.json",JSON.stringify(report,null,2));}
