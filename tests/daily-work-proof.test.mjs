import test from 'node:test';
import assert from 'node:assert/strict';
import {workPostWitness,outdoorPostWitness,auditDailyResidentFlow,SIX_SUPPLY_POSTS} from '../scripts/audit-daily-resident-flow.mjs';
const plan={kind:'work',key:'day:shift',place:'gare'};
const resident={id:'tao',plan};
const actor={id:'tao',plan,motionPhase:'active',walking:false,x:1,z:-3,activityStationId:'dock'};
const room={venueId:'gare',type:'venue',activityStations:[{id:'dock',x:1,z:-3}]};
test('the accelerated audit needs the actual body, same shift, and matching physical station',()=>{
 assert.equal(workPostWitness(resident,{actor,room},'gare'),true);
 for(const wrong of [null,{actor,room:{...room,type:'lobby'}},{actor:{...actor,plan:undefined},room},
  {actor:{...actor,plan:{...plan,key:'old'}},room},{actor:{...actor,walking:true},room},
  {actor:{...actor,held:true},room},{actor:{...actor,x:1.29},room},
  {actor:{...actor,motionPhase:'arriving'},room},{actor:{...actor,motionQueued:true},room}]){
  assert.equal(workPostWitness(resident,wrong,'gare'),false,JSON.stringify(wrong));
 }
});
test('the short audit reports a real guarded comparison without calling it a full city verification',()=>{
 const r=auditDailyResidentFlow({start:600,end:604,resumeAt:602,verifiedPosts:true});
 assert.equal(r.resumed,true);assert.equal(r.scope,'continuous engine audit, not browser');
 assert.deepEqual(Object.keys(r.labor.places),[...SIX_SUPPLY_POSTS]);
 assert.equal(r.labor.gate,'observed supply posts');
 for(const p of Object.values(r.labor.places))assert.ok(p.scheduledSamples>=p.settledSamples);
 assert.ok(r.labor.places.cafe.settledSamples>0);
});

test('the audit does not credit a planned garden post without a stationary body on the real spot',()=>{
 const n={id:'yuna',plan:{kind:'work',place:'jardin',key:'inspection'}};
 const p={x:16.2,z:-30.48},actor={...n,...p},view={actor,phase:'street'};
 assert.equal(outdoorPostWitness(n,view,{point:p}),true);
 for(const fail of [{...view,phase:'arriving'},{...view,room:{id:'garden-room'}},
  {...view,actor:{...actor,x:16.59}},{...view,actor:{...actor,walking:true}},{...view,actor:{...actor,plan:{...n.plan,key:'old'}}}]){
  assert.equal(outdoorPostWitness(n,fail,{point:p}),false);
 }
});
