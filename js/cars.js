"use strict";
/* ============================ CARS ============================ */
const CARS=[{id:"mustang",n:"MUSTANG",c:0,d:0,sp:0},{id:"thar",n:"THAR 4x4",c:100000,d:50,sp:0},{id:"fortuner",n:"FORTUNER",c:200000,d:50,sp:.02},
  {id:"m4",n:"M4 COUPE",c:300000,d:50,sp:.05},{id:"m4w",n:"M4 WINTER",c:350000,d:50,sp:.05},{id:"amg",n:"AMG GT",c:400000,d:50,sp:.08},{id:"sto",n:"STO SUPER",c:500000,d:50,sp:.12}];
const curCar=()=>CARS.find(c=>c.id===SAVE.car)||CARS[0];
let buyCar="";
function applyCar(){ const id=curCar().id; if(viewer) viewer.setModel(id); if(gviewer) gviewer.setModel(id); }
function renderCars(){ byId("garCars").innerHTML=CARS.map(c=>{ const own=SAVE.cars.indexOf(c.id)>=0;
  return `<div class="ccard ${c.id===SAVE.car?"on":""} ${own?"":"lk"}" data-car="${c.id}"><img src="${window.Car3D&&Car3D.ok?Car3D.thumb(c.id,SAVE.color):''}">${c.n}<small>${c.id===SAVE.car?"✔ SELECTED":own?"TAP TO USE":"🪙 "+fmt(c.c)+" + 💎 "+c.d}</small></div>`; }).join(""); }
byId("garCars").addEventListener("click",e=>{ const x=e.target.closest("[data-car]"); if(!x) return; const c=CARS.find(k=>k.id===x.dataset.car);
  if(SAVE.cars.indexOf(c.id)<0){
    if(buyCar!==c.id){ buyCar=c.id; toast("TAP AGAIN TO BUY "+c.n+" · 🪙 "+fmt(c.c)+" + 💎 "+c.d); setTimeout(()=>{ if(buyCar===c.id) buyCar=""; },3000); return; }
    buyCar=""; if(SAVE.coins<c.c){ toast("NEED 🪙 "+fmt(c.c)+" — OPEN STORE",true); return; } if(SAVE.diamonds<c.d){ toast("NEED 💎 "+c.d+" — OPEN STORE",true); return; }
    SAVE.coins-=c.c; SAVE.diamonds-=c.d; SAVE.cars.push(c.id); (SAVE.carAt=SAVE.carAt||{})[c.id]=Date.now(); toast("🎉 "+c.n+" IS YOURS!"); }
  SAVE.car=c.id; save(); renderTop(); renderCars(); applyCar(); });
