"use strict";
/* ============================ MY CONTROLS EDITOR ============================ */
const CTL_IDS=["wheelCtl","pedBrake","pedGas","raceNitroBtn","raceCamBtn","raceMusicBtn","racePauseBtn","raceExit","vcbar"];
const ctlEl=id=>id==="vcbar"?document.querySelector(".vcbar"):byId(id);
function ctlApply(map){ map=map||SAVE.ctl||{};
  CTL_IDS.forEach(id=>{ const el=ctlEl(id); if(!el) return; const p=map[id];
    if(p){ el.style.translate=p.x+"vh "+p.y+"vh"; el.style.scale=p.s; } else { el.style.translate=""; el.style.scale=""; } }); }
ctlApply();
let ctlOn=false, ctlWork={}, ctlSel="", ctlDrag=null;
const ctlGet=id=>ctlWork[id]||(ctlWork[id]={x:0,y:0,s:1});
function ctlMark(){ CTL_IDS.forEach(id=>{ const el=ctlEl(id); if(!el) return; el.classList.toggle("ctitem",ctlOn); el.classList.toggle("ctsel",ctlOn&&id===ctlSel); });
  const sl=byId("ctlSize"); sl.disabled=!ctlSel; sl.value=ctlSel?Math.round(ctlGet(ctlSel).s*100):100; }
function ctlOpen(){ closeM("mSet"); ctlOn=true; ctlWork=JSON.parse(JSON.stringify(SAVE.ctl||{})); ctlSel=""; show("s5"); byId("s5").classList.add("ctled"); ctlApply(ctlWork); ctlMark(); }
function ctlClose(){ ctlOn=false; byId("s5").classList.remove("ctled"); ctlMark(); ctlApply(); show("s3"); openSettings(); }
byId("setBody").addEventListener("click",e=>{ if(e.target.closest("#ctlBtn")) ctlOpen(); });
const ctlPick=t=>CTL_IDS.find(id=>{ const el=ctlEl(id); return el&&el.contains(t); });
byId("s5").addEventListener("pointerdown",e=>{ if(!ctlOn) return; const id=ctlPick(e.target); if(!id) return;
  e.preventDefault(); e.stopPropagation(); ctlSel=id; const p=ctlGet(id); ctlDrag={id:id,sx:e.clientX,sy:e.clientY,ox:p.x,oy:p.y}; ctlMark(); },true);
window.addEventListener("pointermove",e=>{ if(!ctlOn||!ctlDrag) return; const vh=innerHeight/100, p=ctlGet(ctlDrag.id);
  p.x=Math.round((ctlDrag.ox+(e.clientX-ctlDrag.sx)/vh)*10)/10; p.y=Math.round((ctlDrag.oy+(e.clientY-ctlDrag.sy)/vh)*10)/10; ctlApply(ctlWork); });
window.addEventListener("pointerup",()=>{ ctlDrag=null; });
window.addEventListener("pointercancel",()=>{ ctlDrag=null; });
byId("ctlSize").addEventListener("input",e=>{ if(!ctlSel) return; ctlGet(ctlSel).s=+e.target.value/100; ctlApply(ctlWork); });
byId("ctlReset").addEventListener("click",()=>{ ctlWork={}; ctlSel=""; ctlApply(ctlWork); ctlMark(); });
byId("ctlCancel").addEventListener("click",ctlClose);
byId("ctlSave").addEventListener("click",()=>{ SAVE.ctl=JSON.parse(JSON.stringify(ctlWork)); save(); ctlClose(); toast("✔ कंट्रोल सेव हो गए"); });
