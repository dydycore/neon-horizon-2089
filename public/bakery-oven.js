export const BAKERY_BATCH=3,BAKERY_TIME=12,BAKERY_FLOUR=2;
const count=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join()===keys;
export const BAKERY_FREIGHT_COST=4,BAKERY_FREIGHT_SIZE=2,GARDEN_FLOUR_COST=3;
const flourLot=id=>typeof id==='string'&&/^farine-jardin:(0|[1-9][0-9]{0,8}):0$/.test(id);
const clone=v=>({...v,batch:v.batch?{...v.batch}:null,...(v.freight?{freight:{...v.freight}}:{}),...(v.garden?{garden:{...v.garden}}:{})});
const validFreight=f=>exact(f,'carriedAt,orderedAt,receivedAt')&&count(f.orderedAt,1e8)&&
 (f.carriedAt===null||count(f.carriedAt,1e8)&&f.carriedAt>f.orderedAt)&&
 (f.receivedAt===null||f.carriedAt!==null&&count(f.receivedAt,1e8)&&f.receivedAt>f.carriedAt);
const validGarden=(g,f)=>exact(g,'carriedAt,lot,orderedAt,receivedAt')&&flourLot(g.lot)&&
 f.receivedAt!==null&&count(g.orderedAt,1e8)&&g.orderedAt>f.receivedAt&&Number(g.lot.split(':')[1])+12<=g.orderedAt&&
 (g.carriedAt===null||count(g.carriedAt,1e8)&&g.carriedAt>g.orderedAt)&&
 (g.receivedAt===null||g.carriedAt!==null&&count(g.receivedAt,1e8)&&g.receivedAt>g.carriedAt);
const limit=s=>BAKERY_FLOUR+(s.freight?.receivedAt!=null?BAKERY_FREIGHT_SIZE:0)+(s.garden?.receivedAt!=null?BAKERY_FREIGHT_SIZE:0);
// The pantry is finite and chronological: startup stock, paid depot
// delivery, then the particular batch of flour received from the Jardin.
function flourSources(s){
 const rows=[{id:'reserve-initiale',count:BAKERY_FLOUR,at:0}];
 if(s.freight?.receivedAt!=null)rows.push({id:'depot-gare',count:BAKERY_FREIGHT_SIZE,at:s.freight.receivedAt});
 if(s.garden?.receivedAt!=null)rows.push({id:s.garden.lot,count:BAKERY_FREIGHT_SIZE,at:s.garden.receivedAt});
 return rows;
}
function nextInput(s){
 let taken=s.baked;
 for(const row of flourSources(s)){
  if(taken<row.count)return row;
  taken-=row.count;
 }
 return null;
}
function validBakeBatch(s){
 const b=s.batch;
 if(b===null)return true;
 if(!(exact(b,'actor,at,left')||exact(b,'actor,at,left,source'))||
  b.actor!=='leon'||!count(b.at,1e8)||!count(b.left,BAKERY_TIME))return false;
 if(!Object.hasOwn(b,'source'))return true; // Legacy in-flight dough: no invented provenance.
 const input=nextInput(s);
 return !!input&&b.source===input.id&&b.at>=input.at;
}
export function validateBakeryOven(s){
 return !!((exact(s,'baked,batch,flour,version')&&s.version===1||
  exact(s,'baked,batch,flour,freight,version')&&s.version===2&&validFreight(s.freight)||
  exact(s,'baked,batch,flour,freight,garden,version')&&s.version===3&&validFreight(s.freight)&&validGarden(s.garden,s.freight))&&
  count(s.baked,limit(s))&&count(s.flour,limit(s))&&
  s.flour+s.baked+Number(s.batch!==null)===limit(s)&&validBakeBatch(s));
}
export function validateGardenFlourLink(oven,inventions){
 if(!oven?.garden)return true;
 const g=oven.garden;
 const project=Array.isArray(inventions?.projects)&&inventions.projects.find(p=>
  p?.recipe==='farine-jardin'&&'farine-jardin:'+p.minute+':0'===g.lot);
 return !!(project&&count(project.finishedAt,1e8)&&project.finishedAt<=g.orderedAt&&
  (inventions.uses?.['farine-jardin']??0)===(g.carriedAt===null?0:BAKERY_FREIGHT_SIZE));
}
export function canResumeBakeryOven(s,old){
 if(!validateBakeryOven(s)||old&&!validateBakeryOven(old))return false;
 if(!old)return true;
 if(old.freight&&(!s.freight||Object.entries(old.freight).some(([k,v])=>v!==null&&v!==s.freight[k])))return false;
 if(old.garden&&(!s.garden||Object.entries(old.garden).some(([k,v])=>v!==null&&v!==s.garden[k])))return false;
 if(s.flour>old.flour+limit(s)-limit(old)||s.baked<old.baked)return false;
 return !old.batch||s.baked>old.baked||s.batch?.at===old.batch.at&&s.batch.left<=old.batch.left&&
  s.batch.source===old.batch.source;
}
export function createBakeryOven({saved,onEvent}={}){
 const s=validateBakeryOven(saved)?clone(saved):{version:1,flour:BAKERY_FLOUR,baked:0,batch:null};
 let last=null,busy=false,lastFreight=null,lastGarden=null;
 function advanceFreight({minute,active=true,canOrder=false,pay,courier,atDepot=false,atBakery=false,receiver}={}){
  if(busy)return false;
  if(!active||!Number.isFinite(minute)||minute<0||minute>1e8){lastFreight=null;return false;}
  const m=Math.floor(minute);
  if(lastFreight===m)return false;
  const played=lastFreight!==null&&m===lastFreight+1;lastFreight=m;
  if(!played)return false;
  busy=true;
  try{
   const f=s.freight;
   if(!f){
    if(s.flour!==0||!canOrder||pay?.(BAKERY_FREIGHT_COST,m)!==true)return false;
    s.version=2;s.freight={orderedAt:m,carriedAt:null,receivedAt:null};
    onEvent?.({kind:'ordered',actor:'leon',minute:m,place:'boulangerie'});return true;
   }
   if(f.receivedAt!==null||courier!=='miko')return false;
   if(f.carriedAt===null){
    if(!atDepot||m<=f.orderedAt)return false;
    f.carriedAt=m;onEvent?.({kind:'collected',actor:courier,minute:m,place:'gare'});return true;
   }
   if(!atBakery||receiver!=='leon'||m<=f.carriedAt)return false;
   f.receivedAt=m;s.flour+=BAKERY_FREIGHT_SIZE;
   onEvent?.({kind:'received',actor:receiver,minute:m,place:'boulangerie'});return true;
  }finally{busy=false;}
 }
 // This is a second, identifiable supply path; the first depot receipt
 // stays intact. An order alone changes neither accounts nor shelves.
 function advanceGarden({minute,active=true,canOrder=false,availableLot,courier,atGarden=false,atBakery=false,receiver,load}={}){
  if(busy)return false;
  if(!active||!Number.isFinite(minute)||minute<0||minute>1e8){lastGarden=null;return false;}
  const m=Math.floor(minute);
  if(lastGarden===m)return false;
  const played=lastGarden!==null&&m===lastGarden+1;lastGarden=m;
  if(!played||s.freight?.receivedAt==null)return false;
  busy=true;
  try{
   const g=s.garden;
   if(!g){
    if(s.flour>1||!canOrder||!flourLot(availableLot)||Number(availableLot.split(':')[1])+12>m||m<=s.freight.receivedAt)return false;
    s.version=3;s.garden={lot:availableLot,orderedAt:m,carriedAt:null,receivedAt:null};
    onEvent?.({kind:'garden-ordered',actor:'leon',minute:m,place:'boulangerie',lot:availableLot});return true;
   }
   if(g.receivedAt!==null||courier!=='nami')return false;
   if(g.carriedAt===null){
    if(!atGarden||m<=g.orderedAt||load?.(g.lot,BAKERY_FREIGHT_SIZE,GARDEN_FLOUR_COST,m)!==true)return false;
    g.carriedAt=m;
    onEvent?.({kind:'garden-collected',actor:courier,minute:m,place:'jardin',lot:g.lot});return true;
   }
   if(!atBakery||receiver!=='leon'||m<=g.carriedAt)return false;
   g.receivedAt=m;s.flour+=BAKERY_FREIGHT_SIZE;
   onEvent?.({kind:'garden-received',actor:receiver,minute:m,place:'boulangerie',lot:g.lot});return true;
  }finally{busy=false;}
 }
 const view=()=>clone(s);
 const wants=(shelf,hasWater)=>s.batch!==null||s.flour>0&&count(shelf,9)&&hasWater===true;
 function advance({minute,actor,at,shelf,drawWater,shelve,active=true}={}){
  if(busy)return false;
  if(!active||!Number.isFinite(minute)||minute<0||minute>1e8){last=null;return false;}
  const m=Math.floor(minute);if(last===m)return false;
  const played=last!==null&&m===last+1;last=m;
  if(!played||actor!=='leon'||at!==true)return false;
  busy=true;
  try{
   if(!s.batch){
    const input=nextInput(s);
    if(!wants(shelf?.(),true)||typeof drawWater!=='function'||!input||m<input.at)return false;
    let committed=false;
    if(drawWater(()=>{
     if(committed||!s.flour)return false;
     committed=true;
     return true;
    })!==true||!committed)return false;
   s.flour--;s.batch={actor,at:m,left:BAKERY_TIME,source:input.id};
   onEvent?.({kind:'start',actor,minute:m,startedAt:m,source:input.id});return true;
   }
   if(s.batch.left>0)s.batch.left--;
   if(s.batch.left!==0||shelve?.(BAKERY_BATCH)!==true)return false;
   const {at:startedAt,source}=s.batch;s.batch=null;s.baked++;
   onEvent?.({kind:'baked',actor,minute:m,startedAt,count:BAKERY_BATCH,...(source?{source}:{})});return true;
  }finally{busy=false;}
 }
 return {view,wants,advance,advanceFreight,advanceGarden,snapshot:view};
}
