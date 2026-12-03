import {parseProject} from "./core.mjs";
export function openStore(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open("football-studio",2);
  req.onupgradeneeded=()=>{const db=req.result;for(const name of ["projects","snapshots","teams"])if(!db.objectStoreNames.contains(name))db.createObjectStore(name,{keyPath:"id"});};
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Close other editor tabs before upgrading storage"));req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db);};
 });
}
// Read only the active project during startup, not every saved project.
export function readProject(db,id){return new Promise((resolve,reject)=>{const tx=db.transaction("projects"),r=tx.objectStore("projects").get(id);r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result||null);});}
export function listProjects(db){
 return new Promise((resolve,reject)=>{const tx=db.transaction("projects"),r=tx.objectStore("projects").getAll();r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result.sort((a,b)=>b.updated-a.updated));});
}
export function saveProject(db,p,expected){
 const safe=parseProject(JSON.stringify(p));return new Promise((resolve,reject)=>{
  const tx=db.transaction(["projects","snapshots"],"readwrite"),projects=tx.objectStore("projects"),snapshots=tx.objectStore("snapshots");let error,result;
  tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error||tx.error||Error("Save aborted"));
  const r=projects.get(safe.id);r.onsuccess=()=>{const prior=r.result,rev=prior?.project.revision??null;if(rev!==expected){error=Error("Version conflict: another tab saved this project. Save as a new copy or reload.");tx.abort();return;}
   const q={...safe,revision:(rev??0)+1};result=q;
   if(prior){const history=snapshots.get(safe.id);history.onsuccess=()=>snapshots.put({id:safe.id,versions:[prior.project,...(history.result?.versions||[])].slice(0,10)});}
   projects.put({id:q.id,project:q,updated:Date.now()});
  };
 });
}
export function versions(db,id){return new Promise((resolve,reject)=>{const r=db.transaction("snapshots").objectStore("snapshots").get(id);r.onsuccess=()=>resolve(r.result?.versions||[]);r.onerror=()=>reject(r.error);});}
export function deleteProject(db,id,expected){return new Promise((resolve,reject)=>{const tx=db.transaction(["projects","snapshots"],"readwrite"),s=tx.objectStore("projects");let error;tx.oncomplete=()=>resolve();tx.onabort=()=>reject(error||tx.error);const r=s.get(id);r.onsuccess=()=>{if(r.result?.project.revision!==expected){error=Error("Project changed in another tab.");tx.abort();return;}s.delete(id);tx.objectStore("snapshots").delete(id);};});}
export function restoreBackup(db,text){
 if(typeof text!=="string"||text.length>10000000)throw Error("Backup exceeds 10 MB");
 const parsed=JSON.parse(text);if(parsed?.schemaVersion!==3||!Array.isArray(parsed.projects)||!parsed.projects.length||parsed.projects.length>5000)throw Error("Invalid project backup");
 // Validate the entire backup before any write. Always restore as independent copies.
 const copies=parsed.projects.map(raw=>({...parseProject(JSON.stringify(raw)),id:crypto.randomUUID(),revision:1}));
 return new Promise((resolve,reject)=>{const tx=db.transaction("projects","readwrite"),s=tx.objectStore("projects");tx.oncomplete=()=>resolve(copies.length);tx.onabort=()=>reject(tx.error||Error("Restore aborted"));for(const project of copies)s.add({id:project.id,project,updated:Date.now()});});
}

export function teamRecords(db,operation,record){return new Promise((resolve,reject)=>{const tx=db.transaction("teams",operation==="list"?"readonly":"readwrite"),s=tx.objectStore("teams");let result;const r=operation==="list"?s.getAll():operation==="save"?s.put(record):operation==="delete"?s.delete(record.id):s.clear();r.onsuccess=()=>result=r.result;tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error||Error("Team storage aborted"));});}
