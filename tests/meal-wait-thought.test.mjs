import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveVisibleResidentActivity as activity,visibleResidentThought as thought} from '../public/visible-resident-activity.js';

for(const venueId of ['epicerie','boulangerie'])test('actual meal stage controls the thought at '+venueId,()=>{
 const n={id:'miko',x:0,z:2,plan:{kind:'meal',place:venueId,key:'meal-now'},hunger:31,energy:76,motionPhase:'active',activityPose:'idle'};
 const s={id:'meal-seat',x:n.x,z:n.z,seatHeight:.55,groceryMealSeat:venueId==='epicerie',bakeryMealSeat:venueId==='boulangerie'};
 const scene={indoors:true,venueId,stations:[s]};
 const before={...n,lastMealKey:'meal-yesterday'};
 assert.equal(thought(before,activity(before,scene)),'J’attends qu’on me serve.');
 const paid={...n,lastMealKey:n.plan.key,hunger:81};
 const awaiting=activity(paid,scene);
 assert.equal(awaiting.servedWithoutSeat,true);
 assert.equal(thought(paid,awaiting),'J’ai reçu ma portion. J’attends une place pour manger.');
 const seated={...paid,activityStationId:s.id,seatHeight:s.seatHeight,activityPose:'sit-eat'};
 assert.equal(thought(seated,activity(seated,scene)),null);
 const finished={...seated,hunger:0};
 assert.equal(thought(finished,activity(finished,scene)),null);
 assert.equal(thought({...paid,held:true},awaiting),null);
});
