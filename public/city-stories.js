// Optional stories run on Aurora's clock. They do not own NPC schedules,
// movement, player relationships, mission state, or the network.
const edgeKey=(a,b)=>a<b?a+':'+b:b+':'+a;
const worldDay=m=>Math.floor(m/1440)+1;
const fold=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
export const CITY_STORIES=freeze([
 {id:'signal',title:'Le signal à contretemps',prompt:'Qu’est-ce qui s’est passé avec le panneau des commandes ?',terms:/panneau des commandes|panneau de la gare|signal a contretemps|date impossible|roue etalon|horloge de quai|tableau des commandes|registre du dep[oô]t/,
  beats:[{after:455,worker:'kael',place:'fabrique',kind:'work'},{after:760,worker:'orion',place:'gare',kind:'work'}],
  props:[
   {id:'quai',venue:'gare',label:'Tableau des commandes du dépôt',theme:'signal',states:[
    ['Deux dates alternent','Une date impossible clignote entre deux heures normales. Le registre ne confirme aucune remise de caisse à cette heure.'],
    ['Panneau fermé · essai','Le signal ordinaire est coupé pour l’essai. La plaque conserve l’ancien affichage, à côté du relevé indépendant. Une annotation demande si le collecteur du jardin produit le même défaut.'],
    ['Double affichage stable','Les heures du dépôt et celles du circuit d’essai sont maintenant séparées. Le relevé indépendant reste stable : le panneau ne suffit pas à dater un passage.']]},
   {id:'etalon',venue:'fabrique',label:'Banc d’essai de la roue étalon',theme:'signal',states:[
    ['Une roue, deux contacts','Malik a laissé une pièce et une fiche de test. La fiche ne contient encore aucun résultat.'],
    ['Impulsion doublée','Kaël a reproduit une impulsion parasite sur l’établi. Un contact a été isolé, mais il reste à refaire l’essai au dépôt.'],
    ['Contact remplacé','La roue défectueuse est conservée à côté de la neuve. Le même symptôme a disparu après le remplacement. Rien ici n’établit à lui seul l’origine de votre arrivée.']]}],
  cast:{
   malik:['Le panneau a affiché une date impossible. J’ai noté les chiffres, pas inventé leur sens.','J’ai laissé la roue à Kaël. Tant qu’il n’a pas refait le test, j’attends.','On m’a dit que ça tient. Je garde mon premier relevé : c’est ce que j’ai vu, même si je me suis trompé sur le pourquoi.'],
   kael:['Une date impossible ? Je commencerais par le contact, pas par un voyage dans le temps.','J’ai doublé l’impulsion sur l’établi. Je n’accuserai pas le dépôt avant l’essai là-bas.','C’était bien la roue du panneau. Ça n’explique pas chaque anomalie dans Aurora. Ni ce qui t’a amenée ici.'],
   orion:['J’avais une heure normale sur ma montre. Le panneau disait autre chose; les deux observations peuvent être vraies.','Je vais comparer les deux lectures pendant mon prochain quart. Une mesure seule, ça ne suffit pas.','Mon relevé est stable depuis la réparation. Compare le registre du dépôt à l’établi avant d’en tirer autre chose.']},
  scenes:[['malik','kael',0,'Le panneau des commandes a affiché une date impossible.','Avant de se faire peur, je vais regarder le contact.','Je te dépose la pièce à la Fabrique.'],['kael','malik',1,'J’ai reproduit le défaut sur l’établi.','Garde le relevé; on le compare au dépôt.'],['kael','malik',2,'La roue neuve tient. Je garde l’ancienne sur l’établi.','Garde aussi mon relevé. C’est le premier symptôme.']],
  comparison:'Le banc reproduit la panne et le dépôt confirme qu’elle cesse après réparation. La date affichée n’est pas une preuve sur votre arrivée.',
  choices:{public:'Laisser une correction publique au dépôt',quiet:'Conserver la comparaison dans mon carnet'}
 },
 {id:'eau',title:'La brume et les racines',prompt:'Qu’est-ce que vous avez changé au collecteur ?',terms:/brume et les racines|collecteur|filtre des racines|bac de semences|pollinisateurs du jardin/,
  beats:[{after:535,worker:'nami',place:'jardin',kind:'work'},{after:1740,worker:'hana',place:'jardin',kind:'work'}],
  props:[
   {id:'collecteur',venue:'jardin',label:'Collecteur de brume',theme:'water',states:[
    ['Réserve presque vide','Un indicateur ambré descend. Une trace blanche encercle la sortie du filtre, alors que le bac voisin reste humide.'],
    ['Deux récipients d’essai','Le filtre de gauche vient d’être rincé. Deux récipients côte à côte permettent de comparer les débits sans toucher aux plantations.'],
    ['Débit régulier','Le récipient d’essai et le niveau du réservoir remontent. La dérivation est réversible : ils pourront refaire le test à la prochaine sécheresse.']]},
   {id:'semences',venue:'marche',label:'Caisse de semences du marché',theme:'water',states:[
    ['Bacs en attente','Les bacs sont étiquetés, pas distribués. On préfère vérifier la réserve avant de promettre de l’eau aux voisins.'],
    ['Bac témoin mis de côté','L’étiquette distingue les pousses arrosées avec l’ancien filtre et le bac témoin. Deux jours de notes restent lisibles.'],
    ['Lots de semences disponibles','Un premier lot est ouvert au partage. Un bac témoin est conservé et une petite parcelle reste à l’écart pour les pollinisateurs.']]}],
  cast:{
   iris:['La plante flétrit, mais je ne vais pas arracher ce qui l’entoure par réflexe.','Nami teste le filtre. Je garde un bac témoin pour distinguer son effet de la météo.','Le niveau remonte. On a gardé le coin sauvage : réparer ne veut pas dire tout contrôler.'],
   nami:['Un bac se vide et l’autre non. Je soupçonne la sortie du collecteur.','Le débit change avec le rinçage, pas le capteur. J’ai comparé avec la roue étalon de Kaël : ce n’est pas la même panne.','Le débit tient depuis le réglage. Regarde quand même les bacs du marché : un bon chiffre ne dit pas ce qu’on a sauvé.'],
   hana:['Je vois encore des insectes près du bac humide. Je voudrais garder ce coin intact.','Laissons passer une nuit avant de conclure. Les insectes ne suivent pas nos tableaux.','Le lot est bon et les insectes sont toujours là. J’ai marqué les deux résultats, pas juste le chiffre du débit.'],
   finn:['Je garde les sachets fermés tant qu’on ne peut pas garantir l’eau.','J’ai mis à part le bac témoin. Les autres voisins pourront vérifier avec nous.','Les semences sont en caisse et j’ai remis des sachets sans condition. On garde un bac pour comparer la semaine prochaine.']},
  scenes:[['iris','hana',0,'La réserve baisse. Ne déplace pas le bac du bord, d’accord ?','D’accord. C’est encore plein de petits visiteurs.'],['nami','iris',1,'J’ai rincé la sortie. Le débit a changé tout de suite.','On garde quand même un bac témoin.'],['finn','iris',2,'Les premiers sachets sont prêts au marché.','Parfait. Garde-moi une étiquette pour le bac témoin.']],
  comparison:'Le filtre explique le manque d’eau; les notes de semences montrent que le jardin s’est rétabli sans sacrifier le coin des pollinisateurs.',
  choices:{public:'Ajouter le protocole du bac témoin à la caisse',quiet:'Garder mes observations dans mon carnet'}
 },
 {id:'table',title:'La dernière place',prompt:'Pourquoi il y a une chaise libre à la cantine ?',terms:/derniere place|chaise libre|table commune|place sans reservation|table des voisins/,
  beats:[{after:675,worker:'tao',place:'cantine',kind:'work'},{after:1810,worker:'vega',place:'place',kind:'work',follows:'eau'}],
  props:[
   {id:'table',venue:'cantine',label:'Table commune',theme:'table',states:[
    ['Toutes les places réservées','Les marques de réservation occupent la table. Une chaise pliée est posée de côté, derrière les porte-noms.'],
    ['Une chaise sans nom','Tao a déplié la chaise. Une marque amovible dit « Sans réservation »; le reste de la table fonctionne comme avant.'],
    ['Une place qui reste libre','La chaise d’essai reste en service. Un petit témoin annonce quand la place est libre, sans demander le nom de la personne.']]},
   {id:'avis',venue:'place',label:'Avis de la table des voisins',theme:'table',states:[
    ['Participation sur réservation','Le panneau affiche l’ancienne règle, ainsi qu’une remarque publique : « Et si on n’a pas de borne chez soi ? »'],
    ['Essai en cours à la cantine','Les voisins font l’essai avec une seule chaise. Ils demandent surtout si la place un peu cachée est facile à repérer.'],
    ['Avis mis à jour','L’avis explique comment trouver la chaise libre. Une note du jardin annonce les herbes du premier lot au repas partagé. Réserver ou venir à l’improviste reste possible.']]}],
  cast:{
   tao:['Je peux garder une chaise sans nom sans changer tout le service. On peut au moins essayer.','La chaise est dépliée. Quelqu’un s’y est assis sans que je lui demande son nom.','Je garde la chaise et une portion au chaud. Les herbes du jardin sont arrivées; je ne prends toujours pas les noms.'],
   alba:['Je veux que le premier repas reste facile pour quelqu’un qui ne connaît personne.','Je croyais que la chaise passerait inaperçue. On m’a surtout demandé comment savoir si elle est libre.','Le témoin est là. Ça suffit : on peut demander une place sans raconter sa vie.'],
   vega:['L’affiche ne parle que de réservation. À l’entrée, on ne peut pas deviner qu’il existe une autre option.','J’attends de voir si l’essai tient. Ensuite je peux rendre la place visible sur le panneau public.','J’ai changé l’avis. La règle tient sur une ligne, sans nom ni enregistrement.']},
  scenes:[['tao','alba',0,'Je déplie une chaise sans porte-nom ?','Oui. Et laisse-la visible depuis l’entrée.'],['alba','vega',1,'La chaise sert. Mais personne ne sait quand elle est libre.','Le panneau peut l’indiquer. Pas besoin de noter les noms.'],['alba','vega',2,'La chaise a été occupée deux fois ce midi.','Tant mieux. L’avis reste. Les noms, on n’en a pas besoin.']],
  comparison:'La chaise libre a d’abord été essayée à la cantine. L’avis public la rend repérable sans rendre la réservation obligatoire ni identifier les visiteurs.',
  choices:{public:'Laisser un mot pour les prochains arrivants',quiet:'Ne rien publier; garder ma note'}
 }
]);
export const CITY_PROPS=freeze(CITY_STORIES.flatMap(story=>story.props.map(prop=>({...prop,storyId:story.id}))));
const byStory=new Map(CITY_STORIES.map(s=>[s.id,s]));
const byProp=new Map(CITY_PROPS.map(p=>[p.id,p]));
const within=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
export function validateCityStories(state){
 if(!state||Object.keys(state).sort().join(',')!=='anchor,choices,feedback,heard,observed,overheard,version'||state.version!==1||!within(state.anchor,0,1e8))return false;
 if(!Array.isArray(state.observed)||state.observed.length>18||new Set(state.observed).size!==state.observed.length||
 !state.observed.every(k=>typeof k==='string'&&/^[a-z]+:[012]$/.test(k)&&byProp.has(k.split(':')[0])))return false;
 if(!Array.isArray(state.heard)||state.heard.length>60||new Set(state.heard).size!==state.heard.length||
 !state.heard.every(k=>typeof k==='string'&&/^[a-z]+:[012]:[a-z]+$/.test(k)&&Object.hasOwn(byStory.get(k.split(':')[0])?.cast||{},k.split(':')[2])))return false;
 if(!Array.isArray(state.overheard)||state.overheard.length>27||new Set(state.overheard).size!==state.overheard.length||!state.overheard.every(k=>{
  if(typeof k!=='string'||!/^[a-z]+:[012]:[012]$/.test(k))return false;
  const [id,stage,index]=k.split(':');return Number(index)<(byStory.get(id)?.scenes.find(x=>x[2]===Number(stage))?.length??3)-3;
 }))return false;
 const choices=state.choices, feedback=state.feedback;
 if(!choices||Array.isArray(choices)||!feedback||Array.isArray(feedback)||typeof choices!=='object'||typeof feedback!=='object')return false;
 return Object.keys(choices).every(id=>byStory.has(id)&&['quiet','public'].includes(choices[id])&&within(feedback[id],0,1e8))&&Object.keys(feedback).length===Object.keys(choices).length;
}
export function createCityStories({saved,minute=1100,planAt}={}){
 const anchor=within(Math.floor(minute),0,1e8)?Math.floor(minute):1100;
 const initial=validateCityStories(saved)?saved:{version:1,anchor,choices:{},feedback:{},observed:[],heard:[],overheard:[]};
 const observed=new Set(initial.observed),heard=new Set(initial.heard),overheard=new Set(initial.overheard),choices={...initial.choices},feedback={...initial.feedback};
 const calendar=new Map();
 for(const s of CITY_STORIES){
  let previous=initial.anchor;
  calendar.set(s.id,s.beats.map(beat=>{
   const from=Math.max(previous+90,initial.anchor+beat.after,beat.follows?(calendar.get(beat.follows)?.at(-1)??0)+30:0);let due=Infinity;
   if(typeof planAt==='function') for(let t=from;t<=from+2940;t+=5){const p=planAt(beat.worker,t);if(p?.kind===beat.kind&&p.place===beat.place){due=t+18;break;}}
   previous=due;return due;
  }));
 }
 const phase=(s,time)=>calendar.get(typeof s==='string'?s:s.id)?.filter(t=>time>=t).length||0;
 const compared=id=>byStory.get(id)?.props.every(p=>observed.has(p.id+':2'))??false;
 const stageProp=(p,time)=>{
  const stage=phase(p.storyId,time), [status,reading]=p.states[stage];
  const projected=choices[p.storyId]==='public'&&time>=feedback[p.storyId];
  const notice=projected?({signal:'Une note distingue à présent la panne du panneau d’un véritable relevé de passage.',eau:'La procédure du bac témoin est maintenant jointe aux notes de partage.',table:'Un mot invite les nouveaux venus à s’asseoir sans avoir à se présenter.'})[p.storyId]:'';
  return {id:p.id,storyId:p.storyId,venue:p.venue,label:p.label,theme:p.theme,stage,status,reading,notice};
 };
 function ask(npc,text,time,record=true){
  if(typeof text!=='string'||text.length>700)return null;
  const normalized=fold(text);
  const story=CITY_STORIES.find(s=>s.terms.test(normalized));
  if(!story)return null;
  const n=story.cast[npc];
  if(!n)return {id:story.id,text:'Je n’ai rien vu de mes propres yeux. Le mieux, c’est de demander à quelqu’un qui était sur place.',known:false};
  const stage=phase(story,time),key=story.id+':'+stage+':'+npc;
  if(record)heard.add(key);
  return {id:story.id,text:n[stage]+(choices[story.id]==='public'&&time>=feedback[story.id]&&stage===2?' J’ai vu ton ajout sur l’avis du quartier.':''),known:true};
 }
 const scenesByPair=new Map();
 for(const s of CITY_STORIES)for(const [first,second,p,...texts]of s.scenes){
  const key=edgeKey(first,second),id=s.id+':'+p,entry={id,arc:s.id,phase:p,
   lines:texts.map((text,i)=>({speakerId:i%2?second:first,listenerId:i%2?first:second,text})),delta:1};
  if(!scenesByPair.has(key))scenesByPair.set(key,[]);
  scenesByPair.get(key).push(entry);
 }
 function conversation(a,b,time){
  const entries=scenesByPair.get(edgeKey(a,b));
  return entries?.find(e=>phase(e.arc,time)===e.phase)||null;
 }
 return Object.freeze({
  atVenue:(venue,time)=>CITY_PROPS.filter(p=>p.venue===venue).map(p=>stageProp(p,time)),phase,conversation,ask,
  overhear(id,turn){
   if(typeof id!=='string'||!Number.isInteger(turn)||turn<0)return false;
   if(!/^[a-z]+:[012]$/.test(id))return false;
   const [story,p]=id.split(':'),scene=byStory.get(story)?.scenes.find(x=>x[2]===Number(p));
   if(!scene||turn>=scene.length-3)return false;
   const key=id+':'+turn;if(overheard.has(key))return false;overheard.add(key);return true;
  },
  suggestions:npc=>CITY_STORIES.filter(s=>s.cast[npc]&&(s.props.some(p=>[0,1,2].some(j=>observed.has(p.id+':'+j)))||[...heard,...overheard].some(k=>k.startsWith(s.id+':')))).map(s=>s.prompt),
  inspect(id,time){const p=byProp.get(id);if(!p)return null;const view=stageProp(p,time);observed.add(id+':'+view.stage);return view;},
  choose(id,choice,time){
   if(!compared(id)||choices[id]||!['quiet','public'].includes(choice)||!Number.isFinite(time))return false;
   choices[id]=choice;
   // The next day's notice run, not an instant rewrite of a resident's schedule.
   feedback[id]=Math.min(1e8,Math.floor(time/1440)*1440+1440+9*60);
   return true;
  },
  notebook(time){
   return CITY_STORIES.map(s=>{
    const artifacts=s.props.flatMap(p=>[0,1,2].filter(j=>observed.has(p.id+':'+j)).map(j=>({id:p.id,venue:p.venue,title:p.label,stage:j,status:p.states[j][0],text:p.states[j][1]})));
    const reports=[...heard].filter(k=>k.startsWith(s.id+':')).map(k=>{const [,step,npc]=k.split(':');return {npc,stage:Number(step),text:s.cast[npc][Number(step)]};});
    const fragments=[...overheard].filter(k=>k.startsWith(s.id+':')).map(k=>{const [,p,i]=k.split(':').map((v,n)=>n?Number(v):v),scene=s.scenes.find(x=>x[2]===p);return {npc:scene[i%2],stage:p,text:scene[i+3]};});
    return {id:s.id,title:s.title,fragments,props:s.props.map(p=>({venue:p.venue,label:p.label})),artifacts,reports,comparison:compared(s.id)?s.comparison:null,choices:s.choices,choice:choices[s.id]||null,
     posted:choices[s.id]==='public'&&time>=feedback[s.id],postingDay:feedback[s.id]===undefined?null:worldDay(feedback[s.id])};
   }).filter(s=>s.artifacts.length||s.reports.length||s.fragments.length);
  },
  snapshot:()=>({version:1,anchor:initial.anchor,choices:{...choices},feedback:{...feedback},observed:[...observed],heard:[...heard],overheard:[...overheard]})
 });
}
