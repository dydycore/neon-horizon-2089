import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {prepareSaveExport,parseSaveImport,summarizeSave,SAVE_TRANSFER_LIMITS,SAVE_TRANSFER_PRIVACY_WARNING,SaveTransferError} from '../public/save-transfer.js';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import {createCampaignState,advanceCampaign,getCampaignView,LOCATIONS} from '../campaign.mjs';
import {createRelationships,advanceRelationship} from '../relationships.mjs';
import {createSurvivalState} from '../public/survival.js';
import {createActivities} from '../public/activities.js';
import {createExperiences,recordExperience} from '../experiences.mjs';

const stamp=Date.UTC(2026,10,10,12,30,0),copy=value=>JSON.parse(JSON.stringify(value));
function fixture(){
 const life=createLifeSimulation(characters,null,stamp);life.advance(25);life.meet('kael');
 const relationships=advanceRelationship(createRelationships(),{npcId:'kael',message:'Merci pour ton aide dans cet atelier.',day:1}).state;
 return {...life.snapshot(stamp),seen:['kael'],clues:['place_aurora'],knowledge:{kael:{flags:['work'],notes:[{title:'Son travail',text:'Je répare les pièces du quartier.'}],memory:{version:1,npcId:'kael',hasHeardPastClaim:true,wasRetracted:false,claimCount:1,claimedOriginYear:2026,sharedClueIds:[]}}},relationships,conversations:{version:1,npcs:{kael:[{role:'user',content:'Bonjour !'},{role:'assistant',content:'Bonjour, je suis Kaël.'}]}},exploration:{version:1,campaign:createCampaignState(),visited:['atelier:0'],daily:{meal:0,toilet:0,rest:0,leisure:0},survival:createSurvivalState(),activities:createActivities({}).snapshot(),experiences:createExperiences(),location:{type:'street',x:0,z:24,yaw:0,pitch:0}}};
}
const raw=value=>JSON.stringify(value);
const rejects=(value,code,options)=>assert.throws(()=>parseSaveImport(typeof value==='string'?value:raw(value),options),error=>error instanceof SaveTransferError&&(!code||error.code===code),`expected ${code||'validation error'}`);

test('versioned save roundtrip preserves every supported section without mutating or sharing state',()=>{
 const save=fixture(),before=copy(save),download=prepareSaveExport(save,{exportedAt:stamp});
 assert.deepEqual(save,before);assert.match(download.filename,/^neon-horizon-2026-11-10-12-30-00\.json$/);assert.equal(download.mimeType,'application/json');
 const restored=parseSaveImport(download.text,{fileName:download.filename,fileType:download.mimeType,fileSize:new TextEncoder().encode(download.text).byteLength});
 assert.equal(restored.legacy,false);assert.equal(restored.formatVersion,1);assert.equal(restored.exportedAt,new Date(stamp).toISOString());assert.deepEqual(restored.save,save);
 restored.save.residents[0].credits=0;assert.deepEqual(save,before);
 assert.equal(download.warnings[0],SAVE_TRANSFER_PRIVACY_WARNING);
});

test('summary is French, bounded, truthful to saved progress, inventory and conversations',()=>{
 const save=fixture();save.minute=1440*4+9*60+7;save.exploration.survival.credits=237;save.exploration.survival.inventory.pain=13;
 const summary=summarizeSave(save);assert.equal(summary.day,5);assert.equal(summary.time,'09:07');assert.equal(summary.residentsMet,1);assert.equal(summary.clues,1);assert.equal(summary.credits,237);assert.equal(summary.inventoryCount,16);assert.equal(summary.conversationCount,1);assert.equal(summary.messageCount,2);assert.equal(summary.noteCount,1);assert.match(summary.text,/Jour 5 · 09:07/);assert.match(summary.text,/237 crédits fictifs/);assert.match(summary.text,/1 conversation\(s\)/);
 summary.inventory[0].count=999;assert.equal(save.exploration.survival.inventory.eau,2);
});

test('without conversations omits notes and perceptions, preserving friendship and story',()=>{
 const save=fixture(),before=copy(save),download=prepareSaveExport(save,{includeConversations:false,exportedAt:stamp}),parsed=parseSaveImport(download.text);
 assert.equal(parsed.includesConversations,false);assert.equal(parsed.save.conversations,undefined);assert.equal(parsed.save.knowledge.kael.memory,undefined);assert.deepEqual(parsed.save.knowledge.kael.notes,[]);assert.deepEqual(parsed.save.knowledge.kael.flags,['work']);assert.deepEqual(parsed.save.relationships,save.relationships);assert.deepEqual(parsed.save.exploration,save.exploration);assert.deepEqual(save,before);
 assert.equal(parsed.summary.conversationCount,0);assert.equal(parsed.summary.noteCount,0);assert.match(download.filename,/sans-conversations/);
 const contradictory=JSON.parse(download.text);contradictory.save.conversations=save.conversations;rejects(contradictory,'INVALID_SAVE');
});

test('raw v1 legacy saves preserve old credit balances and inventory through the existing migration',()=>{
 const save=fixture();delete save.exploration.experiences;delete save.exploration.location;
 save.exploration.survival={version:1,credits:237,inventory:{eau:8,pain:13,fruits:0,soupe:3,repas:1},needs:{food:37.2,water:88,energy:41,toilet:9,hygiene:97},elapsedMinutes:3520,allowanceDay:0,nextWorkAt:3580,helpCount:9};
 save.exploration.activities={version:1,completed:{panier:7,circuit:3,ecole:1,bibliotheque:2,custom_visit:1}};
 const parsed=parseSaveImport(raw(save));assert.equal(parsed.legacy,true);assert.equal(parsed.formatVersion,0);assert.deepEqual(parsed.save,save);assert.match(parsed.warnings.join(' '),/sans remise à zéro du budget/);
 const migrated=createSurvivalState(parsed.save.exploration.survival);assert.equal(migrated.version,2);assert.equal(migrated.credits,237);assert.equal(migrated.inventory.pain,13);assert.equal(migrated.helpCount,9);assert.deepEqual(migrated.needs,save.exploration.survival.needs);
 const activities=createActivities({},parsed.save.exploration.activities).snapshot();assert.deepEqual(activities.completed,save.exploration.activities.completed);
 const ancient={version:1,minute:1100,residents:[{id:'kael',credits:118}]};assert.deepEqual(parseSaveImport(raw(ancient)).save,ancient);
});

test('file type, invalid JSON and malformed roots fail without any apply or storage operation',()=>{
 for(const text of ['', ' ', 'not json','{"version":1,}', 'null', '[]','42','"save"'])rejects(text);
 for(const name of ['save.png','save.json.exe','save','save.js'])rejects(raw(fixture()),'INVALID_FILE',{fileName:name});
 for(const fileType of ['image/png','text/html','application/javascript'])rejects(raw(fixture()),'INVALID_FILE',{fileName:'save.json',fileType});
 for(const fileSize of [-1,NaN,Infinity,'100'])rejects(raw(fixture()),'INVALID_FILE',{fileSize});
 for(const fileType of ['','application/json','application/json; charset=utf-8','text/plain','application/octet-stream'])assert.equal(parseSaveImport(raw(fixture()),{fileName:'SAVE.JSON',fileType}).save.version,1);
});

test('UTF-8 size limits, declared sizes, nesting and duplicate or prototype keys are rejected',()=>{
 rejects(' '.repeat(SAVE_TRANSFER_LIMITS.maxBytes+1),'TOO_LARGE');
 rejects('"'+'é'.repeat(SAVE_TRANSFER_LIMITS.maxBytes/2)+'"','TOO_LARGE');
 rejects(raw(fixture()),'TOO_LARGE',{fileSize:SAVE_TRANSFER_LIMITS.maxBytes+1});
 rejects('['.repeat(22)+'0'+']'.repeat(22),'TOO_DEEP');
 for(const key of ['__proto__','constructor','prototype','__pro\\u0074o__'])rejects('{"version":1,"'+key+'":{"polluted":true}}','UNSAFE_KEY');
 rejects('{"version":1,"version":1}','DUPLICATE_KEY');rejects('{"a":{"x":1,"\\u0078":2}}','DUPLICATE_KEY');
 assert.equal({}.polluted,undefined);
 const save=fixture();save.conversations.npcs.kael[0].content='Une phrase avec { "constructor": 7 } reste seulement du texte.';assert.deepEqual(parseSaveImport(raw(save)).save,save);
});

test('unknown formats, future section versions and invalid dates never silently reset a save',()=>{
 const paths=[['version'],['exploration','version'],['exploration','survival','version'],['exploration','activities','version'],['exploration','campaign','version'],['exploration','experiences','version'],['relationships','version'],['conversations','version']];
 for(const path of paths){const save=fixture();let parent=save;for(const key of path.slice(0,-1))parent=parent[key];parent[path.at(-1)]=999;rejects(save,'UNSUPPORTED_VERSION');}
 const envelope=JSON.parse(prepareSaveExport(fixture(),{exportedAt:stamp}).text);rejects({...envelope,format:'other-game'},'INVALID_SAVE');rejects({...envelope,formatVersion:2},'UNSUPPORTED_VERSION');
 for(const date of ['yesterday','2026-02-30T12:00:00.000Z','2026-11-10','2026-11-10T12:00:00Z','1969-12-31T23:59:59.999Z'])rejects({...envelope,exportedAt:date},'INVALID_SAVE');
 for(const savedAt of ['2026-11-10',null,-1,1e20,12.5])rejects({...fixture(),savedAt},'INVALID_SAVE');
 for(const exportedAt of [NaN,Infinity,-1,new Date()])assert.throws(()=>prepareSaveExport(fixture(),{exportedAt}),SaveTransferError);
 assert.equal(parseSaveImport(prepareSaveExport({...fixture(),savedAt:0},{exportedAt:0}).text).save.savedAt,0);
});

test('unknown fields, residents and malformed state cannot overwrite an existing valid save',()=>{
 const mutate=[s=>s.apiConfig={endpoint:'example'},s=>s.residents[0].apiKey='fake',s=>s.residents[0].energy='100',s=>s.residents[0].id='unknown',s=>s.residents.push(copy(s.residents[0])),s=>s.seen.push('unknown'),s=>s.exploration.survival.credits=-1,s=>s.exploration.survival.inventory.bracelet=6,s=>s.exploration.campaign.inspected.push('not_a_point'),s=>s.conversations.npcs.kael[0].role='system',s=>s.knowledge.kael.notes[0].text='x'.repeat(1201),s=>s.exploration.activities.attempts.circuit={status:'active',board:Array(9).fill(false),moves:0}];
 for(const change of mutate){const save=fixture();change(save);rejects(save,'INVALID_SAVE');}
 const own=fixture();Object.defineProperty(own,'apiConfig',{get(){throw new Error('must not evaluate');},enumerable:true});assert.throws(()=>prepareSaveExport(own),SaveTransferError);
 const cycle=fixture();cycle.exploration.loop=cycle;assert.throws(()=>prepareSaveExport(cycle),SaveTransferError);
 const holes=fixture();holes.residents=new Array(50);assert.throws(()=>prepareSaveExport(holes),SaveTransferError);
 const extra=fixture();extra.residents.apiConfig='not game state';assert.throws(()=>prepareSaveExport(extra),SaveTransferError);
 const restoredRoom=fixture();restoredRoom.exploration.location={type:'lobby',buildingId:'tour-01',floor:0,venueId:undefined,residentId:undefined,x:0,z:7,yaw:0,pitch:0};
 assert.deepEqual(parseSaveImport(prepareSaveExport(restoredRoom).text).save,copy(restoredRoom));
 assert.equal(summarizeSave(restoredRoom).day,1);
});

test('recognized secrets and server configuration cannot be exported or imported',()=>{
 const secret='api_key: not-a-real-key-for-test';
 const save=fixture();save.conversations.npcs.kael[0].content=secret;save.knowledge.kael.notes[0].text=secret;
 assert.throws(()=>prepareSaveExport(save),e=>e.code==='SECRET_DETECTED');rejects(save,'SECRET_DETECTED');
 const clean=prepareSaveExport(save,{includeConversations:false,exportedAt:stamp});assert.ok(!clean.text.includes(secret));assert.equal(parseSaveImport(clean.text).summary.messageCount,0);
 assert.throws(()=>prepareSaveExport({...fixture(),OPENAI_API_KEY:'fixture-not-a-secret'}),SaveTransferError);
 assert.match(SAVE_TRANSFER_PRIVACY_WARNING,/ne garantit pas/);assert.match(SAVE_TRANSFER_PRIVACY_WARNING,/notes personnelles/);
});

test('all campaign branches and canonical journals survive export at every step',()=>{
 assert.equal(LOCATIONS.length,25);
 for(const trace of ['trace_local','trace_shared'])for(const route of ['route_gentle','route_collective'])for(const ending of ['return_home','stay_in_aurora']){
  let campaign=createCampaignState();const save=fixture();
  for(let step=0;step<60&&!getCampaignView(campaign).completed;step++){
   const view=getCampaignView(campaign),goal=view.objectives.find(o=>!o.done),choice=view.actions.find(a=>[trace,route,'validate_return',ending].includes(a.id));
   campaign=advanceCampaign(campaign,goal?.pointId?{type:'inspect',pointId:goal.pointId}:{type:'choose',choiceId:choice.id});save.exploration.campaign=campaign;
   const imported=parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text);assert.deepEqual(imported.save.exploration.campaign,campaign);
  }
  assert.equal(getCampaignView(campaign).progress.completed,9);
 }
});

test('new repeatable activity stages, witnessed experiences and all resume locations roundtrip',()=>{
 const save=fixture(),survival=save.exploration.survival;survival.elapsedMinutes=300;
 survival.repeatableProgress={cook_meal:{stage:1,completedCount:8,nextAt:0,locationId:'home:kael',recipe:'bread_meal'},sort_parts:{stage:2,completedCount:3,nextAt:350,locationId:'atelier'},repair_radio:{stage:0,completedCount:12,nextAt:400},grow_planter:{stage:2,completedCount:4,nextAt:450,locationId:'jardin',readyAt:410}};
 let experiences=createExperiences();for(const activityId of ['sort_parts','repair_radio','cook_meal','grow_planter'])experiences=recordExperience(experiences,{type:'activity',activityId,cycle:1,venueId:activityId==='cook_meal'?'cantine':activityId==='grow_planter'?'jardin':'atelier',day:2,witnessIds:['kael','maya']}).state;
 experiences=recordExperience(experiences,{type:'inspect',pointId:'maintenance_scan',venueId:'atelier',day:2,witnessIds:['kael'],campaignStage:2,inspectedPointIds:['maintenance_scan']}).state;save.exploration.experiences=experiences;
 for(const type of ['street','venue','apartment','lobby','landing','elevator']){
  save.exploration.location=type==='street'?{type,x:65,z:-105,yaw:999,pitch:1.2}:{type,buildingId:'tour-01',floor:5,x:1,z:2,yaw:3,pitch:.1,...(type==='venue'?{venueId:'atelier'}:type==='apartment'?{residentId:'kael'}:{})};
  assert.deepEqual(parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text).save,save);
 }
 for(const mutate of [s=>s.exploration.location.floor=31,s=>s.exploration.survival.repeatableProgress.cook_meal.recipe='free_meal',s=>s.exploration.experiences.journal[0].witnessIds.push('unknown'),s=>s.exploration.experiences.npcs.kael.memories[0].text='unexpected prose']){const bad=copy(save);mutate(bad);rejects(bad,'INVALID_SAVE');}
});

test('module has no storage access, downloads, network, secret configuration or automatic reload',async()=>{
 const source=await readFile(new URL('../public/save-transfer.js',import.meta.url),'utf8');
 assert.doesNotMatch(source,/\b(?:localStorage|sessionStorage|fetch|XMLHttpRequest|document|window)\s*[.(]/);assert.doesNotMatch(source,/location\.reload|createObjectURL|process\.env|OPENAI_API_KEY/);
 const save=fixture(),before=copy(save);for(let i=0;i<3;i++){summarizeSave(save);parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text);}assert.deepEqual(save,before);
});

test('luggage save keeps the exact flight id and rejects nested cycles',()=>{
 const save=fixture();
 save.exploration.luggage={version:1,bags:[
  {id:'sac',model:'backpack',owner:'cindy',items:{pain:1},location:{mode:'vehicle',rideId:'air-1',previous:'worn'}},
  {id:'sacoche',model:'satchel',owner:'comptoir',items:{canette:1},location:{mode:'nested',parent:'sac'}}
 ]};
 const restored=parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text);
 assert.deepEqual(restored.save.exploration.luggage,save.exploration.luggage);
 save.exploration.luggage.bags[0].location={mode:'nested',parent:'sacoche'};
 rejects(save,'INVALID_SAVE');
});

test('export preserves deposited units and rejects duplicate scene object IDs',()=>{
 const save=fixture(),objects={version:1,held:null,next:3,ground:[{id:2,itemId:'pain',scene:'street',x:4,z:17.25}]};
 save.exploration.playerObjects=objects;
 assert.deepEqual(parseSaveImport(prepareSaveExport(save).text).save.exploration.playerObjects,objects);
 const duplicate=copy(save);duplicate.exploration.playerObjects.ground.push({...objects.ground[0],x:1});
 assert.throws(()=>prepareSaveExport(duplicate),SaveTransferError);
 const fixed=copy(save);fixed.exploration.playerObjects.ground[0].itemId='bench-static';
 assert.throws(()=>prepareSaveExport(fixed),SaveTransferError);
});

test('an optional public escort checkpoint round-trips but cannot store private access or a fabricated position',()=>{
 const save=fixture();
 save.escortCheckpoint={version:1,id:'kael',kind:'follow',scene:'building-12:venue:cafe',seconds:17};
 assert.deepEqual(parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text).save.escortCheckpoint,save.escortCheckpoint);
 const original=save.escortCheckpoint;
 for(const corrupt of [{scene:'building-12:apartment:kael'},{id:'fake'},{seconds:999},{position:{x:2,z:4}},{spot:'left'}]){
  save.escortCheckpoint={...original,...corrupt};
  rejects(save,'INVALID_SAVE');
 }
});

test('a resident thought survives saving, exporting and importing without replacing the spoken turn',()=>{
 const save=fixture();
 save.conversations.npcs.kael[1].thought='Je me demande si elle vient pour la lampe.';
 const restored=parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text).save;
 assert.deepEqual(restored,save);
 for(const thought of [null,42,'',' ', 'x'.repeat(151),'Une pensée\nAutre ligne','<b>Une pensée</b>','api_key: not-a-real-key-for-test']){
  const invalid=copy(save);
  invalid.conversations.npcs.kael[1].thought=thought;
  rejects(invalid);
 }
 const invalid=copy(save);
 invalid.conversations.npcs.kael[0].thought='Un joueur ne stocke pas de pensée de PNJ.';
 rejects(invalid,'INVALID_SAVE');
});

test('a save in an authored bridge round-trips without venue or apartment permissions',()=>{
 const save=fixture();save.exploration.location={type:'bridge',bridgeId:'passerelle-des-prismes',buildingId:'building-9',floor:4,x:.2,z:-7.48,yaw:1.25,pitch:0};
 assert.deepEqual(parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text).save.exploration.location,save.exploration.location);
 for(const fields of [{bridgeId:'private-fake'},{floor:2},{venueId:'bar'},{x:55}]){
  const bad=copy(save);Object.assign(bad.exploration.location,fields);rejects(bad,'INVALID_SAVE');
 }
});

test('a roof crop and its occupied terrace roundtrip without reopening supplies or creating fruit',()=>{
 const save=fixture();save.airRoof='roof:building-0';
 save.roofGarden={version:1,harvested:1,mask:7,remaining:4};
 const payload=prepareSaveExport(save,{exportedAt:stamp});
 const restored=parseSaveImport(payload.text).save;
 assert.deepEqual(restored.roofGarden,save.roofGarden);
 assert.equal(restored.airRoof,save.airRoof);
 assert.deepEqual(restored.exploration.survival.inventory,save.exploration.survival.inventory);
 for(const invalid of [{...save.roofGarden,mask:3},{...save.roofGarden,harvested:2},{...save.roofGarden,remaining:-1}]){
  rejects({...save,roofGarden:invalid},'INVALID_SAVE');
 }
});

test('water reserve and actual drinks are held through export and reject duplicate actors',()=>{
 const save=fixture();save.cityWater={version:1,raw:20,potable:15,drinks:[['player',0,1],['iris',0,2]]};
 assert.deepEqual(parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text).save.cityWater,save.cityWater);
 rejects({...save,cityWater:{...save.cityWater,drinks:[['player',0,1],['player',1,2]]}},'INVALID_SAVE');
});

test('a dry-reseau save keeps carried water and only restores tank supply after replayed rain and treatment',async()=>{
 const {createCityWater,createResidentWaterRounds}=await import('../public/city-water.js');
 const {auroraRainLevel}=await import('../public/street-spaces.js');
 const save=fixture();
 save.cityWater={version:1,raw:0,potable:0,drinks:[],bottles:[['iris',1]]};
 const restored=parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text).save;
 assert.deepEqual(restored.cityWater,save.cityWater);
 const water=createCityWater(restored.cityWater,{rainAt:auroraRainLevel}),events=[];
 const reserve=()=>water.view(),resident={id:'iris',toilet:12,hunger:24,energy:77},b={kind:'leisure',key:'pause',day:0};
 const rounds=createResidentWaterRounds(water,{onDrink:(...parts)=>events.push(parts)});
 water.advance(720,true);assert.deepEqual(reserve(),{raw:0,potable:0});
 const plan=rounds.plan(resident,b,720,true);
 assert.ok(plan.waterDuty);
 for(let i=0;i<5;i++)assert.equal(rounds.advance(720,.25,{active:true,at:(id,key)=>id==='iris'&&key===plan.key}),false);
 assert.equal(water.bottle('iris').portions,1);assert.equal(water.hydration('iris',720).drank,0);
 assert.ok(rounds.advance(720,.25,{active:true,at:()=>true}));
 assert.equal(water.hydration('iris',720).drank,1);assert.equal(water.bottle('iris').portions,0);
 assert.deepEqual(events,[['iris',720,'cafe',true]]);assert.deepEqual(reserve(),{raw:0,potable:0});
 assert.equal(rounds.plan({...resident,id:'nami'},b,810,true),null);
 const start=980;
 water.advance(start,false);water.advance(start,true);
 assert.deepEqual(reserve(),{raw:0,potable:0});
 water.advance(start+1,true);assert.deepEqual(reserve(),{raw:1,potable:0});
 assert.equal(water.draw('cafe',()=>true),false);
 water.advance(start+2,true);assert.deepEqual(reserve(),{raw:1,potable:1});
 assert.ok(water.draw('cafe',()=>true));assert.deepEqual(reserve(),{raw:1,potable:0});
});


test('a remembered but unconfirmed outing survives ordinary transfers, not conversation-free transfers',()=>{
 const save=fixture(),minute=Math.floor(save.minute);
 save.deferredBarOutings={ines:minute-1};
 assert.deepEqual(parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text).save.deferredBarOutings,{ines:minute-1});
 assert.equal(parseSaveImport(prepareSaveExport(save,{includeConversations:false,exportedAt:stamp}).text).save.deferredBarOutings,undefined);
 rejects({...save,deferredBarOutings:{ines:minute+1}},'INVALID_SAVE');
 rejects({...save,deferredBarOutings:{unknown:minute-1}},'INVALID_SAVE');
});


test('the laboratory sheet is a fixed single document through save transfer, never freeform or an unread prologue',()=>{
 const save=fixture();save.exploration.arrivalTrace=true;
 assert.equal(parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text).save.exploration.arrivalTrace,true);
 rejects({...save,exploration:{...save.exploration,arrivalTrace:'arbitrary'}},'INVALID_SAVE');
 rejects({...save,exploration:{version:1,arrivalPending:true,arrivalTrace:true}},'INVALID_SAVE');
});


test('a saved outfit must point to a garment actually paid for and received',()=>{
 const save=fixture();
 rejects({...save,wornTailorOrder:'anything'},'INVALID_SAVE');
});

test('fixed audiobook milestones survive save transfer without importing private dialogue',()=>{
 const save=fixture();
 save.residentAudiobooks={version:1,rows:[{id:'tao',book:'cuisine',heard:1080,noted:1081}]};
 assert.deepEqual(parseSaveImport(prepareSaveExport(save,{exportedAt:stamp}).text).save.residentAudiobooks,save.residentAudiobooks);
 assert.deepEqual(parseSaveImport(prepareSaveExport(save,{includeConversations:false,exportedAt:stamp}).text).save.residentAudiobooks,save.residentAudiobooks);
 const altered=copy(save);altered.residentAudiobooks.rows[0].book='couture';
 rejects(altered,'INVALID_SAVE');
});
