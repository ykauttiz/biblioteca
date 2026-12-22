(() => {
  "use strict";
  if(!("serviceWorker" in navigator)||!isSecureContext||location.protocol==="file:")return;
  const status=document.createElement("span");
  status.id="offline-status";status.setAttribute("role","status");
  status.style.cssText="position:fixed;bottom:8px;right:8px;z-index:20;padding:5px 9px;border-radius:6px;background:#202322;color:#eee;font:11px system-ui;pointer-events:none";
  status.hidden=true;document.body.append(status);
  let timer;
  function show(message){clearTimeout(timer);status.textContent=message;status.hidden=false;timer=setTimeout(()=>status.hidden=true,4500);}
  const register=async()=>{try{
    const registration=await navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"});
    if(navigator.serviceWorker.controller&&!navigator.onLine)show("Leitura offline disponível");
    if(registration.waiting)show("Atualização disponível ao fechar as abas da Biblioteca");
    const watch=()=>{const worker=registration.installing;if(!worker)return;const report=()=>{if(worker.state==="installed")show(navigator.serviceWorker.controller?"Atualização preparada":"Leitura offline preparada");if(worker.state==="redundant")show("Não foi possível preparar a leitura offline");};worker.addEventListener("statechange",report);report();};
    registration.addEventListener("updatefound",watch);watch();
  }catch{show("Modo offline indisponível");}};
  addEventListener("offline",()=>show(navigator.serviceWorker.controller?"Sem conexão · leitura offline":"Sem conexão"));
  if(document.readyState==="complete")register();else addEventListener("load",register,{once:true});
})();
