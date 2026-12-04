import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvival,isTransferableInventoryItem} from '../public/survival.js';
import {createPlayerLuggage,validateLuggageSnapshot} from '../public/player-luggage.js';
function fixture(saved){
 const player={scene:'street',x:2,z:5};let closet=false,hand=false;
 const s=createSurvival(saved?.survival||{version:2,credits:65,inventory:{pain:12,ordi_aurora:1,ferraille:10}});
 const l=createPlayerLuggage(saved?.luggage,{getPosition:()=>({...player}),isItem:isTransferableInventoryItem,count:s.inventoryCount,moveBag:s.moveBagItem,pay:s.payFictionalOrder,allowStore:()=>closet,hasHand:()=>hand,knownResident:id=>id==='kael'});
 return {s,l,player,closet:v=>closet=v,hand:v=>hand=v,snapshot:()=>({survival:s.snapshot(),luggage:l.snapshot()})};
}
test('real buy, loan, and gift have persistent IDs and cannot be recreated or wrongfully put away',()=>{
 const f=fixture(),{s,l}=f;
 assert.equal(l.acquire('backpack').ok,true);assert.equal(s.view.credits,49);
 assert.equal(l.acquire('backpack').ok,false);assert.equal(s.view.credits,49);
 assert.equal(l.acquire('satchel',{kind:'loan'}).ok,true);assert.equal(l.list().find(b=>b.id==='satchel').owner,'comptoir');
 assert.equal(l.setLocation('satchel','storage').ok,false);
 f.closet(true);assert.equal(l.setLocation('satchel','storage').ok,true);
 assert.equal(l.acquire('suitcase',{kind:'gift'}).ok,true);
 f.hand(true);assert.equal(l.setLocation('suitcase','carry').ok,true);assert.ok(l.carriedIds().includes('suitcase'));assert.ok(!l.visible('street').some(b=>b.id==='suitcase'));
 assert.equal(l.returnLoan('suitcase').ok,false);
 assert.equal(l.returnLoan('satchel').ok,true);
});
test('full and oversize operations do not lose or clone goods; nested cycles are refused',()=>{
 const {s,l}=fixture();l.acquire('satchel',{kind:'gift'});l.acquire('backpack',{kind:'gift'});l.acquire('suitcase',{kind:'gift'});
 for(let i=0;i<4;i++)assert.equal(l.transfer('pain','pocket','satchel').ok,true);
 assert.equal(l.transfer('pain','pocket','satchel').ok,false);assert.equal(s.inventoryCount('pain'),8);
 assert.equal(l.setLocation('satchel','nested','backpack').ok,true);
 assert.equal(l.setLocation('backpack','nested','satchel').ok,false);
 assert.equal(l.setLocation('backpack','nested','backpack').ok,false);
 assert.equal(l.transfer('pain','satchel','backpack').ok,true);assert.equal(s.inventoryCount('pain'),8);
 assert.equal(l.list().find(b=>b.id==='backpack').items.pain,1);
 assert.equal(l.list().find(b=>b.id==='satchel').items.pain,3);
});
test('T39: fill, carry, ground, return to site, load, save, recover at correct flight destination',()=>{
 const f=fixture(),{l}=f;l.acquire('backpack',{kind:'gift'});l.acquire('suitcase',{kind:'gift'});
 assert.equal(l.setLocation('backpack','carry').ok,true);
 assert.equal(l.transfer('ordi_aurora','pocket','backpack').ok,true);
 assert.equal(l.setLocation('backpack','ground').ok,true);
 f.player.x=16;assert.equal(l.transfer('ordi_aurora','backpack','pocket').ok,false);
 f.player.x=2;
 assert.equal(l.setLocation('backpack','carry').ok,true);
 assert.equal(l.setLocation('suitcase','carry').ok,true);
 assert.equal(l.load('air-1',{maxWeight:1,maxSlots:2,maxVolume:20}).ok,false);
 assert.equal(l.checkLoad({maxWeight:18,maxSlots:2,maxVolume:20}).ok,true);
 assert.deepEqual(l.load('air-1',{maxWeight:18,maxSlots:2,maxVolume:20}).ids,['backpack','suitcase']);
 assert.equal(l.transfer('ordi_aurora','backpack','pocket').ok,false);
 const snapshot=JSON.parse(JSON.stringify(f.snapshot()));
 assert.equal(validateLuggageSnapshot(snapshot.luggage,isTransferableInventoryItem),true);
 const restored=fixture(snapshot);restored.player.z=-110;
 assert.deepEqual(restored.l.unload('air-2'),[]);
 assert.deepEqual(restored.l.unload('air-1'),['backpack','suitcase']);
 assert.equal(restored.l.transfer('ordi_aurora','backpack','pocket').ok,true);
 assert.equal(restored.s.inventoryCount('ordi_aurora'),1);
 assert.equal(restored.l.list().find(b=>b.id==='backpack').items.ordi_aurora,undefined);
});

test('a transferred valise preserves the same ID, nested bag and quantities across a save',async()=>{
 const {isContainerGiftText}=await import('../public/player-luggage.js');
 const {createLifeSimulation}=await import('../simulation.mjs');
 const {characters}=await import('../characters.mjs');
 const {parseSaveImport,prepareSaveExport}=await import('../public/save-transfer.js');
 const pos={scene:'street',x:4,z:0},before={version:1,bags:[
  {id:'valise_depart',model:'suitcase',owner:'cindy',items:{pain:2},location:{mode:'hand'}},
  {id:'petit',model:'satchel',owner:'cindy',items:{fruits:1},location:{mode:'nested',parent:'valise_depart'}}
 ]};
 const deps={getPosition:()=>pos,isItem:isTransferableInventoryItem,count:()=>0,moveBag:()=>false,pay:()=>false,knownResident:id=>id==='kael'};
 const l=createPlayerLuggage(before,deps);
 assert.equal(isContainerGiftText('je te donne cette valise avec ce qu’il y a dedans'),true);
 assert.equal(isContainerGiftText('Tu vois où est ma valise ?'),false);
 assert.equal(l.exchangeContainer('valise_depart','kael','give').ok,false);
 assert.equal(l.exchangeContainer('valise_depart','kael','give',{authorized:true}).ok,true);
 assert.equal(l.exchangeContainer('valise_depart','kael','give',{authorized:true}).ok,false);
 assert.equal(l.access('valise_depart'),false);
 assert.equal(l.transfer('fruits','petit','pocket').ok,false);
 assert.ok(!l.carriedIds().includes('valise_depart'));
 assert.deepEqual(l.snapshot().bags.map(b=>b.owner),['pnj:kael','pnj:kael']);
 const sim=createLifeSimulation(characters,null,1000),raw={...sim.snapshot(1000),exploration:{version:1,luggage:l.snapshot()}};
 const imported=parseSaveImport(prepareSaveExport(raw).text).save;
 const restored=createPlayerLuggage(imported.exploration.luggage,deps);
 assert.deepEqual(restored.snapshot(),l.snapshot());
 assert.equal(restored.exchangeContainer('valise_depart','kael','receive',{authorized:true}).ok,true);
 assert.deepEqual(restored.snapshot(),before);
});

test('unavailable, overweight and loan-owned bags fail before changing owner or content',()=>{
 const deps={getPosition:()=>({scene:'street',x:4,z:0}),isItem:isTransferableInventoryItem,count:()=>0,moveBag:()=>false,pay:()=>false,knownResident:id=>id==='kael'};
 const original={version:1,bags:[{id:'heavy',model:'suitcase',owner:'cindy',items:{ferraille:9},location:{mode:'hand'}},
  {id:'loan',model:'backpack',owner:'comptoir',items:{pain:1},location:{mode:'worn'}}]};
 const l=createPlayerLuggage(original,deps);
 for(const request of [['heavy','kael','give'],['loan','kael','give'],['heavy','nouveau','give']]){
  assert.equal(l.exchangeContainer(...request,{authorized:true}).ok,false);
  assert.deepEqual(l.snapshot(),original);
 }
});

test('INV10: a borrowed descendant or cycle cannot change the original valise or its child',()=>{
 const f=fixture({luggage:{version:1,bags:[
  {id:'original',model:'suitcase',owner:'cindy',items:{},location:{mode:'hand'}},
  {id:'pret',model:'satchel',owner:'comptoir',items:{pain:1},location:{mode:'nested',parent:'original'}}
 ]}});
 const before=f.l.snapshot();
 assert.equal(before.bags.length,2);
 assert.match(f.l.exchangeContainer('original','kael','give',{authorized:true}).reason,/empruntés/);
 assert.deepEqual(f.l.snapshot(),before);
 assert.match(f.l.setLocation('original','nested','pret').reason,/descendants/);
 assert.deepEqual(f.l.snapshot(),before);
});

test('INV10: changing a descendant after the offer invalidates the actual game confirmation',async()=>{
 const {readFile}=await import('node:fs/promises');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const piece=game.slice(game.indexOf('function bagOfferScope'),game.indexOf('function offerContainerByText'));
 const all=[
  {id:'valise',owner:'cindy',model:'suitcase',items:{},location:{mode:'hand'}},
  {id:'petit',owner:'cindy',model:'satchel',items:{pain:2},location:{mode:'nested',parent:'valise'}}
 ];
 const n={id:'kael',name:'Kaël'},controls=[];
 let attempts=0;
 const state={containerOffer:{id:'valise',way:'give'},objectExchangeGeneration:1,objectExchange:{open:true},
  explore:{luggage:all,exchangeContainer(){attempts++;return {ok:true};}},objectExchangePossible:()=>true,
  textEl:()=>({}),bagLabel:b=>b.id,describeBag:()=>'',actionButton:(label,click)=>({label,click}),
  renderObjectExchange(){state.objectExchangeGeneration++;},transferNotice:'',relationships:{},
  getRelationship:()=>({repairNeeded:0,trust:100}),cityDirector:{recordPlayerRequest(){}},life:{minute:800},recordResidentLine(){}};
 const render=new Function('env','with(env){'+piece+';return appendBagOffers;}')(state);
 render({append:(...nodes)=>controls.push(...nodes)},n,'give');
 const old=controls.find(b=>b.label==='Confirmer le transfert du bagage');assert.ok(old);
 all[1].items.pain++;
 old.click();assert.equal(attempts,0);assert.match(state.transferNotice,/a changé.*refais l’offre/);
 state.containerOffer={id:'valise',way:'give'};
 controls.length=0;render({append:(...nodes)=>controls.push(...nodes)},n,'give');
 const current=controls.find(b=>b.label==='Confirmer le transfert du bagage');old.click();assert.equal(attempts,0);
 current.click();current.click();assert.equal(attempts,1);
});

test('INV07: a loaned bag stays with its lender on reload and returns only once, when empty',()=>{
 const f=fixture();
 assert.ok(f.l.acquire('satchel',{id:'test-pret',kind:'loan'}).ok);
 assert.ok(f.l.setLocation('test-pret','carry').ok);
 assert.ok(f.l.transfer('pain','pocket','test-pret').ok);
 const r=fixture(JSON.parse(JSON.stringify(f.snapshot()))),before=r.snapshot();
 assert.equal(r.l.list()[0].owner,'comptoir');
 assert.equal(r.l.list()[0].location.mode,'worn');
 assert.match(r.l.exchangeContainer('test-pret','kael','give',{authorized:true}).reason,/t’appartenir/);
 assert.match(r.l.returnLoan('test-pret').reason,/Videz/);
 assert.deepEqual(r.snapshot(),before);
 assert.ok(r.l.transfer('pain','test-pret','pocket').ok);
 assert.ok(r.l.returnLoan('test-pret').ok);
 const after=r.snapshot();
 assert.equal(fixture(after).l.returnLoan('test-pret').ok,false);
 assert.equal(r.l.returnLoan('test-pret').ok,false);
 assert.deepEqual(r.snapshot(),after);
 assert.equal(after.survival.credits,before.survival.credits);
});

test('INV05: a batch either moves the selected quantity or preserves the original bag and pocket',()=>{
 const f=fixture();
 assert.ok(f.l.acquire('satchel').ok);
 const original=f.snapshot();
 const full=f.l.transfer('pain','pocket','satchel',12);
 assert.equal(full.ok,false);assert.match(full.reason,/quantité moindre/);
 assert.deepEqual(f.snapshot(),original);
 assert.equal(f.l.transfer('pain','pocket','satchel',3).quantity,3);
 assert.equal(f.s.inventoryCount('pain'),9);
 assert.equal(f.l.list()[0].items.pain,3);
 const resumed=fixture(JSON.parse(JSON.stringify(f.snapshot())));
 assert.equal(resumed.l.transfer('pain','satchel','pocket',2).quantity,2);
 assert.equal(resumed.s.inventoryCount('pain'),11);
 assert.equal(resumed.l.list()[0].items.pain,1);
 const before=resumed.snapshot();
 assert.equal(resumed.l.transfer('pain','satchel','pocket',2).ok,false);
 assert.deepEqual(resumed.snapshot(),before);
});
