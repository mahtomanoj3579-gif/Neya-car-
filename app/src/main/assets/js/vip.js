"use strict";
/* ============================ VIP ============================ */
const VIP=[null,{c:5000,d:10},{c:20000,d:30},{c:60000,d:80},{c:150000,d:200},{c:400000,d:500}];
const VIP_NAME=["","BRONZE","SILVER","GOLD","PLATINUM","DIAMOND"];
const vipLv=()=>SAVE.vip||0, vipMult=()=>1+.2*vipLv(), vipDisc=c=>Math.round(c*(1-.08*vipLv()));
const PREM=[{n:"GOLD",c:"#ffc83d",d:150},{n:"NEON CYAN",c:"#00e5ff",d:120},{n:"ORANGE",c:"#ff6a00",d:100},{n:"SILVER",c:"#c4ccd4",d:100},{n:"LIME",c:"#9dff00",d:120}];
const today=()=>new Date().toISOString().slice(0,10);
function dailyReward(){ const v=vipLv(); return {c:200+v*800,d:v*3}; }
function openVip(){ renderVip(); openM("mVip"); }
function renderVip(){ const v=vipLv(), dr=dailyReward(), can=SAVE.lastDaily!==today();
  byId("vipBody").innerHTML=`<div class="vhero">${v?"👑 YOU ARE <b>VIP "+v+" · "+VIP_NAME[v]+"</b>":"BECOME A VIP DRIVER<b>👑 VIP</b>"}<span>🪙 +${v*20}% ENDLESS COINS · 🔧 −${v*8}% UPGRADE &amp; SPIN COST</span></div>
  <div class="vtier on" style="border-color:#6cf"><div class="vb">🎁</div><div class="vi">DAILY REWARD<small>🪙 ${fmt(dr.c)}${dr.d?" + 💎 "+dr.d:""} · ONCE A DAY${v?"":" · VIP = BIGGER"}</small></div><button class="btn gold ${can?"":"dis"}" id="vipDaily">${can?"CLAIM":"CLAIMED ✔"}</button></div>`+
  VIP.map((t,i)=>{ if(!t) return ""; const own=v>=i, nx=v+1===i;
    return `<div class="vtier ${own?"on":""} ${nx?"next":""}"><div class="vb">${"👑".repeat(Math.min(i,2))||"👑"}</div><div class="vi">VIP ${i} · ${VIP_NAME[i]}<small>+${i*20}% COINS · −${i*8}% COSTS · DAILY 🪙 ${fmt(200+i*800)} + 💎 ${i*3}</small></div>
    ${own?`<div class="meta" style="color:var(--gold)">ACTIVE ✔</div>`:nx?`<button class="btn gold" data-vipbuy="${i}">🪙 ${fmt(t.c)} + 💎 ${t.d}</button>`:`<div class="meta">🔒 UNLOCK VIP ${i-1} FIRST</div>`}</div>`; }).join("");
}
byId("vipBody").addEventListener("click",e=>{
  if(e.target.closest("#vipDaily")){ if(SAVE.lastDaily===today()) return; const r=dailyReward(); SAVE.coins+=r.c; SAVE.diamonds+=r.d; SAVE.lastDaily=today(); save(); renderTop(); renderVip(); toast("🎁 +"+fmt(r.c)+" 🪙"+(r.d?" +"+r.d+" 💎":"")); return; }
  const b=e.target.closest("[data-vipbuy]"); if(!b) return; const i=+b.dataset.vipbuy, t=VIP[i];
  if(SAVE.coins<t.c||SAVE.diamonds<t.d){ toast("NEED 🪙 "+fmt(t.c)+" + 💎 "+t.d+" — OPEN STORE",true); return; }
  SAVE.coins-=t.c; SAVE.diamonds-=t.d; SAVE.vip=i; save(); renderTop(); renderVip(); toast("👑 VIP "+i+" UNLOCKED!"); });
