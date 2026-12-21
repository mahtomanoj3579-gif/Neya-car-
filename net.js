/* =====================================================================
   BYPASS NET — real-time team rooms over a public MQTT broker
   (WebSocket, MQTT 3.1.1, no account / no server of your own needed).
   // FIREBASE CONFIG HERE  -> if you prefer Firebase later, replace the
   // MQTT transport below; the Team API (create/join/send...) stays same.
   Falls back to same-device tabs (localStorage) when there is no internet.
   ===================================================================== */
window.Net = (function(){
"use strict";
const BROKERS=["wss://broker.hivemq.com:8884/mqtt","wss://broker.emqx.io:8084/mqtt","wss://test.mosquitto.org:8081"];
const enc=new TextEncoder(), dec=new TextDecoder();
const CHARS="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const genCode=()=>Array.from({length:6},()=>CHARS[Math.random()*CHARS.length|0]).join("");
const uid=()=>"P"+Math.random().toString(36).slice(2,9);

/* ---------- minimal MQTT 3.1.1 client ---------- */
function str(s){ const b=enc.encode(s); const o=new Uint8Array(2+b.length); o[0]=b.length>>8; o[1]=b.length&255; o.set(b,2); return o; }
function remLen(n){ const a=[]; do{ let d=n%128; n=Math.floor(n/128); if(n>0) d|=128; a.push(d); }while(n>0); return a; }
function packet(type,body){ const rl=remLen(body.length); const o=new Uint8Array(1+rl.length+body.length); o[0]=type; o.set(rl,1); o.set(body,1+rl.length); return o; }
function cat(){ let n=0; for(const a of arguments) n+=a.length; const o=new Uint8Array(n); let p=0; for(const a of arguments){ o.set(a,p); p+=a.length; } return o; }

function MQTT(url){
  this.url=url; this.ws=null; this.buf=new Uint8Array(0); this.handlers={}; this.ping=0; this.ok=false; this.pid=1; this.onclose=null;
}
MQTT.prototype.connect=function(timeout){
  return new Promise((res,rej)=>{
    let done=false; const fail=e=>{ if(done) return; done=true; try{this.ws&&this.ws.close();}catch(x){} rej(e||new Error("mqtt")); };
    const t=setTimeout(()=>fail(new Error("timeout")),timeout||6000);
    let ws; try{ ws=new WebSocket(this.url,"mqtt"); }catch(e){ clearTimeout(t); return fail(e); }
    this.ws=ws; ws.binaryType="arraybuffer";
    ws.onopen=()=>{ const cid="bg_"+Math.random().toString(36).slice(2,12);
      const vh=new Uint8Array([0,4,77,81,84,84,4,2,0,30]);                       // MQTT, v4, clean session, keepalive 30
      ws.send(packet(0x10,cat(vh,str(cid)))); };
    ws.onerror=()=>{ clearTimeout(t); fail(new Error("ws")); };
    ws.onclose=()=>{ this.ok=false; clearInterval(this.ping); if(!done){ clearTimeout(t); fail(new Error("closed")); } else if(this.onclose) this.onclose(); };
    ws.onmessage=ev=>{
      this.buf=cat(this.buf,new Uint8Array(ev.data));
      for(;;){
        const b=this.buf; if(b.length<2) break;
        let mul=1,len=0,i=1,d; do{ if(i>=b.length) return; d=b[i++]; len+=(d&127)*mul; mul*=128; }while(d&128);
        if(b.length<i+len) break;
        const type=b[0]>>4, body=b.slice(i,i+len); this.buf=b.slice(i+len);
        if(type===2){ if(body[1]===0){ this.ok=true; clearTimeout(t); if(!done){ done=true; this.ping=setInterval(()=>{ try{ ws.send(new Uint8Array([0xC0,0])); }catch(e){} },20000); res(this); } } else fail(new Error("refused")); }
        else if(type===3){ const qos=(b[0]>>1)&3; const tl=(body[0]<<8)|body[1]; const topic=dec.decode(body.slice(2,2+tl)); let p=2+tl; if(qos>0) p+=2;
          const msg=dec.decode(body.slice(p)); const h=this.handlers[topic]; if(h) h(msg); }
      }
    };
  });
};
MQTT.prototype.subscribe=function(topic,cb){ this.handlers[topic]=cb; const id=this.pid++; this.ws.send(packet(0x82,cat(new Uint8Array([id>>8,id&255]),str(topic),new Uint8Array([0])))); };
MQTT.prototype.publish=function(topic,msg){ if(!this.ok||this.ws.readyState!==1) return; this.ws.send(packet(0x30,cat(str(topic),enc.encode(msg)))); };
MQTT.prototype.close=function(){ try{ this.ws.send(new Uint8Array([0xE0,0])); this.ws.close(); }catch(e){} clearInterval(this.ping); };

async function connectAny(){
  for(const u of BROKERS){ try{ const c=new MQTT(u); await c.connect(6000); return c; }catch(e){} }
  return null;
}

/* ---------- local fallback (same device) ---------- */
function Local(code){
  const key="bg_room_"+code; let cb=null; const self=this;
  this.ok=true; this.local=true;
  this.subscribe=(topic,f)=>{ cb=f; addEventListener("storage",ev=>{ if(ev.key===key&&ev.newValue){ try{ f(JSON.parse(ev.newValue).m); }catch(e){} } }); };
  this.publish=(topic,m)=>{ try{ localStorage.setItem(key,JSON.stringify({m:m,r:Math.random()})); }catch(e){} };
  this.close=()=>{};
}

/* ---------- Team room ---------- */
function Room(code,me,size,isHost,conn){
  const R={code:code,size:size,host:isHost,players:[],id:me.id,conn:conn,online:!conn.local};
  const topic="bypassgaming/v1/team/"+code;
  const seen={}; let hb=0,alive=true,started=false;
  R.onRoster=null; R.onStart=null; R.onState=null; R.onFinish=null; R.onBye=null; R.onError=null;
  const pub=o=>{ o.id=me.id; conn.publish(topic,JSON.stringify(o)); };
  const roster=()=>{ const now=Date.now(); R.players=R.players.filter(p=>p.id===me.id||(seen[p.id]&&now-seen[p.id]<7000)); };
  function broadcastRoster(){ if(!isHost) return; roster(); pub({t:"roster",size:R.size,players:R.players}); if(R.onRoster) R.onRoster(R); }
  conn.subscribe(topic,txt=>{
    let m; try{ m=JSON.parse(txt); }catch(e){ return; } if(!m||m.id===me.id) return; const now=Date.now();
    if(m.t==="hello"){ seen[m.id]=now;
      if(isHost){ let p=R.players.find(x=>x.id===m.id);
        if(!p){ if(R.players.length>=R.size){ pub({t:"full",to:m.id}); return; } R.players.push({id:m.id,name:m.name,color:m.color}); broadcastRoster(); }
        else { p.name=m.name; p.color=m.color; } } }
    else if(m.t==="roster"&&!isHost){ R.size=m.size; R.players=m.players; R.hostSeen=now; if(R.onRoster) R.onRoster(R); }
    else if(m.t==="full"&&m.to===me.id){ if(R.onError) R.onError("TEAM IS FULL"); }
    else if(m.t==="start"){ if(!started){ started=true; if(R.onStart) R.onStart(m); } }
    else if(m.t==="st"){ if(R.onState) R.onState(m.id,m); }
    else if(m.t==="fin"){ if(R.onFinish) R.onFinish(m.id,m.time); }
    else if(m.t==="bye"){ seen[m.id]=0; if(isHost){ R.players=R.players.filter(p=>p.id!==m.id); broadcastRoster(); } if(R.onBye) R.onBye(m.id); }
  });
  R.me=me;
  R.hello=()=>pub({t:"hello",name:me.name,color:me.color});
  R.sendState=d=>{ d.t="st"; d.name=me.name; d.color=me.color; pub(d); };
  R.sendFinish=time=>pub({t:"fin",time:time});
  R.startRace=bots=>{ const msg={t:"start",seed:(Math.random()*1e9)|0,bots:bots}; started=true; pub(msg); return msg; };
  R.resetStart=()=>{ started=false; };
  R.leave=()=>{ alive=false; clearInterval(hb); pub({t:"bye"}); setTimeout(()=>conn.close(),200); };
  if(isHost){ R.players=[{id:me.id,name:me.name,color:me.color}]; seen[me.id]=Date.now(); }
  hb=setInterval(()=>{ if(!alive) return; if(isHost){ seen[me.id]=Date.now(); broadcastRoster(); } else R.hello(); },2000);
  if(!isHost) R.hello();
  return R;
}

return {
  uid:uid, genCode:genCode,
  async create(me,size){ const code=genCode(); let c=await connectAny(); const online=!!c; if(!c) c=new Local(code);
    const r=Room(code,me,size,true,c); r.online=online; return r; },
  async join(me,code){
    let c=await connectAny(); const online=!!c; if(!c) c=new Local(code);
    const r=Room(code,me,0,false,c); r.online=online;
    // wait for the host to answer with a roster
    await new Promise((res,rej)=>{ const t0=Date.now(); const chk=setInterval(()=>{
      if(r.hostSeen&&r.players.find(p=>p.id===me.id)){ clearInterval(chk); res(); }
      else if(r.hostSeen&&r.players.length>=r.size&&Date.now()-t0>1500){ clearInterval(chk); rej(new Error("TEAM IS FULL")); }
      else if(Date.now()-t0>4500){ clearInterval(chk); rej(new Error("INVALID CODE — TEAM NOT FOUND")); } },150);
      r.onError=m=>{ clearInterval(chk); rej(new Error(m)); }; }).catch(e=>{ r.leave(); throw e; });
    return r; }
};
})();
