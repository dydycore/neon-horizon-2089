import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,PLACES,makeRoute} from '../simulation.mjs';
import {buildInteriorCatalog,createInteriorRoom,residentInterior,layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {createCityDirector} from '../public/city-director.js';
import {createCityInventions} from '../public/city-inventions.js';
import {createCitySupply} from '../public/city-supply.js';
import {createCityFoodChain} from '../public/city-food-chain.js';
import {createVenueBudgets} from '../public/venue-budgets.js';
import {createAirMobility,airCurbStop,airDoorStop} from '../public/air-mobility.js';
import {createCityWater} from '../public/city-water.js';
import {CARGO_ID} from '../public/cargo-prototype.js';

for (const [waitForClerk,flight] of [[false,false],[true,false],[true,true]]) test(flight
 ? 'a paid depot order goes from unloaded Miko through a service flight, reload and staffed preparation to a resident bowl sale'
 : waitForClerk
 ? 'a real Jardin delivery waits for Alba at the Cantine and survives reload before cooking'
 : 'the mature Jardin crate reaches the two actual stations, crossing the street before a Cantine receipt',()=>{
 const people=['miko','alba','iris',...(flight?['elio']:[])],start=2080;
 const source=flight?'gare':'jardin';
 const sim=createLifeSimulation(characters.filter(c=>people.includes(c.id)),null,1000,
  {startMinute:start,minutesPerSecond:1,openAvenue:true,offlineCatchUp:false});
 const buildings=[];for(const x of [-18,18])for(let z=22;z>=-104;z-=18)buildings.push({x,z,w:15,d:13,h:32});
 const cat=buildInteriorCatalog(buildings,sim.residents,PLACES);
 const locate=n=>residentInterior(n,cat);
 const scenes=Object.fromEntries([source,'cantine'].map(venueId=>{
  const b=cat.buildings.find(x=>x.id===cat.venueBuilding[venueId]);
  const room=createInteriorRoom(b,{type:'venue',venueId},sim.residents,{foodStations:true});
  const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
  motion.update({room,residents:[]});return [venueId,{room,motion}];
 }));
 const names=[{id:'jardin',kind:'public',operatorId:'iris'},{id:'cantine',kind:'commerce',operatorId:'alba'}];
 const bank=createVenueBudgets({venues:()=>names}),garden=bank.get('jardin').balance,canteen=bank.get('cantine').balance;
 const farm=createCityInventions({residents:sim.residents,saved:{version:1,projects:[{recipe:'cereales-serre',actor:'iris',minute:100,finishedAt:1540}],dreams:[]}});
 let moved=0,prev='',fallback=0,supply,recipe,clerkExpected=true,waitFrames=0,waitingReloaded=false,buyerExpected=false;
 const city=createCityDirector({residents:sim.residents,separateCantineStock:true,
  ...(flight?{resolveVenue:()=>({operatorId:'alba',ownerId:'alba'}),venueOpenAt:()=>true,
   preparedCantine:m=>recipe?.menu(m).ready??0,settlePreparedCantine:e=>recipe?.paidMeal(e)}:{})});
 city.installVenueBudgets(bank);
 const water=createCityWater();
 let ride,landing=null,charges=0,actuallyAloft=false,lotID=null,boardCredits=null;
 const air=createAirMobility({residents:sim.residents,balance:id=>sim.get(id).credits,cargoReady:()=>flight,
  charge:()=>{charges++;return false;},authorizeWork:r=>r.owner==='miko'&&r.vehicleId===CARGO_ID&&
   r.to==='venue:cantine'&&r.planKey===sim.get(r.owner).plan.key&&supply.cantineCargo(r.owner)?.id===lotID});
 const door=cat.buildings.find(x=>x.id===cat.venueBuilding.cantine).door;
 const drop=airDoorStop('venue:cantine',door,'Cantine');
 if(flight){assert.ok(air.registerCargo());assert.ok(air.registerStop(drop));}

 const evidence={};
 const env={residents:sim.residents,capacityStatus:city.capacityStatus,deliverSupply:city.deliverSupply,
  paySupply:(...params)=>{fallback++;return flight&&city.paySupply(...params);},localStaples:{offer:flight?undefined:farm.stapleOffer,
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
 supply=createCitySupply({...env,saved:{version:1,media:6,wear:0,cantineDepot:flight?48:0,orders:[],events:[],visits:{}}});
 sim.installResidentDirections((n,b)=>{
  if(n.id==='elio'&&buyerExpected)return {...b,kind:'meal',place:'cantine',outdoor:false,serviceInterior:true,key:'tester:cantine:repas'};
  if(n.id==='alba')return {...b,kind:'work',place:clerkExpected?'cantine':'epicerie',outdoor:false,serviceInterior:true,key:'staff:alba:'+clerkExpected};
  const d=supply.duty(n.id)||recipe?.duty(n.id);
  return d&&{...b,foodDuty:d.task,place:d.place,kind:'work',outdoor:false,serviceInterior:true,key:'supplier:'+d.task+':'+d.id};
 });
 let reloaded=false;const cityFood=city.overview().food;
 assert.equal(supply.cantineCargo('miko'),null);
 for(let i=0;i<360&&city.capacityStatus().cantineFood===0;i++){
  for(const [id,s] of Object.entries(scenes)){
   const residents=sim.residents.filter(n=>locate(n)?.venueId===id);
   evidence[id]=s.motion.update({room:s.room,residents,allResidents:sim.residents,dt:.16});
  }
  supply.advance({minute:sim.minute,elapsed:1,locate});
  if(flight){
   const n=sim.get('miko'),cargo=supply.cantineCargo(n.id);
   if(!lotID&&cargo){lotID=cargo.id;assert.match(lotID,/^cantine-/);assert.equal(cargo.source,'gare');}
   if(cargo)assert.equal(cargo.id,lotID);
   if(cargo&&moved>=2&&!ride&&n.walking&&n.plan.foodDuty==='deliver'){
    const pickup=airCurbStop(n);
    assert.ok(pickup&&Math.hypot(drop.x-pickup.x,drop.z-pickup.z)>=24);assert.ok(air.registerStop(pickup));
    const booked=air.reserve({owner:n.id,from:pickup.id,to:drop.id,planKey:n.plan.key,requestId:'service:proof',work:true});
    assert.ok(booked.ok);ride=booked.ride;
    n.held=true;n.walking=false;
    boardCredits=n.credits;
   }
   if(ride&&!landing){
    air.advance({seconds:.5,minutes:1,hooks:{onDrop:(r,p)=>{
     assert.equal(r.id,ride.id);assert.equal(p.id,drop.id);assert.equal(supply.cantineCargo(n.id)?.id,lotID);
     landing=p.id;n.held=false;n.x=p.x;n.z=p.z;n.route=makeRoute(n,n.destination,n.profile.index,true);n.walking=!!n.route.length;
     return true;
    }}});
    if(air.active(n.id)?.phase==='waiting'){
     assert.equal(air.board(n.id,ride.id,{near:Math.hypot(n.x-air.stop(ride.from,ride).x,n.z-air.stop(ride.from,ride).z)<1.5}).ride.payment,'included');
     assert.equal(n.credits,boardCredits);
    }
    if(air.riderVehicle(n.id)?.y>4)actuallyAloft=true;
    assert.equal(city.capacityStatus().cantineFood,0);
   }
  }
  if(!reloaded&&supply.report('cantine').pending?.carrier==='miko'){
   assert.equal(city.capacityStatus().cantineFood,0);
   supply=createCitySupply({...env,saved:JSON.parse(JSON.stringify(supply.snapshot()))});reloaded=true;if(waitForClerk)clerkExpected=false;
  }
  if(waitForClerk&&!clerkExpected&&supply.report('cantine').pending?.carrier==='miko'&&env.cantineCourier.at('miko','deliver',null)){
   assert.notEqual(locate(sim.get('alba'))?.venueId,'cantine');
   assert.equal(city.capacityStatus().cantineFood,0,'the crate is not received by an empty station');
   assert.equal(bank.get('cantine').balance,canteen-(flight?9:7),'waiting does not create another payment');
   waitFrames++;
   if(waitFrames===6){
    supply=createCitySupply({...env,saved:JSON.parse(JSON.stringify(supply.snapshot()))});
    waitingReloaded=true;
   }
   if(waitFrames===12)clerkExpected=true;
  }
  sim.advance(1);
 }
 assert.ok(reloaded&&moved>=2);
 if(waitForClerk){assert.ok(waitingReloaded);assert.equal(waitFrames,12);}
 assert.equal(city.capacityStatus().cantineFood,16);
 assert.equal(city.overview().food,cityFood);
 assert.equal(bank.get('jardin').balance,garden+(flight?0:7));
 assert.equal(bank.get('cantine').balance,canteen-(flight?9:7));
 assert.equal(supply.events()[0].actor,'alba');
 if(flight){
  assert.ok(actuallyAloft);assert.equal(landing,'venue:cantine');assert.equal(charges,0);
  assert.equal(air.active('miko'),null);assert.equal(supply.cantineCargo('miko'),null);
  assert.equal(supply.events().filter(e=>e.place==='cantine'&&e.type==='shop_supply').length,1);
 }else assert.equal(supply.events()[0].lot,'cereales-serre:100:0');
 assert.equal(fallback,flight?1:0);

 // A fruit already received by the same kitchen is waiting for the base;
 // only the existing cook station can convert one of these 16 units.
 const fruitId='banane:90:0',received=Math.floor(sim.minute)-2;
 recipe=createCityFoodChain({known:id=>people.includes(id),findClerk:()=> 'alba',
  saved:{version:3,lots:[{id:fruitId,grower:'iris',carrier:'miko',moved:true,left:8,dispatchedAt:received-4,
   receivedAt:received,receivedBy:'alba',preparedAt:null,preparedBy:null,servedAt:null,buyerId:null,clerkId:null}]},
  operations:{pickCook:()=> 'iris',hasStaple:()=>city.capacityStatus().cantineFood>0,takeStaple:city.takeCantineStaple,
   at:(id,task)=>env.cantineCourier.at(id,task),...(flight?{hasWater:()=>water.view().potable>0,withWater:commit=>water.draw('cantine',commit)}:{})}});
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
 if(flight){
  assert.equal(water.view().potable,19);
  buyerExpected=true;
  const buyer=sim.get('elio');
  for(let i=0;i<240&&(locate(buyer)?.venueId!=='cantine'||buyer.walking||buyer.route.length);i++)sim.advance(1);
  assert.equal(locate(buyer)?.venueId,'cantine');
  const before=buyer.credits,credit=bank.get('cantine').balance;
  assert.equal(city.consumeMeal(buyer,sim.minute),true);
  assert.equal(city.consumeMeal(buyer,sim.minute),true); // idempotent replay
  assert.equal(buyer.credits,before-6);assert.equal(bank.get('cantine').balance,credit+6);
  assert.equal(recipe.menu(sim.minute).ready,0);assert.equal(recipe.status()[0].buyerId,'elio');
  assert.equal(city.journal().filter(e=>e.action==='meal'&&e.npc==='elio').length,1);
  return;
 }
 assert.equal(recipe.purchase({id:fruitId,minute:sim.minute,clerkId:'alba',settle:()=>{paid++;return true;}})?.id,fruitId);
 assert.equal(recipe.purchase({id:fruitId,minute:sim.minute,clerkId:'alba',settle:()=>{paid++;return true;}}),null);
 assert.equal(paid,1);
});
