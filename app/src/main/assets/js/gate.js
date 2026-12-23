"use strict";
/* ============================ LOGIN GATE (Firebase Realtime DB) ============================
   Runs BEFORE the game starts. Checks users/<id>.json : ban / suspend, token.
   Put your Firebase Realtime Database URL below (no trailing slash).                           */
const DB_URL = "https://car-racing-game-2890b-default-rtdb.firebaseio.com";      // e.g. "https://my-project-default-rtdb.firebaseio.com"

const GATE_ON = /^https:\/\//.test(DB_URL);
const GK = "car_gate_v1";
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
const gUrl=k=>DB_URL.replace(/\/+$/,"")+"/users/"+encodeURIComponent(k)+".json";
const gMsg=(t,c)=>{ const m=document.getElementById("gMsg"); m.textContent=t; m.className=c||""; };
let gameStarted=false;
function startGame(){ if(gameStarted) return; gameStarted=true; document.getElementById("gate").classList.add("hide"); showBroadcast();
  const s=document.createElement("script"); s.src="js/boot.js"; document.body.appendChild(s); }

async function gFetch(k){ const r=await fetch(gUrl(k),{cache:"no-store"}); if(!r.ok) throw new Error("http "+r.status); return r.json(); }
function banText(u){
  let t="आपकी आईडी सस्पेंड कर दी गई है\nYOUR ID HAS BEEN SUSPENDED";
  if(u.banReason) t+="\nकारण / Reason: "+u.banReason;
  if(u.banUntil&&u.banUntil>0){ const d=Math.ceil((u.banUntil-Date.now())/86400000); t+="\nबाकी / Left: "+d+" दिन / day(s)"; } else t+="\nहमेशा के लिए / Permanent";
  return t; }
/* returns {ok:true,user} or {ok:false,msg} */
async function gCheck(email,ph,token,create){
  const k=gKey(email); let u=await gFetch(k);
  if(!u){
    if(!create) return {ok:false,msg:"ID नहीं मिली / ID NOT FOUND"};
    u={email:email.trim().toLowerCase(),ph:ph,token:"",status:"active",banReason:"",banUntil:0,createdAt:Date.now(),lastLogin:Date.now()};
    const r=await fetch(gUrl(k),{method:"PUT",body:JSON.stringify(u)}); if(!r.ok) throw new Error("put "+r.status);
    return {ok:false,msg:"आपकी ID बन गई ✔  टोकन अमान्य है — एडमिन से टोकन लें\nID CREATED — ASK ADMIN FOR A TOKEN",cls:"bad"};
  }
  if(u.ph!==ph) return {ok:false,msg:"पासवर्ड गलत है / WRONG PASSWORD"};
  if(u.status==="banned"){ if(!(u.banUntil>0&&Date.now()>u.banUntil)) return {ok:false,msg:banText(u)}; }
  if(!u.token||u.token!==(token||"").trim()) return {ok:false,msg:"टोकन अमान्य है\nINVALID TOKEN"};
  return {ok:true,user:u,key:k};
}
async function gEnter(email,pass,token,create,silent,phSaved){
  const ph=phSaved||(pass?gHash(email,pass):"");
  if(!email||!ph){ gMsg("ईमेल और पासवर्ड डालें / ENTER EMAIL & PASSWORD","bad"); return; }
  gMsg("CHECKING… जाँच हो रही है","");
  let res;
  try{ res=await gCheck(email,ph,token,create); }
  catch(e){ const g=JSON.parse(localStorage.getItem(GK)||"null"); if(g&&g.ok&&Date.now()-g.ok<864e5&&g.email===email){ startGame(); return; }
    gMsg("इंटरनेट चाहिए / INTERNET REQUIRED","bad"); return; }
  if(!res.ok){ gMsg(res.msg,res.cls||"bad"); document.getElementById("gate").classList.remove("hide"); return; }
  localStorage.setItem(GK,JSON.stringify({email:email,ph:ph,token:token,ok:Date.now()}));
  try{ fetch(gUrl(res.key).replace(".json","/lastLogin.json"),{method:"PUT",body:String(Date.now())}); }catch(e){}
  gMsg("✔","ok"); startGame(); watchBan(email,ph,token);
}
function watchBan(email,ph,token){ setInterval(async()=>{ try{ const r=await gCheck(email,ph,token,false); if(!r.ok){ alert(r.msg); location.reload(); } }catch(e){} },120000); }

(function init(){
  const g=document.getElementById("gate");
  if(!GATE_ON){ startGame(); return; }           // DB_URL not set yet -> game opens normally
  const saved=JSON.parse(localStorage.getItem(GK)||"null");
  if(saved){ document.getElementById("gEmail").value=saved.email||""; document.getElementById("gToken").value=saved.token||""; }
  document.getElementById("gGo").addEventListener("click",()=>gEnter(document.getElementById("gEmail").value,document.getElementById("gPass").value,document.getElementById("gToken").value,true));
  if(saved&&saved.ph) gEnter(saved.email,"",saved.token,false,true,saved.ph);
})();

/* ---------- admin broadcast popup (image + message, set from the Game Control app) ---------- */
async function showBroadcast(){
  if(!GATE_ON) return;
  try{
    const r=await fetch(DB_URL.replace(/\/+$/,"")+"/broadcast.json",{cache:"no-store"}); if(!r.ok) return; const b=await r.json();
    if(!b||(!b.img&&!b.msg&&!b.title)) return;
    if(!b.repeat&&localStorage.getItem("car_bc_seen")===String(b.id)) return;
    const el=document.getElementById("bcast"), im=document.getElementById("bcImg");
    document.getElementById("bcTitle").textContent=b.title||""; document.getElementById("bcMsg").textContent=b.msg||"";
    if(b.img){ im.src=b.img; im.style.display="block"; } else im.style.display="none";
    el.classList.remove("hide");
    document.getElementById("bcClose").onclick=()=>{ el.classList.add("hide"); localStorage.setItem("car_bc_seen",String(b.id)); };
  }catch(e){}
}
