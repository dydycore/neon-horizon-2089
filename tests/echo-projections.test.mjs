import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createInteriorRoom} from '../interiors.mjs';
import {createPublicTablets} from '../public/public-tablets.js';
import {selectEchoProjection,drawEchoProjection} from '../public/echo-merkaba.js';
test('Écho is not fixed to one place: her projection has an anchor above a real management terminal and a real library screen',()=>{
 for(const venueId of ['cafe','bibliotheque']){
  const room=createInteriorRoom({id:'proof-'+venueId,venueIds:[venueId],floorCount:4},{type:'venue',venueId},[],{managementTerminal:true});
  const h=room.hotspots.find(h=>h.kind===(venueId==='cafe'?'management-terminal':'image-terminal'));
  assert.ok(h&&h.interactionAnchor);
  const active=selectEchoProjection({player:h,room});
  assert.equal(active.id,h.id);
  assert.equal(active.x,h.interactionAnchor.x);
  assert.equal(active.z,h.interactionAnchor.z);
  const tri=[];assert.ok(drawEchoProjection({tri:(...d)=>tri.push(d)},active,1));
  assert.equal(tri.length,96);
  const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
  // Every triangle has a narrow edge, never three long sides (an opaque face).
  assert.ok(tri.every(([a,b,c])=>Math.min(distance(a,b),distance(b,c),distance(c,a))<.012));
  assert.ok(tri.every(t=>t.slice(0,3).every(v=>v[1]>h.interactionAnchor.y+.23)));
  assert.equal(selectEchoProjection({player:{x:200,z:200},room}),null);
 }
});
test('only the reachable public tablet lights up, and no projection stays suspended without its host',()=>{
 const tablets=createPublicTablets({buildings:[]});
 for(const t of tablets.tablets){
  const player=t.approach,tablet=tablets.nearby(player,{isStreet:true});
  const a=selectEchoProjection({player,tablet,tabletShell:t});
  assert.ok(a&&a.x===t.x&&a.y>t.h&&a.z===t.z);
  assert.equal(selectEchoProjection({player,tablet,tabletShell:tablets.tablets.find(x=>x.id!==t.id)}),null);
 }
 assert.equal(selectEchoProjection({player:{x:0,z:0}}),null);
 assert.equal(selectEchoProjection({player:{x:0,z:0},room:{hotspots:[{id:'ordinary',kind:'checkout',x:0,z:0,interactionAnchor:{x:0,y:1,z:0}}]}}),null);
 const streetTerminal={kind:'management-terminal',id:'garden',x:2,z:3};
 assert.deepEqual(selectEchoProjection({player:{x:2,z:3},streetTerminal}),{id:'garden',x:2,y:1.92,z:2,scale:.185});
});
test('the running world renders this without adding a collider or a special central scene',()=>{
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const slice=game.slice(game.indexOf('function dynamic('),game.indexOf('function dynamic(')+1600);
 assert.match(slice,/selectEchoProjection[\s\S]*drawEchoProjection\(\{tri\}/);
 assert.match(slice,/!airRoof&&!airPlayer&&!document.hidden/);
 assert.match(slice,/reducedMotion\|\|life.paused\?0:t\*\.68/);
});
