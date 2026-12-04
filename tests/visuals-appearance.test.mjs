import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import {residentMesh} from '../public/visuals.js';

const actors=createLifeSimulation(characters).residents;
function portrait(a){
 const head=[],upper=[];
 for(let i=0;i<a.length;i+=10){
  const [x,y,z]=a.subarray(i,i+3);
  if(y>=1.88&&[0,22].includes(a[i+9]))head.push(x,y,z);
  if(y<1.49&&y>.68&&a[i+9]===6)upper.push(x,y,z);
 }
 const key=xs=>xs.map(v=>Math.round(v*250)).join(',');
 return {head:key(head),upper:key(upper),crown:Math.round(head.filter((_,i)=>i%3===1).reduce((m,v)=>Math.max(m,v),1.88)*170)};
}
test('each of the fifty inhabitants is visibly shaped differently even at distance, not merely recolored',()=>{
 for(const detail of [0,1,2]){
  const shapes=actors.map(n=>portrait(residentMesh(n,0,detail).body));
  assert.equal(new Set(shapes.map(p=>p.head)).size,50,'distinct crowns and hair volumes at LOD '+detail);
  assert.equal(new Set(shapes.map(p=>p.upper)).size,50,'distinct body cuts/silhouettes at LOD '+detail);
  assert.ok(new Set(shapes.map(p=>p.crown)).size>=18,'large readable differences at LOD '+detail);
 }
});

test('trouser joints share a ring in standing, walking and seated poses at every LOD',()=>{
 // The first primitive of each actor is the left trouser leg. Two emitted
 // strips meet at the same indexed positions rather than exposing tube ends.
 for(const n of actors)for(const detail of [0,1,2])for(const activityPose of ['idle','walk','sit-read']){
  const {limbs}=residentMesh({...n,held:false,walking:activityPose==='walk',activityPose,gaitPhase:1.9,gaitStride:.64},1.7,detail);
  const segments=detail===2?7:5,strip=segments*2*30;
  const keys=(a,b)=>{
   const out=new Set();
   for(let i=a;i<b;i+=10)out.add(limbs.slice(i,i+3).map(v=>Math.round(v*1e6)).join(','));
   return out;
  };
  const upper=keys(0,strip),lower=keys(strip,2*strip);
  assert.equal([...upper].filter(p=>lower.has(p)).length,segments,n.id+' '+activityPose);
 }
});
