"use strict";
/* ============================ BOOT ============================ */
renderTop();
try{ Lobby.init(); }catch(e){ console.warn(e); }
CarSync.start(); MusicSync.start();
try{ BypassRace.attract(byId("fxLoad")); }catch(e){ console.warn(e); }
(function loading(){
  const DURATION=10000,t0=Date.now(),fill=byId("loadFill"),txt=byId("loadTxt");
  const mb=b=>(b/1048576).toFixed(1);
  const iv=setInterval(()=>{ let p=Math.min(100,(Date.now()-t0)/DURATION*100); if(p>=100&&!(CarSync.done&&MusicSync.done)&&Date.now()-t0<80000) p=99; fill.style.width=p+"%"; txt.textContent="LOADING... "+Math.floor(p)+"%"+(CarSync.total>0&&!(CarSync.done&&MusicSync.done)?"  ·  ⬇ NEW DATA "+mb(Math.min(CarSync.loaded,CarSync.total))+" / "+mb(CarSync.total)+" MB ("+Math.min(100,Math.floor(CarSync.loaded/CarSync.total*100))+"%)":"");
    if(p>=100){ clearInterval(iv); setTimeout(goSplash,400); } },50); })();
let splashDone=false,splashTimer;
function goSplash(){ BypassRace.stopAttract(); show("s2"); window.__fx2(true); const f=byId("splashFill"); f.style.transition="width 3s linear"; requestAnimationFrame(()=>f.style.width="100%"); splashTimer=setTimeout(goHome,3000); }
function goHome(){ if(splashDone) return; splashDone=true; clearTimeout(splashTimer); window.__fx2(false); show("s3"); renderTop(); if(!SAVE.profile) setTimeout(openReg,300); }
byId("s2").addEventListener("click",goHome);
if(window.AndroidBridge){ byId("restoreBtn").style.display=""; byId("restoreBtn").addEventListener("click",()=>AndroidBridge.pickBackup()); }
