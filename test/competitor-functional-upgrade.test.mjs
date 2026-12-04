import test from "node:test";
import assert from "node:assert/strict";
import {newProject,formationChange,validateProject,validateRotationPlan,rotationIntervals,rotationMinutes,anonymousProject,trimPhaseReferences} from "../public/core.mjs";
import {createGifEncoder,gifEncode} from "../public/video.mjs";
test("rotation plan preserves exact events and starter snapshot in local project but not anonymous share",()=>{
 const p=newProject(5);const starter=p.players[1];const reserve={...starter,id:"reserve",name:"Reserve",number:"12",bench:true};p.players.push(reserve);
 p.rotationPlan=validateRotationPlan({duration:3600,starters:p.players.filter(x=>!x.bench).map(x=>x.id),changes:[{second:1800,off:[starter.id],on:[reserve.id]}]},p.players);
 const q=validateProject(JSON.parse(JSON.stringify(p)));assert.deepEqual(q.rotationPlan,p.rotationPlan);
 const intervals=rotationIntervals(q.rotationPlan);assert.equal(intervals.length,2);assert.ok(intervals[1].players.includes("reserve"));assert.equal(Object.values(rotationMinutes(q.rotationPlan.starters,q.rotationPlan.changes,3600)).reduce((a,b)=>a+b,0),18000);
 assert.equal(anonymousProject(q).rotationPlan,undefined);assert.throws(()=>validateRotationPlan({...p.rotationPlan,changes:[{second:100,off:[starter.id],on:["unknown"]}]},p.players));
 q.players=q.players.filter(x=>x.id!=="reserve");trimPhaseReferences(q);assert.equal(q.rotationPlan,undefined);
});
test("locked outfield players cannot consume the goalkeeper slot",()=>{
 const p=newProject(7);for(const x of p.players.slice(1,6))x.locked=true;assert.throws(()=>formationChange(p,"2-2",5));
 p.players[5].locked=false;p.players[4].locked=false;const q=formationChange(p,"2-2",5);assert.equal(q.players[0].id,p.players[0].id);assert.equal(q.players[0].role,"GK");
});
test("incremental GIF matches synchronous encoding and rejects incomplete or repeated finish",async()=>{
 const frames=[new Uint8Array(16),new Uint8Array(16).fill(255)];const e=createGifEncoder(2,2);assert.throws(()=>e.finish());for(const frame of frames)e.addFrame(frame);const out=new Uint8Array(await e.finish().arrayBuffer());assert.deepEqual(out,new Uint8Array(await gifEncode(2,2,frames).arrayBuffer()));assert.throws(()=>e.finish());assert.throws(()=>e.addFrame(frames[0]));
});

import {cropPitchSvg,croppedExportSize} from "../public/viewport.mjs";
import {pitchSvg,exportDimensions,withSourceCredit} from "../public/core.mjs";
test("export crop uses correct viewbox without altering project and supports credit",()=>{
 const p=newProject(),before=JSON.stringify(p),svg=pitchSvg(p),crop=cropPitchSvg(svg,"vertical","second");
 assert.match(crop,/viewBox="0 0 560 440"/);assert.match(crop,/viewBox="0 360 560 440" overflow="hidden"/);assert.match(withSourceCredit(crop,true),/viewBox="0 0 560 468"/);assert.equal(JSON.stringify(p),before);
 assert.deepEqual(croppedExportSize("horizontal","first",480),[377,480]);assert.deepEqual(exportDimensions("1080x1920"),[1080,1920]);assert.equal(cropPitchSvg(svg,"vertical","full"),svg);assert.throws(()=>cropPitchSvg(svg,"vertical","wrong"));
});
