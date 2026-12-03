import {parseProject} from "./core.mjs";
import {validateTeam} from "./teams.mjs";
export function openStore(name="football-studio"){
 return new Promise((resolve,reject)=>{
  let refused=false;const req=indexedDB.open(name,2);
  req.onupgradeneeded=()=>{const db=req.result;for(const name of ["projects","snapshots","teams"])if(!db.objectStoreNames.contains(name))db.createObjectStore(name,{keyPath:"id"});};
  req.onerror=()=>reject(req.error);req.onblocked=()=>{refused=true;reject(Error("Close other editor tabs before upgrading storage"));};req.onsuccess=()=>{const db=req.result;if(refused){db.close();return;}db.onversionchange=()=>db.close();resolve(db);};
 });
}
// Legacy format actually used by this app: schema-3 project JSON in localStorage. Save the migrated copy before replacing the old pointer.
export async function migrateLegacyProject(db,raw){if(typeof raw!=="string"||!raw.trimStart().startsWith("{"))throw Error("Not a legacy JSON project");const source=parseProject(raw);return saveProject(db,{...source,id:crypto.randomUUID(),revision:0},null);}
// Read only the active project during startup, not every saved project.
export function readProject(db,id){return new Promise((resolve,reject)=>{const tx=db.transaction("projects"),r=tx.objectStore("projects").get(id);r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result||null);});}
export function listProjects(db){
 return new Promise((resolve,reject)=>{const tx=db.transaction("projects"),r=tx.objectStore("projects").getAll();r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result.sort((a,b)=>Number(!!b.favorite)-Number(!!a.favorite)||b.updated-a.updated));});
}
export function saveProject(db,p,expected){
 const safe=parseProject(JSON.stringify(p));return new Promise((resolve,reject)=>{
  const tx=db.transaction(["projects","snapshots"],"readwrite"),projects=tx.objectStore("projects"),snapshots=tx.objectStore("snapshots");let error,result;
  tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error||tx.error||Error("Save aborted"));
  const r=projects.get(safe.id);r.onsuccess=()=>{const prior=r.result,rev=prior?.project.revision??null;if(rev!==expected){error=Error("Version conflict: another tab saved this project. Save as a new copy or reload.");tx.abort();return;}
   const q={...safe,revision:(rev??0)+1};result=q;
   if(prior){const history=snapshots.get(safe.id);history.onsuccess=()=>snapshots.put({id:safe.id,versions:[prior.project,...(history.result?.versions||[])].slice(0,10)});}
   projects.put({id:q.id,project:q,updated:Date.now(),favorite:!!prior?.favorite});
  };
 });
}
export function versions(db,id){return new Promise((resolve,reject)=>{const r=db.transaction("snapshots").objectStore("snapshots").get(id);r.onsuccess=()=>resolve(r.result?.versions||[]);r.onerror=()=>reject(r.error);});}
export function deleteProject(db,id,expected){return new Promise((resolve,reject)=>{const tx=db.transaction(["projects","snapshots"],"readwrite"),s=tx.objectStore("projects");let error;tx.oncomplete=()=>resolve();tx.onabort=()=>reject(error||tx.error);const r=s.get(id);r.onsuccess=()=>{if(r.result?.project.revision!==expected){error=Error("Project changed in another tab.");tx.abort();return;}s.delete(id);tx.objectStore("snapshots").delete(id);};});}
// One consistent read transaction captures projects, histories and reusable teams.
export function fullBackup(db){return new Promise((resolve,reject)=>{const tx=db.transaction(["projects","snapshots","teams"],"readonly"),p=tx.objectStore("projects").getAll(),h=tx.objectStore("snapshots").getAll(),t=tx.objectStore("teams").getAll();tx.oncomplete=()=>resolve({schemaVersion:3,backupVersion:1,projects:p.result.map(r=>r.project),favorites:p.result.filter(r=>r.favorite).map(r=>r.id),histories:h.result,teams:t.result.map(r=>r.team)});tx.onabort=()=>reject(tx.error||Error("Backup aborted"));});}
export function restoreBackup(db,text){
 if(typeof text!=="string"||text.length>10000000)throw Error("Backup exceeds 10 MB");
 const parsed=JSON.parse(text);if(parsed?.schemaVersion!==3||!Array.isArray(parsed.projects)||parsed.projects.length>5000||parsed.backupVersion!==undefined&&parsed.backupVersion!==1)throw Error("Invalid project backup");
 const histories=parsed.histories??[],teams=parsed.teams??[];if(!Array.isArray(histories)||histories.length>5000||!Array.isArray(teams)||teams.length>50)throw Error("Invalid backup sections");
 const sources=parsed.projects.map(x=>parseProject(JSON.stringify(x))),ids=new Map();for(const p of sources){if(ids.has(p.id))throw Error("Duplicate project ID");ids.set(p.id,crypto.randomUUID());}
 const favorites=parsed.favorites??[];if(!Array.isArray(favorites)||favorites.some(id=>!ids.has(id)))throw Error("Invalid backup favorites");const favored=new Set(favorites.map(id=>ids.get(id)));const copies=sources.map(p=>({...p,id:ids.get(p.id),revision:Math.max(1,p.revision)})),seen=new Set();
 const snapshots=histories.map(h=>{if(!h||!ids.has(h.id)||seen.has(h.id)||!Array.isArray(h.versions)||h.versions.length>10)throw Error("Invalid backup history");seen.add(h.id);return {id:ids.get(h.id),versions:h.versions.map(raw=>{const p=parseProject(JSON.stringify(raw));if(p.id!==h.id)throw Error("History project mismatch");return {...p,id:ids.get(h.id)};})};});
 const profiles=teams.map(team=>({id:crypto.randomUUID(),team:validateTeam(team)}));
 return new Promise((resolve,reject)=>{const tx=db.transaction(["projects","snapshots","teams"],"readwrite"),ps=tx.objectStore("projects"),hs=tx.objectStore("snapshots"),ts=tx.objectStore("teams");let error;tx.oncomplete=()=>resolve({projects:copies.length,teams:profiles.length,histories:snapshots.length});tx.onabort=()=>reject(error||tx.error||Error("Restore aborted"));const count=ts.count();count.onsuccess=()=>{if(count.result+profiles.length>50){error=Error("Team library limit: 50");tx.abort();return;}for(const project of copies)ps.add({id:project.id,project,updated:Date.now(),favorite:favored.has(project.id)});for(const h of snapshots)hs.add(h);for(const t of profiles)ts.add(t);};});
}
export function clearWorkspace(db){return new Promise((resolve,reject)=>{const tx=db.transaction(["projects","snapshots","teams"],"readwrite");for(const name of ["projects","snapshots","teams"])tx.objectStore(name).clear();tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error("Clear aborted"));});}

export function teamRecords(db,operation,record){return new Promise((resolve,reject)=>{const tx=db.transaction("teams",operation==="list"?"readonly":"readwrite"),s=tx.objectStore("teams");let result;const r=operation==="list"?s.getAll():operation==="save"?s.put(record):operation==="delete"?s.delete(record.id):s.clear();r.onsuccess=()=>result=r.result;tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error("Team storage aborted"));});}

export function toggleFavorite(db,id){return new Promise((resolve,reject)=>{const tx=db.transaction("projects","readwrite"),s=tx.objectStore("projects"),r=s.get(id);let value=false;tx.oncomplete=()=>resolve(value);tx.onabort=()=>reject(tx.error||Error("Favorite update failed"));r.onsuccess=()=>{if(!r.result){tx.abort();return;}value=!r.result.favorite;s.put({...r.result,favorite:value});};});}
