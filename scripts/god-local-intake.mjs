// Developer-side queue, not included in the hosted game or public bundle.
// The dossier selects only the two already-reviewed local recipes.
import {createHash} from 'node:crypto';
import {dispatchGodCandidate,getGodCandidateRole,readGodCapabilityHandoff} from './god-candidate.mjs';
const keyFor=basis=>createHash('sha256').update(JSON.stringify(basis)).digest('hex');
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const release=v=>typeof v==='string'&&/^[a-f0-9]{16}$/.test(v);
const checks=new Set(['passed','failed','timed-out','not-run']);
const profileKeys='capability,id,plan,profileVersion,schema,tool';
function validateRole(candidate,approved){
 if(!candidate||typeof candidate!=='object'||Array.isArray(candidate)||Object.keys(candidate).sort().join(',')!==profileKeys)return 'role-schema';
 if(candidate.tool!==approved.tool)return 'tool-unavailable';
 return candidate.schema===approved.schema&&candidate.profileVersion===approved.profileVersion&&candidate.id===approved.id&&
  candidate.capability===approved.capability&&candidate.plan===approved.plan?null:'role-schema';
}
export function createGodLocalIntake({build=dispatchGodCandidate,limit=8,baseRelease,roleFor=getGodCandidateRole,buildAllowed=()=>true}={}){
 if(!release(baseRelease)||!Number.isInteger(limit)||limit<1||limit>16)throw Error('Configuration d’atelier invalide.');
 const entries=new Map();let busy=false;
 const view=row=>row?structuredClone({id:row.id,basis:row.basis,role:row.role,status:row.status,report:row.report,...(row.reason?{reason:row.reason}:{})}):null;
 const gate=(role,basis)=>{
  if(typeof build!=='function')return 'tool-unavailable';
  try{return buildAllowed(role,basis)===true?null:'role-permission';}catch{return 'role-permission';}
 };
 function submit(input){
  const basis=readGodCapabilityHandoff(input);
  const approved=basis&&getGodCandidateRole(basis.capability);
  if(!basis||basis.baseRelease!==baseRelease||!approved)return {ok:false,reason:'scope'};
  Object.freeze(basis);
  const id=keyFor(basis);
  if(entries.has(id))return {ok:true,replayed:true,job:view(entries.get(id))};
  let error;
  try{error=validateRole(roleFor?.(basis.capability),approved);}catch{error='role-schema';}
  error??=gate(approved,basis);
  if(error)return {ok:false,reason:error};
  const same=row=>row.basis.cycle===basis.cycle&&row.basis.capability===basis.capability;
  if([...entries.values()].some(row=>same(row)&&row.basis.generation>=basis.generation))return {ok:false,reason:'stale'};
  // Intake exists for one local release/session only. Fixed capacity
  // intentionally never evicts an id that could then be replayed.
  if(entries.size>=limit)return {ok:false,reason:'capacity'};
  for(const row of entries.values())if(same(row)&&['queued','running','ready'].includes(row.status)){
   row.status='superseded';row.report=null;
  }
  const row={id,basis,role:approved,status:'queued',report:null};entries.set(id,row);
  return {ok:true,replayed:false,job:view(row)};
 }
 async function runNext(){
  if(busy)return null;
  const row=[...entries.values()].find(row=>row.status==='queued');
  if(!row)return null;
  const fail=reason=>{row.status='failed';row.reason=reason;return view(row);};
  const early=gate(row.role,row.basis);
  if(early)return fail(early);
  busy=true;row.status='running';
  try{
   const result=await build(structuredClone(row.basis));
   if(row.status!=='running')return view(row);
   const late=gate(row.role,row.basis);
   if(late)return fail(late);
   const actual=readGodCapabilityHandoff(result?.basis);
   if(!actual||keyFor(actual)!==row.id||result.capability!==actual.capability||
      result.activation!=='not-requested'||result.sceneProof!=='not-run')throw Error('Rapport hors mandat.');
   const {build:compiled,bundle,tests}=result;
   if(![compiled,bundle,tests].every(x=>checks.has(x)))throw Error('Rapport invalide.');
   const passed=[compiled,bundle,tests].every(x=>x==='passed');
   if(passed&&(!digest(result.artifactDigest)||!digest(result.workerDigest)||!release(result.candidateRelease)||
      result.candidateRelease===baseRelease||result.plan!==row.role.plan||result.rehearsedSwitch!=='isolated-round-trip'||
      (result.plan==='avenue-prism-art'?result.softwareCheck!=='wall-render-compared':result.softwareCheck!==undefined)))
    throw Error('Preuves du candidat insuffisantes.');
   row.status=passed?'ready':'failed';
   row.report={build:compiled,bundle,tests,activation:'not-requested',sceneProof:'not-run',
    ...(passed?{artifactDigest:result.artifactDigest,workerDigest:result.workerDigest,candidateRelease:result.candidateRelease,plan:result.plan,...(result.softwareCheck?{softwareCheck:result.softwareCheck}:{})}:{})};
   return view(row);
  }catch{if(row.status==='running')row.status='failed';return view(row);}
  finally{busy=false;}
 }
 return Object.freeze({submit,runNext,read:id=>view(entries.get(id)),authorized:id=>{const row=entries.get(id);return !!row&&!gate(row.role,row.basis);}});
}
