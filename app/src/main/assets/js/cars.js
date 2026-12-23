"use strict";
/* ============================ CARS ============================ */
const CARS=[{id:"mustang",n:"MUSTANG",c:0,d:0,sp:0},{id:"thar",n:"THAR 4x4",c:100000,d:50,sp:0,img:"cars/thar.jpg"},{id:"fortuner",n:"FORTUNER",c:200000,d:50,sp:.02,img:"cars/fortuner.jpg"},
  {id:"m4",n:"M4 COUPE",c:300000,d:50,sp:.05,img:"cars/m4.jpg"},{id:"amg",n:"AMG GT",c:400000,d:50,sp:.08,img:"cars/amg.jpg"}];
const curCar=()=>CARS.find(c=>c.id===SAVE.car)||CARS[0];
let buyCar="";
function applyCar(){ const c=curCar(), mus=c.id==="mustang", im=byId("carImg"), gi=byId("garImg");
  im.classList.toggle("hide",mus||(typeof side!=="undefined"&&side!=="home")); if(!mus) im.src=c.img;
  byId("garCv").classList.toggle("hide",!mus); gi.classList.toggle("hide",mus); if(!mus) gi.src=c.img;
  byId("carCv").classList.toggle("carx",!mus); }
function renderCars(){ byId("garCars").innerHTML=CARS.map(c=>{ const own=SAVE.cars.indexOf(c.id)>=0;
  return `<div class="ccard ${c.id===SAVE.car?"on":""} ${own?"":"lk"}" data-car="${c.id}">${c.img?`<img src="${c.img}">`:`<img src="hero.jpg" style="object-position:center">`}${c.n}<small>${c.id===SAVE.car?"✔ SELECTED":own?"TAP TO USE":"🪙 "+fmt(c.c)+" + 💎 "+c.d}</small></div>`; }).join(""); }
byId("garCars").addEventListener("click",e=>{ const x=e.target.closest("[data-car]"); if(!x) return; const c=CARS.find(k=>k.id===x.dataset.car);
  if(SAVE.cars.indexOf(c.id)<0){
    if(buyCar!==c.id){ buyCar=c.id; toast("TAP AGAIN TO BUY "+c.n+" · 🪙 "+fmt(c.c)+" + 💎 "+c.d); setTimeout(()=>{ if(buyCar===c.id) buyCar=""; },3000); return; }
    buyCar=""; if(SAVE.coins<c.c){ toast("NEED 🪙 "+fmt(c.c)+" — OPEN STORE",true); return; } if(SAVE.diamonds<c.d){ toast("NEED 💎 "+c.d+" — OPEN STORE",true); return; }
    SAVE.coins-=c.c; SAVE.diamonds-=c.d; SAVE.cars.push(c.id); toast("🎉 "+c.n+" IS YOURS!"); }
  SAVE.car=c.id; save(); renderTop(); renderCars(); applyCar(); });
