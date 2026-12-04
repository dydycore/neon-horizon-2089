import test from 'node:test';
import assert from 'node:assert/strict';
import {residentCostume,residentCostumeRender} from '../public/resident-costumes.js';
import {decodeBergs64} from '../public/bergs02-mesh.js';
import {bergs02Data} from '../public/bergs02-data.js';
import {residentGroomPigment} from '../public/resident-groom-finish.js';
import {residentBrowPigment} from '../public/resident-brow-finish.js';
import {residentMesh} from '../public/visuals.js';
import {characters} from '../characters.mjs';

const samples={ axel:[1325,1331,1368], freya:[866,870,1185], kael:[1855,1901,1962],
 kian:[1975,2201,2207], leon:[2062,2104,2208], nils:[1949,1953,2066], remy:[2563,2564,2603], sacha:[1452,1470,1655] };
test('each requested correction is applied on the actual attachment, jaw or forelock panels without substituting a rig',async()=>{
 for(const [id,corners] of Object.entries(samples)){
  const rig=id==='kael'?decodeBergs64(bergs02Data,id):await residentCostume(id).ready();
  const pigments=residentGroomPigment(rig,id);
  const n={...characters.find(n=>n.id===id),...residentCostumeRender(id),walking:true,reduceMotion:true};
  const mesh=residentMesh(n,3,2).body;
  assert.deepEqual(mesh,residentMesh(n,3,0).body);
  for(const f of corners){
   const matches=[0,1,2].map(k=>f*3+k).filter(i=>pigments.has(i));
   assert.ok(matches.length,id+' panel '+f);
   for(const i of matches){
    const [r,g,b]=pigments.get(i);
    if(id==='freya'||id==='nils')assert.ok(b>g&&g>r);
    if(id==='leon')assert.ok(r>.83&&g>=r&&b>=g);
    if(id==='kael'||id==='remy')assert.ok(r<.3&&g<r);
    for(let j=0;j<3;j++)assert.ok(Math.abs(mesh[i*10+6+j]-pigments.get(i)[j])<1e-6,id+' color '+i);
   }
  }
 }
});
test('Yuna’s two existing brows carry the sampled slate hair hue while the crown is unchanged',async()=>{
 const rig=await residentCostume('yuna').ready(),map=residentBrowPigment(rig,'yuna');
 assert.equal(map.size,72);
 for(const [i,[r,g,b]] of map){
  assert.ok(i>=3006*3&&i<3030*3);
  assert.ok(b>g&&g>r);
 }
});
