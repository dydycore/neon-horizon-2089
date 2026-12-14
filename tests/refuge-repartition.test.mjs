import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createCityDirector} from '../public/city-director.js';
import {createLifeSimulation,advanceMealHunger,LIFE_PROFILES,PLACES} from '../simulation.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {createInteriorRoom,layoutInteriorResidents,stationClear} from '../interiors.mjs';
const time=600,base={key:'0:meal',kind:'meal',place:'epicerie',day:0};
const who=(id,credits,hunger)=>({id,name:id,credits,hunger,x:0,z:0,walking:false,route:[]});
test('at 10:00 the normal world sends the seven previous Refuge detours to real household supplies instead',()=>{
 const services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const sim=createLifeSimulation(characters,null,1000,{startMinute:time,openAvenue:true,pocketVisits:true,offlineCatchUp:false,
  directorFactory:sim=>createCityDirector({residents:sim.residents,fresh:true,minute:time,resolveVenue:id=>services[id],
   preparedCantine:()=>0,mealFallbackStaff:()=>null,mealFallbackPresence:()=>false,
   venueOpenAt:(id,m)=>cityVenueOpenAt(services,id,m),requireCantineArrival:true,separateCantineStock:true})});
 const home=sim.residents.filter(n=>n.plan.stage==='meal-closed-home');
 assert.deepEqual(home.map(x=>x.id),['iris','miko','nami','yuna','finn','tess','malik']);
 assert.deepEqual(sim.residents.filter(n=>n.plan.directorTag==='refuge').map(n=>n.id),[]);
 assert.equal(home.every(n=>n.plan.place==='home'&&sim.director.snapshot().people[n.id].pantry>0),true);
 assert.equal(sim.get('oscar').plan.place,'cafe');
 assert.equal(sim.get('kael').plan.place,'fabrique');
 assert.equal(cityVenueOpenAt(services,'place',60),true);
});
test('a closed shop reroutes home, to a staffed affordable till, or free Refuge; actual eating happens once, then the resident leaves',()=>{
 const home=who('iris',20,75),payer=who('miko',30,65),emergency=who('nami',0,90),clerk=who('oscar',12,55);
 clerk.plan={kind:'work',place:'cafe',key:'0:cafe'};
 const cast=[home,payer,emergency,clerk],saved=createCityDirector({residents:cast}).snapshot();
 saved.people.miko.pantry=0;saved.people.nami.pantry=0;
 const positions=new Map();let grocerOpen=false;
 const model=createCityDirector({residents:cast,saved,resolveVenue:v=>({name:v,operatorId:v==='cafe'?'oscar':null}),
  venueOpenAt:v=>v==='cafe'||v==='place'||v==='epicerie'&&grocerOpen,mealFallbackStaff:v=>v==='cafe'?'oscar':null,
  mealFallbackPresence:(id,v)=>positions.get(id)===v});
 for(const n of cast.slice(0,3))n.plan=model.route(n,base,time);
 assert.deepEqual(cast.slice(0,3).map(n=>n.plan.place),['home','cafe','place']);
 assert.equal(model.consumeMeal(emergency,time+1),false,'no meal before entering Refuge');
 assert.equal(model.consumeMeal(home,time+1),false,'no meal on the way home');
 grocerOpen=true;
 assert.equal(model.route(home,base,time+2).place,'home','opening the store does not reverse a trip already started');
 positions.set('nami','place');positions.set('iris','home');positions.set('miko','cafe');
 assert.equal(model.consumeMeal(emergency,time+3),true);
 assert.equal(model.consumeMeal(home,time+3),true);
 assert.equal(model.consumeMeal(payer,time+3),true);
 assert.equal(model.consumeMeal(payer,time+4),true);
 assert.equal(model.journal().filter(e=>e.action==='meal').length,1);
 assert.equal(emergency.credits,0);
 assert.equal(model.route(emergency,base,time+4).kind,'meal','still eating');
 emergency.hunger=advanceMealHunger(emergency.hunger,50,true,true);
 const departure=model.route(emergency,base,time+5);
 assert.equal(departure.kind,'leisure');
 assert.equal(departure.place,'home');
 emergency.plan=departure;
 assert.equal(model.route(emergency,base,time+6).key,departure.key);
 assert.equal(model.route(emergency,{...base,kind:'work',place:'jardin',key:'0:work'},time+85).place,'jardin');
});
test('the two real Refuge chairs provide distinct supported eating animations',()=>{
 const room=createInteriorRoom({id:'qa-place',venueIds:['place'],floorCount:3},{type:'venue',venueId:'place'},[],{foodStations:true});
 const users=['iris','nami'].map(id=>({...who(id,0,65),plan:{kind:'meal',place:'place'}}));
 const seats=room.activityStations.filter(s=>s.observableLabel==='Mange son repas de secours');
 assert.equal(seats.length,2);
 assert.ok(seats.every(s=>stationClear(room,s)&&Number.isInteger(s.supportCollider)));
 const poses=layoutInteriorResidents(users,room);
 assert.deepEqual(new Set(poses.map(n=>n.activityStationId)),new Set(seats.map(s=>s.id)));
});
