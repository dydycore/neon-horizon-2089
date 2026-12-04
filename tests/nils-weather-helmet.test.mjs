import assert from 'node:assert/strict';
import test from 'node:test';
import {characters} from '../characters.mjs';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
import {surfaceMaterialModulation} from '../public/surface-materials.js';
import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';

const kind=m=>m>=64?23+Math.floor((m-64)/262144):m;
test('Nils’s weather stripes sit on the original shell, not his eyes, clothes or another helmet',async()=>{
 for(const id of ['nils','lou']){
  const d=residentCostume(id),rig=await d.ready();
  const actor={...characters.find(n=>n.id===id),...residentCostumeRender(id),height:d.height,plan:{kind:'leisure'},reduceMotion:true};
  const m=residentMesh(actor,2,2).body;assert.deepEqual(m,residentMesh(actor,2,0).body);
  let decal=0;
  for(let i=0;i<rig.indices.length;i++){
   const p=rig.indices[i]*10,mat=m[i*10+9],y=rig.points[p+1];
   if(y<1.49)assert.notEqual(kind(mat),41);
   if(kind(mat)!==41)continue;
   assert.equal(rig.weights[rig.indices[i]*3],1);
   assert.ok(y>1.49&&y<1.9);
   const uv=(mat-64)%262144;
   assert.ok(Math.abs(Math.floor(uv/512)/1000-.255-rig.points[p])<=.00051);
   assert.ok(Math.abs((uv%512)/1000+1.48-y)<=.00051);
   decal++;
  }
  assert.ok(id==='nils'?decal>90:decal===0,id+' '+decal);
 }
 assert.ok(surfaceMaterialModulation(41,.07,.258,2)<.4);
 assert.ok(surfaceMaterialModulation(41,-.07,.258,2)<.4);
 assert.equal(surfaceMaterialModulation(41,.07,.258,.04),1);
 assert.equal(surfaceMaterialModulation(41,.01,.18,2),1);
});
test('all 50 current rigs render unchanged identities inside real venues on the interior motion path',async()=>{
 const entries=['cafe','atelier','police','bibliotheque','cantine'];
 const building={id:'inspection',label:'Inspection',floorCount:8,venueIds:entries,apartmentIds:[],venueNames:{}};
 for(const [roomIndex,id] of entries.entries()){
  const room=createInteriorRoom(building,{type:'venue',venueId:id});
  const residents=characters.slice(roomIndex*10,roomIndex*10+10).map((x,i)=>({...x,profile:{index:i},route:[],plan:{kind:i%2?'work':'meal',key:id+i}}));
  const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
  const scene=motion.update({room,residents,dt:0});
  assert.equal(scene.length,residents.length);
  assert.equal(new Set(scene.map(x=>x.id)).size,residents.length);
  for(const n of scene){
   const d=residentCostume(n.id);await d?.ready();
   const costume=residentCostumeRender(n.id);assert.ok(!costume.pending&&(costume.costumeRig||costume.fullBergs),n.id);
   const actor={...n,...costume,height:d?.height??n.height,reduceMotion:true};
   const near=residentMesh(actor,2,2).body;
   assert.deepEqual(near,residentMesh(actor,2,0).body,n.id);
   assert.ok(near.every(Number.isFinite),n.id);
  }
 }
});
