/* Shared persistence contract. Existing storage keys remain compatible. */
(() => {
  "use strict";
  const keys=Object.freeze({notebook:"biblioteca-caderno-v1",draft:"biblioteca-caderno-v1-draft",continuous:"biblioteca-continuous-v1",progress:"biblioteca-shared-position-v1",bookmark:"biblioteca-setas-ampliada-v1",settings:"biblioteca-settings-v1",legacySettings:"biblioteca-preferences-v1",muted:"biblioteca-muted"});
  function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
  function valid(p){return !!p&&["interactive","continuous"].includes(p.source)&&typeof p.anchor==="string"&&p.anchor.length>=12&&p.anchor.length<=180&&Number.isFinite(p.updated)&&p.updated>=0;}
  function position(){const p=read(keys.progress);return valid(p)?p:null;}
  function publish(p){if(!valid(p))return false;try{const old=position();if(old&&old.updated>p.updated)return false;localStorage.setItem(keys.progress,JSON.stringify(p));return true;}catch{return false;}}
  window.BibliotecaStorage=Object.freeze({keys,read,position,publish});
})();
