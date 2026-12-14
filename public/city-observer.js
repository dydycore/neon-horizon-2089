import {isPrivateObservation} from '../world-observation.mjs';
import {longTalkInfo} from './long-neighbour-scenes.js';
import {chapterInfo} from './close-neighbour-scenes.js';
const normalize=s=>String(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
const groupHeading=row=>'Discussion publique à '+({3:'trois',4:'quatre',5:'cinq'}[row.people.length]||row.people.length)+' · '+row.group.topic;
const labels={lesson:'Formation',active:'En cours',complete:'Échange terminé',deferred:'Pas le moment',disagreement:'Désaccord',interrupted:'Interrompu',thought:'Pensée · sans échange',action:'Après la conversation'};
const el=(tag,value)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;return n;};
function option(value,text){const o=el('option',text);o.value=value;return o;}
const activityLabels={meal:'En pause-repas, a commencé à manger',meal_break:'En pause-repas, repas pas encore confirmé',
 work:'Pendant son quart',work_slot:'Son quart est en cours; se trouve sur place, hors de son poste',social:'En rencontre',leisure:'En temps libre',errand:'En train de faire une course',present:'Sur place'};
const placeLabel=(id,lookup)=>lookup[id]||({home:'son logement',street:'dans la rue'})[id]||String(id||'').replace(/_/g,' ');
function observedActivity(row,lookup){
 if(row.kind==='moving')return (row.target?'En déplacement vers '+placeLabel(row.target,lookup):'En déplacement dans la rue')+(row.detail?' · '+row.detail:'');
 return (activityLabels[row.kind]||activityLabels.present)+(row.detail?' · '+row.detail:'');
}
const isSpokenAI=r=>r.origin==='openai'&&r.outcome!=='thought'&&r.lines.length>=2&&new Set(r.lines.map(l=>l[0])).size>=2;
export function filterArchive(rows,{person='',other='',town='',day='',query='',kind=''}={},lookup={}){
 const term=normalize(query);
 return rows.filter(r=>(!kind||kind==='openai-talk'&&isSpokenAI(r)||(r.outcome==='thought'||r.outcome==='action'||r.outcome==='lesson'?r.outcome:'dialogue')===kind)&&(!person||r.people.includes(person)||r.action?.partner===person)&&(!other||r.people.includes(other)||r.action?.partner===other)&&
  (!town||r.place===town)&&(!day||Math.floor(r.minute/1440)+1===Number(day))&&
  (!term||normalize([lookup[r.place],...r.people.map(id=>lookup[id]||id),...r.lines.map(l=>l[1]),...(r.thoughts||[]).map(l=>l[1]),...(r.turnThoughts||[]),r.action?.text,r.action?.label,r.subject,r.resume?.topic,r.resume?.question,r.group?.topic,r.lesson?.subject,r.lesson?.artifact?.result,lookup[r.action?.partner],...(r.context||[]).map(c=>observedActivity(c,lookup))].join(' ')).includes(term)));
}
export function trainingArchiveRows(events=[]){
 return events.filter(e=>e.transcript?.length).map(e=>({minute:e.minute,outcome:'lesson',place:'ecole',people:[e.mentorId,e.npc].filter(Boolean),
  lines:e.transcript.map(t=>[t.speakerId||'terminal-ecole','['+t.stage+'] '+t.text]),
  lesson:{subject:e.subject,artifact:e.artifact,verified:e.verified}}));
}
// A view projection only: do not rewrite the user's saved archive or infer
// a spoken line from a thought. Applied before rendering, filters and export.
export function spokenObservation(row){
 // Wait for the end so a still-unfolding conversation cannot be pinned before a confidence is marked.
 if(!row||row.outcome==='thought'||row.outcome==='active'||isPrivateObservation(row))return null;
 const {thoughts,turnThoughts,...spoken}=row;
 return spoken.lines?.length||spoken.outcome==='action'?spoken:null;
}
export function standaloneThoughtObservation(row){
 if(!row||row.outcome!=='thought'||row.lines?.length||row.people?.length!==1||
  row.place==='home'||row.place==='seuil'||isPrivateObservation(row))return null;
 const [owner]=row.people,thoughts=row.thoughts?.filter(([id,text])=>id===owner&&text?.trim());
 return thoughts?.length?{minute:row.minute,place:row.place,people:[owner],outcome:'thought',lines:[],thoughts,
  ...(row.context?{context:row.context.filter(c=>c.id===owner)}:{}),...(row.origin==='openai'?{origin:'openai'}:{})}:null;
}
// Opening the reading panel hides bubbles but must not remove the actual
// player position used for already-grounded nearby exchanges.
export function observerAllowsNearby({reading=false,started=false,ownsWorld=false,paused=false,hidden=false,airborne=false,directChat=false}={}){
 return reading===true&&started===true&&ownsWorld===true&&!paused&&!hidden&&!airborne&&!directChat;
}
export function buildCityObserver({dialog,source,training,people,places,onGo,onJump,onProfile,onThoughts,onMobility,onResidentTexts,clock,defaultView=false,spokenOnly=false,thoughtView=false}){
 const names={'terminal-ecole':'Terminal de l’école',...Object.fromEntries(people.map(n=>[n.id,n.name]))};
 const venues={street:'Dans la rue',...Object.fromEntries(Object.entries(places).map(([id,p])=>[id,p.name]))};
 const keys={...names,...venues},list=dialog.querySelector('.observer-list'),count=dialog.querySelector('.observer-count'),
  person=dialog.querySelector('#obsPerson'),other=dialog.querySelector('#obsOther'),town=dialog.querySelector('#obsPlace'),day=dialog.querySelector('#obsDay'),search=dialog.querySelector('#obsSearch'),more=dialog.querySelector('.observer-more');
 const kind=dialog.querySelector('#obsKind');
 const aiButton=dialog.querySelector('.observer-openai');
 const thoughtButton=thoughtView?dialog.querySelector('.observer-solo-thoughts'):null;
 if(thoughtView)kind.append(option('thought','Pensées non dites'));
 kind.append(option('openai-talk','Discussions parlées · OpenAI'));
 if(training)kind.append(option('lesson','Formations'));
 const nowButton=dialog.querySelector('.observer-current'),archiveButton=dialog.querySelector('.observer-archive'),tools=dialog.querySelector('.observer-tools'),
  nextBar=dialog.querySelector('.observer-nextbar'),nextButton=dialog.querySelector('.observer-continue'),nextStatus=dialog.querySelector('.observer-next-status'),retention=dialog.querySelector('.observer-retention');
 const clockNode=dialog.querySelector('.observer-clock'),exportButton=dialog.querySelector('.observer-export');
 const refresh=el('button','Afficher les nouveautés');refresh.type='button';refresh.className='hint-button observer-refresh';
 const optionsBox=defaultView?dialog.querySelector('.observer-options'):null;
 const mainActions=defaultView?dialog.querySelector('.observer-feed-actions'):null;
 if(mainActions)mainActions.append(refresh);else exportButton.after(refresh);
 exportButton.textContent='Exporter cette vue';
 const mobility=dialog.querySelector('.observer-mobility'),mobilityList=dialog.querySelector('.observer-mobility-list');
 if(mobility&&mobilityList&&onMobility){
  const refreshMobility=()=>{
   if(!mobility.open)return;
   const rows=onMobility();
   mobilityList.replaceChildren(...(rows.length?rows.map(r=>el('li',formatTime(r.minute)+' · '+(names[r.id]||'Habitant')+' · '+r.place+' · '+r.label)):
    [el('li','Aucune pause ni difficulté de déplacement observée dans la rue en ce moment.')]));
  };
  mobility.addEventListener('toggle',refreshMobility);
  dialog.querySelector('.observer-mobility-refresh')?.addEventListener('click',refreshMobility);
 }
 const residentTexts=dialog.querySelector('.observer-resident-texts'),textList=dialog.querySelector('.observer-resident-texts-list');
 const refreshTexts=()=>{
  if(!residentTexts?.open||!textList||!onResidentTexts)return;
  const rows=onResidentTexts().slice(0,14);
  textList.replaceChildren(...(rows.length?rows.map(r=>el('li',
   'Jour '+(Math.floor(r.minute/1440)+1)+' · '+formatTime(r.minute)+' · '+(names[r.from]||'Habitant')+
   ' → '+(names[r.to]||'Habitant')+(r.kind==='reply'?' · réponse envoyée':' · message envoyé'))):
   [el('li','Aucun texto entre habitants n’a encore été enregistré.')]));
 };
 if(residentTexts&&textList&&onResidentTexts){
  residentTexts.addEventListener('toggle',refreshTexts);
  dialog.querySelector('.observer-resident-texts-refresh')?.addEventListener('click',refreshTexts);
 }
 if(defaultView)kind.value='dialogue';
 const recentKind=()=>kind.value==='openai-talk'||defaultView&&kind.value==='dialogue';
 const sorter=new Intl.Collator('fr');
 for(const n of [...people].sort((a,b)=>sorter.compare(a.name,b.name))){person.append(option(n.id,n.name));other.append(option(n.id,n.name));}
 let revision=-1, snapshot=null, page=30, choicesStamp='', inputStamp='', awaitingFirstConversation=false;
 let mode='archives', startLabel='', queueCursor=null, queueStamp=-1, queued=[], missed=0, shown=[], shownStamp=0, renderedLive=0;
 const waitingRows=new Set();
 const offsets=new Map();
 const privateList=dialog.querySelector('#observerPlayerThoughts'),privatePanel=dialog.querySelector('.observer-direct-thoughts');
 const redrawThoughts=()=>{if(spokenOnly||!privateList||!privatePanel?.open||typeof onThoughts!=='function')return;
  const rows=onThoughts(person.value);
  privateList.replaceChildren(...(rows.length?rows.map(row=>{
   const block=el('article');block.className='observer-card';
   block.append(el('h3',row.name));
   for(const line of row.thoughts){const text=el('p');text.className='observer-thinking';text.append(el('em',line));block.append(text);}
   return block;
  }):[el('p','Aucune pensée conservée pour cette sélection.')]));
 };
 if(!spokenOnly&&privatePanel&&onThoughts){
  privatePanel.addEventListener('toggle',redrawThoughts);
  dialog.querySelector('.observer-thought-refresh')?.addEventListener('click',redrawThoughts);
  person.addEventListener('change',redrawThoughts);
 }
 const projection=row=>spokenOnly?spokenObservation(row):row;
 const batchSize=8;
 function startSession(){
  if(queueCursor!==null)return;
  const sourceNow=source.archive();
  queueCursor=(sourceNow.omitted||0)+sourceNow.rows.length;
  startLabel=clock();if(!defaultView)mode='courant';
 }
 function scanQueue(){
  if(queueStamp===source.archiveVersion)return;
  // Archive positions stay stable until the oldest rows are trimmed.
  // Track unfinished entries independently: a new thought or another
  // finished exchange must not wait behind a long scene elsewhere.
  const all=source.archive(),first=all.omitted||0;
  queued=queued.filter(entry=>{if(entry.index>=first)return true;missed++;return false;});
  missed+=Math.max(0,first-queueCursor);
  for(const index of waitingRows)if(index<first){waitingRows.delete(index);missed++;}
  for(let index=Math.max(first,queueCursor);index<first+all.rows.length;index++)waitingRows.add(index);
  queueCursor=first+all.rows.length;
  for(const index of waitingRows){
   const row=all.rows[index-first];
   if(!row||row.outcome==='active')continue;
   const rendered=projection(row);
   if(rendered)queued.push({index,row:rendered});
   waitingRows.delete(index);
  }
  queueStamp=all.version??source.archiveVersion;
 }
 function nextBatch(){
  scanQueue();
  if(!queued.length)return false;
  const batch=queued.splice(0,batchSize);shown.push(...batch.map(entry=>entry.row));missed=0;shownStamp++;
  return true;
 }
 function setMode(next){
  if(mode===next)return;
  offsets.set(mode,[list.scrollTop,dialog.scrollTop]);
  mode=next;inputStamp='';
  if(mode==='archives')pin();
  render(true);[list.scrollTop,dialog.scrollTop]=offsets.get(mode)||[0,0];
 }
 function setPanels(){
  const live=mode==='courant';
  tools.hidden=retention.hidden=live;nextBar.hidden=!live;
  nowButton.setAttribute('aria-pressed',String(live));archiveButton.setAttribute('aria-pressed',String(!live&&!recentKind()&&kind.value!=='thought'));
  thoughtButton?.setAttribute('aria-pressed',String(!live&&kind.value==='thought'));
  aiButton?.setAttribute('aria-pressed',String(!live&&kind.value==='openai-talk'));
  if(live){clockNode.textContent='Depuis ton arrivée · '+startLabel;more.hidden=true;}
  else clockNode.textContent=defaultView?(kind.value==='openai-talk'?'Discussions OpenAI':kind.value==='thought'?'Pensées non dites':recentKind()?'Conversations récentes':'Archives'):'Archives · '+clock();
 }
 function options(){
  const stamp=JSON.stringify([...new Set(snapshot.rows.map(r=>r.place))].sort())+'|'+[...new Set(snapshot.rows.map(r=>Math.floor(r.minute/1440)+1))].join(',');
  if(stamp===choicesStamp)return;
  choicesStamp=stamp;const old=town.value,last=day.value;
  const seen=[...new Set(snapshot.rows.map(r=>r.place))].sort((a,b)=>sorter.compare(venues[a]||a,venues[b]||b));
  town.replaceChildren(option('','Tous les lieux'),...seen.map(p=>option(p,venues[p]||p)));town.value=seen.includes(old)?old:'';
  const days=[...new Set(snapshot.rows.map(r=>Math.floor(r.minute/1440)+1))].sort((a,b)=>b-a);
  day.replaceChildren(option('','Tous les jours'),...days.map(d=>option(String(d),'Jour '+d)));day.value=days.includes(Number(last))?last:'';
 }
 const params=()=>({person:person.value,other:other.value,town:town.value,day:day.value,query:search.value,kind:kind.value});
 const archiveRevision=()=>source.archiveVersion+'|'+(training?.revision?.()??'');
 function pin(){
  const base=source.archive();
  snapshot={...base,rows:[...base.rows,...trainingArchiveRows(training?.events?.())].map(thoughtView&&kind.value==='thought'?standaloneThoughtObservation:projection).filter(Boolean).sort((a,b)=>a.minute-b.minute)};
  revision=archiveRevision();
  options();if(!defaultView)clockNode.textContent='Vue de lecture · '+clock();
 }
 function render(force=false){
  if(!dialog.open)return;
  if(force)setPanels();
  if(mode==='courant'){
   if(!refresh.hidden)refresh.hidden=true;
   if(!refresh.disabled)refresh.disabled=true;
   scanQueue();
   // Load the very first page if it was empty at arrival. Once there is
   // something to read, the text only changes in response to a click.
   if(!shown.length&&queued.length)nextBatch();
   const message=queued.length?queued.length+(queued.length===1?' nouvelle entrée à lire':' nouvelles entrées à lire'):'Rien de nouveau pour l’instant.';
   const status=message+(missed?' Certaines entrées plus anciennes ne sont plus dans l’archive.':'');
   if(nextStatus.textContent!==status)nextStatus.textContent=status;
   if(nextButton.disabled!==!queued.length)nextButton.disabled=!queued.length;
   const stamp='courant|'+shownStamp;
   if(!force&&stamp===inputStamp)return;inputStamp=stamp;
   count.textContent=shown.length?shown.length+(shown.length===1?' entrée depuis ton arrivée':' entrées depuis ton arrivée'):'Les échanges s’afficheront ici dès qu’ils seront terminés.';
   if(force||!renderedLive)replaceCards(shown,'La ville commence à discuter. Les conversations des parties précédentes sont dans les archives.');
   else list.append(...makeCards(shown.slice(renderedLive)));
   renderedLive=shown.length;
   return;
  }
  if(snapshot===null)pin();
  let pending=archiveRevision()!==revision;
  // An empty unfiltered conversation view has nothing to pin for reading yet.
  if(!force&&pending&&awaitingFirstConversation&&(recentKind()||thoughtView&&kind.value==='thought')&&[person,other,town,day,search].every(c=>!c.value)){pin();pending=false;}
  if(refresh.disabled!==!pending)refresh.disabled=!pending;
  const hideRefresh=defaultView&&!pending;
  if(refresh.hidden!==hideRefresh)refresh.hidden=hideRefresh;
  const stamp='archives|'+revision+'|'+page+'|'+JSON.stringify(params());
  if(!force&&stamp===inputStamp)return;inputStamp=stamp;
  const found=filterArchive(snapshot.rows,params(),keys).reverse();
  awaitingFirstConversation=(recentKind()||thoughtView&&kind.value==='thought')&&!found.length;
  const thoughts=found.filter(r=>r.outcome==='thought').length,actions=found.filter(r=>r.outcome==='action').length,lessons=found.filter(r=>r.outcome==='lesson').length,talks=found.length-thoughts-actions-lessons;
  count.textContent=talks+' échange'+(talks===1?'':'s')+(thoughts?' · '+thoughts+' pensée'+(thoughts===1?'':'s'):'')+(actions?' · '+actions+' action'+(actions===1?'':'s'):'')+(lessons?' · '+lessons+' formation'+(lessons===1?'':'s'):'')+' · '+snapshot.rows.length+' entrées en tout'+
   (snapshot.omitted?' · '+snapshot.omitted+' plus ancien(s) hors archive':'');
  replaceCards(found.slice(0,page),thoughtView&&kind.value==='thought'?'Aucune pensée non dite dans cette vue.':kind.value==='openai-talk'?'Aucune discussion OpenAI ne correspond à cette vue. Les échanges locaux se trouvent dans « Toutes les archives ».':recentKind()?(defaultView&&!person.value&&!other.value&&!town.value&&!day.value&&!search.value?'Aucune conversation à lire pour l’instant. Les nouveaux échanges apparaîtront ici.':'Aucune conversation ne correspond à ces filtres.'):snapshot.rows.length?(spokenOnly?'Aucun échange ne correspond à ces filtres.':'Aucun échange ni pensée ne correspond à ces filtres.'):(spokenOnly?'Aucun échange audible pour l’instant. Utilisez « Afficher les nouveautés » pour actualiser la lecture.':'Aucun échange ni pensée dans cette vue. La ville continue de vivre : utilisez « Afficher les nouveautés » pour actualiser la lecture.'));
  more.hidden=found.length<=page;
  more.textContent=thoughtView&&kind.value==='thought'?'Afficher les pensées précédentes':'Afficher les conversations précédentes';
 }
 function makeCards(rows){
  return rows.map(row=>{
   const card=el('article');card.className='observer-card';
   if(row.eventId)card.setAttribute('data-observation-event',row.eventId);
   const h=el('h3'),meta=el('small','Jour '+(Math.floor(row.minute/1440)+1)+' · '+formatTime(row.minute)+' · '+(venues[row.place]||row.place)+' · '+labels[row.outcome]+(row.origin==='openai'?' · OpenAI':''));
   (row.outcome==='thought'?(row.thoughts||[]).map(t=>t[0]):row.people).forEach((id,i)=>{
    if(i)h.append(document.createTextNode(' et '));
    if(!onProfile||!Object.hasOwn(names,id)){h.append(document.createTextNode(names[id]||id));return;}
    const link=el('button',names[id]);link.type='button';link.className='hint-button observer-profile';
    link.title='Voir la fiche de '+names[id];link.setAttribute('aria-label',link.title);
    link.onclick=()=>onProfile(id);h.append(link);
   });
   card.append(h,meta);
   const chapter=chapterInfo(row.beat)||longTalkInfo(row.beat);
   if(chapter)card.append(el('p',(chapter.part===2?'Ils reprennent cette discussion : ':chapter.long?'Conversation suivie : ':'Entre proches : ')+chapter.title));
   if(row.subject&&!chapter)card.append(el('p','Sujet : '+row.subject));
   if(row.group){
    card.append(el('p',groupHeading(row)));
    if(row.group.left.length)card.append(el('p','Départ avant la fin : '+row.group.left.map(id=>names[id]||id).join(', ')+'.'));
   }
   if(row.resume){
    const previous=row.resume, day=Math.floor(previous.minute/1440)+1;
    card.append(el('p','Reprise d’un échange interrompu · jour '+day+' à '+formatTime(previous.minute)+' · '+(venues[previous.place]||previous.place)));
    if(previous.topic)card.append(el('p','Sujet repris : '+previous.topic));
    if(previous.question)card.append(el('p','Dernière question en suspens : « '+previous.question+' »'));
   }
   if(row.context?.length){
    const box=el(defaultView?'details':'section');box.className='observer-context';
    box.append(el(defaultView?'summary':'h4',row.outcome==='thought'?'À ce moment-là':'Au début de l’échange'));
    for(const c of row.context){
     const detail=el('p');
     detail.append(el('strong',(names[c.id]||c.id)+' : '),document.createTextNode(observedActivity(c,venues)));
     box.append(detail);
    }
    card.append(box);
   }
   function addSection(label,entries,{think=false}={}){
    if(!entries?.length)return;
    const section=el('section');section.className=think?'observer-thoughts':'observer-spoken';
    section.append(el('h4',label));
    for(const [id,t] of entries){
     const p=el('p'),name=el('strong',(names[id]||id)+' : ');
     p.append(name,think?el('em',t):document.createTextNode(t));section.append(p);
    }
    card.append(section);
   }
   if(row.lesson){
    const {subject,artifact,verified}=row.lesson;
    card.append(el('h4',subject),el('p',verified?'Compétence vérifiée pendant le test indépendant.':'Examen non réussi : aucune compétence validée.'));
    addSection('Séance complète',row.lines);
    if(artifact)card.append(el('p',artifact.title+' · '+artifact.result));
   }else if(row.action){
    const block=el('p',row.action.label+' : '+row.action.text);block.className='observer-action';
    card.append(el('p','Après son échange avec '+(names[row.action.partner]||row.action.partner)+'.'),block);
   }else if(row.group){
    const timeline=el('div');timeline.className='observer-timeline';timeline.setAttribute('role','list');
    for(const [[id,text],i] of row.lines.map((line,i)=>[line,i])){
     const sound=row.group.turns[i],turn=el('article');turn.className='observer-turn';turn.setAttribute('role','listitem');
     const thought=row.turnThoughts?.[i];
     const speech=el('p');speech.className='observer-voice';speech.append(el('span','Parole : '),document.createTextNode(text));
     turn.append(el('h4',(names[id]||id)+' → '+(names[sound.to]||sound.to)));
     if(thought){const t=el('p');t.className='observer-thinking';t.append(el('span','Pensée : '),el('em',thought));turn.append(t);}
     turn.append(speech,el('small','Entendu par : '+sound.heardBy.map(id=>names[id]||id).join(', ')));
     timeline.append(turn);
    }
    card.append(timeline);
   }else if(row.turnThoughts||row.outcome==='thought'){
    const timeline=el('div');timeline.className='observer-timeline';timeline.setAttribute('role','list');
    const turns=row.outcome==='thought'?(row.thoughts||[]).map(([id,thought])=>({id,thought})):row.lines.map(([id,speech],i)=>({id,speech,thought:row.turnThoughts[i]}));
    for(const [index,{id,thought,speech}] of turns.entries()){
     const turn=el('article');turn.className='observer-turn';turn.setAttribute('role','listitem');turn.append(el('h4',names[id]||id));
     if(thought){const t=el('p');t.className='observer-thinking';t.append(el('span','Pensée : '),el('em',thought));turn.append(t);}
     if(speech){const t=el('p');t.className='observer-voice';t.append(el('span',(row.subject||chapter)&&row.outcome==='complete'&&index===turns.length-1?'Dernière réponse : ':'Parole : '),document.createTextNode(speech));turn.append(t);}
     timeline.append(turn);
    }
    card.append(timeline);
   }else{
    addSection('Pensées (fiction)',row.thoughts,{think:true});
    addSection('Paroles',row.lines);
   }
   return card;
  });
 }
 function replaceCards(rows,empty){
  const cards=makeCards(rows);
  if(!cards.length)cards.push(el('p',empty));
  const top=list.scrollTop,dialogTop=dialog.scrollTop;list.replaceChildren(...cards);list.scrollTop=top;dialog.scrollTop=dialogTop;
 }
 function collapseOptions(){
  if(!optionsBox?.open)return;
  // A focused mode button disappears with the details content. Keep keyboard
  // navigation in the dialog without changing the reader's scroll position.
  if(optionsBox.contains?.(document.activeElement))optionsBox.querySelector('summary')?.focus({preventScroll:true});
  optionsBox.open=false;
 }
 nowButton.onclick=()=>{if(queueCursor===null)startSession();if(mode==='courant')render(true);else setMode('courant');collapseOptions();};
 archiveButton.onclick=()=>{
  if(recentKind()||thoughtView&&kind.value==='thought')kind.value='';
  if(mode==='archives'){page=30;pin();render(true);}else setMode('archives');
  if(optionsBox)optionsBox.open=true;
 };
 if(aiButton)aiButton.onclick=()=>{
  person.value=other.value=town.value=day.value=search.value='';
  kind.value='openai-talk';page=30;
  if(mode==='archives'){pin();render(true);}else setMode('archives');
  collapseOptions();
  list.scrollTop=dialog.scrollTop=0;
 };
 if(thoughtButton)thoughtButton.onclick=()=>{
  person.value=other.value=town.value=day.value=search.value='';
  kind.value='thought';page=30;
  if(mode==='archives'){pin();render(true);}else setMode('archives');
  list.scrollTop=dialog.scrollTop=0;
 };
 nextButton.onclick=()=>{
  const nextIndex=shown.length;
  if(mode!=='courant'||!nextBatch())return;
  render();
  const target=list.children[nextIndex]?.querySelector?.('h3');
  if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});}
 };
 function reset(){page=30;render(true);}
 for(const c of [person,other,town,day])c.addEventListener('change',reset);
 kind.addEventListener('change',()=>{if(thoughtView)pin();reset();});search.addEventListener('input',reset);
 dialog.querySelector('.observer-reset').onclick=()=>{person.value=other.value=town.value=day.value=search.value=kind.value='';if(thoughtView)pin();reset();};
 function loadOlder(){
  if(!dialog.open||mode!=='archives'||more.hidden||!snapshot)return;
  if(!defaultView){page+=30;render(true);return;}
  const shownCount=page;
  page+=30;
  const rows=filterArchive(snapshot.rows,params(),keys).reverse();
  list.append(...makeCards(rows.slice(shownCount,page)));
  inputStamp='archives|'+revision+'|'+page+'|'+JSON.stringify(params());
  more.hidden=rows.length<=page;
 }
 more.onclick=loadOlder;
 if(defaultView&&typeof IntersectionObserver==='function'){
  const watchMore=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))loadOlder();},{root:dialog,rootMargin:'0px 0px 140px 0px'});
  watchMore.observe(more);
 }
 refresh.onclick=()=>{if(dialog.open&&mode==='archives'&&archiveRevision()!==revision){pin();render(true);list.scrollTop=dialog.scrollTop=0;}};
 exportButton.onclick=()=>{
  if(!snapshot)return;
  const rows=filterArchive(snapshot.rows,params(),keys).reverse();
  if(!rows.length){count.textContent=spokenOnly?'Aucun échange à exporter pour ces filtres.':'Aucun échange ni pensée à exporter pour ces filtres.';return;}
  const asText=entries=>entries.map(([id,t])=>(names[id]||id)+' : '+t).join('\n');
  const onlyThoughts=thoughtView&&kind.value==='thought';
  const body=rows.map(r=>{
   const title='Jour '+(Math.floor(r.minute/1440)+1)+' · '+formatTime(r.minute)+' | '+(venues[r.place]||r.place)+' | '+labels[r.outcome]+(r.origin==='openai'?' · OpenAI':'')+
    (r.subject?'\nSujet : '+r.subject:'')+
    (r.resume?'\nReprise · jour '+(Math.floor(r.resume.minute/1440)+1)+' · '+(venues[r.resume.place]||r.resume.place)+'\nSujet : '+r.resume.topic+(r.resume.question?'\nDernière question : '+r.resume.question:''):'')+
    (r.context?.length?'\n\n'+(r.outcome==='thought'?'À ce moment-là':'Au début de l’échange')+'\n'+asText(r.context.map(c=>[c.id,observedActivity(c,venues)])):'');
   if(r.group)return title+' · '+groupHeading(r)+'\n\n'+r.lines.map(([id,txt],i)=>{
    const turn=r.group.turns[i],thought=r.turnThoughts?.[i];return (names[id]||id)+' → '+(names[turn.to]||turn.to)+'\n'+(thought?'Pensée : '+thought+'\n':'')+'Parole : '+txt+' [entendu par '+turn.heardBy.map(id=>names[id]||id).join(', ')+']';
   }).join('\n')+(r.group.left.length?'\nDépart avant la fin : '+r.group.left.map(id=>names[id]||id).join(', '):'');
   if(r.lesson)return title+' · '+r.lesson.subject+'\n\n'+asText(r.lines)+'\n\n'+(r.lesson.artifact?.title||'')+' : '+(r.lesson.artifact?.result||'');
   if(r.action)return title+'\n'+(names[r.people[0]]||r.people[0])+' après son échange avec '+(names[r.action.partner]||r.action.partner)+' : '+r.action.text;
   if(r.turnThoughts)return title+'\n\n'+r.lines.map(([id,txt],i)=>(names[id]||id)+'\n'+(r.turnThoughts[i]?'Pensée : '+r.turnThoughts[i]+'\n':'')+'Parole : '+txt).join('\n\n');
   return title+(r.thoughts?.length?'\n\nPensées (fiction)\n'+asText(r.thoughts):'')+(r.lines.length?'\n\nParoles\n'+asText(r.lines):'');
  }).join('\n\n');
  const url=URL.createObjectURL(new Blob(['Observatoire · Néon Horizon\n'+(onlyThoughts?'Pensées fictives, non prononcées':spokenOnly?'Paroles et faits correspondant aux filtres de la vue de lecture':'Échanges et pensées correspondant aux filtres de la vue de lecture')+'\n\n'+body],{type:'text/plain; charset=utf-8'}));
  const a=el('a');a.href=url;a.download=onlyThoughts?'neon-horizon-pensees.txt':'neon-horizon-conversations.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),8000);
 };
 const jump=dialog.querySelector('.observer-jump');if(jump)jump.onclick=()=>{
  if(person.value){dialog.close();onJump?.(person.value);}else count.textContent='Choisissez un habitant dans le premier filtre.';
 };
 dialog.querySelector('.observer-follow').onclick=()=>{if(person.value){dialog.close();onGo(person.value);}else count.textContent='Choisissez un habitant dans le premier filtre.';};
 return {
  open(){
   if(dialog.open)return;
   if(defaultView){
    mode='archives';person.value=other.value=town.value=day.value=search.value='';kind.value='dialogue';page=30;
    if(optionsBox)optionsBox.open=false;
   }
   dialog.showModal();if(mode==='archives')pin();render(true);redrawThoughts();refreshTexts();list.scrollTop=dialog.scrollTop=0;
  },
  openFor(id){
   if(!Object.hasOwn(names,id))return;
   mode='archives';person.value=id;other.value=town.value=day.value=search.value=kind.value='';page=30;
   if(optionsBox)optionsBox.open=true;
   if(!dialog.open)dialog.showModal();
   pin();render(true);redrawThoughts();refreshTexts();list.scrollTop=dialog.scrollTop=0;
  },render,startSession
 };
}
function formatTime(m){return String(Math.floor(m%1440/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
