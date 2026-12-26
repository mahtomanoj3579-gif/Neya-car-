"use strict";
/* ============================ BAG (all cars + BUY) ============================ */
let bagSel=""; const bagThumbs={}; let thTimer=0;
function fillThumbs(){ clearTimeout(thTimer); const im=[...byId("bagGrid").querySelectorAll("img[data-id]")].filter(i=>!i.getAttribute("src")); if(!im.length||!byId("mBag").classList.contains("show")) return;
  im.slice(0,4).forEach(i=>{ try{ bagThumbs[i.dataset.id]=Car3D.thumb(i.dataset.id,"#fff"); i.src=bagThumbs[i.dataset.id]; }catch(e){} }); thTimer=setTimeout(fillThumbs,30); }
function openBag(){ bagSel=SAVE.car; renderBag(); openM("mBag"); }
function renderBag(){
  const c=CARS.find(k=>k.id===bagSel)||CARS[0], own=SAVE.cars.indexOf(c.id)>=0, cur=c.id===SAVE.car;
  const th=id=>window.Car3D&&Car3D.ok?Car3D.thumb(id,"#fff"):""; const thumbs=bagThumbs;
  byId("bagGrid").innerHTML=CARS.map(k=>{ const o=SAVE.cars.indexOf(k.id)>=0;
    return `<div class="ccard ${k.id===bagSel?"on":""} ${o?"":"lk"}" data-car="${k.id}"><img data-id="${k.id}" src="${thumbs[k.id]||""}">${k.n}<small>${k.id===SAVE.car?"✔ IN USE":o?"OWNED":"🪙 "+fmt(k.c)+" + 💎 "+k.d}</small></div>`; }).join("");
  byId("bagImg").src=th(c.id); fillThumbs(); byId("bagName").textContent=c.n;
  byId("bagInfo").textContent=own?(cur?"✔ IN USE":"✔ OWNED"):"🪙 "+fmt(c.c)+"  +  💎 "+c.d;
  const sp=Math.min(100,60+c.sp*300+SAVE.up.engine*3);
  byId("bagStats").innerHTML=[["TOP SPEED",sp],["HANDLING",Math.min(100,55+SAVE.up.handling*4)]].map(a=>`<div class="stat"><span>${a[0]}</span><div class="b"><i style="width:${a[1]}%"></i></div></div>`).join("");
  const b=byId("bagBuy"); b.className="btn"+(own&&cur?" dis":"");
  b.textContent=own?(cur?"✔ IN USE":"USE THIS CAR"):"BUY · 🪙 "+fmt(c.c)+" + 💎 "+c.d;
}
byId("bagGrid").addEventListener("click",e=>{ const x=e.target.closest("[data-car]"); if(!x) return; bagSel=x.dataset.car; renderBag(); });
byId("bagBuy").addEventListener("click",()=>{
  const c=CARS.find(k=>k.id===bagSel); if(!c) return; const own=SAVE.cars.indexOf(c.id)>=0;
  if(!own){
    if(SAVE.coins<c.c){ toast("NEED 🪙 "+fmt(c.c)+" — OPEN STORE",true); return; }
    if(SAVE.diamonds<c.d){ toast("NEED 💎 "+c.d+" — OPEN STORE",true); return; }
    SAVE.coins-=c.c; SAVE.diamonds-=c.d; SAVE.cars.push(c.id); (SAVE.carAt=SAVE.carAt||{})[c.id]=Date.now(); toast("🎉 "+c.n+" IS YOURS!"); }
  SAVE.car=c.id; save(); renderTop(); applyCar(); renderBag(); });
