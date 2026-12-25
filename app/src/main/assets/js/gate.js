"use strict";
/* ============================ LOGIN + ADMIN CONTROL (Firebase Realtime DB) ============================
   First open: name + email + password -> instant login, game opens at once.
   After that the game opens straight away; ban / adjustments / stats run in the background.            */
const DB_URL = "https://car-racing-game-2890b-default-rtdb.firebaseio.com";     // your Firebase Realtime Database URL

const GATE_ON = /^https:\/\//.test(DB_URL);
const GK = "car_gate_v2";
function sha256(str){
  const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const b=unescape(encodeURIComponent(str)), l=b.length, w=[]; for(let i=0;i<l;i++) w[i>>2]|=b.charCodeAt(i)<<(24-(i%4)*8);
  w[l>>2]|=0x80<<(24-(l%4)*8); const N=(((l+8)>>6)+1)*16; for(let i=0;i<N;i++) w[i]=w[i]|0; w[N-1]=l*8;
  let h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const R=(x,n)=>(x>>>n)|(x<<(32-n));
  for(let o=0;o<w.length;o+=16){ const m=w.slice(o,o+16), a=h.slice();
    for(let i=16;i<64;i++){ const s0=R(m[i-15],7)^R(m[i-15],18)^(m[i-15]>>>3), s1=R(m[i-2],17)^R(m[i-2],19)^(m[i-2]>>>10); m[i]=(m[i-16]+s0+m[i-7]+s1)|0; }
    let [A,B,C,D,E,F,G,H]=a;
    for(let i=0;i<64;i++){ const S1=R(E,6)^R(E,11)^R(E,25), ch=(E&F)^(~E&G), t1=(H+S1+ch+K[i]+m[i])|0, S0=R(A,2)^R(A,13)^R(A,22), mj=(A&B)^(A&C)^(B&C), t2=(S0+mj)|0; H=G;G=F;F=E;E=(D+t1)|0;D=C;C=B;B=A;A=(t1+t2)|0; }
    h=[(h[0]+A)|0,(h[1]+B)|0,(h[2]+C)|0,(h[3]+D)|0,(h[4]+E)|0,(h[5]+F)|0,(h[6]+G)|0,(h[7]+H)|0]; }
  return h.map(x=>("00000000"+(x>>>0).toString(16)).slice(-8)).join("");
}

const gKey=e=>e.trim().toLowerCase().replace(/[.#$\[\]\/]/g,",");
const gHash=(e,p)=>sha256("car-racing|"+e.trim().toLowerCase()+"|"+p);
const gBase=()=>DB_URL.replace(/\/+$/,"");
const gUrl=(k,sub)=>gBase()+"/users/"+encodeURIComponent(k)+(sub?"/"+sub:"")+".json";
const $g=id=>document.getElementById(id);
const gMsg=(t,c)=>{ const m=$g("gMsg"); m.textContent=t; m.className=c||""; };
let gameStarted=false, GU=null;       // GU = logged-in user {key,email,name,ph}

function startGame(){ if(gameStarted) return; gameStarted=true; $g("gate").classList.add("hide");
  const s=document.createElement("script"); s.src="js/boot.js"; document.body.appendChild(s); showBroadcast(); if(typeof loadShopCfg==="function") loadShopCfg(); checkRemoteUpdate(); setTimeout(checkRemoteUpdate,5000); setTimeout(checkRemoteUpdate,25000); }

async function gFetch(k){ const r=await fetch(gUrl(k),{cache:"no-store"}); if(!r.ok) throw new Error("http "+r.status); return r.json(); }
const isBanned=u=>u&&u.status==="banned"&&!(u.banUntil>0&&Date.now()>u.banUntil);

/* ---------- suspended screen with live countdown ---------- */
let banTimer=0;
const setBanFlag=u=>localStorage.setItem(GK+"_ban",JSON.stringify({banReason:u.banReason||"",banUntil:u.banUntil||0,status:"banned"}));
function showBan(u){ setBanFlag(u);
  $g("gate").classList.remove("hide"); $g("gForm").classList.add("hide"); $g("gBan").classList.remove("hide");
  $g("gBanWhy").textContent=u.banReason?("कारण / Reason: "+u.banReason):"";
  clearInterval(banTimer);
  const tick=()=>{ const el=$g("gBanLeft");
    if(u.banUntil>0){ let s=Math.floor((u.banUntil-Date.now())/1000); if(s<=0){ clearInterval(banTimer); el.textContent="UNBANNED… खुल रहा है"; localStorage.removeItem(GK+"_ban"); setTimeout(()=>location.reload(),800); return; }
      const d=Math.floor(s/86400); s%=86400; const h=Math.floor(s/3600); s%=3600; const m=Math.floor(s/60); s%=60;
      el.textContent=(d?d+" दिन  ":"")+String(h).padStart(2,"0")+":"+String(m).padStart(2,"0")+":"+String(s).padStart(2,"0")+"  बाकी / left"; }
    else el.textContent="हमेशा के लिए / PERMANENT"; };
  tick(); banTimer=setInterval(tick,1000);
  const poll=setInterval(async()=>{ try{ const x=await gFetch(GU.key); if(!isBanned(x)){ clearInterval(poll); localStorage.removeItem(GK+"_ban"); location.reload(); } }catch(e){} },30000);
}

/* ---------- login / register ---------- */
async function gLogin(name,email,pass){
  if(!name||name.trim().length<2){ gMsg("अपना नाम डालें / ENTER YOUR NAME","bad"); return; }
  if(!/^\S+@\S+$/.test(email.trim())){ gMsg("सही ईमेल डालें / ENTER A VALID EMAIL","bad"); return; }
  if(!pass||pass.length<3){ gMsg("पासवर्ड डालें / ENTER A PASSWORD","bad"); return; }
  gMsg("लॉगिन हो रहा है… LOGGING IN","");
  let k=gKey(email); const ph=gHash(email,pass); let u;
  try{ u=await gFetch(k);
    if(!u||u.ph!==ph){ const al=await (await fetch(gBase()+"/alias/"+encodeURIComponent(k)+".json",{cache:"no-store"})).json();
      if(al){ const u2=await gFetch(al); if(u2&&(u2.ph===ph||!u)){ k=al; u=u2; } } }
    if(!u){ u={name:name.trim(),email:email.trim().toLowerCase(),ph:ph,status:"active",banReason:"",banUntil:0,createdAt:Date.now(),lastLogin:Date.now()};
      const r=await fetch(gUrl(k),{method:"PUT",body:JSON.stringify(u)}); if(!r.ok) throw new Error("put "+r.status); }
  }catch(e){ gMsg("इंटरनेट चाहिए / INTERNET REQUIRED","bad"); return; }
  if(u.ph!==ph){ gMsg("इस ईमेल का पासवर्ड गलत है / WRONG PASSWORD FOR THIS EMAIL","bad"); return; }
  GU={key:k,email:u.email,name:u.name||name.trim(),ph:ph};
  localStorage.setItem(GK,JSON.stringify(GU));
  if(isBanned(u)){ showBan(u); return; }
  if(!SAVE.profile){ SAVE.profile={name:GU.name,pass:hash(pass),created:Date.now()}; save(); }
  gMsg("✔","ok"); afterLogin(u); startGame();
}

/* ---------- background services: adjustments, stats, ban watch ---------- */
function afterLogin(u){ applyAdj(u); try{ checkRemoteUpdate(); loadMail(); socialStart(); }catch(e){} setTimeout(reportStats,3000); setInterval(reportStats,60000); setInterval(watch,120000);
  try{ fetch(gUrl(GU.key,"lastLogin"),{method:"PUT",body:String(Date.now())}); }catch(e){}
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) reportStats(true); }); }
async function watch(){ try{ const u=await gFetch(GU.key); if(!u) return; if(u.ph!==GU.ph) return; if(isBanned(u)){ setBanFlag(u); alert("आपकी आईडी सस्पेंड कर दी गई है"); location.reload(); return; } applyAdj(u); checkRemoteUpdate(); loadMail(); }catch(e){} }
function applyAdj(u){
  if(u){ const v=!!u.vbadge; if(!!SAVE.vb!==v){ SAVE.vb=v; save(); try{ renderTop(); }catch(e){} } }
  const adj=u&&u.adj; if(!adj) return; const lk="car_adj_"+GU.key; const last=Math.max(+localStorage.getItem(lk)||0,+u.applied||0);
  const list=Object.keys(adj).map(i=>adj[i]).filter(a=>a&&a.at>last).sort((a,b)=>a.at-b.at); if(!list.length) return;
  let dc=0,dd=0; list.forEach(a=>{ const c=+a.coins||0, d=+a.diamonds||0; SAVE.coins=Math.max(0,SAVE.coins+c); SAVE.diamonds=Math.max(0,SAVE.diamonds+d); dc+=c; dd+=d; });
  const at=list[list.length-1].at; localStorage.setItem(lk,String(at)); save(); try{ renderTop(); }catch(e){}
  try{ toast("🎁 ADMIN: "+(dc?(dc>0?"+":"")+dc+" 🪙 ":"")+(dd?(dd>0?"+":"")+dd+" 💎":"")); }catch(e){}
  try{ fetch(gUrl(GU.key,"applied"),{method:"PUT",body:String(at)}); }catch(e){} reportStats();
}
function reportStats(keep){
  if(!GU) return;
  const cars=(SAVE.cars||["mustang"]).map(id=>({id:id,at:(SAVE.carAt&&SAVE.carAt[id])||0}));
  const st={peak:(typeof peakHour==="function"?peakHour():-1),coins:SAVE.coins|0,diamonds:SAVE.diamonds|0,fuel:SAVE.fuel|0,vip:SAVE.vip|0,played:(SAVE.matches|0)+(SAVE.endless|0),matches:SAVE.matches|0,wins:SAVE.wins|0,podiums:SAVE.podiums|0,endless:SAVE.endless|0,bestKm:SAVE.bestKm||0,car:SAVE.car||"mustang",cars:cars,paints:(SAVE.owned||[]).length,ver:(typeof APP_VER!=="undefined"?APP_VER:""),updatedAt:Date.now()};
  if(typeof ownProfile==="function"){ const p=ownProfile(); Object.assign(st,{club:p.club,lvl:p.lvl,topSpeed:p.topSpeed,drift:p.drift,uid:p.uid});
    try{ fetch(gBase()+"/board/"+encodeURIComponent(GU.key)+".json",{method:"PATCH",body:JSON.stringify({score:p.score,p:p}),keepalive:!!keep}); }catch(e){} }
  try{ fetch(gUrl(GU.key,"stats"),{method:"PUT",body:JSON.stringify(st),keepalive:!!keep}); }catch(e){}
}

/* ---------- admin broadcast popup: image + optional link button ---------- */
async function showBroadcast(){
  if(!GATE_ON) return;
  try{
    const r=await fetch(gBase()+"/broadcast.json",{cache:"no-store"}); if(!r.ok) return; const b=await r.json();
    if(!b||(!b.img&&!b.link)) return;
    if(!b.repeat&&localStorage.getItem("car_bc_seen")===String(b.id)) return;
    const el=$g("bcast"), im=$g("bcImg"), bt=$g("bcLink");
    if(b.img){ im.src=b.img; im.style.display="block"; } else im.style.display="none";
    if(b.link){ bt.textContent=b.btn||"OPEN  ·  देखें"; bt.style.display="block"; bt.onclick=()=>{ location.href=b.link; }; } else bt.style.display="none";
    el.classList.remove("hide");
    $g("bcClose").onclick=()=>{ el.classList.add("hide"); localStorage.setItem("car_bc_seen",String(b.id)); };
  }catch(e){}
}

/* ---------- init ---------- */
(function init(){
  if(!GATE_ON){ $g("gate").classList.add("hide"); startGame(); return; }
  const saved=JSON.parse(localStorage.getItem(GK)||"null");
  $g("gGo").addEventListener("click",()=>gLogin($g("gName").value,$g("gEmail").value,$g("gPass").value));
  if(saved&&saved.key){
    GU=saved;
    const bf=JSON.parse(localStorage.getItem(GK+"_ban")||"null");
    if(bf){ showBan(bf); gFetch(GU.key).then(u=>{ if(u&&!isBanned(u)){ localStorage.removeItem(GK+"_ban"); location.reload(); } else if(u) showBan(u); }).catch(()=>{}); return; }
    $g("gate").classList.add("hide");
    if(!SAVE.profile){ SAVE.profile={name:GU.name,pass:"",created:Date.now()}; save(); }
    startGame();                                        // open instantly, verify in the background
    gFetch(GU.key).then(u=>{ if(!u) return; if(isBanned(u)){ setBanFlag(u); location.reload(); return; } afterLogin(u); }).catch(()=>{ afterLogin({}); });
    return;
  }
})();
