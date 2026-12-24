"use strict";
/* ============================ SHOP ============================ */
const PAY_CODE="8409821498";            // secret unlock code (anyone reading the app files can see it)
const ITEMS=[{id:"coins",ic:"🪙",nm:"Gold Coins",u:"coins",amt:1000,ads:1,price:10,k:"c"},
  {id:"dia",ic:"💎",nm:"10 Diamonds",u:"diamonds",amt:10,ads:2,price:10,k:"d"},
  {id:"dia15",ic:"💎",nm:"15 Diamonds",u:"diamonds",amt:15,ads:3,price:15,k:"d"},
  {id:"dia25",ic:"💎",nm:"25 Diamonds",u:"diamonds",amt:25,ads:5,price:25,k:"d"},
  {id:"fuel",ic:"⛽",nm:"Fuel Refill",u:"fuel",amt:5,ads:1,price:5,k:"f"},
  {id:"coinsxl",ic:"💰",nm:"Mega Coins",u:"coins",amt:10000,ads:5,price:90,k:"c"},
  {id:"vault",ic:"🏦",nm:"Coin Vault",u:"coins",amt:50000,ads:20,price:399,k:"c"},
  {id:"diaxl",ic:"💠",nm:"Diamond Chest",u:"diamonds",amt:50,ads:10,price:50,k:"d"},
  {id:"diavt",ic:"💠",nm:"Diamond Vault",u:"diamonds",amt:100,ads:20,price:100,k:"d"}];
ITEMS.forEach(i=>{ i.off=false; Object.defineProperty(i,"sub",{get(){ return fmt(i.amt)+" "+i.u+" per pack · "+i.ads+(i.ads>1?" ADS":" AD"); }});
  i.give=p=>{ if(i.k==="c") SAVE.coins+=i.amt*p; else if(i.k==="d") SAVE.diamonds+=i.amt*p; else SAVE.fuel+=i.amt*p; }; });
/* remote shop config (Game Control app -> config/shop) */
function applyShopCfg(c){ if(!c) return; ITEMS.forEach(i=>{ const o=c[i.id]; if(!o) return; if(+o.amt>0) i.amt=Math.floor(+o.amt); if(+o.ads>0) i.ads=Math.floor(+o.ads); i.off=!!o.off; }); if(typeof renderShop==="function"&&cart) renderShop(); }
async function loadShopCfg(){ try{ if(!GATE_ON) return; const r=await fetch(gBase()+"/config/shop.json",{cache:"no-store"}); if(r.ok) applyShopCfg(await r.json()); }catch(e){} }
let cart={};
function openShop(){ cart={}; renderShop(); openM("mShop"); }
function renderShop(){
  byId("shopBody").innerHTML=ITEMS.filter(i=>!i.off).map(i=>`<div class="item"><div class="ic">${i.ic}</div><div class="nm">${i.nm}<small>${i.sub}</small></div><div class="pr">₹${i.price}</div>
   <div class="qty"><div data-q="${i.id}" data-d="-1">−</div><span>${cart[i.id]||0}</span><div data-q="${i.id}" data-d="1">+</div></div></div>`).join("");
  const tot=ITEMS.reduce((s,i)=>s+(cart[i.id]||0)*i.price,0); byId("shopTotal").textContent="₹"+tot; byId("shopBuy").classList.toggle("dis",tot===0); byId("shopBuy").textContent="WATCH ADS & GET";
}
byId("shopBody").addEventListener("click",e=>{ const q=e.target.closest("[data-q]"); if(!q) return; const id=q.dataset.q; cart[id]=Math.max(0,Math.min(99,(cart[id]||0)+(+q.dataset.d))); renderShop(); });
const AD_SRC="https://afders.org/1/7ab4ca15624ab4cd9468751c37f9a631", AD_SECS=30;
let adNeed=0, adDone=0, adBusy=false, adTok=0;
const cartAds=()=>ITEMS.reduce((n,i)=>n+(cart[i.id]||0)*i.ads,0);
function adRender(){ byId("adCount").textContent="ADS WATCHED "+adDone+" / "+adNeed; byId("adBtn").textContent=adBusy?"AD PLAYING...":"▶ WATCH AD "+(adDone+1)+" OF "+adNeed; byId("adBtn").classList.toggle("dis",adBusy); }
function grantCart(){ ITEMS.forEach(i=>{ if(cart[i.id]){ i.give(cart[i.id]); logSale(i,cart[i.id]); } }); cart={}; save(); closeM("mCode"); closeM("mShop"); renderTop(); toast("PURCHASE SUCCESSFUL ✔"); }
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

/* purchase log -> Game Control (SHOP page) */
function logSale(i,q){ try{ if(!GATE_ON||!GU) return; fetch(gBase()+"/sales.json",{method:"POST",body:JSON.stringify({uid:GU.key,name:GU.name,email:GU.email,pack:i.id,nm:i.nm,qty:q,ads:i.ads*q,amt:i.amt*q,unit:i.u,at:Date.now()})}); }catch(e){} }
