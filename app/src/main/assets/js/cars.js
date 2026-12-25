"use strict";
/* ============================ CARS ============================ */
const CARS=[{id:"mustang",n:"MUSTANG",c:0,d:0,sp:0},{id:"thar",n:"THAR 4x4",c:100000,d:50,sp:0},{id:"fortuner",n:"FORTUNER",c:200000,d:50,sp:.02},
  {id:"m4",n:"M4 COUPE",c:300000,d:50,sp:.05},{id:"m4w",n:"M4 WINTER",c:350000,d:50,sp:.05},{id:"amg",n:"AMG GT",c:400000,d:50,sp:.08},{id:"sto",n:"STO SUPER",c:500000,d:50,sp:.12}];
const curCar=()=>CARS.find(c=>c.id===SAVE.car)||CARS[0];
function applyCar(){ const id=curCar().id; if(viewer) viewer.setModel(id); if(gviewer) gviewer.setModel(id); }
function renderCars(){ if(byId("mBag").classList.contains("show")) renderBag(); }
