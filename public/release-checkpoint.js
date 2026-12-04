// A single local checkpoint, independent of the simulation and its import filters.
// Never replace the active save here. The player can recover a copy even if game.js fails.
const MAX_CHARS=4*1024*1024;
export function validReleaseChat(value){
 return !!value&&Object.keys(value).sort().join(',')==='draft,npcId,scroll'&&
  typeof value.npcId==='string'&&/^[a-z][a-z0-9_-]{0,29}$/.test(value.npcId)&&
  typeof value.draft==='string'&&value.draft.length<=700&&
  Number.isFinite(value.scroll)&&value.scroll>=0&&value.scroll<=100000;
}
export const validGameRelease=id=>typeof id==='string'&&/^[a-f0-9]{16}$/.test(id);
export function readLocalSave(raw){
 if(raw===null)return null;
 if(typeof raw!=='string')throw Error('Sauvegarde non lisible');
 const saved=JSON.parse(raw);
 if(!saved||saved.version!==1||!Number.isFinite(saved.minute)||!Array.isArray(saved.residents))throw Error('Sauvegarde incompatible');
 return saved;
}
// On arrival at a recorded update, reject a save that would be treated
// as blank or partially reset by that release. Never restore over a newer
// saved turn; the current bytes remain authoritative.
export function readReleaseSave(raw,release,checkpoint,validate){
 const save=readLocalSave(raw);
 const ticket=checkpoint?.read();
 if(ticket?.to===release&&ticket.status!=='loaded'){
  const prepared=readLocalSave(ticket.snapshot);
  if(!save||save.minute<prepared.minute||typeof validate!=='function'||validate(save,prepared)!==true){
   const error=Error('Cette version ne peut pas reprendre tous les dossiers de la sauvegarde.');
   error.code='RELEASE_SAVE_UNSUPPORTED';throw error;
  }
 }
 return save;
}
// Explicit forgetting in a named resident's local copies is independent of
// importing or rewriting the live save. Preserve other residents and effects.
export function redactResidentCopy(raw,id){
 if(typeof id!=='string'||!/^[a-z][a-z0-9_-]{0,29}$/.test(id)||['constructor','prototype'].includes(id))throw Error('Habitant inconnu.');
 if(raw===null)return null;
 if(typeof raw!=='string'||raw.length>MAX_CHARS)throw Error('Copie non lisible.');
 const save=readLocalSave(raw);let changed=false;
 const remove=(map,k)=>{if(map&&Object.hasOwn(map,k)){delete map[k];changed=true;}};
 remove(save.conversations?.npcs,id);
 const person=save.knowledge&&Object.hasOwn(save.knowledge,id)?save.knowledge[id]:null;
 if(person&&typeof person==='object'){remove(person,'memory');if(Array.isArray(person.notes)&&person.notes.length){person.notes=[];changed=true;}}
 const walks=save.walkRituals?.rows;
 if(Array.isArray(walks)&&walks.some(r=>r?.id===id)){save.walkRituals.rows=walks.filter(r=>r?.id!==id);changed=true;}
 return changed?JSON.stringify(save):raw;
}
export function createReleaseCheckpoint({storage,saveKey,now=()=>Date.now()}){
 const key=saveKey+'-release-checkpoint-v1';
 function read(){
  try{
   const raw=storage.getItem(key);
   if(!raw||raw.length>MAX_CHARS*2+1024)return null;
   const ticket=JSON.parse(raw);
   if(!validGameRelease(ticket?.from)||!validGameRelease(ticket.to)||ticket.from===ticket.to||
    !['prepared','loaded','boot-failed'].includes(ticket.status)||!Number.isSafeInteger(ticket.at)||ticket.at<0||ticket.at>253402300799999||
    (Object.hasOwn(ticket,'chat')&&!validReleaseChat(ticket.chat))||
    typeof ticket.snapshot!=='string'||ticket.snapshot.length>MAX_CHARS||!readLocalSave(ticket.snapshot))return null;
   return ticket;
  }catch{return null;}
 }
 function put(ticket){
  try{const record=JSON.stringify(ticket);storage.setItem(key,record);return storage.getItem(key)===record;}catch{return false;}
 }
 function prepare(from,to,fresh,chat=null){
  try{
   if(!validGameRelease(from)||!validGameRelease(to)||from===to||chat!==null&&!validReleaseChat(chat)||
    typeof fresh!=='string'||fresh.length>MAX_CHARS||!readLocalSave(fresh)||storage.getItem(saveKey)!==fresh)return false;
   return put({from,to,at:now(),status:'prepared',snapshot:fresh,...(chat?{chat}:{})})&&storage.getItem(saveKey)===fresh;
  }catch{return false;}
 }
 function mark(release,success){
  const ticket=read();
  if(!ticket||ticket.to!==release||ticket.status==='loaded')return false;
  const status=success?'loaded':'boot-failed';
  if(ticket.status===status)return true;
  const {chat,...remaining}=ticket;
  return put({...remaining,status,...(!success&&chat?{chat}:{})});
 }
 function forgetResident(id){
  try{
   const ticket=read();
   if(!ticket)return storage.getItem(key)===null;
   const snapshot=redactResidentCopy(ticket.snapshot,id);
   if(snapshot===ticket.snapshot&&ticket.chat?.npcId!==id)return true;
   const {chat,...rest}=ticket;
   return put({...rest,snapshot,...(chat&&chat.npcId!==id?{chat}:{})});
  }catch{return false;}
 }
 return {prepare,read,mark,forgetResident};
}
// Offer the stored bytes untouched, even if this build cannot parse them.
export function readRecoverySave(storage,saveKey,backup=null){
 try{
  const raw=storage.getItem(saveKey);
  return typeof raw==='string'&&raw.length>0&&raw.length<=MAX_CHARS&&raw!==backup?raw:null;
 }catch{return null;}
}
export function downloadLocalCheckpoint(raw,doc=document,urls=URL,kind='checkpoint'){
 if(typeof raw!=='string')return false;
 let url;
 try{
  url=urls.createObjectURL(new Blob([raw],{type:'application/json'}));
  const a=doc.createElement('a');a.href=url;a.download=kind==='current'?'Neon-Horizon-Partie-actuelle-recuperation.json':'Neon-Horizon-Copie-avant-mise-a-jour.json';
  doc.body.append(a);try{a.click();}finally{a.remove();}
  return true;
 }catch{return false;}
 finally{if(url)setTimeout(()=>urls.revokeObjectURL(url),10000);}
}
