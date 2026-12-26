"use strict";
/* ===== LOBBY: fixed garage stage (picture) + cars standing on the turntable. Cars only spin in place when dragged by hand. ===== */
const Lobby={ rot:0, sc:null, list:[], cam:{eye:[0,3.3,9.6],target:[0,.9,0],fov:55},
  init(){ if(!window.Car3D||!Car3D.ok) return; this.sc=Car3D.createScene(byId("lobbyCv")); this.refresh(); this.drag(); },
  drag(){ const d=byId("lobbyDrag"); if(!d) return; let x0=null, self=this;
    const mv=e=>{ if(x0===null) return; self.rot+=(e.clientX-x0)*.012; x0=e.clientX; self.refresh(true); e.preventDefault(); };
    const up=()=>{ x0=null; };
    d.addEventListener("pointerdown",e=>{ x0=e.clientX; try{d.setPointerCapture(e.pointerId);}catch(_){} });
    d.addEventListener("pointermove",mv); d.addEventListener("pointerup",up); d.addEventListener("pointercancel",up); },
  setCars(a){ this.list=a||[]; this.refresh(); },
  refresh(noTags){ if(!this.sc) return;
    let l=this.list.length?this.list:[{key:"me",me:true,name:meName(),lvl:levelInfo(SAVE.matches).lvl,vb:!!SAVE.vb}];
    l=l.map(e=>e.me?Object.assign({},e,{model:SAVE.car||"blue",name:meName(),vb:!!SAVE.vb}):e).slice(0,4);
    const n=l.length, TH={1:[0],2:[-30,30],3:[-48,0,48],4:[-62,-21,21,62]}[n], R=n===1?0:2.9, objs=[];
    l.forEach((e,i)=>{ const t=TH[i]*Math.PI/180, x=Math.sin(t)*R, z=Math.cos(t)*R*.8-.2; e._p={x:x,z:z,t:t}; objs.push({model:e.model||"blue",x:x,y:0,z:z,yaw:Math.PI+(n===1?.5:t*.7)+this.rot,scale:n===1?1/2.25:n===2?1/2.9:1/3.4}); });
    const vp=this.sc.draw(objs,this.cam); if(noTags) return; const pr=(x,y,z)=>{ const cx=vp[0]*x+vp[4]*y+vp[8]*z+vp[12], cy=vp[1]*x+vp[5]*y+vp[9]*z+vp[13], cw=vp[3]*x+vp[7]*y+vp[11]*z+vp[15]; return [(cx/cw*.5+.5)*100,(1-(cy/cw*.5+.5))*100]; };
    byId("lobbyTags").innerHTML=l.map(e=>{ const p=e._p, g=pr(p.x,0,p.z), g2=pr(p.x+2,0,p.z), f=pr(p.x+Math.sin(p.t)*1.2,0,p.z+1.5), w=Math.abs(g2[0]-g[0])*1.5;
      return `<div class="ltag ${e.me?"me":""}" data-k="${e.key||""}" style="left:${f[0]}%;top:${f[1]+1}%"><b>${esc(e.name||"PLAYER")}${vbHTML(e.vb)}${e.lead?" 👑":""}</b><small>LV ${e.lvl||1} <i class="mic" data-k="${e.key||""}">${e.key&&typeof vcIcon==="function"?vcIcon(e.key):"🔈"}</i></small></div>`; }).join("");
  }
};
byId("lobbyTags").addEventListener("click",e=>{ const t=e.target.closest(".ltag"); if(!t||t.classList.contains("me")||!t.dataset.k) return; const k=t.dataset.k, m=SQ.members[k]; if(!m) return; const f=SAVE.friends.find(x=>x.k===k); openFp(f||{k:k,name:m.name,uid:uidOf(k)}); });
byId("lobbyInv").addEventListener("click",()=>openFr());
