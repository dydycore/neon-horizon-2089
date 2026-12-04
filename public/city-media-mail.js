// Separate on-device file vault; only the explicit public encyclopedia action uses the network.
import {containsObviousSecret} from './conversation-memory.js';

export const LOCAL_MEDIA_TYPES=Object.freeze({
 'image/jpeg':['image',8e6,'jpg'],'image/png':['image',8e6,'png'],'image/webp':['image',8e6,'webp'],
 'audio/wav':['audio',12e6,'wav'],'audio/mpeg':['audio',12e6,'mp3'],'audio/ogg':['audio',12e6,'ogg'],
 'video/mp4':['video',24e6,'mp4'],'video/webm':['video',24e6,'webm'],
 'application/pdf':['document',8e6,'pdf'],'text/plain':['document',5e5,'txt']
});
const MAX_TOTAL=72e6,MAX_FILES=100,MAX_DELIVERIES=160;
const safeActor=v=>typeof v==='string'&&/^(?:player|[a-z][a-z0-9_-]{0,47})$/.test(v);
const time=v=>Number.isSafeInteger(v)&&v>=0&&v<=1e8;
const normalizeName=(s,ext)=>{const base=String(s||'Fichier').replace(/[\\/:*?"<>|\u0000-\u001f\u007f\u200b-\u202e\u2066-\u2069]/g,' ').trim().slice(0,110).replace(/\.[a-z0-9]{1,8}$/i,'').trim();return (base&&!containsObviousSecret(base)?base:'Fichier')+'.'+ext;};
const nameSafe=s=>typeof s==='string'&&s.length>0&&s.length<=119&&!containsObviousSecret(s)&&!/[\u0000-\u001f\u007f]/u.test(s);
const copy=v=>structuredClone(v);
const code=(b,s)=>[...s].every((c,i)=>b[i]===c.charCodeAt(0));
const fresh=()=>({files:[],messages:[],next:1});
const bad=(reason)=>Object.assign(new Error(reason),{code:reason});

async function classify(blob,mime){
 const format=Object.hasOwn(LOCAL_MEDIA_TYPES,mime)&&LOCAL_MEDIA_TYPES[mime];
 if(!format||!(blob instanceof Blob)||blob.size<1||blob.size>format[1])throw bad('format');
 const b=new Uint8Array(await blob.slice(0,40).arrayBuffer());
 const any=(...m)=>m.every((n,i)=>b[i]===n);
 const ok={
  'image/jpeg':b.length>=12&&any(255,216,255),
  'image/png':b.length>=24&&any(137,80,78,71,13,10,26,10)&&code(b.slice(12),'IHDR'),
  'image/webp':b.length>=16&&code(b,'RIFF')&&code(b.slice(8),'WEBP'),
  'audio/wav':b.length>=36&&code(b,'RIFF')&&code(b.slice(8),'WAVE'),
  'audio/mpeg':code(b,'ID3')||b.length>=8&&b[0]===255&&(b[1]&224)===224,
  'audio/ogg':code(b,'OggS'),
  'video/mp4':b.length>=16&&code(b.slice(4),'ftyp'),
  'video/webm':b.length>=8&&any(26,69,223,163),
  'application/pdf':blob.size>=30&&code(b,'%PDF-')&&/%%EOF\s*$/.test(await blob.slice(-512).text()),
  'text/plain':mime==='text/plain'
 }[mime];
 if(!ok)throw bad('corrupt');
 let info=null;
 if(mime==='text/plain'){
  let t;
  try{t=new TextDecoder('utf-8',{fatal:true}).decode(await blob.arrayBuffer());}catch{throw bad('corrupt');}
  if(/[\x00-\x08\x0b\x0c\x0e-\x1f]/u.test(t))throw bad('corrupt');
  if(containsObviousSecret(t))throw bad('secret');
 }
 if(format[0]==='image'&&typeof globalThis.createImageBitmap==='function'){
  let image;
  try{
   image=await createImageBitmap(blob);
   if(image.width>8192||image.height>8192||image.width*image.height>30000000)throw bad('dimensions');
   info={width:image.width,height:image.height};
  }catch(e){throw bad(e?.code==='dimensions'?'dimensions':'corrupt');}
  finally{image?.close();}
 }
 const raw=await blob.arrayBuffer();
 const sha=globalThis.crypto?.subtle?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),n=>n.toString(16).padStart(2,'0')).join(''):null;
 // Rebuild the blob with the canonical allowlisted mime.
 return {blob:new Blob([raw],{type:mime}),mime,kind:format[0],ext:format[2],size:blob.size,sha,info};
}
export async function prepareLocalMedia(file){
 const mime=String(file?.type||'').split(';')[0].toLowerCase();
 const verified=await classify(file,mime);
 return {...verified,name:normalizeName(file.name,verified.ext)};
}
export function localLinkCard(value){
 if(typeof value!=='string'||value.length>512||containsObviousSecret(value))return null;
 try{
  const d=new URL(value.trim());
  if(d.protocol!=='https:'||d.username||d.password||!d.hostname.includes('.')||
   /(?:^|\.)(?:localhost|local|internal|test|onion)$|^(?:18[\d]|127|10|169|192|172|0)\./i.test(d.hostname)||
   /^\d+\.\d+\.\d+\.\d+$/.test(d.hostname)||[...d.searchParams.keys()].some(k=>/auth|pass|token|key|signature|credential/i.test(k)))return null;
  d.hash='';
  const label=/(?:^|\.)facebook\.com$|^fb\.watch$/i.test(d.hostname)?'Facebook':/(?:^|\.)youtube\.com$|^youtu\.be$/i.test(d.hostname)?'YouTube':d.hostname;
  return {url:d.href,domain:label,status:'non-consulté',notice:'Lien reçu, mais aucun contenu externe n’a été consulté. Si la page est inaccessible, joignez une capture ou un extrait.'};
 }catch{return null;}
}

// A closed catalog prevents accidental upload of private text, messages, filenames, or identifiers.
export const PUBLIC_RESEARCH_TOPICS=Object.freeze({
 'arc-en-ciel':'Arc-en-ciel','lumiere':'Lumière','holographie':'Holographie','hydroponie':'Hydroponie',
 'nanotechnologie':'Nanotechnologie','robotique':'Robotique','metro':'Métro','photovoltaïque':'Énergie solaire photovoltaïque'
});
const RESEARCH_URL='https://fr.wikipedia.org/w/api.php';
export async function lookupPublicResearch(topic,{fetcher=globalThis.fetch,signal,now=()=>new Date()}={}){
 if(!Object.hasOwn(PUBLIC_RESEARCH_TOPICS,topic))return {status:'blocked'};
 if(signal?.aborted)return {status:'cancelled'};
 const query=new URL(RESEARCH_URL), abort=new AbortController();
 const cancel=()=>abort.abort(),timer=setTimeout(cancel,7000);
 signal?.addEventListener('abort',cancel,{once:true});
 try{
  for(const [k,v] of Object.entries({action:'query',titles:PUBLIC_RESEARCH_TOPICS[topic],prop:'extracts|revisions',rvprop:'ids|timestamp',rvlimit:'1',exintro:'1',explaintext:'1',exchars:'360',format:'json',formatversion:'2',redirects:'1',origin:'*'}))query.searchParams.set(k,v);
  const response=await fetcher(query.href,{mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:abort.signal});
  if(!response.ok||!/^application\/json(?:;|$)/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length'))>65536||!response.body)throw Error('response');
  const reader=response.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let size=0,json='';
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>65536)throw Error('size');json+=decoder.decode(value,{stream:true});}json+=decoder.decode();}
  finally{reader.cancel().catch(()=>{});}
  if(abort.signal.aborted)return {status:signal?.aborted?'cancelled':'unavailable'};
  const data=JSON.parse(json);if(data?.error)throw Error('service');
  const page=data?.query?.pages?.[0], rev=page?.revisions?.[0];
  const quote=typeof page?.extract==='string'?page.extract.trim().split(/\s+/u).slice(0,23).join(' '):'';
  if(!quote||!nameSafe(page?.title)||!Number.isSafeInteger(rev?.revid)||rev.revid<1||page.ns!==0)return {status:'no-results'};
  return {status:'found',source:{title:page.title,quote:quote.slice(0,310),url:'https://fr.wikipedia.org/w/index.php?oldid='+rev.revid,
   publisher:'Wikipédia en français',retrievedAt:now().toISOString(),revisionAt:typeof rev.timestamp==='string'&&/^\d{4}-\d{2}-\d{2}T/.test(rev.timestamp)?rev.timestamp.slice(0,20):null}};
 }catch{return {status:signal?.aborted?'cancelled':'unavailable'};}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel);}
}

// Read/modify/write inside one transaction: a reload sees the file and its message, or neither.
export function createMediaMailStorage({indexedDB=globalThis.indexedDB,slot='main',memory=false}={}){
 if(memory){
  let s=fresh();let tail=Promise.resolve();
  return {update(fn){const p=tail.then(()=>{const next=copy(s),out=fn(next);s=next;return copy(out);});tail=p.catch(()=>{});return p;}};
 }
 let opening;
 function open(){
  if(!indexedDB)return Promise.reject(bad('storage'));
  return opening??=new Promise((resolve,reject)=>{
   const request=indexedDB.open('aurora-local-media-v1',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('slots');
   request.onsuccess=()=>resolve(request.result);
   request.onerror=request.onblocked=()=>{opening=null;reject(bad('storage'));};
  });
 }
 return {async update(fn){
  const db=await open();
  return new Promise((resolve,reject)=>{
   let value,err;const t=db.transaction('slots','readwrite'),store=t.objectStore('slots'),req=store.get(slot);
   req.onsuccess=()=>{try{const s=req.result||fresh();const before=JSON.stringify([s.next,s.messages.map(m=>[m.id,m.state,m.openedAt,m.analyzedAt]),s.files.length]);
    value=fn(s);
    if(before!==JSON.stringify([s.next,s.messages.map(m=>[m.id,m.state,m.openedAt,m.analyzedAt]),s.files.length]))store.put(s,slot);
   }catch(e){err=e;t.abort();}};
   t.oncomplete=()=>resolve(value);t.onabort=t.onerror=()=>reject(err||bad('storage'));
  });
 }};
}

export function createCityMediaMail({storage,known=()=>false,contact=()=>false,onChange}={}){
 const allowed=id=>safeActor(id)&&(id==='player'||known(id));
 const change=()=>{try{onChange?.();}catch{}};
 const acl=(row,id)=>id===row.from||id===row.to&&row.state!=='sent';
 function append(s,{from,to,minute,fileId=null,link=null,note='',replyTo=null,mayForward=false,received=false}){
  if(s.messages.length>=MAX_DELIVERIES)throw bad('quota');
  const message={id:'msg-'+s.next++,from,to,minute,fileId,link,note,replyTo,mayForward,state:received?'received':'sent',openedAt:null,analyzedAt:null};
  s.messages.push(message);return copy(message);
 }
 const validSend=(from,to,m)=>allowed(from)&&allowed(to)&&from!==to&&time(m)&&(from!=='player'||contact(to));
 function add(s,item,from,minute){
  if(s.files.length>=MAX_FILES||s.files.reduce((sum,f)=>sum+f.size,0)+item.size>MAX_TOTAL)throw bad('quota');
  const file={id:'file-'+s.next++,owner:from,author:from,created:minute,name:item.name,kind:item.kind,mime:item.mime,size:item.size,sha:item.sha,info:item.info,blob:item.blob};
  s.files.push(file);return file;
 }
 async function send({from='player',to,minute,file,link,forward=false,note=''}={}){
  if(!validSend(from,to,minute)||Boolean(file)===Boolean(link))throw bad('permission');
  // Revalidate at commit entry, even if an interface supplied a prepared preview.
  const prepared=file?await prepareLocalMedia(file instanceof Blob?file:Object.assign(file.blob,{name:file.name})):null, card=link?localLinkCard(link):null;
  if(link&&!card)throw bad('link');
  const message=await storage.update(s=>append(s,{from,to,minute,fileId:prepared?add(s,prepared,from,minute).id:null,link:card,mayForward:forward===true,note:nameSafe(note)?note:''}));
  change();return message;
 }
 async function forward({actor,sourceId,to,minute}={}){
  if(!validSend(actor,to,minute))throw bad('permission');
  const out=await storage.update(s=>{
   const src=s.messages.find(m=>m.id===sourceId);
   if(!src||!acl(src,actor)||!src.fileId||src.from!==actor&&!src.mayForward)throw bad('permission');
   return append(s,{from:actor,to,minute,fileId:src.fileId,note:'Pièce jointe transférée.',replyTo:null,mayForward:false});
  });
  change();return out;
 }
 const active=(m,open,paused)=>time(m)&&open===true&&!paused;
 async function tick({minute,open,paused,availability,reply,stillActive=()=>true}={}){
  if(!active(minute,open,paused)||!stillActive())return [];
  const tasks=await storage.update(s=>s.messages.filter(m=>m.state==='sent'&&m.minute+2<=minute&&(m.to==='player'||['available',true].includes(availability?.(m.to)))).slice(0,8).map(copy));
  const done=[];
  for(const task of tasks){
   if(!stillActive())break;
   let response=null,prepared=null;
   const f=task.fileId?await storage.update(s=>copy(s.files.find(f=>f.id===task.fileId)||null)):null;
   if(!stillActive())break;
   if(task.from==='player'&&typeof reply==='function'){
    try{response=await reply({npcId:task.to,file:f?{kind:f.kind,info:copy(f.info),name:f.name,blob:f.blob}:null,link:task.link});
     if(response?.file)prepared=await prepareLocalMedia(response.file);
    }catch{response=null;prepared=null;}
   }
   const rows=await storage.update(s=>{
    if(!stillActive())return [];
    const row=s.messages.find(m=>m.id===task.id&&m.state==='sent');if(!row)return [];
    row.state='received';
    if(row.from!=='player')return [copy(row)];
    const note=task.link?task.link.notice:f?.info&&f.kind==='image'?'Image décodée localement : '+f.info.width+' × '+f.info.height+' pixels. Les détails visuels ne sont pas analysés.':f?.kind==='image'?'Image disponible, pas encore analysée.':f?.kind==='document'?'Document reçu. Je ne prétends pas avoir lu son contenu.':'Média reçu; je ne prétends pas l’avoir écouté, transcrit ou analysé.';
    if(!row.link&&f?.kind==='image'&&f.info)row.analyzedAt=minute;
    if(s.messages.length>=MAX_DELIVERIES)return [copy(row)];
    let fileId=null;
    if(prepared){try{fileId=add(s,prepared,row.to,minute).id;}catch{/* The reply will not announce a file that failed to save. */}}
    const label=fileId&&nameSafe(response?.note)?note+' '+response.note:note;
    return [copy(row),append(s,{from:row.to,to:row.from,minute,fileId,note:label,replyTo:row.id,received:true})];
   });
   done.push(...rows);
  }
  if(done.length)change();return done;
 }
 async function openMessage(actor,id,minute){
  if(!allowed(actor)||!time(minute))throw bad('permission');
  return storage.update(s=>{
   const m=s.messages.find(r=>r.id===id);
   if(!m||!acl(m,actor))throw bad('permission');
   const f=m.fileId?s.files.find(r=>r.id===m.fileId):null;
   if(m.fileId&&!f)throw bad('missing');
   if(actor===m.to&&m.state==='received'){m.state='opened';m.openedAt=minute;}
   return {message:copy(m),blob:f?.blob||null};
  });
 }
 async function research(npcId,topic,minute,{signal,fetcher}={}){
  if(!validSend('player',npcId,minute)||!contact(npcId))return {status:'blocked'};
  const result=await lookupPublicResearch(topic,{signal,fetcher});
  if(result.status!=='found'||signal?.aborted)return signal?.aborted?{status:'cancelled'}:result;
  const source=result.source;
  try{await storage.update(s=>{
   if(signal?.aborted)return;
   const row=append(s,{from:npcId,to:'player',minute,received:true,note:'J’ai trouvé cet extrait public. Ce n’est pas une confirmation indépendante.'});
   s.messages.at(-1).research=source;
   return row;
  });}catch{return {...result,unsaved:true};}
  if(signal?.aborted)return {status:'cancelled'};
  change();return result;
 }
 async function thread(actor,peer){
  if(!allowed(actor)||!allowed(peer))return [];
  return storage.update(s=>s.messages.filter(m=>acl(m,actor)&&(m.from===peer||m.to===peer)).map(m=>{
   const f=m.fileId?s.files.find(r=>r.id===m.fileId):null;
   const {blob,...file}=f||{};
   return {...copy(m),file:f?copy(file):null};
  }));
 }
 return Object.freeze({send,forward,tick,thread,research,openMessage,clear:()=>storage.update(s=>Object.assign(s,fresh())).then(change)});
}

export const MEDIA_MAIL_ERRORS=Object.freeze({
 format:'Format non accepté ou fichier trop volumineux.',corrupt:'Le fichier semble corrompu ou ne correspond pas au format choisi.',
 dimensions:'Image trop grande pour un aperçu sûr.',secret:'Ce texte ressemble à un secret. Rien n’a été envoyé.',
 permission:'Ce média n’est pas partagé avec ce destinataire.',link:'Seuls les liens HTTPS sans identifiants privés sont acceptés.',
 storage:'Le navigateur n’a pas enregistré le fichier. Aucun envoi confirmé.',quota:'Le coffre local est plein. Aucun envoi confirmé.',
 missing:'Le fichier n’est plus dans le coffre local.'
});
const el=(tag,label,cls)=>{const n=document.createElement(tag);if(label)n.textContent=label;if(cls)n.className=cls;return n;};
function action(label,fn){const b=el('button',label,'hint-button');b.type='button';b.onclick=fn;return b;}
function mediaPreview(host,file,blob){
 const src=URL.createObjectURL(blob),a=el('a','Enregistrer l’original','hint-button');a.href=src;a.download=file.name;
 let viewer;
 if(file.kind==='image'){viewer=el('img');viewer.src=src;viewer.alt=file.name;host.append(viewer);}
 if(file.kind==='audio'||file.kind==='video'){
  viewer=el(file.kind);viewer.src=src;viewer.controls=true;viewer.preload='metadata';viewer.setAttribute('aria-label',file.name);host.append(viewer);
 }
 if(file.mime==='text/plain')blob.text().then(t=>{if(host.isConnected)host.prepend(el('pre',t.slice(0,8000),'media-plaintext'));});
 if(file.mime==='application/pdf')host.append(el('p','PDF joint. L’aperçu de pages n’est pas intégré; tu peux enregistrer l’original.'));
 if(viewer)viewer.onerror=()=>host.append(el('p','Lecture impossible dans ce navigateur. L’original reste disponible.'));
 host.append(a);
 return ()=>URL.revokeObjectURL(src);
}
export function attachLocalMediaThread(target,{mail,npcId,minute,canSend,label,onDispose}){
 let draft=null,revision=0,sequence=0,researchAbort=null;const urls=new Set();
 const cancelOnHide=()=>{if(document.hidden)researchAbort?.abort();};
 document.addEventListener('visibilitychange',cancelOnHide);
 const dispose=()=>{document.removeEventListener('visibilitychange',cancelOnHide);researchAbort?.abort();for(const f of urls)f();urls.clear();};
 onDispose?.(dispose);
 const root=el('section',null,'media-thread'),list=el('div'),status=el('p'),preview=el('div'),controls=el('div');
 status.setAttribute('role','status');root.append(el('h4','Pièces jointes privées'),status,list,controls);
 target.append(root);
 const displayError=e=>status.textContent=MEDIA_MAIL_ERRORS[e?.code]||MEDIA_MAIL_ERRORS.storage;
 const describeLink=card=>{const line=el('p',card.notice),a=el('a','Ouvrir '+card.domain+' dans un nouvel onglet','hint-button');a.href=card.url;a.target='_blank';a.rel='noopener noreferrer';return [line,a];};
 async function refresh(){
  const v=++revision;
  try{
   const thread=await mail.thread('player',npcId);if(!root.isConnected||v!==revision)return;
   list.replaceChildren();
   for(const r of thread){
    const row=el('article',null,'media-line'),state=r.state==='sent'?'En attente de réception':r.state==='opened'?'Ouvert':'Reçu';
    row.append(el('strong',(r.from==='player'?'Toi':label)+' · '+state),r.note?el('p',r.note):el('span'));
    if(r.analyzedAt!==null)row.append(el('p','Traitement effectué : dimensions de l’image.'));
    if(r.research){
     const {title,quote,url,retrievedAt}=r.research;
     const source=el('a',title+' · Wikipédia en français','hint-button');
     source.href=url;source.target='_blank';source.rel='noopener noreferrer';
     row.append(source,el('blockquote',quote+' […]'),el('small','Récupéré le '+retrievedAt+' · extrait seulement.'));
    }
    if(r.replyTo)row.append(el('p','Réponse à un envoi de ce fil.'));
    if(r.file||r.link)row.append(action(r.file?'Ouvrir · '+r.file.name:'Voir le lien · '+r.link.domain,async()=>{
     try{
      const x=await mail.openMessage('player',r.id,minute());
      if(!row.isConnected)return;
      const view=el('div',null,'media-viewer');
      if(r.file){urls.add(mediaPreview(view,r.file,x.blob));}else view.append(...describeLink(r.link));
      row.append(view);row.querySelector('button').disabled=true;
      row.querySelector('strong').textContent=(r.from==='player'?'Toi':label)+' · '+(x.message.state==='opened'?'Ouvert':state);
     }catch(e){displayError(e);}
    }));
    list.append(row);
   }
  }catch(e){displayError(e);}
 }
 if(canSend){
  const file=el('input');file.type='file';file.accept=Object.keys(LOCAL_MEDIA_TYPES).join(',');file.setAttribute('aria-label','Choisir un fichier privé');
  const link=el('input');link.type='url';link.maxLength=512;link.placeholder='Lien HTTPS (facultatif)';link.setAttribute('aria-label','Ajouter un lien HTTPS');
  const forward=el('input');forward.type='checkbox';const field=el('label');field.append(forward,document.createTextNode(' Autoriser le destinataire à repartager ce fichier'));
  const send=action('Envoyer la pièce jointe',async()=>{
   const original=draft,rawLink=link.value.trim();if(!original&&!rawLink){status.textContent='Choisis un fichier ou ajoute un lien.';return;}
   send.disabled=true;
   try{
    await mail.send({to:npcId,minute:minute(),file:original?.file,link:original?undefined:rawLink,forward:forward.checked});
    draft=null;file.value='';link.value='';forward.checked=false;preview.replaceChildren();status.textContent='Envoi enregistré. En attente du destinataire.';await refresh();
   }catch(e){displayError(e);}
   finally{send.disabled=false;}
  });
  file.onchange=async()=>{
   const selected=file.files?.[0],v=++sequence;
   draft=null;preview.replaceChildren();if(!selected)return;
   send.disabled=true;
   try{
    const checked=await prepareLocalMedia(selected);if(!root.isConnected||v!==sequence)return;
    draft={file:selected};link.value='';status.textContent='Aperçu local, pas encore envoyé.';
    urls.add(mediaPreview(preview,checked,checked.blob));
   }catch(e){if(v===sequence)displayError(e);}
   finally{if(v===sequence)send.disabled=false;}
  };
  link.oninput=()=>{
   if(link.value.trim()){draft=null;file.value='';sequence++;send.disabled=false;preview.replaceChildren();}
   const card=localLinkCard(link.value);if(card)preview.append(el('p',card.domain+' · non consulté'));
  };
  const select=el('select');select.setAttribute('aria-label','Sujet public à rechercher');
  for(const [id,title] of Object.entries(PUBLIC_RESEARCH_TOPICS)){const option=el('option',title);option.value=id;select.append(option);}
  const researchButton=action('Rechercher sur Wikipédia',async()=>{
   researchAbort=new AbortController();researchButton.disabled=true;
   status.textContent='Recherche publique en cours…';
   try{
    const r=await mail.research(npcId,select.value,minute(),{signal:researchAbort.signal});
    if(!root.isConnected)return;
    if(r.status==='cancelled'){status.textContent='Recherche annulée, aucun résultat ajouté.';return;}
    status.textContent=r.status==='found'?(r.unsaved?'Résultat obtenu mais non enregistré : '+r.source.title+' · '+r.source.quote:'Extrait public enregistré dans ce fil.'):r.status==='no-results'?'Aucun extrait public trouvé.':'Recherche indisponible. Aucun fait n’a été inventé.';
    await refresh();
   }finally{researchButton.disabled=false;}
  });
  controls.append(el('p','Envoi dans le jeu uniquement. Les originaux restent dans ce navigateur; ils ne voyagent pas avec l’export de partie.'),file,link,field,preview,send,el('h4','Recherche publique'),el('p','Seul le sujet de la liste est envoyé à Wikipédia. Aucun texto, fichier ou renseignement personnel ne part du jeu.'),select,researchButton);
 }
 refresh();return refresh;
}

// Original two-second VP9 title card, embedded to keep the local feature network-free.
const archiveClipBase64=
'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';
export function cityMediaArchiveClip(){return new Blob([Uint8Array.from(atob(archiveClipBase64),c=>c.charCodeAt(0))],{type:"video/webm"});}
