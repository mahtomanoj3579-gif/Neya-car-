"use strict";
/* falling snow overlay (lobby/menus only - paused during races to keep driving smooth) */
(function(){ const cv=document.getElementById("snow"); if(!cv) return; const cx=cv.getContext("2d"); let W=0,H=0,fl=[];
  function size(){ const r=cv.getBoundingClientRect(); W=cv.width=Math.max(2,r.width>>1); H=cv.height=Math.max(2,r.height>>1); }
  size(); window.addEventListener("resize",size);
  for(let i=0;i<70;i++) fl.push({x:Math.random(),y:Math.random(),r:1+Math.random()*2.4,v:.04+Math.random()*.09,w:Math.random()*6});
  let last=0; function tick(t){ requestAnimationFrame(tick); const race=document.getElementById("s5"); const on=!(race&&race.classList.contains("active"))&&!document.hidden; cv.style.display=on?"block":"none"; if(!on||t-last<33) return; last=t;
    if(!W||W<10) size(); cx.clearRect(0,0,W,H); cx.fillStyle="rgba(255,255,255,.85)";
    fl.forEach(f=>{ f.y+=f.v*.033; f.w+=.03; f.x+=Math.sin(f.w)*.0006; if(f.y>1.02){ f.y=-.02; f.x=Math.random(); } cx.beginPath(); cx.arc(f.x*W,f.y*H,f.r,0,6.3); cx.fill(); }); }
  requestAnimationFrame(tick); })();
