"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], byId=id=>document.getElementById(id);

/* ============================ SAVE DATA ============================ */
const KEY="bypass_save_v2";
const DEFSET={steer:6,ret:6,accel:6,brake:6,auto:false,cam:0,sound:true,volume:7,music:true,musicVol:7,quality:"med",fps:false,unit:"kmh",vibrate:true,swap:false};
const DEF={profile:null,coins:0,diamonds:0,fuel:10,matches:0,wins:0,podiums:0,best:null,history:[],color:"#e10600",owned:["#e10600"],up:{engine:0,handling:0},vip:0,lastDaily:"",prem:[],cars:["mustang"],car:"mustang"};
let SAVE=(function(){ let o={}; try{ o=JSON.parse(localStorage.getItem(KEY)||"{}"); }catch(e){}
  return Object.assign({},JSON.parse(JSON.stringify(DEF)),o,{settings:Object.assign({},DEFSET,o.settings||{}),up:Object.assign({engine:0,handling:0},o.up||{})}); })();
if(!Array.isArray(SAVE.owned)||!SAVE.owned.length) SAVE.owned=["#e10600"]; if(SAVE.owned.indexOf(SAVE.color)<0) SAVE.color="#e10600";
let bkT=0;
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(SAVE)); }catch(e){} if(window.AndroidBridge&&SAVE.profile){ clearTimeout(bkT); bkT=setTimeout(()=>{ try{ AndroidBridge.saveBackup(JSON.stringify(SAVE)); }catch(e){} },1500); } };
window.__restore=function(txt){ try{ const o=JSON.parse(txt); if(!o||!o.profile) throw 0; SAVE=Object.assign({},JSON.parse(JSON.stringify(DEF)),o,{settings:Object.assign({},DEFSET,o.settings||{}),up:Object.assign({engine:0,handling:0},o.up||{})}); if(!Array.isArray(SAVE.owned)||!SAVE.owned.length) SAVE.owned=["#e10600"]; save(); closeM("mReg"); renderTop(); if(viewer) viewer.setColor(SAVE.color); toast("✔ DATA RESTORED: "+SAVE.profile.name); }catch(e){ toast("INVALID BACKUP FILE",true); } };
const hash=s=>{ let h=5381; for(let i=0;i<s.length;i++) h=((h<<5)+h+s.charCodeAt(i))>>>0; return h.toString(16); };
function levelInfo(m){ let lvl=1,need=3; while(m>=need){ m-=need; lvl++; need=3*lvl; } return {lvl:lvl,cur:m,need:need}; }   // 3, 6, 9, 12 ... matches per level
const fmt=n=>n.toLocaleString("en-IN");
const fmtT=t=>{ const m=Math.floor(t/60),s=t-m*60; return (m<10?"0":"")+m+":"+(s<10?"0":"")+s.toFixed(1); };
const PAINTS=[{n:"BLACK",c:"#1b1d21"},{n:"WHITE",c:"#f5f5f5"},{n:"BLUE",c:"#1e5bff"},{n:"YELLOW",c:"#ffb300"},{n:"GREEN",c:"#00c389"},{n:"PURPLE",c:"#a259ff"},{n:"PINK",c:"#ff6ec7"},{n:"RED",c:"#e10600"}];
const SPIN_COST=10000, DUP_REFUND=2000, spinCost=()=>vipDisc(SPIN_COST);
const meName=()=>SAVE.profile?SAVE.profile.name:"PLAYER";

/* ============================ UI helpers ============================ */
let toastT; function toast(msg,bad){ const t=byId("toast"); t.textContent=msg; t.className="toast show"+(bad?" bad":""); clearTimeout(toastT); toastT=setTimeout(()=>t.className="toast",2300); }
let gviewer=null;
const openM=id=>byId(id).classList.add("show"), closeM=id=>{ byId(id).classList.remove("show"); if(id==="mGarage"&&gviewer) gviewer.stop(); if(id==="mProf"&&typeof pviewer!=="undefined"&&pviewer) pviewer.stop(); };
function topbarHTML(full){ const L=levelInfo(SAVE.matches);
  return (full?`<div class="profile glass" data-act="profile"><div class="avatar ${vipLv()?"vip":""}">🧑‍🚀</div><div class="pinfo"><div class="pname ${vipLv()?"vip":""}">${vipLv()?"👑 ":""}${meName()}${vbHTML(SAVE.vb)}<em>${SAVE.club?"["+esc(SAVE.club)+"]":""}</em></div>
    <div class="lvl">LV ${L.lvl}<div class="xp"><i style="width:${L.cur/L.need*100}%"></i></div><span>${L.cur}/${L.need}</span></div></div></div>`:`<div></div>`)+
  `<div class="right"><div class="vipchip" data-act="vip">👑 ${vipLv()?"VIP "+vipLv():"VIP"}${SAVE.lastDaily!==today()?" 🎁":""}</div><div class="cur glass"><span class="ic">🪙</span>${fmt(SAVE.coins)}<span class="plus" data-act="shop">+</span></div>
   <div class="cur glass"><span class="ic">💎</span>${fmt(SAVE.diamonds)}<span class="plus" data-act="shop">+</span></div>
   <div class="cur glass"><span class="ic">⛽</span>${SAVE.fuel}/10<span class="plus" data-act="shop">+</span></div>
   <div class="iconbtn glass" data-act="settings">⚙️</div><div class="iconbtn glass" data-act="mail">✉️<span class="dot"></span></div>
   <div class="ping"><div class="bars"><i></i><i></i><i></i><i></i></div><span class="pv">24ms</span></div></div>`; }
function renderTop(){ $$("[data-topbar]").forEach(el=>{ el.innerHTML=topbarHTML(el.dataset.topbar==="home"); }); renderPanels(); }
document.addEventListener("click",e=>{ const a=e.target.closest("[data-act]"); if(!a) return;
  const k=a.dataset.act; if(k==="settings") openSettings(); else if(k==="shop") openShop(); else if(k==="vip") openVip(); else if(k==="profile") openProfile("me"); else if(k==="mail") toast("NO NEW MAIL"); });
$$(".modal").forEach(m=>{ const p=m.querySelector(".panel .x[data-close]"); if(!p) return; const b=document.createElement("div"); b.className="bkfix"; b.textContent="◀ BACK"; b.dataset.close=p.dataset.close; m.appendChild(b); });
$$("[data-close]").forEach(b=>b.addEventListener("click",()=>{ const id=b.dataset.close; closeM(id); if(id==="mCreate"||id==="mLobby") leaveRoom(); }));
setInterval(()=>$$(".pv").forEach(p=>p.textContent=(20+Math.random()*10|0)+"ms"),2500);

let viewer=null;
function show(id){
  $$(".screen").forEach(s=>s.classList.remove("active"));
  const el=byId(id); el.style.display="block"; void el.offsetWidth; el.classList.add("active"); $$(".screen:not(.active)").forEach(s=>s.style.display="");
  if(viewer){ if(id==="s3"&&side==="home") viewer.start(); else viewer.stop(); }
}

/* particles (splash only) */
(function(){ const c=byId("fx2"),x=c.getContext("2d"); let on=false; const fit=()=>{c.width=c.clientWidth;c.height=c.clientHeight}; fit(); addEventListener("resize",fit);
  const P=Array.from({length:60},()=>({x:Math.random(),y:Math.random(),r:Math.random()*2+.6,s:Math.random()*.0009+.0003,c:Math.random()>.5?"0,255,136":"0,229,255"}));
  window.__fx2=v=>{ on=v; if(v) draw(); };
  function draw(){ if(!on) return; x.clearRect(0,0,c.width,c.height); P.forEach(p=>{ p.y-=p.s*1.4; if(p.y<0){p.y=1;p.x=Math.random()} x.beginPath(); x.arc(p.x*c.width,p.y*c.height,p.r,0,7); x.fillStyle="rgba("+p.c+",.8)"; x.fill(); }); requestAnimationFrame(draw); } })();

/* V-Badge: switched ON/OFF per player from the Game Control app (users/<id>/vbadge) */
function vbHTML(on){ return on?'<b class="vbadge" title="Verified">✔</b>':""; }
