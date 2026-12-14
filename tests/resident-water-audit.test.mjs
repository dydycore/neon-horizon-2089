import test from 'node:test';
import assert from 'node:assert/strict';
import {auditWaterStation} from '../scripts/resident-water-audit.mjs';
import {auditDailyResidentFlow} from '../scripts/audit-daily-resident-flow.mjs';

test('daily water audit requires an exact witnessed receiving body and real unblocked tap',()=>{
 const station={id:'home:kitchen-water',kinds:['home-water'],x:2,z:3};
 const view={actor:{id:'iris',plan:{key:'sip',waterDuty:true},motionPhase:'active',x:2,z:3,activityStationId:station.id},
  room:{type:'apartment',residentId:'iris',colliders:[],activityStations:[station]}};
 assert.equal(auditWaterStation('iris','sip','home:iris',view),true);
 assert.equal(auditWaterStation('iris','stale','home:iris',view),false);
 assert.equal(auditWaterStation('iris','sip','home:nami',view),false);
 assert.equal(auditWaterStation('iris','sip','home:iris',{...view,actor:{...view.actor,x:2.4}}),false);
 assert.equal(auditWaterStation('iris','sip','home:iris',{...view,actor:{...view.actor,walking:true}}),false);
 assert.equal(auditWaterStation('iris','sip','home:iris',{...view,room:{...view.room,colliders:[{x:2,z:3,w:1,d:1}]}}),false);
});

test('hydration preserves unknown evidence while disabled and zero is measurable when enabled',()=>{
 const opts={start:600,end:600.02,resumeAt:Infinity,rate:1/60,lifeBalance:true};
 const a=auditDailyResidentFlow(opts), b=auditDailyResidentFlow({...opts,hydration:true});
 assert.equal(a.lifeBalance.days.length,50);assert.equal(b.lifeBalance.days.length,50);
 assert.ok(a.lifeBalance.days.every(r=>r.drinksConfirmed===null));
 assert.ok(b.lifeBalance.days.every(r=>r.drinksConfirmed===0));
 assert.equal(b.hydration.tracked,50);
});
