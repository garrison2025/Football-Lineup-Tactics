import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {join} from "node:path";
import {formationContent} from "./formation-content.mjs";
import {releasePlan,routeMetadata} from "./release-seo.mjs";
import sharp from "sharp";
const r=JSON.parse(readFileSync("config/seo-routes.json")).routes,paths=new Set(r.map(x=>x.path)),kw=new Map(),rows=new Set();
const release=releasePlan(r,process.env,JSON.parse(readFileSync("config/release-review.json","utf8")));
assert.equal(paths.size,48);assert.equal(new Set(r.map(x=>x.title)).size,48);assert.equal(new Set(r.map(x=>x.h1)).size,48);
for(const x of r){const html=readFileSync(join("dist",x.path,"index.html"),"utf8");assert.ok(html.includes('name="robots" content="'+routeMetadata(x,release).robots+'"'));if(release.origin)assert.ok(html.includes('rel="canonical" href="'+release.origin+x.path+'"'));assert.match(html,/<h1>/);assert.ok(existsSync(join("dist",x.exampleAsset.path)));for(const y of x.internalLinks)assert.ok(paths.has(y));for(const d of x.marketDeployment){if(kw.has(d.keyword))assert.equal(kw.get(d.keyword),x.path);kw.set(d.keyword,x.path);const key=d.market+"|"+d.keyword;assert.ok(!rows.has(key));rows.add(key);assert.ok(x.moduleAnchors.includes(d.anchor));}}
assert.equal(kw.size,419);assert.equal(rows.size,493);console.log("PASS: 48 static routes, 419 unique keyword mappings, 493 country mappings, original SVG examples, noindex and valid planned links. Runtime anchors and production SEO not yet certified.");

for(const path of [...r.map(x=>join("dist",x.path,"index.html")),"dist/privacy/index.html","dist/about/index.html","dist/404.html"]){const html=readFileSync(path,"utf8");for(const asset of ["favicon.ico","icon-32.png","icon.svg","apple-touch-icon.png"])assert.ok(html.includes('/brand-v3/'+asset),path+" missing icon "+asset);}
const ico=readFileSync("dist/favicon.ico");assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3);assert.deepEqual(ico,readFileSync("dist/brand-v3/favicon.ico"));for(const [name,size] of [["icon-32.png",32],["apple-touch-icon.png",180]]){const b=readFileSync("dist/brand-v3/"+name);assert.equal(b.subarray(0,8).toString("hex"),"89504e470d0a1a0a");assert.equal(b.readUInt32BE(16),size);assert.equal(b.readUInt32BE(20),size);}assert.deepEqual(readFileSync("dist/icon.svg"),readFileSync("dist/brand-v3/icon.svg"));console.log("PASS: versioned brand icons on all 51 HTML pages, valid PNG and multi-size ICO assets.");

const detailRoutes=r.filter(x=>x.toolMode==="formation-detail");assert.equal(detailRoutes.length,20);assert.equal(Object.keys(formationContent).length,20);for(const x of detailRoutes){const content=formationContent[x.defaultPreset],html=readFileSync(join("dist",x.path,"index.html"),"utf8");assert.equal(content.length,5);for(const paragraph of content)assert.ok(html.includes(paragraph.replaceAll("&","&amp;").replaceAll("'","&#39;").replaceAll('"',"&quot;")),x.path+" missing coaching content");assert.ok(x.internalLinks.filter(y=>detailRoutes.some(z=>z.path===y)).length>=2);assert.match(html,/formation-compare-guide/);}console.log("PASS: 20 formation-specific role, attack, defence, limitation and comparison sections.");

assert.equal(existsSync("dist/sitemap.xml"),release.mode==="production");if(release.mode!=="production")assert.match(readFileSync("dist/_headers","utf8"),/X-Robots-Tag: noindex/);

for(const route of r){for(const [format,path] of [["png",route.exampleAsset.png],["webp",route.exampleAsset.webp]]){const meta=await sharp(join("dist",path)).metadata();assert.equal(meta.format,format);assert.equal(meta.width,840);assert.equal(meta.height,1200);}}assert.equal(existsSync("dist/image-sitemap.xml"),release.mode==="production");assert.equal(existsSync("dist/sw.js"),false);console.log("PASS: 48 original SVG + PNG + WebP sets; no service worker on public build.");

for(const route of r.filter(x=>["tactics","templates","futsal"].includes(x.toolMode))){const svg=readFileSync(join("dist",route.exampleAsset.path),"utf8");if(route.toolMode==="tactics")assert.match(svg,/marker-end=/);if(route.toolMode==="templates")assert.match(svg,/FOOTBALL STUDIO/);}console.log("PASS: route-specific original tactics and team sheet illustrations.");
