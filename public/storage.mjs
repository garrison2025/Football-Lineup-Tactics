import {parseProject} from "./core.mjs";
export function openStore(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open("football-studio",1);
  req.onupgradeneeded=()=>{const db=req.result;db.createObjectStore("projects",{keyPath:"id"});db.createObjectStore("snapshots",{keyPath:"id"});};
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Close other editor tabs before upgrading storage"));req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db);};
 });
}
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
