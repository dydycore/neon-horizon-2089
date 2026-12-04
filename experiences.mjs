/**
 * Bounded memories of completed fictional activities, never conversation text.
 * Pure standalone module: no imports, DOM, storage, clocks or network.
 * The host supplies successful activity cycles and witnesses actually present
 * in the same room. A host is not automatically a witness. Model prose cannot
 * create an experience, campaign clue, invitation, reward or relationship grant.
 * Save returned state together with the activity state before showing events.
 */
export const EXPERIENCES_VERSION = 1;
export const EXPERIENCE_LIMITS = Object.freeze({journal:24,memoriesPerNpc:6,npcs:50,witnesses:8,cycle:999999,day:1000000,contextMemories:3,contextCharacters:800});
const experiencePeople = ['nova','iris','orion','elio','sora','tao','lyra','kael','ada','miko','sol','vega','nami','leon','zara','remy','yuna','axel','lila','noor','finn','ines','rio','maya','oscar','selene','amir','tess','hugo','anouk','enzo','hana','lucas','jade','pavel','aisha','nils','romy','kian','lou','sacha','emma','diego','alba','theo','freya','malik','cora','ilan','uma'];
const experiencePeopleSet = new Set(experiencePeople);
const experienceActivities = Object.freeze({
  sort_parts:Object.freeze({venueId:'atelier',label:'Tri de pièces',text:'Tri de pièces terminé à l’atelier.',memory:'J’ai vu votre tri de pièces à l’atelier.'}),
  repair_radio:Object.freeze({venueId:'atelier',label:'Appareil réparé',text:'Un appareil a été réparé à l’atelier.',memory:'J’ai vu votre réparation d’un appareil à l’atelier.'}),
  cook_meal:Object.freeze({venueId:'cantine',label:'Repas préparé',text:'Un repas a été préparé à la cantine.',memory:'J’ai vu votre préparation d’un repas à la cantine.'}),
  grow_planter:Object.freeze({venueId:'jardin',label:'Bac cultivé',text:'Un bac a été cultivé au jardin.',memory:'J’ai vu votre culture d’un bac au jardin.'})
});
const experienceActivityIds = Object.keys(experienceActivities);
const experienceRecord = value => value && typeof value==='object' && !Array.isArray(value) ? value : {};
const experienceInteger = (value,min,max) => Number.isSafeInteger(value) && value>=min && value<=max;
const experienceCycle = value => experienceInteger(value,0,EXPERIENCE_LIMITS.cycle) ? value : 0;
const experienceBlankTrail = () => ({sortCycle:0,repairCycle:0,inspected:false});
const experienceBlankNpc = () => ({memories:[],shared:[],trail:experienceBlankTrail()});
const experienceKey = record => record.type==='inspect' ? 'inspect:maintenance_scan' : `activity:${record.activityId}:${record.cycle}`;
function experienceWitnesses(values){
  if(!Array.isArray(values))return [];
  // Iterate the known IDs, rather than an arbitrarily large untrusted payload.
  const bounded=values.slice(0,EXPERIENCE_LIMITS.npcs);
  return experiencePeople.filter(id=>bounded.includes(id)).slice(0,EXPERIENCE_LIMITS.witnesses);
}
function experienceCleanRecord(value,journal=false){
  const input=experienceRecord(value);
  if(!experienceInteger(input.day,0,EXPERIENCE_LIMITS.day))return null;
  let result;
  if(input.type==='activity'){
    if(typeof input.activityId!=='string' || !Object.hasOwn(experienceActivities,input.activityId) || !experienceInteger(input.cycle,1,EXPERIENCE_LIMITS.cycle))return null;
    if(input.venueId!==experienceActivities[input.activityId].venueId)return null;
    result={type:'activity',activityId:input.activityId,cycle:input.cycle,venueId:input.venueId,day:input.day};
  }else if(input.type==='inspect' && input.pointId==='maintenance_scan' && input.venueId==='atelier'){
    result={type:'inspect',pointId:'maintenance_scan',venueId:'atelier',day:input.day};
  }else return null;
  if(journal)result.witnessIds=experienceWitnesses(input.witnessIds);
  return result;
}
function experienceCleanRecords(values,max,journal=false){
  const entries=Array.isArray(values)?values.slice(-max):[],seen=new Set(),records=[];
  for(let i=entries.length-1;i>=0;i--){
    const value=experienceCleanRecord(entries[i],journal);
    if(value && !seen.has(experienceKey(value))){records.unshift(value);seen.add(experienceKey(value));}
  }
  return records;
}
function experienceCleanTrail(value,cycles,shared=null){
  const input=experienceRecord(value),sort=experienceCycle(input.sortCycle),repair=experienceCycle(input.repairCycle);
  const sortCycle=sort>0 && sort<=cycles.sort_parts && (!shared || shared.includes('sort_parts')) ? sort : 0;
  const repairCycle=sortCycle && repair>0 && repair<=cycles.repair_radio && (!shared || shared.includes('repair_radio')) ? repair : 0;
  return {sortCycle,repairCycle,inspected:!!repairCycle && input.inspected===true};
}

/** Unknown/legacy versions start empty. Unrelated game saves are never edited. */
export function createExperiences(saved){
  const state={version:EXPERIENCES_VERSION,cycles:Object.fromEntries(experienceActivityIds.map(id=>[id,0])),journal:[],npcs:{},trail:experienceBlankTrail()};
  const input=experienceRecord(saved);
  if(input.version!==EXPERIENCES_VERSION)return state;
  const sourceCycles=experienceRecord(input.cycles);
  for(const id of experienceActivityIds)state.cycles[id]=experienceCycle(sourceCycles[id]);
  state.journal=experienceCleanRecords(input.journal,EXPERIENCE_LIMITS.journal,true);
  const npcs=experienceRecord(input.npcs);
  for(const npcId of experiencePeople){
    if(!Object.hasOwn(npcs,npcId) || !npcs[npcId] || typeof npcs[npcId]!=='object' || Array.isArray(npcs[npcId]))continue;
    const source=npcs[npcId],memories=experienceCleanRecords(source.memories,EXPERIENCE_LIMITS.memoriesPerNpc);
    const shared=experienceActivityIds.filter(id=>(Array.isArray(source.shared) && source.shared.slice(0,4).includes(id)) || memories.some(record=>record.activityId===id));
    state.npcs[npcId]={memories,shared,trail:source.trail};
  }
  // A one-NPC partial save is valid API input. Infer only replay watermarks from
  // its structured memories, never people, narrative facts or campaign state.
  for(const record of [...state.journal,...Object.values(state.npcs).flatMap(npc=>npc.memories)]){
    if(record.type==='activity')state.cycles[record.activityId]=Math.max(state.cycles[record.activityId],record.cycle);
  }
  for(const npc of Object.values(state.npcs))npc.trail=experienceCleanTrail(npc.trail,state.cycles,npc.shared);
  state.trail=experienceCleanTrail(input.trail,state.cycles);
  // A retained inspection cannot be emitted again if a redundant flag was lost.
  if(state.trail.repairCycle && state.journal.some(record=>record.type==='inspect'))state.trail.inspected=true;
  return state;
}
function experienceAdvanceTrail(trail,record){
  if(record.activityId==='sort_parts' && !trail.sortCycle)trail.sortCycle=record.cycle;
  else if(record.activityId==='repair_radio' && trail.sortCycle && !trail.repairCycle)trail.repairCycle=record.cycle;
  else if(record.type==='inspect' && trail.repairCycle)trail.inspected=true;
}
function experienceObjective(trail){
  if(!trail.sortCycle)return null;
  if(!trail.repairCycle)return {id:'workshop_repair',label:'Piste facultative : réparer un appareil à l’atelier.',venueId:'atelier',activityId:'repair_radio',pointId:null,done:false,optional:true};
  if(!trail.inspected)return {id:'workshop_observation',label:'Piste facultative : consulter le relevé public de l’atelier quand l’enquête l’autorise.',venueId:'atelier',activityId:null,pointId:'maintenance_scan',done:false,optional:true};
  return {id:'workshop_reconciled',label:'Piste facultative recoupée. Vous gardez le choix de la suite.',venueId:'atelier',activityId:null,pointId:null,done:true,optional:true};
}
function experienceText(record,personal=false){
  if(record.type==='inspect')return personal?'J’ai vu votre consultation du relevé public de l’atelier.':'Le relevé public de l’atelier a été consulté.';
  return experienceActivities[record.activityId][personal?'memory':'text'];
}

/**
 * Completion: {activityId,cycle,venueId,witnessIds,day}. Accepted activity IDs:
 * sort_parts, repair_radio, cook_meal, grow_planter. No apartment cooking.
 * Inspection: {type:'inspect',pointId:'maintenance_scan',venueId:'atelier',
 * campaignStage,inspectedPointIds,witnessIds,day}, ONLY after campaign validates
 * the real inspection. inspectedPointIds must come from campaign.inspected.
 * Returned relationship signals are unique per NPC/activity and carry no reward.
 */
export function recordExperience(input,event={}){
  const state=createExperiences(input),request=experienceRecord(event),events=[];
  const noChange=()=>({state,events});
  let record;
  if(request.type==='inspect'){
    if(!state.trail.repairCycle || state.trail.inspected || !experienceInteger(request.campaignStage,2,9))return noChange();
    if(!Array.isArray(request.inspectedPointIds) || !request.inspectedPointIds.slice(0,64).includes('maintenance_scan'))return noChange();
    record=experienceCleanRecord(request);
  }else{
    if(request.type!==undefined && !['activity','repeatable_activity'].includes(request.type))return noChange();
    record=experienceCleanRecord({...request,type:'activity'});
    if(record && record.cycle<=state.cycles[record.activityId])return noChange();
  }
  if(!record)return noChange();
  const witnessIds=experienceWitnesses(request.witnessIds),id=experienceKey(record);
  if(record.type==='activity')state.cycles[record.activityId]=record.cycle;
  state.journal=[...state.journal,{...record,witnessIds}].slice(-EXPERIENCE_LIMITS.journal);
  experienceAdvanceTrail(state.trail,record);
  events.push({type:'experience',id,...(record.type==='activity'?{activityId:record.activityId,cycle:record.cycle}:{pointId:record.pointId}),venueId:record.venueId,day:record.day,witnessIds:[...witnessIds],text:experienceText(record)});
  for(const npcId of witnessIds){
    const npc=state.npcs[npcId]||experienceBlankNpc();
    npc.memories=[...npc.memories,{...record}].slice(-EXPERIENCE_LIMITS.memoriesPerNpc);
    if(record.type==='activity' && !npc.shared.includes(record.activityId)){
      npc.shared=experienceActivityIds.filter(activityId=>activityId===record.activityId || npc.shared.includes(activityId));
      events.push({type:'relationship',id:`shared:${npcId}:${record.activityId}`,npcId,activityId:record.activityId,cycle:record.cycle,venueId:record.venueId,day:record.day});
    }
    experienceAdvanceTrail(npc.trail,record);state.npcs[npcId]=npc;
  }
  return {state,events};
}

/** No npcId means the player's journal; an unknown npcId NEVER falls back to it. */
export function getExperienceView(input,npcId){
  const state=createExperiences(input),personal=npcId!==undefined;
  const npc=personal && experiencePeopleSet.has(npcId) ? state.npcs[npcId] : null;
  const records=personal?(npc?.memories||[]):state.journal,trail=personal?(npc?.trail||experienceBlankTrail()):state.trail;
  return {version:EXPERIENCES_VERSION,npcId:personal && experiencePeopleSet.has(npcId)?npcId:null,memories:records.map(record=>({id:experienceKey(record),...record,...(record.witnessIds?{witnessIds:[...record.witnessIds]}:{}),label:record.type==='inspect'?'Relevé public consulté':experienceActivities[record.activityId].label,text:experienceText(record,personal)})),objective:experienceObjective(trail),sharedActivityIds:personal?[...(npc?.shared||[])]:[],fictional:true};
}

/** Short canon-only context. Never send another resident's memories to a model. */
export function getExperienceContext(input,npcId){
  if(!experiencePeopleSet.has(npcId))return '';
  const view=getExperienceView(input,npcId);
  if(!view.memories.length)return '';
  const facts=view.memories.slice(-EXPERIENCE_LIMITS.contextMemories).map(memory=>`Jour ${memory.day} : ${memory.text}`);
  return ['SOUVENIRS D’ACTIONS VÉCUES DANS LE JEU',...facts,view.objective?.label||'', 'Évoquez un seul fait si utile, en une phrase. N’inventez aucun témoin, indice, souvenir personnel ou accès. Aucune dette ni obligation.'].filter(Boolean).join('\n').slice(0,EXPERIENCE_LIMITS.contextCharacters);
}
