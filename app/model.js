// The house, built from the two project plans (ground floor, first floor) and the picture of the street front. Units: metres.
// x: west to east, z: back of the plot (north) to the street (south), y: up.
// The plans give no heights: they are measured on the picture (street 0.00, first floor 4.30, roof 7.87).
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const YD=.2,F1=.725,F2=4.3,F3=7.87,TOP=10.85,C1=4.1,C2=7.67,PW=12.35,PD=37.3;
const F0=.3;
export function rng(s){return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const inPlot=(x,z)=>x>0&&x<PW&&z>0&&z<37.22;

// r = rectangle on the plan; d = size as written on the plan; at = [x, z, look x, look z]; y = floor when it is not the level's own
export const ROOMS=[
 {id:'salon-hommes',l:0,r:[1,21.55,5.87,29.5],d:[5,8],at:[5.2,24.6,2,28.6]},
 {id:'salle-manger',l:0,r:[6.07,22.68,10.43,26.22],d:[4.5,3.69],at:[6.45,23.05,9.8,26]},
 {id:'hall-entree',l:0,r:[6.07,26.42,7.92,28.27],d:null,at:[6.9,26.9,3,28]},
 {id:'veranda-entree',l:0,r:[6.12,28.47,10.6,30.1],d:null,at:[8.9,28.95,6.9,27.6],out:1,y:F1},
 {id:'chambre-rdc',l:0,r:[7.6,18.6,10.43,22.48],d:[3,4],at:[8,21.7,9.8,18.9]},
 {id:'couloir',l:0,r:[6.07,18.6,7.4,22.68],d:null,at:[6.75,20.7,7.6,26]},
 {id:'vestibule',l:0,r:[3.73,20.02,6.07,21.35],d:null,at:[4.9,20.7,2,20.7]},
 {id:'wc-rdc',l:0,r:[1.5,20.02,3.53,21.35],d:[2.2,1.5],at:[3.05,20.6,1.6,20.8]},
 {id:'hall-escalier',l:0,r:[4.33,16.2,5.87,19.82],d:null,at:[5.15,17.2,2.2,19.4]},
 {id:'wc-escalier',l:0,r:[1,17.05,3.4,17.92],d:null,at:[2.9,17.48,1.2,17.48]},
 {id:'cuisine',l:0,r:[6.07,16.35,9.54,18.4],d:[3.6,2.2],at:[8.6,16.95,6.5,18.1]},
 {id:'couloir-nord',l:0,r:[4.33,14.85,9.54,16.15],d:null,at:[8.1,15.5,4.4,15.6]},
 {id:'suite',l:0,r:[1,9.62,5.57,13.2],d:[4.7,3.55],at:[4.9,12.6,1.6,10]},
 {id:'dressing',l:0,r:[1,13.4,4.13,14.7],d:null,at:[3.45,13.95,1.2,14.3]},
 {id:'bain',l:0,r:[1.5,14.9,4.13,16.85],d:[2.65,2.03],at:[3.45,15.9,1.7,15.6]},
 {id:'salon-femmes',l:0,r:[5.77,7.92,10.43,14.65],d:[4.8,6.8],at:[6.5,13.6,9.8,8.6]},
 {id:'veranda-arriere',l:0,r:[2.4,7.4,5.57,9.42],d:[3.2,2.08],at:[3.1,8,5.5,8.9],out:1,y:F1},
 {id:'cour-avant',l:0,r:[2.4,31.6,12.18,37.12],d:null,at:[9.6,34.6,7.4,27],out:1},
 {id:'cour-arriere',l:0,r:[.17,3.72,12.18,6.8],d:null,at:[7.6,4.6,4.4,9.4],out:1},
 {id:'passage-est',l:0,r:[10.65,7.7,12.18,30.1],d:null,at:[11.3,25,11.3,8],out:1},
 {id:'chambre-ext',l:0,r:[.17,.16,3.23,3.52],d:[3.05,3.5],at:[2.0,2.9,1.6,.3],y:F0},
 {id:'veranda-ext',l:0,r:[3.43,.16,6.28,3.72],d:[2.85,3.5],at:[4.9,2.9,4.6,.2],out:1,y:F0},
 {id:'cuisine-ext',l:0,r:[6.48,.16,9.33,3.17],d:[3,3],at:[8.1,2.5,7.6,.4],y:F0},
 {id:'magasin',l:0,r:[9.53,.16,10.76,3.17],d:[1.4,3.15],at:[10.1,2.55,10.1,.3],y:F0},
 {id:'wc-ext',l:0,r:[10.96,.16,12.18,2.2],d:[1.4,2.2],at:[11.65,1.55,11.3,.4],y:F0},
 {id:'wc-cour',l:0,r:[.17,32.65,2.07,33.87],d:[2.05,1.25],at:[1.65,33.15,.3,33.3],y:F0},
 {id:'piece-rue',l:0,r:[.17,34.07,3.68,37.12],d:[3.5,3.05],at:[3.1,34.75,.8,36.8],y:F0},
 {id:'salon-etage',l:1,r:[.95,7.9,5.57,11.6],d:[4.7,3.78],at:[4.9,11,1.6,8.4]},
 {id:'balcon-nord',l:1,r:[5.72,7.75,10.47,9.97],d:[4.8,2.19],at:[6.5,9.2,10.2,7.9],out:1},
 {id:'chambre-est',l:1,r:[5.73,10.13,9.84,13.75],d:[4.2,3.7],at:[6.4,13.1,9.4,10.6]},
 {id:'dressing-est',l:1,r:[5.73,13.91,8.22,15.27],d:[2.6,1.5],at:[7.3,14.3,5.9,15]},
 {id:'wc-est',l:1,r:[8.38,13.91,10.47,15.27],d:[2.2,1.5],at:[8.95,14.6,10.4,14.9]},
 {id:'balcon-est',l:1,r:[10,11.35,11.38,14.85],d:[1.5,3.5],at:[10.65,12.2,11.2,15],out:1},
 {id:'wc-etage',l:1,r:[.95,11.75,2.84,13.22],d:[2,1.6],at:[2.35,12.45,1,12.6]},
 {id:'chambre-ouest',l:1,r:[.95,13.38,4.15,16.87],d:[3.3,3.6],at:[2.55,14.3,2.2,16.8]},
 {id:'palier',l:1,r:[4.36,11.6,5.87,19.85],d:null,at:[5.05,17.6,5,9]},
 {id:'couloir-suite',l:1,r:[1.46,20,5.95,21.37],d:null,at:[5.1,20.7,1.5,20.7]},
 {id:'suite-etage',l:1,r:[6.03,20,10.47,26.97],d:[4.5,7],at:[9.4,23.2,6.6,26.4]},
 {id:'dressing-etage',l:1,r:[7.57,17.98,10.47,19.85],d:[3,2],at:[8,18.5,10.2,19.3]},
 {id:'bain-etage',l:1,r:[6.03,15.43,9.55,17.82],d:[3.6,2.5],at:[7.4,17.2,8.9,15.6]},
 {id:'balcon-rue',l:1,r:[6.1,27.13,11.15,28.6],d:null,at:[7.5,27.75,10.8,28.4],out:1},
 {id:'toit',l:2,r:[.95,20.1,10.45,29.5],d:null,at:[5.4,21.2,3.5,29],out:1},
 {id:'toit-arriere',l:2,r:[.95,7.9,10.45,16.9],d:null,at:[8.9,15.6,3,9],out:1},
 {id:'edicule',l:2,r:[.95,17.03,5.97,19.85],d:null,at:[5.2,18.2,1,17.8]}];

export function build(){
const quads=[],meshes=[],props=[],solids=[],floors=[],lights=[],wallRects=[],doorsPlan=[],glassPlan=[];
let T=null;// local frame for everything that is not square to the house: s along, o outwards
const frame=(p,q,f)=>{const dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz);T={x:p[0],z:p[1],dx:dx/L,dz:dz/L};f(L);T=null};
const g2=(x,z)=>T?[T.x+x*T.dx-z*T.dz,T.z+x*T.dz+z*T.dx]:[x,z];
const V=(x,y,z)=>{const p=g2(x,z);return new THREE.Vector3(p[0],y,p[1])};
function Q(a,b,c,d,mat,grp,o={}){quads.push({p:[a,b,c,d],mat,grp,den:o.den??8,nolm:o.nolm,cast:o.cast!==false,two:o.two,skip:o.skip})}
function B(x0,y0,z0,x1,y1,z1,mat,grp='L1',o={}){
 if(x1<x0)[x0,x1]=[x1,x0];if(y1<y0)[y0,y1]=[y1,y0];if(z1<z0)[z0,z1]=[z1,z0];
 if(x1-x0<1e-4||y1-y0<1e-4||z1-z0<1e-4)return;const s=o.no||'';
 if(!s.includes('e'))Q(V(x1,y0,z1),V(x1,y0,z0),V(x1,y1,z0),V(x1,y1,z1),mat,grp,o);
 if(!s.includes('w'))Q(V(x0,y0,z0),V(x0,y0,z1),V(x0,y1,z1),V(x0,y1,z0),mat,grp,o);
 if(!s.includes('s'))Q(V(x0,y0,z1),V(x1,y0,z1),V(x1,y1,z1),V(x0,y1,z1),mat,grp,o);
 if(!s.includes('n'))Q(V(x1,y0,z0),V(x0,y0,z0),V(x0,y1,z0),V(x1,y1,z0),mat,grp,o);
 if(!s.includes('t'))Q(V(x0,y1,z1),V(x1,y1,z1),V(x1,y1,z0),V(x0,y1,z0),mat,grp,o);
 if(!s.includes('b'))Q(V(x0,y0,z0),V(x1,y0,z0),V(x1,y0,z1),V(x0,y0,z1),mat,grp,o);
 if(o.solid)S(x0,y0,z0,x1,y1,z1);if(o.floor)floors.push({x0,x1,z0,z1,y:y1,T})}
const M=(geo,mat,grp,o={})=>meshes.push({geo,mat,grp,...o});
const P=(name,x,y,z,ry=0,s=1,grp='L1',o={})=>props.push({name,x,y,z,ry,s,grp,...o});
const S=(x0,y0,z0,x1,y1,z1)=>solids.push({x0:Math.min(x0,x1),x1:Math.max(x0,x1),y0,y1,z0:Math.min(z0,z1),z1:Math.max(z0,z1),T});
const plan=(lv,x0,z0,x1,z1)=>{for(const l of[lv].flat())wallRects.push([l,[g2(x0,z0),g2(x1,z0),g2(x1,z1),g2(x0,z1)]])};
// convex outline [[u,v]..] pushed along an axis. axis z: (u,v)=(x,y); axis x: (u,v)=(z,y); axis y: (u,v)=(x,z)
function prism(axis,pts,a,b,mat,grp,o={}){if(b<a)[a,b]=[b,a];let A=0;pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];A+=p[0]*q[1]-q[0]*p[1]});
 let r=A<0?[...pts].reverse():pts;const at=axis==='z'?(p,t)=>V(p[0],p[1],t):axis==='x'?(p,t)=>V(t,p[1],p[0]):(p,t)=>V(p[0],t,p[1]);
 // seen from +z an anticlockwise (x,y) outline faces out; the other two axes are the other way round
 const f=axis==='z',hi=b,lo=a;const n=r.length,cap=(t,rev)=>{for(let i=1;i<n-1;i+=2){const k=[r[0],r[i],r[i+1],r[Math.min(i+2,n-1)]].map(p=>at(p,t));if(rev)k.reverse();Q(...k,mat,grp,o)}};
 if(!o.nocap){cap(hi,!f);cap(lo,f)}
 for(let i=0;i<n;i++){const p=r[i],q=r[(i+1)%n];const k=[at(p,hi),at(q,hi),at(q,lo),at(p,lo)];if(f)k.reverse();Q(...k,mat,grp,o)}}

/* ---------- walls with openings ----------
 op: {a,b from..to, s sill, h head (from y0), k: w window, d door, o opening, s sliding glass that stands open; n: panes, side: which way a door swings, hinge: 0|1, leaf: 2 = double} */
function wall(ax,c,a0,a1,y0,y1,t,ops=[],mat='wall',grp='L1',lv=grp==='L2'?1:grp==='roof'?2:0){
 const R=(a,b,ya,yb,m=mat,o={solid:true})=>ax==='x'?B(a,ya,c-t/2,b,yb,c+t/2,m,grp,o):B(c-t/2,ya,a,c+t/2,yb,b,m,grp,o);
 const pl=(a,b)=>ax==='x'?plan(lv,a,c-t/2,b,c+t/2):plan(lv,c-t/2,a,c+t/2,b),pt=(m,n)=>ax==='x'?g2(m,n):g2(n,m);
 let cur=a0;for(const o of [...ops].sort((p,q)=>p.a-q.a)){R(cur,o.a,y0,y1);if(o.a>cur)pl(cur,o.a);const s=y0+(o.s||0),h=y0+o.h;
  if(o.s>0)R(o.a,o.b,y0,s);if(h<y1)R(o.a,o.b,h,y1);cur=o.b;
  if(o.k==='w'){glazing(ax,c,o.a,o.b,s,h,grp,o);for(const l of[lv].flat())glassPlan.push([l,pt(o.a,c),pt(o.b,c)])}
  if(o.k==='s'){const m=(o.a+o.b)/2,lo=o.open?m:o.a,hi=o.open?o.b:m;glazing(ax,c,lo,hi,s,h,grp,{...o,n:1,tr:0});glazing(ax,c+.07,lo+.03,hi+.03,s,h,grp,{...o,n:1,tr:0});glassPlan.push([lv,pt(lo,c),pt(hi,c)]);
   const f=.05;R(o.a,o.b,h-f,h,'alu',{den:4});const e=o.open?o.a:o.b-f;R(e,e+f,s,h-f,'alu',{den:4})}
  if(o.k==='d'){door(ax,c,o,s,h,t,grp);const sd=o.side??1,w=o.b-o.a,arc=(p,q,r)=>{const H=pt(p,c),t2=pt(p,c+sd*r),E=pt(q,c);const x=(t2[0]-H[0])*(E[1]-H[1])-(t2[1]-H[1])*(E[0]-H[0]);doorsPlan.push([lv,H,t2,E,r,x>0?1:0])};
   if(o.leaf===2){arc(o.a,o.a+w/2,w/2);arc(o.b,o.b-w/2,w/2)}else o.hinge?arc(o.b,o.a,w):arc(o.a,o.b,w)}}
 R(cur,a1,y0,y1);if(a1>cur)pl(cur,a1)}
function glazing(ax,c,a,b,s,h,grp,o={}){const f=.055,d=.07,R=(p,q,ya,yb,m='alu',oo={den:4})=>ax==='x'?B(p,ya,c-d/2,q,yb,c+d/2,m,grp,oo):B(c-d/2,ya,p,c+d/2,yb,q,m,grp,oo);
 R(a,a+f,s,h);R(b-f,b,s,h);R(a+f,b-f,h-f,h);R(a+f,b-f,s,s+f);const n=o.n??Math.max(1,Math.round((b-a)/.9));
 for(let i=1;i<n;i++){const m=a+(b-a)*i/n;R(m-f/2,m+f/2,s+f,h-f)}
 for(const y of o.trs||(o.tr?[h-o.tr]:[]))R(a+f,b-f,y-f/2,y+f/2);
 const g=.006;if(ax==='x')B(a+f,s+f,c-g,b-f,h-f,c+g,'glass',grp,{cast:false,nolm:1});else B(c-g,s+f,a+f,c+g,h-f,b-f,'glass',grp,{cast:false,nolm:1});
 if(ax==='x')S(a,s,c-.04,b,h,c+.04);else S(c-.04,s,a,c+.04,h,b)}
function door(ax,c,o,s,h,t,grp){const f=.05,e=t/2+.012,mat=o.mat||'walnut',R=(p,q,ya,yb)=>ax==='x'?B(p,ya,c-e,q,yb,c+e,mat,grp,{den:5}):B(c-e,ya,p,c+e,yb,q,mat,grp,{den:5});
 R(o.a,o.a+f,s,h);R(o.b-f,o.b,s,h);R(o.a+f,o.b-f,h-f,h);
 const leaf=(hx,w,dir)=>{const sd=o.side??1,th=.045,x0=dir>0?hx:hx-th,u0=c+sd*t/2,u1=u0+sd*w;if(ax==='x')B(x0,s+.01,u0,x0+th,h-f,u1,mat,grp,{den:6});else B(u0,s+.01,x0,u1,h-f,x0+th,mat,grp,{den:6});
  const k=u0+sd*(w-.07),ky=s+1;for(const q of[-.045,th+.02]){if(ax==='x')B(x0+q,ky,k-.055,x0+q+.02,ky+.025,k+.055,'brass',grp,{den:2});else B(k-.055,ky,x0+q,k+.055,ky+.025,x0+q+.02,'brass',grp,{den:2})}};
 const w=o.b-o.a-2*f;if(o.leaf===2){leaf(o.a+f,w/2,1);leaf(o.b-f,w/2,-1)}else if(o.hinge)leaf(o.b-f,w,-1);else leaf(o.a+f,w,1)}
// closed leaf that swings open when somebody comes near: hinge at (x,z), w towards +s of the current frame when dir = 1
function leafAuto(x,z,w,y0,y1,dir,swing,grp,parts,near){const th=.06,p=g2(x,z),a=T?Math.atan2(-T.dz,T.dx):0,m=new THREE.Matrix4().makeRotationY(a).setPosition(p[0],y0,p[1]);
 for(const[mat,x0,ya,x1,yb,z0,z1]of parts(w,y1-y0,th)){const g=new THREE.BoxGeometry(x1-x0,yb-ya,z1-z0);g.translate(dir*(x0+x1)/2,(ya+yb)/2,(z0+z1)/2);const c=new THREE.Vector3(dir*w/2,1.3,.35).applyMatrix4(m);M(wuv(g),mat,grp,{m,at:c.toArray(),mover:{swing,at:near,r:3.4}})}}
// boarded timber leaf with a long pull handle
const timber=(w,h,t)=>{const r=[['teak',.005,0,w-.005,h,-t/2,t/2]],n=Math.round(w/.16);for(let i=1;i<n;i++)for(const s of[-1,1])r.push(['dark',w*i/n-.004,.02,w*i/n+.004,h-.02,s*t/2-.001,s*t/2+.001]);for(const s of[-1,1])r.push(['brass',w-.13,.75,w-.1,1.95,s>0?t/2+.02:-t/2-.05,s>0?t/2+.05:-t/2-.02]);return r};
const steel=(w,h,t)=>[['gate',.005,0,w-.005,h,-t/4,t/4],...[[0,0,w,.06],[0,h-.06,w,h],[0,0,.06,h],[w-.06,0,w,h]].map(([a,b,c,d])=>['dark',a+.004,b,c-.004,d,-t/2,t/2]),...[-1,1].map(s=>['brass',w-.14,.9,w-.11,1.5,s>0?t/2+.02:-t/2-.05,s>0?t/2+.05:-t/2-.02])];
function spot(x,y,z,grp,i=1.5){B(x-.045,y-.008,z-.045,x+.045,y+.002,z+.045,'lamp',grp,{cast:false,nolm:1});lights.push({p:[x,y-.03,z],n:[0,-1,0],i,c:.45})}

/* ---------- ground, street, plot walls ---------- */
const site='site',far={nolm:1,floor:true},st='site',FR='frame',fc='facade',ax='annex',gl0={cast:false,nolm:1};
const inPoly=pts=>{let A=0;pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];A+=p[0]*q[1]-q[0]*p[1]});const s=Math.sign(A);return(x,z)=>pts.every((p,i)=>{const q=pts[(i+1)%pts.length];return s*((q[0]-p[0])*(z-p[1])-(q[1]-p[1])*(x-p[0]))>=-1e-6})};
function pad(pts,y,mat,grp,o={}){const k=pts.map(p=>V(p[0],y,p[1]));const e1=k[1].clone().sub(k[0]),e2=k[2].clone().sub(k[0]);if(e1.cross(e2).y<0)k.reverse();Q(...k,mat,grp,{cast:false,...o});
 const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);floors.push({x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),y,in:inPoly(pts)})}
B(-160,-.4,-130,190,-.04,180,'sand',site,far);
const band=(a,b,y,mat,o)=>{for(const[p,q]of[[-120,-30],[-30,-8],[-8,22],[22,50],[50,130]])pad([[p,a],[q,a],[q,b],[p,b]],y,mat,site,o)};
band(37.32,39.5,.1,'paving',{den:.9});band(39.5,39.68,.12,'curb',{den:.7});band(39.68,46.6,0,'asphalt',{den:.5});band(46.6,46.78,.08,'curb',{den:.5});band(46.78,48.8,.06,'paving',{den:.5});
for(let x=-58;x<70;x+=4.2)Q(V(x,.012,43.2),V(x+1.8,.012,43.2),V(x+1.8,.012,43.06),V(x,.012,43.06),'mark',site,gl0);
for(let z=.16;z<37;z+=2.64)pad([[.17,z],[12.18,z],[12.18,Math.min(37.12,z+2.64)],[.17,Math.min(37.12,z+2.64)]],YD,'yard',site,{den:6});
const WH=3,t2=.2;
// in lengths that match the rooms built against them, so that each room gets its inside finish
for(const[a,b,h]of[[-.03,3.72,WH],[3.72,32.45,WH],[32.45,33.97,4],[33.97,37.12,4]])wall('z',.07,a,b,0,h,t2,[],'wall',site,[0]);
for(const[a,b]of[[-.03,2.3],[2.3,37.12]])wall('z',12.28,a,b,0,WH,t2,[],'wall',site,[0]);
for(const[a,b]of[[.17,3.33],[3.33,6.38],[6.38,9.43],[9.43,10.86],[10.86,12.18]])wall('x',.06,a,b,0,3.2,t2,[],'wall',site,[0]);
B(-.06,WH,-.03,.2,WH+.06,32.45,'stone',site,{den:3});B(12.15,WH,-.03,12.41,WH+.06,36.6,'stone',site,{den:3});
// lawn with stepping stones: along the east side and across the front
const lawn=[[10.68,7.75,11.93,30.1,YD+.05],[3.58,30.12,11.93,31.58,YD+.05]],steps=[];
for(const[a,b,c,d]of lawn)B(a,YD,b,c,YD+.05,d,'soil',site,{floor:true});
B(11.93,YD,7.7,11.99,YD+.09,31.64,'stone',site,{den:4});B(3.52,YD,31.58,11.93,YD+.09,31.64,'stone',site,{den:4});B(3.52,YD,30.12,3.58,YD+.09,31.64,'stone',site,{den:4});
for(let i=0;i<42;i++){const z=7.8+i*.557;if(z<30.9){const x=i%2?11.05:10.78;steps.push([x,z,11.8,z+.41]);B(x,YD,z,11.8,YD+.085,z+.41,'terrace',site,{floor:true,den:7})}}
for(let i=0;i<13;i++){const x=3.74+i*.541;steps.push([x,30.42,x+.41,31.42]);B(x,YD,30.42,x+.41,YD+.085,31.42,'terrace',site,{floor:true,den:7})}

/* ---------- street front, as on the picture ---------- */
const GATE=[7.03,10.1],PED=[10.7,11.78],gateC=[8.56,37.22],pedC=[11.24,37.22];
for(const[a,b]of[[-.03,3.78],[3.78,6.98]])wall('x',37.22,a,b,0,4.0,t2,[],'wall',st,[0]);
wall('x',37.22,6.98,12.38,0,3.2,t2,[{a:GATE[0],b:GATE[1],s:0,h:3,k:'o'},{a:PED[0],b:PED[1],s:0,h:3,k:'o'}],'wall',st,[0]);
for(const[a,b]of[GATE,PED]){for(const[x,y]of[[a,a+.06],[b-.06,b]])B(x,.1,37.12,y,3,37.34,'dark',st,{den:4});B(a,2.94,37.12,b,3,37.34,'dark',st,{den:4});B(a,0,37.05,b,.18,37.5,'stone',st,{floor:true})}
// left: marble frame round a white panel, then marble and white uprights
B(-.03,0,37.32,.6,3.94,37.68,FR,st,{solid:true});B(-.03,3.94,37.05,5.93,4.52,37.68,FR,st);B(-.05,4.52,37.03,5.95,4.6,37.7,'wall',st);
B(.6,.62,37.32,3.2,3.94,37.4,'wall',st);B(.6,.1,37.32,3.2,.56,37.42,'stone',st);B(.6,.56,37.32,3.2,.62,37.41,'fin',st,{den:4});
for(const[a,b,m,d]of[[3.23,3.7,FR,.2],[3.79,3.98,'wall',.14],[4.05,4.5,FR,.2],[4.57,4.76,'wall',.14]])B(a,.1,37.32,b,3.94,37.32+d,m,st,{solid:true});
for(const x of[3.7,3.98,4.5,4.76])B(x,.1,37.32,x+.07,3.94,37.345,'fin',st,{den:3});
for(let i=0;i<3;i++)B(5.97+i*.2,.52,37.32,6.07+i*.2,2.72,37.36,'fin',st,{den:4});B(4.83,4.0,37.1,6.98,4.06,37.36,'wall',st,{den:4});
// right: deep marble beam over gate and door, resting on a pier
B(5.7,3.16,37.05,12.42,3.82,38.02,FR,st);B(5.68,3.82,37.03,12.44,3.88,38.04,'wall',st,{den:5});B(11.84,0,37.32,12.42,3.16,38.02,FR,st,{solid:true});B(10.16,.1,37.32,10.62,3.16,37.42,'wall',st);
B(5.9,3.145,37.9,11.8,3.16,37.93,'led',st,gl0);
for(let i=0;i<2;i++)B(10.6,.0,37.5,11.84,.14-.07*i,37.72+.24*i,'stone',st,{floor:true});
// planted bed along the foot of the wall
B(.62,0,37.42,6.95,.24,38.12,'stone',st,{den:5,solid:true});B(.66,.2,37.46,6.91,.245,38.08,'soil',st,{den:4});
for(const x of[7.65,9.5,11.24])spot(x,3.155,37.72,st,5);for(const x of[.35,3.46,4.28,5.6]){B(x-.05,.1,37.95,x+.05,.32,38.05,'dark',st,{den:2});lights.push({p:[x,.36,37.98],n:[0,.95,-.3],i:9,c:.4})}

/* ---------- rooms on the street side of the yard ---------- */
const AW=(d,c,a,b,ops,y1=3.4)=>wall(d,c,a,b,YD,y1,t2,ops,'wall',ax,0);
AW('x',32.55,.17,2.27,[]);AW('z',2.17,32.65,33.87,[{a:32.73,b:33.43,s:.1,h:2.2,k:'d',side:-1}]);AW('x',33.97,.17,3.88,[]);AW('z',3.78,34.07,37.12,[{a:34.23,b:35.25,s:.1,h:2.3,k:'d',side:-1,mat:'teak'}]);
B(.17,YD,32.65,2.07,F0,33.87,'marblefloor',ax,{floor:true});B(.17,YD,34.07,3.68,F0,37.12,'greytile',ax,{floor:true});
for(const[a,b,c,d]of[[2.07,32.73,2.27,33.43],[3.68,34.23,3.88,35.25]])B(a,YD,b,c,F0,d,'stone',ax,{floor:true});
// roof that runs on as a shelter for the car
slab(-.03,33.87,5.93,37.12,3.4,3.6,'rooftile',ax,'ceil',false);slab(-.03,32.45,2.27,33.87,3.4,3.6,'rooftile',ax,'ceil',false);
B(5.63,3.4,33.87,5.93,4.52,37.05,FR,ax);B(-.03,3.6,33.87,5.63,4.1,34.07,'wall',ax);B(2.07,3.6,32.45,2.27,4.0,33.87,'wall',ax);B(-.03,3.6,32.45,2.07,4.0,32.65,'wall',ax);B(-.03,4.0,32.4,2.3,4.06,33.87,'stone',ax,{den:3,no:'b'});
for(const z of[34.8,36.3])spot(4.75,3.4,z,ax,2.2);spot(1.9,3.4,35.6,ax,2);spot(1.1,3.4,33.25,ax,1.4);

/* ---------- service rooms at the back ---------- */
const OW=(d,c,a,b,ops)=>wall(d,c,a,b,YD,3.2,t2,ops,'wall','L1');
B(.17,YD,.16,10.76,F0,3.72,'greytile','L1',{floor:true});B(10.76,YD,.16,12.18,F0,2.4,'marblefloor','L1',{floor:true});
OW('z',3.33,.16,3.52,[{a:2.47,b:3.45,s:.1,h:2.3,k:'d',side:-1,hinge:1}]);OW('x',3.62,.17,3.63,[]);OW('x',3.62,5.97,6.48,[]);
OW('z',6.38,.16,3.52,[]);OW('x',3.27,6.48,10.96,[{a:6.55,b:7.53,s:.1,h:2.3,k:'d',side:-1},{a:8.2,b:9,s:1.3,h:2.3,k:'w'}]);OW('z',9.43,.16,3.17,[{a:2.1,b:2.97,s:.1,h:2.3,k:'o'}]);OW('z',10.86,.16,3.17,[]);
OW('x',2.3,10.96,12.18,[{a:11.37,b:12.08,s:.1,h:2.2,k:'d',side:-1,hinge:1}]);
{const s=(a,b,c,d)=>{slab(a,b,c,d,3.2,3.4,'rooftile','L1','ceil',false,'wall')};s(-.03,-.03,6.48,3.72);s(6.48,-.03,10.96,3.37);s(10.96,-.03,12.38,2.4);
 B(-.03,3.4,3.57,6.48,3.75,3.72,'wall','L1');B(6.33,3.4,3.22,10.96,3.75,3.37,'wall','L1');B(10.81,3.4,2.25,12.38,3.75,2.4,'wall','L1');B(3.63,2.75,3.6,5.97,3.2,3.72,FR,'L1')}
B(11.37,YD,4.25,12.18,2.0,4.45,'wall','L1',{solid:true});plan(0,11.37,4.25,12.18,4.45);

/* ---------- ground floor ---------- */
const EW=(d,c,a,b,ops=[],m)=>wall(d,c,a,b,F1-.012,F2-.008,t2,ops,m||'wall','L1'),IW=(d,c,a,b,ops=[])=>wall(d,c,a,b,F1,C1,t2,ops,'paint','L1');
for(const[a,b,c,d]of[[.8,9.42,5.57,14.9],[5.57,7.72,10.63,14.85],[1.3,14.9,5.57,16.85],[5.57,14.85,9.74,16.85],[.8,16.85,9.74,18.4],[.8,18.4,10.63,20.02],[1.3,20.02,10.63,21.35],[.8,21.35,10.63,26.42],[.8,26.42,8.12,28.47],[.8,28.47,6.07,29.7]])B(a,0,b,c,F1-.012,d,'wall','L1',{den:6});
const fl=(x0,z0,x1,z1,m)=>B(x0,F1-.02,z0,x1,F1,z1,m,'L1',{floor:true,den:8,no:'b'});
fl(.9,9.52,5.67,14.8,'greytile');fl(5.67,7.82,10.53,14.75,'redwood');fl(1.4,14.8,4.23,16.95,'marblefloor');fl(4.23,14.75,9.64,16.25,'marblefloor');fl(4.23,16.25,5.97,16.95,'marblefloor');fl(.9,16.95,5.97,19.92,'marblefloor');fl(5.97,16.25,9.64,18.5,'greytile');
fl(5.97,18.5,7.5,22.66,'marblefloor');fl(7.5,18.5,10.53,22.66,'greytile');fl(1.4,19.92,5.97,21.45,'marblefloor');fl(5.97,22.66,10.53,26.32,'oakfloor');fl(.9,21.45,5.97,29.6,'redwood');fl(5.97,26.32,8.02,28.37,'redwood');
// women's salon and parents' room
EW('x',7.82,5.57,10.63,[{a:7.1,b:9.1,s:.5,h:2.6,k:'w'}]);EW('z',10.53,7.92,14.65,[{a:11.6,b:13.62,s:.5,h:2.6,k:'w'}]);
EW('z',5.67,7.92,14.65,[{a:8.1,b:9.35,s:0,h:2.5,k:'d',side:1,leaf:2,mat:'teak'}]);wall('z',5.67,7.1,7.72,YD,F2-.008,t2,[],'wall','L1');
EW('x',14.75,5.57,10.63,[{a:5.9,b:6.9,s:0,h:2.2,k:'d',side:-1}]);IW('x',14.75,4.33,5.57,[{a:4.4,b:5.42,s:0,h:2.2,k:'d',side:-1,hinge:1}]);
EW('x',9.52,.8,5.57);EW('z',.9,9.62,14.7,[{a:10.8,b:12.3,s:.5,h:2.6,k:'w'}]);IW('x',13.3,1,4.33,[{a:2.92,b:3.97,s:0,h:2.3,k:'o'}]);IW('z',4.23,13.4,16.85);
EW('x',14.8,.8,4.13,[{a:3.22,b:4.05,s:0,h:2.2,k:'d',side:1,hinge:1}]);EW('z',1.4,14.9,16.85,[{a:16.15,b:16.75,s:1.3,h:2.3,k:'w',n:1}]);EW('x',16.95,.8,4.33);
// stair, side door, kitchen
EW('z',.9,17.05,19.82);EW('x',19.92,.8,5.87);B(5.87,F1,19.82,6.07,C1,20.02,'paint','L1',{solid:true});plan(0,5.87,19.82,6.07,20.02);
EW('z',9.64,14.85,18.4,[{a:15.1,b:16.1,s:0,h:2.3,k:'d',side:-1,mat:'teak'}]);IW('x',16.25,5.87,9.54,[{a:8.22,b:9.22,s:0,h:2.2,k:'d',side:1,hinge:1}]);
IW('z',5.97,16.35,19.82,[{a:18.72,b:19.72,s:0,h:2.2,k:'d',side:1}]);EW('x',18.5,6.07,10.63);
EW('z',1.4,20.02,21.35,[{a:20.4,b:20.95,s:1.3,h:2.3,k:'w',n:1}]);IW('z',3.63,20.02,21.35,[{a:20.13,b:21.08,s:0,h:2.2,k:'d',side:-1}]);
// guest room and dining room
IW('z',7.5,18.6,22.48,[{a:21.4,b:22.4,s:0,h:2.2,k:'d',side:1,hinge:1}]);IW('x',22.58,7.4,10.43);
EW('z',10.53,18.6,26.22,[{a:19.9,b:21.42,s:.5,h:2.6,k:'w'},{a:23.4,b:25.4,s:.5,h:2.6,k:'w'}]);EW('x',26.32,5.87,10.63,[{a:8.3,b:10.3,s:.5,h:2.6,k:'w'}]);
EW('z',8.02,26.42,28.27);EW('x',28.37,5.87,8.12,[{a:6.23,b:7.77,s:0,h:2.75,k:'o'}]);
// the men's salon rises through both floors
const M9=8.95;IW('x',21.45,.8,6.07,[{a:4.6,b:5.7,s:0,h:2.5,k:'o'}]);IW('z',5.97,21.55,28.27,[{a:23.5,b:25.53,s:0,h:2.6,k:'o'},{a:26.82,b:28.2,s:0,h:2.6,k:'o'}]);
wall('z',.9,21.55,29.5,F1-.012,4.5,t2,[{a:22.9,b:24.9,s:.5,h:2.6,k:'w'}],'wall','L1',0);wall('z',.87,21.55,29.5,4.5,M9,.15,[{a:22.9,b:24.9,s:.27,h:2.6,k:'w'}],'wall','L2',1);
wall('x',29.6,.8,6.07,F1-.012,4.5,t2,[{a:2.25,b:4.28,s:.5,h:2.6,k:'w'}],'wall','L1',0);wall('x',29.6,.8,6.07,4.5,M9,t2,[{a:2.25,b:4.28,s:.27,h:2.6,k:'w'}],'wall','L2',1);
EW('z',5.97,28.47,29.5);wall('z',5.97,29.7,30.1,0,F2,t2,[],'wall','L1');
wall('z',5.97,28.47,29.5,F2,M9,.15,[],'wall','L2',1);
B(1.1,0,29.7,5.5,YD+.4,30.05,'stone','L1',{solid:true,den:5});B(1.14,YD+.36,29.72,5.46,YD+.405,30.01,'soil','L1',{den:4});
// entrance veranda with steps on two sides, planter under the dining room window
B(8.12,0,26.42,10.45,F1+.25,26.85,'stone','L1',{solid:true,den:6});B(8.16,F1+.2,26.46,10.41,F1+.255,26.81,'soil','L1',{den:4});
B(8.12,0,26.85,10.05,F1,28.47,'terrace','L1',{floor:true});B(6.07,0,28.47,10.05,F1,29.5,'terrace','L1',{floor:true});
for(let i=1;i<3;i++){B(6.07,0,29.5+.3*(i-1),10.05+.3*i,F1-.175*i,29.5+.3*i,'terrace','L1',{floor:true});B(10.05+.3*(i-1),0,26.85,10.05+.3*i,F1-.175*i,29.5+.3*(i-1),'terrace','L1',{floor:true})}
// back veranda, side porch
for(let i=0;i<3;i++)B(2.4-.3*i,0,7.4-.3*i,5.57,F1-.175*i,9.42,'terrace','L1',{floor:true});
B(9.74,0,14.85,10.05,F1,16.85,'terrace','L1',{floor:true});for(let i=1;i<3;i++){B(10.05+.29*(i-1),0,14.85,10.05+.29*i,F1-.175*i,16.85+.29*i,'terrace','L1',{floor:true});B(9.74,0,16.85+.29*(i-1),10.05+.29*(i-1),F1-.175*i,16.85+.29*i,'terrace','L1',{floor:true})}

/* ---------- stairs: 21 risers, as drawn (8 + landing + 2 + landing + 8) ---------- */
function rail(a,b,grp,mat='walnutH'){const w=.022,h=.045,ax=Math.abs(b.x-a.x)>Math.abs(b.z-a.z),o=ax?new THREE.Vector3(0,0,w):new THREE.Vector3(w,0,0),u=new THREE.Vector3(0,h,0);const f=(p,s,t)=>p.clone().addScaledVector(o,s).addScaledVector(u,t);
 for(const s of[-1,1]){const q=[f(a,s,0),f(b,s,0),f(b,s,1),f(a,s,1)];Q(...q,mat,grp,{den:4,two:1});Q(...[...q].reverse(),mat,grp,{den:4,two:1})}
 const q=[f(a,-1,1),f(b,-1,1),f(b,1,1),f(a,1,1)];Q(...q,mat,grp,{den:4,two:1});Q(...[...q].reverse(),mat,grp,{den:4,two:1})}
const bar=(x,z,y,grp,h=.92)=>B(x-.007,y,z-.007,x+.007,y+h,z+.007,'dark',grp,{den:1});
const tread=(x0,z0,x1,z1,y,r,grp,m='walnutH')=>{B(x0,y-.04,z0,x1,y,z1,m,grp,{floor:true,den:10});B(x0+.012,y-.2-r*.4,z0+.012,x1-.012,y-.04,z1-.012,'paint',grp,{den:6})};
function stairs(ya,yb,grp){const r=(yb-ya)/21,y=i=>ya+r*i,X0=grp==='L1'?1:.95,a=.285,XE=4.38,XT=2.1,Z0=17.05,Z1=18.1,Z2=18.8,Z3=19.82;
 for(let i=1;i<=8;i++)tread(XE-a*i,Z2,XE-a*(i-1)+.02,Z3,y(i),r,grp);tread(X0,18.75,XT+.02,Z3,y(9),r,grp);
 tread(X0,18.46,2,18.77,y(10),r,grp);tread(X0,18.18,2,18.48,y(11),r,grp);tread(X0,Z0,2.08,18.2,y(12),r,grp);
 for(let i=1;i<=8;i++)tread(2.08+a*(i-1)-.02,Z0,2.08+a*i,Z1,y(12+i),r,grp);
 for(let i=1;i<=8;i++){for(const k of[.07,.21]){bar(XE-a*(i-1)-k,Z2+.03,y(i),grp);bar(2.08+a*(i-1)+k,Z1-.03,y(12+i),grp)}S(XE-a*i,y(i),Z2-.02,XE-a*(i-1),y(i)+1,Z2+.05);S(2.08+a*(i-1),y(12+i),Z1-.035,2.08+a*i,y(12+i)+1,Z1+.02)}
 for(const[z,i]of[[18.7,10],[18.55,10],[18.4,11],[18.25,11]])bar(1.97,z,y(i),grp);S(1.95,y(9.5),18.18,2.02,y(12)+1,18.78);
 rail(V(XE,y(.6)+.92,Z2+.03),V(XT,y(8.6)+.92,Z2+.03),grp);rail(V(1.97,y(9.6)+.92,Z2),V(1.97,y(11.8)+.92,Z1),grp);rail(V(2.08,y(12.6)+.92,Z1-.03),V(4.36,y(20.6)+.92,Z1-.03),grp)}
stairs(F1,F2,'L1');stairs(F2,F3,'L2');
const guard=(x0,z0,x1,z1,y,grp)=>{const L=Math.hypot(x1-x0,z1-z0),n=Math.round(L/.12);for(let i=0;i<=n;i++)bar(x0+(x1-x0)*i/n,z0+(z1-z0)*i/n,y,grp);rail(V(x0,y+.92,z0),V(x1,y+.92,z1),grp);S(Math.min(x0,x1)-.03,y,Math.min(z0,z1)-.03,Math.max(x0,x1)+.03,y+1,Math.max(z0,z1)+.03)};
guard(4.4,18.1,4.4,18.8,F2,'L2');guard(4.4,18.1,4.4,19.82,F3,'roof');
// small toilet under the upper flight: its wall and ceiling follow the steps
{const r=(F2-F1)/21,w=(a,b,h)=>{B(a,F1,17.92,b,F1+h,18.06,'paint','L1',{solid:true});plan(0,a,17.92,b,18.06)};w(1,2.08,r*12-.24);for(let i=1;i<=8;i++)w(2.08+.285*(i-1),2.08+.285*i,r*(12+i)-.24);
 wall('z',3.47,17.05,17.92,F1,F1+r*17-.24,.12,[{a:17.1,b:17.87,s:0,h:2.05,k:'d',side:-1}],'paint','L1');lights.push({p:[2.8,F1+1.95,17.5],n:null,i:.9,c:0});B(2.7,F1+1.78,17.055,2.9,F1+1.9,17.1,'lamp','L1',gl0)}

// wall lamps up the stairs
for(const f of[F1,F2])for(const[x,y]of[[1.7,2.95],[3.5,2.35]]){B(x-.09,f+y,19.76,x+.09,f+y+.16,19.82,'lamp',f===F1?'L1':'L2',gl0);lights.push({p:[x,f+y+.08,19.66],n:null,i:1.5,c:0})}
for(const f of[F1,F2])lights.push({p:[1.5,f+3.3,17.5],n:null,i:1,c:0});
/* ---------- slabs ---------- */
function slab(x0,z0,x1,z1,yb,yt,top,grp,under='ceil',walk=true,e='paint'){Q(V(x0,yb,z0),V(x1,yb,z0),V(x1,yb,z1),V(x0,yb,z1),under,grp);
 Q(V(x0,yt,z1),V(x1,yt,z1),V(x1,yt,z0),V(x0,yt,z0),top,grp);
 Q(V(x0,yb,z1),V(x1,yb,z1),V(x1,yt,z1),V(x0,yt,z1),e,grp,{den:4});Q(V(x1,yb,z0),V(x0,yb,z0),V(x0,yt,z0),V(x1,yt,z0),e,grp,{den:4});
 Q(V(x1,yb,z1),V(x1,yb,z0),V(x1,yt,z0),V(x1,yt,z1),e,grp,{den:4});Q(V(x0,yb,z0),V(x0,yb,z1),V(x0,yt,z1),V(x0,yt,z0),e,grp,{den:4});
 if(walk)floors.push({x0,x1,z0,z1,y:yt})}
{const wood='oakfloor',mf='marblefloor',tr='terrace',s=(a,b,c,d,m)=>slab(a,b,c,d,C1,F2,m,'L2','ceil',true,'wall');
 s(.8,7.72,5.65,11.67,wood);s(5.65,7.72,10.62,10.05,tr);s(5.65,10.05,9.92,13.83,wood);s(9.92,10.05,10.62,11.27,wood);s(9.92,11.27,11.53,13.83,tr);s(10.62,13.83,11.53,14.92,tr);
 s(.8,11.67,4.23,13.3,mf);s(.8,13.3,4.23,17,wood);s(4.23,11.67,5.65,17,mf);s(5.65,13.83,10.62,15.35,mf);s(5.65,15.35,5.95,17,mf);s(5.95,15.35,9.7,17.9,mf);s(4.38,17,5.95,20,mf);s(5.95,17.9,10.62,27.12,wood);s(1.3,20,5.95,21.35,mf);
 s(6.05,27.12,11.2,28.5,tr);s(10.62,24.6,11.2,27.12,tr);
 const q=(a,b,c,d)=>slab(a,b,c,d,C2,F3,'rooftile','roof','ceil',true,'wall');q(.8,7.72,10.62,11.27);q(.8,11.27,10.62,15.35);q(10.62,11.2,11.53,15.45);q(.8,15.35,9.7,17);q(4.38,17,9.7,17.9);q(4.38,17.9,10.62,20);q(1.3,20,10.62,21.45);q(.8,21.45,10.62,27.12);q(.8,27.12,6.05,29.7);q(6.05,27.12,10.75,28.4)}

// the stair well has no slab: carry its outer walls through both floor thicknesses
for(const[y0,y1]of[[F2-.008,F2],[C2,F3]]){B(.8,y0,19.845,4.38,y1,19.995,'wall','L2');B(.8,y0,17.025,.95,y1,19.845,'wall','L2');B(.8,y0,16.875,4.38,y1,17.025,'wall','L2')}
/* ---------- first floor ---------- */
const E2=(d,c,a,b,ops=[],lv)=>wall(d,c,a,b,F2,C2,.15,ops,'wall','L2',lv),I2=(d,c,a,b,ops=[])=>wall(d,c,a,b,F2,C2,.15,ops,'paint','L2');
E2('x',7.82,.8,5.725,[{a:2.1,b:4.13,s:.5,h:2.6,k:'w'}]);E2('z',.875,7.895,16.875,[{a:9.87,b:11.42,s:.5,h:2.6,k:'w'},{a:12.2,b:12.8,s:1.4,h:2.4,k:'w',n:1},{a:15.03,b:16.6,s:.5,h:2.6,k:'w'}]);
E2('z',5.65,7.895,15.275,[{a:8.08,b:9.35,s:0,h:2.4,k:'d',side:-1,leaf:2},{a:12.7,b:13.58,s:0,h:2.2,k:'d',side:1,hinge:1}]);
E2('z',10.55,7.72,11.195);B(10.4,F2,7.72,10.62,C2,7.94,FR,'L2',{solid:true});E2('x',10.05,5.725,10.475,[{a:7.1,b:9.1,s:.5,h:2.6,k:'w'}]);
E2('x',11.27,9.845,11.535);E2('z',9.92,11.345,13.755,[{a:11.98,b:13.55,s:0,h:2.4,k:'s',open:1}]);
E2('z',11.46,11.345,15.45,[{a:12.3,b:14.5,s:.95,h:2.75,k:'o'}]);
I2('x',13.83,5.725,10.625,[{a:6.67,b:7.9,s:0,h:2.4,k:'o'}]);I2('z',8.3,13.905,15.275,[{a:13.97,b:14.83,s:0,h:2.2,k:'d',side:1}]);E2('z',10.55,13.905,15.275,[{a:14.95,b:15.2,s:1.5,h:2.4,k:'w',n:1}]);E2('x',15.35,5.575,10.625);
I2('x',11.67,.95,4.23);I2('z',2.92,11.745,13.225,[{a:11.9,b:12.78,s:0,h:2.2,k:'d',side:-1}]);I2('x',13.3,.95,4.305,[{a:3.19,b:4.07,s:0,h:2.2,k:'d',side:1,hinge:1}]);I2('z',4.23,12.9,13.225);I2('z',4.23,13.375,16.875);I2('x',16.95,.8,4.305);
E2('z',5.95,15.425,20,[{a:18.02,b:18.03,s:0,h:.01,k:'o'}]);E2('z',9.63,15.425,17.825,[{a:16.4,b:16.9,s:1.5,h:2.4,k:'w',n:1}]);E2('x',17.9,6.025,10.625,[{a:6.24,b:7.13,s:0,h:2.2,k:'d',side:-1}]);
E2('z',10.55,17.975,27.125,[{a:20.55,b:22.12,s:.5,h:2.6,k:'w'}]);I2('z',7.49,19.02,20);I2('x',19.93,7.565,10.475);I2('x',22.57,6.025,7.7);
E2('z',.875,17.025,19.845);E2('x',19.92,.8,5.875,[{a:4.5,b:5.8,s:0,h:2.3,k:'d',side:-1,leaf:2}]);E2('z',1.38,19.995,21.375,[{a:20.4,b:21,s:1.2,h:2.4,k:'w',n:1}]);
wall('x',21.45,.8,6.07,F2,C2,.15,[],'wall','L2');wall('z',5.95,21.525,27.05,F2,C2,.15,[],'wall','L2');wall('z',5.95,27.05,28.47,F2,M9,.15,[],'wall','L2',1);
E2('x',27.05,6.025,10.625,[{a:8.2,b:10.23,s:0,h:2.6,k:'s',open:1}]);

/* ---------- street side of the house, as on the picture ---------- */
// left block: louvres, marble upright, white panel over the window, marble line under the coping
B(.98,4.77,29.7,1.78,7.87,29.72,'fin',fc,{den:4});for(let i=0;i<13;i++)B(.98,4.82+i*.238,29.72,1.78,4.93+i*.238,29.82,'fin',fc,{den:4});
B(.8,4.77,29.7,.96,7.87,29.79,FR,fc);B(1.8,4.77,29.7,2.22,7.87,29.79,FR,fc);B(4.31,4.55,29.7,5.87,8.52,29.8,'wall',fc);B(.8,7.87,29.7,4.31,8.52,29.8,'wall',fc);B(.78,8.52,29.7,5.87,8.66,29.78,FR,fc);B(.78,8.66,29.68,5.87,M9+.06,29.82,'wall',fc);
B(.78,4.42,29.7,5.87,4.55,29.88,'wall',fc);B(.78,3.9,29.7,5.87,4.42,29.8,FR,fc);B(5.87,4.0,29.7,6.52,8.86,30.12,FR,fc);B(6.045,4.0,28.55,6.52,8.86,29.7,FR,fc,{no:'w'});
for(const[a,b,c,d]of[[2.2,2.25,4.77,7.1],[4.28,4.33,4.77,7.1]])B(a,c,29.7,b,d,29.8,'dark',fc,{den:4});
// right block: stacked stone round the framed balcony
B(6.52,3.86,28.4,6.98,8.3,28.56,'clad',fc);B(6.045,3.86,27.13,6.52,4.1,28.56,'clad',fc);B(6.52,3.86,28.4,11.0,4.12,28.56,'clad',fc);B(6.98,7.78,28.4,10.75,8.3,28.56,'clad',fc);B(10.625,7.78,24.6,10.75,8.3,28.4,'clad',fc);
B(6.045,F2,27.125,8.18,C2,27.14,'wall',fc);
B(6.52,8.3,28.35,10.75,8.72,28.56,'wall','roof',{solid:true});B(10.75,7.78,28.2,11.08,8.86,28.56,FR,fc);
B(6.98,4.12,28.4,11.3,4.62,29.0,'wall',fc);B(6.98,7.4,28.3,11.3,7.78,29.0,'wall',fc);B(6.98,4.62,28.4,7.26,7.4,29.0,'wall',fc);B(10.75,4.12,24.4,11.3,4.62,28.4,'wall',fc);B(10.625,7.4,24.4,11.3,7.78,28.3,'wall',fc);B(10.625,F2,24.4,11.3,7.4,24.62,'wall',fc,{solid:true});
B(11.12,4.62,28.8,11.24,7.4,28.92,'dark',fc,{solid:true,den:4});S(6.1,F2,28.5,11.3,F2+1.3,29);S(11.05,F2,24.6,11.3,F2+1.3,29);plan(1,6.98,28.8,11.24,28.92);plan(1,11.12,24.6,11.24,28.8);plan(1,10.625,24.4,11.1,24.62);
B(7.27,4.66,28.86,11.12,5.5,28.872,'glass',fc,gl0);B(11.17,4.66,24.65,11.182,5.5,28.8,'glass',fc,gl0);B(7.26,5.5,28.835,11.14,5.54,28.895,'dark',fc);B(11.145,5.5,24.62,11.205,5.54,28.8,'dark',fc);
for(const x of[7.9,9.2,10.4])spot(x,7.395,28.0,fc,2.6);slab(6.05,27.12,10.7,28.4,7.4,7.42,'ceil',fc,'ceil',false);
// side balcony: glass above its parapet; back balcony: glass between the posts
B(11.455,5.25,12.3,11.467,5.55,14.5,'glass',fc,gl0);B(11.43,5.55,12.3,11.49,5.59,14.5,'dark',fc);S(11.38,F2,12.3,11.54,F2+1.4,14.5);
B(10.625,F2,14.84,11.385,F2+.95,14.92,'wall',fc,{solid:true});plan(1,10.625,14.84,11.385,14.92);
B(5.73,F2+.05,7.78,10.4,F2+1,7.792,'glass',fc,gl0);B(5.73,F2+1,7.755,10.4,F2+1.04,7.815,'dark',fc);S(5.72,F2,7.74,10.47,F2+1.2,7.83);plan(1,5.725,7.76,10.4,7.81);
// marble bands and coping round the other sides
for(const[a,b,c,d]of[[.76,7.72,.8,17],[.76,21.35,.8,29.7],[10.62,7.72,10.66,11.2],[10.62,17.9,10.66,24.4]])B(a,3.98,b,c,4.34,d,FR,fc,{den:5});B(.76,3.98,7.68,10.66,4.34,7.72,FR,fc,{den:5});B(.8,3.98,29.7,.8001,4,29.7001,FR,fc);

/* ---------- roof ---------- */
const par=(x0,z0,x1,z1,y=8.66)=>{B(x0,F3-.2,z0,x1,y,z1,'wall','roof',{solid:true});S(x0,F3,z0,x1,F3+1.2,z1);B(x0-.03,y,z0-.03,x1+.03,y+.06,z1+.03,FR,'roof',{den:4});plan(2,x0,z0,x1,z1)};
par(.8,7.72,10.62,7.87);par(.8,7.87,.95,17);par(10.47,7.87,10.62,11.2);par(10.62,11.2,11.53,11.35);par(11.38,11.35,11.53,15.45);par(9.7,15.3,11.38,15.45);par(9.55,15.45,9.7,17.9);par(9.7,17.75,10.62,17.9);par(10.47,17.9,10.62,28.35);
par(1.3,20,1.45,21.45);par(.8,21.45,1.45,21.6);S(.8,F3,21.6,.95,F3+1.3,29.7);S(.8,F3,29.5,6.05,F3+1.3,29.7);S(5.87,F3,28.4,6.5,F3+1.3,29.7);S(6.05,F3,28.3,10.75,F3+1.3,28.56);plan(2,.8,21.6,.95,29.5);plan(2,.8,29.5,6.05,29.7);plan(2,5.9,28.4,6.05,29.5);plan(2,6.05,28.35,10.75,28.56);
B(.77,M9,21.57,.98,M9+.06,29.5,FR,'roof',{den:4});
// stairhead in stacked stone, white store beside it, wide marble slab above
wall('x',16.95,.8,6.05,F3,TOP,.15,[],'clad','roof',2);wall('z',.875,17.025,19.845,F3,TOP,.15,[{a:18,b:19,s:1.2,h:2.3,k:'w',n:1}],'clad','roof',2);wall('z',5.975,17.025,19.845,F3,TOP,.15,[],'paint','roof',2);
wall('x',19.92,.8,6.05,F3,TOP,.15,[{a:4.86,b:5.86,s:0,h:2.2,k:'d',side:1,hinge:1,mat:'teak'}],'clad','roof',2);
B(6.05,F3,16.88,7.3,TOP,20.1,'wall','roof',{solid:true});plan(2,6.05,16.88,7.3,20.1);
B(.27,TOP,16.5,7.45,TOP+.6,21.2,FR,'roof',{den:7});B(.95,TOP-.012,17.03,5.9,TOP,19.84,'ceil','roof',{den:7});B(.22,TOP+.6,16.45,7.5,TOP+.65,21.25,'wall','roof',{den:4});
for(const x of[1.8,3.4,5.2,6.8])spot(x,TOP,20.7,'roof',5);for(const x of[2.5,5.1])spot(x,TOP-.02,18.4,'roof',2.5);
for(const[x,z]of[[3.5,24],[8.5,24],[3,12],[8,12]])lights.push({p:[x,F3+2.2,z],n:null,i:1.6,c:0});

// lamps on the walls and along the passages
for(const[x,z,nx]of[[10.66,10.2,1],[10.66,20.5,1],[10.66,25.9,1],[9.77,17.5,1],[.77,11.2,-1],[.77,26,-1]]){B(x-.04,2.55,z-.05,x+.06,2.8,z+.05,'dark',fc,{den:3});lights.push({p:[x+nx*.12,2.86,z],n:[.12*nx,1,0],i:3,c:.7},{p:[x+nx*.12,2.49,z],n:[.12*nx,-1,0],i:3,c:.7})}
for(const[x,z]of[[3.6,8.3],[5,8.3]])spot(x,C1,z,'L2',2);for(const[x,z]of[[9.1,27.7],[7,29],[7.6,28.0]])if(z<28.4)spot(x,C1,z,'L2',3.2);for(const[x,z]of[[4.8,1.2],[4.8,2.8]])spot(x,3.2,z,'L1',2);
for(const[x,z]of[[2,7],[7.5,3.95],[9.5,31.9],[11.9,34]])lights.push({p:[x,2.7,z],n:[0,-1,0],i:3,c:.2});
for(let z=9;z<30;z+=4.2){B(12.1,YD,z-.05,12.17,YD+.1,z+.05,'dark',site,{den:2});lights.push({p:[12.0,YD+.18,z],n:[.35,.93,0],i:5,c:.5})}

/* ---------- ceilings: cove light and downlights ---------- */
function cove(x0,z0,x1,z1,C,grp,w=.5){const y=C-.24,o={den:7};B(x0,y,z0,x1,C,z0+w,'ceil',grp,o);B(x0,y,z1-w,x1,C,z1,'ceil',grp,o);B(x0,y,z0+w,x0+w,C,z1-w,'ceil',grp,o);B(x1-w,y,z0+w,x1,C,z1-w,'ceil',grp,o);
 const a=.012,g={cast:false,nolm:1},yl=C-.09;B(x0+w,yl,z0+w,x1-w,yl+.02,z0+w+a,'led',grp,g);B(x0+w,yl,z1-w-a,x1-w,yl+.02,z1-w,'led',grp,g);B(x0+w,yl,z0+w,x0+w+a,yl+.02,z1-w,'led',grp,g);B(x1-w-a,yl,z0+w,x1-w,yl+.02,z1-w,'led',grp,g);
 const L=(p,n)=>lights.push({p,n,i:.42,c:0});for(let x=x0+w+.3;x<x1-w;x+=.6){L([x,yl,z0+w+.06],[0,.75,.65]);L([x,yl,z1-w-.06],[0,.75,-.65])}for(let z=z0+w+.3;z<z1-w;z+=.6){L([x0+w+.06,yl,z],[.65,.75,0]);L([x1-w-.06,yl,z],[-.65,.75,0])}
 const h=w/2;for(let x=x0+.9;x<x1-.5;x+=1.5){spot(x,y,z0+h,grp);spot(x,y,z1-h,grp)}for(let z=z0+1.7;z<z1-1.2;z+=1.5){spot(x0+h,y,z,grp);spot(x1-h,y,z,grp)}}
const grid=(r,C,grp,i=1.5,sp=1.7)=>{const w=r[2]-r[0],d=r[3]-r[1],nx=Math.max(1,Math.round(w/sp)),nz=Math.max(1,Math.round(d/sp));for(let a=0;a<nx;a++)for(let b=0;b<nz;b++)spot(r[0]+w*(a+.5)/nx,C,r[1]+d*(b+.5)/nz,grp,i)};
const COVE={'salon-femmes':1,suite:1,'suite-etage':1,'salon-etage':1};
for(const r of ROOMS){if(r.out||r.l>1||/^(wc-escalier|wc-cour|piece-rue|palier|suite-etage|hall-escalier)$/.test(r.id))continue;const C=r.y===F0?3.2:r.l?C2:C1,g=r.l?'roof':r.y===F0?'L1':'L2';
 if(r.id==='salon-hommes'){cove(1,21.55,5.87,29.5,C2,'roof',.6);for(const x of[2.4,4.4])for(const z of[23.2,25.5,27.8])lights.push({p:[x,C2-.3,z],n:[0,-1,0],i:6.5,c:.35});continue}
 COVE[r.id]?cove(...r.r,C,g,.45):grid(r.r,C,g,/cuisine|dressing/.test(r.id)?3.2:1.6)}
cove(6.03,22.65,10.47,26.97,C2,'roof',.42);grid([6.03,20,10.47,22.5],C2,'roof');grid([4.36,11.7,5.57,19.8],C2,'roof');grid([4.4,16.3,5.8,19.8],C1,'L2',2);grid([6.05,18,7.45,19.9],C2,'roof');

/* ---------- furniture ---------- */
const ni=g=>g.index?g.toNonIndexed():g;
const box=(w,h,d,x,y,z,r=.04,seg=2)=>{const g=new RoundedBoxGeometry(w,h,d,seg,Math.min(r,w/2.01,h/2.01,d/2.01));g.translate(x,y+h/2,z);return g};
const puff=(w,h,d,x,y,z,amt=.05)=>{const g=new RoundedBoxGeometry(w,h,d,3,Math.min(h/2.02,.07));const p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)/(w/2),v=p.getZ(i)/(d/2);p.setY(i,p.getY(i)+(p.getY(i)>0?1:0)*amt*(1-u*u)*(1-v*v))}g.computeVertexNormals();g.translate(x,y+h/2,z);return g};
const pillow=(w,h,t)=>{const n=12,a=[],idx=[];for(const sd of[1,-1])for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n*2-1,v=j/n*2-1,k=Math.pow((1-u**4)*(1-v**4),.55),pin=1-.06*(1-Math.abs(u*v));a.push(u*w/2*pin,v*h/2*pin,sd*k*t/2)}
 const N=(n+1)*(n+1);for(let s2=0;s2<2;s2++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){const q=s2*N+j*(n+1)+i,b=q+1,c=q+n+1,d=c+1;s2?idx.push(q,c,b,b,c,d):idx.push(q,b,c,b,d,c)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(a.length/3*2),2));g.setIndex(idx);g.computeVertexNormals();return g};
const wuv=g=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);for(let i=0;i<p.count;i+=3){const a=Math.abs(n.getX(i)+n.getX(i+1)+n.getX(i+2)),b=Math.abs(n.getY(i)+n.getY(i+1)+n.getY(i+2)),c=Math.abs(n.getZ(i)+n.getZ(i+1)+n.getZ(i+2));
 for(let k=i;k<i+3;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k);if(a>b&&a>c)uv[k*2]=z,uv[k*2+1]=y;else if(b>c)uv[k*2]=x,uv[k*2+1]=z;else uv[k*2]=x,uv[k*2+1]=y}}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g};
// put a set of {mat: [geometries]} at x,y,z turned by quarter turns r (front faces +z when r = 0, then east, north, west)
function put(parts,x,y,z,r,grp,solid){const m=new THREE.Matrix4().makeRotationY(r*Math.PI/2).setPosition(x,y,z);let top=.5;for(const k in parts)M(wuv(mergeGeometries(parts[k].map(ni))),k,grp,{m,at:[x+Math.sin(r*Math.PI/2)*.3,y+.6,z+Math.cos(r*Math.PI/2)*.3],furn:1});
 if(solid){const[w,d,h=.8]=solid,odd=r&1;const a=(odd?d:w)/2,b=(odd?w:d)/2;S(x-a,y,z-b,x+a,y+h,z+b)}}
function sofa(L,n,x,y,z,r,grp,mat='linen',cush='linenD'){const D=.92,g={},add=(m,o)=>(g[m]||=[]).push(o);add(mat,box(L,.24,D-.06,0,.13,0,.03));
 const a=.16;for(const q of[-1,1])add(mat,box(a,.46,D,q*(L/2-a/2),.13,0,.05));add(mat,box(L-2*a,.5,.18,0,.28,-D/2+.11,.06));
 const w=(L-2*a)/n;for(let i=0;i<n;i++){const cx=-L/2+a+w*(i+.5);add(mat,puff(w-.012,.17,D-.24,cx,.355,.1,.035));const b=puff(w-.02,.16,.42,0,0,0,.05);b.rotateX(Math.PI/2-.2);b.translate(cx,.72,-D/2+.3);add(mat,b)}
 for(const q of[-1,1]){const p=pillow(.46,.46,.17);p.rotateX(-.3);p.rotateY(q*-.35);p.translate(q*(L/2-a-.27),.75,-.02);add(cush,p)}
 for(const q of[-1,1])for(const k of[-1,1])add('dark',box(.04,.13,.04,q*(L/2-.1),0,k*(D/2-.1),.005,1));put(g,x,y,z,r,grp,[L,D])}
function bed(w,len,x,y,z,r,grp,tone='linenD',head=1.05){const g={},add=(m,o)=>(g[m]||=[]).push(o);add('oakfurn',box(w+.06,.2,len+.04,0,.1,0,.02));add('linenW',box(w,.24,len,0,.3,0,.07,4));add('linenG',box(w+.12,head,.09,0,.05,-len/2-.05,.04));
 const d=puff(w+.12,.13,len*.66,0,.46,len*.18,.05);{const p=d.attributes.position;for(let i=0;i<p.count;i++){const X=p.getX(i),Z=p.getZ(i);p.setY(i,p.getY(i)+(.012*Math.sin(X*9+Z*4)+.008*Math.sin(Z*17-X*5)))}d.computeVertexNormals()}add('linenW',d);
 add(tone,puff(w+.14,.05,len*.2,0,.575,len*.33,.03));const n=w>1.3?2:1;for(let i=0;i<n;i++){const p=pillow(w/n-.12,.46,.19);p.rotateX(-Math.PI/2+.42);p.translate(n>1?(i-.5)*w/2:0,.66,-len/2+.27);add('linenW',p);if(n>1){const q=pillow(.42,.42,.16);q.rotateX(-.55);q.translate((i-.5)*w/2,.75,-len/2+.5);add(tone,q)}}
 put(g,x,y,z,r,grp,[w,len,.6])}
const rug=(x,y,z,w,d,grp,mat='rug')=>B(x-w/2,y,z-d/2,x+w/2,y+.012,z+d/2,mat,grp,{den:9,no:'b'});
function majlis(L,x,y,z,r,grp){const g={},add=(m,o)=>(g[m]||=[]).push(o),n=Math.round(L/.8),w=L/n;for(let i=0;i<n;i++){const c=-L/2+w*(i+.5);add('kilim',puff(w-.01,.2,.78,c,0,.06,.02));const p=puff(w-.03,.17,.42,0,0,0,.04);p.rotateX(Math.PI/2-.16);p.translate(c,.38,-.3);add('kilim',p)}put(g,x,y,z,r,grp,[L,.85,.6])}
function chairs(cx,y,cz,R,n,grp){for(let i=0;i<n;i++){const a=i/n*6.283,g={oakfurn:[],linen:[]};g.linen.push(puff(.46,.06,.44,0,.43,0,.015));const b=box(.44,.34,.035,0,.58,-.21,.015);b.rotateX(-.08);g.oakfurn.push(b);for(const p of[-1,1]){g.oakfurn.push(box(.035,.9,.035,p*.2,0,-.2,.008,1),box(.035,.43,.035,p*.2,0,.18,.008,1),box(.03,.05,.36,p*.2,.38,0,.008,1))}
 const m=new THREE.Matrix4().makeRotationY(a+Math.PI).setPosition(cx+Math.sin(a)*R,y,cz+Math.cos(a)*R);for(const k in g)M(wuv(mergeGeometries(g[k].map(ni))),k,grp,{m,at:[cx+Math.sin(a)*R,y+.6,cz+Math.cos(a)*R],furn:1})}S(cx-R,y,cz-R,cx+R,y+.75,cz+R)}
const counter=(x0,z0,x1,z1,y,front,grp,h=.88)=>{const o={den:7};B(x0,y+.08,z0,x1,y+h-.04,z1,'oakfurn',grp,{...o,solid:true});B(x0-.01,y+h-.04,z0-.01,x1+.01,y+h,z1+.01,'marbleW',grp,o);const horiz=x1-x0>z1-z0,L=horiz?x1-x0:z1-z0,n=Math.max(1,Math.round(L/.6));for(let i=1;i<n;i++){const t=i/n;if(horiz){const z=front>0?z1:z0;B(x0+L*t-.003,y+.09,z-.003,x0+L*t+.003,y+h-.05,z+.003,'dark',grp,{den:1})}else{const x=front>0?x1:x0;B(x-.003,y+.09,z0+L*t-.003,x+.003,y+h-.05,z0+L*t+.003,'dark',grp,{den:1})}}};
const cabinet=(x0,z0,x1,z1,y,h,grp,mat='oakfurn')=>{B(x0,y,z0,x1,y+h,z1,mat,grp,{solid:true});const horiz=x1-x0>z1-z0,L=horiz?x1-x0:z1-z0,n=Math.round(L/.55);for(let i=1;i<n;i++){const t=i/n;for(const s2 of[0,1])if(horiz)B(x0+L*t-.004,y+.04,(s2?z1:z0)-.002,x0+L*t+.004,y+h-.04,(s2?z1:z0)+.002,'dark',grp,{den:1});else B((s2?x1:x0)-.002,y+.04,z0+L*t-.004,(s2?x1:x0)+.002,y+h-.04,z0+L*t+.004,'dark',grp,{den:1})}};
function wc(x,y,z,r,grp){const g={ceramic:[box(.37,.36,.5,0,.05,.06,.12,5),box(.38,.05,.5,0,.41,.06,.024,4),box(.4,.42,.18,0,.42,-.24,.03,3)]};put(g,x,y,z,r,grp,[.4,.65,.8])}
function basin(x0,z0,x1,z1,y,side,grp){// vanity against a wall; side n|s|e|w = the wall behind it
 counter(x0,z0,x1,z1,y,side==='n'||side==='w'?1:-1,grp,.84);const cx=(x0+x1)/2,cz=(z0+z1)/2;M(wuv(box(.46,.13,.34,cx,y+.84,cz,.06,4)),'ceramic',grp,{at:[cx,y+1.1,cz],furn:1});
 const w=Math.min(1.1,Math.max(x1-x0,z1-z0)-.1)/2;if(side==='n')B(cx-w,y+1.1,z0-.0,cx+w,y+2,z0+.02,'mirror',grp);if(side==='s')B(cx-w,y+1.1,z1-.02,cx+w,y+2,z1,'mirror',grp);if(side==='w')B(x0,y+1.1,cz-w,x0+.02,y+2,cz+w,'mirror',grp);if(side==='e')B(x1-.02,y+1.1,cz-w,x1,y+2,cz+w,'mirror',grp);
 B(cx-.012,y+.84,side==='n'?z0+.05:side==='s'?z1-.08:cz-.012,cx+.012,y+1.1,side==='n'?z0+.075:side==='s'?z1-.055:cz+.012,'brass',grp,{den:2})}
const shower=(x0,z0,x1,z1,y,grp,ax,c)=>{B(x0,y,z0,x1,y+.02,z1,'stone',grp);if(ax==='x')B(x0,y+.02,c-.005,x1,y+2.1,c+.005,'glass',grp,{cast:false,nolm:1});else B(c-.005,y+.02,z0,c+.005,y+2.1,z1,'glass',grp,{cast:false,nolm:1})};
function curtain(ax,c,a,b,y0,y1,grp){const H=y1-y0;for(const[m,w]of[[a+.02,.42],[b-.02,.42]]){const g=new THREE.PlaneGeometry(w,H,56,6),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),t=.5-p.getY(i)/H;p.setZ(i,Math.sin(x*48+Math.sin(x*13)*.8)*(.026+.012*t))}g.computeVertexNormals();if(ax==='z')g.rotateY(Math.PI/2);g.translate(ax==='x'?m:c,(y0+y1)/2,ax==='x'?c:m);M(wuv(g),'drape',grp,{at:[ax==='x'?m:c,(y0+y1)/2,ax==='x'?c:m],furn:1,thin:1})}
 if(ax==='x')B(a-.3,y1,c-.012,b+.3,y1+.024,c+.012,'dark',grp,{den:2});else B(c-.012,y1,a-.3,c+.012,y1+.024,b+.3,'dark',grp,{den:2})}
const pic=(ax,c,m,y,w,h,dir,grp,mat)=>{if(ax==='x'){B(m-w/2-.025,y-.025,c,m+w/2+.025,y+h+.025,c+dir*.03,'dark',grp,{den:5});B(m-w/2,y,c+dir*.03,m+w/2,y+h,c+dir*.033,mat,grp)}else{B(c,y-.025,m-w/2-.025,c+dir*.03,y+h+.025,m+w/2+.025,'dark',grp,{den:5});B(c+dir*.03,y,m-w/2,c+dir*.033,y+h,m+w/2,mat,grp)}};
const plant=(n,x,y,z,s,grp,ry=0)=>P(n,x,y,z,ry,s,grp,{plant:1});

/* ---------- rooms ---------- */
const chair=(x,y,z,a,grp)=>{const g={oakfurn:[],linen:[]};g.linen.push(puff(.46,.06,.44,0,.43,0,.015));const b=box(.44,.34,.035,0,.58,-.21,.015);b.rotateX(-.08);g.oakfurn.push(b);for(const p of[-1,1])g.oakfurn.push(box(.035,.9,.035,p*.2,0,-.2,.008,1),box(.035,.43,.035,p*.2,0,.18,.008,1),box(.03,.05,.36,p*.2,.38,0,.008,1));
 const m=new THREE.Matrix4().makeRotationY(a).setPosition(x,y,z);for(const k in g)M(wuv(mergeGeometries(g[k].map(ni))),k,grp,{m,at:[x,y+.6,z],furn:1});S(x-.2,y,z-.2,x+.2,y+.8,z+.2)};
const PI=Math.PI,tv=(ax2,c,m,y,dir,grp,w=1.7)=>{// low unit and screen on a wall
 if(ax2==='x'){cabinet(m-w*.75,Math.min(c,c+dir*.42),m+w*.75,Math.max(c,c+dir*.42),y,.45,grp);B(m-w/2,y+.85,c,m+w/2,y+.85+w*.56,c+dir*.05,'screenoff',grp)}else{cabinet(Math.min(c,c+dir*.42),m-w*.75,Math.max(c,c+dir*.42),m+w*.75,y,.45,grp);B(c,y+.85,m-w/2,c+dir*.05,y+.85+w*.56,m+w/2,'screenoff',grp)}};
const tub=(x,y,z,r,grp)=>{const g={ceramic:[]},o=new THREE.SphereGeometry(1,28,14,0,PI*2,PI/2,PI/2),i=o.clone();o.scale(.82,.56,.37);o.translate(0,.58,0);i.scale(.76,.44,.31);i.index.array.reverse();i.computeVertexNormals();i.translate(0,.58,0);const t=new THREE.RingGeometry(.82,1.02,48,1);t.rotateX(-PI/2);t.scale(.82,1,.37);t.translate(0,.581,0);g.ceramic.push(o,i,t);put(g,x,y,z,r,grp,[1.64,.74,.6])};

/* ground floor, seats and beds where the plan shows them */
{const G='L1',a=['linen','linenR'],w=['linenG','linenW'];
 // men's salon
 for(const z of[22.7,24.2,26.9,28.35])sofa(1.46,2,1.5,F1,z,1,G,...a);for(const x of[2.75,4.22]){sofa(1.46,2,x,F1,25.5,2,G,...a);sofa(1.46,2,x,F1,29.0,2,G,...a)}
 for(const z of[23.35,27.25]){rug(3.25,F1,z,2.5,2.3,G);P('coffee',3.25,F1+.012,z,PI/2,1.1,G,{solid:[.68,.36,.45]})}tv('z',5.865,22.55,F1,-1,G,1.05);plant('plantpot',5.45,F1,29.05,1.4,G,1);
 for(const[dx,dz,h,s]of[[0,0,2,2.5],[.7,.5,2.7,2],[-.65,.45,1.6,2],[.45,-.6,1.2,1.8],[-.5,-.5,2.4,1.8]]){const x=3.4+dx,z=25.4+dz;P('pendant',x,C2-h,z,0,s,'roof',{hang:1});B(x-.006,C2-h,z-.006,x+.006,C2,z+.006,'dark','roof',{den:1})}
 pic('x',21.555,2.9,F1+1.3,1.5,1.1,1,G,'art1');
 for(const[c,d]of[[1.13,1]])for(const y of[[F1+.02,C1-.7]])curtain('z',c,22.95,24.85,y[0],y[1],G);curtain('x',29.4,2.3,4.25,F1+.02,C1-.7,G);
 // dining room: eight seats
 {const g={oakfurn:[box(2.9,.05,1.15,0,.71,0,.02),box(.7,.71,.08,-.9,0,0,.02),box(.7,.71,.08,.9,0,0,.02)]};put(g,8.3,F1,24.6,0,G,[2.9,1.15,.76]);for(let i=0;i<4;i++){const x=7.2+i*.735;chair(x,F1,23.82,0,G);chair(x,F1,25.38,PI,G)}rug(8.3,F1,24.6,3.7,2.6,G,'rugplain');P('vase',8.3,F1+.76,24.6,0,.8,G);for(const k of[-.8,0,.8])P('pendant',8.3+k,C1,24.6,0,1.35,'L2',{hang:1});curtain('z',10.31,23.45,25.35,F1+.02,C1-.7,G)}
 P('console',7.65,F1,27.4,PI/2,.8,G);plant('plantpot',6.45,F1,26.75,1.1,G,2);
 // guest room, toilets
 bed(.95,2,8.68,F1,19.12,1,G,'linenG');sofa(1.42,2,9.95,F1,20.75,3,G,...w);sofa(1.42,2,9.45,F1,22.0,2,G,...w);P('side',8.7,F1,20.9,0,.9,G);curtain('z',10.31,19.95,21.4,F1+.02,C1-.7,G);
 wc(1.85,F1,20.65,1,G);basin(2.35,20.95,3.1,21.34,F1,'s',G);wc(1.9,F1,17.48,1,G);
 // kitchen
 counter(6.08,17.8,9.53,18.39,F1,-1,G);counter(6.08,16.36,6.68,17.78,F1,1,G);cabinet(6.08,18.05,8.3,18.395,F1+1.5,.75,G);B(7.4,F1+.88,17.86,8,F1+.885,18.32,'screenoff',G);
 pic('x',16.145,7.1,F1+1.3,1.1,.8,-1,G,'art3');
 // parents' room, dressing, bathroom
 bed(1.75,2.05,2.12,F1,11.08,1,G,'linenR',1.15);P('side',1.25,F1,9.92,0,.85,G);P('side',1.25,F1,12.25,0,.85,G);rug(2.9,F1,11.08,1.6,2.6,G,'rugplain');tv('z',5.565,11,F1,-1,G,1.3);P('armchair',4.75,F1,10.05,-.5,.95,G,{solid:[.33,.33,.8]});plant('plantpot',1.35,F1,12.85,1.1,G,3);
 cabinet(1.02,14.15,3.1,14.69,F1,2.4,G);tub(2.4,F1,15.32,0,G);wc(2.0,F1,16.5,2,G);basin(2.9,16.4,4.1,16.84,F1,'s',G);
 // women's salon
 sofa(2.2,3,8.1,F1,8.55,0,G,'linen','linenR');sofa(2.3,3,9.93,F1,10.2,3,G,'linen','linenR');sofa(2.3,3,9.93,F1,12.75,3,G,'linen','linenR');rug(7.95,F1,11.3,2.5,3.2,G);P('coffee',7.95,F1+.012,11.3,0,1.2,G,{solid:[.4,.72,.45]});tv('z',5.775,11.4,F1,1,G,1.7);plant('plantpot',10.05,F1,8.35,1.35,G,1);plant('plantpot',10.05,F1,14.25,1.2,G,2);P('pendant',7.95,C1,11.3,0,1.8,'L2',{hang:1});curtain('x',8.06,7.15,9.05,F1+.02,C1-.7,G);curtain('z',10.31,11.65,13.57,F1+.02,C1-.7,G);
 // verandas
 P('armchair',9.4,F1,27.4,-.6,1,G,{solid:[.35,.35,.8]});plant('plantpot',9.75,F1,29.1,1.2,G,1);P('armchair',4.6,F1,8.9,2.7,1,G,{solid:[.35,.35,.8]});plant('plantpot',2.75,F1,9.05,1.25,G,2);
 // rooms at the back and on the street
 bed(.95,2,.75,F0,1.32,0,G,'linenD');bed(.95,2,2.62,F0,1.32,0,G,'linenD');
 counter(6.5,.18,9.32,.76,F0,1,G);counter(8.72,.78,9.32,1.95,F0,-1,G);cabinet(6.5,.175,8.6,.52,F0+1.5,.7,G);cabinet(9.55,.18,10.75,.62,F0,2.2,G);
 wc(11.45,F0,.5,0,G);majlis(2.4,4.85,F0,.62,0,G);rug(4.85,F0,1.8,2,1.5,G,'kilim');counter(11.4,3.85,12.16,4.24,YD,-1,G);M(wuv(box(.42,.12,.3,11.78,YD+.86,4.04,.05,4)),'ceramic',G,{at:[11.78,1.5,3.9],furn:1});
 wc(.55,F0,33.2,1,ax);bed(.95,2,.75,F0,36.0,2,ax,'linenG');cabinet(1.6,36.6,3.5,37.1,F0,2.2,ax);P('armchair',2.4,F0,35.7,3,1,ax,{solid:[.35,.35,.8]})}
/* first floor */
{const G='L2';sofa(1.46,2,2.5,F2,8.42,0,G,'linenG','linenR');sofa(1.46,2,3.97,F2,8.42,0,G,'linenG','linenR');sofa(1.46,2,1.45,F2,9.75,1,G,'linenG','linenR');rug(3.2,F2,9.8,2.4,1.7,G);P('coffee',3.2,F2+.012,9.8,PI/2,1,G,{solid:[.62,.33,.45]});tv('x',11.59,2.7,F2,-1,G,1.3);plant('plantpot',1.3,F2,8.3,1.2,G,1);P('pendant',3.2,C2,9.8,0,1.6,'roof',{hang:1});curtain('x',8.0,2.15,4.1,F2+.02,C2-.5,G);
 bed(.98,2,6.4,F2,11.25,0,G,'linenD');bed(.98,2,8.85,F2,11.25,0,G,'linenD');P('side',7.62,F2,10.45,0,.9,G);rug(7.62,F2,11.9,1.3,1.9,G,'rugplain');curtain('x',10.23,7.15,9.05,F2+.02,C2-.5,G);
 cabinet(5.75,14.75,8.2,15.26,F2,2.4,G);wc(9.9,F2,14.98,2,G);basin(9.6,13.915,10.45,14.32,F2,'n',G);
 wc(1.3,F2,12.0,1,G);basin(1.3,12.82,2.4,13.21,F2,'s',G);
 bed(.98,2,1.55,F2,15.78,2,G,'linenW');bed(.98,2,3.58,F2,15.78,2,G,'linenW');P('side',2.57,F2,16.6,0,.9,G);curtain('z',1.08,15.08,16.55,F2+.02,C2-.5,G);
 basin(6.1,15.44,7.5,15.86,F2,'n',G);tub(8.65,F2,15.86,0,G);wc(9.2,F2,17.35,3,G);
 cabinet(8.0,19.3,10.46,19.84,F2,2.5,G);cabinet(9.95,17.99,10.46,19.28,F2,2.5,G);
 sofa(1.46,2,8.6,F2,20.5,0,G,'linen','linenR');sofa(1.46,2,9.95,F2,21.55,3,G,'linen','linenR');P('roundtable',8.5,F2,21.6,0,.95,G,{solid:[.45,.45,.45]});
 bed(1.85,2.1,7.18,F2,25.0,1,G,'linenR',1.2);P('side',6.3,F2,23.75,0,.9,G);P('side',6.3,F2,26.25,0,.9,G);rug(8.1,F2,25,1.8,2.8,G,'rugplain');tv('z',10.465,24.4,F2,-1,G,1.4);curtain('x',26.85,8.25,10.2,F2+.02,C2-.5,G);plant('plantpot',10.05,F2,23,1.2,G,1);P('pendant',8.3,C2,21.4,0,1.5,'roof',{hang:1});
 pic('x',21.365,3.4,F2+1.25,1.4,1,-1,G,'art1');pic('z',4.32,15,F2+1.25,1.1,1.3,1,G,'art2');
 P('armchair',10.5,F2,27.75,-1.2,.95,G,{solid:[.33,.33,.8]});plant('plantpot',7.55,F2,28.1,1.35,G,1);P('dining',8.6,F2,8.85,0,.85,G);chairs(8.6,F2,8.85,.8,3,G);plant('plantpot',10.05,F2,9.65,1.3,G,2);plant('plantpot',11.05,F2,11.7,1.1,G,3);
 // roof
 const g='roof';rug(3.6,F3,25.6,3.2,2.7,g,'rugplain');for(const[x,z,r]of[[2.35,24.95,1],[2.35,26.25,1],[4.85,24.95,3],[4.85,26.25,3]])sofa(.92,1,x,F3,z,r,g,'linen','linenD');P('coffee',3.6,F3+.012,25.6,0,1,g,{solid:[.35,.65,.45]});P('dining',8.6,F3,24.6,0,1,g);chairs(8.6,F3,24.6,1.05,6,g);for(const[x,z,r]of[[1.5,29,0],[5.3,29,1],[10,27.8,2],[10,20.6,3]])plant('plantpot',x,F3,z,1.6,g,r)}

/* ---------- car: parked beside the gate, half under the shelter ---------- */
const car={p:[6.2,YD,34.3],ry:PI/2};S(5.2,YD,31.85,7.2,2.2,36.8);
/* ---------- doors that open as you come near ---------- */
const board=(w,h,t)=>{const r=[['teak',.005,0,w-.005,h,-t/2,t/2]],n=Math.round(h/.21);for(let i=1;i<n;i++)for(const s of[-1,1])r.push(['dark',.02,h*i/n-.003,w-.02,h*i/n+.003,s*t/2-.001,s*t/2+.001]);for(const s of[-1,1])r.push(['dark',w-.13,.95,w-.1,1.45,s>0?t/2+.02:-t/2-.05,s>0?t/2+.05:-t/2-.02]);return r};
{const fd=[7,28.4];leafAuto(6.24,28.37,.5,F1+.01,F1+2.74,1,1.5,'L1',timber,fd);leafAuto(7.76,28.37,1.01,F1+.01,F1+2.74,-1,-1.5,'L1',timber,fd);
 leafAuto(GATE[0]+.07,37.22,1.46,.19,2.93,1,1.5,site,board,gateC);leafAuto(GATE[1]-.07,37.22,1.46,.19,2.93,-1,-1.5,site,board,gateC);leafAuto(PED[0]+.07,37.22,.94,.19,2.93,1,1.5,site,board,pedC);
 const pd=(h,e,z,w)=>doorsPlan.push([0,[h,z],[h,z-w],[e,z],w,e>h?1:0]);pd(6.23,6.74,28.37,.51);pd(7.77,6.74,28.37,1.03);pd(GATE[0],GATE[0]+1.53,37.22,1.53);pd(GATE[1],GATE[1]-1.53,37.22,1.53);pd(PED[0],PED[1],37.22,1.08)}

/* ---------- planting ---------- */
const palms=[[-4.2,.05,35.6,8,.4,5],[18.6,.05,38.4,8.6,.4,6],[17,.05,31,7.4,.4,7],[-9,.05,48,8.2,.5,8],[25,.05,48.4,7.8,.4,9]];
for(let i=0;i<13;i++){const x=.95+i*.47;plant(['anthurium','shrub','fern','shrub'][i%4],x,.23,37.75+(i%2?.06:-.06),[1.3,.62,1.15,.55][i%4],site,i*1.7)}
for(let i=0;i<5;i++)plant(i%2?'shrub':'reed',1.6+i*.82,YD+.39,29.86,i%2?.7:.75,site,i*2.1);for(let i=0;i<4;i++)plant(i%2?'fern':'shrub',8.45+i*.56,F1+.24,26.63,i%2?1:.55,'L1',i*2.3);
for(const[x,z,s,r]of[[1.5,31.1,1.05,0],[.95,5.6,1.05,2]]){B(x-.42,0,z-.42,x+.42,YD+.5,z+.42,'stone',site,{solid:true,den:6});B(x-.37,YD+.45,z-.37,x+.37,YD+.505,z+.37,'soil',site,{den:5});plant('olive',x,YD+.49,z,s,site,r)}
plant('pachira',-1.4,.05,38.5,1.7,site,1);plant('pachira',14,.05,36.6,2,site,3);for(const[x,z,n,s]of[[-.8,37.9,'anthurium',1.5],[-2,37.8,'shrub',.9],[13.2,37.9,'shrub',1],[14.4,37.9,'anthurium',1.5]])plant(n,x,.08,z,s,site,x);
const climbers=[[12.17,33.3,2.4,1],[12.17,6,2.4,2],[.18,30.4,2.3,3],[12.17,3.4,2.4,4]];

/* ---------- neighbours: plain massing only ---------- */
const nb=(x0,z0,x1,z1,h,m='near')=>{B(x0,-.2,z0,x1,h,z1,m,'near',{den:.8});B(x0-.25,h,z0-.25,x1+.25,h+.35,z1+.25,'near','near',{den:.5});const w=(z1-z0)/4,v=(x1-x0)/4;for(let f=0;f<Math.round(h/3.4);f++)for(let i=0;i<3;i++){const y=1+f*3.3;B(x1,y,z0+w*(i+.75),x1+.03,y+1.5,z0+w*(i+1.25),'glassdark','near',{nolm:1,cast:false});B(x0-.03,y,z0+w*(i+.75),x0,y+1.5,z0+w*(i+1.25),'glassdark','near',{nolm:1,cast:false});B(x0+v*(i+.75),y,z1,x0+v*(i+1.25),y+1.5,z1+.03,'glassdark','near',{nolm:1,cast:false});B(x0+v*(i+.75),y,z0-.03,x0+v*(i+1.25),y+1.5,z0,'glassdark','near',{nolm:1,cast:false})}};
wall('x',37.22,-14,-.03,0,2.2,.2,[],'near','near',[]);wall('x',37.22,12.38,27,0,2.2,.2,[],'near','near',[]);
nb(-13,8,-2.2,26,3.8);nb(-28,6,-16,30,7);nb(14.6,4,24,24,3.8);nb(27,8,38,30,7);nb(-4,-18,10,-3,7);nb(14,-20,26,-5,3.8);nb(-24,-20,-10,-6,7);
nb(-34,54,-20,66,7);nb(-12,72,2,84,3.8);nb(8,73,20,86,7);nb(34,54,46,66,3.8);nb(44,10,56,32,7);nb(-46,8,-33,30,3.8);

/* ---------- lightmap layout: one rectangle per quad, packed in rows ---------- */
const W=4096,items=[];// the room side of an outer wall gets the same paint as the inner walls
{const inn=ROOMS.filter(r=>!r.out).map(r=>{const y=r.y??[F1,F2,F3][r.l];return[...r.r,y,r.id==='salon-hommes'?C2:y+3.4]});inn.push([3.4,.1,6.3,3.55,F0,3.3],[.9,17,6,19.95,F1,TOP],[4.2,11.6,5.65,20,F2,C2],[9.7,10.1,10.5,11.2,F2,C2],[6,17.95,7.6,20,F2,C2],[4.2,14.8,6,20,F1,C1],[5.9,18.5,7.5,22.7,F1,C1],[4.1,13.2,5.6,14.7,F1,C1],[2.8,11.7,4.3,13.3,F2,C2]);
for(const q of quads)if(/^(wall|clad)$/.test(q.mat)&&/^(L1|L2|annex|roof|site)$/.test(q.grp)){const c=q.p[0].clone().add(q.p[2]).multiplyScalar(.5),n=q.p[1].clone().sub(q.p[0]).cross(q.p[3].clone().sub(q.p[0])).normalize();if(Math.abs(n.y)>.5)continue;c.addScaledVector(n,.12);const h=q.p[1].clone().sub(q.p[0]);h.y=0;if([-.42,0,.42].some(t=>{const x=c.x+h.x*t,z=c.z+h.z*t;return inn.some(r=>x>r[0]&&x<r[2]&&z>r[1]&&z<r[3]&&c.y>r[4]-.1&&c.y<r[5]+.1)}))q.mat='paint'}}
// skirting boards: along every painted wall that stands on a finished floor
for(const q of quads.slice())if(q.mat==='paint'&&/^(L1|L2|annex)$/.test(q.grp)){const[a,b,,d]=q.p,y=a.y;if(Math.abs(b.y-y)>.001||d.y-y<1||![F0,F1,F2].some(f=>Math.abs(f-y)<.02))continue;const L=Math.hypot(b.x-a.x,b.z-a.z);if(L<.2)continue;
 const o=new THREE.Vector3((b.z-a.z)/-L,0,(b.x-a.x)/L).multiplyScalar(.014),up=new THREE.Vector3(0,.1,0);const f=(p,k,t)=>{const r=p.clone();if(k)r.add(o);if(t)r.add(up);return r};
 Q(f(a,1,0),f(b,1,0),f(b,1,1),f(a,1,1),'skirt',q.grp,{den:5,cast:false});Q(f(a,1,1),f(b,1,1),f(b,0,1),f(a,0,1),'skirt',q.grp,{den:3,cast:false})}
let LH=0;for(let k=1.7;;k*=.94){items.length=0;quads.forEach(q=>{if(q.nolm||q.proxy)return;const u=q.p[1].distanceTo(q.p[0]),w=Math.max(q.p[3].distanceTo(q.p[0]),q.p[2].distanceTo(q.p[1])),lim=q.den<1?160:500;q.tw=Math.min(lim,Math.max(2,Math.ceil(u*q.den*k)+1));q.th=Math.min(lim,Math.max(2,Math.ceil(w*q.den*k)+1));q.rot=q.th>q.tw;items.push(q)});
items.sort((a,b)=>Math.min(b.tw,b.th)-Math.min(a.tw,a.th));let X=4,Y=0,rowH=4;for(const q of items){const w=Math.max(q.tw,q.th)+2,h=Math.min(q.tw,q.th)+2;if(X+w>W){X=0;Y+=rowH;rowH=0}rowH=Math.max(rowH,h);q.lx=X+1;q.ly=Y+1;X+=w}
LH=Math.ceil((Y+rowH)/8)*8;if(LH*3<=4096)break}
return{car,steps,inPlot,quads,meshes,props,solids,floors,lights,wallRects,doorsPlan,glassPlan,palms,climbers,lawn,lm:[W,LH]}}

// lightmap coordinates of corner k (0..3) of a quad
export function lmUV(q,k,W,H){const cu=[0,1,1,0][k],cv=[0,0,1,1][k];const a=q.rot?cv:cu,b=q.rot?cu:cv,w=Math.max(q.tw,q.th),h=Math.min(q.tw,q.th);return[(q.lx+.5+a*(w-1))/W,(q.ly+.5+b*(h-1))/H]}
