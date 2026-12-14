import {godObservationReason} from './god-workshop.js';
// Versioned supervisor for local, read-only specialists. It cannot write to
// world state, publish code, or accept written dialogue as evidence.
const domains=Object.freeze({
 navigation:{label:'Navigation',proofs:{trajet:'moved_same_goal',circulation:'flow_reobserved',escorte:'guide_arrival'}},
 scene:{label:'Scène et objets',proofs:{catalogue:'event_album_visible',mediasuivi:'exhibit_handoff',assise:'seat_pose',cinema:'screen_frames',lumiere:'light_pixels',machine:'machine_effect',activite:'activity_seen',promesse:'projection_frames'}},
 service:{label:'Services et dialogues',proofs:{approvisionnement:'water_stock_real',nutrition:'meal_access_reobserved',coherence:'coherent_reply',dialogue:'reply_json',dispatch:'patrol_contact'}}
});
const key=s=>typeof s==='string'&&/^[a-z0-9:_-]{1,180}$/i.test(s);
const time=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e8;
const domainOf=kind=>Object.keys(domains).find(id=>Object.hasOwn(domains[id].proofs,kind));
// The factory assembles these capabilities into persisted identities on
// demand. No profile can acquire shell access or choose its own permissions.
const observerNames={
 approvisionnement:'Réserves et approvisionnement',
 trajet:'Circulation et passages',circulation:'Files et seuils',nutrition:'Accès aux repas',escorte:'Guides et accompagnements',assise:'Sièges et postures',
 cinema:'Cinéma et grands écrans',lumiere:'Éclairage et rendu',machine:'Machines et commandes',
 activite:'Gestes et objets',promesse:'Promesses de projection',dialogue:'Réponses des habitants',
 dispatch:'Accueil et rendez-vous',coherence:'Souvenirs et paroles publiques',catalogue:'Contenus et catalogue du lieu',mediasuivi:'Remises d’œuvres'};
const profileId=kind=>'obs-'+kind;
const knownProfile=agent=>typeof agent==='string'&&(Object.hasOwn(domains,agent)||
 agent.startsWith('obs-')&&Object.hasOwn(observerNames,agent.slice(4)));
const observerDomain=agent=>Object.hasOwn(domains,agent)?agent:domainOf(agent.slice(4));
const permits=(agent,kind)=>knownProfile(agent)&&(agent===domainOf(kind)||agent===profileId(kind));
const labelFor=id=>domains[id]?.label||observerNames[id.slice(4)]||id;
const procedures=Object.freeze({
 navigation:'Relever le départ et la destination, puis attendre une preuve de trajet ou d’arrivée à cette même destination.',
 scene:'Repérer la scène et la cible, puis comparer le résultat observable sur cette cible. Une commande ou un menu ne suffit pas.',
 service:'Vérifier le lieu, le rôle et le service, puis attendre la réponse ou l’action liée à ce dossier.'
});
const profileVersion=1,procedureVersion=1;
const revisionNumber=n=>Number.isSafeInteger(n)&&n>0&&n<=1e6;
const supportsProfile=a=>!!a&&a.profileVersion===profileVersion&&a.procedureVersion===procedureVersion;
const isStoredProfile=a=>(fields(a,'closed,id,observed')||
 fields(a,'closed,id,observed,procedureVersion,profileVersion')&&revisionNumber(a.profileVersion)&&revisionNumber(a.procedureVersion))&&
 knownProfile(a.id)&&time(a.closed)&&time(a.observed)&&a.closed<=a.observed;
const kindsFor=id=>id.startsWith('obs-')?[id.slice(4)]:Object.keys(domains[id].proofs);
const expected=(agent,kind)=>permits(agent,kind)?domains[observerDomain(agent)].proofs[kind]:null;
const fingerprint=r=>[r.kind,r.target,r.first,r.last,r.count].join(':');
const fields=(o,allowed)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===allowed;
const states=['queued','awaiting','verified','suspended','cancelled','obsolete'];
const MAX=48;
export const GOD_MISSION_HISTORY_LIMIT=600;
const noteOk=s=>typeof s==='string'&&s.trim()===s&&s.length>=8&&s.length<=320&&
 !/[<>\r\n]|https?:|mot de passe|api.?key|\bsk-[a-z0-9-]{12,}|\bBearer\b/i.test(s);
const nextViews=new Set(['verifier_position','verifier_effet','verifier_service','reproduire_dialogue','recueillir_faits']);
export function validGodObserverMission(m){
 return fields(m,'expected,kind,reason,target,worker')&&typeof m.target==='string'&&/^[a-z0-9:_-]{1,100}$/.test(m.target)&&
  typeof m.kind==='string'&&typeof m.reason==='string'&&godObservationReason(m.kind,m.reason)&&
  m.worker===domainOf(m.kind)&&typeof m.expected==='string'&&m.expected===expected(m.worker,m.kind);
}
export function readGodObserverAdvice(proposal){
 if(!fields(proposal,'advice,next')||typeof proposal.advice!=='string'||proposal.advice.length>320||
  !noteOk(proposal.advice.trim())||!nextViews.has(proposal.next))return null;
 return {advice:proposal.advice.trim(),next:proposal.next};
}
export function validateGodTeam(s){
 const history=s?.history;
 if(!fields(s,history===undefined?'agents,cycle,ignored,missions,version':'agents,cycle,history,ignored,missions,version')||
  s.version!==1||!time(s.cycle)||s.cycle<1||
  !Array.isArray(s.ignored)||s.ignored.length>MAX||!s.ignored.every(key)||new Set(s.ignored).size!==s.ignored.length||
  !Array.isArray(s.agents)||s.agents.length>Object.keys(observerNames).length+Object.keys(domains).length||
  new Set(s.agents.map(a=>a?.id)).size!==s.agents.length||!s.agents.every(isStoredProfile)||
  !Array.isArray(s.missions)||s.missions.length>MAX||
  history!==undefined&&(!Array.isArray(history)||history.length>GOD_MISSION_HISTORY_LIMIT||
   !history.every(m=>['verified','obsolete','cancelled'].includes(m?.state))))return false;
 const all=[...s.missions,...(history||[])];
 return new Set(all.map(m=>m?.id)).size===all.length&&all.every(m=>{
   if(!m||typeof m!=='object'||Array.isArray(m))return false;
   const {analysis,analysisRevoked,...core}=m;
   return fields(core,'agent,cycle,first,id,kind,minute,proof,reason,release,signal,state,target')&&
    (!Object.hasOwn(m,'analysisRevoked')||analysisRevoked===true)&&
    (!Object.hasOwn(m,'analysis')||fields(analysis,'minute,next,note,signal')&&time(analysis.minute)&&
     key(analysis.signal)&&noteOk(analysis.note)&&nextViews.has(analysis.next))&&
   time(m.cycle)&&m.cycle>=1&&m.cycle<=s.cycle&&key(m.release)&&key(m.id)&&key(m.target)&&key(m.reason)&&
   key(m.signal)&&time(m.first)&&time(m.minute)&&m.minute>=m.first&&states.includes(m.state)&&permits(m.agent,m.kind)&&
   s.agents.some(a=>a.id===m.agent)&&
   (m.state==='verified'?m.proof===expected(m.agent,m.kind):m.proof===null);});
}
export function resetGodTeam(saved,observations=[]){
 if(!validateGodTeam(saved))return undefined;
 return {...structuredClone(saved),cycle:Math.min(1e8,saved.cycle+1),ignored:[...new Set(observations.filter(r=>r.state!=='verified').map(fingerprint).filter(key))].slice(-MAX),
  missions:saved.missions.map(m=>['queued','awaiting','suspended'].includes(m.state)?{...m,state:'obsolete'}:{...m})};
}
const describeMission=m=>({...m,...(m.analysis?{analysis:{...m.analysis}}:{}),label:labelFor(m.agent)});
export function createGodTeam(saved,{release,reads,active=()=>false,onChange}={}){
 const state=validateGodTeam(saved)?structuredClone(saved):{version:1,cycle:1,ignored:[],agents:[],missions:[]};
 // Legacy counters have a known profile and procedure. An explicit newer
 // revision is not legacy: retain its history but do not run its checks.
 for(const a of state.agents)if(!Object.hasOwn(a,'profileVersion'))Object.assign(a,{profileVersion,procedureVersion});
 const findProfile=id=>state.agents.find(a=>a.id===id);
 const supported=id=>supportsProfile(findProfile(id));
 let revision=0;
 const pending=new Map();
 // Écho contacts the service observers directly; this is a live reading,
 // not a mission closure, an inferred malfunction, or an action on stock.
 function receiveEchoWater(ticket,read){
  if(!active()||ticket?.sender!=='echo'||ticket.subject!=='reserve-eau'||ticket.cycle!==state.cycle||ticket.release!==release||!time(ticket.minute)||typeof read!=='function')return null;
  const w=read();
  if(!time(w?.raw)||w.raw>240||!time(w?.potable)||w.potable>96)return null;
  const finding=w.potable>0?'disponible':w.raw>0?'traitement':'reserve_vide';
  return {id:ticket.id,finding};
 }
 const signal=()=>{revision++;onChange?.();};
 function observe(minute){
  if(!active()||!time(minute)||!key(release)||typeof reads!=='function')return false;
  const all=reads().filter(r=>domainOf(r.kind)&&key(r.target)&&key(r.reason)&&time(r.first)&&time(r.last)&&r.last<=minute&&key(fingerprint(r)));
  let changed=false;
  const replace=(m,d)=>{if(Object.keys(d).some(k=>m[k]!==d[k])){Object.assign(m,d);changed=true;}};
  for(const m of state.missions){
   if(!['queued','awaiting','suspended'].includes(m.state))continue;
   if(m.release!==release||m.cycle!==state.cycle){pending.delete(m.id);replace(m,{state:'obsolete'});continue;}
   if(!supported(m.agent)){pending.delete(m.id);replace(m,{state:'suspended'});continue;}
   const row=all.find(r=>r.kind===m.kind&&r.target===m.target&&r.first===m.first);
   if(!row){pending.delete(m.id);replace(m,{state:'obsolete'});continue;}
   if(row.state==='cancelled'||row.state==='suspended'){
    pending.delete(m.id);
    replace(m,{state:row.state});continue;
   }
   if(row.state==='verified'&&row.last>=m.minute&&row.proof===expected(m.agent,m.kind)){
    pending.delete(m.id);replace(m,{state:'verified',minute:row.last,proof:row.proof});findProfile(m.agent).closed++;continue;
   }
   if(row.state==='diagnostic'&&m.state==='suspended')replace(m,{state:'queued'});
  }
  // The mission actually runs the specialist's bounded check, rather than
  // claiming a repair just because God noticed a report.
  const ran=new Set();
  for(const m of state.missions.filter(m=>m.release===release&&m.state==='queued')){
   if(ran.size>=2)break;
   if(ran.has(m.agent)||!supported(m.agent)||!expected(m.agent,m.kind))continue;
   const observation=all.find(r=>r.kind===m.kind&&r.target===m.target&&r.first===m.first&&r.state==='diagnostic');
   if(!observation)continue;
   ran.add(m.agent);
   replace(m,{state:'awaiting'});
  }
  const seen=new Set(state.missions.filter(m=>m.release===release&&m.cycle===state.cycle&&!['obsolete','cancelled'].includes(m.state)).map(m=>m.signal));
  let admitted=0;
  for(const row of all){
   if(admitted>=3)break;
   if(row.state!=='diagnostic')continue;
   const agentId=profileId(row.kind),assigned=findProfile(agentId);
   if(assigned&&!supportsProfile(assigned))continue;
   const stamp=fingerprint(row);
   if(seen.has(stamp)||state.ignored.includes(stamp))continue;
   const existing=state.missions.find(m=>m.release===release&&m.cycle===state.cycle&&m.kind===row.kind&&m.target===row.target&&
    ['queued','awaiting','suspended'].includes(m.state));
   if(existing){replace(existing,{signal:stamp,minute:row.last,reason:row.reason});seen.add(stamp);continue;}
   // Returning to a previous release reopens an unresolved observation
   // with a fresh mandate, never with the obsolete ticket or its analysis.
   const previous=state.missions.findLast(m=>m.cycle===state.cycle&&m.kind===row.kind&&m.target===row.target&&m.first===row.first);
   const baseId=state.cycle+':'+release+':'+stamp;
   const occupied=new Set([...state.missions,...(state.history||[])].map(m=>m.id));
   let id=baseId;
   for(let attempt=2;occupied.has(id);attempt++)id=baseId+':'+attempt;
   if(!key(id))continue;
   if(state.missions.length>=MAX){
    const i=state.missions.findIndex(m=>['verified','obsolete','cancelled'].includes(m.state));
    if(i<0)break;
    const [retired]=state.missions.splice(i,1);
    const history=state.history??=[];
    if(history.length>=GOD_MISSION_HISTORY_LIMIT)history.shift();
    history.push(retired);
   }
   let agent=assigned;
   if(!agent){agent={id:agentId,observed:0,closed:0,profileVersion,procedureVersion};state.agents.push(agent);}
   agent.observed++;
   state.missions.push({id,agent:agentId,cycle:state.cycle,first:row.first,minute:row.last,kind:row.kind,target:row.target,
    state:'queued',signal:stamp,reason:row.reason,release,proof:null,...(previous?.analysisRevoked?{analysisRevoked:true}:{})});
   seen.add(stamp);admitted++;changed=true;
  }
  if(changed)signal();
  return changed;
 }
 function startAnalysis(id,minute){
  const m=state.missions.find(x=>x.id===id);
  if(!active()||!time(minute)||!m||!supported(m.agent)||m.analysisRevoked||m.release!==release||m.cycle!==state.cycle||
   !['queued','awaiting'].includes(m.state)||m.analysis?.signal===m.signal||pending.has(id)||pending.size>=1)return null;
  const row=reads?.().find(r=>r.kind===m.kind&&r.target===m.target&&r.first===m.first);
  if(!row||row.state!=='diagnostic'||fingerprint(row)!==m.signal||row.last>minute)return null;
  const ticket=Object.freeze({id,signal:m.signal,started:minute,mission:Object.freeze({kind:m.kind,target:m.target,reason:m.reason,worker:observerDomain(m.agent),expected:expected(m.agent,m.kind)})});
  pending.set(id,ticket);return ticket;
 }
 function controlAnalysis(id,action){
  const m=state.missions.find(x=>x.id===id);
  if(!active()||!m||!supported(m.agent)||m.release!==release||m.cycle!==state.cycle||!['queued','awaiting'].includes(m.state))return false;
  if(action==='revoke'&&!m.analysisRevoked){
   m.analysisRevoked=true;
   pending.delete(id);
  }else if(action==='allow'&&m.analysisRevoked)delete m.analysisRevoked;
  else return false;
  signal();return true;
 }
 function releaseAnalysis(ticket){
  if(pending.get(ticket?.id)===ticket)pending.delete(ticket.id);
 }
 function currentAnalysisMission(ticket,minute){
  if(!ticket||pending.get(ticket.id)!==ticket||!active()||!time(minute)||minute<ticket.started)return null;
  const m=state.missions.find(x=>x.id===ticket.id),row=m&&reads?.().find(r=>r.kind===m.kind&&r.target===m.target&&r.first===m.first);
  if(!m||!supported(m.agent)||m.analysisRevoked||!row||row.state!=='diagnostic'||row.last>minute||
   m.cycle!==state.cycle||m.release!==release||m.signal!==ticket.signal||fingerprint(row)!==ticket.signal||!['queued','awaiting'].includes(m.state))return null;
  return m;
 }
 const analysisCurrent=(ticket,minute)=>currentAnalysisMission(ticket,minute)!==null;
 function finishAnalysis(ticket,{note,next,minute}={}){
  const m=currentAnalysisMission(ticket,minute);releaseAnalysis(ticket);
  if(!m||!noteOk(note)||!nextViews.has(next))return false;
  m.analysis={minute,next,note,signal:ticket.signal};signal();
  return true;
 }
 const currentMission=(id)=>active()&&state.missions.some(m=>m.agent===id&&m.release===release&&m.cycle===state.cycle&&['queued','awaiting'].includes(m.state));
 const describeProfile=a=>({...a,label:labelFor(a.id),kinds:kindsFor(a.id),status:!supportsProfile(a)?'incompatible':currentMission(a.id)?'mission':'veille'});
 // Consultation only: no work admission, analysis, API call or state write.
 function recall(id){
  const profile=state.agents.find(a=>a.id===id);
  if(!profile)return null;
  const proofRows=[...state.missions,...(state.history||[])].filter(m=>m.agent===id&&m.state==='verified'&&m.proof===expected(id,m.kind));
  proofRows.sort((a,b)=>b.minute-a.minute||b.cycle-a.cycle);
  const compatible=supportsProfile(profile);
  return {...describeProfile(profile),procedure:compatible?procedures[observerDomain(id)]:null,
   checks:compatible?kindsFor(id).map(kind=>({kind,proof:expected(id,kind)})):[],
   proofs:proofRows.slice(0,5).map(({kind,minute,cycle,release,proof})=>({kind,minute,cycle,release,proof}))};
 }
 return Object.freeze({receiveEchoWater,observe,recall,startAnalysis,controlAnalysis,analysisCurrent,finishAnalysis,releaseAnalysis,snapshot:()=>structuredClone(state),get revision(){return revision;},get cycle(){return state.cycle;},
  view:()=>({agents:state.agents.map(describeProfile),catalog:Object.keys(observerNames).map(kind=>({id:profileId(kind),label:observerNames[kind]})),
   missions:state.missions.slice().reverse().map(describeMission),
   history:(state.history||[]).slice().reverse().map(describeMission)})});
}


// A verified dossier can outlive the release or resident cycle that
// ran it. Match the actual recorded result, not just the case or its topic.
export function verifiedGodMissionFor(row,history){
 if(row?.state!=='verified'||!row.proof)return null;
 return history.find(m=>m.state==='verified'&&m.kind===row.kind&&m.target===row.target&&
  m.first===row.first&&m.minute===row.last&&m.proof===row.proof)||null;
}
// Read model for the dashboard. A signal, suggestion or test report is
// never promoted to a result. Previous sessions cannot be active work.
export function summarizeGodActivity({rows=[],archivedRows=[],view={},tasks=[],release,cycle=1,running=false,filter='open'}={}){
 const knownTeam=Array.isArray(view.agents)?view.agents:[];
 const realMissions=Array.isArray(view.missions)?view.missions:[];
 const history=[...realMissions,...(Array.isArray(view.history)?view.history:[])];
 const matches=m=>m.release===release&&m.cycle===cycle&&!['obsolete','cancelled'].includes(m.state);
 const cases=rows.map(r=>{
  const task=r.kind==='capacite'?tasks.find(t=>t.target===r.target):null;
  const mission=realMissions.find(m=>m.kind===r.kind&&m.target===r.target&&m.first===r.first&&matches(m));
  const past=!mission&&history.some(m=>m.kind===r.kind&&m.target===r.target&&m.first===r.first&&m.minute===r.last&&!matches(m));
  const verified=r.state==='verified'&&!!r.proof;
  const status=task?.stale?'archive':verified?'verified':r.state==='cancelled'?'cancelled':r.state==='suspended'?'suspended':
   task?.stage||mission?.state||(past?'archive':'observed');
  const attribution=verified?verifiedGodMissionFor(r,history):mission;
  return {...r,status,verified:status==='verified',agent:attribution?.label||'God',analysis:mission?.analysis&&mission.analysis.signal===mission.signal?mission.analysis.note:null};
 }).sort((a,b)=>b.last-a.last);
 const open=cases.filter(r=>!['archive','cancelled','verified'].includes(r.status));
 const archived=filter==='open'?[]:archivedRows.map(r=>{
  const verified=r.state==='verified'&&!!r.proof;
  const m=verified?verifiedGodMissionFor(r,history):
   history.find(m=>m.kind===r.kind&&m.target===r.target&&m.first===r.first&&m.proof===r.proof&&m.minute===r.last);
  return {...r,archived:true,status:verified?'verified':'archive',verified,agent:m?.label||'God',analysis:null};
 });
 const selected=filter==='verified'?[...cases,...archived].filter(r=>r.verified):filter==='all'?[...cases,...archived]:open;
 selected.sort((a,b)=>b.last-a.last);
 const agents=knownTeam.map(a=>({...a,onMission:a.status!=='incompatible'&&realMissions.some(m=>m.agent===a.id&&matches(m)&&['queued','awaiting'].includes(m.state))}));
 const catalog=Array.isArray(view.catalog)?view.catalog:[];
 const unassigned=catalog.filter(role=>!agents.some(a=>a.id===role.id)).map(role=>({...role,status:'unassigned'}));
 return {running,open:open.length,verified:cases.filter(r=>r.verified).length,
  agents,roster:[...agents,...unassigned],roleCount:catalog.length,
  missionHistory:filter==='all'?history.map(m=>({
   id:m.id,kind:m.kind,target:m.target,agent:m.label,minute:m.minute,reason:m.reason,cycle:m.cycle,release:m.release,
   state:!matches(m)&&!['verified','cancelled'].includes(m.state)?'archive':m.state,proof:m.proof,
   analysis:m.analysis?.signal===m.signal?m.analysis?.note:null
  })).sort((a,b)=>b.minute-a.minute||b.cycle-a.cycle):[],
  selected};
}
