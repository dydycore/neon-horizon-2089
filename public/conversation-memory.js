import {npcOverseerReference} from '../lore.mjs';
// Local, bounded recent exchanges. This is not a transcript archive or a secret vault.
export const CONVERSATION_MEMORY_LIMITS=Object.freeze({
 version:1,maxResidents:50,maxMessages:12,maxMessageCharacters:1600,
 maxNpcCharacters:8000,maxTotalCharacters:128000,maxSerializedCharacters:262144
});

// Best-effort filtering of recognizable credentials and explicitly labelled secrets.
// Ordinary dialogue must never be presented as guaranteed free of sensitive data.
export function containsObviousSecret(value){
 if(typeof value!=='string')return false;
 return /\b(?:sk-(?:proj-|ant-)?[a-z0-9_-]{16,}|gh[pousr]_[a-z0-9_]{20,}|github_pat_[a-z0-9_]{20,}|glpat-[a-z0-9_-]{16,}|xox[baprs]-[a-z0-9-]{12,}|AIza[a-z0-9_-]{25,}|(?:AKIA|ASIA)[A-Z0-9]{16})\b/i.test(value)
  || /\beyJ[a-z0-9_-]{8,}\.[a-z0-9_-]{8,}\.[a-z0-9_-]{8,}\b/i.test(value)
  || /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/i.test(value)
  || /\b(?:authorization\s*:\s*)?bearer\s+[a-z0-9._~+\/-]{8,}=*/i.test(value)
  || /\b(?:[a-z0-9]+_)*(?:password|passwd|pwd|mot[\s_-]+de[\s_-]+passe|cl[ée]\s*(?:d['’]?\s*)?(?:api|secr[èe]te)|api[_ -]?key|access[_ -]?token|refresh[_ -]?token|client[_ -]?secret|token|jeton(?:\s+d['’]acc[èe]s)?)\b["'’]?\s*(?::|=|est\b|is\b|c['’]est\b)\s*["'’]?\S+/i.test(value);
}

export function sanitizeDiscoveryNotes(value){
 if(!Array.isArray(value))return [];
 return value.slice(-32).filter(note=>note&&typeof note.text==='string'&&note.text.length<=1200&&typeof note.title==='string'&&note.title.length<80&&!containsObviousSecret(note.text)&&!containsObviousSecret(note.title)&&!npcOverseerReference(note.text)&&!npcOverseerReference(note.title)).map(note=>({title:note.title,text:note.text}));
}

export function safeFictionalThought(value){
 if(typeof value!=='string')return '';
 const thought=value.trim();
 return thought.length<=150&&!/[<>\r\n]/.test(thought)&&!containsObviousSecret(thought)&&!npcOverseerReference(thought)?thought:'';
}

// The Observatoire displays only the retained fiction, never the player’s
// words or model instructions. Old saves use the same optional field.
export function observerThoughtGroups(histories,people,selected){
 if(!Array.isArray(people))return [];
 return people.filter(n=>!selected||n.id===selected).flatMap(n=>{
  const thoughts=sanitizeConversationMessages(histories?.[n.id]).flatMap(m=>m.thought?[m.thought]:[]).slice(-6).reverse();
  return thoughts.length?[{id:n.id,name:n.name,thoughts}]:[];
 }).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
}
export function sanitizeConversationMessages(value){
 if(!Array.isArray(value))return [];
 const limits=CONVERSATION_MEMORY_LIMITS,messages=[];
 // Examine only the bounded recent window, and filter before truncating content.
 for(const item of value.slice(-limits.maxMessages)){
  if(!item||!['user','assistant'].includes(item.role)||typeof item.content!=='string'||containsObviousSecret(item.content)||item.role==='assistant'&&npcOverseerReference(item.content))continue;
  const content=item.content.slice(0,limits.maxMessageCharacters).replace(/[\uD800-\uDBFF]$/,'').trim();
  const thought=item.role==='assistant'?safeFictionalThought(item.thought):'';
  if(content)messages.push({role:item.role,content,...(thought&&thought!==content?{thought}:{})});
 }
 let characters=messages.reduce((sum,item)=>sum+item.content.length,0);
 while(characters>limits.maxNpcCharacters)characters-=messages.shift().content.length;
 return messages;
}

// This is an absence of a retained reply, not a new assistant turn or a
// durable claim about why the request ended (network, pause, or reload).
export function unansweredResidentQuestion(history){
 const last=sanitizeConversationMessages(history).at(-1);
 return last?.role==='user'&&last.content.length<=700?last.content:null;
}

function allowedResidentIds(ids){
 return [...new Set(Array.isArray(ids)?ids:[])].filter(id=>typeof id==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(id)&&!['constructor','prototype','__proto__'].includes(id)).slice(0,CONVERSATION_MEMORY_LIMITS.maxResidents);
}

export function serializeConversationHistories(histories,residentIds){
 const npcs=Object.create(null),limits=CONVERSATION_MEMORY_LIMITS;
 for(const id of allowedResidentIds(residentIds)){
  if(!histories||!Object.hasOwn(histories,id))continue;
  const messages=sanitizeConversationMessages(histories[id]);
  if(messages.length)npcs[id]=messages;
 }
 const envelope={version:limits.version,npcs};
 let entries=Object.entries(npcs).map(([id,messages])=>({id,characters:messages.reduce((sum,item)=>sum+item.content.length,0),serialized:JSON.stringify(messages).length}));
 // Trim the oldest message from the largest conversation first. This preserves
 // recent exchanges across residents instead of starving residents late in the list.
 let total=entries.reduce((sum,item)=>sum+item.characters,0),serialized=JSON.stringify(envelope).length;
 while(entries.length&&(total>limits.maxTotalCharacters||serialized>limits.maxSerializedCharacters)){
  const metric=total>limits.maxTotalCharacters?'characters':'serialized';
  const largest=entries.reduce((a,b)=>b[metric]>a[metric]?b:a);
  const removed=npcs[largest.id].shift();
  total-=removed.content.length;largest.characters-=removed.content.length;
  if(npcs[largest.id].length){
   const removedSize=JSON.stringify(removed).length+1;
   serialized-=removedSize;largest.serialized-=removedSize;
  }else{
   serialized-=JSON.stringify(largest.id).length+1+largest.serialized+(entries.length>1?1:0);
   delete npcs[largest.id];entries=entries.filter(entry=>entry!==largest);
  }
 }
 return envelope;
}

export function restoreConversationHistories(value,residentIds){
 const valid=value&&value.version===CONVERSATION_MEMORY_LIMITS.version&&value.npcs&&typeof value.npcs==='object'&&!Array.isArray(value.npcs);
 return serializeConversationHistories(valid?value.npcs:null,residentIds).npcs;
}

export function createConversationMemory(value,residentIds){
 const ids=allowedResidentIds(residentIds),allowed=new Set(ids),revisions=new Map();
 const histories=restoreConversationHistories(value,ids);
 return {
  histories,
  snapshot:()=>serializeConversationHistories(histories,ids),
  revision:npcId=>revisions.get(npcId)||0,
  isCurrent:(npcId,revision)=>allowed.has(npcId)&&(revisions.get(npcId)||0)===revision,
  forget(npcId,knowledge){
   if(!allowed.has(npcId))return false;
   delete histories[npcId];
   revisions.set(npcId,(revisions.get(npcId)||0)+1);
   if(knowledge&&Object.hasOwn(knowledge,npcId)&&knowledge[npcId]&&typeof knowledge[npcId]==='object'){
    delete knowledge[npcId].memory;
    knowledge[npcId].notes=[];
   }
   return true;
  }
 };
}

// Resolve only the chosen storage. QA must not even read the production getter,
// and failures never fall back from sessionStorage into localStorage.
export function createSaveStorage(qaMode,storageHost=globalThis){
 const selected=()=>qaMode?storageHost.sessionStorage:storageHost.localStorage;
 return {getItem:key=>selected().getItem(key),setItem:(key,value)=>selected().setItem(key,value),removeItem:key=>selected().removeItem(key)};
}

// Keep a resident's request independent of whichever chat window is visible.
export function createDialogueRequests({timeoutMs=20000}={}){
 const requests=new Map();
 const get=id=>requests.get(id);
 const finish=request=>{if(get(request.npcId)===request)requests.delete(request.npcId);};
 const cancel=id=>{const r=get(id);if(r){finish(r);r.controller.abort();}return r;};
 function start(npcId,revision){
  if(get(npcId))return null;
  const controller=new AbortController();
  const {signal}=controller;
  const r={npcId,revision,controller,async run(task){
   let timer,abort;
   try{
    return await Promise.race([
     new Promise((_,reject)=>{
      abort=()=>reject(signal.reason);
      if(signal.aborted){abort();return;}
      signal.addEventListener('abort',abort,{once:true});
      timer=setTimeout(()=>controller.abort(new DOMException('Le dialogue a dépassé son délai.','TimeoutError')),timeoutMs);
     }),
     (async()=>{if(signal.aborted)throw signal.reason;return task(signal);})()
    ]);
   }finally{clearTimeout(timer);if(abort)signal.removeEventListener('abort',abort);}
  }};
  requests.set(npcId,r);return r;
 }
 return {start,get,finish,cancel,get pending(){return requests.size>0;},cancelAll(onCancel){for(const id of [...requests.keys()]){const r=cancel(id);if(r)onCancel?.(r);}}};
}

// The wire limit uses UTF-8 bytes, not JS characters. Do not shorten the
// retained conversation just because the current world snapshot is large.
export function boundedDialoguePayload(input,{maxBytes=19000}={}){
 const messages=sanitizeConversationMessages(input.messages).map(({role,content})=>({role,content}));
 const payload={...input,messages};
 const encoder=new TextEncoder();
 let body=JSON.stringify(payload);
 const encode=()=>{body=JSON.stringify(payload);return encoder.encode(body).length;};
 let bytes=encoder.encode(body).length;
 while(bytes>maxBytes&&messages.length>1){messages.shift();bytes=encode();}
 // If a highly developed save still does not fit, drop optional context before
 // the latest question or the speaker's own memory/relationship.
 for(const key of ['campaign','experiences','narrative','encounters','life']){
  if(bytes<=maxBytes)break;
  delete payload[key];bytes=encode();
 }
 return {body,messages,encode:localOnly=>JSON.stringify({...payload,localOnly})};
}
