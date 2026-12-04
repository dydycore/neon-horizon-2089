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
