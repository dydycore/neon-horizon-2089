// Read-only projection of actual simulation balances and its retained journal.
export const ECONOMY_CATEGORIES=Object.freeze({
 all:'Tout',wages:'Salaires',purchases:'Achats et ventes',property:'Propriétés',
 production:'Stocks et commandes',support:'Services sans paiement',negotiation:'Négociations'
});
export const ECONOMY_JOURNAL_LIMIT=180;
const TREASURY=Object.freeze({id:'city-treasury',name:'Caisse de la ville',kind:'treasury'});
const REGIONAL=Object.freeze({id:'val-des-serres',name:'Val-des-Serres',kind:'regional'});
const PLAYER=Object.freeze({id:'player',name:'Cindy',kind:'player'});
const rules=Object.freeze({
 wage:'wages',meal:'purchases',pantry:'purchases',materials:'purchases',houseware:'purchases',
 bar_drink:'purchases',craft_part:'purchases',craft_sale:'purchases',resident_gift:'support',
 property:'property',property_sale:'property',resident_rent:'property',permit:'property',build:'property',
 tailor_supplies:'production',tailor_sale:'purchases',prototype:'production',shop_order:'production',regional_order:'production',regional_dispatch:'production',regional_sale:'production',producer_purchase:'production',own_harvest:'production',shop_supply:'production',delivery:'production',home_meal:'support',refuge:'support',bargain:'negotiation'
});
const zeroActions=new Set(['resident_gift','build','own_harvest','shop_supply','delivery','home_meal','refuge','bargain']);
const checkoutActions=new Set(['meal','pantry','materials','houseware','bar_drink','craft_part','tailor_supplies']);
const numeric=(v,cap=1e8)=>Number.isSafeInteger(v)&&v>=0&&v<=cap?v:null;
const idOk=v=>typeof v==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(v)&&!['constructor','prototype','__proto__'].includes(v);
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const str=(v,max)=>typeof v==='string'?v.slice(0,max).trim():'';
const collapse=v=>typeof v==='string'?v.normalize('NFC').trim():'';
const day=m=>Math.floor(m/1440);
function stockView(raw){
 if(!plain(raw))return null;
 return Object.fromEntries(Object.entries(raw).filter(([k,v])=>idOk(k)&&numeric(v)!==null).slice(0,80));
}
function projectAccount(r,id,name){
 if(!plain(r)||r.id!==id)return {id,name,credits:null,wagesEarned:null,spent:null,salesRevenue:null,payrollPaid:null};
 return {id,name,credits:numeric(r.credits),wagesEarned:numeric(r.paid),spent:numeric(r.spent),salesRevenue:numeric(r.shopSales),payrollPaid:numeric(r.shopPayroll)};
}
function normalizeRecord(row,actors,minute){
 const action=row?.action,npc=row?.npc,m=numeric(row?.minute),cost=numeric(row?.cost,1000);
 if(!Object.hasOwn(rules,action)||!actors.has(npc)||m===null||m>minute||cost===null||(cost===0)!==zeroActions.has(action))return null;
 return {row,actor:actors.get(npc),action,minute:m,amount:cost,category:rules[action],label:str(row.label,80)||ECONOMY_CATEGORIES[rules[action]],note:str(row.note,175)};
}
function partyNamed(name,byName,excluded){
 const exact=byName.get(collapse(name));
 return exact?.length===1&&exact[0].id!==excluded?exact[0]:null;
}
function propertyEnd(record,byName){
 const match=record.note.match(/^(?:Achète la maison terminée au |Vend sa résidence secondaire au )(.+) à (.+?)\. Conserve son appartement(?: comme résidence principale| principal)\.$/);
 if(!match)return {other:null,site:null};
 return {other:partyNamed(match[2],byName,record.actor.id),site:match[1]};
}
const purchaseKey=(m,buyer,seller,site,amount)=>JSON.stringify([m,buyer,seller,site,amount]);
function rowsForEconomy(journal,actors,byName,minute){
 const core=(Array.isArray(journal)?journal.slice(0,ECONOMY_JOURNAL_LIMIT):[]).map(r=>normalizeRecord(r,actors,minute)).filter(Boolean);
 const sales=new Map();
 for(const rec of core){
  if(rec.action!=='property')continue;
  const {other,site}=propertyEnd(rec,byName);
  if(other&&site){const key=purchaseKey(rec.minute,rec.actor.id,other.id,site,rec.amount);sales.set(key,(sales.get(key)||0)+1);}
 }
 const result=[];
 for(const rec of core){
  const {row,actor,action,minute,amount,category,label,note}=rec;
  const receipt=plain(row.receipt)?row.receipt:null,venue=idOk(receipt?.place)?receipt.place:null,
   clerk=actors.get(receipt?.clerkId)||null;
  let from=null,to=null;
  if(amount===0){
   // A rejected bid can name a clerk, but is not a credit to their account.
   from=actor;
   if(action==='resident_gift')to=PLAYER;
  }else if(action==='wage'){
   to=actor;
   const wageNote=note.replace(/^Rattrapage de salaire · /,'');
   const employer=wageNote.match(/^Quart réglé par (.+?) · /);
   if(employer)from=partyNamed(employer[1],byName,actor.id);
   else if(wageNote.startsWith('Le fonds de garantie paie le quart : ')||wageNote.startsWith('Bloc de travail accompli : ')||wageNote.startsWith('Fonds de garantie : '))from=TREASURY;
  }else if(action==='property'||action==='property_sale'){
   const {other,site}=propertyEnd(rec,byName);
   if(action==='property'){from=actor;to=other;}
   else{
    from=other;to=actor;
    if(other&&site){
     const key=purchaseKey(minute,other.id,actor.id,site,amount),pending=sales.get(key)||0;
     // The same property payment is journalled twice, once in each account.
     if(pending>0){sales.set(key,pending-1);continue;}
    }
   }
  }else if(action==='craft_sale'||action==='tailor_sale'||action==='bar_drink'&&note==='Sert un ferment alcoolisé à Cindy au comptoir.'&&!receipt){
   from=PLAYER;to=actor;
  }else if(action==='regional_order'){
   from=actor;to=REGIONAL;
  }else if(action==='regional_sale'){
   from=REGIONAL;to=actor;
  }else if(action==='regional_dispatch'){
   from=actor;to=REGIONAL;
  }else if(action==='producer_purchase'){
   if(note.startsWith('La caisse de l’Épicerie paie le Jardin pour la récolte de ')){
    from={id:'epicerie',name:'Épicerie',kind:'venue'};to={id:'jardin',name:'Jardin',kind:'venue'};
   }else{from=actor;to=partyNamed(note.match(/^Achète la récolte du Jardin à (.+)\.$/)?.[1],byName,actor.id);}
  }else if(action==='resident_rent'||action==='permit'||action==='shop_order'||action==='prototype'){
   from=actor;to=TREASURY;
  }else if(checkoutActions.has(action)){
   from=actor;
   if(receipt&&numeric(receipt.units,8)>0){
    // A clerk or owner named on the ticket is not personally credited
    // when the validated checkout paid the venue's separate account.
    to=venue&&note.endsWith('Paiement à la caisse du lieu.')?{id:venue,name:'Caisse du lieu',kind:'venue'}:
     receipt.ownerId===null?TREASURY:actors.get(receipt.ownerId)||null;
    if(to?.id===actor.id)to=null;
   }
  }
  result.push({minute,category,action,label,note,amount,from,to,clerk,venue});
 }
 return result.sort((a,b)=>b.minute-a.minute);
}
/** Accounts are live values. The journal is bounded: observed movement
 * volume is not a reconstruction of net balance. Periods use game time. */
export function createEconomyView({director,residents=[],minute,filter={},limit=60}={}){
 const actors=new Map(),byName=new Map();
 for(const r of (Array.isArray(residents)?residents.slice(0,64):[])){
  if(!idOk(r?.id)||actors.has(r.id)||[PLAYER.id,TREASURY.id].includes(r.id))continue;
  const party=Object.freeze({id:r.id,name:str(r.name,80)||r.id,kind:'resident'});
  actors.set(party.id,party);const key=collapse(party.name),same=byName.get(key)||[];same.push(party);byName.set(key,same);
 }
 const accounts=[...actors.values()].map(a=>projectAccount(director?.report?.(a.id),a.id,a.name))
  .sort((a,b)=>a.name.localeCompare(b.name,'fr')||a.id.localeCompare(b.id));
 const walletCount=accounts.filter(a=>a.credits!==null).length;
 const walletTotal=accounts.length>0&&walletCount===accounts.length?accounts.reduce((sum,a)=>sum+a.credits,0):null;
 const raw=director?.overview?.(),treasury=numeric(raw?.treasury);
 const balances={treasury,wallets:walletCount,walletTotal,combined:walletTotal!==null&&treasury!==null?walletTotal+treasury:null};
 const stocks={food:numeric(raw?.food),materials:numeric(raw?.materials),wares:stockView(raw?.wares),parts:stockView(raw?.parts)};
 const journal=director?.journal?.();
 const clockKnown=numeric(Number.isFinite(minute)?Math.floor(minute):null);
 const filteredPeriod=['today','yesterday'].includes(filter?.period)?filter.period:'all';
 const actualCategory=Object.hasOwn(ECONOMY_CATEGORIES,filter?.category)?filter.category:'all';
 const who=idOk(filter?.residentId)?filter.residentId:'';
 const all=rowsForEconomy(journal,actors,byName,clockKnown??1e8);
 const rows=all.filter(r=>(actualCategory==='all'||r.category===actualCategory)&&
  (!who||r.from?.id===who||r.to?.id===who||r.clerk?.id===who)&&
  (filteredPeriod==='all'||clockKnown!==null&&day(r.minute)===day(clockKnown)-(filteredPeriod==='yesterday'?1:0)));
 const ledger=rows.slice(0,Math.max(1,Math.min(ECONOMY_JOURNAL_LIMIT,numeric(limit)??60)));
 const knownVolume=rows.reduce((s,r)=>s+(r.from&&r.to?r.amount:0),0),volume=rows.reduce((s,r)=>s+r.amount,0);
 const stats={matches:rows.length,shown:ledger.length,volume:Array.isArray(journal)?volume:null,
  knownVolume:Array.isArray(journal)?knownVolume:null,unknownVolume:Array.isArray(journal)?volume-knownVolume:null,
  firstMinute:rows.at(-1)?.minute??null,lastMinute:rows[0]?.minute??null,available:Array.isArray(journal)};
 return {balances,stocks,accounts,ledger,stats};
}
