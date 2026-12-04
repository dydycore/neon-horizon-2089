import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
const person=(id,x=0)=>({id,name:id,x,z:0,xp:3,credits:40,walking:false,route:[],energy:70,hunger:40});
const known=(...people)=>(id)=>people.some(r=>r.id===id);
function makeFixture(){
 const nova=person('nova'),enzo=person('enzo'),owners=[nova,enzo];
 const records=new Map(),delivered=[],caps={food:8,material:8};
 const housing={
  canStore:(id,{food,material,addFood,addMaterial})=>food+addFood<=caps.food&&material+addMaterial<=caps.material,
  canAcquire:(id,item,carried,{material})=>!records.get(id)?.includes(item)&&!carried.includes(item)&&2-material-carried.length>0,
  deliver(id,item,minute,{material}){
   const list=records.get(id)||[];if(list.includes(item)||list.length+material>=2)return false;
   records.set(id,[...list,item]);delivered.push({id,item,minute});return true;
  }
 };
 const resolveVenue=id=>id==='electronique'?{name:'Comptoir électronique',ownerId:'enzo',operatorId:'enzo',employees:[]}:null;
 const d=createCityDirector({residents:owners,resolveVenue,plotIds:[],housingFor:()=>housing});
 return {d,nova,enzo,owners,records,delivered,caps,housing,resolveVenue};
}
test('durable purchases move cash, finite shop stock and the physical item without a duplicate on reload',()=>{
 const {d,nova,enzo,owners,records,delivered,housing,resolveVenue}=makeFixture();
 const base={place:'cafe',kind:'errand',key:'personal',label:'Temps libre'};
 nova.plan=d.route(nova,base,300);
 assert.equal(nova.plan.directorTag,'houseware');assert.equal(nova.plan.place,'electronique');
 const stock=d.overview().wares.lampe,treasury=d.overview().treasury;
 d.act(nova,310);assert.equal(d.act(nova,325),true);
 assert.equal(d.overview().wares.lampe,stock-1);
 assert.equal(nova.credits,33);assert.equal(enzo.credits,47);assert.equal(d.overview().treasury,treasury);
 assert.equal(records.get('nova'),undefined);assert.deepEqual(d.report('nova').cargo.objects,['lampe']);
 const snapshot=d.snapshot();assert.ok(validateDirectorSave(snapshot,known(...owners)));
 const reload=createCityDirector({residents:owners,saved:snapshot,housingFor:housing,resolveVenue});
 nova.plan={place:'home',kind:'rest',key:'rest',label:'Rentre',directorTag:'visit'};nova.walking=true;
 reload.act(nova,330);assert.equal(delivered.length,0);
 nova.walking=false;reload.act(nova,350);reload.act(nova,360);
 assert.deepEqual(records.get('nova'),['lampe']);assert.deepEqual(reload.report('nova').cargo.objects,[]);
 assert.deepEqual(delivered,[{item:'lampe',id:'nova',minute:350}]);assert.equal(reload.lastAction('nova').action,'delivery');
 assert.equal(reload.act(nova,362),false);assert.equal(reload.overview().wares.lampe,stock-1);
 const corrupt=d.snapshot();corrupt.people.nova.logistics.cargo.objects.push('lampe');
 assert.equal(validateDirectorSave(corrupt,known(...owners)),false);
});
test('food is cargo until arriving home; consumes the resident’s fridge rather than another wallet or stock',()=>{
 const {d,nova,caps}=makeFixture();
 nova.plan={place:'marche',kind:'errand',key:'buy1',label:'Fait les provisions',directorTag:'pantry'};
 d.act(nova,500);assert.equal(d.act(nova,520),true);
 let state=d.report(nova.id);assert.equal(state.fridgeFood,3);assert.equal(state.cargo.pantry,3);
 const wallet=nova.credits,food=d.overview().food;
 nova.plan={place:'home',kind:'meal',key:'breakfast',label:'Cuisiner',directorTag:'visit'};
 nova.route=[{x:2,z:0}];assert.equal(d.consumeMeal(nova,530),false);
 assert.equal(d.report(nova.id).fridgeFood,3);
 nova.route=[];assert.equal(d.consumeMeal(nova,560),true);assert.equal(d.consumeMeal(nova,561),true);
 state=d.report(nova.id);assert.equal(state.fridgeFood,5);assert.equal(state.cargo.pantry,0);
 assert.equal(d.overview().food,food);assert.equal(nova.credits,wallet);
 assert.match(state.events.find(x=>x.action==='home_meal').note,/propre réfrigérateur/);
 caps.food=7;
 nova.plan={place:'marche',kind:'errand',key:'buy2',label:'Cherche les provisions',directorTag:'pantry'};
 d.act(nova,570);assert.equal(d.act(nova,585),false,'home capacity, not just the global cap, prevents payment');
 assert.equal(nova.credits,wallet);assert.equal(d.overview().food,food);
});

test('a completed listed property changes hands atomically, without replacing either primary apartment',()=>{
 const nova=person('nova'),jade=person('jade');
 nova.credits=42;jade.credits=90;
 const cast=[nova,jade];
 const existing=createCityDirector({residents:cast}).snapshot();
 existing.plots=[{id:'lot_a',npc:nova.id,stage:2,minute:50}];
 const apartment=npcId=>{const actor=cast.find(n=>n.id===npcId);return actor?{id:'primary-'+actor.id}:null;};
 let done=0;
 const home={
  apartment,
  offer(npcId,{credits,minute}){
   const row=d.propertyMarket(npcId,minute)[0];
   return row&&credits>=row.price+24?{...row,kind:'buy-home',reserve:24}:null;
  },
  buyProperty(npcId,{propertyId,credits,minute}){
   const row=this.offer(npcId,{credits,minute});
   if(!row||propertyId!==row.id)return false;
   const ok=d.transferProperty({...row,buyerId:npcId,minute});if(ok)done++;return ok;
  }
 };
 const d=createCityDirector({residents:cast,saved:existing,plotIds:[],housingFor:home});
 assert.equal(d.propertyMarket(jade.id,1400).length,0);
 assert.equal(d.propertyMarket(jade.id,1600).length,1);
 jade.plan=d.route(jade,{kind:'errand',key:'0:errand',place:'marche',label:'Courses'},1600);
 assert.equal(jade.plan.directorTag,'property');
 assert.notEqual(jade.plan.streetPoint,null);
 assert.equal(d.act(jade,1610),false);
 assert.equal(d.act(jade,1625),false,'no sale from the wrong physical location');
 assert.equal(nova.credits,42);assert.equal(jade.credits,90);
 jade.plan=d.route(jade,{kind:'errand',key:'1:errand',place:'marche',label:'Courses'},1700);
 jade.x=jade.plan.streetPoint.x;jade.z=jade.plan.streetPoint.z;
 assert.equal(d.act(jade,1710),false);
 assert.equal(d.act(jade,1725),true);assert.equal(done,1);
 assert.equal(nova.credits,74);assert.equal(jade.credits,58);
 assert.equal(d.houses()[0].npc,'jade');assert.equal(d.houses()[0].stage,2);
 assert.equal(apartment(nova.id).id,'primary-nova');assert.equal(apartment(jade.id).id,'primary-jade');
 assert.equal(d.propertyMarket(nova.id,1726).length,0,'new holder cannot immediately flip the property');
 assert.equal(d.act(jade,1730),false);assert.equal(nova.credits+jade.credits,132);
 assert.equal(validateDirectorSave(d.snapshot(),known(...cast)),true);
});

test('EXT-03: competing residents cannot both buy the last lamp, regardless of confirmation order or reload',()=>{
 for(const reverse of [false,true]){
  const nova=person('nova'),jade=person('jade'),enzo=person('enzo'),owners=[nova,jade,enzo];
  const housing={canAcquire:()=>true};
  const resolveVenue=id=>id==='electronique'?{name:'Comptoir électronique',ownerId:'enzo',operatorId:'enzo',employees:[]}:null;
  const opts={residents:owners,resolveVenue,plotIds:[],housingFor:()=>housing};
  const initial=createCityDirector(opts).snapshot();initial.stock.wares.lampe=1;
  const d=createCityDirector({...opts,saved:initial});
  const contenders=reverse?[jade,nova]:[nova,jade];
  for(const buyer of contenders){
   buyer.plan={place:'electronique',kind:'errand',key:'last-lamp',directorTag:'houseware',wareId:'lampe'};
   assert.equal(d.act(buyer,300),false);
  }
  const [winner,other]=contenders;
  assert.equal(d.act(winner,315),true);
  assert.equal(d.act(other,315),false);
  assert.deepEqual([winner.credits,other.credits,enzo.credits],[33,40,47]);
  assert.equal(d.overview().wares.lampe,0);
  assert.deepEqual(d.report(winner.id).cargo.objects,['lampe']);
  assert.deepEqual(d.report(other.id).cargo.objects??[],[]);
  const resumed=createCityDirector({...opts,saved:JSON.parse(JSON.stringify(d.snapshot()))});
  for(const at of [316,330])for(const buyer of contenders)assert.equal(resumed.act(buyer,at),false);
  assert.equal(resumed.overview().wares.lampe,0);
  assert.deepEqual([winner.credits,other.credits,enzo.credits],[33,40,47]);
  assert.deepEqual(resumed.report(winner.id).cargo.objects,['lampe']);
  assert.deepEqual(resumed.report(other.id).cargo.objects??[],[]);
 }
});
