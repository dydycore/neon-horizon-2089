import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {designUrbanBays,drawUrbanBay,contactShadow,poolUnderDoor,cityDaylightAt,roomLightProfile} from '../public/urban-art.js';
import {createStreetSpaces} from '../public/street-spaces.js';
const s=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const buildings=new Function(s.slice(s.indexOf('let seed=7814'),s.indexOf('const vertexSrc'))+';return colliders')();
const gardens=createStreetSpaces();
const obstacles=[...buildings,...gardens.colliders];
const doors=buildings.filter(b=>Math.abs(b.x)<25).map(b=>({x:b.x-Math.sign(b.x)*(b.w/2+.35),z:b.z,yaw:Math.sign(b.x)*Math.PI/2}));
const overlap=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.z-b.z)<(a.d+b.d)/2;
test('real city pockets fill several gaps without placing furniture in the avenue, gardens, or thresholds',()=>{
 const bays=designUrbanBays({obstacles,doors,spaces:gardens.spaces});
 assert.ok(bays.length>=5);assert.ok(new Set(bays.map(b=>b.kind)).size>=3);
 const solids=bays.flatMap(b=>b.solids);
 assert.equal(new Set(solids.map(s=>s.id)).size,solids.length);
 for(const o of solids){
  assert.ok(Math.abs(o.x)-o.w/2>=10);
  assert.ok(!obstacles.some(b=>overlap(o,b)));
  assert.ok(!solids.some(p=>p!==o&&overlap(p,o)));
  for(const d of doors){for(let d0=0;d0<=5;d0+=.75){assert.ok(!overlap(o,{x:d.x-Math.sin(d.yaw)*d0,z:d.z+Math.cos(d.yaw)*d0,w:1.3,d:1.3}));}}
 }
 const data=[];for(const bay of bays)drawUrbanBay({box:(...p)=>data.push(p),cylinder:(...p)=>data.push(p),tri:(...p)=>data.push(p),letter:v=>assert.ok(v.text&&v.width>0)},bay);
 assert.ok(data.length>30);assert.ok(data.flat(4).every(Number.isFinite));
});
test('cast/contact shadows and reflected pools remain finite, flat, and oriented along the real door',()=>{
 const out=[];contactShadow((...a)=>out.push(a),0,.04,0,.4,.25,.3,-.55,.8);
 assert.ok(out.length>12);assert.ok(out.every(r=>r.slice(0,3).every(p=>p[1]===.04)));
 assert.ok(Math.max(...out.flatMap(r=>r.slice(0,3).map(v=>v[2])))<.01+.02);
 const pool=[];poolUnderDoor((...a)=>pool.push(a),{x:12,z:5,yaw:Math.PI/2},3,[.2,.3,.35]);
 assert.equal(pool.length,6);assert.ok(pool.flat(2).every(Number.isFinite));assert.ok(pool.some(r=>r[0][0]<11));
});
test('dawn, day and night are smooth and independent from indoor venue tints',()=>{
 assert.equal(cityDaylightAt(120),0);assert.equal(cityDaylightAt(730),1);assert.equal(cityDaylightAt(1350),0);
 assert.ok(cityDaylightAt(400)>cityDaylightAt(380));assert.equal(cityDaylightAt(730+1440),cityDaylightAt(730));
 assert.notEqual(roomLightProfile('cinema'),roomLightProfile('hopital'));assert.notEqual(roomLightProfile('cinema'),roomLightProfile('cafe'));
});
test('footsteps are earned by actual movement, stop with pause, and change by surface',async()=>{
 const {createFootstepCadence}=await import('../public/urban-art.js'),pace=createFootstepCadence();
 for(let i=0;i<15;i++)assert.equal(pace.sample(0,'street'),null);
 for(let i=0;i<7;i++)assert.equal(pace.sample(.12,'street'),null);
 assert.equal(pace.sample(.12,'street'),'step-street');
 assert.equal(pace.sample(8,'street'),null);
 assert.equal(pace.sample(.5,'street'),null);
 assert.equal(pace.sample(.5,'garden'),null);
 assert.equal(pace.sample(.5,'garden'),'step-garden');
 assert.equal(pace.sample(.5,'garden',{allowed:false}),null);
 assert.equal(pace.sample(.5,'indoor'),null);
 assert.equal(pace.sample(.5,'indoor'),'step-interior');
});
