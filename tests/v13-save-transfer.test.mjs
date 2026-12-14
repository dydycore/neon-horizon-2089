import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareSaveExport,parseSaveImport,summarizeSave,SaveTransferError} from '../public/save-transfer.js';
import {NARRATIVE_POINTS,createNarrativeState,advanceNarrative,getNarrativeView,validateNarrativeState} from '../narrative-world.mjs';
import {createRelationships,applyRelationshipExperience,getRelationship} from '../relationships.mjs';
import {createExperiences,recordExperience,getExperienceView} from '../experiences.mjs';

const stamp=Date.UTC(2026,10,10,12,30),copy=value=>JSON.parse(JSON.stringify(value));
const context={campaign:{inspected:['arrival_map','civic_clock','sky_register','threshold_plate','maintenance_scan','welcome_record','boot_log','split_record','case_review','trace_ledger','withdrawn_voice']}};
const actionIds=['sort_parts','repair_radio','cook_meal','grow_planter'];
const venues={sort_parts:'atelier',repair_radio:'atelier',cook_meal:'cantine',grow_planter:'jardin'};
const signal=(npcId,activityId,cycle=1)=>({type:'relationship',id:`shared:${npcId}:${activityId}`,npcId,activityId,cycle,venueId:venues[activityId],day:3});
const baseSave=()=>({version:1,minute:1947,residents:[{id:'kael',credits:237}]});
const saveWithNarrative=narrative=>({...baseSave(),exploration:{version:1,narrative}});
const imported=save=>parseSaveImport(JSON.stringify(save)).save;
const roundTrip=save=>parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text).save;
const rejects=save=>{
 const check=error=>error instanceof SaveTransferError&&error.code==='INVALID_SAVE';
 assert.throws(()=>imported(save),check);
 assert.throws(()=>prepareSaveExport(save,{exportedAt:stamp}),check);
};

function notebookSnapshots(){
 let state=createNarrativeState();const snapshots=[copy(state)];
 const advance=event=>{state=advanceNarrative(state,event,context);snapshots.push(copy(state));};
 for(const point of NARRATIVE_POINTS)advance({type:'inspect',pointId:point.id});
 const hypotheses=NARRATIVE_POINTS.filter(point=>point.kind==='hypothesis').map(point=>point.id);
 for(let i=0;i<hypotheses.length;i++)for(const other of hypotheses.slice(i+1))advance({type:'compare',hypothesisIds:[hypotheses[i],other]});
 for(const hypothesisId of hypotheses)advance({type:'corroborate',hypothesisId});
 for(const recording of ['none','local']){
  advance({type:'choose',choiceId:'record:'+recording});
  for(const guide of ['iris','orion','private'])advance({type:'choose',choiceId:'guide:'+guide});
 }
 advance({type:'inspect',pointId:'nw_pause'}); // A repeated event remains valid.
 advance({type:'choose',choiceId:'not_a_choice'}); // A refused event remains valid.
 return snapshots;
}

function fixture(){
 let relationships=createRelationships({version:1,npcs:{
  kael:{trust:74,interactionCount:9,respectfulCount:9,apartmentInvited:true,invitedVenueIds:['atelier_reversible']},
  iris:{trust:42,interactionCount:2,respectfulCount:2}
 }});
 for(const activityId of actionIds)relationships=applyRelationshipExperience(relationships,signal('kael',activityId)).state;
 relationships=applyRelationshipExperience(relationships,signal('iris','grow_planter')).state;
 return {...saveWithNarrative(notebookSnapshots().at(-1)),relationships};
}

test('v13 canonical notebook and action receipts roundtrip without modifying any state',()=>{
 const save=fixture(),before=copy(save),download=prepareSaveExport(save,{exportedAt:stamp}),restored=parseSaveImport(download.text);
 assert.deepEqual(restored.save,save);assert.deepEqual(save,before);assert.equal(restored.legacy,false);
 assert.deepEqual(getNarrativeView(restored.save.exploration.narrative,context),getNarrativeView(save.exploration.narrative,context));
 assert.deepEqual(restored.save.relationships.npcs.kael.sharedActions,actionIds);
 assert.deepEqual(restored.save.relationships.npcs.iris.sharedActions,['grow_planter']);
 assert.equal(restored.save.relationships.npcs.kael.apartmentInvited,true);
 assert.deepEqual(restored.save.relationships.npcs.kael.invitedVenueIds,['atelier_reversible']);
 assert.equal(restored.save.residents[0].credits,237);
 assert.deepEqual(summarizeSave(restored.save),download.summary);
 restored.save.relationships.npcs.kael.sharedActions.pop();restored.save.exploration.narrative.inspected.pop();
 assert.deepEqual(save,before);
});

test('every generated notebook stage matches its authoritative validator and survives transfer',()=>{
 for(const narrative of notebookSnapshots()){
  assert.equal(validateNarrativeState(narrative),true);
  const save=saveWithNarrative(narrative);assert.deepEqual(roundTrip(save),save);
 }
 const full=notebookSnapshots().at(-1);
 assert.equal(full.inspected.length,11);assert.ok(full.inspected.includes('nw_water'));assert.equal(full.comparisons.length,6);assert.equal(full.corroborated.length,4);
 const boundary=copy(full);boundary.lastEvent.notice='x'.repeat(200);
 assert.equal(validateNarrativeState(boundary),true);assert.deepEqual(roundTrip(saveWithNarrative(boundary)).exploration.narrative,boundary);
});

test('legacy and partial saves remain byte-equivalent and optional v13 sections are never added',()=>{
 const saves=[baseSave(),{...baseSave(),relationships:{version:1,npcs:{}}},{...baseSave(),relationships:{version:1,npcs:{kael:{trust:37}}}},{...baseSave(),exploration:{version:1}},{...baseSave(),relationships:{version:1,npcs:{kael:{sharedActions:[]}}}}];
 const legacy=fixture();delete legacy.exploration.narrative;
 for(const npc of Object.values(legacy.relationships.npcs))delete npc.sharedActions;
 saves.push(legacy);
 for(const save of saves){
  const original=JSON.stringify(save);
  assert.equal(JSON.stringify(imported(save)),original);assert.equal(JSON.stringify(roundTrip(save)),original);
  assert.equal(JSON.stringify(save),original);assert.equal(roundTrip(save).exploration?.narrative,undefined);
 }
 const migrated=createRelationships(roundTrip(legacy).relationships);
 for(const [npcId,npc] of Object.entries(legacy.relationships.npcs)){
  assert.equal(migrated.npcs[npcId].trust,npc.trust);
  assert.deepEqual(migrated.npcs[npcId].sharedActions,[]);
  assert.equal(migrated.npcs[npcId].apartmentInvited,npc.apartmentInvited);
  assert.deepEqual(migrated.npcs[npcId].invitedVenueIds,npc.invitedVenueIds);
 }
});

test('sharedActions permits only four distinct canonical action IDs, never prose or forged grants',()=>{
 for(const actions of [[],...actionIds.map(id=>[id]),actionIds,[...actionIds].reverse()]){
  const save={...baseSave(),relationships:{version:1,npcs:{kael:{trust:37,sharedActions:actions}}}};
  assert.deepEqual(roundTrip(save),save);
 }
 for(const actions of [null,{},'repair_radio',[1],[null],['unknown'],['Repair_Radio'],['repair_radio '],['Kael witnessed a repair'],['repair_radio','repair_radio'],[...actionIds,'repair_radio'],[{activityId:'repair_radio',trustDelta:99}]]){
  const save=fixture();save.relationships.npcs.kael.sharedActions=actions;rejects(save);
 }
 for(const field of ['text','memories','trustDelta','invitation','source']){
  const save=fixture();save.relationships.npcs.kael[field]='invented private history';rejects(save);
 }
});

test('unknown notebook prose and noncanonical records fail instead of being silently sanitized',()=>{
 const invalid=[];
 const change=mutate=>{const narrative=copy(notebookSnapshots().at(-1));mutate(narrative);invalid.push(narrative);};
 for(const field of ['journal','notes','text','context','source','npcMemories','past','apiConfig'])change(n=>n[field]='invented private history');
 for(const field of ['version','inspected','comparisons','corroborated','choices','lastEvent'])change(n=>delete n[field]);
 for(const field of ['inspected','comparisons','corroborated']){
  for(const value of [null,{},'not an array',[42]])change(n=>n[field]=value);
  change(n=>n[field].push(n[field][0]));
 }
 change(n=>n.inspected.push('not_a_point'));
 change(n=>n.inspected=n.inspected.filter(id=>id!=='nw_date'));
 change(n=>n.comparisons=['nw_route:nw_date']); // A sorted pair is canonical.
 change(n=>n.comparisons=['nw_date:nw_date']);
 change(n=>n.comparisons=['nw_chime:nw_sign']);
 change(n=>n.comparisons=['nw_date:nw_route:nw_gap']);
 change(n=>n.comparisons=[]); // Corroboration must have its comparison.
 change(n=>n.corroborated=['nw_chime']);
 change(n=>n.choices={recording:'record:local',guide:null});
 change(n=>n.choices={recording:'local',guide:'nova'});
 change(n=>n.choices={recording:null,guide:'iris'});
 change(n=>n.choices={recording:'local'});
 change(n=>n.choices={guide:'iris',recording:'local'}); // Authoritative canonical key order.
 change(n=>n.choices.recipient='everyone');
 change(n=>n.choices.recording='Share every conversation');
 change(n=>n.inspected=n.inspected.filter(id=>id!=='nw_pause'));
 change(n=>n.inspected=n.inspected.filter(id=>id!=='nw_shade'));
 change(n=>n.lastEvent.text='invented private history');
 change(n=>n.lastEvent.notice='x'.repeat(201));
 change(n=>n.lastEvent.notice={text:'not text'});
 change(n=>n.lastEvent.accepted=1);
 change(n=>n.lastEvent.changed='true');
 change(n=>delete n.lastEvent.notice);
 invalid.push(null,[],{},'invented private history');
 for(const narrative of invalid){
  assert.equal(validateNarrativeState(narrative),false,JSON.stringify(narrative));
  rejects(saveWithNarrative(narrative));
 }
});

test('future notebook versions fail explicitly and keep supplied data unchanged',()=>{
 for(const version of [0,2,999,'1',null]){
  const save=saveWithNarrative({...createNarrativeState(),version}),before=copy(save);
  assert.equal(validateNarrativeState(save.exploration.narrative),false);
  for(const operation of [()=>imported(save),()=>prepareSaveExport(save,{exportedAt:stamp})])assert.throws(operation,error=>error instanceof SaveTransferError&&error.code==='UNSUPPORTED_VERSION');
  assert.deepEqual(save,before);
 }
});

test('repeated import, resume and duplicate receipts never award trust or expand invitations',()=>{
 let save=fixture();const original=copy(save),baseline=copy(save.relationships);
 for(let cycle=1;cycle<=12;cycle++){
  save=roundTrip(save);save.relationships=createRelationships(save.relationships);
  assert.deepEqual(save.relationships,baseline);
  for(const activityId of actionIds){
   const result=applyRelationshipExperience(save.relationships,signal('kael',activityId,cycle));
   assert.equal(result.change.status,'duplicate');assert.equal(result.change.trustDelta,0);
   assert.deepEqual(result.state,baseline);save.relationships=result.state;
  }
  assert.equal(getRelationship(save.relationships,'iris').canVisitApartment,false);
  assert.deepEqual(getRelationship(save.relationships,'iris').invitedVenueIds,[]);
 }
 assert.deepEqual(save,original);
});

test('completed witnessed actions flow through experience, relationship and save exactly once',()=>{
 let relationships=createRelationships({version:1,npcs:{kael:{trust:30},iris:{trust:42}}});
 const before=copy(relationships),event={activityId:'repair_radio',cycle:1,venueId:'atelier',day:3,witnessIds:['kael']};
 const completion=recordExperience(createExperiences(),event);
 const signals=completion.events.filter(item=>item.type==='relationship');
 assert.equal(signals.length,1);assert.equal(signals[0].npcId,'kael');
 const applied=applyRelationshipExperience(relationships,signals[0]);
 assert.equal(applied.change.status,'applied');assert.equal(applied.change.trustDelta,4);relationships=applied.state;
 assert.deepEqual(relationships.npcs.iris,before.npcs.iris);
 for(const field of ['interactionCount','respectfulCount','hostileCount','revocationCount','repairNeeded','apartmentInvited','invitedVenueIds','rewardedToday','day'])assert.deepEqual(relationships.npcs.kael[field],before.npcs.kael[field],field);
 let save={...baseSave(),relationships,exploration:{version:1,experiences:completion.state}};
 const canonical=copy(save);
 for(let cycle=1;cycle<=5;cycle++){
  save=roundTrip(save);
  assert.deepEqual(save.relationships,canonical.relationships);
  assert.deepEqual(getExperienceView(save.exploration.experiences,'iris').memories,[]);
  assert.equal(getExperienceView(save.exploration.experiences,'kael').memories.at(-1).activityId,'repair_radio');
  const repeated=recordExperience(createExperiences(save.exploration.experiences),event);
  assert.deepEqual(repeated.events,[]);assert.deepEqual(repeated.state,save.exploration.experiences);
  const replayedSignal=applyRelationshipExperience(createRelationships(save.relationships),signals[0]);
  assert.equal(replayedSignal.change.status,'duplicate');assert.equal(replayedSignal.change.trustDelta,0);
  assert.deepEqual(replayedSignal.state,canonical.relationships);
  const next=recordExperience(save.exploration.experiences,{...event,cycle:cycle+1});
  assert.equal(next.events.filter(item=>item.type==='experience').length,1);
  assert.deepEqual(next.events.filter(item=>item.type==='relationship'),[]);
  save.exploration.experiences=next.state;
  assert.equal(summarizeSave(save).conversationCount,0);assert.equal(summarizeSave(save).messageCount,0);
 }
 assert.deepEqual(save.relationships,canonical.relationships);
 assert.equal(getRelationship(save.relationships,'kael').canVisitApartment,false);
 assert.equal(getRelationship(save.relationships,'iris').canVisitApartment,false);
});

test('privacy export preserves only the bounded notebook and receipts, not conversations',()=>{
 const save=fixture();save.conversations={version:1,npcs:{kael:[{role:'user',content:'A private conversation.'}]}};
 const before=copy(save),restored=parseSaveImport(prepareSaveExport(save,{includeConversations:false,exportedAt:stamp}).text);
 assert.equal(restored.save.conversations,undefined);
 assert.deepEqual(restored.save.exploration.narrative,save.exploration.narrative);
 assert.deepEqual(restored.save.relationships,save.relationships);
 assert.deepEqual(save,before);
});

test('pending arrival survives export/import without treating a destination as a completed arrival',()=>{
 const row={id:'kael',destination:'building-12:venue:police',x:1.25,z:-7};
 const save={...baseSave(),exploration:{version:1,pendingStreetArrivals:[row]}};
 assert.deepEqual(roundTrip(save).exploration.pendingStreetArrivals,[row]);
 assert.equal(roundTrip({...baseSave(),exploration:{version:1}}).exploration.pendingStreetArrivals,undefined);
 for(const rows of [[row,row],[{...row,x:66}],[{...row,destination:'confirme'}],[{...row,id:'intrus'}]])
  rejects({...save,exploration:{version:1,pendingStreetArrivals:rows}});
});

test('a bounded pending departure survives transfer and never duplicates an arrival',()=>{
 const row={id:'kael',planKey:'leisure:840',x:1.25,z:-7};
 const save={...baseSave(),exploration:{version:1,pendingStreetDepartures:[row]}};
 assert.deepEqual(roundTrip(save).exploration.pendingStreetDepartures,[row]);
 for(const rows of [[row,row],[{...row,x:66}],[{...row,planKey:''}],[{...row,id:'intrus'}]])
  rejects({...save,exploration:{version:1,pendingStreetDepartures:rows}});
 rejects({...save,exploration:{...save.exploration,pendingStreetArrivals:[{id:'kael',destination:'building-12:venue:police',x:1.25,z:-7}]}});
});
