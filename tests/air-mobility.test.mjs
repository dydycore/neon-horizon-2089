import test from 'node:test';
import assert from 'node:assert/strict';
import {AIR_PADS,AIR_PASS,createAirMobility,chooseAirTravel,nearestAirPad,validateAirMobility} from '../public/air-mobility.js';

const ids=['iris','nova','sora','elio'];
const pads=new Map(AIR_PADS.map(p=>[p.id,p]));
function harness(saved,wallet={},receipts=new Set()){
 const debits=[],refunds=[],events=[];
 const engine=createAirMobility({residents:ids,saved,balance:id=>wallet[id]||0,charge(id,cost,key){
  if(receipts.has(key)||wallet[id]<cost)return false;wallet[id]-=cost;receipts.add(key);debits.push({id,cost,key});return true;
 },refund(id,cost,key){if(!receipts.has(key)||receipts.has('refund:'+key))return false;wallet[id]+=cost;receipts.add('refund:'+key);refunds.push({id,cost,key});return true;},onEvent:e=>events.push(e)});
 const step=hooks=>engine.advance({seconds:.25,minutes:.25,hooks});
 const until=(predicate,hooks={},limit=640)=>{
  for(let i=0;i<limit;i++){if(predicate())return i;step(hooks);}
  assert.ok(predicate(),'expected state reached in live time');
 };
 const reserve=(owner='player',from='south',to='terminus',requestId='request-'+owner)=>engine.reserve({owner,from,to,requestId});
 return {engine,wallet,receipts,debits,refunds,events,step,until,reserve};
}
test('T24 / T1–3 prices are known, duplicate requests share one car and the fourth receives real unavailability',()=>{
 const f=harness(null,{player:30,iris:30,nova:30,sora:30});
 const first=f.reserve(),again=f.reserve();
 assert.equal(first.ok,true);assert.equal(again.replayed,true);assert.equal(again.ride.id,first.ride.id);
 assert.equal(first.quote.available,3);assert.ok(first.quote.waitSeconds>0&&first.quote.flightSeconds>0);
 assert.equal(f.wallet.player,30);assert.equal(f.reserve('player','south','market','other').reason,'active');
 const second=f.reserve('iris'),third=f.reserve('nova'),fourth=f.reserve('sora');
 assert.equal(new Set([first,second,third].map(r=>r.ride.vehicleId)).size,3);
 assert.equal(fourth.reason,'unavailable');assert.equal(fourth.quote.available,0);assert.equal(f.engine.displayFleet().filter(v=>v.rideId).length,3);
 assert.equal(validateAirMobility(f.engine.snapshot(),ids),true);
});
test('T25 / T1 complete trip descends, explicitly boards once, takes a high corridor and drops only at the public destination',()=>{
 const f=harness(null,{player:27});const r=f.reserve().ride;
 assert.equal(f.engine.board('player',r.id,{near:true}).ok,false);
 f.until(()=>f.engine.active()?.phase==='waiting');
 const waiting=f.engine.displayFleet().find(v=>v.id===r.vehicleId);
 assert.equal(waiting.y,1.5);assert.equal(waiting.z,pads.get(r.from).z);assert.equal(f.engine.riderVehicle(),null);
 assert.equal(f.engine.board('player',r.id,{near:false}).ok,false);
 let loaded=0;
 assert.equal(f.engine.board('player',r.id,{near:true,baggage:['handlebag'],load:()=>{loaded++;return true;}}).ok,true);
 assert.equal(f.engine.board('player',r.id,{near:true}).replayed,true);
 assert.equal(loaded,1);assert.deepEqual(f.engine.active().baggage,['handlebag']);
 assert.equal(f.debits.length,1);assert.equal(f.wallet.player,27-r.price);
 const views=[],drops=[];
 f.until(()=>f.engine.active()===null,{onDrop:(ride,pad)=>{drops.push([ride.id,pad.id]);return true;},
   padClear:()=>true});
 f.engine.events('player').forEach(e=>views.push(e.type));
 assert.deepEqual(drops,[[r.id,'terminus']]);
 assert.deepEqual(views,['reservation','pickup','board','arrival']);
 assert.equal(f.engine.list('player').at(-1).payment,'paid');
 assert.equal(f.engine.displayFleet().find(v=>v.id===r.vehicleId).phase,'return');
 f.until(()=>f.engine.displayFleet().every(v=>v.phase==='idle'));
 assert.equal(validateAirMobility(f.engine.snapshot(),ids),true);
});
test('T6 a busy destination remains airborne; removing contention permits only the original authorised pad',()=>{
 const f=harness(null,{player:20});const r=f.reserve().ride;f.until(()=>f.engine.active()?.phase==='waiting');f.engine.board('player',r.id,{near:true});
 const drops=[],blocked={padClear:p=>p.id!=='terminus',onDrop:(_,p)=>{drops.push(p.id);return true;}};
 f.until(()=>f.engine.active()?.phase==='holding',blocked);
 const v=f.engine.riderVehicle();assert.ok(v.y>13);assert.equal(v.z,pads.get('terminus').z);assert.deepEqual(drops,[]);
 for(let i=0;i<12;i++)f.step(blocked);
 assert.equal(f.engine.active().phase,'holding');assert.equal(f.engine.riderVehicle().y,v.y);
 f.until(()=>!f.engine.active(),{onDrop:blocked.onDrop});assert.deepEqual(drops,['terminus']);
});
test('T8/T9 early cancellation has no debit and airborne incidents use a safe drop and refund exactly once',()=>{
 const f=harness(null,{player:30,iris:25});let r=f.reserve().ride;
 assert.equal(f.engine.cancel('player',r.id).ok,true);
 assert.equal(f.wallet.player,30);assert.equal(f.engine.board('player',r.id,{near:true}).ok,false);
 r=f.reserve('iris','cafe','market').ride;f.until(()=>f.engine.active('iris')?.phase==='waiting');
 f.engine.board('iris',r.id,{near:true});for(let i=0;i<20;i++)f.step();
 assert.equal(f.engine.cancel('iris',r.id).reason,'aboard');assert.equal(f.engine.fault(r.id),true);assert.equal(f.engine.fault(r.id),false);
 let tries=0;
 f.until(()=>!f.engine.active('iris'),{onDrop:(ride,pad)=>{assert.ok(pads.has(pad.id));assert.equal(ride.payment,'refunded');return ++tries>1;}});
 assert.equal(tries,2);assert.equal(f.wallet.iris,25);assert.equal(f.refunds.length,1);
});
test('T10/T26 subscription is explicit, rights and cancellation survive, insufficient renewal never debits',()=>{
 const f=harness(null,{player:48,iris:140,nova:150});
 assert.equal(f.engine.subscribe('player',{auto:true,key:'p0'}).ok,true);
 assert.equal(f.engine.subscribe('player',{auto:true,key:'p0'}).replayed,true);
 assert.equal(f.wallet.player,48-AIR_PASS.price);
 assert.equal(f.engine.subscribe('iris',{key:'p1'}).ok,true);
 assert.equal(f.engine.subscribe('nova',{auto:true,key:'p2'}).ok,true);
 assert.equal(f.engine.cancelRenewal('iris'),true);assert.equal(f.engine.pass('iris').eligible,true);
 const r=f.reserve().ride;f.until(()=>f.engine.active()?.phase==='waiting');f.engine.board('player',r.id,{near:true});
 assert.equal(f.engine.pass().remaining,9);assert.equal(f.engine.list('player')[0].payment,'included');assert.equal(f.wallet.player,16);
 for(let i=0;i<4325;i++)f.engine.advance({seconds:.25,minutes:10});
 assert.equal(f.engine.pass().status,'suspended');assert.equal(f.engine.pass().eligible,false);assert.equal(f.wallet.player,16);
 assert.equal(f.engine.pass('iris').status,'expired');assert.equal(f.wallet.iris,108);
 assert.equal(f.engine.pass('nova').period,2);assert.equal(f.wallet.nova,86);assert.equal(f.engine.pass('nova').remaining,10);
 assert.equal(f.engine.events('player').filter(e=>e.type==='pass_blocked').length,1);
});
test('T11/T12 reopening in flight preserves identifiers, coordinates, payment, baggage and paused time',()=>{
 const f=harness(null,{player:50});
 const r=f.reserve().ride;f.until(()=>f.engine.active()?.phase==='waiting');f.engine.board('player',r.id,{near:true,baggage:['bag2']});
 for(let i=0;i<20;i++)f.step();
 const coords=f.engine.riderVehicle(),snapshot=f.engine.snapshot(),afterBoard=f.wallet.player;
 assert.ok(coords.y>1.5);assert.equal(validateAirMobility(snapshot,ids),true);
 const reopen=harness(snapshot,f.wallet,f.receipts);
 assert.deepEqual(reopen.engine.riderVehicle(),coords);assert.deepEqual(reopen.engine.active().baggage,['bag2']);
 assert.equal(reopen.engine.advance({seconds:1,minutes:10,paused:true}),false);
 assert.equal(reopen.engine.advance({seconds:1,minutes:10,enabled:false}),false);
 assert.equal(reopen.engine.advance({seconds:700,minutes:10}),false);
 assert.deepEqual(reopen.engine.snapshot(),snapshot);
 assert.equal(reopen.reserve().replayed,true);assert.equal(reopen.engine.board('player',r.id,{near:true}).replayed,true);
 reopen.until(()=>!reopen.engine.active());assert.equal(reopen.debits.length,0);assert.equal(reopen.wallet.player,afterBoard);
});
test('T4/5/7 residents choose public routes, distinct motivations, and only the live engine transports',()=>{
 assert.equal(chooseAirTravel({distance:72,credits:8,quote:6,appointment:true}).reason,'save');
 assert.equal(chooseAirTravel({distance:13,credits:50,quote:5}).mode,'walk');
 assert.equal(chooseAirTravel({distance:72,credits:50,quote:5,energy:25,appointment:true,cargo:true}).reason,'appointment');
 assert.equal(chooseAirTravel({distance:56,credits:50,quote:7,energy:25,weather:'rain',preference:.8}).reason,'tired');
 const f=harness(null,{iris:32}),from=nearestAirPad({x:-29,z:-78});
 assert.ok(pads.has(from.id));assert.ok(Math.abs(from.x)<3);
 assert.equal(f.reserve('iris','apartment-iris','terminus','private').reason,'route');
 const a=f.reserve('iris',from.id,from.id==='terminus'?'garden':'terminus','public').ride;
 f.until(()=>f.engine.active('iris')?.phase==='waiting');f.engine.board('iris',a.id,{near:true});f.until(()=>!!f.engine.riderVehicle('iris')&&f.engine.riderVehicle('iris').y>8);
 assert.equal(f.engine.riderVehicle('iris').rideId,a.id);assert.equal(f.engine.riderVehicle(),null);
 f.until(()=>!f.engine.active('iris'));assert.equal(f.debits.length,1);assert.equal(f.wallet.iris,32-a.price);
});
test('invalid save extras, multiple assignments, funds loss and bag failure cannot create invented payments',()=>{
 const f=harness(null,{iris:14,player:18}),a=f.reserve().ride,b=f.reserve('iris','cafe','market').ride;
 const invalid=f.engine.snapshot();invalid.fleet[0].rideId=invalid.fleet[1].rideId;
 assert.equal(validateAirMobility(invalid,ids),false);
 const extra=f.engine.snapshot();extra.rides[0].privateAddress='anything';assert.equal(validateAirMobility(extra,ids),false);
 f.until(()=>f.engine.active()?.phase==='waiting');assert.equal(f.engine.board('player',a.id,{near:true,load:()=>false}).reason,'bags');
 assert.equal(f.debits.length,0);assert.equal(f.wallet.player,18);
 f.until(()=>f.engine.active('iris')?.phase==='waiting');f.wallet.iris=0;assert.equal(f.engine.board('iris',b.id,{near:true}).reason,'funds');assert.equal(f.debits.length,0);
});

test('T12/T39 file export contains the same paid flight and bags, and unload restores the real bag once',async()=>{
 const [{createSurvival,isTransferableInventoryItem},{createPlayerLuggage},{prepareSaveExport,parseSaveImport},{createLifeSimulation},{characters}]=await Promise.all([
  import('../public/survival.js'),import('../public/player-luggage.js'),import('../public/save-transfer.js'),import('../simulation.mjs'),import('../characters.mjs')
 ]);
 let pos={scene:'street',x:-1.8,z:23.6},survival=createSurvival({version:2,credits:24,inventory:{pain:2}});
 let luggage=createPlayerLuggage(undefined,{getPosition:()=>pos,isItem:isTransferableInventoryItem,count:survival.inventoryCount,moveBag:survival.moveBagItem,pay:survival.payFictionalOrder});
 assert.equal(luggage.acquire('backpack',{kind:'gift'}).ok,true);assert.equal(luggage.setLocation('backpack','carry').ok,true);
 assert.equal(luggage.transfer('pain','pocket','backpack').ok,true);
 const opts=()=>({residents:characters,balance:()=>survival.view.credits,charge:(_,price)=>survival.payFictionalOrder(price,()=>true)});
 const air=createAirMobility(opts()),r=air.reserve({from:'south',to:'garden',requestId:'export-test'}).ride;
 for(let i=0;i<75&&air.active().phase!=='waiting';i++)air.advance({seconds:.25});
 const bags=luggage.checkLoad({maxWeight:18,maxVolume:20,maxSlots:3});
 assert.equal(air.board('player',r.id,{near:true,baggage:bags.ids,load:()=>luggage.load(r.id,{maxWeight:18,maxVolume:20,maxSlots:3}).ok}).ok,true);
 air.advance({seconds:.25});
 const life=createLifeSimulation(characters,null,1000,{offlineCatchUp:false});
 const save={...life.snapshot(1000),airMobility:air.snapshot(),exploration:{version:1,survival:survival.snapshot(),luggage:luggage.snapshot()}};
 const decoded=parseSaveImport(prepareSaveExport(save,{exportedAt:1000}).text).save;
 assert.deepEqual(decoded.airMobility,save.airMobility);
 assert.equal(decoded.exploration.luggage.bags[0].location.rideId,r.id);
 survival=createSurvival(decoded.exploration.survival);
 luggage=createPlayerLuggage(decoded.exploration.luggage,{getPosition:()=>pos,isItem:isTransferableInventoryItem,count:survival.inventoryCount,moveBag:survival.moveBagItem,pay:survival.payFictionalOrder});
 const reopened=createAirMobility({...opts(),saved:decoded.airMobility}),restoredCredits=survival.view.credits;
 for(let i=0;i<120&&reopened.active();i++)reopened.advance({seconds:.25,hooks:{onDrop:(ride,end)=>{
  pos={scene:'street',x:end.x,z:end.z};assert.deepEqual(luggage.unload(ride.id),['backpack']);return true;
 }}});
 assert.equal(reopened.active(),null);assert.equal(survival.view.credits,restoredCredits);
 assert.equal(luggage.list()[0].items.pain,1);assert.notEqual(luggage.list()[0].location.mode,'vehicle');
 assert.deepEqual(luggage.unload(r.id),[]);
});

test('most residents who can afford a mid-distance work commute opt for a flight, never below the reserve',()=>{
 const preferences=Array.from({length:50},(_,i)=>((i*17)%63)/62);
 const drive=options=>preferences.map(preference=>chooseAirTravel({distance:31,credits:42,quote:6,preference,...options}));
 assert.ok(drive({commute:true}).filter(x=>x.reason==='commute').length>=36);
 assert.equal(drive({commute:false}).filter(x=>x.mode==='air').length,0);
 assert.ok(drive({commute:true,credits:15}).every(x=>x.reason==='save'));
 assert.ok(drive({commute:true,distance:12}).every(x=>x.reason==='near'));
 assert.equal(chooseAirTravel({distance:45,credits:100,quote:-1,commute:true}).reason,'save');
});

test('une caisse de service n’achète pas un billet personnel en repli',()=>{
 const otherwise={distance:70,credits:80,quote:7,energy:26,preference:.8,commute:true};
 assert.equal(chooseAirTravel(otherwise).mode,'air');
 assert.deepEqual(chooseAirTravel({...otherwise,workDelivery:true}),{mode:'walk',reason:'work_delivery'});
 const air=createAirMobility({residents:['miko']});
 assert.equal(air.markChoice('miko','walk','work_delivery','livraison:cantine'),true);
 assert.ok(validateAirMobility(air.snapshot(),['miko']));
});

test('a commuter never selects a taxi that cannot clear the boarding reserve',()=>{
 const commute={distance:44,quote:6,commute:true,preference:.8};
 assert.equal(chooseAirTravel({...commute,credits:17}).mode,'walk');
 assert.equal(chooseAirTravel({...commute,credits:18}).mode,'air');
 assert.equal(chooseAirTravel({...commute,commute:false,distance:88,credits:19}).mode,'walk');
});

test('an affordable commute completes and debits only on boarding, keeping essential credits',()=>{
 const wallet={sora:18},f=harness(null,wallet);
 const {price}=f.engine.quote('sora','garden','market');
 assert.equal(price,6);
 assert.equal(chooseAirTravel({distance:44,quote:price,credits:wallet.sora,commute:true}).mode,'air');
 const r=f.reserve('sora','garden','market','funded-shift-trip');assert.ok(r.ok);
 assert.equal(wallet.sora,18);assert.equal(f.debits.length,0);
 f.until(()=>f.engine.active('sora')?.phase==='waiting');
 assert.equal(f.engine.board('sora',r.ride.id,{near:false}).ok,false);
 assert.equal(wallet.sora,18);
 assert.equal(f.engine.board('sora',r.ride.id,{near:true}).ok,true);
 assert.equal(f.engine.board('sora',r.ride.id,{near:true}).replayed,true);
 assert.equal(f.debits.length,1);assert.equal(wallet.sora,12);
 const drops=[];
 f.until(()=>f.engine.active('sora')===null,{onDrop:(ride,pad)=>{drops.push([ride.owner,pad.id]);return true;}});
 assert.deepEqual(drops,[['sora','market']]);
 assert.equal(wallet.sora,12);
});

test('a protected fare budget is checked before dispatch and again before charging',()=>{
 let wallet=40, charges=0;const events=[];
 const f=createAirMobility({residents:['iris'],balance:()=>wallet,rideFareBalance:id=>id==='iris'?Math.max(0,wallet-12):wallet,charge:()=>{charges++;return true;},onEvent:e=>events.push(e)});
 const quote=f.quote('iris','south','cafe');
 const ask=(owner,requestId)=>f.reserve({owner,from:'south',to:'cafe',requestId});
 wallet=quote.price+11;
 assert.equal(ask('iris','below-floor').reason,'funds');
 assert.equal(f.active('iris'),null);assert.equal(events.length,0);assert.equal(charges,0);
 wallet=quote.price+12;
 const ride=ask('iris','exact-floor').ride;assert.ok(ride);
 for(let k=0;k<100&&f.active('iris')?.phase!=='waiting';k++)f.advance({seconds:.5});
 wallet--;
 assert.equal(f.board('iris',ride.id,{near:true}).reason,'funds');assert.equal(charges,0);
 assert.equal(f.cancel('iris',ride.id,'funds').ok,true);
 wallet=quote.price;
 assert.equal(ask('player','no-npc-floor').ok,true);
});

test('street taxi pad clearance uses the body actually on the street, even when standing still',async()=>{
 const {readFile}=await import('node:fs/promises');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const start=game.indexOf('function streetTaxiPadClearOfResidents(');
 const helper=start<0?'':game.slice(start,game.indexOf('function tickAirMobility(',start));
 const wiring=game.slice(game.indexOf('   padClear:(pad,ride)=>',game.indexOf('function tickAirMobility(')),game.indexOf('   onDrop:(ride,pad)=>',game.indexOf('function tickAirMobility('))).trim().replace(/,$/,'');
 const pad={kind:'street',x:0,z:0};
 const passenger={id:'iris',x:0,z:0,walking:false};
 const other={id:'sora',x:0,z:0,walking:false,plan:{kind:'errand',outdoor:false}};
 let at={kind:'street',position:{x:.2,z:0}};
 const airRiders=new Set(),explore={residentLocator:()=>at};
 const clear=new Function('explore','npcs','airRiders','streetPositionSafe','auroraPublicGround',
  'const renderNpcs=[],airRoof=null,airPlayer=null,player={x:12,z:12};'+helper+';return (pad,ride)=>{const streetPresence=new Map();return ({'+wiring+'}).padClear(pad,ride);};')(
  explore,[passenger,other],airRiders,()=>true,()=>true);
 assert.equal(clear(pad,{owner:'iris'}),false,'a stopped body still occupies the pad');
 at={kind:'room',position:{x:0,z:0}};other.walking=true;
 assert.equal(clear(pad,{owner:'iris'}),true,'a resident already inside is not on the pad');
 at={kind:'street',position:{x:.2,z:0}};airRiders.add(other.id);
 assert.equal(clear(pad,{owner:'iris'}),true,'another airborne occupant does not block the ground');
});

test('a repeatedly obstructed pickup has a finite free wait across reloads',()=>{
 const wallet={iris:25};
 const f=harness(null,wallet);
 const planKey='0:market:visit';
 const r=f.engine.reserve({owner:'iris',from:'cafe',to:'market',requestId:'obstructed-pickup',planKey}).ride;
 const blockedDuringDescent=engine=>({padClear:pad=>pad.id!=='cafe'||engine.displayFleet().find(v=>v.id===r.vehicleId)?.phase!=='pickup_descent'});
 for(let i=0;i<84;i++)f.step(blockedDuringDescent(f.engine));
 assert.equal(f.engine.active('iris').phase,'en_route');
 const saved=f.engine.snapshot();
 assert.ok(validateAirMobility(saved,ids));
 const again=harness(saved,wallet);
 for(let i=0;i<120;i++)again.step(blockedDuringDescent(again.engine));
 const ride=again.engine.list('iris').at(-1);
 assert.equal(ride.phase,'cancelled');
 assert.equal(ride.reason,'blocked');
 assert.equal(again.engine.cancelledAttempt('iris',planKey),'blocked');
 assert.equal(wallet.iris,25);
 assert.deepEqual(again.debits,[]);
 assert.equal(again.engine.events('iris').filter(e=>e.type==='cancel').length,1);
 assert.equal(validateAirMobility(again.engine.snapshot(),ids),true);
});

test('a curb that clears in time still permits the original pickup, even after pause',()=>{
 const f=harness(null,{iris:25}),r=f.reserve('iris','cafe','market','briefly-obstructed').ride;
 const blocked={padClear:pad=>pad.id!=='cafe'||f.engine.displayFleet().find(v=>v.id===r.vehicleId)?.phase!=='pickup_descent'};
 for(let i=0;i<100;i++)f.step(blocked);
 const time=f.engine.time;
 for(let i=0;i<200;i++)f.engine.advance({seconds:.25,minutes:.25,paused:true,hooks:blocked});
 assert.equal(f.engine.time,time);
 f.until(()=>f.engine.active('iris')?.phase==='waiting',{},100);
 assert.equal(f.engine.board('iris',r.id,{near:true}).ok,true);
 f.until(()=>!f.engine.active('iris'));
 assert.equal(f.engine.list('iris').at(-1).phase,'completed');
 assert.equal(f.debits.length,1);
});

test('a resident never pays when the destination closes or the plan changes on the boarding frame',async()=>{
 const {readFile}=await import('node:fs/promises');
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const helper=source.slice(source.indexOf('function releaseNpcRide('),source.indexOf('function advanceCargoPrototype('));
 for(const scenario of ['changed','closed','valid']){
  const f=harness(null,{iris:40});
  const r=f.engine.reserve({owner:'iris',from:'south',to:'market',requestId:'boarding-'+scenario,planKey:'going-market'}).ride;
  f.until(()=>f.engine.active('iris')?.phase==='waiting'&&f.engine.displayFleet().find(v=>v.rideId===r.id)?.dock?.ready);
  const n={id:'iris',x:pads.get('south').x,z:pads.get('south').z,plan:{key:scenario==='changed'?'new-plan':'going-market',place:'marche'},profile:{index:0},destination:{x:0,z:1},route:[]};
  const vm=new Function('env','with(env){'+helper+';return holdOrGuideNpc;}');
  const update=vm({airMobility:f.engine,airStop:id=>pads.get(id),life:{get:()=>n,minute:720,paused:false},
   cityVenueOpenAt:()=>scenario!=='closed',serviceCatalog:{},airFleet:[{id:'cargo-1',rideId:r.id,dock:{ready:true}}],
   airNpcFollow:new Map(),airNpcTransfers:new Map(),airSeatSides:new Map(),makeRoute:()=>[n.destination],explore:{}});
  update(f.engine.active('iris'));
  if(scenario==='valid'){
   assert.equal(f.engine.active('iris')?.phase,'aboard');assert.equal(f.debits.length,1);
  }else{
   assert.equal(f.engine.active('iris'),null,scenario);
   assert.equal(f.wallet.iris,40);
   assert.equal(f.debits.length,0);
   assert.equal(f.engine.list('iris').at(-1).reason,scenario);
   if(scenario==='closed')assert.equal(f.engine.cancelledAttempt('iris','going-market'),'closed');
   assert.equal(n.walking,true);
  }
 }
});

test('after an emergency drop, a resident cannot rebook the same leg under a new request ID',()=>{
 const f=harness(null,{iris:45});const planKey='iris-market-shift';
 const first=f.engine.reserve({owner:'iris',from:'cafe',to:'market',requestId:'same-leg-1',planKey});
 assert.ok(first.ok);
 f.until(()=>f.engine.active('iris')?.phase==='waiting');
 assert.ok(f.engine.board('iris',first.ride.id,{near:true}).ok);
 assert.ok(f.engine.fault(first.ride.id,{padClear:p=>p.id==='south'}));
 f.until(()=>!f.engine.active('iris'));
 const dropped=f.engine.list('iris')[0];
 assert.equal(dropped.phase,'completed');assert.equal(dropped.drop,'south');assert.equal(dropped.payment,'refunded');
 const retry={owner:'iris',from:'south',to:'market',requestId:'same-leg-2',planKey};
 const loaded=harness(f.engine.snapshot(),f.wallet,f.receipts);
 assert.deepEqual(loaded.engine.reserve(retry),{ok:false,reason:'diverted'});
 assert.equal(loaded.engine.list('iris').length,1);
 assert.ok(loaded.engine.reserve({...retry,requestId:'fresh-leg',planKey:'iris-new-market-shift'}).ok);
});

test('a landing pad that blocks each descent cannot keep a taxi circling indefinitely across reload',()=>{
 const f=harness(null,{iris:35});
 const ride=f.engine.reserve({owner:'iris',from:'cafe',to:'terminus',requestId:'unstable-landing',planKey:'return-home'}).ride;
 f.until(()=>f.engine.active('iris')?.phase==='waiting');
 assert.ok(f.engine.board('iris',ride.id,{near:true}).ok);
 const unstable=(fixture,pad)=>pad.id==='market'||pad.id==='terminus'&&fixture.engine.displayFleet().find(v=>v.id===ride.vehicleId).phase!=='landing';
 const before={padClear:p=>unstable(f,p)};
 let aborted=0;
 while(aborted<3){
  f.until(()=>f.engine.displayFleet().find(v=>v.id===ride.vehicleId).phase==='landing',before);
  f.step(before);
  assert.equal(f.engine.active('iris').phase,'holding');
  aborted++;
 }
 const retrySince=f.engine.active('iris').landingRetrySince;
 assert.ok(Number.isFinite(retrySince)&&retrySince<f.engine.time);
 const loaded=harness(f.engine.snapshot(),f.wallet,f.receipts),drops=[];
 assert.equal(loaded.engine.active('iris').landingRetrySince,retrySince);
 const after={padClear:p=>unstable(loaded,p),onDrop:(r,p)=>{drops.push([p.id,r.payment]);return true;}};
 loaded.until(()=>!loaded.engine.active('iris'),after,140);
 assert.deepEqual(drops,[['market','refunded']]);
 assert.equal(loaded.refunds.length,1);
 assert.equal(loaded.wallet.iris,35);
 assert.equal(validateAirMobility(loaded.engine.snapshot(),ids),true);
});

test('two curb names at the same physical coordinates serialize taxi boarding',()=>{
 const f=harness(null,{iris:30,nova:30}),point=pads.get('south');
 const fromA=f.engine.registerStop({id:'curb:qa-a',label:'Fenêtre A',x:point.x,z:point.z,height:0,yaw:0,kind:'street'});
 const fromB=f.engine.registerStop({id:'curb:qa-b',label:'Fenêtre B',x:point.x+.2,z:point.z,height:0,yaw:0,kind:'street'});
 assert.ok(fromA&&fromB);
 const a=f.reserve('iris',fromA,'terminus').ride,b=f.reserve('nova',fromB,'market').ride;
 assert.ok(a&&b&&a.vehicleId!==b.vehicleId);
 const actors=['iris','nova'],waiting=()=>actors.filter(id=>f.engine.active(id)?.phase==='waiting');
 f.until(()=>waiting().length>0);
 const first=waiting()[0],second=actors.find(id=>id!==first);
 for(let i=0;i<8;i++){f.step();assert.deepEqual(waiting(),[first]);}
 const pending=f.engine.active(first);
 assert.equal(f.engine.board(first,pending.id,{near:true}).ok,true);
 f.until(()=>f.engine.active(second)?.phase==='waiting');
 const queued=f.engine.active(second);
 assert.equal(f.engine.board(second,queued.id,{near:true}).ok,true);
 f.until(()=>actors.every(id=>f.engine.active(id)===null));
 for(const id of actors){
  assert.equal(f.debits.filter(row=>row.id===id).length,1);
  assert.deepEqual(f.engine.events(id).map(e=>e.type),['reservation','pickup','board','arrival']);
 }
 assert.ok(validateAirMobility(f.engine.snapshot(),ids));
});
