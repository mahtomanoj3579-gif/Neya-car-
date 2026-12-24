"use strict";
/* ============================ FORCED UPDATE ============================ */
const APP_VER="2.0.0";
const STORE_PAGE="https://darkrootstore.vercel.app/app.html?id=app_1795971106801_967", STORE_ID="app_1795971106801_967";
const STORE_API="https://mjhuwxmpbxmqgtfkqvsc.supabase.co/functions/v1/store-api/v1", STORE_KEY="";   // paste the DarkRoot Store API key here
const vnum=v=>String(v).replace(/^[^\d]*/,"").split(".").map(Number).reduce((a,n,i)=>a+(n||0)/Math.pow(1000,i),0);
let storeOff=0;
function showUpdate(ver,note,apk){ byId("updVer").textContent="v"+APP_VER+"  →  v"+ver; byId("updNote").textContent=note||"";
  byId("updBtn").onclick=()=>{ location.href=STORE_PAGE; }; byId("updApk").style.display=apk?"":"none"; byId("updApk").onclick=()=>{ if(apk) location.href=apk; }; byId("updScreen").classList.add("show"); }
window.__storeResult=function(code,body){ try{ if(code!==200) return; const j=JSON.parse(body); const list=Array.isArray(j.data)?j.data:(j.data?[j.data]:[]);
  const app=list.find(a=>a.id===STORE_ID);
  if(app&&app.version&&vnum(app.version)>vnum(APP_VER)){ showUpdate(app.version,app.changelog||app.whatsNew||"",app.download&&app.download.url); }
  else if(!app&&j.meta&&j.meta.hasMore){ storeOff+=100; AndroidBridge.storeGet(STORE_API+"/apps?limit=100&offset="+storeOff,STORE_KEY); } }catch(e){} };
function checkUpdate(){ if(!STORE_KEY||!window.AndroidBridge||!AndroidBridge.storeGet) return; storeOff=0; try{ AndroidBridge.storeGet(STORE_API+"/apps?limit=100&offset=0",STORE_KEY); }catch(e){} }
checkUpdate(); document.addEventListener("visibilitychange",()=>{ if(!document.hidden) checkUpdate(); });
try{ screen.orientation&&screen.orientation.lock&&screen.orientation.lock("landscape").catch(()=>{}); }catch(e){}
window.__bypass={SAVE:()=>SAVE,startRace:startRace,show:show,openGarage:openGarage};


/* ---- remote update command from the Game Control app (config/update: {ver, link, note, force}) ---- */
let remUpd=null;
async function checkRemoteUpdate(){ try{ if(typeof GATE_ON==="undefined"||!GATE_ON) return; const r=await fetch(gBase()+"/config/update.json",{cache:"no-store"}); if(!r.ok) return; const c=await r.json();
  if(!c||!c.ver||!c.link||!/^https?:\/\//.test(c.link)||vnum(c.ver)<=vnum(APP_VER)) return; remUpd=c; 
  byId("updVer").textContent="v"+APP_VER+"  →  v"+c.ver; byId("updNote").textContent=c.note||"";
  byId("updBtn").style.display="none"; byId("updApk").style.display=""; byId("updApk").textContent="⬇ DOWNLOAD NEW VERSION"; byId("updApk").onclick=()=>{ location.href=c.link; };
  byId("updLater").style.display=c.force===false?"":"none"; byId("updLater").onclick=()=>byId("updScreen").classList.remove("show");
  byId("updScreen").classList.add("show"); }catch(e){} }
