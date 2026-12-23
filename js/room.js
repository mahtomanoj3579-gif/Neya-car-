"use strict";
/* ============================ ROOM / ONLINE ============================ */
let room=null, me={id:Net.uid(),name:"",color:"#e10600"};
let arenaN=4, arenaFee=0, teamN=3, teamFee=0, teamBots=0;
const BOT_POOL=["RIVAL-X","NEON-7","GHOST","VIPER","TURBO","BLAZE","NITRO","DRIFT","COBRA","RAPTOR","STORM","PHANTOM","HAWK","ZEPHYR","TITAN","FURY","COMET","SHADOW","RANGER"];
function myInfo(){ me.name=meName(); me.color=SAVE.color; return me; }
function leaveRoom(){ if(room){ room.leave(); room=null; } }
function chipGroup(id,cb){ byId(id).addEventListener("click",e=>{ const c=e.target.closest(".chip"); if(!c) return; [...byId(id).children].forEach(x=>x.classList.toggle("active",x===c)); cb(+c.dataset.v); }); }
function arenaInfo(){ byId("arenaInfo").textContent=arenaFee?("WIN 🪙 "+fmt(arenaFee*(arenaN-1))+" · LOSE 🪙 "+fmt(arenaFee)):"FREE PLAY · "+(arenaN-1)+" OPPONENTS"; }
chipGroup("arenaN",v=>{ arenaN=v; arenaInfo(); }); chipGroup("arenaFee",v=>{ arenaFee=v; arenaInfo(); }); arenaInfo();
chipGroup("teamN",v=>{ teamN=v; }); chipGroup("teamBots",v=>{ teamBots=v; }); chipGroup("teamFee",v=>{ teamFee=v; });
function slotsHTML(r){ let h=""; for(let i=0;i<r.size;i++){ const p=r.players[i]; h+=p?`<div class="slot filled"><div class="av">🧑‍🚀</div><div>${p.name}<small>${i===0?"HOST":"READY"}${p.id===me.id?" · YOU":""}</small></div></div>`:`<div class="slot empty-wait"><div class="av">＋</div><div>WAITING...</div></div>`; } return h; }
const feeLine=r=>(r.fee?("ENTRY 🪙 "+fmt(r.fee)+" · WINNER TAKES 🪙 "+fmt(r.fee*r.players.length)):"FREE ROOM")+(r.bots?" · +"+r.bots+" BOT"+(r.bots>1?"S":""):"");
function renderHost(r){ byId("codeBox").innerHTML=[...r.code].map(c=>`<span>${c}</span>`).join(""); byId("slotCount").textContent=r.players.length+"/"+r.size;
  byId("waitTxt").textContent=r.players.length>=r.size?"ROOM FULL — READY TO RACE":"WAITING FOR FRIENDS...";
  byId("feeTxt").textContent=feeLine(r);
  byId("netState").textContent=r.online?"● ONLINE — "+r.servers()+" SERVER"+(r.servers()>1?"S":"")+" CONNECTED. KEEP THIS SCREEN OPEN":"● NO INTERNET — SAME DEVICE ONLY"; byId("hostSlots").innerHTML=slotsHTML(r); }
function renderLobby(r){ byId("lobbyCode").textContent=r.code; byId("lobbyCount").textContent=r.players.length+"/"+r.size; byId("lobbyFee").textContent=feeLine(r); byId("lobbySlots").innerHTML=slotsHTML(r); }
setInterval(()=>{ if(room&&room.host&&byId("mCreate").classList.contains("show")) renderHost(room); },2000);
function wireRoom(r,host){
  r.onRoster=()=>{ host?renderHost(r):renderLobby(r); };
  r.onStart=m=>{ closeM("mCreate"); closeM("mLobby"); startRace({room:r,bots:m.bots||[],noTraffic:true,fee:m.fee||0,payers:r.players.length,seed:m.seed,peers:r.players.filter(p=>p.id!==me.id)}); };
}
byId("openMake").addEventListener("click",()=>openM("mMake")); byId("openJoin").addEventListener("click",()=>{ byId("joinErr").textContent=""; openM("mJoin"); });
byId("createCode").addEventListener("click",async()=>{ closeM("mMake");
  if(teamFee&&SAVE.coins<teamFee){ toast("NOT ENOUGH COINS FOR THIS STAKE",true); return; }
  leaveRoom(); toast("CONNECTING..."); try{ room=await Net.create(myInfo(),teamN,teamFee,teamBots); wireRoom(room,true); renderHost(room); openM("mCreate"); }catch(e){ toast("COULD NOT CREATE ROOM",true); } });
byId("copyBtn").addEventListener("click",async()=>{ const code=room.code; try{ await navigator.clipboard.writeText(code); }catch(e){ const i=document.createElement("input"); i.value=code; document.body.appendChild(i); i.select(); document.execCommand("copy"); i.remove(); } toast("CODE COPIED: "+code); });
byId("shareBtn").addEventListener("click",async()=>{ if(!room) return; const t="Join my Car racing game! Room code: "+room.code;
  try{ if(navigator.share){ await navigator.share({text:t}); return; } }catch(e){ return; }
  try{ await navigator.clipboard.writeText(t); }catch(e){} toast("INVITE COPIED"); });
byId("startBtn").addEventListener("click",()=>{ const r=room; if(!r) return;
  if(r.players.length<2){ toast("NEED AT LEAST 2 PLAYERS",true); return; }
  if(r.fee&&SAVE.coins<r.fee){ toast("NOT ENOUGH COINS FOR THIS STAKE",true); return; }
  const bn=BOT_POOL.slice().sort(()=>Math.random()-.5).slice(0,r.bots||0), msg=r.startRace(bn); closeM("mCreate"); startRace({room:r,bots:bn,noTraffic:true,fee:r.fee,payers:r.players.length,seed:msg.seed,peers:r.players.filter(p=>p.id!==me.id)}); });
byId("codeIn").addEventListener("input",e=>{ e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""); byId("joinErr").textContent=""; });
byId("joinBtn").addEventListener("click",async()=>{ const code=byId("codeIn").value.trim().toUpperCase(), err=byId("joinErr");
  if(code.length!==6){ err.textContent="ENTER A VALID 6-CHARACTER CODE"; toast("INVALID CODE",true); return; }
  leaveRoom(); err.textContent=""; toast("JOINING... PLEASE WAIT"); byId("joinBtn").classList.add("dis");
  try{ const r=await Net.join(myInfo(),code);
    if(r.fee&&SAVE.coins<r.fee){ r.leave(); err.textContent="NOT ENOUGH COINS — ENTRY IS "+fmt(r.fee); toast("NOT ENOUGH COINS (ENTRY "+fmt(r.fee)+")",true); }
    else { room=r; wireRoom(room,false); renderLobby(room); closeM("mJoin"); openM("mLobby"); toast("JOINED ROOM "+code); } }
  catch(e){ err.textContent=e.message; toast(e.message.split(" (")[0],true); room=null; }
  byId("joinBtn").classList.remove("dis"); });
