import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {paintEchoMerkaba,echoMerkabaFrame} from '../public/echo-merkaba.js';
const require=createRequire(import.meta.url);
let createCanvas;try{({createCanvas}=require('@napi-rs/canvas'));}catch{({createCanvas}=require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'@napi-rs/canvas')));}
const file=process.argv[2],seq=process.argv[3],canvas=createCanvas(640,580);
for(let i=0;i<40;i++){
 paintEchoMerkaba(canvas.getContext('2d'),.45+2*Math.PI*i/40);
 const png=canvas.toBuffer('image/png');writeFileSync(join(seq,'m'+String(i).padStart(2,'0')+'.png'),png);if(!i)writeFileSync(file,png);
}
const p=(v)=>v[0].toFixed(1)+','+v[1].toFixed(1);
const triangles=echoMerkabaFrame(.45).map(f=>`<polygon points="${f.points.map(p).join(' ')}" fill="${f.group?'#588071':'#648993'}" fill-opacity=".73" stroke="${f.group?'#ffca90':'#a5e7cd'}" stroke-width="1.8"/>`).join('');
writeFileSync('public/echo-portrait.svg.tmp',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 290"><title>Écho, deux tétraèdres imbriqués</title><rect width="320" height="290" rx="24" fill="#172c38"/><path d="m69 228 91-24 91 24-91 26Z" fill="#3a545d" stroke="#94cbb9"/>${triangles}</svg>`);
