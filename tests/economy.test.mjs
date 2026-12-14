import test from 'node:test';
import assert from 'node:assert/strict';
import {SURVIVAL_VERSION,SURVIVAL_PRODUCTS,SURVIVAL_LIMITS,OWNED_GIFT_ITEMS,RECOVERY_ITEMS,RECOVERY_POINTS,createSurvivalState,createSurvival,advanceSurvival,applySurvivalAction,getSurvivalServices,getSurvivalView,getInventoryItems,getRecoveryPoints} from '../public/survival.js';

const venue=(venueId,deskOpen=true)=>({type:'venue',venueId,authorized:true,serviceState:{venueId,deskOpen,alwaysAvailable:[],label:'Guichet fermé.'}});
const street=point=>({type:'street',authorized:true,x:point.x,z:point.z,...(point.containerId?{binId:point.containerId}:{})});
const collect=(state,point=RECOVERY_POINTS[0],context=street(point))=>applySurvivalAction(state,{type:'collect',pointId:point.id},context);
const carry=(values,extra={})=>({...createSurvivalState(),...extra,inventory:{...createSurvivalState().inventory,...values}});
const emptyNeeds=()=>({...createSurvivalState(),inventory:{},needs:{food:0,water:0,energy:0,toilet:0,hygiene:0}});

test('new games start with no money or jewellery and explicitly fictional basic provisions',()=>{
 const state=createSurvivalState();assert.equal(state.version,SURVIVAL_VERSION);assert.equal(state.credits,0);
 assert.equal(state.inventory.eau,2);assert.equal(state.inventory.pain,2);assert.equal(state.inventory.fruits,1);
 for(const item of RECOVERY_ITEMS)assert.equal(state.inventory[item.id],0);
 assert.deepEqual(state.collectedRecovery,{});assert.equal(getInventoryItems(state).length,3);
 assert.ok(getInventoryItems(state).every(item=>item.category==='provisions'));
 for(const item of RECOVERY_ITEMS.filter(item=>item.category==='bijoux'))assert.match(item.description,/du jeu/);
});

test('v1 migration preserves earned credits, provisions, needs, cooldown and time without granting new loot',()=>{
 const saved={version:1,credits:237,inventory:{eau:8,pain:13,fruits:0,soupe:3,repas:1},needs:{food:37.2,water:88,energy:41,toilet:9,hygiene:97},elapsedMinutes:3520,allowanceDay:0,nextWorkAt:3580,helpCount:9};
 const before=structuredClone(saved),state=createSurvivalState(saved);assert.deepEqual(saved,before);assert.equal(state.version,2);
 for(const key of ['credits','needs','elapsedMinutes','nextWorkAt','helpCount'])assert.deepEqual(state[key],saved[key]);
 for(const item of SURVIVAL_PRODUCTS)assert.equal(state.inventory[item.id],saved.inventory[item.id]??0);
 for(const item of RECOVERY_ITEMS)assert.equal(state.inventory[item.id],0);
 assert.deepEqual(createSurvivalState(JSON.parse(JSON.stringify(state))),state);
 assert.equal(createSurvivalState({...saved,credits:0}).credits,0);assert.equal(createSurvivalState({...saved,inventory:{}}).inventory.pain,0);
});

test('malformed and extreme saves cannot introduce negative, nonfinite or unknown money and inventory',()=>{
 for(const version of [1,2])for(const credits of [-1,-500,NaN,Infinity,-Infinity,'900',null,undefined])assert.equal(createSurvivalState({version,credits}).credits,0);
 assert.equal(createSurvivalState({version:2,credits:1e30}).credits,SURVIVAL_LIMITS.credits);
 assert.equal(createSurvivalState({version:2,credits:6.9}).credits,6);
 const state=createSurvivalState({version:2,inventory:{canette:Infinity,bouteille:-9,bracelet:999,pain:999,bogus:200,composant:2.8},collectedRecovery:{canette_cafe:99999999,bogus:1,bracelet_dons:NaN},elapsedMinutes:5});
 assert.equal(state.inventory.canette,0);assert.equal(state.inventory.bouteille,0);assert.equal(state.inventory.bracelet,5);assert.equal(state.inventory.pain,20);assert.equal(state.inventory.composant,2);
 assert.equal(Object.hasOwn(state.inventory,'bogus'),false);assert.deepEqual(state.collectedRecovery,{canette_cafe:0});
 assert.deepEqual(createSurvivalState({version:999,credits:100,inventory:{bracelet:1}}),createSurvivalState());
 const count=Object.keys(state.inventory).length;assert.equal(count,SURVIVAL_PRODUCTS.length+RECOVERY_ITEMS.length+OWNED_GIFT_ITEMS.length);
 assert.ok(Object.values(state.inventory).reduce((a,b)=>a+b,0)<=190);
});

test('passing active days, sleeping or reloading never pays an automatic allowance',()=>{
 for(const credits of [0,17,9999]){
  let state={...createSurvivalState(),credits};for(let i=0;i<5;i++)state=advanceSurvival(state,1440);
  assert.equal(state.credits,credits);assert.equal(createSurvivalState(state).credits,credits);
  const sleep=applySurvivalAction({...state,needs:{...state.needs,energy:0}},{type:'sleep'},venue('place',false));assert.ok(sleep.ok);assert.equal(sleep.state.credits,credits);
 }
 assert.ok(!('allowanceIn' in getSurvivalView(createSurvivalState())));
});

test('collection needs the actual nearby street position and never accepts arbitrary points or quantities',()=>{
 const state=createSurvivalState(),point=RECOVERY_POINTS[0],before=structuredClone(state);
 for(const context of [{},null,street({...point,x:point.x+2.81}),{...street(point),x:NaN},{...street(point),z:Infinity},{...street(point),x:String(point.x)},{...street(point),authorized:false},{...street(point),type:'venue'},{...street(point),type:'apartment'}]){const result=collect(state,point,context);assert.equal(result.ok,false);assert.deepEqual(result.state,state);}
 for(const pointId of ['invented','__proto__','toString',null])assert.equal(applySurvivalAction(state,{type:'collect',pointId},street(point)).ok,false);
 assert.equal(applySurvivalAction(state,{type:'collect',pointId:point.id,quantity:99},street(point)).ok,false);
 const result=collect(state,point,street({...point,x:point.x+2.7}));assert.ok(result.ok);assert.equal(result.minutesSpent,3);assert.equal(result.state.inventory[point.itemId],point.quantity);assert.equal(result.state.credits,0);assert.ok(result.state.needs.water<state.needs.water);assert.deepEqual(state,before);
});

test('every pickup is fixed, daily or unique, and duplicate clicks and save reloads do not duplicate loot',()=>{
 assert.equal(new Set(RECOVERY_POINTS.map(point=>point.id)).size,RECOVERY_POINTS.length);
 for(const point of RECOVERY_POINTS){
  if(point.itemId==='canette')assert.ok(Math.abs(point.x)>9.2,'no can is left on the road');
  else assert.ok(Math.abs(point.x)<=7);
  assert.ok(point.z>=-95&&point.z<=25);assert.ok(Math.hypot(point.x,point.z+32)>5);
  assert.ok(RECOVERY_ITEMS.some(item=>item.id===point.itemId));
  const first=collect(createSurvivalState(),point);assert.ok(first.ok);
  let state=createSurvivalState(JSON.parse(JSON.stringify(first.state)));for(let i=0;i<30;i++){const repeat=collect(state,point);assert.equal(repeat.ok,false);state=repeat.state;}
  assert.equal(state.inventory[point.itemId],point.quantity);assert.equal(Object.keys(state.collectedRecovery).length,1);
  const later=advanceSurvival(state,1440),next=collect(later,point);assert.equal(next.ok,point.repeat==='daily');
  assert.equal(next.state.inventory[point.itemId],point.quantity*(point.repeat==='daily'?2:1));
 }
});

test('day boundary and a full stack cannot consume a pickup or permit instant duplicate loot',()=>{
 const point=RECOVERY_POINTS[0],nearMidnight={...createSurvivalState(),elapsedMinutes:1439};
 const first=collect(nearMidnight,point);assert.equal(first.state.elapsedMinutes,1442);assert.equal(first.state.collectedRecovery[point.id],1);assert.equal(collect(first.state,point).ok,false);
 const full=carry({[point.itemId]:19}),failed=collect(full,point);assert.equal(failed.ok,false);assert.deepEqual(failed.state,full);assert.equal(getRecoveryPoints(full).find(p=>p.id===point.id).full,true);
 const sold=applySurvivalAction(full,{type:'deposit',itemId:point.itemId,quantity:3},venue('consigne',false));assert.ok(sold.ok);assert.ok(collect(sold.state,point).ok);
 const complete={...createSurvivalState(),collectedRecovery:Object.fromEntries(RECOVERY_POINTS.map(p=>[p.id,0]))};assert.equal(getRecoveryPoints(complete).filter(p=>p.available).length,0);
});

test('deposit is autonomous only at authorized real bins, even when the human desk is closed',()=>{
 const state=carry({canette:5,bouteille:2});
 for(const id of ['consigne','epicerie','gare','marche']){const context=venue(id,false),result=applySurvivalAction(state,{type:'deposit',itemId:'canette',quantity:3},context);assert.ok(getSurvivalServices(context).deposit);assert.ok(result.ok);assert.equal(result.state.credits,3);assert.equal(result.state.inventory.canette,2);assert.equal(result.minutesSpent,0);}
 for(const context of [{},venue('pawnshop'),venue('place'),{...venue('consigne'),type:'lobby'},{...venue('consigne'),authorized:false}])assert.equal(applySurvivalAction(state,{type:'deposit',itemId:'canette'},context).ok,false);
 const bottle=applySurvivalAction(state,{type:'deposit',itemId:'bouteille',quantity:2},venue('consigne',false));assert.equal(bottle.state.credits,4);assert.equal(bottle.state.inventory.bouteille,0);
 for(const itemId of ['pain','eau','bracelet','ferraille','bogus','__proto__'])assert.equal(applySurvivalAction(state,{type:'deposit',itemId},venue('consigne')).ok,false);
});

test('pawn sales require the entered shop and a currently open staffed desk, then remove the item once',()=>{
 const state=carry({bracelet:1,ferraille:4,composant:2}),before=structuredClone(state);
 for(const context of [{},venue('epicerie'),venue('consigne'),venue('pawnshop',false),{...venue('pawnshop'),authorized:false},{...venue('pawnshop'),type:'street'},{type:'venue',venueId:'pawnshop',authorized:true},{...venue('pawnshop',false),serviceState:{deskOpen:false,alwaysAvailable:['sell']}}])assert.equal(applySurvivalAction(state,{type:'sell',itemId:'bracelet'},context).ok,false);
 const result=applySurvivalAction(state,{type:'sell',itemId:'bracelet'},venue('pawnshop'));assert.ok(result.ok);assert.equal(result.state.credits,9);assert.equal(result.state.inventory.bracelet,0);assert.equal(applySurvivalAction(result.state,{type:'sell',itemId:'bracelet'},venue('pawnshop')).ok,false);assert.deepEqual(state,before);
 const materials=applySurvivalAction(result.state,{type:'sell',itemId:'ferraille',quantity:3},venue('pawnshop'));assert.equal(materials.state.credits,15);assert.equal(materials.state.inventory.ferraille,1);
 for(const itemId of ['pain','eau','canette','bouteille','bogus','toString'])assert.equal(applySurvivalAction(state,{type:'sell',itemId},venue('pawnshop')).ok,false);
});

test('invalid quantities, insufficient stock, credit overflow and repeated withdrawals are atomic',()=>{
 for(const [type,itemId,place]of [['deposit','canette','consigne'],['sell','composant','pawnshop']]){
  const state=carry({[itemId]:3});for(const quantity of [0,-1,1.5,NaN,Infinity,'1',null,4,9999]){const result=applySurvivalAction(state,{type,itemId,quantity},venue(place));assert.equal(result.ok,false);assert.deepEqual(result.state,state);}
  const capped={...state,credits:9999};assert.deepEqual(applySurvivalAction(capped,{type,itemId},venue(place)).state,capped);
  const result=applySurvivalAction(state,{type,itemId,quantity:3,price:99999,gain:99999},venue(place));assert.ok(result.ok);assert.equal(result.state.inventory[itemId],0);
  let after=result.state;for(let i=0;i<50;i++)after=applySurvivalAction(after,{type,itemId},venue(place)).state;assert.deepEqual(after,result.state);
 }
 const exact=applySurvivalAction(carry({canette:1},{credits:9998}),{type:'deposit',itemId:'canette'},venue('consigne'));assert.ok(exact.ok);assert.equal(exact.state.credits,9999);
 const noLoss=carry({bouteille:1},{credits:9998});assert.deepEqual(applySurvivalAction(noLoss,{type:'deposit',itemId:'bouteille'},venue('consigne')).state,noLoss);
});

test('zero money becomes earned money then a real provision through both recovery and small work',()=>{
 const fresh=createSurvivalState();assert.equal(applySurvivalAction(fresh,{type:'buy',itemId:'pain'},venue('epicerie')).ok,false);
 const picked=collect(fresh),paid=applySurvivalAction(picked.state,{type:'deposit',itemId:'canette',quantity:2},venue('consigne',false));assert.ok(paid.ok);assert.equal(paid.state.credits,2);
 const purchase=applySurvivalAction(paid.state,{type:'buy',itemId:'pain'},venue('epicerie'));assert.ok(purchase.ok);assert.equal(purchase.state.credits,0);assert.equal(purchase.state.inventory.pain,3);
 const working=applySurvivalAction(fresh,{type:'work'},venue('atelier'));assert.ok(working.ok);assert.equal(working.state.credits,6);assert.equal(working.minutesSpent,45);
 const meal=applySurvivalAction(working.state,{type:'buy',itemId:'repas'},venue('cantine'));assert.ok(meal.ok);assert.equal(meal.state.credits,0);assert.equal(meal.state.inventory.repas,1);
});

test('work needs an open real venue, energy and lived cooldown; no click farming or clock saturation loophole',()=>{
 const fresh=createSurvivalState();for(const context of [{},venue('place'),venue('atelier',false),{type:'venue',venueId:'atelier',authorized:true},{...venue('fabrique'),authorized:false}])assert.equal(applySurvivalAction(fresh,{type:'work'},context).ok,false);
 const first=applySurvivalAction(fresh,{type:'work'},venue('fabrique'));let state=first.state;for(let i=0;i<100;i++)state=applySurvivalAction(state,{type:'work'},venue('fabrique')).state;assert.deepEqual(state,first.state);
 assert.equal(getSurvivalView(state).workAvailableIn,120);assert.equal(applySurvivalAction(advanceSurvival(state,119),{type:'work'},venue('atelier')).ok,false);assert.equal(applySurvivalAction(advanceSurvival(state,120),{type:'work'},venue('atelier')).ok,true);
 assert.equal(applySurvivalAction({...fresh,elapsedMinutes:1e8},{type:'work'},venue('atelier')).ok,false);
 assert.equal(applySurvivalAction({...fresh,needs:{...fresh.needs,energy:1}},{type:'work'},venue('atelier')).ok,false);
});

test('free refuge prevents every zero-credit dead end without generating saleable items or money',()=>{
 let state=emptyNeeds();for(const action of ['aid','sleep','refill','toilet','wash']){const result=applySurvivalAction(state,{type:action},venue('place',false));assert.ok(result.ok,action);state=result.state;assert.equal(state.credits,0);}
 for(const value of Object.values(state.needs))assert.ok(value>=55);for(const item of RECOVERY_ITEMS)assert.equal(state.inventory[item.id],0);
 assert.ok(state.inventory.eau>=2);assert.ok(state.inventory.pain>=1);assert.equal(getSurvivalView(state).moveMultiplier,1);
 const job=applySurvivalAction(state,{type:'work'},venue('atelier'));assert.ok(job.ok);assert.equal(job.state.credits,6);
 const initial=emptyNeeds();for(const action of ['aid','sleep','refill','toilet','wash'])assert.equal(applySurvivalAction(initial,{type:action},{...venue('place',false),authorized:false}).ok,false);
});

test('pure views, session snapshots and reloads retain bounded recovery inventory and collected points',()=>{
 const survival=createSurvival(),point=RECOVERY_POINTS.find(p=>p.repeat==='once');survival.act({type:'collect',pointId:point.id},street(point));const snapshot=survival.snapshot(),before=structuredClone(snapshot);
 const item=getInventoryItems(snapshot).find(item=>item.id===point.itemId);assert.equal(item.count,1);assert.equal(item.category,'bijoux');assert.ok(item.sellValue>0);assert.equal(getRecoveryPoints(snapshot).find(p=>p.id===point.id).available,false);
 const loaded=createSurvival(JSON.parse(JSON.stringify(snapshot)));assert.deepEqual(loaded.snapshot(),snapshot);assert.equal(loaded.act({type:'collect',pointId:point.id},street(point)).ok,false);
 getSurvivalView(snapshot);getRecoveryPoints(snapshot);getInventoryItems(snapshot);assert.deepEqual(snapshot,before);
 for(const row of [...RECOVERY_ITEMS,...RECOVERY_POINTS])assert.ok(Object.isFrozen(row));
});

test('valise de départ : coordonnées réelles, 40 crédits et trois provisions, une fois même après rechargement',async()=>{
 const {STARTER_POINT,getArrivalCase}=await import('../public/survival.js');
 const start=createSurvivalState(),point=STARTER_POINT;
 assert.equal(getArrivalCase(start).available,true);
 assert.equal(collect(start,point,street({...point,z:point.z-12})).ok,false);
 const r=collect(start,point);assert.ok(r.ok);assert.equal(r.state.credits,40);
 for(const key of ['eau','pain','fruits'])assert.equal(r.state.inventory[key],start.inventory[key]+1);
 const loaded=createSurvivalState(JSON.parse(JSON.stringify(r.state)));
 assert.equal(getArrivalCase(loaded).available,false);assert.equal(collect(loaded,point).ok,false);
});

test('ancien départ déjà encaissé : complément unique de 22, sans remettre les provisions ni remplacer le solde',async()=>{
 const old={version:2,credits:5,inventory:{pain:0,fruits:0,eau:0},elapsedMinutes:1800,collectedRecovery:{valise_depart:0}};
 const upgraded=createSurvival(old).snapshot();
 assert.equal(upgraded.credits,27);
 assert.equal(upgraded.starterCredit40,true);
 assert.equal(upgraded.elapsedMinutes,1800);
 assert.equal(upgraded.inventory.pain,0);
 assert.equal(upgraded.inventory.eau,0);
 assert.equal(upgraded.inventory.fruits,0);
 assert.equal(createSurvival(JSON.parse(JSON.stringify(upgraded))).snapshot().credits,27);
 assert.equal(createSurvival({...upgraded,credits:0}).snapshot().credits,0);
 assert.equal(createSurvival({...old,credits:9990}).snapshot().credits,9999);
});

test('an already resumed legacy restart receives its missing allowance, not a duplicate payment',()=>{
 const resetOld={version:2,credits:7,collectedRecovery:{valise_depart:0},starterCredit40:true,inventory:{pain:0}};
 const upgraded=createSurvival(resetOld,{legacyRestartCase:true}).snapshot();
 assert.equal(upgraded.credits,47);
 assert.equal(createSurvival(upgraded,{legacyRestartCase:true}).snapshot().credits,47);
 assert.equal(createSurvival({...upgraded,credits:0},{legacyRestartCase:true}).snapshot().credits,0);
 assert.equal(upgraded.inventory.pain,0);
});
