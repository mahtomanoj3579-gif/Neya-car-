"use strict";
/* falling snow overlay: fine layered flakes over every screen (lighter during races) */
(function(){ const cv=document.getElementById("snow"); if(!cv) return; const cx=cv.getContext("2d"); let W=0,H=0,fl=[],S=1;
  function size(){ const r=cv.getBoundingClientRect(); S=Math.max(1,Math.min(2,window.devicePixelRatio||1)); W=cv.width=Math.max(2,Math.round(r.width*S)); H=cv.height=Math.max(2,Math.round(r.height*S)); }
  size(); window.addEventListener("resize",size);
  for(let i=0;i<140;i++){ const z=Math.random(); fl.push({x:Math.random(),y:Math.random(),z:z,r:.5+z*z*2.1,v:.035+z*.1,w:Math.random()*6,d:.0004+Math.random()*.0008}); }
  let last=0; function tick(t){ requestAnimationFrame(tick); if(document.hidden||t-last<32) return; last=t;
    const race=document.getElementById("s5"), inRace=race&&race.classList.contains("active"); if(!W||W<10||Math.abs(cv.clientWidth*S-W)>4) size();
    cx.clearRect(0,0,W,H); const n=inRace?55:fl.length, k=S;
    for(let i=0;i<n;i++){ const f=fl[i]; f.y+=f.v*.032; f.w+=.025; f.x+=Math.sin(f.w)*f.d+.00025*f.z; if(f.y>1.02){ f.y=-.02; f.x=Math.random(); } if(f.x>1.02) f.x=-.02;
      const px=f.x*W, py=f.y*H, rr=f.r*k; cx.fillStyle="rgba(255,255,255,"+(.35+f.z*.6).toFixed(2)+")"; cx.beginPath(); cx.arc(px,py,rr,0,6.3); cx.fill(); if(rr>1.8*k){ cx.fillStyle="rgba(200,235,255,.18)"; cx.beginPath(); cx.arc(px,py,rr*2,0,6.3); cx.fill(); } } }
  requestAnimationFrame(tick); })();
