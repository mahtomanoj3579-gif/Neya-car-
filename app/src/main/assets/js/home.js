"use strict";
/* ============================ HOME PANELS ============================ */
let side="home";
function renderPanels(){
  const L=levelInfo(SAVE.matches), rate=SAVE.matches?Math.round(SAVE.wins/SAVE.matches*100):0;
  byId("panelTrophy").innerHTML=`<h3>TROPHY ROOM</h3><div style="display:flex;gap:3vh;align-items:center"><div class="bigtrophy" style="flex:0 0 28%">🏆<small>${SAVE.wins}</small><div style="font-size:1.6vh;letter-spacing:.4vh;color:#a9c9bd;font-weight:700">TROPHIES WON</div></div>
   <div class="tgrid" style="flex:1"><div class="tstat"><b>${SAVE.matches}</b><span>MATCHES PLAYED</span></div><div class="tstat"><b>${SAVE.wins}</b><span>MATCHES WON</span></div><div class="tstat"><b>${rate}%</b><span>WIN RATE</span></div>
   <div class="tstat"><b>${SAVE.podiums}</b><span>PODIUMS</span></div><div class="tstat"><b>${SAVE.best==null?"--":fmtT(SAVE.best)}</b><span>BEST TIME</span></div><div class="tstat"><b>${L.lvl}</b><span>LEVEL</span></div></div></div>`;
  const ups=[["engine","🔥 ENGINE","+2% top speed per level"],["handling","🎯 HANDLING","+ steering grip per level"]];
  byId("panelUpg").innerHTML=`<h3>UPGRADES</h3>`+ups.map(u=>{ const lv=SAVE.up[u[0]], cs=upCost(lv);
    return `<div class="upgrow"><div style="flex:1">${u[1]} <span style="color:var(--g)">LV ${lv}/${UP_MAX}</span><small>${u[2]}</small><div class="lv">${Array.from({length:UP_MAX},(_,i)=>`<i class="${i<lv?"f":""}"></i>`).join("")}</div></div>
    <button class="btn ${lv>=UP_MAX?"dis":""}" data-up="${u[0]}">${lv>=UP_MAX?"MAX":"🪙 "+fmt(cs.c)+(cs.d?" + 💎 "+cs.d:"")}</button></div>`; }).join("")+`<div class="meta" style="margin-top:1vh">LEVELS 6–10 NEED 💎 DIAMONDS TOO</div>`;
}
const UP_MAX=10, upCost=lv=>({c:vipDisc(lv<5?500*(lv+1):2500+(lv-4)*1000),d:lv<5?0:(lv-4)*5});
byId("panelUpg").addEventListener("click",e=>{ const b=e.target.closest("[data-up]"); if(!b) return; const k=b.dataset.up, lv=SAVE.up[k], cs=upCost(lv);
  if(lv>=UP_MAX) return; if(SAVE.coins<cs.c){ toast("NOT ENOUGH COINS — OPEN STORE",true); return; } if(SAVE.diamonds<cs.d){ toast("NEED 💎 "+cs.d+" DIAMONDS — OPEN STORE",true); return; }
  SAVE.coins-=cs.c; SAVE.diamonds-=cs.d; SAVE.up[k]++; save(); renderTop(); toast("UPGRADED! LV "+SAVE.up[k]); });
function selectSide(k){
  if(k==="store"){ openShop(); return; } if(k==="inventory"){ openGarage(); return; } if(k==="guild"){ openProfile("me"); return; } if(k==="mail"){ toast("NO NEW MAIL"); return; } if(k==="board"){ openProfile("top"); return; } if(k==="pass"){ openVip(); return; } if(k==="friends"){ openFriends(); return; } if(k==="garage"){ openGarage(); return; }
  side=(side===k)?"home":k; const h=side==="home"; $$(".side").forEach(x=>x.classList.toggle("on",x.dataset.side===side));
  byId("carCv").classList.toggle("hide",!h); byId("showroom").classList.toggle("hide",!h); byId("beam").classList.toggle("hide",!h);
  byId("panelTrophy").classList.toggle("hide",side!=="trophy"); byId("panelUpg").classList.toggle("hide",side!=="upgrades"); byId("panelBack").classList.toggle("hide",h);
  if(viewer){ if(h) viewer.start(); else viewer.stop(); }
}
$$(".side").forEach(s=>s.addEventListener("click",()=>selectSide(s.dataset.side)));
byId("panelBack").addEventListener("click",()=>{ if(side!=="home") selectSide(side); });

byId("modeChange").addEventListener("click",()=>show("s4"));
byId("micB").addEventListener("click",e=>{ e.target.classList.toggle("off"); e.target.textContent=e.target.classList.contains("off")?"🔇":"🎤"; });
byId("spkB").addEventListener("click",e=>{ e.target.classList.toggle("off"); e.target.style.opacity=e.target.classList.contains("off")?.4:1; });
