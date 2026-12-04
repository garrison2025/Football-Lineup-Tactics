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

import {captureFrameScene,animatedProject,bindFramePath,frameSceneList} from "../public/core.mjs";
test("animation snapshots move balls and drawings, bind curve, and redact private notes",()=>{
 const p=newProject(5),id=p.players[1].id,ball={id:"ball",type:"ball",points:[{x:.2,y:.2}],color:"#ffffff",label:"Secret ball"},route={id:"route",type:"dribble",points:[{x:.2,y:.2},{x:.5,y:.9},{x:.8,y:.2}],color:"#ffffff",label:"Secret route"};
 p.players[1].x=.2;p.players[1].y=.2;p.marks=[ball,route];p.frames=[p.players.map(({id,x,y})=>({id,x,y}))];p.frameScenes=[captureFrameScene(p,"Secret note")];
 p.players[1].x=.8;p.players[1].y=.2;p.marks=[{...ball,points:[{x:.8,y:.2}]}];p.frames.push(p.players.map(({id,x,y})=>({id,x,y})));p.frameScenes.push(captureFrameScene(p));
 bindFramePath(p,0,id,"route");bindFramePath(p,0,"ball","route");
 const q=validateProject(JSON.parse(JSON.stringify(p))),mid=animatedProject(q,.5);assert.ok(Math.abs(mid.players[1].y-.55)<1e-8);assert.ok(Math.abs(mid.marks[0].points[0].y-.55)<1e-8);assert.equal(animatedProject(q,1).marks.length,1);assert.equal(frameSceneList(q).length,2);assert.equal(anonymousProject(q).frameScenes[0].note,"");assert.ok(!JSON.stringify(anonymousProject(q)).includes("Secret"));assert.equal(formationChange(q,"2-2-1",6).frameScenes,undefined);
});

import {layout,roleFamily,opponentFormation,swapStarters,presets} from "../public/core.mjs";
test("custom formations and independent opponent lineup preserve home identities",()=>{
 for(const [count,options] of Object.entries(presets))for(const preset of options)assert.equal(layout(preset,+count).length,+count);
 const p=newProject(),home=p.players.map(x=>x.id),q=opponentFormation(p,"2-3-1",7);
 assert.equal(q.players.filter(x=>x.side==="away"&&!x.bench).length,7);assert.deepEqual(q.players.filter(x=>x.side==="home").map(x=>x.id),home);
 const next=opponentFormation(q,"3-1-2",7);assert.deepEqual(new Set(next.players.map(x=>x.id)),new Set(q.players.map(x=>x.id)));
 const a=next.players[1],b=next.players[2],ax=a.x,ay=a.y,bx=b.x,by=b.y;swapStarters(next,a.id,b.id);assert.deepEqual([a.x,a.y,b.x,b.y],[bx,by,ax,ay]);validateProject(next);assert.equal(roleFamily(layout("4-3-3",11)[1].role),"DF");assert.ok(layout("4-3-3",11).some(x=>x.role==="LW"));
});

import {boardLayerOrder,moveLayerSelection} from "../public/core.mjs";
import {encodeGifFrames} from "../public/video.mjs";
test("unified layers reorder drawings and players in SVG and persist",()=>{const p=newProject(5),id=p.players[0].id;p.marks=[{id:"ball",type:"ball",points:[{x:.2,y:.4}],color:"#ffffff",label:""}];assert.equal(boardLayerOrder(p)[0],"ball");moveLayerSelection(p,["ball"],1);assert.equal(boardLayerOrder(p)[0],id);const q=validateProject(p),svg=pitchSvg(q,{interactive:true});assert.ok(svg.indexOf('data-player="'+id+'"')<svg.indexOf('data-mark="ball"'));assert.ok(anonymousProject(q).layerOrder.every(x=>x!=="ball"&&x!==id));});
test("incremental GIF fallback honours cancellation",async()=>{const controller=new AbortController();const result=await encodeGifFrames(2,2,2,17,async()=>new Uint8ClampedArray(16),controller.signal);assert.equal((await result.arrayBuffer()).byteLength>0,true);await assert.rejects(()=>encodeGifFrames(2,2,2,17,async()=>{controller.abort();return new Uint8ClampedArray(16);},controller.signal),/cancelled/);});

import {trainingTemplates,graphicTemplates,drillBoard,graphicSvg} from "../public/templates.mjs";
import {drillGuide} from "../public/drill-guides.mjs";
test("36 separate training diagrams have suggested participants and editable equipment",()=>{for(const x of trainingTemplates){const p=drillBoard(x,drillGuide(x.id).minPlayers);assert.equal(p.players.length,drillGuide(x.id).minPlayers);assert.ok(p.marks.some(m=>m.type==="cone"));validateProject(p);}});
test("30 posters render all 4 sizes with custom theme and persist private graphic fields",()=>{const p=newProject();p.graphic={template:"graphic-0-0",ratio:"9:16",theme:"custom",bg1:"#102030",bg2:"#405060",accent:"#abcdef",opponent:"Private opponent",score:"2-1",subtitle:"",detail:""};const q=validateProject(p);assert.deepEqual(q.graphic,p.graphic);assert.equal(anonymousProject(q).graphic,undefined);for(const x of graphicTemplates)for(const ratio of ["1:1","4:5","16:9","9:16"]){const svg=graphicSvg(q,x,{ratio,themeMode:"custom",bg1:"#102030",bg2:"#405060",customAccent:"#abcdef"});assert.match(svg,/stop-color="#102030"/);if(ratio==="9:16")assert.match(svg,/width="1080" height="1920"/);}});

import {balancedRotation,rotationTimelineSvg,comparisonOverlaySvg,captureComparison} from "../public/core.mjs";
import {teamFromProject,applyTeam} from "../public/teams.mjs";
test("player appearance, metadata and reference grid round-trip without sharing notes",()=>{const p=newProject(5);p.appearance={mode:"circle",scale:.8,label:"role",fontSize:14};p.pitchGrid="both";p.players[1].meta={secondary:"CM",foot:"left",availability:"available",notes:"private note"};const q=validateProject(p);assert.equal(q.players[1].meta.foot,"left");assert.equal(q.appearance.mode,"circle");assert.match(pitchSvg(q),/scale\(0.8\)/);assert.ok(!JSON.stringify(anonymousProject(q)).includes("private note"));assert.ok(applyTeam(p,teamFromProject(p)).players.some(x=>x.meta?.notes==="private note"));assert.match(comparisonOverlaySvg(...Object.values(captureComparison(p,"1-2-1"))),/Target formation positions/);});
test("rolling rotation suggestions conserve total player time and exclude injured substitutes",()=>{const p=newProject(5);for(let i=0;i<3;i++)p.players.push({...p.players[1],id:"sub"+i,number:String(20+i),bench:true,meta:{availability:i===2?"injured":"available"}});p.rotationPlan=balancedRotation(p.players,3600,6);const totals=rotationMinutes(p.rotationPlan.starters,p.rotationPlan.changes,3600);assert.equal(Object.values(totals).reduce((a,b)=>a+b,0),18000);assert.equal(totals.sub2,undefined);assert.match(rotationTimelineSvg(p),/Player rotation timeline/);});

import {markTypes,substitutePlayer} from "../public/core.mjs";
test("advanced drawing types render, persist and survive frame capture",()=>{const p=newProject(5);for(const type of ["freehand","polygon","circle","pole","mannequin","mini-goal"])p.marks.push({id:type,type,points:[{x:.2,y:.2},{x:.4,y:.6},{x:.3,y:.7}].slice(0,type==="polygon"||type==="freehand"?3:type==="circle"?2:1),color:"#ffd365",label:"",style:{width:5,opacity:.6,line:"dashed"}});p.frames=[p.players.map(({id,x,y})=>({id,x,y}))];p.frameScenes=[captureFrameScene(p)];const q=validateProject(p);assert.equal(q.frameScenes[0].marks.length,6);assert.match(pitchSvg(q),/stroke-width="5"/);assert.equal(q.marks[0].style.opacity,.6);});
test("away substitutions conserve both teams' active counts",()=>{const p=opponentFormation(newProject(5),"2-2",5),a=p.players.find(x=>x.side==="away"),b={...a,id:"away-sub",number:"12",bench:true};p.players.push(b);substitutePlayer(p,a.id,b.id);assert.equal(a.bench,true);assert.equal(b.bench,false);assert.equal(p.players.filter(x=>x.side==="away"&&!x.bench).length,5);validateProject(p);});

import {compactShare,decodeSharedFragment} from "../public/core.mjs";
test("compressed shares are bounded, anonymous and preserve tactical data",async()=>{const p=newProject();p.title="private title";p.players[0].name="private player";for(let i=0;i<15;i++)p.frames.push(p.players.map(({id,x,y})=>({id,x,y})));const result=await compactShare(p);assert.ok(result.fragment?.startsWith("#share2="));const q=await decodeSharedFragment(result.fragment);assert.equal(q.frames.length,15);assert.ok(!JSON.stringify(q).includes("private"));await assert.rejects(()=>decodeSharedFragment("#share2=invalid"),/./);await assert.rejects(()=>decodeSharedFragment("#share2="+"a".repeat(8192)),/too large/);assert.equal((await compactShare(p,64)).fragment,null);});

import {validateLocalPhoto} from "../public/core.mjs";
test("bounded local photos, anonymous sharing and custom poster layout",()=>{const p=newProject(5);p.style="indoor";p.appearance={mode:"photo",scale:1,label:"name",fontSize:13};assert.throws(()=>validateLocalPhoto("https://example.com/photo.png"));assert.throws(()=>validateLocalPhoto("data:image/svg+xml;base64,AAAA"));assert.match(pitchSvg(p),/Q/);const svg=graphicSvg(p,graphicTemplates[0],{layout:{header:"center",headerY:15,footerY:0}});assert.match(svg,/text-anchor="middle"/);});

import {futsalPlanningChecks} from "../public/core.mjs";
test("poster layers persist, export transform and hide without changing source template",()=>{const p=newProject();p.graphic={template:"graphic-0-0",ratio:"1:1",layers:{body:{x:5,y:-2,scale:.8,hidden:false},footer:{x:0,y:0,scale:1,hidden:true}}};const q=validateProject(p),svg=graphicSvg(q,graphicTemplates[0],{layers:q.graphic.layers,subtitle:"hidden footer"});assert.match(svg,/data-poster-layer="body"/);assert.match(svg,/scale\(0.8\)/);assert.ok(!svg.includes("hidden footer"));assert.throws(()=>validateProject({...p,graphic:{...p.graphic,layers:{body:{x:99,y:0,scale:1,hidden:false}}}}));});
test("futsal checks identify invalid lineup and goalkeeper coverage without blocking custom coaching boards",()=>{const p=newProject(5);assert.deepEqual(futsalPlanningChecks(p),[]);p.players[0].role="ST";assert.ok(futsalPlanningChecks(p).includes("home-keeper"));assert.ok(futsalPlanningChecks(newProject(7)).includes("home-count"));});

import {removePlayer,clearUnlockedMarks} from "../public/core.mjs";
test("deleting a reserve preserves frames and locked objects",()=>{const p=newProject(5),r={...p.players[1],id:"reserve",bench:true};p.players.push(r);p.frames=[p.players.map(({id,x,y})=>({id,x,y})),p.players.map(({id,x,y})=>({id,x,y}))];p.frameScenes=[captureFrameScene(p),captureFrameScene(p)];p.frameSeconds=[1,1];r.locked=true;assert.throws(()=>removePlayer(p,r.id));r.locked=false;removePlayer(p,r.id);assert.equal(p.frames.length,2);assert.equal(p.frameScenes[0].players.length,5);validateProject(p);p.marks=[{id:"a",type:"ball",points:[{x:.5,y:.5}],color:"#ffffff",label:"",locked:true},{id:"b",type:"ball",points:[{x:.5,y:.5}],color:"#ffffff",label:""}];clearUnlockedMarks(p);assert.deepEqual(p.marks.map(x=>x.id),["a"]);});
test("animation captures substitutions and hidden states without leaking identities",()=>{const p=newProject(5),a=p.players[1],r={...a,id:"reserve",bench:true};p.players.push(r);p.frames=[p.players.map(({id,x,y})=>({id,x,y}))];p.frameScenes=[captureFrameScene(p)];substitutePlayer(p,a.id,r.id);p.players[2].hidden=true;p.frames.push(p.players.map(({id,x,y})=>({id,x,y})));p.frameScenes.push(captureFrameScene(p));const q=validateProject(p);assert.equal(animatedProject(q,0).players.find(x=>x.id===r.id).bench,true);assert.equal(animatedProject(q,1).players.find(x=>x.id===r.id).bench,false);assert.equal(animatedProject(q,1).players[2].hidden,true);assert.doesNotThrow(()=>anonymousProject(q));});
