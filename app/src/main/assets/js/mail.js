"use strict";
/* ============ MAILBOX: players <-> Game Control app ============ */
let MAILS=[];
const mailDot=()=>{ const d=document.querySelector('.side[data-side="mail"] .dot'); const n=MAILS.filter(m=>m.at>(SAVE.mailSeen||0)).length; if(d) d.style.display=n?"block":"none"; };
async function loadMail(){ try{ if(typeof GATE_ON==="undefined"||!GATE_ON||!GU) return; const [a,b]=await Promise.all([fetch(gBase()+"/mail/"+encodeURIComponent(GU.key)+".json",{cache:"no-store"}).then(r=>r.json()),fetch(gBase()+"/mailall.json",{cache:"no-store"}).then(r=>r.json())]);
  MAILS=[].concat(Object.values(a||{}),Object.values(b||{})).filter(m=>m&&m.text).sort((x,y)=>y.at-x.at); mailDot(); if(byId("mMail").classList.contains("show")) renderMail(); }catch(e){} }
function renderMail(){ byId("mailList").innerHTML=MAILS.map(m=>`<div class="mail ${m.at>(SAVE.mailSeen||0)?"new":""}"><small>${m.all?"📢 ALL":"✉ ADMIN"} · ${new Date(m.at).toLocaleString()}</small>${esc(m.text)}</div>`).join("")||'<div class="mail">अभी कोई संदेश नहीं</div>'; }
function openMail(){ openM("mMail"); byId("mailMsg").textContent=""; renderMail(); loadMail().then(()=>{ SAVE.mailSeen=Date.now(); save(); mailDot(); }); }
byId("mailSend").addEventListener("click",async()=>{ const t=byId("mailIn").value.trim(); const e=byId("mailMsg"); if(!t){ e.textContent="संदेश लिखें"; return; } if(!GU||typeof GATE_ON==="undefined"||!GATE_ON){ e.textContent="इंटरनेट/लॉगिन चाहिए"; return; }
  try{ const r=await fetch(gBase()+"/inbox.json",{method:"POST",body:JSON.stringify({k:GU.key,name:meName(),email:GU.email||"",uid:uidOf(GU.key),text:t.slice(0,500),at:Date.now()})}); if(!r.ok) throw 0; byId("mailIn").value=""; e.style.color="#7dffa8"; e.textContent="भेज दिया ✔"; }catch(x){ e.style.color=""; e.textContent="भेजा नहीं जा सका"; } });
setInterval(loadMail,60000); setTimeout(loadMail,6000);
