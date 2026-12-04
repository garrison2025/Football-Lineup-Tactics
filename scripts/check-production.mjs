import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const review=JSON.parse(readFileSync("config/release-review.json","utf8"));
if(review.deploymentMode!=="single-site"||!review.approvedPaths?.length){console.log("No single-site publication approved; skipping production output check");process.exit(0);}
const env={...process.env,RELEASE_MODE:"production",SITE_ORIGIN:review.siteOrigin};
delete env.BUILD_TARGET;
delete env.EDITOR_ORIGIN;
for(const script of ["scripts/build.mjs","scripts/audit.mjs"])execFileSync(process.execPath,[script],{env,stdio:"inherit"});
const xml=readFileSync("dist/sitemap.xml","utf8");
const paths=[...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);
assert.deepEqual([...paths].sort(),[...review.approvedPaths].sort());
assert.equal(paths.length,48);
assert.doesNotMatch(readFileSync("dist/_headers","utf8"),/X-Robots-Tag: noindex/i);
const info=JSON.parse(readFileSync("dist/release.json","utf8"));
assert.equal(info.mode,"production");assert.equal(info.indexApproved,48);
const img=readFileSync("dist/image-sitemap.xml","utf8");assert.equal((img.match(/<image:loc>/g)||[]).length,144);const headers=readFileSync("dist/_headers","utf8");for(const path of ["/robots.txt","/sitemap.xml","/image-sitemap.xml"])assert.ok(headers.includes(path+"\n  Cache-Control: no-cache, max-age=0, must-revalidate"));console.log("PASS: actual production build has 48 approved URLs and no global noindex header");

const offline=JSON.parse(readFileSync("dist/offline-manifest.json","utf8"));assert.equal(offline.protocol,2);assert.ok(headers.includes("/offline-manifest.json\n  Cache-Control: no-cache, max-age=0, must-revalidate"));
for(const path of paths)assert.ok(offline.urls.includes(path));
for(const path of ["/about/","/privacy/","/terms/","/licenses/","/contact/"]){const html=readFileSync("dist"+path+"index.html","utf8");for(const lang of ["en","es","pt"])assert.ok(html.includes('id="'+lang+'" lang="'+lang+'"'));assert.ok(offline.urls.includes(path));}
assert.ok(offline.urls.includes("/app.mjs"));assert.ok(offline.urls.includes("/video.mjs"));
console.log("PASS: five trust pages, 15 localized sections and single-site offline manifest");
