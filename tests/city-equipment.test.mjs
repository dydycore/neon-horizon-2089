import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityEquipment,validateCityEquipment,DELAY,SERVICE_PRICE,TRIAL_MINUTES} from '../public/city-equipment.js';
import {createAirMobility,validateAirMobility} from '../public/air-mobility.js';
import {createVenueBudgets} from '../public/venue-budgets.js';
const cargo={id:'cereales:600:0',source:'jardin'},owner='miko',destination='venue:cantine',planKey='food:miko:deliver:cantine-600';
function askAfterDelay(e,start=600){
 for(let i=0;i<=4*DELAY+1;i++)e.sample({minute:start+i/4,cargo,walking:true,live:true});
 return e.view();
}
test('work delays count only on continuous played movement carrying a real Cantine shipment',()=>{
 const e=createCityEquipment();
 e.sample({minute:500,cargo,walking:true,live:true});e.sample({minute:550,cargo,walking:true,live:true});
 for(let i=0;i<60;i++)e.sample({minute:551+i/4,cargo,walking:false,live:true});
 e.sample({minute:590,cargo,walking:true,live:false});
 assert.equal(e.view(),null);
 assert.equal(askAfterDelay(e).phase,'requested');assert.equal(e.view().owner,owner);
 assert.equal(e.review({minute:610,routeOK:true,scenarioOK:false,reserve:()=>{throw Error('not authorized');}}),false);
 assert.equal(e.review({minute:610,routeOK:false,scenarioOK:true,reserve:()=>{throw Error('no route');}}),false);
 assert.equal(e.review({minute:610,routeOK:true,scenarioOK:true,reserve:()=>false}),false);
 assert.equal(e.view().phase,'requested');
});

test('God can grant one real Cantine service flight without allowing a personal ride or charging Miko',()=>{
 const people=['miko','alba','orion'];
 const b=createVenueBudgets({venues:()=>[{id:'cantine',kind:'commerce',operatorId:'alba'},{id:'gare',kind:'commerce',operatorId:'orion'}]});
 const base=b.get('cantine').balance,rail=b.get('gare').balance;
 const equipment=createCityEquipment();askAfterDelay(equipment);
 const buy=amount=>b.transfer({from:'cantine',to:'gare',manager:'alba',clerk:'orion',amount,minute:609});
 assert.ok(equipment.review({minute:609,routeOK:true,scenarioOK:true,reserve:buy}));
 assert.equal(equipment.review({minute:609,routeOK:true,scenarioOK:true,reserve:buy}),false);
 assert.equal(b.get('cantine').balance,base-SERVICE_PRICE);assert.equal(b.get('gare').balance,rail+SERVICE_PRICE);
 let minute=610,holding=cargo,cash=0,arrived=0;
 const state=equipment.snapshot();assert.ok(validateCityEquipment(state,id=>people.includes(id)));
 const e=createCityEquipment({saved:state});
 const auth=({owner,to,planKey:k})=>e.eligible({owner,minute,cargo:holding,destination:to,work:k===planKey});
 const air=createAirMobility({residents:people,balance:()=>0,authorizeWork:auth,charge:()=>{cash++;return false;}});
 air.registerStop({id:destination,label:'Cantine',kind:'street',x:2,z:-47,height:0,yaw:0});
 assert.equal(air.reserve({owner,from:'terminus',to:'cafe',requestId:'personal',planKey,work:true}).ok,false);
 assert.equal(air.reserve({owner,from:'terminus',to:destination,requestId:'personal2',planKey:'leisure',work:true}).ok,false);
 assert.equal(air.reserve({owner,from:'terminus',to:destination,requestId:'personal3',planKey}).ok,false);
 const r=air.reserve({owner,from:'terminus',to:destination,requestId:'service1',planKey,work:true}).ride;
 assert.equal(r.work,true);assert.equal(r.payment,'due');
 for(let i=0;i<100&&air.active(owner)?.phase!=='waiting';i++)air.advance({seconds:.5,minutes:.1});
 holding=null;assert.equal(air.board(owner,r.id,{near:true}).ok,false);
 holding=cargo;
 assert.equal(air.board(owner,r.id,{near:false}).ok,false);
 assert.equal(air.board(owner,r.id,{near:true}).ride.payment,'included');
 for(let i=0;i<100&&air.active(owner);i++)air.advance({seconds:.5,minutes:.1,hooks:{onDrop:(ride,pad)=>{
  assert.equal(pad.id,destination);assert.equal(ride.work,true);arrived++;
  assert.ok(e.arrival({owner:ride.owner,destination:pad.id,work:ride.work,emergency:ride.emergency}));return true;
 }}});
 assert.equal(cash,0);assert.equal(arrived,1);assert.equal(e.view().phase,'used');
 assert.equal(air.reserve({owner,from:'terminus',to:destination,requestId:'service2',planKey,work:true}).ok,false);
 assert.ok(validateAirMobility(air.snapshot(),people));
 const foreign=air.snapshot();foreign.rides[0].owner='alba';assert.equal(validateAirMobility(foreign,people),false);
 const expired=createCityEquipment({saved:state});
 minute=609+TRIAL_MINUTES;
 assert.equal(expired.eligible({owner,minute,cargo,destination,work:true}),false);
});

test('a request for an ingredient can be approved only with an allowed scenario and source, then actual receipt',()=>{
 const e=createCityEquipment();
 const open=createCityEquipment();
 assert.ok(open.askIngredient({actor:'tao',item:'ingredient-non-modele',minute:600,prepared:true}));
 assert.equal(open.reviewIngredient({minute:600,scenarioOK:true,sourceOK:true}),false);
 assert.equal(open.ingredientView().phase,'requested');
 assert.ok(validateCityEquipment(open.snapshot(),id=>id==='tao'));
 assert.equal(e.askIngredient({actor:'tao',item:'fruit-toit',minute:600,prepared:false}),false);
 assert.ok(e.askIngredient({actor:'tao',item:'fruit-toit',minute:600,prepared:true}));
 assert.equal(e.reviewIngredient({minute:600,scenarioOK:true,sourceOK:false}),false);
 assert.equal(e.reviewIngredient({minute:600,scenarioOK:false,sourceOK:true}),false);
 assert.ok(e.reviewIngredient({minute:600,scenarioOK:true,sourceOK:true}));
 assert.equal(e.receiveIngredient({id:'fruit-toit:600:1',grower:'player'}),false);
 assert.ok(e.receiveIngredient({id:'fruit-toit:602:1',grower:'player',receivedAt:602,receivedBy:'alba'}));
 assert.equal(e.ingredientView().phase,'received');
 assert.ok(validateCityEquipment(e.snapshot(),id=>id==='tao'));
 assert.equal(validateCityEquipment(e.snapshot(),id=>id==='miko'),false);
});

test('Alba can propose a real ingredient, but permission is not a delivery',()=>{
 const events=[];
 const e=createCityEquipment({onIngredient:row=>events.push(row)});
 const request={actor:'alba',item:'fruit-toit',minute:600,prepared:true};
 assert.equal(e.askIngredient({...request,actor:'nami'}),false);
 assert.equal(e.askIngredient({...request,prepared:false}),false);
 assert.equal(e.askIngredient(request),true);
 assert.equal(e.askIngredient({...request,actor:'tao'}),false);
 const saved=e.snapshot(); assert.equal(validateCityEquipment(saved,id=>id==='alba'),true);
 const r=createCityEquipment({saved,onIngredient:row=>events.push(row)});
 assert.equal(r.reviewIngredient({minute:601,scenarioOK:true,sourceOK:false}),false);
 assert.equal(r.reviewIngredient({minute:601,scenarioOK:false,sourceOK:true}),false);
 const delivery={id:'fruit-toit:602:1',grower:'player',receivedAt:602,receivedBy:'tao'};
 assert.equal(r.receiveIngredient(delivery),false);
 assert.equal(r.reviewIngredient({minute:601,scenarioOK:true,sourceOK:true}),true);
 assert.deepEqual(r.ingredientView(),{actor:'alba',ingredient:'fruit-toit',at:600,decided:601,lot:null,phase:'allowed'});
 assert.equal(r.receiveIngredient({...delivery,grower:'alba'}),false);
 assert.equal(r.receiveIngredient(delivery),true);
 assert.equal(r.receiveIngredient(delivery),false);
 assert.deepEqual(events.map(e=>[e.actor,e.phase]),[['alba','requested'],['alba','allowed'],['alba','received']]);
});
