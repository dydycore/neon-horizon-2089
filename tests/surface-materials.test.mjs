import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {SURFACE_MATERIALS,STREET_SURFACE_MATERIALS,SURFACE_MODULATION_RANGE,SURFACE_MATERIAL_GLSL,surfaceMaterialModulation,arrivalCeramicPool,streetWetGlow} from '../public/surface-materials.js';
import {createInteriorRoom} from '../interiors.mjs';

const kinds=Object.values(SURFACE_MATERIALS),[minGain,maxGain]=SURFACE_MODULATION_RANGE;
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const draw=room=>{const calls=[];room.draw(Object.fromEntries(['box','cylinder','sphere'].map(kind=>[kind,(...a)=>calls.push([kind,...a])])));return calls;};
const materialIndex=kind=>kind==='box'?7:kind==='cylinder'?6:5;
const ids=['bibliotheque','cafe','atelier','hopital'];
const building={id:'building-0',label:'Test',h:36,floorCount:9,venueIds:ids,apartmentIds:[]};
const room=(id,options={})=>createInteriorRoom(building,{type:'venue',venueId:id},[],options);

// Four venue volumes were deliberately redesigned in v19. Their navigation and
// geometry are covered by volume tests, rather than a finish-only historical hash.

test('opaque finish IDs are separate from existing surfaces and neutral for unsupported inputs',()=>{
 assert.deepEqual(kinds,[8,9,10,11,12,13]);assert.ok(Object.isFrozen(SURFACE_MATERIALS));
 for(const kind of [-5,-2,0,.46,1.8,3,4,5,6,7,14,8.1,NaN,undefined,'8'])assert.equal(surfaceMaterialModulation(kind,1,2,1),1);
 for(const kind of kinds)for(const bad of [NaN,Infinity,-Infinity,undefined,'private']){
  assert.equal(surfaceMaterialModulation(kind,bad,1,1),1);
  assert.equal(surfaceMaterialModulation(kind,1,bad,1),1);
  assert.equal(surfaceMaterialModulation(kind,1,1,bad),1);
 }
 for(const kind of kinds)for(const q of [-1,0,.01,.035,.04])assert.equal(surfaceMaterialModulation(kind,1,2,q),1);
 for(const kind of kinds)assert.equal(surfaceMaterialModulation(kind,Number.MAX_VALUE,2,1),1);
});

test('all six patterns are deterministic, finite, bounded and visibly distinct',()=>{
 const signatures=[];
 for(const kind of kinds){
  const values=[];
  for(let i=0;i<1500;i++){
   const u=(i*13.731%77)-38.5,v=(i*.3761%21)-10.5,q=[.04,.05,.125,.2,.5,1,6][i%7];
   const value=surfaceMaterialModulation(kind,u,v,q);
   assert.ok(Number.isFinite(value));assert.ok(value>=minGain&&value<=maxGain);assert.equal(value,surfaceMaterialModulation(kind,u,v,q));
   if(q>=.5)values.push(value);
  }
  assert.ok(Math.max(...values)-Math.min(...values)>.03,`${kind}: not a uniform recoloring`);
  signatures.push(digest(values));
 }
 assert.equal(new Set(signatures).size,kinds.length);
});

test('distance attenuation is continuous, bounded and neutral before the renderer far cutoff',()=>{
 for(const kind of kinds)for(const [u,v] of [[0,0],[.123,.456],[-9.74,3.14],[2.21,-.86]]){
  assert.equal(surfaceMaterialModulation(kind,u,v,1/25),1);
  assert.equal(surfaceMaterialModulation(kind,u,v,1/30),1);
  for(const q of [.035,.04,.125,.2,.5]){
   const a=surfaceMaterialModulation(kind,u,v,q-1e-7),b=surfaceMaterialModulation(kind,u,v,q+1e-7);
   assert.ok(Math.abs(a-b)<1e-5,`${kind}: no distance band at ${q}`);
  }
  let previous=surfaceMaterialModulation(kind,u,v,.04);
  for(let i=1;i<=1000;i++){
   const value=surfaceMaterialModulation(kind,u,v,.04+i*.00046);
   assert.ok(Math.abs(value-previous)<.001);previous=value;
  }
 }
});

test('world anchoring is continuous at negative cells and staggered plate row joins',()=>{
 for(const kind of kinds)for(const u of [-10/9,-1,0,10/9])for(const v of [-10/18,0,10/18]){
  const center=surfaceMaterialModulation(kind,u,v,1);
  for(const [dx,dy] of [[1e-7,0],[-1e-7,0],[0,1e-7],[0,-1e-7]])assert.ok(Math.abs(center-surfaceMaterialModulation(kind,u+dx,v+dy,1))<1e-5);
 }
});

test('the GLSL scalar kernel matches CPU math without pretending to exercise a GPU',()=>{
 // Evaluate only the arithmetic shared with GLSL ES 1.00. This does not compile
 // a shader or verify precision/performance on a physical WebGL device.
 const scalar=SURFACE_MATERIAL_GLSL.slice(0,SURFACE_MATERIAL_GLSL.indexOf('float arrivalCeramicPool('))
  .replace(/float (\w+)\(([^)]*)\)/g,(_,name,args)=>`function ${name}(${args.replace(/float /g,'')})`)
  .replace(/\bfloat /g,'let ');
 const [shaderGain,shaderWet]=new Function('clamp','floor','abs','min','max','mod',`${scalar};return [surfaceMaterialGain,streetWetGlow];`)((n,lo,hi)=>Math.max(lo,Math.min(hi,n)),Math.floor,Math.abs,Math.min,Math.max,(a,b)=>a-b*Math.floor(a/b));
 for(let i=0;i<100;i++)assert.equal(shaderWet(i*.25-12,i*.83-42),streetWetGlow(i*.25-12,i*.83-42));
 for(const kind of [...kinds,...Object.values(STREET_SURFACE_MATERIALS)])for(let i=0;i<1000;i++){
  const u=(i*.713%150)-75,v=(i*.0937%42)-21,q=.041+(i%160)*.007;
  assert.ok(Math.abs(surfaceMaterialModulation(kind,u,v,q)-shaderGain(kind,u,v,q))<1e-12);
 }
 assert.doesNotMatch(SURFACE_MATERIAL_GLSL,/\b(?:texture2D|texture|dFdx|dFdy|fwidth|sin|cos|tan|pow|noise|uniform|sampler|for|while)\b|#extension/);
});

test('the module is input-only, allocation-free in its scalar kernel and bounded in cost',()=>{
 const source=readFileSync(new URL('../public/surface-materials.js',import.meta.url),'utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
 assert.doesNotMatch(source,/\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|document|window|Date|performance|random|conversation|confidence|transcript)\b/);
 const kernel=source.slice(source.indexOf('function surfaceMaterialGain('),source.indexOf('export const SURFACE_MATERIAL_GLSL'));
 assert.doesNotMatch(kernel,/\b(?:for|while|new)\b|Math\.(?:sin|cos|tan|pow|random)/);
 const start=performance.now();let sum=0;
 for(let i=0;i<200000;i++)sum+=surfaceMaterialModulation(8+i%6,(i*.71%80)-40,(i*.37%20)-10,.25);
 assert.ok(Number.isFinite(sum));assert.ok(performance.now()-start<2000,'200,000 samples must fit a generous CPU regression budget, not an FPS claim');
});

test('authored material assignments remain deterministic, bounded and independent of private conversation',()=>{
 for(const id of ids){
  const r=room(id),calls=draw(r),again=room(id);assert.deepEqual(draw(again),calls);assert.deepEqual({...again,draw:undefined},{...r,draw:undefined});
  const assigned=new Set(calls.map(([kind,...a])=>a[materialIndex(kind)]));assert.ok(assigned.has(4),'panorama glass keeps its transparent finish');assert.ok([...assigned].some(m=>m>0&&m<3),'luminous surfaces retain emission');assert.ok(assigned.has(9),'metal fixtures retain brushed finish');
  assert.ok(calls.length<650);
  assert.ok(calls.reduce((sum,[kind,...a])=>sum+(kind==='box'?12:kind==='cylinder'?a[7]*3:120),0)<15000);
  assert.deepEqual(draw(room(id,{confidence:'not a texture',conversationHistory:[{text:'private invented text'}]})),calls,'private text cannot drive a surface');
 }
});

test('authored finishes apply to specific suitable surfaces and leave other rooms alone',()=>{
 const byMaterial=id=>new Set(draw(room(id)).map(([kind,...a])=>a[materialIndex(kind)]));
 assert.ok(kinds.slice(0,3).every(m=>byMaterial('bibliotheque').has(m)));
 for(const id of ids)assert.ok(kinds.slice(3).every(m=>!byMaterial(id).has(m)));
 assert.ok(byMaterial('cafe').has(8));assert.ok(byMaterial('atelier').has(9));assert.ok(byMaterial('hopital').has(8));
 for(const id of ['archives','jardin','ecole','place','galerie'])assert.ok([...byMaterial(id)].every(m=>!kinds.includes(m)),`${id}: unrelated surfaces unchanged`);
 const cafe=draw(room('cafe'));
 assert.equal(cafe.filter(([kind,x,y,z,r,h,c,m])=>kind==='cylinder'&&y===1.61&&z===-5.45&&m===8).length,2,'ceramic sleeves on the two infusion columns');
});

test('the floor pool and bench shadow are local, smooth and deterministic',()=>{
 assert.ok(arrivalCeramicPool(.76,-2.95)>.6);
 assert.ok(arrivalCeramicPool(-2.14,-1.9)<0);
 assert.ok(arrivalCeramicPool(-40,30)<.01);
 assert.ok(Math.abs(arrivalCeramicPool(-2.14,-1.9001)-arrivalCeramicPool(-2.14,-1.9))<.001);
});

test('street finishes vary locally, remain subtle and fade in distance',()=>{
 for(const kind of Object.values(STREET_SURFACE_MATERIALS)){
  const samples=Array.from({length:500},(_,i)=>surfaceMaterialModulation(kind,i*.013-2,.41+i%7*.07,.95));
  assert.ok(Math.max(...samples)-Math.min(...samples)>.06);
  assert.ok(samples.every(n=>n>=minGain&&n<=maxGain));
  for(const q of [.001,.01,.035,.04])assert.equal(surfaceMaterialModulation(kind,2,3,q),1);
 }
});
