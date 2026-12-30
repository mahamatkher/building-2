// Renderer, materials, sky, light and planting.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {createRefine} from './refine.js';
import {build,lmUV,rng,ROOMS,F1,F2,F3,C1,C2} from './model.js';

const clamp=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const FRAMES={taupe:[.97,.97,.97],white:[2.3,2.45,2.65],dark:[.42,.4,.4]};

export async function createScene(host,onProgress,R=build()){
 {const C=THREE.ShaderChunk,k='shadowmap_pars_fragment',i=C[k].indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),j=C[k].indexOf('#elif defined( SHADOWMAP_TYPE_VSM )',i);if(i>0&&j>i)C[k]=C[k].slice(0,i)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
 vec2 tx=1./shadowMapSize,q=shadowCoord.xy*shadowMapSize-.5,f=fract(q),o=(floor(q)+.5)*tx;float z=shadowCoord.z;shadow=mix(mix(texture2DCompare(shadowMap,o,z),texture2DCompare(shadowMap,o+vec2(tx.x,0.),z),f.x),mix(texture2DCompare(shadowMap,o+vec2(0.,tx.y),z),texture2DCompare(shadowMap,o+tx,z),f.x),f.y);
`+C[k].slice(j)}
 const light=matchMedia('(pointer:coarse)').matches||innerWidth<760;
 const renderer=new THREE.WebGLRenderer({antialias:false,stencil:false,powerPreference:'high-performance'});renderer.debug.checkShaderErrors=/localhost/.test(location.host)&&location.search==='?debug';
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.localClippingEnabled=true;host.appendChild(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.07,600);camera.rotation.order='YXZ';
 const cut=new THREE.Plane(new THREE.Vector3(0,-1,0),1e4),clip=[cut];

 /* ---------- downloads, with real progress ---------- */
 const PBR=['wall','paint','asphalt','paving','marblefloor','oakfloor','walnut','sand','clad'];// photo-scanned: colour, relief, gloss
 const TEX=[...PBR.flatMap(n=>[n,n+'_n',n+'_r']),'clouds','oak','oak_n','lawn','linen','linen_n','kilim','marble','pietra','rug','art1','art2','art3','light'];
 const GLB=['armchair','coffee','roundtable','side','console','pendant','plantpot','dining','vase','anthurium','fern','pachira','coco','curly','boug','grass','olive','shrub','reed','car'];
 let done=0;const total=TEX.length+GLB.length+2,step=()=>onProgress(++done/total*.86);
 const tl=new THREE.ImageBitmapLoader();tl.setOptions({imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});
 const aniso=Math.min(light?2:4,renderer.capabilities.getMaxAnisotropy());
 // Safari before 17 handles image bitmaps badly: plain images there, and wherever bitmaps fail
 const sv=/^((?!chrome|android).)*safari/i.test(navigator.userAgent)&&/Version\/(\d+)/.exec(navigator.userAgent),plain=!window.createImageBitmap||sv&&+sv[1]<17,il=new THREE.ImageLoader();
 const img=u=>plain?il.loadAsync(u):tl.loadAsync(u).catch(()=>il.loadAsync(u));
 const tex=n=>img(`tex/${n}.webp`).then(b=>{const t=new THREE.Texture(b);t.needsUpdate=true;t.flipY=b instanceof HTMLImageElement;if(n==='light'){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter}else if(n==='clouds'){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping}else{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;if(!/_[nr]$/.test(n))t.colorSpace=THREE.SRGBColorSpace}step();return[n,t]});
 const gl=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const[tx,gx,lj]=await Promise.all([Promise.all(TEX.map(tex)),fetch('props.json').then(r=>r.json()).then(j=>Promise.all(GLB.map(n=>gl.parseAsync(Uint8Array.from(atob(j[n]),c=>c.charCodeAt(0)).buffer,'').then(g=>{step();return[n,g.scene]})))),fetch('light.json').then(r=>r.json())]);step();
 const T=Object.fromEntries(tx),G3=Object.fromEntries(gx);await new Promise(r=>setTimeout(r));
 step();await new Promise(r=>setTimeout(r));

 /* ---------- light shared by every material ---------- */
 const U={uBake:{value:T.light},uSky:{value:new THREE.Color()},uSunB:{value:new THREE.Color()},uLamp:{value:new THREE.Color()},uLampX:{value:new THREE.Color()},uSc:{value:new THREE.Vector3(...lj.scale)},uRoom:{value:null},uRoomOn:{value:0},uBoxA:{value:new THREE.Vector3()},uBoxB:{value:new THREE.Vector3()},uBoxP:{value:new THREE.Vector3()},uMir:{value:null},uMirM:{value:new THREE.Matrix4()},uMirY:{value:0},uMirS:{value:0},uMirOn:{value:0}};
 const dummy=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);dummy.needsUpdate=true;U.uRoom.value=U.uMir.value=dummy;
 const OUT=new Set(['wall','clad','frame','yard','rooftile','terrace','stone','soil']);// outdoor finishes: their lamps are off by day
 function patch(m,probe){m.clippingPlanes=clip;const pv=probe==='v',ub=probe&&!pv?{value:probe}:null;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);if(OUT.has(m.name))s.uniforms.uLamp=U.uLampX;if(ub)s.uniforms.uProbe=ub;
   s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vWp;varying vec3 vWn;${pv?'attribute vec3 pv;varying vec3 vPv;':probe?'':'attribute vec2 lmuv;varying vec2 vLm;'}`).replace('#include <project_vertex>',`#include <project_vertex>\n{vec4 q=vec4(transformed,1.);vec3 qn=objectNormal;\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;qn=mat3(instanceMatrix)*qn;\n#endif\nvWp=(modelMatrix*q).xyz;vWn=mat3(modelMatrix)*qn;}${pv?'vPv=pv;':probe?'':'vLm=lmuv;'}`);
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vWp;varying vec3 vWn;uniform vec3 uSky,uSunB,uLamp,uSc,uBoxA,uBoxB,uBoxP;uniform float uRoomOn;uniform sampler2D uRoom,uMir;uniform mat4 uMirM;uniform float uMirY,uMirS,uMirOn;${pv?'varying vec3 vPv;':probe?'uniform vec3 uProbe[6];':'uniform sampler2D uBake;varying vec2 vLm;float bk(float k){float v=texture2D(uBake,vec2(vLm.x,1.-(vLm.y+k)/3.)).r;return v*v;}'}`)
    .replace('#include <lights_fragment_maps>',`
#if defined( RE_IndirectDiffuse )
 ${pv?'vec3 b=vPv;':probe?`vec3 pn=inverseTransformDirection(normal,viewMatrix),p2=pn*pn;vec3 b=p2.x*(pn.x>0.?uProbe[0]:uProbe[1])+p2.y*(pn.y>0.?uProbe[2]:uProbe[3])+p2.z*(pn.z>0.?uProbe[4]:uProbe[5]);`:'vec3 b=vec3(bk(0.),bk(1.),bk(2.))*uSc;'}
 irradiance+=PI*(b.x*uSky+b.y*uSunB+b.z*uLamp);
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
 {float oc=clamp(b.x*1.5-.12,0.,1.);vec3 refl=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*oc+irradiance*RECIPROCAL_PI*(1.-oc);
 #ifdef ROOMREFL
 if(uRoomOn>.5&&all(greaterThan(vWp,uBoxA-.3))&&all(lessThan(vWp,uBoxB+.3))){vec3 r=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);vec3 t=max((uBoxA-vWp)/r,(uBoxB-vWp)/r);float k=min(min(t.x,t.y),t.z);r=vWp+r*k-uBoxP;refl=textureCubeUV(uRoom,normalize(r),material.roughness).rgb;}

 if(uMirOn>.5&&abs(vWp.y-uMirY)<.03){vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix);vec4 q=uMirM*vec4(vWp,1.);vec2 k=q.xy/q.w*.5+.5;
  float a=fract(52.9829189*fract(dot(gl_FragCoord.xy+uMirS*5.588238,vec2(.06711056,.00583715)))),b2=fract(a*61.7+uMirS*.618034);float sp=material.roughness*material.roughness*.32*sqrt(-log(max(1e-3,a)));
  k+=vec2(-1.,1.)*wn.xz*.04+vec2(cos(b2*6.2832)*.45,sin(b2*6.2832))*sp;refl=min(texture2D(uMir,clamp(k,.002,.998)).rgb,vec3(12.));}
 #endif
 radiance+=refl;}
#endif`).replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor=clamp(gl_FragColor,0.,60.);')};m.customProgramCacheKey=()=>(pv?'v':probe?'p':'l')+(m.defines?.ROOMREFL||'');return m}

 /* ---------- materials ---------- */
 const rep=(n,s,rot)=>{const t=T[n].clone();t.repeat.set(1/s,1/s);if(rot)t.rotation=Math.PI/2;t.needsUpdate=true;return t};
 const S=(o,n)=>{const m=new THREE.MeshStandardMaterial(o);m.name=n;m.shadowSide=THREE.DoubleSide;return m},V2=k=>new THREE.Vector2(k,k);
 const pbr=(n,size,o={},rot)=>({map:rep(n,size,rot),normalMap:rep(n+'_n',size,rot),roughnessMap:rep(n+'_r',size,rot),roughness:1,...o});
 const plaster=pbr('wall',2.6,{normalScale:V2(1.1)}),inner=pbr('paint',1.8,{normalScale:V2(.45)});
 const DEF={
  wall:{...plaster,color:0xf3e4cb},clad:pbr('clad',2.8,{normalScale:V2(1.5)}),greytile:pbr('marblefloor',2.6,{roughness:.55,normalScale:V2(.5),color:new THREE.Color(.72,.72,.7)}),redwood:pbr('oakfloor',2.2,{roughness:.75,normalScale:V2(.7),color:new THREE.Color(1.02,.62,.44)}),teak:pbr('walnut',1.7,{roughness:.8,color:new THREE.Color(2,1.8,1.25)}),rooftile:pbr('paving',3.4,{color:new THREE.Color(.74,.74,.75)}),yard:pbr('paving',2.8,{color:new THREE.Color(.74,.73,.72)}),joint:{color:0x57453a,roughness:.7},paint:{...inner,color:0xf4efe6},ceil:{color:0xf8f5ef,roughness:.96},
  tile:{map:rep('marble',3.6),roughness:.34},stone:{color:0xb9b2a7,map:rep('marble',2),roughness:.55},marbleW:{map:rep('marble',1.6),roughness:.18},
  marblefloor:pbr('marblefloor',2.6,{roughness:.5,normalScale:V2(.5)}),oakfloor:pbr('oakfloor',2.2,{roughness:.8,normalScale:V2(.7)}),
  terrace:pbr('paving',2.4,{color:new THREE.Color(1.12,1.06,.98)}),paving:pbr('paving',2.8),
  frame:{map:rep('pietra',3.2),roughness:.3},fin:{color:0x322e2a,roughness:.55,metalness:.35},shutter:{color:0xeeeae3,roughness:.5},gate:{color:0xd9c3a0,roughness:.45},mark:{color:0xe8e4da,roughness:.9},near:{...plaster,color:0xe6dccb},cloth:{color:0x1f5a45,roughness:1,map:rep('linen',.5)},rubber:{color:0x202123,roughness:.85},carpaint:{color:0x9c1212,roughness:.22,metalness:.35},carglass:{color:0x0c1012,roughness:.05,metalness:.5},alloy:{color:0xb8babd,roughness:.3,metalness:.9},taillight:{color:0x7a0808,roughness:.15},oakfurn:{map:rep('oak',1.6),color:0xe6cfb0,roughness:.5},
  skirt:{color:0xe4dccf,roughness:.38},walnut:pbr('walnut',1.7,{roughness:.8}),walnutH:pbr('walnut',1.7,{roughness:.8},1),
  sand:pbr('sand',4),asphalt:pbr('asphalt',4),curb:{color:0xbfb8ac,roughness:.9},soil:{map:rep('sand',2),color:0xb08a62,roughness:1},
  earth:{...plaster,color:0xd9bb97},dark:{color:0x1b1a19,roughness:.45,metalness:.6},alu:{color:0x25272a,roughness:.4,metalness:.7},brass:{color:0xb58d52,roughness:.3,metalness:1},
  screen:{color:0x141414,roughness:.5,metalness:.5},glassdark:{color:0x1c2a2c,roughness:.05,metalness:.6},screenoff:{color:0x08090a,roughness:.12},mirror:{color:0xe8ecec,roughness:.04,metalness:1},ceramic:{color:0xf7f6f2,roughness:.14},
  rug:{map:rep('rug',1.3),color:0xe0cdb2,roughness:1},rugplain:{map:rep('rug',1.1),roughness:1},kilim:{map:rep('kilim',1.1),roughness:1},
  art1:{map:rep('art1',1)},art2:{map:rep('art2',1)},art3:{map:rep('art3',1)},
  led:{color:0xfff1dc,emissive:0xffc98c,emissiveIntensity:0,roughness:.6},lamp:{color:0xfffaf0,emissive:0xffdcae,emissiveIntensity:0,roughness:.6}};
 const fab=c=>({color:c,map:rep('linen',.45),normalMap:rep('linen_n',.45),normalScale:V2(1),roughness:1});
 Object.assign(DEF,{linen:fab(0xe3d8c8),linenW:fab(0xfaf6ee),linenG:fab(0x8c8a80),linenD:fab(0xb79f80),linenR:fab(0x8d4633),drape:{...fab(0xeae0d0),side:THREE.DoubleSide}});
 const glass=new THREE.MeshPhysicalMaterial({color:0xbfd0d0,roughness:.02,metalness:0,transparent:true,opacity:.16,depthWrite:false,envMapIntensity:1.6,specularIntensity:1});glass.clippingPlanes=clip;glass.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor=clamp(gl_FragColor,0.,60.);')};
 const roomy=new Set(['marblefloor','greytile','redwood','oakfloor','marbleW','mirror','ceramic']);const M={},allM=new Set([glass]);
 const mk=(k,probe)=>{const m=S(DEF[k]||{},k);if(roomy.has(k)&&!probe)m.defines={...m.defines,ROOMREFL:1};patch(m,probe);allM.add(m);return m};
 const mat=k=>M[k]||=(k==='glass'?glass:mk(k));

 /* ---------- the building: quads merged by material and part ---------- */
 const parts={},group=n=>parts[n]||=scene.add(new THREE.Group()).children.slice(-1)[0];const[LW,LH]=R.lm,buckets=new Map();
 for(const q of R.quads){if(q.proxy)continue;const k=q.mat+'|'+q.grp+'|'+q.cast;(buckets.get(k)||buckets.set(k,[]).get(k)).push(q)}
 const e1=new THREE.Vector3(),e2=new THREE.Vector3(),nn=new THREE.Vector3();
 for(const[k,l]of buckets){const[mk2,grp,cast]=k.split('|'),n=l.length,pos=new Float32Array(n*12),nor=new Float32Array(n*12),uv=new Float32Array(n*8),lm=new Float32Array(n*8),ix=new Uint32Array(n*6);const isArt=mk2.startsWith('art');
  l.forEach((q,i)=>{e1.subVectors(q.p[1],q.p[0]);e2.subVectors(q.p[2],q.p[0]);nn.crossVectors(e1,e2).normalize();const a=Math.abs(nn.x),b=Math.abs(nn.y),c=Math.abs(nn.z);
   for(let j=0;j<4;j++){const p=q.p[j],o=i*4+j;pos.set([p.x,p.y,p.z],o*3);nor.set([nn.x,nn.y,nn.z],o*3);uv.set(isArt?[[0,0],[1,0],[1,1],[0,1]][j]:a>.75?[p.z,p.y]:b>.6?[p.x,p.z]:c>.5?[p.x,p.y]:[p.z,p.y],o*2);const s=q.nolm?[1.5/LW,1.5/LH]:lmUV(q,j,LW,LH);lm.set(s,o*2)}
   ix.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('lmuv',new THREE.BufferAttribute(lm,2));g.setIndex(new THREE.BufferAttribute(ix,1));
  const m=new THREE.Mesh(g,mat(mk2));m.castShadow=cast==='true'&&!/^(paving|yard|sand|asphalt|curb|mark)$/.test(mk2);m.receiveShadow=mk2!=='glass';if(mk2==='glass')m.renderOrder=5;group(grp).add(m)}
 {const pre=new THREE.MeshBasicMaterial({colorWrite:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2,clippingPlanes:clip}),by={};for(const q of R.quads)if(!q.proxy&&q.mat!=='glass')(by[q.grp]||=[]).push(q);
  for(const k in by){const l=by[k],pos=new Float32Array(l.length*12),ix=new Uint32Array(l.length*6);l.forEach((q,i)=>{for(let j=0;j<4;j++)pos.set([q.p[j].x,q.p[j].y,q.p[j].z],i*12+j*3);ix.set([i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3],i*6)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(new THREE.BufferAttribute(ix,1));const m=new THREE.Mesh(g,pre);m.renderOrder=-5;m.userData.keep=true;group(k).add(m)}}
 step();await new Promise(r=>setTimeout(r));

 /* ---------- furniture and planting ---------- */
 let pi=0;const probe=()=>{const p=lj.probes[pi++],r=[];for(let i=0;i<6;i++)r.push(new THREE.Vector3(p[i*3],p[i*3+1],p[i*3+2]));return r};
 const movers=[];const far=[],PM={},join=[],pmat=k=>PM[k]||=mk(k,'v');for(const m of R.meshes){const pr=probe(),o=new THREE.Mesh(m.geo,m.mover||m.mat==='glass'?mk(m.mat,pr):pmat(m.mat));if(m.m)o.applyMatrix4(m.m);if(!m.mover&&m.mat!=='glass')join.push([o,pr,m.grp,m.at]);if(m.mover)movers.push({o,a:o.rotation.y,q:o.quaternion.clone(),t:0,...m.mover});o.castShadow=o.receiveShadow=true;group(m.grp).add(o)}
 const PALM={};// turn of single palms, where needed
 const lampMats=[],hung=[],SM=new Map();
 for(const p of R.props){const pr=probe(),src=G3[p.name];if(!src)continue;const o=src.clone(),c=SM;o.traverse(q=>{if(!q.isMesh)return;let m=c.get(q.material);if(!m){m=q.material.clone();m.envMapIntensity=1;if(m.alphaTest>0||m.transparent||p.plant&&!/pot|bark/i.test(m.name)){m.transparent=false;m.alphaTest=/^(olive|shrub|reed)$/.test(m.name)?.2:.45;m.side=THREE.DoubleSide;m.roughness=Math.max(.65,m.roughness)}
    if(p.name==='pendant'&&/glass|bulb|globe|lamp/i.test(m.name+q.name)){}patch(m,'v');allM.add(m);c.set(q.material,m)}q.material=m;q.castShadow=q.receiveShadow=true});
  if(p.name==='pendant'){// opal globe: light it
   let big=null,sz=0;o.traverse(q=>{if(q.isMesh){q.geometry.computeBoundingBox();const b=new THREE.Box3().setFromObject(q),v=(b.max.x-b.min.x)*(b.max.y-b.min.y);if(b.max.y<.8&&v>sz){sz=v;big=q}}});if(big&&!lampMats.includes(big.material)){big.material.emissive=new THREE.Color(0xffd9a8);big.material.emissiveMap=null;lampMats.push(big.material)}if(big)big.castShadow=false;o.position.set(p.x,p.y-1.17*p.s,p.z)}else o.position.set(p.x,p.y,p.z);
  if(p.name==='plantpot'){const d=new THREE.Mesh(new THREE.CircleGeometry(.2,20),pmat('soil'));d.rotation.x=-Math.PI/2;d.position.y=.31;o.add(d)}
  o.rotation.y=p.ry;o.scale.setScalar(p.s);group(p.grp).add(o);join.push([o,pr,p.grp,[p.x,p.y+.3,p.z],p.name==='pendant'])}
 // the car: Land Cruiser 200 V8
 {const o=G3.car,pr=lj.car.map(a=>new THREE.Vector3(...a));const c=new Map();o.traverse(q=>{if(!q.isMesh)return;let m=c.get(q.material);if(!m){const a=q.material,k=a.name;m=k==='body'?new THREE.MeshPhysicalMaterial({color:0xf2f2ef,roughness:.42,metalness:.05,clearcoat:1,clearcoatRoughness:.03}):k==='glass'?new THREE.MeshPhysicalMaterial({color:0x0a0d0e,roughness:.02,transparent:true,opacity:.82,envMapIntensity:1.5}):a.clone();m.name=k;if(k==='Material__1389'){m.color.set(0xc4c6c8);m.metalness=.9;m.roughness=.2}else if(/^(windows|tinted_window)$/.test(k)){m.roughness=.03;m.opacity=.86;m.depthWrite=false}else if(k==='Material__1498'){m.roughness=.04;m.color.set(0xffffff);m.opacity=.22}m.side=THREE.DoubleSide;m.shadowSide=THREE.DoubleSide;patch(m,pr);allM.add(m);c.set(a,m)}q.material=m;q.castShadow=q.receiveShadow=true});o.position.set(...R.car.p);o.rotation.y=R.car.ry;group('annex').add(o)}
 // palms, bougainvillea and lawn: real plants (scans and photo-textured models)
 {const HT={};for(const n of['coco','curly']){const b=new THREE.Box3().setFromObject(G3[n]);HT[n]=b.max.y-b.min.y}
  const wild=(n,pr,at,ry,k,sx=1)=>{const o=G3[n].clone();o.traverse(q=>{if(!q.isMesh)return;let m=SM.get(q.material);if(!m){m=q.material.clone();m.envMapIntensity=.6;if(m.alphaTest>0||m.transparent){m.transparent=false;m.alphaTest=m.name==='boug'?.2:.42;m.side=THREE.DoubleSide}patch(m,'v');allM.add(m);SM.set(q.material,m)}q.material=m;q.castShadow=q.receiveShadow=true});o.position.set(...at);o.rotation.y=ry;o.scale.multiply(new THREE.Vector3(k*sx,k,k));group('site').add(o);join.push([o,pr,'site',at])};
  for(const[x,y,z,h,lean,seed]of R.palms){const pr=probe(),big=h>7;wild(big?'coco':'curly',pr,[x,y,z],PALM[seed]??seed*1.7,big?h*1.12/HT.coco:h*1.05/HT.curly)}
  for(const[x,z,y,seed]of R.climbers){const pr=probe(),q=x<8?1:-1,k=.95+.1*(seed%3);wild('boug',pr,[x-.1*q,y+.42,z],q*Math.PI/2,k,seed%2?1:-1);wild('boug',pr,[x-.16*q,y+.3,z+.75],q*Math.PI/2,k*.8,seed%2?-1:1)}
  for(const[x0,z0,x1,z1,y]of R.lawn){const r=rng(5),mt=new THREE.Matrix4(),qt=new THREE.Quaternion(),e=new THREE.Euler(),col=new THREE.Color(),st=light?.26:.17;let src=null;G3.grass.updateWorldMatrix(true,true);G3.grass.traverse(q=>{if(q.isMesh)src=q});const m=src.material.clone();m.transparent=false;m.alphaTest=.35;m.side=THREE.DoubleSide;patch(m,[.5,.5,.62,.5,.5,.5].map(v=>new THREE.Vector3(v,.1,.06)));allM.add(m);
  const nx=Math.floor((x1-x0)/st),nz=Math.floor((z1-z0)/st),im=new THREE.InstancedMesh(src.geometry,m,nx*nz);let i=0;for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){e.set(0,r()*6.283,0);qt.setFromEuler(e);const k=.7+r()*.25,gx=x0+.1+(a+.5+(r()-.5)*.3)*(x1-x0-.2)/nx,gz=z0+.1+(b+.5+(r()-.5)*.3)*(z1-z0-.2)/nz;if(R.steps.some(q=>gx>q[0]-.09&&gx<q[2]+.09&&gz>q[1]-.07&&gz<q[3]+.07))continue;mt.compose(new THREE.Vector3(gx,y-.004,gz),qt,new THREE.Vector3(k,k,k)).multiply(src.matrixWorld);im.setMatrixAt(i,mt);im.setColorAt(i,col.setScalar(.8+r()*.3));i++}
  im.count=i;im.receiveShadow=true;group('L1').add(im);
  const gm=S({map:rep('lawn',1.5),color:new THREE.Color(.62,.95,.42),roughness:1},'turf');patch(gm,[.5,.5,.62,.5,.5,.5].map(v=>new THREE.Vector3(v,.1,.06)));allM.add(gm);const gp=new THREE.PlaneGeometry(x1-x0,z1-z0),gu=gp.attributes.uv;for(let i=0;i<4;i++)gu.setXY(i,gu.getX(i)*(x1-x0),gu.getY(i)*(z1-z0));const gr=new THREE.Mesh(gp,gm);gr.rotation.x=-Math.PI/2;gr.position.set((x0+x1)/2,y+.012,(z0+z1)/2);gr.receiveShadow=true;group('L1').add(gr)}}
 // objects of one room that share a material become one object
 {const rmIn=new Set(ROOMS.filter(r=>!r.out&&r.l<2&&r.id!=='salon-hommes').map(r=>r.id)),cells=new Map(),v=new THREE.Vector3(),w=new THREE.Vector3(),N3=new THREE.Matrix3();
  for(const[o,pr,grp,at,hang]of join){o.updateWorldMatrix(true,true);const l=at[1]<F1-.1?0:at[1]<F1+3.2?0:at[1]<F2+3.2?1:2,rm=ROOMS.find(r=>r.l===l&&at[0]>=r.r[0]&&at[0]<=r.r[2]&&at[2]>=r.r[1]&&at[2]<=r.r[3]),cell=rm?rm.id:'x'+Math.floor(at[0]/9)+','+Math.floor(at[2]/9)+','+l;
   o.traverse(q=>{if(q.isMesh){const k=[q.material.uuid,grp,cell,hang?1:0,q.castShadow?1:0].join('|');(cells.get(k)||cells.set(k,[]).get(k)).push([q,pr])}});o.parent.remove(o)}
  for(const[k,l]of cells){let nv=0,ni=0;for(const[q]of l){const g=q.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
   const P=new Float32Array(nv*3),N=new Float32Array(nv*3),UV=new Float32Array(nv*2),B=new Float32Array(nv*3),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let a=0,b=0;
   for(const[q,pr]of l){const g=q.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,M=q.matrixWorld;N3.getNormalMatrix(M);
    for(let i=0;i<p.count;i++){const j=a+i;v.fromBufferAttribute(p,i).applyMatrix4(M).toArray(P,j*3);w.fromBufferAttribute(n,i).applyMatrix3(N3).normalize().toArray(N,j*3);if(u){UV[j*2]=u.getX(i);UV[j*2+1]=u.getY(i)}
     const X=pr[w.x>0?0:1],Y=pr[w.y>0?2:3],Z=pr[w.z>0?4:5],x=w.x*w.x,y=w.y*w.y,z=w.z*w.z;B[j*3]=x*X.x+y*Y.x+z*Z.x;B[j*3+1]=x*X.y+y*Y.y+z*Z.y;B[j*3+2]=x*X.z+y*Y.z+z*Z.z}
    const c=g.index?g.index.count:p.count;for(let i=0;i<c;i++)I[b+i]=a+(g.index?g.index.getX(i):i);if(M.determinant()<0)for(let i=0;i<c;i+=3){const t=I[b+i];I[b+i]=I[b+i+1];I[b+i+1]=t}a+=p.count;b+=c}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(UV,2));g.setAttribute('pv',new THREE.BufferAttribute(B,3));g.setIndex(new THREE.BufferAttribute(I,1));
   const f=k.split('|'),m=new THREE.Mesh(g,l[0][0].material);m.castShadow=f[4]==='1';m.receiveShadow=true;m.name=f[2];group(f[1]).add(m);if(rmIn.has(f[2])){g.computeBoundingSphere();far.push(m)}if(f[3]==='1')hung.push(m)}}

 /* ---------- black walls where the house is cut open ---------- */
 const cutGroup=new THREE.Group();cutGroup.visible=false;scene.add(cutGroup);const CUT=[F1+2.35,F2+2.35,1e4];
 [0,1].forEach(l=>{const a=[];for(const[k,p]of R.wallRects)if(k===l){const A=(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0]),q=A>0?[...p].reverse():p;for(const i of[0,1,2,0,2,3])a.push(q[i][0],0,q[i][1])};const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x161413}));m.position.y=CUT[l]+.002;m.userData.l=l;cutGroup.add(m)});
 function showLevel(l){// 0, 1: cut open at that floor; 2: whole house
  cut.constant=CUT[l];cutGroup.visible=l<2;for(const o of hung)o.visible=l>1;cutGroup.children.forEach(m=>m.visible=m.userData.l===l);renderer.shadowMap.needsUpdate=true;for(const m of allM)m.clipShadows=l<2}

 /* ---------- sky and sun ---------- */
 const skyU={zen:{value:new THREE.Color()},hor:{value:new THREE.Color()},gnd:{value:new THREE.Color()},sunC:{value:new THREE.Color()},sunD:{value:new THREE.Vector3(0,1,0)},st:{value:0},cl:{value:T.clouds}};
 const skyM=new THREE.ShaderMaterial({uniforms:skyU,side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=vec4(p.xy,p.w*.999999,p.w);}',
  fragmentShader:`varying vec3 d;uniform vec3 zen,hor,gnd,sunC,sunD;uniform float st;uniform sampler2D cl;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 v=normalize(d);float y=v.y;vec3 c=mix(hor,zen,pow(clamp(y,0.,1.),.52));float s=max(dot(v,sunD),0.);c+=sunC*(pow(s,6.)*.10+pow(s,60.)*.35+smoothstep(.99985,.99994,s)*30.);
  if(y>0.){vec2 k=vec2(atan(v.x,-v.z)/6.2831853+.5,asin(min(y,1.))/1.5707963);vec2 g0=texture2D(cl,k).rg;float m=g0.r*smoothstep(.0,.08,y);vec3 lit=hor*.55+zen*.25+sunC*(.42+.5*pow(s,5.)),shd=hor*.42+zen*.35+sunC*.08;c=mix(c,mix(shd,lit,g0.g),m*.92);
   vec3 q=v*330.;vec3 g=floor(q);float r=h(g.xy+g.z*7.3);c+=st*step(.9972,r)*smoothstep(.45,.1,length(fract(q)-.5))*vec3(.9,.95,1.)*(.3+r*r)*smoothstep(0.,.25,y);}
  else c=mix(hor,gnd,smoothstep(-.05,-.7,y));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),skyM);dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);
 const envS=new THREE.Scene(),skyE=skyM.clone();skyE.uniforms=skyU;skyE.toneMapped=false;envS.add(new THREE.Mesh(dome.geometry,skyE));const pm=new THREE.PMREMGenerator(renderer);let envRT=null;
 const sun=new THREE.DirectionalLight(0xffffff,1);sun.castShadow=true;sun.shadow.mapSize.setScalar(2048);Object.assign(sun.shadow.camera,{left:-29,right:29,top:27,bottom:-27,near:20,far:150});sun.shadow.bias=-.0002;sun.shadow.normalBias=.03;sun.shadow.radius=2.2;sun.target.position.set(6.2,2,20);scene.add(sun,sun.target);
 // elevation, zenith, horizon, sun colour, sun strength
 const K=[[-14,[.012,.02,.055],[.04,.05,.095],[1,.4,.2],0],[-5,[.02,.035,.1],[.2,.12,.13],[1,.42,.2],0],[0,[.08,.14,.32],[.86,.42,.22],[1,.42,.16],.35],[7,[.15,.27,.55],[.98,.72,.48],[1,.62,.34],2],[22,[.11,.29,.74],[.72,.78,.84],[1,.83,.64],3.6],[65,[.1,.28,.78],[.64,.77,.94],[1,.94,.86],4.4]];
 const st={hour:10,day:1,lamps:0,exposure:1,target:1};let envDirty=true,lampsOn=null;
 function setTime(h){st.hour=h;const H=(h-12)*.2618,la=.211,de=-.262,al=Math.asin(Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(H)),el=al*57.2958;const D=skyU.sunD.value.set(-Math.cos(de)*Math.sin(H),Math.sin(al),-(Math.sin(de)*Math.cos(la)-Math.cos(de)*Math.sin(la)*Math.cos(H))).normalize();
  let i=0;while(i<K.length-2&&el>K[i+1][0])i++;const a=K[i],b=K[i+1],t=clamp((el-a[0])/(b[0]-a[0]),0,1),L=(c,k)=>c.setRGB(...a[k].map((v,j)=>v+(b[k][j]-v)*t));L(skyU.zen.value,1);L(skyU.hor.value,2);L(skyU.sunC.value,3);const I=a[4]+(b[4]-a[4])*t;
  sun.color.copy(skyU.sunC.value);sun.intensity=I;skyU.sunC.value.multiplyScalar(Math.min(1,I));sun.position.copy(sun.target.position).addScaledVector(D,80);st.day=sm(-6,6,el);skyU.st.value=1-sm(-10,-4,el);
  U.uSky.value.copy(skyU.zen.value).lerp(skyU.hor.value,.42).multiplyScalar(1.12);skyU.gnd.value.setRGB(.46,.36,.25).multiply(U.uSky.value.clone().multiplyScalar(1).add(new THREE.Color().copy(sun.color).multiplyScalar(I*.16*Math.max(0,D.y))));
  U.uSunB.value.copy(sun.color).multiplyScalar(I/1);st.auto=.3+.7*(1-sm(1,9,el));applyLamps();scene.fog=new THREE.Fog(skyU.hor.value.clone().lerp(skyU.zen.value,.12),60,330);envDirty=true;renderer.shadowMap.needsUpdate=true;roomKey=null}
 function applyLamps(){const n=st.lamps=lampsOn===null?st.auto:lampsOn?1:0;const day=st.day;U.uLamp.value.setRGB(1,.8,.58).multiplyScalar(n*(1.15+.35*day));U.uLampX.value.copy(U.uLamp.value).multiplyScalar(lampsOn===null?clamp((st.auto-.3)/.7,0,1)/Math.max(n,.01):1);const e=n*(1.5+1.5*day);M.led&&(M.led.emissiveIntensity=e);M.lamp&&(M.lamp.emissiveIntensity=e*1.4);for(const m of lampMats)m.emissiveIntensity=n*(1+day);roomKey=null}
 function setLamps(v){lampsOn=v;applyLamps()}
 function refreshEnv(){envRT?.dispose();envRT=pm.fromScene(envS,0,.1,10);scene.environment=envRT.texture;envDirty=false}

 /* ---------- reflections of the room you are standing in ---------- */
 let roomKey=null,todo=-1,faceSet=false;const roomC=new Map();const cubeRT=new THREE.WebGLCubeRenderTarget(128,{type:THREE.HalfFloatType}),cubeCam=new THREE.CubeCamera(.1,120,cubeRT);scene.add(cubeCam);
 const RC=[C1,C2];function roomAt(p,l){for(const r of ROOMS)if(r.l===l&&p.x>=r.r[0]&&p.x<=r.r[2]&&p.z>=r.r[1]&&p.z<=r.r[3])return r;return null}
 function reflectRoom(p,l){const r=l<2?roomAt(p,l):null,key=r&&!r.out?r.id+'|'+st.hour+'|'+st.lamps+'|'+mat('frame').color.getHex():null;if(key===roomKey)return;roomKey=key;todo=-1;if(!key){U.uRoomOn.value=0;return}
  const y0=[F1,F2][l],a=r.r;U.uRoomOn.value=0;U.uBoxA.value.set(a[0],y0,a[1]);U.uBoxB.value.set(a[2],RC[l],a[3]);U.uBoxP.value.set((a[0]+a[2])/2,y0+1.5,(a[1]+a[3])/2);cubeCam.position.copy(U.uBoxP.value);const c=roomC.get(key);if(c){U.uRoom.value=c.texture;U.uRoomOn.value=1}else todo=0}
 function roomStep(){if(todo<0)return false;const tm=renderer.toneMapping,rt=renderer.getRenderTarget();
  if(todo<6){if(!faceSet){faceSet=true;cubeCam.coordinateSystem=renderer.coordinateSystem;cubeCam.updateCoordinateSystem()}cubeCam.updateMatrixWorld(true);renderer.toneMapping=THREE.NoToneMapping;renderer.setRenderTarget(cubeRT,todo);renderer.clear();renderer.render(scene,cubeCam.children[todo]);renderer.toneMapping=tm;todo++}
  else{const r=pm.fromCubemap(cubeRT.texture);roomC.set(roomKey,r);if(roomC.size>8){const[k,o]=roomC.entries().next().value;o.dispose();roomC.delete(k)}U.uRoom.value=r.texture;U.uRoomOn.value=1;todo=-1}
  renderer.setRenderTarget(rt);return true}

 /* ---------- finishes ---------- */
 function setFrame(k){mat('frame').color.setRGB(...FRAMES[k]);roomKey=null}
 /* ---------- doors open when somebody is near ---------- */
 const upY=new THREE.Vector3(0,1,0),dq=new THREE.Quaternion();let doorRev=0,doorOld=0;function doors(p,dt){let ch=false;for(const d of movers){const want=p&&Math.hypot(p.x-d.at[0],p.z-d.at[1])<d.r&&p.y<3?1:0;if(d.t===want)continue;d.t=want>d.t?Math.min(1,d.t+dt*1.1):Math.max(0,d.t-dt*.8);const e=d.t*d.t*(3-2*d.t);d.o.quaternion.copy(d.q).multiply(dq.setFromAxisAngle(upY,d.swing*e));ch=true}if(ch)doorRev++;else if(doorRev!==doorOld){doorOld=doorRev;renderer.shadowMap.needsUpdate=true}}

 /* ---------- exposure: mean light of each room, from the baked probes ---------- */
 const DARK={};
 const mean={},spots=[...R.meshes.map(m=>m.at),...R.props.map(p=>[p.x,p.y+.3,p.z])];for(const r of ROOMS){const c=[0,0,0];let n=0;spots.forEach((p,i)=>{const l=p[1]<C1+.1?0:p[1]<C2+.1?1:2;if(l!==r.l||p[0]<r.r[0]||p[0]>r.r[2]||p[2]<r.r[1]||p[2]>r.r[3])return;n++;const q=lj.probes[i];for(let k=0;k<18;k++)c[k%3]+=q[k]/6});mean[r.id]=n?c.map(v=>v/n):[.1,.04,.25]}
 const lum=c=>c.r*.3+c.g*.59+c.b*.11,expo=r=>{const m=mean[r.id];return clamp((DARK[r.id]||.5)/(m[0]*lum(U.uSky.value)+m[1]*lum(U.uSunB.value)+m[2]*lum(U.uLamp.value)+.02),.9,9)};
 /* ---------- output ---------- */
 let composer=null,bloom=null;{composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:2}));composer.addPass(new RenderPass(scene,camera));bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.2,.5,1);composer.addPass(bloom);composer.addPass(new OutputPass())}
 // the canvas always has full resolution; while moving, slow machines draw fewer points
 const MOVE=light?.55e6:.8e6,STILL=light?1.1e6:1.8e6;let slow=1,ratio=1;
 const fine=createRefine({renderer,scene,camera,sun,U,dummy,samples:light?16:24}),show=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}));
 const src=new ShaderPass(new THREE.ShaderMaterial({uniforms:{s:{value:null}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D s;void main(){gl_FragColor=texture2D(s,u);}'}),'none');src.uniforms.s.value=fine.texture;show.addPass(src);const bloom2=new UnrealBloomPass(new THREE.Vector2(4,4),.2,.5,1);show.addPass(bloom2);show.addPass(new OutputPass());
 function resize(){const w=host.clientWidth||1,h=host.clientHeight||1,area=w*h,FULL=Math.min(devicePixelRatio,2,Math.sqrt(STILL/area)),cr=FULL;ratio=Math.min(FULL,Math.sqrt(MOVE/area)*slow);renderer.setPixelRatio(cr);renderer.setSize(w,h,false);if(composer){composer.setPixelRatio(ratio);composer.setSize(w,h)}show.setPixelRatio(cr);show.setSize(w,h);fine.size(w*cr,h*cr);camera.aspect=w/h;camera.updateProjectionMatrix();key=''}
 function setSlow(k){slow=k;const w=host.clientWidth||1,h=host.clientHeight||1;ratio=Math.min(renderer.getPixelRatio(),Math.sqrt(MOVE/(w*h))*slow);composer.setPixelRatio(ratio);key=''}
 const gc=renderer.getContext();let fence=null;const mark=()=>{fence=gc.fenceSync(gc.SYNC_GPU_COMMANDS_COMPLETE,0);gc.flush()};
 let wasOut=false,key='',still=0,fresh=0,rest=false;const floorOf=(inside,p)=>{if(!inside||inside.out)return null;const y=[F1,F2][inside.l];return y!==undefined&&p.y>y+.3?y:null};
 const quick=()=>{bloom.enabled=!light&&st.day<.6;bloom.strength=.05+.2*(1-st.day);composer.render()};
 const finish=()=>{bloom2.enabled=st.day<.95||!light;bloom2.strength=.06+.2*(1-st.day);show.render()};
 function render(dt,inside){if(envDirty)refreshEnv();st.target=inside&&!inside.out?expo(inside):THREE.MathUtils.lerp(2.1,.82,st.day)*(cutGroup.visible?1.4:1);st.exposure+=(st.target-st.exposure)*Math.min(1,dt*4);if(Math.abs(st.target-st.exposure)<.02)st.exposure=st.target;renderer.toneMappingExposure=st.exposure;
  camera.updateMatrixWorld();if(!inside){const open=cutGroup.visible;for(const m of far)m.visible=(open||m.geometry.boundingSphere.center.distanceToSquared(camera.position)<576)&&(cut.constant>99||!hung.includes(m))}else if(wasOut)for(const m of far)m.visible=true;wasOut=!inside;const k=[...camera.matrixWorld.elements,camera.fov].map(v=>v.toFixed(4)).join()+st.hour+st.lamps+roomKey+cut.constant+mat('frame').color.getHex()+st.exposure.toFixed(3)+parts.near?.visible+doorRev;
  if(k!==key||renderer.shadowMap.needsUpdate&&!fine.n){key=k;still=0;fresh=0;fine.reset();quick();return}
  still+=dt;if(still<.35){if(fresh<2){fresh++;quick()}return}
  // one step at a time, and only when the graphics chip has finished the last one: moving again is never held up
  if(fence){if(gc.getSyncParameter(fence,gc.SYNC_STATUS)!==gc.SIGNALED)return;gc.deleteSync(fence);fence=null}
  if(todo<0&&fine.n>=fine.samples||(rest=!rest))return;if(roomStep()){mark();return}
  if(fine.n>=fine.samples)return;fine.sample(floorOf(inside,camera.position));if(fine.n===6||fine.n===12||fine.n===fine.samples)finish();mark()}
 // finished picture at once (used for the test pictures)
 function renderStill(n,inside){while(roomStep());fine.reset();for(let i=0;i<n;i++)fine.sample(floorOf(inside,camera.position));finish()}
 pm.compileCubemapShader();showLevel(2);setTime(10);refreshEnv();onProgress(.9);
 // build all shaders side by side instead of one after the other
 if(composer)renderer.setRenderTarget(composer.renderTarget1);await new Promise(r=>setTimeout(r));
 // (one clipped triangle first: compile() reuses the clipping count of the last draw)
 {const q=new THREE.Scene(),m=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({clippingPlanes:[cut]}));m.frustumCulled=false;q.add(m);renderer.render(q,camera)}
 const ready=renderer.compileAsync(scene,camera);renderer.setRenderTarget(null);await ready;onProgress(1);
 return{renderStill,fine,THREE,R,scene,camera,renderer,render,resize,setTime,setLamps,setFrame,doors,showLevel,setSlow,reflectRoom,roomAt,state:st,light,parts,get lampsOn(){return st.lamps>.5},get moving(){return !still}}}
