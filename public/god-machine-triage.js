// Read-only bridge for God: IDs and evidence come from the scene and engine,
// never directly from a line of dialogue or a model-generated description.
const id = value => typeof value === 'string' && /^[a-z0-9_-]{1,40}$/.test(value);
const intentions = new Set(['board','sit','start','stop','adjust','use']);
const availabilityValues = new Set(['available','occupied','reserved','offline','closed']);
const states = {
  ambiguous:['choose_target',false], unknown_target:['inspect_target',false],
  inspect:['inspect_binding',false], absent:['repair_binding',true],
  authorization:['seek_permission',false], authorization_unknown:['check_permission',false],
  occupied:['wait_for_release',false], reserved:['wait_for_reservation',false],
  offline:['wait_for_service',false], closed:['wait_for_opening',false],
  availability_unknown:['check_availability',false],
  ready:['offer_registered_action',false], pending:['await_engine',false],
  no_effect:['inspect_effect',true], verified:['show_confirmed_effect',false],
};

export function triageGodMachine({venue, intent, candidates, selected, attempt, observation} = {}) {
  if (!id(venue) || !intentions.has(intent)) return null;
  const byId = new Map(), conflicts = new Set();
  if (Array.isArray(candidates)) for (const row of candidates) {
    if (!row || row.venue !== venue || !id(row.id) || row.visible !== true) continue;
    if (byId.has(row.id)) conflicts.add(row.id);
    else byId.set(row.id, row);
  }

  function result(status, machineId = null, actionId = null) {
    const [next, technical] = states[status];
    return { status, next, technical, venue, machineId, actionId,
      target: machineId ? [venue,machineId,intent].join(':') : null };
  }
  const machineId = selected ?? (byId.size === 1 ? byId.keys().next().value : null);
  if (!machineId) return result(byId.size ? 'ambiguous' : 'unknown_target');
  if (!id(machineId) || !byId.has(machineId)) return result('unknown_target');
  if (conflicts.has(machineId)) return result('ambiguous');
  const machine = byId.get(machineId);

  // Omission is not proof of absence: only a current, completed and access-
  // filtered engine inspection can say the requested binding does not exist.
  if (machine.inspected !== true || !Array.isArray(machine.bindings) ||
      machine.bindings.some(b => !b || !intentions.has(b.intent) || !id(b.id))) {
    return result('inspect', machineId);
  }
  const matches = machine.bindings.filter(b => b.intent === intent);
  // Do not expose registered controls for users with unconfirmed access or
  // disclose internal details when availability is unknown.
  if (machine.authorized === false) return result('authorization', machineId);
  if (machine.authorized !== true) return result('authorization_unknown', machineId);
  if (!availabilityValues.has(machine.availability)) return result('availability_unknown', machineId);
  if (machine.availability !== 'available') return result(machine.availability, machineId);
  if (matches.length === 0) return result('absent', machineId);
  if (matches.length !== 1) return result('inspect', machineId);
  const actionId = matches[0].id;
  if (!attempt) return result('ready', machineId, actionId);

  const correlates = record => record?.venue === venue && record?.machineId === machineId && record?.actionId === actionId;
  if (!id(attempt.id) || !correlates(attempt) || !Number.isSafeInteger(attempt.revision) || attempt.revision < 0 ||
      !id(attempt.expectedEffect) || !correlates(observation) || observation.attemptId !== attempt.id ||
      observation.effect !== attempt.expectedEffect || !Number.isSafeInteger(observation.revision) ||
      observation.revision < attempt.revision || observation.final !== true ||
      typeof observation.changed !== 'boolean') return result('pending', machineId, actionId);
  return result(observation.changed ? 'verified' : 'no_effect', machineId, actionId);
}

// Read the emissive surface of the actual published room mesh, not the
// activity flag. This is render-mesh evidence, not a framebuffer reading.
export function lampEmitterInMesh(mesh,anchor){
 if(!mesh?.length||mesh.length%10!==0||!anchor||![anchor.x,anchor.y,anchor.z].every(Number.isFinite))return null;
 let emissive=0,physical=0;
 for(let i=0;i<mesh.length;i+=10){
  if(Math.abs(mesh[i]-anchor.x)>.26||Math.abs(mesh[i+1]-anchor.y)>.018||Math.abs(mesh[i+2]-anchor.z)>.26)continue;
  physical++;
  const material=mesh[i+9];
  if(material>=1.34&&material<=1.36)emissive++;
 }
 return emissive>=24?'lit':physical>=24?'dark':'missing';
}
export function observeWorkshopLamp({before,result,roomId,revision,sample}={}){
 if(result?.ok!==true||before?.id!=='repair_lamp'||before.venueId!=='atelier'||
   typeof roomId!=='string'||!/^[a-z0-9_-]{1,40}:venue:atelier$/.test(roomId)||
   !Number.isSafeInteger(revision)||revision<1)return null;
 const actionId=result.recheck===true&&before.completed?'recheck_lamp':
  before.available===true&&before.nextStep?.id==='test_lamp'&&result.step==='test_lamp'?'test_lamp':null;
 if(!actionId)return null;
 const venue='atelier',machineId='repair_lamp',effect='lampe_emissive',attemptId='lampe-'+revision;
 const evidence={venue,machineId,actionId};
 const observed=['lit','dark','missing'].includes(sample);
 const triage=triageGodMachine({venue,intent:'start',selected:machineId,
  candidates:[{venue,id:machineId,visible:true,inspected:true,authorized:true,
   availability:'available',bindings:[{intent:'start',id:actionId}]}],
  attempt:{...evidence,id:attemptId,revision,expectedEffect:effect},
  observation:{...evidence,attemptId,revision,effect,final:observed,changed:sample==='lit'}});
 return {...triage,target:triage.target+':'+roomId,level:observed?'mesh':'unconfirmed'};
}

// Track comparable displayed samples of the lamp's own witness panel. It is
// distinct from the model-material inspection and never reuses a saved frame.
export function createWorkshopLampPixels(){
 let baseline=null,pending=null;
 const valid=s=>s&&typeof s.roomId==='string'&&/^[a-z0-9_-]{1,40}:venue:atelier$/.test(s.roomId)&&
    typeof s.view==='string'&&s.view.length<=180&&['webgl','compatibility'].includes(s.mode)&&
    Number.isFinite(s.time)&&Array.isArray(s.values)&&s.values.length===3&&s.values.every(x=>Number.isFinite(x)&&x>=0&&x<=255);
 function observe(s,{repaired=false}={}){
  if(!valid(s))return null;
  if(!repaired){
   baseline={...s,values:[...s.values]};return null;
  }
  if(!pending||s.roomId!==pending.roomId||s.time<pending.after||s.time-pending.after>15){pending=null;return null;}
  const ref=pending.ref;
  if(s.view!==ref.view||s.mode!==ref.mode||Math.abs(s.time-pending.last)<.16)return null;
  pending.last=s.time;
  const gains=s.values.map((x,i)=>x-ref.values[i]);
  if(gains.filter(x=>x>=10).length>=2&&gains.every(x=>x>=-4)){
   const result={roomId:s.roomId,mode:s.mode,outcome:'visible'};
   pending=null;return result;
  }
  if(++pending.samples<3)return null;
  pending=null;return {roomId:s.roomId,mode:s.mode,outcome:'unchanged'};
 }
 function arm(roomId,time){
  const ref=baseline;baseline=null;
  pending=ref?.roomId===roomId&&time>=ref.time&&time-ref.time<=25?{roomId,ref,after:time,last:time-.17,samples:0}:null;
  return !!pending;
 }
 return {observe,arm,clear(){baseline=pending=null;},get pending(){return !!pending;}};
}
