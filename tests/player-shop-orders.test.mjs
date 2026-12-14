import test from 'node:test';
import assert from 'node:assert/strict';
import {PLAYER_SHOP_PRODUCTS,createPlayerShopOrders,findShopProduct,validatePlayerShopOrders} from '../public/player-shop-orders.js';

function fixture({saved,initialClerk=true,credits=30,shopCredits=10}={}){
 const ledger=[],bag=new Map(),counterStaff=new Map(initialClerk?[['epicerie',new Set(['ines'])],['vetements',new Set(['zara'])]]:[]),read=(venue)=>[...(counterStaff.get(venue)||[])];
 const shop=createPlayerShopOrders({
  saved,isClerkAtCounter:(venue,id)=>read(venue).includes(id),
  authorizeSupplier:({total})=>{if(total>shopCredits)return false;shopCredits-=total;return true;},
  settlePurchase:({item,total,quantity})=>{
   if(total>credits||((bag.get(item)||0)+quantity)>5)return false;
   credits-=total;bag.set(item,(bag.get(item)||0)+quantity);return true;
  }, onEvent:e=>ledger.push(e),
 });
 return {get wallet(){return credits;},get shopWallet(){return shopCredits;},bag,shop,ledger,counterStaff,advance(minute,active=true){shop.advance({minute,active,getClerks:read});}};
}
const banana={item:'banane',venue:'epicerie',clerk:'ines'};
const readBanana=shop=>shop.catalogue('epicerie','banana')[0];

test('catalogue supports actual accent-insensitive searches and limited retail assets',()=>{
 const {shop}=fixture();
 assert.ok(PLAYER_SHOP_PRODUCTS.vetements.length>=2);
 assert.equal(shop.catalogue('vetements','ÉCHARPE')[0].id,'foulard');
 assert.equal(shop.catalogue('electronique','Éclairage').length,2);
 assert.equal(shop.catalogue('aucun').length,0);
 assert.equal(findShopProduct('epicerie','Pourrais-tu acheter des bananes?').id,'banane');
 assert.equal(findShopProduct('vetements','Banane'),null);
 assert.equal(readBanana(shop).stock,0);
});

test('special order originates with the clerk by phone and becomes real stock only after staffed delivery',()=>{
 const f=fixture();
 assert.deepEqual(f.shop.buy({...banana,minute:100}),{ok:false,reason:'stock'});
 assert.deepEqual(f.shop.request({...banana,clerk:'zara',minute:100}),{ok:false,reason:'counter'});
 assert.equal(f.shop.request({...banana,minute:100}).ok,true);
 assert.equal(f.shop.request({...banana,minute:100}).existing,true);
 assert.equal(f.shopWallet,10);
 assert.equal(readBanana(f.shop).order.state,'requested');
 f.advance(100);f.advance(101);
 assert.equal(f.shopWallet,2);
 assert.equal(readBanana(f.shop).order.state,'ordered');
 assert.deepEqual(f.ledger.map(e=>[e.type,e.channel]),[['requested','counter'],['ordered','phone']]);
 f.advance(102,false);f.advance(900);
 assert.equal(readBanana(f.shop).order.remaining,24);
 f.counterStaff.clear();
 for(let m=901;m<=924;m++)f.advance(m);
 assert.equal(readBanana(f.shop).stock,0);assert.equal(readBanana(f.shop).order.remaining,0);
 f.counterStaff.set('epicerie',new Set(['tao']));
 f.advance(925);
 assert.equal(readBanana(f.shop).stock,5);assert.equal(readBanana(f.shop).order,null);
 assert.deepEqual(f.ledger.at(-1).clerk,'tao');assert.equal(f.ledger.at(-1).type,'delivered');
 assert.equal(f.shopWallet,2);
 const sale=f.shop.buy({...banana,clerk:'tao',minute:925,quantity:2});
 assert.equal(sale.ok,true);assert.equal(sale.total,6);assert.equal(f.wallet,24);assert.equal(f.bag.get('banane'),2);
 assert.equal(readBanana(f.shop).stock,3);
 assert.equal(validatePlayerShopOrders(f.shop.snapshot()),true);
});

test('callbacks cannot overspend or mutate the catalogue on a denied or failed transaction',()=>{
 const f=fixture({shopCredits:1,credits:2});
 assert.equal(f.shop.request({...banana,minute:100}).ok,true);
 f.advance(100);f.advance(101);
 assert.equal(f.shopWallet,1);assert.equal(f.ledger.at(-1).type,'denied');
 assert.equal(readBanana(f.shop).stock,0);assert.equal(readBanana(f.shop).order,null);
 const item={venue:'vetements',item:'manteau',clerk:'zara',minute:110};
 const before=f.shop.catalogue('vetements','manteau')[0].stock;
 assert.equal(f.shop.buy(item).reason,'payment');
 assert.equal(f.shop.catalogue('vetements','manteau')[0].stock,before);
 assert.equal(f.wallet,2);assert.equal(f.bag.size,0);
});

test('snapshot restores pending order counts and isolates caller data',()=>{
 const f=fixture();
 f.shop.request({...banana,minute:100});f.advance(100);f.advance(101);f.advance(102);
 const snapshot=f.shop.snapshot();
 assert.equal(validatePlayerShopOrders(snapshot,id=>id==='ines'),true);
 const r=fixture({saved:snapshot});
 assert.equal(readBanana(r.shop).order.remaining,23);
 snapshot.orders[0].remaining=0;
 assert.equal(readBanana(r.shop).order.remaining,23);
 snapshot.stock['epicerie:banane']=900;
 assert.equal(validatePlayerShopOrders(snapshot),false);
});

test('receipts are store-specific and historical sales are not given invented wallet balances',()=>{
 const old=fixture();
 assert.equal(old.shop.buy({venue:'vetements',item:'foulard',clerk:'zara',minute:110}).ok,true);
 const saved=old.shop.snapshot();
 const reload=fixture({saved});
 const receipt=reload.shop.latestReceipt('vetements');
 assert.equal(receipt.total,6);assert.equal(receipt.balanceBefore,undefined);
 assert.equal(reload.shop.latestReceipt('epicerie'),null);
 receipt.total=1;assert.equal(reload.shop.latestReceipt('vetements').total,6);
 const impossible=structuredClone(saved);
 Object.assign(impossible.log[0],{balanceBefore:30,balanceAfter:25});
 assert.equal(validatePlayerShopOrders(impossible),false,'a receipt cannot contradict its payment');
});

test('ARCH-T10: retry after reload returns the same matching checkout receipt without another purchase',()=>{
 const f=fixture(),purchase={venue:'vetements',clerk:'zara',item:'foulard',minute:780};
 const confirmation=f.shop.checkoutConfirmation();
 const first=f.shop.buy({...purchase,confirmation});assert.equal(first.ok,true);
 const next=fixture({saved:f.shop.snapshot(),initialClerk:false,credits:f.wallet});
 const repeated=next.shop.buy({...purchase,minute:800,confirmation});
 assert.deepEqual(repeated.receipt,first.receipt);assert.equal(repeated.replayed,true);
 assert.equal(next.shop.buy({...purchase,quantity:2,confirmation}).reason,'stale');
 assert.equal(next.wallet,f.wallet);assert.equal(next.bag.size,0);
 assert.deepEqual(next.shop.snapshot(),f.shop.snapshot());
});

test('Cantine sourcing uses a real receipted regional unit, and cannot withdraw that unit twice',()=>{
 const {shop,advance,counterStaff}=fixture();
 assert.equal(shop.kitchenOffer(),null);
 const request=shop.request({...banana,minute:100});
 assert.ok(request.ok);
 for(let m=100;m<=126;m++)advance(m);
 const offer=shop.kitchenOffer();
 assert.match(offer.id,/^banane-/);
 assert.equal(offer.price,3);
 assert.equal(shop.takeKitchen(offer.id,()=>false,{clerk:'ines',minute:127}),null);
 let paid=0;
 assert.equal(shop.takeKitchen(offer.id,()=>{paid++;return true;},{clerk:'ines',minute:127}).id,offer.id);
 assert.equal(shop.takeKitchen(offer.id,()=>{paid++;return true;},{clerk:'ines',minute:127}),null);
 assert.equal(paid,1);
 assert.equal(shop.catalogue('epicerie','banane')[0].stock,4);
 assert.notEqual(shop.kitchenOffer().id,offer.id);
});

test('old shop snapshots keep all historic stock and obtain only the finite seed shelf',()=>{
 const old=fixture().shop.snapshot();
 delete old.stock['epicerie:semence_baie_azur'];
 old.stock['epicerie:fruits']=3;
 assert.ok(validatePlayerShopOrders(old));
 const missing=structuredClone(old);delete missing.stock['epicerie:fruits'];assert.equal(validatePlayerShopOrders(missing),false);
 const f=fixture({saved:old});
 const row=()=>f.shop.catalogue('epicerie').find(p=>p.id==='semence_baie_azur');
 assert.equal(row().stock,3);assert.equal(f.shop.catalogue('epicerie').find(p=>p.id==='fruits').stock,3);
 const bought=f.shop.buy({venue:'epicerie',item:'semence_baie_azur',clerk:'ines',minute:100,quantity:1});
 assert.ok(bought.ok);assert.equal(bought.total,3);assert.equal(row().stock,2);
 assert.equal(f.bag.get('semence_baie_azur'),1);
 const reloaded=fixture({saved:f.shop.snapshot()});
 assert.equal(reloaded.shop.catalogue('epicerie').find(p=>p.id==='semence_baie_azur').stock,2);
});

test('the finite Val-des-Serres shelf keeps its received lot after the bounded shop journal rolls over',()=>{
 const opts={isClerkAtCounter:()=>staffed,payRegional:()=>{payments++;return true;},authorizeSupplier:()=>true,settlePurchase:()=>true};
 let staffed=true,payments=0,shop=createPlayerShopOrders(opts),m=100;
 const step=()=>shop.advance({minute:m++,active:true,getClerks:()=>['ines']});
 assert.ok(shop.request({...banana,minute:m}).ok);
 step();step();staffed=false;
 for(let i=0;i<35;i++)step();
 assert.equal(shop.kitchenOffer(),null);assert.equal(shop.circuit().moving,5);
 staffed=true;step();
 const proven=shop.kitchenOffer();assert.match(proven.id,/^banane-region:/);
 const receipt=shop.journal().find(e=>e.type==='delivered'&&e.item==='banane');
 assert.ok(receipt);assert.equal(shop.circuit().moving,0);
 // Advance the bounded journal with unrelated bakery sales and restocking.
 const bread={item:'pain',venue:'boulangerie',clerk:'ines'};
 for(let i=0;i<24;i++){
  let count=shop.catalogue('boulangerie','pain')[0].stock;
  while(count){const n=Math.min(5,count);assert.ok(shop.buy({...bread,minute:m,quantity:n}).ok);count-=n;}
  assert.ok(shop.request({...bread,minute:m}).ok);
  for(let j=0;j<18;j++)step();
 }
 assert.ok(!shop.journal().some(e=>e.id===receipt.id));assert.equal(readBanana(shop).stock,5);
 assert.deepEqual(shop.kitchenOffer(),proven);
 const saved=shop.snapshot();assert.ok(validatePlayerShopOrders(saved));
 shop=createPlayerShopOrders({...opts,saved});assert.deepEqual(shop.kitchenOffer(),proven);
 let charged=0,settle=()=>{charged++;return true;};
 assert.equal(shop.takeKitchen(proven.id,settle,{clerk:'ines',minute:m})?.id,proven.id);
 assert.equal(shop.takeKitchen(proven.id,settle,{clerk:'ines',minute:m}),null);assert.equal(charged,1);assert.equal(payments,1);
 assert.equal(readBanana(shop).stock,4);
 const wrong=structuredClone(saved);wrong.bananaReceipt.receiptId=wrong.nextId;
 assert.equal(validatePlayerShopOrders(wrong),false);
 while(shop.kitchenOffer())shop.takeKitchen(shop.kitchenOffer().id,settle,{clerk:'ines',minute:m});
 assert.equal(readBanana(shop).stock,0);assert.equal(shop.snapshot().bananaReceipt,undefined);
});

test('the counter replacement is named on both receipts for a local banana lot',()=>{
 let clerk='ines',pay=0;
 const shop=createPlayerShopOrders({isClerkAtCounter:(v,id)=>v==='epicerie'&&id===clerk,
  payRegional:()=>{pay++;return false;},
  localBananas:()=>({grower:'iris',quantity:2}),
  settleLocalBananas:decision=>{assert.equal(decision.clerk,'finn');return {paid:decision.total};}});
 const tick=minute=>shop.advance({minute,active:true,getClerks:()=>[clerk]});
 assert.ok(shop.request({...banana,minute:600}).ok);
 tick(600);clerk='finn';tick(601);tick(602);
 assert.equal(readBanana(shop).stock,2);
 assert.equal(pay,0);
 assert.deepEqual(shop.journal().filter(e=>e.type.startsWith('local_')).map(e=>[e.type,e.clerk]),
  [['local_purchase','finn'],['local_delivered','finn']]);
});

test('Écho terminal records the article, credits and stock atomically, but does not open supplier orders',async()=>{
 const {createSurvival,createSurvivalState}=await import('../public/survival.js');
 const closed=createSurvivalState(),one=createSurvival({...closed,credits:40});
 let open=false;
 const spec={known:()=>false,terminalOpen:()=>open,settlePurchase:r=>one.buyRetailItem(r.item,r.quantity,r.total,()=>true)};
 const shop=createPlayerShopOrders(spec),sale={venue:'marche',item:'terre_toit',clerk:'echo',minute:650};
 const before=shop.snapshot();
 assert.equal(shop.buy(sale).reason,'counter');
 assert.deepEqual(shop.snapshot(),before);
 open=true;
 assert.equal(shop.request(sale).reason,'counter');
 const token=shop.checkoutConfirmation();
 assert.equal(shop.buy({...sale,confirmation:token}).ok,true);
 assert.equal(one.inventoryCount(sale.item),1);
 assert.equal(one.view.credits,36);
 assert.equal(shop.buy({...sale,confirmation:token}).replayed,true);
 assert.equal(one.inventoryCount(sale.item),1);
 assert.equal(validatePlayerShopOrders(shop.snapshot(),()=>false),true);
 assert.equal(createPlayerShopOrders({...spec,saved:shop.snapshot()}).latestReceipt('marche').clerk,'echo');

 const full=createSurvival({...closed,credits:40,inventory:{...closed.inventory,terre_toit:24}});
 const g=createPlayerShopOrders({terminalOpen:()=>true,settlePurchase:r=>full.buyRetailItem(r.item,r.quantity,r.total,()=>true)});
 const shelf=g.snapshot().stock;
 assert.equal(g.buy(sale).ok,false);
 assert.deepEqual(g.snapshot().stock,shelf);
 assert.equal(full.view.credits,40);
});

test('local bakery bread cannot materialize from a phone order; only baked batches reach the shelf',()=>{
 const saved=createPlayerShopOrders().snapshot();
 saved.stock['boulangerie:pain']=0;
 let orders=0,purchases=0;
 const shop=createPlayerShopOrders({saved,localOvenBread:true,isClerkAtCounter:()=>true,terminalOpen:()=>true,
  authorizeSupplier:()=>{orders++;return true;},settlePurchase:()=>{purchases++;return true;}});
 const order={venue:'boulangerie',item:'pain',clerk:'leon',minute:600};
 const row=()=>shop.catalogue('boulangerie','pain')[0];
 assert.equal(row().canOrder,false);
 assert.equal(row().restock,'oven');
 assert.deepEqual(shop.request(order),{ok:false,reason:'oven'});
 for(let minute=600;minute<=640;minute++)shop.advance({minute,active:true,getClerks:()=>['leon']});
 assert.equal(row().stock,0);
 assert.equal(orders,0);
 assert.deepEqual(shop.buy({...order,clerk:'echo',minute:641}),{ok:false,reason:'stock'});
 assert.equal(purchases,0);
 assert.equal(shop.shelveBakeryBread(3),true);
 assert.equal(shop.buy({...order,clerk:'echo',minute:642}).ok,true);
 assert.equal(purchases,1);
 assert.equal(row().stock,2);
});

test('switching to the oven does not charge an old unpaid request or debit a paid delivery twice',()=>{
 const bread={venue:'boulangerie',item:'pain',clerk:'leon',minute:600},saved=createPlayerShopOrders().snapshot();
 saved.stock['boulangerie:pain']=0;
 const opts={isClerkAtCounter:()=>true,authorizeSupplier:()=>true};
 const old=createPlayerShopOrders({...opts,saved});assert.ok(old.request(bread).ok);
 const unpaid=old.snapshot();old.advance({minute:600,active:true});old.advance({minute:601,active:true});
 const paid=old.snapshot();
 for(const [snapshot,quantity] of [[unpaid,0],[paid,6]]){
  let billed=0;
  const migrated=createPlayerShopOrders({...opts,saved:snapshot,localOvenBread:true,authorizeSupplier:()=>{billed++;return true;}});
  for(let minute=602;minute<=640;minute++)migrated.advance({minute,active:true,getClerks:()=>['leon']});
  assert.equal(billed,0);
  assert.equal(migrated.catalogue('boulangerie','pain')[0].stock,quantity);
  assert.equal(migrated.catalogue('boulangerie','pain')[0].order,null);
  assert.equal(validatePlayerShopOrders(migrated.snapshot()),true);
 }
});
