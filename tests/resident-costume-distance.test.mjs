import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {residentCostumeRender,residentCostume} from '../public/resident-costumes.js';
import {residentMesh} from '../public/visuals.js';
test('all 50 keep the exact body geometry when passing the former transition distances in both renderers',async()=>{
 const distances=[65,26,12,9.6,9.4,5.26,5.24,4.66,4.64,1.8,4.64,4.66,5.24,5.26,9.4,9.6,12,26,65];
 for(const [i,actor] of characters.entries()){
  const look=residentCostume(actor.id);
  const first=residentCostumeRender(actor.id);
  assert.ok(first.costumeRig||first.fullBergs||first.pending,actor.id);
  await look?.ready();
  const n={...actor,profile:{index:i},plan:{kind:'leisure'},height:look?.height??1};
  const base=residentCostumeRender(actor.id);
  assert.ok(base.costumeRig||base.fullBergs,actor.id);
  const body=residentMesh({...n,...base},1,2).body;
  assert.ok(body.every(Number.isFinite));
  for(const webgl of [false,true])for(const distance of distances){
   const detail=distance>12?0:2,sel=residentCostumeRender(actor.id,{distance,detail,webgl});
   assert.equal(sel.costumeRig,base.costumeRig);
   const m=residentMesh({...n,...sel},1,detail);
   assert.equal(m.headStart,Infinity,actor.id);
   assert.deepEqual(m.body,body,actor.id);
  }
 }
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(game,/const visual=residentCostumeRender\(n.id\);if\(visual.pending\)return/);
});
