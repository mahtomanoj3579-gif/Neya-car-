"use strict";
/* ============================ SHOP ============================ */
const PAY_CODE="8409821498";            // secret unlock code (anyone reading the app files can see it)
const ITEMS=[{id:"coins",ic:"🪙",nm:"Gold Coins",sub:"1,000 coins per pack · 1 AD",ads:1,price:10,give:p=>SAVE.coins+=1000*p},
  {id:"dia",ic:"💎",nm:"Blue Diamonds",sub:"50 diamonds per pack · 2 ADS",ads:2,price:49,give:p=>SAVE.diamonds+=50*p},
  {id:"fuel",ic:"⛽",nm:"Fuel Refill",sub:"+5 fuel per pack · 1 AD",ads:1,price:5,give:p=>SAVE.fuel+=5*p},
  {id:"coinsxl",ic:"💰",nm:"Mega Coins",sub:"10,000 coins per pack · 5 ADS",ads:5,price:90,give:p=>SAVE.coins+=10000*p},
  {id:"vault",ic:"🏦",nm:"Coin Vault",sub:"50,000 coins per pack · 20 ADS",ads:20,price:399,give:p=>SAVE.coins+=50000*p},
  {id:"diaxl",ic:"💠",nm:"Diamond Chest",sub:"300 diamonds per pack · 10 ADS",ads:10,price:249,give:p=>SAVE.diamonds+=300*p}];
let cart={};
function openShop(){ cart={}; renderShop(); openM("mShop"); }
function renderShop(){
  byId("shopBody").innerHTML=ITEMS.map(i=>`<div class="item"><div class="ic">${i.ic}</div><div class="nm">${i.nm}<small>${i.sub}</small></div><div class="pr">₹${i.price}</div>
   <div class="qty"><div data-q="${i.id}" data-d="-1">−</div><span>${cart[i.id]||0}</span><div data-q="${i.id}" data-d="1">+</div></div></div>`).join("");
  const tot=ITEMS.reduce((s,i)=>s+(cart[i.id]||0)*i.price,0); byId("shopTotal").textContent="₹"+tot; byId("shopBuy").classList.toggle("dis",tot===0); byId("shopBuy").textContent="WATCH ADS & GET";
}
byId("shopBody").addEventListener("click",e=>{ const q=e.target.closest("[data-q]"); if(!q) return; const id=q.dataset.q; cart[id]=Math.max(0,Math.min(99,(cart[id]||0)+(+q.dataset.d))); renderShop(); });
const AD_SRC="https://afders.org/1/7ab4ca15624ab4cd9468751c37f9a631", AD_SECS=20;
let adNeed=0, adDone=0, adBusy=false, adTok=0;
const cartAds=()=>ITEMS.reduce((n,i)=>n+(cart[i.id]||0)*i.ads,0);
function adRender(){ byId("adCount").textContent="ADS WATCHED "+adDone+" / "+adNeed; byId("adBtn").textContent=adBusy?"AD PLAYING...":"▶ WATCH AD "+(adDone+1)+" OF "+adNeed; byId("adBtn").classList.toggle("dis",adBusy); }
function grantCart(){ ITEMS.forEach(i=>{ if(cart[i.id]) i.give(cart[i.id]); }); cart={}; save(); closeM("mCode"); closeM("mShop"); renderTop(); toast("PURCHASE SUCCESSFUL ✔"); }
byId("shopBuy").addEventListener("click",()=>{ adNeed=cartAds(); if(!adNeed) return; adDone=0; adBusy=false; adTok++; byId("adFill").style.width="0"; byId("adMsg").textContent="TAP THE BUTTON TO START AD"; byId("payCode").value=""; byId("payErr").textContent=""; adRender(); startAd(); if(!window.AndroidBridge) openM("mCode"); });
function adAfter(){ adBusy=false; adDone++; byId("adFill").style.transition="width .4s"; byId("adFill").style.width=(adDone/adNeed*100)+"%";
  if(adDone>=adNeed){ grantCart(); } else { byId("adMsg").textContent="AD "+adDone+" DONE ✔ — NEXT AD..."; adRender(); toast("AD "+adDone+"/"+adNeed+" DONE ✔"); setTimeout(startAd,700); } }
window.__adResult=function(r){ if(!adBusy) return;
  if(r==="ok") adAfter();
  else { adBusy=false; openM("mCode"); byId("adMsg").textContent=r==="cancel"?"AD CLOSED EARLY — NO REWARD. TRY AGAIN":"AD NOT AVAILABLE RIGHT NOW — NO REWARD. CHECK INTERNET & TRY AGAIN"; adRender(); toast("NO AD — NO REWARD",true); } };
function startAd(){ if(adBusy||!adNeed) return; adBusy=true; adRender();
  if(window.AndroidBridge&&AndroidBridge.showAd){ byId("adMsg").textContent="OPENING AD... REWARD COMES ONLY AFTER THE AD PLAYS"; try{ AndroidBridge.showAd(); }catch(e){ window.__adResult("fail"); } return; }
  /* desktop/browser test fallback */
  const tok=++adTok; try{ const old=document.getElementById("adScript"); if(old) old.remove(); const sc=document.createElement("script"); sc.id="adScript"; sc.async=true; sc.setAttribute("data-cfasync","false"); sc.src=AD_SRC; document.body.appendChild(sc); }catch(e){}
  let t=AD_SECS; const iv=setInterval(()=>{ if(tok!==adTok){ clearInterval(iv); return; } t--; byId("adMsg").textContent="AD PLAYING... "+t+"s"; if(t<=0){ clearInterval(iv); adAfter(); } },1000); }
byId("adBtn").addEventListener("click",startAd);
byId("payOk").addEventListener("click",()=>{
  if(byId("payCode").value.trim()!==PAY_CODE){ byId("payErr").textContent="WRONG CODE — गलत कोड"; toast("WRONG CODE",true); return; }
  grantCart(); });
