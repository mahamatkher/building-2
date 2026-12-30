// Walking: floors, collisions and route finding on the real geometry of the house.
export const EYE=1.62,RAD=.23;
export function createNav(R){
 const cells=new Map(),key=(x,z)=>Math.floor(x)*4096+Math.floor(z),B=[-12,-4,38,56];
 // things that stand at an angle carry their own frame T; the search cells use the box around them
 const world=o=>{if(!o.T)return o;const X=[],Z=[];for(const x of[o.x0,o.x1])for(const z of[o.z0,o.z1]){X.push(o.T.x+x*o.T.dx-z*o.T.dz);Z.push(o.T.z+x*o.T.dz+z*o.T.dx)}return{x0:Math.min(...X),x1:Math.max(...X),z0:Math.min(...Z),z1:Math.max(...Z)}};
 const put=(k,o,pad)=>{const w=world(o);for(let x=Math.floor(Math.max(B[0],w.x0-pad));x<=Math.floor(Math.min(B[2],w.x1+pad));x++)for(let z=Math.floor(Math.max(B[1],w.z0-pad));z<=Math.floor(Math.min(B[3],w.z1+pad));z++){const i=key(x,z);let c=cells.get(i);if(!c)cells.set(i,c={s:[],f:[]});c[k].push(o)}};
 for(const s of R.solids)put('s',s,RAD);for(const f of R.floors)put('f',f,.05);
 const ground=(x,z,feet,up=.4)=>{const c=cells.get(key(x,z));let b=-1e9;if(c)for(const f of c.f){if(f.y>feet+up||f.y<=b)continue;let u=x,v=z;if(f.T){const a=x-f.T.x,e=z-f.T.z;u=a*f.T.dx+e*f.T.dz;v=e*f.T.dx-a*f.T.dz}if(u<f.x0-.04||u>f.x1+.04||v<f.z0-.04||v>f.z1+.04||f.in&&!f.in(x,z))continue;b=f.y}return b};
 const blocked=(x,z,feet)=>{if(x<-9||x>36||z<.1||z>54)return true;const c=cells.get(key(x,z));if(c)for(const s of c.s){if(s.y1<=feet+.3||s.y0>=feet+1.7)continue;let u=x,v=z;if(s.T){const p=x-s.T.x,q=z-s.T.z;u=p*s.T.dx+q*s.T.dz;v=q*s.T.dx-p*s.T.dz}const a=u<s.x0?s.x0:u>s.x1?s.x1:u,b=v<s.z0?s.z0:v>s.z1?s.z1:v;if((u-a)**2+(v-b)**2<RAD*RAD)return true}return false};
 // one small step; returns the new height or null
 const step=(x,z,y)=>{const g=ground(x,z,y);if(g<y-.45||blocked(x,z,g))return null;return g};
 const clear=(a,b)=>{const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.04);let y=a.y;for(let i=1;i<=n;i++){const t=i/n;y=step(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,y);if(y===null)return false}return Math.abs(y-b.y)<.25};
 const H=.16;
 function route(from,to){// A* over a 16 cm grid that follows stairs
  const s={x:from.x,z:from.z,y:ground(from.x,from.z,from.y+.1)},T={x:to.x,z:to.z,y:ground(to.x,to.z,to.y+.1)};if(clear(s,T))return[s,T];
  const id=(i,j,y)=>(i+400)*4000000+(j+400)*2000+Math.round((y+1)*20),heap=[],open=new Map();const h=n=>Math.hypot(n.x-T.x,n.z-T.z)+Math.abs(n.y-T.y)*2.2;
  const push=n=>{let i=heap.push(n)-1;while(i){const p=i-1>>1;if(heap[p].f<=n.f)break;heap[i]=heap[p];i=p}heap[i]=n},pop=()=>{const r=heap[0],n=heap.pop();if(heap.length){let i=0;for(;;){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=n.f)break;heap[i]=heap[c];i=c}heap[i]=n}return r};
  const n0={i:0,j:0,...s,g:0,p:null};n0.f=h(n0);open.set(id(0,0,s.y),n0);push(n0);let best=null,c=0;
  while(heap.length&&c++<140000){const n=pop();if(n.done)continue;n.done=1;if(Math.hypot(n.x-T.x,n.z-T.z)<H*1.1&&Math.abs(n.y-T.y)<.3){best=n;break}
   for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const x=s.x+(n.i+a)*H,z=s.z+(n.j+b)*H,y=step(x,z,n.y);if(y===null)continue;if(a&&b&&(step(n.x+a*H,n.z,n.y)===null||step(n.x,n.z+b*H,n.y)===null))continue;
    const near=blocked(x+.22,z,y)||blocked(x-.22,z,y)||blocked(x,z+.22,y)||blocked(x,z-.22,y),g=n.g+Math.hypot(a,b)*H*(near?1.7:1)+Math.abs(y-n.y)*.4,k=id(n.i+a,n.j+b,y),o=open.get(k);if(o&&o.g<=g)continue;const q={i:n.i+a,j:n.j+b,x,z,y,g,p:n};q.f=g+h(q);if(o)o.done=1;open.set(k,q);push(q)}}
  if(!best)return null;const P=[];for(let n=best;n;n=n.p)P.push({x:n.x,y:n.y,z:n.z});P.reverse();
  // pull the string tight, but keep every step on slopes
  const out=[P[0]];let i=0;while(i<P.length-1){let j=Math.min(P.length-1,i+26);while(j>i+1&&!clear(P[i],P[j]))j--;out.push(P[j]);i=j}if(clear(out[out.length-1],T))out.push(T);return out}
 const street=(x,z)=>!R.inPlot(x,z);
 return{street,ground,blocked,step,route,clear}}
// evenly spaced, softened path
export function smooth(P,nav,ds=.12){const pts=[];for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],n=Math.max(1,Math.round(Math.hypot(b.x-a.x,b.z-a.z)/ds));for(let k=0;k<n;k++){const t=k/n;pts.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t})}}pts.push({...P[P.length-1]});
 // a rounded corner must not touch a wall: such points stay where the route put them
 for(let r=0;r<3;r++)for(let i=1;i<pts.length-1;i++){const p=pts[i],x=(pts[i-1].x+2*p.x+pts[i+1].x)/4,z=(pts[i-1].z+2*p.z+pts[i+1].z)/4;if(nav&&nav.blocked(x,z,nav.ground(x,z,p.y+.3)))continue;p.x=x;p.z=z}return pts}
