import test from 'node:test';
import assert from 'node:assert/strict';
import {auditCampaignWindows} from '../scripts/audit-campaign-windows.mjs';
import {CAMPAIGN_PUBLIC_COPIES,LOCATIONS} from '../campaign.mjs';
const AFTERNOON_REHEARSAL=13*60;

test('EXT-113: the 13:00 calendar rehearsal uses hall records without changing staffed opening',()=>{
 for(const route of ['route_gentle','route_collective']){
  const result=auditCampaignWindows({start:AFTERNOON_REHEARSAL,route,spacing:2});
  assert.equal(result.completed,true);
  assert.deepEqual(result.stages.map(r=>r.mission),[1,2,3,4,5,6,7,8,9]);
  assert.ok(result.stages.slice(0,5).every(r=>r.wait===0));
  assert.equal(result.stages.reduce((n,r)=>n+r.wait,0),result.totalWait);
  assert.equal(Math.max(...result.stages.map(r=>r.longestWait)),result.maxWait);
  assert.ok(result.stages.every(r=>r.actions>0));
  // The audit is also a progress meter. Future access improvements must
  // not exceed the measured baseline, but may legitimately decrease it.
  assert.equal(result.totalWait,0);
  assert.equal(result.stages[5].wait,0);
  assert.equal(result.maxWait,0);
  assert.ok(result.stages.slice(6).every(r=>r.wait===0));
 }
 assert.ok(Object.keys(CAMPAIGN_PUBLIC_COPIES).every(id=>LOCATIONS.some(p=>p.id===id)));
 assert.ok(Object.isFrozen(CAMPAIGN_PUBLIC_COPIES)&&Object.isFrozen(CAMPAIGN_PUBLIC_COPIES.threshold_plate));
});

test('EXT-116: at 13:00 workshops stay reachable at several deliberate paces, but the audit still detects slow-route closures',()=>{
 for(const route of ['route_gentle','route_collective']){
  for(const spacing of [3,4,5,6,7]){
   const forecast=auditCampaignWindows({start:AFTERNOON_REHEARSAL,route,spacing});
   assert.equal(forecast.completed,true);
   assert.equal(forecast.totalWait,0,`${route}, ${spacing} minutes per action`);
  }
  const slow=auditCampaignWindows({start:AFTERNOON_REHEARSAL,route,spacing:12});
  assert.ok(slow.totalWait>0);
  assert.equal(slow.stages[6].source,'atelier');
 }
});


test('the actual 10:00 start is audited separately and is not a promise of live access',()=>{
 for(const route of ['route_gentle','route_collective']){
  const morning=auditCampaignWindows({route,spacing:2});
  assert.deepEqual(morning,auditCampaignWindows({start:600,route,spacing:2}));
  assert.equal(morning.completed,true);
  assert.ok(morning.stages.slice(0,5).every(r=>r.wait===0));
  assert.equal(morning.totalWait,0);
  assert.ok(morning.stages.every(s=>s.wait===0));
 }
});

test('the first clue points to the open public copy if the player is still inside after closing',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../public/exploration.js',import.meta.url),'utf8');
 const block=source.slice(source.indexOf('function firstOpenLead(){'),source.indexOf('function guideMissionExit(){'));
 let here='cafe',open={cafe:true,place:true};
 const view={mission:{index:1},objectives:[{done:false,pointId:'arrival_map'}]};
 const run=new Function('ctx','const {catalog,serviceState,atVenue}=ctx;'+block+';return ()=>missionHudLabel(ctx.view,firstOpenLead());')({
  catalog:{venueBuilding:{cafe:'a',place:'b'}},serviceState:id=>({venueOpen:open[id]}),atVenue:id=>here===id,view
 });
 assert.match(run(),/Lis le plan/);
 open.cafe=false;
 assert.match(run(),/Va à la Maison des possibles/);
 here='place';
 assert.match(run(),/Lis le plan/);
 view.objectives[0].pointId='welcome_record';
 assert.match(run(),/Lis les messages/);
 open.cafe=true;assert.match(run(),/Lis les messages/);
 open.cafe=false;open.place=false;
 assert.match(run(),/Vérifie les lieux accessibles/);
});
