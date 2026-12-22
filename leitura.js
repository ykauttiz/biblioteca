(() => {
"use strict";
const root=document.documentElement, progress=document.querySelector("#reading-progress"), resume=document.querySelector("#reading-resume");
const key="biblioteca-continuous-v1";
let state={theme:"dark",size:21,chapter:"",offset:0};
try{const saved=JSON.parse(localStorage.getItem(key)||"null");if(saved&&typeof saved==="object")state={...state,...saved}}catch{}
const themes=["dark","paper","night"];
if(!themes.includes(state.theme))state.theme="dark";
state.size=Number.isFinite(state.size)?Math.max(17,Math.min(30,state.size)):21;
const sections=[...document.querySelectorAll("#plain-reader section")];
const save=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch{}};
function apply(){root.dataset.readingTheme=state.theme;root.style.setProperty("--reading-size",state.size+"px");document.querySelector("#reading-theme").textContent={dark:"Escuro",paper:"Papel",night:"Noite"}[state.theme];}
apply();
document.querySelector("#reading-theme").onclick=()=>{state.theme=themes[(themes.indexOf(state.theme)+1)%themes.length];apply();save()};
for(const [id,delta] of [["reading-smaller",-1],["reading-larger",1]])document.querySelector("#"+id).onclick=()=>{state.size=Math.max(17,Math.min(30,state.size+delta));apply();save()};
const previous=sections.find(s=>s.id===state.chapter), offset=Number.isFinite(state.offset)?Math.max(0,Math.min(1,state.offset)):0;
if(previous){resume.hidden=false;resume.onclick=()=>window.scrollTo(0,previous.getBoundingClientRect().top+scrollY+previous.offsetHeight*offset-90)}
let frame=0,timer=0;
function update(){frame=0;const total=root.scrollHeight-innerHeight;progress.value=total>0?Math.max(0,Math.min(100,scrollY/total*100)):0;const active=sections.find(s=>{const r=s.getBoundingClientRect();return r.top<=100&&r.bottom>100});if(active){state.chapter=active.id;state.offset=Math.max(0,Math.min(1,(100-active.getBoundingClientRect().top)/active.offsetHeight));clearTimeout(timer);timer=setTimeout(save,250)}}
addEventListener("scroll",()=>{if(!frame)frame=requestAnimationFrame(update)},{passive:true});addEventListener("resize",update);addEventListener("pagehide",save);update();
})();
