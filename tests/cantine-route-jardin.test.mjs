import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,PLACES} from '../simulation.mjs';
import {buildInteriorCatalog,createInteriorRoom,residentInterior,layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {createCityDirector} from '../public/city-director.js';
import {createCityInventions} from '../public/city-inventions.js';
import {createCitySupply} from '../public/city-supply.js';
import {createCityFoodChain} from '../public/city-food-chain.js';
import {createVenueBudgets} from '../public/venue-budgets.js';

test('the mature Jardin crate reaches the two actual stations, crossing the street before a Cantine receipt',()=>{
 const people=['miko','alba','iris'],start=2080;
 const sim=createLifeSimulation(characters.filter(c=>people.includes(c.id)),null,1000,
  {startMinute:start,minutesPerSecond:1,openAvenue:true,offlineCatchUp:false});
 const buildings=[];for(const x of [-18,18])for(let z=22;z>=-104;z-=18)buildings.push({x,z,w:15,d:13,h:32});
 const cat=buildInteriorCatalog(buildings,sim.residents,PLACES);
 const locate=n=>residentInterior(n,cat);
 const scenes=Object.fromEntries(['jardin','cantine'].map(venueId=>{
  const b=cat.buildings.find(x=>x.id===cat.venueBuilding[venueId]);
  const room=createInteriorRoom(b,{type:'venue',venueId},sim.residents,{foodStations:true});
  const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
  motion.update({room,residents:[]});return [venueId,{room,motion}];
 }));
 const names=[{id:'jardin',kind:'public',operatorId:'iris'},{id:'cantine',kind:'commerce',operatorId:'alba'}];
 const bank=createVenueBudgets({venues:()=>names}),garden=bank.get('jardin').balance,canteen=bank.get('cantine').balance;
 const farm=createCityInventions({residents:sim.residents,saved:{version:1,projects:[{recipe:'cereales-serre',actor:'iris',minute:100,finishedAt:1540}],dreams:[]}});
 const city=createCityDirector({residents:sim.residents,separateCantineStock:true});
 let moved=0,prev='',fallback=0,supply,recipe;
 const evidence={};
 const env={residents:sim.residents,capacityStatus:city.capacityStatus,deliverSupply:city.deliverSupply,
  paySupply:()=>{fallback++;return false;},localStaples:{offer:farm.stapleOffer,
   reserve:(lot,m,cost)=>farm.reserveStapleLot(lot.id,m,()=>bank.transfer({from:'cantine',to:'jardin',manager:'alba',clerk:'iris',amount:cost,minute:m}))},
  cantineCourier:{
   at:(id,task,source)=>{
    const n=sim.get(id),place=task==='collect'?source:'cantine',s=scenes[place],actor=evidence[place]?.find(a=>a.id===id);
    const spot=s?.room.activityStations.find(q=>q.id===actor?.activityStationId&&q.kinds.includes('food-'+task));
    return n.plan.foodDuty===task&&!n.walking&&!n.route.length&&locate(n)?.venueId===place&&!!spot&&
     actor.motionPhase==='active'&&Math.hypot(spot.x-actor.x,spot.z-actor.z)<.28;
   },
   moved:id=>{const n=sim.get(id),xy=n.x.toFixed(2)+':'+n.z.toFixed(2);
    if(n.walking&&n.route.length&&xy!==prev){moved++;prev=xy;}return moved>=2;}
  }};
 supply=createCitySupply({...env,saved:{version:1,media:6,wear:0,cantineDepot:0,orders:[],events:[],visits:{}}});
 sim.installResidentDirections((n,b)=>{
  if(n.id==='alba')return {...b,kind:'work',place:'cantine',outdoor:false,serviceInterior:true,key:'staff:alba'};
  const d=supply.duty(n.id)||recipe?.duty(n.id);
  return d&&{...b,foodDuty:d.task,place:d.place,kind:'work',outdoor:false,serviceInterior:true,key:'supplier:'+d.task+':'+d.id};
 });
 let reloaded=false;const cityFood=city.overview().food;
 for(let i=0;i<300&&city.capacityStatus().cantineFood===0;i++){
  for(const [id,s] of Object.entries(scenes)){
   const residents=sim.residents.filter(n=>locate(n)?.venueId===id);
   evidence[id]=s.motion.update({room:s.room,residents,allResidents:sim.residents,dt:.16});
  }
  supply.advance({minute:sim.minute,elapsed:1,locate});
  if(!reloaded&&supply.report('cantine').pending?.carrier==='miko'){
   assert.equal(city.capacityStatus().cantineFood,0);
   supply=createCitySupply({...env,saved:JSON.parse(JSON.stringify(supply.snapshot()))});reloaded=true;
  }
  sim.advance(1);
 }
 assert.ok(reloaded&&moved>=2);
 assert.equal(city.capacityStatus().cantineFood,16);
 assert.equal(city.overview().food,cityFood);
 assert.equal(bank.get('jardin').balance,garden+7);
 assert.equal(bank.get('cantine').balance,canteen-7);
 assert.equal(supply.events()[0].actor,'alba');
 assert.equal(supply.events()[0].lot,'cereales-serre:100:0');
 assert.equal(fallback,0);

 // A fruit already received by the same kitchen is waiting for the base;
 // only the existing cook station can convert one of these 16 units.
 const fruitId='banane:90:0',received=Math.floor(sim.minute)-2;
 recipe=createCityFoodChain({known:id=>people.includes(id),findClerk:()=> 'alba',
  saved:{version:3,lots:[{id:fruitId,grower:'iris',carrier:'miko',moved:true,left:8,dispatchedAt:received-4,
   receivedAt:received,receivedBy:'alba',preparedAt:null,preparedBy:null,servedAt:null,buyerId:null,clerkId:null}]},
  operations:{pickCook:()=> 'iris',hasStaple:()=>city.capacityStatus().cantineFood>0,takeStaple:city.takeCantineStaple,
   at:(id,task)=>env.cantineCourier.at(id,task)}});
 let paid=0;
 assert.equal(recipe.purchase({id:fruitId,minute:sim.minute,clerkId:'alba',settle:()=>{paid++;return true;}}),null);
 assert.equal(paid,0);
 const room=scenes.cantine;
 for(let frame=0;frame<275&&recipe.menu(sim.minute).ready===0;frame++){
  const residents=sim.residents.filter(n=>locate(n)?.venueId==='cantine');
  evidence.cantine=room.motion.update({room:room.room,residents,allResidents:sim.residents,dt:.16});
  recipe.advance({minute:sim.minute,elapsed:1});
  sim.advance(1);
 }
 assert.equal(recipe.menu(sim.minute).ready,1);
 assert.equal(city.capacityStatus().cantineFood,15);
 assert.equal(recipe.purchase({id:fruitId,minute:sim.minute,clerkId:'alba',settle:()=>{paid++;return true;}})?.id,fruitId);
 assert.equal(recipe.purchase({id:fruitId,minute:sim.minute,clerkId:'alba',settle:()=>{paid++;return true;}}),null);
 assert.equal(paid,1);
});
