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

const ask={venue:'marche',item:'terre_toit',clerk:'aisha'};
const soup={venue:'epicerie',item:'soupe',clerk:'finn'};
const seed=()=>{const s=createPlayerShopOrders().snapshot();s.stock['epicerie:soupe']=s.stock['marche:terre_toit']=0;return s;};
test('a closed Market with a carried crate cannot block the grocer or double-book the courier',()=>{
 const costs=[],steps=[];
 let ready=false,allowRelief=false,moving=false,arrived=false,received=false,shop;
 const cfg={isClerkAtCounter:()=>true,authorizeSupplier:r=>{costs.push([r.venue,r.total]);return true;},
  soupCourier:{atDepot:()=>ready?(allowRelief?'hugo':'miko'):null,moving:()=>moving,atGrocer:()=>arrived,canReceive:()=>true,
   onProgress:r=>steps.push([r.phase,r.carrier])},
  soilCourier:{atDepot:()=>ready?'miko':null,moving:()=>moving,atStore:()=>arrived,canReceive:()=>received,
   onProgress:r=>steps.push([r.phase,r.carrier])}};
 shop=createPlayerShopOrders({...cfg,saved:seed()});
 const tick=m=>shop.advance({minute:m,active:true});
 assert.ok(shop.request({...ask,minute:700}).ok);assert.ok(shop.request({...soup,minute:700}).ok);
 for(let m=700;m<=727;m++)tick(m);
 assert.deepEqual(costs,[['marche',9],['epicerie',8]]);
 assert.equal(shop.wholesaleSoilStock(),12);assert.equal(shop.wholesaleSoupStock(),20);
 assert.equal(shop.marketGardenShelf().soil,0);
 ready=true;tick(728);
 assert.equal(shop.retailFreightOf('miko').venue,'marche');
 assert.equal(shop.retailPickup().venue,'epicerie');
 assert.equal(shop.soupDelivery().pickedAt,null,'same courier cannot collect the other lot');
 allowRelief=true;tick(729);
 assert.equal(shop.retailFreightOf('hugo').venue,'epicerie');
 assert.equal(shop.retailPickup(),null);
 const checkpoint=JSON.parse(JSON.stringify(shop.snapshot()));assert.ok(validatePlayerShopOrders(checkpoint));
 const impossible=structuredClone(checkpoint);
 impossible.orders.find(row=>row.venue==='epicerie').freight.carrier='miko';
 assert.equal(validatePlayerShopOrders(impossible),false,'a save cannot assign two crates to the same actor');
 shop=createPlayerShopOrders({...cfg,saved:checkpoint});
 arrived=true;tick(730);tick(731);assert.equal(shop.catalogue('epicerie','soupe')[0].stock,0);
 moving=true;tick(732);
 assert.equal(shop.catalogue('epicerie','soupe')[0].stock,4,'grocery finishes even with the Market reception closed');
 assert.equal(shop.marketGardenShelf().soil,0);
 assert.equal(shop.retailFreightOf('miko').venue,'marche');
 assert.equal(shop.retailFreightOf('hugo'),null);
 received=true;tick(733);
 assert.equal(shop.marketGardenShelf().soil,4);
 assert.equal(shop.retailFreightOf('miko'),null);
 assert.deepEqual(steps,[['pickup','miko'],['pickup','hugo'],['transport','miko'],['transport','hugo']]);
 assert.equal(costs.length,2);assert.ok(validatePlayerShopOrders(shop.snapshot()));
});
test('the in-game planner sends another courier to the dock while the carrier waits for a closed Market',()=>{
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const route=game.slice(game.indexOf('function canGroceryCourier('),game.indexOf('function bakeryCourierPlan('));
 const actors=Object.fromEntries(['hugo','miko'].map(id=>[id,{id,energy:60,toilet:25}]));
 const jobs={hugo:{id:3,venue:'marche',carrier:'hugo',pickedAt:728,moved:true},miko:null};
 const available={kind:'work',place:'gare'};
 const env={life:{get:id=>actors[id]},residentPresence:()=>({kind:'street'}),airMobility:{active:()=>null},serviceCatalog:{},
  cityVenueOpenAt:(_,place)=>place!=='marche',availablePlan:()=>available,
  playerShop:{retailFreightOf:id=>jobs[id],retailPickup:()=>({id:2,venue:'epicerie',pickedAt:null})},
  supply:{duty:()=>null},foodChain:{duty:()=>null},gardenTrolley:{owns:()=>false},bakeryOven:{view:()=>({freight:null})}};
 const plan=new Function('env','with(env){'+route+';return groceryCourierPlan;}')(env);
 assert.equal(plan(actors.hugo,{kind:'leisure'},900),null);
 const collection=plan(actors.miko,available,900);
 assert.deepEqual([collection.key,collection.place,collection.foodDuty],['soupe:2:collect','gare','collect']);
 env.cityVenueOpenAt=()=>true;
 const trip=plan(actors.hugo,{kind:'leisure'},901);
 assert.deepEqual([trip.key,trip.place,trip.foodDuty],['terre:3:soil','marche','soil']);
});
test('empty soil reserve is denied without payment or drawing on soup capacity',()=>{
 let spent=false;
 const shop=createPlayerShopOrders({saved:{...seed(),soilDepotUnits:0},isClerkAtCounter:()=>true,
  authorizeSupplier:()=>{spent=true;return true;},soilCourier:{}});
 shop.request({...ask,minute:700});
 for(let m=700;m<=750;m++)shop.advance({minute:m,active:true});
 assert.equal(spent,false);assert.equal(shop.journal().at(-1).type,'denied');
 assert.equal(shop.wholesaleSoupStock(),24);assert.equal(shop.marketGardenShelf().soil,0);
});
for(const item of ['terre_toit','engrais_toit'])test('the actual courier planner travels between the depot and market for '+item,()=>{
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const route=game.slice(game.indexOf('function canGroceryCourier('),game.indexOf('function bakeryCourierPlan('));
 const cast=characters.filter(c=>['miko','hugo','aisha'].includes(c.id)),sim=createLifeSimulation(cast,null,1000,{startMinute:680,minutesPerSecond:1,openAvenue:true,offlineCatchUp:false});
 const buildings=[];for(const x of [-18,18])for(let z=22;z>=-104;z-=18)buildings.push({x,z,w:15,d:13,h:32});
 const interior=buildInteriorCatalog(buildings,sim.residents,PLACES),service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const rooms={};for(const venueId of ['gare','marche']){
  const building=interior.buildings.find(b=>b.id===interior.venueBuilding[venueId]);
  const room=createInteriorRoom(building,{type:'venue',venueId},sim.residents,{foodStations:true});
  rooms[venueId]={room,motion:createInteriorMotion({layoutResidents:layoutInteriorResidents}),positions:[]};
 }
 const market=rooms.marche.room;
 for(const role of ['food-soil','food-soil-receive'])assert.ok(market.activityStations.some(s=>s.kinds.includes(role)&&stationClear(market,s)));
 const locate=n=>residentInterior(n,interior);
 const budgets=createVenueBudgets({venues:()=>[{id:'marche',kind:'commerce',operatorId:'aisha'}]});
 const wallet=budgets.get('marche').balance,progress=[];let shop,loaded=false,travel=0,previous='';
 const director=createCityDirector({residents:sim.residents});director.installVenueBudgets(budgets);
 function spot(id,venue,kind){
  const n=sim.get(id),r=rooms[venue],actor=r.positions.find(a=>a.id===id);
  const station=r.room.activityStations.find(s=>s.id===actor?.activityStationId&&s.kinds.includes(kind));
  return !!station&&stationClear(r.room,station)&&actor.motionPhase==='active'&&locate(n)?.venueId===venue&&!n.walking&&Math.hypot(actor.x-station.x,actor.z-station.z)<=.28;
 }
 const env={life:sim,residentPresence:n=>locate(n)?{kind:'room',loc:locate(n)}:{kind:'street'},airMobility:{active:()=>null},serviceCatalog:service,cityVenueOpenAt,
  availablePlan:lifePlan,get playerShop(){return shop;},supply:{duty:()=>null},foodChain:{duty:()=>null},gardenTrolley:{owns:()=>false},bakeryOven:{view:()=>({freight:null})}};
 const [plan,receive]=new Function('env','with(env){'+route+';return [groceryCourierPlan,marketSoilReceivingPlan];}')(env);
 sim.installResidentDirections((n,b,m)=>plan(n,b,m)||receive(n,b,m)||
  (n.id==='aisha'&&b.kind==='work'&&b.place==='marche'?{...b,serviceInterior:true,outdoor:false}:null));
 const cfg={isClerkAtCounter:(_,id)=>id==='aisha'&&(spot(id,'marche','work')||spot(id,'marche','food-soil-receive')),
  authorizeSupplier:r=>director.paySupply('aisha',r.minute,r.total,'Réserve une caisse de jardinage.','marche'),
  soilCourier:{atDepot:()=>['miko','hugo'].find(id=>spot(id,'gare','food-collect')),
   moving:id=>{const n=sim.get(id),xy=n.x+':'+n.z;if(n.walking&&n.plan.foodDuty==='soil'&&xy!==previous){travel++;previous=xy;}return travel>1;},
   atStore:id=>spot(id,'marche','food-soil'),canReceive:id=>spot(id,'marche','food-soil-receive'),onProgress:e=>progress.push(e)}};
 const stock=seed();stock.stock['marche:'+item]=0;
 shop=createPlayerShopOrders({...cfg,saved:stock});
 const soldKey=item==='terre_toit'?'soil':'feed';
 let requested=false;
 for(let frame=0;frame<520&&shop.marketGardenShelf()[soldKey]===0;frame++){
  for(const [venue,r] of Object.entries(rooms))r.positions=r.motion.update({room:r.room,residents:sim.residents.filter(n=>locate(n)?.venueId===venue),allResidents:sim.residents,dt:.30});
  const minute=Math.floor(sim.minute);
  if(!requested&&spot('aisha','marche','work'))requested=shop.request({...ask,item,minute}).ok;
  shop.advance({minute,active:true,getClerks:()=>['aisha']});
  if(!loaded&&shop.retailFreight()?.pickedAt!=null){
   loaded=true;assert.equal(shop.marketGardenShelf()[soldKey],0);
   shop=createPlayerShopOrders({...cfg,saved:JSON.parse(JSON.stringify(shop.snapshot()))});
  }
  sim.advance(1);
 }
 assert.ok(requested&&loaded&&travel>=2,JSON.stringify({requested,loaded,travel,view:shop.retailFreight(),actors:sim.residents.map(n=>[n.id,n.plan.kind,n.plan.place])}));
 assert.deepEqual(shop.marketGardenShelf(),{soil:item==='terre_toit'?4:0,feed:4});
 assert.equal(budgets.get('marche').balance,wallet-(item==='terre_toit'?9:7));
 assert.deepEqual(progress.map(r=>r.phase),['pickup','transport']);
 assert.ok(progress.every(e=>e.item===item));
 assert.deepEqual(shop.journal().map(e=>[e.type,e.clerk]),[['requested','aisha'],['ordered','aisha'],['delivered','aisha']]);
});

test('fertiliser is not for sale until its own crate is retrieved, carried and received',()=>{
 const saved=seed();saved.stock['marche:engrais_toit']=0;
 let atDepot=false,moving=false,atStore=false,receiving=false,spend=0,sales=0;
 const config={isClerkAtCounter:()=>true,terminalOpen:()=>true,
  authorizeSupplier:({total})=>{spend+=total;return true;},settlePurchase:()=>{sales++;return true;},
  soilCourier:{atDepot:()=>atDepot?'miko':null,moving:()=>moving,atStore:()=>atStore,canReceive:()=>receiving}};
 let shop=createPlayerShopOrders({...config,saved});
 const details={venue:'marche',item:'engrais_toit',clerk:'aisha',minute:700};
 const tick=m=>shop.advance({minute:m,active:true,getClerks:()=>['aisha']});
 const buy=m=>shop.buy({...details,clerk:'echo',minute:m});
 assert.ok(shop.request(details).ok);
 for(let m=700;m<=748;m++)tick(m);
 assert.equal(spend,7);
 assert.equal(shop.marketGardenShelf().feed,0);
 assert.equal(sales,0);
 assert.deepEqual(buy(748),{ok:false,reason:'stock'});
 assert.equal(shop.wholesaleSoilStock(),16);
 assert.equal(shop.wholesaleFeedStock(),12);
 atDepot=true;tick(749);assert.equal(shop.retailFreightOf('miko').item,'engrais_toit');
 assert.equal(shop.retailFreight('marche',{readyToReceive:true}),null);
 const json=JSON.parse(JSON.stringify(shop.snapshot()));assert.equal(validatePlayerShopOrders(json),true);
 shop=createPlayerShopOrders({...config,saved:json});
 atStore=true;tick(750);tick(751);
 assert.equal(shop.marketGardenShelf().feed,0);
 moving=true;tick(752);assert.equal(shop.retailFreight('marche',{readyToReceive:true}).item,'engrais_toit');
 assert.equal(shop.marketGardenShelf().feed,0);
 receiving=true;tick(753);assert.equal(shop.marketGardenShelf().feed,4);
 assert.equal(buy(753).ok,true);assert.equal(sales,1);assert.equal(spend,7);
 assert.equal(shop.marketGardenShelf().feed,3);
});
