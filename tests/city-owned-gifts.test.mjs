import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createCityHousing,HOUSING_OBJECTS,validateCityHousing} from '../public/city-housing.js';
import {createSurvival,createSurvivalState,getInventoryItems,getOwnedGiftStatus,OWNED_GIFT_ITEMS,OWNED_GIFT_TRUST} from '../public/survival.js';
import {prepareSaveExport,parseSaveImport,summarizeSave} from '../public/save-transfer.js';
import {buildInteriorCatalog} from '../interiors.mjs';
import {createLifeSimulation,PLACES} from '../simulation.mjs';

const npcId='nova';
const relationship={npcId,trust:OWNED_GIFT_TRUST,interactionCount:5,respectfulCount:4,repairNeeded:0};
const context={donorId:npcId,authorized:true,relationship};
const catalog=buildInteriorCatalog([{x:18,z:20,w:15,d:13,h:32}],characters,PLACES);
const fixture=()=>createCityHousing({residents:characters,catalog});

test('a housed durable gift physically transfers once into Cindy’s inventory without charging either side',()=>{
 const housing=fixture(),player=createSurvival(),actor={credits:25};
 assert.ok(housing.deliver(npcId,'radio',1000));
 assert.deepEqual(housing.objectIds(npcId),['radio']);
 let calls=0;
 const take=(id,item)=>{calls++;return housing.takeGift(id,item,{minute:1030});};
 const start=player.snapshot();
 const got=player.receiveOwnedGift('radio',context,take);
 assert.equal(got.ok,true);
 assert.match(got.message,/Aucun crédit/);
 assert.deepEqual(housing.objectIds(npcId),[]);
 assert.equal(validateCityHousing(housing.snapshot(),id=>characters.some(n=>n.id===id)),true);
 assert.equal(housing.report(npcId).events[0].type,'gift');
 assert.equal(player.snapshot().inventory.radio,1);
 assert.equal(player.snapshot().credits,start.credits);
 assert.equal(player.snapshot().elapsedMinutes,start.elapsedMinutes);
 assert.deepEqual(player.snapshot().needs,start.needs);assert.equal(actor.credits,25);
 assert.equal(player.receiveOwnedGift('radio',context,take).status,'full');
 assert.equal(housing.takeGift(npcId,'radio'),false);
 assert.equal(calls,1);
});

test('a nonexistent, declined, untrusted, remote or already held gift does not obtain a bag slot',()=>{
 const player=createSurvival(),housing=fixture();let calls=0;
 const ask=(item,c)=>player.receiveOwnedGift(item,c,(id,key)=>{calls++;return housing.takeGift(id,key);});
 assert.equal(ask('credits',context).status,'unknown');
 assert.equal(ask('manteau',{...context,authorized:false}).status,'away');
 assert.equal(ask('manteau',{...context,relationship:{...relationship,npcId:'jade'}}).status,'unfamiliar');
 assert.equal(ask('manteau',{...context,relationship:{...relationship,trust:OWNED_GIFT_TRUST-1}}).status,'unfamiliar');
 assert.equal(ask('manteau',{...context,relationship:{...relationship,repairNeeded:1}}).status,'unfamiliar');
 assert.equal(ask('manteau',{...context,relationship:{...relationship,respectfulCount:3}}).status,'unfamiliar');
 assert.equal(calls,0);assert.equal(ask('manteau',context).status,'unavailable');
 assert.equal(calls,1);assert.equal(player.snapshot().inventory.manteau,0);
 assert.equal(getOwnedGiftStatus(player.snapshot(),'manteau',context).available,true);
 assert.equal(player.receiveOwnedGift('manteau',context,()=>false).ok,false);
 assert.equal(player.snapshot().inventory.manteau,0);
});

test('a gifted storage module cannot evict existing materials or furnishings',()=>{
 const h=fixture(),id=characters.find(n=>h.capacity(n.id).storage===4).id;
 assert.ok(h.deliver(id,'rangement',100,{material:4}));
 assert.equal(h.capacity(id).storage,7);
 assert.ok(h.deliver(id,'radio',101,{material:4}));
 assert.equal(h.canGive(id,'rangement',{material:4}),false);
 assert.equal(h.takeGift(id,'rangement',{material:4}),false);
 assert.equal(h.capacity(id).storage,7);
 assert.equal(h.takeGift(id,'radio',{material:4}),true);
 assert.equal(h.takeGift(id,'rangement',{material:4}),true);
 assert.equal(h.capacity(id).storage,4);
});

test('a crafted gift is usable, does not enter store stock and survives a valid export/import',()=>{
 const player=createSurvival();let product='ordi_aurora';
 const took=(id,item)=>{if(id!==npcId||item!==product)return false;product=null;return true;};
 assert.equal(player.receiveOwnedGift('ordi_aurora',context,took).ok,true);
 assert.equal(product,null);assert.equal(player.snapshot().inventory.ordi_aurora,1);
 assert.equal(getInventoryItems(player.snapshot()).find(p=>p.id==='ordi_aurora').usable,true);
 assert.equal(player.receiveOwnedGift('lampe_assemblee',context,took).ok,false);
 assert.equal(player.receiveOwnedGift('ordi_aurora',context,took).status,'full');
 assert.equal(OWNED_GIFT_ITEMS.find(o=>o.id==='lampe_assemblee').maxStack,1);
 assert.equal(Object.hasOwn(HOUSING_OBJECTS,'ordi_aurora'),false);
 const sim=createLifeSimulation(characters,null,1000),save={...sim.snapshot(1000),exploration:{version:1,survival:player.snapshot()}};
 const serialized=prepareSaveExport(save);
 const restored=parseSaveImport(serialized.text).save;
 assert.equal(restored.exploration.survival.inventory.ordi_aurora,1);
 assert.equal(createSurvival(restored.exploration.survival).snapshot().inventory.ordi_aurora,1);
 assert.ok(summarizeSave(restored).inventory.some(i=>i.id==='ordi_aurora'&&i.name==='Ordinateur Aurora'));
 save.exploration.survival.inventory.ordi_aurora=2;
 assert.throws(()=>prepareSaveExport(save),/invalide/);
 const old=createSurvivalState({version:2,credits:17,inventory:{pain:3}});
 assert.equal(old.credits,17);assert.equal(old.inventory.pain,3);
 assert.equal(old.inventory.ordi_aurora,0);assert.equal(old.inventory.radio,0);
});

test('Cindy gives one real item, the resident owns it, and it can be received back without duplication or payment',async()=>{
 const {createCityDirector,validateDirectorSave}=await import('../public/city-director.js');
 const resident={...characters.find(x=>x.id===npcId),credits:37},housing=fixture();
 const player=createSurvival(createSurvivalState({version:2,credits:25,inventory:{radio:1,pain:2,composant:1}}));
 const director=createCityDirector({residents:[resident],housingFor:()=>housing});
 assert.equal(director.playerGiftStatus(npcId,'radio'),'ready');
 const transfer=id=>player.giveBagItem(id,key=>director.acceptPlayerGift(npcId,key,1030));
 const before=director.report(npcId);
 assert.equal(transfer('radio'),true);assert.equal(transfer('radio'),false);
 assert.deepEqual(housing.objectIds(npcId),['radio']);
 assert.equal(player.snapshot().inventory.radio,0);
 assert.equal(director.playerGiftStatus(npcId,'radio'),'full');
 assert.equal(transfer('pain'),true);assert.equal(player.snapshot().inventory.pain,1);
 assert.equal(director.report(npcId).fridgeFood,before.fridgeFood+1);
 assert.equal(transfer('composant'),true);assert.equal(director.report(npcId).storedMaterials,before.storedMaterials+1);
 assert.equal(director.journal().filter(e=>e.action==='player_gift').length,3);
 assert.equal(validateDirectorSave(director.snapshot(),id=>id===npcId),true);
 const savedHousing=createCityHousing({residents:characters,catalog,saved:housing.snapshot()});
 const savedBag=createSurvival(player.snapshot());
 assert.equal(savedBag.receiveOwnedGift('radio',context,(id,item)=>savedHousing.takeGift(id,item,{minute:1031,material:director.report(id).storedMaterials})).ok,true);
 assert.equal(savedBag.snapshot().inventory.radio,1);
 assert.deepEqual(savedHousing.objectIds(npcId),[]);
 assert.equal(savedBag.snapshot().credits,25);assert.equal(resident.credits,37);
});
test('invalid gifts and refusals never remove an object, including nested transfer attempts',()=>{
 const player=createSurvival(createSurvivalState({version:2,inventory:{pain:2}}));
 assert.equal(player.giveBagItem('bad',()=>{throw Error('must not call');}),false);
 assert.equal(player.giveBagItem('pain',()=>false),false);
 assert.equal(player.giveBagItem('pain',()=>player.giveBagItem('pain',()=>true)),false);
 assert.equal(player.snapshot().inventory.pain,2);
});

test('fictional credits settle actual resident and bag balances and restore with their receipt',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createFictionalCreditTransfers,validateFictionalCreditTransfers}=await import('../public/fictional-credit-transfers.js');
 const person={...characters.find(n=>n.id==='nova'),credits:50};
 const life=createLifeSimulation(characters,null,1000);
 const player=createSurvival({version:2,credits:18});
 const director=createCityDirector({residents:[person]});
 const d=createFictionalCreditTransfers(null,{known:id=>id==='nova',readBalances:()=>({player:player.view.credits,npc:person.credits}),
  settle:row=>player.settleCreditBalance(row.before.player,row.after.player,()=>director.settlePlayerCreditGift(row))});
 const p=d.prepare({npcId:'nova',direction:'give',amount:5,minute:1100,reason:'cadeau de Cindy'});
 assert.ok(p.ok);assert.equal(d.commit(p.offer.id).ok,true);
 assert.equal(d.commit(p.offer.id).duplicate,true);
 assert.equal(person.credits,55);assert.equal(player.view.credits,13);
 const receiver=d.prepare({npcId:'nova',direction:'receive',amount:3,minute:1101,reason:'coup de main'});
 assert.equal(d.commit(receiver.offer.id).ok,true);
 assert.equal(person.credits,52);assert.equal(player.view.credits,16);
 life.get('nova').credits=person.credits;
 const ledger=d.snapshot();assert.ok(validateFictionalCreditTransfers(ledger,id=>id==='nova'));
 const exportSave=prepareSaveExport({...life.snapshot(1000),fictionalCreditTransfers:ledger,exploration:{version:1,survival:player.snapshot()}});
 const saved=parseSaveImport(exportSave.text).save;
 assert.equal(saved.residents.find(n=>n.id==='nova').credits,52);
 assert.equal(saved.exploration.survival.credits,16);
 assert.deepEqual(saved.fictionalCreditTransfers,ledger);
 assert.equal(person.credits+player.view.credits,68);
 assert.equal(director.journal().filter(e=>e.action==='player_credit_gift').length,2);
});

test('INV06: the actual item offer requires confirmation, refuses changed offers and cannot double the transfer',async()=>{
 const {readFile}=await import('node:fs/promises');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const source=game.slice(game.indexOf('function renderPlayerItemGift'),game.indexOf('function renderObjectExchange'));
 const item={id:'pain',name:'Pain',count:3},controls=[],n={id:'hana',name:'Hana'};
 let calls=0,accept=true,broken=false;
 const state={itemGiftOffer:null,transferNotice:'',objectExchangeGeneration:1,objectExchange:{open:true},relationships:{},life:{minute:800},
  objectExchangePossible:()=>true,getRelationship:()=>({repairNeeded:broken?1:0}),
  textEl:(_tag,label)=>({label}),actionButton:(label,click)=>({label,click}),
  explore:{bagItems:[item],giveFromBag(id,k,settle){assert.equal(id,n.id);if(!settle(id,k))return false;item.count--;calls++;return true;}},
  cityDirector:{playerGiftStatus:()=>accept?'ready':'full',acceptPlayerGift:()=>accept},
  recordResidentLine(){throw new Error('No dialogue');},giftLine:{full:'Pas de place.'},
  renderObjectExchange(){state.objectExchangeGeneration++;}};
 const render=new Function('env','with(env){'+source+';return renderPlayerItemGift;}')(state);
 const context={append:(...r)=>controls.push(...r)};
 const draw=()=>{controls.length=0;render(context,n,state.objectExchangeGeneration);};
 const click=label=>{const b=controls.find(x=>x.label.startsWith(label));assert.ok(b);b.click();return b;};
 draw();click('Offrir');assert.equal(calls,0);draw();
 item.count=2;click('Confirmer');assert.match(state.transferNotice,/a changé/);assert.equal(calls,0);
 draw();click('Offrir');draw();click('Annuler');assert.equal(calls,0);
 draw();click('Offrir');draw();broken=true;click('Confirmer');assert.match(state.transferNotice,/préfère ne rien accepter/);assert.equal(calls,0);
 broken=false;draw();click('Offrir');draw();accept=false;click('Confirmer');assert.match(state.transferNotice,/Pas de place/);assert.equal(calls,0);
 accept=true;draw();click('Offrir');draw();const confirm=click('Confirmer');confirm.click();assert.equal(calls,1);
 assert.equal(item.count,1);assert.match(state.transferNotice,/donné à Hana/);
});
