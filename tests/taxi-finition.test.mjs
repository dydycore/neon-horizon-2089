import test from 'node:test';
import assert from 'node:assert/strict';
import {drawFlightPod} from '../public/air-mobility.js';
function snapshot(id,detail,open,yaw=0){
 const tris=[];
 assert.equal(drawFlightPod({tri:(...tri)=>tris.push(tri)},{id,detail,x:0,y:0,z:0,yaw,dock:{open},phase:'pickup',charge:90}),true);
 return tris;
}
test('warm door lighting stays fixed on both rails and does not add distant geometry',()=>{
 for(const id of ['aero-1','aero-2','aero-3']){
  const lights=mesh=>mesh.filter(t=>t[5]===1.91||t[5]===1.92);
  const a=snapshot(id,true,0),b=snapshot(id,true,1),far=snapshot(id,false,1);
  assert.ok(a.length<6450&&b.length<6450&&far.length<=1400);
  assert.deepEqual(lights(a),lights(b));
  assert.equal(lights(a).length,32);
  assert.equal(lights(far).length,0);
  for(const side of [-1,1]){
   const faces=lights(a).filter(t=>t[0][0]*side>.7);
   assert.equal(faces.filter(t=>t[0][1]>.9).length,8);
   assert.equal(faces.filter(t=>t[0][1]<0).length,8);
  }
 }
});
test('the two unchanged seating footprints have smoothly shaded charcoal fabric',()=>{
 const seats=snapshot('aero-1',true,1).filter(t=>t[5]===51&&t[4][0]===.255);
 assert.ok(seats.length>100);
 for(const side of [-1,1]){
  const cells=seats.filter(t=>t[0][0]*side>.1&&t[0][0]*side<.53);
  assert.ok(cells.length>40&&cells.some(cell=>new Set(cell[3].map(n=>n.join(','))).size>1));
 }
});
