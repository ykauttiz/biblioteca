(() => {
  "use strict";
  if(!("serviceWorker" in navigator)||!isSecureContext||location.protocol==="file:")return;
  const register=()=>navigator.serviceWorker.register("./sw.js").catch(()=>{});
  if(document.readyState==="complete")register();else addEventListener("load",register,{once:true});
})();
