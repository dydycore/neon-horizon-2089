// God receives evidence codes, not player messages, credentials, HTML, or
// generated commands. The caller owns its domain and observes its result.
const kinds=Object.freeze({
 approvisionnement:['echo_eau_epuisee'],
 catalogue:['event_album_missing'],
 mediasuivi:['exhibit_pickup_wait','exhibit_delivery_wait','exhibit_pickup_detour','exhibit_delivery_detour'],
 coherence:['unconfirmed_item','denied_public_exchange','scene_unconfirmed_item'],
 dialogue:['html','invalid','offline','server','timeout','repeated_reply','precise_question_unanswered'],
 assise:['occupied','blocked','unsupported','approach','ready'],
 cinema:['programme','waiting','black','unverified_frame','external_media_reported','external_autoplay_reported','external_placement','external_loading','external_unverified'],
 lumiere:['adjusted','no_difference'],
 trajet:['traffic_stall'],
 circulation:['door_refusal_persisted','queue_stalled'],
 nutrition:['food_no_staple','food_no_water','food_intake_pending','food_no_cook','food_no_portions','food_cause_unconfirmed'],
 dispatch:['dispatch_relay','dispatch_relay_forwarded','dispatch_relay_expired','dispatch_waiting','dispatch_enroute','dispatch_present','dispatch_expired','dispatch_access'],
 escorte:['guide_started','guide_blocked','guide_interrupted'],
 machine:['absent','no_effect','missing_inventory_item'],
 activite:['activity_reported','activity_unverified'],
 promesse:['projection_requested','projection_planned','projection_unproven'],
 capacite:['cap_observed','cap_no_builder','cap_delegated','cap_waiting','cap_test_failed','cap_tested','cap_active'],
});
export const godObservationReason=(kind,reason)=>kind!=='capacite'&&Object.hasOwn(kinds,kind)&&kinds[kind].includes(reason);
const proofs=Object.freeze({approvisionnement:'water_stock_real',catalogue:'event_album_visible',mediasuivi:'exhibit_handoff',coherence:'coherent_reply',dialogue:'reply_json',assise:'seat_pose',cinema:'screen_frames',lumiere:'light_pixels',trajet:'moved_same_goal',circulation:'flow_reobserved',nutrition:'meal_access_reobserved',escorte:'guide_arrival',dispatch:'patrol_contact',machine:'machine_effect',activite:'activity_seen',promesse:'projection_frames',capacite:'capacity_effect_seen'});
const states=new Set(['diagnostic','suspended','cancelled','verified']);
const key=(kind,target)=>kind+':'+target;
const harvestEscortTarget=/^([a-z][a-z_-]{0,29}):harvest_planter$/;
const isTarget=s=>typeof s==='string'&&/^[a-z0-9:_-]{1,100}$/i.test(s);
const projectionTarget=/^([a-z][a-z_-]{0,29}):(?:cinema|building-\d{1,2}:venue:cinema:(?:last-tram|avenue-light|drone-dance))$/;
const CAP_COMPONENT=/^[a-z0-9][a-z0-9_-]{0,27}$/;
const BUILD_LEASE_MINUTES=5;
const capTarget=/^cap:[a-z0-9][a-z0-9_-]{0,27}:[a-z0-9][a-z0-9_-]{0,27}:[a-z0-9][a-z0-9_-]{0,27}$/;
const minuteOf=m=>Number.isInteger(m)&&m>=0&&m<=1e8;
const cinemaObservers=Object.freeze({joueuse:'black',lecteur:'unverified_frame',mire:'unverified_frame'});
const signalKey=s=>[s.observer,s.sequence,s.attempt].join(':');
const validSignal=s=>s&&Object.keys(s).sort().join(',')==='attempt,minute,observer,sequence'&&
 Object.hasOwn(cinemaObservers,s.observer)&&Number.isSafeInteger(s.sequence)&&s.sequence>0&&s.sequence<=1e8&&
 Number.isInteger(s.attempt)&&s.attempt>=0&&s.attempt<=99&&minuteOf(s.minute);
const copyRow=r=>({...r,...(r.signals?{signals:r.signals.map(s=>({...s}))}:{})});
function valid(r,known){
 const fields=r?.signals===undefined?'count,first,kind,last,proof,reason,state,target,venue':'count,first,kind,last,proof,reason,signals,state,target,venue';
 return r&&Object.keys(r).sort().join(',')===fields&&
  (r.signals===undefined||r.kind==='cinema'&&Array.isArray(r.signals)&&r.signals.length>=1&&r.signals.length<=12&&r.signals.length<=r.count&&
   r.signals.every(s=>validSignal(s)&&s.minute>=r.first&&s.minute<=r.last)&&new Set(r.signals.map(signalKey)).size===r.signals.length)&&Object.hasOwn(kinds,r.kind)&&kinds[r.kind].includes(r.reason)&&
  isTarget(r.target)&&(!['dialogue','coherence','trajet','activite','escorte','dispatch'].includes(r.kind)||
   (r.kind==='escorte'&&r.venue==='jardin'?harvestEscortTarget.test(r.target)&&known(r.target.split(':')[0]):known(r.target)))&&
  (r.kind!=='capacite'||capTarget.test(r.target)&&
   (r.state!=='verified'||r.reason==='cap_active'))&&
  (r.kind!=='circulation'||r.target==='seuil:'+r.venue&&typeof r.venue==='string')&&
  (r.kind!=='nutrition'||r.target==='ville:repas'&&r.venue==='cantine')&&
  (r.kind!=='approvisionnement'||r.target==='echo:eau:reserve'&&r.venue==='jardin')&&
  (r.kind!=='mediasuivi'||/^[a-z][a-z_-]{0,29}:(?:doux|rythme|sombre|lumineux):[0-9]{1,9}:(?:retrait|remise)$/.test(r.target)&&known(r.target.split(':')[0])&&
   (r.target.endsWith(':retrait')?r.venue==='bibliotheque'&&['exhibit_pickup_wait','exhibit_pickup_detour'].includes(r.reason):r.venue==='bar'&&['exhibit_delivery_wait','exhibit_delivery_detour'].includes(r.reason)))&&
  (r.kind!=='promesse'||projectionTarget.test(r.target)&&known(r.target.split(':')[0]))&&(r.venue===null||isTarget(r.venue))&&
  states.has(r.state)&&minuteOf(r.first)&&minuteOf(r.last)&&r.last>=r.first&&Number.isInteger(r.count)&&r.count>=1&&r.count<=9999&&
  (r.state==='verified'?r.proof===proofs[r.kind]:r.proof===null);
}
const CASE_HISTORY_LIMIT=400;
export function validateGodWorkshop(s,known=()=>true){
 return s?.version===1&&Object.keys(s).sort().join(',')===(s.history===undefined?'rows,version':'history,rows,version')&&Array.isArray(s.rows)&&s.rows.length<=48&&
  s.rows.every(r=>valid(r,known))&&(s.history===undefined||Array.isArray(s.history)&&s.history.length<=CASE_HISTORY_LIMIT&&s.history.every(r=>valid(r,known)))&&new Set(s.rows.map(r=>key(r.kind,r.target))).size===s.rows.length;
}
const compareKeys=['kind','target','venue','reason','first','last','count','state','proof'];
const matchesCase=(a,b)=>!!a&&!!b&&compareKeys.every(k=>a[k]===b[k])&&JSON.stringify(a.signals)===JSON.stringify(b.signals);
export function godCaseReference(row){
 return row&&Object.hasOwn(kinds,row.kind)&&isTarget(row.target)?key(row.kind,row.target):null;
}
export function createGodWorkshop(saved,{known=()=>true}={}){
 const restored=validateGodWorkshop(saved,known);
 const rows=new Map(restored?saved.rows.map(r=>[key(r.kind,r.target),copyRow(r)]):[]);
 const history=restored?(saved.history||[]).map(copyRow):[];
 const archived=()=>history.map(copyRow);
 function retain(row){if(history.length>=CASE_HISTORY_LIMIT)history.shift();history.push(copyRow(row));}
 let revision=0;
 // Supervisors on this journal coordinate against the same live lease.
 // Saved dossiers never recreate process-local write authority.
 const leases=new Map();
 function put(row){
  const k=key(row.kind,row.target);
  if(!rows.has(k)&&rows.size>=48){
   const expendable=[...rows].find(([,r])=>r.kind!=='capacite'&&(row.kind!=='capacite'||['verified','cancelled'].includes(r.state)));
   if(!expendable)return null;
   retain(expendable[1]);rows.delete(expendable[0]);
  }
  const previous=rows.get(k);
  if(previous&&!matchesCase(previous,row)&&(previous.state==='verified'||previous.state==='cancelled'))retain(previous);
  rows.set(k,row);revision++;return copyRow(row);
 }
 function record({kind,target,venue=null,reason,minute,signal}={}){
  if(kind==='capacite')return null;
  const prev=rows.get(key(kind,target));
  if(prev&&(!minuteOf(minute)||minute<prev.last||prev.state==='cancelled'))return null;
  const signals=prev?.signals??[];
  if(signal!==undefined){
   if(kind!=='cinema'||venue!=='cinema'||!validSignal(signal)||signal.minute!==minute||
      cinemaObservers[signal.observer]!==reason||signals.some(s=>signalKey(s)===signalKey(signal)))return null;
  }else if(prev&&prev.last===minute&&prev.reason===reason&&prev.state!=='verified')return null;
  const row={kind,target,venue,reason:prev?.state!=='verified'&&prev?.reason==='black'&&signal?prev.reason:reason,
   ...(signal?{signals:[...signals,{...signal}].slice(-12)}:signals.length?{signals}:{}),
   first:prev?.first??minute,last:minute,count:Math.min(9999,(prev?.count||0)+1),
   state:prev?.state==='suspended'?'suspended':'diagnostic',proof:null};
  return valid(row,known)?put(row):null;
 }
 function verify({kind,target,proof,minute}={}){
  if(kind==='capacite')return null;
  const r=rows.get(key(kind,target));
  if(!r||(['repeated_reply','precise_question_unanswered','scene_unconfirmed_item','missing_inventory_item'].includes(r.reason)||r.kind==='cinema'&&r.reason.startsWith('external_'))||r.state!=='diagnostic'||proof!==proofs[kind]||!minuteOf(minute)||minute<r.last)return null;
  return put({...r,last:minute,state:'verified',proof});
 }
 function control({kind,target,action,minute,expected}={}){
  if(kind==='capacite')return null;
  const r=rows.get(key(kind,target));
  if(!r||expected!==undefined&&!matchesCase(r,expected)||!minuteOf(minute)||minute<r.last||r.state==='verified')return null;
  const next=action==='pause'&&r.state==='diagnostic'?'suspended':
   action==='resume'&&['suspended','cancelled'].includes(r.state)?'diagnostic':
   action==='cancel'&&['diagnostic','suspended'].includes(r.state)?'cancelled':'';
  return next?put({...r,last:minute,state:next,proof:null}):null;
 }
 // A capability mandate keeps the original durable row schema. Its
 // target scopes it to a cycle and a candidate release. Each transition
 // increments the row generation, invalidating duplicate or delayed results.
 function capabilitySupervisor({authority,active,scope,minute,builderAvailable,witness}={}){
  const execution=()=>{
   const s=scope?.(),at=Math.floor(minute?.());
   return authority?.()===true&&active?.()===true&&minuteOf(at)&&
    typeof s?.cycle==='string'&&CAP_COMPONENT.test(s.cycle)&&typeof s?.version==='string'&&CAP_COMPONENT.test(s.version)?{cycle:s.cycle,version:s.version,at}:null;
  };
  const scopeKey=(name,s)=>typeof name==='string'&&CAP_COMPONENT.test(name)?'cap:'+s.cycle+':'+s.version+':'+name:null;
  const worker=Symbol('atelier-local');
  const leaseAlive=(row,at)=>{const lease=leases.get(row.target);return lease?.generation===row.count&&at<lease.until;};
  const token=r=>r?Object.freeze({target:r.target,generation:r.count}):null;
  function read(name,s){return rows.get(key('capacite',scopeKey(name,s)));}
  const capabilityRows=()=>[...rows.values()].filter(r=>r.kind==='capacite');
  const familyFor=(cycle,capability)=>capabilityRows().filter(r=>{
   const [,otherCycle,,name]=r.target.split(':');
   return otherCycle===cycle&&name===capability;
  });
  const superseded=(row,family)=>row?.state==='diagnostic'&&family.some(r=>r.target!==row.target&&(r.count>row.count||r.count===row.count&&r.last>row.last));
  function request({capability,venue=null}={}){
   const s=execution(),target=s&&scopeKey(capability,s);
   if(!target||venue!==null&&!isTarget(venue))return null;
   // Ensure an expired mandate can never reuse its generation after normal
   // journal eviction. Existing mandates reopen only through lifecycle controls.
   const previous=read(capability,s),family=familyFor(s.cycle,capability);
   if(previous&&(previous.venue!==venue||previous.state!=='diagnostic'))return null;
   if(previous&&!superseded(previous,family))return token(previous);
   const generation=1+Math.max(0,...family.map(r=>r.count));
   if(generation>=9999||family.some(r=>r.last>s.at))return null;
   if(previous){
    // Rollback can find an older row with the same release ID. A newer
    // family mandate permanently invalidates its outstanding reports.
    leases.delete(target);
    return token(put({...previous,last:s.at,count:generation,reason:'cap_observed',proof:null}));
   }
   if(capabilityRows().length>=8){
    // Release churn must not fill the journal with copies of the same
    // unwitnessed obstacle. Reclaim only an older, same-cycle duplicate
    // that never had an executable builder or any accepted evidence.
    const retired=family.filter(r=>{
     const [, ,version]=r.target.split(':');
     return version!==s.version&&r.venue===venue&&
      r.state==='diagnostic'&&r.reason==='cap_no_builder'&&r.proof===null;
    }).sort((a,b)=>a.last-b.last||a.first-b.first)[0];
    if(!retired)return null;
    retain(retired);rows.delete(key('capacite',retired.target));leases.delete(retired.target);
   }
   return token(put({kind:'capacite',target,venue,first:s.at,last:s.at,count:generation,state:'diagnostic',proof:null,reason:'cap_observed'}));
  }
  function replanSource(s,capability){
   const target=scopeKey(capability,s);
   if(!target)return null;
   const family=familyFor(s.cycle,capability);
   const [latest,other]=family.sort((a,b)=>b.count-a.count||b.last-a.last);
   const current=read(capability,s);
   if(!latest||latest.target===target||latest.state!=='diagnostic'||latest.last>s.at||
      (other?.count===latest.count&&other.last===latest.last)||
      (current&&current.state!=='diagnostic'))return null;
   return latest;
  }
  function replan({capability,ticket}={}){
   const s=execution(),source=s&&replanSource(s,capability);
   if(!source||source.target!==ticket?.target||source.count!==ticket.generation)return null;
   const fresh=request({capability,venue:source.venue});
   if(!fresh||fresh.generation<=source.count)return null;
   // Only the issue and location carry over. Prior tests, leases and any
   // candidate activation do not carry authority into this release.
   leases.delete(source.target);
   return fresh;
  }
  const next=Object.freeze({
   cap_observed:{delegate:'cap_delegated'},
   cap_no_builder:{delegate:'cap_delegated'},
   cap_delegated:{wait:'cap_waiting',test_failed:'cap_test_failed',tested:'cap_tested'},
   cap_waiting:{delegate:'cap_delegated'},
   cap_test_failed:{delegate:'cap_delegated'},
   cap_tested:{activate:'cap_active'},
   cap_active:{confirm:'cap_active'}
  });
  function advance({capability,ticket,step,receipt}={}){
   const s=execution(),target=s&&scopeKey(capability,s),row=target&&read(capability,s);
   const reason=row?.state==='diagnostic'&&Object.hasOwn(next[row.reason]||{},step)?next[row.reason][step]:null;
   if(!reason||superseded(row,familyFor(s.cycle,capability))||s.at<row.last||row.target!==ticket?.target||row.count!==ticket.generation||row.count>=9999)return null;
   if(row.reason==='cap_delegated'){
    const live=leaseAlive(row,s.at),mine=leases.get(target)?.worker===worker;
    if(step==='wait'?live&&!mine:!live||!mine)return null;
   }
   let proposed=reason,verified=false;
   if(step==='delegate'&&builderAvailable?.(capability)!==true){
    if(row.reason==='cap_no_builder')return null;
    proposed='cap_no_builder';
   }
   if(['test_failed','tested','activate','confirm'].includes(step)){
    // The receipt is opaque and is never persisted. The trusted adapter
    // (not chat/model text) must resolve it to scoped runtime evidence.
    const proof=witness?.({receipt,step,capability,ticket,cycle:s.cycle,version:s.version});
    if(!proof||proof.cycle!==s.cycle||proof.version!==s.version||proof.capability!==capability||
     proof.generation!==row.count||!minuteOf(proof.minute)||proof.minute<row.last||proof.minute>s.at)return null;
    if(step==='test_failed'&&proof.result!=='tests-failed'||step==='tested'&&proof.result!=='tests-passed'||
       step==='activate'&&proof.result!=='release-active'||step==='confirm'&&
       (proof.result!=='engine-and-scene'||!isTarget(proof.effectId)||proof.scene!==row.venue&&row.venue!==null))return null;
    verified=step==='confirm';
   }
   // A trusted adapter can change the session or feed another result.
   // Recheck current authority, scope, generation and lease before committing.
   const live=execution();
   if(!live||live.cycle!==s.cycle||live.version!==s.version||live.at<s.at||
     read(capability,live)!==row||superseded(row,familyFor(live.cycle,capability)))return null;
   if(row.reason==='cap_delegated'){
    const held=leaseAlive(row,live.at),mine=leases.get(target)?.worker===worker;
    if(step==='wait'?held&&!mine:!held||!mine)return null;
   }
   const result=put({...row,reason:proposed,last:live.at,count:row.count+1,state:verified?'verified':'diagnostic',proof:verified?'capacity_effect_seen':null});
   if(result?.reason==='cap_delegated')leases.set(target,{worker,generation:result.count,until:live.at+BUILD_LEASE_MINUTES});
   else if(result)leases.delete(target);
   return token(result);
  }
  function renew({capability,ticket}={}){
   const s=execution(),row=s&&read(capability,s);
   if(!row||superseded(row,familyFor(s.cycle,capability))||row.state!=='diagnostic'||row.reason!=='cap_delegated'||row.target!==ticket?.target||
    row.count!==ticket.generation||s.at<row.last||!leaseAlive(row,s.at)||leases.get(row.target)?.worker!==worker)return false;
   leases.set(row.target,{worker,generation:row.count,until:s.at+BUILD_LEASE_MINUTES});
   return true;
  }
  function reconcile(){
   const s=execution();if(!s)return 0;
   let recovered=0;
   for(const r of tasks()){
    if(r.stale||r.stage!=='delegated'||r.last>s.at||leaseAlive(r,s.at))continue;
    if(advance({capability:r.capability,ticket:token(r),step:'wait'}))recovered++;
   }
   return recovered;
  }
  function control({capability,ticket,action}={}){
   const s=execution(),row=s&&read(capability,s);
   if(!row||superseded(row,familyFor(s.cycle,capability))||row.target!==ticket?.target||row.count!==ticket.generation||row.count>=9999||row.state==='verified'||s.at<row.last)return null;
   const state=action==='interrupt'&&row.state==='diagnostic'?'suspended':action==='resume'&&row.state==='suspended'?'diagnostic':
    action==='cancel'&&['diagnostic','suspended'].includes(row.state)?'cancelled':null;
   if(!state)return null;
   // Never resume as if a result already existed; interrupted delegations
   // require fresh ownership of the task before receiving build feedback.
   const reason=action==='resume'&&['cap_delegated','cap_waiting'].includes(row.reason)?'cap_observed':row.reason;
   const result=put({...row,reason,state,last:s.at,count:row.count+1});
   if(result)leases.delete(row.target);
   return token(result);
  }
  function tasks(){
   const s=scope?.(),run=execution();
   return [...rows.values()].filter(r=>r.kind==='capacite').map(r=>{
    const [,cycle,version,capability]=r.target.split(':');
    return {...r,cycle,version,capability,stale:cycle!==s?.cycle||version!==s?.version||superseded(r,familyFor(cycle,capability)),
     stage:r.state!=='diagnostic'?r.state:r.reason.slice(4),
     canReplan:!!run&&replanSource(run,capability)?.target===r.target};
   });
  }
  return Object.freeze({request,replan,advance,control,renew,reconcile,tasks});
 }
 const list=()=>[...rows.values()].sort((a,b)=>b.last-a.last).map(copyRow);
 function receipt(reference){
  if(typeof reference!=='string'||reference.length>120)return null;
  const r=rows.get(reference.trim());
  if(!r)return null;
  return {format:'neon-god-case-summary',version:1,reference:godCaseReference(r),kind:r.kind,venue:r.venue,
   state:r.state,reason:r.reason,openedAt:r.first,updatedAt:r.last,proofCode:r.proof,
   ...(r.kind==='capacite'?{mandate:r.count}:{signalCount:r.count}),
   ...(r.signals?{signals:r.signals.map(signal=>({...signal}))}:{})};
 }
 // God arbitrates service policy from a separate live read, never from
 // public prompt text. Agreement is not proof of a working physical tap.
 function receiveEchoWater(ticket,finding,read){
  if(ticket?.sender!=='echo'||ticket.subject!=='reserve-eau'||typeof read!=='function')return null;
  const w=read(),o=ticket.observed;
  const state=Number.isSafeInteger(w?.raw)&&w.raw>=0&&w.raw<=240&&Number.isSafeInteger(w?.potable)&&w.potable>=0&&w.potable<=96
   ?w.potable>0?'disponible':w.raw>0?'traitement':'reserve_vide':null;
  const verdict=!state||finding!==state||w.raw!==o?.raw||w.potable!==o?.potable
   ?'à_recontrôler':w.potable>0?'réseau':'refuge';
  return {id:ticket.id,verdict};
 }
 function receiveEchoIntervention(ticket,read){
  if(ticket?.sender!=='echo'||!minuteOf(ticket.minute)||typeof read!=='function')return false;
  const w=read(),minute=ticket.minute,kind='approvisionnement',target='echo:eau:reserve';
  if(!Number.isInteger(w?.potable)||w.potable<0||w.potable>96||!Number.isInteger(w?.raw)||w.raw<0||w.raw>240)return false;
  const r=rows.get(key(kind,target));
  if(ticket.subject==='eau-manque'&&w.raw===0&&w.potable===0){
   if(r&&['diagnostic','suspended','cancelled'].includes(r.state))return true;
   return !!record({kind,target,venue:'jardin',reason:'echo_eau_epuisee',minute});
  }
  if(ticket.subject==='eau-retour'&&w.potable>0&&r?.state==='diagnostic')
   return !!verify({kind,target,proof:'water_stock_real',minute});
  return false;
 }
 return {receiveEchoIntervention,receiveEchoWater,record,verify,control,list,archived,receipt,capabilitySupervisor,get revision(){return revision;},snapshot:()=>({version:1,rows:list(),...(history.length?{history:archived()}:{})})};
}

// The current release can display external video, but has no verified
// in-world witness for its cross-origin picture. Do not treat a local film
// or enabling the iframe as proof, and do not store URLs or message text.
export function queueExternalScreenVerification(supervisor,{scene,readerActive}={}){
 if(scene!=='cinema'||readerActive!==true)return null;
 const capability='external-screen-proof';
 const opened=supervisor.request({capability,venue:scene});
 if(!opened)return null;
 supervisor.advance({capability,ticket:opened,step:'delegate'});
 return supervisor.tasks().find(r=>r.target===opened.target)||null;
}

const workshopSubjects=Object.freeze({'external-screen-proof':'cinema','avenue-art-trial':'avenue'});
const workshopPlans=Object.freeze({'external-player-retry':'external-screen-proof','avenue-prism-art':'avenue-art-trial'});
export function queueAvenueArtTrial(supervisor,{active}={}){
 if(active!==true)return null;
 const capability='avenue-art-trial',ticket=supervisor.request({capability,venue:'avenue'});
 if(!ticket)return null;
 supervisor.advance({capability,ticket,step:'delegate'});
 return supervisor.tasks().find(r=>r.target===ticket.target)||null;
}

// Minimum handoff to the development workshop: one supported domain, no
// URL, dialogue, credentials, or commands. This is not an authorization.
export function exportGodCapabilityTask(supervisor,target){
 const row=supervisor.tasks().find(r=>r.target===target&&!r.stale);
 if(row?.stage!=='no_builder'||!Object.hasOwn(workshopSubjects,row.capability)||row.venue!==workshopSubjects[row.capability])return null;
 if(!/^\d{1,9}$/.test(row.cycle)||!(/^[a-f0-9]{16}$/.test(row.version)||row.version==='local'))return null;
 return {schema:1,capability:row.capability,scene:row.venue,cycle:row.cycle,baseRelease:row.version,generation:row.count};
}

const fields=(o,expected)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join(",")===expected;
const releaseId=r=>typeof r==='string'&&/^[a-f0-9]{16}$/.test(r);
const sha256=r=>typeof r==='string'&&/^[a-f0-9]{64}$/.test(r);
export function readGodCapabilityHandoff(value){
 if(!fields(value,'baseRelease,capability,cycle,generation,scene,schema')||
  value.schema!==1||!Object.hasOwn(workshopSubjects,value.capability)||value.scene!==workshopSubjects[value.capability]||typeof value.cycle!=='string'||!/^\d{1,9}$/.test(value.cycle)||
  !(releaseId(value.baseRelease)||value.baseRelease==='local')||
  !Number.isInteger(value.generation)||value.generation<1||value.generation>9999)return null;
 return {schema:1,capability:value.capability,scene:value.scene,cycle:value.cycle,baseRelease:value.baseRelease,generation:value.generation};
}

// A file from development is not signed. It can supply a readable status
// only, and never enters saved state or a witness adapter.
export function inspectGodCandidateReport(supervisor,target,text){
 const expected=exportGodCapabilityTask(supervisor,target);
 if(!expected||typeof text!=='string'||text.length>2048)return null;
 let r;try{r=JSON.parse(text);}catch{return null;}
 const plan=r&&Object.hasOwn(r,'plan')?r.plan:null;
 if(r&&Object.hasOwn(r,'plan')){
  if(!Object.hasOwn(workshopPlans,plan)||workshopPlans[plan]!==expected.capability)return null;
  delete r.plan;
 }
 const rehearsedSwitch=r&&Object.hasOwn(r,'rehearsedSwitch')?r.rehearsedSwitch:null;
 if(r&&Object.hasOwn(r,'rehearsedSwitch')){
  if(!plan||rehearsedSwitch!=='isolated-round-trip'||r.bundle!=='passed'||r.build!=='passed')return null;
  delete r.rehearsedSwitch;
 }
 const softwareCheck=r&&Object.hasOwn(r,'softwareCheck')?r.softwareCheck:null;
 if(r&&Object.hasOwn(r,'softwareCheck')){
  if(plan!=='avenue-prism-art'||softwareCheck!=='wall-render-compared'||!rehearsedSwitch||r.bundle!=='passed')return null;
  delete r.softwareCheck;
 }
 const hasArtifact=fields(r,'activation,artifactDigest,basis,build,bundle,candidateRelease,capability,exercise,inputDigest,sceneProof,scope,tests,version,workerDigest');
 const hasBundle=hasArtifact||fields(r,'activation,basis,build,bundle,candidateRelease,capability,exercise,inputDigest,sceneProof,scope,tests,version,workerDigest');
 if(hasArtifact&&(!sha256(r.artifactDigest)||r.build!=='passed'||r.bundle!=='passed'||r.tests!=='passed'))return null;
 if(!hasBundle&&!fields(r,'activation,basis,build,candidateRelease,capability,exercise,inputDigest,sceneProof,scope,tests,version,workerDigest')||
  r.version!==1||r.capability!==expected.capability||r.scope!=='development-rehearsal'||r.exercise!=='none'||
  r.activation!=='not-requested'||r.sceneProof!=='not-run'||!sha256(r.inputDigest)||
  !['passed','failed','timed-out'].includes(r.build))return null;
 const basis=readGodCapabilityHandoff(r.basis);
 if(!basis||Object.keys(expected).some(k=>expected[k]!==basis[k]))return null;
 if(plan&&(!hasBundle||basis.baseRelease==='local')||
    r.build==='passed'&&basis.baseRelease!=='local'&&(plan?r.candidateRelease===basis.baseRelease:r.candidateRelease!==basis.baseRelease))return null;
 if(r.build==='passed'&&(!sha256(r.workerDigest)||!releaseId(r.candidateRelease)||
    (hasBundle&&['failed','timed-out'].includes(r.bundle)?r.tests!=='not-run':
     !['passed','failed','timed-out'].includes(r.tests)||hasBundle&&r.bundle!=='passed')))return null;
 if(r.build!=='passed'&&(r.candidateRelease!==null||r.workerDigest!==null||r.tests!=='not-run'||hasBundle&&r.bundle!=='not-run'))return null;
 return {status:r.build!=='passed'?'build_failed':hasBundle&&r.bundle!=='passed'?'bundle_failed':r.tests==='passed'?'checks_reported':'tests_failed',
  plan,rehearsedSwitch,softwareCheck,bundle:hasBundle?r.bundle:null,baseRelease:basis.baseRelease,candidateRelease:r.candidateRelease,inputDigest:r.inputDigest,workerDigest:r.workerDigest,artifactDigest:hasArtifact?r.artifactDigest:null};
}

// Local, non-executing verification only. Inspect the exact two-file
// deployment envelope emitted by the development workshop, not arbitrary tar.
// The compiled game includes assets inline: its reviewed build is ~22 MiB
// before compression. Keep separate bounds for the upload and its expansion.
export const GOD_ARTIFACT_MAX=16*1024*1024,GOD_UNPACKED_MAX=24*1024*1024;
async function localSHA256(bytes,subtle){
 const actual=new Uint8Array(await subtle.digest('SHA-256',bytes));
 return actual.length===32?[...actual].map(x=>x.toString(16).padStart(2,'0')).join(''):null;
}
async function readGodArtifact(expected,file,subtle){
 if(!sha256(expected)||!Number.isSafeInteger(file?.size)||file.size<20||file.size>GOD_ARTIFACT_MAX||
    typeof file.arrayBuffer!=='function'||typeof subtle?.digest!=='function')return null;
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes.length!==file.size||bytes[0]!==31||bytes[1]!==139||bytes[2]!==8)return null;
 return await localSHA256(bytes,subtle)===expected?bytes:null;
}
export async function matchesGodArtifact(expected,file,subtle=globalThis.crypto?.subtle){
 try{return !!await readGodArtifact(expected,file,subtle);}catch{return false;}
}
async function unpackGodArtifact(bytes){
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
 try{
  const parts=[];let size=0;
  while(true){
   const {value,done}=await reader.read();if(done)break;
   size+=value.byteLength;
   if(size>GOD_UNPACKED_MAX){await reader.cancel();return null;}
   parts.push(value);
  }
  const out=new Uint8Array(size);let at=0;
  for(const chunk of parts){out.set(chunk,at);at+=chunk.byteLength;}
  return out;
 }finally{reader.releaseLock();}
}
function readGodWorker(tar){
 if(!tar||tar.length%512!==0)return null;
 const ascii=(offset,length)=>String.fromCharCode(...tar.subarray(offset,offset+length));
 const string=(offset,length)=>{const raw=ascii(offset,length),end=raw.indexOf('\0');return end>=0&&/^\0+$/.test(raw.slice(end))?raw.slice(0,end):null;};
 let at=0,worker=null;
 for(const name of ['.openai/hosting.json','server/index.js']){
  if(at+512>tar.length||string(at,100)!==name||ascii(at+156,1)!=='0'||ascii(at+257,8)!=='ustar\0'+'00'||tar.subarray(at+345,at+500).some(Boolean))return null;
  const checksum=ascii(at+148,8),sizeField=ascii(at+124,12);
  if(!/^[0-7]{6}\0 $/.test(checksum)||!/^[0-7]{11}\0$/.test(sizeField))return null;
  const actualSum=tar.subarray(at,at+512).reduce((sum,n,i)=>sum+(i>=148&&i<156?32:n),0);
  if(actualSum!==Number.parseInt(checksum,8))return null;
  const size=Number.parseInt(sizeField,8),end=at+512+size,next=at+512+Math.ceil(size/512)*512;
  if(size<1||next+1024>tar.length||tar.subarray(end,next).some(Boolean))return null;
  if(name==='server/index.js')worker=tar.subarray(at+512,end);
  else{
   if(size>4096)return null;
   const config=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(tar.subarray(at+512,end)));
   if(!fields(config,'project_id')||typeof config.project_id!=='string'||!/^appgprj_[a-f0-9]{20,64}$/.test(config.project_id))return null;
  }
  at=next;
 }
 return at+1024===tar.length&&!tar.subarray(at).some(Boolean)?worker:null;
}
export async function readVerifiedGodWorker(report,file,subtle=globalThis.crypto?.subtle){
 try{
  if(!sha256(report?.workerDigest))return null;
  const bytes=await readGodArtifact(report.artifactDigest,file,subtle);
  if(!bytes)return null;
  const worker=readGodWorker(await unpackGodArtifact(bytes));
  return worker&&await localSHA256(worker,subtle)===report.workerDigest?worker:null;
 }catch{return null;}
}
export async function inspectGodArtifactContents(report,file,subtle=globalThis.crypto?.subtle){
 return !!await readVerifiedGodWorker(report,file,subtle);
}

export class DialogueTransportIssue extends Error{
 constructor(code){super('Le service de dialogue n’a pas renvoyé une réponse utilisable.');this.code=code;}
}
export async function decodeDialogueResponse(response){
 const type=response?.headers?.get?.('content-type')||'';
 if(/html|xhtml/.test(type.toLowerCase()))throw new DialogueTransportIssue('html');
 if(type&&!/(?:\/json|\+json)\b/i.test(type))throw new DialogueTransportIssue('invalid');
 let data;
 try{data=await response.json();}catch{throw new DialogueTransportIssue('invalid');}
 if(!response.ok){
  const scope=response.headers?.get?.('X-Neon-Spend-Limit');
  throw new DialogueTransportIssue(response.status===429&&data?.code==='provider_spend_limit'&&['project','organization'].includes(scope)?'provider_spend_limit':'server');
 }
 if(!data||typeof data.reply!=='string'||!data.reply.trim()||data.reply.length>4000||/^\s*<(?:!doctype|html)\b/i.test(data.reply))
  throw new DialogueTransportIssue('invalid');
 return data;
}
export const dialogueFailureCode=e=>e instanceof DialogueTransportIssue?e.code:e?.name==='TimeoutError'?'timeout':'offline';


const normalized=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,' ');
function projectionClaim(line){
 const text=normalized(line);
 if(!/\b(?:film|seance|projection|projecteur|grand ecran)\b/.test(text))return false;
 // Deliberately recognise direct commitments, not general information or
 // questions. The engine never interprets model text as an action command.
 return /\b(?:j ai (?:deja )?(?:lance|demarre|active|allume|projete)|je (?:vais|te promets de) (?:te )?(?:lancer|demarrer|activer|allumer|projeter)|je (?:lance|demarre|active|allume|projette)|(?:le film|la projection|la seance) (?:joue|tourne|a (?:commence|demarre)|est en cours))\b/.test(text);
}
const projectionKey=(resident,roomId,film)=>{
 const key=roomId&&film?resident+':'+roomId+':'+film:resident+':cinema';
 return projectionTarget.test(key)?key:null;
};
export function createProjectionPromises(workshop){
 function observe({resident,line,roomId,film,minute}={}){
  if(!projectionClaim(line))return line;
  const target=projectionKey(resident,roomId,film);
  if(target)workshop.record({kind:'promesse',target,venue:'cinema',reason:'projection_unproven',minute});
  // A resident may hold a sincere but mistaken belief. Keep that voice
  // explicitly subjective; correct the lack of evidence in the same turn.
  if(/\b(?:je (?:crois|pense|suppose)|j etais sur) (?:que|qu)\b/.test(normalized(line)))
   return 'Je croyais vraiment que le film jouait. Désolé, je n’ai pas vérifié le grand écran. Pour l’instant, je ne peux pas te confirmer que l’image est là.';
  return 'Je me suis avancé trop vite. Désolé, je ne peux pas confirmer que le film joue. On peut vérifier le programme sur place, puis regarder si l’image apparaît sur le grand écran.';
 }
 function correctBlackScreen({resident,question,history}={}){
  if(!['diego','hugo'].includes(resident)||!Array.isArray(history))return null;
  const q=normalized(question);
  if(!/\b(?:ecran (?:reste |est )?noir|pas d image|aucune image)\b/.test(q))return null;
  const recent=history.slice(-8).filter(row=>row.role==='assistant');
  if(!recent.some(row=>{const line=normalized(row.content);return projectionClaim(line)||
   /\b(?:je croyais vraiment que le film jouait|j ai cru que le film jouait)\b/.test(line);}))return null;
  return 'Tu as raison : j’ai pris le lancement pour une preuve, sans vérifier l’image. Si l’écran est noir, je ne peux pas te dire que le film joue. Je ne relance rien d’ici.';
 }
 function request({resident,roomId,film,minute,booking=null}={}){
  const target=projectionKey(resident,roomId,film);
  if(!target)return null;
  const planned=!!(roomId&&film&&booking?.roomId===roomId&&booking.film===film&&booking.stage==='waiting'&&
   Number.isInteger(booking.sequence)&&booking.sequence>0);
  const previous=workshop.list().find(r=>r.kind==='promesse'&&r.target===target);
  if(previous?.state==='verified'&&previous.last===minute||
   previous?.reason==='projection_planned'&&previous.state!=='verified'&&!planned)return null;
  return workshop.record({kind:'promesse',target,venue:'cinema',reason:planned?'projection_planned':'projection_requested',minute});
 }
 function confirmFrame({roomId,film,minute,witness}={}){
  if(!witness||witness.roomId!==roomId||witness.film!==film||witness.stage!=='verified'||
   witness.verifiedAt!==minute||!Number.isInteger(witness.sequence)||witness.sequence<1||witness.attempts<1)return false;
  let changed=false;
  for(const row of workshop.list()){
   if(row.kind!=='promesse'||row.target.split(':').slice(1).join(':')!==roomId+':'+film)continue;
   if(workshop.verify({kind:'promesse',target:row.target,proof:'projection_frames',minute}))changed=true;
  }
  return changed;
 }
 return Object.freeze({observe,correctBlackScreen,request,confirmFrame});
}


// Independent gameplay supervisor. It observes structured evidence, never
// player text, and can only call explicit engine actions. Transport/escort
// controllers still own collision, schedules, permissions and arrivals.
export function createGodInterventionAgent({workshop,minute,isActive,retryRoute,save}={}){
 const movementKeys=new Map();
 const stamp=()=>Math.floor(minute?.());
 const on=()=>isActive?.()===true&&minuteOf(stamp());
 const commit=changed=>{if(changed)save?.();return !!changed;};
 function traffic(event){
  const {residentId,place,heldSeconds,key:incidentKey,anchor}=event||{};
  if(!on()||!isTarget(residentId)||!isTarget(place)||heldSeconds<7||!Number.isFinite(heldSeconds))return false;
  const row=workshop.record({kind:'trajet',target:residentId,venue:place,reason:'traffic_stall',minute:stamp()});
  if(row?.state==='diagnostic'){
   if(typeof incidentKey==='string'&&anchor&&typeof anchor.plan==='string'&&[anchor.x,anchor.z].every(Number.isFinite)){
    movementKeys.set(residentId,incidentKey);retryRoute?.(residentId,place,undefined,anchor);
   }else movementKeys.delete(residentId);
  }
  return commit(row);
 }
 function trafficRecovered({residentId,place,key:incidentKey}={}){
  if(!on()||!workshop.list().some(r=>r.kind==='trajet'&&r.target===residentId&&r.venue===place))return false;
  if(typeof incidentKey!=='string'||movementKeys.get(residentId)!==incidentKey)return false;
  const row=workshop.verify({kind:'trajet',target:residentId,proof:'moved_same_goal',minute:stamp()});
  if(row)movementKeys.delete(residentId);
  return commit(row);
 }
 function escortEvidence(trip){
  if(trip?.kind!=='lead'||!isTarget(trip.id))return null;
  if(trip.guideVenue==='police')return {venue:'police',target:trip.id};
  if(trip.guideVenue==='jardin'&&trip.landmark?.object==='harvest_planter')
   return {venue:'jardin',target:trip.id+':harvest_planter'};
  return null;
 }
 function escortStarted(active){
  const subject=escortEvidence(active);
  return !!(on()&&subject&&commit(workshop.record({kind:'escorte',...subject,reason:'guide_started',minute:stamp()})));
 }
 function escortFinished(event){
  const subject=escortEvidence(event);
  if(!on()||!subject)return false;
  if(event.reason==='arrived'&&new RegExp('^[a-z0-9-]+:venue:'+subject.venue+'$').test(event.scene))
   return commit(workshop.verify({kind:'escorte',target:subject.target,proof:'guide_arrival',minute:stamp()}));
  return commit(workshop.record({kind:'escorte',...subject,
   reason:event.reason==='blocked'?'guide_blocked':'guide_interrupted',minute:stamp()}));
 }
 function patrol(status,clerk){
  if(!on()||!isTarget(clerk))return false;
  const known={relay:'dispatch_relay',relayForwarded:'dispatch_relay_forwarded',relayExpired:'dispatch_relay_expired',waiting:'dispatch_waiting',enroute:'dispatch_enroute',present:'dispatch_present',expired:'dispatch_expired',access:'dispatch_access'};
  if(status==='met')return commit(workshop.verify({kind:'dispatch',target:clerk,proof:'patrol_contact',minute:stamp()}));
  if(!Object.hasOwn(known,status))return false;
  return commit(workshop.record({kind:'dispatch',target:clerk,venue:'police',reason:known[status],minute:stamp()}));
 }
 return Object.freeze({traffic,trafficRecovered,escortStarted,escortFinished,patrol});
}
