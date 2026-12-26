/* Shared persistence contract. Existing storage keys remain compatible. */
(() => {
  "use strict";
  const keys=Object.freeze({notebook:"biblioteca-caderno-v1",draft:"biblioteca-caderno-v1-draft",continuous:"biblioteca-continuous-v1",progress:"biblioteca-shared-position-v1",bookmark:"biblioteca-setas-ampliada-v1",settings:"biblioteca-settings-v1",legacySettings:"biblioteca-preferences-v1",muted:"biblioteca-muted",clues:"biblioteca-pistas-v1"});
  function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
  function valid(p){return !!p&&["interactive","continuous"].includes(p.source)&&typeof p.anchor==="string"&&p.anchor.length>=12&&p.anchor.length<=180&&Number.isFinite(p.updated)&&p.updated>=0;}
  function position(){const p=read(keys.progress);return valid(p)?p:null;}
  function publish(p){if(!valid(p))return false;try{const old=position();if(old&&old.updated>p.updated)return false;localStorage.setItem(keys.progress,JSON.stringify(p));return true;}catch{return false;}}
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function continuousPreferences(p){return {theme:p?.paper==="dark"?"dark":p?.paper==="white"||p?.paper==="ivory"?"paper":undefined,size:Number.isFinite(p?.size)?clamp(Math.round(p.size*21/100),17,30):undefined};}
  function interactivePreferences(p){return {paper:p?.theme==="paper"?"ivory":["dark","night"].includes(p?.theme)?"dark":undefined,size:Number.isFinite(p?.size)?clamp(Math.round(p.size*100/21),80,155):undefined};}
  function merge(key,patch){try{const old=read(key);localStorage.setItem(key,JSON.stringify({...((old&&typeof old==="object"&&!Array.isArray(old))?old:{}),...patch}));return true;}catch{return false;}}
  window.BibliotecaStorage=Object.freeze({keys,read,position,publish,validPosition:valid,continuousPreferences,interactivePreferences,merge});
})();
