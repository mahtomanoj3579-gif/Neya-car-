/* =====================================================================
   Car3D — tiny raw-WebGL renderer for the Mustang model (car_data.js)
   - Car3D.createViewer(canvas)  : rotating showroom turntable
   - Car3D.sprite(color,yaw,...) : renders the car to an offscreen canvas
                                   (used by the race engine as a sprite)
   ===================================================================== */
window.Car3D = (function(){
"use strict";
const out = { ok:false, color:"#e10600", viewers:[] };
const DEF_MODEL="blue";
const MODELS={};
out.models=MODELS;
out.register=function(id,m){ MODELS[id]=m; };
out.addMat=function(n,m){ MAT[n]=m; };

/* ---- materials ---- */
const MAT = {
  paint:  {c:[.8,.05,.05], spec:1.0, shin:110, refl:.55, emis:0},
  glass:  {c:[.02,.035,.05], spec:1.0, shin:140, refl:.85, emis:0},
  black:  {c:[.03,.03,.035], spec:.15, shin:20, refl:.05, emis:0},
  gloss:  {c:[.02,.02,.025], spec:.6, shin:80, refl:.3, emis:0},
  chrome: {c:[.75,.78,.82], spec:1.0, shin:90, refl:1.0, emis:0},
  rim:    {c:[.62,.64,.68], spec:1.0, shin:70, refl:.8, emis:0},
  rimdark:{c:[.07,.07,.08], spec:.7, shin:60, refl:.3, emis:0},
  tire:   {c:[.022,.022,.025], spec:.08, shin:10, refl:0, emis:0},
  grill:  {c:[.05,.05,.055], spec:.5, shin:40, refl:.2, emis:0},
  light:  {c:[1,.95,.8], spec:0, shin:1, refl:0, emis:1.1},
  metal:  {c:[.25,.27,.3], spec:.8, shin:50, refl:.6, emis:0},
  disc:   {c:[.5,.5,.52], spec:.6, shin:40, refl:.5, emis:0},
  caliper:{c:[.8,.04,.04], spec:.5, shin:40, refl:.2, emis:0},
  tail:   {c:[1,.05,.08], spec:.3, shin:30, refl:.1, emis:1.0},
  tailr:  {c:[.55,.02,.04], spec:.5, shin:60, refl:.2, emis:.7},
  gold:   {c:[.9,.62,.15], spec:1.0, shin:80, refl:.9, emis:0},
  lightY: {c:[1,.8,.1], spec:0, shin:1, refl:0, emis:1.3},
  trim:   {c:[.12,.12,.13], spec:.3, shin:20, refl:.1, emis:0},
  wht:    {c:[.9,.91,.94], spec:1.0, shin:90, refl:.5, emis:0},
  yel:    {c:[.95,.7,.04], spec:1.0, shin:90, refl:.5, emis:0},
  blu:    {c:[.04,.15,.7], spec:.8, shin:70, refl:.3, emis:0},
  grn:    {c:[.1,.5,.14], spec:.8, shin:70, refl:.3, emis:0},
  org:    {c:[.95,.42,.04], spec:.8, shin:70, refl:.3, emis:0},
  slv:    {c:[.58,.6,.64], spec:1.0, shin:110, refl:.8, emis:0},
  fire:   {c:[.78,.03,.04], spec:1.0, shin:100, refl:.5, emis:0},
  snow:   {c:[.96,.98,1], spec:.25, shin:25, refl:.12, emis:.14},
  pine:   {c:[.04,.3,.12], spec:.1, shin:10, refl:0, emis:0},
  ribbon: {c:[.85,.04,.07], spec:.5, shin:40, refl:.1, emis:0},
  giftb:  {c:[.08,.18,.62], spec:.5, shin:40, refl:.1, emis:0},
  ski:    {c:[.1,.35,.9], spec:.6, shin:50, refl:.2, emis:0},
  fairy:  {c:[1,.85,.5], spec:0, shin:1, refl:0, emis:1.6}
};

/* ---- tiny matrix helpers (column-major) ---- */
const M = {
  mul(a,b){ const r=new Float32Array(16); for(let i=0;i<4;i++)for(let j=0;j<4;j++){ let s=0; for(let k=0;k<4;k++) s+=a[k*4+j]*b[i*4+k]; r[i*4+j]=s; } return r; },
  persp(f,a,n,fa){ const t=1/Math.tan(f/2); return new Float32Array([t/a,0,0,0, 0,t,0,0, 0,0,(fa+n)/(n-fa),-1, 0,0,2*fa*n/(n-fa),0]); },
  look(e,c,u){ let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2]; let l=Math.hypot(zx,zy,zz); zx/=l;zy/=l;zz/=l;
    let xx=u[1]*zz-u[2]*zy, xy=u[2]*zx-u[0]*zz, xz=u[0]*zy-u[1]*zx; l=Math.hypot(xx,xy,xz); xx/=l;xy/=l;xz/=l;
    const yx=zy*xz-zz*xy, yy=zz*xx-zx*xz, yz=zx*xy-zy*xx;
    return new Float32Array([xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0, -(xx*e[0]+xy*e[1]+xz*e[2]), -(yx*e[0]+yy*e[1]+yz*e[2]), -(zx*e[0]+zy*e[1]+zz*e[2]), 1]); },
  model(yaw,pitch,roll,cx,cy,cz){ // translate(-center) then roll(z), pitch(x), yaw(y)
    const cy_=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    const Ry=[cy_,0,-sy,0, 0,1,0,0, sy,0,cy_,0, 0,0,0,1], Rx=[1,0,0,0, 0,cp,sp,0, 0,-sp,cp,0, 0,0,0,1], Rz=[cr,sr,0,0, -sr,cr,0,0, 0,0,1,0, 0,0,0,1];
    const T=[1,0,0,0, 0,1,0,0, 0,0,1,0, -cx,-cy,-cz,1];
    return M.mul(M.mul(M.mul(Ry,Rx),Rz),T); }
};
function hex(h){ h=h.replace("#",""); return [parseInt(h.substr(0,2),16)/255,parseInt(h.substr(2,2),16)/255,parseInt(h.substr(4,2),16)/255]; }

const VS=`attribute vec3 aP;attribute vec3 aN;uniform mat4 uVP;uniform mat4 uM;uniform float uQ;varying vec3 vN;varying vec3 vW;
void main(){vec3 p=aP*uQ;vec4 w=uM*vec4(p,1.);vW=w.xyz;vN=mat3(uM)*aN;gl_Position=uVP*w;}`;
const FS=`precision mediump float;varying vec3 vN;varying vec3 vW;uniform vec3 uCol;uniform vec3 uCam;uniform float uSpec;uniform float uShin;uniform float uRefl;uniform float uEmis;uniform float uDay;
void main(){vec3 n=normalize(vN);vec3 v=normalize(uCam-vW);if(dot(n,v)<0.)n=-n;
vec3 l=normalize(vec3(.35,.85,.45));float d=max(dot(n,l),0.);float hemi=.5+.5*n.y;
vec3 amb=mix(vec3(.10,.11,.15),vec3(.42,.52,.68),hemi);
vec3 r=reflect(-v,n);vec3 sky=mix(vec3(.55,.70,.88),vec3(.95,.97,1.),clamp(r.y*1.6,0.,1.));
vec3 gnd=vec3(.10,.10,.12);vec3 env=mix(gnd,sky,smoothstep(-.15,.25,r.y));
float fr=pow(1.-max(dot(n,v),0.),3.);vec3 h=normalize(l+v);float s=pow(max(dot(n,h),0.),uShin)*uSpec;
vec3 col=uCol*(amb+d*.95)+env*uRefl*(.22+.78*fr)+vec3(s)+uCol*uEmis;
gl_FragColor=vec4(pow(col,vec3(.92)),1.);}`;

function Renderer(canvas, opts){
  const gl = canvas.getContext("webgl",{antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:!!(opts&&opts.keep)});
  if(!gl) throw new Error("no webgl");
  this.gl=gl; this.canvas=canvas;
  const mk=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p=gl.createProgram(); gl.attachShader(p,mk(gl.VERTEX_SHADER,VS)); gl.attachShader(p,mk(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error("link");
  this.p=p; gl.useProgram(p);
  this.u={}; ["uVP","uM","uQ","uCol","uCam","uSpec","uShin","uRefl","uEmis"].forEach(n=>this.u[n]=gl.getUniformLocation(p,n));
  this.aP=gl.getAttribLocation(p,"aP"); this.aN=gl.getAttribLocation(p,"aN"); gl.enableVertexAttribArray(this.aP); gl.enableVertexAttribArray(this.aN); this.bufs={};
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
}
Renderer.prototype.bind=function(id){
  const gl=this.gl, m=MODELS[id]||MODELS[DEF_MODEL]; let b=this.bufs[id];
  if(!b){ b={p:gl.createBuffer(),n:gl.createBuffer(),i:gl.createBuffer()};
    gl.bindBuffer(gl.ARRAY_BUFFER,b.p); gl.bufferData(gl.ARRAY_BUFFER,m.POS,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,b.n); gl.bufferData(gl.ARRAY_BUFFER,m.NOR,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.IDX,gl.STATIC_DRAW); this.bufs[id]=b; }
  gl.bindBuffer(gl.ARRAY_BUFFER,b.p); gl.vertexAttribPointer(this.aP,3,gl.SHORT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,b.n); gl.vertexAttribPointer(this.aN,3,gl.BYTE,true,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i); return m; };
Renderer.prototype.draw=function(o){
  // o: {color, yaw, pitch, roll, dist, fov, camY, braking}
  const gl=this.gl, u=this.u, c=this.canvas;
  const mdl0=this.bind(o.model||DEF_MODEL), meta=mdl0.meta;
  gl.viewport(0,0,c.width,c.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const cx=mdl0.cx, cy=mdl0.cy, cz=mdl0.cz;
  const mdl=M.model(o.yaw||0,o.pitch||0,o.roll||0,cx,cy,cz);
  const dist=o.dist||16, el=o.elev||0.18;
  const eye=[0,Math.sin(el)*dist,Math.cos(el)*dist];
  const vp=M.mul(M.persp((o.fov||30)*Math.PI/180,c.width/c.height,1,80),M.look(eye,[0,0,0],[0,1,0]));
  gl.uniformMatrix4fv(u.uVP,false,vp); gl.uniformMatrix4fv(u.uM,false,mdl);
  gl.uniform1f(u.uQ,1/mdl0.q); gl.uniform3fv(u.uCam,eye);
  const paint=hex(o.color||"#e10600");
  meta.forEach(g=>{
    if(g.g==="tail") return;
    const m=MAT[g.g]||MAT.metal; const col=(g.g==="paint")?paint:m.c;
    gl.uniform3fv(u.uCol,col); gl.uniform1f(u.uSpec,m.spec); gl.uniform1f(u.uShin,m.shin); gl.uniform1f(u.uRefl,m.refl); gl.uniform1f(u.uEmis,m.emis);
    gl.drawElements(gl.TRIANGLES,g.t*3,gl.UNSIGNED_SHORT,g.to*3*2);
  });
  if(o.rear&&meta.find(x=>x.g==="tail")){ // glowing tail-light bars, drawn on top (rear view only)
    const g=meta.find(x=>x.g==="tail"), m=MAT.tail;
    gl.disable(gl.DEPTH_TEST);
    gl.uniform3fv(u.uCol,o.braking?[1,.12,.15]:[.75,.03,.06]); gl.uniform1f(u.uSpec,0); gl.uniform1f(u.uShin,1); gl.uniform1f(u.uRefl,0); gl.uniform1f(u.uEmis,o.braking?1.5:.9);
    gl.drawElements(gl.TRIANGLES,g.t*3,gl.UNSIGNED_SHORT,g.to*3*2);
    gl.enable(gl.DEPTH_TEST);
  }
};


Renderer.prototype.scene=function(list,cam){
  const gl=this.gl,u=this.u,c=this.canvas; gl.viewport(0,0,c.width,c.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const vp=M.mul(M.persp(cam.fov*Math.PI/180,c.width/c.height,.3,80),M.look(cam.eye,cam.target,[0,1,0]));
  gl.uniformMatrix4fv(u.uVP,false,vp); gl.uniform3fv(u.uCam,cam.eye);
  list.forEach(o=>{ const md=this.bind(o.model); gl.uniform1f(u.uQ,1/md.q); const cs=Math.cos(o.yaw),sn=Math.sin(o.yaw),k=o.scale||1/2.8;
    gl.uniformMatrix4fv(u.uM,false,new Float32Array([cs*k,0,-sn*k,0, 0,k,0,0, sn*k,0,cs*k,0, o.x,o.y,o.z,1]));
    md.meta.forEach(g=>{ const m=MAT[g.g]||MAT.metal; gl.uniform3fv(u.uCol,m.c); gl.uniform1f(u.uSpec,m.spec); gl.uniform1f(u.uShin,m.shin); gl.uniform1f(u.uRefl,m.refl); gl.uniform1f(u.uEmis,m.emis);
      gl.drawElements(gl.TRIANGLES,g.t*3,gl.UNSIGNED_SHORT,g.to*3*2); }); });
  return vp; };
out.createScene=function(canvas){ let r; try{ r=new Renderer(canvas); }catch(e){ console.warn("scene",e); return null; } return { draw:(l,c)=>r.scene(l,c) }; };

/* ---- showroom turntable viewer ---- */
out.createViewer=function(canvas){
  let r; try{ r=new Renderer(canvas); }catch(e){ console.warn("Car3D viewer:",e); return null; }
  const v={ color:out.color, yaw:0.6, auto:true, running:false, raf:0, last:0, dist:15.5, elev:.2, model:DEF_MODEL,
    setColor(c){ this.color=c; }, setModel(m){ this.model=m; },
    resize(){ const s=Math.min(window.devicePixelRatio||1,1.5); const w=Math.max(64,Math.round(canvas.clientWidth*s)), h=Math.max(64,Math.round(canvas.clientHeight*s)); if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;} },
    start(){ if(this.running) return; this.running=true; this.last=performance.now(); const loop=t=>{ if(!this.running) return; const dt=(t-this.last)/1000; this.last=t; if(this.auto) this.yaw+=dt*0.7; this.resize(); r.draw({model:this.model,color:this.color,yaw:this.yaw,pitch:0,dist:this.dist,elev:this.elev,fov:28}); this.raf=requestAnimationFrame(loop); }; this.raf=requestAnimationFrame(loop); },
    stop(){ this.running=false; cancelAnimationFrame(this.raf); }
  };
  // drag to rotate
  let drag=false,lx=0;
  canvas.addEventListener("pointerdown",e=>{ drag=true; lx=e.clientX; v.auto=false; canvas.setPointerCapture&&canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove",e=>{ if(!drag) return; v.yaw+=(e.clientX-lx)*0.012; lx=e.clientX; });
  const up=()=>{ drag=false; setTimeout(()=>{ if(!drag) v.auto=true; },1500); };
  canvas.addEventListener("pointerup",up); canvas.addEventListener("pointercancel",up);
  out.viewers.push(v); return v;
};

/* ---- offscreen sprite renderer (race) ---- */
let sprR=null, sprCv=null;
out.sprite=function(o){
  if(!sprR){ try{ sprCv=document.createElement("canvas"); sprCv.width=520; sprCv.height=300; sprR=new Renderer(sprCv,{keep:true}); }catch(e){ out.ok=false; return null; } }
  sprR.draw({model:o.model,rear:true,braking:o.braking,color:o.color,yaw:(o.yaw||0),pitch:o.pitch||0,roll:o.roll||0,dist:o.dist||11.5,elev:o.elev||.2,fov:30});
  return sprCv;
};
const cache={};
out.spriteCached=function(color,model){ model=model||DEF_MODEL; const ck=model+color;
  if(cache[ck]) return cache[ck];
  const s=out.sprite({color:color,model:model}); if(!s) return null;
  const c=document.createElement("canvas"); c.width=s.width; c.height=s.height; c.getContext("2d").drawImage(s,0,0);
  return cache[ck]=c;
};
/* 3/4 view thumbnail (data URL) */
const thumbs={};
out.thumb=function(model,color){ const k=model+color; if(thumbs[k]) return thumbs[k];
  if(!sprR) out.sprite({model:model,color:color}); if(!sprR) return "";
  sprR.draw({model:model,color:color,yaw:.62,pitch:0,dist:out.thumbDist||12.5,elev:.16,fov:30}); return thumbs[k]=sprCv.toDataURL("image/png"); };
/* measured sprite geometry (fraction of body width / ground line) */
out.sprInfo=function(model,color){ const m=MODELS[model]||MODELS[DEF_MODEL]; if(m.sw) return m;
  const c=out.spriteCached(color||"#e10600",model); if(!c) return {sw:.56,sb:.88};
  const d=c.getContext("2d").getImageData(0,0,c.width,c.height).data; let x0=c.width,x1=0,y1=0;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++) if(d[(y*c.width+x)*4+3]>40){ if(x<x0)x0=x; if(x>x1)x1=x; if(y>y1)y1=y; }
  m.sw=Math.max(.3,(x1-x0)/c.width); m.sb=(y1+1)/c.height; return m; };
out.ok=true;
return out;
})();
