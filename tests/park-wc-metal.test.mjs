import test from 'node:test';
import assert from 'node:assert/strict';
import {drawParkToiletShell,drawParkToiletDoor} from '../public/street-spaces.js';
test('the large opaque panels and door use one glossy finish; vacant keeps the transparent sightline',()=>{
 const probe=opaque=>{
  const calls={box:[],tri:[]};
  const api={box:(...v)=>calls.box.push(v),tri:(...v)=>calls.tri.push(v)};
  drawParkToiletShell(api,opaque);drawParkToiletDoor(api,0,opaque);return calls;
 };
 const busy=probe(true),free=probe(false);
 const big=busy.box.filter(c=>c[4]>2&&c[3]>.85);
 assert.ok(big.length>=3);
 assert.ok(big.every(r=>r[7]===42));
 const coats=busy.tri.filter(r=>r[5]===42);
 assert.ok(coats.length>0);
 const [first]=coats;
 assert.ok(coats.some(r=>r[0]===first[0]&&r[1]===first[2]&&r[2]===first[1]&&r[3].every((v,i)=>v===-first[3][i])));
 assert.ok(free.box.every(x=>x[7]!==42));
 assert.ok(free.tri.every(x=>x[5]!==42));
});
test('occupied park stall has a distinct amber halo and door rail on both faces',()=>{
 const sample=busy=>{
  const calls={box:[],tri:[]};
  const api={box:(...v)=>calls.box.push(v),tri:(...v)=>calls.tri.push(v)};
  drawParkToiletShell(api,busy);drawParkToiletDoor(api,0,busy);return calls;
 };
 const isOrange=c=>c[0]===1&&c[1]===.36&&c[2]===.095;
 const free=sample(false),busy=sample(true);
 const halo=s=>s.tri.filter(t=>t[5]===1.76&&isOrange(t[4]));
 assert.equal(halo(free).length,0);
 assert.ok(halo(busy).length>100);
 const rails=s=>s.box.filter(t=>t[7]===1.8&&isOrange(t[6]));
 assert.equal(rails(free).length,0);
 assert.ok(rails(busy).length>=4);
 assert.ok(rails(busy).some(t=>t[2]<rails(busy)[0][2]));
});
