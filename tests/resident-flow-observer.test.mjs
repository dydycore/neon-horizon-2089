import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityStreetActivityObserver} from '../scripts/resident-flow-observer.mjs';

test('the departure room is counted from the body, never from the next destination',()=>{
 const n={id:'maya',name:'Maya',x:0,z:0,plan:{kind:'errand',place:'epicerie',key:'next'}};
 const sample=createCityStreetActivityObserver({thresholdSeconds:.25});
 sample.sample({seconds:.25,minute:100,residents:[n],locations:{maya:{venueId:'epicerie'}},
  visible:new Map([['maya',{actor:{...n,motionPhase:'leaving'},room:{type:'venue',venueId:'police'}}]])});
 const report=sample.report();
 assert.deepEqual(report.residents[0].places,['police']);
 assert.equal(report.episodes[0].actualPlace,'police');
 assert.equal(report.episodes[0].destination,'epicerie');
});

test('unobserved bodies remain diagnostic leads, not part of street crowds',()=>{
 const missing={id:'tao',name:'Tao',x:0,z:0,plan:{kind:'work',place:'cantine',key:'work'}};
 const street={...missing,id:'emma',walking:true};
 const sleeping={...missing,id:'nami',plan:{kind:'rest'}};
 const observer=createCityStreetActivityObserver({thresholdSeconds:.25});
 observer.sample({seconds:.25,minute:100,residents:[missing,street,sleeping],visible:new Map([['emma',{actor:street}]])});
 const report=observer.report();
 assert.equal(report.unlocatedSamples,1);
 assert.equal(report.places.find(row=>row.id==='rue').peak,1);
 assert.deepEqual(report.places.find(row=>row.id==='rue').peakActors,['emma']);
 assert.equal(report.episodes.find(row=>row.id==='tao').actualPlace,null);
 assert.deepEqual(report.residents.find(row=>row.id==='tao').places,[]);
});

test('a grounded hobby at a home desk is purposeful, but a stale station ID is not',()=>{
 const n={id:'emma',x:3,z:5,plan:{kind:'leisure',place:'home',key:'draw'},motionPhase:'active',activityPose:'home-project',activityStationId:'desk'};
 const room={type:'apartment',residentId:n.id,activityStations:[{id:'desk',x:3,z:5}]};
 const observer=createCityStreetActivityObserver({thresholdSeconds:.25});
 for(const x of [3,4])observer.sample({seconds:.25,minute:100,residents:[n],visible:new Map([[n.id,{actor:{...n,x},room}]])});
 assert.deepEqual(observer.report().residents[0].tallies,{purposeful:1,idle:1});
});

test('an actual projector task during a social slot is purposeful, not idle or present by plan alone',()=>{
 const h={id:'hugo',x:4.5,z:-7,plan:{kind:'social',place:'place',key:'prepare',communityWorkstation:'projection-prep'},
  motionPhase:'active',activityPose:'repair',activityStationId:'projection'};
 const room={type:'venue',venueId:'place',activityStations:[{id:'projection',actorId:'hugo',x:h.x,z:h.z,pose:'repair',
  communityWorkstation:'projection-prep',observableLabel:'Ajuste l’objectif du projecteur portatif'}]};
 const observer=createCityStreetActivityObserver({thresholdSeconds:.25});
 for(const x of [4.5,5.5])observer.sample({seconds:.25,minute:765,residents:[h],visible:new Map([[h.id,{actor:{...h,x},room}]])});
 assert.deepEqual(observer.report().residents[0].tallies,{purposeful:1,idle:1});
});

test('a visible water pause at the actual fountain is not flagged as standing idle',()=>{
 const observer=createCityStreetActivityObserver({thresholdSeconds:1});
 const n={id:'romy',name:'Romy',x:1,z:2,plan:{key:'eau:romy:180',kind:'errand',place:'gare',waterDuty:true}};
 const actor={...n,activityStationId:'gare:water',motionPhase:'active',activityPose:'drink-water'};
 const tap={id:'gare:water',x:1,z:2,kinds:['food-water']};
 observer.sample({seconds:1,minute:180,residents:[n],visible:new Map([[n.id,{actor,room:{type:'venue',venueId:'gare',activityStations:[tap]}}]])});
 const r=observer.report();assert.equal(r.residents[0].tallies.purposeful,1);assert.deepEqual(r.episodes,[]);
});

test('the city audit recognises a physically confirmed garden hobby, not a scheduled or obstructed one',async()=>{
 const {auditStreetActor}=await import('../scripts/audit-daily-resident-flow.mjs');
 const {GARDEN_ACTIVITY_SPOTS}=await import('../simulation.mjs');
 const key='0:walk',spot='east-resonance',pos=GARDEN_ACTIVITY_SPOTS[spot];
 const n={id:'yuna',name:'Yuna',x:pos.x,z:pos.z,streetTransitionPhase:'street',
  plan:{kind:'leisure',place:'jardin',key:key+'|garden-movement',pocketPark:spot,leisureSpot:spot,leisureActivity:'dance'},
  gardenLeisure:{key,spot,activity:'dance',seconds:2,done:false}};
 const obs=createCityStreetActivityObserver({thresholdSeconds:1});
 for(const [actor,bystanders] of [[n,[]],[{...n,gardenLeisure:{...n.gardenLeisure,seconds:0}},[]],[n,[{id:'other',x:pos.x+.4,z:pos.z}]]]){
  obs.sample({seconds:1,minute:1113,residents:[actor],visible:new Map([[n.id,{actor:auditStreetActor(actor,[actor,...bystanders],[]),outdoorArea:true,phase:'street'}]])});
 }
 assert.deepEqual(obs.report().residents[0].tallies,{purposeful:1,idle:2});
});
