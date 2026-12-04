import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityFoodChain,validateCityFoodChain} from '../public/city-food-chain.js';
import {createCityDirector} from '../public/city-director.js';
const known=id=>['iris','tao','nova','elio'].includes(id);
const fruits=[0,1,2].map(n=>({id:'banane:10:'+n,recipe:'banane',actor:'iris',created:80}));
function setup(){
 let stock=structuredClone(fruits), grower=false, clerk=null, timeline=[];
 const make=saved=>createCityFoodChain({known,saved,harvests:()=>stock,
  withdraw:n=>n===1&&stock.splice(0,1).length===1,canDispatch:id=>grower&&id==='iris',
  findClerk:()=>clerk,onEvent:r=>timeline.push(r.kind)});
 return {make,remaining:()=>stock.length,location:(g,c)=>{grower=g;clerk=c;},timeline};
}
test('real fruit changes custody once, and a staffed delivery and kitchen are required after travel',()=>{
 const f=setup(), chain=f.make();
 assert.equal(chain.advance({minute:100}),false);
 assert.equal(f.remaining(),3);
 f.location(true,null);
 assert.equal(chain.advance({minute:101,paused:true}),false);
 assert.equal(chain.advance({minute:101}),true);
 assert.equal(f.remaining(),2);
 assert.equal(chain.advance({minute:101}),false);
 f.location(false,null);
 for(let m=102;m<=150;m++)assert.equal(chain.advance({minute:m}),false);
 assert.equal(chain.status()[0].receivedAt,null);
 f.location(false,'tao');
 chain.advance({minute:151});
 assert.equal(chain.status()[0].receivedBy,'tao');
 for(let m=152;m<=158;m++)chain.advance({minute:m});
 const receipt={place:'cantine',minute:158,clerkId:'tao',buyerId:'nova'};
 assert.equal(chain.paidMeal(receipt),null);
 chain.advance({minute:159});
 assert.equal(chain.paidMeal({...receipt,place:'cafe',minute:159}),null);
 assert.equal(chain.paidMeal({...receipt,minute:159})?.id,'banane:10:0');
 assert.equal(chain.paidMeal({...receipt,minute:159}),null);
 assert.equal(chain.paidMeal({...receipt,minute:163,buyerId:'elio'}),null);
 assert.deepEqual(f.timeline,['dispatch','receive','prepare','serve']);
 const save=chain.snapshot();
 assert.equal(validateCityFoodChain(save,known),true);
 assert.equal(validateCityFoodChain({...save,lots:[save.lots[0],save.lots[0]]},known),false);
 assert.equal(validateCityFoodChain({...save,lots:[{...save.lots[0],servedAt:150}]},known),false);
 const reload=f.make(save);
 assert.equal(reload.paidMeal({...receipt,minute:163}),null);
 assert.equal(reload.status()[0].buyerId,'nova');
});
test('only an authoritative paid Cantine meal consumes a portion; regular meals survive exhaustion',()=>{
 const f=setup(),chain=f.make();
 f.location(true,'tao');chain.advance({minute:101});f.location(false,'tao');for(let m=102;m<=140;m++)chain.advance({minute:m});
 const n=(id,kind,x,credits=12)=>({id,name:id,x,z:0,credits,energy:70,hunger:80,route:[],plan:{kind,place:'cantine',key:id+':service'}});
 const buyer=n('nova','meal',0), cook=n('tao','work',1), other=n('elio','meal',2,0);
 const d=createCityDirector({residents:[buyer,cook,other],spokenMealCheckout:true,
  resolveVenue:()=>({operatorId:cook.id,ownerId:cook.id}),venueOpenAt:()=>true,onPaidMeal:chain.paidMeal});
 assert.equal(d.consumeMeal(other,150),false);
 assert.equal(chain.status()[0].servedAt,null);
 assert.equal(d.consumeMeal(buyer,151),false);
 assert.equal(d.consumeMeal(buyer,152),true);
 assert.equal(chain.status()[0].servedAt,152);
 const first=d.journal().find(e=>e.action==='meal');
 assert.equal(first.receipt.clerkId,'tao');
 assert.match(first.note,/banane du Jardin/);
 assert.equal(buyer.credits,9);
 assert.equal(d.consumeMeal(buyer,153),true);
 assert.equal(buyer.credits,9);
 other.credits=12;
 d.consumeMeal(other,153);
 assert.equal(d.consumeMeal(other,154),true);
 assert.doesNotMatch(d.journal().find(e=>e.action==='meal').note,/banane du Jardin/);
 assert.equal(other.credits,9);
});

test('Jardin → Cantine: only played time advances delivery; the single prepared lot is reserved by its id',()=>{
 const f=setup();
 f.location(true,null);
 let chain=f.make();
 chain.advance({minute:100});f.location(false,'tao');
 for(let m=101;m<=110;m++)chain.advance({minute:m});
 assert.equal(chain.status()[0].receivedAt,null);
 chain.advance({minute:800,paused:true});
 chain=f.make(JSON.parse(JSON.stringify(chain.snapshot())));
 chain.advance({minute:801});
 assert.equal(chain.status()[0].receivedAt,null,'offline time cannot finish a shipment');
 for(let m=802;m<=815;m++)chain.advance({minute:m});
 assert.equal(chain.menu(815).ready,0);
 assert.equal(chain.status()[0].receivedAt,null);
 chain.advance({minute:816});
 assert.equal(chain.status()[0].receivedAt,816);
 assert.equal(chain.menu(816).ready,0);
 for(let m=817;m<=824;m++)chain.advance({minute:m});
 const menu=chain.menu(824);assert.equal(menu.ready,1);assert.equal(menu.id,'banane:10:0');
 let payments=0;
 assert.equal(chain.purchase({id:menu.id,minute:824,clerkId:'tao',settle:()=>false}),null);
 assert.equal(chain.menu(824).ready,1);
 assert.equal(chain.purchase({id:menu.id,minute:824,clerkId:'nova',settle:()=>{payments++;return true;}}),null);
 assert.equal(chain.purchase({id:menu.id,minute:824,clerkId:'tao',settle:()=>{payments++;return true;}}).id,menu.id);
 assert.equal(chain.purchase({id:menu.id,minute:825,clerkId:'tao',settle:()=>{payments++;return true;}}),null);
 assert.equal(payments,1);
 chain=f.make(JSON.parse(JSON.stringify(chain.snapshot())));
 assert.equal(chain.menu(825).ready,0);
 assert.equal(chain.status()[0].buyerId,'player');
});

test('a Jardin bowl is a distinct consumable but never an unconditional counter product',async()=>{
 const {SURVIVAL_PRODUCTS,getShopProducts,createSurvival,createSurvivalState}=await import('../public/survival.js');
 const product=SURVIVAL_PRODUCTS.find(r=>r.id==='repas_jardin');
 assert.ok(product);
 assert.ok(getShopProducts('cantine').some(r=>r.id==='repas'));
 assert.equal(getShopProducts('cantine').includes(product),false);
 const wallet=createSurvival({...createSurvivalState(),credits:12});
 assert.equal(wallet.buyRetailItem(product.id,1,product.price,()=>true),true);
 assert.equal(wallet.inventoryCount(product.id),1);
 assert.equal(wallet.act({type:'consume',itemId:product.id}).ok,true);
 assert.equal(wallet.inventoryCount(product.id),0);
});

test('an older pending lot is kept on import and never becomes a ready meal by jumping the clock',()=>{
 const f=setup();f.location(true,null);
 const first=f.make();first.advance({minute:100});
 const v1=first.snapshot();v1.version=1;v1.lots.forEach(x=>delete x.left);
 assert.equal(validateCityFoodChain(v1,known),true);
 const restore=f.make(v1);f.location(false,'tao');
 restore.advance({minute:900});
 assert.equal(restore.status()[0].id,'banane:10:0');
 assert.equal(restore.status()[0].left,25);
 assert.equal(restore.menu(900).ready,0);
 assert.equal(validateCityFoodChain(restore.snapshot(),known),true);
});

test('assigned workers must collect, move, hand off and cook; an exhausted pantry changes the job',()=>{
 let pickup=false,walk=false,delivery=false,atKitchen=false,base=0,garden=structuredClone(fruits.slice(0,1));
 const options={known,harvests:()=>garden,withdraw:()=>garden.shift()!==undefined,findClerk:()=> 'tao',
  operations:{pickCourier:()=> 'iris',pickCook:()=> 'tao',
   at:(id,task)=>id==='iris'&&task==='collect'&&pickup||id==='iris'&&task==='deliver'&&delivery||id==='tao'&&task==='cook'&&atKitchen,
   moved:()=>walk,hasStaple:()=>base>0,takeStaple:()=>base>0&&(base--,true)}};
 let c=createCityFoodChain(options);
 c.advance({minute:101});
 assert.equal(garden.length,1,'assigning a journey is not collecting food');
 assert.equal(c.duty('iris').task,'collect');pickup=true;
 c.advance({minute:102});assert.equal(garden.length,0);assert.equal(c.duty('iris').task,'deliver');
 pickup=false;delivery=true;c.advance({minute:103});
 assert.equal(c.status()[0].receivedAt,null,'arrival without actual travel cannot deliver');
 delivery=false;walk=true;c.advance({minute:104});
 const saved=c.snapshot();assert.ok(validateCityFoodChain(saved,known));
 c=createCityFoodChain({...options,saved});delivery=true;c.advance({minute:104});c.advance({minute:105});
 assert.equal(c.status()[0].receivedBy,'tao');
 assert.equal(c.duty('tao').task,'stock');
 for(let m=106;m<=125;m++)c.advance({minute:m});
 assert.equal(c.menu(125).ready,0);
 base=1;c.advance({minute:126});assert.equal(c.duty('tao').task,'cook');
 c.advance({minute:127});assert.equal(c.menu(127).ready,0);
 atKitchen=true;
 for(let m=128;m<=135;m++)c.advance({minute:m});
 assert.equal(c.menu(135).ready,1);
 assert.equal(c.status()[0].carrier,'iris');assert.equal(c.status()[0].preparedBy,'tao');assert.equal(base,0);
});

test('the staff-only Cantine never charges or feeds an NPC without a prepared portion',()=>{
 const n=(id,kind)=>({id,name:id,x:0,z:0,credits:30,energy:70,hunger:80,route:[],plan:{kind,place:'cantine',key:id+':meal'}});
 const buyer=n('nova','meal'),clerk=n('tao','work');
 let portions=0,served=0;
 const d=createCityDirector({residents:[buyer,clerk],preparedCantine:()=>portions,spokenMealCheckout:true,
  resolveVenue:()=>({operatorId:'tao',ownerId:'tao'}),venueOpenAt:()=>true,
  onPaidMeal:()=>{portions--;served++;return {id:'banane:10:0'};}});
 const food=d.overview().food;
 assert.equal(d.consumeMeal(buyer,150),false);
 assert.equal(buyer.credits,30);assert.equal(served,0);
 portions=1;clerk.plan.foodDuty='cook';
 assert.equal(d.consumeMeal(buyer,151),false);assert.equal(buyer.credits,30);
 delete clerk.plan.foodDuty;
 d.consumeMeal(buyer,152);
 assert.equal(d.consumeMeal(buyer,153),true);assert.equal(served,1);
 assert.equal(buyer.credits,24);assert.equal(d.overview().food,food,'cooking already consumed the ingredient');
});

test('each food job has a distinct reachable station in the right authored room',async()=>{
 const {createInteriorRoom,layoutInteriorResidents}=await import('../interiors.mjs');
 const n=(place,foodDuty)=>({id:'iris',profile:{index:1},plan:{place,kind:'work',foodDuty}});
 const station=(place,role)=>{
  const resident=n(place,role);
  const room=createInteriorRoom({id:'test',address:{label:'Test'},name:'Test',w:16,d:16,venueIds:[place]},{type:'venue',venueId:place,floor:0},[resident],{foodStations:true});
  const actor=layoutInteriorResidents([resident],room)[0];
  const actual=room.activityStations.find(s=>s.id===actor?.activityStationId);
  assert.ok(actual?.kinds.includes('food-'+role),place+': '+role);
  assert.ok(actual.approach.length>0,place+': '+role+' has a real approach');
  return actual.id;
 };
 station('jardin','collect');station('epicerie','collect');
 assert.equal(new Set(['deliver','cook','stock','wash'].map(role=>station('cantine',role))).size,4);
});

test('the actual city route carries a finite lot between Garden and Cantine thresholds',async()=>{
 const {createLifeSimulation}=await import('../simulation.mjs');
 const {characters}=await import('../characters.mjs');
 const {createCityInventions}=await import('../public/city-inventions.js');
 const {buildInteriorCatalog,residentInterior}=await import('../interiors.mjs');
 const {PLACES}=await import('../simulation.mjs');
 const start=3500;
 const sim=createLifeSimulation(characters.filter(n=>['iris','tao'].includes(n.id)),null,1000,{startMinute:start,minutesPerSecond:1,openAvenue:true,offlineCatchUp:false});
 const buildings=[];
 for(const x of [-18,18])for(let z=22;z>=-104;z-=18)buildings.push({x,z,w:15,d:13,h:32});
 const layout=buildInteriorCatalog(buildings,sim.residents,PLACES);
 assert.notEqual(layout.venueBuilding.jardin,layout.venueBuilding.cantine);
 const garden=createCityInventions({residents:sim.residents,saved:{version:1,projects:[{actor:'iris',recipe:'banane',minute:600,finishedAt:3480}],dreams:[]}});
 let distinctStreetSteps=0,paidIngredients=0,lastPos='';
 const evidence=[];
 const chain=createCityFoodChain({known,harvests:()=>garden.objectsAt('jardin'),withdraw:n=>garden.takeProduce('banane',n),findClerk:()=> 'tao',
  onEvent:e=>evidence.push([e.kind,e.id,e.carrier,e.preparedBy]),
  operations:{pickCourier:()=> 'iris',pickCook:()=> 'tao',hasStaple:()=>true,takeStaple:()=>{paidIngredients++;return true;},
   at:(id,task,source)=>{const n=sim.get(id);return n.plan.foodDuty===task&&!n.walking&&!n.route.length&&residentInterior(n,layout)?.venueId===(source||'cantine');},
   moved:id=>{const n=sim.get(id),pos=n.x.toFixed(2)+':'+n.z.toFixed(2);
    if(n.walking&&n.route.length&&pos!==lastPos){distinctStreetSteps++;lastPos=pos;}
    return distinctStreetSteps>=2;}}});
 sim.installResidentDirections((n,b)=>{const d=chain.duty(n.id);return d&&{...b,foodDuty:d.task,place:d.place,kind:'work',outdoor:false,serviceInterior:true,key:'testfood:'+d.task+':'+d.id};});
 const id=garden.objectsAt('jardin')[0].id;
 for(let i=0;i<500&&paidIngredients<1;i++){chain.advance({minute:sim.minute});sim.advance(1);}
 assert.deepEqual(evidence.slice(0,3).map(x=>x.slice(0,2)),[['dispatch',id],['receive',id],['prepare',id]]);
 assert.equal(evidence[2][3],'tao');assert.ok(distinctStreetSteps>=2);
 assert.equal(chain.menu(Math.floor(sim.minute)).ready,1);
 assert.equal(garden.objectsAt('jardin').some(x=>x.id===id),false);
 console.log(JSON.stringify({lot:id,steps:distinctStreetSteps,events:evidence.slice(0,3),minute:Math.floor(sim.minute)}));
});

test('regional fruit is paid twice by the correct parties at different handoffs, never created by a kitchen order',async()=>{
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const cast=['iris','tao','finn'].map(id=>({id,credits:35,name:id}));
 const town=createCityDirector({residents:cast,resolveVenue:p=>p==='epicerie'?{ownerId:'finn'}:null});
 const stock=createPlayerShopOrders({payRegional:r=>town.payRegionalBananas('finn',r.minute,r.total),isClerkAtCounter:()=>true});
 const read=()=>stock.catalogue('epicerie','banane')[0].stock;
 stock.request({venue:'epicerie',item:'banane',clerk:'finn',minute:10});
 for(let m=10;m<=34;m++)stock.advance({minute:m,active:true,getClerks:()=>['finn']});
 assert.equal(read(),0);assert.equal(stock.kitchenOffer(),null);assert.equal(stock.circuit().moving,5);
 for(const m of [35,36])stock.advance({minute:m,active:true,getClerks:()=>['finn']});
 assert.equal(read(),5);assert.equal(stock.circuit().delivered,5);
 const offer=stock.kitchenOffer();assert.match(offer.id,/^banane-region:/);
 let at='collect',moved=false;
 const chain=createCityFoodChain({known:id=>cast.some(n=>n.id===id),harvests:()=>[],findClerk:()=> 'tao',
  operations:{market:stock.kitchenOffer,takeMarket:(o,buyer,minute)=>stock.takeKitchen(o.id,()=>town.settleCantineIngredient({buyer,clerk:'finn',minute,price:o.price}),{clerk:'finn',minute}),
   pickCook:()=> 'tao',pickCourier:()=> 'iris',at:(_,task)=>at===task,moved:()=>moved,hasStaple:()=>true,takeStaple:town.takeCantineStaple}});
 chain.advance({minute:50});chain.advance({minute:51});
 assert.equal(read(),4);assert.equal(chain.status()[0].id,offer.id);assert.equal(cast[0].credits,32);
 assert.equal(town.journal().filter(x=>x.action==='regional_order').length,1);
 assert.equal(town.journal().filter(x=>x.action==='producer_purchase').length,1);
 assert.equal(cast[2].credits,30); // fournisseur –8, achat Cantine +3
 moved=true;at='deliver';chain.advance({minute:52});
 at='cook';for(let m=53;m<=61;m++)chain.advance({minute:m});
 assert.equal(chain.menu(61).source,'region');assert.equal(chain.menu(61).id,offer.id);
});

test('an unavailable collector is replaced before pickup but the real carrier keeps a picked lot',()=>{
 let stock=fruits.slice(0,1),candidate='iris',station=false,handOff=false,walking=false;
 const options={known,harvests:()=>stock,withdraw:()=>!!stock.shift(),findClerk:()=> 'tao',
  operations:{pickCourier:()=>candidate,pickCook:()=> 'tao',hasStaple:()=>true,takeStaple:()=>true,
   at:(id,task)=>task==='collect'?id==='elio'&&station:task==='deliver'&&id==='elio'&&handOff,
   moved:id=>id==='elio'&&walking}};
 const chain=createCityFoodChain(options);
 chain.advance({minute:400});assert.equal(chain.duty('iris')?.task,'collect');
 candidate='elio';station=true;chain.advance({minute:401});
 assert.equal(chain.duty('iris'),null,'the obsolete collecting duty must clear');
 assert.equal(chain.duty('elio')?.task,'collect');
 assert.equal(stock.length,1,'the replacement must start at a fresh assignment');
 chain.advance({minute:402});
 assert.equal(chain.duty('elio')?.task,'deliver');
 assert.equal(chain.status()[0].carrier,'elio');
 candidate='iris';walking=true;chain.advance({minute:403});
 assert.equal(chain.duty('iris'),null);
 handOff=true;chain.advance({minute:404});
 assert.equal(chain.status()[0].receivedBy,'tao');
 assert.equal(chain.status()[0].id,fruits[0].id);
});

test('the counter distinguishes unavailable ingredients, no courier and a delivery waiting for handoff',()=>{
 const stock=fruits.slice(0,1);let available=false,clerk=null,atStation=false;
 const c=createCityFoodChain({known,harvests:()=>available?stock:[],withdraw:()=>!!stock.shift(),findClerk:()=>clerk,
  operations:{pickCourier:()=>atStation?'iris':null,pickCook:()=> 'tao',hasStaple:()=>true,takeStaple:()=>true,
   at:()=>atStation,moved:()=>atStation}});
 c.advance({minute:200});
 assert.equal(c.menu(200).shortage,'produce');
 assert.equal(c.duty('tao')?.task,'wash');
 assert.equal(c.menu(200).ready,0);
 available=true;c.advance({minute:201});
 assert.equal(c.menu(201).shortage,'courier');
 atStation=true;c.advance({minute:202});c.advance({minute:203});
 assert.equal(c.menu(203).shortage,null);
 c.advance({minute:204});
 assert.equal(c.menu(204).shortage,'intake');
 assert.equal(c.menu(204).ready,0);
 assert.equal(c.status()[0].receivedAt,null);
 clerk='tao';c.advance({minute:205});
 assert.equal(c.menu(205).shortage,null);
 assert.equal(c.menu(205).preparing,true);
});

test('regional fallback pays by venue account and waits for an actual receiving clerk',async()=>{
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const people=['finn','iris','alba'].map(id=>({id,name:id,credits:0}));
 const venues=[{id:'epicerie',kind:'commerce',operatorId:'finn',staff:[]},
  {id:'cantine',kind:'commerce',operatorId:'alba',staff:[]}];
 const budgets=createVenueBudgets({venues:()=>venues});
 const shop0=budgets.get('epicerie').balance,kitchen0=budgets.get('cantine').balance;
 const town=createCityDirector({residents:people,resolveVenue:p=>({ownerId:p==='epicerie'?'finn':'alba'})});
 town.installVenueBudgets(budgets);
 let clerk=true,orders=0;
 const shop=createPlayerShopOrders({known:id=>people.some(n=>n.id===id),
  payRegional:r=>town.payRegionalBananas('finn',r.minute,r.total),
  isClerkAtCounter:(venue,id)=>clerk&&venue==='epicerie'&&id==='finn',
  onEvent:e=>{if(e.type==='ordered')orders++;}});
 assert.equal(shop.requestKitchenStock('finn',9),false);
 assert.equal(shop.requestKitchenStock('finn',10),true,'a zero-credit employee can request stock');
 assert.equal(shop.requestKitchenStock('finn',10),true);
 assert.equal(shop.orders('epicerie').length,1);
 const tick=(a,b)=>{for(let m=a;m<=b;m++)shop.advance({minute:m,active:true,getClerks:()=>clerk?['finn']:[]});};
 tick(10,11);
 assert.equal(orders,1);assert.equal(budgets.get('epicerie').balance,shop0-8);
 assert.equal(shop.circuit().moving,5);
 clerk=false;tick(12,49);
 assert.equal(shop.kitchenOffer(),null);assert.equal(shop.circuit().moving,5);
 clerk=true;tick(50,50);
 const offer=shop.kitchenOffer();assert.match(offer.id,/^banane-region:/);
 assert.equal(shop.circuit().delivered,5);assert.equal(shop.circuit().moving,0);
 const bought=shop.takeKitchen(offer.id,()=>town.settleCantineIngredient({buyer:'iris',clerk:'finn',minute:51,price:offer.price}),{clerk:'finn',minute:51});
 assert.equal(bought.id,offer.id);assert.equal(shop.takeKitchen(offer.id,()=>true),null);
 assert.equal(budgets.get('epicerie').balance,shop0-8+offer.price);
 assert.equal(budgets.get('cantine').balance,kitchen0-offer.price);
 assert.deepEqual(people.map(n=>n.credits),[0,0,0]);
});

test('a finite roof harvest reaches the staffed Cantine and becomes a paid meal only after real kitchen work',async()=>{
 const {createRoofGarden,GARDEN_PLANT_MINUTES}=await import('../public/roof-garden.js');
 const {createSurvival}=await import('../public/survival.js');
 const bag=createSurvival({version:2,credits:16,inventory:{fruits:1}}),garden=createRoofGarden();
 for(const act of ['terre','engrais','eau','plant'])assert.ok(garden.apply(act,{near:true,minute:600}));
 for(let i=1;i<=GARDEN_PLANT_MINUTES;i++)garden.advance(600+i,true);
 assert.ok(garden.apply('harvest',{near:true,minute:612,receive:n=>bag.moveBagItem('fruit_toit',n)}));
 assert.equal(bag.inventoryCount('fruit_toit'),2);
 let canCook=false,clerk=null,base=1;
 const make=saved=>createCityFoodChain({known,saved,findClerk:id=>!id||id===clerk?clerk:null,
  operations:{pickCook:()=> 'tao',hasStaple:()=>base>0,takeStaple:()=>{if(!base)return false;base--;return true;},at:(id,task)=>canCook&&id==='tao'&&task==='cook'}});
 let chain=make();
 let withdrawals=0;
 const offer=atCounter=>chain.receiveRoofFruit({minute:630,clerkId:'iris',atCounter,take:()=>{withdrawals++;return bag.moveBagItem('fruit_toit',-1);}});
 assert.equal(offer(true),null);
 clerk='iris';assert.equal(offer(false),null);assert.equal(withdrawals,0);
 const first=offer(true);assert.equal(first.grower,'player');assert.equal(first.id,'fruit-toit:630:1');
 assert.equal(first.receivedBy,'iris');assert.equal(first.preparedAt,null);
 assert.equal(bag.inventoryCount('fruit_toit'),1);assert.ok(offer(true));
 assert.equal(offer(true),null);assert.equal(bag.inventoryCount('fruits'),1);assert.equal(bag.inventoryCount('fruit_toit'),0);
 assert.equal(chain.menu(630).ready,0);assert.equal(chain.purchase({id:first.id,minute:630,clerkId:'iris',settle:()=>true}),null);
 const snap=chain.snapshot();assert.ok(validateCityFoodChain(snap,known));
 for(const bad of [{grower:'iris'},{receivedAt:null},{carrier:'tao'}]){
  const corrupt=structuredClone(snap);Object.assign(corrupt.lots[0],bad);assert.equal(validateCityFoodChain(corrupt,known),false);
 }
 chain=make(snap);assert.deepEqual(chain.snapshot(),snap);
 for(let m=631;m<=650;m++)chain.advance({minute:m});
 assert.equal(chain.menu(650).ready,0);assert.equal(base,1);
 canCook=true;
 for(let m=651;m<=659;m++)chain.advance({minute:m});
 assert.equal(base,0);assert.equal(chain.menu(659).source,'toit');
 assert.equal(chain.menu(659).ready,1);assert.equal(chain.menu(659).preparing,true);
 assert.ok(chain.purchase({id:first.id,minute:659,clerkId:'iris',settle:()=>bag.buyRetailItem('repas_jardin',1,6,()=>true)}));
 assert.equal(chain.purchase({id:first.id,minute:659,clerkId:'iris',settle:()=>true}),null);
 assert.equal(bag.inventoryCount('repas_jardin'),1);assert.equal(bag.view.credits,10);
 assert.equal(chain.menu(659).ready,0);assert.ok(validateCityFoodChain(chain.snapshot(),known));
});

test('a full Cantine intake does not take a fourth roof fruit or accept absent staff',()=>{
 let received=0;
 const chain=createCityFoodChain({known,findClerk:id=>id==='tao'?'tao':null,operations:{}});
 const accept=(clerkId='tao',atCounter=true)=>chain.receiveRoofFruit({minute:720,clerkId,atCounter,take:()=>{received++;return true;}});
 assert.equal(accept('iris'),null);assert.equal(accept('tao',false),null);
 for(let i=1;i<=3;i++)assert.equal(accept().id,'fruit-toit:720:'+i);
 assert.equal(accept(),null);assert.equal(received,3);assert.equal(chain.menu(720).ready,0);
});

test('Cantine kitchen waits for potable water and debits only one water unit on successful preparation',async()=>{
 const {createCityWater}=await import('../public/city-water.js');
 const tap=createCityWater({version:1,raw:1,potable:0,drinks:[]});
 let base=1,settleAllowed=false;
 const make=(saved)=>createCityFoodChain({known,saved,findClerk:()=> 'iris',
  operations:{pickCook:()=> 'tao',hasStaple:()=>base>0,hasWater:()=>tap.view().potable>0,
   withWater:commit=>tap.draw('cantine',commit),takeStaple:()=>{if(!settleAllowed||base===0)return false;base--;return true;},
   at:(id,task)=>id==='tao'&&task==='cook'}});
 let c=make();
 const fruit=c.receiveRoofFruit({minute:600,clerkId:'iris',atCounter:true,take:()=>true});
 assert.ok(fruit);
 for(let m=601;m<=614;m++)c.advance({minute:m});
 assert.equal(c.menu(614).shortage,'water');assert.equal(c.menu(614).ready,0);
 assert.equal(c.status()[0].left,8);assert.equal(base,1);
 c=make(c.snapshot());
 tap.advance(614,true);tap.advance(615,true);
 for(let m=615;m<=624;m++)c.advance({minute:m});
 assert.equal(c.menu(624).ready,0);assert.equal(tap.view().potable,1);
 assert.equal(base,1);settleAllowed=true;
 assert.equal(c.advance({minute:625}),true);
 assert.equal(c.menu(625).id,fruit.id);
 assert.equal(c.status()[0].preparedBy,'tao');assert.equal(tap.view().potable,0);assert.equal(base,0);
 assert.equal(c.advance({minute:626}),false);assert.equal(c.menu(626).ready,1);
 assert.equal(tap.view().potable,0);
});

test('a trained Cantine cook can invent a small variation from a real lot without replacing the starter bowl',async()=>{
 const {suggestCantineTechnique}=await import('../public/city-food-chain.js');
 const {createCityWater}=await import('../public/city-water.js');
 assert.equal(suggestCantineTechnique({source:'jardin',skill:0}),null);
 assert.equal(suggestCantineTechnique({source:'jardin',skill:2}),'saisi');
 assert.equal(suggestCantineTechnique({source:'toit',skill:2}),'mijote');
 assert.equal(suggestCantineTechnique({source:'inconnu',skill:2}),null);
 const water=createCityWater({version:1,potable:2,raw:0,drinks:[]});
 let base=2,atStove=true,proposals=0;
 const ctx={known,findClerk:()=> 'iris',operations:{pickCook:()=> 'tao',at:(id,task)=>atStove&&id==='tao'&&task==='cook',
  hasStaple:()=>base>0,takeStaple:()=>{if(base<1)return false;base--;return true;},
  hasWater:()=>water.view().potable>0,withWater:done=>water.draw('cantine',done),
  proposeRecipe:({source,actor})=>{assert.equal(actor,'tao');proposals++;return suggestCantineTechnique({source,skill:2});}}};
 let c=createCityFoodChain(ctx);
 const first=c.receiveRoofFruit({minute:600,clerkId:'iris',atCounter:true,take:()=>true});
 const second=c.receiveRoofFruit({minute:600,clerkId:'iris',atCounter:true,take:()=>true});
 for(let m=601;m<=608;m++)c.advance({minute:m});
 assert.equal(c.menu(608).ready,0);assert.equal(proposals,0);
 c.advance({minute:609});
 assert.equal(c.menu(609).id,first.id);assert.equal(c.menu(609).recipe,undefined);
 assert.equal(water.view().potable,1);assert.equal(base,1);
 for(let m=610;m<=616;m++)c.advance({minute:m});
 assert.equal(proposals,1);assert.equal(c.menu(616).ready,1);
 let snap=c.snapshot();assert.deepEqual(snap.lots[1].idea,{technique:'mijote',by:'tao'});
 assert.ok(validateCityFoodChain(snap,known));
 snap.lots[1].idea.technique='saisi';assert.equal(validateCityFoodChain(snap,known),false);
 assert.equal(c.snapshot().lots[1].idea.technique,'mijote');
 c=createCityFoodChain({...ctx,saved:c.snapshot()});
 atStove=false;
 for(let m=617;m<=620;m++)c.advance({minute:m});
 assert.equal(c.menu(620).ready,1);assert.equal(water.view().potable,1);assert.equal(base,1);
 atStove=true;
 for(let m=621;m<=627&&c.menu(m).ready<2;m++)c.advance({minute:m});
 assert.equal(c.menu(627).ready,2);
 assert.equal(c.menu(627).id,first.id);assert.equal(c.menu(627).recipe,undefined);
 assert.ok(c.purchase({id:first.id,minute:627,clerkId:'iris',settle:()=>true}));
 assert.equal(c.menu(627).id,second.id);
 assert.deepEqual(c.menu(627).recipe,{name:'Bol de céréales et fruit mijoté',by:'tao'});
 assert.equal(c.status()[1].preparedBy,'tao');assert.equal(proposals,1);
 assert.equal(water.view().potable,0);assert.equal(base,0);
 assert.equal(c.purchase({id:second.id,minute:627,clerkId:'iris',settle:()=>false}),null);
 assert.ok(c.purchase({id:second.id,minute:627,clerkId:'iris',settle:()=>true}));
 assert.equal(c.purchase({id:second.id,minute:627,clerkId:'iris',settle:()=>true}),null);
 assert.ok(validateCityFoodChain(c.snapshot(),known));
});

test('une baie azur récoltée remplace la banane absente, du bac au bol réellement vendu',async()=>{
 const {createRoofGarden,ROOF_BERRY_SEED,ROOF_BERRY_FRUIT,GARDEN_BERRY_MINUTES}=await import('../public/roof-garden.js');
 const {createSurvival}=await import('../public/survival.js');
 const {createCityWater}=await import('../public/city-water.js');
 const {cantineMealId,BERRY_MEAL_ID}=await import('../public/city-food-chain.js');
 const bag=createSurvival({version:2,credits:16,inventory:{[ROOF_BERRY_SEED]:1}});
 const garden=createRoofGarden();
 for(const action of ['terre','engrais','eau'])assert.ok(garden.apply(action,{near:true,minute:600}));
 assert.ok(garden.apply('plant-berries',{near:true,minute:600,sowSeed:()=>bag.moveBagItem(ROOF_BERRY_SEED,-1)}));
 assert.equal(bag.inventoryCount(ROOF_BERRY_SEED),0);
 for(let m=601;m<=600+GARDEN_BERRY_MINUTES;m++)garden.advance(m,true);
 assert.ok(garden.apply('harvest',{near:true,minute:618,receive:(n,id)=>id===ROOF_BERRY_FRUIT&&bag.moveBagItem(id,n)}));
 assert.equal(bag.inventoryCount(ROOF_BERRY_FRUIT),2);
 let water=createCityWater({version:1,potable:0,raw:0,drinks:[]}),base=1,near=true,atStove=true,payments=0;
 const start=saved=>createCityFoodChain({saved,known,harvests:()=>[],findClerk:()=> 'iris',operations:{
  pickCook:()=> 'tao',at:(id,task)=>atStove&&id==='tao'&&task==='cook',hasStaple:()=>base>0,takeStaple:()=>base>0&&!!base--,
  hasWater:()=>water.view().potable>0,withWater:commit=>water.draw('cantine',commit)}});
 let chain=start();
 const offer=ingredient=>chain.receiveRoofFruit({ingredient,minute:630,clerkId:'iris',atCounter:near,take:()=>bag.moveBagItem(ROOF_BERRY_FRUIT,-1)});
 assert.equal(offer('fruits'),null);
 near=false;assert.equal(offer(ROOF_BERRY_FRUIT),null);assert.equal(bag.inventoryCount(ROOF_BERRY_FRUIT),2);
 near=true;const lot=offer(ROOF_BERRY_FRUIT);
 assert.equal(lot.id,'baie-toit:630:1');
 assert.equal(bag.inventoryCount(ROOF_BERRY_FRUIT),1);
 assert.equal(cantineMealId(lot.id),BERRY_MEAL_ID);
 for(let m=631;m<=641;m++)chain.advance({minute:m});
 assert.equal(chain.menu(641).shortage,'water');
 assert.equal(chain.menu(641).ready,0);assert.equal(base,1);
 const saved=chain.snapshot();assert.ok(validateCityFoodChain(saved,known));
 const bad=structuredClone(saved);bad.lots[0].idea={technique:'mijote',by:'tao'};
 assert.equal(validateCityFoodChain(bad,known),false);
 chain=start(saved);
 water=createCityWater({version:1,potable:1,raw:0,drinks:[]});
 atStove=false;for(let m=642;m<=652;m++)chain.advance({minute:m});
 assert.equal(chain.menu(652).ready,0);assert.equal(water.view().potable,1);
 atStove=true;for(let m=653;m<=660;m++)chain.advance({minute:m});
 assert.equal(chain.menu(660).mealId,BERRY_MEAL_ID);
 assert.equal(chain.menu(660).source,'baie');
 assert.equal(chain.status()[0].preparedBy,'tao');assert.equal(base,0);assert.equal(water.view().potable,0);
 const buy=()=>chain.purchase({id:lot.id,minute:660,clerkId:'iris',settle:()=>bag.buyRetailItem(BERRY_MEAL_ID,1,6,()=>{payments++;return true;})});
 assert.ok(buy());assert.equal(buy(),null);assert.equal(payments,1);
 assert.equal(bag.inventoryCount(BERRY_MEAL_ID),1);
 assert.equal(bag.inventoryCount('repas_jardin'),0);assert.equal(bag.view.credits,10);
 assert.equal(chain.status()[0].buyerId,'player');
 assert.ok(validateCityFoodChain(chain.snapshot(),known));
});

test('la Cantine garde sa seule personne à l’accueil pendant les tâches de repli',()=>{
 let spare=false,base=true,water=true,staff='tao',onStove=false,spends=0;
 const c=createCityFoodChain({known,findClerk:()=> 'iris',harvests:()=>[],operations:{
  pickCook:()=>staff,canLeaveCounter:(id,m)=>{assert.equal(id,staff);assert.ok(Number.isInteger(m));return spare;},
  at:(id,duty)=>id===staff&&duty==='cook'&&onStove,
  hasStaple:()=>base,takeStaple:()=>{spends++;return true;},hasWater:()=>water}});
 c.advance({minute:600});
 assert.equal(c.duty(staff),null,'aucune tâche de vaisselle si personne ne couvre le comptoir');
 spare=true;c.advance({minute:601});assert.equal(c.duty(staff).task,'wash');
 spare=false;base=false;c.advance({minute:602});assert.equal(c.duty(staff),null,'inventaire différable aussi');
 const lot=c.receiveRoofFruit({minute:602,clerkId:'iris',atCounter:true,take:()=>true});
 assert.ok(lot);
 c.advance({minute:603});assert.equal(c.menu(603).shortage,'staple');
 assert.equal(c.duty(staff),null);
 spare=true;c.advance({minute:604});assert.equal(c.duty(staff).task,'stock');
 base=true;water=false;spare=false;c.advance({minute:605});assert.equal(c.duty(staff),null);
 assert.equal(c.menu(605).shortage,'water');
 water=true;c.advance({minute:606});assert.equal(c.duty(staff).task,'cook','une vraie portion, au contraire, doit être préparée');
 for(let m=607;m<=615;m++)c.advance({minute:m});
 assert.equal(c.menu(615).ready,0);assert.equal(spends,0);
 onStove=true;for(let m=616;m<=623;m++)c.advance({minute:m});
 assert.equal(c.menu(623).ready,1);assert.equal(spends,1);
 c.advance({minute:624});assert.equal(c.duty(staff),null,'revient à l’accueil après cuisson');
});
