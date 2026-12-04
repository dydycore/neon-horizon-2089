import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayerShopOrders,validatePlayerShopOrders} from '../public/player-shop-orders.js';
import {createCityInventions} from '../public/city-inventions.js';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
import {createEconomyView} from '../public/economy-observer.js';

const purchase={venue:'epicerie',item:'banane',clerk:'finn'};
const fresh=(id,credits)=>({id,name:id,credits,hunger:10,energy:70,walking:false,route:[]});
function createFixture({local=false,paying=150}={}){
 const finn=fresh('finn',paying),iris=fresh('iris',40),residents=[finn,iris];
 const city=createCityDirector({residents,fresh:false});
 finn.credits=paying;iris.credits=40;
 const saved={version:1,projects:local?[{actor:'iris',finishedAt:2880,minute:0,recipe:'banane'}]:[],dreams:[]};
 const garden=createCityInventions({saved,residents});
 let staffed=true,player=500,bag=0;
 const factory=(saved)=>createPlayerShopOrders({saved,known:id=>['finn','iris'].includes(id),
  isClerkAtCounter:()=>staffed,payRegional:r=>city.payRegionalBananas('finn',r.minute,r.total),
  localBananas:()=>({grower:'iris',quantity:garden.overview().stock.banane}),
  settleLocalBananas:r=>city.settleLocalBananas('finn',r.grower,r.minute,r.quantity,()=>garden.takeProduce('banane',r.quantity)),
  settlePurchase:r=>{if(player<r.total)return false;player-=r.total;finn.credits+=r.total;bag+=r.quantity;return true;}});
 return {city,garden,finn,iris,residents,factory,staffed:val=>staffed=val,total:(shop)=>finn.credits+iris.credits+player+shop.circuit().cr+city.overview().treasury,bag:()=>bag};
}
const tick=(shop,m,active=true)=>shop.advance({minute:m,active,getClerks:()=>['finn']});
const ask=(shop,m)=>shop.request({...purchase,minute:m});
const stock=shop=>shop.catalogue('epicerie','banane')[0].stock;
const assertEnergy=shop=>assert.equal(Object.values(shop.circuit().energy).reduce((a,b)=>a+b),8);

test('a real local harvest moves to the local counter and payment moves to the grower, not an invented banana',()=>{
 const f=createFixture({local:true}),shop=f.factory(),prior=f.total(shop),credits=f.iris.credits;
 assert.equal(stock(shop),0);assert.equal(f.garden.overview().stock.banane,3);assert.ok(ask(shop,3000).ok);
 assert.equal(stock(shop),0);tick(shop,3000);tick(shop,3001);
 assert.equal(stock(shop),3);assert.equal(f.garden.overview().stock.banane,0);
 assert.equal(f.iris.credits,credits+6);assert.equal(shop.circuit().stock,20);assert.equal(f.total(shop),prior);assertEnergy(shop);
 assert.ok(shop.buy({...purchase,minute:3001,quantity:2}).ok);assert.equal(f.bag(),2);assert.equal(stock(shop),1);
 assert.equal(f.total(shop),prior);assert.ok(validatePlayerShopOrders(shop.snapshot()));
 assert.ok(validateDirectorSave(f.city.snapshot(),id=>['finn','iris'].includes(id)));
 const e=createEconomyView({director:f.city,residents:f.residents,minute:3001});
 assert.equal(e.ledger.find(r=>r.action==='producer_purchase').to.id,'iris');
});

test('replacement supply uses finite regional fruit and real credits; energy moves during dispatch/arrival and survives reload',()=>{
 const f=createFixture(),shop=f.factory(),prior=f.total(shop);
 assert.ok(ask(shop,4000).ok);tick(shop,4000);tick(shop,4001);
 assert.deepEqual(shop.circuit(),{town:'Val-des-Serres',stock:15,cr:8,moving:5,delivered:0,energy:{available:6,inTransit:2,recovering:0}});
 assert.equal(stock(shop),0);assert.equal(f.total(shop),prior);assertEnergy(shop);
 const checkpoint=structuredClone(shop.snapshot());assert.ok(validatePlayerShopOrders(checkpoint));
 const copy=structuredClone(checkpoint);copy.regional.available++;
 assert.equal(validatePlayerShopOrders(copy),false);
 const reloaded=f.factory(checkpoint);f.staffed(false);
 tick(reloaded,4900,false);tick(reloaded,5000);
 for(let m=5001;m<=5024;m++)tick(reloaded,m);
 assert.equal(stock(reloaded),0);assert.equal(reloaded.circuit().moving,5);assertEnergy(reloaded);
 f.staffed(true);tick(reloaded,5025);assert.equal(stock(reloaded),5);
 assert.deepEqual(reloaded.circuit().energy,{available:6,inTransit:0,recovering:2});
 tick(reloaded,5026);tick(reloaded,5027);assert.deepEqual(reloaded.circuit().energy,{available:8,inTransit:0,recovering:0});
 assert.equal(reloaded.circuit().stock+reloaded.circuit().moving+reloaded.circuit().delivered,20);
 assert.equal(f.total(reloaded),prior);
 const e=createEconomyView({director:f.city,residents:f.residents,minute:5027});
 assert.equal(e.ledger.find(r=>r.action==='regional_order').to.id,'val-des-serres');
});

test('no funds, no eligible local harvest and an exhausted region each fail without moving stock or charging anyone',()=>{
 const bankrupt=createFixture({paying:15}),blank=bankrupt.factory(),prior=bankrupt.total(blank);
 assert.ok(ask(blank,500).ok);tick(blank,500);tick(blank,501);
 assert.equal(blank.journal().at(-1).type,'denied');assert.equal(bankrupt.total(blank),prior);assertEnergy(blank);
 const f=createFixture(),shop=f.factory(),total=f.total(shop);
 for(let step=0;step<4;step++){
  const start=600+step*40;
  assert.ok(ask(shop,start).ok);for(let m=start;m<=start+27;m++)tick(shop,m);
  assert.ok(shop.buy({...purchase,quantity:5,minute:start+27}).ok);assertEnergy(shop);
 }
 assert.equal(shop.circuit().stock,0);assert.equal(shop.circuit().delivered,20);
 assert.ok(ask(shop,800).ok);tick(shop,800);tick(shop,801);assert.equal(shop.journal().at(-1).type,'denied');
 assert.equal(stock(shop),0);assert.equal(f.total(shop),total);assertEnergy(shop);
});

test('ARCH-T09: a ready regional cargo cannot become stock at reload or on a stale clock',()=>{
 const f=createFixture(),shop=f.factory();assert.ok(ask(shop,4000).ok);tick(shop,4000);tick(shop,4001);
 f.staffed(false);for(let m=4002;m<=4028;m++)tick(shop,m);
 assert.equal(shop.circuit().moving,5);
 const resumed=f.factory(shop.snapshot());f.staffed(true);
 tick(resumed,4400);tick(resumed,4399);tick(resumed,4400);
 assert.equal(stock(resumed),0);assert.equal(resumed.circuit().moving,5);
 tick(resumed,4401);
 assert.equal(stock(resumed),5);assert.equal(resumed.circuit().moving,0);assertEnergy(resumed);
 assert.equal(resumed.journal().filter(r=>r.type==='delivered').length,1);
});

test('local harvest pays the two places, not their workers, and ends with one Cantine ingredient',async()=>{
 const {createVenueBudgets,validateVenueBudgets}=await import('../public/venue-budgets.js');
 const f=createFixture({local:true,paying:0});
 f.iris.credits=0;
 const sites=[{id:'epicerie',kind:'commerce',operatorId:'finn',staff:[]},
  {id:'jardin',kind:'public',operatorId:'finn',staff:[]},
  {id:'cantine',kind:'commerce',operatorId:'iris',staff:[]}];
 const book=createVenueBudgets({venues:()=>sites});
 f.city.installVenueBudgets(book);
 const [shopCash,gardenCash,kitchenCash]=sites.map(x=>book.get(x.id).balance);
 let attempts=0;
 const shop=f.factory();
 assert.equal(f.city.settleLocalBananas('iris','iris',3000,3,()=>{attempts++;return true}),null);
 assert.equal(attempts,0);
 assert.equal(f.city.settleLocalBananas('finn','iris',3000,3,()=>{attempts++;return false}),null);
 assert.equal(attempts,1);
 assert.deepEqual(sites.map(x=>book.get(x.id).balance),[shopCash,gardenCash,kitchenCash]);
 assert.ok(ask(shop,3000).ok);
 tick(shop,3000);tick(shop,3001);tick(shop,3002);
 assert.equal(stock(shop),3);
 assert.equal(f.garden.overview().stock.banane,0);
 assert.equal(book.get('epicerie').balance,shopCash-6);
 assert.equal(book.get('jardin').balance,gardenCash+6);
 assert.equal(f.city.settleLocalBananas('finn','iris',3002,1,()=>f.garden.takeProduce('banane',1)),null);
 const ledger=createEconomyView({director:f.city,residents:f.residents,minute:3002}).ledger;
 const row=ledger.find(r=>r.action==='producer_purchase');
 assert.deepEqual([row.from.id,row.to.id,row.amount],['epicerie','jardin',6]);
 const offer=shop.kitchenOffer();
 assert.ok(shop.takeKitchen(offer.id,()=>f.city.settleCantineIngredient({buyer:'iris',clerk:'finn',minute:3003,price:offer.price}),{clerk:'finn',minute:3003}));
 assert.equal(shop.takeKitchen(offer.id,()=>true),null);
 assert.equal(stock(shop),2);
 assert.deepEqual(sites.map(x=>book.get(x.id).balance),[shopCash-6+offer.price,gardenCash+6,kitchenCash-offer.price]);
 assert.deepEqual(f.residents.map(n=>n.credits),[0,0]);
 assert.ok(validateVenueBudgets(book.snapshot(),id=>['finn','iris'].includes(id)));
});

test('a local purchase short of reserve neither removes crops nor pays the Jardin',async()=>{
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const f=createFixture({local:true,paying:150});
 const sites=[{id:'epicerie',kind:'commerce',operatorId:'finn',staff:[]},{id:'jardin',kind:'public',operatorId:'iris',staff:[]}];
 const book=createVenueBudgets({venues:()=>sites});
 f.city.installVenueBudgets(book);
 const opening=book.get('epicerie'),jardin=book.get('jardin').balance;
 assert.ok(book.spend({place:'epicerie',manager:'finn',kind:'supplies',amount:opening.balance-opening.reserve,minute:1}));
 let removed=0;
 assert.equal(f.city.settleLocalBananas('finn','iris',2,3,()=>{removed++;return f.garden.takeProduce('banane',3)}),null);
 assert.equal(removed,0);
 assert.equal(f.garden.overview().stock.banane,3);
 assert.equal(book.get('epicerie').balance,opening.reserve);
 assert.equal(book.get('jardin').balance,jardin);
 assert.deepEqual(book.get('epicerie').shortage,{kind:'supplies',need:6,minute:2});
 assert.deepEqual(f.residents.map(n=>n.credits),[150,40]);
});
