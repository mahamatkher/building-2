import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {build,ROOMS,F1,F2,F3,PW,PD} from './model.js';
import {createNav,smooth,EYE} from './nav.js';
import {TEXT} from './i18n.js';
import {createScene} from './scene.js';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],clamp=(v,a,b)=>v<a?a:v>b?b:v;
const store={get:k=>{try{return localStorage.getItem('b2-'+k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem('b2-'+k,v)}catch{}}};
const SMALL=[...ROOMS].sort((a,b)=>(a.r[2]-a.r[0])*(a.r[3]-a.r[1])-(b.r[2]-b.r[0])*(b.r[3]-b.r[1])),FLOOR=[F1,F2,F3],byId=Object.fromEntries(ROOMS.map(r=>[r.id,r])),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const narrow=matchMedia('(max-aspect-ratio:4/5),(max-width:760px) and (min-height:521px)');
let lang=store.get('lang')||(/^(fr|ar)/.exec(navigator.language)||['en'])[0].slice(0,2),t=TEXT[lang]||(lang='en',TEXT.en);
let S=null,mode='out',level=0,here=null,measuring=false,hintKey=null,sheet='plan-0';
const R=build(),nav=createNav(R),pos={x:8.56,y:0,z:40.6},view={yaw:0,pitch:.03};
const num=v=>v.toLocaleString(lang==='ar'?'fr':lang,{minimumFractionDigits:2,maximumFractionDigits:2});
const size=r=>r.d?`\u2066${num(r.d[0])} × ${num(r.d[1])} m\u2069`:'';

/* ---------- the plan, drawn from the same walls as the 3D ---------- */
const nm=r=>t.r[r.id];
const NS='http://www.w3.org/2000/svg',el=(n,a,p)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);p?.append(e);return e};
let meG=null,way=null;
function drawPlan(){const s=$('#plan'),side=narrow.matches;s.replaceChildren();const z0=level?7:-.6,z1=level?30.4:PD+.6,H=z1-z0;s.setAttribute('viewBox',side?`${PD-z1} -.6 ${H} ${PW+1.2}`:`-.6 ${z0} ${PW+1.2} ${H}`);
 // on phones the plan lies on its side: street to the left
 const g=el('g',side?{transform:`translate(${PD} 0) rotate(90)`}:{},s);
 for(const r of ROOMS)if(r.l===level){const[a,b,c,d]=r.r,e=el('rect',{x:a,y:b,width:c-a,height:d-b,class:'room'+(r.out?' open':''),'data-r':r.id,tabindex:0,role:'button','aria-label':nm(r)+' '+size(r)},g);el('title',{},e).textContent=nm(r)+(r.d?'  '+size(r):'')}
 {const st=el('g',{class:'thin'},g);let d='M4.38 18.8H2V18.1H4.36';for(let i=0;i<=8;i++)d+=`M${2.1+.285*i} 18.8V19.82M${2.08+.285*i} 17.05V18.1`;for(let i=0;i<=2;i++)d+=`M1 ${18.18+.29*i}H2`;
  if(!level)d+='M2.4 9.42V7.4H5.57M2.1 9.42V7.1H5.57M1.8 9.42V6.8H5.57M10.05 26.85V29.5H6.07M10.35 26.85V29.8H6.07M10.65 26.85V30.1H6.07M10.05 14.85V16.85H9.74M10.34 14.85V17.14H9.74M10.63 14.85V17.43H9.74M5.93 33.87V37.12';el('path',{d},st);if(!level)for(const[a,b,c,e]of R.steps)el('rect',{x:a,y:b,width:c-a,height:e-b,class:'thin'},st)}
 const f3=v=>+v.toFixed(3);el('path',{class:'wall',d:R.wallRects.filter(w=>w[0]===level).map(([,p])=>'M'+p.map(q=>f3(q[0])+' '+f3(q[1])).join('L')+'Z').join('')},g);
 el('path',{class:'glass',d:R.glassPlan.filter(w=>w[0]===level).map(([,a,b])=>`M${f3(a[0])} ${f3(a[1])}L${f3(b[0])} ${f3(b[1])}`).join('')},g);
 el('path',{class:'thin',d:R.doorsPlan.filter(w=>w[0]===level).map(([,h,t2,e,w,f])=>`M${h.map(f3).join(' ')}L${t2.map(f3).join(' ')}A${w} ${w} 0 0 ${f} ${e.map(f3).join(' ')}`).join('')},g);
 for(const r of ROOMS)if(r.l===level){const[a,b,c,d]=r.r,W=side?d-b:c-a,H=side?c-a:d-b,x=(a+c)/2,y=(b+d)/2,name=nm(r),words=name.split(' '),fs=side?1:.82;let lines=[name];if(name.length*fs*.6>W-.2&&words.length>1){const m=Math.ceil(words.length/2);lines=[words.slice(0,m).join(' '),words.slice(m).join(' ')]}
   if(Math.max(...lines.map(l=>l.length))*fs*.58>W-.1||lines.length*fs*1.2>H)continue;const e=el('text',{x,y,...(side?{transform:`rotate(-90 ${x} ${y})`,style:`font-size:${fs}px`}:{})},g);lines.forEach((l,i)=>el('tspan',{x,y:y+(i-(lines.length-1)/2)*fs*1.15+fs*.35},e).textContent=l)}
 way=el('path',{class:'way'},g);meG=el('g',{},g);el('path',{class:'cone',d:'M0 0L-1.5 -2.4A2.83 2.83 0 0 1 1.5 -2.4Z'},meG);el('circle',{class:'me',r:side?.42:.32},meG);mark();
 for(const b of $$('#levels button'))b.setAttribute('aria-pressed',+b.dataset.l===level)}
function mark(){if(!meG)return;const p=mode==='out'||mode==='cut'?S?.camera.position:pos,l=mode==='out'||mode==='cut'?null:lvl();const vis=l===level&&p;meG.style.display=vis?'':'none';if(vis)meG.setAttribute('transform',`translate(${p.x.toFixed(2)} ${p.z.toFixed(2)}) rotate(${(-view.yaw*57.2958).toFixed(1)})`)}
const lvl=()=>pos.y<2.7?0:pos.y<6.3?1:2,fy=r=>(r.y??(r.out&&!r.l?.2:FLOOR[r.l]))+.1;
$('#plan').addEventListener('click',e=>{const r=e.target.closest('[data-r]');if(r)go(r.dataset.r)});
$('#plan').addEventListener('keydown',e=>{const r=e.target.closest('[data-r]');if(r&&(e.key==='Enter'||e.key===' ')){e.preventDefault();go(r.dataset.r)}});

/* ---------- words ---------- */
const hourText=h=>`${String(Math.floor(h)).padStart(2,'0')}:${String(Math.floor(h%1*60+.01)).padStart(2,'0')}`;
function words(){t=TEXT[lang];document.documentElement.lang=lang;document.documentElement.dir=t.dir;$('#place').textContent=t.place;$('#credit').textContent=t.credit;
 $('#levels').replaceChildren(...t.lv.map((n,i)=>{const b=document.createElement('button');b.textContent=n;b.dataset.l=i;b.onclick=()=>pickLevel(i);return b}));
 $('#b-walk').textContent=t.walk;$('#b-out').textContent=t.out;$('#time span').textContent=t.time;$('#hour').setAttribute('aria-label',t.time);$('#b-lights').textContent=t.lights;$('#frame span').textContent=t.frame;$('#frame').setAttribute('aria-label',t.frame);for(const b of $$('#frame button')){b.textContent=t[b.dataset.f];b.setAttribute('aria-label',t[b.dataset.f])}
 $('#b-more').textContent=t.more;$('#b-measure').textContent=t.measure;$('#b-draw').textContent=t.draw;$('#b-close').textContent=t.close;$('#load p').textContent=t.load;for(const b of $$('#langs button'))b.setAttribute('aria-pressed',b.dataset.l===lang);
 $('#sheets nav').replaceChildren(...Object.entries(t.sides).map(([k,n])=>{const b=document.createElement('button');b.textContent=n;b.dataset.s=k;b.onclick=()=>showSheet(k);return b}));showSheet(sheet,true);wideText();buttons();drawPlan();roomLine();if(hintKey)hint(hintKey)}
function buttons(){$('#b-tour').textContent=mode==='tour'?(tour.paused?t.resume:t.pause):t.tour;const p={'#b-tour':mode==='tour','#b-walk':mode==='walk','#b-out':mode==='out','#b-measure':measuring};for(const k in p)$(k).setAttribute('aria-pressed',p[k])}
function hint(k){hintKey=k;$('#hint').hidden=!k;if(k)$('#hint').textContent=t[k==='hw'&&matchMedia('(pointer:coarse)').matches?'ht':k]}
function roomLine(){const e=$('#room');e.replaceChildren();if(!here){e.textContent=mode==='walk'||mode==='tour'?(nav.street(pos.x,pos.z)?t.street:t.r['cour-avant']):'';return}e.append(nm(here));if(here.d){const s=document.createElement('span');s.textContent=size(here)+(lang==='ar'?'، ':', ')+t.onplan;e.append(s)}}
let titleT;function title(r){const e=$('#title');clearTimeout(titleT);if(!r){e.classList.remove('on');return}e.firstElementChild.textContent=nm(r);e.lastElementChild.textContent=size(r);e.classList.add('on');titleT=setTimeout(()=>e.classList.remove('on'),4200)}
function roomNow(){if(mode!=='walk'&&mode!=='tour')return null;const l=lvl();return SMALL.find(r=>r.l===l&&pos.x>=r.r[0]&&pos.x<=r.r[2]&&pos.z>=r.r[1]&&pos.z<=r.r[3])||null}
function track(){const r=roomNow();if(r!==here){here=r;for(const e of $$('#plan .room'))e.classList.toggle('here',e.dataset.r===r?.id);roomLine();if(r){title(r);setUrl('#'+r.id)}}
 if(mode==='walk'||mode==='tour'){const l=lvl();if(l!==level){level=l;drawPlan();for(const e of $$('#plan .room'))e.classList.toggle('here',e.dataset.r===here?.id)}}mark()}

/* ---------- moving about ---------- */
let orbit,walkPath=null,fly=null;const tour={i:-1,paused:false,hold:0,path:null,s:0};
const STOPS=['cour-avant','veranda-entree','salon-hommes','salle-manger','salon-femmes','suite','palier','salon-etage','balcon-nord','chambre-est','suite-etage','balcon-rue','toit'];
const aim=(x,z)=>Math.atan2(-(x-pos.x),-(z-pos.z));
const place=(r)=>{const[x,z,lx,lz]=r.at;pos.x=x;pos.z=z;pos.y=nav.ground(x,z,fy(r));view.yaw=aim(lx,lz);view.pitch=-.06};
const fade=f=>{if(still){f();return}$('#fade').classList.add('on');setTimeout(()=>{f();setTimeout(()=>$('#fade').classList.remove('on'),60)},230)};
function setMode(m){if(mode===m)return;const was=mode;mode=m;walkPath=null;way?.setAttribute('d','');stopMeasure();if(!S)return;orbit.enabled=m==='out'||m==='cut';orbit.autoRotate=false;S.showLevel(m==='cut'?level:2);S.parts.near.visible=true;S.camera.fov=m==='walk'||m==='tour'?lens():m==='cut'?38:42;S.camera.updateProjectionMatrix();hint(m==='walk'&&was!=='tour'&&!store.get('walked')?'hw':null);if(m!=='walk'&&m!=='tour'){here=null;title(null);roomLine();drawPlan()}buttons()}
const setUrl=h=>{if(location.hash!==h)try{history.replaceState(null,'',location.pathname+location.search+h)}catch{}};
const lens=()=>S.camera.aspect>1.2?64:78;
function outside(){fly=null;setMode('out');S.camera.position.set(...(S.camera.aspect<1.1?[17,11,74]:[17.5,6.2,57]));orbit.target.set(6.2,S.camera.aspect<1.1?3.4:4,31);orbit.minDistance=8;orbit.maxDistance=110;orbit.maxPolarAngle=1.52;orbit.autoRotate=false;orbit.autoRotateSpeed=.25;orbit.update();setUrl('')}
function pickLevel(l){level=l;drawPlan();if(!S)return;if(l===2){setMode('cut');S.showLevel(2);S.camera.position.set(17,31,41);orbit.target.set(6.2,7,19)}else{setMode('cut');S.showLevel(l);const k=S.camera.aspect<1.1?1.5:1.1;S.camera.position.set(6.2,(l?36:49)*k,18.6+(l?12:15)*k);orbit.target.set(6.2,FLOOR[l],l?18.8:19.2)}S.camera.updateProjectionMatrix();orbit.minDistance=6;orbit.maxDistance=100;orbit.maxPolarAngle=1.3;orbit.autoRotate=false;orbit.update()}
function go(id){const r=byId[id];if(!r||!S)return;if(mode==='walk'||mode==='tour'){const a={...pos},b={x:r.at[0],z:r.at[1],y:nav.ground(r.at[0],r.at[1],fy(r))};const p=!still&&nav.route(a,b);setMode('walk');if(p&&len(p)<24){follow(p,r);return}}
 fade(()=>{setMode('walk');walkPath=null;place(r);here=null;sync();track()})}
const len=p=>p.reduce((s,q,i)=>i?s+Math.hypot(q.x-p[i-1].x,q.z-p[i-1].z):0,0);
function follow(p,r){const q=smooth(p,nav);walkPath={q,s:0,end:r?.at?[r.at[2],r.at[3]]:null,v:0,sp:clamp(len(p)/4,1.7,3.6)};way.setAttribute('d','M'+q.map(o=>o.x.toFixed(2)+' '+o.z.toFixed(2)).join('L'))}
function along(w,dt,sp){// advance on a path; true at the end
 const L=(w.q.length-1)*.12,left=L-w.s;w.v+=(Math.min(sp,.35+left*1.3)-w.v)*Math.min(1,dt*3);w.s=Math.min(L,w.s+w.v*dt);const f=w.s/.12,i=Math.min(w.q.length-2,Math.floor(f)),a=w.q[Math.max(0,i)],b=w.q[i+1]||a,k=f-i;pos.x=a.x+(b.x-a.x)*k;pos.z=a.z+(b.z-a.z)*k;const y=a.y+(b.y-a.y)*k;pos.y+=(y-pos.y)*Math.min(1,dt*9);
 const o=w.q[Math.min(w.q.length-1,i+10)],d=Math.hypot(o.x-pos.x,o.z-pos.z);if(left>1.3&&d>.25)turn(aim(o.x,o.z),clamp((o.y-pos.y)*.22,-.3,.3)-.03,dt*2.6);else if(w.end)turn(aim(...w.end),-.06,dt*1.9);return left<.02}
function turn(y,p,k){const d=((y-view.yaw+Math.PI)%6.28318+6.28318)%6.28318-Math.PI;view.yaw+=d*Math.min(1,k);view.pitch+=(p-view.pitch)*Math.min(1,k)}
function startTour(){if(mode==='tour'){tour.paused=!tour.paused;buttons();return}fade(()=>{Object.assign(tour,{i:-1,paused:false,hold:0,path:null});pos.x=8.56;pos.z=40.6;pos.y=0;pos.y=nav.ground(8.56,40.6,.2);view.yaw=0;view.pitch=.1;setMode('tour');nextStop()})}
function nextStop(){tour.i++;const r=byId[STOPS[tour.i]];if(!r){fade(outside);return}const y=nav.ground(r.at[0],r.at[1],fy(r)),p=nav.route({...pos},{x:r.at[0],z:r.at[1],y});tour.hold=0;if(!p){place(r);tour.path=null;tour.hold=4;return}tour.path={q:smooth(p,nav),s:0,v:0,end:[r.at[2],r.at[3]]};way.setAttribute('d','M'+tour.path.q.map(o=>o.x.toFixed(2)+' '+o.z.toFixed(2)).join('L'))}

/* ---------- pointer, touch, keyboard ---------- */
const keys={},ray=new THREE.Raycaster();let drag=null;const gl=$('#gl');
gl.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,id:e.pointerId,t:e.timeStamp};if(mode==='walk'||mode==='tour')gl.setPointerCapture(e.pointerId);orbit&&(orbit.autoRotate=false)});
gl.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||mode==='out'||mode==='cut')return;const k=S.camera.fov*Math.PI/180/gl.clientHeight;view.yaw+=(e.clientX-drag.x)*k;view.pitch=clamp(view.pitch+(e.clientY-drag.y)*k,-1.35,1.35);drag.x=e.clientX;drag.y=e.clientY;if(mode==='tour'&&!tour.paused&&Math.hypot(e.clientX-drag.ox,e.clientY-drag.oy)>6){tour.paused=true;buttons()}});
gl.addEventListener('pointercancel',()=>drag=null);
gl.addEventListener('pointerup',e=>{const d=drag;drag=null;if(!d||!S||Math.hypot(e.clientX-d.ox,e.clientY-d.oy)>7||e.timeStamp-d.t>600)return;const h=pick(e);if(!h)return;if(measuring){addPoint(h);return}
 if(mode==='cut'&&level<2){const r=SMALL.find(r=>r.l===level&&h.point.x>=r.r[0]&&h.point.x<=r.r[2]&&h.point.z>=r.r[1]&&h.point.z<=r.r[3]);if(r)go(r.id);return}
 if(mode==='tour'){tour.paused=true;setMode('walk')}if(mode!=='walk')return;store.set('walked',1);hint(null);
 // a tap on the floor walks there; a tap on something else walks towards it
 const p=h.point,n=h.face?h.face.normal.clone().transformDirection(h.object.matrixWorld):null;let to={x:p.x,z:p.z,y:p.y};if(!n||n.y<.6||p.y>pos.y+4){const dx=p.x-pos.x,dz=p.z-pos.z,D=Math.hypot(dx,dz)||1;to={x:pos.x+dx/D*Math.max(0,D-.7),z:pos.z+dz/D*Math.max(0,D-.7),y:pos.y}}
 const g=nav.ground(to.x,to.z,to.y+.15);if(g<-1e8||nav.blocked(to.x,to.z,g))return;const q=nav.route({...pos},{...to,y:g});if(q&&len(q)>.2&&len(q)<40)follow(q)});
function pick(e){const b=gl.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),S.camera);const top=mode==='cut'&&level<2?FLOOR[level]+2.36:1e9;return ray.intersectObjects(Object.values(S.parts),true).find(h=>h.point.y<top&&!h.object.isInstancedMesh&&h.object.material.name!=='sky'&&!h.object.material.transparent&&seen(h.object))}
const seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
const typing=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||sheetsOpen();
addEventListener('keydown',e=>{if(typing(e)||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='Escape'){stopMeasure();return}const m={ArrowUp:'f',ArrowDown:'b',ArrowLeft:'l',ArrowRight:'r',KeyW:'f',KeyS:'b',KeyA:'l',KeyD:'r'}[e.code];if(e.key==='Shift')keys.run=1;if(!m||!S)return;e.preventDefault();keys[m]=1;keys[m+'a']=e.code.startsWith('Arrow');if(mode==='tour')setMode('walk');if(mode==='walk'){walkPath=null;way.setAttribute('d','');store.set('walked',1);hint(null)}});
addEventListener('keyup',e=>{const m={ArrowUp:'f',ArrowDown:'b',ArrowLeft:'l',ArrowRight:'r',KeyW:'f',KeyS:'b',KeyA:'l',KeyD:'r'}[e.code];if(m)keys[m]=0;if(e.key==='Shift')keys.run=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
let vf=0,vs=0;function walk(dt){if(walkPath){if(along(walkPath,dt,walkPath.sp)){walkPath=null;way.setAttribute('d','')}return}
 let f=(keys.f?1:0)-(keys.b?1:0),s=0;for(const[k,d]of[['l',-1],['r',1]])if(keys[k]){if(keys[k+'a'])view.yaw-=d*1.6*dt;else s+=d}const sp=keys.run?3.6:1.8;vf+=(f*sp-vf)*Math.min(1,dt*9);vs+=(s*sp-vs)*Math.min(1,dt*9);if(Math.abs(vf)+Math.abs(vs)<.01&&!f&&!s){vf=vs=0}
 const sx=Math.sin(view.yaw),cz=Math.cos(view.yaw),dx=(-sx*vf+cz*vs)*dt,dz=(-cz*vf-sx*vs)*dt,n=Math.ceil(Math.hypot(dx,dz)/.05)||0;let y=pos.gy??pos.y;for(let i=0;i<n;i++){let g=nav.step(pos.x+dx/n,pos.z,y);if(g!==null){pos.x+=dx/n;y=g}g=nav.step(pos.x,pos.z+dz/n,y);if(g!==null){pos.z+=dz/n;y=g}}if(!n)y=nav.ground(pos.x,pos.z,pos.y+.15);pos.gy=y;pos.y+=(y-pos.y)*Math.min(1,dt*10);if(!f&&!s)pos.gy=undefined}
function sync(){const c=S.camera;if(mode==='walk'||mode==='tour'){c.position.set(pos.x,pos.y+EYE,pos.z);c.rotation.set(view.pitch,view.yaw,0)}}

/* ---------- measuring ---------- */
const pts=[];function stopMeasure(){measuring=false;pts.length=0;gl.classList.remove('measure');$('#ruler').hidden=true;$('#line').style.display='none';if(hintKey==='h1'||hintKey==='h2')hint(null);$('#b-measure').setAttribute('aria-pressed',false)}
function addPoint(h){if(pts.length===2)pts.length=0;pts.push(h.point.clone());hint(pts.length===1?'h2':null)}
function drawRuler(){const on=measuring&&pts.length>0;$('#line').style.display=on?'block':'none';$('#ruler').hidden=!(on&&pts.length===2);if(!on)return;const w=gl.clientWidth,h=gl.clientHeight,c=S.camera;const inv=pts.map(p=>p.clone().applyMatrix4(c.matrixWorldInverse));if(inv.some(p=>p.z>-.05)){$('#line').style.display='none';$('#ruler').hidden=true;return}
 const q=pts.map(p=>{const v=p.clone().project(c);return[(v.x+1)/2*w,(1-v.y)/2*h]});const cs=$$('#line circle');cs.forEach((e,i)=>{const p=q[i]||q[0];e.setAttribute('cx',p[0]);e.setAttribute('cy',p[1])});$('#line path').setAttribute('d',q[1]?`M${q[0]}L${q[1]}`:'');if(q[1]){const d=pts[0].distanceTo(pts[1]),dy=Math.abs(pts[0].y-pts[1].y),r=$('#ruler');r.textContent=`\u2066${num(d)} m\u2069`+(dy>.05&&dy<d-.02?` (${t.height} \u2066${num(dy)} m\u2069)`:'');r.style.left=clamp((q[0][0]+q[1][0])/2,60,w-60)+'px';r.style.top=clamp((q[0][1]+q[1][1])/2,20,h-20)+'px'}}

/* ---------- drawings ---------- */
function showSheet(k,quiet){sheet=k;for(const b of $$('#sheets nav button'))b.setAttribute('aria-pressed',b.dataset.s===k);const i=$('#paper img');if(!quiet||i.src)i.src=`plans/${k}.webp`;i.alt=t.sides[k];$('#paper').classList.remove('big');$('#b-see').textContent=k.startsWith('plan')?t.seeplan:t.see}
$('#b-draw').onclick=()=>{showSheet(sheet);const d=$('#sheets');d.showModal?d.showModal():d.setAttribute('open','')};
// Safari before 15.4 has no <dialog>
const shut=()=>{const d=$('#sheets');d.close?d.close():d.removeAttribute('open')},sheetsOpen=()=>$('#sheets').hasAttribute('open');$('#b-close').onclick=shut;
$('#paper').onclick=e=>{const p=$('#paper'),i=p.firstElementChild,b=i.getBoundingClientRect(),fx=(e.clientX-b.left)/b.width,fy=(e.clientY-b.top)/b.height,big=p.classList.toggle('big');if(big)p.scrollTo(i.offsetWidth*fx-p.clientWidth/2,i.offsetHeight*fy-p.clientHeight/2)};
$('#b-see').onclick=()=>{shut();if(!S)return;if(sheet.startsWith('plan')){pickLevel(+sheet.slice(-1));return}const p=[6.2,4.7,38+34*Math.max(1,1.1/S.camera.aspect)],q=[p,[6.2,4.7,30]];setMode('walk');setMode('out');S.parts.near.visible=false;S.camera.fov=24;S.camera.position.set(...p);S.camera.updateProjectionMatrix();orbit.target.set(...q[1]);orbit.maxDistance=170;orbit.maxPolarAngle=1.6;orbit.update()};

/* ---------- bar ---------- */
$('#b-tour').onclick=()=>S&&startTour();$('#b-out').onclick=()=>S&&fade(outside);$('#b-walk').onclick=()=>{if(!S||mode==='walk')return;if(mode==='tour'){setMode('walk');return}fade(()=>{setMode('walk');place(byId['cour-avant']);sync();track()})};
$('#hour').oninput=e=>{$('#time output').textContent=hourText(+e.target.value);if(S){S.setTime(+e.target.value);lampBtn()}};const lampBtn=()=>$('#b-lights').setAttribute('aria-pressed',S.lampsOn);
$('#b-lights').onclick=()=>{if(S){S.setLamps(!S.lampsOn);lampBtn()}};const setF=k=>{S?.setFrame(k);for(const b of $$('#frame button'))b.setAttribute('aria-pressed',b.dataset.f===k)};for(const b of $$('#frame button'))b.onclick=()=>setF(b.dataset.f);
$('#b-measure').onclick=()=>{if(!S)return;if(measuring){stopMeasure();return}if(mode==='tour'){tour.paused=true;setMode('walk')}orbit.autoRotate=false;measuring=true;gl.classList.add('measure');hint('h1');buttons()};
const more=v=>{document.body.classList.toggle('more',v);$('#b-more').setAttribute('aria-expanded',document.body.classList.contains('more'))};$('#b-more').onclick=()=>more();for(const k of['#b-measure','#b-draw','#b-tour','#b-walk','#b-out','#b-full'])$(k).addEventListener('click',()=>more(false));
const wideText=()=>$('#b-full').textContent=document.body.classList.contains('wide')?t.plan:t.full;$('#b-full').onclick=()=>{document.body.classList.toggle('wide');wideText()};
for(const b of $$('#langs button'))b.onclick=()=>{lang=b.dataset.l;store.set('lang',lang);words()};narrow.addEventListener('change',()=>{drawPlan()});addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(byId[h]&&here?.id!==h)go(h)});

/* ---------- start ---------- */
$('#time output').textContent=hourText(10);setF('taupe');words();
(async()=>{try{const pr=$('#load progress');const s=await createScene(gl,v=>pr.value=v,R);S=s;s.resize();orbit=new OrbitControls(s.camera,gl);orbit.enableDamping=true;orbit.dampingFactor=.07;orbit.addEventListener('change',()=>{const o=orbit.target;o.set(clamp(o.x,-6,19),clamp(o.y,0,11),clamp(o.z,-4,44))});const h=location.hash.slice(1);mode='';outside();lampBtn();
 new ResizeObserver(()=>{s.resize();if(mode==='walk'||mode==='tour'){s.camera.fov=lens();s.camera.updateProjectionMatrix()}}).observe(gl);
 if(byId[h]){setMode('walk');place(byId[h]);track()}
 let last=performance.now(),n=0,acc=0,q=0;const frame=now=>{requestAnimationFrame(frame);const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;if(sheetsOpen()||document.hidden)return;
  if(mode==='tour'&&!tour.paused){if(tour.path){if(along(tour.path,dt,1.55)){tour.path=null;tour.hold=3.4}}else if((tour.hold-=dt)>0)view.yaw+=dt*.07*(tour.i%2?1:-1);else nextStop()}else if(mode==='walk')walk(dt);else if(orbit.enabled)orbit.update();
  sync();track();const inside=mode==='walk'||mode==='tour'?here:null;s.doors(mode==='walk'||mode==='tour'?pos:null,dt);s.reflectRoom(s.camera.position,inside?lvl():9);s.render(dt,inside);drawRuler();
  // steady frame rate: lower the resolution on slow machines
  if(raw<.5&&s.moving){acc+=raw;if(++n===24){const f=n/acc;if(q<3&&f<33){q++;s.setSlow([1,.82,.68,.55][q])}n=acc=0}}};requestAnimationFrame(frame);
 $('#load').classList.add('off');window.villa={setMode,nm,S,nav,pos,view,go,ROOMS,STOPS,tour,byId,get mode(){return mode},get here(){return here?.id},orbit}}
catch(e){console.error(e);$('#load p').textContent=t.fail;$('#load progress').hidden=true}})();
