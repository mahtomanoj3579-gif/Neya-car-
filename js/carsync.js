"use strict";
/* ===== CAR SYNC: new cars uploaded from the Control app are downloaded at game start (with MB / % on the loading screen) ===== */
const AppCfg={ d:{}, t:0, p:null,
  load(){ if(this.p&&Date.now()-this.t<20000) return this.p; this.t=Date.now(); this.p=(async()=>{ try{ const ac=new AbortController(), to=setTimeout(()=>ac.abort(),12000); const r=await fetch(gBase()+"/config/app.json",{cache:"no-store",signal:ac.signal}); clearTimeout(to); if(r.ok){ const j=await r.json(); this.d=j||{}; try{ localStorage.setItem("appCfgC",JSON.stringify(this.d)); }catch(e){} return this.d; } }catch(e){}
    try{ this.d=JSON.parse(localStorage.getItem("appCfgC")||"{}")||{}; }catch(e){ this.d={}; } return this.d; })(); return this.p; } };
const CarSync={ busy:false, done:false, loaded:0, total:0, ver:{}, idb:null,
  open(){ return new Promise(r=>{ try{ const q=indexedDB.open("carcache",1); q.onupgradeneeded=()=>q.result.createObjectStore("m"); q.onsuccess=()=>r(q.result); q.onerror=()=>r(null); }catch(e){ r(null); } }); },
  get(k){ return new Promise(r=>{ if(!this.idb) return r(null); try{ const q=this.idb.transaction("m").objectStore("m").get(k); q.onsuccess=()=>r(q.result||null); q.onerror=()=>r(null); }catch(e){ r(null); } }); },
  put(k,v){ return new Promise(r=>{ if(!this.idb) return r(); try{ const t=this.idb.transaction("m","readwrite"); t.objectStore("m").put(v,k); t.oncomplete=()=>r(); t.onerror=()=>r(); }catch(e){ r(); } }); },
  reg(id,d){ Object.keys(d.mats||{}).forEach(k=>Car3D.addMat(k,{c:d.mats[k],spec:.9,shin:90,refl:.4,emis:0}));
    const u8=s=>{ const b=atob(s),a=new Uint8Array(b.length); for(let i=0;i<b.length;i++) a[i]=b.charCodeAt(i); return a.buffer; };
    Car3D.register(id,{POS:new Int16Array(u8(d.p)),NOR:new Int8Array(u8(d.n)),IDX:new Uint16Array(u8(d.i)),meta:d.meta,q:d.q,cx:0,cy:d.cy,cz:0}); },
  async dl(id,sz){ const ac=new AbortController(), to=setTimeout(()=>ac.abort(),90000);
    try{ const r=await fetch(gBase()+"/carsData/"+encodeURIComponent(id)+".json",{signal:ac.signal}); if(!r.ok) throw new Error("http "+r.status); let txt="";
      if(r.body&&r.body.getReader){ const rd=r.body.getReader(), dc=new TextDecoder(); for(;;){ const x=await rd.read(); if(x.done) break; this.loaded+=x.value.length; txt+=dc.decode(x.value,{stream:true}); } txt+=dc.decode(); }
      else { txt=await r.text(); this.loaded+=txt.length; }
      return JSON.parse(txt); } finally{ clearTimeout(to); } },
  async start(){ if(this.busy||typeof Car3D==="undefined"||!Car3D.ok) { this.done=true; return; } this.busy=true; this.loaded=0; this.total=0; const cf=await AppCfg.load();
    try{ if(!this.idb) this.idb=await this.open(); let idx=null;
      try{ const ac=new AbortController(), t=setTimeout(()=>ac.abort(),15000); const r=await fetch(gBase()+"/carsIdx.json",{cache:"no-store",signal:ac.signal}); clearTimeout(t); if(r.ok){ idx=await r.json()||{}; try{ localStorage.setItem("carsIdxC",JSON.stringify(idx)); }catch(e){} } }catch(e){}
      if(!idx){ try{ idx=JSON.parse(localStorage.getItem("carsIdxC")||"null"); }catch(e){} }
      { /* built-in cars can be hidden from the Control app (blue is the default and always stays) */
        if(!this.base) this.base=CARS.filter(c=>!c.remote).slice(); const hc=Array.isArray(cf.hc)?cf.hc:[];
        this.base.forEach(b=>{ const at=CARS.indexOf(b), hid=b.id!=="blue"&&hc.indexOf(b.id)>=0; if(hid&&at>=0) CARS.splice(at,1); else if(!hid&&at<0) CARS.splice(this.base.indexOf(b),0,b); }); }
      idx=idx||{}; const ids=Object.keys(idx).filter(k=>idx[k]&&idx[k].on!==false);
      CARS.forEach((c,i)=>{ if(c.remote&&ids.indexOf(c.id)<0){ CARS.splice(i,1); } });
      const need=[]; for(const id of ids){ const m=idx[id]; let c=CARS.find(x=>x.id===id); if(!c){ c={id:id,remote:true}; CARS.push(c); } c.n=m.n; c.c=m.c|0; c.d=m.d|0; c.sp=+m.sp||0;
        if(this.ver[id]===m.v) continue; const ch=await this.get(id); if(ch&&ch.v===m.v){ try{ this.reg(id,ch.d); this.ver[id]=m.v; continue; }catch(e){} } need.push(id); this.total+=m.sz||200000; }
      for(const id of need){ try{ const d=await this.dl(id,idx[id].sz); this.reg(id,d); this.ver[id]=idx[id].v; await this.put(id,{v:idx[id].v,d:d}); }catch(e){ console.warn("car",id,e); } }
      if(SAVE.car&&!CARS.some(c=>c.id===SAVE.car)&&SAVE.car!=="blue"){ /* car was removed by admin */ SAVE.car="blue"; save(); }
    }catch(e){ console.warn("carsync",e); }
    this.busy=false; this.done=true; try{ Lobby.refresh(); if(byId("mBag").classList.contains("show")) renderBag(); }catch(e){} }
};
setInterval(()=>{ if(CarSync.done&&!CarSync.busy&&!document.hidden) CarSync.start(); },300000);
