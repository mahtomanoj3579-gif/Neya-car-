"use strict";
/* ============================ GARAGE + PAINT SPIN ============================ */
let spinning=false, spinRot=0;
function renderGarage(){ renderCars(); applyCar();
  byId("garSw").innerHTML=PAINTS.map(p=>{ const own=SAVE.owned.indexOf(p.c)>=0; return `<div class="sw ${p.c===SAVE.color?"on":""} ${own?"":"lock"}" data-c="${p.c}" title="${p.n}" style="background:${p.c}"></div>`; }).join("")+`<div class="sep"></div>`+PREM.map(p=>{ const own=SAVE.owned.indexOf(p.c)>=0; return `<div class="sw prem ${p.c===SAVE.color?"on":""} ${own?"":"lock"}" data-c="${p.c}" title="${p.n} · 💎 ${p.d}" style="background:${p.c}"></div>`; }).join("");
  const sp=Math.min(100,55+SAVE.up.engine*4.5), hd=Math.min(100,52+SAVE.up.handling*4.8), bo=72;
  byId("garStats").innerHTML=[["TOP SPEED",sp],["HANDLING",hd],["BOOST",bo],["OWNED PAINTS",SAVE.owned.length/PAINTS.length*100]].map(a=>`<div class="stat"><span>${a[0]}</span><div class="b"><i style="width:${a[1]}%"></i></div></div>`).join("");
  const all=PAINTS.every(p=>SAVE.owned.indexOf(p.c)>=0); byId("spinBtn").classList.toggle("dis",all||spinning); byId("spinBtn").textContent=all?"ALL PAINTS OWNED":"SPIN · 🪙 "+fmt(spinCost());
}
let buyPrem="";
byId("garSw").addEventListener("click",e=>{ const x=e.target.closest(".sw"); if(!x) return; const c=x.dataset.c;
  if(SAVE.owned.indexOf(c)<0){ const pm=PREM.find(p=>p.c===c);
    if(pm){ if(buyPrem!==c){ buyPrem=c; toast("TAP AGAIN TO BUY "+pm.n+" · 💎 "+pm.d); setTimeout(()=>{ if(buyPrem===c) buyPrem=""; },3000); return; }
      buyPrem=""; if(SAVE.diamonds<pm.d){ toast("NEED 💎 "+pm.d+" — OPEN STORE",true); return; } SAVE.diamonds-=pm.d; SAVE.owned.push(c); SAVE.color=c; save(); renderTop(); if(viewer) viewer.setColor(c); if(gviewer) gviewer.setColor(c); renderGarage(); toast("🎉 "+pm.n+" PAINT BOUGHT"); return; }
    toast("LOCKED — WIN THIS COLOR IN THE SPIN",true); return; }
  SAVE.color=c; save(); if(viewer) viewer.setColor(c); if(gviewer) gviewer.setColor(c); renderGarage(); });
function drawSpin(){ const cv=byId("spinCv"),x=cv.getContext("2d"),R=cv.width/2,n=PAINTS.length,a=Math.PI*2/n; x.clearRect(0,0,cv.width,cv.height);
  PAINTS.forEach((p,i)=>{ const c0=-Math.PI/2+i*a-a/2, c1=c0+a; x.beginPath(); x.moveTo(R,R); x.arc(R,R,R-4,c0,c1); x.closePath(); x.fillStyle=p.c; x.fill(); x.strokeStyle="#ffb300"; x.lineWidth=5; x.stroke();
    x.save(); x.translate(R,R); x.rotate(i*a); x.fillStyle=(p.n==="WHITE"||p.n==="YELLOW"||p.n==="PINK")?"#111":"#fff"; x.font="900 30px Arial"; x.textAlign="center"; x.fillText(p.n,0,-R*.64); x.restore(); }); }
function openGarage(){ if(viewer) viewer.stop(); renderGarage(); byId("spinMsg").textContent=""; openM("mGarage");
  if(!gviewer&&window.Car3D&&Car3D.ok){ gviewer=Car3D.createViewer(byId("garCv")); if(gviewer) gviewer.dist=11.8; }
  applyCar();
  if(gviewer){ gviewer.setColor(SAVE.color); requestAnimationFrame(()=>gviewer.start()); } }
byId("spinBtn").addEventListener("click",()=>{
  if(spinning) return; if(PAINTS.every(p=>SAVE.owned.indexOf(p.c)>=0)) return;
  if(SAVE.coins<spinCost()){ toast("NEED 🪙 "+fmt(spinCost())+" — OPEN STORE",true); return; }
  SAVE.coins-=spinCost(); save(); renderTop(); spinning=true; renderGarage();
  const i=Math.floor(Math.random()*PAINTS.length), jitter=(Math.random()-.5)*30; spinRot+=360*6+((360-(spinRot%360))%360)-i*(360/PAINTS.length)+jitter;
  const cv=byId("spinCv"); cv.style.transform="rotate("+spinRot+"deg)"; byId("spinMsg").textContent="SPINNING...";
  setTimeout(()=>{ spinning=false; const p=PAINTS[i];
    if(SAVE.owned.indexOf(p.c)>=0){ SAVE.coins+=DUP_REFUND; byId("spinMsg").textContent="DUPLICATE "+p.n+" — REFUND 🪙 "+fmt(DUP_REFUND); toast("DUPLICATE — +"+fmt(DUP_REFUND)+" COINS BACK"); }
    else { SAVE.owned.push(p.c); SAVE.color=p.c; if(viewer) viewer.setColor(p.c); if(gviewer) gviewer.setColor(p.c); byId("spinMsg").textContent="🎉 YOU WON "+p.n+" PAINT!"; toast("🎉 NEW PAINT: "+p.n); }
    save(); renderTop(); renderGarage(); },4800); });
drawSpin();
