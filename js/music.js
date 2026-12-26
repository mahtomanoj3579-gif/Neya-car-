"use strict";
/* ============================ MUSIC ============================ */
const SONGS=["Aaye Ho Meri Zindagi Mein","Mere Rang Mein Rangne Wali","Jidhar Dekhta Hun Udhar Tum Hi","Dekha Ek Khwab (Silsila)","Na Bujhlam — Bhojpuri"];
const XSONGS=[]; /* songs added from the Control app: {n,url} */
const Snd=(function(){
  const lobby=new Audio("snd/lobby.mp3"); lobby.loop=true; let song=null, cur=-1, want="lobby", HID=[];
  const total=()=>SONGS.length+XSONGS.length, nextOk=i=>{ for(let k=1;k<=total();k++){ const j=(i+k)%total(); if(HID.indexOf(j)<0) return j; } return -1; };
  const vol=()=>SAVE.settings.music?Math.min(1,SAVE.settings.musicVol/10):0;
  function apply(){ lobby.volume=vol(); if(song) song.volume=vol();
    if(want==="lobby"&&SAVE.settings.music){ if(lobby.paused) lobby.play().catch(()=>{}); } else lobby.pause();
    if(song&&!SAVE.settings.music) song.pause(); else if(song&&song.paused&&want==="race") song.play().catch(()=>{}); }
  function playSong(i){ stopSong(); if(i<0||!SAVE.settings.music){ cur=-1; renderPick(); return; } cur=i; song=new Audio(i<SONGS.length?"snd/song"+(i+1)+".mp3":XSONGS[i-SONGS.length].url); song.volume=vol(); song.onended=()=>playSong(nextOk(cur)); song.play().catch(()=>{}); renderPick(); }
  function stopSong(){ if(song){ song.onended=null; song.pause(); song=null; } }
  function renderPick(){ let q=0; byId("songPick").innerHTML=SONGS.concat(XSONGS.map(x=>x.n)).map((n,i)=>HID.indexOf(i)>=0?"":`<div data-i="${i}" class="${i===cur?"on":""}">${i===cur?"▶ ":"🎵 "}${++q}. ${n}</div>`).join("")+`<div data-i="-1" class="${cur<0?"on":""}">⏹ MUSIC OFF</div>`; }
  document.addEventListener("pointerdown",()=>{ apply(); },true);
  document.addEventListener("visibilitychange",()=>{ if(document.hidden){ lobby.pause(); if(song) song.pause(); } else apply(); });
  renderPick();
  return { lobby(){ want="lobby"; stopSong(); cur=-1; renderPick(); apply(); }, race(){ want="race"; lobby.pause(); }, refresh:apply, play:playSong, pick:renderPick, hide(a){ HID=(a||[]).map(x=>(+x)-1).filter(x=>x>=0&&x<SONGS.length); if(cur>=0&&HID.indexOf(cur)>=0){ stopSong(); cur=-1; } renderPick(); }, setLobby(u){ if(!u||lobby.getAttribute("src")===u) return; lobby.src=u; lobby.loop=true; try{lobby.load();}catch(e){} apply(); } };
})();
byId("raceMusicBtn").addEventListener("pointerdown",e=>{ e.preventDefault(); byId("songPick").classList.toggle("show"); });
byId("songPick").addEventListener("click",e=>{ const d=e.target.closest("[data-i]"); if(!d) return; Snd.play(+d.dataset.i); byId("songPick").classList.remove("show"); });
Snd.refresh();
