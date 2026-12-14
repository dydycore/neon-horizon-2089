import assert from 'node:assert/strict';
import test from 'node:test';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
import {createSurvival,createSurvivalState} from '../public/survival.js';
import {createPlayerShopOrders} from '../public/player-shop-orders.js';

const sale={item:'foulard',venue:'vetements',clerk:'zara',minute:780,quantity:1};
function launch(save={},present=true){
 const people=save.people??[{id:'zara',name:'Zara',credits:30}];
 const city=createCityDirector({residents:people,saved:save.city,fresh:false});
 const wallet=createSurvival(save.wallet??{...createSurvivalState(),credits:30});
 let checkpoint=null,calls=0;
 const shop=createPlayerShopOrders({saved:save.shop,known:id=>id==='zara',isClerkAtCounter:()=>present,
 balanceOfBuyer:()=>wallet.view.credits,settlePurchase:bill=>{
  calls++;
  return wallet.buyRetailItem(bill.item,bill.quantity,bill.total,()=>city.settleRetailSale(bill));
 },
 onEvent:e=>{if(e.type==='sale') checkpoint=JSON.stringify({shop:shop.snapshot(),wallet:wallet.snapshot(),city:city.snapshot(),people});}});
 return {city,wallet,shop,people,get saved(){return checkpoint},get calls(){return calls}};
}
test('ARCH-T10: purchase journal, pocket, shelf and one receipt survive an interrupted confirmation',()=>{
const started=launch(),token=started.shop.checkoutConfirmation(),stock=()=>started.shop.catalogue('vetements','foulard')[0].stock;
const inventory=started.wallet.inventoryCount('foulard'),shelf=stock(),seller=started.people[0].credits;
// Ignore the return value: the response is never displayed to the player.
started.shop.buy({...sale,confirmation:token});
assert.equal(started.calls,1);assert.ok(started.saved);
const bytes=JSON.parse(started.saved);
assert.ok(validateDirectorSave(bytes.city,id=>id==='zara'),'the saved city receipt must be valid');
const transfer={version:1,minute:780,residents:bytes.people.map(({id,credits})=>({id,credits})),cityDirector:bytes.city,playerShop:bytes.shop};
assert.deepEqual(parseSaveImport(prepareSaveExport(transfer).text).save,transfer);
const back=launch(bytes,false);
const previousReceipt=back.shop.latestReceipt(sale.venue);
assert.equal(previousReceipt.id,token);
assert.deepEqual([previousReceipt.balanceBefore,previousReceipt.balanceAfter],[30,24]);
assert.equal(back.wallet.view.credits,24);
assert.equal(back.wallet.inventoryCount('foulard'),inventory+1);
assert.equal(back.people[0].credits,seller+6);
assert.equal(back.shop.catalogue('vetements','foulard')[0].stock,shelf-1);
const returned=back.shop.buy({...sale,minute:801,confirmation:token});
assert.equal(returned.replayed,true);
assert.equal(returned.receipt.id,token);
assert.equal(returned.receipt.minute,780);
assert.equal(back.calls,0);
assert.equal(back.shop.buy({...sale,minute:801,quantity:2,confirmation:token}).reason,'stale');
assert.equal(back.calls,0);
assert.equal(back.shop.journal().filter(x=>x.type==='sale').length,1);
assert.equal(back.city.journal().filter(x=>x.action==='retail_sale').length,1);
assert.deepEqual(back.wallet.snapshot(),bytes.wallet);
assert.deepEqual(back.shop.snapshot(),bytes.shop);
});

test('retail settlement validates the actual owner or cashier, never an unrelated recipient',()=>{
 const residents=['zara','cora','emma'].map(id=>({id,name:id,credits:30}));
 for(const [owner,clerk] of [[null,'zara'],['zara','zara'],['cora','zara']]){
  const d=createCityDirector({residents,resolveVenue:()=>owner?{ownerId:owner}:null});
  assert.equal(d.settleRetailSale({...sale,clerk,total:6,name:'Foulard'}),true);
  const snap=JSON.parse(JSON.stringify(d.snapshot()));
  const known=id=>residents.some(n=>n.id===id);
  assert.equal(validateDirectorSave(snap,known),true);
  assert.equal(snap.events.at(-1).npc,owner||clerk);
  for(const fields of [{npc:'emma'}, {receipt:{...snap.events[0].receipt,clerkId:'absent'}},{receipt:{...snap.events[0].receipt,ownerId:'emma'}}]){
   const invalid=structuredClone(snap);Object.assign(invalid.events[0],fields);
   assert.equal(validateDirectorSave(invalid,known),false);
  }
 }
});

test('a Marché soil restock uses the co-op account once, never either personal wallet',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const people=[{id:'aisha',credits:25},{id:'maya',credits:22}];
 const venues=()=>[{id:'marche',kind:'cooperative',operatorId:'aisha',staff:[{npcId:'maya'}]}];
 let budgets=createVenueBudgets({venues});
 let director=createCityDirector({residents:people});director.installVenueBudgets(budgets);
 const baseline=budgets.get('marche').balance,events=[];
 let hasStaff=true;
 const options={isClerkAtCounter:(v,id)=>hasStaff&&v==='marche'&&id==='maya',
  authorizeSupplier:r=>director.paySupply(budgets.get(r.venue).manager,r.minute,r.total,r.name,r.venue),
  onEvent:e=>events.push(e)};
 let save=createPlayerShopOrders().snapshot();save.stock['marche:terre_toit']=0;
 let shop=createPlayerShopOrders({...options,saved:save});
 const order={venue:'marche',item:'terre_toit',clerk:'maya',minute:700};
 const state=()=>shop.catalogue('marche','terre')[0];
 const tick=(start,end)=>{for(let n=start;n<=end;n++)shop.advance({minute:n,active:true,getClerks:()=>hasStaff?['maya']:[]});};
 assert.ok(shop.request(order).ok);tick(700,702);
 assert.equal(state().stock,0);assert.equal(state().order.state,'ordered');
 assert.equal(budgets.get('marche').balance,baseline-9);
 assert.deepEqual(people.map(p=>p.credits),[25,22]);
 const br=budgets.snapshot(),dr=director.snapshot();
 save=shop.snapshot();budgets=createVenueBudgets({venues,saved:br});
 director=createCityDirector({residents:people,saved:dr});director.installVenueBudgets(budgets);
 shop=createPlayerShopOrders({...options,saved:save});hasStaff=false;tick(703,733);
 assert.equal(state().stock,0);assert.equal(budgets.get('marche').balance,baseline-9);
 hasStaff=true;tick(734,738);assert.equal(state().stock,4);
 assert.deepEqual(events.map(e=>[e.type,e.clerk,e.total]),[['requested','maya',0],['ordered','maya',9],['delivered','maya',0]]);
 assert.deepEqual(budgets.get('marche').history.map(r=>[r.actor,r.kind,r.amount]),[['aisha','supplies',-9]]);
 assert.deepEqual(people.map(p=>p.credits),[25,22]);
});

test('absent or exhausted Marché budget will not fall back to the manager’s personal money',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const resident={id:'aisha',credits:120},director=createCityDirector({residents:[resident]});
 assert.equal(director.paySupply('aisha',699,9,'Réassort','marche'),false);
 const venues=()=>[{id:'marche',kind:'cooperative',operatorId:'aisha'}];
 const budgets=createVenueBudgets({venues}); director.installVenueBudgets(budgets);
 const before=budgets.get('marche');
 assert.ok(budgets.spend({place:'marche',manager:'aisha',minute:700,kind:'supplies',amount:before.balance-before.reserve}));
 assert.equal(director.paySupply('aisha',701,9,'Réassort','marche'),false);
 assert.equal(resident.credits,120);
 assert.equal(budgets.get('marche').balance,before.reserve);
});
