// Local, fictional activities. No payments, health advice, external reports or API calls.
export const PRODUCTS=[{id:'lentilles',name:'Lentilles des serres',cost:3,nutrition:5},{id:'pain',name:'Pain aux céréales',cost:2,nutrition:3},{id:'fruits',name:'Fruits du toit',cost:4,nutrition:4},{id:'soupe',name:'Soupe de légumes',cost:3,nutrition:4},{id:'eau',name:'Gourde filtrée',cost:1,nutrition:0}];
export function basketResult(ids=[]){const selected=PRODUCTS.filter(p=>ids.includes(p.id)),cost=selected.reduce((s,p)=>s+p.cost,0),nutrition=selected.reduce((s,p)=>s+p.nutrition,0);return {cost,nutrition,variety:selected.length,won:cost<=10&&nutrition>=12&&selected.length>=3};}
export function toggleCircuit(board,index){const next=board.map(Boolean);if(!Number.isInteger(index)||index<0||index>8)return next;for(const d of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const x=index%3+d[0],y=Math.floor(index/3)+d[1];if(x>=0&&x<3&&y>=0&&y<3)next[y*3+x]=!next[y*3+x];}return next;}
export function createCircuit(seed=1){let board=Array(9).fill(false);for(const i of [0,4,8,Math.abs(seed)%9])board=toggleCircuit(board,i);return board;}
export function memorySequence(seed=1,length=4){let s=(seed>>>0)||1;return Array.from({length:Math.max(1,Math.min(8,length))},()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return (s>>>16)%4;});}
export const QUIZ=[
 {question:'Une ville réutilise ses matériaux. Quel geste prolonge le plus un objet encore réparable ?',answers:['Le remplacer immédiatement','Le réparer et partager les pièces','Le stocker sans le regarder'],correct:1,why:'Réparer réduit le besoin de fabriquer un objet neuf. Le monde d’Aurora n’a pas supprimé les déchets.'},
 {question:'Deux voisins se souviennent différemment d’un événement. Que faire ?',answers:['Comparer leurs sources et accepter l’incertitude','Effacer le souvenir minoritaire','Décider que le premier a raison'],correct:0,why:'Les mémoires sont partielles. Recouper aide, sans rendre toute certitude possible.'},
 {question:'Pourquoi conserver un jardin en hauteur ?',answers:['Pour arrêter le temps','Pour nourrir, rafraîchir et offrir un lieu commun','Pour supprimer tous les transports'],correct:1,why:'Un espace peut avoir plusieurs usages. Il ne résout pas à lui seul les problèmes d’une ville.'},
 {question:'À qui devrait appartenir une trace intime de ta vie ?',answers:['Au premier passant','À une publicité','À toi, avec un choix explicite de partage'],correct:2,why:'C’est une valeur débattue dans ce monde fictif : la personne garde un choix sur ses traces.'}
];
const READINGS={bibliotheque:['Les villes ne meurent pas quand leurs tours s’effondrent. Elles meurent quand plus personne ne garde de place pour un inconnu. — Fragment du recueil Les seuils ordinaires.','Le droit à l’ombre permit aux habitants de refuser les écrans dans certaines rues. Certains y virent un progrès, d’autres une perte de sécurité. Le débat n’est pas clos.','Une réparation raconte deux histoires : celle de la panne et celle de la personne qui a choisi de garder l’objet.'],cinema:['L’Écho des jardins : une horticultrice entend, dans une serre abandonnée, les voix de ceux qui ont planté avant elle. Elle cherche leur origine.','Les Passagers immobiles : un conducteur de métro découvre que la même valise traverse la ville chaque jour sans propriétaire.','Un jour sans ciel : des voisins décident d’éteindre leurs façades pendant une nuit pour voir les étoiles. Tous ne sont pas d’accord.']};

// One bounded attempt per activity family. Menus and room access remain the host's
// responsibility; every meaningful change is saved before the next screen opens.
const ACTIVITY_LABELS={panier:'Panier équilibré',circuit:'Circuit réparé',memoire:'Mémoire lumineuse',ecole:'Atelier de l’école',musique:'Motif musical',bibliotheque:'Fragments lus',cinema:'Récits projetés',sport:'Coordination',laverie:'Laverie partagée',police:'Accueil de quartier',hopital:'Orientation des visiteurs',vetements:'Vestiaire circulaire',belvedere:'Belvédère',jardin:'Jardin partagé',visite:'Visite du lieu'};
const ATTEMPT_TYPES=['panier','circuit','memoire','ecole','musique'];
const SYMBOLS=['◈ Ambre','● Jade','▲ Azur','■ Rose'];
const MAX_COMPLETED=64;
const record=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
const integer=(value,max,fallback=0)=>Number.isFinite(value)?Math.max(0,Math.min(max,Math.floor(value))):fallback;
const labelFor=type=>Object.hasOwn(ACTIVITY_LABELS,type)?ACTIVITY_LABELS[type]:'Autre activité';
function venueType(venue){
 if(['epicerie','marche','cantine','boulangerie','cafe'].includes(venue))return 'panier';
 if(['electronique','fabrique','atelier','atelier_reversible'].includes(venue))return 'circuit';
 if(['jeux','sport'].includes(venue))return 'memoire';
 if(venue==='club_resonance')return 'musique';
 if(venue==='serre_semences')return 'jardin';
 return Object.hasOwn(ACTIVITY_LABELS,venue)?venue:'visite';
}
function cleanAttempt(type,value){
 const v=record(value),status=v.status;
 if(!['active','completed'].includes(status))return null;
 const bools=(list,length)=>Array.isArray(list)&&list.length===length&&list.every(x=>typeof x==='boolean');
 const symbols=list=>Array.isArray(list)&&list.length<=4&&list.every(x=>Number.isInteger(x)&&x>=0&&x<4);
 if(type==='panier'){
  if(!Array.isArray(v.selected)||v.selected.length>PRODUCTS.length||!v.selected.every(id=>PRODUCTS.some(p=>p.id===id))||new Set(v.selected).size!==v.selected.length)return null;
  const selected=[...v.selected];
  if(status==='completed'&&!basketResult(selected).won)return null;
  return {status,selected};
 }
 if(type==='circuit'){
  if(!bools(v.board,9)||!Number.isInteger(v.moves)||v.moves<0)return null;
  const won=v.board.every(x=>!x);
  if((status==='completed')!==won)return null;
  return {status,board:[...v.board],moves:integer(v.moves,9999)};
 }
 if(type==='memoire'){
  if(!symbols(v.sequence)||v.sequence.length!==4||!symbols(v.input)||!v.input.every((x,i)=>x===v.sequence[i]))return null;
  if(!['reveal','input','retry','completed'].includes(v.phase))return null;
  if(status==='completed'&&(v.phase!=='completed'||v.input.length!==4))return null;
  if(status==='active'&&(v.phase==='completed'||v.input.length>=4||(['reveal','retry'].includes(v.phase)&&v.input.length)))return null;
  return {status,sequence:[...v.sequence],input:[...v.input],phase:v.phase};
 }
 if(type==='ecole'){
  if(!Array.isArray(v.answers)||v.answers.length>QUIZ.length||!v.answers.every((x,i)=>Number.isInteger(x)&&x>=0&&x<QUIZ[i].answers.length))return null;
  if(!['question','feedback','completed'].includes(v.phase))return null;
  if(status==='completed'&&(v.phase!=='completed'||v.answers.length!==QUIZ.length))return null;
  if(status==='active'&&(v.phase==='completed'||(v.phase==='question'&&v.answers.length===QUIZ.length)||(v.phase==='feedback'&&!v.answers.length)))return null;
  return {status,answers:[...v.answers],phase:v.phase};
 }
 if(type==='musique'&&bools(v.notes,8)&&!(status==='completed'&&!v.notes.some(Boolean)))return {status,notes:[...v.notes]};
 return null;
}
function attemptSummary(type,t){
 if(!t)return 'Aucune tentative en cours.';
 if(type==='panier'){const r=basketResult(t.selected);return `${r.cost}/10 crédits fictifs · ${r.nutrition}/12 points · ${r.variety}/3 produits`;}
 if(type==='circuit')return `${t.moves} manipulation${t.moves===1?'':'s'} · ${t.board.filter(Boolean).length}/9 voyants encore allumés`;
 if(type==='memoire')return t.phase==='reveal'?'Séquence conservée, prête à mémoriser.':t.phase==='retry'?'Séquence conservée. Un nouvel essai est possible sans pénalité.':`${t.input.length}/4 signaux restitués dans le bon ordre`;
 if(type==='ecole'){const score=t.answers.filter((a,i)=>a===QUIZ[i].correct).length;return `${t.answers.length}/${QUIZ.length} questions répondues · ${score}/${QUIZ.length} réponses justes`;}
 return `${t.notes.filter(Boolean).length}/8 notes · motif : ${t.notes.map(n=>n?'●':'·').join(' ')}`;
}

export function createActivities({show,button,el,save,toast},saved={}){
 const completed=Object.fromEntries(Object.entries(record(saved?.completed)).filter(([k,v])=>k.length>0&&k.length<50&&!['__proto__','constructor','prototype'].includes(k)&&Number.isFinite(v)).slice(0,MAX_COMPLETED).map(([k,v])=>[k,integer(v,999)]));
 const attempts={},lastResults={};
 if(saved?.version===2)for(const type of ATTEMPT_TYPES){
  const t=cleanAttempt(type,record(saved.attempts)[type]);if(t)attempts[type]=t;
  const result=cleanAttempt(type,record(saved.lastResults)[type]);
  if(result?.status==='completed')lastResults[type]=result;else if(t?.status==='completed')lastResults[type]=cleanAttempt(type,t);
 }
 let sequenceSeed=integer(saved?.sequenceSeed,1000000),screen=0,audioBusy=false;
 const copyAttempts=states=>Object.fromEntries(Object.entries(states).map(([type,t])=>[type,cleanAttempt(type,t)]));
 const snapshot=()=>({version:2,completed:{...completed},sequenceSeed,attempts:copyAttempts(attempts),lastResults:copyAttempts(lastResults)});
 // Detached and double-clicked controls must not replay a completion or overwrite
 // a newer attempt. The supplied button still checks service and room access.
 function action(title,fn,description){const rendered=screen;return button(title,()=>{if(rendered!==screen)return;fn();},description);}
 function addRecap(b){
  const entries=Object.entries(completed).filter(([,count])=>count>0);
  if(!entries.length)return;
  const total=entries.reduce((sum,[,count])=>sum+count,0);
  b.append(el('p',`${total} activité${total===1?'':'s'} terminée${total===1?'':'s'} dans votre carnet.`,'activity-score'));
  const details=el('details'),list=el('ul');details.append(el('summary','Récapitulatif de mes activités'));
  for(const [type,count]of entries){const t=lastResults[type];list.append(el('li',`${labelFor(type)} : ${count}${t?' · Dernier résultat : '+attemptSummary(type,t):''}`));}
  details.append(list);b.append(details);
 }
 function heading(name){screen++;const b=show(name,'ACTIVITÉ LOCALE');b.append(el('p','Activité de fiction. Aucun achat, rendez-vous ou signalement réel.','muted'));addRecap(b);return b;}
 function recordCompletion(id){
  if(!Object.hasOwn(completed,id)&&Object.keys(completed).length>=MAX_COMPLETED){const removable=Object.keys(completed).find(key=>!Object.hasOwn(ACTIVITY_LABELS,key));if(removable)delete completed[removable];else return;}
  completed[id]=Math.min(999,(completed[id]||0)+1);
 }
 function finish(type,t,message){
  if(attempts[type]!==t||t.status==='completed')return false;
  t.status='completed';if(type==='memoire'||type==='ecole')t.phase='completed';
  lastResults[type]=cleanAttempt(type,t);recordCompletion(type);save();toast(message);return true;
 }
 function finishVisit(type,message){recordCompletion(type);save();toast(message);}
 function start(type){
  let t;
  if(type==='panier')t={status:'active',selected:[]};
  else if(type==='circuit'){sequenceSeed=sequenceSeed%1000000+1;t={status:'active',board:createCircuit(sequenceSeed),moves:0};}
  else if(type==='memoire'){sequenceSeed=sequenceSeed%1000000+1;t={status:'active',sequence:memorySequence(sequenceSeed,4),input:[],phase:'reveal'};}
  else if(type==='ecole')t={status:'active',answers:[],phase:'question'};
  else t={status:'active',notes:Array(8).fill(false)};
  attempts[type]=t;save();render(type);
 }
 function restartButton(type){return action(type==='circuit'?'Nouvelle réparation':type==='memoire'?'Une nouvelle séquence':type==='musique'?'Nouveau motif':'Recommencer',()=>start(type),'Remplace la tentative de ce type, sans effacer vos réussites.');}
 function result(type,t){
  const titles={panier:'Panier réussi',circuit:'Circuit rétabli',memoire:'Séquence réussie',ecole:'Atelier terminé',musique:'Motif conservé'};
  const b=heading(titles[type]);
  b.append(el('p',attemptSummary(type,t),'activity-score'));
  b.append(el('p',type==='panier'?'Vous avez trouvé un équilibre entre budget et variété. Aucun crédit du jeu n’a été dépensé.':type==='circuit'?'Alimentation stable. La réparation est terminée.':type==='memoire'?'La borne s’allume dans le bon ordre.':type==='ecole'?'L’atelier est terminé. Vous pouvez revoir vos réponses ci-dessous.':'Votre motif reste disponible après votre départ. Écouter à nouveau ne compte pas comme une nouvelle réussite.'));
  if(type==='ecole')t.answers.forEach((a,i)=>{b.append(el('h3',`${i+1}. ${QUIZ[i].question}`),el('p',`${a===QUIZ[i].correct?'✓':'○'} ${QUIZ[i].answers[a]}`),el('p',QUIZ[i].why,'muted'));});
  if(type==='musique')b.append(action('Écouter le motif',()=>playMusic(t)));
  b.append(el('p','Résultat déjà enregistré. Le consulter ne crée aucune récompense supplémentaire.','muted'),restartButton(type));
 }
 function renderBasket(t){
  const b=heading('Composer un panier'),r=basketResult(t.selected);
  b.append(el('p','Défi : atteindre 12 points d’équilibre avec au moins 3 produits, sans dépasser 10 crédits fictifs.'),el('p',attemptSummary('panier',t),'activity-score'));
  for(const p of PRODUCTS)b.append(action((t.selected.includes(p.id)?'✓ ':'')+p.name,()=>{t.selected=t.selected.includes(p.id)?t.selected.filter(id=>id!==p.id):[...t.selected,p.id];save();render('panier');},`${p.cost} crédits · ${p.nutrition} points`));
  if(r.won)b.append(action('Valider ce panier',()=>{finish('panier',t,'Panier équilibré réussi. Aucun argent réel dépensé.');render('panier');}));
  b.append(restartButton('panier'));
 }
 function renderCircuit(t){
  const b=heading('Réparer un circuit');b.append(el('p','Éteignez les neuf voyants. Chaque touche inverse sa lampe et ses voisines horizontales et verticales.'),el('p',attemptSummary('circuit',t),'activity-score'));
  const grid=el('div',null,'activity-grid');
  t.board.forEach((v,i)=>{const btn=action(`${i+1} · ${v?'allumé':'éteint'}`,()=>{t.board=toggleCircuit(t.board,i);t.moves=Math.min(9999,t.moves+1);if(t.board.every(x=>!x))finish('circuit',t,'Circuit rétabli.');else save();render('circuit');});btn.classList.toggle('lit',v);grid.append(btn);});
  b.append(grid,restartButton('circuit'));
 }
 function renderMemory(t){
  const b=heading(t.phase==='retry'?'Le signal a changé':'Mémoire lumineuse');
  if(t.phase==='retry'){b.append(el('p','Ce n’était pas le prochain symbole. La même séquence est conservée, vous pouvez réessayer sans pénalité.'),action('Réessayer',()=>{t.phase='reveal';save();render('memoire');}));}
  else if(t.phase==='reveal'){b.append(el('p','Mémorisez l’ordre des quatre signaux, puis masquez-le.'),el('p',t.sequence.map(i=>SYMBOLS[i]).join(' → '),'activity-score'),action('J’ai mémorisé',()=>{t.input=[];t.phase='input';save();render('memoire');}));}
  else{
   b.append(el('p',`Reproduisez la séquence : ${t.input.length}/4 signaux.`));const grid=el('div',null,'activity-grid');
   SYMBOLS.forEach((symbol,i)=>grid.append(action(symbol,()=>{if(i!==t.sequence[t.input.length]){t.input=[];t.phase='retry';save();}else{t.input.push(i);if(t.input.length===t.sequence.length)finish('memoire',t,'Les quatre signaux sont restitués.');else save();}render('memoire');})));b.append(grid);
  }
  b.append(restartButton('memoire'));
 }
 function renderQuiz(t){
  if(t.phase==='feedback'){
   const index=t.answers.length-1,q=QUIZ[index],b=heading(t.answers[index]===q.correct?'Une piste juste':'Une autre piste à considérer');
   b.append(el('p',attemptSummary('ecole',t),'activity-score'),el('p',q.why),action('Continuer',()=>{if(t.answers.length===QUIZ.length)finish('ecole',t,`Atelier terminé : ${t.answers.filter((a,i)=>a===QUIZ[i].correct).length}/${QUIZ.length}.`);else{t.phase='question';save();}render('ecole');}));return;
  }
  const index=t.answers.length,q=QUIZ[index],b=heading('Atelier de l’école');b.append(el('p',`Question ${index+1}/${QUIZ.length}`),el('h3',q.question));
  q.answers.forEach((a,i)=>b.append(action(a,()=>{t.answers.push(i);t.phase='feedback';save();render('ecole');})));b.append(restartButton('ecole'));
 }
 function playMusic(t){
  if(audioBusy){toast('Le motif est déjà en cours.');return;}
  if(!t.notes.some(Boolean)){toast('Activez au moins une note pour écouter votre motif.');return;}
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Audio){toast('Le son n’est pas disponible dans ce navigateur. Votre motif reste sauvegardé.');return;}
  let ctx;const rendered=screen,notes=[...t.notes];audioBusy=true;
  const close=()=>{try{const closing=ctx?.close();closing?.catch?.(()=>{});}catch{}audioBusy=false;};
  const fail=()=>{close();toast('Le son n’a pas pu démarrer. Votre motif reste sauvegardé.');};
  const play=()=>{
   if(attempts.musique!==t||screen!==rendered){close();return;}
   try{
    notes.forEach((v,i)=>{if(!v)return;const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+i*.22;o.frequency.value=[220,261.63,329.63,392][i%4];g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.06,at+.01);g.gain.exponentialRampToValueAtTime(.001,at+.18);o.connect(g);g.connect(ctx.destination);o.start(at);o.stop(at+.2);});
    setTimeout(close,2100);finish('musique',t,'Votre motif a été joué et conservé.');render('musique');
   }catch{fail();}
  };
  try{ctx=new Audio();if(ctx.state==='suspended')Promise.resolve(ctx.resume()).then(play,fail);else play();}catch{fail();}
 }
 function renderMusic(t){
  const b=heading('Composer huit pulsations');b.append(el('p','Activez des cases puis écoutez votre motif. Le son démarre uniquement avec votre bouton.'),el('p',attemptSummary('musique',t),'activity-score'));
  const grid=el('div',null,'activity-grid');t.notes.forEach((v,i)=>{const btn=action(`${i+1} · ${v?'note':'silence'}`,()=>{t.notes[i]=!t.notes[i];save();render('musique');});btn.classList.toggle('lit',v);grid.append(btn);});
  b.append(grid,action('Écouter le motif',()=>playMusic(t)),restartButton('musique'));
 }
 function render(type){const t=attempts[type];if(t.status==='completed')return result(type,t);if(type==='panier')renderBasket(t);else if(type==='circuit')renderCircuit(t);else if(type==='memoire')renderMemory(t);else if(type==='ecole')renderQuiz(t);else renderMusic(t);}
 function openAttempt(type){
  const t=attempts[type];if(!t){start(type);return;}
  const done=t.status==='completed',b=heading(done?'Votre résultat est conservé':'Reprendre votre activité ?');
  b.append(el('h3',labelFor(type)),el('p',attemptSummary(type,t),'activity-score'),el('p',done?'Cette tentative est terminée. Son résultat reste consultable, sans compter une seconde réussite.':'Votre tentative est conservée quand vous fermez cette fenêtre, quittez la pièce ou lorsque le service ferme. La reprise attend votre choix.'));
  b.append(action(done?'Voir le résultat':'Reprendre',()=>render(type)),action('Recommencer',()=>start(type),'Remplace uniquement cette tentative. Vos réussites précédentes sont conservées.'));
 }
 function reading(kind){
  const b=heading(kind==='cinema'?'Cinéma · courts récits':'Bibliothèque · fragments');
  (READINGS[kind]||READINGS.bibliotheque).forEach((text,i)=>b.append(action((kind==='cinema'?'Court récit ':'Fragment ')+(i+1),()=>{finishVisit(kind,'Une nouvelle histoire rejoint votre visite.');const c=heading(kind==='cinema'?'Récit projeté':'Couche du récit dépliée');c.append(el('p',text,'activity-story'),el('p',kind==='cinema'?'Projection textuelle interactive, pas un film vidéo.':'Fragment original affiché par un cadre prismatique. Les mots restent lisibles ; aucun souvenir personnel n’est aspiré.','muted'),action('Choisir une autre histoire',()=>reading(kind)));})));
 }
 function choice(venue){
  const content={laverie:['Laverie partagée','Choisissez le programme de ce vêtement fictif délicat.',['Cycle doux','Cycle chaud','Rinçage court']],police:['Accueil de quartier','Un objet fictif a été trouvé. Consultez les détails et choisissez comment le déposer.',['Déposer la gourde au guichet des objets trouvés','Lire le règlement du quartier']],hopital:['Hôpital des passerelles','Accueil fictif : orientation des visiteurs, salle d’attente et consultation des horaires. Aucun avis médical ni rendez-vous réel.',['Trouver l’espace visiteurs','Lire les horaires d’accueil']],vetements:['Vestiaire circulaire','Parcourez les tissus et choisissez une tenue pour une projection de style. La tenue du joueur n’est pas modifiée.',['Tissu réparé à coutures visibles','Manteau réfléchissant','Lin des serres']],belvedere:['Belvédère','La ville est visible derrière les vitrages. Prenez une pause, observez les façades et lisez leur histoire.',['Observer la ville','Lire la mémoire du quartier']]};
  const d=Object.hasOwn(content,venue)?content[venue]:['Lieu de vie','Prenez un moment pour explorer les objets du lieu.',['Observer les détails']],b=heading(d[0]);b.append(el('p',d[1]));
  for(const a of d[2])b.append(action(a,()=>{finishVisit(venueType(venue),'Activité notée dans votre visite.');const c=heading(a);c.append(el('p',venue==='laverie'?(a==='Cycle doux'?'Le tissu reste souple. Vous avez choisi le programme adapté.':'Le panneau recommande un cycle doux pour ce tissu délicat.'):venue==='police'?'Le guichet fictif garde les objets pendant trente jours. Rien n’a été envoyé à un vrai service.':venue==='hopital'?'Le plan indique un salon visiteurs au même étage. Cet espace du jeu ne fournit aucun soin.':venue==='vetements'?'Le miroir présente ce choix de matière. Il ne change ni votre apparence 3D, ni ce que les autres savent de vous.':venue==='belvedere'?'Des toits végétalisés côtoient des ateliers plus anciens. La ville a grandi par transformations successives, sans effacer toutes ses inégalités.':'Chaque objet porte les traces d’un usage.'),action('Retour aux activités',()=>open(venue)));}));
 }
 function open(venue){const type=venueType(venue);if(ATTEMPT_TYPES.includes(type))openAttempt(type);else if(['bibliotheque','cinema'].includes(type))reading(type);else choice(type);}
 function getVenueActivityStatus(venue){const type=venueType(venue),t=attempts[type],count=completed[type]||0;return {type,label:t?.status==='active'?'À reprendre · '+labelFor(type):t?.status==='completed'?'Terminé · '+labelFor(type):count>0?labelFor(type)+' · '+count+' activité(s) terminée(s)':labelFor(type),completed:count,state:t?.status||(count>0?'completed':'idle')};}
 return {open,snapshot,getVenueActivityStatus,get completed(){return {...completed};}};
}
