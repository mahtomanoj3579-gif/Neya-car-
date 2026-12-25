"use strict";
/* ===== squad voice chat: WebRTC mesh, signalling over the same MQTT brokers (Link) ===== */
const VC={on:false,mic:true,spk:true,stream:null,link:null,peers:{},auds:{},timer:0,denied:false,starting:false,talk:{},an:{},q:Promise.resolve(),pend:{}};
const VCFG={iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:"stun:stun1.l.google.com:19302"},
  {urls:["turn:openrelay.metered.ca:80","turn:openrelay.metered.ca:443","turn:openrelay.metered.ca:443?transport=tcp","turns:openrelay.metered.ca:443?transport=tcp"],username:"openrelayproject",credential:"openrelayproject"}]};
/* speaking detector (WebAudio analyser per stream) */
let vcAC=null;
function vcWatch(k,stream){ try{ vcAC=vcAC||new (window.AudioContext||window.webkitAudioContext)(); if(vcAC.state==="suspended") vcAC.resume();
  const an=vcAC.createAnalyser(); an.fftSize=512; vcAC.createMediaStreamSource(stream).connect(an); VC.an[k]={an:an,buf:new Uint8Array(an.fftSize)}; }catch(e){} }
setInterval(()=>{ let ch=false; Object.keys(VC.an).forEach(k=>{ const o=VC.an[k]; o.an.getByteTimeDomainData(o.buf); let m=0; for(let i=0;i<o.buf.length;i++){ const v=Math.abs(o.buf[i]-128); if(v>m) m=v; }
  const t=m>14&&!(k===GU.key&&!VC.mic); if(VC.talk[k]!==t){ VC.talk[k]=t; ch=true; } });
  document.querySelectorAll(".mic[data-k]").forEach(e=>{ const t=!!VC.talk[e.dataset.k]; if(e.classList.contains("talk")!==t) e.classList.toggle("talk",t); }); },150);
function vcUI(){ ["vcMic","micB"].forEach(id=>{ const e=byId(id); if(!e) return; const off=!(VC.on&&VC.mic); e.classList.toggle("off",off); e.textContent=off?"🔇":"🎤"; });
  ["vcSpk","spkB"].forEach(id=>{ const e=byId(id); if(!e) return; e.classList.toggle("off",!VC.spk); e.textContent=VC.spk?"🔊":"🔈"; }); }
function vcPeer(k,init){ if(VC.peers[k]) return VC.peers[k]; const pc=new RTCPeerConnection(VCFG); VC.peers[k]=pc;
  VC.stream.getTracks().forEach(t=>pc.addTrack(t,VC.stream));
  pc.onicecandidate=e=>{ if(e.candidate&&VC.link) VC.link.publish({t:"c",f:GU.key,to:k,c:e.candidate}); };
  pc.ontrack=e=>{ let a=VC.auds[k]; if(!a){ a=document.createElement("audio"); a.autoplay=true; a.playsInline=true; document.body.appendChild(a); VC.auds[k]=a; } a.srcObject=e.streams[0]; a.muted=!VC.spk; vcWatch(k,e.streams[0]); const p=a.play(); if(p&&p.catch) p.catch(()=>{}); if(typeof renderSquad==="function") renderSquad(); };
  pc.onconnectionstatechange=()=>{ if(["failed","closed","disconnected"].includes(pc.connectionState)){ try{ pc.close(); }catch(x){} delete VC.peers[k]; delete VC.an[k]; delete VC.talk[k]; if(VC.auds[k]){ VC.auds[k].remove(); delete VC.auds[k]; } if(typeof renderSquad==="function") renderSquad(); } };
  return pc; }
function vcMsg(m){ VC.q=VC.q.then(()=>vcMsg1(m)).catch(()=>{}); }
async function vcFlush(k){ const pc=VC.peers[k]; if(!pc||!pc.remoteDescription) return; const l=VC.pend[k]||[]; VC.pend[k]=[]; for(const c of l){ try{ await pc.addIceCandidate(c); }catch(e){} } }
async function vcMsg1(m){ try{ if(!VC.on||!m||m.f===GU.key||(m.to&&m.to!==GU.key)) return;
  if(m.t==="hi"){ if(GU.key<m.f&&!VC.peers[m.f]){ const pc=vcPeer(m.f,true); const o=await pc.createOffer(); await pc.setLocalDescription(o); VC.link.publish({t:"o",f:GU.key,to:m.f,sdp:pc.localDescription}); } }
  else if(m.t==="o"){ if(VC.peers[m.f]){ try{ VC.peers[m.f].close(); }catch(e){} delete VC.peers[m.f]; } VC.pend[m.f]=[]; const pc=vcPeer(m.f,false); await pc.setRemoteDescription(m.sdp); await vcFlush(m.f); const a=await pc.createAnswer(); await pc.setLocalDescription(a); VC.link.publish({t:"a",f:GU.key,to:m.f,sdp:pc.localDescription}); }
  else if(m.t==="a"){ const pc=VC.peers[m.f]; if(pc&&!pc.currentRemoteDescription){ await pc.setRemoteDescription(m.sdp); await vcFlush(m.f); } }
  else if(m.t==="c"){ const pc=VC.peers[m.f]; if(!pc) return; if(pc.remoteDescription){ try{ await pc.addIceCandidate(m.c); }catch(e){} } else (VC.pend[m.f]=VC.pend[m.f]||[]).push(m.c); } }catch(e){ console.warn("vc",e); } }
async function vcStart(auto){ if(VC.on||VC.starting) return VC.on; if(typeof SQ==="undefined"||!SQ.host||typeof GU==="undefined"||!GU){ if(!auto) toast("पहले दोस्त को स्क्वाड में जोड़ो",true); return false; }
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||typeof RTCPeerConnection==="undefined"){ if(!auto) toast("इस फोन पर वॉइस सपोर्ट नहीं",true); VC.denied=true; return false; }
  VC.starting=true;
  try{ VC.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}); }catch(e){ VC.starting=false; VC.denied=true; toast("माइक की अनुमति दें — फोन सेटिंग में Microphone ON करें",true); return false; }
  VC.starting=false;
  VC.on=true; VC.mic=true; vcWatch(GU.key,VC.stream); VC.link=new Link("bypass-voice-"+SQ.host,vcMsg); VC.link.onup=()=>VC.link.publish({t:"hi",f:GU.key});
  VC.timer=setInterval(()=>{ if(VC.link) VC.link.publish({t:"hi",f:GU.key}); },9000); vcUI(); toast("VOICE ON 🎤"); return true; }
function vcStop(){ if(!VC.on) return; VC.on=false; clearInterval(VC.timer); try{ VC.link&&VC.link.close(); }catch(e){} VC.link=null; Object.values(VC.peers).forEach(p=>{ try{ p.close(); }catch(e){} }); VC.peers={}; Object.values(VC.auds).forEach(a=>a.remove()); VC.auds={}; try{ VC.stream&&VC.stream.getTracks().forEach(t=>t.stop()); }catch(e){} VC.stream=null; VC.an={}; VC.talk={}; vcUI(); }
function vcSync(){ /* squad changed: restart voice channel if host changed */ if(VC.on&&VC.link&&VC.link.topic!=="bypass-voice-"+SQ.host){ vcStop(); } }
async function vcMic(){ if(!VC.on){ VC.denied=false; await vcStart(); return; } VC.mic=!VC.mic; VC.stream.getAudioTracks().forEach(t=>t.enabled=VC.mic); vcUI(); toast(VC.mic?"MIC ON":"MIC MUTED"); }
function vcSpk(){ VC.spk=!VC.spk; Object.values(VC.auds).forEach(a=>a.muted=!VC.spk); vcUI(); toast(VC.spk?"SPEAKER ON":"SPEAKER OFF"); }
["vcMic","micB"].forEach(id=>{ const e=byId(id); if(e) e.onclick=vcMic; }); ["vcSpk","spkB"].forEach(id=>{ const e=byId(id); if(e) e.onclick=vcSpk; });
vcUI();
