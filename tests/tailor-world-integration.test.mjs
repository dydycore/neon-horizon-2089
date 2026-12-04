import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
import {createSurvival} from '../public/survival.js';
import {createTailorOrders,validateTailorOrders} from '../public/tailor-orders.js';
import {createCityPhone,validateCityPhone} from '../public/city-phone.js';
const T=60000;
const maker=()=>({id:'zara',name:'Zara',x:1,z:2,credits:44,route:[],plan:{kind:'work',place:'vetements',key:'shop'}});
const clerk=()=>({id:'cora',name:'Cora',x:2,z:2,credits:20,route:[],plan:{kind:'work',place:'vetements',key:'shop'}});
function city(saved){
 const actor=maker(),helper=clerk();
 const director=createCityDirector({residents:[actor,helper],saved,venueOpenAt:id=>id==='vetements'||id==='atelier',
   resolveVenue:id=>id==='vetements'?{name:'Vestiaire',ownerId:'zara',operatorId:'zara',employees:['cora']}:null});
 return {director,actor,helper};
}
function dress({director,actor,wallet,phone,saved}){
 return createTailorOrders({saved,buySupplies:o=>director.buyTailorSupplies(actor,o.materialCost,o.supplies.reduce((v,n)=>v+n.quantity,0),70),
  onReady:o=>phone.queueReady({npcId:o.npcId,orderId:o.id,minute:Math.floor(o.readyAt/T)}),
  settlePickup:o=>wallet.payFictionalOrder(o.price,()=>director.settleTailorSale(o.npcId,180,o.price,o.label))});
}
const exchange=(p,m=1)=>p.exchange({npcId:'zara',present:true,met:true,trust:61,minute:m});
function sewing(orders,start,end){
 for(let m=start;m<=end;m++)orders.tick({npcId:'zara',now:m*T,active:true,atAtelier:true});
}
test('Zara buys real store stock with Cora present, sews a timed garment, calls and sells it once',()=>{
 const {director,actor,helper}=city(),wallet=createSurvival({version:2,credits:90}),phone=createCityPhone();
 assert.equal(exchange(phone).ok,true);
 const orders=dress({director,actor,wallet,phone}),q=orders.quote({npcId:'zara',request:'veste violette de scène',now:10*T,requestedDueAt:150*T});
 assert.ok(q.ok);assert.ok(orders.accept(q.order.id,11*T).ok);
 const start=director.capacityStatus().materials,zara=actor.credits;
 helper.plan.kind='leisure';
 assert.equal(orders.tick({now:70*T,active:true,npcId:'zara',atShop:true}).ok,false);
 assert.equal(director.capacityStatus().materials,start);
 helper.plan.kind='work';
 assert.ok(orders.tick({now:76*T,active:true,npcId:'zara',atShop:true}).ok);
 assert.equal(actor.credits,zara-q.order.materialCost);
 assert.equal(director.capacityStatus().materials,start-q.order.supplies.reduce((v,n)=>v+n.quantity,0));
 actor.plan.place='atelier';
 sewing(orders,90,129);
 const o=orders.list()[0];assert.equal(o.status,'ready');assert.match(o.image,/^data:image\/svg\+xml/);
 phone.advance({minute:130,open:true,availability:()=> 'available'});
 assert.equal(phone.incoming().orderId,o.id);
 assert.ok(phone.answer({minute:131,open:true}).ok);
 const done=orders.pickup(o.id,160*T);assert.ok(done.ok);assert.equal(done.item.makerId,'zara');
 assert.equal(wallet.snapshot().credits,90-o.price);assert.equal(actor.credits,zara-o.materialCost+o.price);
 const retry=orders.pickup(o.id,161*T);
 assert.equal(retry.ok,true);assert.equal(retry.duplicate,true);assert.equal(retry.order.id,o.id);assert.equal(retry.item,undefined);
 assert.equal(wallet.snapshot().credits,90-o.price);assert.equal(actor.credits,zara-o.materialCost+o.price);
 assert.ok(validateTailorOrders(orders.snapshot(),()=>true));assert.ok(validateDirectorSave(director.snapshot(),()=>true));
 assert.deepEqual(director.journal().filter(r=>r.action.startsWith('tailor_')).map(r=>r.action),['tailor_sale','tailor_supplies']);
});
test('a stock delay persists the sketch and target after reload, and a later ready call is independent of the delay',()=>{
 const empty=city().director.snapshot();empty.stock.materials=0;
 const market=city(empty),wallet=createSurvival({version:2,credits:56});
 let phone=createCityPhone();exchange(phone);
 let orders=dress({...market,wallet,phone}),q=orders.quote({npcId:'zara',now:1*T,request:'manteau rouge',requestedDueAt:110*T});
 assert.ok(orders.accept(q.order.id,2*T).ok);
 assert.equal(orders.tick({npcId:'zara',now:60*T,active:true,atShop:true}).ok,false);
 assert.equal(wallet.snapshot().credits,56);
 assert.ok(phone.queueReady({npcId:'zara',orderId:q.order.id,minute:110,kind:'delay'}));
 phone=createCityPhone(JSON.parse(JSON.stringify(phone.snapshot())));
 orders=dress({...market,wallet,phone,saved:JSON.parse(JSON.stringify(orders.snapshot()))});
 assert.equal(orders.list()[0].dueAt,110*T);assert.equal(orders.list()[0].image,q.order.image);
 phone.advance({minute:111,open:true,availability:()=> 'busy'});assert.equal(phone.incoming(),null);
 phone.advance({minute:112,open:true,availability:()=> 'available'});assert.equal(phone.incoming().kind,'delay');
 assert.equal(phone.answer({minute:113,open:true}).call.kind,'delay');
 const modified=orders.reschedule(q.order.id,300*T,113*T);assert.equal(modified.order.dueAt,300*T);
 const newMarket=city(),restored=dress({...newMarket,wallet,phone,saved:orders.snapshot()});
 assert.ok(restored.tick({npcId:'zara',now:141*T,active:true,atShop:true}).ok);
 sewing(restored,160,197);assert.equal(restored.list()[0].status,'ready');
 phone.advance({minute:220,open:true});assert.equal(phone.incoming().kind,'ready');
 assert.ok(validateCityPhone(phone.snapshot()));
});
