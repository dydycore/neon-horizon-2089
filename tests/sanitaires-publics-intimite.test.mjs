import assert from 'node:assert/strict';
import test from 'node:test';
import {createInteriorRoom} from '../interiors.mjs';
import {createIndoorSanitaryDoor,drawIndoorSanitaryCabin} from '../public/street-spaces.js';
import {roomPaths} from '../public/room-layout.js';

for(const [venueId,other] of [['bibliotheque','bibliotheque-water'],['hopital','exit']]){
 const room=createInteriorRoom({id:venueId+'-probe',venueIds:[venueId],floorCount:3},{type:'venue',venueId});
 test(venueId+' retains the approach and public routes with the enclosed cabin',()=>{
  const c=room.privacyCabin;
  assert.equal(c.hotspotId,venueId+'-toilet');
  assert.ok(roomPaths(room)(room.hotspots.find(h=>h.id===other)));
  assert.ok(roomPaths(room)(c.outside));
  const d=createIndoorSanitaryDoor(c),r=.22;
  const safe=(x,z)=>Math.abs(x)<room.width/2-.35&&Math.abs(z)<room.depth/2-.35&&![...room.colliders,...(d.collider?[d.collider]:[])].some(v=>Math.abs(x-v.x)<v.w/2+r&&Math.abs(z-v.z)<v.d/2+r);
  const go=(p,frames=12)=>{d.publishPresence([p]);for(let i=0;i<frames;i++)d.step(.08);};
  go(c.outside);assert.equal(d.opaque,false);assert.equal(safe(c.x,c.front),false);
  assert.ok(d.toggle(c.outside));go(c.outside);
  for(let z=c.outside.z;z>c.use.z-.001;z-=.03){assert.ok(safe(c.x,z),String(z));go({x:c.x,z},1);}
  go(c.use);assert.ok(d.privateUse(c.use));assert.equal(d.opaque,true);
  const material=[];drawIndoorSanitaryCabin({box:(...p)=>material.push(p[7]),tri:(...p)=>material.push(p[5])},c,d);
  assert.ok(material.includes(42)&&material.includes(1.8)&&!material.includes(43));
  const inside={x:c.x,z:c.front-.36};
  go(inside);assert.ok(d.toggle(inside));go(inside);
  assert.equal(safe(c.x,c.front),true);
  go(c.outside);assert.equal(d.opaque,false);
 });
}
