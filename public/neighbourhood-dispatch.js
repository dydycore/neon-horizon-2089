// Fictional neighborhood response, not real emergency services or a new police force.
export const PATROL_TEAM=Object.freeze(['ilan','kian','nils']);
const deskId='police',DAY=1440,WINDOW=18,MIN_REFERRAL=2,CASE_TTL=70;
const validMinute=n=>Number.isInteger(n)&&n>=0&&n<=1e8;
const roster=id=>PATROL_TEAM.includes(id);
const minuteOf=m=>Number.isFinite(m)?Math.floor(m):null;
export function validateNeighbourhoodDispatch(s,known=()=>true){
 if(s===undefined)return true;
 if(!s||!['case,version','case,relay,version'].includes(Object.keys(s).sort().join(','))||s.version!==1)return false;
 const q=s.relay;
 if(Object.hasOwn(s,'relay')&&(!q||Object.keys(q).sort().join(',')!=='opened,via'||typeof q.via!=='string'||!known(q.via)||!validMinute(q.opened)))return false;
 const r=s.case;if(r===null)return true;
 return !!r&&Object.keys(r).sort().join(',')==='agent,clerk,opened,state,updated'&&typeof r.clerk==='string'&&known(r.clerk)&&
  validMinute(r.opened)&&validMinute(r.updated)&&r.updated>=r.opened&&
  (r.state==='waiting'||r.state==='expired'?r.agent===null:['enroute','present','met'].includes(r.state)&&roster(r.agent)&&known(r.agent));
}
export function unverifiedPatrolClaim(line){
 if(typeof line!=='string')return false;
 const q=line.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ');
 return /\b(?:j ai (?:demande|appele|envoye|joint)|je (?:viens d appeler|viens d envoyer|t envoie|vais t envoyer))\b.{0,26}\b(?:agents?|patrouill\w*|police)\b/.test(q)||
  /\b(?:un agent|les agents|la patrouille|la police) (?:est en route|sont en route|arrive pour toi|vient pour toi)\b/.test(q);
}
// The agents retain their original profession and protect work/needs. Their
// nearby civic standby is a side duty, not a second full-time career.
const patrolFree=p=>p&&['social','leisure','errand'].includes(p.kind)&&!p.meetingId&&!p.playerRequest&&!p.communityDuty&&
 !p.serviceInterior&&(!p.directorTag||p.directorTag==='visit')&&!p.expansionSite;
export function urgentPatrolCall(id,m){
 if(!roster(id)||!validMinute(m))return false;
 const day=Math.floor(m/DAY),local=m%DAY,calls={ilan:[784,920],kian:[1002,1116],nils:[856,995]}[id];
 // At most one short priority call per agent/day, deterministic across reload.
 const start=calls[(day+(id==='ilan'?0:1))%2];
 return local>=start&&local<start+WINDOW;
}
export function createNeighbourhoodDispatch({saved,known=()=>true,readAgent,baseAt,deskOpen,atDesk,estimate,relayClerk,onRelay,onChange}={}){
 const restored=validateNeighbourhoodDispatch(saved,known)?saved:null;
 let current=restored?.case?{...restored.case}:null,relay=restored?.relay?{...restored.relay}:null;
 let enabled=false,lastRelayCheck=-Infinity;
 const view=()=>current?{...current}:null;
 const change=(state,at,agent=null)=>{
  if(!current||at<current.updated||current.state===state&&current.agent===agent)return false;
  const previous=view();
  current={...current,state,agent,updated:at};onChange?.(view(),previous);return true;
 };
 const workable=(n,p)=>n&&patrolFree(p)&&!n.sleeping&&n.energy>=25&&n.toilet<=80&&n.hunger<=87;
 function eligible(id,m){const n=readAgent?.(id);return workable(n,baseAt?.(id,m))&&!n.held&&!n.busy&&!urgentPatrolCall(id,m);}
 function refresh(m){
  if(!current||m<current.updated||['met','expired'].includes(current.state))return;
  if(m-current.opened>=CASE_TTL){change('expired',m);return;}
  if(!deskOpen?.(m)){change('waiting',m);return;}
  if(current.agent&&eligible(current.agent,m)){
   if(atDesk?.(current.agent)===true)change('present',m,current.agent);
   else if(current.state==='present')change('enroute',m,current.agent);
   return;
  }
  const agents=PATROL_TEAM.filter(id=>eligible(id,m)).sort((a,b)=>(estimate?.(a,m)??Infinity)-(estimate?.(b,m)??Infinity));
  if(!agents.length){change('waiting',m);return;}
  const id=agents[0];change(atDesk?.(id)===true?'present':'enroute',m,id);
 }
 function request({clerk,minute,confirmed=false}={}){
  const m=minuteOf(minute);
  if(!enabled||!confirmed||!known(clerk)||!validMinute(m)||!deskOpen?.(m))return null;
  if(current&&!['met','expired'].includes(current.state))return view();
  if(current&&(m<current.updated||current.state==='met'&&m-current.updated<MIN_REFERRAL))return view();
  current={clerk,opened:m,updated:m,state:'waiting',agent:null};onChange?.(view());
  refresh(m);return view();
 }
 const relayView=()=>relay?{...relay}:null;
 function forward(m){
  if(!relay||m<relay.opened)return;
  if(m-relay.opened>=DAY){const q=relay;relay=null;onRelay?.({...q,state:'expired'});return;}
  if(current&&!['met','expired'].includes(current.state)){
   const q=relay;relay=null;onRelay?.({...q,state:'forwarded',clerk:current.clerk});return;
  }
  if(!deskOpen?.(m))return;
  const id=relayClerk?.(m);
  if(typeof id!=='string'||!known(id))return;
  // The recipient is checked by the real public reception service, not
  // guessed from the schedule. A referral itself is not a dispatch.
  const q=relay;relay=null;
  const call=request({clerk:id,minute:m,confirmed:true});
  if(!call||call.state==='met'||call.state==='expired'){relay=q;return;}
  onRelay?.({...q,state:'forwarded',clerk:id});
 }
 function requestRelay({via,minute,confirmed=false,queueOnly=false}={}){
  const m=minuteOf(minute);
  if((!enabled&&!queueOnly)||!confirmed||typeof via!=='string'||!known(via)||!validMinute(m))return null;
  if(current&&!['met','expired'].includes(current.state))return {case:view(),relay:null};
  if(!relay){relay={via,opened:m};onRelay?.({...relay,state:'queued'});}
  if(enabled&&!queueOnly)forward(m);
  return {case:relay?null:view(),relay:relayView()};
 }
 function tick({minute,active}={}){
  enabled=active===true;
  const m=minuteOf(minute);
  if(enabled&&validMinute(m)){refresh(m);forward(m);}
 }
 function plan(n,b,minute){
  const m=minuteOf(minute);
  if(!enabled||!roster(n?.id)||!validMinute(m)||!workable(n,baseAt?.(n.id,m)))return null;
  const urgent=urgentPatrolCall(n.id,m);
  if(!urgent&&(current?.agent!==n.id||m-current.opened>=CASE_TTL||!['enroute','present'].includes(current.state)||!deskOpen?.(m)))return null;
  const destination=urgent?'place':deskId;
  return {kind:'social',place:destination,day:b.day,stage:urgent?'patrol-priority':'patrol-meeting',
   key:urgent?'patrol-priority:'+Math.floor(m/DAY):'patrol-meeting:'+current.opened+':'+current.clerk,
   serviceInterior:true,meetingId:urgent?'patrol-priority':'patrol-meeting',label:urgent?
   'Répond à un appel prioritaire au refuge':'Se rend au Poste de quartier pour parler avec Cindy'};
 }
 function meet(id,minute){
  const m=minuteOf(minute);
  if(!enabled||!validMinute(m)||current?.state!=='present'||m<current.updated)return false;
  // A contact can race the next clock tick; expired requests cannot get a receipt.
  if(m-current.opened>=CASE_TTL){change('expired',m);return false;}
  if(current.agent!==id||
   urgentPatrolCall(id,m)||!deskOpen?.(m)||atDesk?.(id)!==true)return false;
  return change('met',m,id);
 }
 return Object.freeze({request,requestRelay,tick,plan,meet,view,relayView,snapshot:()=>({version:1,case:view(),...(relay?{relay:relayView()}:{})})});
}
