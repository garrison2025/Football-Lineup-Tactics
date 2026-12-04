const button=document.querySelector("[data-enable-offline]"),status=document.querySelector("[data-offline-status]");
const lang=document.documentElement.lang||"en";
const copy=({en:["Preparing offline files…","Offline editing is ready on this device.","Offline preparation failed or cache is incomplete. Reconnect and retry.","Offline support is unavailable in this browser.","Offline update is prepared; close other site tabs and reopen to activate."],es:["Preparando archivos sin conexión…","La edición sin conexión está lista en este dispositivo.","Caché incompleta. Conéctate e inténtalo de nuevo.","Este navegador no permite el modo sin conexión.","Actualización preparada; cierra las otras pestañas y vuelve a abrir el sitio."],pt:["Preparando arquivos offline…","A edição offline está pronta neste dispositivo.","Cache incompleto. Conecte-se e tente novamente.","O modo offline não está disponível neste navegador.","Atualização preparada; feche as outras abas e reabra o site."]}[lang]||[]);
function ask(worker,type,ms=10000){return new Promise((resolve,reject)=>{if(!worker){reject(Error("No active worker"));return;}const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(Error("Offline worker timeout"));},ms);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();resolve(e.data);};worker.postMessage({type},[channel.port2]);});}
async function readiness(reg){if(reg.waiting){status.textContent=copy[4];return;}if(!reg.active)return;try{const r=await ask(reg.active,"offline-status");status.textContent=r.ok?copy[1]:copy[2];}catch{status.textContent=copy[2];}}
if(button&&status){
 if(!("serviceWorker" in navigator)||!window.isSecureContext){button.disabled=true;status.textContent=copy[3];}
 else{
  navigator.serviceWorker.getRegistration("/").then(r=>{if(r)readiness(r);}).catch(()=>{});
  button.addEventListener("click",async()=>{
   button.disabled=true;status.textContent=copy[0];let timer;
   try{
    const reg=await navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"});
    if(reg.active)await reg.update().catch(()=>{});
    await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Offline cache timeout")),90000);})]);
    if(reg.waiting){status.textContent=copy[4];return;}
    if(reg.installing&&reg.active){const installing=reg.installing;await Promise.race([new Promise(resolve=>{const done=()=>{if(["installed","activated","redundant"].includes(installing.state)){installing.removeEventListener("statechange",done);resolve();}};installing.addEventListener("statechange",done);done();}),new Promise(resolve=>setTimeout(resolve,90000))]);}
    if(reg.waiting){status.textContent=copy[4];return;}
    const r=await ask(reg.active,"offline-repair",90000);status.textContent=r.ok?copy[1]:r.update?copy[4]:copy[2];
   }catch{status.textContent=copy[2];}finally{clearTimeout(timer);button.disabled=false;}
  });
 }
}
