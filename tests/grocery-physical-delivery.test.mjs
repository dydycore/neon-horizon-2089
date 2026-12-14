import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {createLifeSimulation,PLACES,lifePlan,LIFE_PROFILES} from '../simulation.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {buildInteriorCatalog,createInteriorRoom,residentInterior,layoutInteriorResidents,stationClear} from '../interiors.mjs';
import {createInteriorMotion} from '../public/interior-motion.js';
import {createCityDirector} from '../public/city-director.js';
import {createVenueBudgets} from '../public/venue-budgets.js';
import {createPlayerShopOrders,validatePlayerShopOrders} from '../public/player-shop-orders.js';

const baseSaved=()=>{const seed=createPlayerShopOrders().snapshot();seed.stock['epicerie:soupe']=0;return seed;};
const ask={venue:'epicerie',item:'soupe',clerk:'finn'};
test('soup stock only changes after physical collection, walking, and witnessed reception, even across reload',()=>{
 let spends=0,prep=false,moved=false,atStore=false,receiver=false,staff=true;
 const events=[],steps=[];
 const config={isClerkAtCounter:(_,id)=>id==='finn'&&staff,authorizeSupplier:({total})=>{spends+=total;return true;},
  soupCourier:{atDepot:()=>prep?'hugo':null,moving:id=>id==='hugo'&&moved,atGrocer:id=>id==='hugo'&&atStore,
   canReceive:id=>id==='finn'&&receiver,onProgress:e=>steps.push(e)},onEvent:e=>events.push(e)};
 let shop=createPlayerShopOrders({...config,saved:baseSaved()});
 const tick=(m,active=true)=>shop.advance({minute:m,active,getClerks:()=>staff?['finn']:[]});
 const stock=()=>shop.catalogue('epicerie','soupe')[0].stock;
 assert.ok(shop.request({...ask,minute:700}).ok);
 tick(700);for(let t=701;t<=750;t++)tick(t);
 assert.equal(spends,8);assert.equal(stock(),0);assert.equal(shop.wholesaleSoupStock(),20);
 assert.deepEqual(shop.soupDelivery(),{id:1,pickedAt:null,moved:false,remaining:0,carrier:null});
 prep=true;tick(751);assert.equal(shop.soupDelivery().carrier,'hugo');assert.equal(stock(),0);
 const before=JSON.parse(JSON.stringify(shop.snapshot()));assert.ok(validatePlayerShopOrders(before));
 shop=createPlayerShopOrders({...config,saved:before});
 staff=false;atStore=true;tick(752);tick(753);assert.equal(stock(),0);
 moved=true;tick(753);tick(754);assert.equal(stock(),0);
 staff=true;tick(755);assert.equal(stock(),0,'presence by itself is not a handoff');
 receiver=true;tick(756,false);tick(757);assert.equal(stock(),0,'closed browser minutes do not settle');
 tick(758);assert.equal(stock(),4);assert.equal(shop.soupDelivery(),null);
 tick(759);assert.equal(stock(),4);assert.equal(spends,8);
 assert.deepEqual(events.map(e=>e.type),['requested','ordered','delivered']);
 assert.deepEqual(steps.map(e=>[e.phase,e.carrier]),[['pickup','hugo'],['transport','hugo']]);
});

test('out-of-stock wholesaler does not charge; a legacy paid order acquires custody without a second payment',()=>{
 let spends=0;
 const cfg={known:id=>['miko','hugo','finn'].includes(id),isClerkAtCounter:(_,id)=>id==='finn',
  authorizeSupplier:()=>{spends++;return true;},soupCourier:{}};
 const state={...baseSaved(),soupDepotUnits:0};
 const empty=createPlayerShopOrders({...cfg,saved:state});
 empty.request({...ask,minute:700});empty.advance({minute:700,active:true});empty.advance({minute:701,active:true});
 assert.equal(spends,0);assert.equal(empty.journal().at(-1).type,'denied');
 const old=createPlayerShopOrders({saved:baseSaved(),authorizeSupplier:()=>true,isClerkAtCounter:()=>true});
 old.request({...ask,minute:700});old.advance({minute:700,active:true});old.advance({minute:701,active:true});
 const restored=createPlayerShopOrders({...cfg,saved:old.snapshot()});
 for(let minute=702;minute<=722;minute++)restored.advance({minute,active:true});
 assert.equal(restored.wholesaleSoupStock(),20);assert.equal(spends,0);
 assert.ok(restored.soupDelivery());assert.equal(restored.soupDelivery().pickedAt,null);
 assert.equal(restored.catalogue('epicerie','soupe')[0].stock,0);
});

for(const mode of ['manual','empty','last-two'])test('the real route planner delivers a '+mode+' order using the modeled stations and the grocery budget',()=>{
 const autonomous=mode!=='manual', scarce=mode==='last-two', initialSoup=scarce?2:0;
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const routeCode=game.slice(game.indexOf('function canGroceryCourier('),game.indexOf('function bakeryCourierPlan('));
 const cast=characters.filter(c=>['miko','hugo','finn'].includes(c.id));
 const sim=createLifeSimulation(cast,null,1000,{startMinute:680,minutesPerSecond:1,openAvenue:true,offlineCatchUp:false});
 const buildings=[]; for(const x of [-18,18])for(let z=22;z>=-104;z-=18)buildings.push({x,z,w:15,d:13,h:32});
 const interior=buildInteriorCatalog(buildings,sim.residents,PLACES);
 const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const rooms={};for(const venueId of ['gare','epicerie']){
  const building=interior.buildings.find(b=>b.id===interior.venueBuilding[venueId]);
  const room=createInteriorRoom(building,{type:'venue',venueId},sim.residents,{foodStations:true});
  rooms[venueId]={room,motion:createInteriorMotion({layoutResidents:layoutInteriorResidents}),positions:[]};
 }
 const locate=n=>residentInterior(n,interior);
 const budgets=createVenueBudgets({venues:()=>[{id:'epicerie',kind:'commerce',operatorId:'finn'}]});
 const wallet=budgets.get('epicerie').balance,progress=[];let shop,loaded=false,travel=0,previous='';
 const director=createCityDirector({residents:sim.residents});director.installVenueBudgets(budgets);
 function spot(id,venue,kind){
  const n=sim.get(id),r=rooms[venue],actor=r.positions.find(a=>a.id===id);
  const station=r.room.activityStations.find(s=>s.id===actor?.activityStationId&&s.kinds.includes(kind));
  return !!station&&stationClear(r.room,station)&&actor.motionPhase==='active'&&
   locate(n)?.venueId===venue&&!n.walking&&Math.hypot(actor.x-station.x,actor.z-station.z)<=.28;
 }
 const env={life:sim,residentPresence:n=>locate(n)?{kind:'room',loc:locate(n)}:{kind:'street'},airMobility:{active:()=>null},serviceCatalog:service,cityVenueOpenAt,
  availablePlan:lifePlan,get playerShop(){return shop;},supply:{duty:()=>null},foodChain:{duty:()=>null},
  gardenTrolley:{owns:()=>false},bakeryOven:{view:()=>({freight:null})}};
 const plan=new Function('env','with(env){'+routeCode+';return groceryCourierPlan;}')(env);
 sim.installResidentDirections((n,b,m)=>n.id==='finn'?
  ({...b,kind:'work',place:'epicerie',serviceInterior:true,outdoor:false,key:'epicerie:finn:shift'}):plan(n,b,m));
 const cfg={isClerkAtCounter:(_,id)=>id==='finn'&&spot(id,'epicerie','work'),
  ...(autonomous?{canAuditSoup:()=>spot('finn','epicerie','work')?'finn':null}:{}),
  authorizeSupplier:r=>director.paySupply('finn',r.minute,r.total,'Réserve une caisse de soupes.','epicerie'),
  soupCourier:{atDepot:()=>['miko','hugo'].find(id=>spot(id,'gare','food-collect')),
   moving:id=>{const n=sim.get(id),xy=n.x+':'+n.z;if(n.walking&&n.plan.foodDuty==='soup'&&xy!==previous){travel++;previous=xy;}return travel>1;},
   atGrocer:id=>spot(id,'epicerie','food-soup'),canReceive:id=>spot(id,'epicerie','work'),
   onProgress:e=>progress.push(e)}};
 const initial=baseSaved();
 if(scarce)Object.assign(initial.stock,{'epicerie:pain':0,'epicerie:fruits':0,'epicerie:soupe':initialSoup});
 shop=createPlayerShopOrders({...cfg,saved:initial});
 if(scarce){
  assert.equal(shop.groceryBasket(25)?.units,2,'only two portions exist, not a full basket');
  assert.equal(shop.request({...ask,minute:680}).reason,'counter','no manual order without a confirmed cashier');
 }
 let requested=false;
 for(let frame=0;frame<340&&shop.catalogue('epicerie','soupe')[0].stock===initialSoup;frame++){
  for(const [venue,r] of Object.entries(rooms)){
   const residents=sim.residents.filter(n=>locate(n)?.venueId===venue);
   r.positions=r.motion.update({room:r.room,residents,allResidents:sim.residents,dt:.30});
  }
  const minute=Math.floor(sim.minute);
  if(!autonomous&&!requested&&spot('finn','epicerie','work'))requested=shop.request({...ask,minute}).ok;
  shop.advance({minute,active:true,getClerks:()=>['finn']});
  if(autonomous)requested=shop.journal()[0]?.type==='stock_check';
  if(!loaded&&shop.soupDelivery()?.pickedAt!=null){
   loaded=true;assert.equal(shop.catalogue('epicerie','soupe')[0].stock,initialSoup);
   shop=createPlayerShopOrders({...cfg,saved:JSON.parse(JSON.stringify(shop.snapshot()))});
  }
  sim.advance(1);
 }
 assert.ok(requested&&loaded&&travel>=2,JSON.stringify({requested,loaded,travel,view:shop.soupDelivery(),actors:sim.residents.map(n=>[n.id,n.plan.kind,n.plan.place])}));
 assert.equal(shop.catalogue('epicerie','soupe')[0].stock,initialSoup+4);
 if(scarce){
  let charge=0;
  const purchase=shop.takeGroceryBasket(25,q=>{charge+=q.price;return true;},{clerk:'finn',minute:Math.floor(sim.minute)});
  assert.deepEqual(purchase?.items.map(x=>[x.id,x.quantity]),[['soupe',3]]);assert.equal(charge,12);
  assert.equal(shop.catalogue('epicerie','soupe')[0].stock,3);
 }
 assert.equal(budgets.get('epicerie').balance,wallet-8);
 assert.deepEqual(progress.map(e=>e.phase),['pickup','transport']);
 assert.equal(shop.journal().at(-1).clerk,'finn');
 assert.deepEqual(shop.journal().map(e=>e.type),[autonomous?'stock_check':'requested','ordered','delivered']);
});

test('closure lets only the assigned courier already inside finish a reserved depot pickup',()=>{
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const code=game.slice(game.indexOf('function groceryDepotOpenFor('),game.indexOf('function groceryCourierPlan('));
 const open=(_catalog,_id,minute)=>minute<755;
 const guard=new Function('cityVenueOpenAt','serviceCatalog','residentPresence',code+';return groceryDepotOpenFor;')(open,{},n=>n.where);
 const key='soupe:1:collect',inside={kind:'room',loc:{venueId:'gare'}};
 assert.equal(guard({plan:{key},where:inside},key,760),true);
 assert.equal(guard({plan:{key},where:{kind:'street'}},key,760),false);
 assert.equal(guard({plan:{key:'other'},where:inside},key,760),false);
 assert.equal(guard({plan:{key},where:inside},key,767),false);
});

test('Finn cannot audit a full shelf, a suspended session, an unstaffed desk or an impoverished store',()=>{
 const initial=baseSaved(),events=[];let seen=true,cash=7,paid=0;
 const cfg={isClerkAtCounter:(_v,id)=>id==='finn'&&seen,canAuditSoup:(_m,cost)=>seen&&cash>=cost?'finn':null,
  authorizeSupplier:r=>{cash-=r.total;paid+=r.total;return true;},soupCourier:{},onEvent:e=>events.push(e)};
 const full=createPlayerShopOrders(cfg);
 for(let m=690;m<=703;m++)full.advance({minute:m,active:true});
 assert.deepEqual(full.journal(),[]);
 let shop=createPlayerShopOrders({...cfg,saved:initial});
 for(let m=690;m<=703;m++)shop.advance({minute:m,active:true});
 assert.deepEqual(shop.journal(),[]);
 cash=20;seen=false;
 for(let m=704;m<=720;m++)shop.advance({minute:m,active:true});
 assert.deepEqual(shop.journal(),[]);
 seen=true;shop.advance({minute:730,active:false});shop.advance({minute:740,active:true});
 assert.deepEqual(shop.journal(),[]);
 for(let m=741;m<=750;m++)shop.advance({minute:m,active:true});
 assert.equal(shop.orders('epicerie')[0]?.source,'store');
 const paused=JSON.parse(JSON.stringify(shop.snapshot()));assert.ok(validatePlayerShopOrders(paused));
 shop=createPlayerShopOrders({...cfg,saved:paused});
 for(let m=751;m<=790;m++)shop.advance({minute:m,active:true});
 assert.deepEqual(shop.journal().map(e=>e.type),['stock_check','ordered']);
 assert.deepEqual(events.map(e=>e.source),['store','store']);
 assert.equal(paid,8);assert.equal(shop.orders('epicerie')[0]?.source,'store');
});

test('Finn does not place a preventive soup order while the shelf can still fill a household basket',()=>{
 const saved=baseSaved();
 Object.assign(saved.stock,{'epicerie:soupe':2,'epicerie:pain':1,'epicerie:fruits':0});
 const shop=createPlayerShopOrders({saved,soupCourier:{},isClerkAtCounter:()=>true,
  canAuditSoup:()=> 'finn',authorizeSupplier:()=>{throw new Error('no wholesale purchase expected');}});
 for(let m=690;m<=711;m++)shop.advance({minute:m,active:true});
 assert.deepEqual(shop.journal(),[]);
 assert.equal(shop.request({...ask,minute:712}).reason,'stocked');
 assert.equal(shop.wholesaleSoupStock(),24);
});

test('a physical grocery request crosses a cashier shift change without a duplicate charge or crate',()=>{
 let current='finn',atDepot=false,moved=false,arrived=false;
 const charges=[],events=[];
 const shop=createPlayerShopOrders({saved:baseSaved(),
  isClerkAtCounter:(venue,id)=>venue==='epicerie'&&id===current,
  authorizeSupplier:e=>{charges.push(e);return true;},
  soupCourier:{atDepot:()=>atDepot?'hugo':null,moving:()=>moved,atGrocer:()=>arrived,canReceive:id=>id===current},
  onEvent:e=>events.push(e)});
 const tick=minute=>shop.advance({minute,active:true,getClerks:()=>['finn','aisha']});
 assert.ok(shop.request({...ask,minute:700}).ok);
 tick(700);
 current=null;tick(701);
 assert.equal(charges.length,0,'do not order with nobody physically at the till');
 current='aisha';tick(702);tick(703);
 assert.deepEqual(charges.map(e=>[e.clerk,e.total]),[['aisha',8]]);
 assert.equal(shop.catalogue('epicerie','soupe')[0].stock,0);
 atDepot=true;
 for(let m=704;m<=754;m++)tick(m);
 assert.equal(shop.soupDelivery()?.carrier,'hugo');
 assert.equal(shop.catalogue('epicerie','soupe')[0].stock,0);
 moved=arrived=true;
 tick(755);tick(756);
 assert.equal(charges.length,1);
 assert.equal(shop.catalogue('epicerie','soupe')[0].stock,4);
 assert.deepEqual(events.map(e=>[e.type,e.clerk]),[['requested','finn'],['ordered','aisha'],['delivered','aisha']]);
});
