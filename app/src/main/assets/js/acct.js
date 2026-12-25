"use strict";
/* ============================ ACCOUNT CHANGE (name / email / password) ============================ */
const acMsg=(t,ok)=>{ const e=byId("acErr"); e.textContent=t; e.style.color=ok?"var(--g)":""; };
byId("setBody").addEventListener("click",e=>{ if(!e.target.closest("#acctBtn")) return;
  if(!GU){ toast("पहले लॉगिन करें",true); return; }
  byId("acName").value=GU.name||meName(); byId("acMail").value=GU.email||""; byId("acPass").value=""; acMsg(""); openM("mAcct"); });
byId("acSave").addEventListener("click",async()=>{
  const name=byId("acName").value.trim(), email=byId("acMail").value.trim().toLowerCase(), pass=byId("acPass").value;
  if(name.length<2){ acMsg("नाम डालें"); return; }
  if(!/^\S+@\S+$/.test(email)){ acMsg("सही ईमेल डालें"); return; }
  if(pass.length<3){ acMsg("नया पासवर्ड डालें (कम से कम 3)"); return; }
  acMsg("सेव हो रहा है…",true); const ok=GU.key, nk=gKey(email), ph=gHash(email,pass);
  try{
    const cur=await gFetch(ok); if(!cur){ acMsg("अकाउंट नहीं मिला"); return; }
    if(nk!==ok){
      const a=await (await fetch(gBase()+"/alias/"+encodeURIComponent(nk)+".json",{cache:"no-store"})).json();
      const other=await gFetch(nk);
      if(other||(a&&a!==ok)){ acMsg("यह ईमेल पहले से किसी और के पास है"); return; }
      if(!a){ const r=await fetch(gBase()+"/alias/"+encodeURIComponent(nk)+".json",{method:"PUT",body:JSON.stringify(ok)}); if(!r.ok){ acMsg("सेव नहीं हुआ (rules publish करें) "+r.status); return; } }
    }
    const r=await fetch(gUrl(ok),{method:"PATCH",body:JSON.stringify({ph:ph,old:cur.ph,email:email,name:name})});
    if(!r.ok){ acMsg("सेव नहीं हुआ (rules publish करें) "+r.status); return; }
    try{ fetch(gUrl(ok,"old"),{method:"DELETE"}); }catch(e){}
    GU={key:ok,email:email,name:name,ph:ph}; localStorage.setItem(GK,JSON.stringify(GU));
    if(SAVE.profile){ SAVE.profile.name=name; } SAVE.name=name; save(); try{ renderTop(); reportStats(true); }catch(e){}
    closeM("mAcct"); toast("✔ अकाउंट बदल गया — दूसरे फ़ोन में यही ईमेल+पासवर्ड डालें");
  }catch(e){ acMsg("इंटरनेट चाहिए"); }
});
