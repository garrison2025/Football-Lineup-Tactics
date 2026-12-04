import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {releasePlan,routeMetadata,sitemap} from "../scripts/release-seo.mjs";
const routes=JSON.parse(readFileSync("config/seo-routes.json","utf8")).routes;
const review=JSON.parse(readFileSync("config/release-review.json","utf8"));
const env={RELEASE_MODE:"production",SITE_ORIGIN:"https://lineuptactics.com"};
const verified={...review,domainVerified:true,contentReviewed:true,localeReviewed:true,rightsReviewed:true,productionHttpVerified:true,approvedPaths:["/"]};
test("single Pages architecture needs no editor domain or isolation gate",()=>{
 assert.equal(review.deploymentMode,"single-site");
 assert.equal(review.editorOrigin,null);
 assert.equal(routes.length,48);
 const plan=releasePlan(routes,env,verified);
 assert.equal(plan.singleSite,true);
 assert.equal(routeMetadata(routes.find(r=>r.path==="/"),plan).robots,"index,follow");
 assert.match(sitemap(plan),/https:\/\/lineuptactics\.com\//);
 assert.equal(plan.approved.size,1);
});
test("single Pages architecture retains substantive release gates",()=>{
 for(const k of ["domainVerified","contentReviewed","localeReviewed","rightsReviewed","productionHttpVerified"])assert.throws(()=>releasePlan(routes,env,{...verified,[k]:false}),/review incomplete/);
 assert.throws(()=>releasePlan(routes,env,{...verified,approvedPaths:[]}),/review incomplete/);
 assert.throws(()=>releasePlan(routes,env,{...verified,approvedPaths:["/unknown/"]}),/Unknown reviewed route/);
 const p=releasePlan(routes,{},review);
 assert.equal(p.mode,"preview");assert.equal(sitemap(p),null);
 assert.equal(routeMetadata(routes[0],p).robots,"noindex,follow");
});
test("legacy explicitly isolated deployment still requires a distinct verified origin",()=>{
 const legacy={...verified,deploymentMode:"isolated",editorOrigin:"https://editor.lineuptactics.com",editorIsolationVerified:false};
 assert.throws(()=>releasePlan(routes,env,legacy),/review incomplete/);
 assert.throws(()=>releasePlan(routes,env,{...legacy,editorIsolationVerified:true,editorOrigin:env.SITE_ORIGIN}),/must differ/);
});
