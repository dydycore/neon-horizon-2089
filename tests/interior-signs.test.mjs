import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const game=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
import {interiorSignDecals} from '../public/urban-art.js';
test('interior lettering is part of room geometry, faces the visitor and does not create a UI box',()=>{
 const rows=[],api={tri:(...args)=>rows.push(args)};
 const signs=[{text:'Accueil et soins',x:0,y:3,z:-6,yaw:0,width:3,kind:'area'},
  {text:'204',x:7.25,y:2.41,z:2,yaw:-Math.PI/2,width:.9}];
 const result=interiorSignDecals(api,signs);
 assert.equal(result.length,2);
 assert.deepEqual(result.map(s=>s.text),signs.map(s=>s.text));
 assert.equal(rows.length,2,'only the wayfinding board adds a thin backing');
 assert.ok(result[0].z>signs[0].z);
 assert.ok(result[1].x<signs[1].x);
 assert.ok(result.every(s=>s.height<.6&&Math.abs(s.nx*s.tx+s.nz*s.tz)<1e-9));
 assert.equal(interiorSignDecals(api,[{text:'',x:0,y:3,z:4}]).length,0);
 assert.doesNotMatch(game,/function drawInteriorSigns|function layoutInteriorSigns/);
 const explore=fs.readFileSync(new URL('../public/exploration.js',import.meta.url),'utf8');
 assert.match(explore,/host.drawRoomSigns\?\.\(api,target\)/);
});
test('room asset placement is explicit and rotates both vertices and normals without changing cache',()=>{
 const source=fs.readFileSync(new URL('../public/exploration.js',import.meta.url),'utf8');
 const block=source.slice(source.indexOf(' function addModels('),source.indexOf('\n function enter('));
 const cache=new Float32Array([1,2,3,0,0,1,.1,.2,.3,0]);
 const room={modelProps:[{name:'TV_1',x:4,y:5,z:6,scale:2,yaw:Math.PI/2}]};
 const fn=new Function('room','modelMesh','LOCATIONS','host',block+';return addModels;')(room,()=>cache,[],{});
 const result=fn([],{type:'venue',venueId:'electronique'});
 assert.deepEqual(result.slice(0,3),[10,9,4]);assert.ok(Math.abs(result[3]-1)<1e-10);assert.ok(Math.abs(result[5])<1e-10);
 assert.deepEqual([...cache],[1,2,3,0,0,1,...[.1,.2,.3].map(Math.fround),0]);
 room.modelProps=[];assert.deepEqual(fn([],{type:'venue',venueId:'hopital'}),[]);
 assert.ok(!block.includes("['TV_2',-6"),'no universal TV/crate/lever set');
});
