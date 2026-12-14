import {npcOverseerReference,npcUnknownReference} from '../lore.mjs';
// Fictional, local SMS. It does not dial, contact a network, or call a model.
import {containsObviousSecret} from './conversation-memory.js';

const MAX_MINUTE=100000000, MAX_ID=2147483647, MAX_TEXT=280, MAX_MESSAGES=240, MAX_QUEUE=96, MAX_KEYS=400;
const kinds=new Set(['chat','doorbell','order','appointment']);
const minute=m=>Number.isInteger(m)&&m>=0&&m<=MAX_MINUTE;
const messageId=n=>Number.isSafeInteger(n)&&n>=1&&n<MAX_ID;
const id=n=>typeof n==='string'&&/^[a-z][a-z0-9_-]{0,47}$/i.test(n)&&!['player','city-player','constructor','prototype'].includes(n.toLowerCase());
const key=k=>typeof k==='string'&&/^[a-z0-9_:-]{1,100}$/i.test(k)&&!containsObviousSecret(k);
const exact=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===k;
const textOK=t=>typeof t==='string'&&t.trim()===t&&t.length>=1&&t.length<=MAX_TEXT&&
 !/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/u.test(t)&&!containsObviousSecret(t);
function clean(value){
 if(typeof value!=='string'||value.length>MAX_TEXT*4||containsObviousSecret(value))return null;
 const t=value.replace(/\s+/gu,' ').trim();
 return textOK(t)?t:null;
}
const bounded=(a,n)=>Array.isArray(a)&&a.length<=n;
const clone=row=>({...row});

export function cityTextNumber(npcId){return id(npcId)?'AU-'+npcId.toUpperCase():null;}
export function validateCityTexts(saved,known=()=>true){
 if(!exact(saved,'history,nextId,queue,seen,version')||saved.version!==1||!messageId(saved.nextId)||
  !bounded(saved.history,MAX_MESSAGES)||!bounded(saved.queue,MAX_QUEUE)||!bounded(saved.seen,MAX_KEYS))return false;
 const npc=n=>id(n)&&(n==='echo'||known(n)), seen=new Set(saved.seen);
 if(seen.size!==saved.seen.length||!saved.seen.every(key))return false;
 const messages=new Map();let previous=0;
 for(const r of saved.history){
  if(!exact(r,'from,id,kind,minute,npcId,text,unread')||!messageId(r.id)||r.id>=saved.nextId||
   r.id<=previous||!npc(r.npcId)||!minute(r.minute)||!textOK(r.text)||
   !kinds.has(r.kind)||(r.npcId==='echo'&&r.kind!=='chat')||!['player','npc'].includes(r.from)||typeof r.unread!=='boolean'||
   (r.from==='player'&&(!['chat','doorbell'].includes(r.kind)||r.unread)))return false;
  messages.set(r.id,r);previous=r.id;
 }
 const waiting=new Set(), alerts=new Set();
 return saved.queue.every(q=>{
  if(!q||!npc(q.npcId)||!minute(q.at)||!kinds.has(q.kind)||q.npcId==='echo'&&q.kind!=='chat')return false;
  if(['chat','doorbell'].includes(q.kind)){
   if(!exact(q,'at,kind,npcId,replyTo')||waiting.has(q.replyTo))return false;
   const row=messages.get(q.replyTo);
   if(!row||row.from!=='player'||row.kind!==q.kind||row.npcId!==q.npcId||q.at<row.minute)return false;
   waiting.add(q.replyTo);return true;
  }
  if(!exact(q,'at,key,kind,npcId,text')||!key(q.key)||!seen.has(q.key)||alerts.has(q.key)||!textOK(q.text))return false;
  alerts.add(q.key);return true;
 });
}
const asMinute=m=>Math.floor(m);
const plain=t=>t.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,'');
function fallback(q,last){
 const t=plain(q);
 if(/\b(?:rendez.vous|se voir|rencontr\w*|retrouv\w*)/.test(t))return 'Je veux éviter de te promettre une heure au hasard. Propose-moi un lieu et un créneau dans l’agenda quand on se parle.';
 if(/\b(?:command\w*|bananes?|acheter|stocks?|recu|recuperer|articles?)\b/.test(t))return 'Je n’ai pas la confirmation ici. Quand le stock ou la commande change, tu peux voir le suivi au comptoir.';
 if(/\b(?:cinema|film|seance|projection)\b/.test(t))return 'Le pupitre du cinéma a le programme à jour. Je préfère te laisser vérifier là plutôt que te donner la mauvaise heure.';
 if(/^(?:allo|salut|bonjour|hey|coucou)[!?. ]*$/.test(t))return 'Salut Cindy! Je viens de voir ton texto. Qu’est-ce que tu voulais me dire?';
 if(/^(?:merci|ok|d'accord|parfait)[!?. ]*$/.test(t))return 'Parfait, à la prochaine!';
 if(/\b(?:ou es.tu|t.es ou|disponible|libre|occupe)\b/.test(t))return 'Je viens d’avoir une minute pour lire. Si tu veux qu’on se voie, propose un endroit et une heure plutôt que de me chercher partout.';
 return last==='Je viens de te lire. J’aimerais mieux en parler quand on se voit; c’est plus clair que par texto.'
  ?'Je n’ai pas de réponse précise pour ça. On peut en reparler sur place si tu veux.'
  :'Je viens de te lire. J’aimerais mieux en parler quand on se voit; c’est plus clair que par texto.';
}

export function createCityTexts(saved,{known=()=>true,hasContact=()=>false,onEvent}={}){
 const restored=validateCityTexts(saved,known)?saved:null;
 const history=(restored?.history||[]).filter(r=>r.from!=='npc'||!npcOverseerReference(r.text,r.npcId)).map(clone),queue=(restored?.queue||[]).filter(r=>!npcOverseerReference(r.text)).map(clone),seen=new Set(restored?.seen||[]);
 let nextId=restored?.nextId??1,processing=false,lastPump=null;
 const npc=n=>id(n)&&(n==='echo'||known(n));
 function record(npcId,from,text,minute,kind){
  if(nextId>=MAX_ID-1)return null;
  // A sent message still waiting on its reply is never pruned by a busy network.
  if(history.length>=MAX_MESSAGES){
   const waiting=new Set(queue.filter(q=>q.replyTo!==undefined).map(q=>q.replyTo));
   const i=history.findIndex(r=>!waiting.has(r.id));if(i<0)return null;history.splice(i,1);
  }
  const row={id:nextId++,npcId,from,text,minute,kind,unread:from==='npc'};
  history.push(row);return row;
 }
 function emit(row){
  try{onEvent?.(clone(row));}catch{/* Observers do not govern delivery. */}
 }
 function send({npcId,text,minute:raw}={}){
  const m=asMinute(raw),body=clean(text);
  if(!npc(npcId)||npcId!=='echo'&&hasContact(npcId)!==true)return {ok:false,reason:'not-contact'};
  if(!minute(m)||!body)return {ok:false,reason:'invalid-text'};
  if(processing||queue.length>=MAX_QUEUE||queue.filter(q=>q.npcId===npcId&&q.kind==='chat').length>=5)return {ok:false,reason:'queue-full'};
  const row=record(npcId,'player',body,m,'chat');
  if(!row)return {ok:false,reason:'queue-full'};
  queue.push({kind:'chat',npcId,at:Math.min(MAX_MINUTE,m+2),replyTo:row.id});
  emit(row);return {ok:true,message:clone(row)};
 }
 function leaveDoorbell({npcId,text,minute:raw,atBell=false}={}){
  const m=asMinute(raw),body=clean(text);
  if(!atBell||!npc(npcId)||npcId==='echo')return {ok:false,reason:'not-at-bell'};
  if(!minute(m)||!body||npcOverseerReference(body))return {ok:false,reason:'invalid-text'};
  if(processing||queue.length>=MAX_QUEUE||queue.some(q=>q.npcId===npcId&&q.kind==='doorbell'))
   return {ok:false,reason:'already-waiting'};
  const row=record(npcId,'player',body,m,'doorbell');
  if(!row)return {ok:false,reason:'queue-full'};
  queue.push({kind:'doorbell',npcId,at:Math.min(MAX_MINUTE,m+2),replyTo:row.id});
  emit(row);return {ok:true,message:clone(row)};
 }
 function notify({npcId,text,minute:raw,key:k,kind='order'}={}){
  const m=asMinute(raw),body=clean(text);
  // An appointment or order provides its own local delivery permission;
  // system notices never add this actor as a personal contact.
  if(!npc(npcId)||npcId==='echo'||!minute(m)||!body||npcOverseerReference(body)||!key(k)||processing||
   !['order','appointment'].includes(kind)||seen.has(k)||queue.length>=MAX_QUEUE)return false;
  if(seen.size>=MAX_KEYS){
   const pending=new Set(queue.filter(q=>q.key!==undefined).map(q=>q.key));
   const oldest=[...seen].find(k=>!pending.has(k));if(oldest)seen.delete(oldest);
  }
  seen.add(k);queue.push({npcId,text:body,at:m,key:k,kind});return true;
 }
 function tick({open,paused,minute:raw,availability,doorbellAvailable,reply,appointmentNotice}={}){
  const m=asMinute(raw),events=[];
  if(processing||open!==true||paused===true||!minute(m)||lastPump===m)return events;
  if(!queue.length)return events;
  lastPump=m;processing=true;
  // The clock resumes at the saved minute; only a saved chat reply for
  // this very minute consumes this resident's turn. Notices stay separate.
  const used=new Set(history.filter(r=>r.minute===m&&r.from==='npc'&&r.kind==='chat').map(r=>r.npcId));
  try{
   for(let i=0;i<queue.length;){
    const q=queue[i];if(q.at>m){i++;continue;}
    if(q.kind==='doorbell'){
     if(doorbellAvailable?.(q.npcId)!==true){i++;continue;}
     const r=record(q.npcId,'npc','J’ai trouvé ton message à la sonnette.',m,'doorbell');
     if(!r){i++;continue;}
     queue.splice(i,1);events.push(r);
    }else if(q.kind==='chat'){
     if(used.has(q.npcId)){i++;continue;}
     const a=availability?.(q.npcId);
     if(a!=='available'&&a!==true){i++;continue;}
     const row=history.find(r=>r.id===q.replyTo);
     if(!row){queue.splice(i,1);continue;}
     let candidate;try{candidate=reply?.({npcId:q.npcId,text:row.text,minute:m});}catch{/* Use bounded local dialogue. */}
     const last=history.findLast(r=>r.npcId===q.npcId&&r.from==='npc'&&r.kind==='chat');
     const result=record(q.npcId,'npc',npcOverseerReference(row.text)||npcOverseerReference(candidate,q.npcId)?npcUnknownReference(q.npcId):clean(candidate)||fallback(row.text,last?.text),m,'chat');
     if(!result){i++;continue;}
     used.add(q.npcId);queue.splice(i,1);events.push(result);
    }else{
     if(q.kind==='appointment'){
      const disposition=appointmentNotice?.(clone(q));
      if(disposition==='wait'){i++;continue;}
      if(disposition==='discard'){queue.splice(i,1);continue;}
     }
     const result=record(q.npcId,'npc',q.text,m,q.kind);
     if(!result){i++;continue;}
     queue.splice(i,1);events.push(result);
    }
    if(events.length>=12)break;
   }
  }finally{processing=false;}
  events.forEach(emit);return events.map(clone);
 }
 function recordEchoDeep({text,answer,minute:raw}={}){
  const m=asMinute(raw),user=clean(text),reply=clean(answer);
  if(!minute(m)||!user||!reply||npcOverseerReference(user)||npcOverseerReference(reply,'echo')||processing||nextId>=MAX_ID-2)return false;
  // At most 96 queued replies: the 240-item buffer always has two removable rows.
  const outgoing=record('echo','player',user,m,'chat'),incoming=record('echo','npc',reply,m,'chat');
  if(!outgoing||!incoming)return false;
  emit(incoming);return true;
 }
 const thread=npcId=>npc(npcId)?history.filter(r=>r.npcId===npcId).map(clone):[];
 const unread=npcId=>history.reduce((n,r)=>n+Number(r.unread&&(npcId===undefined||r.npcId===npcId)),0);
 function threads(){
  const all=new Map();
  for(const row of history)all.set(row.npcId,row);
  return [...all.values()].reverse().map(row=>({npcId:row.npcId,number:row.npcId==='echo'?null:row.kind==='doorbell'&&!hasContact(row.npcId)?null:cityTextNumber(row.npcId),last:clone(row),unread:unread(row.npcId)}));
 }
 function markRead(npcId){let changed=0;for(const r of history)if(r.npcId===npcId&&r.unread){r.unread=false;changed++;}return changed;}
 return Object.freeze({send,leaveDoorbell,recordEchoDeep,notify,tick,thread,threads,unread,markRead,number:cityTextNumber,
  snapshot:()=>({version:1,nextId,history:history.map(clone),queue:queue.map(clone),seen:[...seen]})});
}

// Everyday resident-to-resident texts. Only local, authored exchanges: no
// real destinations, calendar promises, model requests, or player contacts.
// Topic IDs are stored by position: append future topics instead of reordering.
const residentTopics=[
 ['Ça va de ton côté aujourd’hui ?', 'Oui, pas mal. Ça fait du bien de prendre deux minutes pour jaser.'],
 ['T’as quelque chose qui t’a fait rire aujourd’hui ?', 'Pas encore, mais juste la question me fait sourire.'],
 ['Toi, après une grosse journée, tu préfères le silence ou de la musique ?', 'Un peu de silence pour commencer. Après, la musique reprend sa place.'],
 ['As-tu une idée de collation quand t’en as assez de toujours manger la même chose ?', 'Je changerais juste un ingrédient que t’aimes. Pas besoin de réinventer le repas.'],
 ['Je cherche une idée pour décrocher un peu. Toi, tu fais quoi ?', 'Une petite marche, sans me donner de destination. Ça me change les idées.'],
 ['J’essaie de trouver un peu de temps juste pour moi. Des fois je remplis trop ma journée.', 'Je te comprends. Garde-toi au moins un petit bout de temps sans rien de prévu.'],
 ['T’as tendance à finir un projet avant d’en commencer un autre ?', 'En théorie, oui. En pratique, j’ai souvent deux idées sur la table.'],
 ['Si t’avais un après-midi libre, tu resterais dans le quartier ou tu partirais marcher ?', 'Je resterais près d’ici, mais je prendrais un chemin différent.'],
 ['Hé, je prends des nouvelles. Réponds quand t’as un moment.', 'Je viens de voir ton message. Merci d’avoir pensé à moi.'],
 ['Parfois je préfère regarder la ville que faire quelque chose de spécial. Toi aussi ?', 'Oui. Des fois c’est justement le genre de pause dont j’ai besoin.'],
 ['Petite question : tu lis jusqu’au bout même si l’histoire ne t’accroche pas ?', 'J’essaie un peu. Après ça je me donne le droit d’en choisir une autre.'],
 ['J’aime ça avoir un petit projet à côté, sans pression. Toi, ça te tente ou ça te fatigue ?', 'Tant que ça reste pour le plaisir, ça me tente. Dès que je me presse, j’aime moins ça.']
];
const residentTextCap=160, replyDelay=4, replyExpiry=180, personalGap=55, pairGap=180;
const textPair=(a,b)=>[a,b].sort().join(':');
const textHash=s=>[...s].reduce((v,c)=>Math.imul(v^c.charCodeAt(0),16777619)>>>0,2166136261);
export function validateResidentTexts(saved,known){
 if(!exact(saved,'rows,version')||saved.version!==1||!bounded(saved.rows,residentTextCap))return false;
 let last=-1;
 return saved.rows.every(r=>{
  if(!exact(r,'from,reply,sent,to,topic')||![r.from,r.to].every(v=>id(v)&&v!=='echo'&&known(v))||
     r.from===r.to||!minute(r.sent)||r.sent<=last||!Number.isInteger(r.topic)||!residentTopics[r.topic]||
     r.reply!==null&&(!minute(r.reply)||r.reply<r.sent+replyDelay||r.reply>r.sent+replyExpiry))return false;
  last=r.sent;return true;
 });
}
const canUseHandset=at=>at?.kind==='room'||at?.kind==='private'||
 at?.kind==='street'&&!at.walking&&!at.waiting;
export function createResidentTexts(saved,{residents=[],relation,hasDevice,otherwiseFree,presence}={}){
 const cast=new Map(residents.map(n=>[n.id,n]));
 const rows=validateResidentTexts(saved,id=>cast.has(id))?saved.rows.map(clone):[];
 let lastTick=-1;
 const canTalk=(a,b)=>{
  const r=relation?.(a,b);
  return !!r&&(r.enmity||0)<22&&(r.rivalry||0)<36&&(r.status==='couple'||(r.friendship||0)>=32);
 };
 const device=v=>hasDevice?.(v)===true;
 const free=n=>!!n&&!n.held&&!n.busy&&!n.walking&&!n.route?.length&&!n.sleeping&&
  ['social','leisure','meal'].includes(n.plan?.kind)&&!n.plan.meetingId&&!n.plan.waterDuty&&!['clean','tidy'].includes(n.plan.homeTask)&&
  otherwiseFree?.(n.id)!==false&&(!presence||canUseHandset(presence(n.id)));
 function tick({minute:raw,active=false}={}){
  const m=Math.floor(raw);
  if(!active||!minute(m)||m<=lastTick)return false;
  lastTick=m;
  let changed=false;
  const sentBy=new Map(),openPairs=new Set(),lastByPair=new Map();
  for(const row of rows){
   sentBy.set(row.from,Math.max(sentBy.get(row.from)??-Infinity,row.sent));
   const pair=textPair(row.from,row.to);
   lastByPair.set(pair,row.sent);
   if(row.reply!==null)sentBy.set(row.to,Math.max(sentBy.get(row.to)??-Infinity,row.reply));
   // A reply that just closed this pair still used its slot, including after a reload.
   if(row.reply===m)openPairs.add(pair);
  }
  for(const row of rows){
   if(row.reply!==null)continue;
   const pair=textPair(row.from,row.to);
   if(m>row.sent+replyExpiry)continue;
   openPairs.add(pair);
   if(m<row.sent+replyDelay||!free(cast.get(row.to))||!device(row.to)||!device(row.from)||!canTalk(row.to,row.from)||
      m-(sentBy.get(row.to)??-Infinity)<8)continue;
   row.reply=m;sentBy.set(row.to,m);changed=true;
  }
  // Use the real current minute; loading or jumping time never backfills texts.
  if(m%12!==5||m<= (rows.at(-1)?.sent??-1))return changed;
  const options=[];
  for(const a of cast.values()){
   if(!free(a)||!device(a.id)||m-(sentBy.get(a.id)??-Infinity)<personalGap)continue;
   for(const b of cast.values()){
    if(a===b||!device(b.id)||!canTalk(a.id,b.id))continue;
    const pair=textPair(a.id,b.id),last=lastByPair.get(pair)??-Infinity;
    if(openPairs.has(pair)||m-last<pairGap)continue;
    options.push({from:a.id,to:b.id,pair,last,weight:textHash(a.id+':'+b.id+':'+m)});
   }
  }
  options.sort((a,b)=>a.last-b.last||a.weight-b.weight);
  const picked=options[0];if(!picked)return changed;
  const {from,to,pair}=picked;
  const recent=new Set(rows.filter(r=>textPair(r.from,r.to)===pair).slice(-3).map(r=>r.topic));
  const start=textHash(from+':'+to+':'+m)%residentTopics.length;
  const topic=residentTopics.map((_,i)=>(start+i)%residentTopics.length).find(i=>!recent.has(i));
  rows.push({from,to,topic,sent:m,reply:null});if(rows.length>residentTextCap)rows.shift();
  return true;
 }
 return Object.freeze({tick,
  snapshot:()=>({version:1,rows:rows.map(clone)}),
  activity:()=>rows.flatMap(r=>[
   {from:r.from,to:r.to,minute:r.sent,kind:'sent'},
   ...(r.reply===null?[]:[{from:r.to,to:r.from,minute:r.reply,kind:'reply'}])
  ]).sort((a,b)=>b.minute-a.minute),
  thread:id=>rows.filter(r=>r.from===id||r.to===id).flatMap(r=>[
   {from:r.from,to:r.to,minute:r.sent,text:residentTopics[r.topic][0]},
   ...(r.reply===null?[]:[{from:r.to,to:r.from,minute:r.reply,text:residentTopics[r.topic][1]}])]).sort((a,b)=>a.minute-b.minute)
 });
}
