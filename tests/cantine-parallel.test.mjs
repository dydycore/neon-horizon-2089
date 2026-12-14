import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitySupply,validateCitySupply,cantineDeliveryCargo,describeCantineFreight,cantineDutyAllowed} from '../public/city-supply.js';
import {createCityFoodChain,pickKitchenCourier,validateCityFoodChain} from '../public/city-food-chain.js';
import {createPlayerShopOrders} from '../public/player-shop-orders.js';
import {createVenueBudgets} from '../public/venue-budgets.js';
import {chooseAirTravel} from '../public/air-mobility.js';
import {createCityDirector} from '../public/city-director.js';

test('deux achats de denrées suivent deux porteurs, jamais le même et jamais le comptoir vacant',()=>{
 const people=['finn','miko','nami','alba','tao'].map(id=>({id,name:id,credits:0,walking:false,route:[],
  plan:{kind:'work',place:id==='finn'?'epicerie':'cantine'}}));
 const known=id=>people.some(n=>n.id===id);
 const budgets=createVenueBudgets({venues:()=>[{id:'epicerie',kind:'commerce',operatorId:'finn',staff:[]},
  {id:'cantine',kind:'commerce',operatorId:'alba',staff:[]}]});
 const town=createCityDirector({residents:people,resolveVenue:id=>({ownerId:id==='epicerie'?'finn':'alba'})});
 town.installVenueBudgets(budgets);
 const shop=createPlayerShopOrders({known,isClerkAtCounter:(v,id)=>v==='epicerie'&&id==='finn',
  payRegional:r=>town.payRegionalBananas('finn',r.minute,r.total)});
 const initial=budgets.get('cantine').balance;
 assert.ok(shop.requestKitchenStock('finn',550));
 for(let t=550;t<600;t++)shop.advance({minute:t,active:true,getClerks:()=>['finn']});
 const offer=shop.kitchenOffer();assert.ok(offer);assert.match(offer.id,/^banane-region:/);
 let fruit,supply,stock=0,reception=null,secondary=false,load=false,walking=false,dropFruit=false,dropStarches=false,paid=[],receipts=[];
 const supplyOptions={residents:people,capacityStatus:()=>({cantineFood:56+stock}),
  paySupply:(id,m,cost,note,v)=>{
   const ok=town.paySupply(id,m,cost,note,v);if(ok)paid.push(['cereals',cost]);return ok;
  },
  deliverSupply:(id,m,kind,n)=>{assert.equal(id,reception);stock+=n;receipts.push(['cereals',m,id]);return true;},
  cantineCourier:{
   at:(id,task,place)=>id==='miko'&&(task==='collect'?place==='gare'&&load:task==='deliver'&&dropStarches),
   moved:id=>id==='miko'&&walking,carryingOther:id=>fruit?.carrying(id)===true,
   receiver:(id,m,who)=>id===reception&&id!==who,
  }};
 const fruitOptions={known,harvests:()=>[],findClerk:()=>reception,
  operations:{
   pickCourier:(m,cook,source,assigned)=>pickKitchenCourier({assigned,relays:['nami'],eligible:id=>id==='miko'||secondary&&id==='nami',busy:id=>!!supply.duty(id)}),
   market:()=>shop.kitchenOffer(),
   takeMarket:(r,id,m)=>shop.takeKitchen(r.id,()=>{const ok=town.settleCantineIngredient({buyer:id,clerk:'finn',minute:m,price:r.price});if(ok)paid.push(['fruit',r.price]);return ok;},{clerk:'finn',minute:m}),
   at:(id,task,place)=>id==='nami'&&(task==='collect'?place==='epicerie':task==='deliver'&&dropFruit),
   moved:id=>id==='nami'&&walking,
  },onEvent:e=>{if(e.kind==='receive')receipts.push(['fruit',e.minute,e.receivedBy]);}};
 supply=createCitySupply(supplyOptions);fruit=createCityFoodChain(fruitOptions);
 const locate=n=>({type:'venue',venueId:n.plan.place,buildingId:'real:'+n.plan.place});
 const tick=m=>{supply.advance({minute:m,elapsed:1,locate});fruit.advance({minute:m});
  for(const id of ['miko','nami'])assert.ok(!(supply.duty(id)&&fruit.duty(id)),'aucune double affectation : '+id);
 };
 // The first supplier physically releases a paid crate only after its transit.
 // Do not make a grocery runner available before that first job is ready.
 for(let m=600;m<=612;m++)tick(m);
 load=true;tick(613);
 assert.equal(supply.cantineCargo('miko')?.id,'cantine-600');
 assert.equal(supply.transport().status,'carrying');
 assert.deepEqual(fruit.transport(),{id:offer.id,source:'epicerie',status:'waiting',carrier:null});
 assert.equal(cantineDeliveryCargo('nami',supply.cantineCargo('nami'),fruit.transport()),null);
 assert.deepEqual(paid,[['cereals',9]]);
 secondary=true;tick(614);
 assert.equal(fruit.duty('nami').task,'collect');assert.equal(fruit.transport().id,offer.id);
 tick(615);
 assert.equal(fruit.transport().carrier,'nami');assert.equal(fruit.transport().status,'carrying');
 const fruitLoad=cantineDeliveryCargo('nami',supply.cantineCargo('nami'),fruit.transport());
 assert.deepEqual(fruitLoad,{id:offer.id,source:'region',kind:'produce'});
 assert.equal(cantineDeliveryCargo('miko',supply.cantineCargo('miko'),fruit.transport()).kind,'staples');
 assert.equal(cantineDeliveryCargo('tao',supply.cantineCargo('tao'),fruit.transport()),null);
 assert.equal(chooseAirTravel({distance:68,credits:45,quote:6,commute:true,workDelivery:!!fruitLoad}).mode,'walk');
 const ordinary={kind:'work',place:'jardin'},duty=fruit.duty('nami');
 assert.equal(cantineDutyAllowed(ordinary,duty,{cargo:fruitLoad,venueOpen:false}),false);
 assert.equal(cantineDutyAllowed(ordinary,duty,{cargo:fruitLoad,venueOpen:true}),true);
 assert.match(describeCantineFreight(fruit.transport(),{kind:'produce',venueOpen:false,name:'Nami'}).detail,
  /Nami garde le lot de fruits jusqu’à la réouverture/);

 assert.deepEqual(paid,[['cereals',9],['fruit',offer.price]]);
 assert.equal(budgets.get('cantine').balance,initial-9-offer.price);
 assert.equal(stock,0);assert.equal(receipts.length,0);
 // A reload does not charge again or change custody.
 assert.ok(validateCitySupply(supply.snapshot(),known));assert.ok(validateCityFoodChain(fruit.snapshot(),known));
 supply=createCitySupply({...supplyOptions,saved:supply.snapshot()});
 fruit=createCityFoodChain({...fruitOptions,saved:fruit.snapshot()});
 tick(616);walking=true;dropStarches=true;dropFruit=true;tick(617);
 assert.equal(stock,0);assert.equal(receipts.length,0);
 reception='alba';dropFruit=false;tick(618);
 assert.equal(stock,16);assert.deepEqual(receipts,[['cereals',618,'alba']]);
 dropFruit=true;tick(619);
 assert.deepEqual(receipts,[['cereals',618,'alba'],['fruit',619,'alba']]);
 assert.equal(fruit.status()[0].id,offer.id);
 assert.equal(cantineDeliveryCargo('nami',supply.cantineCargo('nami'),fruit.transport()),null);
 tick(619);assert.equal(receipts.length,2);assert.equal(paid.length,2);
});
