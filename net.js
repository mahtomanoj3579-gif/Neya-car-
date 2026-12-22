/* =====================================================================
   BYPASS NET v2 — real-time team rooms over public MQTT brokers
   - connects to SEVERAL brokers at once (host + friends always meet)
   - auto-reconnects (e.g. when the app was in WhatsApp in background)
   - messages are de-duplicated, so multi-broker is safe
   // FIREBASE CONFIG HERE -> optional: replace Link() with Firebase later.
   ===================================================================== */
window.Net = (function(){
"use strict";
const BROKERS=["wss://broker.hivemq.com:8884/mqtt","wss://broker.emqx.io:8084/mqtt","wss://test.mosquitto.org:8081","wss://mqtt.eclipseprojects.io:443/mqtt"];
const enc=new TextEncoder(), dec=new TextDecoder();
const CHARS="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const genCode=()=>Array.from({length:6},()=>CHARS[Math.random()*CHARS.length|0]).join("");
const uid=()=>"P"+Math.random().toString(36).slice(2,9);

/* ---------- minimal MQTT 3.1.1 client ---------- */
function str(s){ const b=enc.encode(s); const o=new Uint8Array(2+b.length); o[0]=b.length>>8; o[1]=b.length&255; o.set(b,2); return o; }
function remLen(n){ const a=[]; do{ let d=n%128; n=Math.floor(n/128); if(n>0) d|=128; a.push(d); }while(n>0); return a; }
function packet(type,body){ const rl=remLen(body.length); const o=new Uint8Array(1+rl.length+body.length); o[0]=type; o.set(rl,1); o.set(body,1+rl.length); return o; }
function cat(){ let n=0; for(const a of arguments) n+=a.length; const o=new Uint8Array(n); let p=0; for(const a of arguments){ o.set(a,p); p+=a.length; } return o; }

function MQTT(url){ this.url=url; this.ws=null; this.buf=new Uint8Array(0); this.handlers={}; this.ping=0; this.ok=false; this.pid=1; this.onclose=null; }
MQTT.prototype.connect=function(timeout){
  return new Promise((res,rej)=>{
    let done=false; const fail=e=>{ if(done) return; done=true; try{this.ws&&this.ws.close();}catch(x){} rej(e||new Error("mqtt")); };
    const t=setTimeout(()=>fail(new Error("timeout")),timeout||7000);
    let ws; try{ ws=new WebSocket(this.url,"mqtt"); }catch(e){ clearTimeout(t); return fail(e); }
    this.ws=ws; ws.binaryType="arraybuffer";
    ws.onopen=()=>{ const cid="bg_"+Math.random().toString(36).slice(2,12);
      ws.send(packet(0x10,cat(new Uint8Array([0,4,77,81,84,84,4,2,0,30]),str(cid)))); };
    ws.onerror=()=>{ clearTimeout(t); fail(new Error("ws")); };
    ws.onclose=()=>{ const was=this.ok; this.ok=false; clearInterval(this.ping); if(!done){ clearTimeout(t); fail(new Error("closed")); } else if(was&&this.onclose) this.onclose(); };
    ws.onmessage=ev=>{
      this.buf=cat(this.buf,new Uint8Array(ev.data));
      for(;;){
        const b=this.buf; if(b.length<2) break;
        let mul=1,len=0,i=1,d; do{ if(i>=b.length) return; d=b[i++]; len+=(d&127)*mul; mul*=128; }while(d&128);
        if(b.length<i+len) break;
        const type=b[0]>>4, body=b.slice(i,i+len); this.buf=b.slice(i+len);
        if(type===2){ if(body[1]===0){ this.ok=true; clearTimeout(t); if(!done){ done=true; this.ping=setInterval(()=>{ try{ ws.send(new Uint8Array([0xC0,0])); }catch(e){} },15000); res(this); } } else fail(new Error("refused")); }
        else if(type===3){ const qos=(b[0]>>1)&3; const tl=(body[0]<<8)|body[1]; const topic=dec.decode(body.slice(2,2+tl)); let p=2+tl; if(qos>0) p+=2;
          const msg=dec.decode(body.slice(p)); const h=this.handlers[topic]; if(h) h(msg); }
      }
    };
  });
};
MQTT.prototype.subscribe=function(topic,cb){ this.handlers[topic]=cb; const id=this.pid++; this.ws.send(packet(0x82,cat(new Uint8Array([id>>8,id&255]),str(topic),new Uint8Array([0])))); };
MQTT.prototype.publish=function(topic,msg){ if(!this.ok||!this.ws||this.ws.readyState!==1) return; try{ this.ws.send(packet(0x30,cat(str(topic),enc.encode(msg)))); }catch(e){} };
MQTT.prototype.close=function(){ try{ this.ws.send(new Uint8Array([0xE0,0])); this.ws.close(); }catch(e){} clearInterval(this.ping); };

/* ---------- Link: all brokers at once, auto-reconnect ---------- */
function Link(topic,onmsg){
  const L=this; L.topic=topic; L.entries=[]; L.closed=false; L.onup=null; L.seen=[];
  const dedupe=txt=>{ let m; try{ m=JSON.parse(txt); }catch(e){ return; } if(m.mid){ if(L.seen.indexOf(m.mid)>=0) return; L.seen.push(m.mid); if(L.seen.length>300) L.seen.shift(); } onmsg(m); };
  function open(en){
    if(L.closed) return; const c=new MQTT(en.url); en.c=c;
    c.connect(7000).then(()=>{ if(L.closed){ c.close(); return; } c.subscribe(topic,dedupe); en.up=true; en.tries=0; c.onclose=()=>{ en.up=false; retry(en); }; if(L.onup) L.onup(); })
      .catch(()=>{ en.up=false; retry(en); });
  }
  function retry(en){ if(L.closed) return; en.tries=(en.tries||0)+1; setTimeout(()=>open(en),Math.min(8000,1500*en.tries)); }
  BROKERS.forEach(u=>{ const en={url:u,up:false,tries:0}; L.entries.push(en); open(en); });
  document.addEventListener("visibilitychange",()=>{ if(!document.hidden&&!L.closed) L.entries.forEach(en=>{ if(!en.up&&en.c&&(!en.c.ws||en.c.ws.readyState>1)) open(en); }); });
}
Link.prototype.count=function(){ return this.entries.filter(e=>e.up).length; };
Link.prototype.publish=function(obj){ obj.mid=Math.random().toString(36).slice(2,10); const t=JSON.stringify(obj); this.entries.forEach(e=>{ if(e.up) e.c.publish(this.topic,t); }); };
Link.prototype.waitUp=function(ms){ return new Promise(res=>{ const t0=Date.now(); const iv=setInterval(()=>{ if(this.count()>0){ clearInterval(iv); res(true); } else if(Date.now()-t0>ms){ clearInterval(iv); res(false); } },120); }); };
Link.prototype.close=function(){ this.closed=true; this.entries.forEach(e=>{ try{ e.c&&e.up&&e.c.close(); }catch(x){} }); };

/* ---------- same-device fallback when there is no internet ---------- */
function Local(topic,onmsg){
  const key="bg_room_"+topic; const L=this; L.closed=false; L.seen=[]; L.local=true;
  addEventListener("storage",ev=>{ if(ev.key===key&&ev.newValue&&!L.closed){ try{ onmsg(JSON.parse(ev.newValue)); }catch(e){} } });
  L.count=()=>0; L.publish=o=>{ o.mid=Math.random().toString(36).slice(2,10); try{ localStorage.setItem(key,JSON.stringify(o)); }catch(e){} };
  L.close=()=>{ L.closed=true; };
}

/* ---------- Team room ---------- */
function Room(code,me,size,fee,isHost,bots){
  const R={code:code,size:size,bots:bots||0,fee:fee||0,host:isHost,players:[],id:me.id,online:true,me:me};
  const topic="bypassgaming/v1/team/"+code; const seen={}; let hb=0,alive=true,started=false,link;
  R.onRoster=null; R.onStart=null; R.onState=null; R.onFinish=null; R.onBye=null; R.onError=null;
  const pub=o=>{ o.id=me.id; link.publish(o); };
  function prune(){ const now=Date.now(); R.players=R.players.filter(p=>p.id===me.id||(seen[p.id]&&now-seen[p.id]<9000)); }
  function broadcastRoster(){ if(!isHost) return; prune(); pub({t:"roster",size:R.size,fee:R.fee,bots:R.bots,players:R.players}); if(R.onRoster) R.onRoster(R); }
  function onmsg(m){
    if(!m||m.id===me.id) return; const now=Date.now();
    if(m.t==="hello"){ seen[m.id]=now;
      if(isHost){ let p=R.players.find(x=>x.id===m.id);
        if(!p){ if(R.players.length>=R.size){ pub({t:"full",to:m.id}); return; } R.players.push({id:m.id,name:m.name,color:m.color}); broadcastRoster(); }
        else { p.name=m.name; p.color=m.color; } } }
    else if(m.t==="roster"&&!isHost){ R.size=m.size; R.fee=m.fee||0; R.bots=m.bots||0; R.players=m.players; R.hostSeen=now; if(R.onRoster) R.onRoster(R); }
    else if(m.t==="full"&&m.to===me.id){ if(R.onError) R.onError("TEAM IS FULL"); }
    else if(m.t==="start"){ if(!started){ started=true; if(R.onStart) R.onStart(m); } }
    else if(m.t==="st"){ if(R.onState) R.onState(m.id,m); }
    else if(m.t==="fin"){ if(R.onFinish) R.onFinish(m.id,m.time); }
    else if(m.t==="bye"){ seen[m.id]=0; if(isHost){ R.players=R.players.filter(p=>p.id!==m.id); broadcastRoster(); } if(R.onBye) R.onBye(m.id); }
  }
  R.init=async function(){
    link=new Link(topic,onmsg); const up=await link.waitUp(7000);
    if(!up){ link.close(); link=new Local(topic,onmsg); R.online=false; }
    else { link.onup=()=>{ if(isHost) broadcastRoster(); else R.hello(); }; }
    R.link=link;
    if(isHost){ R.players=[{id:me.id,name:me.name,color:me.color}]; seen[me.id]=Date.now(); }
    hb=setInterval(()=>{ if(!alive) return; R.online=link.local?false:link.count()>0; if(isHost){ seen[me.id]=Date.now(); broadcastRoster(); } else R.hello(); },2000);
    if(!isHost) R.hello();
    return R;
  };
  R.hello=()=>pub({t:"hello",name:me.name,color:me.color});
  R.servers=()=>link&&link.count?link.count():0;
  R.sendState=d=>{ d.t="st"; d.name=me.name; d.color=me.color; pub(d); };
  R.sendFinish=time=>pub({t:"fin",time:time});
  R.startRace=bots=>{ const msg={t:"start",seed:(Math.random()*1e9)|0,bots:bots,fee:R.fee}; started=true; pub(msg); return msg; };
  R.leave=()=>{ alive=false; clearInterval(hb); try{ pub({t:"bye"}); }catch(e){} setTimeout(()=>{ try{ link.close(); }catch(e){} },300); };
  return R;
}

return {
  uid:uid, genCode:genCode,
  async create(me,size,fee,bots){ const r=Room(genCode(),me,size,fee,true,bots); await r.init(); return r; },
  async join(me,code){
    const r=Room(code,me,0,0,false); await r.init();
    let chk;
    try{
      await new Promise((res,rej)=>{ const t0=Date.now(); let last=-1;
        r.onError=m=>{ clearInterval(chk); rej(new Error(m)); };
        chk=setInterval(()=>{
          const s=Math.floor((Date.now()-t0)/1000);
          if(r.hostSeen&&r.players.find(p=>p.id===me.id)){ clearInterval(chk); res(); }
          else if(Date.now()-t0>12000){ clearInterval(chk); rej(new Error(r.online?"INVALID CODE — TEAM NOT FOUND (ask host to keep the app open)":"NO INTERNET CONNECTION")); }
          else if(s!==last){ last=s; r.hello(); }
        },150); });
    }catch(e){ clearInterval(chk); r.leave(); throw e; }
    return r; }
};
})();
