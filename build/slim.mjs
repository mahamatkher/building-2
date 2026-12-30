// lighter furniture and plants: node slim.mjs <props.json in> ; writes ../app/props.json
import fs from 'fs';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {weld,simplifyPrimitive,meshopt,prune,dequantize} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
await MeshoptEncoder.ready;await MeshoptDecoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
// target triangles per material
const WANT={modern_wooden_cabinet:1600,round_wooden_table_01:1500,ceramic_vase_01:1500,side_table_01:700,modern_coffee_table_01:1100,coffee_table_round_01:1100,modern_arm_chair_01_legs:1300,modern_arm_chair_01_pillow:1100,modern_ceiling_lamp_01_glass:1000,potted_plant_02_pot:700,potted_plant_02_leaves:3200,pachira_aquatica_01_bark:600,pachira_aquatica_01_leaves:3800,fern_02:1300,anthurium_botany_01:1300};
const j=JSON.parse(fs.readFileSync(process.argv[2])),o={};let a=0,b=0;
for(const k in j){const d=await io.readBinary(Buffer.from(j[k],'base64'));await d.transform(dequantize(),weld());
 for(const m of d.getRoot().listMeshes())for(const p of m.listPrimitives()){const t=p.getIndices().getCount()/3,w=WANT[p.getMaterial().getName()];a+=t;if(w&&w<t)simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio:w/t,error:.03});const n=p.getIndices().getCount()/3;b+=n;console.log(k.padEnd(11),p.getMaterial().getName().padEnd(30),t,'->',n)}
 await d.transform(prune(),meshopt({encoder:MeshoptEncoder,level:'high'}));o[k]=Buffer.from(await io.writeBinary(d)).toString('base64')}
fs.writeFileSync('../app/props.json',JSON.stringify(o));console.log(a,'->',b,fs.statSync('../app/props.json').size>>10,'KB');
