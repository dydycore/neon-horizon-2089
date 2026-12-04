import test from 'node:test';
import assert from 'node:assert/strict';
import {drawFlightPod} from '../public/air-mobility.js';
function mesh(id,open){
 const faces=[];
 assert.equal(drawFlightPod({tri:(...t)=>faces.push(t)},{id,x:0,y:0,z:0,yaw:0,detail:true,phase:'pickup',dock:{open}}),true);
 return faces;
}
test('warm passenger-cabin lights stay on the fixed structure when the doors open',()=>{
 for(const id of ['aero-1','aero-2','aero-3']){
  const a=mesh(id,0),b=mesh(id,1),amber=rows=>rows.filter(t=>t[5]===1.91);
  assert.ok(a.length<=1040);
  assert.ok(amber(a).length>=12);
  assert.deepEqual(amber(a),amber(b));
  assert.ok(a.flatMap(t=>t[3]).flat().every(Number.isFinite));
 }
 assert.ok(mesh('cargo-1',0).every(t=>t[5]!==1.91));
});
