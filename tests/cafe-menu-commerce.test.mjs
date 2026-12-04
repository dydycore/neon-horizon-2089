import test from 'node:test';
import assert from 'node:assert/strict';
import {CAFE_MENU_PRODUCTS} from '../public/cafe-aurores-details.js';
import {createSurvival,createSurvivalState,getShopProducts} from '../public/survival.js';
import {createPlayerHousing,validatePlayerHousing} from '../public/player-housing.js';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';

const pastries=[
 {id:'croissant_aurores',price:3,food:30},
 {id:'beigne_orbite',price:4,food:32},
 {id:'muffin_lueur',price:3,food:28},
 {id:'scone_aurores',price:3,food:28}
];
const cafe={type:'venue',venueId:'cafe',authorized:true,serviceState:{venueOpen:true,deskOpen:true}};
const initial=()=>({...createSurvivalState(),credits:40,needs:{...createSurvivalState().needs,food:10}});
const envelope=survival=>({version:1,minute:780,residents:[{id:'oscar',credits:118}],exploration:{version:1,survival}});
const roundtrip=save=>parseSaveImport(prepareSaveExport(save,{exportedAt:Date.UTC(2026,11,2,13)}).text).save;

test('every priced cafe menu row is offered at the real counter with the same name and price',()=>{
 const menu=CAFE_MENU_PRODUCTS.flat().filter(([,id])=>id),counter=getShopProducts('cafe');
 assert.equal(menu.length,7);assert.equal(new Set(menu.map(([,id])=>id)).size,7);
 assert.deepEqual(counter.map(p=>[p.name.toLocaleUpperCase('fr'),p.id,p.price]),menu);
 for(const {id,price} of pastries)assert.equal(counter.find(p=>p.id===id)?.price,price);
});

test('each cafe pastry debits once, enters the bag and is consumed once with its stated food effect',()=>{
 for(const {id,price,food} of pastries){
  const source=initial(),before=structuredClone(source),wallet=createSurvival(source);
  const bought=wallet.act({type:'buy',itemId:id},cafe);
  assert.equal(bought.ok,true,id);assert.equal(wallet.view.credits,40-price);
  assert.equal(wallet.view.inventory[id],1);assert.deepEqual(wallet.view.needs,before.needs);
  assert.equal(wallet.snapshot().elapsedMinutes,before.elapsedMinutes);
  const eaten=wallet.act({type:'consume',itemId:id});
  assert.equal(eaten.ok,true);assert.equal(wallet.view.inventory[id],0);
  assert.equal(wallet.view.credits,40-price);assert.deepEqual(wallet.view.needs,{...before.needs,food:10+food});
  const empty=wallet.snapshot();assert.equal(wallet.act({type:'consume',itemId:id}).ok,false);
  assert.deepEqual(wallet.snapshot(),empty);assert.deepEqual(source,before);
 }
});

test('closed or unattended cafe, insufficient credit, full bag and another venue cannot deliver a pastry',()=>{
 for(const {id,price} of pastries){
  const cases=[
   [initial(),{...cafe,serviceState:{venueOpen:false,deskOpen:false,label:'Fermé'}}],
   [initial(),{...cafe,serviceState:{venueOpen:true,deskOpen:false,label:'Comptoir occupé'}}],
   [{...initial(),credits:price-1},cafe],
   [{...initial(),inventory:{...initial().inventory,[id]:20}},cafe],
   [initial(),{...cafe,venueId:'boulangerie'}],
   [initial(),{...cafe,authorized:false}]
  ];
  for(const [state,context] of cases){
   const wallet=createSurvival(state),before=wallet.snapshot();
   assert.equal(wallet.act({type:'buy',itemId:id},context).ok,false,id);
   assert.deepEqual(wallet.snapshot(),before,id+' must leave the wallet and bag unchanged');
  }
 }
});

test('purchased pastries and the exact remaining balance survive the real save export/import path',()=>{
 const wallet=createSurvival(initial());
 for(const {id} of pastries)assert.equal(wallet.act({type:'buy',itemId:id},cafe).ok,true);
 const source=envelope(wallet.snapshot()),before=structuredClone(source),saved=roundtrip(source);
 const loaded=createSurvival(saved.exploration.survival);
 assert.equal(loaded.view.credits,27);assert.deepEqual(loaded.snapshot(),wallet.snapshot());
 for(const {id} of pastries)assert.equal(loaded.view.inventory[id],1);
 assert.deepEqual(saved.residents,source.residents);assert.deepEqual(source,before);
});

test('older v1 and v2 saves preserve their wallet and provisions and start with zero new pastries',()=>{
 for(const version of [1,2]){
  const old={...createSurvivalState(),version,credits:237,elapsedMinutes:3520,allowanceDay:2,nextWorkAt:3580,helpCount:9};
  old.inventory={...old.inventory,eau:8,pain:13,fruits:0,soupe:3,repas:1};
  for(const {id} of pastries)delete old.inventory[id];
  const source=envelope(old),before=structuredClone(source);
  const saved=parseSaveImport(JSON.stringify(source)).save;
  const loaded=createSurvival(saved.exploration.survival).snapshot();
  assert.equal(loaded.credits,237);assert.equal(loaded.elapsedMinutes,3520);assert.equal(loaded.nextWorkAt,3580);
  assert.equal(loaded.helpCount,9);assert.deepEqual(loaded.needs,old.needs);
  for(const [id,count] of Object.entries(old.inventory))assert.equal(loaded.inventory[id],count,id);
  for(const {id} of pastries)assert.equal(loaded.inventory[id],0,id);
  assert.deepEqual(source,before);
 }
 for(const {id} of pastries)assert.equal(createSurvivalState().inventory[id],0,id);
});

test('purchased pastries can be stored, reloaded and retrieved from the fridge without duplicating them',()=>{
 const wallet=createSurvival(initial()),homeId='chez-cindy-studio';
 for(const {id} of pastries)assert.equal(wallet.act({type:'buy',itemId:id},cafe).ok,true);
 const housing=createPlayerHousing({saved:{version:1,homes:[{id:homeId,owned:true,until:null,bins:{fridge:{},cabinet:{},wardrobe:{}}}]},moveBag:wallet.moveBagItem});
 for(const {id} of pastries){
  assert.equal(housing.move({id:homeId,bin:'fridge',item:id,put:true,minute:780,onSite:true}).ok,true,id);
  assert.equal(wallet.view.inventory[id],0);
  assert.equal(housing.move({id:homeId,bin:'fridge',item:id,put:true,minute:780,onSite:true}).ok,false);
 }
 assert.equal(validatePlayerHousing(housing.snapshot()),true);
 const saved=roundtrip({...envelope(wallet.snapshot()),playerHousing:housing.snapshot()});
 const restoredWallet=createSurvival(saved.exploration.survival);
 const restoredHousing=createPlayerHousing({saved:saved.playerHousing,moveBag:restoredWallet.moveBagItem});
 for(const {id} of pastries){
  assert.equal(restoredHousing.move({id:homeId,bin:'fridge',item:id,put:false,minute:780,onSite:true}).ok,true,id);
  assert.equal(restoredWallet.view.inventory[id],1);
  assert.equal(restoredHousing.move({id:homeId,bin:'fridge',item:id,put:false,minute:780,onSite:true}).ok,false);
 }
 assert.deepEqual(restoredHousing.snapshot().homes[0].bins.fridge,{});
 assert.equal(restoredWallet.view.credits,27);
});
