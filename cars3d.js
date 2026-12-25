/* =====================================================================
   cars3d.js — hand-built 3D models: THAR, FORTUNER, M4 COUPE, AMG GT
   Built from lofted body sections + boxes + cylinders (metres, x right,
   y up, z rear = +). Registered into Car3D as extra models.
   ===================================================================== */
(function(){
"use strict";
if(!window.Car3D||!Car3D.register) return;
const S=2, Q=2000;

function MB(){ this.g={}; this.order=[]; }
MB.prototype.grp=function(n){ if(!this.g[n]){ this.g[n]={P:[],N:[],I:[]}; this.order.push(n); } return this.g[n]; };
function nrm(v){ const l=Math.hypot(v[0],v[1],v[2])||1; return [v[0]/l,v[1]/l,v[2]/l]; }
function sub(a,b){ return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]; }
function crs(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
MB.prototype.quad=function(gn,p0,p1,p2,p3,n0,n1,n2,n3){
  const g=this.grp(gn), b=g.P.length/3;
  [p0,p1,p2,p3].forEach(p=>g.P.push(p[0],p[1],p[2]));
  const fn=nrm(crs(sub(p1,p0),sub(p3,p0)));
  [n0||fn,n1||fn,n2||fn,n3||fn].forEach(n=>g.N.push(n[0],n[1],n[2]));
  g.I.push(b,b+1,b+2,b,b+2,b+3);
};
MB.prototype.tri=function(gn,p0,p1,p2,n){
  const g=this.grp(gn), b=g.P.length/3; n=n||nrm(crs(sub(p1,p0),sub(p2,p0)));
  [p0,p1,p2].forEach(p=>{ g.P.push(p[0],p[1],p[2]); g.N.push(n[0],n[1],n[2]); }); g.I.push(b,b+1,b+2);
};
MB.prototype.box=function(gn,x0,x1,y0,y1,z0,z1){
  const c=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]].forEach(f=>this.quad(gn,c[f[0]],c[f[1]],c[f[2]],c[f[3]]));
};
/* loft: secs=[{z,pts:[[x,y]..]}], edgeG: group per ring edge (null=skip), smooth shading */
MB.prototype.loft=function(secs,edgeG,smooth,capG){
  const m=secs.length, n=secs[0].pts.length;
  const P=secs.map(s=>s.pts.map(p=>[p[0],p[1],s.z]));
  const NN=[];
  for(let i=0;i<m;i++){ NN.push([]); for(let j=0;j<n;j++){
    const ti=sub(P[Math.min(i+1,m-1)][j],P[Math.max(i-1,0)][j]), tj=sub(P[i][(j+1)%n],P[i][(j-1+n)%n]); NN[i].push(nrm(crs(tj,ti))); } }
  for(let i=0;i<m-1;i++) for(let j=0;j<n;j++){
    const gn=Array.isArray(edgeG)?edgeG[j]:edgeG; if(!gn) continue; const k=(j+1)%n;
    const a=P[i][j],b=P[i][k],c=P[i+1][k],d=P[i+1][j];
    if(smooth) this.quad(gn,a,b,c,d,NN[i][j],NN[i][k],NN[i+1][k],NN[i+1][j]); else this.quad(gn,a,b,c,d);
  }
  if(capG){ [0,m-1].forEach(i=>{ const r=P[i]; let cx=0,cy=0; r.forEach(p=>{cx+=p[0];cy+=p[1];}); cx/=n; cy/=n; const ctr=[cx,cy,r[0][2]];
    for(let j=0;j<n;j++) this.tri(capG,ctr,r[j],r[(j+1)%n],[0,0,i?1:-1]); }); }
};
/* cylinder: axis 'x' or 'z' */
MB.prototype.cyl=function(gn,ax,cx,cy,cz,r,len,segs){
  segs=segs||20; const h=len/2;
  const pt=(a,t)=>ax==="x"?[cx+t,cy+Math.cos(a)*r,cz+Math.sin(a)*r]:[cx+Math.cos(a)*r,cy+Math.sin(a)*r,cz+t];
  const nr=a=>ax==="x"?[0,Math.cos(a),Math.sin(a)]:[Math.cos(a),Math.sin(a),0];
  const cp=t=>ax==="x"?[cx+t,cy,cz]:[cx,cy,cz+t], an=t=>ax==="x"?[t>0?1:-1,0,0]:[0,0,t>0?1:-1];
  for(let i=0;i<segs;i++){ const a0=i/segs*6.2832, a1=(i+1)/segs*6.2832;
    this.quad(gn,pt(a0,-h),pt(a1,-h),pt(a1,h),pt(a0,h),nr(a0),nr(a1),nr(a1),nr(a0));
    this.tri(gn,cp(h),pt(a0,h),pt(a1,h),an(h)); this.tri(gn,cp(-h),pt(a1,-h),pt(a0,-h),an(-h)); }
};
MB.prototype.finish=function(cx,cy,cz,sprite){
  const POS=[],NOR=[],IDX=[],meta=[]; let vo=0,to=0;
  this.order.forEach(n=>{ const g=this.g[n]; meta.push({g:n,v:g.P.length/3,t:g.I.length/3,vo:vo,to:to});
    for(let i=0;i<g.P.length;i++) POS.push(Math.round(g.P[i]*S*Q));
    for(let i=0;i<g.N.length;i++) NOR.push(Math.round(g.N[i]*127));
    g.I.forEach(i=>IDX.push(i+vo)); vo+=g.P.length/3; to+=g.I.length/3; });
  return {POS:new Int16Array(POS),NOR:new Int8Array(NOR),IDX:new Uint16Array(IDX),meta:meta,q:Q,cx:cx*S,cy:cy*S,cz:cz*S};
};

/* ring helpers */
function body(hw,y0,y1,o){ o=o||{}; const h=y1-y0, cr=o.crown||0.02, sh=o.sh||.9;      // shoulder ring (11 pts)
  return [[-hw*.86,y0],[-hw,y0+h*.12],[-hw,y0+h*.58],[-hw*.96,y0+h*sh],[-hw*.62,y1],[0,y1+cr],[hw*.62,y1],[hw*.96,y0+h*sh],[hw,y0+h*.58],[hw,y0+h*.12],[hw*.86,y0]]; }
function boxy(hw,y0,y1){ const h=y1-y0; return [[-hw*.94,y0],[-hw,y0+.05],[-hw,y1-.06],[-hw*.95,y1],[0,y1],[hw*.95,y1],[hw,y1-.06],[hw,y0+.05],[hw*.94,y0]]; }
function cab(wb,wr,yb,yr){ return [[-wb,yb],[-wr,yr],[wr,yr],[wb,yb]]; }

function wheel(b,x,z,r,w,o){ o=o||{}; const sg=Math.sign(x), face=x+sg*w/2;
  b.cyl("tire","x",x,r,z,r,w,24);
  b.cyl(o.gold?"gold":"rim","x",x+sg*.012,r,z,r*.68,w+.02,20);
  b.cyl("rimdark","x",x+sg*.026,r,z,r*.34,w+.02,14);
  b.cyl("disc","x",x-sg*.05,r,z,r*.58,w*.5,18);
  // spokes
  for(let i=0;i<5;i++){ const a=i/5*6.2832+.3, c=Math.cos(a), s=Math.sin(a);
    const px=face+sg*.012, p=(rr,t)=>[px,r+c*rr+(-s)*t,z+s*rr+c*t];
    b.quad("rimdark",p(r*.14,-r*.07),p(r*.14,r*.07),p(r*.66,r*.05),p(r*.66,-r*.05)); }
  b.cyl("black","x",x+sg*(w/2+.006),r,z,r*1.12,.02,22);   // dark wheel-well disc
}

/* ============================== M4 COUPE ============================== */
function buildM4(winter){
  const b=new MB(), hw=.95;
  const st=[[-2.40,.62,.30,.60],[-2.33,.78,.24,.70],[-2.05,.90,.22,.84],[-1.5,.95,.22,.93],[-.6,.95,.24,.99],[.4,.95,.26,.99],[1.4,.96,.26,.97],[2.05,.93,.28,.96],[2.33,.84,.32,.92],[2.40,.74,.40,.86]];
  b.loft(st.map(s=>({z:s[0],pts:body(s[1],s[2],s[3],{crown:s[0]<-1?.05:.01})})),"paint",true,"paint");
  b.loft([{z:-.50,pts:cab(.88,.88,.99,.99)},{z:.30,pts:cab(.88,.68,.99,1.37)},{z:1.05,pts:cab(.88,.66,.99,1.36)},{z:1.78,pts:cab(.9,.78,.98,1.08)}],[ "glass","paint","glass",null],false);
  // windshield + rear glass slanted tops handled by ring edge 1 -> make them glass using separate strips
  b.loft([{z:-.50,pts:cab(.88,.88,.99,.99)},{z:.30,pts:cab(.88,.68,.99,1.37)}],[null,"glass",null,null],false);
  b.loft([{z:1.05,pts:cab(.88,.66,.99,1.36)},{z:1.78,pts:cab(.9,.78,.98,1.08)}],[null,"glass",null,null],false);
  // hood bulge + trunk lip
  b.box("paint",-.34,.34,.98,1.04,-1.7,-.6); b.box("paint",-.88,.88,.96,1.03,1.85,2.28);
  // front: kidney grilles, frames, lower intake, headlights
  [-1,1].forEach(s=>{ b.box("chrome",s*.06-.0,s*.38,.46,.74,-2.43,-2.395); b.box("grill",Math.min(s*.1,s*.34),Math.max(s*.1,s*.34),.5,.7,-2.45,-2.40); });
  b.box("black",-.7,.7,.28,.42,-2.45,-2.38); b.box("grill",-.36,.36,.28,.42,-2.46,-2.4);
  [-1,1].forEach(s=>{ b.box("light",Math.min(s*.52,s*.92),Math.max(s*.52,s*.92),.66,.76,-2.34,-2.2); b.box("lightY",Math.min(s*.54,s*.9),Math.max(s*.54,s*.9),.62,.655,-2.35,-2.2); });
  // windows trim / mirrors
  [-1,1].forEach(s=>{ b.box("paint",s*.93,s*1.07,1.0,1.1,-.5,-.3); });
  // rear: tail lights, diffuser, exhausts
  [-1,1].forEach(s=>{ b.box("tailr",Math.min(s*.15,s*.88),Math.max(s*.15,s*.88),.86,.95,2.3,2.37); b.box("tail",Math.min(s*.15,s*.88),Math.max(s*.15,s*.88),.86,.95,2.3,2.37); });
  b.box("black",-.8,.8,.34,.5,2.36,2.43);
  [-.55,-.37,.37,.55].forEach(x=>{ b.cyl("chrome","z",x,.4,2.42,.075,.12,14); b.cyl("black","z",x,.4,2.435,.05,.14,12); });
  b.box("black",-.28,.28,.58,.7,2.34,2.4);
  [-1.5,1.45].forEach(z=>[-1,1].forEach(s=>wheel(b,s*.85,z,.36,.3)));
  if(winter) winterDeco(b);
  return b.finish(0,winter?.86:.7,0);
}
/* christmas / winter edition decorations for the M4 */
function winterDeco(b){
  // snow on hood, roof, trunk, mirrors
  b.box("snow",-.62,.62,1.035,1.075,-1.65,-.85); b.box("snow",-.55,.55,1.37,1.41,.32,1.02); b.box("snow",-.8,.8,1.03,1.07,1.9,2.22);
  [-1,1].forEach(s=>b.box("snow",Math.min(s*.93,s*1.07),Math.max(s*.93,s*1.07),1.1,1.13,-.5,-.3));
  // roof rack + skis + gift
  b.box("black",-.82,.82,1.41,1.45,.36,.44); b.box("black",-.82,.82,1.41,1.45,.94,1.02);
  [-1,1].forEach(s=>b.box("black",Math.min(s*.76,s*.84),Math.max(s*.76,s*.84),1.39,1.43,.3,1.08));
  [[-.8,-.7],[-.64,-.54]].forEach(x=>b.box("ski",x[0],x[1],1.45,1.49,-.1,1.55));
  b.box("giftb",-.3,.3,1.45,1.85,.45,1.0); b.box("ribbon",-.045,.045,1.45,1.87,.44,1.01); b.box("ribbon",-.31,.31,1.62,1.69,.68,.77);
  b.box("ribbon",-.2,-.02,1.87,1.97,.68,.77); b.box("ribbon",.02,.2,1.87,1.97,.68,.77); b.box("ribbon",-.04,.04,1.87,1.93,.68,.77); b.box("snow",-.3,.3,1.85,1.88,.45,1.0);
  // pine garland on roof rack
  for(let i=0;i<9;i++){ const x=-.74+i*.185; b.box("pine",x-.07,x+.07,1.45,1.55,1.04,1.16); b.box("fairy",x-.02,x+.02,1.54,1.58,1.1,1.14); }
  // wreath on grille
  for(let i=0;i<14;i++){ const a=i/14*6.2832, cx=Math.cos(a)*.3, cy=.58+Math.sin(a)*.3; b.box("pine",cx-.07,cx+.07,cy-.07,cy+.07,-2.5,-2.42); if(i%3===0) b.box("fairy",cx-.025,cx+.025,cy-.025,cy+.025,-2.52,-2.5); }
  b.box("ribbon",-.12,.12,.2,.3,-2.52,-2.48); b.box("ribbon",-.22,-.1,.18,.34,-2.52,-2.48); b.box("ribbon",.1,.22,.18,.34,-2.52,-2.48);
  // string lights along both sills and the front lip
  for(let z=-1.9;z<=1.9;z+=.14){ const on=Math.round((z+2)/.14)%2; [-1,1].forEach(s=>{ const x=s*.975; b.box(on?"fairy":"tail",Math.min(x,x+s*.04),Math.max(x,x+s*.04),.26,.31,z,z+.06); }); }
  for(let x=-.85;x<=.85;x+=.14){ const on=Math.round((x+.85)/.14)%2; b.box(on?"fairy":"lightY",x,x+.06,.2,.25,-2.47,-2.42); }
}
function buildM4W(){ return buildM4(true); }

/* ============================ HURACAN-STYLE STO ============================ */
function buildSTO(){
  const b=new MB();
  const st=[[-2.28,.60,.18,.38],[-2.15,.80,.14,.46],[-1.7,.95,.14,.58],[-1.0,1.0,.16,.74],[-.25,1.02,.18,.86],[.7,1.03,.2,.90],[1.5,1.01,.2,.90],[2.0,.97,.22,.88],[2.28,.86,.26,.82]];
  b.loft(st.map(s=>({z:s[0],pts:body(s[1],s[2],s[3],{crown:s[0]<-1?.03:.012,sh:.8})})),"paint",true,"paint");
  b.loft([{z:-.95,pts:cab(.84,.84,.88,.88)},{z:-.15,pts:cab(.84,.62,.88,1.13)},{z:.85,pts:cab(.84,.6,.9,1.12)},{z:1.7,pts:cab(.86,.7,.9,.97)}],["glass","paint","glass",null],false);
  b.loft([{z:-.95,pts:cab(.84,.84,.88,.88)},{z:-.15,pts:cab(.84,.62,.88,1.13)}],[null,"glass",null,null],false);
  b.box("black",-.25,.25,1.1,1.16,.2,1.4);                       // roof scoop strip
  b.box("paint",-.12,.12,.86,1.17,1.3,2.0);                      // shark fin
  b.box("black",-.7,.7,.89,.93,1.1,1.95); for(let i=0;i<6;i++) b.box("grill",-.66,.66,.93,.95,1.14+i*.14,1.2+i*.14);  // engine slats
  // hood vents + NACA
  [-1,1].forEach(s=>{ b.box("black",Math.min(s*.22,s*.5),Math.max(s*.22,s*.5),.73,.75,-1.6,-1.05); b.box("grill",Math.min(s*.26,s*.46),Math.max(s*.26,s*.46),.755,.77,-1.55,-1.1); });
  // splitter, intakes, headlights
  b.box("black",-.98,.98,.1,.16,-2.42,-2.0); b.box("black",-.7,.7,.2,.34,-2.3,-2.26); b.box("grill",-.64,.64,.22,.32,-2.31,-2.27);
  [-1,1].forEach(s=>{ b.box("black",Math.min(s*.75,s*.98),Math.max(s*.75,s*.98),.2,.36,-2.12,-2.05); b.box("grill",Math.min(s*.78,s*.95),Math.max(s*.78,s*.95),.22,.34,-2.13,-2.06);
    b.box("light",Math.min(s*.5,s*.88),Math.max(s*.5,s*.88),.43,.47,-2.13,-1.95); b.box("lightY",Math.min(s*.5,s*.7),Math.max(s*.5,s*.7),.4,.43,-2.13,-1.97);
    b.box("black",Math.min(s*1.0,s*1.05),Math.max(s*1.0,s*1.05),.38,.62,.15,1.05); b.box("grill",Math.min(s*1.03,s*1.07),Math.max(s*1.03,s*1.07),.42,.58,.2,1.0); });
  b.box("black",-.12,.12,.44,.5,-2.3,-2.26);
  // rear: hex lights, diffuser, central pipes, big wing
  b.box("tailr",-.8,.8,.58,.64,2.25,2.3); b.box("tail",-.5,.5,.6,.63,2.26,2.31); b.box("black",-.82,.82,.24,.42,2.22,2.34);
  [-.2,.2].forEach(x=>{ b.cyl("chrome","z",x,.5,2.32,.08,.12,14); b.cyl("black","z",x,.5,2.34,.055,.14,12); });
  b.box("black",-1.05,1.05,1.14,1.2,1.95,2.5); [-1,1].forEach(s=>{ b.box("black",Math.min(s*1.05,s*1.09),Math.max(s*1.05,s*1.09),1.0,1.28,1.95,2.5); b.box("paint",Math.min(s*.62,s*.68),Math.max(s*.62,s*.68),.86,1.14,2.12,2.2); });
  b.box("paint",-.95,.95,1.2,1.23,2.0,2.2);
  [-1.45,1.4].forEach(z=>[-1,1].forEach(s=>wheel(b,s*.9,z,.37,.34)));
  return b.finish(0,.7,0);
}

/* ================================ AMG GT ================================ */
function buildAMG(){
  const b=new MB(), hw=.99;
  const st=[[-2.36,.70,.28,.55],[-2.28,.84,.22,.66],[-1.95,.95,.20,.80],[-1.2,.99,.2,.93],[-.2,.99,.22,.98],[.8,.99,.24,.99],[1.6,.97,.26,.97],[2.1,.92,.28,.93],[2.33,.82,.32,.88],[2.36,.74,.4,.84]];
  b.loft(st.map(s=>({z:s[0],pts:body(s[1],s[2],s[3],{crown:s[0]<-1?.05:.015})})),"paint",true,"paint");
  b.loft([{z:-.18,pts:cab(.88,.88,.98,.98)},{z:.62,pts:cab(.88,.66,.98,1.33)},{z:1.2,pts:cab(.88,.64,.98,1.33)},{z:2.0,pts:cab(.9,.6,.97,1.02)}],["glass","paint","glass",null],false);
  b.loft([{z:-.18,pts:cab(.88,.88,.98,.98)},{z:.62,pts:cab(.88,.66,.98,1.33)}],[null,"glass",null,null],false);
  b.box("paint",-.34,.34,.97,1.03,-1.75,-.4);
  // Panamericana grille: gold frame + vertical chrome bars
  b.box("gold",-.5,.5,.3,.58,-2.4,-2.36); b.box("grill",-.46,.46,.33,.55,-2.41,-2.37);
  for(let i=-6;i<=6;i++) b.box("chrome",i*.07-.012,i*.07+.012,.33,.55,-2.43,-2.4);
  b.box("black",-.82,.82,.2,.3,-2.38,-2.33); [-1,1].forEach(s=>b.box("gold",Math.min(s*.5,s*.94),Math.max(s*.5,s*.94),.27,.3,-2.38,-2.3));
  [-1,1].forEach(s=>{ b.box("lightY",Math.min(s*.5,s*.9),Math.max(s*.5,s*.9),.6,.64,-2.3,-2.18); b.box("light",Math.min(s*.5,s*.9),Math.max(s*.5,s*.9),.64,.7,-2.3,-2.18); });
  [-1,1].forEach(s=>b.box("paint",s*.96,s*1.1,.98,1.08,-.3,-.1));
  // rear: light bar, pipes, spoiler
  b.box("tailr",-.88,.88,.88,.95,2.31,2.37); b.box("tail",-.88,.88,.88,.95,2.31,2.37);
  b.box("black",-.8,.8,.34,.5,2.33,2.4);
  [-.55,-.37,.37,.55].forEach(x=>{ b.cyl("chrome","z",x,.42,2.4,.07,.12,14); b.cyl("black","z",x,.42,2.415,.045,.14,12); });
  b.box("paint",-.7,.7,.96,1.02,2.18,2.34);
  [-1.45,1.4].forEach(z=>[-1,1].forEach(s=>wheel(b,s*.88,z,.37,.32,{gold:1})));
  return b.finish(0,.68,0);
}

/* ================================ THAR ================================ */
function buildThar(){
  const b=new MB(), hw=.91;
  const st=[[-2.0,.86,.5,1.12],[-1.85,.9,.46,1.15],[-.9,.91,.46,1.16],[.2,.91,.46,1.16],[1.8,.91,.46,1.16],[2.0,.9,.5,1.14]];
  b.loft(st.map(s=>({z:s[0],pts:boxy(s[1],s[2],s[3])})),"paint",false,"paint");
  // hard top cabin (box-like, black roof)
  b.loft([{z:-.85,pts:cab(.88,.88,1.16,1.16)},{z:-.8,pts:cab(.88,.86,1.16,1.86)},{z:1.78,pts:cab(.88,.86,1.16,1.86)},{z:1.82,pts:cab(.88,.88,1.16,1.16)}],["glass","trim","glass",null],false,"trim");
  b.box("glass",-.8,.8,1.22,1.8,-.87,-.8);                       // windshield
  b.box("trim",-.9,.9,1.84,1.9,-.9,1.84);                        // roof
  // bonnet vents, bumpers, grille, lights
  b.box("trim",-.5,.5,1.16,1.19,-1.6,-1.0);
  b.box("trim",-.96,.96,.36,.62,-2.2,-1.95); b.box("trim",-.96,.96,.36,.62,1.98,2.2);
  b.box("metal",-.45,.45,.38,.44,-2.28,-2.2);
  for(let i=0;i<7;i++){ const x=-.42+i*.14; b.box("grill",x-.04,x+.04,.7,1.08,-2.04,-2.0); } b.box("chrome",-.5,.5,1.05,1.1,-2.06,-2.0); b.box("chrome",-.5,.5,.66,.7,-2.06,-2.0);
  [-1,1].forEach(s=>{ b.cyl("light","z",s*.7,.92,-2.02,.14,.06,16); b.cyl("chrome","z",s*.7,.92,-2.0,.17,.04,16); b.box("lightY",Math.min(s*.5,s*.9),Math.max(s*.5,s*.9),.62,.68,-2.04,-2.0); });
  // tail lights + spare wheel
  [-1,1].forEach(s=>{ b.box("tailr",s*.88-.05,s*.88+.05,.68,1.1,1.99,2.05); b.box("tail",s*.88-.05,s*.88+.05,.68,1.1,1.99,2.05); });
  b.cyl("tire","z",0,1.12,2.14,.4,.24,22); b.cyl("rim","z",0,1.12,2.27,.24,.02,16); b.cyl("rimdark","z",0,1.12,2.28,.1,.02,10);
  // mirrors, handles
  [-1,1].forEach(s=>b.box("black",s*.92-.04+ (s>0?.04:0),s*.92+.1*(s>0?1:-1),1.2,1.36,-.78,-.62));
  // fender flares
  [-1.35,1.25].forEach(z=>[-1,1].forEach(s=>{ b.box("black",Math.min(s*.82,s*1.02),Math.max(s*.82,s*1.02),.84,.9,z-.52,z+.52); }));
  [-1.35,1.25].forEach(z=>[-1,1].forEach(s=>wheel(b,s*.78,z,.45,.3)));
  return b.finish(0,.95,0);
}

/* ============================== FORTUNER ============================== */
function buildFortuner(){
  const b=new MB(), hw=.93;
  const st=[[-2.4,.8,.42,.95],[-2.3,.9,.4,1.1],[-1.8,.93,.4,1.18],[-.9,.93,.4,1.2],[.4,.93,.4,1.2],[1.8,.93,.4,1.2],[2.3,.9,.42,1.16],[2.4,.84,.5,1.1]];
  b.loft(st.map(s=>({z:s[0],pts:body(s[1],s[2],s[3],{crown:.0,sh:.93})})),"paint",true,"paint");
  b.loft([{z:-.8,pts:cab(.88,.88,1.2,1.2)},{z:-.12,pts:cab(.88,.78,1.2,1.78)},{z:1.95,pts:cab(.88,.78,1.2,1.78)},{z:2.2,pts:cab(.9,.82,1.18,1.45)}],["glass","paint","glass",null],false);
  b.loft([{z:-.8,pts:cab(.88,.88,1.2,1.2)},{z:-.12,pts:cab(.88,.78,1.2,1.78)}],[null,"glass",null,null],false);
  // roof rails
  [-1,1].forEach(s=>b.box("chrome",s*.74-.025,s*.74+.025,1.8,1.85,-.1,1.9));
  // front: big grille, chrome bars, slim LED lights, skid
  b.box("grill",-.62,.62,.62,.98,-2.42,-2.38); for(let i=0;i<4;i++) b.box("chrome",-.6,.6,.68+i*.08,.72+i*.08,-2.44,-2.4);
  b.box("chrome",-.66,.66,.98,1.03,-2.44,-2.38); b.box("chrome",-.66,.66,.6,.65,-2.44,-2.38);
  [-1,1].forEach(s=>{ b.box("light",Math.min(s*.68,s*.9),Math.max(s*.68,s*.9),.86,.98,-2.34,-2.26); b.box("lightY",Math.min(s*.68,s*.9),Math.max(s*.68,s*.9),.82,.85,-2.35,-2.26); });
  b.box("black",-.85,.85,.38,.56,-2.42,-2.32); b.box("metal",-.5,.5,.4,.46,-2.44,-2.38);
  [-1,1].forEach(s=>b.box("light",Math.min(s*.7,s*.88),Math.max(s*.7,s*.88),.44,.52,-2.43,-2.36));
  // rear: tailgate, lights, bumper, chrome strip
  [-1,1].forEach(s=>{ b.box("tailr",Math.min(s*.68,s*.92),Math.max(s*.68,s*.92),.9,1.18,2.3,2.38); b.box("tail",Math.min(s*.68,s*.92),Math.max(s*.68,s*.92),.9,1.18,2.3,2.38); });
  b.box("chrome",-.66,.66,1.06,1.1,2.38,2.41); b.box("black",-.86,.86,.4,.58,2.38,2.45); b.box("metal",-.5,.5,.42,.48,2.44,2.48);
  b.box("black",-.5,.5,.6,.72,2.38,2.4);
  [-1,1].forEach(s=>b.box("black",s*.95-.05,s*.95+.05,1.2,1.32,-.82,-.62));
  [-1.55,1.4].forEach(z=>[-1,1].forEach(s=>{ wheel(b,s*.86,z,.43,.3); b.box("black",Math.min(s*.86,s*1.0),Math.max(s*.86,s*1.0),.86,.92,z-.5,z+.5); }));
  b.box("chrome",-.86,.86,.34,.36,-2.4,-2.3);
  return b.finish(0,.92,0);
}

const bld={m4:()=>buildM4(false),m4w:buildM4W,sto:buildSTO,amg:buildAMG,thar:buildThar,fortuner:buildFortuner};
Object.keys(bld).forEach(id=>{ try{ Car3D.register(id,bld[id]()); }catch(e){ console.warn("model "+id,e); } });
})();
