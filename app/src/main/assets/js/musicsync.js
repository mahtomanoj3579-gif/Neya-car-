"use strict";
/* ===== MUSIC SYNC: songs uploaded from the Control app download at game start (MB / % on the loading screen) and play in the game ===== */
const MusicSync={ busy:false, done:false, ver:{},
  async dl(id){ const ac=new AbortController(), to=setTimeout(()=>ac.abort(),120000);
    try{ const r=await fetch(gBase()+"/musicData/"+encodeURIComponent(id)+"/d.json",{signal:ac.signal}); if(!r.ok) throw new Error("http "+r.status); let txt="";
      if(r.body&&r.body.getReader){ const rd=r.body.getReader(), dc=new TextDecoder(); for(;;){ const x=await rd.read(); if(x.done) break; CarSync.loaded+=x.value.length; txt+=dc.decode(x.value,{stream:true}); } }
      else { txt=await r.text(); CarSync.loaded+=txt.length; }
      const b64=JSON.parse(txt), bin=atob(b64), a=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) a[i]=bin.charCodeAt(i); return a.buffer; } finally{ clearTimeout(to); } },
  async start(){ if(this.busy) return; this.busy=true;
    try{ if(!CarSync.idb) CarSync.idb=await CarSync.open(); const cf=await AppCfg.load(); Snd.hide(cf.hs); let idx=null;
      try{ const ac=new AbortController(), t=setTimeout(()=>ac.abort(),15000); const r=await fetch(gBase()+"/musicIdx.json",{cache:"no-store",signal:ac.signal}); clearTimeout(t); if(r.ok){ idx=await r.json(); try{ localStorage.setItem("musicIdxC",JSON.stringify(idx||{})); }catch(e){} } }catch(e){}
      if(!idx){ try{ idx=JSON.parse(localStorage.getItem("musicIdxC")||"null"); }catch(e){} }
      idx=idx||{}; const ids=Object.keys(idx).filter(k=>idx[k]&&idx[k].on!==false), urls={};
      for(const id of ids){ const m=idx[id]; if(this.ver[id]&&this.ver[id].v===m.v){ urls[id]=this.ver[id].u; continue; }
        let buf=null; const ch=await CarSync.get("mus_"+id);
        if(ch&&ch.v===m.v&&ch.b) buf=ch.b;
        else { CarSync.total+=m.sz||1500000; try{ buf=await this.dl(id); await CarSync.put("mus_"+id,{v:m.v,b:buf}); }catch(e){ console.warn("music",id,e); } }
        if(buf){ const u=URL.createObjectURL(new Blob([buf],{type:m.t||"audio/mpeg"})); this.ver[id]={v:m.v,u:u}; urls[id]=u; } }
      /* lobby: newest ON lobby track; race list: all ON "song" tracks */
      const lob=ids.filter(k=>idx[k].slot==="lobby"&&urls[k]).sort((a,b)=>(idx[b].at||0)-(idx[a].at||0))[0];
      if(lob) Snd.setLobby(urls[lob]);
      XSONGS.length=0; ids.filter(k=>idx[k].slot!=="lobby"&&urls[k]).sort((a,b)=>(idx[a].at||0)-(idx[b].at||0)).forEach(k=>XSONGS.push({n:idx[k].n,url:urls[k]}));
      Snd.pick();
    }catch(e){ console.warn("musicsync",e); }
    this.busy=false; this.done=true; }
};
setInterval(()=>{ if(MusicSync.done&&!MusicSync.busy&&!document.hidden) MusicSync.start(); },300000);
