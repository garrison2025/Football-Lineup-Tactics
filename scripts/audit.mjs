import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {join} from "node:path";
const r=JSON.parse(readFileSync("config/seo-routes.json")).routes,paths=new Set(r.map(x=>x.path)),kw=new Map(),rows=new Set();
assert.equal(paths.size,48);assert.equal(new Set(r.map(x=>x.title)).size,48);assert.equal(new Set(r.map(x=>x.h1)).size,48);
for(const x of r){const html=readFileSync(join("dist",x.path,"index.html"),"utf8");assert.match(html,/noindex,follow/);assert.match(html,/<h1>/);assert.ok(existsSync(join("dist",x.exampleAsset.path)));for(const y of x.internalLinks)assert.ok(paths.has(y));for(const d of x.marketDeployment){if(kw.has(d.keyword))assert.equal(kw.get(d.keyword),x.path);kw.set(d.keyword,x.path);const key=d.market+"|"+d.keyword;assert.ok(!rows.has(key));rows.add(key);assert.ok(x.moduleAnchors.includes(d.anchor));}}
assert.equal(kw.size,419);assert.equal(rows.size,493);console.log("PASS: 48 static routes, 419 unique keyword mappings, 493 country mappings, original SVG examples, noindex and valid planned links. Runtime anchors and production SEO not yet certified.");
