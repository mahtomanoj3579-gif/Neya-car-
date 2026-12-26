"use strict";
/* ============================ MUSIC ============================ */
const SONGS=["Aaye Ho Meri Zindagi Mein","Mere Rang Mein Rangne Wali","Jidhar Dekhta Hun Udhar Tum Hi","Dekha Ek Khwab (Silsila)","Na Bujhlam — Bhojpuri"];
const XSONGS=[]; /* songs added from the Control app: {n,url} */
const Snd=(function(){
  const lobby=new Audio("snd/lobby.mp3"); lobby.loop=true; let song=null, cur=-1, want="lobby";
  const vol=()=>SAVE.settings.music?Math.min(1,SAVE.settings.musicVol/10):0;
  function apply(){ lobby.volume=vol(); if(song) song.volume=vol();
    if(want==="lobby"&&SAVE.settings.music){ if(lobby.paused) lobby.play().catch(()=>{}); } else lobby.pause();
    if(song&&!SAVE.settings.music) song.pause(); else if(song&&song.paused&&want==="race") song.play().catch(()=>{}); }
  function playSong(i){ stopSong(); if(i<0||!SAVE.settings.music){ cur=-1; renderPick(); return; } cur=i; song=new Audio(i<SONGS.length?"snd/song"+(i+1)+".mp3":XSONGS[i-SONGS.length].url); song.volume=vol(); song.onended=()=>playSong((cur+1)%(SONGS.length+XSONGS.length)); song.play().catch(()=>{}); renderPick(); }
  function stopSong(){ if(song){ song.onended=null; song.pause(); song=null; } }
  function renderPick(){ byId("songPick").innerHTML=SONGS.concat(XSONGS.map(x=>x.n)).map((n,i)=>`<div data-i="${i}" class="${i===cur?"on":""}">${i===cur?"▶ ":"🎵 "}${i+1}. ${n}</div>`).join("")+`<div data-i="-1" class="${cur<0?"on":""}">⏹ MUSIC OFF</div>`; }
  document.addEventListener("pointerdown",()=>{ apply(); },true);
  document.addEventListener("visibilitychange",()=>{ if(document.hidden){ lobby.pause(); if(song) song.pause(); } else apply(); });
  renderPick();
  return { lobby(){ want="lobby"; stopSong(); cur=-1; renderPick(); apply(); }, race(){ want="race"; lobby.pause(); }, refresh:apply, play:playSong, pick:renderPick, setLobby(u){ if(!u||lobby.getAttribute("src")===u) return; lobby.src=u; lobby.loop=true; try{lobby.load();}catch(e){} apply(); } };
})();
byId("raceMusicBtn").addEventListener("pointerdown",e=>{ e.preventDefault(); byId("songPick").classList.toggle("show"); });
byId("songPick").addEventListener("click",e=>{ const d=e.target.closest("[data-i]"); if(!d) return; Snd.play(+d.dataset.i); byId("songPick").classList.remove("show"); });
Snd.refresh();
