"use strict";
/* ============================ PLAYER PROFILE (Top Region #1 style) ============================ */
const uidOf=k=>10000000+parseInt(sha256(String(k)).slice(0,8),16)%90000000;
const topSpeedOf=(car,eng)=>Math.round(210+eng*14+((CARS.find(c=>c.id===car)||CARS[0]).sp)*600);
const driftOf=hd=>Math.round(40+hd*6);
const CARNAME={mustang:"MUSTANG",thar:"THAR 4x4",fortuner:"FORTUNER",m4:"M4 COUPE",m4w:"M4 WINTER",amg:"AMG GT",sto:"STO SUPER"};
function ownProfile(){
  const mt=SAVE.matches|0, L=levelInfo(mt), wins=SAVE.wins|0, pod=SAVE.podiums|0, played=mt+(SAVE.endless|0);
  const pr=SAVE.profile||{};
  return {name:meName(),club:SAVE.club||"",lvl:L.lvl,cur:L.cur,need:L.need,
    uid:(typeof GU!=="undefined"&&GU)?uidOf(GU.key):uidOf((pr.name||"x")+"|"+(pr.created||0)),
    wins:wins,matches:mt,podiums:pod,played:played,endless:SAVE.endless|0,bestKm:SAVE.bestKm||0,
    topSpeed:topSpeedOf(SAVE.car||"mustang",SAVE.up.engine|0),drift:driftOf(SAVE.up.handling|0),
    car:SAVE.car||"mustang",color:SAVE.color,cars:(SAVE.cars||["mustang"]).slice(),paints:(SAVE.owned||[]).length,
    coins:SAVE.coins|0,vip:vipLv(),score:wins*100+pod*30+played*5};
}
const BADGES=[
  {i:"🥇",n:"FIRST WIN",f:p=>p.wins>=1},{i:"🏆",n:"10 WINS",f:p=>p.wins>=10},{i:"🥉",n:"PODIUM x5",f:p=>p.podiums>=5},
  {i:"🏁",n:"10 RACES",f:p=>p.matches>=10},{i:"🎖",n:"50 RACES",f:p=>p.matches>=50},{i:"♾",n:"ENDLESS 5KM",f:p=>p.bestKm>=5},
  {i:"🚗",n:"3 CARS",f:p=>p.cars.length>=3},{i:"🎨",n:"5 PAINTS",f:p=>p.paints>=5},{i:"💰",n:"100K COINS",f:p=>p.coins>=100000},
  {i:"👑",n:"VIP",f:p=>p.vip>=1},{i:"⭐",n:"LEVEL 10",f:p=>p.lvl>=10},{i:"🔥",n:"TOP SPEED 300",f:p=>p.topSpeed>=300}];
let pviewer=null, PF={mode:"me",p:null,champ:null,rank:0,likes:0};

async function boardTop(n){ const r=await fetch(gBase()+'/board.json?orderBy=%22score%22&limitToLast='+n,{cache:"no-store"}); if(!r.ok) throw 0; const o=await r.json()||{};
  return Object.keys(o).filter(k=>o[k]&&o[k].p).map(k=>({key:k,score:o[k].score||0,p:o[k].p,likes:o[k].likes?Object.keys(o[k].likes).length:0})).sort((a,b)=>b.score-a.score); }

function copyText(t){ try{ if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(t); return true; } }catch(e){}
  try{ const x=document.createElement("textarea"); x.value=t; document.body.appendChild(x); x.select(); document.execCommand("copy"); x.remove(); return true; }catch(e){ return false; } }

function openProfile(mode){ PF.mode=mode||"me"; PF.tab="stats"; openM("mProf"); loadProfile(); }
async function loadProfile(){
  const own=PF.mode==="me"; PF.vb=false; PF.rank=0; PF.likes=0; PF.champ=null;
  PF.p=own?ownProfile():null; if(own) renderProfile(); else byId("pfName").textContent="LOADING…";
  if(!GATE_ON){ if(!own){ PF.p=ownProfile(); renderProfile(); toast("ONLINE LEADERBOARD NOT SET",true); } return; }
  try{ const top=await boardTop(50);
    if(own){ const i=GU?top.findIndex(t=>t.key===GU.key):-1; PF.rank=i>=0?i+1:(top.length>=50?51:top.length+1); PF.likes=i>=0?top[i].likes:0;
      if(i<0&&GU){ try{ const r=await fetch(gBase()+"/board/"+encodeURIComponent(GU.key)+"/likes.json"); const l=await r.json(); PF.likes=l?Object.keys(l).length:0; }catch(e){} } }
    else { if(!top.length){ PF.p=ownProfile(); PF.rank=1; renderProfile(); return; } PF.champ=top[0]; PF.p=top[0].p; PF.rank=1; PF.likes=top[0].likes; try{ const r=await fetch(gBase()+"/users/"+encodeURIComponent(top[0].key)+"/vbadge.json"); PF.vb=(await r.json())===true; }catch(e){ PF.vb=false; } }
  }catch(e){ if(!own){ PF.p=ownProfile(); toast("INTERNET REQUIRED",true); } }
  renderProfile();
}
function renderProfile(){
  const p=PF.p; if(!p) return; const own=PF.mode==="me", champ=PF.rank===1;
  byId("pfTabMe").classList.toggle("on",own); byId("pfTabTop").classList.toggle("on",!own);
  byId("pfName").innerHTML=(p.vip?"👑 ":"")+esc(p.name)+vbHTML(own?SAVE.vb:PF.vb);
  byId("pfClubTag").textContent=p.club?"["+p.club+"]":"[ — ]"; byId("pfClubIn").classList.toggle("hide",!own); byId("pfClubIn").value=p.club||"";
  byId("pfLvl").textContent=p.lvl; byId("pfXp").style.width=(p.need?p.cur/p.need*100:0)+"%"; byId("pfXpT").textContent=p.cur+"/"+p.need+" XP";
  byId("pfUid").textContent=p.uid;
  byId("pfLikes").textContent=fmt(PF.likes);
  const liked=PF.champ&&localStorage.getItem("car_liked_"+PF.champ.key); const rb=byId("pfRespect");
  rb.classList.toggle("dis",own||!PF.champ||!!liked||(GU&&PF.champ&&PF.champ.key===GU.key)); rb.textContent=own?"❤ RESPECT":(liked?"❤ SENT ✔":"❤ RESPECT");
  byId("pfCrown").classList.toggle("dim",!champ);
  byId("pfCrownT").textContent=champ?"TOP REGION #1":(PF.rank?"REGION RANK #"+(PF.rank>50?"50+":PF.rank):"UNRANKED");
  byId("pfBanner").innerHTML=champ?"🏆 LEADERBOARD · <b>#1</b> · "+fmt(p.score)+" PTS":"LEADERBOARD · <b>"+(PF.rank?"#"+(PF.rank>50?"50+":PF.rank):"—")+"</b> · "+fmt(p.score)+" PTS";
  byId("pfCar").textContent=CARNAME[p.car]||p.car;
  const wr=p.matches?Math.round(p.wins/p.matches*100):0;
  if(PF.tab==="stats"){
    byId("pfRight").innerHTML=`<div class="pf-stats"><div><b>${wr}%</b><span>WIN RATE</span></div><div><b>${p.topSpeed}</b><span>TOP SPEED KM/H</span></div><div><b>${p.drift}</b><span>DRIFT</span></div>
      <div><b>${p.wins}</b><span>WINS</span></div><div><b>${p.played}</b><span>RACES</span></div><div><b>${p.bestKm}</b><span>BEST KM</span></div></div>
      <div class="pf-sh">TROPHY &amp; BADGES</div><div class="pf-badges">${BADGES.map(b=>`<div class="pf-b ${b.f(p)?"on":""}" title="${b.n}"><i>${b.i}</i><small>${b.n}</small></div>`).join("")}</div>`;
  } else {
    byId("pfRight").innerHTML=`<div class="pf-sh">GARAGE · ${p.cars.length}/${CARS.length} UNLOCKED</div><div class="pf-cars">${CARS.map(c=>{ const on=p.cars.indexOf(c.id)>=0;
      return `<div class="pf-c ${on?"on":""} ${c.id===p.car?"cur":""}"><img src="${window.Car3D&&Car3D.ok?Car3D.thumb(c.id,p.color||"#e10600"):""}"><b>${c.n}</b><small>${on?(c.id===p.car?"✔ SELECTED":"UNLOCKED"):"🔒 LOCKED"}</small></div>`; }).join("")}</div>`; }
  byId("pfTabStats").classList.toggle("on",PF.tab==="stats"); byId("pfTabCars").classList.toggle("on",PF.tab==="cars");
  if(!pviewer&&window.Car3D&&Car3D.ok){ pviewer=Car3D.createViewer(byId("profCv")); if(pviewer) pviewer.dist=19; }
  if(pviewer){ pviewer.setModel(CARNAME[p.car]?p.car:"mustang"); pviewer.setColor(p.color||"#e10600"); pviewer.start&&pviewer.start(); }
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
byId("pfTabMe").addEventListener("click",()=>{ if(PF.mode!=="me") openProfile("me"); });
byId("pfTabTop").addEventListener("click",()=>{ if(PF.mode!=="top") openProfile("top"); });
byId("pfTabStats").addEventListener("click",()=>{ PF.tab="stats"; renderProfile(); });
byId("pfTabCars").addEventListener("click",()=>{ PF.tab="cars"; renderProfile(); });
byId("pfCopy").addEventListener("click",()=>{ copyText(String(PF.p.uid)); toast("UID COPIED ✔"); });
byId("pfClubIn").addEventListener("input",e=>{ const v=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,4); e.target.value=v; SAVE.club=v; PF.p.club=v; save(); byId("pfClubTag").textContent=v?"["+v+"]":"[ — ]"; });
byId("pfClubIn").addEventListener("change",()=>{ if(typeof reportStats==="function") reportStats(); });
byId("pfRespect").addEventListener("click",async()=>{ if(byId("pfRespect").classList.contains("dis")||!PF.champ||!GU) return;
  try{ const r=await fetch(gBase()+"/board/"+encodeURIComponent(PF.champ.key)+"/likes/"+encodeURIComponent(GU.key)+".json",{method:"PUT",body:"true"}); if(!r.ok) throw 0;
    localStorage.setItem("car_liked_"+PF.champ.key,"1"); PF.likes++; renderProfile(); toast("❤ RESPECT SENT"); }catch(e){ toast("TRY AGAIN",true); } });
