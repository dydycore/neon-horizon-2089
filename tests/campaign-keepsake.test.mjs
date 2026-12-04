import test from 'node:test';
import assert from 'node:assert/strict';
import {createCampaignState,advanceCampaign,getCampaignView} from '../campaign.mjs';
import {getWorldConsequences} from '../world-consequences.mjs';
import {KEEPSAKE_ITEMS,RECOVERY_ITEMS,SURVIVAL_PRODUCTS,createSurvivalState,createSurvival,getInventoryItems,applySurvivalAction,advanceSurvival} from '../public/survival.js';
import {prepareSaveExport,parseSaveImport,summarizeSave,SaveTransferError} from '../public/save-transfer.js';

const copy=value=>JSON.parse(JSON.stringify(value));
const venue=venueId=>({type:'venue',venueId,authorized:true,serviceState:{venueId,deskOpen:true,alwaysAvailable:[]}});
const ordinaryItems=[...SURVIVAL_PRODUCTS,...RECOVERY_ITEMS.filter(item=>item.category!=='souvenirs')];
function campaignAtMarket(choiceId){
 let campaign=createCampaignState();
 while(campaign.stage<5){
  const view=getCampaignView(campaign),goal=view.objectives.find(item=>!item.done);
  campaign=advanceCampaign(campaign,goal.pointId?{type:'inspect',pointId:goal.pointId}:{type:'choose',choiceId:'trace_local'});
  assert.equal(campaign.lastEvent.accepted,true);
 }
 campaign=advanceCampaign(campaign,{type:'inspect',pointId:'travel_keepsake'});
 if(choiceId)campaign=advanceCampaign(campaign,{type:'choose',choiceId});
 return campaign;
}
function fixture(survival,campaign=campaignAtMarket(survival.keepsakeChoice)){
 return {version:1,minute:1100,residents:[{id:'kael',credits:118}],exploration:{version:1,campaign,survival}};
}
function assertOrdinaryUnchanged(before,after){
 for(const item of ordinaryItems)assert.equal(after.inventory[item.id]||0,before.inventory[item.id]||0,item.id);
 for(const field of ['credits','needs','elapsedMinutes','helpCount','nextWorkAt','collectedRecovery','claimedGifts','objectProgress','repeatableProgress'])assert.deepEqual(after[field],before[field],field);
}

test('all three canonical market choices insert exactly one inert fictional souvenir',()=>{
 assert.equal(KEEPSAKE_ITEMS.length,3);assert.ok(Object.isFrozen(KEEPSAKE_ITEMS));
 for(const item of KEEPSAKE_ITEMS){
  assert.ok(Object.isFrozen(item));assert.equal(item.maxStack,1);assert.equal(item.sellValue,0);assert.equal(item.depositValue,0);assert.equal(item.effects,undefined);assert.match(item.description,/fictif du jeu/);
  const campaign=campaignAtMarket(item.choiceId),canonical=createCampaignState(campaign),consequence=getWorldConsequences(canonical);
  assert.equal(consequence.keepsake.choiceId,item.choiceId);assert.equal(consequence.keepsake.id,item.id);assert.equal(consequence.keepsake.label,item.name);
  const survival=createSurvival(),before=survival.snapshot(),result=survival.syncKeepsake(consequence.keepsake.choiceId),after=survival.snapshot();
  assert.equal(result.ok,true);assert.equal(result.changed,true);assert.equal(result.itemId,item.id);
  assert.equal(after.version,2);assert.equal(after.keepsakeChoice,item.choiceId);assert.equal(after.inventory[item.id],1);
  assert.equal(KEEPSAKE_ITEMS.reduce((sum,other)=>sum+after.inventory[other.id],0),1);assertOrdinaryUnchanged(before,after);
  const visible=getInventoryItems(after).filter(row=>row.category==='souvenirs');assert.equal(visible.length,1);assert.equal(visible[0].id,item.id);assert.equal(visible[0].count,1);
  const save=fixture(after,canonical),summary=summarizeSave(save);assert.equal(summary.inventory.find(row=>row.id===item.id).name,item.name);
 }
});

test('legacy v1 and v2 saves migrate the earlier canonical choice without money or provision reset',()=>{
 for(const version of [1,2])for(const item of KEEPSAKE_ITEMS){
  const saved={version,credits:237,inventory:{eau:8,pain:13,fruits:0,soupe:3,repas:1,bracelet:2,canette:4},needs:{food:37.2,water:88,energy:41,toilet:9,hygiene:97},elapsedMinutes:3520,allowanceDay:0,nextWorkAt:3580,helpCount:9,collectedRecovery:{canette_cafe:1},claimedGifts:{kael:true},objectProgress:{repair_lamp:3}};
  const campaign=campaignAtMarket(item.choiceId),source=fixture(saved,campaign),before=copy(source),parsed=parseSaveImport(JSON.stringify(source));
  assert.deepEqual(parsed.save,source,'inspection alone never migrates or grants');assert.deepEqual(source,before);
  const survival=createSurvival(parsed.save.exploration.survival),normalized=survival.snapshot();
  assert.equal(normalized.credits,237);assert.equal(normalized.inventory.pain,13);assert.equal(normalized.inventory.bracelet,2);assert.equal(normalized.keepsakeChoice,null);
  for(const souvenir of KEEPSAKE_ITEMS)assert.equal(normalized.inventory[souvenir.id],0);
  const choice=getWorldConsequences(createCampaignState(parsed.save.exploration.campaign)).keepsake.choiceId;
  assert.equal(survival.syncKeepsake(choice).changed,true);assertOrdinaryUnchanged(normalized,survival.snapshot());
  assert.deepEqual(survival.snapshot().needs,saved.needs);assert.equal(survival.snapshot().inventory[item.id],1);
  assert.equal(survival.syncKeepsake(choice).changed,false);
 }
});

test('repeat clicks, reloads and repeated export/import never duplicate or switch the souvenir',()=>{
 for(const item of KEEPSAKE_ITEMS){
  let survival=createSurvival({...createSurvivalState(),credits:382});survival.syncKeepsake(item.choiceId);
  const before=survival.snapshot();
  for(let i=0;i<12;i++){
   const result=survival.syncKeepsake(item.choiceId);assert.equal(result.ok,true);assert.equal(result.changed,false);
   for(const other of KEEPSAKE_ITEMS.filter(other=>other!==item)){assert.equal(survival.syncKeepsake(other.choiceId).ok,false);assert.deepEqual(survival.snapshot(),before);}
   const source=fixture(survival.snapshot()),exported=prepareSaveExport(source,{exportedAt:0}),imported=parseSaveImport(exported.text);
   assert.deepEqual(imported.save,source);survival=createSurvival(imported.save.exploration.survival);
   assert.equal(survival.syncKeepsake(item.choiceId).changed,false);assert.deepEqual(survival.snapshot(),before);
  }
 }
});

test('absent canonical choice and unknown choices cannot add items or reset the previous choice',()=>{
 const forged=createCampaignState({version:1,stage:9,choices:{something_to_carry:'carry_thread'}});
 assert.equal(getWorldConsequences(forged).keepsake,null);
 for(const survival of [createSurvival(),createSurvival({...createSurvivalState(),keepsakeChoice:'carry_cup',inventory:{souvenir_bol:1}})]){
  const before=survival.snapshot();assert.equal(survival.syncKeepsake(null).changed,false);
  for(const choice of ['',undefined,'unknown','souvenir_fil','__proto__','constructor','toString',0,{},['carry_cup']]){
   const result=survival.syncKeepsake(choice);assert.equal(result.ok,false);assert.equal(result.changed,false);assert.deepEqual(survival.snapshot(),before);
  }
 }
});

test('souvenirs cannot be consumed, sold, deposited, bought or granted through ordinary actions',()=>{
 for(const item of KEEPSAKE_ITEMS){
  const survival=createSurvival({...createSurvivalState(),credits:97});survival.syncKeepsake(item.choiceId);
  const before=survival.snapshot();
  for(const [type,venueId]of [['consume','place'],['sell','pawnshop'],['deposit','consigne'],['buy','marche'],['collect','marche'],['syncKeepsake','marche']]){
   const result=applySurvivalAction(before,{type,itemId:item.id,pointId:item.id,choiceId:item.choiceId},venue(venueId));
   assert.equal(result.ok,false,type);assert.deepEqual(result.state,before,type);
  }
  const later=advanceSurvival(before,1440);assert.equal(later.inventory[item.id],1);assert.equal(later.keepsakeChoice,item.choiceId);assert.equal(later.credits,before.credits);
 }
});

test('strict import and export reject unknown, duplicate, fractional and conflicting souvenirs',()=>{
 const rejects=survival=>{
  const source=fixture(survival);
  assert.throws(()=>parseSaveImport(JSON.stringify(source)),error=>error instanceof SaveTransferError&&error.code==='INVALID_SAVE');
  assert.throws(()=>prepareSaveExport(source),error=>error instanceof SaveTransferError&&error.code==='INVALID_SAVE');
 };
 for(const keepsakeChoice of ['unknown','souvenir_fil','__proto__',0,{},['carry_thread']])rejects({...createSurvivalState(),keepsakeChoice});
 for(const item of KEEPSAKE_ITEMS)for(const count of [-1,.5,2,100])rejects({...createSurvivalState(),keepsakeChoice:item.choiceId,inventory:{[item.id]:count}});
 rejects({...createSurvivalState(),inventory:{souvenir_invente:1}});
 rejects({...createSurvivalState(),keepsakeChoice:'carry_thread',inventory:{souvenir_fil:1,souvenir_bol:1}});
 rejects({...createSurvivalState(),keepsakeChoice:'carry_cup',inventory:{souvenir_fil:1}});
 rejects({...createSurvivalState(),keepsakeChoice:null,inventory:{souvenir_fil:1}});
});

test('an existing lone souvenir without a marker retains its one-time choice across normalization',()=>{
 for(const item of KEEPSAKE_ITEMS){
  const saved={version:2,credits:52,inventory:{eau:4,pain:0,[item.id]:1}},parsed=parseSaveImport(JSON.stringify(fixture(saved,campaignAtMarket(item.choiceId))));
  const survival=createSurvival(parsed.save.exploration.survival);assert.equal(survival.snapshot().keepsakeChoice,item.choiceId);assert.equal(survival.syncKeepsake(item.choiceId).changed,false);
  for(const other of KEEPSAKE_ITEMS.filter(other=>other!==item))assert.equal(survival.syncKeepsake(other.choiceId).ok,false);
  assert.equal(survival.snapshot().credits,52);assert.equal(survival.snapshot().inventory.eau,4);assert.equal(survival.snapshot().inventory.pain,0);
 }
 const malformed=createSurvivalState({version:2,credits:79,inventory:{pain:4,souvenir_fil:999,souvenir_bol:1}});
 assert.equal(malformed.credits,79);assert.equal(malformed.inventory.pain,4);assert.equal(KEEPSAKE_ITEMS.reduce((sum,item)=>sum+malformed.inventory[item.id],0),0);
});
