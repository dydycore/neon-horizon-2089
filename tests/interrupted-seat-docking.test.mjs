import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorMotion} from '../public/interior-motion.js';

test('a resident redirected while docking leaves the seat and clears the next arrival', () => {
 const seat={id:'cantine:test-chair',x:2,z:0,pose:'eat',supportCollider:0};
 const support={x:2,z:0,w:.7,d:.7};
 const entry={x:0,z:3.8};
 const room={id:'cantine-test',venueId:'cantine',width:10,depth:10,exit:entry,colliders:[support],activityStations:[seat]};
 const ines={id:'ines',plan:{key:'dinner',kind:'meal',place:'cantine'}};
 const alba={id:'alba',plan:{key:'evening-shift',kind:'work',place:'cantine'}};
 const motion=createInteriorMotion({layoutResidents:rows=>rows.map(n=>n.id==='ines'?{...n,x:2,z:0,activityStationId:seat.id}:{...n,x:-2,z:0})});
 motion.update({room,residents:[]});
 let row;
 for(let i=0;i<450;i++){
   [row]=motion.update({room,residents:[ines],dt:.04});
   if(row?.motionPhase==='arriving'&&Math.abs(row.x-support.x)<.64&&Math.abs(row.z-support.z)<.64)break;
 }
 assert.equal(row?.motionPhase,'arriving');
 assert.ok(Math.abs(row.x-support.x)<.64&&Math.abs(row.z-support.z)<.64,'capture the interruption inside only the assigned seat clearance');
 let visible;
 for(let i=0;i<800;i++) {
   visible=motion.update({room,residents:[alba],dt:.04});
   if(!visible.some(n=>n.id==='ines')&&visible.some(n=>n.id==='alba'&&n.motionPhase==='active'))break;
 }
 assert.ok(!visible.some(n=>n.id==='ines'),'the departing body physically clears the entry');
 assert.ok(visible.some(n=>n.id==='alba'&&n.motionPhase==='active'),'the next worker reaches her spot');
});
