import {marksPrivateAside,recentPublicObjectTalk} from '../world-observation.mjs';
import {npcOverseerReference} from '../lore.mjs';
import {buildRelationContinuity,livingThreadIndex,validLivingThread,validSharedMove,verifiedSharedMove} from './relation-continuity.js';
import {longTalkInfo,longNeighbourScene,isAvailableForTalk} from './long-neighbour-scenes.js';
import {chapterInfo,closeNeighbourScene} from './close-neighbour-scenes.js';
import {AMBIENT_EXCHANGES} from './ambient-dialogue.js';
import {residentDrives} from './city-outings.js';
import {concreteNeighbourTopics,groundedEverydayLines,shortNeighbourDeferral,stageNeighbourMeeting,contextualNeighbourLines,civilianDrive,neighbourSubject} from './neighbour-topics.js';

export const SOCIAL_MAX_TIES=96;
export const SOCIAL_MAX_BUBBLES=2;
export const SOCIAL_MAX_HISTORY=1200;
export const SOCIAL_MAX_LONG_TURNS=24;
export const SOCIAL_MAX_PENDING=24;
const resumeAge=2880;
const fullDialogueBudget=7200;
const MAX_PER_ROOM=2, MAX_ACTIVE=12;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const hash=str=>{let h=2166136261;for(const c of str)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const keyFor=(a,b)=>a<b?a+':'+b:b+':'+a;
const calendarFriendKey=key=>typeof key==='string'&&key.length<=90&&/^\d+:friend-[a-z]+:[a-z]+(?:\|visit)?(?:\|agenda-[a-z_]+)?$/.test(key);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function socialScene(location){
 if(!location)return 'street';
 if(location.type!=='venue'||!location.buildingId||!location.venueId)return null;
 return location.buildingId+':'+location.venueId;
}
// Two actual station witnesses in a public room, never a plan alone.
const witnessedFriendVenue=Object.freeze({'axel:orion':'epicerie','lyra:selene':'observatoire','oscar:tao':'place'});
export function scheduledFriendMeetingWitness(a,b,place,witness,clear){
 if(!a?.id||!b?.id||a.id===b.id)return false;
 const key=keyFor(a.id,b.id);
 const relocated=a.plan?.calendarVenue===place&&b.plan?.calendarVenue===place;
 if((!Object.hasOwn(witnessedFriendVenue,key)||witnessedFriendVenue[key]!==place)&&!relocated||
    a.plan?.meetingId!==key||b.plan?.meetingId!==key||a.plan.kind!=='social'||b.plan.kind!=='social'||
    a.plan.companionId!==b.id||b.plan.companionId!==a.id||a.plan.place!==place||b.plan.place!==place||a.plan.key!==b.plan.key)return false;
 const x=witness(a.id),y=witness(b.id);
 if(!x?.actor||!y?.actor||!x.layout||!y.layout||x.view.loc?.venueId!==place||y.view.loc?.venueId!==place||
   x.view.loc.buildingId!==y.view.loc.buildingId||x.view.floor!==y.view.floor||x.actor.plan?.key!==a.plan.key||y.actor.plan?.key!==b.plan.key||
   x.actor.activityStationId===y.actor.activityStationId||Math.hypot(x.actor.x-y.actor.x,x.actor.z-y.actor.z)>1.7)return false;
 if(![x,y].every(w=>w.layout.activityStations.some(s=>s.id===w.actor.activityStationId&&s.kinds.includes('friend-chat')&&
   Math.hypot(s.x-w.actor.x,s.z-w.actor.z)<=.28)))return false;
 return clear(x.actor,y.actor,x.layout.colliders)===true;
}
export function groceryFriendMeetingWitness(a,b,place,witness,clear){return place==='epicerie'&&scheduledFriendMeetingWitness(a,b,place,witness,clear);}
// Local first conversations for real, reciprocal calendar visits. Longer
// subjects do not claim that an idea was completed or grant items/rewards.
const friendDialogue=Object.freeze({
 'lyra:selene':{place:'observatoire',scenes:[
  ['Une pause à l’Observatoire','selene',[
   'Ça te va si on reste ici un peu sans parler de boulot ?',
   'Oui. J’avais envie de te voir, pas de faire un autre relevé.',
   'Tant mieux. Moi, quand j’ai la tête pleine, j’ai tendance à me remettre à dessiner au lieu de décrocher.',
   'On peut juste prendre une pause. Si t’as envie de me montrer un dessin un autre jour, j’aimerais ça.'
  ]]
 ]},
 'axel:orion':{place:'epicerie',scenes:[
  ['Les repères du dépôt','axel',[
   'Sur les chariots, j’écoute ce qui change d’une roue à l’autre. Toi, à l’arrivée d’un taxi, c’est quoi ton premier repère ?',
   'Le balisage. Si deux lumières se confondent de loin, je ralentis plutôt que de deviner.',
   'Ça fait du sens. Un bruit qui change me dit plus de choses qu’un bruit juste plus fort.',
   'C’est pareil pour moi : j’ai besoin d’un repère qui se distingue du reste.'
  ]],
  ['Une liaison entre les tours','orion',[
   'J’aimerais rouvrir une liaison entre les tours pour ceux qui finissent tard. Pas seulement pour gagner du temps.',
   'Commence par une seule traversée. Après une nuit de travail, je veux savoir où attendre sans devoir chercher.',
   'Je dessine des animaux sur de vieilles cartes pour le plaisir. Faudrait que mes plans de navette soient aussi faciles à lire.',
   'Teste le plan avec quelqu’un qui ne connaît pas le trajet. Filmer la navette ne te dira pas où cette personne hésite.',
   'Bonne idée. Je lui demande où elle irait avant de lui expliquer le plan.',
   'Et moi, je garde mon obsession des vibrations pour les chariots. On n’a pas besoin de régler les deux d’un coup.'
  ]]
 ]},
 'jade:nova':{place:'cafe',scenes:[
  ['Une maison pour les souvenirs','nova',[
   'J’aimerais ouvrir une maison des mémoires. Quand quelqu’un entre, il n’est pas obligé de raconter quoi que ce soit.',
   'Fais une entrée où deux personnes peuvent se croiser sans se frôler. Sur une passerelle, ça change tout.',
   'C’est pour ça que j’aime dessiner à partir des souvenirs. Le passage des Lucioles vient d’un rendez-vous sous la pluie.',
   'Moi, je voudrais relier deux terrasses isolées. Ce qui me plaît, c’est quand un détour ne s’impose plus à personne.',
   'Sur ma première maquette, je vais laisser une place pour regarder sans avoir à se mêler aux autres.',
   'Et je marcherais dans la maquette avant de choisir le revêtement. Si on bloque au seuil, le reste n’aidera pas.'
  ]]
 ]},
 'oscar:tao':{place:'place',scenes:[
  ['Après le quart','tao',[
   'Tu prends une minute avec moi ou tu rentres tout de suite ?',
   'Je reste un peu. Ça me fait du bien de plus être derrière le comptoir.',
   'Moi aussi. On peut se jaser sans décider du menu de demain.'
  ]],
  ['Un café à la portée du quartier','tao',[
   'Je rêve d’un repas de quartier sans gaspillage. Si je fais une grosse recette, je veux savoir qui va vraiment en manger.',
   'Moi, je voudrais que mon café soit accessible même à quelqu’un qui ne peut pas se payer une deuxième tasse.',
   'Dans ce cas je testerais de petites quantités. Une portion claire vaut mieux qu’un menu immense qu’on ne peut pas refaire.',
   'J’aime essayer une mouture juste pour le goût. Mais je change seulement la mouture, pas l’eau en même temps.',
   'Garde une tasse de référence. Si on change tout, on ne sait jamais ce qui a rendu le café meilleur.',
   'Oui. Et avant de faire joli, je veux être capable de dire le prix sans hésiter.'
  ]]
 ]},
 'ada:freya':{place:'bibliotheque',scenes:[
  ['Les traces de l’ancienne gare','ada',[
   'J’aimerais reconstituer la mémoire de l’ancienne gare. Je ne veux pas remplir les trous juste pour faire une belle histoire.',
   'Tu peux montrer ce qui manque. Quand j’explique le climat, une année sans mesure n’est pas une année sans changement.',
   'C’est peut-être ce qui me plaît dans les archives : deux souvenirs d’un même lieu ne se contredisent pas toujours.',
   'Je ferais deux colonnes : ce que la personne se rappelle et ce qu’on peut dater.',
   'Je veux essayer avec une seule histoire, avant de demander du temps à tout le quartier.',
   'Je peux lire la première fiche. Si je dois relire pour savoir ce qui est certain, c’est le texte qu’on reprend.'
  ]]
 ]}
});
export function conversationInitiative(n){
 const trait=String(n?.personality||n?.profile?.personality||'').normalize('NFD').replace(/\p{M}/gu,'');
 const drive=residentDrives(n);
 return clamp(drive.sociability+(/bavard|sociab|extravert|affable/i.test(trait)?10:0)-(/reserv|introvert|discret/i.test(trait)?18:0),0,100);
}
const contextKind=new Set(['moving','meal','meal_break','work','work_slot','social','leisure','errand','present']);
const contextPlace=p=>typeof p==='string'&&/^[a-z_]{1,40}$/.test(p);
const contextText=(s,limit)=>typeof s==='string'?s.replace(/\s+/g,' ').trim().slice(0,limit):'';
function contextAtStart(n,place){
 const p=n.plan,target=contextPlace(p.place)?p.place:'';
 const moving=place==='street'&&!!(n.walking||n.route?.length);
 const meal=p.kind==='meal';
 const atTask=place!=='street'?place===target:!!p.outdoor&&n.destination&&distance(n,n.destination)<2;
 const kind=moving?'moving':meal?(n.lastMealKey===p.key?'meal':'meal_break'):
   p.kind==='work'&&!atTask?'work_slot':contextKind.has(p.kind)?p.kind:'present';
 // Not being in transit is not enough to claim that a planned task is
 // happening. Only display the task when the person is at its actual place.
 const detail=atTask&&!meal&&!moving&&!npcOverseerReference(p.label)?contextText(p.label,82):'';
 return {id:n.id,kind,at:place,target:moving?target:'',detail};
}
function eligible(n){
 return n?.plan&&!n.held&&!n.busy&&!n.sleeping&&n.canTalk!==false&&!['rest','hygiene','sleep'].includes(n.plan.kind);
}
// Reading time follows the line and the speaker, not a single metronome.
function polishedTurnDuration(text,speaker){
 const pace=hash(speaker)%7*.09;
 return clamp(1.35+text.length/20+pace+(/[?!…]$/.test(text)?.25:0),1.65,6.75);
}
function personality(n){
 const s=n.personality||'';
 if(/méthodi|précis|scepti|rigour|pragmati|analyt|méticul|perfectionni/i.test(s))return 'exact';
 if(/drôl|taquin|joueu|sarcas|moqueu|espièg|humour|rieurs/i.test(s))return 'play';
 if(/douce|patient|calme|sensible|réserv|introvert|discr/i.test(s))return 'soft';
 return 'direct';
}
const urgent=n=>n.energy<24||n.hunger>80||n.toilet>75;
export function streetPauseSpace(a,b,actors=[],obstacles=[]){
 // The promenade has walking lanes; step off them before holding a chat.
 // Always keep zebra crossings and narrow points free, even if no one is
 // behind them at this instant.
 return [a,b].every(n=>Math.abs(n.x)>=6.55&&[24,-10,-45,-80,-101].every(z=>Math.abs(n.z-z)>2.2)&&
  !actors.some(o=>o.id!==a.id&&o.id!==b.id&&distance(o,n)<2.7)&&
  !obstacles.some(o=>Math.abs(o.x-n.x)<o.w/2+.75&&Math.abs(o.z-n.z)<o.d/2+.75));
}
function roomToStop(a,b){
 return !(a.trafficWait>.3||b.trafficWait>.3||a.detourCooldown>0||b.detourCooldown>0)&&distance(a,b)<2.55&&Math.sign(a.x)===Math.sign(b.x)&&[a,b].every(n=>
  Math.abs(n.x)>=3.65&&!n.held&&['leisure','social','errand'].includes(n.plan?.kind)&&!urgent(n));
}
function pressured(n){return urgent(n)||n.plan.kind==='work'&&(n.plan.communityDuty||n.plan.serviceInterior);}
const publicPauseKinds=new Set(['leisure','social','meal']);
function idleSocialReady(n){
 return eligible(n)&&publicPauseKinds.has(n.plan.kind)&&!n.plan.serviceInterior&&!n.plan.communityDuty&&
  !n.walking&&!n.route?.length&&!n.motionQueued&&!(n.trafficWait>.3)&&!(n.detourCooldown>0)&&
  !['entering','arriving','moving','leaving','exiting','queued-entry','queued-exit','settling'].includes(n.motionPhase)&&
  !['entering','arriving','moving','leaving','exiting','queued-entry','queued-exit','settling'].includes(n.streetTransitionPhase)&&!urgent(n);
}
function canChatBetweenTasks(n,place){
 const p=n.plan;
 return eligible(n)&&p.kind==='work'&&p.place===place&&
  !p.serviceInterior&&!p.communityDuty&&!p.foodDuty&&!p.waterDuty&&!p.expansionSite&&!p.careerDuty&&
  !n.walking&&!n.route?.length&&!n.motionQueued&&!stuckWorkPhase(n)&&!urgent(n);
}
function stuckWorkPhase(n){
 return ['entering','arriving','moving','leaving','exiting','queued-entry','queued-exit','settling'].includes(n.motionPhase)||
  ['entering','exiting'].includes(n.streetTransitionPhase)||n.trafficWait>.3||n.detourCooldown>0;
}
function initiativeFor(n){
 const temperament={curiosity:.30,initiative:.24,observation:.10,reserve:-.10}[civilianDrive(n)];
 return temperament+(n.plan.kind==='social'?.14:0)+(n.energy<42?-.12:0)+(n.social<42?.08:0);
}
/** Chance during one genuine, clear co-presence opportunity, not per frame. */
export function publicChatInterest(a,b,{place,clear=true,relation,tie,distance:gap}={}){
 if(!place||place==='home'||!clear||!idleSocialReady(a)||!idleSocialReady(b)||
  !(gap>=0&&gap<=(place==='street'?2.55:3.6)))return null;
 const affinity=clamp((tie?.affinity||0)*.018,-.18,.13);
 const friendship=Math.max(relation?.friendship||0,relation?.love||0);
 const familiarity=clamp(friendship*.004,0,.30)+(tie?.count>0?.04:0)+affinity;
 const tension=clamp(Math.max(relation?.enmity||0,relation?.rivalry||0)*.008,0,.40);
 const ia=initiativeFor(a),ib=initiativeFor(b);
 const chance=clamp(.31+Math.max(ia,ib)+Math.min(ia,ib)*.5+familiarity-tension+(gap<=2?.08:0),.04,.94);
 const first=ia===ib?null:ia>ib?a.id:b.id;
 return {first,chance};
}
// Local, low-stakes dialogue about where both residents actually are.
// These replies express a preference, not a purchase, promise or event.
const nearbyTopics={
 street:[
  ['Tu préfères marcher par la grande avenue ou prendre les petites rues ?','Les petites rues. J’aime mieux avancer sans avoir à me faufiler.','Moi, c’est sur l’avenue que je me repère le mieux.'],
  ['Tu trouves qu’il y a assez d’endroits pour faire une pause dehors ?','Pas toujours. J’aime mieux quand on peut s’arrêter sans bloquer le passage.','Oui. Une place où on peut se parler sans gêner personne, ça change tout.']],
 cafe:[
  ['Tu prends ton café pour le goût ou surtout pour la pause ?','Pour la pause. J’aime mieux le boire tranquillement.','Moi, c’est l’odeur du café qui me donne envie de rester.'],
  ['Tu préfères une table un peu à l’écart ou près de l’entrée ?','À l’écart, si je veux prendre le temps de parler.','Oui, près de l’entrée, je regarde tout le monde passer.']],
 public:[
  ['Quand t’as quelques minutes de libre, tu préfères rester ici ou te promener ?','Ça dépend. Des fois, rester sur place fait vraiment du bien.','Je comprends. On n’a pas toujours besoin de remplir la pause.'],
  ['Tu trouves ça plus facile de parler quand on marche ou quand on s’arrête ?','Quand on s’arrête. Je peux vraiment écouter.','Moi, je trouve mes mots plus facilement en marchant.']]
};
// Each row is a small public moment. Replies may decline, joke, disagree,
// or simply end it. None of these turns commits a meeting or action.
const CASUAL_SOCIAL=[
 {topic:'La fin de semaine',say:['Tu fais quoi de bon en fin de semaine ?', 'Rien de prévu. J’irais bien marcher, si ça te tente.', 'Peut-être. Ça dépend à quelle heure je sors du lit.']},
 {topic:'Une pause dehors',say:['Un tour dehors après ? Juste pour prendre l’air.', 'Bof, pas ce soir. J’ai envie de rentrer tôt.', 'Correct. Une autre fois.']},
 {topic:'Le café',place:'cafe',say:['Tu prends toujours ton café noir ?', 'Seulement quand j’ai oublié de demander du lait.', 'Ah. Moi qui te pensais fidèle à tes principes.']},
 {topic:'Choisir un film',say:['Si tu choisis le film, pas un de trois heures, hein.', 'Deux heures cinquante-neuf, ça compte ?', 'Non.']},
 {topic:'Un détour',say:['Je prendrais bien le chemin long pour rentrer.', 'Le chemin long, toi ? T’essaies pas juste de repousser le ménage ?', 'Les deux peuvent être vrais.']},
 {topic:'Un moment tranquille',say:['Ça fait du bien de rien avoir à dire deux secondes.', 'Ouais.']},
 {topic:'Un jeu entre amis',say:['Un petit jeu après, ça te tente ?', 'Pas si tu comptes les points sur tout.', 'Même pas les miens.']},
 {topic:'Une chanson en tête',say:['T’as déjà eu un refrain pris dans la tête sans savoir d’où il vient ?', 'Oui, pis des fois le pire c’est que j’aime même pas la chanson.', 'Voilà. C’est exactement ça.']},
 {topic:'La dernière bouchée',place:'cantine',say:['Toi aussi tu gardes la meilleure bouchée pour la fin ?', 'Non. J’ai pas cette patience-là.', 'C’est honnête.']},
 {topic:'Le jour de congé',say:['Une matinée sans alarme, c’est sous-estimé.', 'Tu dis ça comme si t’avais l’intention de répondre à mon texto demain matin.', 'Demain matin, c’est un bien grand mot.']},
 {topic:'Un peu de lecture',place:'bibliotheque',say:['Tu finis même les livres que t’aimes pas ?', 'Plus maintenant. J’ai déjà assez de choses à finir.']},
 {topic:'Marcher sans but',say:['Tu préfères te promener sans but ou savoir où tu vas ?', 'Sans but, tant que c’est pas toi qui décides quand on fait demi-tour.', 'D’accord, je garde ça pour moi.']}
];
// Small ordinary topics for a real repeat visit, with no claimed object,
// event, purchase or future commitment. Keep the last few visits distinct.
const REPEAT_FRIEND_TOPICS=CASUAL_SOCIAL.filter(r=>
 ['La fin de semaine','Choisir un film','Un moment tranquille','Une chanson en tête','Marcher sans but'].includes(r.topic));
const BONDED_SOCIAL={
 couple:[
  {topic:'Le souper',say:['On fait quoi pour souper ?', 'Quelque chose qui salit juste une casserole.', 'Ça me va.'],linger:['Si ça reste simple, j’aurai encore un peu de jus après.', 'Tant mieux. On n’est pas obligés de remplir la soirée.']},
  {topic:'Une soirée à deux',say:['Ça te tente de rester tranquilles ce soir ?', 'Oui. Pas besoin de faire un programme avec ça.', 'Parfait.']},
  {topic:'Un rythme à deux',say:['T’as l’air d’avoir besoin d’une pause.', 'Un peu. Reste avec moi deux minutes ?', 'Bien sûr.']},
  {topic:"Un peu de calme",move:"boundary",say:["J’ai la tête pleine. Ça te dérange si on se parle plus tard ?", "Non. Prends ton temps."]},
  {topic:"Choisir pour deux",move:"disagree",say:["Pas encore un film choisi à deux où juste toi décides.", "OK, à ton tour. Je garde mon droit de grimacer."]},
  {topic:"Prendre deux minutes",move:"offer",say:["Tu veux que je reste ou tu veux être tranquille ?", "Reste, mais laisse-moi décrocher un peu."]}],
 close_friends:[
  {topic:'Les vieilles habitudes',say:['Je te laisse choisir le chemin, mais pas les raccourcis.', 'Tu vas me reparler de ça combien de temps ?', 'Aussi longtemps que ça me fait rire.']},
  {topic:'Sans se forcer',say:['Je suis pas de grande conversation aujourd’hui.', 'Parfait, moi non plus. On n’est pas obligés de se divertir.']},
  {topic:'Le film de trop',say:['Pas un autre film que tu vas m’expliquer avant la fin.', 'Je peux attendre le générique.', 'T’as pas dit que t’allais te retenir.'],linger:['Bon, pis si je me tais, tu veux qu’on en parle après ?', 'Oui. C’est le fun de comparer, juste pas pendant le film.']},
  {topic:"Le droit de chialer",move:"offer",say:["Tu veux mon avis ou juste chialer deux minutes ?", "Juste chialer. Après, tu peux rire de moi."]},
  {topic:"Ne pas insister",move:"boundary",say:["Là, t’insistes. Laisse-moi finir.", "OK. Je t’écoute."]},
  {topic:"Le choix du film",move:"tease",say:["Je veux choisir le film au complet cette fois.", "Même le bout où tu t’endors ?", "Surtout ce bout-là."]}],
 dating:[
  {topic:'Une autre fois',move:'invite',say:['Un tour dehors ensemble, ça te dirait un de ces jours ?', 'Oui, mais là je prendrais un peu de temps pour moi.']},
  {topic:'Pas de pression',move:'boundary',say:['On peut garder ça simple, hein ?', 'Oui. Ça m’arrange aussi.']},
  {topic:'Un film, peut-être',move:'casual',say:['J’aurais envie de voir un film pas trop sérieux.', 'Ah, moi aussi. Juste pas un truc d’horreur.']}],
 familiar:[
  {topic:'Des envies différentes',say:['Tu serais plus cinéma ou marche, ce soir ?', 'Marche. J’ai déjà assez regardé des écrans.', 'Ouais, je comprends.'],linger:['Je prendrais une rue tranquille, pas la grande avenue.', 'Ça, ça me tente déjà plus.']},
  {topic:'Garder ça simple',say:['Un truc tranquille, ça me dirait.', 'Pareil. Pas besoin d’organiser la soirée au complet.']},
  {topic:"Un truc improvisé",move:"invite",say:["Je ferais bien un tour dehors. Tu viens ?", "Pas tout de suite. J’ai besoin de cinq minutes."]},
  {topic:"Une recommandation",move:"offer",say:["Si tu veux une suggestion de film, j’en ai une.", "Tant que c’est pas trois heures de suite."]},
  {topic:"Pas le même avis",move:"disagree",say:["Pour moi, marcher ici le soir, c’est mieux.", "Moi je trouve qu’on voit rien. Donne-moi le matin."]}],
 colleague:[
  {topic:'Après le quart',say:['Quand tu sors d’ici, t’as encore de l’énergie pour voir du monde ?', 'Ça dépend des jours. Aujourd’hui, je pense que non.', 'Même affaire.']},
  {topic:'Une vraie pause',say:['On se donne deux minutes sans parler du boulot ?', 'Oui. Une vraie pause, pour une fois.']},
  {topic:"Décrocher",move:"boundary",say:["On peut parler de n’importe quoi sauf du boulot ?", "Oui. Même de la pluie."]},
  {topic:"Un raccourci possible",move:"offer",say:["Si tu reprends la grande avenue, je peux te montrer un autre chemin.", "Pas aujourd’hui, mais retiens l’idée."]}],
 acquaintance:[
  {topic:'Le coin tranquille',say:['Ça te dérange si je reste ici un peu ?', 'Non, vas-y.']},
  {topic:'Prendre son temps',say:['On dirait que je suis pas la seule personne qui avait besoin d’une pause.', 'Non, pas pantoute.']},
  {topic:"Un passage libre",move:"offer",say:["Je te laisse passer.", "Merci, c’est fin."]},
  {topic:"Pas très bavard",move:"boundary",say:["Excuse-moi, j’ai la tête ailleurs.", "Pas de souci. À la prochaine."]},
  {topic:"La place à côté",move:"notice",say:["Tu cherches un endroit tranquille, toi aussi ?", "Oui, juste pour souffler un peu."]}],
 strained:[
  {topic:'Garder ses distances',say:['Je vais rester de ce côté, ça va être plus simple.', 'Oui. Fais ça.']},
  {topic:'Pas maintenant',say:['On peut laisser ça de côté pour aujourd’hui ?', 'Oui. J’ai pas envie d’en reparler.']},
  {topic:"Rester civil",move:"boundary",say:["On peut se parler sans recommencer le débat ?", "On peut surtout le laisser là."]},
  {topic:"Un espace à partager",move:"practical",say:["Tu peux me laisser le passage ?", "Oui. Passe."]}]
};
export function socialBondForDialogue(relation={},tie={}){
 relation??={};tie??={};
 if((relation.enmity||0)>=23||(relation.rivalry||0)>=38||relation.status==='rivalité'||(tie.affinity||0)<=-4)return 'strained';
 if(relation.status==='couple')return 'couple';
 if(relation.status==='rendez-vous')return 'dating';
 if(relation.status==='proche'||(relation.friendship||0)>=58)return 'close_friends';
 if((relation.friendship||0)>=30||(relation.familiarity||0)>=35)return 'familiar';
 if(relation.colleagueVenue||(relation.colleague||0)>=18)return 'colleague';
 return 'acquaintance';
}
const PERSONAL_SUBJECTS=new Set(['Ce qui les passionne','Un projet qui leur tient à cœur','Conversation sociale',...CASUAL_SOCIAL.map(r=>r.topic),...Object.values(BONDED_SOCIAL).flatMap(rows=>rows.map(r=>r.topic))]);
function personalPause(a,b,minute,previous,place,relation,toneKey='',tie){
 const used=new Set(previous.slice(-8).map(r=>r.subject));
 const closeness=Math.max(relation?.friendship||0,relation?.familiarity||0,relation?.professional||0);
 const bond=socialBondForDialogue(relation,tie);
 const distinct=BONDED_SOCIAL[bond]||[];
 const signature=distinct.filter(r=>!used.has(r.topic));
 const neutral=CASUAL_SOCIAL.filter(r=>!r.place||r.place===place).filter(r=>!used.has(r.topic));
 const preferred=signature.length?signature:(['couple','close_friends','familiar'].includes(bond)?neutral:[]);
 if(!preferred.length)return null;
 const key=keyFor(a.id,b.id),offset=hash(key+':'+Math.floor(minute/44)+toneKey)%preferred.length;
 const contextual=preferred.find(r=>r.place===place);
 const row=contextual&&hash(key+toneKey)%3===0?contextual:preferred[offset];
 const delta=conversationInitiative(a)-conversationInitiative(b);
 const ids=Math.abs(delta)>=8?(delta>0?[a,b]:[b,a]):hash(key+':'+minute)%2?[a,b]:[b,a];
 const terse=personality(ids[1])==='soft'&&ids[1].energy<58||
  closeness<22&&personality(ids[1])==='direct'&&hash(key)%3===0;
 const longer=!terse&&row.linger&&place!=='street'&&
  ids.every(n=>['leisure','social'].includes(n.plan.kind)&&n.energy>=56&&n.hunger<55)&&
  hash(key+':lingering:'+Math.floor(minute/15))%3!==0;
 const say=terse?row.say.slice(0,2):longer?[...row.say,...row.linger]:row.say;
 return {subject:row.topic,bond,socialMove:row.move||'casual',lines:say.map((text,i)=>({speakerId:ids[i%2].id,listenerId:ids[1-i%2].id,text}))};
}
const PASSING='Salut au passage';
const passingWords={
 morning:[['Bonjour !','Bonjour, bonne journée !'],['Bon matin !','Bon matin !'],['Salut !','Salut, bonne journée !']],
 day:[['Bonjour !','Bonjour !'],['Bonne journée !','Merci, toi aussi !'],['Salut !','Hé, salut !']],
 evening:[['Bonsoir !','Bonsoir, bonne soirée !'],['Bonne soirée !','Merci, à toi aussi !'],['Salut !','Salut, bonne soirée !']]
};
/** Only a greeting, no promises, stories or facts about the world. */
export function passingGreeting(a,b,{minute,distance:gap,relation,tie,emotionFor,more=false}={}){
 if(!Number.isFinite(minute)||!(gap>=.65&&gap<=(more?3.65:2.5))||[a,b].some(n=>!eligible(n)||pressured(n))||
  (relation?.enmity||0)>=23||(relation?.rivalry||0)>=38||(tie?.affinity||0)<=-4)return null;
 const warmth=n=>{
  const s=emotionFor?.(n.id,minute)?.scores||{};
  const negative=Math.max(s.colère||0,s.tristesse||0,s.peur||0,s.dégoût||0);
  if(negative>=23&&negative-(s.joie||0)>=10)return -1;
  const style={curiosity:.18,initiative:.13,observation:.06,reserve:-.12}[civilianDrive(n)];
  return style+clamp(((s.joie||0)-negative)/125,-.18,.16)+(n.energy<45?-.13:0);
 };
 const wa=warmth(a),wb=warmth(b);
 if(wa===-1||wb===-1)return null;
 const who=wa===wb?a.id<b.id?a:b:wa>wb?a:b,other=who===a?b:a;
 const key=keyFor(a.id,b.id),day=Math.floor(minute/1440);
 const familiar=Math.max(relation?.friendship||0,relation?.familiarity||0,relation?.love||0);
 const chance=clamp((more?.46:.26)+Math.max(wa,wb)+Math.min(wa,wb)*.35+familiar*.004+(tie?.count>0?.10:0),.05,.86);
 if(hash(key+':pass:'+day+':'+Math.floor(minute/(more?6:20)))%100>=100*chance)return null;
 const hour=Math.floor(minute%1440/60),rows=passingWords[hour<11?'morning':hour<18?'day':'evening'];
 const variant=hash(key+':words:'+day),close=relation?.status==='couple'||relation?.status==='proche'||(relation?.friendship||0)>=52;
 const texts=close&&variant%3===0?['Hé, ça me fait plaisir de te voir !','Moi aussi. Bonne journée !']:rows[variant%rows.length];
 return {delta:0,lines:[
  {speakerId:who.id,listenerId:other.id,text:texts[0]},
  {speakerId:other.id,listenerId:who.id,text:texts[1]}
 ]};
}
// Only public, place-specific topics are eligible for a group stage. These
// never query individual memory, service, the economy or player conversations.
const groupTopics={
 bar:[
  ['Une table où on s’entend',['Vous aussi, vous entendez mieux depuis cette table ?','Oui, sans devoir parler par-dessus la musique. Tu garderais ce coin lors d’un concert ?','Pas tout le coin. Laisse une table libre pour ceux qui veulent encore entendre le spectacle.','Donc un espace calme, mais pas toute la salle. Comment on évite que ça devienne une table réservée ?','Pas de réservation : si des gens se lèvent, d’autres prennent la place.','Ça me va. Et on n’a rien à promettre au nom du bar.']],
  ['L’ambiance d’une soirée',['Vous préférez la soirée quand elle commence ou quand ça se remplit ?','Au début. Tu peux encore reconnaître une voix sans demander de répéter. Toi ?','Plus tard, mais seulement quand la musique laisse des pauses.','Une pause, c’est peut-être ce qui manque quand ça déborde d’énergie. Ça vaut même pour les conversations.','Je pensais qu’on choisirait un camp. Vous venez de me donner une troisième réponse.','On peut revenir à un autre moment et comparer, sans décider pour tout le monde.']]
 ],
 cafe:[
  ['L’espace près de la vitre',['Est-ce que cette place près de la vitre devrait rester libre pour regarder dehors ?','Pas toute la rangée. Une table libre suffit peut-être. Toi, tu viendrais quand même si elle était prise ?','Oui, si je pouvais m’asseoir ailleurs sans gêner le passage.','Donc ce n’est pas une question de réserver une table, c’est de laisser un autre choix ?','Voilà. Et si on ne reste que cinq minutes, on peut laisser la place ensuite.','On se comprend. Le coin fonctionne mieux si personne n’essaie de le garder pour soi.']],
  ['Où prendre une vraie pause',['Si vous aviez dix minutes à vous, vous resteriez ici ou vous sortiriez ?','Ici s’il y a moins de bruit. Toi, dehors, tu marcherais jusqu’où ?','Jusqu’au premier banc libre. Sinon je passe ma pause à chercher un meilleur endroit.','Alors ce n’est pas le meilleur banc qu’il faut, c’est celui qui te laisse encore du temps.','Oui. J’aurais choisi le contraire avant d’entendre ton idée.','On peut garder les deux options : une pause assise ici, et un banc si on a envie d’air.']]
 ],
 jardin:[['Le bruit dans le jardin',['Vous garderiez ce coin silencieux même le soir ?','Oui, mais pas tout le jardin. Où est-ce qu’on pourrait discuter sans déranger ?','Vers l’allée large, pas juste devant l’entrée.','Est-ce que les gens traverseraient quand même tranquillement ?','Si on se met sur le côté, oui. Ce n’est pas à eux de nous contourner.','On se rejoint là-dessus. On laisse le passage et chacun choisit son coin.']]],
 place:[['Faire de la place aux arrivants',['Quand une table est presque pleine, vous faites quoi pour accueillir quelqu’un ?','Je demande si la chaise est libre au lieu de la prendre. Et toi, tu proposerais ta place ?','Ça dépend si mon échange est fini. J’indiquerais une autre table si je dois rester.','Donc on peut dire non sans laisser l’autre chercher au hasard.','Oui, un repère précis suffit. Ça me rassure plus qu’une invitation vague.','Je retiens ça. On laisse aussi les chaises dans leur allée, pas devant la porte.']]]
};
const groupExtra={
 bar:[['Si on propose ça un soir chargé, comment on garde une place à ceux qui arrivent seuls ?','Je laisserais une chaise disponible, sans réserver la table pour les mêmes personnes.','Bonne idée. Ça nous laisse aussi le choix d’écouter la musique ailleurs.'],
      ['Et quelqu’un qui vient pour danser, vous lui laisseriez un autre coin ?','Oui. J’aime mieux que chacun puisse choisir entre la musique et la conversation.','Exact. Une seule ambiance ne convient pas à tout le monde.']],
 cafe:[['Et si la personne à côté veut juste lire sans qu’on l’interrompe ?','On peut lui laisser le choix. Être à la même table, ce n’est pas être obligé de parler.','Ça me convient. La table reste un choix, pas une invitation forcée.'],
       ['Pendant une pause courte, qu’est-ce qui te ferait accepter de la prolonger ?','Une conversation qui me change les idées. Pas un deuxième horaire à respecter.','Bien dit. On peut rester encore un peu, sans en faire une règle.']],
 jardin:[['Si quelqu’un vient observer en silence, comment on lui laisse de la place ?','Je garderais un côté tranquille et on parlerait depuis l’autre.','D’accord. Le silence n’a pas besoin d’occuper tout le jardin.']],
 place:[['Vous feriez comment pour accueillir quelqu’un qui ne parle presque pas ?','Je lui demanderais s’il veut s’asseoir. Après, il peut parler quand il en a envie.','C’est simple. On n’a pas besoin de lui faire passer un entretien.']]
};
const groupReady=n=>eligible(n)&&!urgent(n)&&!n.walking&&!n.route?.length&&['social','leisure','meal'].includes(n.plan.kind);
function onSameShift(a,b,place){return place!=='street'&&[a,b].every(n=>n.plan.kind==='work'&&n.plan.place===place&&!urgent(n));}
function dialogue(a,b,tie,catalogue,minute,place,past,relation,today,canPause,groundedOnly,recentlyOpened,recentHellos=[]){
 const choose=(opts,salt='')=>{
  const start=(hash(a.id+b.id+salt)+tie.count+Math.floor(minute/1440))%opts.length;
  const shuffled=[...opts.slice(start),...opts.slice(0,start)];
  const key=row=>Array.isArray(row)?row[0]:row;
  if(salt.startsWith('approche:'))return shuffled.find(row=>!recentHellos.includes(key(row)))||shuffled[0];
  return shuffled.find(row=>!past.includes(key(row))&&(!['scene','growth'].includes(salt)||!today.includes(key(row))&&!recentlyOpened?.(key(row))))||
   shuffled.find(row=>!past.includes(key(row))&&salt==='scene'&&!recentlyOpened?.(key(row)))||
   shuffled.find(row=>!past.includes(key(row)))||shuffled[0];
 };
 const make=(texts,delta)=>({lines:texts.map((text,i)=>({speakerId:i%2?b.id:a.id,listenerId:i%2?a.id:b.id,text})),delta});
 const persona=personality(b);
 const staged=(texts,delta,inAHurry=false)=>({...make(stageNeighbourMeeting(a,b,{lines:texts,choose,place,relation,encounters:tie.count,inAHurry,canPause}),delta),topic:texts[0],approach:true});
 if(groundedOnly){
  if((pressured(a)||pressured(b))&&!onSameShift(a,b,place))return null;
  const working=[a,b].some(n=>n.plan.kind==='work');
  if(working){
   if(place==='street'||![a,b].every(n=>n.plan.kind==='work'&&n.plan.place===place))return null;
   const texts=contextualNeighbourLines(a,b,{place,choose,persona});
   return {...make(texts,1),topic:texts[0]};
  }
  const ordinary=groundedEverydayLines(a,b,{place,choose,relation,tie});
  const motive=(place!=='street'||[a,b].every(n=>n.plan?.parkPause))&&
    (['sport','jeux'].includes(place)||['marche','epicerie','electronique','vetements','boulangerie','trouvailles'].includes(place)&&[a,b].some(n=>n.plan.kind==='errand')||
     !!ordinary&&!['cantine','boulangerie','cafe'].includes(place)&&['curiosity','initiative'].includes(civilianDrive(a)));
  const ideas=motive?contextualNeighbourLines(a,b,{place,choose,persona}):null;
  const texts=ideas&&(!ordinary||!recentlyOpened?.(ideas[0])&&!past.includes(ideas[0]))?ideas:ordinary;
  if(!texts)return null;
  return staged(texts,tie.affinity>=4?2:1);
 }
 if(pressured(b))return staged(shortNeighbourDeferral(b,{place,persona}),0,true);
 const meal=a.plan.kind==='meal'||b.plan.kind==='meal';
 if(catalogue&&!meal&&tie.count%5===0&&!a.walking&&!b.walking&&!past.includes(catalogue.lines[0]?.text)){
  const [first,second]=catalogue.lines[0].speakerId===a.id?[a,b]:[b,a];
  const texts=catalogue.lines.map(l=>l.text);
  const lines=stageNeighbourMeeting(first,second,{lines:texts,choose,place,relation,encounters:tie.count+1});
  return {lines:lines.map((text,i)=>({speakerId:i%2?second.id:first.id,listenerId:i%2?first.id:second.id,text})),delta:1,topic:texts[0],approach:true};
 }
 if(!meal&&!a.walking&&!b.walking&&(relation?.friendship>=44||tie.count>=2&&tie.affinity>=3)&&a.social>=32&&b.social>=32&&hash(a.id+b.id+'apprentissage'+tie.count)%3===0){
  const experienced=(a.xp||0)>=12,goal=experienced?[
   ['J’ai fini par trouver une méthode qui marche, mais maintenant j’hésite à montrer mes premiers essais.','Montre surtout les essais ratés. Ça éviterait aux autres de croire qu’il faut tout réussir du premier coup.','D’accord. Je laisserai aussi une note sur ce que je referais autrement.','Je viendrai lire. C’est cette partie-là qui nous manque.'],
   ['Au début je voulais être à la hauteur pour qu’on me fasse confiance. Maintenant j’aimerais pouvoir transmettre ce que j’ai appris.','Commence petit. Montre une seule chose à quelqu’un qui en a besoin, plutôt que de préparer tout un cours.','C’est vrai. Je peux commencer par ce qui m’a bloqué la première fois.','Et si la personne te montre une autre façon, vous aurez appris tous les deux.']
  ]:[
   ['J’avance au travail, mais j’ai encore du mal à admettre quand je ne sais pas par où commencer.','Tu n’as pas à faire semblant avec moi. Tu peux demander à quelqu’un de te montrer une étape, pas de tout faire à ta place.','Une seule étape, ça ressemble déjà moins à une confession.','C’est surtout comme ça qu’on apprend.'],
   ['J’ai envie d’essayer quelque chose de plus ambitieux, mais je ne sais pas si je vais pouvoir tenir le rythme.','Tu peux essayer sans promettre d’en faire ta vie. Prends une chose que tu sais déjà, et agrandis-la un peu.','Ça me rassure. J’ai surtout peur de décevoir si j’abandonne.','Changer d’idée après un essai, ce n’est pas avoir menti.']
  ];
  const texts=choose(goal,'growth');
  return staged(texts,2);
 }
 const lines=concreteNeighbourTopics(a,b,{place,persona,choose,withClose:true});
 return staged(lines,tie.affinity>=4?2:1);
}

export function createNeighbourLife({residents=[],saved,storyDialogue,canInteract,social,marketScene,worldScene,styleScene,polishScene,generateScene,allowDistantSpeech=false,autonomousPublicTalk,generatePublicSocial,workplaceSocialBreak,busierPublicLife=false,preferSoloThought,canGreet,passingWitness,canNearbyTalk,distantTalkWitness,scheduledFriendWitness,thoughtFor,emotionFor,observeAction,propScene,moveProp,realTime=false,groundedOnly=false,streetGrounding=false,purposefulSpeech=false,foreground,canStopHere,memory,outings,serveBar,onConversation,onHeardLine,onConsulted,onHire,onGoalContact,allowClose,allowLongTalk}={}){
 const cast=new Map(residents.map(n=>[n.id,n]));
 const authored=new Map(AMBIENT_EXCHANGES.filter(e=>e.members.every(id=>cast.has(id))).map(e=>[e.edgeId,e]));
 const ties=new Map(), active=new Map(), recent=new Map(), roomUse=new Map(), pairs=new Map();
 if(saved?.version===1&&Array.isArray(saved.ties))for(const row of saved.ties.slice(0,SOCIAL_MAX_TIES)){
  if(!Array.isArray(row)||row.length!==4)continue;
  const [key,count,affinity,last]=row;
  if(typeof key!=='string')continue;
  const [a,b,...rest]=key.split(':');
  if(rest.length||!(a<b)||!cast.has(a)||!cast.has(b)||!Number.isInteger(count)||count<1||count>9999||!Number.isInteger(affinity)||Math.abs(affinity)>12||!Number.isInteger(last)||last<0||last>1e8)continue;
  ties.set(key,{count,affinity,last});
 }
 const pending=new Map(),groupRecent=new Map();
 if(saved?.version===1&&Array.isArray(saved.pending))for(const entry of saved.pending.slice(-SOCIAL_MAX_PENDING))
  if(validSocialPending(entry,id=>cast.has(id))&&![entry.topic,entry.question,...entry.remaining.map(l=>l[1])].some(npcOverseerReference))pending.set(keyFor(...entry.people),copyPending(entry));
 const log=[], played=new Set(),usedMoments=new Map(),lastTopics=new Map(),chapters=new Map(),followUps=new Map(),recentTopics=[],recentOpeners=[];
 function remember(key,text){const prev=lastTopics.get(key)||[];lastTopics.set(key,[...prev.filter(t=>t!==text),text].slice(-8));if(lastTopics.size>160)lastTopics.delete(lastTopics.keys().next().value);}
 const normalizeLine=t=>t.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9 ]+/gu,' ').replace(/\s+/g,' ').trim();
 const passedPairs=new Map(),lastPass=new Map();
 const heardRecently=new Map(),beatSeen=new Map(),pairTried=new Map(),thoughtSeen=new Map(),routeSeen=new Map();
 function mark(map,key,minute,limit=240){map.delete(key);map.set(key,minute);if(map.size>limit)map.delete(map.keys().next().value);}
 const novel=(map,key,minute,window)=>minute-(map.get(key)??-Infinity)>=window;
 const routeKey=(id,partner,state,text)=>[id,partner,state,normalizeLine(text)].join(':');
 function freshThought(id,text,minute,shared=false){
  const words=normalizeLine(text);
  return novel(thoughtSeen,id+':'+words,minute,12)&&(shared||novel(thoughtSeen,'shared:'+words,minute,3));
 }
 function rememberThought(id,text,minute){
  const words=normalizeLine(text);mark(thoughtSeen,id+':'+words,minute,420);mark(thoughtSeen,'shared:'+words,minute,420);
 }
 const meaningful=t=>t.trim().split(/\s+/).length>=7;
 function noteLine(t,minute){
  if(!meaningful(t))return;
  const key=normalizeLine(t);heardRecently.delete(key);heardRecently.set(key,minute);
  if(heardRecently.size>600)heardRecently.delete(heardRecently.keys().next().value);
 }
 function rememberChapter(row){
  if(!row.beat||row.privateAside||row.lines.some(([,text])=>marksPrivateAside(text))||row.people.length!==2)return;
  const k=keyFor(...row.people),current=chapters.get(k)||[];
  chapters.set(k,[...current,row].slice(-24));
  if(chapters.size>190)chapters.delete(chapters.keys().next().value);
 }
 let omitted=Number.isInteger(saved?.omitted)?clamp(saved.omitted,0,1e8):0;
 let lastEmission=0;
 const seenEmissions=new Set();
 if(saved?.version===1&&Array.isArray(saved.log))for(const [position,row] of saved.log.slice(-SOCIAL_MAX_HISTORY).entries()){
  if(validSocialLog(row,id=>cast.has(id))&&![row.subject,row.action?.text,...row.lines.map(l=>l[1]),...(row.thoughts||[]).map(l=>l[1]),...(row.turnThoughts||[])].some(npcOverseerReference)){
   const copy=copyLog(row);
   // Do not let legacy topic metadata seed a metagame callback. Keep ordinary speech.
   if(npcOverseerReference(copy.thread?.title))delete copy.thread;
   for(const context of copy.context||[])if(npcOverseerReference(context.detail))context.detail='';
   if(npcOverseerReference(copy.group?.topic))copy.group.topic='Échange de quartier';
   if(copy.resume&&[copy.resume.topic,copy.resume.question].some(npcOverseerReference))delete copy.resume;
   // Legacy exchanges may carry the confidence only in speech. Preserve it
   // before a one-turn interruption could be reclassified as a solo thought.
   if(!['thought','action'].includes(copy.outcome)&&copy.lines.some(([,line])=>marksPrivateAside(line))){
    copy.privateAside=true;delete copy.thread;
   }
   copy.eventId=validObservationEventId(row.eventId)?row.eventId:'nh-legacy-'+(omitted+position+1);
   if(seenEmissions.has(copy.eventId))continue;
   seenEmissions.add(copy.eventId);
   if(!copy.eventId.startsWith('nh-legacy-'))lastEmission=Math.max(lastEmission,Number(copy.eventId.slice(3)));
   if(copy.group)groupRecent.set(copy.people.slice().sort().join(':'),copy.minute);
   if(copy.subject===PASSING&&copy.outcome==='complete'&&copy.people.length===2){
    mark(passedPairs,keyFor(...copy.people),copy.minute);for(const id of copy.people)mark(lastPass,id,copy.minute);
   }
   if(groundedOnly){
    if(!copy.privateAside&&!copy.lines.some(([,text])=>marksPrivateAside(text)))for(const [,line] of copy.lines)noteLine(line,copy.minute);
    if(copy.beat)mark(beatSeen,copy.beat,copy.minute);
    if(copy.people.length===2&&copy.lines.length>=2)mark(pairTried,keyFor(...copy.people),copy.minute);
    for(const [id,t] of (copy.outcome==='thought'?copy.thoughts||[]:[]))rememberThought(id,t,copy.minute);
    copy.turnThoughts?.forEach((t,i)=>{if(t&&copy.lines[i])rememberThought(copy.lines[i][0],t,copy.minute);});
    if(copy.action)mark(routeSeen,routeKey(copy.people[0],copy.action.partner,copy.action.label,copy.action.text),copy.minute);
   }
   log.push(copy.lines.length===1&&!copy.resume&&!copy.group&&!copy.privateAside&&!copy.calendarSpeech?asThought(copy):copy);rememberChapter(copy);
   if(copy.story&&copy.lines.length>=2&&copy.outcome==='complete')played.add(copy.story);
   if(copy.people.length===2&&copy.lines.length>=2){const key=keyFor(...copy.people);remember(key,copy.lines[0][1]);if(copy.lines.length>=5)remember(key,copy.lines[2][1]);if(copy.beat){recentTopics.push(copy.beat);if(recentTopics.length>12)recentTopics.shift();}}
  }
 }
 let retainedTurns=log.reduce((sum,r)=>sum+r.lines.length,0);
 let archiveVersion=0, nextThought=null,continuityStamp='',priorDecision=null;
 const reflected=new Map();
 function trimLog(expanded=false){
  while(log.length>SOCIAL_MAX_HISTORY||expanded&&retainedTurns>fullDialogueBudget){
   const gone=log.shift();if(!gone)break;
   retainedTurns-=gone.lines.length;omitted=Math.min(1e8,omitted+1);
  }
 }
 function addRow(row){
  row.eventId='nh-'+(++lastEmission);
  log.push(row);retainedTurns+=row.lines.length;rememberChapter(row);archiveVersion++;
  trimLog(!!longTalkInfo(row.beat));
 }
 function makeRow(ex){return {minute:ex.minute,place:ex.place,people:[...ex.members],story:ex.story||'',...(ex.beat?{beat:ex.beat}:{}),...(ex.subject?{subject:ex.subject}:{}),...(ex.thread&&!ex.privateAside?{thread:{...ex.thread}}:{}),...(ex.resume?{resume:{...ex.resume}}:{}),...(ex.scheduledFriend?{calendarSpeech:true}:{}),...(ex.group?{group:{topic:ex.group,turns:[],left:[]}}:{}),lines:[],outcome:'active',...(ex.privateAside?{privateAside:true}:{}),...(!groundedOnly&&ex.thoughts?.length?{thoughts:ex.thoughts}:{}),...(ex.context?{context:ex.context}:{}),...(ex.origin?{origin:ex.origin}:{})};}
 function utter(ex,time,minute){
  if(ex.generation)return;
  const spoken=ex.lines.filter(l=>l.onset<=time-ex.start);
  if(ex.move&&spoken.length>=2&&!ex.moveChecked){
   ex.moveChecked=true;
   const event=moveProp?.(ex.move,minute);
   if(event)ex.decision=verifiedSharedMove(ex.move,event,{place:ex.place,minute:Math.floor(minute),lines:spoken.slice(0,2)});
   if(!ex.decision&&ex.lines[2])ex.lines[2].text=ex.move.propId.includes('table')?'On laisse la table là pour l’instant.':'Laisse le plateau là, on fera de la place plus tard.';
  }
  if(ex.service&&spoken.length>=3&&!ex.serviceChecked){
   ex.serviceChecked=true;
   const served=serveBar?.(ex.service,minute);
   if(!served&&purposefulSpeech)ex.serviceDeclined=true;
   if(!served&&ex.lines[3])ex.lines[3].text='Je ne peux plus valider ça. Je ne te charge rien.';
  }
  if(ex.outing?.status==='planned'&&outings?.canComplete){
   const answer=(ex.contentStart||0)+3;
   if(spoken.length>answer&&!ex.outingAnswerChecked){
    ex.outingAnswerChecked=true;
    if(!outings.canComplete(ex.outing,{minute})){
     ex.outingWithdrawn=true;ex.delta=0;
     ex.lines[answer].text='Je ne peux plus confirmer ce créneau. On laisse ça en suspens ?';
     if(ex.lines[answer+1])ex.lines[answer+1].text='Oui, on se redonne des nouvelles plutôt que de se faire attendre.';
     if(ex.turnThoughts)ex.turnThoughts.fill('',answer);
    }
   }
   if(spoken.length>answer+1&&!ex.outingWithdrawn&&!ex.outingSettled){
    // The booking and the final spoken confirmation are one event.
    ex.outingSettled=true;
    if(!outings.complete(ex.outing,{minute})){
     ex.outingWithdrawn=true;ex.delta=0;
     ex.lines[answer+1].text='Attends, le créneau ne tient plus. Ne m’attends pas là-bas.';
     if(ex.turnThoughts)ex.turnThoughts[answer+1]='';
    }
   }
  }
  if(onHeardLine){
   for(let i=ex.appraisedTurns||0;i<spoken.length;i++){
    const line=spoken[i];
    for(const listenerId of line.heardBy||[line.listenerId])
     if(listenerId)onHeardLine({speakerId:line.speakerId,listenerId,text:line.text,minute});
   }
   ex.appraisedTurns=spoken.length;
  }
  if(spoken.length<(ex.origin==='openai'?2:ex.minimumSpoken||2)||spoken.length===ex.transcript?.lines.length)return;
  const previous=ex.transcript?.lines.length||0;
  if(!ex.privateAside&&spoken.some(l=>marksPrivateAside(l.text))){
   ex.privateAside=true;
   if(ex.transcript){ex.transcript.privateAside=true;delete ex.transcript.thread;}
   memory?.forgetAside?.({people:ex.members,place:ex.place,since:ex.minute});
   for(const line of spoken)heardRecently.delete(normalizeLine(line.text));
  }
  if(!ex.memory&&!ex.passing&&!ex.casual&&!ex.privateAside)for(let i=Math.max(previous,ex.contentStart||0);i<spoken.length;i++){
   const line=spoken[i];
   if(groundedOnly)noteLine(line.text,minute);
   memory?.said?.(line,{minute,place:ex.place});
   if(!ex.group)memory?.hear(line,{minute,place:ex.place});
   else if(groundedOnly)for(const listenerId of line.heardBy)memory?.hear({...line,listenerId},{minute,place:ex.place,importantOnly:true});
  }
  const lines=spoken.map(l=>[l.speakerId,l.text]);
  const awaitingMove=groundedOnly&&!!ex.move&&spoken.length<3;
  const sharedMove=groundedOnly&&ex.decision&&spoken.length===3&&!ex.privateAside&&
   ex.turnThoughts?.[0]&&ex.turnThoughts?.[1]&&normalizeLine(ex.turnThoughts[0])===normalizeLine(ex.turnThoughts[1]);
  // Publish an allowed shared reaction only together with the verified receipt.
  // Same-person repetition still fails the personal threshold.
  if(groundedOnly&&ex.turnThoughts&&!awaitingMove)for(let i=ex.move&&previous<3?0:previous;i<spoken.length;i++){
   const t=ex.turnThoughts[i],id=spoken[i].speakerId;if(!t)continue;
   if(freshThought(id,t,minute,!!sharedMove&&i<2))rememberThought(id,t,minute);
   else ex.turnThoughts[i]='';
  }
  const turnThoughts=awaitingMove||spoken.length<2?undefined:ex.turnThoughts?.slice(0,spoken.length);
  const decision=spoken.length===3?ex.decision:null;
  const groupTurns=ex.group?spoken.map(l=>({to:l.listenerId,heardBy:[...l.heardBy]})):null;
  if(!ex.transcript){ex.transcript={...makeRow(ex),lines,...(decision?{decision}:{}),...(turnThoughts?{turnThoughts}:{})};if(groupTurns)ex.transcript.group.turns=groupTurns;addRow(ex.transcript);if(!ex.group&&!ex.privateAside&&(!ex.scheduledFriend||ex.resume||lines.length>=2))onConversation?.(ex.transcript);}
  else{retainedTurns+=lines.length-ex.transcript.lines.length;ex.transcript.lines=lines;if(decision)ex.transcript.decision=decision;if(groupTurns)ex.transcript.group.turns=groupTurns;if(turnThoughts)ex.transcript.turnThoughts=turnThoughts;archiveVersion++;trimLog(ex.longTalk);if(ex.scheduledFriend&&!ex.resume&&!ex.privateAside&&previous===1&&lines.length>=2)onConversation?.(ex.transcript);}
 }
 function readThought(n,partner,context){
  const text=String(thoughtFor?.(n,partner,context)||'');
  return npcOverseerReference(text)?'':text.trim().slice(0,155);
 }
 function reflectAlone(time,minute,locate){
  if(!thoughtFor&&!generateScene)return;
  if(nextThought===null){nextThought=time+(realTime?8:15);return;}
  if(time<nextThought)return;
  const conversing=participants();
  let picked=null, motive='',oldest=Infinity,best=-1;
  for(const n of cast.values()){
   const somewhere=scene(n);
   if(conversing.has(n.id)||!eligible(n)||purposefulSpeech&&(!somewhere||somewhere.endsWith(':seuil'))||
    generateScene&&(!somewhere||!allowDistantSpeech&&presented&&!presented.has(n.id)))continue;
   const reason=purposefulSpeech?readThought(n,null,{place:scene(n)?.split(':').at(-1),solo:true,minute}):'';
   if(purposefulSpeech&&(!reason||!freshThought(n.id,reason,minute)))continue;
   const last=reflected.get(n.id)??-Infinity,rank=hash(n.id+Math.floor(minute/6));
   if(last<oldest||last===oldest&&rank>best){picked=n;motive=reason;oldest=last;best=rank;}
  }
  nextThought=time+(picked?(realTime?9:20)+hash(picked.id+Math.floor(minute))%(realTime?5:10):6);
  if(!picked)return;
  const location=locate(picked),place=socialScene(location)?.split(':').at(-1)||(location?.type==='apartment'?'home':'street');
  if(purposefulSpeech){
   reflected.set(picked.id,time);rememberThought(picked.id,motive,minute);
   addRow({minute:clamp(Math.floor(minute),0,1e8),place,people:[picked.id],story:'',lines:[],outcome:'thought',context:[contextAtStart(picked,place)],thoughts:[[picked.id,motive]]});return;
  }
  if(generateScene){if(requestSoloThought(picked,minute,place,time))reflected.set(picked.id,time);return;}
  reflected.set(picked.id,time);
  let thought='';
  for(let variant=0;variant<(groundedOnly?4:1);variant++){
   const candidate=readThought(picked,null,{place,solo:true,minute,variant});
   if(candidate&&(!groundedOnly||freshThought(picked.id,candidate,minute))){thought=candidate;break;}
  }
  if(!thought)return;
  if(groundedOnly)rememberThought(picked.id,thought,minute);
  addRow({minute:clamp(Math.floor(minute),0,1e8),place,people:[picked.id],story:'',lines:[],outcome:'thought',thoughts:[[picked.id,thought]]});
 }
 function requestSoloThought(n,minute,place,time){
  if(!generateScene||!n||!eligible(n))return false;
  const room=scene(n);
  if(!room||!allowDistantSpeech&&presentedRoom&&room!==presentedRoom)return false;
  const plan=n.plan.key,generation=n.routeGeneration;
  const request=generateScene({actors:[n],ex:{solo:true,place,lines:[{speakerId:n.id}],context:[contextAtStart(n,place)]},now:time});
  if(!request||typeof request.then!=='function')return false;
  request.then(data=>{
   const thought=data?.lines?.[0];
   if(pausedAt!==null||n.plan.key!==plan||n.routeGeneration!==generation||scene(n)!==room||!eligible(n)||!thought||
      typeof data.checkWorld==='function'&&!data.checkWorld()||npcOverseerReference(thought)||!freshThought(n.id,thought,lastMinute))return;
   const row={minute:Math.floor(lastMinute),place,people:[n.id],story:'',lines:[],outcome:'thought',origin:'openai',thoughts:[[n.id,thought]]};
   if(validSocialLog(row,id=>cast.has(id))){rememberThought(n.id,thought,lastMinute);addRow(row);}
  },()=>{});
  return true;
 }
 function closeTranscript(ex,outcome){
  if(ex.transcript){ex.transcript.outcome=outcome;archiveVersion++;}
  else if(!ex.thread&&!ex.generation&&!ex.origin&&ex.lines.length&&!ex.resumeEntry&&!ex.group&&!ex.privateAside&&!ex.lines.some(l=>marksPrivateAside(l.text))&&!trafficInterrupted(ex)){addRow(asThought({...makeRow(ex),lines:[[ex.lines[0].speakerId,ex.topic||ex.lines[0].text]]}));}
 }
 let nearbyAgain=0,distantAgain=0;const distantRoomLast=new Map();
 let serial=0,lastTime=-Infinity,lastMinute=0,nextScan=0, pausedAt=null,presentedRoom=null,presented=null;
 const scene=n=>scenes.get(n.id);
 const scenes=new Map();
 function observeAfter(minute,locate){
  if(!observeAction)return;
  for(const [id,p] of followUps){
   if(minute-p.minute>75){followUps.delete(id);continue;}
   const n=cast.get(id),location=locate(n),present=observeAction(n,{minute,location});
   if(!present)continue;
   const eventKey=present.event?.minute>=p.minute&&present.event?.note?'action:'+present.event.minute+':'+present.event.note:null;
   const newEvent=eventKey&&!p.seen.has(eventKey);
   const stamp=newEvent?eventKey:present.movementKey;
   const state=newEvent?'Action':present.movement==='arrive'?'Arrivée':'Déplacement';
   const text=state==='Action'?present.event.note:present.note;
   if(!text||!stamp||p.seen.has(stamp)||state!=='Action'&&stamp===p.movementKey)continue;
   p.seen.add(stamp);
   if(state==='Déplacement'&&present.target===p.target&&p.walking)continue;
   const route=routeKey(id,p.partner,state,text);
   if(groundedOnly&&state!=='Action'&&!novel(routeSeen,route,minute,7))continue;
   if(groundedOnly)mark(routeSeen,route,minute);
   addRow({minute:clamp(Math.floor(minute),0,1e8),place:/^[a-z_]{1,40}$/.test(present.place||'')?present.place:'street',people:[id],story:'',lines:[],outcome:'action',action:{label:state,text:text.slice(0,210),partner:p.partner}});
   if(p.seen.size>=4)followUps.delete(id);
  }
 }
 const enableFollowUp=(ex,minute)=>{
  if(!observeAction||!ex.transcript||!ex.initialActions)return;
  for(const [i,id] of ex.members.entries()){
   const start=ex.initialActions[i];
   if(start)followUps.set(id,{minute:ex.minute,partner:ex.members[1-i],movementKey:start.movementKey,target:start.target,walking:start.movement==='depart',seen:new Set(start.event?['action:'+start.event.minute+':'+start.event.note]:[])});
  }
 };
 function pauseEntry(ex,minute){
  const heard=ex.transcript?.lines||[],rest=ex.lines.slice(heard.length);
  // Spare live authority and private memory scenes: don't replay actions by
  // retaining a preplanned side effect or a memory transfer after context changed.
  if(ex.origin||ex.group||ex.privateAside||heard.length<(ex.resume||ex.scheduledFriend?1:2)||rest.length<1||ex.delta<=0||ex.story||ex.memory||ex.move||ex.service||ex.outing||
    ex.consultation||ex.careerOffer||ex.goalContact||ex.reward==='transaction'||ex.report||(!ex.topic&&!ex.beat&&!ex.resume))return null;
  // Don't save « Salut, tu as une seconde ? » as the topic or the
  // unresolved question. If they never reached the subject, don't resume.
  if(!ex.resume&&(ex.contentStart||0)>=heard.length)return null;
  const lastLine=heard.at(-1)?.[1]||'';
  const first=ex.resume?.minute??ex.minute,lastQuestion=lastLine.endsWith('?')?lastLine:'';
  return {people:[...ex.members],minute:first,interrupted:clamp(Math.floor(minute),0,1e8),place:ex.resume?.place||ex.place,
   topic:contextText(ex.resume?.topic||(ex.scheduledFriend?ex.topic:null)||chapterInfo(ex.beat)?.title||longTalkInfo(ex.beat)?.title||heard[Math.min(ex.contentStart||0,heard.length-1)][1],165),question:lastQuestion,
   remaining:rest.map(l=>[l.speakerId,l.text]),delta:ex.delta,...(ex.scheduledFriend?{calendarKey:ex.keys[0]}:{}),...(ex.beat?{beat:ex.beat}:{}),...(ex.longTalk?{longTalk:true}:{})};
 }
 function storePaused(key,ex,minute){
  const entry=pauseEntry(ex,minute);if(!entry)return;
  pending.delete(key);pending.set(key,entry);
  if(pending.size>SOCIAL_MAX_PENDING)pending.delete(pending.keys().next().value);
 }
 function continuePaused(key,entry,a,b,room,time,minute){
  if(urgent(a)||urgent(b)||pressured(a)||pressured(b)||a.walking||b.walking)return false;
  if(entry.longTalk&&(!isAvailableForTalk(a)||!isAvailableForTalk(b)||!allowLongTalk?.(a)||!allowLongTalk?.(b)))return false;
  const place=room==='street'?'street':room.split(':').at(-1),members=[...entry.people],ids=new Map([[a.id,a],[b.id,b]]);
  if(entry.calendarKey&&!calendarContinuation(entry,a,b,place,room))return false;
  let elapsed=0;
  const lines=entry.remaining.map(([speakerId,text],i)=>{
   const onset=elapsed;elapsed+=clamp(2.0+text.length/23,3.6,7.5);
   return {speakerId,listenerId:members.find(id=>id!==speakerId),text,key:'voisins-'+serial+'-'+i,turn:i,onset,until:elapsed};
  });
  serial++;
  const ex={room,members,keys:members.map(id=>ids.get(id).plan.key),start:time,end:time+elapsed,delta:entry.delta,
   lines,minute:clamp(Math.floor(minute),0,1e8),place,context:members.map(id=>contextAtStart(ids.get(id),place)),beat:entry.beat,
   longTalk:entry.longTalk,topic:entry.topic,...(entry.calendarKey?{scheduledFriend:true,subject:entry.topic.slice(0,95)}:{}),minimumSpoken:1,resume:{minute:entry.minute,place:entry.place,topic:entry.topic,question:entry.question}};
  if(!entry.calendarKey&&!prepareGenerated(ex,[a,b],time))return false;
  pending.delete(key);active.set(key,ex);
  // If the follow-up itself is interrupted before it has entered the transcript,
  // the original remainder is still pending rather than quietly dropped.
  ex.resumeEntry=entry;
  utter(ex,time,minute);return true;
 }
 // A continuation whose only spoken turn asks for time to check something
 // is not a resolved subject. Keep the utterance, but don't infer movement
 // or a relationship payoff from its wording.
 function resumedCheckStillOpen(ex){
  if(!ex.resume||ex.transcript?.lines.length!==1)return false;
  const line=ex.transcript.lines[0][1].normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
  return /^(?:(?:attends?|une seconde|un instant)[, .!]+)?je (?:vais (?:verifier|regarder|controler)|(?:recule|avance|bouge) pour (?:verifier|regarder|controler))\b/.test(line);
 }
 function end(key,ex,time,minute,completed){
  active.delete(key);
  if(ex.generation){for(const id of ex.members)recent.set(id,time+2);return;}
  if(ex.group){
   if(ex.transcript){
    ex.transcript.group.left=completed?[]:ex.members.filter((id,i)=>{
     const a=cast.get(id),v=ex.room===presentedRoom?presented?.get(id):null;
     return !groupReady(a)||scene(a)!==ex.room||a.plan.key!==ex.keys[i]||
      !!(presented&&ex.room===presentedRoom&&(!v||v.walking||stuckInTransit(v)||ex.members.every(other=>other===id||!presented.has(other)||distance(v,presented.get(other))>5.3)));
    });
    closeTranscript(ex,completed?'complete':'interrupted');
   }
   for(const id of ex.members)recent.set(id,time+5);
   return;
  }
  if(ex.casual){
   if(ex.transcript||!ex.autonomous)closeTranscript(ex,ex.transcript?.lines.length===ex.lines.length?'complete':'interrupted');
   return;
  }
  if(ex.passing){
   if(ex.transcript?.lines.length===2)closeTranscript(ex,'complete');
   return;
  }
  if(!completed){
   if(!ex.origin&&ex.resumeEntry&&!ex.transcript&&!trafficInterrupted(ex)){pending.set(key,ex.resumeEntry);}
   else if(!trafficInterrupted(ex))storePaused(key,ex,minute);
  }
  const deferredCheck=completed&&resumedCheckStillOpen(ex);
  closeTranscript(ex,completed?(ex.serviceDeclined?'deferred':ex.reward==='transaction'?'complete':deferredCheck||ex.delta===0?'deferred':ex.delta<0?'disagreement':'complete'):'interrupted');
  // A consultation abandoned before a real reply is not a full social exchange.
  // Leave a short reset without blocking a different person who has reached the room.
  const onlyApproach=!!ex.consultation&&!completed&&!ex.transcript;
  for(const id of ex.members)recent.set(id,time+(onlyApproach?1.1:3+hash(id+key)%6));
  enableFollowUp(ex,minute);
  if(!completed||deferredCheck||ex.serviceDeclined||!ex.transcript)return;
  if(ex.story)played.add(ex.story);
  if(ex.memory)memory?.complete(ex.memory,minute);
  if(ex.outing&&!ex.outingSettled&&!ex.outingWithdrawn)outings?.complete(ex.outing,{minute});
  if(ex.consultation)onConsulted?.(ex.consultation,minute);
  if(ex.careerOffer)onHire?.(ex.careerOffer,minute,copyLog(ex.transcript));
  if(ex.goalContact&&ex.transcript.outcome==='complete'&&new Set(ex.transcript.lines.map(([id])=>id)).size===2)
   onGoalContact?.({...ex.goalContact,place:ex.place,minute:Math.floor(minute),completed:true});
  const previous=ties.get(key)||{count:0,affinity:0,last:0};
  if(!ties.has(key)&&ties.size>=SOCIAL_MAX_TIES){
   const oldest=[...ties].sort((a,b)=>a[1].last-b[1].last)[0];ties.delete(oldest[0]);
  }
  ties.set(key,{count:Math.min(9999,previous.count+1),affinity:clamp(previous.affinity+ex.delta,-12,12),last:clamp(Math.floor(minute),0,1e8)});
  const [a,b]=ex.members.map(id=>cast.get(id));if(purposefulSpeech&&ex.outing)return;
  social?.completed(a,b,{minute,reward:ex.reward,report:ex.report,positive:ex.delta>0,disagreement:ex.delta<0,substantive:ex.lines.length>3,place:ex.place,lines:ex.lines,mood:ex.mood});
 }
 const meetingReadiness=new Map();
 function friendScenePresent(a,b,place,room){
  const local=room===presentedRoom?presented:null;
  const x=local?.get(a.id),y=local?.get(b.id);
  return local?!!(x&&y&&![x,y].some(n=>n.walking||n.held||n.motionPhase!=='active'||stuckInTransit(n))&&
    distance(x,y)<=5.3&&canNearbyTalk?.(x,y,place)===true):
    allowDistantSpeech&&scheduledFriendWitness?.(a,b,place)===true;
 }
 function friendTermsAllowTalk(a,b){
  const relation=social?.relation?.(a.id,b.id);
  return (relation?.enmity||0)<23&&(relation?.rivalry||0)<38;
 }
 function calendarContinuation(entry,a,b,place,room){
  const p=a.plan,q=b.plan,key=keyFor(a.id,b.id);
  return !!entry.calendarKey&&entry.place===place&&p?.key===entry.calendarKey&&q?.key===entry.calendarKey&&
   p.meetingId===key&&q.meetingId===key&&p.companionId===b.id&&q.companionId===a.id&&
   p.kind==='social'&&q.kind==='social'&&p.place===place&&q.place===place&&
   !pressured(a)&&!pressured(b)&&friendTermsAllowTalk(a,b)&&friendScenePresent(a,b,place,room);
 }
 function scheduledFriendScene(a,b,{place,room,minute,time}){
  const key=keyFor(a.id,b.id),entry=friendDialogue[key],p=a.plan,q=b.plan;
  const relocated=p?.calendarVenue===place&&q?.calendarVenue===place;
  if(!purposefulSpeech||entry?.place!==place&&!relocated)return null;
  if(!calendarFriendKey(p?.key)||p.key!==q?.key||
     p.kind!=='social'||q.kind!=='social'||p.place!==place||q.place!==place||
     p.meetingId!==key||q.meetingId!==key||p.companionId!==b.id||q.companionId!==a.id)return null;
  if(!friendScenePresent(a,b,place,room)||!friendTermsAllowTalk(a,b)){
   meetingReadiness.delete(key);return null;
  }
  const history=log.filter(row=>row.place===place&&!row.privateAside&&row.people.length===2&&
   row.people.includes(a.id)&&row.people.includes(b.id)&&row.lines.length>=2&&row.minute<=minute);
  const heard=([topic,opener,[first]],row)=>row.subject===topic||row.lines.some(([id,line])=>id===opener&&line===first);
  const authored=entry?.place===place?entry.scenes:[];
  const matching=row=>authored.some(beat=>heard(beat,row))||REPEAT_FRIEND_TOPICS.some(topic=>
   row.subject===topic.topic||row.lines.some(([,line])=>line===topic.say[0]));
  // A single meaningful chat is enough for this calendar visit, including
  // after a reload. Older journal entries inform the next topic, not access.
  if(history.some(row=>minute-row.minute<180&&matching(row)))return null;
  let scene=authored.find(beat=>!history.some(row=>heard(beat,row)));
  if(!scene){
   const lastOpeners=new Set(history.filter(matching).slice(-4).flatMap(row=>[row.subject,row.lines[0]?.[1]]));
   const fresh=REPEAT_FRIEND_TOPICS.filter(row=>!lastOpeners.has(row.topic)&&!lastOpeners.has(row.say[0]));
   if(!fresh.length||urgent(a)||urgent(b)||pressured(a)||pressured(b)||(ties.get(key)?.affinity||0)<=-4)return null;
   const row=fresh[hash(key+':repeat:'+p.key)%fresh.length],opener=conversationInitiative(a)>=conversationInitiative(b)?a:b;
   scene=[row.topic,opener.id,row.say];
  }
  const prev=meetingReadiness.get(key);
  const ready=prev?.slot===p.key&&time>=prev.last&&time-prev.last<=1.5?prev:{slot:p.key,since:time};
  ready.last=time;meetingReadiness.set(key,ready);
  const [topic,opener,spoken]=scene,first=opener===a.id?a:b,second=first===a?b:a;
  // A sociable resident breaks the ice more readily. Reserve delays the
  // start rather than muting a character who has something substantive to say.
  const delay=clamp(24-conversationInitiative(first)*.26,2,18);
  if(time-ready.since<delay||urgent(a)||urgent(b))return null;
  return {documented:true,scheduledFriend:true,topic,moment:'agenda:'+p.key+':'+topic,delta:1,
   lines:spoken.map((text,i)=>({speakerId:(i%2?second:first).id,listenerId:(i%2?first:second).id,text}))};
 }
 function match(a,b,room){
  if(!eligible(a)||!eligible(b)||!room||scene(a)!==room||scene(b)!==room)return false;
  if(canInteract&&!canInteract(a,b,{sameRoom:true,inStreet:room==='street'}))return false;
  if(room==='street') return !stuckInTransit(a)&&!stuckInTransit(b)&&Number.isFinite(distance(a,b))&&distance(a,b)<=3.7;
  if(groundedOnly&&presented&&room===presentedRoom){
   const x=presented.get(a.id),y=presented.get(b.id);
   if(!x||!y||distance(x,y)>5.3||stuckInTransit(x)||stuckInTransit(y))return false;
  }
  return !a.walking&&!b.walking;
 }
 const stuckInTransit=n=>!!n.motionQueued||n.trafficWait>.45||n.detourCooldown>0||['arriving','leaving'].includes(n.motionPhase)||n.streetTransitionPhase==='entering'||n.streetTransitionPhase==='exiting';
 function continuityPresence(a,b,room,place){
  const onCamera=room===presentedRoom;
  if(room!=='street'){
   if(!onCamera)return allowDistantSpeech&&autonomousPublicTalk?.(place)===true&&distantTalkWitness?.(a,b,place)===true;
   const x=presented?.get(a.id),y=presented?.get(b.id);
   return !!(x&&y&&[x,y].every(n=>!n.walking&&!n.route?.length&&!n.held&&!stuckInTransit(n))&&
    distance(x,y)<=3.6&&canNearbyTalk?.(x,y,place)!==false);
  }
  if(!onCamera&&(!allowDistantSpeech||!autonomousPublicTalk?.('street')||distantTalkWitness?.(a,b,'street')!==true))return false;
  const x=onCamera?presented?.get(a.id):passingWitness?.(a);
  const y=onCamera?presented?.get(b.id):passingWitness?.(b);
  return !!(x&&y&&[x,y].every(n=>!n.walking&&!n.route?.length&&!stuckInTransit(n))&&
   roomToStop(x,y)&&canStopHere?.(x,y)!==false&&canGreet?.(x,y)!==false&&
   (onCamera||streetPauseSpace(x,y)));
 }
 function groupPair(a,b,room){
  if(!match(a,b,room))return false;
  if(!presented||room!==presentedRoom)return true;
  const x=presented.get(a.id),y=presented.get(b.id);
  return !!(x&&y&&![x,y].some(n=>n.walking||stuckInTransit(n)||n.motionPhase==='moving')&&distance(x,y)<=5.3);
 }
 function trafficInterrupted(ex){
  if(ex.room!=='street')return false;
  return ex.members.some(id=>{const n=cast.get(id),v=ex.room===presentedRoom?presented?.get(id):null;return n&&(stuckInTransit(n)||v&&stuckInTransit(v));});
 }
 function canContinue(ex){
  if(trafficInterrupted(ex))return false;
  if(ex.group){
   const actors=ex.members.map(id=>cast.get(id));
   return actors.every((a,i)=>groupReady(a)&&a.plan.key===ex.keys[i]&&actors.slice(i+1).every(b=>groupPair(a,b,ex.room)));
  }
  const [a,b]=ex.members.map(id=>cast.get(id));
  if(ex.scheduledFriend&&(!a||!b||urgent(a)||urgent(b)||!friendTermsAllowTalk(a,b)||!friendScenePresent(a,b,ex.place,ex.room)))return false;
  if(ex.casual){
   if(ex.autonomous&&(!autonomousPublicTalk?.(ex.place)||ex.place==='street'&&(!roomToStop(a,b)||canGreet?.(a,b)===false)))return false;
   const ready=n=>ex.betweenTasks?canChatBetweenTasks(n,ex.place):idleSocialReady(n);
   if(!ready(a)||!ready(b))return false;
   // A nearby exchange can outlive the player's camera, but only while the
   // neighbours still share a real speaking space. Its origin is not evidence.
   if(ex.room!==presentedRoom&&distantTalkWitness&&distantTalkWitness(a,b,ex.place)!==true)return false;
   if(ex.room===presentedRoom&&presented){
    const x=presented.get(a.id),y=presented.get(b.id);
    if(!x||!y||!ready(x)||!ready(y)||canNearbyTalk?.(x,y,ex.place)===false)return false;
   }
  }
  if(ex.witnessedPresence&&!continuityPresence(a,b,ex.room,ex.place))return false;
  if(ex.passing&&busierPublicLife){
   const x=passingWitness?.(a)??(passingWitness?null:a),y=passingWitness?.(b)??(passingWitness?null:b);
   if(!x||!y||distance(x,y)>4.1||canGreet?.(x,y)===false)return false;
  }
  return match(a,b,ex.room)&&a.plan.key===ex.keys[0]&&b.plan.key===ex.keys[1]&&
   (!ex.longTalk||isAvailableForTalk(a)&&isAvailableForTalk(b)&&allowLongTalk?.(a)&&allowLongTalk?.(b));
 }
 function specialStreetScene(c){return c.sceneStory||c.shop||c.props||c.socialPlan||c.world||c.relation||c.memoryScene;}
 function prepareGenerated(ex,actors,time,{fallback=false,generator=generateScene}={}){
  if(!generator)return !fallback;
  if(presentedRoom&&ex.room!==presentedRoom&&(!allowDistantSpeech||ex.passing&&!busierPublicLife))return false;
  if(ex.lines.length>12)ex.lines=ex.lines.slice(0,12);
  const key=actors.map(n=>n.id).sort().join(':');
  const past=log.filter(row=>row.minute<=ex.minute&&row.origin==='openai'&&!row.privateAside&&!row.lines.some(([,text])=>marksPrivateAside(text))&&row.people.some(id=>ex.members.includes(id))).slice(-8);
  const sameCast=past.filter(row=>row.people.length===ex.members.length&&row.people.every(id=>ex.members.includes(id)));
  const avoid=new Set(sameCast.flatMap(row=>row.lines.map(([,line])=>normalizeLine(line))));
  const socialHistory=ex.autonomous?log.filter(row=>row.outcome==='complete'&&!row.privateAside&&
   !row.lines.some(([,line])=>marksPrivateAside(line))&&row.people.length===ex.members.length&&
   row.people.every(id=>ex.members.includes(id))&&PERSONAL_SUBJECTS.has(row.subject)&&
   row.minute<=ex.minute&&ex.minute-row.minute<=2880).slice(-1).map(row=>({
    place:row.place,minute:row.minute,lines:row.lines.slice(-2)
   })):[];
  const request=generator({actors,ex,now:time,socialHistory,avoid:[...avoid].slice(-36),
   pairExperience:ties.get(key)||null,
   priorTopics:past.filter(r=>r.people.every(id=>ex.members.includes(id))).slice(-3).map(r=>({place:r.place,minute:r.minute}))});
  if(!request||typeof request.then!=='function')return false;
  const prep={started:time,state:'pending',fallback};ex.generation=prep;
  request.then(reply=>{
   const lines=Array.isArray(reply)?reply:reply?.lines;
   if(!Array.isArray(lines)||lines.length!==ex.lines.length){prep.state='failed';return;}
   const keys=lines.map(l=>typeof l==='string'?normalizeLine(l):'');
   // A repeated greeting must not erase an otherwise distinct exchange.
   const sameExchange=sameCast.some(row=>row.lines.length===keys.length&&row.lines.every(([id,line],i)=>id===ex.lines[i].speakerId&&normalizeLine(line)===keys[i]));
   if(keys.some(k=>!k)||!ex.passing&&(sameExchange||new Set(keys).size===1)||
    lines.some(l=>l.length>150||npcOverseerReference(l))){prep.state='failed';return;}
   prep.lines=lines;
   if(typeof reply?.checkWorld==='function')prep.checkWorld=reply.checkWorld;
   if(Array.isArray(reply?.thoughts)&&reply.thoughts.length===lines.length)
    prep.thoughts=reply.thoughts.map(t=>typeof t==='string'&&t.length<=150&&!npcOverseerReference(t)?t:'');
   prep.state='ready';
  },()=>{prep.state='failed';});
  return true;
 }
 function playGenerated(ex,time){
  const prep=ex.generation;
  if(!prep)return 'play';
  if((prep.polish||prep.fallback)&&(prep.state==='failed'||prep.state==='ready'&&prep.checkWorld&&!prep.checkWorld()||time-prep.started>(prep.fallback?12:5))){
   ex.start=time;ex.end=time+ex.lines.at(-1).until;ex.generation=null;return 'play';
  }
  if(prep.state==='failed'||time-prep.started>15)return 'stop';
  if(prep.state==='pending')return 'hold';
  const delay=ex.contentStart?0.75:0;
  let offset=delay;
  ex.lines=ex.lines.map((line,i)=>{
   const text=prep.lines[i],onset=offset;
   offset+=prep.polish?polishedTurnDuration(text,line.speakerId):ex.passing?(busierPublicLife?clamp(.72+text.length/90,.85,1.45):clamp(1+text.length/32,1.3,3.2)):clamp(1.8+text.length/23,2.1,7.5);
   return {...line,text,onset,until:offset};
  });
  // A private conclusion may never be spoken if the scene is interrupted.
  // Classify the exchange before publishing a prefix, retaining only the flag.
  if(prep.lines.some(marksPrivateAside))ex.privateAside=true;
  ex.start=time;ex.end=time+offset;ex.origin='openai';ex.generation=null;
  if(prep.checkWorld){ex.checkWorld=prep.checkWorld;ex.worldCheckedTurns=0;}
  if(ex.autonomous)ex.subject='Conversation sociale';
  // Do not pair freshly generated dialogue with private thoughts drafted for
  // a different script, nor remember an opening that nobody actually spoke.
  if(prep.polish)return 'play';
  ex.turnThoughts=prep.thoughts;
  ex.thoughts=ex.lines.slice(0,2).map((l,i)=>[l.speakerId,prep.thoughts?.[i]||'']).filter(x=>x[1]);
  return 'play';
 }
 function beginPublicGroup(people,room,time,minute,occupied,opportunity){
  if((roomUse.get(room)||0)>0||active.size>=MAX_ACTIVE)return;
  const place=room.split(':').at(-1),outside=room==='street';
  // Street groups are only for residents already spending time in a park.
  // They never claim the carriageway, create a movement hold or stop passers.
  const domain=outside?'jardin':place,topics=groupTopics[domain];
  if(!topics)return;
  // Pick the largest nearby cluster, with a small bounded search.
  const possible=people.filter(n=>groupReady(n)&&!occupied.has(n.id)&&(!outside||n.plan.parkPause&&n.plan.outdoor)).slice(0,9);
  if(possible.length<3)return;
  if(topics.every(([topic])=>usedMoments.has('groupe:'+room+':'+topic)))return;
  const adjacent=new Set();
  for(let i=0;i<possible.length-1;i++)for(let j=i+1;j<possible.length;j++){
   const a=possible[i],b=possible[j],key=keyFor(a.id,b.id);
   if(!pending.has(key)&&(!outside||(a.plan.pocketPark||a.plan.place)===(b.plan.pocketPark||b.plan.place))&&groupPair(a,b,room))adjacent.add(key);
  }
  let best=null,bestRank=-Infinity;
  function inspect(actors,start){
   if(actors.length>=3&&actors.filter(n=>n.plan.kind!=='meal').length>=2){
    const key=actors.map(n=>n.id).sort().join(':');
    const rank=actors.length*1000+hash(key+opportunity)%500;
    if(rank>bestRank&&minute-(groupRecent.get(key)??-Infinity)>=(realTime?7:160)) {best={key,actors:[...actors]};bestRank=rank;}
   }
   if(actors.length===5)return;
   for(let i=start;i<possible.length;i++){
    const a=possible[i];
    if(actors.every(b=>adjacent.has(keyFor(a.id,b.id))))inspect([...actors,a],i+1);
   }
  }
  inspect([],0);
  if(!best)return;
  const {key,actors}=best;
  const offset=hash(key+opportunity)%actors.length;actors.push(...actors.splice(0,offset));
  const members=actors.map(a=>a.id),start=hash(key+Math.floor(minute/(realTime?3:65)))%topics.length;
  const index=[...topics.keys()].map(i=>(i+start)%topics.length).find(i=>!usedMoments.has('groupe:'+room+':'+topics[i][0]));
  if(index===undefined)return;
  const [topic,script]=topics[index];
  const directions=[[0,1],[1,2],[2,0],[0,2],[2,1],[1,0]];
  const texts=[...script];
  if(members.length>3){
   const [question,answer,close]=groupExtra[domain][index];
   // The existing third voice hands the floor to the fourth; only the
   // actual recipients hear each line. The fifth can disagree or add a view.
   directions.splice(4,2,[2,3],[3,members.length===5?4:1],[members.length===5?4:1,0]);
   texts.splice(4,2,texts[4]+' '+question,answer,close);
  }
  let elapsed=0;
  const lines=texts.map((text,i)=>{
   const [speaker,to]=directions[i],onset=elapsed;
   elapsed+=clamp(2+text.length/23,3.6,7.5);
   return {speakerId:members[speaker],listenerId:members[to],heardBy:members.filter((_,j)=>j!==speaker),text,
    key:'voisins-'+serial+'-'+i,turn:i,onset,until:elapsed};
  });
  serial++;
  const ex={group:topic,room,members,keys:actors.map(a=>a.plan.key),start:time,end:time+elapsed,
   minute:clamp(Math.floor(minute),0,1e8),lines,place,context:actors.map(a=>contextAtStart(a,place)),minimumSpoken:generateScene?2:1};
  if(!prepareGenerated(ex,actors,time))return;
  active.set('groupe:'+key,ex);
  groupRecent.set(key,minute);if(groupRecent.size>96)groupRecent.delete(groupRecent.keys().next().value);
  usedMoments.set('groupe:'+room+':'+topic,minute);
  roomUse.set(room,1);for(const id of members)occupied.add(id);
  utter(active.get('groupe:'+key),time,minute);
 }
 const participants=()=>new Set([...active.values()].flatMap(ex=>ex.members));
 function advance({time,minute,paused=false,locate,visibleRoom,visibleActors,observer}){
  if(!Number.isFinite(time)||!Number.isFinite(minute)||!locate)return;
  if(time<lastTime||time-lastTime>18){for(const [key,ex] of active)end(key,ex,time,minute,false);active.clear();recent.clear();followUps.clear();nextScan=time;nearbyAgain=time;distantAgain=time;distantRoomLast.clear();nextThought=null;}
  lastTime=time;lastMinute=minute;
  if(paused){pausedAt??=time;return;}
  if(pausedAt!==null){
   const delay=time-pausedAt;for(const ex of active.values()){ex.start+=delay;ex.end+=delay;}
   for(const [id,until]of recent)recent.set(id,until+delay);
   if(nextThought!==null)nextThought+=delay;
   pausedAt=null;nextScan=time;
  }
  if(time<nextScan)return;
  nextScan=time+.65;
  presentedRoom=visibleRoom;presented=visibleRoom&&Array.isArray(visibleActors)?new Map(visibleActors.map(a=>[a.id,a])):null;
  scenes.clear();
  for(const n of cast.values())if(eligible(n))scenes.set(n.id,socialScene(locate(n)));
  for(const [key,ex]of active){
   const stillHere=canContinue(ex);
   if(stillHere&&ex.generation){
    const phase=playGenerated(ex,time);
    if(phase==='hold')continue;
    if(phase==='stop'){end(key,ex,time,minute,false);continue;}
   }
   if(stillHere&&ex.checkWorld){
    const due=ex.lines.filter(l=>l.onset<=time-ex.start).length;
    if(due>ex.worldCheckedTurns){
     if(!ex.checkWorld()){end(key,ex,time,minute,false);continue;}
     ex.worldCheckedTurns=due;
    }
   }
   if(stillHere)utter(ex,time,minute);
   const answered=ex.everyday&&ex.transcript?.lines.length===ex.lines.length;
   if(!stillHere||time>=ex.end)end(key,ex,time,minute,answered||stillHere&&time>=ex.end);
  }
  observeAfter(minute,locate);
  if(!generateScene)reflectAlone(time,minute,locate);
  if(active.size>=MAX_ACTIVE)return;
  const occupied=participants();roomUse.clear();pairs.clear();
  for(const ex of active.values())roomUse.set(ex.room,(roomUse.get(ex.room)||0)+1);
  for(const n of cast.values()){
   const room=scene(n);if(!room||occupied.has(n.id)||(recent.get(n.id)||0)>time)continue;
   if(!pairs.has(room))pairs.set(room,[]);pairs.get(room).push(n);
  }
  const opportunity=realTime?Math.floor(time/9):Math.floor(minute/12);
  for(const [key,entry] of pending)if(minute-entry.interrupted>resumeAge||minute<entry.interrupted)pending.delete(key);
  if(groundedOnly){
   const stamp=archiveVersion+':'+Math.floor(minute);
   if(stamp!==continuityStamp){continuityStamp=stamp;const old=buildRelationContinuity(log,minute),recent=livingThreadIndex(log,minute);priorDecision=(a,b,c)=>recent.scene(a,b,c)||old(a,b,c);}
  }
  const recentBeats=groundedOnly?[...beatSeen].filter(([,at])=>minute-at<20).map(([id])=>id):recentTopics;
  const candidates=[];for(const [key,when]of usedMoments)if(minute-when>(realTime&&key.startsWith('groupe:')?5:25))usedMoments.delete(key);
  const rooms=[...pairs].sort(([a],[b])=>Number(b===presentedRoom)-Number(a===presentedRoom));
  for(const [room,people]of rooms){
   if(!purposefulSpeech&&(!allowDistantSpeech||room===presentedRoom))beginPublicGroup(people,room,time,minute,occupied,opportunity);
   if((roomUse.get(room)||0)>=MAX_PER_ROOM)continue;
   for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++){
    const a=people[i],b=people[j],key=keyFor(a.id,b.id),tie=ties.get(key),script=authored.get(key);
    if(occupied.has(a.id)||occupied.has(b.id)||!match(a,b,room))continue;
    const moving=room==='street'&&[a,b].some(n=>n.walking||n.route?.length);
    if(groundedOnly&&moving&&(busierPublicLife||presented&&presentedRoom===room)&&(!purposefulSpeech||busierPublicLife)){
     const view=presentedRoom===room?presented:null;
     const x=passingWitness?passingWitness(a):view?view.get(a.id):a,
      y=passingWitness?passingWitness(b):view?view.get(b.id):b;
     const past=passedPairs.get(key);
     const usable=x&&y&&[x,y].every(n=>!stuckInTransit(n))&&
      (past===undefined||minute-past>=(busierPublicLife?15:45))&&[a,b].every(n=>novel(lastPass,n.id,minute,1));
     if(usable&&canGreet?.(x,y)!==false){
      const passing=passingGreeting(a,b,{minute,more:busierPublicLife,distance:distance(x,y),relation:social?.relation?.(a.id,b.id),tie,emotionFor});
      if(passing)candidates.push({a,b,room,key,score:purposefulSpeech?-4:busierPublicLife?64:-10,passing});
     }
    }
    const continuation=pending.get(key);
    if(continuation&&minute-continuation.interrupted>=1&&!urgent(a)&&!urgent(b)&&!pressured(a)&&!pressured(b)&&!a.walking&&!b.walking&&
      (continuation.calendarKey?calendarContinuation(continuation,a,b,room==='street'?'street':room.split(':').at(-1),room):!purposefulSpeech)){
     candidates.push({a,b,room,key,score:125,continuation});continue;
    }
    const story=storyDialogue?.(a.id,b.id,minute);
    const sceneStory=story&&!played.has(story.id)&&!urgent(a)&&!urgent(b)?story:null;
    const place=room==='street'?'street':room.split(':').at(-1);
    const maybeMarket=marketScene?.(a,b,{place,minute,groundedOnly}),shop=maybeMarket&&!usedMoments.has(maybeMarket.moment)?maybeMarket:null;
    const proposal=!shop&&!sceneStory&&propScene?.(a,b,{room,place,minute});
    const props=proposal&&!usedMoments.has(proposal.moment)?proposal:null;
    const indoorOuting=groundedOnly&&place!=='street';
    const socialPlan=!shop&&!sceneStory&&!props&&outings?.scene&&(!indoorOuting||continuityPresence(a,b,room,place))?
     outings.scene(a,b,{place,minute}):null;
    const available=!sceneStory&&!shop&&!props&&!socialPlan;
    const relational=available?social?.relation?.(a.id,b.id):null;
    const extended=!purposefulSpeech&&available&&allowLongTalk?longNeighbourScene(a,b,{place,minute,relation:relational,tie,
     history:chapters.get(key)||[],recent:recentBeats,strictRecent:groundedOnly,respect:allowLongTalk}):null;
    const deep=!purposefulSpeech&&available&&allowClose?closeNeighbourScene(a,b,{place,minute,relation:relational,tie,
     history:(chapters.get(key)||[]).filter(r=>!longTalkInfo(r.beat)),recent:recentBeats,strictRecent:groundedOnly,respect:allowClose}):null;
    const fact=available?(worldScene?.(a,b,{place,minute,recent:lastTopics.get(key)||[]})||scheduledFriendScene(a,b,{place,room,minute,time})):null;
    const grounded=!purposefulSpeech||fact?.documented||fact?.lesson||fact?.consultation||fact?.careerOffer?fact:null;
    const candidate=available?priorDecision?.(a,b,{place}):null;
    const presenceSafe=!candidate?.continuity||continuityPresence(a,b,room,place);
    const follow=candidate&&presenceSafe&&!usedMoments.has(candidate.moment)?candidate:null;
    const update=follow?.continuity?follow:grounded?.documented&&!usedMoments.has(grounded.moment)?grounded:follow||extended||deep||grounded;
    const world=update&&!usedMoments.has(update.moment)?update:null;
    const proposed=world||props||shop||socialPlan||tie&&minute-tie.last<105?null:social?.scene(a,b,{place,minute});
    const relation=!purposefulSpeech||proposed?.report||['repair','rivalry','rendez-vous','couple','alliance'].includes(proposed?.reward)?proposed:null;
    const memoryScene=!world&&!relation&&!socialPlan&&!props&&!shop&&!sceneStory&&(!tie||minute-tie.last>=(realTime?4:20))?
     memory?.scene(a,b,{place,minute,relationship:social?.relation?.(a.id,b.id),minAge:realTime?5:20}):null;
    const special=sceneStory||shop||props||socialPlan||world||relation||memoryScene;
    if(purposefulSpeech&&time>=distantAgain&&room!==presentedRoom&&workplaceSocialBreak?.(place)&&
       !sceneStory&&!shop&&!props&&!world&&!socialPlan&&[a,b].every(n=>canChatBetweenTasks(n,place))&&
       (relational?.enmity||0)<23&&(relational?.rivalry||0)<38&&(tie?.affinity||0)>-4&&
       minute-(distantRoomLast.get(room)??-Infinity)>=35){
     const pairRows=log.slice(-100).filter(row=>row.place===place&&row.people.includes(a.id)&&row.people.includes(b.id));
     // A real finished work exchange gives colleagues a natural opening to
     // change topics. Never start a new scene during a task or a transaction.
     const recentWork=pairRows.some(r=>r.outcome==='complete'&&minute-r.minute>=0&&minute-r.minute<=8&&
      r.context?.every(c=>c.kind==='work')&&r.lines.some(([,line])=>/relevé|quart/i.test(line)));
     const past=pairRows.filter(row=>PERSONAL_SUBJECTS.has(row.subject));
     if(recentWork&&!past.some(r=>minute-r.minute<90)){
      const talk=personalPause(a,b,minute,past,place,relational,'between-tasks',tie);
      if(talk){candidates.push({a,b,room,key,score:42,nearby:talk.lines,subject:talk.subject,bond:talk.bond,socialMove:talk.socialMove,autonomous:true,betweenTasks:true});continue;}
     }
    }
    if(purposefulSpeech&&!special){
     if((friendDialogue[key]?.place===place||a.plan.calendarVenue===place&&b.plan.calendarVenue===place)&&a.plan.meetingId===key&&b.plan.meetingId===key)continue;
     // Give first refusal to real business, goals and planned encounters.
     // This local fallback only starts among two nearby people already at liberty.
     const x=presented?.get(a.id),y=presented?.get(b.id);
     const history=passedPairs.get(key),driveA=conversationInitiative(a),driveB=conversationInitiative(b);
     const initiative=Math.max(driveA,driveB),cooldown=Math.round(clamp(25+(52-initiative)*.34,16,38));
     if(time>=nearbyAgain&&observer&&room===presentedRoom&&x&&y&&
        [x,y].every(n=>idleSocialReady(n)&&distance(n,observer)<=10)&&
        (history===undefined||minute-history>=cooldown)&&
        (place!=='street'||roomToStop(x,y)&&canStopHere?.(x,y)!==false)&&
        canNearbyTalk?.(x,y,place)!==false&&
        (relational?.enmity||0)<23&&(relational?.rivalry||0)<38&&(tie?.affinity||0)>-4&&
        distance(x,y)>0.6&&distance(x,y)<=(place==='street'?2.55:3.6)){
      const past=log.slice(-100).filter(row=>row.minute<=minute&&row.people.includes(a.id)&&row.people.includes(b.id)&&PERSONAL_SUBJECTS.has(row.subject));
      const natural=generatePublicSocial&&autonomousPublicTalk?.(place)&&personalPause(a,b,minute,past,place,relational,'nearby',tie);
      if(natural)candidates.push({a,b,room,key,score:-5,nearby:natural.lines,subject:natural.subject,bond:natural.bond,
       socialMove:natural.socialMove,autonomous:true,nearbyWitness:true});
      else{
      const variants=nearbyTopics[place]||nearbyTopics.public;
      const topicIndex=(hash(key)+Math.floor(minute/25))%variants.length;
      const sentences=variants[topicIndex];
      const ids=Math.abs(driveA-driveB)>=8?(driveA>driveB?[a.id,b.id]:[b.id,a.id]):hash(key+':'+Math.floor(minute/25))%2?[a.id,b.id]:[b.id,a.id];
      candidates.push({a,b,room,key,score:-5+(initiative-52)*.05,nearby:sentences.map((text,i)=>({
       speakerId:ids[i%2],listenerId:ids[1-i%2],text
      }))});
      }
     }
     // The active simulation also knows who actually arrived at another
     // public venue. Do not require a rendered actor or the player's presence.
     const strained=socialBondForDialogue(relational,tie)==='strained';
     const canSharePause=!strained||place!=='street'&&(relational?.enmity||0)<70&&(relational?.rivalry||0)<78;
     const distanceCooldown=strained?65:cooldown;
     if(time>=distantAgain&&room!==presentedRoom&&autonomousPublicTalk?.(place)&&
        (history===undefined||minute-history>=distanceCooldown)&&
        [a,b].every(idleSocialReady)&&
        (place!=='street'||roomToStop(a,b)&&streetPauseSpace(a,b,people)&&canGreet?.(a,b)!==false)&&
        canSharePause){
      const previous=log.slice(-100).filter(row=>row.minute<=minute&&row.people.includes(a.id)&&row.people.includes(b.id)&&
       PERSONAL_SUBJECTS.has(row.subject));
      const readyAt=Math.max(0,...previous.map(row=>row.minute));
      const chance=strained?.11:clamp(.33+(initiative-50)*.009+(relational?.friendship||0)*.002,.12,.92);
      if((!previous.length||minute-readyAt>=distanceCooldown)&&
         hash(key+':independent:'+Math.floor(minute/5))%100<100*chance){
       const talk=personalPause(a,b,minute,previous,place,relational,'',tie);
       if(talk)candidates.push({a,b,room,key,score:-10+initiative*.05,nearby:talk.lines,subject:talk.subject,bond:talk.bond,socialMove:talk.socialMove,autonomous:true});
      }
     }
     continue;
    }
    if(streetGrounding&&place==='street'&&!sceneStory&&!shop&&!props&&!socialPlan&&!world?.cue&&!world?.documented&&!memoryScene&&!(purposefulSpeech&&relation))continue;
    if(!special&&groundedOnly&&(a.walking||b.walking||a.route?.length||b.route?.length||
     (pressured(a)||pressured(b))&&!(busierPublicLife&&onSameShift(a,b,place))))continue;
    if(!special&&groundedOnly&&!novel(pairTried,key,minute,2))continue;
    if(!special&&!groundedOnly&&a.plan.kind==='work'&&b.plan.kind==='work')continue;
    const close=(relational?.friendship||0)>=34||!!relational?.colleagueVenue||!!script;
    if(!special&&tie&&minute-tie.last<(realTime?(close?3:5):script?48:95))continue;
    let interest=null;
    if(!special&&groundedOnly){
     const view=room===presentedRoom?presented:null;
     const x=view?.get(a.id)||a,y=view?.get(b.id)||b;
     const clear=place!=='street'||roomToStop(x,y)&&streetPauseSpace(x,y,people)&&canStopHere?.(x,y)!==false;
     interest=publicChatInterest(a,b,{place,clear,relation:relational,tie,distance:distance(x,y)});
    }
    if(interest){
     if(hash(key+':pause:'+opportunity)%100>=100*(busierPublicLife?Math.min(.94,interest.chance*1.22):interest.chance))continue;
    }else if(!special&&!script&&!tie&&!(busierPublicLife&&place!=='street')&&hash(key+opportunity)%(realTime?(close?1:2):4)!==0)continue;
    const appeal=social?.priority(a,b,{place,time})||0;
    const initiative=[a,b].filter(n=>['curiosity','initiative'].includes(civilianDrive(n))).length;
    if(!special&&appeal<-20)continue;
    const score=(sceneStory?100:shop?54:props?47:socialPlan?40:world?.continuity?51:world?37:relation?32:memoryScene?27:0)+appeal+(script?12:0)+(tie?Math.min(8,tie.affinity):0)+(!a.walking&&!b.walking?5:0)
     -(pressured(a)||pressured(b)?5:0)+(hash(key+opportunity)%17)+initiative*3+(interest?8*interest.chance:0);
    candidates.push({a,b,room,key,script,tie,score,sceneStory,shop,props,socialPlan,world,relation,memoryScene,interest});
   }
  }
  candidates.sort((a,b)=>(allowDistantSpeech?Number(b.room===presentedRoom)-Number(a.room===presentedRoom):0)||Number(!!a.autonomous)-Number(!!b.autonomous)||
   (a.autonomous?(distantRoomLast.get(a.room)??-1)-(distantRoomLast.get(b.room)??-1):0)||b.score-a.score);
  for(const c of candidates){
   if(active.size>=MAX_ACTIVE)break;
   if((roomUse.get(c.room)||0)>=MAX_PER_ROOM||occupied.has(c.a.id)||occupied.has(c.b.id)||groundedOnly&&c.world?.beat&&!novel(beatSeen,c.world.beat,minute,20)||(c.shop&&usedMoments.has(c.shop.moment)||c.props&&usedMoments.has(c.props.moment)||c.world&&usedMoments.has(c.world.moment)))continue;
   if(c.nearby){
    if(time<(c.autonomous?distantAgain:nearbyAgain)||roomUse.has(c.room))continue;
    const ids=[c.a.id,c.b.id],place=c.room==='street'?'street':c.room.split(':').at(-1);
    if(c.autonomous&&c.room!==presentedRoom&&distantTalkWitness&&distantTalkWitness(c.a,c.b,place)!==true)continue;
    let duration=0;
    const lines=c.nearby.map((line,i)=>{
     const onset=duration;duration+=Math.max(3.25,polishedTurnDuration(line.text,line.speakerId));
     return {...line,key:'voisins-'+serial+'-'+i,turn:i,onset,until:duration};
    });
    serial++;
    const ex={room:c.room,members:ids,keys:[c.a.plan.key,c.b.plan.key],start:time,end:time+duration,lines,
     minimumSpoken:2,place,subject:c.subject||(place==='cafe'?'Une pause au café':place==='street'?'En se croisant dans la ville':'Une pause entre voisins'),
     minute:Math.floor(minute),context:[c.a,c.b].map(n=>contextAtStart(n,place)),casual:true,autonomous:!!c.autonomous,betweenTasks:!!c.betweenTasks,bond:c.bond,socialMove:c.socialMove};
    if(c.autonomous&&generatePublicSocial)prepareGenerated(ex,[c.a,c.b],time,{fallback:true,generator:generatePublicSocial});
    active.set(c.key,ex);
    if(c.autonomous&&!c.nearbyWitness){distantAgain=time+duration+18;distantRoomLast.set(c.room,minute);}
    else nearbyAgain=time+duration+18;
    mark(passedPairs,c.key,minute);for(const id of ids)occupied.add(id);
    roomUse.set(c.room,1);utter(ex,time,minute);
    continue;
   }
   if(c.passing){
    const ids=[c.a.id,c.b.id],shortLines=c.passing.lines.map((l,i)=>({...l,key:'voisins-'+serial+'-'+i,turn:i,onset:i*1.1,until:(i+1)*1.1}));
    serial++;
    const ex={room:c.room,members:ids,keys:[c.a.plan.key,c.b.plan.key],start:time,end:time+2.2,
     lines:shortLines,minimumSpoken:2,place:'street',subject:PASSING,passing:true,
     minute:Math.floor(minute),context:[c.a,c.b].map(n=>contextAtStart(n,'street'))};
    if(!purposefulSpeech&&!prepareGenerated(ex,[c.a,c.b],time))continue;
    active.set(c.key,ex);
    mark(passedPairs,c.key,minute);for(const id of ids){occupied.add(id);mark(lastPass,id,minute);}
    roomUse.set(c.room,(roomUse.get(c.room)||0)+1);
    continue;
   }
   if(c.continuation){
    if(continuePaused(c.key,c.continuation,c.a,c.b,c.room,time,minute)){
     occupied.add(c.a.id);occupied.add(c.b.id);roomUse.set(c.room,(roomUse.get(c.room)||0)+1);
    }
    continue;
   }
   let {a,b}=c;
   if(pressured(a)&&!pressured(b)||!pressured(a)&&!pressured(b)&&hash(c.key+serial)%2)[a,b]=[b,a];
   const place=c.room==='street'?'street':c.room.split(':').at(-1);
   if(c.interest?.first){if(c.interest.first===b.id)[a,b]=[b,a];}
   else if(groundedOnly&&!specialStreetScene(c)&&place!=='street'&&civilianDrive(b)==='curiosity'&&civilianDrive(a)==='reserve')[a,b]=[b,a];
   const canPause=place==='street'&&foreground?.(a,b)&&roomToStop(a,b)&&canStopHere?.(a,b)!==false;
   let response=c.sceneStory||c.shop||c.props||c.socialPlan||c.world||c.memoryScene||(c.relation?{delta:c.relation.delta??2,reward:c.relation.reward,report:c.relation.report,mood:c.relation.mood,thoughts:c.relation.thoughts,lines:c.relation.lines.map((text,i)=>{const speakerId=c.relation.speakers?.[i]||(i%2?b.id:a.id);return {speakerId,listenerId:speakerId===a.id?b.id:a.id,text};})}:dialogue(a,b,c.tie||{count:0,affinity:0},c.script,minute,place,lastTopics.get(c.key)||[],social?.relation?.(a.id,b.id),recentTopics,canPause,groundedOnly,t=>!novel(heardRecently,normalizeLine(t),minute,5)));
   if(!response)continue;
   if(!purposefulSpeech&&!(groundedOnly&&c.shop)&&!response.approach&&!c.sceneStory&&!c.props&&(c.shop||c.relation)&&response.lines.length<=3&&response.lines.length>=2){
    const [p,q]=response.lines[0].speakerId===a.id?[a,b]:[b,a];
    const relation=social?.relation?.(p.id,q.id);
    const choose=(options,salt)=>{
     const start=hash(c.key+salt+serial)%options.length;
     const ordered=[...options.slice(start),...options.slice(0,start)];
     return ordered.find(x=>!recentOpeners.includes(Array.isArray(x)?x[0]:x))||ordered[0];
    };
    const originals=response.lines.map(x=>x.text);
    const staged=stageNeighbourMeeting(p,q,{lines:originals,choose,place,relation,encounters:c.tie?.count||0,atCounter:!!c.shop&&response.reward==='transaction'});
    if(staged.length>=4)response={...response,topic:originals[0],approach:true,lines:staged.map((text,i)=>({
     speakerId:i%2?q.id:p.id,listenerId:i%2?p.id:q.id,text
    }))};
   }
   // Ambient filler in the same pair or among nearby pairs should not
   // resurrect a stale question, especially after a temporary street jam.
   if(place==='street'&&!specialStreetScene(c)&&response.topic&&
    ((lastTopics.get(c.key)||[]).includes(response.topic)||recentTopics.includes(response.topic)))continue;
   if(!Array.isArray(response.lines)||response.lines.length<2||response.lines.length>(response.longTalk===true&&longTalkInfo(response.beat)?SOCIAL_MAX_LONG_TURNS:place==='bar'||chapterInfo(response.beat)||response.lesson||response.consultation?10:6)||
      response.lines.some((line,i)=>!line||![a.id,b.id].includes(line.speakerId)||
       line.listenerId!==(line.speakerId===a.id?b.id:a.id)||typeof line.text!=='string'||!line.text.trim()||line.text.length>165||npcOverseerReference(line.text)||
       (i>0&&(line.speakerId===response.lines[i-1].speakerId||line.text.trim()===response.lines[i-1].text.trim()))))continue;
   if(groundedOnly&&!c.sceneStory&&!c.shop&&!c.props&&!c.socialPlan&&!c.world?.documented&&!c.world?.lesson&&!c.world?.consultation&&!c.world?.careerOffer&&!c.memoryScene){
    const content=response.lines.slice(response.approach?2:0);
    // Avoid an immediate replay of the opening, not every similar reply
    // across the city for twelve hours of the one-to-one game clock.
    if(content[0]&&meaningful(content[0].text)&&!novel(heardRecently,normalizeLine(content[0].text),minute,5))continue;
   }
   const approach=response.approach&&(!(a.walking||b.walking)||canPause&&response.lines.length>=5)?0.75:0;
   let endAt=time+approach;
   const lines=response.lines.map((line,i)=>{
    const onset=endAt-time;endAt+=approach&&i<2?(i===0?1.15:1.7):i===0?1.45:clamp(2.0+line.text.length/23,3.6,7.5);
    return {...line,key:'voisins-'+serial+'-'+i,onset,until:endAt-time,story:c.sceneStory?.id,turn:i};
   });
   serial++;
   const ex={room:c.room,members:[a.id,b.id],keys:[a.plan.key,b.plan.key],start:time,end:endAt,delta:response.delta,lines,story:c.sceneStory?.id,
    witnessedPresence:response.continuity===true||groundedOnly&&place!=='street'&&!!response.outing,
    minute:clamp(Math.floor(minute),0,1e8),place,...(response.cue?{cue:response.cue}:{}),context:[a,b].map(n=>contextAtStart(n,place)),reward:response.reward,beat:response.beat,report:response.report,mood:response.mood,move:response.move,service:response.service,outing:response.outing,memory:response.memory,longTalk:response.longTalk===true,consultation:response.consultation,careerOffer:response.careerOffer,goalContact:response.goalContact,topic:response.topic,thread:response.thread,scheduledFriend:response.scheduledFriend===true,subject:response.continuity||response.goalContact||response.scheduledFriend?response.topic.slice(0,95):!specialStreetScene(c)?neighbourSubject(response.topic,place):'',everyday:groundedOnly&&!specialStreetScene(c),contentStart:approach?2:0,minimumSpoken:response.scheduledFriend===true?1:approach&&lines.length>=5?4:2};
   // Scene lines that trigger a world transaction or a precise story proof
   // remain canonical; ordinary or relationship exchanges are composed anew.
   const freeSpeech=!purposefulSpeech&&!c.world?.lesson&&!ex.goalContact&&!ex.story&&!ex.report&&!ex.memory&&!ex.move&&!ex.service&&!ex.outing&&!ex.consultation&&!ex.careerOffer&&!c.shop&&!c.props&&ex.reward!=='transaction';
   if(freeSpeech&&!prepareGenerated(ex,[a,b],time))continue;
   if(thoughtFor&&(!generateScene||purposefulSpeech)){
    const spokenIdeas=new Map();
    ex.turnThoughts=lines.map((l,i)=>String(response.thoughts?.[i]??readThought(cast.get(l.speakerId),cast.get(l.listenerId),{place,response,stage:ex.story||null,minute,turn:i,prior:lines[i-1]?.text||''})).slice(0,155)).map((thought,i)=>{
      if(!thought||npcOverseerReference(thought))return '';
      const key=thought.toLowerCase().replace(/\p{P}/gu,'');
      if(!(groundedOnly&&ex.move)&&(spokenIdeas.has(key)||groundedOnly&&!freshThought(lines[i].speakerId,thought,minute)))return '';
      spokenIdeas.set(key,i);return thought;
    });
    ex.thoughts=lines.slice(0,2).map((l,i)=>[l.speakerId,ex.turnThoughts[i]]).filter(v=>v[1]);
   }
   if(purposefulSpeech&&polishScene&&c.room===presentedRoom&&!ex.story&&!ex.move&&!ex.memory&&!response.continuity&&!ex.goalContact&&lines.length<=8){
    const historic=log.slice(-24).filter(row=>row.people.some(id=>ex.members.includes(id)));
    const avoid=[...new Set(historic.flatMap(row=>row.lines.map(([,speech])=>speech)).filter(s=>s.length<=120))].slice(-14);
    const choices=lines.map((line,i)=>{
     if(!ex.service)return [];
     if(i===0&&line.text.endsWith(' ?'))return [...new Set([line.text,line.text.replace(/^C’est combien pour /,'Ça coûte combien, ').replace(/^Combien pour /,'C’est combien, ').replace(/^Le ferment, c’est combien/,'Ça revient à combien, le ferment'),line.text.replace(/^C’est combien pour /,'Quel est le prix pour ').replace(/^Combien pour /,'Quel est le prix de ').replace(/^Le ferment, c’est combien/,'Le ferment est à quel prix')])];
     if(i===2)return [line.text,'Ça marche, je règle.','Parfait, je paie.','Ça me va, je règle.'];
     return [];
    });
    // Keep price, visible goods, the payment receipt, and committed outcomes authoritative.
    const locked=lines.flatMap((l,i)=>ex.service?(choices[i].length?[]:[i]):(i===lines.length-1||l.text.length>120?[i]:[]));
    if(lines.every(l=>l.text.length<=120)){
     const request=polishScene({actors:[a,b],ex,now:time,revision:{locked,avoid,choices}});
     if(request&&typeof request.then==='function'){
      const prep={started:time,state:'pending',polish:true};ex.generation=prep;
      request.then(reply=>{
       const improved=reply?.lines;
       if(!Array.isArray(improved)||improved.length!==lines.length){prep.state='failed';return;}
       const prior=new Set(avoid.map(normalizeLine));
       prep.lines=lines.map((line,i)=>{
        if(locked.includes(i))return line.text;
        const opts=choices[i],newLine=improved[i];
        if(opts.length){if(opts.includes(newLine)&&!prior.has(normalizeLine(newLine)))return newLine;
         return opts.find(v=>!prior.has(normalizeLine(v)))||line.text;}
        return typeof newLine==='string'&&newLine.trim()&&newLine.length<=150&&!npcOverseerReference(newLine)&&!prior.has(normalizeLine(newLine))?newLine:line.text;
       });
       prep.state=prep.lines.every((line,i)=>line===lines[i].text)?'failed':'ready';
      },()=>{prep.state='failed';});
     }
    }
   }
   if(observeAction)ex.initialActions=[a,b].map(n=>observeAction(n,{minute,location:locate(n)}));
   if(groundedOnly){if(!ex.generation)noteLine(lines[approach?2:0].text,minute);mark(pairTried,c.key,minute);if(ex.beat)mark(beatSeen,ex.beat,minute);}
   if(c.world)usedMoments.set(c.world.moment,minute);
   remember(c.key,response.topic||lines[0].text);recentOpeners.push(lines[0].text);if(recentOpeners.length>12)recentOpeners.shift();if(response.topic){recentTopics.push(response.topic);if(recentTopics.length>12)recentTopics.shift();}
   if((c.shop||c.props)&&!c.sceneStory)usedMoments.set((c.shop||c.props).moment,minute);
   const contentStart=approach?2:0;
   if(!c.sceneStory&&!c.shop&&!c.props&&!c.socialPlan&&!c.world&&!c.memoryScene&&
      !ex.report&&!ex.memory&&!ex.consultation&&!ex.careerOffer&&!ex.service&&styleScene&&!generateScene){
    const content=lines.slice(contentStart,contentStart+12);
    if(content.length>=2&&content.every(l=>l.text.length<=120))styleScene({a,b,ex,now:time,contentStart});
   }
   active.set(c.key,ex);utter(ex,time,minute);social?.started(a,b,{minute,report:ex.report});
   occupied.add(a.id);occupied.add(b.id);roomUse.set(c.room,(roomUse.get(c.room)||0)+1);
  }
  if(generateScene){
   if(!purposefulSpeech&&allowDistantSpeech)for(const [room,people]of rooms)if(room!==presentedRoom)beginPublicGroup(people,room,time,minute,occupied,opportunity);
   // Never let a private thought reserve the lane before nearby speech
   // has been considered. Motion and provider cadence are unchanged.
   if(!purposefulSpeech&&preferSoloThought?.(time))nextThought=time;
   reflectAlone(time,minute,locate);
  }
 }
 function view({time,room,visible=[],observer}){
  if(!room||!observer||pausedAt!==null||!active.size)return [];
  const byId=new Map(visible.map(n=>[n.id,n])),result=[];
  for(const ex of active.values()){
   if(ex.generation||ex.room!==room||time>=ex.end||!canContinue(ex))continue;
   const actors=ex.members.map(id=>byId.get(id)),[a,b]=actors;
   if(actors.some(a=>!a||distance(a,observer)>12)||actors.some((a,i)=>actors.slice(i+1).some(b=>distance(a,b)>5.3)))continue;
   if(actors.some(stuckInTransit))continue;
   const answer=(ex.contentStart||0)+3, pendingOuting=ex.outing?.status==='planned'&&!!outings?.canComplete;
   const checked=i=>(!ex.checkWorld||i<ex.worldCheckedTurns)&&(!pendingOuting||
    i<answer||i===answer&&ex.outingAnswerChecked||i>answer&&(ex.outingSettled||ex.outingWithdrawn));
   const line=ex.lines.find((l,i)=>time-ex.start<l.until&&checked(i));
   // Transactional lines stay hidden until the engine can speak them.
   const displayUntil=ex.lines.filter((turn,i)=>turn.onset<=time-ex.start&&checked(i)).length;
   const curb=!ex.group&&!ex.passing&&!ex.casual&&ex.room==='street'&&roomToStop(a,b)&&canStopHere?.(a,b)!==false;
   const hold=curb&&time-ex.start<14?ex.members.map((id,i)=>{
    const n=byId.get(id),other=byId.get(ex.members[1-i]);return {id,partnerId:other.id,exchangeId:ex.lines[0].key,
     startedAt:ex.start,expiresAt:Math.min(ex.end,ex.start+14),planKey:ex.keys[i],heading:Math.atan2(other.x-n.x,other.z-n.z)};
   }):null;
   if(line)result.push({...line,...(ex.transcript?{eventId:ex.transcript.eventId}:{}),...(ex.group?{members:[...ex.members],group:ex.group}:{}),approaching:time-ex.start<line.onset,hold,exchange:ex.lines.slice(Math.max(0,displayUntil-2),displayUntil),near:Math.min(distance(a,observer),distance(b,observer))});
  }
  return result.sort((a,b)=>a.near-b.near).slice(0,SOCIAL_MAX_BUBBLES);
 }
 return Object.freeze({
  advance,view,affinityFor:(a,b)=>({...ties.get(keyFor(a,b))}),
  speakingWith(id){
   if(pausedAt!==null)return [];
   for(const ex of active.values()){
    // Do not report a staged approach or a silent thought as an exchange.
    if(ex.transcript?.lines.length>=2&&ex.members.includes(id)&&canContinue(ex))return ex.members.filter(peer=>peer!==id);
   }
   return [];
  },
  recordThought(id,text,minute,place){
   if(generateScene)return requestSoloThought(cast.get(id),minute,place,lastTime);
   if(npcOverseerReference(text))return false;
   const row={minute:Math.floor(minute),place,people:[id],story:'',lines:[],outcome:'thought',thoughts:[[id,text]]};
   if(!validSocialLog(row,id=>cast.has(id)))return false;
   addRow(row);return true;
  },
  heardTopic:(subject,ids,since)=>Array.isArray(ids)&&ids.length===2&&log.some(r=>
   r.subject===subject&&r.minute>since&&r.people.length===2&&ids.every(id=>r.people.includes(id))&&
   r.outcome==='complete'&&!r.privateAside&&r.lines.length>=4),
  objectTalk:(resident,topic,minute,publicPlace)=>recentPublicObjectTalk(log,{resident,topic,minute,publicPlace}),
  continuity:(minute)=>livingThreadIndex(log,minute).pending,
  archive:()=>({version:archiveVersion,omitted,rows:log.map(copyLog)}),
  get archiveVersion(){return archiveVersion;},
  snapshot:()=>{
   const continuing=new Map(pending);
   for(const [key,ex] of active){
    const entry=ex.casual||trafficInterrupted(ex)?null:ex.resumeEntry&&!ex.transcript?ex.resumeEntry:pauseEntry(ex,lastMinute);
    if(entry)continuing.set(key,entry);
   }
   return {version:1,ties:[...ties.entries()].map(([key,t])=>[key,t.count,t.affinity,t.last]),omitted,
    ...(continuing.size?{pending:[...continuing.values()].slice(-SOCIAL_MAX_PENDING).map(copyPending)}:{}),
    log:log.map(r=>({...copyLog(r),outcome:r.outcome==='active'?'interrupted':r.outcome}))};
  }
 });
}

const copyLog=row=>({...row,...(row.thread?{thread:{...row.thread}}:{}),...(row.resume?{resume:{...row.resume}}:{}),...(row.group?{group:{topic:row.group.topic,left:[...row.group.left],turns:row.group.turns.map(t=>({to:t.to,heardBy:[...t.heardBy]}))}}:{}),people:[...row.people],lines:row.lines.map(l=>[...l]),...(row.thoughts?{thoughts:row.thoughts.map(l=>[...l])}:{}),...(row.turnThoughts?{turnThoughts:[...row.turnThoughts]}:{}),...(row.action?{action:{...row.action}}:{}),...(row.decision?{decision:{...row.decision}}:{}),...(row.context?{context:row.context.map(x=>({...x}))}:{})});
const asThought=row=>{
 const [speaker,text]=row.lines[0]||[];
 const thought=row.turnThoughts?.[0]||row.thoughts?.find(x=>x[0]===speaker)?.[1]||text;
 // Nobody replied; only the person's unsaid intention goes into the journal.
 const {turnThoughts,context,beat,subject,privateAside,...entry}=row;
 return {...entry,people:[speaker],lines:[],story:'',outcome:'thought',thoughts:[[speaker,thought]]};
};
const copyPending=p=>({...p,people:[...p.people],remaining:p.remaining.map(l=>[...l])});
const validMinute=n=>Number.isInteger(n)&&n>=0&&n<=1e8;
const resumeText=(s,max=165)=>typeof s==='string'&&s.length<=max;
const validResume=r=>r&&Object.keys(r).length===4&&validMinute(r.minute)&&contextPlace(r.place)&&resumeText(r.topic)&&resumeText(r.question);
export function validSocialPending(row,known){
 return row&&Object.keys(row).every(k=>['people','minute','interrupted','place','topic','question','remaining','delta','beat','longTalk','calendarKey'].includes(k))&&
  (row.calendarKey===undefined||calendarFriendKey(row.calendarKey)&&!row.beat&&!row.longTalk&&row.place!=='street')&&
  validResume({minute:row.minute,place:row.place,topic:row.topic,question:row.question})&&validMinute(row.interrupted)&&row.interrupted>=row.minute&&
  Number.isInteger(row.delta)&&row.delta>0&&row.delta<=6&&Array.isArray(row.people)&&row.people.length===2&&row.people[0]!==row.people[1]&&row.people.every(known)&&
  (row.beat===undefined||!!(chapterInfo(row.beat)||longTalkInfo(row.beat)))&&(row.longTalk===undefined||row.longTalk===true&&!!longTalkInfo(row.beat))&&
  Array.isArray(row.remaining)&&row.remaining.length>=1&&row.remaining.length<=(row.longTalk?SOCIAL_MAX_LONG_TURNS:10)&&
  row.remaining.every((l,i)=>Array.isArray(l)&&l.length===2&&row.people.includes(l[0])&&resumeText(l[1])&&!!l[1].trim()&&(!i||row.remaining[i-1][0]!==l[0]));
}
function validGroup(row){
 const g=row.group,people=row.people;
 return !!(g&&row.people?.length>=3&&row.people.length<=5&&new Set(people).size===people.length&&!row.story&&!row.resume&&!row.beat&&
  ['active','interrupted','complete'].includes(row.outcome)&&Object.keys(g).sort().join(',')==='left,topic,turns'&&
  resumeText(g.topic,90)&&g.topic.length>0&&Array.isArray(g.left)&&new Set(g.left).size===g.left.length&&g.left.every(id=>people.includes(id))&&
  (g.left.length===0||row.outcome==='interrupted')&&Array.isArray(row.lines)&&Array.isArray(g.turns)&&g.turns.length===row.lines.length&&g.turns.every((turn,i)=>{
   const speaker=row.lines[i]?.[0];
   return turn&&Object.keys(turn).sort().join(',')==='heardBy,to'&&Array.isArray(turn.heardBy)&&turn.heardBy.length===people.length-1&&
    new Set(turn.heardBy).size===people.length-1&&turn.heardBy.includes(turn.to)&&turn.heardBy.every(id=>people.includes(id)&&id!==speaker);
  }));
}
const socialOutcomes=new Set(['active','complete','deferred','disagreement','interrupted','thought','action']);
export const validObservationEventId=id=>typeof id==='string'&&/^nh-(?:legacy-)?[1-9][0-9]{0,14}$/.test(id);
export function validSocialLog(row,known){
 return row&&Object.keys(row).every(k=>['lines','minute','outcome','people','place','story','thoughts','turnThoughts','action','context','beat','resume','group','subject','decision','origin','eventId','privateAside','thread','calendarSpeech'].includes(k))&&(!Object.hasOwn(row,'eventId')||validObservationEventId(row.eventId))&&(!Object.hasOwn(row,'origin')||row.origin==='openai'&&row.outcome!=='action')&&(!Object.hasOwn(row,'group')||validGroup(row))&&
  (!Object.hasOwn(row,'privateAside')||row.privateAside===true&&!['thought','action'].includes(row.outcome))&&
  (!Object.hasOwn(row,'calendarSpeech')||row.calendarSpeech===true&&!['thought','action'].includes(row.outcome)&&row.place!=='street'&&row.people?.length===2&&!row.group&&!row.origin&&!row.story)&&
  (!Object.hasOwn(row,'thread')||validLivingThread(row))&&
  (!Object.hasOwn(row,'decision')||validSharedMove(row))&&
  (!Object.hasOwn(row,'subject')||!['action','thought'].includes(row.outcome)&&typeof row.subject==='string'&&row.subject.length>0&&row.subject.length<=95)&&
  (!Object.hasOwn(row,'resume')||!['action','thought'].includes(row.outcome)&&validResume(row.resume)&&row.resume.minute<=row.minute)&&
  (!Object.hasOwn(row,'beat')||!['thought','action'].includes(row.outcome)&&!!(chapterInfo(row.beat)||longTalkInfo(row.beat)))&&
  Number.isInteger(row.minute)&&row.minute>=0&&row.minute<=1e8&&typeof row.place==='string'&&/^[a-z_]{1,40}$/.test(row.place)&&
  typeof row.story==='string'&&/^(?:(?:signal|eau|table):[012])?$/.test(row.story)&&socialOutcomes.has(row.outcome)&&
  Array.isArray(row.people)&&((row.outcome==='action'&&row.people.length===1)||(row.outcome==='thought'&&row.people.length===1)||row.outcome!=='action'&&(row.group||row.people.length===2)&&row.people[0]!==row.people[1])&&row.people.every(known)&&
  (!Object.hasOwn(row,'context')||row.outcome!=='action'&&Array.isArray(row.context)&&row.context.length===row.people.length&&row.context.every((c,i)=>
   c&&Object.keys(c).sort().join(',')==='at,detail,id,kind,target'&&c.id===row.people[i]&&contextKind.has(c.kind)&&c.at===row.place&&
   (c.target===''||c.kind==='moving'&&contextPlace(c.target))&&(c.kind!=='moving'||c.at==='street')&&
   typeof c.detail==='string'&&c.detail.length<=82&&c.detail===contextText(c.detail,82)))&&
  (row.outcome==='action'?row.action&&Object.keys(row.action).sort().join(',')==='label,partner,text'&&known(row.action.partner)&&row.action.partner!==row.people[0]&&['Action','Déplacement','Arrivée'].includes(row.action.label)&&typeof row.action.text==='string'&&row.action.text.length>0&&row.action.text.length<=210:!Object.hasOwn(row,'action'))&&
  (!Object.hasOwn(row,'thoughts')||Array.isArray(row.thoughts)&&row.thoughts.length<=2&&new Set(row.thoughts.map(t=>Array.isArray(t)&&t[0])).size===row.thoughts.length&&row.thoughts.every(t=>Array.isArray(t)&&t.length===2&&row.people.includes(t[0])&&typeof t[1]==='string'&&t[1].length>0&&t[1].length<=155))&&
  Array.isArray(row.lines)&&(!Object.hasOwn(row,'turnThoughts')||row.outcome!=='thought'&&row.lines.length>=2&&Array.isArray(row.turnThoughts)&&row.turnThoughts.length===row.lines.length&&row.turnThoughts.every(t=>typeof t==='string'&&t.length<=155))&&(row.outcome==='thought'?row.lines.length===0&&!row.story&&row.thoughts?.length>0:row.outcome==='action'?row.lines.length===0&&!row.story&&!row.thoughts:row.lines.length>=1&&row.lines.length<=(longTalkInfo(row.beat)?SOCIAL_MAX_LONG_TURNS:10))&&row.lines.every((l,i)=>Array.isArray(l)&&l.length===2&&
   row.people.includes(l[0])&&typeof l[1]==='string'&&l[1].length>0&&l[1].length<=165&&(!i||row.lines[i-1][0]!==l[0]));
}
