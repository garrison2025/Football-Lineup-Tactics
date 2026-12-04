export const presets={2:["1"],3:["1-1","2"],4:["2-1","1-2","1-1-1"],5:["2-2","1-2-1","3-1","1-3","2-1-1","1-1-2"],6:["2-2-1","2-1-2","3-2","3-1-1","1-3-1","2-3"],7:["2-3-1","3-2-1","2-2-2","3-1-2","2-1-3","1-3-2","3-3","4-1-1"],8:["3-3-1","2-3-2","3-2-2","4-2-1","2-4-1","3-1-3","2-2-3","4-1-2"],9:["3-3-2","3-2-3","4-3-1","4-2-2","3-4-1","2-4-2","4-1-3","2-3-3","3-1-3-1","3-2-2-1"],10:["4-3-2","3-3-3","4-2-3"],11:["4-3-3","4-4-2","4-2-3-1","4-4-2-diamond","3-4-3","3-5-2","5-3-2","4-2-4","4-1-3-2","4-1-2-3","4-1-4-1","4-4-1-1","4-2-1-3","4-3-2-1","4-3-1-2","4-2-2-2","4-5-1","3-2-3-2","3-2-4-1","3-1-4-2","1-5-4"]};
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function rowsFor(preset,count){
 const input=preset==="4-4-2-diamond"?"4-1-2-1-2":preset;
 if(!/^[1-9](?:-[1-9]){0,5}$/.test(input))throw Error("Invalid formation");
 const rows=input.split("-").map(Number);
 if(rows.reduce((s,n)=>s+n,0)!==count-1)throw Error("Formation must have "+(count-1)+" outfield players plus goalkeeper");
 return rows;
}
export function roleFamily(value){const r=String(value).toUpperCase();if(/^(GK|POR|GOL)$/.test(r))return "GK";if(/^(DF|CB|LB|RB|LWB|RWB|SW)$/.test(r))return "DF";if(/^(MF|DM|CM|AM|LM|RM|CDM|CAM)$/.test(r))return "MF";if(/^(FW|ST|CF|LW|RW|SS)$/.test(r))return "FW";return "";}
export function layout(preset,count){
 const rows=rowsFor(preset,count),out=[{x:.92,y:.5,role:"GK"}];
 rows.forEach((n,i)=>Array.from({length:n},(_,j)=>{
 const last=i===rows.length-1,first=i===0;let role;
 if(rows.length===1)role=n===1?"ST":"CM";
 else if(first)role=n>=4&&j===0?"LB":n>=4&&j===n-1?"RB":"CB";
 else if(last)role=n>=3&&j===0?"LW":n>=3&&j===n-1?"RW":"ST";
 else if(preset==="4-4-2-diamond"&&i===1)role="CDM";
 else if(preset==="4-4-2-diamond"&&i===3)role="CAM";
 else if(rows.length>=4&&i===1&&n<=2)role="CDM";
 else if(rows.length>=4&&i===rows.length-2&&n===1)role="CAM";
 else if(n>=4&&j===0)role="LM";else if(n>=4&&j===n-1)role="RM";else role="CM";
 out.push({x:rows.length===1?.48:.72-i*.58/Math.max(1,rows.length-1),y:(j+1)/(n+1),role});}));
 return out;
}
export function newProject(count=11,preset=presets[count][0],id=crypto.randomUUID()){
 return {schemaVersion:3,id,title:"My starting XI",count,preset,style:"grass",orientation:"vertical",direction:1,home:"#e8f4ef",away:"#f59e0b",gk:"#f4d35e",kit:"solid",players:layout(preset,count).map((p,i)=>({...p,id:crypto.randomUUID(),name:p.role,number:String(i+1),side:"home",bench:false,captain:false,locked:false,hidden:false})),marks:[],frames:[],events:[],revision:0};
}
const isColor=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
const string=(v,max)=>typeof v==="string"&&v.length<=max;
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;
export const phaseKeys=["possession","defending","pressing","retreat"];
export function capturePhase(p){return {positions:p.players.filter(x=>!x.bench).map(({id,x,y})=>({id,x,y})),marks:structuredClone(p.marks)};}
export function usePhase(p,key){const phase=p.phases?.[key];if(!phase)throw Error("No saved tactical state");const q=structuredClone(p),positions=new Map(phase.positions.map(x=>[x.id,x]));for(const x of q.players){const pos=positions.get(x.id);if(pos&&!x.locked&&!x.bench){x.x=pos.x;x.y=pos.y;}}q.marks=structuredClone(phase.marks);return q;}
export function trimPhaseReferences(p){const ids=new Set(p.players.map(x=>x.id));if(p.rotationPlan&&[...p.rotationPlan.starters,...p.rotationPlan.changes.flatMap(x=>[...x.off,...x.on])].some(id=>!ids.has(id))){delete p.rotationPlan;if(p.report)p.report.planned={};}for(const phase of Object.values(p.phases||{}))phase.positions=phase.positions.filter(x=>ids.has(x.id));if(p.report){for(const k of ["actual","planned","rating"])if(p.report[k])for(const id of Object.keys(p.report[k]))if(!ids.has(id))delete p.report[k][id];}}
export function matchReportRows(p,labels){const r=p.report||{},rows=[];for(const [k,label] of [["opponent",labels.opponent],["score",labels.score],["notes",labels.notes],["custom",labels.custom]])if(r[k])rows.push([label,r[k],"",""]);for(const x of p.players.filter(x=>x.side==="home"))rows.push([x.number+" "+x.name,x.role,Object.hasOwn(r.actual||{},x.id)?String(r.actual[x.id]):"",Object.hasOwn(r.planned||{},x.id)?String(r.planned[x.id]):"",Object.hasOwn(r.rating||{},x.id)?String(r.rating[x.id]):""]);for(const e of p.events){const x=p.players.find(v=>v.id===e.player);rows.push([labels.event,(x?.name||"")+" · "+e.type+" · "+e.minute+"'","",""]);}return rows;}
export function reportMinutes(raw,players,max=180){const ids=new Set(players.map(x=>x.id)),result=Object.create(null);if(raw===undefined)return result;if(!raw||Array.isArray(raw)||typeof raw!=="object")throw Error("Invalid report minutes");for(const [id,v] of Object.entries(raw)){if(!ids.has(id)||typeof v!=="number"||!Number.isFinite(v)||v<0||v>max)throw Error("Invalid report minutes");result[id]=v;}return result;}

// Optional scene snapshots keep old schema-3 position-only projects readable.
export function captureFrameScene(p,note=""){return {marks:structuredClone(p.marks),note,paths:[],players:p.players.map(({id,bench,hidden})=>({id,bench,hidden}))};}
export function removePlayer(p,id){const x=p.players.find(v=>v.id===id);if(!x||x.locked||(!x.bench&&x.side==="home"))throw Error("Unlock the player or swap a home starter first");p.players=p.players.filter(v=>v.id!==id);p.events=p.events.filter(v=>v.player!==id);p.frames=p.frames.map(f=>f.filter(v=>v.id!==id));if(p.frameScenes)p.frameScenes=p.frameScenes.map(scene=>scene?{...scene,paths:scene.paths.filter(v=>v.id!==id),...(scene.players?{players:scene.players.filter(v=>v.id!==id)}:{})}:null);trimPhaseReferences(p);if(p.layerOrder)p.layerOrder=p.layerOrder.filter(v=>v!==id);return p;}
export function clearUnlockedMarks(p){p.marks=p.marks.filter(m=>m.locked);return p;}
export const markTypes=["run","pass","dribble","zone","text","ball","cone","freehand","polygon","circle","pole","mannequin","mini-goal"];
const pointLimit=type=>["freehand","polygon"].includes(type)?80:type==="dribble"?3:2;
const minPoints=type=>type==="polygon"?3:["freehand","circle"].includes(type)?2:1;
export function validateMarkStyle(raw){if(raw===undefined)return undefined;if(!raw||typeof raw!=="object"||!Number.isFinite(raw.width)||raw.width<1||raw.width>12||!Number.isFinite(raw.opacity)||raw.opacity<.1||raw.opacity>1||!["auto","solid","dashed","none"].includes(raw.line))throw Error("Invalid drawing style");return {width:raw.width,opacity:raw.opacity,line:raw.line};}
function safeSceneMark(m,playerIds,seen){
 if(!m||!string(m.id,80)||playerIds.has(m.id)||seen.has(m.id)||!markTypes.includes(m.type)||!Array.isArray(m.points)||m.points.length<minPoints(m.type)||m.points.length>pointLimit(m.type)||!m.points.every(point)||!isColor(m.color)||!string(m.label,120)||m.group!==undefined&&!string(m.group,80)||["hidden","locked"].some(k=>m[k]!==undefined&&typeof m[k]!=="boolean"))throw Error("Invalid animated drawing");
 seen.add(m.id);return {id:m.id,type:m.type,points:m.points.map(({x,y})=>({x,y})),color:m.color,label:m.label,...(m.style?{style:validateMarkStyle(m.style)}:{}),...(m.group?{group:m.group}:{}),...(m.hidden?{hidden:true}:{}),...(m.locked?{locked:true}:{})};
}
export function validateFrameScenes(raw,frames,playerIds){
 if(raw===undefined)return undefined;
 if(!Array.isArray(raw)||raw.length!==frames.length)throw Error("Invalid animation scene count");
 return raw.map((scene,i)=>{if(scene===null)return null;if(!scene||!Array.isArray(scene.marks)||scene.marks.length>300||!string(scene.note??"",240)||!Array.isArray(scene.paths)||scene.paths.length>80)throw Error("Invalid animation scene");
 const seen=new Set(),marks=scene.marks.map(m=>safeSceneMark(m,playerIds,seen)),targets=new Set();
 const paths=scene.paths.map(path=>{if(!path||!string(path.id,80)||targets.has(path.id)||(!playerIds.has(path.id)&&!marks.some(m=>m.id===path.id&&m.type==="ball"))||!point(path.control))throw Error("Invalid animation path");targets.add(path.id);return {id:path.id,control:{x:path.control.x,y:path.control.y}};});
 const states=scene.players;if(states!==undefined&&(!Array.isArray(states)||states.length>80||new Set(states.map(x=>x?.id)).size!==states.length||states.some(x=>!x||!playerIds.has(x.id)||typeof x.bench!=="boolean"||typeof x.hidden!=="boolean")))throw Error("Invalid animation player state");return {marks,note:scene.note??"",paths,...(states?{players:states.map(({id,bench,hidden})=>({id,bench,hidden}))}:{})};});
}
export function frameSceneList(p){return p.frames.map((_,i)=>p.frameScenes?.[i]??null);}
export function animatedProject(source,at){
 const q={...source,players:source.players.map(x=>({...x})),marks:source.marks.map(m=>({...m,points:m.points.map(x=>({...x}))}))};if(!source.frames.length)return q;
 const i=clamp(at,0,source.frames.length-1),aIndex=Math.floor(i),bIndex=Math.ceil(i),f=i-aIndex,a=new Map(source.frames[aIndex].map(x=>[x.id,x])),b=new Map(source.frames[bIndex].map(x=>[x.id,x])),sa=source.frameScenes?.[aIndex],sb=source.frameScenes?.[bIndex],paths=new Map((sa?.paths||[]).map(x=>[x.id,x.control]));
 const interpolate=(u,v,id)=>{const control=paths.get(id);return control?{x:(1-f)**2*u.x+2*(1-f)*f*control.x+f*f*v.x,y:(1-f)**2*u.y+2*(1-f)*f*control.y+f*f*v.y}:{x:u.x+(v.x-u.x)*f,y:u.y+(v.y-u.y)*f};};
 const states=new Map((sa?.players||[]).map(x=>[x.id,x]));for(const x of q.players){const u=a.get(x.id),v=b.get(x.id);if(u&&v)Object.assign(x,interpolate(u,v,x.id));const state=states.get(x.id);if(state)Object.assign(x,{bench:state.bench,hidden:state.hidden});}
 const from=sa?.marks??source.marks,to=sb?.marks??source.marks,byId=new Map(to.map(m=>[m.id,m]));
 q.marks=from.map(m=>{const next=byId.get(m.id);if(!next||next.type!==m.type||next.points.length!==m.points.length)return structuredClone(m);return {...structuredClone(m),points:m.points.map((u,j)=>interpolate(u,next.points[j],m.type==="ball"?m.id:""))};});
 return q;
}
export function bindFramePath(p,index,targetId,routeId){
 if(!Number.isInteger(index)||index<0||index>=p.frames.length-1)throw Error("Choose a frame with a following frame");
 const scenes=frameSceneList(p),scene=scenes[index]??captureFrameScene(p),next=scenes[index+1]??captureFrameScene(p),route=scene.marks.find(m=>m.id===routeId&&["run","pass","dribble"].includes(m.type)&&m.points.length>=2);
 if(!route)throw Error("Choose a captured route");
 const from=p.frames[index].find(x=>x.id===targetId)||scene.marks.find(m=>m.id===targetId&&m.type==="ball")?.points[0],to=p.frames[index+1].find(x=>x.id===targetId)||next.marks.find(m=>m.id===targetId&&m.type==="ball")?.points[0];
 if(!from||!to)throw Error("Capture the moving object in both frames");
 const control=route.points.length===3?route.points[1]:{x:(route.points[0].x+route.points.at(-1).x)/2,y:(route.points[0].y+route.points.at(-1).y)/2};
 scenes[index]={...scene,paths:[...scene.paths.filter(x=>x.id!==targetId),{id:targetId,control}]};p.frameScenes=scenes;return p;
}
export function frameTimings(p){return p.frames.map((_,i)=>p.frameSeconds?.[i]??1);}
export function animationDuration(p){return frameTimings(p).slice(0,-1).reduce((a,b)=>a+b,0);}
export function timeAtFrame(p,index){const times=frameTimings(p),i=Math.max(0,Math.min(index,Math.max(0,times.length-1))),whole=Math.floor(i);return times.slice(0,whole).reduce((a,b)=>a+b,0)+(i-whole)*(times[whole]||1);}
export function frameAtTime(p,seconds){const times=frameTimings(p);let remaining=Math.max(0,seconds);for(let i=0;i<times.length-1;i++){if(remaining<times[i])return i+remaining/times[i];remaining-=times[i];}return Math.max(0,times.length-1);}
export function validateKitDesign(raw){if(raw===undefined)return undefined;if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid kit design");const d={accent:raw.accent??"#102d25",gradient:raw.gradient??false,collar:raw.collar??"round",sleeves:raw.sleeves??false,font:raw.font??"sport"};if(!isColor(d.accent)||typeof d.gradient!=="boolean"||typeof d.sleeves!=="boolean"||!["round","v","none"].includes(d.collar)||!["sport","mono","classic"].includes(d.font))throw Error("Invalid kit style");if(raw.crest!==undefined){if(typeof raw.crest!=="string"||raw.crest.length>174800||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(raw.crest))throw Error("Invalid crest");const data=atob(raw.crest.slice(22)),bytes=Uint8Array.from(data,c=>c.charCodeAt(0));if(bytes.length<33||bytes.length>131072||bytes.slice(0,8).join(",")!=="137,80,78,71,13,10,26,10"||String.fromCharCode(...bytes.slice(12,16))!=="IHDR")throw Error("Invalid PNG crest");const v=new DataView(bytes.buffer),w=v.getUint32(16),h=v.getUint32(20);if(!w||!h||w>256||h>256)throw Error("Crest dimensions exceed 256 px");d.crest=raw.crest;}return d;}

export function boardLayerOrder(p){
 const objects=[...p.marks,...p.players.filter(x=>!x.bench)],ids=new Set(objects.map(x=>x.id)),ordered=(p.layerOrder||[]).filter(id=>ids.has(id));return [...new Set([...ordered,...objects.map(x=>x.id)])];
}
export function moveLayerSelection(p,ids,direction){
 const selected=new Set(ids),objects=new Map([...p.players,...p.marks].map(x=>[x.id,x])),order=boardLayerOrder(p),movable=id=>selected.has(id)&&!objects.get(id)?.locked;
 if(direction===1){for(let i=order.length-2;i>=0;i--)if(movable(order[i])&&!selected.has(order[i+1]))[order[i],order[i+1]]=[order[i+1],order[i]];}
 else if(direction===-1){for(let i=1;i<order.length;i++)if(movable(order[i])&&!selected.has(order[i-1]))[order[i],order[i-1]]=[order[i-1],order[i]];}else throw Error("Invalid layer direction");
 p.layerOrder=order;return p;
}
export function validateLocalPhoto(raw){if(raw===undefined)return undefined;if(typeof raw!=="string"||raw.length>24576||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(raw))throw Error("Invalid local photo");const bytes=Uint8Array.from(atob(raw.slice(22)),x=>x.charCodeAt(0));if(bytes.length<33||bytes.slice(0,8).join(",")!=="137,80,78,71,13,10,26,10"||String.fromCharCode(...bytes.slice(12,16))!=="IHDR")throw Error("Invalid local PNG");const v=new DataView(bytes.buffer),w=v.getUint32(16),h=v.getUint32(20);if(!w||!h||w>128||h>128)throw Error("Local photo dimensions exceed 128 pixels");return raw;}
export function validatePlayerMeta(raw){if(raw===undefined)return undefined;if(!raw||typeof raw!=="object"||!string(raw.secondary??"",16)||!string(raw.notes??"",240)||!["unknown","left","right","both"].includes(raw.foot??"unknown")||!["available","unavailable","injured","uncertain"].includes(raw.availability??"available"))throw Error("Invalid player details");return {secondary:raw.secondary??"",foot:raw.foot??"unknown",availability:raw.availability??"available",notes:raw.notes??""};}
export function validateAppearance(raw){if(raw===undefined)return undefined;if(!raw||typeof raw!=="object"||!["shirt","circle","number","token","photo"].includes(raw.mode)||!Number.isFinite(raw.scale)||raw.scale<.65||raw.scale>1.35||!["name","role","none"].includes(raw.label)||!Number.isFinite(raw.fontSize)||raw.fontSize<10||raw.fontSize>18)throw Error("Invalid player appearance");return {mode:raw.mode,scale:raw.scale,label:raw.label,fontSize:raw.fontSize};}
export function validatePosterLayers(raw){if(raw===undefined)return undefined;if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid poster layers");const out={};for(const key of ["header","body","footer"]){const x=raw[key];if(x===undefined)continue;if(!x||!Number.isFinite(x.x)||Math.abs(x.x)>20||!Number.isFinite(x.y)||Math.abs(x.y)>20||!Number.isFinite(x.scale)||x.scale<.5||x.scale>1.25||typeof x.hidden!=="boolean")throw Error("Invalid poster layer");out[key]={x:x.x,y:x.y,scale:x.scale,hidden:x.hidden};}return out;}
export function validateGraphic(raw){
 if(raw===undefined)return undefined;
 if(!raw||typeof raw!=="object"||!/^graphic-[0-5]-[0-4]$/.test(raw.template)||!["1:1","4:5","16:9","9:16"].includes(raw.ratio)||!["original","team","custom"].includes(raw.theme??"original"))throw Error("Invalid matchday graphic");
 const result={template:raw.template,ratio:raw.ratio,theme:raw.theme??"original"};if(raw.layers!==undefined)result.layers=validatePosterLayers(raw.layers);if(raw.layout!==undefined){const l=raw.layout;if(!l||!["left","center","right"].includes(l.header)||!Number.isFinite(l.headerY)||l.headerY< -20||l.headerY>35||!Number.isFinite(l.footerY)||l.footerY< -35||l.footerY>20)throw Error("Invalid poster layout");result.layout={header:l.header,headerY:l.headerY,footerY:l.footerY};}for(const [k,n] of [["opponent",52],["score",24],["subtitle",52],["detail",52]]){if(!string(raw[k]??"",n))throw Error("Invalid graphic text");result[k]=raw[k]??"";}
 if(result.theme==="custom"){if(![raw.bg1,raw.bg2,raw.accent].every(isColor))throw Error("Invalid graphic colors");Object.assign(result,{bg1:raw.bg1,bg2:raw.bg2,accent:raw.accent});}return result;
}
export function validateProject(p){
 if(!p||p.schemaVersion!==3||!string(p.id,80)||!string(p.title,120)||!Object.hasOwn(presets,p.count)||!Number.isSafeInteger(p.revision)||p.revision<0)throw Error("Invalid project");
 rowsFor(p.preset,p.count);
 if(!["grass","indoor","plain"].includes(p.style)||!["vertical","horizontal"].includes(p.orientation)||![1,-1].includes(p.direction)||![p.home,p.away,p.gk].every(isColor)||!["solid","stripe","split"].includes(p.kit))throw Error("Invalid appearance");
 if(!Array.isArray(p.players)||p.players.length>80||!Array.isArray(p.marks)||p.marks.length>300||!Array.isArray(p.frames)||p.frames.length>60||!Array.isArray(p.events)||p.events.length>500)throw Error("Project exceeds limits");
 const ids=new Set(),playerIds=new Set();
 for(const x of p.players){if(!point(x)||!string(x.id,80)||ids.has(x.id)||!string(x.name,60)||!string(x.number,8)||!string(x.role,16)||!["home","away"].includes(x.side)||!["bench","captain","locked","hidden"].every(k=>typeof x[k]==="boolean"))throw Error("Invalid player");if(x.group!==undefined&&!string(x.group,80))throw Error("Invalid group");ids.add(x.id);playerIds.add(x.id);}
 for(const m of p.marks){if(!string(m.id,80)||ids.has(m.id)||!markTypes.includes(m.type)||!Array.isArray(m.points)||m.points.length<minPoints(m.type)||m.points.length>pointLimit(m.type)||!m.points.every(point)||!isColor(m.color)||!string(m.label,120))throw Error("Invalid annotation");if(m.group!==undefined&&!string(m.group,80))throw Error("Invalid group");if(["hidden","locked"].some(k=>m[k]!==undefined&&typeof m[k]!=="boolean"))throw Error("Invalid mark flags");validateMarkStyle(m.style);ids.add(m.id);}
 for(const f of p.frames){if(!Array.isArray(f)||f.length>80||new Set(f.map(x=>x?.id)).size!==f.length||!f.every(x=>point(x)&&playerIds.has(x.id)))throw Error("Invalid frame");}
 for(const e of p.events){if(!playerIds.has(e.player)||!string(e.type,32)||!string(e.minute,12))throw Error("Invalid event");}
 if(p.players.filter(x=>x.side==="home"&&!x.bench).length!==p.count)throw Error("Invalid starting player count");
 if(p.boardLabels!==undefined&&(!p.boardLabels||!string(p.boardLabels.score,40)||!string(p.boardLabels.legend,100)))throw Error("Invalid board labels");
 const kitDesign=validateKitDesign(p.kitDesign);if(p.frameSeconds!==undefined&&(!Array.isArray(p.frameSeconds)||p.frameSeconds.length!==p.frames.length||p.frameSeconds.some(x=>!Number.isFinite(x)||x<.25||x>5)))throw Error("Invalid frame duration");
 if(p.layerOrder!==undefined&&(!Array.isArray(p.layerOrder)||p.layerOrder.length>380||new Set(p.layerOrder).size!==p.layerOrder.length||p.layerOrder.some(id=>!string(id,80))))throw Error("Invalid layer order");const layerOrder=p.layerOrder?boardLayerOrder(p):undefined;
 if(p.pitchGrid!==undefined&&!["none","thirds","lanes","both"].includes(p.pitchGrid))throw Error("Invalid pitch grid");const appearance=validateAppearance(p.appearance),graphic=validateGraphic(p.graphic),comparison=validateComparison(p.comparison),rotationPlan=validateRotationPlan(p.rotationPlan,p.players),frameScenes=validateFrameScenes(p.frameScenes,p.frames,playerIds);
 const phases=Object.create(null);if(p.phases!==undefined){if(!p.phases||Array.isArray(p.phases)||typeof p.phases!=="object")throw Error("Invalid tactical states");for(const [key,value] of Object.entries(p.phases)){if(!phaseKeys.includes(key)||!value||!Array.isArray(value.positions)||value.positions.length>80||!Array.isArray(value.marks)||value.marks.length>300)throw Error("Invalid tactical state");const seen=new Set();for(const pos of value.positions){if(!point(pos)||!playerIds.has(pos.id)||seen.has(pos.id))throw Error("Invalid tactical state position");seen.add(pos.id);}const validated=validateProject({...p,phases:undefined,report:undefined,marks:value.marks,frames:[],frameScenes:undefined,frameSeconds:undefined,events:[],comparison:undefined});phases[key]={positions:value.positions.map(({id,x,y})=>({id,x,y})),marks:validated.marks};}}
 let report;if(p.report!==undefined){const r=p.report;if(!r||typeof r!=="object"||Array.isArray(r)||!string(r.opponent??"",120)||!string(r.score??"",40)||!string(r.notes??"",1000)||!string(r.custom??"",250))throw Error("Invalid match report");report={opponent:r.opponent??"",score:r.score??"",notes:r.notes??"",custom:r.custom??"",actual:reportMinutes(r.actual,p.players),planned:reportMinutes(r.planned,p.players),...(r.rating!==undefined?{rating:reportMinutes(r.rating,p.players,10)}:{})};}
 return {schemaVersion:3,id:p.id,title:p.title,count:p.count,preset:p.preset,style:p.style,orientation:p.orientation,direction:p.direction,home:p.home,away:p.away,gk:p.gk,kit:p.kit,...(p.boardLabels?{boardLabels:{score:p.boardLabels.score,legend:p.boardLabels.legend}}:{}),...(kitDesign?{kitDesign}:{}),...(p.frameSeconds?{frameSeconds:[...p.frameSeconds]}:{}),...(frameScenes?{frameScenes}:{}),...(layerOrder?{layerOrder}:{}),...(graphic?{graphic}:{}),...(appearance?{appearance}:{}),...(p.pitchGrid?{pitchGrid:p.pitchGrid}:{}),...(Object.keys(phases).length?{phases}:{}),...(report?{report}:{}),...(comparison?{comparison}:{}),...(rotationPlan?{rotationPlan}:{}),players:p.players.map(({id,name,number,role,x,y,side,bench,captain,locked,hidden,group,meta,photo})=>({id,name,number,role,x,y,side,bench,captain,locked,hidden,...(group?{group}:{}),...(meta?{meta:validatePlayerMeta(meta)}:{}),...(photo?{photo:validateLocalPhoto(photo)}:{})})),marks:p.marks.map(({id,type,points,color,label,group,hidden,locked,style})=>({id,type,points:points.map(({x,y})=>({x,y})),color,label,...(style?{style:validateMarkStyle(style)}:{}),...(group?{group}:{}),...(hidden?{hidden:true}:{}),...(locked?{locked:true}:{})})),frames:p.frames.map(f=>f.map(({id,x,y})=>({id,x,y}))),events:p.events.map(({player,type,minute})=>({player,type,minute})),revision:p.revision};
}
export function parseProject(text){if(text.length>500000)throw Error("File too large");return validateProject(JSON.parse(text));}
// Preserve identity and locked coordinates; retain starters before recruiting reserves.
export function formationChange(p,preset,count=p.count){
 const slots=layout(preset,count),home=p.players.filter(x=>x.side==="home"&&!x.bench),bench=p.players.filter(x=>x.side==="home"&&x.bench),away=p.players.filter(x=>x.side==="away"),locked=home.filter(x=>x.locked);
 if(locked.length>count)throw Error("Unlock excess starters before reducing the lineup");
 const used=new Set(),assigned=Array(count).fill(null),role=x=>roleFamily(x.role);
 const cost=(p,s)=>(p.role===s.role?0:role(p)===roleFamily(s.role)?2:role(p)==="GK"||s.role==="GK"?100:10)+Math.hypot(p.x-s.x,p.y-s.y);
 const assign=(i,p)=>{const s=slots[i];used.add(p.id);assigned[i]={...p,bench:false,x:p.locked?p.x:s.x,y:p.locked?p.y:s.y,role:p.locked?p.role:s.role==="GK"||role(p)==="GK"||role(p)||p.role==="SUB"?s.role:p.role};};
 const nearest=(players,indices)=>{let best=null;for(const i of indices)for(const x of players){const c=cost(x,slots[i]);if(!best||c<best.c-1e-9)best={i,x,c};}return best;};
 // Reserve the goalkeeper slot before placing locked outfield players.
 const keepers=locked.filter(x=>role(x)==="GK");
 if(keepers.length>1)throw Error("Resolve multiple locked goalkeepers before changing formation");
 const keeper=keepers[0]||home.find(x=>role(x)==="GK")||bench.find(x=>!x.locked&&role(x)==="GK");
 if(keeper)assign(0,keeper);
 const lockedOutfield=locked.filter(x=>!used.has(x.id));
 if(lockedOutfield.length>count-1)throw Error("Unlock an outfield player to reserve the goalkeeper position");
 for(const x of lockedOutfield){const hit=nearest([x],slots.map((_,i)=>i).filter(i=>i!==0&&!assigned[i]));if(!hit)throw Error("No available slot for locked player");assign(hit.i,x);}
 for(const pool of [home,bench.filter(x=>!x.locked)]){while(true){const hit=nearest(pool.filter(x=>!used.has(x.id)),slots.map((_,i)=>i).filter(i=>!assigned[i]));if(!hit)break;assign(hit.i,hit.x);}}
 const numbers=new Set(p.players.filter(x=>x.side==="home").map(x=>x.number));for(let i=0;i<count;i++)if(!assigned[i]){let n=1;while(numbers.has(String(n)))n++;numbers.add(String(n));assigned[i]={...slots[i],id:crypto.randomUUID(),name:slots[i].role,number:String(n),side:"home",bench:false,captain:false,locked:false,hidden:false};}
 const players=[...assigned,...home.filter(x=>!used.has(x.id)).map(x=>({...x,bench:true})),...bench.filter(x=>!used.has(x.id)),...away];
 // Animation frames represent the prior shape. Keep them only for a no-op.
 return {...p,count,preset,players,frames:count===p.count&&preset===p.preset?p.frames:[],frameSeconds:count===p.count&&preset===p.preset?p.frameSeconds:undefined,frameScenes:count===p.count&&preset===p.preset?p.frameScenes:undefined};
}
export function opponentFormation(p,preset,count){
 rowsFor(preset,count);
 const away=p.players.filter(x=>x.side==="away"),local={...p,count,preset,players:away.map(x=>({...x,side:"home",x:1-x.x,y:1-x.y})),frames:[],frameSeconds:undefined,frameScenes:undefined};
 const q=formationChange(local,preset,count);
 return {...p,players:[...p.players.filter(x=>x.side==="home"),...q.players.map(x=>({...x,side:"away",x:1-x.x,y:1-x.y}))],frames:[],frameSeconds:undefined,frameScenes:undefined};
}
export function swapStarters(p,aId,bId){
 const a=p.players.find(x=>x.id===aId),b=p.players.find(x=>x.id===bId);if(!a||!b||a===b||a.side!==b.side||a.bench||b.bench||a.locked||b.locked||a.hidden||b.hidden||a.group||b.group)throw Error("Choose two unlocked ungrouped starters on the same team");
 const first={x:a.x,y:a.y,role:a.role};Object.assign(a,{x:b.x,y:b.y,role:b.role});Object.assign(b,first);return p;
}
export function geometry(players,L=105,W=68){const p=players.filter(x=>!x.bench&&!x.hidden&&x.side==="home");if(!p.length)return null;const x=p.map(v=>v.x),y=p.map(v=>v.y);return {depth:(Math.max(...x)-Math.min(...x))*L,width:(Math.max(...y)-Math.min(...y))*W,centerX:x.reduce((a,b)=>a+b,0)/x.length*L,centerY:y.reduce((a,b)=>a+b,0)/y.length*W};}
export function validateRotationPlan(raw,players){
 if(raw===undefined)return undefined;
 if(!raw||typeof raw!=="object"||!Array.isArray(raw.starters)||!Array.isArray(raw.changes)||raw.starters.length<1||raw.starters.length>11||raw.changes.length>300||!Number.isSafeInteger(raw.duration)||raw.duration<60||raw.duration>10800)throw Error("Invalid rotation plan");
 const home=new Set(players.filter(x=>x.side==="home").map(x=>x.id));
 if(raw.starters.some(id=>!home.has(id)))throw Error("Unknown rotation starter");
 const changes=raw.changes.map(c=>{if(!c||!Array.isArray(c.off)||!Array.isArray(c.on)||c.off.length<1||c.off.length>11||c.on.length>11||[...c.off,...c.on].some(id=>!home.has(id)))throw Error("Unknown rotation player");return {second:c.second,off:[...c.off],on:[...c.on]};});
 rotationMinutes(raw.starters,changes,raw.duration);
 return {duration:raw.duration,starters:[...raw.starters],changes:changes.sort((a,b)=>a.second-b.second)};
}
export function rotationIntervals(plan){
 const active=new Set(plan.starters),groups=new Map();
 for(const c of plan.changes){const g=groups.get(c.second)||{off:[],on:[]};g.off.push(...c.off);g.on.push(...c.on);groups.set(c.second,g);}
 const intervals=[];let previous=0;
 for(const [second,g] of [...groups].sort((a,b)=>a[0]-b[0])){if(second>previous)intervals.push({start:previous,end:second,players:[...active]});for(const id of g.off)active.delete(id);for(const id of g.on)active.add(id);previous=second;}
 if(previous<plan.duration)intervals.push({start:previous,end:plan.duration,players:[...active]});return intervals;
}
export function rotationMinutes(starters,changes,duration){
 if(!Number.isSafeInteger(duration)||duration<0||new Set(starters).size!==starters.length||!Array.isArray(changes))throw Error("Invalid rotation");
 const groups=new Map();for(const c of changes){
  if(!Number.isSafeInteger(c.second)||c.second<0||c.second>duration||!Array.isArray(c.off)||!Array.isArray(c.on))throw Error("Invalid substitution");
  const group=groups.get(c.second)||{off:[],on:[]};group.off.push(...c.off);group.on.push(...c.on);groups.set(c.second,group);
 }
 if(!groups.has(duration))groups.set(duration,{off:[],on:[]});
 const active=new Set(starters),totals=new Map(starters.map(x=>[x,0]));let last=0;
 for(const [second,{off,on}] of [...groups.entries()].sort((a,b)=>a[0]-b[0])){
  const offSet=new Set(off),onSet=new Set(on);if(offSet.size!==off.length||onSet.size!==on.length||off.length!==on.length||off.some(id=>onSet.has(id)))throw Error("Conflicting or unequal substitutions");
  if(off.some(id=>!active.has(id))||on.some(id=>active.has(id)))throw Error("Invalid active player at substitution");
  for(const id of active)totals.set(id,(totals.get(id)||0)+second-last);last=second;
  for(const id of off)active.delete(id);for(const id of on)active.add(id);
 }
 return Object.fromEntries(totals);
}
export function pitchSvg(p,{transparent=false,selected="",interactive=false}={}){
 const X=x=>p.direction===1?x:1-x, coord=o=>p.orientation==="horizontal"?[40+X(o.x)*720,40+o.y*480]:[40+o.y*480,40+X(o.x)*720], h=p.orientation==="horizontal", w=h?800:560, ht=h?560:800;
 const visual=p.appearance||{mode:"shirt",scale:1,label:"name",fontSize:13},design=p.kitDesign||{},accent=design.accent||"#102d25",font={sport:"system-ui,sans-serif",mono:"monospace",classic:"serif"}[design.font]||"system-ui,sans-serif";
 const grass=p.style==="indoor"?"#9c693f":p.style==="plain"?"#233a3d":interactive?"#20553b":"#124e36";
 let s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+ht+'" width="'+w+'" height="'+ht+'" role="'+(interactive?"group":"img")+'" aria-label="'+esc(p.title)+'"><defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#ffd365"/></marker><linearGradient id="field-tone" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffffff" stop-opacity=".12"/><stop offset="1" stop-color="#000000" stop-opacity=".16"/></linearGradient><linearGradient id="kit-shade" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffffff" stop-opacity=".24"/><stop offset=".45" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity=".2"/></linearGradient><linearGradient id="kit-custom-gradient" x1="0" y1="0" x2="0" y2="1"><stop stop-color="'+accent+'" stop-opacity="0"/><stop offset="1" stop-color="'+accent+'" stop-opacity=".65"/></linearGradient>'+(design.crest?'<image id="private-team-crest" href="'+esc(design.crest)+'" width="10" height="10"/>':"")+'</defs>';
 if(!transparent){if(interactive&&p.style==="grass")s+='<defs><radialGradient id="studio-pitch-light"><stop stop-color="#82bd88" stop-opacity=".22"/><stop offset="1" stop-color="#061d11" stop-opacity=".24"/></radialGradient></defs>';s+='<rect width="100%" height="100%" rx="20" fill="'+grass+'"/><rect width="100%" height="100%" rx="20" fill="url(#field-tone)"/>';if(p.style==="grass")for(let i=0;i<10;i+=2)s+='<rect x="'+(h?40+i*72:40)+'" y="'+(h?40:40+i*72)+'" width="'+(h?72:480)+'" height="'+(h?480:72)+'" fill="#ffffff" opacity="'+(interactive?".085":".065")+'"/>';if(interactive&&p.style==="grass")s+='<rect width="100%" height="100%" rx="20" fill="url(#studio-pitch-light)"/>';}
 s+='<g fill="none" stroke="#e1f1df" stroke-width="1.8" opacity=".7"><rect x="40" y="40" width="'+(w-80)+'" height="'+(ht-80)+'" rx="2"/><circle cx="'+w/2+'" cy="'+ht/2+'" r="62"/>';
 if(p.style==="indoor"){const court=(x,y)=>h?[40+x*720,40+y*480]:[40+y*480,40+x*720],P=(x,y)=>court(x,y).join(" "),line=(a,b)=>"M"+P(...a)+"L"+P(...b),arc=(x,y,xx,yy)=>"M"+P(x,y)+"Q"+P(xx,.5)+" "+P(x,yy);s+='<path d="'+line([.5,0],[.5,1])+arc(0,.20,.30,.80)+arc(1,.20,.70,.80)+line([0,.425],[0,.575])+line([1,.425],[1,.575])+'"/>';for(const x of [.15,.25,.75,.85]){const [a,b]=court(x,.5);s+='<circle cx="'+a+'" cy="'+b+'" r="3" fill="#e1f1df"/>';}s+='</g>';}else{s+=h?'<path d="M400 40V520M40 135H155V425H40M760 135H645V425H760M40 215H80V345H40M760 215H720V345H760"/>':'<path d="M40 400H520M135 40V155H425V40M135 760V645H425V760M215 40V80H345V40M215 760V720H345V760"/>';
 s+='<circle cx="'+w/2+'" cy="'+ht/2+'" r="2" fill="#e1f1df"/>'+ (h?'<circle cx="120" cy="280" r="2" fill="#e1f1df"/><circle cx="680" cy="280" r="2" fill="#e1f1df"/><path d="M155 233a62 62 0 0 1 0 94M645 233a62 62 0 0 0 0 94"/>':'<circle cx="280" cy="120" r="2" fill="#e1f1df"/><circle cx="280" cy="680" r="2" fill="#e1f1df"/><path d="M233 155a62 62 0 0 0 94 0M233 645a62 62 0 0 1 94 0"/>')+'</g>';}
 if(p.pitchGrid&&p.pitchGrid!=="none"){const line=(a,b)=>{const [x,y]=coord(a),[xx,yy]=coord(b);return '<path d="M'+x+' '+y+'L'+xx+' '+yy+'" stroke="#d3ff87" stroke-opacity=".65" stroke-width="1.6" stroke-dasharray="7 5"/>';};if(["thirds","both"].includes(p.pitchGrid))for(const x of [1/3,2/3])s+=line({x,y:0},{x,y:1});if(["lanes","both"].includes(p.pitchGrid))for(const y of [.2,.4,.6,.8])s+=line({x:0,y},{x:1,y});}
 const fragments=new Map();for(const m of p.marks.filter(m=>!m.hidden)){const start=s.length;const [x,y]=coord(m.points[0]),[x2,y2]=coord(m.points.at(-1)||m.points[0]),curve=m.type==="dribble"?(m.points.length===3?coord(m.points[1]):[x+35,y2-35]):null,path=["freehand","polygon"].includes(m.type)?"M"+m.points.map(pt=>coord(pt).join(" ")).join(" L")+(m.type==="polygon"?" Z":""):"M"+x+" "+y+(curve?" Q"+curve.join(" ")+" "+x2+" "+y2:" L"+x2+" "+y2),style=m.style||{width:4,opacity:1,line:"auto"},stroke=' stroke="'+m.color+'" stroke-width="'+style.width+'" opacity="'+style.opacity+'"'+(style.line==="dashed"||style.line==="auto"&&m.type==="pass"?' stroke-dasharray="9 8"':"");if(interactive){s+='<g data-mark="'+esc(m.id)+'" tabindex="0" role="button" aria-label="'+esc(m.type+(m.label?" · "+m.label:""))+'" aria-pressed="'+(m.id===selected)+'">';if(m.points.length>=2)s+='<path d="'+path+'" stroke="transparent" stroke-width="24" fill="none"/>';else s+='<circle cx="'+x+'" cy="'+y+'" r="21" fill="transparent"/>';if(m.id===selected)s+='<circle cx="'+x+'" cy="'+y+'" r="14" fill="none" stroke="#c9fb72" stroke-width="2" stroke-dasharray="4 3"/>';}if(m.type==="zone")s+='<rect x="'+Math.min(x,x2)+'" y="'+Math.min(y,y2)+'" width="'+Math.abs(x2-x)+'" height="'+Math.abs(y2-y)+'" rx="8" fill="'+m.color+'" opacity=".25" stroke="'+m.color+'"/>';else if(m.type==="text")s+='<text x="'+x+'" y="'+y+'" fill="'+m.color+'" font-size="20" font-family="sans-serif">'+esc(m.label)+'</text>';else if(m.type==="ball")s+='<circle cx="'+x+'" cy="'+y+'" r="10" fill="#fff" stroke="#17211f" stroke-width="3"/>';else if(m.type==="cone")s+='<path d="M'+(x-10)+' '+(y+10)+'L'+x+' '+(y-12)+'L'+(x+10)+' '+(y+10)+'Z" fill="'+m.color+'"/>';else if(m.type==="polygon")s+='<path d="'+path+'" fill="'+m.color+'" fill-opacity=".22"'+stroke+' stroke-linejoin="round"/>';else if(m.type==="circle")s+='<circle cx="'+x+'" cy="'+y+'" r="'+Math.max(3,Math.hypot(x2-x,y2-y))+'" fill="'+m.color+'" fill-opacity=".12"'+stroke+'/>';else if(m.type==="pole")s+='<path d="M'+x+' '+(y+14)+'V'+(y-24)+'"'+stroke+' stroke-linecap="round"/>';else if(m.type==="mannequin")s+='<g transform="translate('+x+' '+y+')"><circle cy="-17" r="7" fill="'+m.color+'"/><path d="M-12 -7H12L8 18H-8Z" fill="'+m.color+'" stroke="#17251e" stroke-width="2"/></g>';else if(m.type==="mini-goal")s+='<g transform="translate('+x+' '+y+')"><rect x="-23" y="-13" width="46" height="26" rx="2" fill="none"'+stroke+'/><path d="M-15 -13V13M-5 -13V13M5 -13V13M15 -13V13M-23 0H23" stroke="'+m.color+'" stroke-width="1"/></g>';else s+='<path d="'+path+'" fill="none"'+stroke+' stroke-linecap="round" stroke-linejoin="round"'+(["run","pass","dribble"].includes(m.type)&&style.line!=="none"?' marker-end="url(#arrow)"':"")+'/>';if(interactive)s+="</g>";fragments.set(m.id,s.slice(start));s=s.slice(0,start);}
 for(const pl of p.players.filter(x=>!x.bench&&!x.hidden)){
 const start=s.length;const [x,y]=coord(pl),c=pl.side==="away"?p.away:roleFamily(pl.role)==="GK"?p.gk:p.home;
 const rgb=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4),ink=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?"#11231b":"#ffffff",active=pl.id===selected;
 const shirt="M-13 -24L-30 -15 -23 1 -16 -2 -16 24 16 24 16 -2 23 1 30 -15 13 -24 8 -19Q0 -13 -8 -19Z";
 s+='<g '+(interactive?'data-player="'+esc(pl.id)+'" tabindex="0" role="button" aria-pressed="'+active+'" aria-label="'+esc(pl.number+pl.name+(pl.captain?" ©":""))+'"':'')+' transform="translate('+x+' '+y+') scale('+visual.scale+')"><rect x="-34" y="-30" width="68" height="58" rx="12" fill="#000" opacity="'+(active?".28":".12")+'"/>';
 if(active&&interactive)s+='<circle cx="0" cy="0" r="37" fill="#c9fb72" opacity=".12"/><circle cx="0" cy="0" r="37" fill="none" stroke="#c9fb72" stroke-width="2"/>';else if(active)s+='<rect x="-35" y="-31" width="70" height="60" rx="12" fill="none" stroke="#c9fb72" stroke-width="2.8" stroke-dasharray="5 3"/>';
 if(visual.mode==="shirt"){s+='<path data-kit-shape="true" d="'+shirt+'" fill="'+c+'" stroke="#0e2b20" stroke-width="1.5" stroke-linejoin="round"/>';
 if(p.kit!=="solid")s+='<path d="'+(p.kit==="split"?'M0 -16V22H14V-2L21 0 28 -14 13 -22 8 -18Z':'M-10 -17H-5V22H-10ZM5 -17H10V22H5Z')+'" fill="'+accent+'" opacity=".65"/>';
 if(design.gradient)s+='<path d="'+shirt+'" fill="url(#kit-custom-gradient)"/>';if(design.sleeves)s+='<path d="M-28 -14L-22 0 -17 -3 -18 -17ZM28 -14L22 0 17 -3 18 -17Z" fill="'+accent+'"/>';s+='<path d="'+shirt+'" fill="url(#kit-shade)"/>';if(design.collar!=="none")s+='<path d="'+(design.collar==="v"?"M-9 -20L0 -9 9 -20":"M-9 -20Q0 -9 9 -20")+'" stroke="'+ink+'" stroke-width="1.6" opacity=".6" fill="none"/>';if(interactive)s+='<path d="M-13 -23L-17 -3M13 -23L17 -3M-14 20H14" fill="none" stroke="'+ink+'" stroke-opacity=".2" stroke-width="1.1" stroke-linecap="round"/>';if(design.crest&&pl.side==="home")s+='<use href="#private-team-crest" x="5" y="-18"/>';}else if(visual.mode==="photo"&&pl.photo)s+='<image href="'+esc(pl.photo)+'" x="-27" y="-27" width="54" height="54" preserveAspectRatio="xMidYMid slice"/><rect x="-27" y="-27" width="54" height="54" rx="4" fill="none" stroke="'+c+'" stroke-width="2"/>';else if(visual.mode==="circle"||visual.mode==="photo")s+='<circle r="25" fill="'+c+'" stroke="#142e25" stroke-width="2"/>';else if(visual.mode==="token")s+='<rect x="-24" y="-24" width="48" height="48" rx="12" fill="'+c+'" stroke="#142e25" stroke-width="2"/>';else s+='<circle r="24" fill="#142e25" stroke="'+c+'" stroke-width="3"/>';
 const num=esc(pl.number),rawLabel=(visual.label==="role"?pl.role:pl.name)+(pl.captain?" ©":""),name=esc(rawLabel),labelWidth=Math.max(60,Math.min(148,Array.from(rawLabel).length*visual.fontSize*.6+22)),labelSize=Math.max(10,Math.min(visual.fontSize,(labelWidth-12)/Math.max(1,Array.from(rawLabel).length*.65)));
 if(visual.mode!=="photo"||!pl.photo)s+='<text y="11" font-family="'+font+'" text-anchor="middle" fill="'+(visual.mode==="number"?c:ink)+'" font-size="'+(pl.number.length>3?11:19)+'" font-weight="800">'+num+'</text>';if(visual.label!=="none")s+='<rect x="'+(-labelWidth/2)+'" y="30" width="'+labelWidth+'" height="23" rx="5" fill="'+(active&&interactive?"#c9fb72":"#081c16")+'" opacity="'+(interactive?".94":".91")+'"/><text y="46" font-family="system-ui,sans-serif" fill="'+(active&&interactive?"#1a270e":"#f5fff7")+'" text-anchor="middle" font-size="'+labelSize+'" font-weight="650"'+(Array.from(rawLabel).length*labelSize*.65>labelWidth-12?' textLength="'+(labelWidth-12)+'" lengthAdjust="spacingAndGlyphs"':"")+'><title>'+name+'</title>'+name+'</text>';
 if(pl.locked)s+='<rect x="24" y="-29" width="14" height="13" rx="3" fill="#152a22"/><path d="M28 -25v-3a3 3 0 0 1 6 0v3" stroke="#fff" fill="none"/><rect x="27" y="-25" width="8" height="6" rx="1" fill="#fff"/>';
 s+='</g>';fragments.set(pl.id,s.slice(start));s=s.slice(0,start);
 }
 s+=boardLayerOrder(p).map(id=>fragments.get(id)||'').join('');
 if(p.boardLabels){const fit=(v,y)=>{const n=Array.from(v).length;if(!n)return "";const size=Math.max(12,Math.min(16,(w-40)/(n*.95)));return '<text x="'+w/2+'" y="'+y+'" font-size="'+size+'" font-family="system-ui,sans-serif" font-weight="600" text-anchor="middle" fill="#ffffff" stroke="#17362a" stroke-width=".7" paint-order="stroke"'+(n*size*.95>w-40?' textLength="'+(w-40)+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+esc(v)+'</text>';};s+=fit(p.boardLabels.score,26)+fit(p.boardLabels.legend,ht-13);}
 return s+'</svg>';
}

/** Anonymous sharing removes all user-defined text, not only display names. */
export function anonymousProject(project){
 const q=validateProject(project), ids=new Map(),groups=new Map();const groupFor=g=>{if(!g)return undefined;if(!groups.has(g))groups.set(g,crypto.randomUUID());return groups.get(g);};
 q.id=crypto.randomUUID();q.title="Shared lineup";q.revision=0;delete q.phases;delete q.report;delete q.comparison;delete q.rotationPlan;delete q.graphic;delete q.boardLabels;if(q.kitDesign)delete q.kitDesign.crest;
 const roles=new Set(["GK","DF","MF","FW","SUB","CB","LB","RB","LWB","RWB","SW","CDM","CM","CAM","DM","AM","LM","RM","ST","CF","LW","RW","SS"]);
 q.players=q.players.map((p,i)=>{const id=crypto.randomUUID();ids.set(p.id,id);const role=roles.has(p.role)?p.role:(p.bench?"SUB":"Player");const {meta,photo,...safe}=p;return {...safe,id,role,name:role,number:String(i+1),group:groupFor(p.group)};});
 const markIds=new Map(),anonMark=m=>{if(!markIds.has(m.id))markIds.set(m.id,crypto.randomUUID());return {...m,id:markIds.get(m.id),label:"",group:groupFor(m.group)};};q.marks=q.marks.map(anonMark);if(q.frameScenes)q.frameScenes=q.frameScenes.map(scene=>{if(!scene)return null;const marks=scene.marks.map(anonMark);return {marks,note:"",paths:scene.paths.map(path=>({...path,id:ids.get(path.id)||markIds.get(path.id)})),...(scene.players?{players:scene.players.map(x=>({...x,id:ids.get(x.id)}))}:{})};});
 if(q.layerOrder)q.layerOrder=q.layerOrder.map(id=>ids.get(id)||markIds.get(id)).filter(Boolean);q.frames=q.frames.map(f=>f.map(x=>({...x,id:ids.get(x.id)})));q.events=[];
 return validateProject(q);
}
export function shareFragment(project,limit=8192){
 const q=anonymousProject(project),json=JSON.stringify(q);
 const bytes=new TextEncoder().encode(json);
 // Avoid spreading an unbounded byte array onto the JS call stack.
 if(bytes.length>limit)return {json,fragment:null};
 const fragment="#share="+encodeURIComponent(btoa(String.fromCharCode(...bytes)));
 return {json,fragment:fragment.length<=limit?fragment:null};
}
async function readBounded(stream,max){const reader=stream.getReader(),chunks=[];let length=0;try{while(true){const {value,done}=await reader.read();if(done)break;length+=value.byteLength;if(length>max)throw Error("Shared project exceeds size limit");chunks.push(value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}const out=new Uint8Array(length);let offset=0;for(const x of chunks){out.set(x,offset);offset+=x.byteLength;}return out;}
const base64url=bytes=>{let encoded="";for(let i=0;i<bytes.length;i+=8192)encoded+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(encoded).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");};
export async function compactShare(project,limit=8192){const q=anonymousProject(project),json=JSON.stringify(q),bytes=new TextEncoder().encode(json);if(bytes.length>500000)throw Error("Shared project exceeds size limit");let fragment=null;if(typeof CompressionStream!=="undefined"){try{const result=await readBounded(new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip")),500000);const candidate="#share2="+base64url(result);if(candidate.length<=limit)fragment=candidate;}catch{}}
 if(!fragment&&bytes.length<=limit){const candidate="#share="+encodeURIComponent(btoa(String.fromCharCode(...bytes)));if(candidate.length<=limit)fragment=candidate;}return {json,fragment};}
export async function decodeSharedFragment(hash){if(typeof hash!=="string"||hash.length>8192)throw Error("Link too large");let bytes;if(hash.startsWith("#share2=")){if(typeof DecompressionStream==="undefined")throw Error("Compressed share not supported by this browser");const data=hash.slice(8);if(!/^[A-Za-z0-9_-]+$/.test(data))throw Error("Invalid compressed share");const raw=Uint8Array.from(atob(data.replaceAll("-","+").replaceAll("_","/")),c=>c.charCodeAt(0));bytes=await readBounded(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip")),500000);}else if(hash.startsWith("#share=")){bytes=Uint8Array.from(atob(decodeURIComponent(hash.slice(7))),c=>c.charCodeAt(0));}else throw Error("Invalid share");return anonymousProject(parseProject(new TextDecoder("utf-8",{fatal:true}).decode(bytes)));}
export function exportDimensions(value,orientation="vertical",customWidth,customHeight){
 const sizes={"1080x1080":[1080,1080],"1080x1350":[1080,1350],"1080x1920":[1080,1920],"1920x1080":[1920,1080]};
 let size=sizes[value];
 if(value==="4096")size=orientation==="horizontal"?[4096,2867]:[2867,4096];
 if(value==="custom")size=[Number(customWidth),Number(customHeight)];
 if(!size||size.some(n=>!Number.isSafeInteger(n)||n<1||n>4096))throw Error("Both output dimensions must be whole pixels from 1 to 4096");
 return size;
}
export function sizedPitchSvg(project,width,height,transparent=false){
 exportDimensions("custom",project.orientation,width,height);
 // SVG viewBox retains the pitch aspect ratio inside the selected canvas.
 return pitchSvg(project,{transparent}).replace(/ width="\d+" height="\d+" role="img"/,' width="'+width+'" height="'+height+'" preserveAspectRatio="xMidYMid meet" role="img"');
}

export function alignObjects(project,ids,axis,distribute=false){const chosen=new Set(ids),objects=[...project.players.filter(x=>!x.bench&&!x.hidden),...project.marks.filter(x=>!x.hidden)].filter(x=>chosen.has(x.id)&&!x.locked),points=o=>o.points||[o];if(!["x","y"].includes(axis)||objects.length<2)return project;const center=o=>points(o).reduce((s,x)=>s+x[axis],0)/points(o).length,ordered=objects.sort((a,b)=>center(a)-center(b)),lo=center(ordered[0]),hi=center(ordered.at(-1)),target=(lo+hi)/2;ordered.forEach((o,i)=>{const ps=points(o),d=(distribute?lo+(hi-lo)*i/(ordered.length-1):target)-center(o),min=Math.min(...ps.map(x=>x[axis])),max=Math.max(...ps.map(x=>x[axis])),delta=clamp(d,-min,1-max);ps.forEach(x=>x[axis]+=delta);});return project;}
export function substitutePlayer(p,aId,bId){const a=p.players.find(x=>x.id===aId),b=p.players.find(x=>x.id===bId);if(!a||!b||a.side!==b.side||a.bench===b.bench||a.locked||b.locked)throw Error("Choose an unlocked starter and substitute");const starter=a.bench?b:a,sub=a.bench?a:b;Object.assign(sub,{x:starter.x,y:starter.y,role:starter.role,bench:false,hidden:false});starter.bench=true;return p;}

export function snapAnchor(point,anchors,threshold=9){const result={x:point.x,y:point.y,guides:[]};for(const [axis,scale] of [["x",720],["y",480]]){let best=threshold/scale,found=null;for(const a of anchors){const distance=Math.abs(a[axis]-point[axis]);if(distance<best){best=distance;found=a[axis];}}if(found!==null){result[axis]=found;result.guides.push({axis,value:found});}}return result;}
export function snapAngle(start,end,step=15){const dx=(end.x-start.x)*720,dy=(end.y-start.y)*480,r=Math.hypot(dx,dy);if(!r)return {...end};const interval=step*Math.PI/180,a=Math.round(Math.atan2(dy,dx)/interval)*interval,vx=Math.cos(a)*r/720,vy=Math.sin(a)*r/480,f=Math.min(1,vx>0?(1-start.x)/vx:vx<0?-start.x/vx:Infinity,vy>0?(1-start.y)/vy:vy<0?-start.y/vy:Infinity);return {x:clamp(start.x+vx*f),y:clamp(start.y+vy*f)};}

export function referenceGeometry(players,length=105,width=68,includeGK=true){if(!Number.isFinite(length)||!Number.isFinite(width)||length<10||length>150||width<5||width>100)throw Error("Reference dimensions out of range");const rows=players.filter(x=>x.side==="home"&&!x.bench&&!x.hidden&&(includeGK||x.role!=="GK"));if(!rows.length)return null;const xs=rows.map(x=>x.x*length),ys=rows.map(x=>x.y*width),pairs=[];for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++)pairs.push({a:rows[i].id,b:rows[j].id,d:Math.hypot(xs[i]-xs[j],ys[i]-ys[j])});return {width:Math.max(...ys)-Math.min(...ys),depth:Math.max(...xs)-Math.min(...xs),centerX:xs.reduce((a,b)=>a+b,0)/rows.length,centerY:ys.reduce((a,b)=>a+b,0)/rows.length,zones:[0,1,2].map(n=>rows.filter(x=>Math.min(2,Math.floor(x.x*3))===n).length),nearest:pairs.length?Math.min(...pairs.map(x=>x.d)):null,pairs};}

export function duplicateMarks(p,ids){const selected=new Set(ids),source=p.marks.filter(m=>selected.has(m.id)&&!m.locked&&!m.hidden);if(p.marks.length+source.length>300)throw Error("Drawing limit: 300");if(!source.length)return [];const groups=new Map(),copies=source.map(m=>{const q=structuredClone(m);q.id=crypto.randomUUID();if(q.group){if(!groups.has(q.group))groups.set(q.group,crypto.randomUUID());q.group=groups.get(q.group);}const dx=Math.min(.025,1-Math.max(...q.points.map(v=>v.x))),dy=Math.min(.025,1-Math.max(...q.points.map(v=>v.y)));q.points=q.points.map(v=>({x:v.x+dx,y:v.y+dy}));return q;});p.marks.push(...copies);return copies.map(m=>m.id);}

// Two independent copies with namespaced SVG definition IDs; no external SVG or URLs.
export function comparisonOverlaySvg(a,b){
 const svg=pitchSvg(a),coord=o=>a.orientation==="horizontal"?[40+(a.direction===1?o.x:1-o.x)*720,40+o.y*480]:[40+o.y*480,40+(a.direction===1?o.x:1-o.x)*720],byId=new Map(a.players.filter(x=>!x.bench&&!x.hidden).map(x=>[x.id,x]));let overlay="";
 for(const x of b.players.filter(x=>!x.bench&&!x.hidden)){const old=byId.get(x.id);if(!old)continue;const [ax,ay]=coord(old),[bx,by]=coord(x);overlay+='<path d="M'+ax+' '+ay+'L'+bx+' '+by+'" stroke="#fcd76a" stroke-dasharray="5 4" stroke-width="2" fill="none"/><circle cx="'+bx+'" cy="'+by+'" r="14" fill="#fcd76a" fill-opacity=".72" stroke="#fff" stroke-width="1.5"/><text x="'+bx+'" y="'+(by+4)+'" text-anchor="middle" font-size="11" font-weight="700" fill="#17251e">'+esc(x.number)+'</text>';}
 return svg.replace(/<\/svg>$/,'<g aria-label="Target formation positions">'+overlay+'</g></svg>');
}
export function rotationTimelineSvg(p){
 const plan=p.rotationPlan;if(!plan)throw Error("Calculate a rotation first");
 const home=p.players.filter(x=>x.side==="home"),intervals=rotationIntervals(plan),totals=rotationMinutes(plan.starters,plan.changes,plan.duration),w=1000,left=205,span=680,height=80+home.length*34;let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+height+'" width="'+w+'" height="'+height+'" role="img" aria-label="Player rotation timeline"><rect width="100%" height="100%" fill="#142e25"/><g font-family="system-ui,sans-serif" fill="#fff" font-size="15">';
 for(let i=0;i<=4;i++){const x=left+span*i/4;svg+='<path d="M'+x+' 40V'+(height-20)+'" stroke="#d1e8df" stroke-opacity=".28"/><text x="'+x+'" y="29" text-anchor="middle">'+Math.round(plan.duration*i/240)+" min"+'</text>';}
 home.forEach((p,i)=>{const y=50+i*34;svg+='<text x="12" y="'+(y+21)+'"><title>'+esc(p.number+" "+p.name)+'</title>'+esc((p.number+" "+p.name).slice(0,22))+'</text><rect x="'+left+'" y="'+y+'" width="'+span+'" height="25" rx="4" fill="#29473b"/>';for(const v of intervals.filter(x=>x.players.includes(p.id)))svg+='<rect x="'+(left+span*v.start/plan.duration)+'" y="'+y+'" width="'+(span*(v.end-v.start)/plan.duration)+'" height="25" rx="3" fill="#8cce8e"/>';svg+='<text x="985" y="'+(y+20)+'" text-anchor="end">'+((totals[p.id]||0)/60).toFixed(1)+'</text>';});return svg+'</g></svg>';
}
// Planning validation only: not an on-court referee, foul tracker, or competition-specific rules engine.
export function futsalPlanningChecks(p,plan=p.rotationPlan){
 const warnings=[],active=p.players.filter(x=>!x.bench&&!x.hidden),home=active.filter(x=>x.side==="home"),away=active.filter(x=>x.side==="away"),keeper=x=>roleFamily(x.role)==="GK";
 if(home.length!==5)warnings.push("home-count");if(away.length&&away.length!==5)warnings.push("away-count");if(home.filter(keeper).length!==1)warnings.push("home-keeper");if(away.length&&away.filter(keeper).length!==1)warnings.push("away-keeper");
 if(plan){if(plan.duration!==2400)warnings.push("duration");if(plan.starters.length!==5)warnings.push("rotation-count");const ids=new Map(p.players.map(x=>[x.id,x]));if(rotationIntervals(plan).some(interval=>interval.players.filter(id=>keeper(ids.get(id)||{})).length!==1))warnings.push("rotation-keeper");}
 return warnings;
}
export function balancedRotation(players,duration,segments){
 if(!Number.isInteger(segments)||segments<2||segments>20||!Number.isSafeInteger(duration)||duration<60||duration>10800)throw Error("Choose 2–20 rotation intervals");
 const home=players.filter(x=>x.side==="home"),starters=home.filter(x=>!x.bench).map(x=>x.id),pool=home.filter(x=>!["unavailable","injured"].includes(x.meta?.availability)).map(x=>x.id);if(starters.some(id=>!pool.includes(id)))throw Error("Unavailable starter: update lineup first");if(pool.length<starters.length)throw Error("Not enough available players");
 let active=[...starters],last=0;const total=new Map(pool.map(id=>[id,0])),changes=[];
 for(let i=1;i<segments;i++){const second=Math.round(duration*i/segments);for(const id of active)total.set(id,total.get(id)+second-last);last=second;const next=pool.slice().sort((a,b)=>total.get(a)-total.get(b)||pool.indexOf(a)-pool.indexOf(b)).slice(0,starters.length),off=active.filter(id=>!next.includes(id)),on=next.filter(id=>!active.includes(id));if(off.length)changes.push({second,off,on});active=next;}
 return validateRotationPlan({starters,duration,changes},players);
}
export function comparisonSvg(a,b){const w=a.orientation==="horizontal"?800:560,h=a.orientation==="horizontal"?560:800;const panel=(p,i)=>pitchSvg({...p,orientation:a.orientation}).replace(/\bid="([^"]+)"/g,(_,id)=>'id="cmp'+i+'-'+id+'"').replace(/url\(#([^)]+)\)/g,(_,id)=>'url(#cmp'+i+'-'+id+')').replace(/href="#([^"]+)"/g,(_,id)=>'href="#cmp'+i+'-'+id+'"').replace(/^<svg /,'<svg x="'+(20+i*(w+20))+'" y="70" ');return '<svg xmlns="http://www.w3.org/2000/svg" width="'+(w*2+60)+'" height="'+(h+90)+'" viewBox="0 0 '+(w*2+60)+' '+(h+90)+'" role="img" aria-label="Formation comparison"><rect width="100%" height="100%" rx="18" fill="#142e25"/><g font-family="system-ui,sans-serif" fill="#ffffff" font-size="26" font-weight="700"><text x="20" y="45">'+esc(a.preset)+'</text><text x="'+(w+40)+'" y="45">'+esc(b.preset)+'</text></g>'+panel(a,0)+panel(b,1)+'</svg>';}
export function passLine(players,a,b,length=105,width=68){if(a===b)throw Error("Choose two different players");referenceGeometry(players,length,width);const eligible=players.filter(x=>x.side==="home"&&!x.bench&&!x.hidden),u=eligible.find(x=>x.id===a),v=eligible.find(x=>x.id===b);if(!u||!v)throw Error("Choose two visible starters");return {points:[{x:u.x,y:u.y},{x:v.x,y:v.y}],meters:Math.hypot((u.x-v.x)*length,(u.y-v.y)*width),normalized:Math.hypot(u.x-v.x,u.y-v.y)};}
export function withSourceCredit(svg,credit=false){if(!credit)return svg;const m=/viewBox="0 0 (\d+) (\d+)"/.exec(svg);if(!m)throw Error("Unexpected export viewBox");const w=Number(m[1]),h=Number(m[2]);return svg.replace(m[0],'viewBox="0 0 '+w+' '+(h+28)+'"').replace(/ height="\d+"(?= role="img")/,' height="'+(h+28)+'"').replace(/<\/svg>$/,'<rect x="0" y="'+h+'" width="'+w+'" height="28" fill="#142e25"/><text x="'+(w/2)+'" y="'+(h+19)+'" fill="#ffffff" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13">Created with Lineup Tactics</text></svg>');}

// Comparison snapshots are self-contained bounded geometry and roster records, never nested projects.
function comparisonRecord(p){const {comparison,phases,report,rotationPlan,graphic,frames,frameSeconds,frameScenes,events,kitDesign,...base}=p;return validateProject({...base,players:base.players.map(({photo,...x})=>x),kitDesign:kitDesign?{...kitDesign,crest:undefined}:undefined,frames:[],events:[]});}
export function validateComparison(raw){if(raw===undefined)return undefined;if(!raw||typeof raw!=="object"||!raw.a||!raw.b)throw Error("Invalid comparison");const a=comparisonRecord(raw.a),b=comparisonRecord(raw.b),ids=x=>x.players.map(y=>y.id).sort().join("\u0000");if(a.count!==b.count||ids(a)!==ids(b))throw Error("Comparison requires the same squad");return {a,b};}
export function captureComparison(p,preset){const a=comparisonRecord(p),b=comparisonRecord(formationChange(a,preset));return validateComparison({a,b});}
export function restoreComparison(p,key){if(!["a","b"].includes(key)||!p.comparison)throw Error("No saved comparison");const s=p.comparison[key],before=new Map(p.players.map(x=>[x.id,x]));if(s.players.length!==before.size||s.players.some(x=>!before.has(x.id)))throw Error("Current squad has changed; use the saved comparison for export");const players=s.players.map(x=>{const current=before.get(x.id);if(current.locked&&(current.x!==x.x||current.y!==x.y||current.bench!==x.bench))throw Error("Unlock players before restoring a different position");return {...current,x:x.x,y:x.y,role:x.role,bench:x.bench};});return validateProject({...p,count:s.count,preset:s.preset,players,marks:structuredClone(s.marks),frames:[],frameSeconds:[],frameScenes:undefined});}

export function duplicateNumbers(players){const groups=new Map();for(const x of players){const key=String(x.number??"").trim();if(!key)continue;const n=x.side||"home",id=n+"\u0000"+key;const g=groups.get(id)||{side:n,number:key,count:0};g.count++;groups.set(id,g);}return [...groups.values()].filter(g=>g.count>1);}
