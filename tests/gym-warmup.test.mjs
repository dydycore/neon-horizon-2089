import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {auditDailyResidentFlow} from '../scripts/audit-daily-resident-flow.mjs';
import {REAL_GAME_MINUTES_PER_SECOND} from '../public/real-game-clock.js';
import {resolveVisibleResidentActivity} from '../public/visible-resident-activity.js';
import {residentActivityPose} from '../public/visuals.js';

test('Jade actually uses a gym station rather than standing idle during her visit',()=>{
 const audit=auditDailyResidentFlow({start:1174,end:1179,resumeAt:1190,rate:REAL_GAME_MINUTES_PER_SECOND,verifiedPosts:true,traceId:'jade'});
 assert.equal(audit.transitions.length,1);
 const [seen]=audit.transitions;
 assert.equal(seen.place,'sport');
 assert.equal(seen.pose,'stretch');
 assert.match(seen.station,/^sport:/);
 assert.notEqual(seen.thought,null);
 const counts=audit.residents.find(n=>n.id==='jade').tallies;
 assert.ok(counts.purposeful>=1200);
 assert.equal(counts.idle,undefined);
});

test('only a settled leisure visitor on the reserved mat is described as stretching',()=>{
 const a={id:'jade',x:1,z:2,plan:{place:'sport',kind:'leisure'},motionPhase:'active',activityPose:'stretch',activityStationId:'sport:5'};
 const s={id:'sport:5',x:1,z:2,pose:'stretch',kinds:['leisure'],gymWarmup:true};
 const ctx={indoors:true,venueId:'sport',stations:[s]};
 const inspect=(copy, opts={})=>resolveVisibleResidentActivity({...a,...copy},{...ctx,...opts});
 assert.equal(inspect({}).gymWarmup,true);
 for(const override of [{x:2},{activityStationId:null},{activityPose:'idle'},{walking:true},{held:true},{motionQueued:true},{motionPhase:'arriving'},{conversationGesture:'talk'},{plan:{place:'sport',kind:'work'}}])
  assert.notEqual(inspect(override)?.gymWarmup,true);
 assert.notEqual(inspect({},{venueId:'gym-test'})?.gymWarmup,true);
 assert.notEqual(inspect({},{stations:[{...s,gymWarmup:false}]})?.gymWarmup,true);
});

test('the gym stretching pose moves the hands and respects reduced motion',()=>{
 const n={...characters.find(c=>c.id==='jade'),walking:false,motionPhase:'active',activityPose:'stretch',route:[],plan:{kind:'leisure',place:'sport'}};
 assert.notDeepEqual(residentActivityPose(n,0).hands,residentActivityPose(n,2).hands);
 const reduced={...n,reduceMotion:true};
 assert.deepEqual(residentActivityPose(reduced,0).hands,residentActivityPose(reduced,2).hands);
});
