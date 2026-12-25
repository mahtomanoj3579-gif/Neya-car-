"use strict";
/* ============================ RACE ============================ */
let lastRace=null;
function startRace(o){
  if(o.fee&&!o.feePaid){ if(SAVE.coins<o.fee){ toast("NOT ENOUGH COINS FOR STAKE "+fmt(o.fee),true); leaveRoom(); show("s4"); return; } SAVE.coins-=o.fee; save(); renderTop(); }
  o=Object.assign({},o,{feePaid:false}); lastRace=o; const st=Object.assign({},SAVE.settings); st.steer=Math.min(10,st.steer+SAVE.up.handling*.4);
  byId("s5").classList.toggle("swap",!!SAVE.settings.swap);
  const names=(o.bots||[]).concat((o.peers||[]).map(p=>p.name));
  show("s5"); BypassRace.stopAttract(); Snd.race(); byId("songPick").classList.remove("show");
  const r=o.room||null, bots=o.bots||["RIVAL-X","NEON-7","GHOST"], fee=o.fee||0;
  const E=BypassRace.start({ bots:bots, color:SAVE.color, name:meName(), settings:st, view:+st.cam||0, engineBonus:SAVE.up.engine*.02+curCar().sp, car:SAVE.car, seed:o.seed, fee:fee, payers:o.payers, noTraffic:!!o.noTraffic, countdown:3.2,
    peersInit:(o.peers||[]).map(p=>({id:p.id,name:p.name,color:p.color})),
    net:r?{sendState:d=>r.sendState(d),sendFinish:t=>r.sendFinish(t)}:null,
    minTime:o.endless?0:300, endless:!!o.endless, reviveInfo:()=>SAVE.fuel>=1?"⛽ 1 FUEL":SAVE.diamonds>=3?"💎 3":null, onRevive:()=>{ if(SAVE.fuel>=1) SAVE.fuel--; else if(SAVE.diamonds>=3) SAVE.diamonds-=3; else { toast("NO FUEL — OPEN STORE",true); return false; } save(); renderTop(); return true; }, onFinish:res=>res.endless?recordEndless(res):recordMatch(res,bots,fee),
    onExit:()=>{ leaveRoom(); Snd.lobby(); show("s3"); renderTop(); },
    onAgain:()=>{ if(r){ leaveRoom(); Snd.lobby(); show("s4"); } else startRace({bots:bots,fee:fee,noTraffic:o.noTraffic,endless:o.endless}); } });
  if(r){ r.onState=(id,d)=>E.setPeer(id,d); r.onFinish=(id,t)=>E.peerFinish(id,t); r.onBye=id=>E.removePeer(id); }
}
function recordEndless(res){ SAVE.endless=(SAVE.endless|0)+1; res.coins=Math.round(res.coins*vipMult()); SAVE.coins+=res.coins; if(!SAVE.bestKm||res.km>SAVE.bestKm) SAVE.bestKm=res.km; save(); renderTop(); if(res.coins) toast("🪙 +"+res.coins+" COINS ADDED"); }
function recordMatch(res,bots,fee){
  if(fee&&res.win) SAVE.coins+=fee*(res.payers||res.total);
  const before=levelInfo(SAVE.matches).lvl; SAVE.matches++; if(res.win) SAVE.wins++; if(res.place<=3) SAVE.podiums++; if(SAVE.best==null||res.time<SAVE.best) SAVE.best=res.time;
  const d=new Date(), date=d.toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})+" "+d.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"});
  res.racers.forEach(n=>SAVE.history.push({name:n,bot:bots.indexOf(n)>=0,date:date})); if(SAVE.history.length>300) SAVE.history.splice(0,SAVE.history.length-300);
  save(); renderTop(); const after=levelInfo(SAVE.matches).lvl; if(after>before) setTimeout(()=>toast("⬆ LEVEL UP! LEVEL "+after),400); }
byId("playNow").addEventListener("click",()=>{ if(typeof squadStart==="function"){ squadStart().then(h=>{ if(!h) show("s4"); }); } else show("s4"); });
byId("backBtn").addEventListener("click",()=>show("s3"));
byId("playOffline").addEventListener("click",()=>startRace({endless:true}));
byId("playArena").addEventListener("click",()=>{ if(arenaFee&&SAVE.coins<arenaFee){ toast("NOT ENOUGH COINS — OPEN STORE",true); return; }
  const pool=BOT_POOL.slice().sort(()=>Math.random()-.5); startRace({bots:pool.slice(0,arenaN-1),fee:arenaFee}); });

/* V-Badge nameplate on the race HUD */
setInterval(()=>{ const e=byId("raceVb"); if(!e) return; const on=!!SAVE.vb; e.style.display=on?"flex":"none"; if(on) byId("raceVbN").textContent=meName(); },1500);
