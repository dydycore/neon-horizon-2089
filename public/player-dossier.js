// Read-only summary of the existing local campaign and saved evidence. No
// outbound data, persistence, invented chronology or state transitions.
const text=(value,max)=>typeof value==='string'?value.trim().slice(0,max):'';
const factsKinds=new Set(['observation','finding','milestone']);
const outcomeKinds=new Set(['choice','ending']);
const receiptTypes={
 player_gift:'Objet donné',resident_gift:'Objet reçu',craft_sale:'Achat auprès d’un habitant'
};
function plainEntry(e){
 return e&&text(e.title,140)&&text(e.text,600)?
  {kind:e.kind,title:text(e.title,140),text:text(e.text,600),source:text(e.source,100)}:null;
}

export function buildPlayerDossier({campaign={},narrative={},effects={},experiences={},people=[],histories={},seen=[],receipts=[],messages=[]}={}){
 const known=campaign.known||{},resolved=campaign.completed===true&&campaign.result?.fictional===true;
 const returned=resolved&&campaign.result.returnedToOrigin===true;
 const stayed=resolved&&campaign.result.stayed===true;
 const story={
  location:text(known.place,80)||'Lieu encore inconnu',
  year:Number.isInteger(known.year)?String(known.year):'Époque encore inconnue',
  cause:known.causeKnown===true?'Établie dans le carnet d’enquête':'Encore à comprendre',
  returnStatus:returned?'Retour accompli':stayed?'Tu as choisi de rester':known.returnPrepared===true?'Un retour se prépare; tu n’es pas encore partie':'Aucun retour confirmé',
  next:resolved?null:{label:text(campaign.objective,200)||'Relever un premier indice',venue:text(campaign.destination?.venue,48)||null},
  ending:resolved?{title:text(campaign.result.title,100),text:text(campaign.result.body,500)}:null
 };
 const knownPeople=new Map(people.slice(0,100).filter(n=>text(n?.id,48)&&text(n.name,100)).map(n=>[n.id,text(n.name,100)]));
 const textThreads=new Map(),spokenIds=new Set();
 for(const m of (Array.isArray(messages)?messages:[]).slice(-500)){
  const body=text(m?.text,1200),name=knownPeople.get(m?.npcId);
  if(!name||!body||!['player','npc'].includes(m.from))continue;
  const thread=textThreads.get(m.npcId)||[];
  thread.push({speaker:m.from==='player'?'Toi':name,text:body,minute:Number.isInteger(m.minute)?m.minute:null});
  textThreads.set(m.npcId,thread);
 }
 const contacts=[];
 for(const [id,name] of knownPeople){
  const raw=Object.hasOwn(histories,id)&&Array.isArray(histories[id])?histories[id]:[];
  const lines=raw.slice(-80).flatMap(m=>{
   const message=text(m?.content,1200);
   return message&&['user','assistant'].includes(m?.role)?[{speaker:m.role==='user'?'Toi':name,text:message,fromPlayer:m.role==='user'}]:[];
  });
  if(lines.length)spokenIds.add(id);
  const texts=(textThreads.get(id)||[]).slice(-80);
  if(lines.length||texts.length)contacts.push({id,name,lines,texts});
 }
 contacts.sort((a,b)=>a.name.localeCompare(b.name,'fr'));
 const met=new Set(seen.filter(id=>knownPeople.has(id)));
 for(const id of spokenIds)met.add(id);
 const journal=Array.isArray(campaign.journal)?campaign.journal.slice(-100):[];
 const facts=journal.filter(e=>factsKinds.has(e?.kind)).map(plainEntry).filter(Boolean);
 const decisions=journal.filter(e=>outcomeKinds.has(e?.kind)).map(plainEntry).filter(Boolean);
 const hypotheses=(Array.isArray(narrative.journal)?narrative.journal:[]).slice(-30).flatMap(e=>{
  const title=text(e?.label,130),body=text(e?.text,600);
  return title&&body?[{title,text:body,source:text(e.source,100),certainty:text(e.certainty,60),conclusion:text(e.conclusion,500)}]:[];
 });
 const changes=(Array.isArray(effects.notices)?effects.notices:[]).slice(-20).filter(e=>text(e?.text,400)).map(e=>({text:text(e.text,400),venue:text(e.venue,48)||null}));
 const lived=(Array.isArray(experiences.memories)?experiences.memories:[]).slice(-24).flatMap(m=>
  text(m?.text,320)&&Number.isInteger(m.day)?[{label:'Expérience vécue',text:text(m.text,320),day:m.day}]:[]);
 const actions=(Array.isArray(receipts)?receipts:[]).slice(0,240).flatMap(r=>{
  if(!r||!Object.hasOwn(receiptTypes,r.action)||!knownPeople.has(r.npc)||!Number.isInteger(r.minute)||r.minute<0||!text(r.note,240))return [];
  return [{label:receiptTypes[r.action],text:text(r.note,240),person:knownPeople.get(r.npc),minute:r.minute}];
 });
 return {story,facts,decisions,hypotheses,changes,lived,actions,contacts,encounterCount:met.size,
  people:[...met].map(id=>({id,name:knownPeople.get(id),hasHistory:contacts.some(c=>c.id===id)})).sort((a,b)=>a.name.localeCompare(b.name,'fr'))};
}
