"use strict";
/* ============================ SETTINGS ============================ */
function openSettings(){
  const S=SAVE.settings;
  const sl=(k,l)=>`<div class="srow"><label>${l}</label><input type="range" min="1" max="10" value="${S[k]}" data-k="${k}"><span class="val">${S[k]}</span></div>`;
  const sg=(k,l,opts)=>`<div class="srow"><label>${l}</label><div class="seg" data-k="${k}">${opts.map(o=>`<div class="${S[k]===o[0]?"on":""}" data-v="${o[0]}">${o[1]}</div>`).join("")}</div></div>`;
  const tg=(k,l)=>`<div class="srow"><label>${l}</label><div class="tog ${S[k]?"on":""}" data-t="${k}"></div></div>`;
  byId("setBody").innerHTML=`<div class="sgroup">CONTROLS</div>`+sl("steer","Steering Sensitivity (fast turn)")+sl("ret","Wheel Return Speed")+sl("accel","Acceleration Response (fast speed)")+sl("brake","Brake Power")
   +tg("auto","Auto Accelerate")+sg("swap","Controls Layout",[[false,"WHEEL LEFT"],[true,"WHEEL RIGHT"]])
   +`<div class="sgroup">CAMERA</div>`+sg("cam","Default Camera",[[0,"CHASE"],[1,"COCKPIT"],[2,"HOOD"]])
   +`<div class="sgroup">AUDIO &amp; FEEL</div>`+tg("music","Music")+sl("musicVol","Music Volume")+tg("sound","Engine &amp; FX Sound")+sl("volume","Engine / FX Volume")+tg("vibrate","Vibration")
   +`<div class="sgroup">GRAPHICS &amp; UNITS</div>`+sg("quality","Graphics Quality",[["low","LOW"],["med","MEDIUM"],["high","HIGH"]])+tg("fps","Show FPS")+sg("unit","Speed Unit",[["kmh","KM/H"],["mph","MPH"]])
   +`<div class="sgroup">👤 MY ACCOUNT</div><div class="srow"><label>नाम · ईमेल · पासवर्ड</label><button class="btn" id="acctBtn" style="flex:1">बदलें / CHANGE</button></div>`
   +`<div class="sgroup">🎮 MY CONTROLS</div><div class="srow"><label>बटन ऊपर-नीचे / साइज़</label><button class="btn cyan" id="ctlBtn" style="flex:1">अपना कंट्रोल ठीक करें</button></div>`;
  openM("mSet");
}
byId("setBody").addEventListener("input",e=>{ const k=e.target.dataset.k; if(!k) return; SAVE.settings[k]=+e.target.value; e.target.nextElementSibling.textContent=e.target.value; save(); Snd.refresh(); });
byId("setBody").addEventListener("click",e=>{
  const sg=e.target.closest(".seg>div"); if(sg){ const k=sg.parentNode.dataset.k; let v=sg.dataset.v; if(v==="true")v=true; else if(v==="false")v=false; else if(!isNaN(v)&&v!=="")v=+v; SAVE.settings[k]=v; save(); [...sg.parentNode.children].forEach(c=>c.classList.toggle("on",c===sg)); return; }
  const t=e.target.closest(".tog"); if(t){ const k=t.dataset.t; SAVE.settings[k]=!SAVE.settings[k]; t.classList.toggle("on",SAVE.settings[k]); save(); Snd.refresh(); } });
byId("setReset").addEventListener("click",()=>{ SAVE.settings=Object.assign({},DEFSET); save(); openSettings(); toast("SETTINGS RESET"); });
