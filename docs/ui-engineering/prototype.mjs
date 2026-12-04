/* Isolated lab controller. All editing, formation and output functions belong to the incumbent app. */
export function mountPrototype(mode){
 const studio=document.querySelector("#studio"),workspace=studio.querySelector(".workspace"),left=workspace.querySelector(".left"),right=workspace.querySelector(".right");
 const locale=document.documentElement.lang.split("-")[0],labels={en:["Pitch","Squad","Style","Tactics","Export","Close panel"],es:["Campo","Plantilla","Estilo","Tácticas","Exportar","Cerrar panel"],pt:["Campo","Elenco","Estilo","Táticas","Exportar","Fechar painel"]}[locale]||["Pitch","Squad","Style","Tactics","Export","Close panel"];
 const keys=["pitch","squad","style","tactics","export"],paths=["M4 3h16v18H4zM4 12h16M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6","M9 7a3 3 0 1 0 0 .01M3 20v-2a6 6 0 0 1 12 0v2M17 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v2","M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4","M4 20L20 4M13 4h7v7M4 4l4 4","M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"];
 studio.dataset.prototype=mode;
 const rail=document.createElement("div");rail.className="proto-rail";rail.setAttribute("role","group");rail.setAttribute("aria-label",locale==="en"?"Workspace panels":locale==="es"?"Paneles de trabajo":"Painéis de trabalho");
 const buttons=keys.map((key,i)=>{const b=document.createElement("button");b.type="button";b.dataset.protoAction=key;b.setAttribute("aria-pressed","false");b.title=labels[i];b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg><span></span>';b.lastElementChild.textContent=labels[i];rail.append(b);return b;});
 workspace.prepend(rail);
 const mobile=matchMedia("(max-width:820px)");let last="pitch";
 function open(key,activate=true){
  studio.dataset.protoPanel=key;last=key;buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.protoAction===key)));
  if(!activate)return;
  if(mobile.matches){const tab=key==="style"?"tools":key;studio.querySelector('.mobile-tabs [data-tab="'+tab+'"]')?.click();}
  else if(key==="style"||key==="tactics"||key==="export"){studio.querySelector('.inspector-tabs [data-inspector="'+key+'"]')?.click();}
 }
 for(const b of buttons)b.addEventListener("click",()=>open(last===b.dataset.protoAction&&last!=="pitch"?"pitch":b.dataset.protoAction));
 for(const [side,key] of [[left,"squad"],[right,"style"]]){const h=document.createElement("div");h.className="proto-panel-head";const label=document.createElement("strong");label.textContent=labels[keys.indexOf(key)];const close=document.createElement("button");close.type="button";close.textContent="×";close.setAttribute("aria-label",labels[5]);close.addEventListener("click",()=>{open("pitch");buttons[0].focus({preventScroll:true});});h.append(label,close);side.prepend(h);}
 studio.addEventListener("click",e=>{const b=e.target.closest("#edit-selected,[data-inspector],[data-tab]");if(!b)return;if(b.id==="edit-selected"&&!mobile.matches)open("style",false);else if(b.dataset.inspector)open(b.dataset.inspector,false);else if(b.dataset.tab)open(b.dataset.tab==="tools"?"style":b.dataset.tab,false);},true);
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!mobile.matches&&studio.dataset.protoPanel!=="pitch"&&!document.querySelector("dialog[open]")){open("pitch");buttons[0].focus({preventScroll:true});}});
 open(mode==="split"&&!mobile.matches?"squad":"pitch",false);
}