// app/*.js + three.js -> one file, app/app.js, that also runs on older browsers (Safari 15, 2021): node bundle.mjs
import {build} from 'esbuild';import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';import {createHash} from 'crypto';
const app=path.join(path.dirname(fileURLToPath(import.meta.url)),'../app');
await build({entryPoints:[app+'/main.js'],outfile:app+'/app.js',bundle:true,minify:true,format:'iife',legalComments:'inline',target:['safari14','chrome80','firefox80','ios14'],supported:{destructuring:true},charset:'utf8',
 plugins:[{name:'three',setup(b){b.onResolve({filter:/^three(\/addons\/.*)?$/},a=>({path:path.join(app,'lib',a.path==='three'?'three.module.js':a.path.slice(6))}))}}]});
// a new address for every new version, so that no browser keeps the old one
const f=app+'/index.html',v=n=>createHash('md5').update(fs.readFileSync(app+'/'+n)).digest('hex').slice(0,8);
fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/app\.js(\?v=\w+)?"/,`app.js?v=${v('app.js')}"`).replace(/style\.css(\?v=\w+)?"/,`style.css?v=${v('style.css')}"`));
console.log('app.js',fs.statSync(app+'/app.js').size>>10,'KB');
