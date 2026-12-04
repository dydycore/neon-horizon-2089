// Dictation is a local input method, not a calling, recording, or sending API.
const OPTIONS=lang=>({langs:[lang],processLocally:true,quality:'dictation'});
export const DICTATION_LIMIT=30;
const errors={
 'not-allowed':'Microphone refusé. Tu peux continuer au clavier.',
 'service-not-allowed':'Dictée locale bloquée par le navigateur. Tu peux continuer au clavier.',
 'audio-capture':'Microphone indisponible. Tu peux continuer au clavier.',
 'no-speech':'Aucune parole reconnue. Tu peux continuer au clavier.',
 'language-not-supported':'Français non disponible en mode local. Tu peux continuer au clavier.'
};
export function localDictation({scope=globalThis,visible=()=>true,onState=()=>{},onText=()=>{},silence=4500}={}){
 const Recognition=[scope.SpeechRecognition,scope.webkitSpeechRecognition].find(v=>typeof v==='function'&&typeof v.available==='function'&&'processLocally' in (v.prototype||{}));
 const supported=scope.isSecureContext===true&&!!Recognition;
 let current=null,lang='fr-CA',installLang=null,installing=false,installId=0;
 if([2500,4500,7000].includes(silence)===false)silence=4500;
 const status=(state,text)=>onState({state,text,canInstall:!!installLang&&typeof Recognition?.install==='function'});
 const detach=s=>{current=null;clearTimeout(s.limit);clearTimeout(s.silence);clearTimeout(s.grace);};
 const draftDone='Dictée terminée. Relis ton brouillon avant de l’envoyer.';
 function cancel(quiet=false){
  const wasInstalling=installing;installId++;installing=false;
  const s=current;if(!s){if(wasInstalling)status('idle',quiet?'':'Activation interrompue. Le clavier reste disponible.');return;}
  detach(s);try{s.rec?.abort();}catch{}
  status('idle',quiet?'': 'Dictée interrompue. Ton brouillon est conservé.');
 }
 function stop(){
  const s=current;if(!s||s.stopping)return;
  if(!s.rec){cancel();return;}
  s.stopping=true;clearTimeout(s.silence);clearTimeout(s.limit);
  status('stopping','Micro coupé. Finalisation du brouillon…');
  try{s.rec.stop();}catch{cancel();return;}
  if(current===s)s.grace=setTimeout(()=>{if(current===s){detach(s);try{s.rec.abort();}catch{}status('idle',draftDone);}},2000);
 }
 function idleTimer(s){if(current!==s||s.stopping)return;clearTimeout(s.silence);s.silence=setTimeout(stop,silence);}
 async function start(){
  if(!supported){status('unsupported','Dictée locale non prise en charge ici. Tu peux continuer au clavier.');return;}
  if(current||installing||!visible())return;
  installLang=null;const s={rec:null,seen:new Set(),stopping:false};
  current=s;status('checking','Vérification de la dictée locale…');
  s.limit=setTimeout(()=>{if(current===s)stop();},DICTATION_LIMIT*1000);
  try{
   let ready=await Recognition.available(OPTIONS('fr-CA'));lang='fr-CA';
   if(current!==s||!visible())return;
   if(ready==='unavailable'){ready=await Recognition.available(OPTIONS('fr-FR'));lang='fr-FR';}
   if(current!==s||!visible())return;
   if(ready!=='available'){
    if(ready==='downloadable'||ready==='downloading')installLang=lang;
    detach(s);
    status('idle',installLang?'Le navigateur demande d’activer le français local. Le clavier reste disponible.':'Français indisponible en dictée locale. Tu peux continuer au clavier.');
    return;
   }
   const r=s.rec=new Recognition();
   r.processLocally=true;if(r.processLocally!==true){cancel();status('unsupported','Dictée locale indisponible. Le clavier reste disponible.');return;}
   r.lang=lang;r.continuous=true;r.interimResults=true;r.maxAlternatives=1;
   const live=()=>current===s&&visible();
   r.onstart=()=>{if(live()&&!s.stopping){status('listening','Micro ouvert · écoute locale.');idleTimer(s);}};
   r.onspeechstart=()=>idleTimer(s);
   r.onresult=e=>{
    if(!live())return;
    for(let i=e.resultIndex??0;i<e.results.length;i++){
     const x=e.results[i];if(!x?.isFinal||s.seen.has(i))continue;
     s.seen.add(i);const t=x[0]?.transcript?.trim();if(t)onText(t);
    }
    if(!s.stopping){status('listening','Micro ouvert · transcription locale.');idleTimer(s);}
   };
   r.onerror=e=>{if(current!==s)return;detach(s);try{r.abort();}catch{}status('idle',errors[e.error]||'Dictée interrompue. Ton brouillon est conservé.');};
   r.onend=()=>{if(current!==s)return;detach(s);status('idle',s.seen.size?draftDone:'Dictée arrêtée. Aucun texte ajouté.');};
   r.start();
  }catch(e){
   if(current!==s)return;detach(s);try{s.rec?.abort();}catch{}
   status('idle',e?.name==='NotAllowedError'?errors['not-allowed']:'Dictée locale indisponible. Tu peux continuer au clavier.');
  }
 }
 async function install(){
  if(!supported||!installLang||typeof Recognition.install!=='function'||!visible()||current||installing)return;
  const id=++installId;installing=true;status('installing','Activation du français local par le navigateur…');
  let ok=false;try{ok=await Recognition.install(OPTIONS(installLang));}catch{}
  if(id!==installId)return;
  installing=false;
  if(ok)installLang=null;
  status('idle',ok?'Français local activé. Clique sur Micro pour commencer.':'Activation impossible. Tu peux continuer au clavier.');
 }
 return {start,stop,cancel,install,supported,get active(){return !!current;},setSilence(ms){if([2500,4500,7000].includes(ms))silence=ms;}};
}

export function attachDictation(input,form,{visible=()=>!document.hidden&&form.isConnected,signalInput}={}){
 let stopped=false;
 const d=form.ownerDocument,make=(tag,label='')=>{const e=d.createElement(tag);e.textContent=label;return e;};
 const controls=make('div'),button=make('button','🎙 Micro'),install=make('button','Activer le français local'),out=make('small'),label=make('label','Silence : '),select=make('select');
 controls.className='local-dictation'; button.type=install.type='button';button.className=install.className='hint-button';
 button.setAttribute('aria-pressed','false'); button.title='Dictée locale uniquement, 30 secondes au maximum';
 out.setAttribute('role','status');out.textContent='Dictée locale · 30 s max · rien n’est envoyé automatiquement.';
 for(const [ms,text] of [[2500,'2,5 s'],[4500,'4,5 s'],[7000,'7 s']]){const o=make('option',text);o.value=String(ms);select.append(o);}
 select.value='4500';label.append(select);install.hidden=true;
 const engine=localDictation({scope:d.defaultView,visible:()=>!stopped&&visible(),onState:({state,text,canInstall})=>{
  const active=['checking','listening','stopping'].includes(state);button.textContent=active?'Arrêter le micro':'🎙 Micro';button.setAttribute('aria-pressed',String(active));
  button.disabled=state==='stopping'||state==='installing';install.hidden=!canInstall;install.disabled=state==='installing';out.textContent=text;
 },onText:text=>{
  const prior=input.value,join=prior&&!/\s$/u.test(prior)?' ':'',max=input.maxLength>0?input.maxLength:700;
  const remaining=max-prior.length-join.length;if(remaining<1)return;
  const fragment=text.slice(0,remaining).replace(/[\ud800-\udbff]$/u,'');
  if(!fragment)return;input.value=prior+join+fragment;signalInput?.(input.value);
 }});
 if(!engine.supported){button.disabled=true;label.hidden=true;out.textContent='Dictée locale non prise en charge ici. Tu peux continuer au clavier.';}
 button.onclick=()=>engine.active?engine.stop():void engine.start();install.onclick=()=>void engine.install();select.onchange=()=>engine.setSilence(Number(select.value));
 const hide=()=>{if(d.hidden)engine.cancel();}, pagehide=()=>engine.cancel(), submit=()=>engine.cancel();
 const w=d.defaultView;
 d.addEventListener('visibilitychange',hide);d.addEventListener('neon-compose-covered',pagehide);w.addEventListener('pagehide',pagehide);form.addEventListener('submit',submit,true);
 controls.append(button,label,install,out);form.after(controls);
 return {cancel:()=>engine.cancel(),destroy:()=>{stopped=true;engine.cancel(true);d.removeEventListener('visibilitychange',hide);d.removeEventListener('neon-compose-covered',pagehide);w.removeEventListener('pagehide',pagehide);form.removeEventListener('submit',submit,true);controls.remove();}};
}
