import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveVisibleResidentActivity as activity} from '../public/visible-resident-activity.js';
const base={id:'hugo',x:1,z:2,plan:{kind:'work',key:'d1-work'},activityPose:'work',motionPhase:'active',activityStationId:'station'};
test('work is visibly grounded: actual station and exact presence, not an inferred street job',()=>{
 const station={id:'station',x:1,z:2};
 assert.equal(activity(base,{indoors:true,stations:[station]}).label,'Travaille à son poste');
 for(const [n,context] of [[base,{}],[{...base,x:2},{indoors:true,stations:[station]}],[{...base,motionPhase:'arriving'},{indoors:true,stations:[station]}]]){
  const state=activity(n,context);
  assert.equal(state.pose,'idle');assert.doesNotMatch(state.label,/Travaille à son poste/);
 }
});
test('a meal cannot be observed while waiting or without an actual portion',()=>{
 const n={...base,activityPose:'sit-eat',seatHeight:.47,plan:{kind:'meal',key:'lunch'}};
 const c={indoors:true,stations:[{id:'station',x:1,z:2,seatHeight:.47}]};
 assert.equal(activity(n,c).pose,'sit-social');
 assert.equal(activity(n,c).label,'Attend son repas, assis');
 assert.equal(activity({...n,lastMealKey:'lunch'},c).pose,'sit-eat');
 assert.equal(activity({...n,lastMealKey:'lunch',motionQueued:true},c).gesture,'wait');
});
test('an actual bench, walking, speaking and observed activity remain distinct',()=>{
 assert.equal(activity({...base,walking:true}).pose,'walk');
 assert.equal(activity({...base,conversationGesture:'listen'}).label,'Écoute son interlocuteur');
 const seated={...base,activityPose:'sit-social',seatId:'bench',seatHeight:.48};
 assert.match(activity(seated).label,/banc/);
 assert.equal(activity(seated,{reducedMotion:true}).label,'Se repose sur le banc');
 assert.equal(activity({...base,observedLeisure:{label:'Danse',pose:'dance'}}).label,'Danse');
 assert.equal(activity({...base,plan:{kind:'leisure'}},{outdoorArea:true}).gesture,'rest');
});
