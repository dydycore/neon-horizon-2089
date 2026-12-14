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
test('a real free chair is not proof of a serving; only the current settled drink shows a cup',()=>{
 const n={...base,plan:{kind:'leisure',key:'cafe:today',place:'cafe'},activityPose:'sit-drink',seatHeight:.47};
 const c={indoors:true,venueId:'cafe',stations:[{id:'station',x:1,z:2,seatHeight:.47,kinds:['leisure']}]};
 assert.deepEqual(activity(n,c),{label:'Prend un moment assis',gesture:'rest',pose:'sit-social'});
 const drink={place:'cafe',key:'cafe:today'};
 assert.equal(activity({...n,observedDrink:drink},c).pose,'sit-drink');
 assert.equal(activity({...n,observedDrink:{...drink,key:'old'}},c).pose,'sit-social');
 assert.notEqual(activity({...n,observedDrink:drink,x:3},c).pose,'sit-drink');
 assert.equal(activity({...n,observedDrink:drink,walking:true},c).pose,'walk');
 assert.equal(activity({...n,motionPhase:'arriving',observedDrink:drink},c).pose,'idle');
});

test('the water animation is visible at the exact active tap and not while approaching it',()=>{
 const regular={...base,plan:{kind:'errand',place:'gare',key:'water-step',waterDuty:true},activityPose:'drink-water'};
 const tap={id:'station',x:1,z:2,kinds:['food-water']};
 const context={indoors:true,venueId:'gare',stations:[tap]};
 assert.deepEqual(activity(regular,context),{label:'Prend de l’eau à la fontaine',pose:'drink-water',gesture:null});
 assert.notEqual(activity({...regular,motionPhase:'arriving'},context).pose,'drink-water');
 assert.notEqual(activity({...regular,x:2},context).pose,'drink-water');
 assert.notEqual(activity({...regular,plan:{...regular.plan,waterDuty:false}},context).pose,'drink-water');
 assert.notEqual(activity(regular,{...context,stations:[{...tap,kinds:['work']}]}).pose,'drink-water');
 assert.notEqual(activity(regular,{...context,venueId:'bar'}).pose,'drink-water');
 const home={...regular,plan:{...regular.plan,place:'home'}};
 assert.equal(activity(home,{indoors:true,stations:[{...tap,kinds:['home-water']}]}).label,'Prend de l’eau au robinet de sa cuisine');
});

test('a resident off the workstation is not shown as queued without a witnessed station wait',()=>{
 const n={...base,activityStationId:null};
 assert.equal(activity(n,{indoors:true,stations:[]}).label,'Est sur place, sans activité observable');
 assert.equal(activity({...n,waitingForWorkstation:true},{indoors:true}).label,'Attend qu’un poste se libère');
 assert.equal(activity({...n,waitingForWorkstation:true,motionQueued:true},{indoors:true}).label,'Attend que le passage se libère');
});

test('garden tending is only visible at the resident’s assigned greenhouse bed',()=>{
 const n={...base,plan:{kind:'work',key:'garden:today',place:'jardin',gardenWorkStation:'bay-a'},activityPose:'garden-tend'};
 const s={id:'station',x:1,z:2,greenhouseBay:'bay-a'};
 const context={indoors:true,venueId:'jardin',stations:[s]};
 assert.equal(activity(n,context).pose,'garden-tend');
 assert.notEqual(activity(n,{...context,stations:[{...s,greenhouseBay:'bay-b'}]}).pose,'garden-tend');
 assert.notEqual(activity(n,{...context,venueId:'fabrique'}).pose,'garden-tend');
 assert.notEqual(activity({...n,x:1.5},context).pose,'garden-tend');
});
