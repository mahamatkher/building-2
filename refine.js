// When the view stands still, the picture is built up from many slightly different frames:
// smooth edges, soft sun shadows, contact shadows in the corners, true reflections in polished floors.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';

const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b)}return r};

export function createRefine({renderer,scene,camera,sun,U,dummy,samples=48}){
 let w=0,h=0,n=0,busy=false;const H=THREE.HalfFloatType;
 const col=new THREE.WebGLRenderTarget(4,4,{type:H,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});
 const sum=new THREE.WebGLRenderTarget(4,4,{type:THREE.FloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false}),sum2=sum.clone();let A=sum,B=sum2;
 const mir=new THREE.WebGLRenderTarget(4,4,{type:H,generateMipmaps:false}),mcam=new THREE.PerspectiveCamera(),M4=new THREE.Matrix4();mcam.matrixAutoUpdate=false;
 const add=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{c:{value:col.texture},d:{value:col.depthTexture},p:{value:sum.texture},n:{value:0},iP:{value:new THREE.Matrix4()},P:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},R:{value:.7},ao:{value:1}},vertexShader:VS,
  fragmentShader:`varying vec2 u;uniform sampler2D c,d,p;uniform float n,R,ao;uniform mat4 iP,P;uniform vec2 px;
  float hh(vec2 q){return fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));}
  vec3 at(vec2 q){vec4 v=iP*vec4(vec3(q,texture2D(d,q).r)*2.-1.,1.);return v.xyz/v.w;}
  void main(){vec3 a=min(texture2D(c,u).rgb,vec3(24.));float z=texture2D(d,u).r,o=0.;
   if(z<1.&&ao>0.){vec3 v=at(u),l=at(u-vec2(px.x,0.)),r=at(u+vec2(px.x,0.)),b=at(u-vec2(0.,px.y)),t=at(u+vec2(0.,px.y));
    vec3 dx=abs(l.z-v.z)<abs(r.z-v.z)?v-l:r-v,dy=abs(b.z-v.z)<abs(t.z-v.z)?v-b:t-v,N=normalize(cross(dx,dy));if(dot(N,v)>0.)N=-N;
    float s0=hh(gl_FragCoord.xy+n*5.588238),s1=hh(gl_FragCoord.yx+n*7.31+17.);
    for(int i=0;i<8;i++){float f=(float(i)+s0)/8.,g=fract(s1+float(i)*.618034),th=6.2831853*g,cz=1.-2.*fract(s0*7.13+float(i)*.7548777);vec3 dir=normalize(N*1.001+vec3(sqrt(max(0.,1.-cz*cz))*vec2(cos(th),sin(th)),cz));
     vec3 q=v+N*.012+dir*R*f*f;vec4 e=P*vec4(q,1.);vec2 k=e.xy/e.w*.5+.5;if(k.x<0.||k.x>1.||k.y<0.||k.y>1.)continue;float y=at(k).z,g2=y-q.z;if(g2>.006)o+=1.-smoothstep(R*.6,R*1.6,g2);}
    o=o/8.;float lum=dot(a,vec3(.3,.59,.11));a*=1.-ao*o*mix(1.,.55,smoothstep(.6,2.5,lum));}
   gl_FragColor=vec4(a+(n>.5?texture2D(p,u).rgb:vec3(0.)),1.);}`}));
 const out=new FullScreenQuad(new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{s:{value:null},n:{value:1}},vertexShader:VS,fragmentShader:'varying vec2 u;uniform sampler2D s;uniform float n;void main(){gl_FragColor=vec4(texture2D(s,u).rgb/n,1.);}'}));
 const avg=new THREE.WebGLRenderTarget(4,4,{type:H,depthBuffer:false});
 function size(W,Hh){W=Math.round(W);Hh=Math.round(Hh);if(W===w&&Hh===h)return;w=W;h=Hh;for(const t of[col,sum,sum2,avg])t.setSize(w,h);mir.setSize(Math.ceil(w*.45),Math.ceil(h*.45));n=0}
 const V=()=>new THREE.Vector3(),a1=V(),a2=V(),sp=V(),sd=V(),pl=new THREE.Plane(),q=new THREE.Vector4(),cp=new THREE.Vector4();
 const flip=new THREE.Matrix4();
 // the room seen from below its own floor
 function mirror(y,seed){flip.set(1,0,0,0, 0,-1,0,2*y, 0,0,1,0, 0,0,0,1);
  // mirrored view that keeps its handedness: mirror the world, then flip the picture left to right
  const cw=camera.matrixWorld;mcam.matrixWorld.copy(flip).multiply(cw).multiply(new THREE.Matrix4().makeScale(-1,1,1));mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert();mcam.matrix.copy(mcam.matrixWorld);mcam.matrixWorldAutoUpdate=false;
  const P=mcam.projectionMatrix.copy(camera.projectionMatrix);P.elements[8]*=-1;const PF=P.clone();
  // everything under the floor is cut away
  pl.set(new THREE.Vector3(0,1,0),-(y+.004)).applyMatrix4(mcam.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const e=P.elements;q.set((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;mcam.projectionMatrixInverse.copy(P).invert();
  U.uMirOn.value=0;U.uMir.value=dummy;renderer.setRenderTarget(mir);renderer.clear();renderer.render(scene,mcam);
  U.uMir.value=mir.texture;U.uMirM.value.copy(PF).multiply(mcam.matrixWorldInverse);U.uMirY.value=y;U.uMirS.value=seed;U.uMirOn.value=1}
 function sample(floorY,ao=1){busy=true;const rt=renderer.getRenderTarget(),u=add.material.uniforms,i=n+1;
  camera.setViewOffset(w,h,halton(i,2)-.5,halton(i,3)-.5,w,h);camera.updateMatrixWorld();
  sp.copy(sun.position);sd.copy(sp).sub(sun.target.position).normalize();a1.set(0,1,0).cross(sd).normalize();a2.crossVectors(sd,a1);const r=.55*Math.sqrt(halton(i,5)),t=halton(i,7)*6.2832;sun.position.addScaledVector(a1,r*Math.cos(t)).addScaledVector(a2,r*Math.sin(t));
  if(sun.intensity>0&&n%3===0)renderer.shadowMap.needsUpdate=true;
  if(floorY!=null)mirror(floorY,n);
  renderer.setRenderTarget(col);renderer.clear();renderer.render(scene,camera);U.uMirOn.value=0;U.uMir.value=dummy;
  u.n.value=n;u.p.value=A.texture;u.P.value.copy(camera.projectionMatrix);u.iP.value.copy(camera.projectionMatrixInverse);u.px.value.set(1/w,1/h);u.ao.value=ao;renderer.setRenderTarget(B);add.render(renderer);[A,B]=[B,A];n++;
  sun.position.copy(sp);camera.clearViewOffset();out.material.uniforms.s.value=A.texture;out.material.uniforms.n.value=n;renderer.setRenderTarget(avg);out.render(renderer);renderer.setRenderTarget(rt);busy=false}
 return{size,sample,reset(){if(n)renderer.shadowMap.needsUpdate=true;n=0},get n(){return n},samples,texture:avg.texture}}
