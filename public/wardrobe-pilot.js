import {PILOT_BODIES,PILOT_PAIRS} from './wardrobe-pilot-catalog.js';
import {decodeBergs,bergs02Mesh} from './bergs02-mesh.js';

import {fitWardrobeRig,fitWardrobeHeight,fitClearanceReceipts,wardrobeFitProfiles,wardrobeFitMeasurements} from './wardrobe-fit.js';
export {wardrobeFitProfiles};

const held=new Map();
const bodyKey=id=>typeof id==='string'&&Object.hasOwn(PILOT_BODIES,id);
const slots=Object.freeze(['head','hair','hand','shoe','top','trousers']);
const genderGroup=x=>x==='woman'?'femme':'homme';
export function wardrobePilotBodies(){return Object.entries(PILOT_BODIES).map(([id,x])=>({id,label:x.label,group:genderGroup(x.gender)}));}
export function wardrobePilotOptions(body){
 if(!bodyKey(body))return null;
 const group=genderGroup(PILOT_BODIES[body].gender),pairs=PILOT_PAIRS[group];
 return Object.fromEntries(['top','trousers'].map((key,i)=>[key,[...new Set(pairs.map(row=>row[i]))]]));
}
async function load(id){
 if(!held.has(id)){
  held.set(id,(async()=>{
   const [body,slot]=id.split('-'),record=bodyKey(body)&&PILOT_BODIES[body]?.parts[slot];
   if(record?.id!==id)throw Error('Unknown 3D wardrobe source');
   const {meshGzip64}=await import('./wardrobe-'+id+'-data.js');
   const compressed=Uint8Array.from(atob(meshGzip64),c=>c.charCodeAt(0));
   if(compressed.byteLength!==record.bytes)throw Error('Incorrect wardrobe source size');
   const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'));
   const rig=decodeBergs(await new Response(stream).arrayBuffer(),null,null,true);
   if(rig.indices.length!==record.triangles*3)throw Error('Incorrect wardrobe source topology');
   return rig;
  })().catch(error=>{held.delete(id);throw error;}));
 }
 return held.get(id);
}
export async function loadWardrobePilot(body,top,trousers){
 if(!bodyKey(body))return null;
 const model=PILOT_BODIES[body],pairs=PILOT_PAIRS[genderGroup(model.gender)];
 if(!pairs.some(([a,b])=>a===top&&b===trousers))return null;
 const chosen=slots.map(k=>k==='top'?top:k==='trousers'?trousers:model.parts[k].id);
 const rigs=await Promise.all(chosen.map(load));
 const bytes=chosen.reduce((sum,id)=>{const [key,slot]=id.split('-');return sum+PILOT_BODIES[key].parts[slot].bytes;},0);
 return Object.freeze({body,top,trousers,bytes,rigs:Object.freeze(rigs)});
}
// Bill02 has overlapping head and hair surfaces visible under light dyes.
export const wardrobePilotCanTintHair=fitting=>!!fitting&&fitting.body!=='bill02';
function clearance(fitting,profile){
 if(profile==='original')return 0;
 const {body,top,trousers}=fitting,key=[body,top.replace('-top',''),trousers.replace('-trousers',''),profile].join('|');
 return Object.hasOwn(fitClearanceReceipts,key)?fitClearanceReceipts[key]:null;
}
const sourceCuts=Object.freeze({
 bergs04:'Coupe source · hanches plus étroites',bergs06:'Coupe source · hanches plus amples',
 bill01:'Coupe source · bassin plus large',bill02:'Coupe source · bassin plus étroit'
});
export function wardrobePilotFittingOptions(fitting){
 if(!fitting)return [];
 return wardrobeFitProfiles().filter(([id])=>clearance(fitting,id)!==null)
  .map(([id,label])=>[id,id==='original'?sourceCuts[fitting.body]:label]);
}
export function wardrobePilotMeasurement(fitting,profile){
 if(!fitting)return null;
 const amount=clearance(fitting,profile);
 return amount===null?null:wardrobeFitMeasurements(fitting,profile,amount);
}
export function poseWardrobePilot(fitting,pose,profile='original'){
 if(!fitting)return null;
 const allowance=clearance(fitting,profile);
 return allowance===null?null:poseWardrobeCandidate(fitting,pose,profile,allowance);
}
// Low-level audit entry used to test proposed profile/piece pairings without
// making them selectable in the atelier.
export function poseWardrobeCandidate(fitting,pose,profile='original',allowance=0){
 if(!fitting)return null;
 const parts=fitting.rigs.map((rig,i)=>fitWardrobeHeight(bergs02Mesh(pose,null,fitWardrobeRig(rig,profile,i===4?allowance:0),undefined,slots[i]),profile));
 const mesh=new Float32Array(parts.reduce((n,row)=>n+row.length,0)),zones=[];
 let cursor=0;
 for(const [i,row] of parts.entries()){
  mesh.set(row,cursor);cursor+=row.length;
  const zone=i===1?'hair':i===4?'top':i===5?'trousers':null;
  for(let j=0;j<row.length;j+=30)zones.push(zone);
 }
 return {mesh,zones,parts};
}
