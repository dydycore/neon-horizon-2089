import test from 'node:test';
import assert from 'node:assert/strict';
import {drawCafeWcFixtures} from '../public/cafe-aurores-details.js';
import {drawParkToiletFixtures} from '../public/street-spaces.js';

test('park toilet is an unscaled quarter-turn of the original Café model, without a palette change',()=>{
 const cafe=[],park=[];
 drawCafeWcFixtures({tri:(...v)=>{if(v[0][0]<1)cafe.push(v);}},{x:0,z:0,sinkX:25.22,sinkZ:-35.54});
 drawParkToiletFixtures({tri:(...v)=>{if(v[0][0]>26)park.push(v);}});
 assert.equal(park.length,cafe.length);
 assert.ok(cafe.length>1600);
 for(let i=0;i<cafe.length;i++){
  const [a,b,c,n,color,m]=cafe[i],q=park[i];
  assert.deepEqual(q.slice(0,3),[a,b,c].map(([x,y,z])=>[27.66-z,y,-35.75+x]));
  assert.deepEqual(q[4],color);
  assert.equal(q[5],m===46?59:m===48?42:m);
  if(Array.isArray(n[0]))assert.deepEqual(q[3],n.map(([x,y,z])=>[-z,y,x]));
 }
});

test('every exterior vertex of the polished orange body exists in the actual baked Café scene',async()=>{
 const {readFile}=await import('node:fs/promises'),{gunzipSync}=await import('node:zlib');
 const html=await readFile(new URL('../public/visite-cafe.html',import.meta.url),'utf8');
 const scene=JSON.parse(html.match(/<script id="scene"[^>]*>(.*?)<\/script>/s)[1]);
 const raw=gunzipSync(Buffer.from(scene.geometry,'base64')),mesh=new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4);
 const key=p=>Array.from(p,Math.fround).join(',');
 const original=new Set();
 for(let i=0;i<mesh.length;i+=10)
  if(mesh[i+9]===59&&mesh[i+6]>.98&&mesh[i+1]<1.08&&mesh[i+1]>.05&&mesh[i]>4.4&&mesh[i]<5.45&&mesh[i+2]<-5.7)
   original.add(key(mesh.subarray(i,i+3)));
 let samples=0;
 drawCafeWcFixtures({tri(a,b,c,n,color,mat){
  if(mat!==59||color[0]<=.98||a[0]<4.4)return;
  for(const p of [a,b,c]){assert.ok(original.has(key(p)));samples++;}
 }},{x:4.9,z:-6.35,sinkX:3.21,sinkZ:-5.7});
 assert.equal(samples,3780);
});
