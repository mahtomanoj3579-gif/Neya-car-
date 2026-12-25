"use strict";
/* ============================ CARS ============================ */
const CARS=[{id:"blue",n:"BLUE CLASSIC",c:0,d:0,sp:0},{id:"steel",n:"STEEL TRUCK",c:150000,d:50,sp:.02},{id:"monster",n:"MONSTER XL",c:250000,d:50,sp:.03},
  {id:"suv",n:"BLACK SUV",c:350000,d:50,sp:.05},{id:"gt",n:"ORANGE GT",c:500000,d:50,sp:.12}];
/* old saves: drop removed cars, keep the free one */
(function(){ const ok=id=>CARS.some(c=>c.id===id); SAVE.cars=(Array.isArray(SAVE.cars)?SAVE.cars:[]).filter(ok); if(SAVE.cars.indexOf("blue")<0) SAVE.cars.unshift("blue"); if(!ok(SAVE.car)||SAVE.cars.indexOf(SAVE.car)<0) SAVE.car="blue"; save(); })();
const curCar=()=>CARS.find(c=>c.id===SAVE.car)||CARS[0];
function applyCar(){ try{ Lobby.refresh(); }catch(e){} }
function renderCars(){ if(byId("mBag").classList.contains("show")) renderBag(); }
