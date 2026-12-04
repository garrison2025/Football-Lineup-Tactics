const button=document.querySelector("[data-enable-offline]"),status=document.querySelector("[data-offline-status]");
const lang=document.documentElement.lang||"en";
const copy=({en:["Preparing offline files…","Offline editing is ready on this device.","Offline preparation failed. Stay online and retry.","Offline support is unavailable in this browser.","Offline update is prepared; close other site tabs and reopen to activate."],es:["Preparando archivos sin conexión…","La edición sin conexión está lista en este dispositivo.","No se pudo preparar. Conéctate e inténtalo de nuevo.","Este navegador no permite el modo sin conexión.","Actualización preparada; cierra las otras pestañas y vuelve a abrir el sitio."],pt:["Preparando arquivos offline…","A edição offline está pronta neste dispositivo.","Falha na preparação. Conecte-se e tente novamente.","O modo offline não está disponível neste navegador.","Atualização preparada; feche as outras abas e reabra o site."]}[lang]||[]);
if(button&&status){
 if(!("serviceWorker" in navigator)||!window.isSecureContext){button.disabled=true;status.textContent=copy[3];}
 else{
  navigator.serviceWorker.getRegistration("/").then(r=>{if(r?.active)status.textContent=copy[1];}).catch(()=>{});
  button.addEventListener("click",async()=>{
   button.disabled=true;status.textContent=copy[0];let timer;
   try{
    const registration=await navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"});
    await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Offline cache timeout")),90000);})]);
    status.textContent=registration.waiting?copy[4]:copy[1];
   }catch{status.textContent=copy[2];}finally{clearTimeout(timer);button.disabled=false;}
  });
 }
}
