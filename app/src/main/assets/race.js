/* =====================================================================
   BYPASS RACE ENGINE v2 — pseudo-3D highway (pure canvas)
   - Highway with guard-rails (car can't leave the road), trees, traffic
   - 3 cameras: CHASE (Mustang 3D sprite), COCKPIT (interior), HOOD
   - Steering wheel + gas/brake pedals + boost + camera button
   - START line -> FINISH line -> winner screen
   API:  BypassRace.start(cfg)   BypassRace.attract(canvas)   BypassRace.stop()
   ===================================================================== */
window.BypassRace = (function(){
"use strict";
const $ = id => document.getElementById(id);
const segLen=200, rumbleLen=3, roadW=2000, lanes=3, fov=100;
const camDepth=1/Math.tan((fov/2)*Math.PI/180), playerZ=2200*camDepth, maxSpeed=segLen*60;
const LANE=[-0.667,0,0.667];
const gridSlot=i=>[4400-Math.floor(i/2)*300,(i%2?.45:-.45)];
const WHEEL_IMG=new Image(); WHEEL_IMG.src="wheel.png";
const CAR_COLORS=["#1e5bff","#ffb300","#a259ff","#00c389","#ff6ec7","#ffffff","#ff7a00","#00e5ff","#8bc34a","#795548","#9e9e9e","#e91e63"];
const TRAFFIC_COLORS=["#c62828","#f5f5f5","#37474f","#f9a825","#1565c0","#8d6e63"];
const T={ grass:["#8c8f45","#858840"], road:["#585b60","#53565b"], edge:["#e9ecef","#c7ccd1"], lane:"#f1f4f7", haze:[188,214,234] };
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease={ in:(a,b,p)=>a+(b-a)*p*p, inOut:(a,b,p)=>a+(b-a)*((-Math.cos(p*Math.PI)/2)+.5) };
const fmt=t=>{ const m=Math.floor(t/60), s=t-m*60; return (m<10?"0":"")+m+":"+(s<10?"0":"")+s.toFixed(1); };
function rng(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

let current=null;          // active race engine
let attractEng=null;       // loading-screen engine

/* ===================================================================== */
function Engine(cv,cfg){
  const ctx=cv.getContext("2d"), mode=cfg.mode||"race", E={};
  const S=()=>cfg.settings||{};
  let W=640,H=360,segs=[],startIdx=30,finishIdx=0,startZ=0,finishZ=0,drawDist=100,qScale=1;
  let position=0,playerX=0,speed=0,state="countdown",raceTime=0,raceClock=0,countdown=3,finished=false,order=[],cars=[],traffic=[],peers={};
  let nitroT=0,nitroCharges=2,shake=0,skyOff=0,frame=0,view=cfg.view||0,steerVal=0,fuel=1,sparks=[],paused=false,scrape=0,fps=0,fpsN=0,fpsT=0,sentT=0;
  let raf=0,running=false,lastT=0,acc=0,camH=1000,resultShown=false,hudT=0,engPhase=0;
  const keys={left:false,right:false,gas:false,brake:false}, ptr={gas:false,brake:false};
  const rand=rng(cfg.seed||((Math.random()*1e9)|0));
  const autopilot=!!cfg.autopilot, timeScale=cfg.timeScale||1;
  const names=(cfg.bots||[]);
  const endless=!!cfg.endless; let reported=0, invul=0; let coinsArr=[],coinsGot=0,boom=null,crashed=false,distTotal=0,nextCoinZ=0,avoided=0;

  /* ---------------- track ---------------- */
  const lastY=()=>segs.length?segs[segs.length-1].p2.world.y:0;
  function addSeg(curve,y){ const n=segs.length;
    segs.push({index:n,curve:curve,light:Math.floor(n/rumbleLen)%2===0,cars:[],sprites:[],clip:0,vis:false,line:false,gate:null,
      p1:{world:{y:lastY(),z:n*segLen},camera:{},screen:{}},p2:{world:{y:y,z:(n+1)*segLen},camera:{},screen:{}}}); }
  function addRoad(en,ho,le,curve,y){ const sY=lastY(),eY=sY+y*segLen,tot=en+ho+le; let n;
    for(n=0;n<en;n++) addSeg(ease.in(0,curve,n/en),ease.inOut(sY,eY,n/tot));
    for(n=0;n<ho;n++) addSeg(curve,ease.inOut(sY,eY,(en+n)/tot));
    for(n=0;n<le;n++) addSeg(ease.inOut(curve,0,n/le),ease.inOut(sY,eY,(en+ho+n)/tot)); }
  function buildTrack(){
    segs=[];
    const plan=[[14,0,0],[25,0,0],[30,3,0],[25,0,20],[25,-4,-20],[30,-2,0],[20,0,25],[35,5,0],[20,0,-25],[25,-5,10],
      [30,0,0],[30,4,-15],[25,-3,15],[35,0,0],[30,6,0],[30,-6,0],[25,0,20],[25,3,-20],[40,0,0],[30,-4,0],[25,4,0],[25,0,15],[30,-5,-15],[40,0,0]];
    plan.forEach(p=>{ const n=Math.round(p[0]*1.7); addRoad(n,n,n,p[1],p[2]); });
    const end=segs.length; addRoad(70,60,70,0,0);
    startIdx=30; finishIdx=end-5; startZ=startIdx*segLen; finishZ=finishIdx*segLen;
    [startIdx,startIdx+1,finishIdx,finishIdx+1].forEach(i=>segs[i].line=true);
    segs[startIdx].gate="START"; segs[finishIdx].gate="FINISH";
    for(let i=6;i<end+150;i+=4){
      const side=rand()<.5?-1:1, r=rand();
      if(r<.6) segs[i].sprites.push({t:"tree",o:side*(1.45+rand()*2.2),c:Math.floor(rand()*5),s:.8+rand()*.5});
      else if(r<.8) segs[i].sprites.push({t:"rock",o:side*(1.4+rand()*2.5),s:.7+rand()*.8});
      if(i%9===0) segs[i].sprites.push({t:"tree",o:-side*(1.5+rand()*1.6),c:Math.floor(rand()*5),s:.7+rand()*.5});
    }
    for(let i=20;i<end;i+=60) segs[i].sprites.push({t:"sign",o:1.3});
  }
  function makeTraffic(){
    traffic=[]; if(cfg.noTraffic) return; const n=mode==="attract"?10:15; const types=["hatch","pickup","truck","hatch","pickup"]; if(endless) return;
    for(let i=0;i<n;i++){
      const z=startZ+4500+rand()*(finishZ-startZ-7500), lane=LANE[Math.floor(rand()*3)];
      if(traffic.some(t=>Math.abs(t.z-z)<1800&&t.offset===lane)) continue;
      const type=types[Math.floor(rand()*types.length)];
      traffic.push({kind:"traffic",type:type,z:z,offset:lane,lane:lane,base:.28+rand()*.22,speed:0,color:TRAFFIC_COLORS[Math.floor(rand()*TRAFFIC_COLORS.length)],w:type==="truck"?.27:.22});
    }
  }

  /* ---------------- projection / drawing ---------------- */
  function project(p,cx,cy,cz){ p.camera.x=-cx; p.camera.y=p.world.y-cy; p.camera.z=p.world.z-cz; p.screen.scale=camDepth/p.camera.z;
    p.screen.x=Math.round(W/2+p.screen.scale*p.camera.x*W/2); p.screen.y=Math.round(H/2-p.screen.scale*p.camera.y*H/2); p.screen.w=Math.round(p.screen.scale*roadW*W/2); }
  function poly(x1,y1,x2,y2,x3,y3,x4,y4,c){ ctx.fillStyle=c; ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.lineTo(x3,y3); ctx.lineTo(x4,y4); ctx.closePath(); ctx.fill(); }
  function drawSeg(seg,n){
    const a=seg.p1.screen,b=seg.p2.screen,i=seg.light?0:1, x1=a.x,y1=a.y,w1=a.w,x2=b.x,y2=b.y,w2=b.w;
    const r1=w1/22,r2=w2/22;
    ctx.fillStyle=T.grass[i]; ctx.fillRect(0,y2,W,y1-y2);
    poly(x1-w1-r1,y1,x1-w1,y1,x2-w2,y2,x2-w2-r2,y2,T.edge[i]); poly(x1+w1+r1,y1,x1+w1,y1,x2+w2,y2,x2+w2+r2,y2,T.edge[i]);
    poly(x1-w1,y1,x1+w1,y1,x2+w2,y2,x2-w2,y2,T.road[i]);
    if(seg.line){ const cells=10; for(let k=0;k<cells;k++){ const c=((k+seg.index)%2===0)?"#fff":"#111"; const f0=k/cells,f1=(k+1)/cells;
        poly(x1-w1+2*w1*f0,y1,x1-w1+2*w1*f1,y1,x2-w2+2*w2*f1,y2,x2-w2+2*w2*f0,y2,c); } }
    else if(seg.light){ const l1=w1/36,l2=w2/36,lw1=w1*2/lanes,lw2=w2*2/lanes; let lx1=x1-w1+lw1,lx2=x2-w2+lw2;
      for(let l=1;l<lanes;l++,lx1+=lw1,lx2+=lw2) poly(lx1-l1/2,y1,lx1+l1/2,y1,lx2+l2/2,y2,lx2-l2/2,y2,T.lane); }
    // guard-rails (both sides)
    const h1=w1*.12,h2=w2*.12;
    for(let s=-1;s<=1;s+=2){
      const rx1=x1+s*w1*1.07,rx2=x2+s*w2*1.07;
      poly(rx1,y1-h1*.45,rx1,y1-h1,rx2,y2-h2,rx2,y2-h2*.45,i?"#aab0b6":"#c9ced3");
      poly(rx1,y1,rx1,y1-h1*.45,rx2,y2-h2*.45,rx2,y2,i?"#5d646b":"#6b737a");
      if(i===0) poly(rx1-w1*.012,y1,rx1+w1*.012,y1,rx2+w2*.012,y2,rx2-w2*.012,y2,"#40464c");
    }
    const fog=clamp(Math.pow(n/drawDist,2.2)*.95,0,.95);
    if(fog>.02){ ctx.fillStyle="rgba("+T.haze+","+fog.toFixed(2)+")"; ctx.fillRect(0,y2,W,y1-y2+1); }
  }
  function clipped(cy,y,fn){ if(y>cy){ ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,Math.max(0,cy)); ctx.clip(); fn(); ctx.restore(); } else fn(); }
  const TREE=["#d9731a","#e0a526","#5f8f2e","#b5481d","#7da33a"];
  function drawTree(x,y,u,c,s){ const h=u*.34*s,w=u*.035*s; ctx.fillStyle="#5b4430"; ctx.fillRect(x-w/2,y-h*.45,w,h*.45);
    const col=TREE[c%5]; ctx.fillStyle=col; ctx.beginPath(); ctx.arc(x,y-h*.78,h*.34,0,7); ctx.arc(x-h*.22,y-h*.58,h*.26,0,7); ctx.arc(x+h*.22,y-h*.6,h*.27,0,7); ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.12)"; ctx.beginPath(); ctx.arc(x-h*.1,y-h*.9,h*.18,0,7); ctx.fill(); }
  function drawRock(x,y,u,s){ const w=u*.2*s,h=u*.11*s; ctx.fillStyle="#8d8a84"; ctx.beginPath(); ctx.moveTo(x-w,y); ctx.lineTo(x-w*.7,y-h*.8); ctx.lineTo(x-w*.1,y-h*1.3); ctx.lineTo(x+w*.5,y-h*.9); ctx.lineTo(x+w,y); ctx.closePath(); ctx.fill();
    ctx.fillStyle="#a9a69f"; ctx.beginPath(); ctx.moveTo(x-w*.1,y-h*1.3); ctx.lineTo(x+w*.5,y-h*.9); ctx.lineTo(x+w*.1,y-h*.3); ctx.closePath(); ctx.fill(); }
  function drawSign(x,y,u){ const h=u*.3,w=u*.012; ctx.fillStyle="#555"; ctx.fillRect(x-w/2,y-h,w,h); ctx.fillStyle="#1b6e3c"; ctx.fillRect(x-u*.07,y-h-u*.07,u*.14,u*.08); ctx.fillStyle="#fff"; ctx.fillRect(x-u*.055,y-h-u*.045,u*.11,u*.012); }
  function drawGate(sx,y,u,text){ const h=u*.8,pw=Math.max(2,u*.06),col=text==="START"?"#00ff88":"#00e5ff";
    ctx.fillStyle="#2a343d"; ctx.fillRect(sx-u*1.18-pw/2,y-h,pw,h); ctx.fillRect(sx+u*1.18-pw/2,y-h,pw,h);
    ctx.fillStyle="#0b1a24"; ctx.fillRect(sx-u*1.25,y-h-u*.02,u*2.5,u*.24); ctx.strokeStyle=col; ctx.lineWidth=Math.max(1,u*.012); ctx.strokeRect(sx-u*1.25,y-h-u*.02,u*2.5,u*.24);
    ctx.fillStyle=col; ctx.shadowColor=col; ctx.shadowBlur=10; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.font="900 "+Math.max(8,u*.17)+"px Arial,sans-serif"; ctx.fillText(text,sx,y-h+u*.1); ctx.shadowBlur=0; }
  function rrect(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
  function drawFlat(cx,by,w,color,braking){ // fallback 2D car
    const h=w*.55; ctx.save(); ctx.translate(cx,by); ctx.fillStyle="rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(0,0,w*.56,h*.1,0,0,7); ctx.fill();
    ctx.fillStyle="#0c0f12"; ctx.fillRect(-w*.5,-h*.34,w*.15,h*.34); ctx.fillRect(w*.35,-h*.34,w*.15,h*.34);
    ctx.fillStyle=color; rrect(-w*.48,-h*.9,w*.96,h*.8,w*.08); ctx.fill(); ctx.fillStyle="#0b1620"; ctx.fillRect(-w*.3,-h*.84,w*.6,h*.28);
    ctx.fillStyle=braking?"#ff1f3d":"#b01030"; ctx.fillRect(-w*.44,-h*.46,w*.2,h*.1); ctx.fillRect(w*.24,-h*.46,w*.2,h*.1); ctx.restore(); }
  function drawMustang(cx,by,carW,color,yaw,roll,braking){
    const s=(window.Car3D&&Car3D.ok)?(yaw||roll||braking?Car3D.sprite({color:color,yaw:yaw||0,roll:roll||0,braking:braking}):Car3D.spriteCached(color)):null;
    if(!s){ drawFlat(cx,by,carW,color,braking); return; }
    const dw=carW/.56, dh=dw*s.height/s.width;
    ctx.fillStyle="rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(cx,by,carW*.55,carW*.05,0,0,7); ctx.fill();
    ctx.drawImage(s,cx-dw/2,by-dh*.88,dw,dh);
  }

  const CARSPEC={
    thar:{body:"#2a2e35",roof:"#15171b",bh:.5,ch:.4,rw:.9,spare:1,lamp:"v"},
    fortuner:{body:"#e8ecef",roof:"#d3d9de",bh:.52,ch:.36,rw:.82,chrome:1,lamp:"w"},
    amg:{body:"#4b4e54",roof:"#3a3d42",bh:.3,ch:.2,rw:.72,gold:1,lamp:"bar",pipes:4,low:1},
    m4:{body:"#101215",roof:"#0b0c0e",bh:.33,ch:.22,rw:.76,yellow:1,lamp:"l",pipes:4,low:1}};
  function rr(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
  function drawProcCar(type,cx,by,w,yaw,braking){
    const k=CARSPEC[type]; if(!k) return; w*=1.08; const bh=k.bh*w, ch=k.ch*w, lift=w*(k.low?.05:.11), L=cx-w/2, top=by-lift-bh;
    ctx.save(); ctx.translate(cx,by); ctx.transform(1,0,-(yaw||0)*.35,1,0,0); ctx.translate(-cx,-by);
    ctx.fillStyle="rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(cx,by,w*.58,w*.06,0,0,7); ctx.fill();
    // tyres
    const tw=w*.17, th=lift+w*.2; ctx.fillStyle="#08090b"; rr(L+w*.03,by-th,tw,th,w*.03); ctx.fill(); rr(L+w-w*.03-tw,by-th,tw,th,w*.03); ctx.fill();
    // cabin
    const rw=w*k.rw, cg=ctx.createLinearGradient(0,top-ch,0,top); cg.addColorStop(0,k.roof); cg.addColorStop(1,k.body);
    ctx.fillStyle=cg; ctx.beginPath(); ctx.moveTo(cx-rw/2,top+2); ctx.lineTo(cx-rw/2+w*.05,top-ch); ctx.lineTo(cx+rw/2-w*.05,top-ch); ctx.lineTo(cx+rw/2,top+2); ctx.closePath(); ctx.fill();
    const gg=ctx.createLinearGradient(0,top-ch,0,top); gg.addColorStop(0,"#1c2733"); gg.addColorStop(1,"#070b10"); ctx.fillStyle=gg;
    ctx.beginPath(); ctx.moveTo(cx-rw/2+w*.05,top-ch*.08); ctx.lineTo(cx-rw/2+w*.09,top-ch*.9); ctx.lineTo(cx+rw/2-w*.09,top-ch*.9); ctx.lineTo(cx+rw/2-w*.05,top-ch*.08); ctx.closePath(); ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.12)"; ctx.beginPath(); ctx.moveTo(cx-rw*.3,top-ch*.12); ctx.lineTo(cx-rw*.12,top-ch*.85); ctx.lineTo(cx-rw*.02,top-ch*.85); ctx.lineTo(cx-rw*.2,top-ch*.12); ctx.fill();
    // body
    const bg=ctx.createLinearGradient(0,top,0,top+bh); bg.addColorStop(0,k.body); bg.addColorStop(.5,k.body); bg.addColorStop(1,"#000"); ctx.globalAlpha=1;
    ctx.fillStyle=k.body; rr(L,top,w,bh,w*.05); ctx.fill(); ctx.fillStyle="rgba(0,0,0,.28)"; rr(L,top+bh*.55,w,bh*.45,w*.05); ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.18)"; ctx.fillRect(L+w*.04,top+bh*.08,w*.92,Math.max(1,bh*.05));
    // bumper
    ctx.fillStyle=k.low?"#0a0b0d":"#33383f"; rr(L+w*.02,top+bh*.72,w*.96,bh*.3,w*.03); ctx.fill();
    // lamps
    const on=braking, lc=on?"#ff2a2a":"#b30f12", ly=top+bh*.2;
    if(on){ ctx.shadowColor="#ff1a1a"; ctx.shadowBlur=w*.08; }
    ctx.fillStyle=lc;
    if(k.lamp==="v"){ rr(L+w*.02,ly,w*.06,bh*.38,3); ctx.fill(); rr(L+w*.92,ly,w*.06,bh*.38,3); ctx.fill(); }
    else if(k.lamp==="bar"){ rr(L+w*.04,ly,w*.92,bh*.1,3); ctx.fill(); }
    else if(k.lamp==="l"){ rr(L+w*.03,ly,w*.28,bh*.16,3); ctx.fill(); rr(L+w*.69,ly,w*.28,bh*.16,3); ctx.fill(); }
    else { rr(L+w*.03,ly,w*.2,bh*.2,3); ctx.fill(); rr(L+w*.77,ly,w*.2,bh*.2,3); ctx.fill(); }
    ctx.shadowBlur=0;
    if(k.gold){ ctx.fillStyle="#d9a53a"; ctx.fillRect(L+w*.02,top+bh*.5,w*.96,Math.max(1.5,bh*.04)); }
    if(k.yellow){ ctx.fillStyle="#ffd21a"; ctx.fillRect(L+w*.35,ly+bh*.02,w*.3,Math.max(1.5,bh*.05)); }
    if(k.chrome){ ctx.fillStyle="#b9c2ca"; ctx.fillRect(L+w*.28,top+bh*.12,w*.44,Math.max(2,bh*.06)); }
    if(k.spare){ ctx.fillStyle="#0b0c0e"; ctx.beginPath(); ctx.arc(cx,top+bh*.3,w*.15,0,7); ctx.fill(); ctx.fillStyle="#444b55"; ctx.beginPath(); ctx.arc(cx,top+bh*.3,w*.07,0,7); ctx.fill(); }
    // plate
    ctx.fillStyle="#e9e9e9"; rr(cx-w*.1,top+bh*.55,w*.2,bh*.14,2); ctx.fill();
    // exhausts
    if(k.pipes){ ctx.fillStyle="#9aa3ad"; for(let i=0;i<4;i++){ const px=cx+(i<2?-1:1)*(w*.2+(i%2)*w*.07); ctx.beginPath(); ctx.arc(px,top+bh*.93,w*.022,0,7); ctx.fill(); ctx.fillStyle="#000"; ctx.beginPath(); ctx.arc(px,top+bh*.93,w*.012,0,7); ctx.fill(); ctx.fillStyle="#9aa3ad"; } }
    ctx.restore();
  }
  function drawPlayer(cx,by,cw,color,yaw,roll,braking){ if(cfg.car&&cfg.car!=="mustang"&&CARSPEC[cfg.car]) drawProcCar(cfg.car,cx,by,cw,yaw,braking); else drawMustang(cx,by,cw,color,yaw,roll,braking); }
  function drawTraffic(t,cx,by,w){
    ctx.save(); ctx.translate(cx,by); ctx.fillStyle="rgba(0,0,0,.35)"; ctx.beginPath(); ctx.ellipse(0,0,w*.6,w*.05,0,0,7); ctx.fill();
    if(t.type==="truck"){ const bw=w*1.0,bh=w*1.05; ctx.fillStyle="#0c0f12"; ctx.fillRect(-bw*.46,-w*.12,bw*.18,w*.12); ctx.fillRect(bw*.28,-w*.12,bw*.18,w*.12);
      ctx.fillStyle="#e8eaed"; ctx.fillRect(-bw/2,-bh-w*.08,bw,bh); ctx.fillStyle="#c5cad0"; ctx.fillRect(-bw/2,-bh-w*.08,bw,bh*.06); ctx.fillRect(-bw*.02,-bh-w*.08,bw*.04,bh);
      ctx.fillStyle="#b71c1c"; ctx.fillRect(-bw*.46,-w*.28,bw*.12,w*.07); ctx.fillRect(bw*.34,-w*.28,bw*.12,w*.07); }
    else if(t.type==="pickup"){ ctx.fillStyle="#0c0f12"; ctx.fillRect(-w*.5,-w*.2,w*.14,w*.2); ctx.fillRect(w*.36,-w*.2,w*.14,w*.2);
      ctx.fillStyle=t.color; rrect(-w*.48,-w*.62,w*.96,w*.46,w*.05); ctx.fill(); ctx.fillStyle="#12202b"; ctx.fillRect(-w*.3,-w*.58,w*.6,w*.2);
      ctx.fillStyle="rgba(0,0,0,.25)"; ctx.fillRect(-w*.46,-w*.36,w*.92,w*.05); ctx.fillStyle="#d32f2f"; ctx.fillRect(-w*.46,-w*.3,w*.1,w*.07); ctx.fillRect(w*.36,-w*.3,w*.1,w*.07); }
    else { ctx.fillStyle="#0c0f12"; ctx.fillRect(-w*.5,-w*.2,w*.14,w*.2); ctx.fillRect(w*.36,-w*.2,w*.14,w*.2);
      ctx.fillStyle=t.color; rrect(-w*.48,-w*.7,w*.96,w*.55,w*.1); ctx.fill(); ctx.fillStyle="#12202b"; ctx.beginPath(); ctx.moveTo(-w*.32,-w*.66); ctx.lineTo(w*.32,-w*.66); ctx.lineTo(w*.38,-w*.42); ctx.lineTo(-w*.38,-w*.42); ctx.closePath(); ctx.fill();
      ctx.fillStyle="#d32f2f"; ctx.fillRect(-w*.46,-w*.33,w*.14,w*.07); ctx.fillRect(w*.32,-w*.33,w*.14,w*.07); }
    ctx.restore(); }

  /* ---------------- sky ---------------- */
  function drawSky(hz){
    const g=ctx.createLinearGradient(0,0,0,hz); g.addColorStop(0,"#4d97dd"); g.addColorStop(1,"#d2e8f8"); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    ctx.fillStyle="rgba(255,255,255,.9)"; for(let i=0;i<5;i++){ const cx=((i*W*.31+skyOff*.12)%(W*1.4))-W*.2, cy=H*(.08+(i%3)*.07), r=H*(.04+(i%2)*.02);
      ctx.beginPath(); ctx.ellipse(cx,cy,r*2.6,r,0,0,7); ctx.ellipse(cx+r*1.2,cy-r*.4,r*1.7,r*.9,0,0,7); ctx.ellipse(cx-r*1.3,cy+r*.1,r*1.5,r*.7,0,0,7); ctx.fill(); }
    ctx.fillStyle="#93abc4"; ctx.beginPath(); ctx.moveTo(0,hz+2);
    for(let x=0;x<=W+30;x+=30){ const k=x+skyOff*.5; ctx.lineTo(x,hz-(Math.abs(Math.sin(k*.0032))*.17+Math.sin(k*.011)*.015+.03)*H); } ctx.lineTo(W,hz+2); ctx.fill();
    ctx.fillStyle="#6d8aa3"; ctx.beginPath(); ctx.moveTo(0,hz+2);
    for(let x=0;x<=W+30;x+=30){ const k=x+skyOff; ctx.lineTo(x,hz-(Math.abs(Math.sin(k*.0055+1))*.09+Math.sin(k*.017)*.012+.015)*H); } ctx.lineTo(W,hz+2); ctx.fill();
    ctx.fillStyle=T.grass[0]; ctx.fillRect(0,hz,W,H-hz);
  }

  /* ---------------- HUD pieces ---------------- */
  function dial(cx,cy,r,frac,label,red){
    const g=ctx.createRadialGradient(cx-r*.3,cy-r*.35,r*.1,cx,cy,r); g.addColorStop(0,"#f2f5f8"); g.addColorStop(1,"#4a545e");
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,r,0,7); ctx.fill(); ctx.fillStyle="#12161b"; ctx.beginPath(); ctx.arc(cx,cy,r*.84,0,7); ctx.fill();
    for(let i=0;i<=10;i++){ const a=(135+270*i/10)*Math.PI/180; ctx.strokeStyle=(red&&i>=8)?"#ff3b3b":"#d7dde3"; ctx.lineWidth=Math.max(1,r*.035);
      ctx.beginPath(); ctx.moveTo(cx+Math.cos(a)*r*.68,cy+Math.sin(a)*r*.68); ctx.lineTo(cx+Math.cos(a)*r*.8,cy+Math.sin(a)*r*.8); ctx.stroke(); }
    const a=(135+270*clamp(frac,0,1))*Math.PI/180; ctx.strokeStyle="#ff3b30"; ctx.lineWidth=Math.max(2,r*.07); ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(cx-Math.cos(a)*r*.12,cy-Math.sin(a)*r*.12); ctx.lineTo(cx+Math.cos(a)*r*.7,cy+Math.sin(a)*r*.7); ctx.stroke();
    ctx.fillStyle="#c7ced5"; ctx.beginPath(); ctx.arc(cx,cy,r*.1,0,7); ctx.fill();
    ctx.fillStyle="#e8eef3"; ctx.font="800 "+Math.round(r*.2)+"px Arial,sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText(label,cx,cy+r*.42);
  }
  function drawGauges(sp,rpm){
    const r=H*.07, y=H-r-H*.012;
    dial(W*.405,y,r,rpm,"RPM",true);
    dial(W*.595,y,r,nitroT>0?nitroT/2:nitroCharges/2,"BOOST",false);
    dial(W*.5,y+r*.2,r*.72,fuel,"FUEL",false);
    ctx.fillStyle="#ff3b30"; ctx.font="900 "+Math.round(r*.14)+"px Arial,sans-serif"; ctx.fillText("E",W*.5-r*.5,y+r*.55); ctx.fillStyle="#e8eef3"; ctx.fillText("F",W*.5+r*.5,y+r*.55);
  }
  function drawCockpit(sp,rpm,steer){
    const dark="#15171a";
    ctx.fillStyle=dark; ctx.fillRect(0,0,W,H*.055);
    ctx.fillStyle="#181a1d"; ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(W*.19,0); ctx.lineTo(W*.125,H*.6); ctx.lineTo(0,H*.76); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W,0); ctx.lineTo(W*.84,0); ctx.lineTo(W*.89,H*.6); ctx.lineTo(W,H*.76); ctx.closePath(); ctx.fill();
    const mg=ctx.createLinearGradient(0,H*.42,0,H*.6); mg.addColorStop(0,"#9fb0bf"); mg.addColorStop(1,"#6c7a85");
    ctx.fillStyle="#0e0f11"; rrect(W*.005,H*.4,W*.125,H*.2,H*.03); ctx.fill(); ctx.fillStyle=mg; rrect(W*.012,H*.415,W*.11,H*.17,H*.025); ctx.fill();
    ctx.fillStyle="#0e0f11"; rrect(W*.87,H*.4,W*.125,H*.2,H*.03); ctx.fill(); ctx.fillStyle=mg; rrect(W*.878,H*.415,W*.11,H*.17,H*.025); ctx.fill();
    ctx.fillStyle="#0e0f11"; rrect(W*.6,H*.0,W*.22,H*.115,H*.03); ctx.fill(); ctx.fillStyle="#8d9aa5"; rrect(W*.607,H*.01,W*.206,H*.09,H*.025); ctx.fill();
    // dashboard
    const dg=ctx.createLinearGradient(0,H*.6,0,H); dg.addColorStop(0,"#34373c"); dg.addColorStop(1,"#0b0c0e");
    ctx.fillStyle=dg; ctx.beginPath(); ctx.moveTo(0,H*.77); ctx.quadraticCurveTo(W*.45,H*.6,W,H*.74); ctx.lineTo(W,H); ctx.lineTo(0,H); ctx.closePath(); ctx.fill();
    ctx.strokeStyle="rgba(255,255,255,.12)"; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(0,H*.77); ctx.quadraticCurveTo(W*.45,H*.6,W,H*.74); ctx.stroke();
    // centre screen + vents
    ctx.fillStyle="#07090c"; rrect(W*.62,H*.69,W*.17,H*.13,H*.012); ctx.fill(); ctx.fillStyle="rgba(0,229,255,.8)"; ctx.fillRect(W*.635,H*.72,W*.07,H*.012); ctx.fillStyle="rgba(0,255,136,.8)"; ctx.fillRect(W*.635,H*.75,W*.1,H*.012); ctx.fillRect(W*.635,H*.78,W*.05,H*.012);
    ctx.fillStyle="#1d1f22"; for(let i=0;i<4;i++) ctx.fillRect(W*.8,H*.7+i*H*.02,W*.07,H*.008);
    // cluster dials
    const cx=W*.42, cy=H*.76, r=H*.1;
    ctx.fillStyle="#08090b"; rrect(cx-r*2.1,cy-r*1.1,r*4.2,r*2.1,r*.5); ctx.fill();
    dial(cx-r*1.0,cy,r*.95,rpm,"RPM",true); dial(cx+r*1.0,cy,r*.95,sp,"KM/H",true);
    ctx.fillStyle="#00e5ff"; ctx.font="900 "+Math.round(r*.45)+"px Arial,sans-serif"; ctx.textAlign="center"; ctx.fillText(Math.round(speed/maxSpeed*260),cx,cy+r*.2);
    // steering wheel (rotates)
    const wx=cx, wy=H*1.17, wr=H*.4; ctx.save(); ctx.translate(wx,wy); ctx.rotate(steer*1.7);
    if(WHEEL_IMG.complete&&WHEEL_IMG.naturalWidth){ ctx.drawImage(WHEEL_IMG,-wr*1.1,-wr*1.1,wr*2.2,wr*2.2); }
    ctx.restore();
  }
  function drawHood(){
    const col=cfg.color||"#e10600"; const g=ctx.createLinearGradient(0,H*.78,0,H); g.addColorStop(0,col); g.addColorStop(1,"rgba(0,0,0,.6)");
    ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(W*.2,H); ctx.quadraticCurveTo(W*.5,H*.72,W*.8,H); ctx.closePath(); ctx.fill();
    ctx.fillStyle="rgba(255,255,255,.22)"; ctx.beginPath(); ctx.moveTo(W*.4,H*.86); ctx.quadraticCurveTo(W*.5,H*.8,W*.6,H*.86); ctx.quadraticCurveTo(W*.5,H*.84,W*.4,H*.86); ctx.fill();
  }

  /* ---------------- render ---------------- */
  const segAt=z=>segs[Math.floor(z/segLen)%segs.length];
  let carY=0,carW=0;
  function drawShadow(x,y,cw){ ctx.save(); ctx.fillStyle="rgba(0,0,0,.45)"; ctx.beginPath(); ctx.ellipse(x,y,cw*.62,cw*.09,0,0,7); ctx.fill(); ctx.restore(); }
  function fx(sp){
    // sun glare
    const g=ctx.createRadialGradient(W*.72,H*.12,0,W*.72,H*.12,H*.7); g.addColorStop(0,"rgba(255,240,200,.45)"); g.addColorStop(1,"rgba(255,240,200,0)"); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
    // vignette
    const v=ctx.createRadialGradient(W/2,H/2,H*.45,W/2,H/2,H*1.05); v.addColorStop(0,"rgba(0,0,0,0)"); v.addColorStop(1,"rgba(0,0,0,"+(.45+sp*.25)+")"); ctx.fillStyle=v; ctx.fillRect(0,0,W,H);
    // top/bottom cinematic tint
    const t=ctx.createLinearGradient(0,H*.7,0,H); t.addColorStop(0,"rgba(0,20,40,0)"); t.addColorStop(1,"rgba(0,20,40,.25)"); ctx.fillStyle=t; ctx.fillRect(0,H*.7,W,H*.3);
  }
  function render(){
    const st=S(), base=segAt(position), basePct=(position%segLen)/segLen;
    const pSeg=segAt(position+playerZ), pPct=((position+playerZ)%segLen)/segLen, playerY=lerp(pSeg.p1.world.y,pSeg.p2.world.y,pPct);
    const sp=speed/maxSpeed; camH=view===1?640:view===2?800:1400;
    ctx.save(); if(shake>0) ctx.translate((Math.random()-.5)*shake*30,(Math.random()-.5)*shake*30);
    skyOff+=base.curve*sp*.9; drawSky(H/2);
    let maxy=H,x=0,dx=-(base.curve*basePct);
    for(let n=0;n<drawDist;n++){
      const seg=segs[(base.index+n)%segs.length]; seg.vis=false; seg.clip=maxy;
      project(seg.p1,playerX*roadW-x,playerY+camH,position); project(seg.p2,playerX*roadW-x-dx,playerY+camH,position);
      x+=dx; dx+=seg.curve;
      if(seg.p1.camera.z<=camDepth||seg.p2.screen.y>=seg.p1.screen.y||seg.p2.screen.y>=maxy) continue;
      drawSeg(seg,n); seg.vis=true; maxy=seg.p1.screen.y;
    }
    for(let n=drawDist-1;n>0;n--){
      const seg=segs[(base.index+n)%segs.length]; if(!seg.vis) continue; const a=seg.p1.screen;
      if(seg.gate) clipped(seg.clip,a.y,()=>drawGate(a.x,a.y,a.w,seg.gate));
      for(const s of seg.sprites){ const sx=a.x+a.scale*s.o*roadW*W/2,u=a.w;
        clipped(seg.clip,a.y,()=>{ if(s.t==="tree") drawTree(sx,a.y,u,s.c,s.s); else if(s.t==="rock") drawRock(sx,a.y,u,s.s); else drawSign(sx,a.y,u); }); }
      for(const c of seg.cars){
        const pct=(c.z%segLen)/segLen, sc=lerp(a.scale,seg.p2.screen.scale,pct), sx=lerp(a.x,seg.p2.screen.x,pct)+sc*c.offset*roadW*W/2, sy=lerp(a.y,seg.p2.screen.y,pct), u=sc*roadW*W/2;
        clipped(seg.clip,sy,()=>{
          if(c.kind==="coin"){ const r=u*.045, k=Math.abs(Math.cos(frame*.12+c.z)); ctx.fillStyle="#b37a00"; ctx.beginPath(); ctx.ellipse(sx,sy-u*.07,r*Math.max(.18,k),r,0,0,7); ctx.fill(); ctx.fillStyle="#ffd54a"; ctx.beginPath(); ctx.ellipse(sx,sy-u*.07,r*.82*Math.max(.18,k),r*.82,0,0,7); ctx.fill(); ctx.fillStyle="#fff3b0"; ctx.beginPath(); ctx.ellipse(sx-r*.2*k,sy-u*.07-r*.25,r*.25*k,r*.3,0,0,7); ctx.fill(); }
          else if(c.type==="sport") drawMustang(sx,sy,u*.2,c.color,0,0,false);
          else if(c.kind==="traffic") drawTraffic(c,sx,sy,u*(c.w||.22));
          else { drawMustang(sx,sy,u*.2,c.color,0,0,false);
            if(c.name&&n<40){ ctx.fillStyle="rgba(0,0,0,.55)"; ctx.font="800 "+Math.min(15,Math.max(9,Math.round(u*.045)))+"px Arial,sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle"; const ty=sy-u*.2*.56*1.6; const tw=ctx.measureText(c.name).width; ctx.fillRect(sx-tw/2-4,ty-8,tw+8,16); ctx.fillStyle=c.peer?"#00ff88":"#fff"; ctx.fillText(c.name,sx,ty); } }
        });
      }
    }
    if(sp>.72||nitroT>0){ ctx.strokeStyle=nitroT>0?"rgba(0,229,255,.55)":"rgba(255,255,255,.16)"; ctx.lineWidth=2;
      for(let i=0;i<14;i++){ const a=Math.random()*6.283,r1=H*.45+Math.random()*H*.2,r2=r1+H*.12*(nitroT>0?2:1);
        ctx.beginPath(); ctx.moveTo(W/2+Math.cos(a)*r1*1.6,H*.45+Math.sin(a)*r1*.8); ctx.lineTo(W/2+Math.cos(a)*r2*1.6,H*.45+Math.sin(a)*r2*.8); ctx.stroke(); } }
    // player vehicle / camera overlays
    const steer=autopilot?apSteer:(keys.left?-1:keys.right?1:steerVal);
    const braking=!!(keys.brake||ptr.brake);
    const rpm=clamp(.18+((sp*5)%1)*.7+(sp>0?.06:0)+((keys.gas||ptr.gas)?.08:0),0,1);
    if(view===0&&!(boom&&boom.t>.08)&&!(invul>0&&frame%8<4)){ const sc=lerp(pSeg.p1.screen.scale,pSeg.p2.screen.scale,pPct), cwT=Math.max(W*.1,Math.min(W*.22,sc*roadW*W/2*.24)); carW+=(cwT-carW)*.1; const cw=carW; carY+=(H*.84-carY)*.2; drawShadow(W/2,carY+cw*.02,cw); drawPlayer(W/2,carY,cw,cfg.color||"#e10600",steer*.2,steer*.025,braking); }
    else if(view===2) drawHood();
    if(boom){ const t=boom.t, cx=W/2, cy=view===0?H*.66:H*.6; if(t<.12){ ctx.fillStyle="rgba(255,255,255,"+(1-t/.12)+")"; ctx.fillRect(0,0,W,H); }
      for(let i=0;i<7;i++){ const a=i*.9+1, r=H*(.05+t*.34)*(.6+(i%3)*.25), ox=Math.cos(a)*r*.7, oy=Math.sin(a)*r*.35-t*H*.1; const al=Math.max(0,1-t/1.7);
        ctx.fillStyle="rgba("+(i%2?255:255)+","+(i%2?150:220)+",30,"+al*.85+")"; ctx.beginPath(); ctx.arc(cx+ox,cy+oy,r*.55,0,7); ctx.fill(); }
      for(let i=0;i<6;i++){ const a=i*1.1+.4, r=H*(.05+t*.12), al=Math.max(0,1-t/2); ctx.fillStyle="rgba(40,40,40,"+al*.6+")"; ctx.beginPath(); ctx.arc(cx+Math.cos(a)*r*.9,cy-t*H*.22+Math.sin(a)*r*.3,r*.45,0,7); ctx.fill(); }
      boom.p.forEach(p=>{ const px=cx+p.vx*t*W*.5, py=cy+p.vy*t*H*.5+4.5*t*t*H*.5; ctx.fillStyle=p.c; ctx.fillRect(px,py,p.s,p.s); }); }
    if(sparks.length){ ctx.fillStyle="#ffd54a"; sparks.forEach(p=>{ ctx.fillRect(p.x,p.y,3,3); }); }
    ctx.restore();
    fx(sp);
    if(view===1){ drawCockpit(sp,rpm,steer); } else if(mode==="race"){ drawGauges(sp,rpm); }
    if(st.fps&&mode==="race"){ ctx.fillStyle="#0f0"; ctx.font="700 14px monospace"; ctx.textAlign="left"; ctx.fillText(fps+" FPS",W*.09,H*.1); }
  }

  /* ---------------- logic ---------------- */
  let apSteer=0;
  function reset(){
    carY=H*.84; carW=W*.16;
    buildTrack(); makeTraffic();
    const nm=(names.length||(cfg.peersInit&&cfg.peersInit.length))?names:(cfg.noBotsDefault?[]:["RIVAL-X","NEON-7","GHOST"]);
    const nPeers=(cfg.peersInit||[]).length, N=Math.min(20,nm.length+nPeers+1), me0=gridSlot(N-1);
    position=me0[0]-playerZ; playerX=me0[1]; speed=0; state=mode==="attract"?"race":"countdown"; countdown=cfg.countdown||3.2; raceTime=0; raceClock=0; finished=false; resultShown=false;
    order=[]; nitroT=0; nitroCharges=2; shake=0; skyOff=0; frame=0; fuel=1; steerVal=0; sparks=[]; peers={};
    cars=mode==="attract"?[]:nm.slice(0,19).map((n,i)=>{ const sl=gridSlot(i); return {kind:"racer",name:n,z:sl[0],offset:sl[1],lane:LANE[i%3],base:.82+rand()*.11,speed:0,color:CAR_COLORS[i%CAR_COLORS.length],fin:false}; });
    (cfg.peersInit||[]).forEach((p,j)=>{ const sl=gridSlot(Math.min(N-2,cars.length+j)); peers[p.id]={kind:"peer",peer:true,id:p.id,name:p.name,color:p.color||"#00c389",z:sl[0],offset:sl[1],tx:sl[1],speed:0,fin:false}; });
    if(endless){ traffic=[]; coinsArr=[]; coinsGot=0; boom=null; crashed=false; distTotal=0; avoided=0; position=startZ-900-playerZ; playerX=0; nextCoinZ=startZ+3000; cars=[]; peers={}; $("raceProg").style.display="none"; }
    else if(mode==="race") $("raceProg").style.display="";
    if(mode==="attract"){ position=startZ+2000; view=1; speed=maxSpeed*.55; }
    $("rrRevive").style.display="none"; if(mode==="race"&&!endless){ const cols=["#00ff88"].concat(cars.map(c=>c.color),Object.values(peers).map(p=>p.color)); $("raceProg").innerHTML=cols.map(c=>"<i style=\"background:"+c+"\"></i>").join(""); $("raceResult").classList.remove("show"); $("raceGo").textContent=""; $("racePause").classList.remove("show"); $("raceCamTxt").textContent=["CHASE","COCKPIT","HOOD"][view]; }
    if(endless){ $("raceResult").classList.remove("show"); $("raceGo").textContent=""; $("racePause").classList.remove("show"); $("raceCamTxt").textContent=["CHASE","COCKPIT","HOOD"][view]; }
  }
  function vib(ms){ if(S().vibrate&&navigator.vibrate) try{navigator.vibrate(ms);}catch(e){} }
  function useNitro(){ if(state==="race"&&!finished&&nitroT<=0&&nitroCharges>0){ nitroCharges--; nitroT=2; vib(60); } }
  function step(dt){
    frame++; const st=S();
    if(mode==="race"){
      if(state==="countdown"){ countdown-=dt; const n=Math.ceil(countdown); $("raceGo").textContent=n>0?String(Math.min(3,n)):"GO!";
        if(countdown<=0){ state="race"; setTimeout(()=>{ if(state!=="countdown") $("raceGo").textContent=""; },700); } }
      else { raceClock+=dt; if(!finished) raceTime+=dt; }
    }
    const racing=state==="race", pSeg=segAt(position+playerZ);
    const sp=speed/maxSpeed;
    if(autopilot||mode==="attract"){ apSteer=clamp(-(playerX-(segAt(position+playerZ*3).curve*-.07))*2.2,-1,1); keys.gas=true; keys.brake=false; }
    // steering
    const sens=.5+(st.steer||6)*.22; let sIn=steerVal; if(keys.left) sIn=-1; else if(keys.right) sIn=1; if(autopilot||mode==="attract") sIn=apSteer;
    if(!(ptr.wheel)&&!keys.left&&!keys.right&&!autopilot) steerVal+=(0-steerVal)*Math.min(1,dt*(2+(st.ret||6)*1.6));
    const dxs=dt*2*Math.max(sp,.12)*sens*(racing||mode==="attract"?1:0);
    playerX+=sIn*dxs; playerX-=dt*2*sp*sp*pSeg.curve*.3;
    // throttle / brake
    const gasOn=keys.gas||ptr.gas||st.auto, brakeOn=keys.brake||ptr.brake;
    const accF=.5+(st.accel||6)*.1, brkF=.5+(st.brake||6)*.1, top=maxSpeed*(nitroT>0?1.3:1)*(1+(cfg.engineBonus||0));
    if(mode==="attract"){ speed+=((maxSpeed*.55)-speed)*dt; }
    else if(racing&&!finished){ if(brakeOn) speed-=maxSpeed*brkF*dt; else if(gasOn) speed+=maxSpeed/5*accF*(nitroT>0?2.5:1)*dt; else speed-=maxSpeed*.09*dt; }
    else if(finished){ speed-=maxSpeed*.55*dt; }
    // keep on the road: guard-rail scrape
    scrape=0;
    if(Math.abs(playerX)>.9){ const sgn=Math.sign(playerX); playerX=sgn*.9+(playerX-sgn*.9)*.2; speed-=maxSpeed*.28*dt; scrape=1; shake=Math.max(shake,.12);
      for(let i=0;i<3;i++) sparks.push({x:W/2+sgn*W*.1+Math.random()*10,y:H*.8+Math.random()*10,l:.25}); if(frame%12===0) vib(25); }
    playerX=clamp(playerX,-.95,.95);
    if(speed>top) speed=Math.max(top,speed-maxSpeed*.5*dt);
    speed=clamp(speed,0,top*1.0001);
    position+=speed*dt;
    if(nitroT>0) nitroT-=dt; if(shake>0) shake=Math.max(0,shake-dt*1.5);
    sparks=sparks.filter(p=>{ p.l-=dt; p.x+=(Math.random()-.5)*6; p.y+=3; return p.l>0; });
    fuel=Math.max(.15,fuel-dt*.003*(1+sp));
    const pz=position+playerZ;
    if(mode==="attract"){ if(pz>finishZ-3000) position=startZ+1500-playerZ; }
    if(endless){ endlessStep(dt,pz,racing); }
    if(!endless&&!finished&&mode==="race"&&pz>=finishZ){ finished=true; order.push({name:cfg.name||"YOU",time:raceTime,you:true});
      $("raceGo").textContent="FINISH!"; if(cfg.net&&cfg.net.sendFinish) cfg.net.sendFinish(raceTime); setTimeout(showResult,1500); }
    // traffic + racers + peers
    segs.forEach(s=>{ s.cars.length=0; });
    coinsArr.forEach(c=>segAt(c.z).cars.push(c));
    const all=endless?[]:cars.concat(traffic);
    traffic.forEach(t=>{ if(endless&&t.chase&&racing&&!crashed&&t.z-pz<5000&&t.z-pz>0) t.offset+=clamp(playerX-t.offset,-1,1)*dt*.35; if(racing||mode==="attract"){ t.speed=t.base*maxSpeed; t.z+=t.speed*dt; if(!endless&&t.z>segs.length*segLen-segLen*30) t.z=startZ+3000; } segAt(t.z).cars.push(t); });
    const blocker=(c,range)=>{ let b=null; all.concat(Object.values(peers)).forEach(o=>{ if(o!==c){ const g=o.z-c.z; if(g>0&&g<range&&Math.abs(o.offset-c.offset)<.3&&(!b||g<b.g)) b={g:g,o:o}; } });
      const gp=pz-c.z; if(gp>0&&gp<range&&Math.abs(playerX-c.offset)<.3&&(!b||gp<b.g)) b={g:gp,o:{offset:playerX,speed:speed}}; return b; };
    cars.forEach(c=>{
      if(racing||finished){
        const cs=segAt(c.z); let spd=c.base*maxSpeed*(1-Math.min(.12,Math.abs(cs.curve)*.012));
        const gap=c.z-pz; if(gap>9000) spd*=.97; else if(gap<-9000) spd*=1.04;
        const b=blocker(c,1500); let tgt=c.lane;
        if(b){ tgt=c.offset+(b.o.offset>c.offset?-.55:.55); if(b.g<650) spd=Math.min(spd,(b.o.speed||spd)*.97); }
        c.speed=spd; c.z+=spd*dt; c.offset+=clamp(tgt-c.offset,-1,1)*dt*1.4; c.offset=clamp(c.offset,-.8,.8);
        if(!c.fin&&c.z>=finishZ){ c.fin=true; order.push({name:c.name,time:raceClock}); }
      }
      segAt(c.z).cars.push(c);
    });
    Object.values(peers).forEach(p=>{ if(!p.fin) p.z+=(p.speed||0)*dt; p.offset+=(p.tx-p.offset)*Math.min(1,dt*8); if(p.z>=finishZ&&!p.fin&&!p.finDone){ /* wait for finish message */ } segAt(p.z).cars.push(p); });
    // collisions
    all.forEach(c=>{ if(c.kind!=="traffic"&&!c.kind) return; const dz=c.z-pz;
      if(dz>0&&dz<segLen*1.2&&Math.abs(c.offset-playerX)<(c.kind==="traffic"?(c.w||.22)+.1:.27)&&speed>c.speed){ speed=c.speed*.6; position=c.z-playerZ-segLen*1.2; shake=.4; vib(80); } });
    if(frame%6===0&&cfg.net&&cfg.net.sendState&&mode==="race") cfg.net.sendState({z:Math.round(pz),x:+playerX.toFixed(3),s:Math.round(speed)});
    if(mode==="race"&&frame%4===0) updateHud();
    if(S().sound) audioUpdate(sp); else audioOff();
  }
  function endlessStep(dt,pz,racing){
    if(crashed){ if(boom){ boom.t+=dt; } speed=Math.max(0,speed-maxSpeed*2*dt); return; }
    if(!racing) return;
    distTotal+=speed*dt;
    const lvl=Math.min(1,distTotal/(segLen*2600));
    // spawn enemies: more & faster the further you go
    const target=Math.round(5+lvl*19);
    if(traffic.length<target&&frame%4===0){
      const z=pz+6500+rand()*9000, lane=LANE[Math.floor(rand()*3)];
      if(!traffic.some(t=>Math.abs(t.z-z)<1500&&Math.abs(t.offset-lane)<.3)){
        const r=rand(), sport=lvl>.12&&r<.12+lvl*.4, types=["hatch","pickup","truck","hatch","pickup"], type=sport?"sport":types[Math.floor(rand()*types.length)];
        traffic.push({kind:"traffic",type:type,z:z,offset:lane,lane:lane,base:sport?.4+rand()*.2+lvl*.28:.22+rand()*.2+lvl*.12,speed:0,chase:sport&&lvl>.35&&rand()<.6,
          color:sport?CAR_COLORS[Math.floor(rand()*CAR_COLORS.length)]:TRAFFIC_COLORS[Math.floor(rand()*TRAFFIC_COLORS.length)],w:type==="truck"?.27:.22}); } }
    traffic=traffic.filter(t=>{ const keep=t.z>pz-3500&&t.z<pz+24000; if(!keep&&t.z<=pz-3500) avoided++; return keep; });
    // coins
    while(nextCoinZ<pz+16000){ const lane=(rand()*1.5-.75), n=4+Math.floor(rand()*3); for(let i=0;i<n;i++) coinsArr.push({kind:"coin",z:nextCoinZ+i*450,offset:clamp(lane+Math.sin(i*.8)*.12,-.8,.8),speed:0}); nextCoinZ+=5500+rand()*5000; }
    coinsArr=coinsArr.filter(c=>{ const dz=c.z-pz; if(dz<-segLen) return false;
      if(Math.abs(dz)<segLen*.9&&Math.abs(c.offset-playerX)<.2){ coinsGot++; blip(); return false; } return true; });
    // crash
    if(invul>0){ invul-=dt; return; }
    for(const t of traffic){ const dz=t.z-pz; if(Math.abs(dz)<segLen*.9&&Math.abs(t.offset-playerX)<(t.w||.22)*.7+.1){ doCrash(); break; } }
    // wrap the endless road
    if(pz>(segs.length-260)*segLen){ const D=pz-(startZ+1500); position-=D; traffic.forEach(t=>t.z-=D); coinsArr.forEach(c=>c.z-=D); nextCoinZ-=D; }
  }
  function doCrash(){
    crashed=true; state="crashed"; shake=1; vib(300);
    const cols=["#ff9800","#ffd54a","#e53935","#222","#bbb"]; boom={t:0,p:Array.from({length:34},()=>({vx:(Math.random()-.5)*2.2,vy:-Math.random()*1.6-.2,s:3+Math.random()*7,c:cols[Math.floor(Math.random()*cols.length)]}))};
    boomSound(); setTimeout(showEndlessResult,1900);
  }
  function showEndlessResult(){
    if(resultShown) return; resultShown=true; const km=distTotal/segLen*.012;
    $("rrTitle").textContent="💥 CAR CRASHED!"; $("rrTitle").className="";
    $("rrSub").textContent="DISTANCE "+km.toFixed(2)+" KM  ·  🪙 "+coinsGot+" COINS";
    $("rrList").innerHTML=["<div class='rrow me'><b>🏁</b><span>DISTANCE</span><i>"+km.toFixed(2)+" KM</i></div>","<div class='rrow'><b>🪙</b><span>COINS COLLECTED</span><i>+"+coinsGot+"</i></div>","<div class='rrow'><b>🚗</b><span>CARS PASSED</span><i>"+avoided+"</i></div>","<div class='rrow'><b>⏱</b><span>SURVIVED</span><i>"+fmt(raceTime)+"</i></div>"].join("");
    $("rrAgain").textContent="PLAY AGAIN"; $("raceResult").classList.add("show");
    const rb=$("rrRevive"), ri=cfg.reviveInfo?cfg.reviveInfo():null; rb.style.display=""; rb.textContent=ri?("♻ REVIVE · "+ri):"♻ NO FUEL / 💎 — OPEN STORE"; rb.classList.toggle("dis",!ri);
    if(cfg.onFinish) cfg.onFinish({endless:true,coins:coinsGot-reported,km:km,time:raceTime,passed:avoided}); reported=coinsGot; finishedReported=true;
  }
  let finishedReported=false;
  function leaveEndless(){ if(endless&&coinsGot>reported&&cfg.onFinish){ const d=coinsGot-reported; reported=coinsGot; finishedReported=true; cfg.onFinish({endless:true,coins:d,km:distTotal/segLen*.012,time:raceTime,passed:avoided}); } }
  function doRevive(){
    if(!endless||!crashed||!cfg.onRevive||!cfg.onRevive()) return;
    crashed=false; boom=null; state="race"; resultShown=false; finishedReported=false; invul=2.5; shake=0;
    const pz=position+playerZ; traffic=traffic.filter(t=>Math.abs(t.z-pz)>9000); speed=maxSpeed*.35; playerX=clamp(playerX,-.6,.6);
    $("raceResult").classList.remove("show"); $("rrRevive").style.display="none"; $("raceGo").textContent="GO!"; setTimeout(()=>{ if(state==="race") $("raceGo").textContent=""; },700);
  }
  function updateHud(){
    const pz=position+playerZ,pr=clamp((pz-startZ)/(finishZ-startZ),0,1), st=S();
    let place=1+cars.filter(c=>c.z>pz).length+Object.values(peers).filter(p=>p.z>pz).length; if(finished){ const o=order.slice().sort((a,b)=>a.time-b.time); place=o.findIndex(x=>x.you)+1; }
    const mph=st.unit==="mph", spd=Math.round(speed/maxSpeed*260*(mph?.621:1));
    $("raceSpeed").textContent=spd; $("raceUnit").textContent=mph?"MPH":"KM/H";
    $("racePos").textContent=place+"/"+(cars.length+Object.keys(peers).length+1); $("raceTime").textContent=fmt(Math.max(0,raceTime));
    $("raceNitro").textContent="BOOST x"+nitroCharges; $("raceNitroBtn").classList.toggle("dis",nitroCharges<=0&&nitroT<=0);
    if(endless){ $("racePos").textContent="🪙 "+coinsGot; $("raceTime").textContent=(distTotal/segLen*.012).toFixed(2)+" KM"; return; }
    const dots=$("raceProg").children; dots[0].style.left=(pr*100)+"%";
    cars.forEach((c,i)=>{ if(dots[i+1]) dots[i+1].style.left=(clamp((c.z-startZ)/(finishZ-startZ),0,1)*100)+"%"; });
    Object.values(peers).forEach((p,j)=>{ const d=dots[cars.length+1+j]; if(d) d.style.left=(clamp((p.z-startZ)/(finishZ-startZ),0,1)*100)+"%"; });
  }
  function showResult(){
    if(resultShown) return; resultShown=true;
    const sorted=order.slice().sort((a,b)=>a.time-b.time), win=sorted[0], you=sorted.findIndex(o=>o.you)+1, total=cars.length+Object.keys(peers).length+1;
    $("rrTitle").textContent=win.you?"🏆 YOU WIN!":"WINNER: "+win.name; $("rrTitle").className=win.you?"gold":"";
    $("rrSub").textContent="YOUR POSITION: "+you+"/"+total+"  ·  TIME "+fmt(order.find(o=>o.you).time)+(cfg.fee?(win.you?"  ·  🪙 WON +"+(cfg.fee*((cfg.payers||total)-1)):"  ·  🪙 LOST -"+cfg.fee):"");
    const rows=sorted.map((o,i)=>"<div class='rrow"+(o.you?" me":"")+"'><b>"+(i+1)+"</b><span>"+o.name+"</span><i>"+fmt(o.time)+"</i></div>");
    cars.filter(c=>!c.fin).concat(Object.values(peers).filter(p=>!p.fin)).forEach(c=>rows.push("<div class='rrow'><b>-</b><span>"+c.name+"</span><i>RACING</i></div>"));
    $("rrList").innerHTML=rows.join(""); $("raceResult").classList.add("show");
    if(cfg.onFinish) cfg.onFinish({place:you,total:total,payers:cfg.payers||total,win:!!win.you,winner:win.name,time:order.find(o=>o.you).time,racers:cars.map(c=>c.name).concat(Object.values(peers).map(p=>p.name))});
  }

  /* ---------------- sound (real engine loop, pitch follows speed) ---------------- */
  let eng=null, startSnd=null, ac=null, startPlayed=false;
  function mkAudio(src,loop){ const a=new Audio(src); a.loop=!!loop; try{ a.preservesPitch=false; a.webkitPreservesPitch=false; a.mozPreservesPitch=false; }catch(e){} return a; }
  const volume=()=>(S().volume==null?7:S().volume)/10;
  function audioUpdate(sp){
    try{ if(!eng){ eng=mkAudio("snd/engine.ogg",true); }
      if(state==="countdown"&&!startPlayed&&mode==="race"){ startPlayed=true; startSnd=mkAudio("snd/start.ogg",false); startSnd.volume=Math.min(1,volume()); startSnd.play().catch(()=>{}); }
      const live=!paused&&(state==="race"||state==="countdown"); if(!live||crashed){ if(!eng.paused) eng.pause(); return; }
      const gas=keys.gas||ptr.gas||S().auto; const rate=state==="countdown"?.7:Math.max(.5,Math.min(2.6,.62+sp*1.5+(gas?.18:0)));
      eng.playbackRate=rate; eng.volume=Math.max(0,Math.min(1,volume()*(state==="countdown"?.35:gas?1:.55)));
      if(eng.paused) eng.play().catch(()=>{}); }catch(e){}
  }
  function audioOff(){ try{ if(eng) eng.pause(); if(startSnd) startSnd.pause(); }catch(e){} }
  function acx(){ if(!ac){ const A=window.AudioContext||window.webkitAudioContext; if(A) ac=new A(); } if(ac&&ac.state==="suspended") ac.resume(); return ac; }
  function blip(){ if(!S().sound) return; try{ const c=acx(); if(!c) return; const o=c.createOscillator(),g=c.createGain(); o.type="square"; o.frequency.setValueAtTime(880,c.currentTime); o.frequency.setValueAtTime(1320,c.currentTime+.06); g.gain.setValueAtTime(.08*volume(),c.currentTime); g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.18); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime+.2); }catch(e){} }
  function boomSound(){ if(!S().sound) return; try{ const c=acx(); if(!c) return; const n=c.sampleRate*1.4, buf=c.createBuffer(1,n,c.sampleRate), d=buf.getChannelData(0); for(let i=0;i<n;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.2);
      const src=c.createBufferSource(); src.buffer=buf; const f=c.createBiquadFilter(); f.type="lowpass"; f.frequency.value=700; const g=c.createGain(); g.gain.value=1.2*volume(); src.connect(f); f.connect(g); g.connect(c.destination); src.start(); }catch(e){} }

  /* ---------------- loop / input ---------------- */
  function loop(t){
    if(!running) return;
    const dt=Math.min(.1,(t-lastT)/1000); lastT=t; fpsN++; fpsT+=dt; if(fpsT>=1){ fps=fpsN; fpsN=0; fpsT=0; }
    if(!paused){ acc+=dt*timeScale; let g=0; while(acc>=1/60&&g++<30){ step(1/60); acc-=1/60; } } else acc=0;
    render(); raf=requestAnimationFrame(loop);
  }
  function resize(){
    const q=S().quality||"med"; qScale=q==="low"?.7:q==="high"?1.25:1; drawDist=q==="low"?60:q==="high"?120:90;
    const s=Math.min(window.devicePixelRatio||1,1.25)*qScale; W=cv.width=Math.max(320,Math.round(cv.clientWidth*s)); H=cv.height=Math.max(180,Math.round(cv.clientHeight*s));
  }
  function setView(v){ view=v%3; if(mode==="race") $("raceCamTxt").textContent=["CHASE","COCKPIT","HOOD"][view]; }
  const onKeyDown=e=>{ if(!running) return; const k=e.key.toLowerCase();
    if(k==="arrowleft"||k==="a") keys.left=true; if(k==="arrowright"||k==="d") keys.right=true; if(k==="arrowup"||k==="w") keys.gas=true; if(k==="arrowdown"||k==="s") keys.brake=true;
    if(k===" "||k==="n") useNitro(); if(k==="c") setView(view+1); };
  const onKeyUp=e=>{ const k=e.key.toLowerCase();
    if(k==="arrowleft"||k==="a") keys.left=false; if(k==="arrowright"||k==="d") keys.right=false; if(k==="arrowup"||k==="w") keys.gas=false; if(k==="arrowdown"||k==="s") keys.brake=false; };
  const onResize=()=>{ if(running) resize(); };

  /* wheel + pedals (DOM) */
  const wheel=mode==="race"?$("wheelCtl"):null; let wAng=0,wStart=0,wBase=0;
  function wheelPointer(e){ const r=wheel.getBoundingClientRect(); return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2)); }
  function setWheel(a){ wAng=clamp(a,-2.3,2.3); steerVal=clamp(wAng/1.75,-1,1); wheel.firstElementChild.style.transform="rotate("+(wAng*57.3)+"deg)"; }
  const binds=[];
  function on(el,ev,fn){ el.addEventListener(ev,fn); binds.push([el,ev,fn]); }
  function bindDom(){
    on(wheel,"pointerdown",e=>{ e.preventDefault(); ptr.wheel=true; wStart=wheelPointer(e); wBase=wAng; try{wheel.setPointerCapture(e.pointerId);}catch(x){} });
    on(wheel,"pointermove",e=>{ if(!ptr.wheel) return; let d=wheelPointer(e)-wStart; while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; setWheel(wBase+d); });
    const rel=e=>{ ptr.wheel=false; };
    on(wheel,"pointerup",rel); on(wheel,"pointercancel",rel);
    const pedal=(id,key)=>{ const el=$(id); on(el,"pointerdown",e=>{ e.preventDefault(); ptr[key]=true; el.classList.add("down"); try{el.setPointerCapture(e.pointerId);}catch(x){} });
      const up=e=>{ ptr[key]=false; el.classList.remove("down"); }; on(el,"pointerup",up); on(el,"pointercancel",up); on(el,"lostpointercapture",up); };
    pedal("pedGas","gas"); pedal("pedBrake","brake");
    on($("raceNitroBtn"),"pointerdown",e=>{ e.preventDefault(); useNitro(); });
    on($("raceCamBtn"),"pointerdown",e=>{ e.preventDefault(); setView(view+1); });
    on($("racePauseBtn"),"pointerdown",e=>{ e.preventDefault(); paused=true; audioOff(); $("racePause").classList.add("show"); });
    on($("rpResume"),"click",()=>{ paused=false; $("racePause").classList.remove("show"); });
    on($("rpExit"),"click",()=>{ leaveEndless(); E.stop(); cfg.onExit&&cfg.onExit(); });
    on($("raceExit"),"click",()=>{ leaveEndless(); E.stop(); cfg.onExit&&cfg.onExit(); });
    on($("rrRevive"),"click",doRevive);
    on($("rrHome"),"click",()=>{ leaveEndless(); E.stop(); cfg.onExit&&cfg.onExit(); });
    on($("rrAgain"),"click",()=>{ E.stop(); cfg.onAgain?cfg.onAgain():cfg.onExit&&cfg.onExit(); });
    // frame-sync wheel return: keep DOM wheel graphic in sync with spring-back
    const sync=()=>{ if(!running) return; if(!ptr.wheel&&!keys.left&&!keys.right){ wAng=steerVal*1.75; wheel.firstElementChild.style.transform="rotate("+(wAng*57.3)+"deg)"; } requestAnimationFrame(sync); }; sync();
  }

  E.start=function(){
    resize(); reset(); running=true; lastT=performance.now(); acc=0;
    addEventListener("keydown",onKeyDown); addEventListener("keyup",onKeyUp); addEventListener("resize",onResize);
    if(mode==="race"){ bindDom(); wheel.firstElementChild.style.transform="rotate(0deg)"; }
    raf=requestAnimationFrame(loop);
  };
  E.stop=function(){ running=false; cancelAnimationFrame(raf); audioOff(); removeEventListener("keydown",onKeyDown); removeEventListener("keyup",onKeyUp); removeEventListener("resize",onResize);
    binds.forEach(b=>b[0].removeEventListener(b[1],b[2])); binds.length=0; if(current===E) current=null; };
  E.setPeer=function(id,d){ let p=peers[id]; if(!p){ p=peers[id]={kind:"peer",peer:true,id:id,name:d.name||"PLAYER",color:d.color||"#00c389",z:d.z||0,offset:d.x||0,tx:d.x||0,speed:0,fin:false}; }
    if(d.name) p.name=d.name; if(d.color) p.color=d.color; if(d.z!=null){ p.z+=(d.z-p.z)*.6; p.tx=d.x; p.speed=d.s||0; } };
  E.peerFinish=function(id,time){ const p=peers[id]; if(!p||p.fin) return; p.fin=true; order.push({name:p.name,time:time}); };
  E.removePeer=function(id){ delete peers[id]; };
  E.view=()=>view;
  return E;
}

/* ===================================================================== */
return {
  start:function(cfg){ if(current) current.stop(); cfg.mode="race"; current=Engine($("raceCv"),cfg); current.start(); return current; },
  attract:function(canvas){ if(attractEng) attractEng.stop(); attractEng=Engine(canvas,{mode:"attract",settings:{quality:"low"},seed:7}); attractEng.start(); return attractEng; },
  stopAttract:function(){ if(attractEng){ attractEng.stop(); attractEng=null; } },
  stop:function(){ if(current) current.stop(); },
  current:function(){ return current; }
};
})();
