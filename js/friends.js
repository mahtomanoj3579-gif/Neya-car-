"use strict";
/* ============================ FRIENDS / PROFILE ============================ */
function openFriends(){
  const map={}; SAVE.history.forEach(h=>{ const m=map[h.name]||(map[h.name]={name:h.name,n:0,bot:h.bot,last:h.date}); m.n++; m.last=h.date; });
  const list=Object.values(map).reverse(), L=levelInfo(SAVE.matches);
  byId("friendsBody").innerHTML=`<div class="frow"><span style="font-size:3.4vh">🧑‍🚀</span><b>${meName()}</b><span>LEVEL ${L.lvl} · ${SAVE.matches} MATCHES · ${SAVE.wins} WINS</span></div>
   <div class="sgroup">PLAYED WITH</div>`+(list.length?list.map(f=>`<div class="frow"><span style="font-size:2.6vh">${f.bot?"🤖":"👤"}</span><b>${f.name} ${f.bot?"<em>BOT</em>":""}</b><span>${f.n} match${f.n>1?"es":""} · last ${f.last}</span></div>`).join(""):`<div class="meta" style="padding:2vh">NO MATCHES YET — PLAY A RACE AND YOUR OPPONENTS WILL BE SAVED HERE WITH THE DATE.</div>`);
  openM("mFriends"); }
byId("logoutBtn").addEventListener("click",()=>{ const p=prompt("Enter your password to log out"); if(p===null) return;
  if(hash(p)!==SAVE.profile.pass){ toast("WRONG PASSWORD",true); return; } SAVE.profile=null; save(); closeM("mFriends"); openReg(); });
function openReg(){ byId("regName").value=""; byId("regPass").value=""; byId("regErr").textContent=""; openM("mReg"); }
byId("regBtn").addEventListener("click",()=>{ const n=byId("regName").value.trim(), p=byId("regPass").value;
  if(n.length<2){ byId("regErr").textContent="NAME MUST BE AT LEAST 2 LETTERS"; return; } if(p.length<4){ byId("regErr").textContent="PASSWORD MUST BE AT LEAST 4 CHARACTERS"; return; }
  SAVE.profile={name:n,pass:hash(p),created:Date.now()}; save(); closeM("mReg"); renderTop(); toast("WELCOME, "+n.toUpperCase()); });
