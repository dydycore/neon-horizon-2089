import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector,DIRECTOR_PLOTS,validateDirectorSave} from '../public/city-director.js';
import {createLifeSimulation,lifePlan,MINUTES_PER_SECOND} from '../simulation.mjs';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
import {characters} from '../characters.mjs';

const create=(saved=null,now=1_000)=>createLifeSimulation(characters,saved,now,{directorFactory:sim=>createCityDirector({residents:sim.residents,saved:saved?.cityDirector,fresh:!saved})});
const total=sim=>sim.director.overview().treasury+sim.residents.reduce((n,r)=>n+r.credits,0);
const resident=(id,credits=20)=>({id,name:id,credits,energy:65,hunger:75,walking:false,route:[],x:0,z:0,xp:3});
test('The God approves only funded consumption and pays only actual work, once',()=>{
 const n=resident('nova',2),d=createCityDirector({residents:[n]});
 n.plan={kind:'meal',key:'0:meal',place:'cafe'};
 assert.equal(d.consumeMeal(n,100),false);
 assert.equal(n.credits,2);
 const refuge=d.route(n,n.plan,100);
 assert.equal(refuge.directorTag,'refuge');assert.equal(refuge.place,'place');
 n.plan=refuge;
 assert.equal(d.consumeMeal(n,101),true);assert.equal(d.consumeMeal(n,102),true);
 assert.equal(n.credits,2);
 assert.equal(d.wage(n,102),false);
 n.plan={kind:'work',key:'0:work',place:'atelier',label:'Teste une pièce'};
 n.walking=true;assert.equal(d.wage(n,110),false);
 n.walking=false;assert.equal(d.wage(n,110),true);assert.equal(d.wage(n,111),false);
 assert.equal(d.report('nova').paid,3);
 const later=createCityDirector({residents:[n],saved:d.snapshot()});assert.equal(later.wage(n,112),false,'does not repay after save restoration');
});
test('no build from the wrong address or while walking; lot ownership and resources are validated',()=>{
 const a=resident('nova',50),b=resident('jade',50);
 const d=createCityDirector({residents:[a,b]});
 const base={key:'0:leisure',kind:'leisure',place:'galerie'};
 const plans=[a,b].map(n=>d.route(n,base,140));
 // Index zero has no first material. The second resident has one.
 assert.equal(plans[0],base);
 assert.equal(plans[1].directorTag,'build');
 const plot=DIRECTOR_PLOTS[0];b.plan=plans[1];b.walking=true;assert.equal(d.act(b,150),false);
 b.walking=false;assert.equal(d.act(b,155),false);assert.equal(d.act(b,170),false);
 assert.equal(d.houses().length,0);assert.equal(b.credits,50);
 b.plan={...b.plan,key:'1:leisure|build'};b.x=plot.workX;b.z=plot.z;
 assert.equal(d.act(b,181),false);assert.equal(d.act(b,193),true);assert.equal(b.credits,45);
 assert.equal(d.houses()[0].stage,0);
 b.plan={...b.plan,key:'2:leisure|build'};d.act(b,220);assert.equal(d.act(b,232),true);
 assert.equal(d.houses()[0].stage,1);
 b.plan={...b.plan,key:'3:leisure|build'};d.act(b,255);assert.equal(d.act(b,267),false);
 assert.equal(d.houses()[0].stage,1);
 assert.match(d.report('jade').events[0].note,/matériau/);
 const invalid=structuredClone(d.snapshot());invalid.plots[0].npc='elon';
 assert.equal(validateDirectorSave(invalid,id=>['nova','jade'].includes(id)),false);
});
test('fifty residents keep their original work schedules, houses emerge and money stays balanced across days and reload',()=>{
 const sim=create(),start=total(sim);
 assert.ok(new Set(sim.residents.map(n=>n.credits)).size>20);
 assert.equal(sim.residents.length,50);
 let sawRefuge=false;
 for(let step=0;step<=6_000;step++){
  if(step)sim.advance(.6);
  if(step%20)continue;
  for(const n of sim.residents){
   const base=lifePlan(n.id,sim.minute);
   if(base.kind==='work'){assert.equal(n.plan.kind,base.kind);assert.equal(n.plan.place,base.place);}
   if(n.plan.directorTag==='refuge')sawRefuge=true;
   assert.ok(n.credits>=0);
  }
  assert.equal(total(sim),start);
 }
 assert.ok(sawRefuge);
 assert.ok(sim.director.overview().complete>=2);
 assert.ok(sim.director.overview().food>=0&&sim.director.overview().materials>=0);
 const before={...sim.snapshot(1000),cityDirector:sim.director.snapshot()};
 const f=parseSaveImport(prepareSaveExport(before).text).save;
 assert.deepEqual(f.cityDirector,before.cityDirector);
 const resumed=create(f,140_000);
 assert.ok(resumed.offlineMinutes>20);
 assert.equal(total(resumed),start);
 assert.deepEqual(resumed.director.houses().map(h=>h.npc),sim.director.houses().map(h=>h.npc));
});
test('the arbiter rejects private and distant conversations without writing to the money or route state',()=>{
 const a=resident('nova'),b=resident('jade'),d=createCityDirector({residents:[a,b]});
 a.plan=b.plan={kind:'social',place:'cafe'};a.x=10;
 assert.equal(d.canInteract(a,b,{sameRoom:true,inStreet:true}),false);
 assert.equal(d.canInteract(a,b,{sameRoom:true,inStreet:false}),true);
 assert.equal(d.canInteract(a,b,{sameRoom:false}),false);
 a.plan={kind:'rest',place:'home'};assert.equal(d.canInteract(a,b,{sameRoom:true}),false);
 assert.equal(d.overview().events.length,0);
});

test('INV09: both real inventories and the credit supplement settle once or not at all',async()=>{
 const {createSurvival,createSurvivalState}=await import('../public/survival.js');
 const n=resident('nova',30),shop=createCityDirector({residents:[n],housingFor:()=>null});
 const world=shop.snapshot();world.people.nova.logistics.cargo.objects=['lampe','rangement'];
 const d=createCityDirector({residents:[n],saved:world});
 const bag=createSurvival({...createSurvivalState(),credits:80,inventory:{pain:2,composant:2}});
 const context={authorized:true,sellerId:'nova'};
 const confirm=(offer,consent=true)=>bag.barterOwnedItems(offer,context,q=>d.settlePlayerBarter(q,800,{consent}));
 assert.equal(d.quotePlayerBarter('nova',799,{consent:false}),null);
 const a=d.quotePlayerBarter('nova',799,{consent:true}),b=d.quotePlayerBarter('nova',799,{consent:true});
 assert.notEqual(a.version,b.version);assert.deepEqual(b.items,['lampe','rangement']);
 const before=d.snapshot(),beforeBag=bag.snapshot();
 assert.equal(confirm(a),false);assert.equal(confirm({...b}),false);assert.equal(confirm(b,false),false);
 assert.deepEqual(d.snapshot(),before);assert.deepEqual(bag.snapshot(),beforeBag);
 assert.ok(confirm(b));assert.equal(confirm(b),false);
 assert.equal(bag.view.inventory.pain,1);assert.equal(bag.view.inventory.composant,1);
 assert.equal(bag.view.inventory.lampe,1);assert.equal(bag.view.inventory.rangement,1);
 assert.equal(bag.view.credits,80-b.credits);assert.equal(n.credits,30+b.credits);
 assert.deepEqual(d.report('nova').cargo.objects,[]);
 assert.equal(d.report('nova').pantry,before.people.nova.pantry+1);
 assert.equal(d.report('nova').material,before.people.nova.material+1);
 assert.equal(d.snapshot().events.filter(e=>e.action==='player_barter').length,1);
 const round=parseSaveImport(prepareSaveExport({version:1,minute:800,residents:[{id:n.id,credits:n.credits}],
  cityDirector:d.snapshot(),exploration:{version:1,survival:bag.snapshot()}},{exportedAt:1700000000000}).text).save;
 const reloaded=createCityDirector({residents:[n],saved:round.cityDirector});
 assert.equal(reloaded.settlePlayerBarter(b,801,{consent:true}),false);
 assert.equal(round.exploration.survival.inventory.rangement,1);

 const peer=resident('nova',30),lost=createCityDirector({residents:[peer],saved:world});
 const quote=lost.quotePlayerBarter('nova',799,{consent:true});
 assert.ok(lost.takeCarriedGift('nova','rangement'));
 const retained=lost.snapshot(),pristine=bag.snapshot();
 const retry=createSurvival(beforeBag);
 assert.equal(retry.barterOwnedItems(quote,context,q=>lost.settlePlayerBarter(q,800,{consent:true})),false);
 assert.deepEqual(retry.snapshot(),beforeBag);assert.deepEqual(lost.snapshot(),retained);assert.equal(peer.credits,30);
 assert.deepEqual(bag.snapshot(),pristine);
});

test('restaurant reputation comes from paid meals, preserves individual tastes, and remembers returning diners',()=>{
 const a=resident('nova',20),b=resident('jade',20),c=resident('ines',20),clerk=resident('tao',20);
 for(const n of [a,b,c])n.plan={kind:'meal',place:'cantine',key:n.id+':meal'};
 a.profile={breakfast:'cantine'};b.profile={breakfast:'boulangerie'};c.profile={breakfast:'cafe'};
 clerk.plan={kind:'work',place:'cantine',key:'service'};
 const options={residents:[a,b,c,clerk],resolveVenue:()=>({operatorId:clerk.id,ownerId:clerk.id}),venueOpenAt:()=>true,diningReputation:true};
 const d=createCityDirector(options),at=constituent=>d.diningRows().find(r=>r.place===constituent);
 assert.equal(at('cantine').average,null);
 assert.equal(d.consumeMeal(a,800),true);
 assert.equal(d.consumeMeal(a,800.2),true);
 assert.equal(at('cantine').meals,1,'one meal cannot be counted twice');
 assert.equal(at('cantine').label,'Pas assez de retours');
 const r=d.diningScene(b,a,{place:'cantine',minute:801,intent:()=>true,knownSomeone:()=>false});
 assert.match(r.lines[0].text,/moi c’est/);assert.match(r.lines[1].text,/me plaît/);
 assert.equal(d.diningScene(b,a,{place:'cantine',minute:802,intent:()=>false}),null);
 assert.ok(d.consumeMeal(b,802));assert.ok(d.consumeMeal(c,803));
 assert.equal(at('cantine').customers,3);assert.equal(d.diningStaff(clerk.id).served,3);
 assert.equal(d.diningStaff(b.id).served,0);
 a.plan={...a.plan,key:'lunch-2'};assert.ok(d.consumeMeal(a,850));
 assert.equal(at('cantine').regulars,1);assert.equal(at('cantine').meals,4);
 const snapshot=d.snapshot();
 assert.ok(validateDirectorSave(snapshot,id=>options.residents.some(n=>n.id===id)));
 assert.deepEqual(createCityDirector({...options,saved:snapshot}).diningRows(),d.diningRows());
 snapshot.dining[0].diners[0][2]=10;
 assert.equal(validateDirectorSave(snapshot,id=>options.residents.some(n=>n.id===id)),false);
});

test('after reserving a lot or completing one construction step, a resident resumes real leisure',()=>{
 const n=resident('jade',50),helper=resident('nova',50);
 const city=createCityDirector({residents:[helper,n],venueOpenAt:()=>true});
 let base={key:'0:leisure',kind:'leisure',day:0,place:'galerie',label:'Regarde les couleurs de la galerie'};
 n.plan=city.route(n,base,100);
 assert.equal(n.plan.directorTag,'build');
 let site=DIRECTOR_PLOTS.find(p=>p.id===n.plan.plotId);Object.assign(n,{x:site.workX,z:site.z});
 assert.equal(city.act(n,102),false);assert.equal(city.act(n,114),true);
 assert.equal(city.houses()[0].stage,0);
 assert.equal(city.route(n,base,115).place,'galerie');
 const saved=city.snapshot(),reloaded=createCityDirector({residents:[helper,n],saved,venueOpenAt:()=>true});
 assert.equal(reloaded.route(n,base,116).place,'galerie');
 base={...base,key:'1:leisure',day:1};
 n.plan=reloaded.route(n,base,1560);assert.equal(n.plan.directorTag,'build');
 assert.equal(reloaded.act(n,1562),false);assert.equal(reloaded.act(n,1574),true);
 assert.equal(reloaded.houses()[0].stage,1);assert.equal(reloaded.route(n,base,1575).place,'galerie');
 assert.equal(n.credits,45);
});

test('an unfunded service block can be paid later once, without manufacturing stock',()=>{
 const n=resident('finn',20);
 n.plan={kind:'work',place:'epicerie',stage:'service-b',dutyId:'finn:b',day:0,key:'0:service-b',servicePayroll:true,advancesCraft:false};
 n.workProgress=45;
 const seed=createCityDirector({residents:[n]}).snapshot();seed.stock.treasury=0;
 const d=createCityDirector({residents:[n],saved:seed});
 assert.equal(d.wage(n,670,{service:true}),true);
 assert.equal(n.credits,20);assert.equal(d.snapshot().people.finn.done.service_wage,'0:finn:b:670');
 assert.deepEqual(d.snapshot().stock,seed.stock);
 let balance=3;
 d.installVenueBudgets({get:place=>place==='epicerie'?{manager:'finn'}:null,
  spend:({place,kind,amount})=>{if(place!=='epicerie'||kind!=='payroll'||balance<amount)return false;balance-=amount;return true;}});
 n.walking=true;assert.equal(d.wage(n,672,{service:true}),false);
 n.walking=false;assert.equal(d.settleEarnedWages(673),1);
 assert.equal(d.wage(n,674,{service:true}),false);
 assert.equal(d.wage(n,672,{service:true}),false);
 assert.equal(balance,0);assert.equal(n.credits,23);assert.equal(n.xp,3);
 assert.deepEqual(d.snapshot().stock,seed.stock);
 assert.equal(d.journal().filter(r=>r.action==='wage').length,1);
});

test('resident rent needs its own agreement and an affordable due bill, once across save and reload',()=>{
 const m=resident('sora',11),b=resident('finn',40);
 const lease={residentId:'sora',id:'sora-own-apartment',weekly:6,firstDue:900,reserve:8};
 const model=saved=>createCityDirector({residents:[m,b],saved,residentLeaseFor:id=>id===m.id?lease:null});
 let d=model(),treasury=d.snapshot().stock.treasury;
 assert.deepEqual(d.settleResidentRent(b.id,0,900),{ok:false,reason:'no-lease'});
 assert.deepEqual(d.settleResidentRent(m.id,0,899),{ok:false,reason:'not-due'});
 assert.deepEqual(d.settleResidentRent(m.id,0,900),{ok:false,reason:'funds'});
 assert.equal(m.credits,11);assert.equal(d.snapshot().stock.treasury,treasury);
 assert.deepEqual(d.journal(),[]);
 m.plan={kind:'work',key:'0:work',place:'archives',label:'Vérifie les dossiers'};
 assert.equal(d.wage(m,901),true);
 assert.deepEqual(d.settleResidentRent(m.id,0,902),{ok:true,amount:6,period:0});
 assert.equal(m.credits,8);assert.equal(d.snapshot().stock.treasury,treasury+3);
 assert.equal(d.report(m.id).spent,6);
 const persisted=JSON.parse(JSON.stringify(d.snapshot()));
 assert.ok(validateDirectorSave(persisted,id=>[m.id,b.id].includes(id)));
 d=model(persisted);
 assert.deepEqual(d.settleResidentRent(m.id,0,930),{ok:false,reason:'already-paid'});
 assert.deepEqual(d.settleResidentRent(m.id,1,10979),{ok:false,reason:'not-due'});
 assert.deepEqual(d.settleResidentRent(m.id,2,30000),{ok:false,reason:'earlier-bill'});
 assert.deepEqual(d.settleResidentRent(m.id,1,10980),{ok:false,reason:'funds'});
 assert.equal(d.journal().filter(e=>e.action==='resident_rent').length,1);
 assert.equal(b.credits,40);
});

test('an overdue rent and necessities are protected from paid leisure, but the next bill can settle once',()=>{
 const sora=resident('sora',14),noor=resident('noor',20);
 const lease={residentId:'sora',id:'sora-weekly-home',weekly:6,firstDue:900,reserve:8};
 const open=saved=>createCityDirector({residents:[sora,noor],saved,residentLeaseFor:id=>id==='sora'?lease:null,
  resolveVenue:p=>p==='bar'?{ownerId:'noor',operatorId:'noor'}:null,venueOpenAt:()=>true});
 sora.plan={kind:'social',place:'bar',key:'early-visit',day:0};
 noor.plan={kind:'work',place:'bar',key:'serves'};
 let d=open();
 const orderBeforeDue=d.marketScene(sora,noor,{place:'bar',minute:899})?.service;
 assert.ok(orderBeforeDue);
 assert.equal(d.marketScene(sora,noor,{place:'bar',minute:900}),null);
 assert.equal(d.serveCounter(orderBeforeDue,900),false,'an old quote cannot use money needed for rent');
 assert.equal(sora.credits,14);
 assert.deepEqual(d.settleResidentRent('sora',0,900),{ok:true,amount:6,period:0});
 assert.equal(sora.credits,8);
 assert.equal(d.marketScene(sora,noor,{place:'bar',minute:901}),null,'optional drink does not touch the necessities reserve');
 d=open(JSON.parse(JSON.stringify(d.snapshot())));
 const renewal=900+7*1440;
 sora.credits=17;sora.plan={kind:'social',place:'bar',key:'week-two-visit',day:7};
 assert.deepEqual(d.settleResidentRent('sora',1,renewal-1),{ok:false,reason:'not-due'});
 assert.deepEqual(d.settleResidentRent('sora',1,renewal),{ok:true,amount:6,period:1});
 assert.equal(sora.credits,11);
 const order=d.marketScene(sora,noor,{place:'bar',minute:renewal+1})?.service;
 assert.ok(order);assert.equal(d.serveCounter(order,renewal+1),true);
 assert.equal(sora.credits,9);assert.equal(noor.credits,22);
 assert.equal(d.serveCounter(order,renewal+1),false);
 assert.equal(d.journal().filter(e=>e.action==='resident_rent').length,2);
 assert.equal(d.journal().filter(e=>e.action==='bar_drink').length,1);
});

test('the recurring rent pilot runs only in active local QA and never duplicates late bills on reload',async()=>{
 const {createLocalRentPilot}=await import('../public/city-housing.js');
 const m=resident('sora',38),another=resident('finn',38),actors=[m,another],due=900,next=due+7*1440;
 const wallet=m.credits,playing={playing:true,visible:true,ownsWorld:true};
 function boot(hostname,isolated,saved,request='1'){
  let d;
  const reached=[];
  const pilot=createLocalRentPilot({hostname,isolated,request,primaryHome:id=>id==='sora',
   invoice:(id,minute)=>d.nextResidentRent(id,minute),
   settle:(id,period,minute)=>d.settleResidentRent(id,period,minute),
   onPayment:(id,e)=>reached.push([id,e.amount,e.period])});
  d=createCityDirector({residents:actors,saved,residentLeaseFor:pilot.lease});
  return {d,pilot,reached};
 }
 for(const [hostname,isolated,request] of [['neon.example',true,'1'],['127.0.0.1',false,'1'],['localhost',true,'0']]){
  const {pilot:d}=boot(hostname,isolated,undefined,request);
  assert.equal(d.tick(next,playing),null);assert.equal(d.lease('sora'),null);
 }
 let {d,pilot,reached}=boot('127.0.0.1',true);
 assert.equal(pilot.lease('finn'),null);
 for(const state of [{...playing,visible:false},{...playing,ownsWorld:false},{...playing,playing:false}])
  assert.equal(pilot.tick(next,state),null);
 assert.equal(pilot.tick(due-1,playing),null);
 assert.equal(m.credits,wallet);
 assert.deepEqual(pilot.tick(next,playing),{ok:true,amount:6,period:0});
 assert.equal(pilot.tick(next+1,playing),null);
 assert.deepEqual(reached,[['sora',6,0]]);
 ({d,pilot,reached}=boot('localhost',true,JSON.parse(JSON.stringify(d.snapshot()))));
 assert.deepEqual(pilot.tick(next+2,playing),{ok:false,reason:'already-paid-today'});
 assert.equal(m.credits,32);
 assert.deepEqual(pilot.tick(next+1440,playing),{ok:true,amount:6,period:1});
 assert.deepEqual(reached,[['sora',6,1]]);
 assert.equal(m.credits,26);assert.equal(another.credits,38);
 assert.equal(d.journal().filter(e=>e.action==='resident_rent').length,2);
});

test('an underfunded local rent checks again only after enough money arrives, without double debits',async()=>{
 const {createLocalRentPilot}=await import('../public/city-housing.js');
 const m=resident('sora',5),active={playing:true,visible:true,ownsWorld:true};
 let d,attempts=0,queries=0;
 const pilot=createLocalRentPilot({hostname:'localhost',isolated:true,request:'1',primaryHome:()=>true,walletCredits:()=>m.credits,
  invoice:(id,minute)=>{queries++;return d.nextResidentRent(id,minute);},
  settle:(id,period,minute)=>{attempts++;return d.settleResidentRent(id,period,minute);}});
 d=createCityDirector({residents:[m],residentLeaseFor:pilot.lease});
 assert.deepEqual(pilot.tick(900,active),{ok:false,reason:'funds'});
 for(const money of [5,8,11,13]){m.credits=money;assert.equal(pilot.tick(902,active),null);}
 assert.equal(attempts,1);assert.equal(queries,1);
 m.credits=14;assert.equal(pilot.tick(905,{...active,visible:false}),null);
 assert.deepEqual(pilot.tick(906,active),{ok:true,amount:6,period:0});
 assert.equal(m.credits,8);assert.equal(pilot.tick(907,active),null);assert.equal(queries,2);
 assert.equal(attempts,2);assert.equal(d.journal().filter(e=>e.action==='resident_rent').length,1);
});

test('optional lunch shopping requires a paid meal, surplus, a staffed shop and time before work',async()=>{
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const venue='epicerie',launch={kind:'meal',place:venue,key:'sora-lunch',day:0,stage:'meal'};
 for(const scenario of ['off','still-eating','low-funds','no-counter','shop-closed','too-late','stale-route']){
  const sora=resident('sora',scenario==='low-funds'?13:30),aisha=resident('aisha',30);
  aisha.plan={kind:'work',place:venue,key:'aisha-counter',day:0};
  let staffed=true,open=true,present=true;
  const shelf=createPlayerShopOrders({known:id=>['sora','aisha'].includes(id),isClerkAtCounter:(p,id)=>p===venue&&id==='aisha'&&staffed&&open});
  const seed=createCityDirector({residents:[sora,aisha]}).snapshot();seed.people.sora.pantry=0;
  const d=createCityDirector({residents:[sora,aisha],saved:seed,
   resolveVenue:id=>id===venue?{operatorId:'aisha',ownerId:'aisha'}:null,venueOpenAt:()=>open,
   grocerMeal:shelf.groceryMeal,settleGrocerMeal:e=>shelf.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute}),
   grocerBasket:shelf.groceryBasket,settleGrocerBasket:e=>shelf.takeGroceryBasket(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute,maximum:e.maximum}),
   mealFallbackPresence:()=>present,mealFallbackStaff:()=>staffed?'aisha':null,mealPantryWindow:scenario==='off'?undefined:()=>910});
  sora.plan=d.route(sora,launch,850);assert.equal(d.consumeMeal(sora,850),true);
  sora.hunger=scenario==='still-eating'?52:22;
  const balance=sora.credits,before=shelf.snapshot().stock;
  if(scenario==='no-counter')staffed=false;
  if(scenario==='shop-closed')open=false;
  const plan=d.route(sora,launch,scenario==='too-late'?898:875);
  if(scenario==='stale-route'){
   assert.equal(plan.stage,'meal-pantry');sora.plan=plan;
   assert.equal(d.act(sora,897),false);
   assert.equal(d.act(sora,908),false,'payment refuses even a formerly valid plan too close to work');
  }else assert.notEqual(plan.stage,'meal-pantry',scenario);
  assert.equal(sora.credits,balance);assert.deepEqual(shelf.snapshot().stock,before);
  assert.equal(d.report('sora').fridgeFood,0);
  assert.equal(d.journal().filter(row=>row.npc==='sora'&&row.action==='pantry').length,0);
 }
});

test('a planned supper at home cannot use the fridge while the body is still outside',()=>{
 const n=resident('remy',22);n.plan={kind:'meal',place:'home',key:'0:supper',day:0};
 const initial=createCityDirector({residents:[n]}).snapshot();initial.people.remy.pantry=2;
 let physicallyHome=false;
 const d=createCityDirector({residents:[n],saved:initial,mealFallbackPresence:(id,place)=>id==='remy'&&place==='home'&&physicallyHome});
 assert.equal(d.consumeMeal(n,1210),false);
 assert.equal(d.report('remy').fridgeFood,2);
 assert.equal(d.journal().filter(e=>e.action==='home_meal').length,0);
 physicallyHome=true;assert.equal(d.consumeMeal(n,1211),true);assert.equal(d.consumeMeal(n,1212),true);
 assert.equal(d.report('remy').fridgeFood,1);assert.equal(n.credits,22);
 assert.equal(d.journal().filter(e=>e.action==='home_meal').length,1);
});

test('a construction cue requires an active arrival, materials and the exact allotted site',async()=>{
 const {resolveVisibleResidentActivity,visibleResidentThought}=await import('../public/visible-resident-activity.js');
 const n=resident('jade',50),helper=resident('nova',50);
 const city=createCityDirector({residents:[helper,n],venueOpenAt:()=>true});
 const base={key:'0:leisure',kind:'leisure',day:0,place:'galerie'};
 n.plan=city.route(n,base,100);
 const site=DIRECTOR_PLOTS.find(p=>p.id===n.plan.plotId);
 Object.assign(n,{x:site.workX,z:site.z});
 assert.equal(city.constructionCue(n.id,101),null,'the schedule alone is not a witness');
 assert.equal(city.act(n,102),false);
 const permit=city.constructionCue(n.id,103);
 assert.equal(permit?.step,'permit');
 const view=(actor,cue)=>resolveVisibleResidentActivity(actor,{construction:cue});
 assert.equal(view(n,permit).label,'Inspecte le lot avant de le réserver');
 assert.equal(view({...n,x:n.x+1},permit)?.constructionStep,undefined);
 assert.equal(view({...n,walking:true},permit)?.constructionStep,undefined);
 assert.equal(city.act(n,114),true);
 assert.equal(city.constructionCue(n.id,114),null,'permit must not be announced twice');
 n.plan=city.route(n,{...base,key:'1:leisure',day:1},1560);
 assert.equal(city.act(n,1562),false);
 const frame=city.constructionCue(n.id,1563);
 assert.equal(frame?.step,'frame');
 assert.equal(view(n,frame).pose,'repair');
 assert.equal(visibleResidentThought(n,view(n,frame)),'Je prépare la première pièce de l’ossature.');
 assert.equal(city.houses()[0].stage,0,'a visual cue does not advance or charge for work');
 n.credits=9;
 assert.equal(city.constructionCue(n.id,1564),null,'no work presented without a reserve');
});

test('Hugo leaves the market after one confirmed provisions purchase and unloads only at home',()=>{
 const n=resident('hugo',40);
 let observed=null;
 const spec={residents:[n],resolveVenue:id=>({name:id}),venueOpenAt:()=>true,
  mealFallbackPresence:(_,place)=>observed===place};
 const seed=createCityDirector(spec).snapshot();seed.people.hugo.pantry=1;
 const city=createCityDirector({...spec,saved:seed});
 const base={key:'1:late-errand',kind:'errand',place:'marche',label:'Récupère les provisions du foyer',day:1};
 n.plan=city.route(n,base,2170);
 assert.equal(n.plan.directorTag,'pantry');
 city.act(n,2171);
 assert.equal(city.act(n,2184),false);
 assert.equal(n.credits,40,'no sale while the room is unconfirmed');
 observed='marche';
 assert.equal(city.act(n,2185),true);
 assert.equal(city.report(n.id).cargo.pantry,3);
 const reloaded=createCityDirector({...spec,saved:city.snapshot()});
 n.plan=reloaded.route(n,base,2186);
 assert.equal(n.plan.stage,'pantry-return');
 assert.equal(n.plan.place,'home');assert.match(n.plan.label,/provisions payées/);
 reloaded.act(n,2190);
 assert.equal(reloaded.report(n.id).cargo.pantry,3,'the plan alone cannot unload');
 observed='home';
 reloaded.act(n,2193);
 assert.equal(reloaded.report(n.id).cargo.pantry,0);
 assert.equal(reloaded.journal().filter(e=>e.action==='pantry').length,1);
 assert.equal(n.credits,34);
});

test('paid provisions may finish an active trip during free time but never override an obligation',()=>{
 const n=resident('hugo',40);
 let place='marche';
 const spec={residents:[n],resolveVenue:id=>({name:id}),venueOpenAt:()=>true,
  mealFallbackPresence:(_,wanted)=>place===wanted};
 const seed=createCityDirector(spec).snapshot();seed.people.hugo.pantry=1;
 const d=createCityDirector({...spec,saved:seed});
 const errand={key:'1:late-errand',kind:'errand',place:'marche',day:1};
 n.plan=d.route(n,errand,2170);d.act(n,2171);assert.equal(d.act(n,2183),true);
 n.plan=d.route(n,errand,2184);
 const transit=n.plan,free={key:'1:late-social',kind:'social',place:'place',day:1,stage:'late-social'};
 assert.equal(d.route(n,free,2205).key,transit.key,'the change of free slot must not restart the route');
 for(const plan of [
  {key:'1:meet',kind:'social',place:'cafe',meetingId:'confirmed-neighbour',companionId:'leo',day:1},
  {key:'1:meal',kind:'meal',place:'cafe',day:1},
  {key:'1:shift',kind:'work',place:'cinema',day:1},
  {key:'1:hygiene',kind:'hygiene',place:'home',day:1}
 ])assert.equal(d.route(n,plan,2205).kind,plan.kind),assert.notEqual(d.route(n,plan,2205).key,transit.key);
 assert.notEqual(d.route(n,free,2244).key,transit.key,'a failed trip cannot consume all free time');
 place='home';d.act(n,2208);
 assert.equal(d.report(n.id).cargo.pantry,0);
 assert.notEqual(d.route(n,free,2208).key,transit.key,'free time resumes after drop-off');
 assert.equal(d.journal().filter(e=>e.action==='pantry').length,1);
});

test('earned wages survive a restart and settle once even after the worker leaves',()=>{
 const n=resident('nova'),opts={residents:[n]};
 const saved=createCityDirector(opts).snapshot();saved.stock.treasury=0;
 const d=createCityDirector({...opts,saved});
 n.plan={kind:'work',key:'0:work',place:'boulangerie',label:'Prépare le pain'};
 assert.equal(d.wage(n,635),false);
 assert.equal(d.wage(n,636),false);
 const pending=d.snapshot();
 assert.equal(pending.stock.food,saved.stock.food+6);
 assert.ok(validateDirectorSave(pending,id=>id===n.id));
 pending.stock.treasury=10;
 n.plan={kind:'rest',key:'0:rest',place:'home'};n.walking=true;
 const restored=createCityDirector({...opts,saved:pending});
 assert.equal(restored.settleEarnedWages(640),1);
 assert.equal(restored.settleEarnedWages(641),0);
 assert.equal(restored.snapshot().stock.treasury,7);
 assert.equal(restored.snapshot().stock.food,pending.stock.food);
 assert.equal(n.credits,23);
 assert.equal(restored.report(n.id).paid,3);
 const again=createCityDirector({...opts,saved:restored.snapshot()});
 assert.equal(again.settleEarnedWages(642),0);
});

test('simulation automatically settles a valid pending wage carried through export and import',()=>{
 const initial=create(),worker=initial.residents.find(n=>n.id==='nova'),stamp=635;
 const world=initial.director.snapshot();world.stock.treasury=0;
 const earned=createCityDirector({residents:initial.residents,saved:world});
 worker.plan={kind:'work',place:'atelier',key:'0:work',label:'Termine une pièce'};
 worker.walking=false;worker.route=[];worker.held=false;
 const credits=worker.credits;
 assert.equal(earned.wage(worker,stamp),false);
 const director=earned.snapshot(),due=director.earnedWages[0];
 assert.equal(validateDirectorSave({...director,earnedWages:[due,{...due}]},id=>id===worker.id),false);
 director.stock.treasury=10;
 const state={...initial.snapshot(1000),minute:stamp,cityDirector:director};
 const imported=parseSaveImport(prepareSaveExport(state).text).save;
 const live=create(imported,1000);
 assert.equal(live.director.report(worker.id).paid,0);
 live.advance(2/MINUTES_PER_SECOND);
 const after=live.director.snapshot();
 assert.equal(live.residents.find(n=>n.id===worker.id).credits,credits+due.amount);
 assert.equal(after.stock.treasury,10-due.amount);
 assert.equal(after.stock.materials,director.stock.materials);
 assert.equal(after.earnedWages,undefined);
 assert.equal(after.events.filter(e=>e.action==='wage'&&e.npc===worker.id).length,1);
});

test('earned counter wages stay owed after the worker changes venue and the world reloads',()=>{
 const n=resident('finn',20),seed=createCityDirector({residents:[n]}).snapshot();
 seed.stock.treasury=0;
 let d=createCityDirector({residents:[n],saved:seed});
 n.plan={kind:'work',place:'epicerie',stage:'service-b',dutyId:'finn:b',day:0,key:'0:service-b',servicePayroll:true,advancesCraft:false};
 n.workProgress=45;
 d.wage(n,670,{service:true});
 d.wage(n,671,{service:true}); // replay of the same completed block
 d.wage(n,715,{service:true}); // another 45 minutes completed at the counter
 assert.equal(n.credits,20);
 assert.deepEqual(d.snapshot().earnedWages?.map(r=>[r.place,r.minute,r.amount]),[['epicerie',670,3],['epicerie',715,3]]);
 n.plan={kind:'leisure',place:'home',key:'0:home'};
 n.workProgress=0;
 const snapshot=JSON.parse(JSON.stringify(d.snapshot()));
 assert.ok(validateDirectorSave(snapshot,id=>id===n.id));
 d=createCityDirector({residents:[n],saved:snapshot});
 let funds=3;
 d.installVenueBudgets({get:place=>place==='epicerie'?{manager:'finn'}:null,
  spend:({place,kind,amount})=>{if(place!=='epicerie'||kind!=='payroll'||funds<amount)return false;funds-=amount;return true;}});
 assert.equal(d.settleEarnedWages(780),1);
 assert.equal(n.credits,23);
 assert.equal(d.snapshot().earnedWages?.length,1);
 funds+=3;
 assert.equal(d.settleEarnedWages(781),1);
 assert.equal(d.settleEarnedWages(782),0);
 assert.equal(n.credits,26);assert.equal(n.xp,3);assert.equal(funds,0);
 assert.equal(d.snapshot().earnedWages,undefined);
 assert.deepEqual(d.snapshot().stock,seed.stock);
 assert.equal(d.journal().filter(r=>r.action==='wage').length,2);
});

test('Marché: a planned meal does not charge without a real counter and gives up a witnessed wait',()=>{
 const n=resident('nami',30),aisha=resident('aisha',20);
 const base={kind:'meal',key:'0:meal',place:'marche',day:0,label:'Mange au comptoir du marché'};
 let witnessed=false,atCounter=false;
 const city=createCityDirector({residents:[n,aisha],
  resolveVenue:id=>({name:id,operatorId:id==='marche'?'aisha':null}),venueOpenAt:id=>id==='marche',
  mealFallbackStaff:id=>id==='marche'&&atCounter?'aisha':null,
  mealFallbackPresence:(id,place)=>id==='nami'&&place==='marche'&&witnessed});
 aisha.plan={kind:'work',key:'aisha-shift',place:'marche'};
 n.plan=city.route(n,base,650);
 assert.equal(city.consumeMeal(n,650),false,'no presence at the public counter');
 witnessed=true;
 assert.equal(city.consumeMeal(n,650),false,'a directory entry is not a physically available clerk');
 assert.equal(city.route(n,base,650).place,'marche');
 assert.equal(city.route(n,base,653).place,'marche');
 n.plan=city.route(n,base,654);
 assert.equal(n.plan.place,'home');
 assert.equal(n.plan.mealStaffUnavailable,true);
 assert.equal(n.credits,30);
 assert.equal(city.journal().filter(e=>e.action==='meal').length,0);
});

test('Marché: a returning clerk can serve once; closing and reloading never add a second charge',()=>{
 const n=resident('nami',30),aisha=resident('aisha',20),r={closed:false,staff:false};
 const base={kind:'meal',key:'0:meal',place:'marche',day:0,label:'Mange au comptoir du marché'};
 const spec={residents:[n,aisha],resolveVenue:id=>({name:id,operatorId:id==='marche'?'aisha':null}),
  venueOpenAt:id=>id==='marche'&&!r.closed,mealFallbackPresence:(_,p)=>p==='marche',
  mealFallbackStaff:p=>p==='marche'&&r.staff?'aisha':null};
 const city=createCityDirector(spec);
 aisha.plan={kind:'work',key:'aisha-shift',place:'marche'};
 n.plan=city.route(n,base,650);
 assert.equal(city.route(n,base,651).place,'marche');
 r.staff=true;
 n.plan=city.route(n,base,653);
 assert.equal(city.consumeMeal(n,653),true);
 const restored=createCityDirector({...spec,saved:city.snapshot()});
 r.staff=false;
 assert.equal(restored.consumeMeal(n,654),true,'an already paid meal may continue');
 assert.equal(restored.journal().filter(e=>e.action==='meal').length,1);
 assert.equal(n.credits,27);
 r.closed=true;
 aisha.plan={...base,key:'another-diner'};
 assert.equal(restored.consumeMeal(aisha,800),false,'no sale after closing');
});

test('a Marché basket cannot be paid to an unobserved cashier, and an abandoned errand stays ended after reload',()=>{
 const n=resident('hugo',40),staff=resident('aisha');
 let service=false;
 const spec={residents:[n,staff],resolveVenue:id=>({name:id,operatorId:id==='marche'?'aisha':null}),venueOpenAt:()=>true,
  mealFallbackPresence:(id,place)=>id==='hugo'&&place==='marche',
  mealFallbackStaff:place=>service&&place==='marche'?'aisha':null};
 const seed=createCityDirector(spec).snapshot();seed.people.hugo.pantry=1;
 const model=createCityDirector({...spec,saved:seed});
 staff.plan={kind:'work',place:'marche',key:'work'};
 const base={kind:'errand',key:'1:errand',place:'marche',day:1};
 n.plan=model.route(n,base,2100);
 assert.equal(n.plan.directorTag,'pantry');
 assert.equal(model.act(n,2100),false);
 assert.equal(model.act(n,2111),false,'the canonical work plan is not proof of a cashier even after shopping');
 assert.equal(n.credits,40);
 assert.equal(model.route(n,base,2111).place,'marche');
 assert.equal(model.route(n,base,2114).place,'marche');
 n.plan=model.route(n,base,2115);
 assert.equal(n.plan.place,'home');
 assert.equal(model.report(n.id).cargo.pantry,0);
 assert.equal(model.journal().filter(e=>e.action==='blocked').length,1);
 const reloaded=createCityDirector({...spec,saved:model.snapshot()});
 service=true;
 assert.equal(reloaded.route(n,base,2116).place,'home','late recovery does not restart an ended course');
});

test('NPC Marché terminal takes inventory and credits once even while all staff are occupied',async()=>{
 const {createVenueBudgets,validateVenueBudgets}=await import('../public/venue-budgets.js');
 const n=resident('hugo',40),staff=resident('aisha');
 const market={id:'marche',kind:'cooperative',operatorId:'aisha',staff:[{npcId:'aisha'}]};
 let open=false,present=false;
 const spec={residents:[n,staff],resolveVenue:id=>id==='marche'?market:null,venueOpenAt:()=>true,
  mealFallbackPresence:(id,place)=>id==='hugo'&&place==='marche'&&present,
  mealFallbackStaff:()=>null,retailTerminalOpen:()=>open};
 const seed=createCityDirector(spec).snapshot();seed.people.hugo.pantry=1;
 const model=createCityDirector({...spec,saved:seed});
 const budget=createVenueBudgets({venues:()=>[market],administrator:'echo'});model.installVenueBudgets(budget);
 staff.plan={kind:'work',place:'marche',held:true,key:'restock'};
 const base={kind:'errand',key:'1:errand',place:'marche',day:1};
 n.plan=model.route(n,base,2100);
 model.act(n,2100);
 assert.equal(model.act(n,2111),false);
 open=true;
 assert.equal(model.act(n,2112),false,'target in the route does not prove arrival');
 present=true;
 assert.equal(model.act(n,2113),true);
 assert.equal(n.credits,34);
 assert.equal(model.report(n.id).cargo.pantry,3);
 assert.equal(model.act(n,2114),false);
 assert.equal(budget.get('marche').history.at(-1).actor,'echo');
 assert.equal(validateVenueBudgets(budget.snapshot(),id=>id==='aisha'),true);
 assert.match(model.journal().find(r=>r.action==='pantry').note,/terminal d’Écho/);
});
