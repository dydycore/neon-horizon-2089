import {validPlayerArrivalStyle} from './arrival-opening.js';
import {validateResidentEmotions} from './resident-emotions.js';
import {validateBakeryOven,canResumeBakeryOven,validateGardenFlourLink} from './bakery-oven.js';
import {validCafeDishes} from './cafe-dishes.js';
import {validateResidentAudiobooks} from './resident-audiobooks.js';
import {validateVenueBudgets} from './venue-budgets.js';
import {validateFoundProperty} from './found-property.js';
import {validatePlayerFinance} from './player-finance.js';
import {validateGodTeam,resetGodTeam} from './god-team.js';
import {validatePlayerPractice} from './player-practice.js';
import {validateNeighbourhoodDispatch} from './neighbourhood-dispatch.js';
import {validateResidentBeliefs} from './resident-beliefs.js';
import {validateGodLighting} from './god-lighting.js';
import {validateGodWorkshop} from './god-workshop.js';
import {validDeferredBarOutings,validEscortCheckpoint} from './resident-escort.js';
import {WALK_SPOTS,validWalkRituals} from './walk-rituals.js';
import {validateFictionalCreditTransfers,MAX_TRANSFER_RECEIPTS} from './fictional-credit-transfers.js';
import {validateAssistanceCases} from './assistance-cases.js';
import {validSocialPending,SOCIAL_MAX_PENDING} from './neighbour-life.js';
import {validateCivicOffices} from './civic-offices.js';
import {validateCinemaSurfaceSave,validateCinemaCaptures,validateCinemaArchive} from './cinema-surface.js';
import {validatePlayerObjects} from './player-held-object.js';
import {validateLuggageSnapshot} from './player-luggage.js';
import {validateCityWater} from './city-water.js';
import {validateRoofGarden} from './roof-garden.js';
import {validateGardenTrolley} from './garden-trolley.js';
import {isTransferableInventoryItem} from './survival.js';
import {validateResidentMoves} from './resident-moves.js';
import {validateCityTexts,validateResidentTexts} from './city-texts.js';
import {MAX_PLAYER_SHOP_LOG,validatePlayerShopOrders} from './player-shop-orders.js';
import {validatePlayerHousing,isPlayerHome} from './player-housing.js';
import {validateCinemaProgram,validateRegisseurWorks} from './cinema-program.js';
import {validateCityPlayerRequests,validateResidentDirections} from './city-player-requests.js';
import {validateCityPhone} from './city-phone.js';
import {isWearableTailorOrder,validateTailorOrders} from './tailor-orders.js';
import {validateResidentArt} from './resident-art.js';
import {STARTER_POINT} from './survival.js';
import {validateResidentCareers} from './resident-careers.js';
import {validateResidentLifeGoals} from './resident-life-goals.js';
import {validateResidentInitiatives} from './resident-initiative.js';
import {validateCityInitiatives} from './city-initiatives.js';
import {createCityNutrition,validateCityNutrition} from './city-nutrition.js';
import {validateCityAlcohol} from './city-alcohol.js';
import {validateAirMobility} from './air-mobility.js';
import {validateCityDaybook} from './city-daybook.js';
import {validateRenovations} from './city-renovations.js';
import {validateCitySupply} from './city-supply.js';
import {validCrafting} from './city-crafting.js';
import {validateCityInfluence} from './city-influence.js';
import {validateCityAmbitions} from './city-ambitions.js';
import {validateCityOutings} from './city-outings.js';
import {validateCityMemory} from './city-memory.js';
import {validateCityHousing} from './city-housing.js';
import {validateTrainingSave} from './city-training.js';
import {validateResidentSkills,retainGodSkillDefinitions} from './resident-skills.js';
import {validateResidentPhotoAlbum} from './resident-photo-album.js';
import {validateCargoPrototype} from './cargo-prototype.js';
import {validateCityEquipment} from './city-equipment.js';
import {validateCityFoodChain} from './city-food-chain.js';
import {validateCityInventions} from './city-inventions.js';
import {validateCityProps} from './city-props.js';
/** Local save interchange only. This module never accesses storage, files, DOM,
 * network, credentials or location. The host owns both confirmations, a verified
 * recoverable backup, the selected QA/production store, and any later reload.
 * Validation deliberately does not migrate a save or reset an unknown schema.
 */
import {containsObviousSecret,safeFictionalThought,CONVERSATION_MEMORY_LIMITS} from './conversation-memory.js';
import {createSurvivalState,SURVIVAL_PRODUCTS,RECOVERY_ITEMS,RECOVERY_POINTS,INTERACTIVE_OBJECTS,KEEPSAKE_ITEMS,OWNED_GIFT_ITEMS} from './survival.js';
import {createActivities} from './activities.js';
import {SOCIAL_MAX_TIES,SOCIAL_MAX_HISTORY,validSocialLog} from './neighbour-life.js';
import {validateCityStories} from './city-stories.js';
import {validateDirectorSave} from './city-director.js';
import {validateSocialSave} from './city-social.js';
import {SESSION_START_MINUTE} from './real-game-clock.js';

export const SAVE_TRANSFER_LIMITS=Object.freeze({format:'neon-horizon-save',formatVersion:1,maxBytes:4*1024*1024,maxDepth:20,maxNodes:100000});
export const SAVE_TRANSFER_PRIVACY_WARNING='Ce fichier local peut contenir des conversations avec des personnages fictifs et des notes personnelles saisies. Ne le partagez pas sans le relire. Il ne contient pas la configuration API du serveur. Le filtre de secrets reconnaissables ne garantit pas de repérer toute information sensible.';
const residentIds='nova iris orion elio sora tao lyra kael ada miko sol vega nami leon zara remy yuna axel lila noor finn ines rio maya oscar selene amir tess hugo anouk enzo hana lucas jade pavel aisha nils romy kian lou sacha emma diego alba theo freya malik cora ilan uma'.split(' ');
const residents=new Set(residentIds),forbidden=new Set(['__proto__','prototype','constructor']);
const clues=['place_aurora','year_2089','threshold_trace','protected_gap','two_clocks','welcome_not_order','seuil_opening_trace','seuil_opening_recorder'];
const flags=['work','goal','routine','social','culture'];
const giftIds=['elio','tao','finn','iris','kael'];
const repeatableIds=['sort_parts','repair_radio','cook_meal','grow_planter'];
const activityVenues={sort_parts:'atelier',repair_radio:'atelier',cook_meal:'cantine',grow_planter:'jardin'};
// Browser-local schema for narrative-world.mjs. Keep the two validators aligned;
// tests/v13-save-transfer.test.mjs checks their canonical-state parity.
const narrativePoints=['nw_chime','nw_sign','nw_shade','nw_parts','nw_pause','nw_facade','nw_water','nw_date','nw_route','nw_invitation','nw_gap'];
const narrativeHypotheses=['nw_date','nw_route','nw_invitation','nw_gap'];
const narrativeComparisons=narrativeHypotheses.flatMap((a,i)=>narrativeHypotheses.slice(i+1).map(b=>[a,b].sort().join(':')));
const campaignPoints='arrival_map welcome_record civic_clock sky_register threshold_plate maintenance_scan trace_ledger phase_coupler thermal_balance stellar_phase boot_log split_record case_review garden_cells quiet_bridge grid_council grid_reroute origin_viewer return_check wild_plot blank_wall shared_table repair_bench withdrawn_voice travel_keepsake'.split(' ');
const campaignMissions='first_bearings two_dates silent_threshold right_to_trace three_supports restart_night return_route last_verification your_time'.split(' ');
const campaignChoices={main_trace:['trace_local','trace_shared'],main_route:['route_gentle','route_collective'],main_validation:['validate_return'],ending:['return_home','stay_in_aurora'],garden_without_score:['keep_wild','make_mosaic'],the_absent_fresco:['leave_blank','show_versions'],room_at_the_table:['quiet_seat','shared_story'],useful_disobedience:['document_detour','keep_manual_margin'],right_to_disappear:['retain_authorized_note','mark_absence'],something_to_carry:['carry_thread','carry_cup','carry_ticket']};
const sideMissions=Object.keys(campaignChoices).filter(k=>!k.startsWith('main_')&&k!=='ending');
const campaignJournalIds=[...campaignPoints.map(id=>'point:'+id),...campaignMissions.map(id=>'mission:'+id),...Object.values(campaignChoices).flat().map(id=>'choice:'+id),'choice:wait_before_choice',...['place','year','threshold','provenance','anchors','cause','route','destination'].map(id=>'fact:'+id),'ending:return_home','ending:stay_in_aurora'];
const maxDate=253402300799999;
const saveFields=['playerArrivalStyle','foundProperty','version','minute','speed','paused','savedAt','clockEpochDay','events','residents','clues','seen','knowledge','relationships','conversations','exploration','neighbourLife','cityProps','cityInventions','cityFoodChain','bakeryOven','cityEquipment','cargoPrototype','gardenTrolley','roofGarden','cityWater','cafeBeans','cafeDishes','cityTraining','residentAudiobooks','residentLifeGoals','residentSkills','playerPractice','cityHousing','citizenMemory','cityOutings','cityAmbitions','cityInfluence','cityCrafting','citySupply','cityRenovations','airMobility','airRoof','airGroundResidence','airRoofGuests','cityDaybook','cityAlcohol','cityNutrition','cityInitiatives','residentInitiatives','residentEmotions','residentBeliefs','residentCareers','cityStories','cityDirector','venueBudgets','citySocial','cityPhone','tailorOrders','residentArt','diegoAlbum','cityPlayerRequests','residentDirections','neighbourhoodDispatch','fictionalCreditTransfers','playerFinance','cinemaProgram','regisseurWorks','godLighting','godWorkshop','godTeam','assistanceCases','cinemaSurface','cinemaCaptures','cinemaArchive','playerHousing','civicOffices','cityTexts','residentTexts','playerShop','residentMoves','walkRituals','escortCheckpoint','deferredBarOutings','wornTailorOrder'];

export class SaveTransferError extends Error {
 constructor(code,message){super(message);this.name='SaveTransferError';this.code=code;}
}
const fail=(code,message)=>{throw new SaveTransferError(code,message);};
const invalid=path=>fail('INVALID_SAVE',`Sauvegarde invalide ou non prise en charge (${path}). La partie actuelle reste intacte.`);
const has=(o,k)=>Object.hasOwn(o,k);
function record(value,path){if(!value||typeof value!=='object'||Array.isArray(value)||![Object.prototype,null].includes(Object.getPrototypeOf(value)))invalid(path);return value;}
function object(value,fields,path,required=[]){record(value,path);for(const key of Object.keys(value))if(!fields.includes(key))invalid(path+'.'+key);for(const key of required)if(!has(value,key))invalid(path+'.'+key);return value;}
function number(value,path,min=0,max=1e8,integer=false){if(!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value)))invalid(path);}
const int=(value,path,min=0,max=1e8)=>number(value,path,min,max,true);
function string(value,path,max=100,min=0){if(typeof value!=='string'||value.length<min||value.length>max)invalid(path);}
function bool(value,path){if(typeof value!=='boolean')invalid(path);}
function one(value,allowed,path){if(!allowed.includes(value))invalid(path);}
function version(value,allowed,path){if(!allowed.includes(value))fail('UNSUPPORTED_VERSION',`Version de sauvegarde non prise en charge (${path}). La partie actuelle reste intacte.`);}
function list(value,path,max,validate,min=0){if(!Array.isArray(value)||value.length<min||value.length>max)invalid(path);value.forEach((item,i)=>validate(item,`${path}[${i}]`));}
function optional(o,key,validate,path){if(has(o,key))validate(o[key],path+'.'+key);}
const id=(value,path)=>{string(value,path,99,1);if(!/^[a-z0-9][a-z0-9_:\-/.]*$/.test(value))invalid(path);};
const resident=(value,path)=>{if(!residents.has(value))invalid(path);};
const enumList=(values,max=values.length)=>(value,path)=>{list(value,path,max,(v,p)=>one(v,values,p));if(new Set(value).size!==value.length)invalid(path);};
function map(value,path,max,checkKey,checkValue){record(value,path);const entries=Object.entries(value);if(entries.length>max)invalid(path);for(const [key,item]of entries){checkKey(key,path);checkValue(item,path+'.'+key,key);}}
function numbers(o,keys,path,min,max,integer=false){for(const key of keys)optional(o,key,(v,p)=>number(v,p,min,max,integer),path);}

// Scan before JSON.parse: bounded nesting, forbidden and duplicate object keys.
// JSON.parse still owns the complete JSON grammar; no eval or permissive parser.
function scanJSON(text){
 const stack=[];
 for(let i=0;i<text.length;i++){
  const c=text[i],top=stack.at(-1);
  if(c==='"'){
   const start=i;let closed=false;
   while(++i<text.length){if(text[i]==='\\'){i++;continue;}if(text[i]==='"'){closed=true;break;}}
   if(!closed)fail('INVALID_JSON','Fichier JSON incomplet ou invalide.');
   if(top?.type==='{'&&top.expectKey){let key;try{key=JSON.parse(text.slice(start,i+1));}catch{fail('INVALID_JSON','Fichier JSON invalide.');}if(forbidden.has(key))fail('UNSAFE_KEY','Fichier refusé : clé d’objet non autorisée.');if(top.keys.has(key))fail('DUPLICATE_KEY','Fichier refusé : clé d’objet répétée.');top.keys.add(key);top.expectKey=false;}
  }else if(c==='{'||c==='['){stack.push({type:c,expectKey:c==='{',keys:new Set()});if(stack.length>SAVE_TRANSFER_LIMITS.maxDepth)fail('TOO_DEEP','Fichier trop imbriqué.');}
  else if(c==='}'||c===']')stack.pop();
  else if(c===','&&top?.type==='{')top.expectKey=true;
 }
}
function jsonTree(value,path='save',depth=0,seen=new Set(),count={value:0},omitUndefined=false){
 if(++count.value>SAVE_TRANSFER_LIMITS.maxNodes)fail('TOO_COMPLEX','Fichier trop complexe.');
 if(depth>SAVE_TRANSFER_LIMITS.maxDepth)fail('TOO_DEEP','Fichier trop imbriqué.');
 if(value===null||typeof value==='boolean'||typeof value==='string')return;
 if(typeof value==='number'){if(!Number.isFinite(value))invalid(path);return;}
 if(typeof value!=='object')invalid(path);
 if(seen.has(value))invalid(path);seen.add(value);
 if(!Array.isArray(value))record(value,path);
 else if(Object.getPrototypeOf(value)!==Array.prototype||value.length>SAVE_TRANSFER_LIMITS.maxNodes||Reflect.ownKeys(value).length!==value.length+1||Object.keys(value).some((key,i)=>key!==String(i)))invalid(path);
 for(const key of Reflect.ownKeys(value)){
  if(Array.isArray(value)&&key==='length')continue;
  if(typeof key!=='string'||forbidden.has(key))fail('UNSAFE_KEY','Sauvegarde refusée : clé d’objet non autorisée.');
  const descriptor=Object.getOwnPropertyDescriptor(value,key);
  if(!descriptor.enumerable||!has(descriptor,'value'))invalid(path);
  if(omitUndefined&&!Array.isArray(value)&&descriptor.value===undefined)continue;
  jsonTree(descriptor.value,path+'.'+key,depth+1,seen,count,omitUndefined);
 }
 seen.delete(value);
}
// In-memory snapshots may have absent optional room keys explicitly undefined.
// Omit those just as normal game persistence does; never allow array holes,
// nonfinite values, functions, accessors or toJSON hooks to alter the data.
function snapshotCopy(source){jsonTree(source,'save',0,new Set(),{value:0},true);return JSON.parse(JSON.stringify(source));}
function assertNoSecrets(value){
 if(typeof value==='string'&&containsObviousSecret(value))fail('SECRET_DETECTED','Un secret reconnaissable a été détecté. Retirez-le avant de transférer la sauvegarde, ou exportez sans conversations.');
 if(value&&typeof value==='object')for(const item of Object.values(value))assertNoSecrets(item);
}
const bytes=text=>new TextEncoder().encode(text).byteLength;
function boundedText(text){if(typeof text!=='string')fail('INVALID_FILE','Choisissez un fichier JSON de sauvegarde.');if(text.length>SAVE_TRANSFER_LIMITS.maxBytes||bytes(text)>SAVE_TRANSFER_LIMITS.maxBytes)fail('TOO_LARGE','Le fichier dépasse la limite de 4 Mio.');if(!text.trim())fail('INVALID_JSON','Le fichier est vide.');}
function date(value,path){int(value,path,0,maxDate);}
function isoDate(value,path){if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value))invalid(path);const time=Date.parse(value);date(time,path);if(new Date(time).toISOString()!==value)invalid(path);}

function journal(value,path,max){list(value,path,max,(entry,p)=>{object(entry,['minute','text','npc'],p,['minute','text']);number(entry.minute,p+'.minute');string(entry.text,p+'.text',239);optional(entry,'npc',resident,p);});}
function validateResidentHousehold(value,path){
 object(value,['key','step','seconds','care','last'],path,['key','step','seconds','care']);
 if(typeof value.key!=='string'||!/^h-?\d{1,6}:(evening|quiet|closed)$/.test(value.key))invalid(path+'.key');
 int(value.step,path+'.step',0,2);number(value.seconds,path+'.seconds',0,value.step===2?0:31);number(value.care,path+'.care',0,100);
 optional(value,'last',(r,p)=>{
  object(r,['id','task','minute'],p,['id','task','minute']);
  if(typeof r.id!=='string'||!/^home:h-?\d{1,6}:(evening|quiet|closed):[01]$/.test(r.id))invalid(p+'.id');
  if(!['clean','tidy','project'].includes(r.task))invalid(p+'.task');
  int(r.minute,p+'.minute',0,1e8);
 },path);
}
function validateResidents(value,path,{streetNetwork=false}={}){
 const used=new Set();list(value,path,50,(r,p)=>{
  object(r,['id','x','z','energy','hunger','toilet','social','xp','credits','project','bond','friendship','workProgress','socialProgress','lastVisitDay','lastHelpDay','lastMealKey','lastTaskKey','homeRoutine','journal'],p,['id']);resident(r.id,p+'.id');if(used.has(r.id))invalid(p+'.id');used.add(r.id);
  optional(r,'z',(v,k)=>number(v,k,-110,35),p);
  // Garden passages leave the main avenue but are still within a narrow walkable band.
  const outer=Number.isFinite(r.x)&&Math.abs(r.x)>=22.4&&r.z>=-35&&r.z<=-30.4;
  const xBound=streetNetwork?65:outer?27.25:Number.isFinite(r.z)&&Math.abs(r.z+32)<1.6?22.5:8;
  optional(r,'x',(v,k)=>number(v,k,-xBound,xBound),p);
  numbers(r,['energy','hunger','toilet','social','bond','friendship'],p,0,100);
  numbers(r,['xp','project'],p,0,1e6);numbers(r,['credits'],p,0,1e7);
  numbers(r,['workProgress'],p,0,45);numbers(r,['socialProgress'],p,0,60);
  numbers(r,['lastVisitDay','lastHelpDay'],p,-1,1e8);
  for(const key of ['lastMealKey','lastTaskKey'])optional(r,key,(v,k)=>string(v,k,45),p);
  optional(r,'homeRoutine',validateResidentHousehold,p);
  optional(r,'journal',(v,k)=>journal(v,k,7),p);
 },1);
}
function validateKnowledge(value,path){map(value,path,50,resident,(k,p,npcId)=>{
 object(k,['flags','notes','memory'],p);optional(k,'flags',enumList(flags),p);
 optional(k,'notes',(v,q)=>list(v,q,32,(note,n)=>{object(note,['title','text'],n,['title','text']);string(note.title,n+'.title',79);string(note.text,n+'.text',1200);}),p);
 optional(k,'memory',(m,q)=>{object(m,['version','npcId','hasHeardPastClaim','wasRetracted','claimCount','claimedOriginYear','sharedClueIds'],q,['version','npcId']);version(m.version,[1],q);one(m.npcId,[npcId],q+'.npcId');for(const key of ['hasHeardPastClaim','wasRetracted'])optional(m,key,bool,q);optional(m,'claimCount',(v,n)=>int(v,n,0,1000),q);optional(m,'claimedOriginYear',(v,n)=>{if(v!==null)int(v,n,1900,2088);},q);optional(m,'sharedClueIds',enumList(clues),q);},p);
 });}
function validateRelationships(value,path){object(value,['version','npcs'],path,['version','npcs']);version(value.version,[1],path);map(value.npcs,path+'.npcs',50,resident,(r,p)=>{
 object(r,['trust','interactionCount','respectfulCount','hostileCount','revocationCount','repairNeeded','apartmentInvited','invitedVenueIds','day','rewardedToday','recentHashes','sharedActions'],p);
 numbers(r,['trust'],p,0,100,true);numbers(r,['interactionCount','respectfulCount','hostileCount','revocationCount'],p,0,999,true);numbers(r,['repairNeeded'],p,0,2,true);numbers(r,['day'],p,0,1e6,true);numbers(r,['rewardedToday'],p,0,6,true);
 optional(r,'apartmentInvited',bool,p);optional(r,'invitedVenueIds',enumList(['club_resonance','atelier_reversible','serre_semences']),p);
 optional(r,'sharedActions',enumList(repeatableIds),p);
 optional(r,'recentHashes',(v,k)=>list(v,k,12,(hash,n)=>{if(typeof hash!=='string'||!/^[a-f0-9]{8}$/.test(hash))invalid(n);}),p);
 if(has(r,'respectfulCount')&&has(r,'interactionCount')&&r.respectfulCount>r.interactionCount)invalid(p+'.respectfulCount');
 });}
function validateConversations(value,path){
 object(value,['version','npcs'],path,['version','npcs']);version(value.version,[1],path);let total=0;
 const limits=CONVERSATION_MEMORY_LIMITS;
 map(value.npcs,path+'.npcs',limits.maxResidents,resident,(messages,p)=>{
  let chars=0;
  list(messages,p,limits.maxMessages,(m,q)=>{
   object(m,['role','content','thought'],q,['role','content']);
   one(m.role,['user','assistant'],q+'.role');
   string(m.content,q+'.content',limits.maxMessageCharacters,1);
   // The local conversation writer persists a separate optional fictional
   // thought only on assistant turns. Backup and reset must accept it too.
   optional(m,'thought',(v,k)=>{
    if(m.role!=='assistant'||typeof v!=='string'||!v||v===m.content||safeFictionalThought(v)!==v)invalid(k);
   },q);
   chars+=m.content.length;
  });
  if(chars>limits.maxNpcCharacters)invalid(p);
  total+=chars;
 });
 if(total>CONVERSATION_MEMORY_LIMITS.maxTotalCharacters||JSON.stringify(value).length>CONVERSATION_MEMORY_LIMITS.maxSerializedCharacters)invalid(path);
}
function validateCampaign(value,path){
 object(value,['version','stage','inspected','talked','stageTalks','choices','completedMissions','sideCompleted','journalIds','ending','decisionDeferred','lastEvent'],path,['version']);version(value.version,[1],path);
 optional(value,'stage',(v,p)=>int(v,p,0,9),path);
 optional(value,'inspected',enumList(campaignPoints),path);optional(value,'completedMissions',enumList(campaignMissions),path);optional(value,'sideCompleted',enumList(sideMissions),path);optional(value,'journalIds',enumList(campaignJournalIds),path);
 optional(value,'talked',(v,p)=>list(v,p,50,resident),path);
 optional(value,'stageTalks',(v,p)=>map(v,p,9,(key,q)=>{if(!/^[0-8]$/.test(key))invalid(q);},(v,q)=>list(v,q,50,resident)),path);
 optional(value,'choices',(v,p)=>map(v,p,12,(k,q)=>one(k,Object.keys(campaignChoices),q),(v,q,key)=>one(v,campaignChoices[key],q)),path);
 optional(value,'ending',(v,p)=>one(v,[null,'return_home','stay_in_aurora'],p),path);optional(value,'decisionDeferred',bool,path);
 optional(value,'lastEvent',(e,p)=>{object(e,['accepted','changed','notice','missionCompleted','newStage'],p);optional(e,'accepted',bool,p);optional(e,'changed',bool,p);optional(e,'notice',(v,k)=>string(v,k,2000),p);optional(e,'missionCompleted',(v,k)=>one(v,[null,...campaignMissions],k),p);optional(e,'newStage',(v,k)=>int(v,k,0,9),p);},path);
}
function validateActivities(value,path){
 object(value,['version','completed','sequenceSeed','attempts','lastResults'],path,['version']);version(value.version,[1,2],path);
 optional(value,'completed',(v,p)=>map(v,p,64,(k,q)=>string(k,q,49,1),(v,q)=>int(v,q,0,999)),path);
 optional(value,'sequenceSeed',(v,p)=>int(v,p,0,1e6),path);
 for(const key of ['attempts','lastResults'])optional(value,key,(v,p)=>{
  map(v,p,5,(type,q)=>one(type,['panier','circuit','memoire','ecole','musique'],q),(attempt,q,type)=>{
   const fields={panier:['status','selected'],circuit:['status','board','moves'],memoire:['status','sequence','input','phase'],ecole:['status','answers','phase'],musique:['status','notes']}[type];object(attempt,fields,q,fields);
   const normalized=createActivities({}, {version:2,[key]:{[type]:attempt}}).snapshot()[key][type];
   if(!normalized||fields.some(field=>JSON.stringify(attempt[field])!==JSON.stringify(normalized[field])))invalid(q);
  });
 },path);
 if(value.version===1&&(has(value,'attempts')||has(value,'lastResults')))invalid(path);
}
function validateSurvival(value,path){
 object(value,['version','needs','credits','inventory','keepsakeChoice','elapsedMinutes','allowanceDay','helpCount','nextWorkAt','collectedRecovery','starterCredit40','starterOpeningPaid','claimedGifts','objectProgress','repeatableProgress'],path,['version']);version(value.version,[1,2],path);
 optional(value,'needs',(v,p)=>map(v,p,5,(k,q)=>one(k,['food','water','energy','toilet','hygiene'],q),(n,q)=>number(n,q,0,100)),path);
 numbers(value,['credits','helpCount'],path,0,9999,true);numbers(value,['elapsedMinutes','nextWorkAt'],path,0,1e8);numbers(value,['allowanceDay'],path,0,1e8,true);
 const items=[...SURVIVAL_PRODUCTS,...RECOVERY_ITEMS,...OWNED_GIFT_ITEMS];optional(value,'inventory',(v,p)=>map(v,p,items.length,(k,q)=>one(k,items.map(i=>i.id),q),(n,q,k)=>int(n,q,0,items.find(i=>i.id===k).maxStack||20)),path);
 optional(value,'keepsakeChoice',(v,p)=>one(v,[null,...KEEPSAKE_ITEMS.map(item=>item.choiceId)],p),path);
 const carried=KEEPSAKE_ITEMS.filter(item=>value.inventory?.[item.id]>0);
 if(carried.length>1)invalid(path+'.inventory');
 if(carried.length&&has(value,'keepsakeChoice')&&value.keepsakeChoice!==carried[0].choiceId)invalid(path+'.keepsakeChoice');
 optional(value,'collectedRecovery',(v,p)=>map(v,p,RECOVERY_POINTS.length+1,(k,q)=>one(k,[STARTER_POINT.id,...RECOVERY_POINTS.map(i=>i.id)],q),(n,q)=>int(n,q,0,1e8)),path);
 optional(value,'starterCredit40',(v,p)=>one(v,[true],p),path);
 optional(value,'starterOpeningPaid',(v,p)=>one(v,[true],p),path);
 if(value.starterCredit40&&!has(value.collectedRecovery||{},STARTER_POINT.id))invalid(path+'.starterCredit40');
 optional(value,'claimedGifts',(v,p)=>map(v,p,giftIds.length,(k,q)=>one(k,giftIds,q),(n,q)=>one(n,[true],q)),path);
 optional(value,'objectProgress',(v,p)=>map(v,p,INTERACTIVE_OBJECTS.length,(k,q)=>one(k,INTERACTIVE_OBJECTS.map(i=>i.id),q),(n,q,k)=>int(n,q,1,k==='repair_lamp'?3:2)),path);
 optional(value,'repeatableProgress',(v,p)=>map(v,p,4,(k,q)=>one(k,repeatableIds,q),(progress,q,key)=>{
  object(progress,['stage','completedCount','nextAt','locationId','recipe','readyAt'],q,['stage','completedCount','nextAt']);int(progress.stage,q+'.stage',0,2);int(progress.completedCount,q+'.completedCount',0,999999);number(progress.nextAt,q+'.nextAt');
  if(progress.stage>0){string(progress.locationId,q+'.locationId',80,1);if(progress.locationId!==activityVenues[key]&&!(key==='cook_meal'&&/^home:[a-z][a-z0-9_-]{0,31}$/.test(progress.locationId)))invalid(q+'.locationId');}
  else if(has(progress,'locationId')||has(progress,'recipe')||has(progress,'readyAt'))invalid(q);
  if(key==='cook_meal'&&progress.stage>0)one(progress.recipe,['bread_meal','fruit_meal'],q+'.recipe');else if(has(progress,'recipe'))invalid(q+'.recipe');
  if(key==='grow_planter'&&progress.stage===2){number(progress.readyAt,q+'.readyAt',Number.MIN_VALUE,1e8);}else if(has(progress,'readyAt'))invalid(q+'.readyAt');
 }),path);
}
function validateExperiences(value,path){
 object(value,['version','cycles','journal','npcs','trail'],path,['version']);version(value.version,[1],path);
 const trail=(v,p)=>{object(v,['sortCycle','repairCycle','inspected'],p);numbers(v,['sortCycle','repairCycle'],p,0,999999,true);optional(v,'inspected',bool,p);};
 const entry=(r,p,witnesses)=>{
  record(r,p);const fields=r.type==='activity'?['type','activityId','cycle','venueId','day']:['type','pointId','venueId','day'];object(r,[...fields,...(witnesses?['witnessIds']:[])],p,fields);one(r.type,['activity','inspect'],p+'.type');int(r.day,p+'.day',0,1e6);
  if(r.type==='activity'){one(r.activityId,repeatableIds,p+'.activityId');int(r.cycle,p+'.cycle',1,999999);one(r.venueId,[activityVenues[r.activityId]],p+'.venueId');}
  else{one(r.pointId,['maintenance_scan'],p+'.pointId');one(r.venueId,['atelier'],p+'.venueId');}
  if(witnesses)optional(r,'witnessIds',enumList(residentIds,8),p);
 };
 optional(value,'cycles',(v,p)=>map(v,p,4,(k,q)=>one(k,repeatableIds,q),(v,q)=>int(v,q,0,999999)),path);
 optional(value,'journal',(v,p)=>list(v,p,24,(r,q)=>entry(r,q,true)),path);
 optional(value,'npcs',(v,p)=>map(v,p,50,resident,(n,q)=>{object(n,['memories','shared','trail'],q);optional(n,'memories',(v,k)=>list(v,k,6,(r,j)=>entry(r,j,false)),q);optional(n,'shared',enumList(repeatableIds),q);optional(n,'trail',trail,q);}),path);
 optional(value,'trail',trail,path);
}
function validateNarrative(value,path){
 const fields=['version','inspected','comparisons','corroborated','choices','lastEvent'];
 object(value,fields,path,fields);version(value.version,[1],path);
 enumList(narrativePoints)(value.inspected,path+'.inspected');
 enumList(narrativeComparisons)(value.comparisons,path+'.comparisons');
 enumList(narrativeHypotheses)(value.corroborated,path+'.corroborated');
 for(const pair of value.comparisons)if(!pair.split(':').every(id=>value.inspected.includes(id)))invalid(path+'.comparisons');
 for(const hypothesis of value.corroborated)if(!value.comparisons.some(pair=>pair.split(':').includes(hypothesis)))invalid(path+'.corroborated');
 const choices=value.choices;object(choices,['recording','guide'],path+'.choices',['recording','guide']);
 one(choices.recording,[null,'local','none'],path+'.choices.recording');one(choices.guide,[null,'iris','orion','private'],path+'.choices.guide');
 if(choices.recording!==null&&!value.inspected.includes('nw_pause'))invalid(path+'.choices.recording');
 if(choices.guide!==null&&(!value.inspected.includes('nw_shade')||choices.recording===null))invalid(path+'.choices.guide');
 // Match the authoritative validator's canonical representation, without
 // migrating, awarding actions or silently dropping fields during transfer.
 if(JSON.stringify(choices)!==JSON.stringify({recording:choices.recording,guide:choices.guide}))invalid(path+'.choices');
 const event=value.lastEvent;object(event,['accepted','changed','notice'],path+'.lastEvent',['accepted','changed','notice']);
 bool(event.accepted,path+'.lastEvent.accepted');bool(event.changed,path+'.lastEvent.changed');string(event.notice,path+'.lastEvent.notice',200);
}
function validateLocation(value,path){
 record(value,path);one(value.type,['street','venue','apartment','lobby','landing','elevator','bridge'],path+'.type');const street=value.type==='street';
 object(value,street?['type','x','z','yaw','pitch']:['type','buildingId','floor','venueId','residentId',...(value.type==='bridge'?['bridgeId']:[]),'x','z','yaw','pitch'],path,street?['type','x','z','yaw','pitch']:['type','buildingId','floor','x','z','yaw','pitch']);
 number(value.x,path+'.x',street?-65:-11,street?65:11);number(value.z,path+'.z',street?-105:-13,street?32:13);number(value.yaw,path+'.yaw',-1000,1000);number(value.pitch,path+'.pitch',-1.2,1.2);
 if(!street){string(value.buildingId,path+'.buildingId',80,1);int(value.floor,path+'.floor',0,30);optional(value,'venueId',(v,p)=>string(v,p,80,1),path);optional(value,'residentId',(v,p)=>{if(!isPlayerHome(v))resident(v,p);},path);if(value.type==='bridge'){one(value.bridgeId,['passerelle-des-prismes','passerelle-des-lueurs'],path+'.bridgeId');if(value.floor!==4||has(value,'venueId')||has(value,'residentId'))invalid(path);}if(value.type==='venue'&&!has(value,'venueId'))invalid(path+'.venueId');if(value.type==='apartment'&&!has(value,'residentId'))invalid(path+'.residentId');}
}
function validateExploration(value,path){
 object(value,['version','campaign','visited','daily','survival','activities','experiences','narrative','location','luggage','playerObjects','durableWorld','pendingStreetArrivals','pendingStreetDepartures','arrivalPending','cafeChairPose','seuilWakePending','arrivalTrace'],path,['version']);version(value.version,[1],path);
 optional(value,'arrivalTrace',(v,p)=>{if(v!==true||has(value,'arrivalPending'))invalid(p);},path);
 optional(value,'arrivalPending',(v,p)=>{if(v!==true||has(value,'location')||has(value,'campaign'))invalid(p);},path);
 optional(value,'seuilWakePending',(v,p)=>{if(v!==true||value.location?.type!=='venue'||value.location.venueId!=='seuil')invalid(p);},path);
 optional(value,'cafeChairPose',(v,p)=>{if(v!==1)invalid(p);},path);
 optional(value,'durableWorld',validateDurableWorld,path);
 const pendingIds=new Set();
 optional(value,'pendingStreetArrivals',(rows,p)=>list(rows,p,64,(r,q)=>{
  const fields=['id','destination','x','z'];
  object(r,fields,q,fields);resident(r.id,q+'.id');
  if(pendingIds.has(r.id))invalid(q+'.id');pendingIds.add(r.id);
  string(r.destination,q+'.destination',140,1);
  if(!/^[a-z0-9_-]+:(venue|apartment|lobby|landing|elevator):[a-z0-9_:-]*$/.test(r.destination))invalid(q+'.destination');
  number(r.x,q+'.x',-65,65);number(r.z,q+'.z',-105,32);
 }),path);
 const departureIds=new Set();
 optional(value,'pendingStreetDepartures',(rows,p)=>list(rows,p,64,(r,q)=>{
  const fields=['id','planKey','x','z'];
  object(r,fields,q,fields);resident(r.id,q+'.id');
  if(departureIds.has(r.id)||pendingIds.has(r.id))invalid(q+'.id');departureIds.add(r.id);
  string(r.planKey,q+'.planKey',240,1);number(r.x,q+'.x',-65,65);number(r.z,q+'.z',-105,32);
 }),path);
 optional(value,'campaign',validateCampaign,path);optional(value,'visited',(v,p)=>list(v,p,1600,(n,q)=>string(n,q,99)),path);
 optional(value,'daily',(v,p)=>map(v,p,4,(k,q)=>one(k,['meal','toilet','rest','leisure'],q),(n,q)=>int(n,q,0,9999)),path);
 optional(value,'playerObjects',(v,p)=>{if(!validatePlayerObjects(v,isTransferableInventoryItem))invalid(p);},path);
 optional(value,'luggage',(v,p)=>{if(!validateLuggageSnapshot(v,isTransferableInventoryItem,id=>residents.has(id)))invalid(p);},path);
 optional(value,'survival',validateSurvival,path);optional(value,'activities',validateActivities,path);
 optional(value,'experiences',validateExperiences,path);optional(value,'narrative',validateNarrative,path);optional(value,'location',validateLocation,path);
}
function validateNeighbourLife(value,path){
 object(value,['version','ties','log','omitted','pending'],path,['version','ties']);version(value.version,[1],path);
 const known=new Set();
 list(value.ties,path+'.ties',SOCIAL_MAX_TIES,(row,p)=>{
  if(!Array.isArray(row)||row.length!==4||typeof row[0]!=='string')invalid(p);
  const [a,b,...extra]=row[0].split(':');
  if(extra.length||!(a<b)||known.has(row[0]))invalid(p);
  resident(a,p);resident(b,p);known.add(row[0]);
  int(row[1],p+'.count',1,9999);int(row[2],p+'.affinity',-12,12);int(row[3],p+'.last',0,1e8);
 });
 optional(value,'omitted',(v,p)=>int(v,p,0,1e8),path);
 const suspended=new Set();
 optional(value,'pending',(v,p)=>list(v,p,SOCIAL_MAX_PENDING,(row,entry)=>{
  if(!validSocialPending(row,id=>residents.has(id)))invalid(entry);
  const pair=[...row.people].sort().join(':');if(suspended.has(pair))invalid(entry);suspended.add(pair);
 }),path);
 optional(value,'log',(v,p)=>list(v,p,SOCIAL_MAX_HISTORY,(row,entry)=>{if(!validSocialLog(row,id=>residents.has(id)))invalid(entry);}),path);
}
// A small compatibility gate for automatic release changes. Do not use
// file-import privacy/filter rules to silently rewrite browser saves.
function compatibleCreditJournal(current,prior){
 const known=id=>residents.has(id);
 if(!validateFictionalCreditTransfers(current,known))return false;
 if(!prior)return true;
 if(!validateFictionalCreditTransfers(prior,known)||current.next<prior.next)return false;
 const indexed=new Map(current.rows.map(row=>[row.id,row]));
 const fingerprint=r=>JSON.stringify([r.npcId,r.direction,r.amount,r.minute,r.reason,r.resource,
  r.before.player,r.before.npc,r.after.player,r.after.npc]);
 return prior.rows.every(row=>{
  const retained=indexed.get(row.id);
  return retained?fingerprint(retained)===fingerprint(row):
   current.rows.length===MAX_TRANSFER_RECEIPTS&&row.id<current.rows[0].id;
 });
}
function compatibleGroundObjects(current,previous){
 if(!validatePlayerObjects(current,isTransferableInventoryItem))return false;
 if(previous===undefined)return true;
 if(!validatePlayerObjects(previous,isTransferableInventoryItem)||current.next<previous.next)return false;
 const before=new Map(previous.ground.map(row=>[row.id,row]));
 // An older ground ID can disappear through pickup, but cannot become a
 // different object, change address, or reappear from a prior checkpoint.
 return current.ground.every(row=>{
  if(row.id>=previous.next)return true;
  const old=before.get(row.id);
  return old&&old.itemId===row.itemId&&old.scene===row.scene&&old.x===row.x&&old.z===row.z;
 });
}

function compatiblePlayerShop(current,previous){
 const valid=value=>validatePlayerShopOrders(value,id=>residents.has(id));
 if(!valid(current))return false;
 if(previous===undefined)return true;
 if(!valid(previous)||current.nextId<previous.nextId)return false;
 const finishes=new Map((current.displayFinishes||[]).map(r=>[r.id,r]));
 for(const row of previous.displayFinishes||[]){
  const now=finishes.get(row.id);
  if(!now||now.revision<row.revision||now.revision===row.revision&&now.tone!==row.tone)return false;
 }

 if(current.nextId===previous.nextId&&Object.keys(previous.stock).some(k=>current.stock[k]!==previous.stock[k]))return false;
 for(const reserve of ['soupDepotUnits','soilDepotUnits','feedDepotUnits'])if(previous[reserve]!==undefined&&
    (!Number.isInteger(current[reserve])||current[reserve]>previous[reserve]))return false;
 for(const priorSoup of previous.orders.filter(r=>r.freight?.reserved)){
  const now=current.orders.find(r=>r.id===priorSoup.id);
  if(now){
   if(!now.freight?.reserved||now.venue!==priorSoup.venue||now.item!==priorSoup.item||now.placed!==priorSoup.placed||now.remaining>priorSoup.remaining||
      priorSoup.freight.pickedAt!==null&&(now.freight.pickedAt!==priorSoup.freight.pickedAt||now.freight.carrier!==priorSoup.freight.carrier)||
      priorSoup.freight.moved&&!now.freight.moved)return false;
  }else if(!current.log.some(r=>r.type==='delivered'&&r.venue===priorSoup.venue&&r.item===priorSoup.item&&r.orderId===priorSoup.id)&&
    !(current.log.length===MAX_PLAYER_SHOP_LOG&&current.log[0].id>previous.nextId))return false;
 }
 const indexed=new Map(current.log.map(row=>[row.id,row]));
 const newKitchen=current.log.filter(r=>r.type==='kitchen_purchase'&&r.id>=previous.nextId);
 if(newKitchen.length&&previous.nextId>=current.log[0]?.id){
  const delta=current.log.filter(r=>r.id>=previous.nextId&&r.venue==='epicerie'&&r.item==='banane').reduce((sum,r)=>
   sum+(['delivered','local_delivered'].includes(r.type)?r.quantity:['sale','kitchen_purchase'].includes(r.type)?-r.quantity:0),0);
  if(current.stock['epicerie:banane']!==previous.stock['epicerie:banane']+delta)return false;
 }
 const fingerprint=r=>JSON.stringify([r.id,r.venue,r.item,r.clerk,r.minute,r.quantity,r.total,r.balanceBefore,r.balanceAfter,r.unitId]);
 return previous.log.filter(row=>row.type==='sale'||row.type==='kitchen_purchase').every(row=>{
  const result=indexed.get(row.id);
  return result?result.type===row.type&&fingerprint(result)===fingerprint(row):
   current.log.length===MAX_PLAYER_SHOP_LOG&&row.id<current.log[0].id;
 });
}

function compatibleFoodCustody(fresh,prior){
 if(!validateCityFoodChain(fresh,id=>residents.has(id)))return false;
 if(!prior)return true;
 if(!validateCityFoodChain(prior,id=>residents.has(id)))return false;
 return prior.lots.filter(l=>l.receivedAt===null&&l.carrier||l.lockerAt!=null||l.stockedAt!=null).every(old=>{
  const row=fresh.lots.find(n=>n.id===old.id);
  // The short archival list may roll over after legitimate newer sales.
  // A paid, unsold fruit must still exist, including while in the locker.
  if(!row)return old.servedAt!=null&&fresh.lots.length>=9&&
   fresh.lots.some(n=>n.dispatchedAt>old.servedAt&&!prior.lots.some(p=>p.id===n.id));
  if(old.carrier!==row.carrier||old.grower!==row.grower||old.dispatchedAt!==row.dispatchedAt||old.moved&&!row.moved)return false;
  return old.lockerAt==null&&old.stockedAt==null||['lockerAt','receivedAt','receivedBy','preparedAt','preparedBy','servedAt','buyerId','clerkId','stockedAt']
   .every(k=>old[k]==null||old[k]===row[k]);
 });
}
function compatibleCantineLocker(fresh,prior){
 if(!validateCitySupply(fresh,id=>residents.has(id)))return false;
 if(!prior)return true;
 if(!validateCitySupply(prior,id=>residents.has(id)))return false;
 const deposited=prior.orders.find(r=>r.site==='cantine'&&r.depositedAt!=null);
 if(!deposited)return true;
 const same=fresh.orders.find(r=>r.site==='cantine'&&r.minute===deposited.minute);
 if(same)return ['depositedAt','pickedAt','moved','carrier','reason'].every(key=>same[key]===deposited[key]);
 return fresh.events.some(e=>e.site==='cantine'&&e.type==='shop_supply'&&e.minute>deposited.depositedAt&&e.reason===deposited.reason);
}

function compatibleResidentSkills(fresh,previous){
 if(!validateResidentSkills(fresh,id=>residents.has(id)))return false;
 if(!previous)return true;
 if(!validateResidentSkills(previous,id=>residents.has(id)))return false;
 const saved=new Map(fresh.evidence.map(e=>[e.actor+':'+e.id,e]));
 return (previous.definitions||[]).every((o,i)=>{
  const n=fresh.definitions?.[i];
  return n&&o.id===n.id&&o.createdAt===n.createdAt&&o.eligibleAfter===n.eligibleAfter&&o.source===n.source&&o.actor===n.actor&&o.label===n.label;
 })&&previous.evidence.every(o=>{
  const n=saved.get(o.actor+':'+o.id);
  return n&&o.minute===n.minute&&o.mode===n.mode&&o.skill===n.skill&&o.variant===n.variant;
 });
}
export function canResumeReleaseSave(save,prepared=null){
 if(!save||typeof save!=='object')return false;
 const protectedRoots=['playerArrivalStyle','cityPlayerRequests','godTeam','godWorkshop','residentSkills','godLighting','cinemaSurface','cinemaCaptures','cinemaArchive','regisseurWorks',
  'cinemaProgram','cityProps','playerShop','cityFoodChain','bakeryOven','citySupply','relationships','conversations','exploration','fictionalCreditTransfers','playerFinance'];
 if(prepared&&protectedRoots.some(k=>has(prepared,k)&&!has(save,k)))return false;
 if(has(save,'playerArrivalStyle')&&(!validPlayerArrivalStyle(save.playerArrivalStyle)||
  (prepared?.playerArrivalStyle&&['body','jeans','shirt'].some(k=>save.playerArrivalStyle[k]!==prepared.playerArrivalStyle[k]))))return false;
 try{
  if(has(save,'relationships')){
   validateRelationships(save.relationships,'save.relationships');
   if(prepared?.relationships&&Object.keys(prepared.relationships.npcs||{}).some(id=>!has(save.relationships.npcs,id)))return false;
  }
  if(prepared?.cityPlayerRequests?.meetings?.length){
   const fresh=save.cityPlayerRequests?.meetings;
   if(!Array.isArray(fresh)||prepared.cityPlayerRequests.meetings.some(old=>!fresh.some(row=>
    row&&row.npc===old.npc&&row.venue===old.venue&&row.at===old.at&&row.created===old.created&&
    // 'waiting' confirms current presence, not permanent attendance. The
    // same reservation returns to 'planned' when its guest steps away.
    (row.status===old.status||['planned','waiting'].includes(old.status)))))return false;
  }
  if(prepared?.godTeam?.agents?.length){
   if(!validateGodTeam(save.godTeam)||prepared.godTeam.agents.some(old=>!save.godTeam.agents.some(a=>
    a.id===old.id&&(a.profileVersion??1)===(old.profileVersion??1)&&(a.procedureVersion??1)===(old.procedureVersion??1)&&
    a.observed>=old.observed&&a.closed>=old.closed)))return false;
  }
  if(has(save,'foundProperty')&&!validateFoundProperty(save.foundProperty))return false;
  if(has(prepared??{},'foundProperty')&&JSON.stringify(save.foundProperty)!==JSON.stringify(prepared.foundProperty))return false;
  if(has(save,'conversations'))validateConversations(save.conversations,'save.conversations');
  if(has(save,'exploration')){
   const place=save.exploration;
   if(!place||place.version!==1||(prepared?.exploration&&has(prepared.exploration,'survival')&&!has(place,'survival')))return false;
   if((prepared?.exploration&&has(prepared.exploration,'luggage')&&!has(place,'luggage'))||
      (has(place,'luggage')&&!validateLuggageSnapshot(place.luggage,isTransferableInventoryItem,id=>residents.has(id))))return false;
   if((prepared?.exploration&&has(prepared.exploration,'playerObjects')&&!has(place,'playerObjects'))||
      (has(place,'playerObjects')&&!compatibleGroundObjects(place.playerObjects,prepared?.exploration?.playerObjects)))return false;
   if(has(place,'survival')){
    const wallet=place.survival;
    if(!wallet||![1,2].includes(wallet.version))return false;
    const restored=createSurvivalState(wallet);
    if(has(wallet,'credits')&&wallet.credits!==restored.credits)return false;
    if(has(wallet,'inventory')&&(!wallet.inventory||typeof wallet.inventory!=='object'||Array.isArray(wallet.inventory)||
      Object.entries(wallet.inventory).some(([key,count])=>!Object.hasOwn(restored.inventory,key)||restored.inventory[key]!==count)))return false;
   }
  }
 }catch{return false;}
 return save.version===1&&Number.isFinite(save.minute)&&save.minute>=0&&save.minute<=1e8&&
  Array.isArray(save.residents)&&save.residents.length>0&&save.residents.every(n=>n&&residents.has(n.id))&&
  new Set(save.residents.map(n=>n.id)).size===save.residents.length&&
  (!has(save,'residentAudiobooks')||validateResidentAudiobooks(save.residentAudiobooks,id=>residents.has(id)))&&
  (!has(save,'residentLifeGoals')||validateResidentLifeGoals(save.residentLifeGoals,id=>residents.has(id)))&&
  (!has(save,'residentSkills')||compatibleResidentSkills(save.residentSkills,prepared?.residentSkills))&&
  (!has(save,'diegoAlbum')||validateResidentPhotoAlbum(save.diegoAlbum))&&
  (!has(save,'cargoPrototype')||validateCargoPrototype(save.cargoPrototype,id=>residents.has(id)))&&
  (!has(save,'gardenTrolley')||validateGardenTrolley(save.gardenTrolley,id=>residents.has(id)))&&
  (!has(save,'cityEquipment')||validateCityEquipment(save.cityEquipment,id=>residents.has(id)))&&
  (!has(save,'cityFoodChain')||compatibleFoodCustody(save.cityFoodChain,prepared?.cityFoodChain))&&
  (has(save,'bakeryOven')?canResumeBakeryOven(save.bakeryOven,prepared?.bakeryOven)&&validateGardenFlourLink(save.bakeryOven,save.cityInventions):!prepared?.bakeryOven?.garden)&&
  (!has(save,'citySupply')||compatibleCantineLocker(save.citySupply,prepared?.citySupply))&&
  (!has(save,'cityProps')||validateCityProps(save.cityProps))&&
  (!has(save,'playerShop')||compatiblePlayerShop(save.playerShop,prepared?.playerShop))&&
  (!has(save,'playerFinance')||validatePlayerFinance(save.playerFinance)&&(!prepared?.playerFinance||save.playerFinance.next>=prepared.playerFinance.next&&
   (save.playerFinance.next!==prepared.playerFinance.next||save.playerFinance.balance===prepared.playerFinance.balance)))&&
  (!has(save,'fictionalCreditTransfers')||compatibleCreditJournal(save.fictionalCreditTransfers,prepared?.fictionalCreditTransfers))&&
  (!has(save,'cityPlayerRequests')||validateCityPlayerRequests(save.cityPlayerRequests,id=>residents.has(id)))&&
  (!has(save,'godTeam')||validateGodTeam(save.godTeam))&&
  (!has(save,'godWorkshop')||validateGodWorkshop(save.godWorkshop,id=>residents.has(id)))&&
  (!has(save,'godLighting')||validateGodLighting(save.godLighting))&&
  (!has(save,'cinemaSurface')||validateCinemaSurfaceSave(save.cinemaSurface))&&
  (!has(save,'cinemaCaptures')||validateCinemaCaptures(save.cinemaCaptures))&&
  (!has(save,'cinemaArchive')||validateCinemaArchive(save.cinemaArchive))&&
  (!has(save,'regisseurWorks')||validateRegisseurWorks(save.regisseurWorks))&&
  (!has(save,'cinemaProgram')||validateCinemaProgram(save.cinemaProgram));
}

function validateSave(save){
 object(save,saveFields,'save',['version','minute','residents']);version(save.version,[1],'save');number(save.minute,'save.minute');validateResidents(save.residents,'save.residents',{streetNetwork:!!(save.airMobility||save.residentDirections)});
 optional(save,'clockEpochDay',(v,p)=>int(v,p,0,200000), 'save');
 optional(save,'speed',(v,p)=>one(v,[1,4],p),'save');optional(save,'paused',bool,'save');optional(save,'savedAt',date,'save');optional(save,'events',(v,p)=>journal(v,p,20),'save');
 optional(save,'godTeam',(v,p)=>{if(!validateGodTeam(v))invalid(p);},'save');
 optional(save,'playerArrivalStyle',(v,p)=>{if(!validPlayerArrivalStyle(v))invalid(p);},'save');
 optional(save,'foundProperty',(v,p)=>{if(!validateFoundProperty(v))invalid(p);},'save');
 optional(save,'clues',enumList(clues),'save');optional(save,'seen',enumList(residentIds),'save');optional(save,'knowledge',validateKnowledge,'save');optional(save,'relationships',validateRelationships,'save');optional(save,'conversations',validateConversations,'save');optional(save,'exploration',validateExploration,'save');
 optional(save,'neighbourLife',validateNeighbourLife,'save');
 optional(save,'deferredBarOutings',(v,p)=>{if(!validDeferredBarOutings(v,id=>residents.has(id))||Object.values(v).some(minute=>minute>Math.floor(save.minute)))invalid(p);},'save');
 optional(save,'escortCheckpoint',(v,p)=>{if(!validEscortCheckpoint(v,id=>residents.has(id),spot=>Object.hasOwn(WALK_SPOTS,spot)))invalid(p);},'save');
 optional(save,'walkRituals',(v,p)=>{if(!validWalkRituals(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'residentCareers',(v,p)=>{if(!validateResidentCareers(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'residentEmotions',(v,p)=>{if(!validateResidentEmotions(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'residentInitiatives',(v,p)=>{if(!validateResidentInitiatives(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityInitiatives',(v,p)=>{if(!validateCityInitiatives(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityNutrition',(v,p)=>{if(!validateCityNutrition(v,residents))invalid(p);},'save');
 optional(save,'cityAlcohol',(v,p)=>{if(!validateCityAlcohol(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'airMobility',(v,p)=>{if(!validateAirMobility(v,residentIds))invalid(p);},'save');
 optional(save,'cafeBeans',(v,p)=>int(v,p,0,18),'save');
 optional(save,'cafeDishes',(v,p)=>{if(!validCafeDishes(v))invalid(p);},'save');
 optional(save,'cityWater',(v,p)=>{if(!validateCityWater(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'roofGarden',(v,p)=>{if(!validateRoofGarden(v))invalid(p);},'save');
 optional(save,'airRoof',(v,p)=>{if(typeof v!=='string'||!/^(?:roof:building-[0-9]{1,3}|balcony:building-[0-9]{1,3}:[a-z0-9_-]{1,40})$/.test(v)||save.exploration?.location?.type!=='street')invalid(p);},'save');
 optional(save,'airGroundResidence',(v,p)=>{if(typeof v!=='string'||!/^building-[0-9]{1,3}$/.test(v)||save.airRoof||save.exploration?.location?.type!=='street')invalid(p);},'save');
 optional(save,'airRoofGuests',(v,p)=>{const ids=new Set();list(v,p,3,(entry,path)=>{
  object(entry,['id','roof','until'],path,['id','roof','until']);resident(entry.id,path+'.id');
  if(ids.has(entry.id)||typeof entry.roof!=='string'||!/^roof:building-[0-9]{1,3}$/.test(entry.roof))invalid(path);
  ids.add(entry.id);number(entry.until,path+'.until',0,1e10);
 });},'save');
 optional(save,'cityDaybook',(v,p)=>{if(!validateCityDaybook(v,residents))invalid(p);},'save');
 optional(save,'cityRenovations',(v,p)=>{if(!validateRenovations(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'citySupply',(v,p)=>{if(!validateCitySupply(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityCrafting',(v,p)=>{if(!validCrafting(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityInfluence',(v,p)=>{if(!validateCityInfluence(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityAmbitions',(v,p)=>{if(!validateCityAmbitions(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityOutings',(v,p)=>{if(!validateCityOutings(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'citizenMemory',(v,p)=>{if(!validateCityMemory(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityHousing',(v,p)=>{if(!validateCityHousing(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'residentAudiobooks',(v,p)=>{if(!validateResidentAudiobooks(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'residentLifeGoals',(v,p)=>{if(!validateResidentLifeGoals(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityTraining',(v,p)=>{if(!validateTrainingSave(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'playerPractice',(v,p)=>{if(!validatePlayerPractice(v))invalid(p);},'save');
 optional(save,'residentSkills',(v,p)=>{if(!validateResidentSkills(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'diegoAlbum',(v,p)=>{if(!validateResidentPhotoAlbum(v))invalid(p);},'save');
 optional(save,'cargoPrototype',(v,p)=>{if(!validateCargoPrototype(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'gardenTrolley',(v,p)=>{if(!validateGardenTrolley(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityEquipment',(v,p)=>{if(!validateCityEquipment(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityFoodChain',(v,p)=>{if(!validateCityFoodChain(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'bakeryOven',(v,p)=>{if(!validateBakeryOven(v)||!validateGardenFlourLink(v,save.cityInventions))invalid(p);},'save');
 optional(save,'cityInventions',(v,p)=>{if(!validateCityInventions(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityProps',(v,p)=>{if(!validateCityProps(v))invalid(p);},'save');
 optional(save,'cityStories',(v,p)=>{if(!validateCityStories(v))invalid(p);},'save');
 optional(save,'cityPhone',(v,p)=>{if(!validateCityPhone(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'tailorOrders',(v,p)=>{if(!validateTailorOrders(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'wornTailorOrder',(id,p)=>{if(typeof id!=='string'||!save.tailorOrders?.orders.some(o=>o.id===id&&isWearableTailorOrder(o)))invalid(p);},'save');
 optional(save,'residentMoves',(v,p)=>{if(!validateResidentMoves(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityTexts',(v,p)=>{if(!validateCityTexts(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'residentTexts',(v,p)=>{if(!validateResidentTexts(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'playerShop',(v,p)=>{if(!validatePlayerShopOrders(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'civicOffices',(v,p)=>{if(!validateCivicOffices(v,{unit:isPlayerHome,known:id=>residents.has(id)}))invalid(p);},'save');
 optional(save,'playerHousing',(v,p)=>{if(!validatePlayerHousing(v))invalid(p);},'save');
 optional(save,'playerFinance',(v,p)=>{if(!validatePlayerFinance(v))invalid(p);},'save');
 optional(save,'fictionalCreditTransfers',(v,p)=>{if(!validateFictionalCreditTransfers(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'assistanceCases',(v,p)=>{if(!validateAssistanceCases(v))invalid(p);},'save');
 optional(save,'cinemaSurface',(v,p)=>{if(!validateCinemaSurfaceSave(v))invalid(p);},'save');
 optional(save,'cinemaCaptures',(v,p)=>{if(!validateCinemaCaptures(v))invalid(p);},'save');
 optional(save,'cinemaArchive',(v,p)=>{if(!validateCinemaArchive(v))invalid(p);},'save');
 optional(save,'neighbourhoodDispatch',(v,p)=>{if(!validateNeighbourhoodDispatch(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'residentBeliefs',(v,p)=>{if(!validateResidentBeliefs(v,residentIds))invalid(p);},'save');
 optional(save,'godLighting',(v,p)=>{if(!validateGodLighting(v))invalid(p);},'save');
 optional(save,'godWorkshop',(v,p)=>{if(!validateGodWorkshop(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'regisseurWorks',(v,p)=>{if(!validateRegisseurWorks(v))invalid(p);},'save');
 optional(save,'cinemaProgram',(v,p)=>{if(!validateCinemaProgram(v))invalid(p);},'save');
 optional(save,'cityPlayerRequests',(v,p)=>{if(!validateCityPlayerRequests(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'residentDirections',(v,p)=>{if(!validateResidentDirections(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'residentArt',(v,p)=>{if(!validateResidentArt(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'venueBudgets',(v,p)=>{if(!validateVenueBudgets(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'cityDirector',(v,p)=>{if(!validateDirectorSave(v,id=>residents.has(id)))invalid(p);},'save');
 optional(save,'citySocial',(v,p)=>{if(!validateSocialSave(v,id=>residents.has(id)))invalid(p);},'save');
 return save;
}
function summaryOf(save){
 const survival=save.exploration?.survival,campaign=save.exploration?.campaign;
 const inventory=Object.entries(survival?.inventory||{}).filter(([,count])=>count>0).map(([id,count])=>({id,count,name:[...SURVIVAL_PRODUCTS,...RECOVERY_ITEMS,...OWNED_GIFT_ITEMS].find(item=>item.id===id)?.name||id}));
 const conversations=Object.values(save.conversations?.npcs||{}).filter(messages=>messages.length),messageCount=conversations.reduce((sum,messages)=>sum+messages.length,0);
 const result={day:Math.floor(save.minute/1440)+1,time:`${String(Math.floor(save.minute%1440/60)).padStart(2,'0')}:${String(Math.floor(save.minute%60)).padStart(2,'0')}`,savedAt:has(save,'savedAt')?new Date(save.savedAt).toISOString():null,residentsMet:save.seen?.length||0,clues:save.clues?.length||0,missionsCompleted:campaign?.completedMissions?.length||0,missionCount:9,inventory,inventoryCount:inventory.reduce((sum,item)=>sum+item.count,0),credits:survival?.credits??0,conversationCount:conversations.length,messageCount,noteCount:Object.values(save.knowledge||{}).reduce((sum,k)=>sum+(k.notes?.length||0),0)};
 result.text=`Jour ${result.day} · ${result.time}\n${result.residentsMet}/50 rencontres · ${result.clues}/${clues.length} indices · ${result.missionsCompleted}/${result.missionCount} missions\nInventaire : ${result.inventoryCount} objet(s) · ${result.credits} crédits fictifs\n${result.conversationCount} conversation(s) · ${result.messageCount} message(s) · ${result.noteCount} note(s)`;
 return result;
}
/** Pure inspection. Never returns a reference into the supplied save. */
export function summarizeSave(source){const save=snapshotCopy(source);validateSave(save);return summaryOf(save);}

const durableChoices=Object.freeze({
 gardenPlot:['wild','mosaic'],galleryWall:['blank','versions'],tableMode:['quiet','optional_story']
});
function validateDurableWorld(value,path){
 object(value,['version',...Object.keys(durableChoices),'keepsakeLocked'],path,['version']);version(value.version,[1],path);
 for(const [key,allowed] of Object.entries(durableChoices))optional(value,key,(v,p)=>one(v,allowed,p),path);
 optional(value,'keepsakeLocked',bool,path);
}
// This archive is projection-only: no scripted text, items, mission flags,
// invitations or future grants. Individual public choices still require play.
function resetWorldArchive(previous,physicalEffects){
 const archive={version:1,...previous.durableWorld};
 for(const [key,allowed] of Object.entries(durableChoices)){
  const current=physicalEffects?.[key];
  if(allowed.includes(current))archive[key]=current;
 }
 if(previous.survival?.keepsakeChoice||KEEPSAKE_ITEMS.some(item=>previous.survival?.inventory?.[item.id]>0))archive.keepsakeLocked=true;
 return archive;
}
const persistentSurvival=['elapsedMinutes','allowanceDay','helpCount','nextWorkAt','collectedRecovery','claimedGifts','objectProgress','repeatableProgress'];
const playerPrivateFields=['playerArrivalStyle','playerPractice','clues','seen','knowledge','relationships','conversations','cityTexts','cityPhone','escortCheckpoint','airRoof','airGroundResidence','walkRituals','playerFinance','deferredBarOutings','wornTailorOrder'];
const residentPrivateFields=['events','neighbourLife','residentSkills','citizenMemory','cityOutings','cityInfluence','cityDaybook',
 'residentInitiatives','residentEmotions','residentTexts','residentAudiobooks','residentLifeGoals','residentCareers','citySocial','airRoofGuests'];
const publicDrop=scene=>scene==='street'||typeof scene==='string'&&/^building-\d+:(?:venue:[a-z_]+|lobby|landing:\d+)$/.test(scene);
function resetLuggage(saved){
 if(!saved)return {version:1,bags:[]};
 const old=saved.bags,kept=new Set(old.filter(b=>b.owner.startsWith('pnj:')||
   ['cindy','comptoir'].includes(b.owner)&&b.location.mode==='ground'&&publicDrop(b.location.pos.scene)).map(b=>b.id));
 // Preserve actual contents, never move a thing into a new bag or award it
 // anew. Nested bags only survive if their original container survives.
 for(let pass=0;pass<old.length;pass++){
  let changed=false;
  for(const b of old)if(!kept.has(b.id)&&b.location.mode==='nested'&&kept.has(b.location.parent)){kept.add(b.id);changed=true;}
  if(!changed)break;
 }
 return {version:1,bags:old.filter(b=>kept.has(b.id))};
}
function restartAtNextArrivalHour(save){
 const before=save.minute,day=1440;
 let next=Math.floor(before/day)*day+SESSION_START_MINUTE;
 if(next<before)next+=day;
 number(next,'reset.minute');
 const skipped=next-before;
 // A voluntary restart moves the calendar forward; it never makes an expired
 // lease or an overdue order current again. Preserve remaining paid durations
 // rather than charging them for time skipped by the arrival transition.
 for(const home of save.playerHousing?.homes||[]){
  if(!home.owned&&home.until>before)home.until=Math.ceil(home.until+skipped);
 }
 const beforeMs=Math.round(before*60000),shiftMs=next*60000-beforeMs;
 for(const order of save.tailorOrders?.orders||[]){
  if(!['supplies','sewing','ready'].includes(order.status)||order.dueAt<=beforeMs)continue;
  // These dates form one validated order timeline (quote lifetime, material
  // receipt, work and due date). Move it together, without producing work,
  // changing its price or replaying any transaction or God journal entry.
  for(const field of ['createdAt','dueAt','acceptedAt','suppliesAt','readyAt','completedAt']){
   if(order[field]!==null)order[field]+=shiftMs;
  }
 }
 // Independent elapsed/remaining counters (deliveries, transport, fabrication,
 // learning and survival) are intentionally untouched. Calendar appointments
 // retain their actual dates; the skipped hours are not simulated as work.
 save.minute=next;save.paused=false;save.speed=1;
}
/**
 * Return a new local save; callers must write/verify a separate backup first.
 * City sales, open businesses, work already contracted, titles, public
 * artifacts, reset witnesses, and God records are never refunded or replayed.
 * `physicalEffects` is the current authoritative view from exploration.
 */
export function projectCindyResetSave(source,{scope,physicalEffects,restartClock=false}={}){
 one(scope,['cindy','residents'],'reset.scope');
 bool(restartClock,'reset.restartClock');
 const save=snapshotCopy(source);validateSave(save);
 const world=save.exploration||{version:1};
 if(save.airMobility?.rides.some(r=>!['completed','cancelled'].includes(r.phase)&&(r.owner==='player'||scope==='residents')))
  fail('ACTIVE_FLIGHT',scope==='residents'?'Attends que les vols en cours soient terminés avant de recommencer les vies.':'Termine ou annule ton vol avant de recommencer ton parcours.');
 const durableWorld=resetWorldArchive(world,physicalEffects);
 const keep=Object.fromEntries(persistentSurvival.filter(k=>has(world.survival||{},k)).map(k=>[k,world.survival[k]]));
 const freshSurvival=createSurvivalState({version:2,inventory:{},...keep,...(has(keep.collectedRecovery||{},STARTER_POINT.id)?{starterCredit40:true}:{})});
 const luggage=resetLuggage(world.luggage);
 save.exploration={version:1,arrivalPending:true,survival:freshSurvival,durableWorld,luggage,
  ...(world.playerObjects?{playerObjects:{...world.playerObjects,held:null,ground:world.playerObjects.ground.filter(o=>publicDrop(o.scene))}}:{}),
  ...(world.experiences?{experiences:{version:1,cycles:world.experiences.cycles||{},
    ...(scope==='cindy'&&world.experiences.npcs?{npcs:world.experiences.npcs}:{})}}:{})
 };
 for(const key of playerPrivateFields)delete save[key];
 if(save.cityAlcohol)save.cityAlcohol.people=scope==='residents'?[]:save.cityAlcohol.people.filter(r=>r.id!=='player');
 if(save.cityNutrition){
  save.cityNutrition.player=createCityNutrition().snapshot().player;
  if(scope==='residents')save.cityNutrition.npcs={};
 }
 if(save.airMobility){delete save.airMobility.passes.player;delete save.airMobility.choices.player;}
 if(save.playerHousing)for(const home of save.playerHousing.homes)home.bins={cabinet:{},fridge:{},wardrobe:{}};
 if(save.civicOffices){save.civicOffices.housing=[];save.civicOffices.primary=null;
  const job=save.civicOffices.job;save.civicOffices.job=job?.phase==='signed'||job?.phase==='left'?{...job,phase:'left'}:null;
 }
 if(save.cityPlayerRequests){
  save.cityPlayerRequests.meetings=save.cityPlayerRequests.meetings.map(r=>['planned','waiting'].includes(r.status)?{...r,status:'cancelled'}:r);
  save.cityPlayerRequests.media=save.cityPlayerRequests.media.filter(r=>r.status!=='pending'||scope==='cindy'&&r.worked>0);
  delete save.cityPlayerRequests.witnesses;
 }
 if(save.cityStories){
  const stories=save.cityStories;
  stories.choices=Object.fromEntries(Object.entries(stories.choices).filter(([,choice])=>choice==='public'));
  stories.feedback=Object.fromEntries(Object.keys(stories.choices).map(id=>[id,stories.feedback[id]]));
  stories.observed=[];stories.heard=[];stories.overheard=[];
 }
 delete save.neighbourhoodDispatch;
 if(save.residentDirections)save.residentDirections.rows=save.residentDirections.rows.filter(r=>r.arrived!==null);
 if(save.tailorOrders)save.tailorOrders.orders=save.tailorOrders.orders.filter(r=>r.status!=='quote');
 if(save.playerShop)save.playerShop.orders=save.playerShop.orders.filter(r=>r.state==='ordered');
 if(scope==='residents'){
  if(save.godTeam)save.godTeam=resetGodTeam(save.godTeam,save.godWorkshop?.rows);
  const godSkillDefinitions=retainGodSkillDefinitions(save.residentSkills,save.minute);
  for(const key of residentPrivateFields)delete save[key];
  if(godSkillDefinitions)save.residentSkills=godSkillDefinitions;
  if(save.residentBeliefs){save.residentBeliefs.rows=[];delete save.residentBeliefs.witnesses;delete save.residentBeliefs.refusals;delete save.residentBeliefs.sessions;}
  // Balances and deeds are transaction records. Do not issue fifty starter
  // payments against an unchanged treasury. Positions, needs and XP reseed.
  save.residents=save.residents.map(r=>({id:r.id,credits:r.credits??0}));
 }
 if(save.cafeDishes)save.cafeDishes={...save.cafeDishes,carried:0};
 if(restartClock)restartAtNextArrivalHour(save);
 validateSave(save);assertNoSecrets(save);
 return save;
}

/** Return a JSON download payload. No download occurs until the host explicitly
 * offers it to the user. Without conversations also omits notes and perceptions,
 * while preserving discovery categories, friendship, invitations and missions.
 */
export function prepareSaveExport(source,{includeConversations=true,exportedAt=Date.now()}={}){
 bool(includeConversations,'includeConversations');const save=snapshotCopy(source);validateSave(save);
 if(!includeConversations){delete save.conversations;delete save.deferredBarOutings;if(save.neighbourLife)delete save.neighbourLife.pending;for(const k of Object.values(save.knowledge||{})){delete k.memory;k.notes=[];}}
 assertNoSecrets(save);
 let stamp;if(typeof exportedAt==='string'){isoDate(exportedAt,'exportedAt');stamp=exportedAt;}else{date(exportedAt,'exportedAt');stamp=new Date(exportedAt).toISOString();}
 const envelope={format:SAVE_TRANSFER_LIMITS.format,formatVersion:1,exportedAt:stamp,includesConversations:includeConversations,save};
 const text=JSON.stringify(envelope,null,2);boundedText(text);
 return {text,filename:`neon-horizon-${stamp.slice(0,10)}-${stamp.slice(11,19).replaceAll(':','-')}${includeConversations?'':'-sans-conversations'}.json`,mimeType:'application/json',summary:summaryOf(save),warnings:[SAVE_TRANSFER_PRIVACY_WARNING,...(!includeConversations?['Les conversations, citations et perceptions personnelles sont exclues de cette copie.']:[])]};
}

/** Pure parsing of an untrusted local file. Accepts the known raw legacy save or
 * our versioned envelope, never another app or a future schema. Metadata is
 * optional because browsers sometimes omit a JSON MIME type. Size is checked
 * again against the actual UTF-8 text, not trusted from File.size alone.
 */
export function parseSaveImport(text,{fileName,fileType,fileSize}={}){
 if(fileName!==undefined&&(typeof fileName!=='string'||!/\.json$/i.test(fileName)))fail('INVALID_FILE','Choisissez un fichier de sauvegarde .json.');
 if(fileType!==undefined&&(typeof fileType!=='string'||!['','application/json','text/json','text/plain','application/octet-stream'].includes(fileType.toLowerCase().split(';')[0].trim())))fail('INVALID_FILE','Ce type de fichier n’est pas une sauvegarde JSON.');
 if(fileSize!==undefined){if(!Number.isSafeInteger(fileSize)||fileSize<0)fail('INVALID_FILE','Taille de fichier invalide.');if(fileSize>SAVE_TRANSFER_LIMITS.maxBytes)fail('TOO_LARGE','Le fichier dépasse la limite de 4 Mio.');}
 boundedText(text);scanJSON(text);let parsed;try{parsed=JSON.parse(text);}catch{fail('INVALID_JSON','Fichier JSON incomplet ou invalide.');}jsonTree(parsed);
 record(parsed,'fichier');const legacy=!has(parsed,'format');let save=parsed,exportedAt=null,includesConversations=true;
 if(!legacy){object(parsed,['format','formatVersion','exportedAt','includesConversations','save'],'fichier',['format','formatVersion','exportedAt','includesConversations','save']);one(parsed.format,[SAVE_TRANSFER_LIMITS.format],'format');version(parsed.formatVersion,[1],'formatVersion');isoDate(parsed.exportedAt,'exportedAt');bool(parsed.includesConversations,'includesConversations');save=parsed.save;exportedAt=parsed.exportedAt;includesConversations=parsed.includesConversations;}
 validateSave(save);assertNoSecrets(save);
 if(!includesConversations&&(save.deferredBarOutings||save.neighbourLife?.pending?.length||Object.values(save.conversations?.npcs||{}).some(messages=>messages.length)||Object.values(save.knowledge||{}).some(k=>k.notes?.length||k.memory)))invalid('includesConversations');
 const warnings=[SAVE_TRANSFER_PRIVACY_WARNING];if(legacy)warnings.push('Ancienne sauvegarde reconnue. Les migrations habituelles du jeu seront appliquées à la reprise, sans remise à zéro du budget.');
 return {save,summary:summaryOf(save),warnings,formatVersion:legacy?0:parsed.formatVersion,legacy,exportedAt,includesConversations};
}
