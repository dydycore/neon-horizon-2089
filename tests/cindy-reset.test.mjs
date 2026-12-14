import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import {createCampaignState,advanceCampaign,getCampaignView} from '../campaign.mjs';
import {getWorldConsequences} from '../world-consequences.mjs';
import {createCityDirector} from '../public/city-director.js';
import {createCityNutrition} from '../public/city-nutrition.js';
import {createGodWorkshop} from '../public/god-workshop.js';
import {createGodLighting} from '../public/god-lighting.js';
import {createResidentBeliefs} from '../public/resident-beliefs.js';
import {createAirMobility,AIR_PADS} from '../public/air-mobility.js';
import {applySurvivalAction,createSurvivalState,getArrivalCase} from '../public/survival.js';
import {prepareSaveExport, parseSaveImport, projectCindyResetSave} from '../public/save-transfer.js';
import {createTailorOrders} from '../public/tailor-orders.js';
import {createCitySupply} from '../public/city-supply.js';
import {sessionClockView} from '../public/real-game-clock.js';

const minute=6*1440+800,stamp=200000,baseNeeds=createSurvivalState().needs;
const cityOptions={openAvenue:true,pocketVisits:true,minutesPerSecond:1/60,offlineCatchUp:false,startMinute:minute};
const copy=structuredClone;
const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const exploration=readFileSync(new URL('../public/exploration.js',import.meta.url),'utf8');
const strictReload=s=>parseSaveImport(prepareSaveExport(s,{exportedAt:stamp}).text).save;

function achievedCampaign(){
 let state=createCampaignState();
 for(let i=0;i<60;i++){
  const v=getCampaignView(state),event=v.objectives.find(o=>!o.done),choice=v.actions.find(a=>['trace_local','route_gentle','validate_return'].includes(a.id));
  if(v.progress.completed>=6)break;
  state=advanceCampaign(state,event?.pointId?{type:'inspect',pointId:event.pointId}:{type:'choose',choiceId:choice.id});
 }
 for(const [pointId,choiceId] of [['wild_plot','make_mosaic'],['blank_wall','show_versions'],['shared_table','quiet_seat'],['travel_keepsake','carry_thread']]){
  state=advanceCampaign(state,{type:'inspect',pointId});state=advanceCampaign(state,{type:'choose',choiceId});
 }
 return state;
}
function fixture(){
 const life=createLifeSimulation(characters,null,stamp,cityOptions),res=life.get('rio');
 const director=createCityDirector({residents:life.residents,fresh:true,enableExpansion:true,minute});const finances=director.snapshot();
 res.credits=73;res.xp=23;res.project=7;res.hunger=61;res.bond=25;res.friendship=40;
 res.lastVisitDay=4;res.lastHelpDay=3;
 const built=finances.expansion.outlets[0];Object.assign(built,{stage:3,minute:4400,stock:8});
 const god=createGodWorkshop(null,{known:id=>characters.some(n=>n.id===id)});
 god.record({kind:'activite',target:'yuna',venue:'street',reason:'activity_reported',minute:901});
 god.verify({kind:'activite',target:'yuna',proof:'activity_seen',minute:906});
 const beliefs=createResidentBeliefs({residents:characters});
 beliefs.consider({residentId:'rio',quiet:true,minute:800,goal:{kind:'project',target:'practice'}});
 assert.equal(beliefs.observeCommit({residentId:'rio',minute:849,kind:'project',target:'practice',source:'project-verified',proofId:'test:set'}),true);
 const campaign=achievedCampaign(),effects=getWorldConsequences(campaign);
 assert.equal(effects.gardenPlot,'mosaic');assert.equal(effects.galleryWall,'versions');assert.equal(effects.tableMode,'quiet');
 assert.equal(effects.keepsake?.choiceId,'carry_thread');
 const survival=createSurvivalState({version:2,credits:92,inventory:{eau:2,pain:4,souvenir_fil:1},needs:{food:28},
  collectedRecovery:{valise_depart:1,canette_entree:2},claimedGifts:{finn:true},elapsedMinutes:4000,nextWorkAt:4004,helpCount:6,
  keepsakeChoice:'carry_thread',objectProgress:{repair_lamp:3},repeatableProgress:{grow_planter:{stage:2,completedCount:2,nextAt:4020,locationId:'jardin',readyAt:4020}}});
 const cityNutrition=createCityNutrition({residents:life.residents});cityNutrition.recordPlayerIntake('pain','test:portion');
 const save={...life.snapshot(stamp),clockEpochDay:19000,
  cityDirector:finances,cityNutrition:cityNutrition.snapshot(),godWorkshop:god.snapshot(),godLighting:createGodLighting().snapshot(),residentBeliefs:beliefs.snapshot(),
  seen:['rio'],clues:['place_aurora'],knowledge:{rio:{flags:['work'],notes:[{title:'Son établi',text:'Il trace des parcours.'}]}},
  conversations:{version:1,npcs:{rio:[{role:'user',content:'Comment va ton atelier ?'}]}},
  exploration:{version:1,campaign,survival,visited:['building-30:venue:place'],daily:{meal:4},
   activities:{version:1,completed:{panier:2}},location:{type:'street',x:5,z:-44,yaw:1,pitch:0},
   luggage:{version:1,bags:[
    {id:'personal',model:'suitcase',owner:'cindy',items:{pain:2},location:{mode:'hand'}},
    {id:'public',model:'suitcase',owner:'cindy',items:{pain:1},location:{mode:'ground',pos:{scene:'street',x:5,z:-44}}},
    {id:'npcbag',model:'satchel',owner:'pnj:rio',items:{eau:1},location:{mode:'resident'}}]},
   playerObjects:{version:1,held:'eau',next:3,ground:[
    {id:1,itemId:'canette',scene:'street',x:4,z:-43},
    {id:2,itemId:'pain',scene:'building-10:apartment:rio',x:3,z:4}]}},
  playerHousing:{version:1,homes:[{id:'chez-cindy-studio',owned:true,until:null,bins:{cabinet:{radio:1},fridge:{pain:1},wardrobe:{}}}]},
  civicOffices:{version:1,primary:'chez-cindy-studio',housing:[],job:null,journal:[]},
  cityPlayerRequests:{version:1,meetings:[{npc:'rio',venue:'place',status:'planned',created:minute,at:minute+25}],media:[],witnesses:[]},
  residentDirections:{version:1,rows:[]}
 };
 return {save,effects};
}

test('Cindy-only reset keeps the local clock, all 50 residents, NPC records, paid city facts and God',()=>{
 const {save,effects}=fixture(),before=copy(save),next=projectCindyResetSave(save,{scope:'cindy',physicalEffects:effects}),after=strictReload(next);
 assert.deepEqual(save,before);
 for(const field of ['minute','clockEpochDay','cityDirector','godWorkshop','godLighting','residents','residentBeliefs'])assert.deepEqual(after[field],save[field],field);
 assert.deepEqual(after.cityNutrition.npcs,save.cityNutrition.npcs);assert.equal(after.cityNutrition.player.refs.length,0);
 const reloaded=createLifeSimulation(characters,after,stamp+10000,cityOptions);
 assert.equal(reloaded.minute,minute);assert.equal(reloaded.get('rio').credits,73);assert.equal(reloaded.get('rio').xp,23);assert.equal(reloaded.get('rio').hunger,61);
 for(const field of ['seen','clues','conversations','knowledge','escortCheckpoint'])assert.equal(after[field],undefined,field);
 for(const field of ['campaign','location','activities','visited','daily'])assert.equal(after.exploration[field],undefined,field);
 assert.equal(createCampaignState(after.exploration.campaign).stage,0);
 assert.deepEqual(after.exploration.durableWorld,{version:1,gardenPlot:'mosaic',galleryWall:'versions',tableMode:'quiet',keepsakeLocked:true});
 assert.deepEqual(after.exploration.survival.needs,baseNeeds);assert.equal(after.exploration.survival.credits,0);
 assert.ok(Object.values(after.exploration.survival.inventory).every(n=>n===0));
 assert.equal(after.exploration.survival.objectProgress.repair_lamp,3);
 assert.equal(after.exploration.survival.repeatableProgress.grow_planter.stage,2);
 assert.equal(after.exploration.survival.elapsedMinutes,4000);assert.equal(after.exploration.survival.nextWorkAt,4004);
 assert.equal(after.exploration.survival.claimedGifts.finn,true);
 assert.equal(getArrivalCase(after.exploration.survival).collected,true);
 const repeat=applySurvivalAction(after.exploration.survival,{type:'collect',pointId:'valise_depart'},{type:'street',authorized:true,x:.2,z:24.8});
 assert.equal(repeat.ok,false);assert.equal(repeat.state.credits,0);
 assert.deepEqual(after.exploration.luggage.bags.map(r=>r.id),['public','npcbag']);
 assert.deepEqual(after.exploration.playerObjects.ground.map(r=>r.id),[1]);assert.equal(after.exploration.playerObjects.held,null);
 assert.deepEqual(after.playerHousing.homes[0].bins,{cabinet:{},fridge:{},wardrobe:{}});assert.equal(after.playerHousing.homes[0].owned,true);
 assert.equal(after.cityPlayerRequests.meetings[0].status,'cancelled');assert.equal(after.civicOffices.primary,null);
 const twice=projectCindyResetSave(after,{scope:'cindy'});
 assert.deepEqual(twice,after,'a second reset cannot duplicate an object or pay again');
 assert.match(exploration,/effectCache\[key\]==='unchanged'&&durableWorld\[key\]/);
 assert.match(exploration,/keepsakeLocked\)\{effectCache\.keepsake=null/);
});

test('resident re-start reseeds all personal life states, but does not refund or mint balances or discard God',()=>{
 const {save,effects}=fixture(),next=strictReload(projectCindyResetSave(save,{scope:'residents',physicalEffects:effects}));
 assert.equal(next.residents.length,50);
 assert.ok(next.residents.every(r=>Object.keys(r).sort().join(',')==='credits,id'));
 assert.deepEqual(next.residents.map(r=>r.credits),save.residents.map(r=>r.credits));
 for(const field of ['minute','clockEpochDay','cityDirector','godWorkshop','godLighting'])assert.deepEqual(next[field],save[field],field);
 assert.deepEqual(next.residentBeliefs,{version:1,learning:{project:1,job:0,home:0},rows:[]});
 const reload=createLifeSimulation(characters,next,stamp+1000,cityOptions),rio=reload.get('rio');
 assert.equal(reload.minute,minute);assert.equal(rio.credits,73);assert.equal(rio.xp,0);assert.equal(rio.project,0);assert.equal(rio.bond,0);assert.equal(rio.friendship,0);
 assert.notEqual(rio.hunger,61);assert.notDeepEqual(next.cityNutrition.npcs,save.cityNutrition.npcs);
 assert.equal(next.exploration.playerObjects.ground[0].id,1);
});

test('explicit restart selects the next 10:00 without rewinding the city or changing preserved God and resident records',()=>{
 const {save}=fixture();
 for(const [at,expected] of [[540,600],[600,600],[600.25,2040],[minute,7*1440+600]]){
  const source={...copy(save),minute:at,paused:true,speed:4},before=copy(source);
  const next=strictReload(projectCindyResetSave(source,{scope:'cindy',restartClock:true}));
  assert.equal(next.minute,expected);assert.ok(next.minute>=source.minute);
  assert.equal(sessionClockView(next.minute).time,'10:00');assert.equal(sessionClockView(next.minute).period,'AM');
  assert.equal(next.paused,false);assert.equal(next.speed,1);
  for(const field of ['cityDirector','godWorkshop','godLighting','residents','residentBeliefs','clockEpochDay'])assert.deepEqual(next[field],source[field],field);
  assert.deepEqual(source,before,'the source is not mutated before backup or on failure');
  assert.equal(createLifeSimulation(characters,next,stamp+86400000,cityOptions).minute,expected);
 }
 const all=projectCindyResetSave(save,{scope:'residents',restartClock:true});
 assert.equal(all.minute,7*1440+600);assert.deepEqual(all.godWorkshop,save.godWorkshop);
 assert.deepEqual(all.residents.map(r=>r.credits),save.residents.map(r=>r.credits));
 assert.throws(()=>projectCindyResetSave(save,{scope:'cindy',restartClock:'true'}));
});

test('restart preserves pending paid durations and independent delivery clocks without reviving expired deadlines',()=>{
 const {save}=fixture(),ms=60000,now=save.minute*ms;
 save.playerHousing.homes.push(
  {id:'chez-cindy-deux',owned:false,until:save.minute+45,bins:{cabinet:{},fridge:{},wardrobe:{}}},
  {id:'chez-cindy-loft',owned:false,until:save.minute-1,bins:{cabinet:{},fridge:{},wardrobe:{}}}
 );
 const tailor=createTailorOrders({buySupplies:()=>true});
 const fresh=tailor.quote({npcId:'zara',request:'Une veste bleue',now:now-70*ms,requestedDueAt:now+120*ms});
 assert.equal(fresh.ok,true);assert.equal(tailor.accept(fresh.order.id,now-69*ms).ok,true);
 assert.equal(tailor.tick({npcId:'zara',active:true,now:now-60*ms,atShop:true}).ok,true);
 tailor.tick({npcId:'zara',active:true,now:now-59*ms,atAtelier:true});
 tailor.tick({npcId:'zara',active:true,now:now-58*ms,atAtelier:true});
 const late=tailor.quote({npcId:'emma',request:'Une veste rouge',now:now-150*ms,requestedDueAt:now-20*ms});
 assert.equal(late.ok,true);assert.equal(tailor.accept(late.order.id,now-149*ms).ok,true);
 save.tailorOrders=tailor.snapshot();
 save.citySupply=createCitySupply({residents:characters}).snapshot();
 save.citySupply.orders.push({site:'electronique',minute:save.minute-5,remaining:13,reason:'Pièces déjà commandées'});
 const before=copy(save),next=strictReload(projectCindyResetSave(save,{scope:'cindy',restartClock:true}));
 assert.equal(next.playerHousing.homes[1].until-next.minute,45);
 assert.equal(next.playerHousing.homes[2].until,save.playerHousing.homes[2].until);
 assert.ok(next.playerHousing.homes[2].until<next.minute);
 const shifted=next.tailorOrders.orders.find(r=>r.id===fresh.order.id),original=save.tailorOrders.orders.find(r=>r.id===fresh.order.id);
 assert.equal(shifted.dueAt-next.minute*ms,120*ms);
 assert.equal(shifted.dueAt-shifted.createdAt,original.dueAt-original.createdAt);
 for(const field of ['id','status','price','materialCost','workMs','design','supplies'])assert.deepEqual(shifted[field],original[field],field);
 assert.deepEqual(next.tailorOrders.orders.find(r=>r.id===late.order.id),save.tailorOrders.orders.find(r=>r.id===late.order.id));
 assert.deepEqual(next.citySupply,save.citySupply);assert.deepEqual(next.godWorkshop,save.godWorkshop);
 for(const field of ['elapsedMinutes','nextWorkAt','repeatableProgress'])assert.deepEqual(next.exploration.survival[field],save.exploration.survival[field],field);
 assert.deepEqual(save,before);
});

test('an active paid/unpaid flight blocks the affected reset and leaves original state untouched',()=>{
 const {save,effects}=fixture(),a=createAirMobility({residents:characters,balance:()=>200});
 const [from,to]=AIR_PADS;
 const reserved=a.reserve({owner:'player',from:from.id,to:to.id,requestId:'reset-pending'});
 assert.equal(reserved.ok,true);
 save.airMobility=a.snapshot();const before=copy(save);
 assert.throws(()=>projectCindyResetSave(save,{scope:'cindy',physicalEffects:effects}),e=>e.code==='ACTIVE_FLIGHT');
 assert.deepEqual(save,before);
 const onlyNpc=createAirMobility({residents:characters,balance:()=>200});
 assert.equal(onlyNpc.reserve({owner:'rio',from:from.id,to:to.id,requestId:'reset-npc'}).ok,true);
 save.airMobility=onlyNpc.snapshot();
 assert.deepEqual(projectCindyResetSave(save,{scope:'cindy'}).airMobility,save.airMobility);
 assert.throws(()=>projectCindyResetSave(save,{scope:'residents'}),e=>e.code==='ACTIVE_FLIGHT');
});

test('invalid preservation payload and former wipe fail closed; reset backs up, rereads and only then reloads',()=>{
 const {save}=fixture();
 assert.throws(()=>projectCindyResetSave({...save,version:99},{scope:'cindy'}));
 assert.throws(()=>projectCindyResetSave(save,{scope:'anything'}));
 const result=projectCindyResetSave(save,{scope:'cindy',physicalEffects:{gardenPlot:'not-a-room',keepsake:'invented'}});
 assert.equal(result.exploration.durableWorld.gardenPlot,undefined);
 const handler=game.slice(game.indexOf('const restartDialog='),game.indexOf('const arrivalHud='));
 assert.doesNotMatch(handler,/removeItem|mediaMail\.clear\(/i);
 assert.match(handler,/setItem\(resetBackupKey,current\)[\s\S]+getItem\(resetBackupKey\)!==current[\s\S]+setItem\(SAVE_KEY,next\)[\s\S]+getItem\(SAVE_KEY\)!==next[\s\S]+location\.reload/);
});

test('actual restart handler requires a choice and verified backup; successful reload uses validated projected state',async()=>{
 const {save,effects}=fixture();
 const handler=game.slice(game.indexOf('const restartDialog='),game.indexOf('const arrivalHud=')).replace("await import('/save-transfer.js')","await importProjection()");
 class Element {
  constructor(tag){this.tag=tag;this.children=[];this.value='';this.inner=new Map();this.open=false;}
  append(...items){this.children.push(...items);}
  before(el){this.previous=el;}
  setAttribute(k,v){this[k]=v;}
  querySelector(s){if(!this.inner.has(s))this.inner.set(s,new Element(s));return this.inner.get(s);}
  showModal(){this.open=true;}
  close(){this.open=false;}
 }
 function install({failBackup=false,allowed=true,started=true,replay=false}={}){
  const raw=JSON.stringify(save,null,2);
  const ui=new Element(),store=new Map([['game',raw],['browser-settings','settings-kept']]),history=[];
  const $=s=>ui.querySelector(s);
  const host={document:{createElement:t=>new Element(t)},$:s=>$(s),textEl:(tag,text)=>Object.assign(new Element(tag),{textContent:text}),
   prologueReplay:replay,resetIsolatedPrologue:()=>{history.push('isolated-restart');return true;},
   SAVE_KEY:'game',saveStorage:{setItem(k,v){history.push(k);if(failBackup&&k!=='game')return;store.set(k,v);},getItem:k=>store.get(k)||null},
   downloadLocalCheckpoint:()=>true,acquireWorld:async()=>allowed,importProjection:async()=>({projectCindyResetSave}),
   started,stored:save,loadedSaveRaw:raw,currentSave:()=>{if(!started)throw Error('save location not restored');return save;},explore:{worldConsequences:effects},dialogueRequests:{cancelAll:()=>history.push('cancel-dialogue')},
   stopNeighbourAI:()=>history.push('stop-ai'),worldSession:{release:()=>history.push('release')},
   location:{reload:()=>history.push('reload')}};
  new Function(...Object.keys(host),'let saveSwapInProgress=false;'+handler)(...Object.values(host));
  const choose=value=>{const select=$('#restartStatus').previous.children[0];select.value=value;select.onchange();};
  $('#restartGame').onclick();
  return {$,history,store,choose,raw};
 }
 const sandbox=install({replay:true});
 assert.equal(sandbox.$('#confirmRestart').disabled,false,'the single replay button needs no selection');
 await sandbox.$('#confirmRestart').onclick();
 assert.deepEqual(sandbox.history,['isolated-restart']);assert.equal(sandbox.store.get('game'),sandbox.raw);
 const normal=install();
 await normal.$('#confirmRestart').onclick();assert.deepEqual(normal.history,[]);
 assert.equal(normal.$('#confirmRestart').disabled,true);
 normal.choose('cindy');await normal.$('#confirmRestart').onclick();
 assert.deepEqual(normal.history,['game-before-cindy-reset','game','cancel-dialogue','stop-ai','release','reload']);
 assert.deepEqual(JSON.parse(normal.store.get('game-before-cindy-reset')),save);
 const reloaded=parseSaveImport(normal.store.get('game')).save;
 assert.equal(reloaded.minute,7*1440+600);assert.deepEqual(reloaded.godWorkshop,save.godWorkshop);
 assert.deepEqual(reloaded.residents,save.residents);
 assert.equal(normal.store.get('browser-settings'),'settings-kept');
 assert.equal(reloaded.exploration.campaign,undefined);
 const welcome=install({started:false});welcome.choose('cindy');await welcome.$('#confirmRestart').onclick();
 assert.equal(welcome.store.get('game-before-cindy-reset'),welcome.raw,'backup from welcome keeps the existing bytes and position');
 assert.equal(parseSaveImport(welcome.store.get('game')).save.exploration.arrivalPending,true);
 assert.match(game,/if\(showArrival&&\(prologueReplay\|\|!qaMode&&stored\?\.exploration\?\.arrivalPending===true\)\)queueMicrotask\(openArrivalRoom\)/);
 const full=install({started:false});full.choose('residents');await full.$('#confirmRestart').onclick();
 assert.equal(full.history.at(-1),'reload');
 const fullSave=parseSaveImport(full.store.get('game')).save;
 assert.equal(fullSave.exploration.arrivalPending,true);
 assert.equal(fullSave.exploration.location,undefined);
 assert.equal(fullSave.exploration.campaign,undefined);
 assert.equal(sessionClockView(fullSave.minute).time,'10:00');
 assert.deepEqual(fullSave.godWorkshop,save.godWorkshop);
 const blocked=install({failBackup:true});blocked.choose('residents');await blocked.$('#confirmRestart').onclick();
 assert.deepEqual(blocked.history,['game-before-cindy-reset']);
 assert.deepEqual(JSON.parse(blocked.store.get('game')),save);
 assert.match(blocked.$('#restartStatus').textContent,/copie de secours.*n’a pas pu être vérifiée/);
 const locked=install({allowed:false});locked.choose('cindy');await locked.$('#confirmRestart').onclick();
 assert.deepEqual(locked.history,[]);
});

test('the rendered world of a freshly reloaded reset still shows all three revealed public choices',async()=>{
 const {existsSync}=await import('node:fs');
 const {PLACES}=await import('../simulation.mjs');
 const root=new URL('../',import.meta.url);
 const moduleSource=exploration.replace(/from '\/([a-z-]+\.js)'/g,(_all,file)=>{
  let url=new URL('public/'+file,root);
  if(!existsSync(url))url=new URL(file.replace(/\.js$/,'.mjs'),root);
  assert.ok(existsSync(url),file);
  return 'from '+JSON.stringify(url.href);
 });
 const {createExploration}=await import('data:text/javascript;base64,'+Buffer.from(moduleSource).toString('base64'));
 class Element {
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.dataset={};this.classList={add(){},remove(){},toggle(){}};this.open=false;}
  append(...nodes){this.children.push(...nodes);}after(el){this.append(el);}insertBefore(el){this.append(el);}addEventListener(){}setAttribute(){}replaceChildren(...nodes){this.children=nodes;}
  close(){this.open=false;}showModal(){this.open=true;}
 }
 const old=globalThis.document,body=new Element('body'),selectors=new Map();
 globalThis.document={body,hidden:false,createElement:t=>new Element(t),querySelector:s=>{if(!selectors.has(s))selectors.set(s,new Element(s));return selectors.get(s);},querySelectorAll:()=>[]};
 try{
  const {save,effects}=fixture(),next=strictReload(projectCindyResetSave(save,{scope:'cindy',physicalEffects:effects}));
  const colliderSource=game.slice(game.indexOf('let seed=7814'),game.indexOf('const vertexSrc'));
  const buildings=new Function(colliderSource+';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
  const sim=createLifeSimulation(characters,next,stamp,cityOptions);
  const host={buildings,places:PLACES,residents:sim.residents,player:{x:0,z:27,yaw:0,pitch:0},
   toast(){},save(){},clearInput(){},closeChat(){},getRelationship:()=>({apartmentInvited:false}),canVisitVenue:()=>false,
   buildGeometry:draw=>{draw({box(){},cylinder(){},sphere(){}});return [];},setGeometry(){},getLifeClock:()=>({minute:sim.minute})};
  const explore=createExploration(host,next.exploration);
  assert.equal(explore.campaignView.progress.completed,0);assert.equal(explore.worldConsequences.keepsake,null);
  for(const [venue,sign] of [['jardin','CULTURES ET BANDES SPONTANÉES'],['galerie','HYPOTHÈSE A · RECONSTRUCTION'],['cafe','PLACE SILENCIEUSE']]){
   assert.equal(explore.enter(explore.catalog.venueBuilding[venue],{type:'venue',venueId:venue}),true);
   assert.ok(explore.room.signs.some(s=>s.kind==='consequence'&&s.text.includes(sign)),venue);
  }
  assert.deepEqual(explore.snapshot().durableWorld,next.exploration.durableWorld);
  assert.equal(explore.survivalView.credits,0);
 }finally{globalThis.document=old;}
});

test('Noor’s third turn with a private thought does not block either restart scope or its backup',()=>{
 const {save,effects}=fixture();
 save.conversations.npcs.noor=[
  {role:'assistant',content:'Salut, tu cherchais quelqu’un ?'},
  {role:'user',content:'Oui, tu as un moment ?'},
  {role:'assistant',content:'Oui, viens t’asseoir.',thought:'Ça me ferait du bien de parler à quelqu’un.'},
 ];
 const before=copy(save);
 for(const scope of ['cindy','residents']){
  const next=strictReload(projectCindyResetSave(save,{scope,physicalEffects:effects}));
  assert.equal(next.conversations,undefined);
  assert.equal(next.minute,before.minute);
  assert.deepEqual(next.godWorkshop,before.godWorkshop);
  assert.deepEqual(strictReload(save),before);
  assert.deepEqual(save,before);
 }
});


test('restarting a replay clears exactly one session key and never touches the main save',()=>{
 const code=game.slice(game.indexOf('function resetIsolatedPrologue(){'),game.indexOf('const restartDialog='));
 const keys=[],session=new Map([['game','trial'],['other','untouched']]),main=new Map([['game','main-save']]);
 for(const mode of [false,true]){
  const fn=new Function('prologueReplay','qaMode','SAVE_KEY','saveStorage','dialogueRequests','stopNeighbourAI','worldSession','location',code+'return resetIsolatedPrologue();');
  assert.equal(fn(mode,mode,'game', {removeItem:k=>{keys.push(k);session.delete(k);},getItem:k=>session.get(k)??null},{cancelAll(){}},()=>{}, {release(){}},{reload:()=>keys.push('reload')}),mode);
 }
 assert.deepEqual(keys,['game','reload']);
 assert.equal(main.get('game'),'main-save');
 assert.equal(session.get('other'),'untouched');
});

test('a deliberate restart preserves the world but makes the new laboratory pickup payable once again',async()=>{
 const {createSurvival}=await import('../public/survival.js');
 const {save}=fixture();
 const witness=save.exploration.survival;witness.starterCredit40=true;witness.starterOpeningPaid=true;
 const reset=strictReload(projectCindyResetSave(save,{scope:'cindy',restartClock:true}));
 assert.equal(reset.exploration.survival.credits,0);
 assert.equal(reset.exploration.survival.starterOpeningPaid,undefined);
 const player=createSurvival(reset.exploration.survival);
 assert.equal(player.claimArrivalCredits(),true);assert.equal(player.view.credits,40);
 assert.equal(player.claimArrivalCredits(),false);assert.equal(player.view.credits,40);
 const round=strictReload({...reset,exploration:{...reset.exploration,survival:player.snapshot()}});
 assert.equal(createSurvival(round.exploration.survival).claimArrivalCredits(),false);
 assert.deepEqual(reset.cityDirector,save.cityDirector);
});
