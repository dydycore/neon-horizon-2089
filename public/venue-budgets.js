// Venue money is not a resident wallet. These are credits in the local simulation.
const MAX=1_000_000, HISTORY=18, AGE=3*1440;
const amounts={
 commerce:[24,15,14],cooperative:[20,13,12],public:[14,9,19],
 private:[9,7,9],automated:[12,7,16]
};
const profiles={
 cafe:[32,22,16],cantine:[36,22,19],hopital:[30,17,34],vetements:[38,23,12],
 epicerie:[44,16,17],gare:[17,18,28],cinema:[21,13,27],jardin:[20,9,22]
};
const permitted=['supplies','payroll','maintenance','retail','opening-review'];
const int=(n,lo=0,hi=MAX)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const time=n=>Number.isSafeInteger(n)&&n>=0;
const id=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(x);
const clone=o=>JSON.parse(JSON.stringify(o));
function blueprint(v){
 const [supplies,payroll0,maintenance]=Object.hasOwn(profiles,v.id)?profiles[v.id]:amounts[v.kind];
 const staff=v.staff||[];
 const shifts=staff.reduce((n,p)=>n+(p.blocks||[]).reduce((b,slot)=>b+Math.ceil(Math.min(720,Math.max(0,Number(slot.duration)||0))/45),0),0);
 const payroll=payroll0+12*shifts+Math.max(0,staff.length-1)*9,reserve=Math.max(8,Math.ceil((supplies+maintenance)/3));
 return {plan:{supplies,payroll,maintenance},reserve,opening:supplies+payroll+maintenance+reserve};
}
export function validateVenueBudgets(data,known=()=>true){
 if(!data||data.version!==1||!Array.isArray(data.rows)||data.rows.length>80||Object.keys(data).length!==2)return false;
 const seen=new Set();
 for(const r of data.rows){
  if(!r||!id(r.id)||seen.has(r.id)||!time(r.opened)||!int(r.balance)||!int(r.opening,1,25000)||
   !int(r.reserve,1,150)||!int(r.adjustment,0,60)||!r.plan||
   !['supplies','payroll','maintenance'].every(k=>int(r.plan[k],1,24000))||
   Object.keys(r.plan).length!==3||r.opening!==r.reserve+r.plan.supplies+r.plan.payroll+r.plan.maintenance||
   !Array.isArray(r.history)||r.history.length>HISTORY||!Object.hasOwn(r,'shortage'))return false;
  if(r.shortage!==null&&(!r.shortage||!time(r.shortage.minute)||r.shortage.minute<r.opened||
   !int(r.shortage.need,1,300)||!['supplies','payroll','maintenance'].includes(r.shortage.kind)))return false;
  let prev=-1;
  for(const e of r.history){
   if(!e||!time(e.minute)||e.minute<r.opened||e.minute<prev||!permitted.includes(e.kind)||
    !int(e.amount,-300,300)||!e.amount||((e.kind==='retail'||e.kind==='opening-review')!==(e.amount>0))||
    !(e.kind==='opening-review'?e.actor==='god':id(e.actor)&&(known(e.actor)||e.actor==='echo')))return false;
   prev=e.minute;
  }
  seen.add(r.id);
 }
 return true;
}
export function createVenueBudgets({venues=()=>[],saved,now=()=>0,administrator=null}={}){
 const admin=administrator==='echo'?'echo':null;
 const rows=new Map(validateVenueBudgets(saved)?saved.rows.map(r=>[r.id,clone(r)]):[]);
 function info(place){
  const v=venues().find(x=>x.id===place);
  return v&&id(v.operatorId)&&Object.hasOwn(amounts,v.kind)?v:null;
 }
 function row(v){
  if(!rows.has(v.id)){
   if(rows.size>=80)return null;
   const b=blueprint(v);
   rows.set(v.id,{id:v.id,...b,balance:b.opening,opened:Math.max(0,Math.floor(now())||0),adjustment:0,shortage:null,history:[]});
  }
  return rows.get(v.id);
 }
 const required=(r,shortage)=>shortage.need+(shortage.kind==='payroll'?0:r.reserve);
 function entry(r,minute,actor,kind,amount){
  r.history.push({minute,actor,kind,amount});if(r.history.length>HISTORY)r.history.shift();
  r.balance+=amount;
  const shortage=r.shortage;
  // A past refusal stops justifying a review once it can be covered or was
  // settled. A later failed payment must create its own new evidence.
  if(shortage&&(amount>0&&r.balance>=required(r,shortage)||kind===shortage.kind&&amount===-shortage.need))r.shortage=null;
 }
 const when=(r,m)=>time(m)&&m>=r.opened&&m>=(r.history.at(-1)?.minute??0);
 function get(place){
  const v=info(place),r=v&&row(v);
  return r?{...clone(r),name:v.name,manager:v.operatorId,managerName:v.operatorName||v.operatorId,administrator:admin}:null;
 }
 function list(){return venues().map(v=>get(v.id)).filter(Boolean);}
 function spend({place,manager,kind,amount,minute}={}){
  const v=info(place),r=v&&row(v);
  if(!r||v.operatorId!==manager||!['supplies','payroll','maintenance'].includes(kind)||
   !int(amount,1,300)||!when(r,minute))return false;
  const floor=kind==='payroll'?0:r.reserve;
  if(r.balance-amount<floor){r.shortage={kind,need:amount,minute};return false;}
  entry(r,minute,admin||manager,kind,-amount);return true;
 }
 function receive({place,clerk,amount,minute}={}){
  const v=info(place),r=v&&row(v);
  if(!r||(v.operatorId!==clerk&&!v.staff?.some(p=>p.npcId===clerk))||
   !int(amount,1,300)||!when(r,minute)||r.balance+amount>MAX)return false;
  entry(r,minute,clerk,'retail',amount);return true;
 }
 function receiveFromTerminal({place,amount,minute}={}){
  const v=info(place),r=v&&row(v);
  if(admin!=='echo'||!r||!['commerce','cooperative'].includes(v.kind)||
     !int(amount,1,300)||!when(r,minute)||r.balance+amount>MAX)return false;
  entry(r,minute,'echo','retail',amount);return true;
 }
 function transfer({from,to,manager,clerk,amount,minute,withdrawStock}={}){
  if(from===to)return false;
  const sender=info(from),recipient=info(to),r=recipient&&row(recipient);
  if(!sender||!r||(recipient.operatorId!==clerk&&!recipient.staff?.some(p=>p.npcId===clerk))||
   !int(amount,1,300)||!when(r,minute)||r.balance+amount>MAX)return false;
  const source=row(sender);
  if(!source||sender.operatorId!==manager||!when(source,minute))return false;
  if(source.balance-amount<source.reserve){source.shortage={kind:'supplies',need:amount,minute};return false;}
  // The trusted caller only removes physical stock; a stale lot never posts either entry.
  if(withdrawStock!==undefined&&(typeof withdrawStock!=='function'||withdrawStock()!==true))return false;
  entry(source,minute,admin||manager,'supplies',-amount);
  entry(r,minute,clerk,'retail',amount);return true;
 }
 function reviewOpening(place,minute){
  const v=info(place),r=v&&row(v);
  if(!r||!when(r,minute)||minute>=r.opened+AGE||r.adjustment||!r.shortage||minute<r.shortage.minute)
   return {ok:false};
  const reason=r.shortage.kind,amount=required(r,r.shortage)-r.balance;
  if(!int(amount,1,60))return {ok:false};
  entry(r,minute,'god','opening-review',amount);
  r.adjustment=amount;
  return {ok:true,amount,reason};
 }
 return {get,list,spend,receive,receiveFromTerminal,transfer,reviewOpening,snapshot:()=>({version:1,rows:[...rows.values()].map(clone)})};
}
