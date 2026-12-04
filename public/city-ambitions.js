// Local plans for experiences, not purchases. Work is counted only while
// the actual participants are together at the authored place.
const visitors=['elio','miko','zara','lila','romy','cora','ilan','hugo','diego','tess','pavel','alba','theo','oscar','sol','kian','nils','jade'];
const specs=Object.freeze({
 semis:Object.freeze({name:'Le parcours des semis',place:'jardin',lead:'iris',partners:['nami','finn','hana'],
  about:'Montrer aux voisins comment une pousse reprend dans les jardins d’Aurora.',garden:true,
  steps:[
   [8,'Repérer les pousses','Avec un autre jardinier, choisit les semis qui supportent le passage.'],
   [12,'Préparer les repères','Avec un autre jardinier, étiquette des pots déjà au jardin; aucun nouveau stock n’est créé.'],
   [7,'Vérifier le petit parcours','Fait le tour des pots préparés avec un autre jardinier et ouvre le parcours de semis.']
  ]}),
 reparations:Object.freeze({name:'Clinique des objets réparables',place:'fabrique',lead:'kael',partners:['maya','malik','enzo','kian'],
  about:'Apprendre aux voisins à diagnostiquer un objet avant de le condamner.',
  steps:[
   [9,'Choisir un exercice','Prépare avec un collègue un exercice à partir des appareils de démonstration.'],
   [12,'Essayer le diagnostic','Vérifie avec un collègue les étapes de diagnostic sur un appareil déjà à l’établi.'],
   [8,'Ouvrir le banc de démonstration','Termine le test en duo et ouvre le banc de démonstration de la Fabrique.']
  ]}),
 ecoute:Object.freeze({name:'Écoute après le dernier tram',place:'bar',lead:'noor',partners:['nova','sacha'],
  about:'Créer au Virage une parenthèse où les voisins se parlent sans bruit de fond.',
  steps:[
   [6,'Préparer la relève','Avec Sacha, note le créneau et transmet le réglage à l’équipe du soir.','relief'],
   [8,'Faire un essai ensemble','Reprend la note de l’équipe, puis règle le volume avec une personne venue écouter.','visitor'],
   [5,'Ouvrir la séance','Ouvre la séance quand une personne est vraiment présente au bar pour écouter.','visitor']
  ]})
});
const ids=Object.keys(specs),max=1e8;
const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const obj=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
const knows=id=>typeof id==='string'&&Object.hasOwn(specs,id);
const stamp=m=>Math.floor(m);
const participant=n=>n?.plan&&!n.held&&!n.sleeping&&!n.busy&&n.energy>=18&&n.hunger<91;
export function validateCityAmbitions(saved,known){
 if(!obj(saved,'events,projects,version')||saved.version!==1||!Array.isArray(saved.projects)||saved.projects.length>ids.length||!Array.isArray(saved.events)||saved.events.length>9)return false;
 const good=(e,project=false)=>{
  if(!obj(e,'guest,id,minute,partner,stage')||!knows(e.id)||!int(e.stage,1,3)||!int(e.minute,0,max))return false;
  const s=specs[e.id],q=s.steps[e.stage-1];
  if(!known(s.lead)||!known(e.partner))return false;
  if(q[3]==='relief')return known('nova')&&e.partner==='sacha'&&e.guest===null;
  if(q[3]==='visitor')return e.guest===e.partner&&visitors.includes(e.guest);
  return s.partners.includes(e.partner)&&e.guest===null;
 };
 if(!saved.projects.every(r=>good(r,true))||new Set(saved.projects.map(r=>r.id)).size!==saved.projects.length||!saved.events.every(e=>good(e)))return false;
 const last=new Map();
 for(const e of saved.events){
  const previous=last.get(e.id);
  if(e.stage!==(previous?.stage||0)+1||previous&&e.minute<=previous.minute)return false;
  last.set(e.id,e);
 }
 return last.size===saved.projects.length&&saved.projects.every(p=>{const e=last.get(p.id);return e?.stage===p.stage&&e.minute===p.minute&&e.partner===p.partner&&e.guest===p.guest;});
}
export function createCityAmbitions({residents=[],saved,onAction}={}){
 const cast=new Map(residents.map(a=>[a.id,a])),known=id=>cast.has(id);
 const restore=validateCityAmbitions(saved,known)?saved:null;
 const projects=new Map((restore?.projects||[]).map(p=>[p.id,{...p}]));
 const log=(restore?.events||[]).map(p=>({...p})),effort=new Map();
 let lastSample=null,revision=0;
 const name=id=>cast.get(id)?.name||id;
 function at(n,s,locate){
  if(!participant(n)||n.plan.place!==s.place)return null;
  if((n.walking||n.route?.length)&&!s.garden)return null;
  const room=locate(n);
  if(room?.type==='venue'&&room.venueId===s.place&&room.buildingId)return room.buildingId;
  if(s.garden&&!room&&Number.isFinite(n.x)&&Number.isFinite(n.z)&&Math.hypot(n.x-5.8,n.z+17)<23)return 'jardin-public';
  return null;
 }
 function event(p){
  const s=specs[p.id];
  return {actor:s.steps[p.stage-1][3]==='relief'?'nova':s.lead,minute:p.minute,type:'ambition',note:s.steps[p.stage-1][2],place:s.place,project:p.id,stage:p.stage,
   partner:p.partner,partnerName:name(p.partner),guest:p.guest,guestName:p.guest?name(p.guest):null};
 }
 function advance({minute,locate,paused=false}={}){
  if(paused||!Number.isFinite(minute)||minute<0||minute>max||typeof locate!=='function'){
   effort.clear();lastSample=null;return;
  }
  if(lastSample!==null&&minute>=lastSample&&minute-lastSample<1)return;
  const dt=lastSample!==null&&minute>lastSample&&minute-lastSample<=5?minute-lastSample:0;
  if(!dt)effort.clear();lastSample=minute;
  for(const id of ids){
   const s=specs[id],previous=projects.get(id),stage=previous?.stage||0,task=s.steps[stage];
   if(!task)continue;
   const role=task[3],lead=cast.get(role==='relief'?'nova':s.lead),where=at(lead,s,locate);
   if(!where||lead.plan.kind!=='work'){effort.delete(id);continue;}
   const candidates=role==='relief'?['sacha']:role==='visitor'?visitors:s.partners;
   const partner=candidates.map(p=>cast.get(p)).find(n=>at(n,s,locate)===where&&
    (role==='visitor'?['leisure','social'].includes(n.plan.kind):n.plan.kind==='work')&&
    (where!=='jardin-public'||Math.hypot(lead.x-n.x,lead.z-n.z)<10));
   if(!partner){effort.delete(id);continue;}
   const guest=role==='visitor'?partner:null;
   const continuity=[stage,where,lead.plan.key,partner.id,partner.plan.key,guest?.id||null,guest?.plan.key||null].join('|');
   const prior=effort.get(id),held=prior?.continuity===continuity?prior.held+dt:0;
   effort.set(id,{continuity,held,partner:partner.id,guest:guest?.id||null});
   if(held<task[0])continue;
   const row={id,stage:stage+1,minute:stamp(minute),partner:partner.id,guest:guest?.id||null};
   projects.set(id,row);log.push(row);effort.delete(id);revision++;
   onAction?.(event(row));
  }
 }
 function summary(id){
  const s=specs[id],p=projects.get(id),stage=p?.stage||0,task=s.steps[stage],progress=effort.get(id);
  return {id,name:s.name,place:s.place,lead:s.lead,leadName:name(s.lead),partnerNames:s.partners.filter(known).map(name),about:s.about,
   stage,total:s.steps.length,minute:p?.minute??null,complete:!task,status:task?.[1]||'Ouvert et vérifié',
   currentPartner:progress?name(progress.partner):p?name(p.partner):null,elapsed:Math.floor(progress?.held||0),duration:task?.[0]||0,
   note:p?event(p).note:null};
 }
 return Object.freeze({advance,report:id=>ids.filter(k=>specs[k].lead===id||specs[k].partners.includes(id)).filter(k=>known(specs[k].lead)).map(summary),
  overview:()=>ids.filter(k=>known(specs[k].lead)).map(summary),events:()=>log.slice().reverse().map(event),
  get revision(){return revision;},snapshot:()=>({version:1,projects:[...projects.values()].map(r=>({...r})),events:log.map(r=>({...r}))})});
}
