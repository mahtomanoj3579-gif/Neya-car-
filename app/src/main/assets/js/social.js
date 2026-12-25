"use strict";
/* ===== SOCIAL: UID friends, online status, squad invites, squad cars in lobby, friend profile, region top-3 ===== */
const SQ={host:null,members:{},vb:{}};
const ONLINE_MS=75000;
const pk=k=>encodeURIComponent(k);
const jget=async p=>{ try{ const r=await fetch(gBase()+p,{cache:"no-store"}); if(!r.ok) return null; return await r.json(); }catch(e){ return null; } };
const jput=(p,m,b)=>{ try{ return fetch(gBase()+p,{method:m,body:b===undefined?undefined:JSON.stringify(b)}); }catch(e){} };
const live=()=>typeof GATE_ON!=="undefined"&&GATE_ON&&typeof GU!=="undefined"&&GU;
SAVE.friends=SAVE.friends||[]; SAVE.hrs=SAVE.hrs||new Array(24).fill(0);

/* most-online hour (reported in stats, shown on the friend profile) */
function peakHour(){ const h=SAVE.hrs||[]; let b=-1,m=0; h.forEach((v,i)=>{ if(v>m){ m=v; b=i; } }); return b; }
const hourTxt=h=>{ if(h==null||h<0) return "—"; const f=x=>{ const a=x%24; return (a%12||12)+(a<12?" AM":" PM"); }; return f(h)+" – "+f(h+1); };

/* ---- heartbeat: presence, uid index, hour counter, invites, squad ---- */
function beat(){ if(!live()||document.hidden) return; jput("/presence/"+pk(GU.key)+".json","PUT",Date.now()); }
setInterval(()=>{ if(document.hidden) return; SAVE.hrs[new Date().getHours()]++; if(Math.random()<.2) save(); },60000);
function regUid(){ if(!live()) return; jput("/uids/"+uidOf(GU.key)+".json","PUT",{k:GU.key,name:meName()}); }

/* ---- region top 3 strip on the lobby ---- */
const MED=["🥇","🥈","🥉"];
async function loadRegTop(){ if(!live()) return; try{ const t=await boardTop(3); const vbs=await Promise.all(t.map(x=>jget("/users/"+pk(x.key)+"/vbadge.json")));
  [0,1,2].forEach(i=>{ const e=byId("rt"+(i+1)), x=t[i]; e.innerHTML=x?`${MED[i]} ${esc(x.p.name||"—")}${vbHTML(vbs[i]===true)}`:`${MED[i]} —`; }); }catch(e){} }
byId("regTop").addEventListener("click",()=>{ if(typeof openProfile==="function") openProfile("top"); });

/* ---- friends panel ---- */
async function friendInfo(f){ const [pr,st,vb]=await Promise.all([jget("/presence/"+pk(f.k)+".json"),jget("/users/"+pk(f.k)+"/stats.json"),jget("/users/"+pk(f.k)+"/vbadge.json")]);
  f.on=!!pr&&Date.now()-pr<ONLINE_MS; f.lvl=st&&st.lvl?st.lvl:1; f.vb=vb===true; return f; }
async function openFr(){ openM("mFr"); byId("frMsg").textContent=""; byId("frMy").textContent=live()?"MY UID: "+uidOf(GU.key):""; renderFr(); await Promise.all(SAVE.friends.map(friendInfo)); renderFr(); }
function renderFr(){ const L=byId("frList"); const inSq=SQ.host&&Object.keys(SQ.members).length>0; byId("sqLeave").style.display=inSq?"":"none";
  L.innerHTML=SAVE.friends.map((f,i)=>`<div class="frrow"><div class="fav" data-p="${i}">🧑‍🚀</div><div class="fnm" data-p="${i}"><b>${esc(f.name)}${vbHTML(f.vb)}</b><small>LV ${f.lvl||1} · UID ${f.uid}</small></div><div class="fst ${f.on?"on":""}">${f.on===undefined?"…":f.on?"● ONLINE":"○ OFFLINE"}</div><button class="btn sm fpl" data-i="${i}" ${f.on?"":"disabled"}>＋</button><span class="fdel" data-d="${i}">✕</span></div>`).join("")||'<div class="frempty">ऊपर UID डालकर दोस्त जोड़ो</div>';
  L.querySelectorAll("[data-p]").forEach(e=>e.onclick=()=>openFp(SAVE.friends[+e.dataset.p]));
  L.querySelectorAll(".fpl").forEach(b=>b.onclick=()=>sendInvite(SAVE.friends[+b.dataset.i]));
  L.querySelectorAll(".fdel").forEach(b=>b.onclick=()=>{ SAVE.friends.splice(+b.dataset.d,1); save(); renderFr(); }); }
byId("frAdd").addEventListener("click",async()=>{ const m=byId("frMsg"); m.style.color=""; if(!live()){ m.textContent="इंटरनेट/लॉगिन चाहिए"; return; }
  const u=byId("frUid").value.trim(); if(!/^\d{8}$/.test(u)){ m.textContent="8 अंकों की UID डालें"; return; } if(+u===uidOf(GU.key)){ m.textContent="यह आपकी अपनी UID है"; return; }
  if(SAVE.friends.some(f=>f.uid==u)){ m.textContent="पहले से जुड़ा है"; return; }
  m.textContent="खोज रहे हैं..."; const r=await jget("/uids/"+u+".json"); if(!r||!r.k){ m.textContent="यह UID नहीं मिली"; return; }
  const f={uid:+u,k:r.k,name:r.name||"PLAYER"}; SAVE.friends.push(f); save(); byId("frUid").value=""; m.style.color="#7dffa8"; m.textContent=f.name+" जुड़ गया ✔"; renderFr(); friendInfo(f).then(renderFr); });
byId("frUid").addEventListener("keydown",e=>{ if(e.key==="Enter") byId("frAdd").click(); });

/* ---- friend profile (level, days, matches, name, peak online hour, UID — no cars) ---- */
async function openFp(f){ if(!f) return; openM("mFp"); byId("fpBody").innerHTML='<h3>PROFILE</h3><div class="frempty">लोड हो रहा है...</div>';
  const [st,cr,vb,pr]=await Promise.all([jget("/users/"+pk(f.k)+"/stats.json"),jget("/users/"+pk(f.k)+"/createdAt.json"),jget("/users/"+pk(f.k)+"/vbadge.json"),jget("/presence/"+pk(f.k)+".json")]);
  st&&0; const s=st||{}, days=cr?Math.max(1,Math.ceil((Date.now()-cr)/864e5)):"—", on=!!pr&&Date.now()-pr<ONLINE_MS;
  byId("fpBody").innerHTML=`<div class="fpv">${vb===true?'<img class="vbadge fpbig" src="vbadge.png" alt="V">':""}</div><h3 class="fpn">${esc(f.name)}</h3>
   <div class="fpst ${on?"on":""}">${on?"● ONLINE":"○ OFFLINE"}</div>
   <div class="fpg"><div><b>${s.lvl||1}</b><small>LEVEL</small></div><div><b>${days}</b><small>DAYS PLAYING</small></div><div><b>${s.played||0}</b><small>MATCHES</small></div><div><b>${hourTxt(s.peak)}</b><small>MOST ONLINE</small></div></div>
   <div class="fpuid">UID <b>${f.uid}</b> <span id="fpCp">📋</span></div>${f.on||on?'<button class="btn full" id="fpInv">SEND SQUAD REQUEST</button>':""}${SQ.members[f.k]&&isLead()?'<button class="btn full cyan" id="fpLead" style="margin-top:1vh">👑 GIVE LEAD (START का हक़ दें)</button>':""}`;
  const gl=byId("fpLead"); if(gl) gl.onclick=async()=>{ await jput("/squad/"+pk(SQ.host)+"/~lead.json","PUT",f.k); SQ.lead=f.k; closeM("mFp"); renderSquad(); toast("लीड दे दी → "+f.name); };
  const c=byId("fpCp"); if(c) c.onclick=()=>{ copyText(String(f.uid)); toast("UID COPIED"); }; const b=byId("fpInv"); if(b) b.onclick=()=>{ sendInvite(f); closeM("mFp"); }; }

/* ---- invites + squad ---- */
async function sendInvite(f){ if(!live()){ toast("INTERNET REQUIRED",true); return; } if(Object.keys(SQ.members).length>=4&&SQ.host===GU.key){ toast("SQUAD FULL (4)",true); return; }
  if(!SQ.host){ SQ.host=GU.key; await pushMe(); }
  await jput("/invites/"+pk(f.k)+".json","POST",{from:GU.key,name:meName(),uid:uidOf(GU.key),host:SQ.host,at:Date.now()}); toast("REQUEST SENT → "+f.name.toUpperCase()); }
let handled={}; let curInv=null;
async function pollInv(){ if(!live()||document.hidden) return; const o=await jget("/invites/"+pk(GU.key)+".json"); if(!o) return;
  const ids=Object.keys(o).filter(i=>o[i]&&Date.now()-o[i].at<180000&&!handled[i]).sort((a,b)=>o[b].at-o[a].at);
  Object.keys(o).forEach(i=>{ if(o[i]&&Date.now()-o[i].at>=180000) jput("/invites/"+pk(GU.key)+"/"+i+".json","DELETE"); });
  if(!ids.length||curInv) return; const id=ids[0]; curInv={id:id,m:o[id]}; byId("invTxt").textContent="🏁 "+o[id].name+" ने आपको स्क्वाड में बुलाया"; byId("invPop").classList.add("show"); }
function endInv(acc){ if(!curInv) return; const {id,m}=curInv; handled[id]=1; jput("/invites/"+pk(GU.key)+"/"+id+".json","DELETE"); curInv=null; byId("invPop").classList.remove("show");
  if(acc){ SQ.host=m.host||m.from; pushMe().then(pollSquad); toast("SQUAD जॉइन किया ✔"); } }
byId("invYes").addEventListener("click",()=>endInv(true)); byId("invNo").addEventListener("click",()=>endInv(false));
const meCar=()=>({name:meName(),car:SAVE.car||"mustang",color:SAVE.color,lvl:levelInfo(SAVE.matches).lvl,at:Date.now()});
async function pushMe(){ if(!live()||!SQ.host) return; await jput("/squad/"+pk(SQ.host)+"/"+pk(GU.key)+".json","PUT",meCar()); }
async function pollSquad(){ if(!live()||!SQ.host||document.hidden) return; await pushMe(); const o=await jget("/squad/"+pk(SQ.host)+".json")||{};
  const m={}; Object.keys(o).forEach(k=>{ if(k[0]!=="~"&&o[k]&&Date.now()-o[k].at<25000) m[k]=o[k]; }); SQ.lead=o["~lead"]&&m[o["~lead"]]?o["~lead"]:SQ.host; sqGo(o["~go"]); if(!m[GU.key]&&SQ.host!==GU.key){ /* host dissolved */ }
  SQ.members=m; for(const k of Object.keys(m)) if(SQ.vb[k]===undefined&&k!==GU.key) SQ.vb[k]=(await jget("/users/"+pk(k)+"/vbadge.json"))===true; renderSquad(); if(typeof vcSync==="function") vcSync(); }
function leaveSquad(){ if(live()&&SQ.host) jput("/squad/"+pk(SQ.host)+"/"+pk(GU.key)+".json","DELETE"); SQ.host=null; SQ.members={}; renderSquad(); renderFr(); if(typeof vcStop==="function") vcStop(); }
byId("sqLeave").addEventListener("click",leaveSquad);
const isLead=()=>!!SQ.host&&(SQ.lead||SQ.host)===GU.key;
function renderSquad(){ const others=Object.keys(SQ.members).filter(k=>live()&&k!==GU.key), sqm=others.length>0, W=31;
  byId("s3").classList.toggle("sqmode",sqm);
  const list=sqm?["me"].concat(others):others; if(sqm&&list.length<4) list.push("+");
  const n=list.length;
  for(let i=0;i<4;i++){ const e=byId("sq"+i); e.style.left=e.style.right=e.style.top="";
    const k=sqm?list[i]:(i<3?others[i]:null);
    if(sqm&&k){ e.style.left="calc(50% + "+((i-(n-1)/2)*W-W/2)+"vh)"; }
    if(!k){ if(i<3&&!sqm){ e.innerHTML='<div class="holo">＋</div><div class="sqname"><small>INVITE</small></div>'; e.className="sqslot"; e.onclick=openFr; } else { e.innerHTML=""; e.className="sqslot off"; e.onclick=null; } continue; }
    if(k==="+"){ e.innerHTML='<div class="holo">＋</div><div class="sqname"><small>INVITE</small></div>'; e.className="sqslot"; e.onclick=openFr; continue; }
    const mine=k==="me", kk=mine?GU.key:k, m=mine?meCar():SQ.members[k]; let img=""; try{ img=Car3D.thumb(m.car,m.color); }catch(x){}
    const vb=mine?!!SAVE.vb:SQ.vb[k], lead=(SQ.lead||SQ.host)===kk;
    e.innerHTML=`<img src="${img}" alt=""><div class="sqname"><b>${esc(m.name)}${vbHTML(vb)}${lead?" 👑":""}</b><small>LV ${m.lvl||1} <i class="mic" data-k="${kk}">${vcIcon(kk)}</i></small></div>`;
    e.className="sqslot has"+(mine?" me":""); e.onclick=mine?null:()=>{ const f=SAVE.friends.find(x=>x.k===k); openFp(f||{k:k,name:m.name,uid:uidOf(k)}); }; }
  if(sqm&&window.VC&&!VC.on&&!VC.denied&&typeof vcStart==="function") vcStart(true); }
const vcIcon=k=>{ if(!window.VC) return "🔈"; if(k===GU.key) return VC.on&&VC.mic?"🎤":"🔇"; return VC.peers[k]?"🎤":"🔈"; };

/* ---- squad start: leader creates a real room, everybody auto-joins and races together ---- */
let goDone=0, goBusy=false;
async function squadStart(){ const others=Object.keys(SQ.members).filter(k=>k!==GU.key); if(!live()||!SQ.host||!others.length) return false;
  if(!isLead()){ toast("👑 लीडर START करेगा — या लीडर आपको लीड दे",true); return true; }
  if(goBusy) return true; goBusy=true; const n=Math.min(4,others.length+1);
  try{ toast("स्क्वाड रेस बन रही है…"); leaveRoom(); room=await Net.create(myInfo(),n,0,Math.max(0,4-n)); wireRoom(room,true);
    await jput("/squad/"+pk(SQ.host)+"/~go.json","PUT",{code:room.code,at:Date.now(),by:GU.key});
    const t0=Date.now(); while(room&&room.players.length<n&&Date.now()-t0<15000) await new Promise(r=>setTimeout(r,500));
    const r=room; if(!r||r.players.length<2){ toast("कोई दोस्त जुड़ नहीं पाया",true); leaveRoom(); goBusy=false; return true; }
    const bn=BOT_POOL.slice().sort(()=>Math.random()-.5).slice(0,r.bots||0), msg=r.startRace(bn);
    startRace({room:r,bots:bn,noTraffic:true,fee:0,payers:r.players.length,seed:msg.seed,peers:r.players.filter(p=>p.id!==me.id)});
  }catch(e){ toast("रूम नहीं बन पाया",true); }
  goBusy=false; return true; }
async function sqGo(g){ if(!g||!g.code||g.by===GU.key||goDone===g.at||Date.now()-g.at>20000||goBusy) return; goDone=g.at; goBusy=true;
  try{ leaveRoom(); toast("लीडर ने रेस शुरू की — जुड़ रहे हैं…"); const r=await Net.join(myInfo(),g.code); room=r; wireRoom(room,false); }catch(e){ toast("रेस से जुड़ नहीं पाए",true); }
  goBusy=false; }

/* ---- timers ---- */
function socialStart(){ regUid(); beat(); loadRegTop(); }
setInterval(beat,30000); setInterval(pollInv,8000); setInterval(()=>{ if(SQ.host) pollSquad(); },2500); setInterval(loadRegTop,120000);
setTimeout(()=>{ renderSquad(); socialStart(); },7000);
