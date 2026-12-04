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
