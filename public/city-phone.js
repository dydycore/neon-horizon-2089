// Local simulation only: numbers are fictional labels and do not route calls.
export const PLAYER_PHONE_NUMBER='AU-CITY-PLAYER';
const MAX=1e8, CONTACTS=160, HISTORY=160, ORDERS=80;
const id=s=>typeof s==='string'&&/^[a-z][a-z0-9_-]{0,47}$/i.test(s)&&!['player','city-player'].includes(s.toLowerCase());
const order=s=>typeof s==='string'&&/^[a-z0-9_:-]{1,80}$/i.test(s);
const minute=m=>Number.isInteger(m)&&m>=0&&m<=MAX;
export const residentNumberLabel=n=>id(n)?'AU-'+n.toUpperCase():null;
const number=residentNumberLabel;
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===k;
const status=new Set(['answered','missed','busy','asleep','declined','delivered']);
const list=(value,n)=>Array.isArray(value)&&value.length<=n;
const actor=s=>s==='player'||id(s);
export const RESIDENT_PHONE_LINE='Oui, j’ai mon téléphone. Tout le monde en a un ici; on choisit à qui on donne son numéro.';
const phoneWords=text=>String(text||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function personalDeviceQuestion(text){
 const q=phoneWords(text),device=/\b(?:t[e]l[e](?:ph|hp|p)[a-z]*|telephone|cell(?:ulaire)?|portable|terminal|disp[oi]s[ie]tif)\b/;
 return device.test(q)&&! /\b(?:numero|echang\w*|appel\w*|appl\w*|message|textos?|envoi\w*|envoy\w*)\b/.test(q)&&
  /\b(?:t as|tu as|tu a|tu n as|t en as|en as tu|as tu|avez vous|vous avez|possede\w*|te faudrait|te faudrais|besoin d|ton|tout? l[ea] monde|chacun|personnel)\b/.test(q);
}
export function deniesPersonalDevice(text){
 const q=phoneWords(text);
 return /\b(?:je (?:n ai|ai) (?:pas|aucun)|j en ai pas|je n en ai pas|je n ai rien|je n en possede pas|je (?:ne )?possede (?:pas|aucun))\b.{0,37}\b(?:telephone|cellulaire|portable|terminal|dispositif|personnel)\b/.test(q)||
  /\b(?:pas tout le monde|pas universel|pas automatique|pas obligatoire|certains n en ont pas|ce n est pas (?:automatique|universel))\b/.test(q)&&
  /\b(?:telephone|cellulaire|portable|terminal|dispositif|personnel)\b/.test(q);
}
// A named request or an expressed need may prompt a resident's initiative.
export function contactHelpIntent(text,cast=[],history=[]){
 const q=phoneWords(text);
 if(/\b(?:ne|n|pas besoin de|sans) (?:veux pas|voudrais pas|ap|contact|appel|joind)|\b(?:ne|n) .{0,45} pas\b/.test(q))return null;
 const mail=/\b(?:ecris|envo[yi]\w*|texte|textes|texter|transme\w*|laisse\w*)\b.{0,36}\b(?:message|texto|courriel|email|mail|lui|le|la)\b.*$/.exec(q);
 const invite=/\b(?:demande\w*|invit\w*|dis|dirais)\b.{0,95}\b(?:nous rejoindre|me rejoindre|venir nous voir|venir me voir|venir ici|venir nous rejoindre)\b/.test(q);
 const spoken=/\b(?:ap{1,3}e?l{1,3}(?:e(?:r|s|z)?|ons)?|joindre|contacte[rs]?|telephon(?:e[r]?|ez))\b (.+)$/.exec(q);
 const need=/\b(?:je dois|il faut que je|j ai besoin de|j aimerais) (?:parler (?:a|avec)|joindre|contacter) (.+)$/.exec(q);
 const lead=/^(?:s il te plait |stp )?(?:peu[xvt]? |pourrai[st]? |tu |vous |est ce que |voudrai[st]? |veux |ap|contact|join|telephon|envo|ecris|texte|laisse|transm|demande|invite|dis)/;
 if((mail||invite)&&(!lead.test(q)||/\b(?:as tu|tu as|t as|j ai|je vais) (?:deja )?(?:envoy|ecri|text|appel|transm)/.test(q)))return null;
 const part=(mail||invite)?q:(spoken||need)?.[1];
 if(!part)return null;
 // Do not turn “I am calling” or a status question into a new operation.
 if(!mail&&!invite&&spoken&&!need&&(/\b(?:j appelle|je vais|j ai|je veux appeler|as tu|tu as|avez vous|vous avez)\b/.test(q)||!lead.test(q)))return null;
 const normalized=' '+part+' ';
 const named=value=>cast.filter(n=>id(n?.id)&&phoneWords(n.name)&&value.includes(' '+phoneWords(n.name)+' '));
 let hits=named(normalized);
 if(!hits.length&&(mail||invite)&&q.split(' ').includes('lui')){
  for(const row of history.slice(-6).reverse()){
   const context=named(' '+phoneWords(row?.content)+' ');
   if(context.length){hits=context;break;}
  }
 }
 const necessary=/\b(?:aider|aide|besoin|urgent|importan[a-z]*|je dois|il faut)\b/.test(q);
 if(hits.length>1)return {kind:'ambiguous'};
 if(hits.length===1)return {kind:'resident',target:hits[0].id,necessary,initiative:!!need&&!spoken,...(invite?{channel:'invite'}:mail?{channel:'text'}:{})};
 if((spoken||mail||invite)&&/\b(?:quelqu un|du monde|une personne)\b/.test(part))return {kind:'unknown'};
 return null;
}
export function willingToRelay({friendship=0,professional=0,love=0,rivalry=0,trust=0,sociability=50,necessary=false,initiative=false}={}){
 if(Math.max(friendship,professional,love)<25||rivalry>=58)return false;
 return trust+Math.max(friendship,professional,love)*.45+sociability*.16+(necessary?16:0)-rivalry*.55>=(initiative?58:48);
}
const clamp=n=>Math.max(0,Math.min(100,Math.round(n)));
export function residentPhoneTemperament(n,{emotion}={}){
 const voice=phoneWords(n?.personality),profile=Number(n?.profile?.index)||0;
 const social=Number.isFinite(n?.social)?clamp(100-n.social):50;
 const reserved=/reserv|timide|introvert|discret|pruden/.test(voice),open=/chaleur|ouvert|sociabl|enthou|extravert|enjou/.test(voice);
 const hurried=n?.walking===true||n?.plan?.kind==='work'||n?.energy<28;
 const low=emotion==='tristesse',tense=emotion==='colère';
 const tone=hurried?'hurried':tense?'tense':low?'low':reserved?'reserved':open?'warm':'plain';
 return {tone,sociability:clamp(social+(reserved?-18:open?16:0)+(low?-8:tense?-12:0)),minTrust:(reserved?48:open?29:36)+profile%7+(tense?8:low?5:0),minEncounters:reserved?2:1};
}
export function validateCityPhone(s,known=()=>true){
 const npc=n=>id(n)&&known(n), who=n=>actor(n)&&(n==='player'||npc(n));
 const event=e=>{
  if(!e||!['ready','delay','social','bridge','bridge_text','bridge_invite'].includes(e.kind)||!who(e.from)||!who(e.to)||e.from===e.to||
   !minute(e.minute)||!Number.isSafeInteger(e.id)||e.id<1||e.id>=s.nextId||!status.has(e.status))return false;
  const message=['bridge_text','bridge_invite'].includes(e.kind);
  if(message!==(e.status==='delivered'))return false;
  return ['ready','delay'].includes(e.kind)?keys(e,'from,id,kind,minute,orderId,status,to')&&e.to==='player'&&order(e.orderId):
   keys(e,'from,id,kind,minute,status,to')&&(!['bridge','bridge_text','bridge_invite'].includes(e.kind)||npc(e.from)&&npc(e.to));
 };
 return keys(s,'contacts,history,lastSocial,nextId,pending,version')&&s.version===1&&minute(s.lastSocial)&&
  Number.isSafeInteger(s.nextId)&&s.nextId>=1&&s.nextId<Number.MAX_SAFE_INTEGER-1024&&
  list(s.contacts,CONTACTS)&&s.contacts.every(c=>keys(c,'exchangedAt,npcId,number')&&npc(c.npcId)&&
   c.number===number(c.npcId)&&minute(c.exchangedAt))&&new Set(s.contacts.map(c=>c.number)).size===s.contacts.length&&
  list(s.pending,ORDERS)&&s.pending.every(p=>keys(p,'kind,minute,npcId,orderId')&&['ready','delay'].includes(p.kind)&&npc(p.npcId)&&order(p.orderId)&&minute(p.minute)&&
   s.contacts.some(c=>c.npcId===p.npcId))&&new Set(s.pending.map(p=>p.kind+':'+p.orderId)).size===s.pending.length&&
  list(s.history,HISTORY)&&s.history.every(event)&&s.history.every((e,i,a)=>i===0||a[i-1].id<e.id);
}
export function createCityPhone(saved,{onRing,onEvent,known}={}){
 const restored=validateCityPhone(saved,known)?saved:null;
 const contacts=new Map((restored?.contacts||[]).map(c=>[c.npcId,{...c}]));
 const pending=(restored?.pending||[]).map(p=>({...p})),history=(restored?.history||[]).map(e=>({...e}));
 let nextId=restored?.nextId??1,lastSocial=restored?.lastSocial??0,ring=null,lastMinute=null;
 const validNpc=n=>id(n)&&(!known||known(n));
 const canRun=(m,open,paused)=>minute(m)&&open===true&&!paused;
 const availabilityOf=(n,f)=>{const a=f?.(n);return a==='busy'||a==='asleep'?a:'available';};
 function finish(c,m,s){
  const e={...c,id:nextId++,minute:m,status:s};
  history.push(e);if(history.length>HISTORY)history.shift();
  onEvent?.({...e});return {...e};
 }
 function settle(m,s){
  if(!ring)return null;
  const {expires,...call}=ring;ring=null;
  const i=pending.findIndex(p=>p.orderId===call.orderId&&p.kind===call.kind);
  if(i>=0)pending.splice(i,1);
  return finish(call,m,s);
 }
 const deviceFor=npcId=>npcId==='player'||validNpc(npcId)?{ownerId:npcId,kind:'personal_communicator'}:null;
 return {
  // Standard equipment belongs to every registered person, independently
  // of their consent-based address book or the age of their save.
  deviceFor,
  contactNeighbourhoodPost({npcId,minute:m,present,paused,submit}={}){
   if(!validNpc(npcId)||!deviceFor(npcId)||!minute(m)||present!==true||typeof submit!=='function')return null;
   return submit({via:npcId,minute:m,confirmed:true,queueOnly:paused===true});
  },
  exchange({npcId,trust,met,present,minute:m,minimumTrust=25}={}){
   if(!validNpc(npcId)||!minute(m)||present!==true)return {ok:false,reason:'absent'};
   if(contacts.has(npcId))return {ok:true,contact:{...contacts.get(npcId)}};
   if(met!==true||!Number.isFinite(trust)||trust<Math.max(25,Math.min(80,Number.isFinite(minimumTrust)?minimumTrust:25))||trust>100)return {ok:false,reason:'trust'};
   if(contacts.size>=CONTACTS||[...contacts.values()].some(c=>c.number===number(npcId)))return {ok:false,reason:'full'};
   const c={npcId,number:number(npcId),exchangedAt:m}; contacts.set(npcId,c);
   return {ok:true,contact:{...c}};
  },
  callForPlayer({via,npcId,minute:m,open,paused,present,willing,availability}={}){
   if(!canRun(m,open,paused))return {ok:false,reason:'closed'};
   if(!validNpc(via)||!validNpc(npcId)||via===npcId||present!==true)return {ok:false,reason:'absent'};
   if(willing!==true||typeof availability!=='function')return {ok:false,reason:'unwilling'};
   const recent=history.findLast(e=>e.kind==='bridge'&&e.from===via&&e.to===npcId&&m-e.minute>=0&&m-e.minute<3);
   if(recent)return {ok:recent.status==='answered',reason:recent.status,call:{...recent},reused:true};
   const a=availability(npcId),s=a==='available'?'answered':a==='busy'?'busy':'asleep';
   return {ok:s==='answered',reason:s,call:finish({from:via,to:npcId,kind:'bridge'},m,s)};
  },
  relayText({via,npcId,minute:m,open,paused,present,willing,invite=false}={}){
   if(!canRun(m,open,paused))return {ok:false,reason:'closed'};
   if(!validNpc(via)||!validNpc(npcId)||via===npcId||present!==true)return {ok:false,reason:'absent'};
   if(willing!==true)return {ok:false,reason:'unwilling'};
   const kind=invite===true?'bridge_invite':'bridge_text';
   const old=history.findLast(e=>e.kind===kind&&e.from===via&&e.to===npcId&&m-e.minute>=0&&m-e.minute<8);
   if(old)return {ok:true,message:{...old},reused:true};
   return {ok:true,message:finish({from:via,to:npcId,kind},m,'delivered')};
  },
  contacts:()=>[...contacts.values()].map(c=>({...c})),
  queueReady({npcId,orderId,minute:m,kind='ready'}={}){
   if(!contacts.has(npcId)||!order(orderId)||!minute(m)||pending.length>=ORDERS||!['ready','delay'].includes(kind)||
    pending.some(p=>p.orderId===orderId&&p.kind===kind)||history.some(e=>e.orderId===orderId&&e.kind===kind))return false;
   if(kind==='ready'){
    const i=pending.findIndex(p=>p.orderId===orderId&&p.kind==='delay');if(i>=0)pending.splice(i,1);
    if(ring?.orderId===orderId&&ring.kind==='delay')ring=null;
   }
   pending.push({npcId,orderId,minute:m,kind});return true;
  },
  advance({minute:m,open,paused,availability,residents=[],relation}={}){
   if(!canRun(m,open,paused))return;
   if(ring&&m>=ring.expires)settle(m,'missed');
   if(lastMinute===m)return;
   lastMinute=m;
   if(!ring){
    const p=pending.find(p=>m>=p.minute&&availabilityOf(p.npcId,availability)==='available');
    if(p){
     ring={from:p.npcId,to:'player',kind:p.kind,orderId:p.orderId,minute:m,expires:m+5};
     onRing?.({...ring});
    }
   }
   if(!ring&&m-lastSocial>=27&&typeof relation==='function'&&Array.isArray(residents)){
    const cast=[...new Set(residents.slice(0,CONTACTS).filter(validNpc))];
    for(let i=0;i<cast.length;i++){
     const from=cast[(i+m)%cast.length];
     if(availabilityOf(from,availability)!=='available')continue;
     const to=cast.find(n=>n!==from&&relation(from,n)>=40&&availabilityOf(n,availability)==='available'&&
      !history.slice(-8).some(e=>[e.from,e.to].includes(n)&&[e.from,e.to].includes(from)));
     if(to){lastSocial=m;finish({from,to,kind:'social'},m,'answered');break;}
    }
   }
  },
  incoming:()=>ring?{...ring}:null,
  cancelOrder(orderId){
   for(let i=pending.length-1;i>=0;i--)if(pending[i].orderId===orderId)pending.splice(i,1);
   if(ring?.orderId===orderId)ring=null;
  },
  call({npcId,minute:m,open,paused,availability}={}){
   if(!canRun(m,open,paused))return {ok:false,reason:'closed'};
   if(!contacts.has(npcId))return {ok:false,reason:'not-contact'};
   if(ring)return {ok:false,reason:'incoming'};
   if(history.some(e=>e.kind==='social'&&e.from==='player'&&e.to===npcId&&m-e.minute>=0&&m-e.minute<1))
    return {ok:false,reason:'recent'};
   const a=availabilityOf(npcId,availability),call=finish({from:'player',to:npcId,kind:'social'},m,a==='available'?'answered':a);
   return a==='available'?{ok:true,call}:{ok:false,reason:a,call};
  },
  answer({minute:m,open,paused}={}){
   if(!canRun(m,open,paused)||!ring||m<ring.minute)return {ok:false};
   if(m>=ring.expires){settle(m,'missed');return {ok:false};}
   return {ok:true,call:settle(m,'answered')};
  },
  decline({minute:m,open,paused}={}){
   if(!canRun(m,open,paused)||!ring||m<ring.minute)return false;
   settle(m,m>=ring.expires?'missed':'declined');return true;
  },
  history:()=>history.map(c=>({...c})),
  snapshot:()=>({version:1,contacts:[...contacts.values()].map(c=>({...c})),history:history.map(e=>({...e})),
   pending:pending.map(p=>({...p})),lastSocial,nextId})
 };
}
