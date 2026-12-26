"use strict";
/* ===== LUCKY SPIN: small prizes, the jackpot car lands exactly on the Nth spin (N + car chosen in the Control app) ===== */
let SPC=null, spinning2=false, spRot=0;
const SP_PRIZES=[{t:"c",v:10,w:30},{t:"c",v:12,w:25},{t:"d",v:10,w:15},{t:"d",v:20,w:8},{t:"f",v:1,w:15},{t:"f",v:2,w:7}];
const SP_SEGS=["car","c10","d10","f1","c12","d20","f2","c10"];
const spLab=s=>s==="car"?"🚗":({c:"🪙 ",d:"💎 ",f:"⛽ +"}[s[0]]+s.slice(1));
function spDraw(){ const cv=byId("spCv"),x=cv.getContext("2d"),R=cv.width/2,a=Math.PI*2/8; x.clearRect(0,0,cv.width,cv.height);
  const cols=["#ffb300","#1e88e5","#8e24aa","#43a047","#e53935","#00acc1","#fb8c00","#5e35b1"];
  SP_SEGS.forEach((s,i)=>{ const c0=-Math.PI/2+i*a-a/2; x.beginPath(); x.moveTo(R,R); x.arc(R,R,R-4,c0,c0+a); x.closePath(); x.fillStyle=cols[i]; x.fill(); x.strokeStyle="#fff"; x.lineWidth=4; x.stroke();
    x.save(); x.translate(R,R); x.rotate(i*a); x.fillStyle="#fff"; x.font="900 46px Arial"; x.textAlign="center"; x.fillText(spLab(s),0,-R*.62); x.restore(); }); }
async function spinCfg(){ try{ const r=await fetch(gBase()+"/config/spin.json",{cache:"no-store"}); if(r.ok) SPC=await r.json(); }catch(e){} return SPC; }
function carName(id){ const c=CARS.find(k=>k.id===id); return c?c.n:id; }
function spState(){ const b=byId("spGo"), c=SPC; if(!c||c.on===false||!c.car){ b.classList.add("dis"); b.textContent="SPIN अभी बंद है"; return; } b.classList.toggle("dis",spinning2); b.textContent="SPIN · 🪙 "+fmt(c.cost||10000);
  byId("spMsg").textContent="🚗 जैकपॉट: "+carName(c.car)+" — बाकी इनाम 🪙 💎 ⛽"; }
async function openSpin(){ spDraw(); byId("spMsg").textContent=""; openM("mSpin"); await spinCfg(); spState(); }
function spPick(){ let t=0; SP_PRIZES.forEach(p=>t+=p.w); let r=Math.random()*t; for(const p of SP_PRIZES){ if((r-=p.w)<0) return p; } return SP_PRIZES[0]; }
byId("spGo").addEventListener("click",async()=>{ if(spinning2) return; await spinCfg(); const c=SPC; if(!c||c.on===false||!c.car){ spState(); return; }
  const cost=c.cost||10000; if(SAVE.coins<cost){ toast("NEED 🪙 "+fmt(cost)+" — OPEN STORE",true); return; }
  if(!SAVE.spin||SAVE.spin.for!==c.car) SAVE.spin={for:c.car,n:0}; SAVE.coins-=cost; SAVE.spin.n++; const jack=SAVE.spin.n>=Math.max(1,c.n|0||50);
  let seg, txt; const p=jack?null:spPick();
  if(jack){ seg=0; SAVE.spin.n=0; const car=CARS.find(k=>k.id===c.car);
    if(SAVE.cars.indexOf(c.car)>=0||!car){ SAVE.diamonds+=50; txt="🚗 "+carName(c.car)+" पहले से है → 💎 50 मिले!"; }
    else { SAVE.cars.push(c.car); (SAVE.carAt=SAVE.carAt||{})[c.car]=Date.now(); txt="🎉 JACKPOT! "+car.n+" आपकी हो गई — बैग में देखें"; } }
  else { const key=p.t+p.v; const idx=[]; SP_SEGS.forEach((s,i)=>{ if(s===key) idx.push(i); }); seg=idx[Math.floor(Math.random()*idx.length)];
    if(p.t==="c"){ SAVE.coins+=p.v; txt="🪙 "+p.v+" कॉइन मिले"; } else if(p.t==="d"){ SAVE.diamonds+=p.v; txt="💎 "+p.v+" डायमंड मिले"; } else { SAVE.fuel=Math.min(10,(SAVE.fuel|0)+p.v); txt="⛽ +"+p.v+" फ्यूल मिला"; } }
  save(); renderTop(); spinning2=true; spState(); byId("spMsg").textContent="SPINNING...";
  const cv=byId("spCv"); spRot+=360*6+(((-seg*45-(spRot%360))%360)+360)%360+(Math.random()-.5)*20; cv.style.transform="rotate("+spRot+"deg)";
  setTimeout(()=>{ spinning2=false; byId("spMsg").textContent=txt; spState(); byId("spMsg").textContent=txt; if(jack) toast(txt); },4800); });
