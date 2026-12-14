import {getServicePlan, getCommunityDuty, SERVICE_PLACES, SERVICE_SHIFT_OVERRIDES, getServiceDialogue} from './services.mjs';
import {getCharacterLifeProfile, SOCIAL_GRAPH} from './lore.mjs';
// Local, deterministic life simulation. No model calls, remote storage or background worker.
export const LIFE_VERSION = 1;
export const MINUTES_PER_SECOND = 2;
export const MAX_OFFLINE_SECONDS = 720;
export const PLACES = {
  atelier: {name:'Ateliers des Lucioles', x:-5.8, z:11},
  jardin: {name:'Jardin des racines', x:5.8, z:-17},
  gare: {name:'Centre d’approvisionnement', x:-5.8, z:-88},
  cafe: {name:'Café des aurores', x:5.8, z:21},
  bar: {name:'Le Virage · Bar du quartier', x:5.8, z:-11},
  archives: {name:'Archives des voix', x:-5.8, z:-50},
  place: {name:'Place des possibles', x:5.8, z:-43},
  observatoire: {name:'Parvis de l’observatoire', x:5.8, z:-97},
  marche: {name:'Marché circulaire', x:-5.8, z:-15},
  fabrique: {name:'Fabrique partagée', x:5.8, z:-68},
  galerie: {name:'Galerie des reflets', x:-5.8, z:-69},
  cantine: {name:'Cantine des voisins', x:5.8, z:-31},
  boulangerie: {name:'Boulangerie du matin', x:-5.8, z:24},
  sport: {name:'Salle de sport des passerelles', x:-5.8, z:-33},
  cinema: {name:'Cinéma des lucarnes', x:5.8, z:-82},
  musique: {name:'Studio des résonances', x:-5.8, z:-58},
  jeux: {name:'Maison des jeux', x:5.8, z:-4},
  bibliotheque: {name:'Mnémothèque des voix', x:5.8, z:-55},
  laverie: {name:'Laverie des bulles', x:-5.8, z:-4},
  hopital: {name:'Hôpital des aurores', x:5.8, z:8},
  belvedere: {name:'Belvédère des nuages', x:-5.8, z:-98},
  epicerie: {name:'Épicerie des saisons', x:5.8, z:-76},
  ecole: {name:'École des savoirs partagés', x:-5.8, z:2},
  police: {name:'Poste de quartier', x:-5.8, z:-42},
  electronique: {name:'Comptoir électronique', x:5.8, z:-63},
  vetements: {name:'Vestiaire des secondes vies', x:-5.8, z:-24},
  consigne: {name:'Consigne circulaire', x:-5.8, z:-85},
  pawnshop: {name:'Comptoir des trouvailles', x:5.8, z:-20}
};
// Each inhabitant has a craft, a concrete long-term project, a leisure activity and a work shift.
const LIFE_ROWS = [
['nova','atelier','Esquisse une maison-souvenir','Recueille les souvenirs du voisinage','Ouvrir une maison des mémoires','Dessine les façades','galerie',10],
['iris','jardin','Soigne les jeunes pousses','Vérifie les filtres des racines','Faire renaître une forêt sur les toits','Observe les pollinisateurs','jardin',6],
['orion','gare','Prépare la navette de nuit','Vérifie le balisage des vols','Rétablir une liaison entre les tours','Regarde les lumières du ciel','observatoire',19],
['elio','place','Répète une mélodie du métro','Enregistre les bruits du quartier','Composer la symphonie d’Aurora','Improvisation musicale','place',14],
['sora','archives','Compare les traces d’une enquête','Recueille un témoignage','Retrouver les propriétaires des objets perdus','Résout une énigme','cafe',11],
['tao','cafe','Prépare le bouillon du jour','Teste une recette des toits','Créer un repas de quartier sans gaspillage','Choisit de nouvelles épices','marche',5],
['lyra','observatoire','Mesure la lumière des étoiles','Classe les observations nocturnes','Rouvrir une fenêtre sur le ciel','Contemple les constellations','observatoire',20],
['kael','fabrique','Répare un robot-jardinier','Teste des pièces récupérées','Remettre une génération de robots en service','Bricole une petite invention','atelier',8],
['ada','archives','Compare les plans de l’ancienne ville','Annote un souvenir sonore','Reconstituer la mémoire de l’ancienne gare','Lit une chronique oubliée','archives',9],
['miko','gare','Trie les colis de la tournée','Prépare une livraison solidaire','Relier les voisins par une tournée commune','Cherche un joli détour','jardin',7],
['sol','galerie','Peint une fresque changeante','Teste des pigments de pluie','Terminer la fresque des saisons perdues','Croque les passants','place',12],
['vega','place','Inspecte les accès de la place','Répare le mobilier partagé','Rendre la place accueillante à tous','Partage une partie de jeu','place',16],
['nami','jardin','Mesure l’eau des collecteurs','Analyse un échantillon de brume','Améliorer la réserve d’eau du quartier','Suit les mouvements des nuages','observatoire',7],
['leon','atelier','Ajuste un mécanisme ancien','Teste une horloge solaire','Restaurer l’horloge du temps lent','Prend un thé sans écran','cafe',9],
['zara','atelier','Coud une fibre lumineuse','Ajuste une veste de réemploi','Préparer une collection réparable','Observe les couleurs des enseignes','galerie',11],
['remy','archives','Classe des cartouches de futurs possibles','Rétablit les couches d’un récit prismatique','Ouvrir une collection de choix oubliés','Lit près du jardin','jardin',10],
['yuna','jardin','Vérifie les plants et les bacs de la serre','Écoute les capteurs de la serre','Faire chanter le jardin sans troubler ses animaux','Compose avec le vent','place',6],
['axel','gare','Inspecte les chariots du dépôt','Teste les attaches des caisses de livraison','Éviter les pannes sur les tournées de livraison','Prend des nouvelles du voisinage','cafe',22],
['lila','place','Répète un conte de minuit','Écoute les histoires des habitants','Rassembler les récits de trois générations','Écrit une scène au café','cafe',18],
['noor','galerie','Ajuste une installation d’ombres','Mesure le repos visuel de la rue','Créer un refuge loin des écrans','Photographie les silhouettes','jardin',13],
['finn','jardin','Trie les graines retrouvées','Vérifie un semis fragile','Sauver une variété de graines oubliée','Échange des conseils de culture','marche',6],
['ines','place','Prépare une rencontre de voisins','Écoute un désaccord de quartier','Faire aboutir la charte de voisinage','Joue aux échecs lumineux','place',9],
['rio','place','Répète une figure en douceur','Répare une planche partagée','Créer un parcours accessible aux débutants','Explore les passages autorisés','gare',12],
['maya','fabrique','Sépare des matériaux réutilisables','Teste une boucle de recyclage','Réduire les déchets de la fabrique','Échange des objets à réparer','marche',7],
['oscar','cafe','Torréfie le mélange des aurores','Prépare un café de céréales','Créer un café abordable pour tous','Écoute une répétition musicale','place',4],
['selene','observatoire','Programme un ciel lumineux','Aligne des constellations imaginaires','Créer une carte céleste collective','Dessine des étoiles inventées','galerie',18],
['amir','atelier','Assemble un banc de bois récupéré','Ponce une pièce pour la place','Fabriquer des bancs réparables','Étudie les formes des arbres','jardin',8],
['tess','observatoire','Relève les courants entre les tours','Corrige une carte de vents','Tracer des chemins à l’abri des rafales','Dessine un voyage possible','cafe',7],
['hugo','galerie','Répare un projecteur ambulant','Prépare une séance de cinéma','Monter un cinéma itinérant gratuit','Regarde des archives d’images','archives',17],
['anouk','atelier','Modèle une coupelle de pluie','Teste une céramique poreuse','Créer des pots qui économisent l’eau','Cherche des formes dans les reflets','jardin',9],
['enzo','fabrique','Recalibre une enseigne holographique','Corrige un défaut de projection','Rendre les enseignes moins gourmandes','Teste un jeu de lumière','place',15],
['hana','jardin','Compte les insectes du jardin','Installe un abri de pollinisateurs','Relier les petits habitats du quartier','Observe une colonie discrète','jardin',5],
['lucas','archives','Nettoie un enregistrement ancien','Classe des voix avec leur accord','Sauvegarder les voix que leurs auteurs veulent transmettre','Écoute une histoire au café','cafe',10],
['jade','atelier','Calcule une passerelle accessible','Teste une maquette de liaison','Relier deux terrasses isolées','Observe la circulation du quartier','gare',8],
['pavel','place','Prépare un problème d’échecs','Anime un atelier de stratégie','Organiser un tournoi intergénérationnel','Analyse une partie sous les arbres','jardin',11],
['aisha','marche','Compose une fragrance de pluie','Teste une essence végétale','Composer un parfum des jardins retrouvés','Respire les plantes aromatiques','jardin',10],
['nils','observatoire','Relève les variations de pression','Compare les prévisions de vent','Améliorer l’alerte locale des tempêtes','Observe le front de nuages','observatoire',4],
['romy','place','Répète un ballet de drones','Ajuste les distances de sécurité','Créer un spectacle sans troubler les oiseaux','Écoute les sons des chariots','gare',16],
['kian','fabrique','Prépare un plan de taxi volant à l’établi','Examine les supports et témoins prévus pour un taxi volant','Faire entrer des taxis volants réparables en service','Fait une pause au marché','marche',8],
['lou','gare','Cartographie une galerie ancienne','Inspecte un accès aux tunnels','Retrouver les tracés sous Aurora','Compare les cartes oubliées','archives',21],
['sacha','galerie','Restaure une œuvre numérique','Vérifie les archives d’un artiste','Sauver une collection d’art devenue illisible','Étudie une fresque de lumière','place',11],
['emma','atelier','Tisse un auvent solaire','Teste la résistance d’une fibre','Installer des auvents sur la place','Dessine des motifs de feuilles','jardin',7],
['diego','galerie','Photographie les reflets des tours','Trie un reportage de quartier','Raconter Aurora à travers ses flaques','Attend une lumière singulière','observatoire',13],
['alba','place','Prépare une fête de voisinage','Coordonne les idées des habitants','Organiser une fête où chacun a une place','Teste une recette à partager','cafe',12],
['theo','fabrique','Teste une énigme lumineuse','Corrige les règles d’un jeu','Créer un jeu qui relie les générations','Joue une partie sur la place','place',10],
['freya','archives','Étudie une archive climatique','Compare les traces de glaces anciennes','Rendre l’histoire du climat accessible','Observe les plantes résilientes','jardin',8],
['malik','fabrique','Forge un support d’antenne','Vérifie une soudure de métal','Renforcer les antennes du quartier','Écoute le chant d’un atelier','atelier',6],
['cora','atelier','Recoud une veste de voyage','Ajuste un vêtement transmis','Ouvrir un vestiaire de voyages réparés','Échange des récits au café','cafe',9],
['ilan','observatoire','Prépare une promenade de l’aube','Repère un point de vue accessible','Faire découvrir le ciel à tout le quartier','Marche entre les jardins','jardin',3],
['uma','archives','Prépare un débat sur les machines','Compare des arguments contradictoires','Écrire une charte des technologies choisies','Discute sur la place','place',14]
];
// Authored preferences, not random destinations or autonomous decisions. Each
// resident alternates a familiar pastime and a second one on successive days.
// Work, friendships, projects and the existing stage keys remain unchanged.
const LEISURE_GROUPS = [
  ['ada remy lucas freya uma sora lou','bibliotheque','Explore des récits prismatiques et échange ses recommandations'],
  ['sol noor hugo sacha diego selene','cinema','Passe au cinéma du quartier'],
  ['elio yuna oscar lila romy malik','musique','Joue et écoute de la musique au studio partagé'],
  ['miko vega rio jade kian orion axel','sport','Fait une séance de sport à son rythme'],
  ['ines pavel theo enzo kael','jeux','Partage une partie à la maison des jeux'],
  ['lyra nami tess nils ilan','belvedere','Prend l’air et observe la ville depuis le belvédère'],
  ['nova zara amir anouk emma cora','bibliotheque','Consulte des gestes de création sur un cadre prismatique'],
  ['tao finn aisha alba iris hana leon maya','cantine','Échange des recettes dans la cuisine partagée']
];
const ERRAND_GROUPS = [
  ['zara cora emma anouk leon','laverie','Passe à la laverie pour le linge du foyer'],
  ['sora ines lou','police','Passe au bureau des objets retrouvés du quartier'],
  ['kael enzo kian hugo lucas malik','electronique','Choisit des pièces pour réparer un appareil'],
  ['nova jade amir remy freya uma','ecole','Suit un atelier de formation pour adultes'],
  ['tao oscar alba finn aisha','epicerie','Choisit les ingrédients du prochain repas'],
  ['sol noor sacha diego selene','vetements','Choisit un vêtement de seconde main'],
  ['iris hana miko yuna','hopital','Dépose des fournitures à l’accueil solidaire de l’hôpital']
];
const groupActivitiesLife=groups=>Object.fromEntries(groups.flatMap(([ids,place,label])=>ids.split(' ').map(id=>[id,{place,label}])));
const leisurePreferencesLife=groupActivitiesLife(LEISURE_GROUPS),errandPreferencesLife=groupActivitiesLife(ERRAND_GROUPS);
// Nearby meal counters let residents actually reach a table during their break.
const WORK_MEALS = {atelier:'boulangerie',jardin:'marche',gare:'epicerie',cafe:'cafe',archives:'cantine',place:'cantine',observatoire:'epicerie',marche:'marche',fabrique:'epicerie',galerie:'epicerie'};
// Off-duty visits are distributed by personal rhythm; the bar does not
// magically override quiet nights, shifts, authored street scenes or invitations.
const AFTER_WORK_BAR=new Set(['elio','miko','zara','lila','romy','cora','ilan','hugo','diego','tess','pavel','alba','theo','oscar','sol','kian','nils','jade']);
// Real wall-clock wind-down schedules. These blocks only replace free time;
// the existing scheduled work and break remain authoritative.
export const LATE_SLEEP_ROUTINES=Object.freeze({
 noor:Object.freeze({start:165,duration:480}), // 02:45–10:45, after her bar closes
 hugo:Object.freeze({start:120,duration:465}), // 02:00–09:45, after the cinema
 orion:Object.freeze({start:250,duration:480}), // 04:10–12:10, after the night route
 axel:Object.freeze({start:460,duration:465}) // 07:40–15:25, after equipment maintenance
});
// Each fictional resident has an authored preferred sleep duration in minutes.
 // Quiet rechargers and short sleepers coexist; neither profession nor
 // appearance determines the value. Keeping the morning protects their work.
export const RESIDENT_SLEEP_MINUTES=Object.freeze({
 nova:450,iris:465,orion:480,elio:420,sora:450,tao:390,lyra:480,kael:405,ada:450,remy:465,
 lucas:420,freya:450,uma:435,miko:420,sol:390,vega:465,nami:480,leon:420,zara:435,yuna:450,
 axel:465,lila:450,noor:480,finn:435,ines:420,rio:390,maya:465,oscar:435,selene:450,amir:420,
 tess:465,hugo:465,anouk:450,enzo:360,hana:450,jade:420,pavel:390,aisha:435,nils:480,romy:450,
 kian:405,lou:450,sacha:420,emma:465,diego:390,alba:435,theo:360,malik:420,cora:450,ilan:480
});
export function residentSleepMinutes(id){return LATE_SLEEP_ROUTINES[id]?.duration??RESIDENT_SLEEP_MINUTES[id]??450;}

const BREAKFAST_PLACES = {nova:'boulangerie',iris:'cafe',orion:'boulangerie',elio:'cafe',sora:'boulangerie',tao:'cafe',lyra:'boulangerie',kael:'cafe'};
const MEAL_LABELS = {home:'Prépare et prend son repas chez soi',cafe:'Prend un repas au café',cantine:'Prend son repas à la cantine du quartier',boulangerie:'Prend une soupe avec du pain chaud',marche:'Mange au comptoir du marché',epicerie:'Prend un repas au comptoir de l’épicerie'};
const BREAKFAST_LABELS = {home:'Prépare et prend son petit-déjeuner chez soi',cafe:'Prend son petit-déjeuner au café',boulangerie:'Prend du pain frais pour son petit-déjeuner'};
export const LIFE_PROFILES = Object.fromEntries(LIFE_ROWS.map((r,index)=>[r[0],{
  index,work:r[1],tasks:[r[2],r[3]],goal:r[4],hobby:r[5],leisure:r[6],shift:SERVICE_SHIFT_OVERRIDES[r[0]]??r[7]*60+(index%3)*10,
  meal:WORK_MEALS[r[1]],breakfast:BREAKFAST_PLACES[r[0]]||'home',
  errands:[{place:'marche',label:'Récupère les provisions du foyer'},errandPreferencesLife[r[0]]||{place:'epicerie',label:'Fait les courses du foyer à l’épicerie'}],
  leisureActivities:[{place:r[6],label:r[5]},leisurePreferencesLife[r[0]]]
}]));
// Residents who get up in the afternoon can use the first hydration
// opportunity before bed, while they are still awake after a late shift.
// This changes only the timing of one drink; it never changes sleep or work.
export function residentEarlyHydration(id){
  const p=LIFE_PROFILES[id];if(!p)return false;
  const late=LATE_SLEEP_ROUTINES[id];
  const wake=late?modLife(late.start+late.duration,1440):modLife(p.shift-75,1440);
  return wake>=780&&wake<=1260;
}
// Only authored interests and NPC-to-NPC contacts inform these routines. No
// player history, confidences, inferred personality or remote model is consulted.
const HOME_PASTIMES = {
 nova:'Compare des plans de maisons jamais construites',iris:'Prend un moment sans surveiller ses plantes',orion:'Dessine des animaux sur des cartes périmées',elio:'Rejoue de mémoire un son sans l’enregistrer',sora:'Résout une affaire fictive sans dernier fragment',tao:'Essaie une recette conservée dans une capsule vocale',lyra:'Compare de vieilles cartes du ciel',kael:'Bricole une petite machine sans utilité imposée',ada:'Explore les versions hésitantes de vieux discours',miko:'Dessine un détour pour le plaisir du paysage',sol:'Essaie des associations de couleurs inattendues',vega:'Prépare un jeu coopératif sans classement',nami:'Dessine le parcours d’une goutte d’eau',leon:'Prend son thé sans chronométrer l’infusion',zara:'Essaie plusieurs façons de porter un vêtement',remy:'Lit les annotations de projets abandonnés',yuna:'Accorde ses petites pierres sonores',axel:'Assemble une maquette de chariot',lila:'Invente une fin avant de choisir son histoire',noor:'Trie des silhouettes sans identifier les personnes',finn:'Parcourt un herbier volumétrique de plantes oubliées',ines:'Étudie une partie d’échecs pour son plaisir',rio:'Dessine un parcours accessible aux débutants',maya:'Examine un objet usagé avant de le remplacer',oscar:'Écoute une musique qui sort de ses habitudes',selene:'Dessine des constellations imaginaires',amir:'Apprend des noms d’arbres dans d’autres langues',tess:'Dessine un voyage sans obligation de le faire',hugo:'Compare les couleurs de deux copies d’un film',anouk:'Modèle une forme inspirée d’un reflet oublié',enzo:'Essaie un tour dont le mécanisme peut être expliqué',hana:'Dessine un insecte peu remarqué',lucas:'Relit des descriptions de voix sans les copier',jade:'Construit une maquette déplaçable d’une seule main',pavel:'Apprend les règles d’un jeu nouveau',aisha:'Décrit une odeur sans en donner le nom',nils:'Observe les nuages sans en faire une prévision',romy:'Dessine un mouvement sans chercher la perfection',kian:'Démonte un objet pour en comprendre le mécanisme',lou:'Cherche un ancien nom sur un plan autorisé',sacha:'Compare les défauts de plusieurs versions d’une image',emma:'Dessine les motifs d’une feuille abîmée',diego:'Attend une lumière sans certitude de la voir',alba:'Adapte une recette à un ingrédient manquant',theo:'Essaie plusieurs solutions d’une énigme',freya:'Dessine une plante qui pousse dans un lieu difficile',malik:'Compare le son de deux petites pièces de métal',cora:'Étudie la forme d’un vêtement par ses coutures',ilan:'Note une question ordinaire sur la ville',uma:'Lit un argument avec lequel elle est en désaccord'
};
export const INDIVIDUAL_ROUTINES = Object.freeze(Object.fromEntries(Object.keys(LIFE_PROFILES).map(id=>{
 const canon=getCharacterLifeProfile(id);
 return [id,Object.freeze({passion:canon.passion,values:canon.values,needs:canon.needs,contacts:Object.freeze(canon.socialCircle.map(contact=>contact.npcId)),homeActivity:HOME_PASTIMES[id]})];
})));
// Household actions are active-time work, not clock catch-up or another job.
// A real visit can include two short chores and time on a personal interest.
const HOME_CHORES=Object.freeze({
 clean:{seconds:19,labels:['Nettoie le plan de travail de sa cuisine','Essuie les traces sur le comptoir de sa cuisine'],done:'a nettoyé le comptoir de sa cuisine',care:10},
 tidy:{seconds:16,labels:['Range les objets laissés dans son salon','Remet en ordre son coin salon'],done:'a remis de l’ordre dans son salon',care:7},
 project:{seconds:31,labels:null,done:'a avancé une séance consacrée à son intérêt personnel',care:0},
 personal:{seconds:0,labels:null,done:null,care:0}
});
// Authored tastes, separate from occupation, identity and cleanliness.
const HOME_TASTE_LABELS=Object.freeze({
 calme:'Apaise et laisse de la place pour réfléchir',utile:'Satisfaisant une fois fait',neutre:'Ni plaisant ni déplaisant',corvee:'Ça l’agace'
});
const HOME_TASTES=Object.freeze(Object.fromEntries([
 ['nova','corvee','neutre'],['iris','calme','utile'],['orion','neutre','corvee'],['elio','corvee','neutre'],
 ['sora','neutre','calme'],['tao','utile','neutre'],['lyra','neutre','utile'],['kael','corvee','utile'],
 ['ada','neutre','calme'],['miko','corvee','neutre'],['sol','corvee','corvee'],['vega','utile','neutre'],
 ['nami','utile','neutre'],['leon','calme','neutre'],['zara','neutre','utile'],['remy','corvee','neutre'],
 ['yuna','calme','calme'],['axel','utile','utile'],['lila','neutre','corvee'],['noor','calme','utile'],
 ['finn','corvee','neutre'],['ines','neutre','utile'],['rio','corvee','neutre'],['maya','utile','utile'],
 ['oscar','utile','corvee'],['selene','neutre','calme'],['amir','calme','neutre'],['tess','neutre','corvee'],
 ['hugo','corvee','utile'],['anouk','neutre','utile'],['enzo','corvee','neutre'],['hana','calme','neutre'],
 ['lucas','neutre','calme'],['jade','utile','utile'],['pavel','neutre','neutre'],['aisha','corvee','calme'],
 ['nils','neutre','utile'],['romy','calme','corvee'],['kian','utile','neutre'],['lou','neutre','utile'],
 ['sacha','utile','calme'],['emma','utile','neutre'],['diego','calme','corvee'],['alba','utile','calme'],
 ['theo','corvee','neutre'],['freya','calme','utile'],['malik','neutre','utile'],['cora','utile','calme'],
 ['ilan','neutre','neutre'],['uma','corvee','utile'],
].map(([id,clean,tidy])=>[id,Object.freeze({clean,tidy})])));
export function homeTaskPerspective(id,task){
 if(!Object.hasOwn(HOME_TASTES,id)||!Object.hasOwn(HOME_TASTES[id],task))return null;
 const kind=HOME_TASTES[id][task];
 return {kind,label:HOME_TASTE_LABELS[kind]};
}
export function canReflectThroughChore(n){
 // No inference from an agenda: the selected physical chore has to have begun.
 return homeTaskPerspective(n?.id,n?.plan?.homeTask)?.kind==='calme'&&
  !n.busy&&!n.held&&!n.walking&&!n.route?.length&&n.homeRoutine?.seconds>=2&&n.homeRoutine.step<2&&
  n.plan?.key===n.homeRoutine.key+':'+n.homeRoutine.step;
}
export function domesticMoodFor(n,minute,baseline){
 const receipt=n?.homeRoutine?.last,age=Math.floor(minute)-receipt?.minute;
 const taste=homeTaskPerspective(n?.id,receipt?.task)?.kind;
 if(!Number.isFinite(age)||age<0||age>=75||!taste||taste==='neutre')return baseline;
 const weight=1-age/75,v=(k,d)=>Math.max(0,Math.min(100,Math.round(baseline.scores[k]+d*weight)));
 const scores={...baseline.scores};
 if(taste==='corvee'){scores.colère=v('colère',5);scores.joie=v('joie',-2);}
 else if(taste==='calme'){scores.peur=v('peur',-3);scores.colère=v('colère',-3);scores.joie=v('joie',2);}
 else scores.joie=v('joie',4);
 const dominant=Object.keys(scores).reduce((a,b)=>scores[a]>=scores[b]?a:b,baseline.dominant);
 const task=receipt.task==='clean'?'Nettoyer':'Ranger';
 return {...baseline,scores,dominant,domesticEffect:task+' : '+HOME_TASTE_LABELS[taste].toLocaleLowerCase('fr-CA')};
}
const HOME_TASK_KEY=/^h(-?\d{1,6}):(evening|quiet|closed)$/;
const OUTREACH_STOPS=Object.freeze([{x:5.85,z:-37.5},{x:5.85,z:-52.5},{x:5.85,z:-28.5}]);
const outreachAvailableLife=n=>n&&!n.held&&!n.busy&&!n.sleeping&&n.canTalk!==false&&
 ['leisure','social'].includes(n.plan?.kind)&&!n.plan.meetingId&&!n.plan.serviceInterior&&!n.plan.communityDuty&&
 (!n.plan.directorTag||n.plan.directorTag==='visit')&&!n.plan.expansionSite&&
 !(n.plan.pocketPark&&n.plan.kind==='leisure'&&n.plan.parkPause)&&
 (n.plan.outdoor||['place','jardin'].includes(n.plan.place))&&n.plan.place!=='home'&&n.energy>=28&&n.hunger<=78&&n.toilet<=72;
const outreachFreeLife=n=>outreachAvailableLife(n)&&!n.walking&&!n.route?.length;
function readHouseholdLife(raw){
 if(!raw||typeof raw.key!=='string'||!HOME_TASK_KEY.test(raw.key)||!Number.isInteger(raw.step)||raw.step<0||raw.step>2||!Number.isFinite(raw.seconds)||raw.seconds<0||raw.seconds>31||!Number.isFinite(raw.care)||raw.care<0||raw.care>100)return null;
 const last=raw.last,split=typeof last?.id==='string'?last.id.split(':'):[];
 const finish=split.length===4&&split[0]==='home'&&HOME_TASK_KEY.test(`${split[1]}:${split[2]}`)&&['0','1'].includes(split[3])&&
  ['clean','tidy','project'].includes(last.task)&&Number.isInteger(last.minute)&&last.minute>=0&&last.minute<=1e8;
 return {key:raw.key,step:raw.step,seconds:raw.step===2?0:raw.seconds,care:raw.care,...(finish?{last:{id:last.id,task:last.task,minute:last.minute}}:{})};
}
function householdSequence(n,day){
 // Different people and days emphasize different things. Upkeep is still
 // anyone's responsibility, regardless of job, age or social relationships.
 const variant=modLife(day+n.profile.index,4);
 return variant===0?['clean','project']:variant===1?['tidy','clean']:variant===2?['project','tidy']:['clean','tidy'];
}
function homePlanLabelLife(id,task,day){
 const rule=HOME_CHORES[task];
 return rule.labels?rule.labels[modLife(day+LIFE_PROFILES[id].index,2)]:INDIVIDUAL_ROUTINES[id].homeActivity;
}
// Day zero retains the established opening. The following three days vary the
// length of free time and include a quieter day at home. Work and care windows
// do not move. These are four-day authored loops, not autonomous life planning.
export function individualDayPlan(id,day){
 const index=LIFE_PROFILES[id].index,phase=modLife(day,4);
 if(phase===0)return {phase,errandEnd:570,socialEnd:660,quiet:false};
 if(phase===1)return {phase,errandEnd:540+index%3*10,socialEnd:615+index%4*10,quiet:false};
 if(phase===2)return {phase,errandEnd:540+index%3*10,socialEnd:600,quiet:true};
 return {phase,errandEnd:570+index%3*10,socialEnd:640+index%4*10,quiet:false};
}
// Each appointment uses an existing canon edge and a genuine overlap of both
// free-time windows. No participant leaves a meal, work or private-care window.
const FRIEND_VISIT_ROWS = [
 ['jade','nova','cafe',1],['finn','iris','jardin',3],['axel','orion','epicerie',1],
 ['ada','lucas','bibliotheque',3],['oscar','tao','place',1],['lyra','selene','observatoire',3],
 ['kael','maya','marche',3],['cora','miko','cafe',1],['noor','sol','galerie',3],
 ['leon','pavel','jeux',1],['amir','anouk','atelier',3],['nils','tess','belvedere',1],
 ['enzo','sol','galerie',1],['pavel','theo','jeux',3],['aisha','nova','marche',3],
 ['emma','nami','jardin',1],['alba','elio','cantine',3],['ada','freya','bibliotheque',1]
];
function nonProtectedTime(id,minute){
 const p=LIFE_PROFILES[id],local=modLife(minute-p.shift,1440);
 if(local<480)return false; // paid work and the main break are always protected
 const late=LATE_SLEEP_ROUTINES[id];
 if(!late)return local<840;
 const since=modLife(minute-late.start,1440);
 return since>=late.duration+75&&since<1425; // after breakfast, before preparing for bed
}
function sharedLateWindow(a,b,phase){
 const begin=LIFE_PROFILES[a].shift+480,stop=LIFE_PROFILES[a].shift+1440;
 const dayShift=phase*1440,windows=[];let start=null;
 for(let minute=begin;minute<=stop;minute++){
  const available=minute<stop&&nonProtectedTime(a,minute+dayShift)&&nonProtectedTime(b,minute+dayShift);
  if(available&&start===null)start=minute;
  if(!available&&start!==null){if(minute-start>=120)windows.push({start,end:minute});start=null;}
 }
 return windows.sort((x,y)=>(y.end-y.start)-(x.end-x.start));
}
export const FRIEND_VISITS = Object.freeze(FRIEND_VISIT_ROWS.map(([a,b,place,phase])=>{
 const edge=SOCIAL_GRAPH.find(edge=>edge.members.includes(a)&&edge.members.includes(b));
 if(!edge)throw new Error('A routine contact must be present in canonical lore.');
 const pa=LIFE_PROFILES[a],pb=LIFE_PROFILES[b],from=pa.shift+480,to=pa.shift+840;
 const windows=LATE_SLEEP_ROUTINES[a]||LATE_SLEEP_ROUTINES[b]?sharedLateWindow(a,b,phase):[-1440,0,1440].map(offset=>({start:Math.max(from,pb.shift+480+offset),end:Math.min(to,pb.shift+840+offset)})).filter(window=>window.end-window.start>=120);
 if(!windows.length)throw new Error('A routine contact needs real overlapping free time.');
 const window=windows.sort((a,b)=>(b.end-b.start)-(a.end-a.start))[0];
 const end=window.end-10,start=Math.max(window.start,end-180);
 return Object.freeze({id:edge.id,members:Object.freeze([a,b]),place,phase,start,end});
}));
const simNamesLife=Object.fromEntries(Object.keys(LIFE_PROFILES).flatMap(id=>getCharacterLifeProfile(id).socialCircle.map(contact=>[contact.npcId,contact.name])));
function friendVisitLife(id,minute){
 for(const visit of FRIEND_VISITS){
  if(!visit.members.includes(id))continue;
  const base=LIFE_PROFILES[visit.members[0]].shift,day=Math.floor((minute-base)/1440);
  if(modLife(day,4)!==visit.phase)continue;
  if(minute>=day*1440+visit.start&&minute<day*1440+visit.end)return {...visit,from:day*1440+visit.start,until:day*1440+visit.end};
 }
 return null;
}
// A few neighbours use the public pavement in front of familiar venues before
// the evening meeting. These are daily appointments, not a welcome party or a
// spawn override: saved residents walk there from their real saved coordinates.
// Work, meals, sleep and bathroom breaks always take precedence.
export const STREET_MEETUPS = Object.freeze([
  {id:'terrasse-cafe',start:1080,end:1140,place:'cafe',label:'Prend l’air sur la terrasse du café',members:[['jade',6.08,21.825],['freya',5.24,23.475]]},
  {id:'parvis-atelier',start:1020,end:1200,place:'atelier',label:'Échange des idées devant l’atelier',members:[['kael',-3.8,16.5],['malik',-6.2,16.5]]},
  {id:'passage-ecole',start:1040,end:1170,place:'ecole',label:'Retrouve un voisin sur le chemin de l’école',members:[['miko',5.2,9.9],['kian',6.1,7.5]]},
].map(meeting=>Object.freeze({...meeting,members:Object.freeze(meeting.members.map(member=>Object.freeze(member)))})));
const streetMeetingsLife=new Map(STREET_MEETUPS.flatMap(meeting=>meeting.members.map(([id,x,z])=>[id,{meeting,point:Object.freeze({x,z})}])));
// Two outdoor care rounds use the residents' existing garden shift. They
// add no working hours or pay and never replace the indoor duty block.
export const GARDEN_CARE_ROUNDS=Object.freeze({
 hana:Object.freeze({venueId:'west-mist',point:Object.freeze({x:-16.2,z:-30.48}),fixture:'mist-regulator',offset:15,duration:45,label:'Vérifie le régulateur de brume du Jardin des pluies lentes'}),
 yuna:Object.freeze({venueId:'east-resonance',fixture:'resonant-membranes',point:Object.freeze({x:16.2,z:-30.48}),offset:25,duration:45,label:'Teste le pupitre acoustique du Jardin des résonances'})
});
// This is the physical Place storefront (building 30), not the generic
// street map pin. The anchor stays clear of the door and pedestrian lane.
export const PLACE_ACCESS_INSPECTION=Object.freeze({fixture:'place-entry',point:Object.freeze({x:7.92,z:-54.2833}),target:Object.freeze({x:11.2486,z:-54.2833})});
const outdoorByDefault=new Set(['place','jardin']);
// Ordinary gardening takes place at the real Serre des racines planters.
// These IDs are furnishing reservations, not new activities or work hours.
const INDOOR_REHEARSALS=Object.freeze({elio:'musique',lila:'bibliotheque',romy:'sport'});
const COMMUNITY_WORK_STATIONS=Object.freeze({pavel:'chess-work',alba:'party-prep'});
const GREENHOUSE_WORK_STATIONS=Object.freeze({iris:'front-left',nami:'middle-right',yuna:'rear-left',finn:'front-right',hana:'middle-left'});
export const YUNA_RESONANCE_TEST_SECONDS=8;
// Shared equipment belongs to a marked park activity circle, not a resident
// inventory or a purchase. Activity bounds stay off the through walkway.
export const GARDEN_ACTIVITY_SPOTS=Object.freeze({
 'west-mist':Object.freeze({x:-26.9,z:-34.65,r:1.45,heading:-.30}),
 'east-resonance':Object.freeze({x:26.9,z:-34.65,r:1.45,heading:.30}),
});
const gardenHobby=(n,day)=>{
 const id=n.id,passion=getCharacterLifeProfile(id)?.passion||'';
 if(id==='rio')return 'practice-skate';
 if(/mouvements|concert|son puis|sonores/.test(passion))return 'dance';
 if(/jeux coopératifs|règles de jeux/.test(passion)||id==='miko')return ['play-ball','jump-rope'][modLife(day+n.profile.index,2)];
 if(/fl[aâ]ques|nuages|plantes|arbres|jardins/.test(passion))return 'stretch';
 return ['stretch','play-ball','jump-rope','dance'][modLife(n.profile.index+3*day,4)];
};
// Public stopping places INSIDE each garden; outside the clear threshold
// and away from benches/fixtures. No public event changes the city clock.
export function pocketParkStop(index,day){
 const side=modLife(Math.floor(index/3)+day,2)?1:-1,step=modLife(index+day,4);
 return {id:side<0?'west-mist':'east-resonance',name:side<0?'Jardin des pluies lentes':'Jardin des résonances',
  point:{x:side*(17.7+step*1.08),z:-32+(modLife(Math.floor(index/4),3)-1)*.56}};
}
const MAX_AMBIENT_SECONDS=18;
const clampLife=(n,a,b)=>Math.max(a,Math.min(b,n));
export function advanceMealHunger(hunger,minutes,hasFood,refuge){
 if(hasFood&&refuge)return Math.max(Math.min(hunger,45),hunger-minutes*1.05);
 return clampLife(hunger+minutes*(hasFood?-1.05:.035),0,100);
}
const finiteLife=(n,fallback,a=-1e8,b=1e8)=>Number.isFinite(n)?clampLife(n,a,b):fallback;
function modLife(n,d){return ((n%d)+d)%d;}
export function formatWorldTime(minute) {const m=Math.floor(modLife(minute,1440));return `${String(Math.floor(m/60)).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`;}
export function worldDay(minute){return Math.floor(minute/1440)+1;}
function dailyActivityLife(profile,activities,day){return activities[modLife(day+profile.index%2,activities.length)];}
const OPTICAL_HOBBIES=Object.freeze({nils:'clouds',nami:'clouds',lyra:'stars',orion:'lights'});
export function lifePlan(id, minute, {parkPlans=false,pocketVisits=false,greenhouseWork=false,foundPropertyRound=false}={}) {
  const p=LIFE_PROFILES[id],local=modLife(minute-p.shift,1440),day=Math.floor((minute-p.shift)/1440);
  const individual=individualDayPlan(id,day),sleepStarts=1365-residentSleepMinutes(id);
  let kind,place,label,stage,meetingId,companionId;
  if(local<180){kind='work';place=p.work;label=p.tasks[0];stage='work-a';}
  else if(local<240){kind='meal';place=p.meal;label=MEAL_LABELS[place];stage='meal';}
  else if(local<480){kind='work';place=p.work;label=p.tasks[1];stage='work-b';}
  else if(local<individual.errandEnd){kind='errand';({place,label}=dailyActivityLife(p,p.errands,day));stage='errand';}
  else if(local<individual.socialEnd){kind='social';place=Math.floor(p.index/2)%2?'place':'cafe';label='Retrouve le voisinage';stage='social';}
  else if(local>=840&&local<sleepStarts-15){kind='leisure';place='home';label=INDIVIDUAL_ROUTINES[id].homeActivity;stage='personal-home';}
  else if(local<840){kind='leisure';if(individual.quiet){place='home';label=INDIVIDUAL_ROUTINES[id].homeActivity;stage='personal-home';}else{({place,label}=dailyActivityLife(p,p.leisureActivities,day));stage='leisure';}}
  else if(local<sleepStarts){kind='hygiene';place='home';label='Fait une pause aux toilettes avant de dormir';stage='hygiene-evening';}
  else if(local<1365){kind='rest';place='home';label='Dort chez soi';stage='rest';}
  else if(local<1380){kind='hygiene';place='home';label='Passe aux toilettes et se prépare après le réveil';stage='hygiene-morning';}
  else {kind='meal';place=p.breakfast==='home'||modLife(day+1,2)===1?'home':p.breakfast;label=BREAKFAST_LABELS[place];stage='breakfast';}
  // Authored breakfast counters alternate with a quiet morning at home; main
  // work-break meals and every staffed shift retain their reachable destinations.
  // Keep each neighbour's staggered errand/social/leisure schedule. A former
  // city-wide evening override sent everybody to the same few metres of facade.
  const street=streetMeetingsLife.get(id),clock=modLife(minute,1440);
  const lateSleep=LATE_SLEEP_ROUTINES[id];
  if(lateSleep&&kind!=='work'&&stage!=='meal'){
    const sinceBed=modLife(clock-lateSleep.start,1440),rest=lateSleep.duration;
    if(sinceBed<rest){kind='rest';place='home';label='Dort chez soi après son horaire tardif';stage='rest';}
    else if(sinceBed>=1425){kind='hygiene';place='home';label='Prend un moment pour se préparer avant le coucher';stage='hygiene-evening';}
    else if(sinceBed<rest+15){kind='hygiene';place='home';label='Se prépare à la maison après son réveil';stage='hygiene-morning';}
    else if(sinceBed<rest+75){kind='meal';place=p.breakfast==='home'||modLife(day+1,2)===1?'home':p.breakfast;label=place==='home'?'Prend son premier repas après le réveil':BREAKFAST_LABELS[place];stage='breakfast';}
    else if(kind==='rest'||kind==='hygiene'||stage==='breakfast'){
      const free=sinceBed-rest-75;
      if(individual.quiet&&free>=105&&free<260){kind='leisure';place='home';label=INDIVIDUAL_ROUTINES[id].homeActivity;stage='personal-home';}
      else if(free>=45&&free<105){kind='errand';({place,label}=dailyActivityLife(p,p.errands,day));stage='late-errand';}
      else if(free>=105&&free<190){kind='social';place='place';label='Retrouve du monde après avoir récupéré';stage='late-social';}
      else if(free>=0&&free<260){kind='leisure';({place,label}=dailyActivityLife(p,p.leisureActivities,day));stage='late-leisure';}
      else{kind='leisure';place='home';label=INDIVIDUAL_ROUTINES[id].homeActivity;stage='personal-home';}
    }
  }

  if(kind==='leisure'&&!(stage==='personal-home'&&local>=840)&&!individual.quiet&&AFTER_WORK_BAR.has(id)&&clock>=840&&clock<1440&&modLife(day+p.index,3)===1){
    place='bar';label='Passe au Virage écouter et retrouver du monde';stage='after-work-bar';
  }
  if(street&&!individual.quiet&&clock>=street.meeting.start&&clock<street.meeting.end&&['errand','social','leisure'].includes(kind)){
    kind='social';place=street.meeting.place;label=street.meeting.label;stage='street-'+street.meeting.id;
  }
  const visit=friendVisitLife(id,minute);
  if(visit&&!individual.quiet&&['errand','social','leisure'].includes(kind)){kind='social';place=visit.place;companionId=visit.members.find(other=>other!==id);label='Partage un moment avec '+(simNamesLife[companionId]||companionId);stage='friend-'+visit.id;meetingId=visit.id;}
  // Uncommitted social time gets a real, staggered choice, not a mass
  // trip to the same doorstep. Authored meetings and personal time win.
  let parkPoint=null;
  let pocketVisit=null;
  const parkStart=individual.errandEnd+12+(p.index%3)*7;
  if(parkPlans&&stage==='social'&&!meetingId&&modLife(day+p.index,5)===0&&clock>=8*60&&clock<22*60&&
    local>=parkStart&&local<Math.min(parkStart+45,individual.socialEnd-12)){
   const slot=Math.floor(p.index/5),quiet=individual.quiet||p.index%3===0;
   kind=quiet?'leisure':'social';place='jardin';stage=quiet?'park-quiet':'park-social';
   label=quiet?'Prend un peu d’air au jardin':'Passe au jardin pour croiser des voisins';
   if(quiet&&pocketVisits){pocketVisit=pocketParkStop(p.index,day);parkPoint=pocketVisit.point;}
   else parkPoint={x:5.05+(slot%3)*.65,z:PLACES.jardin.z-4.3+slot*.94};
  }
  if(pocketVisits&&!meetingId&&!individual.quiet&&clock>=10*60&&clock<21*60&&
   ((stage==='social'&&modLife(p.index+day,4)===1)||(stage==='leisure'&&place==='place'&&modLife(p.index+day,3)!==2))){
   pocketVisit=pocketParkStop(p.index,day);parkPoint=pocketVisit.point;place='jardin';stage=kind==='social'?'park-social':'park-quiet';
   label=kind==='social'?'Va prendre des nouvelles au '+pocketVisit.name:'Prend une pause au '+pocketVisit.name;
  }
  // A brief real errand stop, never a claim that the resident found anything.
  const propertyRound=id==='sora'&&foundPropertyRound&&kind==='errand'&&local>=485&&local<525;
  if(propertyRound){place='place';label='Vérifie les avis du quartier sur la place';stage='property-round';}
  const care=Object.hasOwn(GARDEN_CARE_ROUNDS,id)?GARDEN_CARE_ROUNDS[id]:null;
  const careRound=care&&parkPlans&&kind==='work'&&stage==='work-a'&&place==='jardin'&&local>=care.offset&&local<care.offset+care.duration;
  const duty=kind==='work'?getServicePlan(id,minute,p):null;
  const accessRound=!duty&&greenhouseWork&&id==='vega'&&kind==='work'&&stage==='work-a'&&place==='place';
  if(careRound&&!duty){label=care.label;stage='garden-care-'+care.venueId;}
  const outdoor=!duty&&(stage.startsWith('street-')||!!parkPoint||careRound||accessRound||propertyRound);
  if(duty){place=duty.place;label=duty.label;stage=duty.stage;}
  const gardenWorkStation=greenhouseWork&&!outdoor&&!duty&&kind==='work'&&place==='jardin'?GREENHOUSE_WORK_STATIONS[id]:null;
  const projectionSocial=greenhouseWork&&id==='hugo'&&stage==='late-social'&&!outdoor&&place==='place'&&!meetingId;
  if(projectionSocial)label='Prépare une projection de quartier à la Maison des possibles';
  const communityWorkstation=projectionSocial?'projection-prep':greenhouseWork&&!outdoor&&!duty&&kind==='work'&&stage==='work-a'&&place==='place'?COMMUNITY_WORK_STATIONS[id]:null;
  const rehearsalVenue=greenhouseWork&&!outdoor&&!duty&&kind==='work'&&stage==='work-a'&&place==='place'?INDOOR_REHEARSALS[id]:null;
  if(rehearsalVenue)place=rehearsalVenue;
  const opticalVisit=kind==='leisure'&&place==='observatoire'&&label===p.hobby?OPTICAL_HOBBIES[id]:null;
  return {kind,place,label,...(opticalVisit?{opticalVisit}:{}),...(meetingId?{meetingId,companionId,friendWindow:{from:visit.from,until:visit.until},...(place==='place'?{serviceInterior:true}:{})}:{}),key:`${day}:${stage}${pocketVisit?"|"+pocketVisit.id:""}`,day,stage,...(outdoor?{outdoor:true,streetPoint:propertyRound?{x:3.8,z:-43.57}:careRound?care.point:accessRound?PLACE_ACCESS_INSPECTION.point:parkPoint||street.point,...(careRound?{stewardVenue:care.venueId,careFixture:care.fixture}:{}),...(accessRound?{accessFixture:PLACE_ACCESS_INSPECTION.fixture}:{}),...(parkPoint?{parkPause:true,...(pocketVisit?{pocketPark:pocketVisit.id}:{})}:{})}:{}),...(duty?{dutyId:duty.dutyId,serviceInterior:true,communityDuty:true,advancesCraft:place==='bar'?false:duty.advancesCraft,...(duty.servicePayroll?{servicePayroll:true}:{}),...(place==='bar'?{paidSideShift:true}:{})}:{}),...(gardenWorkStation?{serviceInterior:true,gardenWorkStation}:{}),...(communityWorkstation?{serviceInterior:true,communityWorkstation}:{}),...(rehearsalVenue?{serviceInterior:true}:{})};
}
const supperPlans=new Map();
export function supperPlan(id,base,minute){
 const p=LIFE_PROFILES[id];if(!p||!base?.key||base.meetingId||(base.outdoor&&!base.parkPause)||!['errand','leisure','social'].includes(base.kind))return null;
 const local=modLife(minute-p.shift,1440);
 if(local<490||local>=835)return null;
 const key=id+':'+base.day,duration=36;
 if(!supperPlans.has(key)){
  const first=510+(p.index%9)*16,offset=p.shift+(base.day||0)*1440;
  const available=t=>{const q=lifePlan(id,offset+t);return q&&!q.meetingId&&(!q.outdoor||q.parkPause)&&['errand','leisure','social'].includes(q.kind);};
  const options=Array.from({length:30},(_,i)=>490+i*10).sort((a,b)=>Math.abs(a-first)-Math.abs(b-first));
  supperPlans.set(key,options.find(t=>[0,8,16,24,35].every(dt=>available(t+dt)))??-100);
  if(supperPlans.size>200)supperPlans.delete(supperPlans.keys().next().value);
 }
 const start=supperPlans.get(key);if(local<start||local>=start+duration)return null;
 const place=modLife(base.day+p.index,3)?'home':p.meal;
 // Supper replaces the previous activity, including its physical anchor.
 // A park bench cannot serve as the destination of a meal in another room.
 return {kind:'meal',stage:'supper',key:base.day+':supper',day:base.day,place,
  label:place==='home'?'Prépare et prend son souper chez soi':MEAL_LABELS[place]};
}
const onGardenSpur=p=>Math.abs(p.x)>7.05&&(Math.abs(p.x)<=22.5&&Math.abs(p.z+32)<1.6||
 Math.abs(p.x)<=27.25&&Math.abs(p.x)>=22.4&&p.z>=-35&&p.z<=-30.4);
const gardenJunction=p=>({x:Math.sign(p.x)*6.65,z:-32});
export function makeRoute(from,to,index=0,openAvenue=false) {
  if(Math.hypot(to.x-from.x,to.z-from.z)<.05)return [];
  if(openAvenue&&(onGardenSpur(from)||onGardenSpur(to))){
   if(onGardenSpur(from)&&onGardenSpur(to)&&Math.sign(from.x)===Math.sign(to.x)){
    if(Math.abs(from.x)>22.5||Math.abs(to.x)>22.5)return [{x:from.x,z:-32},{x:to.x,z:-32},{...to}].filter((p,i,r)=>Math.hypot(p.x-(r[i-1]?.x??from.x),p.z-(r[i-1]?.z??from.z))>.05);
    return [{...to}];
   }
   const at=onGardenSpur(from)?gardenJunction(from):from,target=onGardenSpur(to)?gardenJunction(to):to;
   // Join the garden's real, clear cross-axis before turning into the avenue.
   // In particular, no diagonal branch through the flanking shop walls.
   const port=GARDEN_CARE_ROUNDS.yuna.point;
   const turn=p=>(Math.abs(p.x)>22.5||Math.hypot(p.x-port.x,p.z-port.z)<.2)?[{x:p.x,z:-32}]:[];
   return [...(at===from?[]:[...turn(from),at]),...makeRoute(at,target,index,true),...(target===to?[]:[...turn(to),{...to}])];
  }
  // Aurora's real vehicles are airborne. The live city allows pedestrians
  // to travel across the whole avenue when their line is clear.
  if(openAvenue&&(Math.sign(from.x)!==Math.sign(to.x)||Math.abs(from.x)<3.05||Math.abs(to.x)<3.05||Math.abs(to.z-from.z)<19))
   return [{x:to.x,z:to.z}];
  const activeCrossing=Math.abs(from.x)<3.05&&[24,-10,-45,-80,-101].find(z=>Math.abs(from.z-z)<.4);
  if(activeCrossing!==false&&activeCrossing!==undefined){const bank={x:Math.sign(from.z-activeCrossing||to.x)*3.4,z:from.z};return [bank,...makeRoute(bank,to,index)];}
  // All paths stay in the unobstructed avenue. Cross only at its five crossings.
  const trip=Math.round(from.z*3+to.z*5),north=to.z<from.z;
   // Spread long walks across the width of each directional band instead of
  // compressing all departures onto one narrow ribbon of the sidewalk.
  const lane=(side)=>side*((north?3.34:5.17)+modLife(index*17+trip,23)*(north?.046:.080)),sideFrom=Math.sign(from.x)||1,sideTo=Math.sign(to.x)||1;
  const route=[];
  if(sideFrom!==sideTo){const crossings=[24,-10,-45,-80,-101];const crossing=crossings.reduce((best,z)=>Math.abs(from.z-z)+Math.abs(to.z-z)<Math.abs(from.z-best)+Math.abs(to.z-best)?z:best),cross=crossing+sideTo*.35;route.push({x:lane(sideFrom),z:from.z},{x:lane(sideFrom),z:cross},{x:lane(sideTo),z:cross});}
  else route.push({x:lane(sideTo),z:from.z});
  route.push({x:lane(sideTo),z:to.z},{x:to.x,z:to.z});
  return route.filter((p,i)=>Math.hypot(p.x-(i?route[i-1].x:from.x),p.z-(i?route[i-1].z:from.z))>1e-8);
}
const PLAZA_VISIT_KEY=/^\d{1,6}:(?:social|late-social)$/;
function informalPlazaVisit(p){
 return p?.kind==='social'&&p.place==='place'&&!p.meetingId&&!p.outingId&&!p.companionId&&!p.outdoor&&
   !p.serviceInterior&&!p.playerRequest&&!p.communityDuty&&PLAZA_VISIT_KEY.test(p.key.replace(/\|visit$/,''));
}
function publicActivityLife(plan){return !!plan&&!plan.careFixture&&!plan.accessFixture&&!plan.outreachId&&!plan.outreachStation&&!plan.leisureSpot&&!['build','property'].includes(plan.directorTag)&&!plan.expansionSite&&!plan.serviceInterior&&(plan.outdoor===true||['place','jardin'].includes(plan.place))&&!['rest','hygiene','meal'].includes(plan.kind);}
export function foodWorkVenue(plan,{includeCantineMeals=false,includeBakeryMeals=false,includeGrocerMeals=false}={}){
 if(!plan||plan.outdoor||plan.expansionSite||plan.requestedWalk)return null;
 if(plan.waterDuty===true&&plan.kind==='errand'&&['cafe','bar','bibliotheque','cantine','place','gare'].includes(plan.place))return plan.place;
 if(includeCantineMeals&&plan.kind==='meal'&&plan.place==='cantine')return 'cantine';
 if(includeBakeryMeals&&plan.kind==='meal'&&plan.place==='boulangerie')return 'boulangerie';
 if(includeGrocerMeals&&['meal','work'].includes(plan.kind)&&plan.place==='epicerie')return 'epicerie';
 if(plan.kind==='errand'&&plan.place==='epicerie'&&plan.directorTag==='pantry'&&plan.groceryDoor===true)return 'epicerie';
 if(plan.kind!=='work')return null;
 if(plan.place==='boulangerie'&&['bake','flour','flour-receive','flour-order'].includes(plan.foodDuty))return 'boulangerie';
 return plan.place==='cantine'||plan.place==='jardin'&&plan.serviceInterior===true||
   plan.foodDuty==='collect'&&['epicerie','gare'].includes(plan.place)?plan.place:null;
}
function destinationLife(p,place,plan){
  if(plan?.outdoor&&plan.streetPoint)return {...plan.streetPoint};
  if(foodWorkVenue(plan,{includeCantineMeals:plan?.cantineMealDoor===true,includeBakeryMeals:plan?.bakeryMealDoor===true,includeGrocerMeals:plan?.grocerMealDoor===true})===place&&Number.isFinite(plan.foodApproach?.x)&&Number.isFinite(plan.foodApproach?.z))
   return {x:plan.foodApproach.x,z:plan.foodApproach.z};
  if(plan?.meetingId&&publicActivityLife(plan)){const visit=FRIEND_VISITS.find(visit=>visit.id===plan.meetingId);if(visit){const slot=visit.members.indexOf(Object.keys(LIFE_PROFILES)[p.index]);return {x:5.1+slot*1.5,z:PLACES[place].z+(FRIEND_VISITS.indexOf(visit)%3-1)*3};}}
  if(place==='home')return {x:(p.index%2?1:-1)*6.55,z:23-Math.floor(p.index/2)*4.95};
  const v=PLACES[place]||SERVICE_PLACES[place];
  // Public activities have their own spaced stations across the promenade, not
  // the tightly packed entrance coordinates used for transitions into rooms.
  if(publicActivityLife(plan))return {x:5.1+Math.floor(p.index/25)*1.5,z:v.z+(place==='jardin'?(p.index%25)*.75-1.5:(p.index%25-12)*1.05)};
  return {x:v.x+(p.index%5-2)*.28,z:clampLife(v.z+(Math.floor(p.index/5)%10-4.5)*.55,-102,27)};
}
export const pedestrianSpeed=id=>1.1+modLife(LIFE_PROFILES[id].index*17,50)*.01;
export const LIVE_CITY_WALK_MULTIPLIER=1.15;
const PEDESTRIAN_GAP=.61;
const hasStreetBodyLife=n=>!n.heldInterior&&(n.route?.length>0||!!n.publicMotion||!!n.plan?.outreachId||!!n.plan?.outreachStation||!!n.plan?.leisureSpot||!!n.plan?.careFixture||!!n.plan?.accessFixture||!!n.plan?.expansionSite);
function clearTravelLife(n,ux,uz,limit,traffic){
 // Sweep the same low props that obstruct the player, expanded to fit a
 // pedestrian. A resident loaded inside a prop may step out without a reset.
 for(const wall of traffic.obstacles||[]){
  const w=wall.w/2+.27,d=wall.d/2+.27,dx=wall.x-n.x,dz=wall.z-n.z;
  if(Math.abs(dx)>w+limit||Math.abs(dz)>d+limit)continue;
  if(Math.abs(dx)<w&&Math.abs(dz)<d){
   const distances=[w+dx,w-dx,d+dz,d-dz],nearest=Math.min(...distances);
   if(!(ux<0&&distances[1]===nearest||ux>0&&distances[0]===nearest||uz<0&&distances[3]===nearest||uz>0&&distances[2]===nearest))limit=0;
   continue;
  }
  let enter=0,exit=limit;
  for(const [offset,half,u] of [[dx,w,ux],[dz,d,uz]]){
   if(Math.abs(u)<1e-8){if(Math.abs(offset)>=half){exit=-1;break;}continue;}
   const a=(offset-half)/u,b=(offset+half)/u;enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
  }
  if(exit>0&&enter<exit)limit=Math.min(limit,Math.max(0,enter-.00002));
 }
 const radius2=PEDESTRIAN_GAP*PEDESTRIAN_GAP;
 for(const other of traffic){
  if(other.id===n.id||!hasStreetBodyLife(other))continue;
  const dx=other.x-n.x,dz=other.z-n.z,d2=dx*dx+dz*dz,along=dx*ux+dz*uz;
  // An old save may already contain an overlap. Allow only motion away from it,
  // never teleport the resident or use that overlap to pass through a body.
  if(d2<radius2-1e-8){if(along>1e-8)limit=0;continue;}
  if(along<=0)continue;
  const across2=Math.max(0,d2-along*along);
  if(across2>=radius2)continue;
  const entry=along-Math.sqrt(radius2-across2);
  if(entry>=0)limit=Math.min(limit,Math.max(0,entry-.00001));
 }
 return limit;
}
function clearSegmentLife(n,to,traffic){
 const dx=to.x-n.x,dz=to.z-n.z,d=Math.hypot(dx,dz);
 return d<1e-8||clearTravelLife(n,dx/d,dz/d,d,traffic)>=d-1e-8;
}
function passPedestrianLife(n,traffic){
 const target=n.route[0];if(!target||n.route.length>9)return;
 const dx=target.x-n.x,dz=target.z-n.z,length=Math.hypot(dx,dz);
 if(length<.01)return;
 const vertical=Math.abs(dx)<.01,horizontal=Math.abs(dz)<.01;
 if(!vertical&&!horizontal)return;
 if(clearTravelLife(n,dx/length,dz/length,Math.min(length,2.8),traffic)>=Math.min(length,2.8)-1e-8)return;
 const side=Math.sign(n.x)||1,crossing=horizontal&&[24,-10,-45,-80,-101].find(z=>Math.abs(z-n.z)<.4);
 // Do not overtake onto an opposing crossing lane or outside its markings.
 if(!traffic.openAvenue&&crossing!==false&&crossing!==undefined&&(Math.abs(n.x)<3.05||Math.sign(target.x)!==Math.sign(n.x)))return;
 const turnSide=n.profile.index%2?-1:1,offsets=[.85,-.85,1.7,-1.7,2.55,-2.55].map(v=>v*turnSide);
 const candidates=vertical?offsets.map(offset=>({x:n.x+offset,z:n.z})):offsets.map(offset=>({x:n.x,z:n.z+offset}));
 for(const point of candidates){
  if(Math.hypot(point.x-n.x,point.z-n.z)<.2||Math.abs(point.x)>7||point.z>27||point.z< -102)continue;
  if(!traffic.openAvenue&&vertical&&(Math.sign(point.x)!==side||Math.abs(point.x)<3.05))continue;
  if(!clearSegmentLife(n,point,traffic))continue;
  const turn=vertical?{x:point.x,z:target.z}:{x:target.x,z:point.z};
  const check={...n,...point},tdx=turn.x-point.x,tdz=turn.z-point.z,td=Math.hypot(tdx,tdz),look=Math.min(td,3);
  if(td&&clearTravelLife(check,tdx/td,tdz/td,look,traffic)<look-1e-8)continue;
  const next=n.route[1];if(next&&(vertical?Math.abs(next.z-target.z)<1e-8:Math.abs(next.x-target.x)<1e-8))n.route.shift();
  n.route.unshift(point,turn);n.overtakes=(n.overtakes||0)+1;return;
 }
 // A stationary neighbour can occupy the exact last public activity point.
 // Choose a nearby free spot in that same activity strip rather than waiting
 // forever for the player to end a conversation. Private doors are unchanged.
 if(n.publicMotion&&n.route.length===1&&length<1.5){
  for(const offset of [.85,-.85,1.7,-1.7]){
   const point={x:target.x,z:clampLife(target.z+offset,-102,27)},via={x:n.x,z:point.z};
   if(traffic.some(other=>other.id!==n.id&&hasStreetBodyLife(other)&&Math.hypot(other.x-point.x,other.z-point.z)<PEDESTRIAN_GAP))continue;
   if(!clearSegmentLife(n,via,traffic)||!clearSegmentLife({...n,...via},point,traffic))continue;
   n.destination=point;n.route=[via,point].filter((p,i,a)=>Math.hypot(p.x-(i?a[i-1].x:n.x),p.z-(i?a[i-1].z:n.z))>.01);return;
  }
 }
}
function yieldLocalTrafficLife(n,traffic){
 if((n.trafficWait||0)<1||!n.route.length||Math.abs(n.x)<3.05)return;
 const target=n.route[0],dx=target.x-n.x,dz=target.z-n.z,d=Math.hypot(dx,dz);if(d<.01)return;
 // A short backward step releases an orthogonal crossing conflict. Re-plan
 // from that reachable point rather than piling more detours onto an old one.
 const choices=[{x:n.x-dx/d*.65,z:n.z-dz/d*.65},{x:n.x-dz/d*.65,z:n.z+dx/d*.65},{x:n.x+dz/d*.65,z:n.z-dx/d*.65}];
 for(const point of choices){
  if(Math.sign(point.x)!==Math.sign(n.x)||Math.abs(point.x)<3.05||Math.abs(point.x)>7.1||point.z< -102||point.z>27||!clearSegmentLife(n,point,traffic))continue;
  n.yields=(n.yields||0)+1;n.route=[point,...makeRoute(point,n.destination,n.profile.index+n.yields*7)];n.trafficWait=0;return;
 }
}
// For long static furniture, validate the whole route back to the original
// waypoint. The short sidestep must not send the walker into the same wall.
function detourStaticLife(n,target,traffic,safe){
 const side=Math.sign(n.x),dx=target.x-n.x,dz=target.z-n.z;
 if(side!==Math.sign(target.x)||(Math.abs(dx)>.001&&Math.abs(dz)>.001))return false;
 const horizontal=Math.abs(dx)>Math.abs(dz),dir=Math.sign(horizontal?dx:dz);
 const path=[n,...n.route.slice(0,3)],walls=traffic.obstacles.filter(w=>path.slice(1).some((b,i)=>{
  const a=path[i],r=Math.hypot(b.x-a.x,b.z-a.z);
  return r>0&&clearTravelLife(a,(b.x-a.x)/r,(b.z-a.z)/r,r,Object.assign([],{obstacles:[w]}))<r-1e-7;
 })).slice(0,8);
 if(!walls.length)return false;
 const axis=horizontal?'x':'z',across=horizontal?'z':'x',size=horizontal?'w':'d',span=horizontal?'d':'w';
 const edges=walls.flatMap(w=>[-1,1].map(sign=>w[across]+sign*(w[span]/2+.35)));
 const cap=walls.reduce((v,w)=>dir*Math.max(dir*v,dir*w[axis]+w[size]/2+.35),n[axis]);
 const candidates=[];
 for(const spanPos of [...new Set(edges)].slice(0,16)){
  const p={x:n.x,z:n.z,[across]:spanPos};
  const end=dir*cap>=dir*target[axis]&&n.route.length>1?n.route[1]:target;
  const q={x:end.x,z:end.z,[across]:spanPos};
  const points=[p,q,end],previous=[n,p,q];
  if(points.some((x,i)=>!safe(x.x,x.z)||!clearSegmentLife({...n,...previous[i]},x,traffic)))continue;
  const length=previous.reduce((sum,a,i)=>sum+Math.hypot(a.x-points[i].x,a.z-points[i].z),0);
  candidates.push({length,path:[p,q,end,...n.route.slice(end===target?1:2)]});
 }
 if(!candidates.length)return false;
 candidates.sort((a,b)=>a.length-b.length);
 const [p,q,end,...tail]=candidates[0].path;
 // A short diagonal is allowed inside the same sidewalk, but it must pass
 // the exact swept collision test rather than clipping the obstacle corner.
 const towards=(a,b,meters)=>{
  const d=Math.hypot(b.x-a.x,b.z-a.z);
  return d>.01?{x:a.x+(b.x-a.x)*Math.min(1,meters/d),z:a.z+(b.z-a.z)*Math.min(1,meters/d)}:{x:a.x,z:a.z};
 };
 const a=towards(p,n,.48),b=towards(p,q,.48),c=towards(q,p,.48),d=towards(q,end,.48);
 const usable=(from,to)=>safe(to.x,to.z)&&clearSegmentLife({...n,...from},to,traffic);
 const first=usable(n,a)&&usable(a,b)&&usable(b,q)?[a,b]:[p];
 const prev=first.at(-1);
 const second=usable(prev,c)&&usable(c,d)&&usable(d,end)?[c,d]:[q];
 n.route=[...first,...second,end,...tail];n.detourCooldown=3;n.recoveryPending=true;
 return true;
}
function detourOpenAvenueLife(n,target,traffic,safe){
 const dx=target.x-n.x,dz=target.z-n.z,l=Math.hypot(dx,dz);
 if(l<.4)return false;
 const ux=dx/l,uz=dz/l;
 const choices=[];
 // Published crossings no longer constrain routing. Prefer a short complete
 // detour around the body, not a partial step that returns to the same queue.
 function lookForPass(retreats,offsets){
  for(const retreat of retreats)for(const offset of offsets)for(const ahead of [1.35,2.4,3.6,5]){
   if(ahead<=retreat||ahead-retreat>=l)continue;
   const p={x:n.x-uz*offset-ux*retreat,z:n.z+ux*offset-uz*retreat};
   const q={x:p.x+ux*ahead,z:p.z+uz*ahead};
   if(!safe(p.x,p.z)||!safe(q.x,q.z)||!clearSegmentLife(n,p,traffic)||
     !clearSegmentLife({...n,...p},q,traffic)||!clearSegmentLife({...n,...q},target,traffic))continue;
   choices.push({p,q,cost:Math.abs(offset)+retreat+ahead+Math.hypot(target.x-q.x,target.z-q.z)});
  }
 }
 lookForPass([0],[.85,-.85,1.45,-1.45,2.25,-2.25]);
 // A walker exiting the garden can be too close to one body to sidestep
 // straight into the free lane. Back away diagonally before turning.
 // Only do this on the garden passage with a stationary pedestrian ahead;
 // all legs must still fit the same walkable strip and swept body checks.
 if(!choices.length&&onGardenSpur(n)&&ux*Math.sign(n.x)<-.85&&traffic.some(b=>
   b.id!==n.id&&hasStreetBodyLife(b)&&!b.walking&&Math.hypot(n.x-b.x,n.z-b.z)<1.4&&
   (b.x-n.x)*ux+(b.z-n.z)*uz>0)){
  lookForPass([.65,1.1],[.85,-.85,1.05,-1.05,1.3,-1.3]);
 }
 if(!choices.length)return false;
 choices.sort((a,b)=>a.cost-b.cost);
 const {p,q}=choices[0];
 const remaining=n.route.slice(1);
 n.route=clearSegmentLife(n,q,traffic)?[q,target,...remaining]:[p,q,target,...remaining];
 n.detourCooldown=2.5;n.recoveryPending=true;
 return true;
}
function yieldPedestrianLife(n,traffic,{preserveDestination=false}={}){
 if(!traffic.openAvenue&&!traffic.obstacles?.length){yieldLocalTrafficLife(n,traffic);return;}
 const wait=n.trafficWait||0;
 if(wait<1||!n.route.length||n.detourCooldown>0)return;
 const target=n.route[0],destination=n.destination||n.route.at(-1);
 const side=Math.sign(n.x)||1,threshold=[24,-10,-45,-80,-101].find(z=>Math.abs(z-n.z)<1.3);
 const crossing=!traffic.openAvenue&&threshold!==undefined&&(Math.abs(n.x)<3.1||Math.sign(target.x)!==side);
 // Do not borrow the garden spur to pass someone on the avenue.
 // Keep it available for a resident already there or routed there on purpose.
 const hasGardenRoute=onGardenSpur(n)||onGardenSpur(destination);
 const safe=(x,z)=>(Math.abs(x)<=7.05||hasGardenRoute&&onGardenSpur({x,z}))&&z>=-102&&z<=27&&
  (traffic.openAvenue|| (crossing?Math.abs(z-threshold)<=1.15:Math.sign(x)===side&&Math.abs(x)>=3.04));
 const dx=target.x-n.x,dz=target.z-n.z,dist=Math.hypot(dx,dz);
 const byWall=dist>.01&&clearTravelLife(n,dx/dist,dz/dist,Math.min(1,dist),Object.assign([],{obstacles:traffic.obstacles}))<Math.min(1,dist)-1e-8;
 if(traffic.openAvenue&&detourOpenAvenueLife(n,target,traffic,safe))return;
 if(byWall&&!crossing&&detourStaticLife(n,target,traffic,safe))return;
 if(!crossing&&!byWall&&dist>.01&&(!traffic.obstacles?.length||(n.yields||0)<4)){
  for(const point of [{x:n.x-dx/dist*.65,z:n.z-dz/dist*.65},{x:n.x-dz/dist*.65,z:n.z+dx/dist*.65},{x:n.x+dz/dist*.65,z:n.z-dx/dist*.65}]){
   if(!safe(point.x,point.z)||!clearSegmentLife(n,point,traffic))continue;
   n.yields=(n.yields||0)+1;n.route=[point,...makeRoute(point,destination,n.profile.index+n.yields*7,traffic.openAvenue)];n.trafficWait=0;return;
  }
 }
 const allowedCross=(p,q)=>traffic.openAvenue||Math.sign(p.x)===Math.sign(q.x)||[24,-10,-45,-80,-101].some(z=>Math.abs(p.z-z)<=.399);
 const order=n.profile.index%2?[-1,1]:[1,-1];
 const candidates=[];
 // Find a clear corner and a second segment, not merely a backward
 // step followed by the same blocked approach. Both moves are swept.
 for(const length of [.86,1.65,2.5])for(const sign of order){
  for(const [x,z] of [[n.x+sign*length,n.z],[n.x,n.z+sign*length]]){
   if(!safe(x,z))continue;
   const p={x,z};if(!allowedCross(n,p)||!clearSegmentLife(n,p,traffic))continue;
   for(const reach of [1.25,2.4,3.6])for(const stepSign of order){
    const q=x===n.x?{x:x+reach*stepSign,z}:{x,z:z+reach*stepSign};
    if(!safe(q.x,q.z)||!allowedCross(p,q)||!clearSegmentLife({...n,...p},q,traffic))continue;
    const join=crossing&&Math.abs(q.x)<3.05?{x:(Math.sign(destination.x)||side)*3.45,z:q.z}:q;
    if(join!==q&&(!allowedCross(q,join)||!clearSegmentLife({...n,...q},join,traffic)))continue;
    const tail=[...(join===q?[]:[join]),...makeRoute(join,destination,n.profile.index+(n.yields||0)*7+1,traffic.openAvenue)].slice(0,8);
    if(!tail.length)continue;
    if(traffic.openAvenue){
     const near=tail[0],len=Math.hypot(near.x-join.x,near.z-join.z);
     const ahead=len>2.2?{x:join.x+(near.x-join.x)*2.2/len,z:join.z+(near.z-join.z)*2.2/len}:near;
     if(!safe(ahead.x,ahead.z)||!clearSegmentLife({...n,...join},ahead,traffic))continue;
    }
    const cost=Math.hypot(destination.x-q.x,destination.z-q.z)+length*.55+reach*.3;
    candidates.push({p,q,tail,cost});
   }
  }
 }
 if(candidates.length){
  candidates.sort((a,b)=>a.cost-b.cost);
  const top=candidates[0];
  const {p,q,tail}=top;
  n.route=traffic.openAvenue&&clearSegmentLife(n,q,traffic)?[q,...tail]:[p,q,...tail];n.yields=(n.yields||0)+1;n.detourCooldown=2.75;n.recoveryPending=true;return;
 }
 // If the end point itself is occupied, use a free nearby arrival spot on
 // the same side of the street, not the far side of a barrier or a crossing.
 if(!preserveDestination&&n.route.length===1&&Math.hypot(n.x-target.x,n.z-target.z)<2){
  for(const dz of [.8,-.8,1.5,-1.5]){
   const point={x:target.x,z:target.z+dz},via={x:n.x,z:point.z};
   if(!safe(point.x,point.z)||!safe(via.x,via.z)||!clearSegmentLife(n,via,traffic)||!clearSegmentLife({...n,...via},point,traffic))continue;
   n.route=[via,point];n.destination=point;n.detourCooldown=2;n.recoveryPending=true;return;
  }
 }
 // Keep the previous route if there is no safe detour. Retry after the pedestrian
 // ahead has had time to leave; never push through a closed solid obstacle.
 n.detourCooldown=.65+n.profile.index%4*.2;
}
function replaceBlockedDestination(n,traffic,seconds){
 const destination=n.destination;
 n.anchorRetry=Math.max(0,(n.anchorRetry||0)-seconds);
 if(n.anchorRetry||!traffic.openAvenue||!n.route.length||!destination||Math.hypot(n.x-destination.x,n.z-destination.z)>4)return false;
 n.anchorRetry=.55;
 const walls=traffic.obstacles||[];
 const conflicts=(p,pad)=>walls.some(w=>Math.abs(p.x-w.x)<w.w/2+pad&&Math.abs(p.z-w.z)<w.d/2+pad);
 if(!conflicts(destination,.28))return false;
 for(const r of [.65,1.15,1.75,2.4])for(let i=0;i<10;i++){
  const theta=(i+(n.profile.index%5))*Math.PI/5;
  const p={x:destination.x+r*Math.cos(theta),z:destination.z+r*Math.sin(theta)};
  if(Math.abs(p.x)>7.05||p.z< -102||p.z>27||conflicts(p,.32)||!clearSegmentLife(n,p,traffic))continue;
  n.destination=p;n.route=[p];n.detourCooldown=2;n.recoveryPending=true;return true;
 }
 return false;
}
function walkRouteLife(n,seconds,traffic=null){
 const before={x:n.x,z:n.z};
 if(traffic&&seconds>0){n.detourCooldown=Math.max(0,(n.detourCooldown||0)-seconds);if(!replaceBlockedDestination(n,traffic,seconds)){yieldPedestrianLife(n,traffic);if(!n.detourCooldown)passPedestrianLife(n,traffic);}}
 const pace=n.plan?.kind==='meal'?Math.max(pedestrianSpeed(n.id),1.6+n.profile.index%6*.01):pedestrianSpeed(n.id);
 // The walkable avenue uses the brisker default; legacy planning and new
 // game placement keep their existing calculations. Every step is still swept.
 let left=seconds*pace*(traffic?.paceMultiplier||1)*(n.energy<15?.7:1);
 while(left>0&&n.route.length){
  const to=n.route[0],dx=to.x-n.x,dz=to.z-n.z,d=Math.hypot(dx,dz);n.heading=Math.atan2(dx,dz);
  if(d<1e-8){n.route.shift();continue;}
  const desired=Math.min(d,left),allowed=traffic?clearTravelLife(n,dx/d,dz/d,desired,traffic):desired;
  if(allowed<desired-1e-8){n.x+=dx/d*allowed;n.z+=dz/d*allowed;left=0;break;}
  if(d<=left){n.x=to.x;n.z=to.z;left-=d;n.route.shift();}
  else{n.x+=dx/d*left;n.z+=dz/d*left;left=0;}
 }
 n.walking=n.route.length>0;
 if(traffic&&seconds>0)n.trafficWait=n.walking&&Math.hypot(n.x-before.x,n.z-before.z)<1e-8?(n.trafficWait||0)+seconds:0;
 if(n.walking)n.heading=Math.atan2(n.route[0].x-n.x,n.route[0].z-n.z);
}
function initializeRoutineLife(n,minute,rate=MINUTES_PER_SECOND,openAvenue=false,pocketVisits=false,greenhouseWork=false){
  // The city already has a day in progress, not a queue waiting for the player.
  // Most residents are at their current activity; sleepers are inside their homes.
  n.x=n.destination.x;n.z=n.destination.z;n.route=[];n.walking=false;n.heading=Math.atan2(-n.x,0);
  if(n.plan.homeTask||['rest','hygiene'].includes(n.plan.kind)||n.profile.index%5!==0)return;
  // A small, stable cohort is still finishing the walk from the preceding activity.
  // Find the actual transition, including the evening rendez-vous interruptions.
  let start=Math.floor(minute);
  const options={parkPlans:openAvenue,pocketVisits,greenhouseWork};
  while(start>minute-1440&&lifePlan(n.id,start-1,options).key===n.plan.key)start--;
  const previousPlan=lifePlan(n.id,start-1,options),previous=destinationLife(n.profile,previousPlan.place,previousPlan);
  n.x=previous.x;n.z=previous.z;n.route=makeRoute(n,n.destination,n.profile.index,openAvenue);
  // Position only: never fabricate earned work, meals, relationships or history.
  walkRouteLife(n,(minute-start)/rate*(1.05+n.profile.index%7*.09)/pedestrianSpeed(n.id));
  if(!n.walking)n.heading=Math.atan2(-n.x,0);
}
function safeJournalLife(entries,limit=7){return Array.isArray(entries)?entries.slice(-limit).filter(e=>e&&typeof e.text==='string'&&e.text.length<240&&Number.isFinite(e.minute)).map(e=>({text:e.text,minute:e.minute,...(typeof e.npc==='string'?{npc:e.npc.slice(0,30)}:{})})):[];}
export function createLifeSimulation(characters,saved=null,now=Date.now(),{directorFactory,routineMotives,socialRecovery,hasSkate,offlineCatchUp=true,startMinute=1100,minutesPerSecond=MINUTES_PER_SECOND,movementFactor,walkPaceScale=1,openAvenue=false,pocketVisits=false,autonomousLife,foundPropertyRound=false,authoredWorkSites,physicalCantineMeals=false,physicalBakeryMeals=false,physicalGrocerMeals=false}={}){
  startMinute=finiteLife(startMinute,1100,0,1e8);
  const rate=finiteLife(minutesPerSecond,MINUTES_PER_SECOND,1/60,2);
  const paceMultiplier=(openAvenue&&rate<=1/60?LIVE_CITY_WALK_MULTIPLIER:1)*(Number.isFinite(walkPaceScale)?clampLife(walkPaceScale,1,1.15):1);
  const household=autonomousLife??(openAvenue&&rate<=1/60);
  const greenhouseWork=openAvenue&&(authoredWorkSites??rate<=1/60),routineOptions={parkPlans:openAvenue,pocketVisits,greenhouseWork,foundPropertyRound};
  const valid=saved?.version===LIFE_VERSION&&Number.isFinite(saved.minute)&&Array.isArray(saved.residents);
  const records=new Map(valid?saved.residents.filter(r=>r&&typeof r.id==='string').map(r=>[r.id,r]):[]);
  const calendarPlan=(id,minute)=>lifePlan(id,minute,routineOptions);
  const sim={calendarPlan,minute:valid?finiteLife(saved.minute,startMinute,0,1e8):startMinute,speed:valid&&saved.speed===4?4:1,paused:valid&&saved.paused===true,residents:[],events:valid?safeJournalLife(saved.events,20):[],offlineMinutes:0};
  for(const character of characters){const profile=LIFE_PROFILES[character.id];if(!profile)continue;const r=records.get(character.id)||{},savedAtAccess=r.x>=7.2&&r.x<=PLACE_ACCESS_INSPECTION.point.x+.2&&Math.abs(r.z-PLACE_ACCESS_INSPECTION.point.z)<.32;
    const maxStreetX=openAvenue&&(saved?.airMobility||saved?.residentDirections)?65:openAvenue&&onGardenSpur(r)?(Math.abs(r.x)>22.5?27.25:22.5):greenhouseWork&&character.id==='vega'&&savedAtAccess?8:openAvenue&&Object.hasOwn(GARDEN_CARE_ROUNDS,character.id)?18:7.2;
    const initialPlan=calendarPlan(character.id,sim.minute),initial=destinationLife(profile,initialPlan.place,initialPlan);
    const n={...character,profile,x:finiteLife(r.x,initial.x,-maxStreetX,maxStreetX),z:finiteLife(r.z,initial.z,-103,28),energy:finiteLife(r.energy,64+profile.index%20,0,100),hunger:finiteLife(r.hunger,28+profile.index%18,0,100),toilet:finiteLife(r.toilet,20+profile.index%15,0,100),social:finiteLife(r.social,50+profile.index%32,0,100),xp:finiteLife(r.xp,0,0,1e6),credits:finiteLife(r.credits,25,0,1e7),project:finiteLife(r.project,0,0,1e6),bond:finiteLife(r.bond,0,0,100),friendship:finiteLife(r.friendship,0,0,100),workProgress:finiteLife(r.workProgress,0,0,45),socialProgress:finiteLife(r.socialProgress,0,0,60),lastVisitDay:finiteLife(r.lastVisitDay,-1),lastHelpDay:finiteLife(r.lastHelpDay,-1),lastMealKey:typeof r.lastMealKey==='string'?r.lastMealKey.slice(0,45):'',journal:safeJournalLife(r.journal),lastTaskKey:typeof r.lastTaskKey==='string'?r.lastTaskKey.slice(0,45):'',route:[],plan:null,walking:false,heading:0,held:false};
    const homeRoutine=readHouseholdLife(r.homeRoutine);if(homeRoutine)n.homeRoutine=homeRoutine;
    if(typeof r.plazaFallback==='string'&&PLAZA_VISIT_KEY.test(r.plazaFallback))n.plazaFallback=r.plazaFallback;
    sim.residents.push(n);
  }
  const byId=new Map(sim.residents.map(n=>[n.id,n]));
  let economicDirector=null,streetObstacles=null,streetActivityObstacles=null,readActivityGuest=null,activityGuest=null,activityObstacles=[],insideWorkPresence=null,outsideWorkPresence=null,householdPresence=null;
  let cityReady=false,activeObstacles=[],offlineStep=false;
  sim.setStreetObstacles=(read,{activities,guest}={})=>{
    streetObstacles=typeof read==='function'?read:null;
    streetActivityObstacles=typeof activities==='function'?activities:null;
    readActivityGuest=typeof guest==='function'?guest:null;
  };
  // Presentation can confirm the last processed frame without advancing it.
  // Model-only callers may still simulate room assignments; the live game
  // supplies the actual floor/door ownership so outside queues earn nothing.
  sim.setWorkPresence=(inRoom,{outdoor}={})=>{
    insideWorkPresence=typeof inRoom==='function'?inRoom:null;
    outsideWorkPresence=typeof outdoor==='function'?outdoor:null;
  };
  sim.setHouseholdPresence=read=>{householdPresence=typeof read==='function'?read:null;};
  // Transient choreography is separate from player conversation holds and saves.
  // It never changes routes, needs, relationships, jobs or earned progress.
  const ambientParticipants=new Map(),retiredAmbientExchanges=new Set(),contactWalks=new Map(),conversationHolds=new Set();
  function releaseAmbient(id){if(ambientParticipants.delete(id)){const n=byId.get(id);if(n&&!n.held)walkRouteLife(n,0);}}
  function clearAmbient(){
    for(const state of ambientParticipants.values())retiredAmbientExchanges.add(state.exchangeId);
    while(retiredAmbientExchanges.size>8)retiredAmbientExchanges.delete(retiredAmbientExchanges.values().next().value);
    for(const id of ambientParticipants.keys())releaseAmbient(id);
  }
  function ambientFree(n){return n&&!(n.trafficWait>.3||n.detourCooldown>0)&&!n.held&&!n.busy&&!n.sleeping&&n.canTalk!==false&&!n.plan.serviceInterior&&!n.plan.communityDuty&&!['work','rest','hygiene','sleep'].includes(n.plan.kind);}

  // A short optional approach owns only a walking leg. It cannot replace a shift,
  // trap the other actor, survive a schedule change, or cross a blocked edge.
  function clearContactWalk(n,returnToActivity=false){
    const job=contactWalks.get(n.id);if(!job)return;
    contactWalks.delete(n.id);
    if(job.key!==n.plan?.key)return;
    n.destination=job.previous;
    if(returnToActivity){
      // An expired invitation isn't an arrival: walk back to the still-current
      // activity instead of stamping the previous position as reached.
      n.route=makeRoute(n,n.destination,n.profile.index,openAvenue);
      n.walking=n.route.length>0;
    }
    if(n.publicMotion)n.publicMotion.waitingUntil=sim.minute+12*rate;
  }
  function revalidateContactWalk(n,offline=false){
    const leg=contactWalks.get(n.id),peer=leg&&byId.get(leg.peer);
    if(!leg||!offline&&n.plan.key===leg.key&&ambientFree(n)&&ambientFree(peer)&&
       peer.plan.key===leg.peerKey&&!peer.walking&&sim.minute<leg.until)return false;
    clearContactWalk(n,true);return true;
  }
  sim.beginPublicSocialWalk=(from,to,point,safe)=>{
    const n=byId.get(from),peer=byId.get(to),publicFree=a=>ambientFree(a)&&a.plan.outdoor===true&&['leisure','social'].includes(a.plan.kind)&&
     !a.walking&&!a.route?.length&&!a.plan.leisureSpot&&!a.plan.meetingId&&!a.plan.outreachId;
    if(sim.paused||n===peer||!publicFree(n)||!publicFree(peer)||contactWalks.has(from)||contactWalks.has(to)||typeof safe!=='function'||
      !point||![point.x,point.z].every(Number.isFinite)||Math.abs(point.x)<6.55||Math.sign(point.x)!==Math.sign(n.x)||
      Math.sign(n.x)!==Math.sign(peer.x)||Math.hypot(peer.x-point.x,peer.z-point.z)>2.45||Math.hypot(peer.x-point.x,peer.z-point.z)<1.25||
      Math.hypot(n.x-point.x,n.z-point.z)>3.1||Math.hypot(n.x-point.x,n.z-point.z)<.28)return false;
    for(let i=1;i<=12;i++){const p={x:n.x+(point.x-n.x)*i/12,z:n.z+(point.z-n.z)*i/12};if(safe(p)!==true)return false;}
    contactWalks.set(from,{peer:to,key:n.plan.key,peerKey:peer.plan.key,until:sim.minute+8*rate,previous:n.destination});
    n.destination={...point};n.route=[{...point}];n.walking=true;return true;
  };

  for(const n of sim.residents){const contacts=INDIVIDUAL_ROUTINES[n.id].contacts;n.friend=contacts.includes(n.friendId)&&byId.has(n.friendId)?n.friendId:contacts.find(id=>byId.has(id))||null;}
  function log(n,text){const event={minute:Math.floor(sim.minute),text};n.journal.push(event);n.journal=n.journal.slice(-7);sim.events.push({...event,npc:n.id});sim.events=sim.events.slice(-20);}
  function outreachSafe(p){
    const avenue=Math.abs(p.x)>=3.9&&Math.abs(p.x)<=6.98&&p.z>=-80&&p.z<=-20&&[-80,-45,-10,24].every(z=>Math.abs(p.z-z)>2.3);
    const garden=onGardenSpur(p)&&Math.abs(p.z+32)<1.26;
    return (avenue||garden)&&
     !activeObstacles.some(w=>Math.abs(w.x-p.x)<w.w/2+.43&&Math.abs(w.z-p.z)<w.d/2+.43);
  }
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function outreachPair(n,peer,leg){
    return !!(leg&&peer&&leg.targetId===peer.id&&leg.arrived!==null&&!leg.finished&&n.plan?.outreachId===leg.id&&
      outreachFreeLife(peer)&&!n.held&&!n.busy&&!n.route.length&&n.trafficWait<=.45&&peer.trafficWait<=.45&&n.detourCooldown<=0&&peer.detourCooldown<=0&&outreachSafe(n)&&outreachSafe(peer)&&dist(n,peer)<=2.65&&
      clearSegmentLife(n,peer,Object.assign([],{obstacles:activeObstacles})));
  }
  function outreachPlan(n,p){
    if(!household||!cityReady||offlineStep||n.id!=='ines')return p;
    const work=p.kind==='work'&&p.stage==='work-a'&&p.place==='place';
    const free=p.kind==='social'&&(p.stage==='social'||p.stage==='park-social'&&p.pocketPark);
    if(!(work||free)||p.communityDuty||p.serviceInterior||p.meetingId||p.companionId||p.directorTag&&p.directorTag!=='visit'){
      n.neighbourOutreach=null;return p;
    }
    const base=work?{...p,serviceInterior:true,outdoor:false,advancesCraft:false,label:'Revient à la salle communautaire entre deux tournées'}:p;
    if(n.busy||n.energy<27||n.hunger>80||n.toilet>77)return base;
    let s=n.neighbourOutreach;
    if(!s||s.baseKey!==p.key)s=n.neighbourOutreach={baseKey:p.key,ordinal:0,reserve:0,tried:new Set(),nextAt:sim.minute,leg:null};
    if(s.leg){
      const l=s.leg,peer=byId.get(l.targetId),age=(sim.minute-l.start)/rate;
      const arrived=dist(n,l.point)<.18&&!n.route.length&&n.plan?.outreachId===l.id;
      if(arrived&&l.arrived===null)l.arrived=sim.minute;
      if(l.finished||age>92||!outreachSafe(l.point)||l.targetId&&(!outreachAvailableLife(peer)||dist(l.point,peer)>3.25)||
         l.arrived!==null&&(!l.targetId&&sim.minute-l.arrived>=8*rate||l.targetId&&sim.minute-l.arrived>=50*rate)){
        s.leg=null;s.nextAt=sim.minute;
      }
    }
    if(!s.leg&&sim.minute>=s.nextAt&&s.ordinal<6){
      const candidates=sim.residents.filter(peer=>peer!==n&&outreachFreeLife(peer)&&!s.tried.has(peer.id)&&outreachSafe(peer)&&dist(n,peer)<32)
        .sort((a,b)=>dist(n,a)-dist(n,b)||a.profile.index-b.profile.index);
      let point,targetId;
      for(const peer of candidates){
        const offsets=[[0,1.19],[0,-1.19],[-.97,.50],[.97,-.5],[-.97,-.5],[.97,.5]];
        point=offsets.map(([x,z])=>({x:peer.x+x,z:peer.z+z})).find(q=>outreachSafe(q)&&
         clearSegmentLife(q,peer,Object.assign([],{obstacles:activeObstacles}))&&sim.residents.every(b=>b===n||(!hasStreetBodyLife(b)&&b!==peer)||dist(q,b)>.81));
        if(point){targetId=peer.id;s.tried.add(targetId);break;}
      }
      if(!point&&s.reserve<OUTREACH_STOPS.length){
        while(!point&&s.reserve<OUTREACH_STOPS.length){const q=OUTREACH_STOPS[s.reserve++];if(outreachSafe(q)&&dist(n,q)>1.1)point=q;}
      }
      if(point){
        const ordinal=++s.ordinal,id=`ines-outreach:${p.day}:${work?'w':'s'}:${ordinal}`;
        s.leg={id,targetId,point,start:sim.minute,arrived:null,finished:false};
      }else s.nextAt=sim.minute+24*rate;
    }
    const l=s.leg;
    if(!l)return base;
    return {...p,key:p.key+'|out'+s.ordinal,stage:'neighbour-outreach',outdoor:true,streetPoint:l.point,
     outreachId:l.id,outreachTarget:l.targetId,outreachPoint:l.point,outreachBaseKey:p.key,
     label:l.targetId?'Va proposer une rencontre de voisinage à '+byId.get(l.targetId).name:'Parcourt les abords de la place à la recherche de voisins'};
  }
  sim.completeNeighbourOutreach=id=>{
    const host=byId.get('ines'),l=host?.neighbourOutreach?.leg;
    if(!host||!outreachPair(host,byId.get(id),l))return false;
    l.finished=true;return true;
  };
  function homePlan(n,plan){
    // Existing work, services, protected break, meetings, paid and special
    // tasks win. Never turn those obligations into a household suggestion.
    if(!household||plan.kind!=='leisure'||plan.meetingId||plan.companionId||plan.directorTag&&plan.directorTag!=='visit')return plan;
    const local=modLife(sim.minute-n.profile.shift,1440),closed=plan.stage==='closed-venue';
    const quiet=`h${plan.day}:quiet`,parkDone=plan.parkPause&&(n.publicMotion?.finishedKey===plan.key||n.homeRoutine?.key===quiet);
    const slot=closed?'closed':plan.place==='home'||parkDone?'quiet':!plan.outdoor&&local>=777+n.profile.index%6*8&&local<835?'evening':null;
    if(!slot)return plan;
    const key=`h${plan.day}:${slot}`,old=n.homeRoutine;
    if(closed&&plan.place!=='home'&&old?.key!==key&&n.publicMotion?.finishedKey!==plan.key&&
      !(n.plan?.key===plan.key&&(n.trafficWait>=15||sim.minute-(n.publicMotion?.startedAt??sim.minute)>=30*rate)))return plan;
    if(old?.key!==key){
      const days=old?Math.max(0,plan.day-Number(HOME_TASK_KEY.exec(old.key)[1])):0;
      n.homeRoutine={key,step:0,seconds:0,care:Math.max(0,(old?.care??60)-Math.min(days*6,18)),...(old?.last?{last:old.last}:{})};
    }
    const stageKey=key+':'+n.homeRoutine.step;
    if(n.plan?.key===stageKey)return n.plan;
    const task=householdSequence(n,plan.day)[n.homeRoutine.step]||'personal';
    return {key:stageKey,kind:'leisure',place:'home',stage:'home-'+task,day:plan.day,
      homeTask:task,label:homePlanLabelLife(n.id,task,plan.day)};
  }
  function socialPausePlan(n,p,base){
    if(!household||!cityReady||offlineStep||!socialRecovery||p.kind!=='social'||base.kind!=='social'||
       p.place!==base.place||p.place==='home'||p.meetingId||p.companionId||p.dutyId||p.communityDuty||
       p.outreachId||p.playerRequest||p.expansionSite||p.stage?.startsWith('street-')||
       p.directorTag&&p.directorTag!=='visit')return null;
    const key=p.key+'|social-cooldown',prior=n.plan;
    if(prior?.key===key&&sim.minute<prior.socialQuietUntil)return prior;
    if(n.held||n.busy||n.walking||n.route?.length||ambientParticipants.has(n.id)||n.hunger>=75||n.toilet>=80||
       socialRecovery(n.id,sim.minute)!==true)return null;
    return {key,day:p.day,kind:'leisure',stage:'social-cooldown',place:'home',homeTask:'personal',
     socialQuietUntil:Math.floor(sim.minute)+22,label:'Prend un moment tranquille chez soi après une discussion'};
  }
  function plazaFallbackPlan(n,p,base){
    if(!household||!informalPlazaVisit(p)||!informalPlazaVisit(base))return null;
    const key=base.key;
    if(n.plazaFallback!==key){
      const settled=n.plan?.key===p.key&&n.publicMotion?.finishedKey===p.key;
      if(offlineStep||!settled||n.held||n.busy||n.walking||n.route?.length||
         ambientParticipants.has(n.id)||contactWalks.has(n.id))return null;
      n.plazaFallback=key;
    }
    return homePlan(n,{key:key+'|plaza-home',kind:'leisure',place:'home',stage:'personal-home',
      day:p.day,homeTask:'personal',label:INDIVIDUAL_ROUTINES[n.id].homeActivity});
  }
  // Established appointments are protected from voluntary changes. An
  // emergency need is recorded as a pause, never as attendance or a wage.
  let publicToilet=null,parkToilet=null;
  function flexibleRoutine(n,p){
    if(!household||!cityReady||n.held)return p;
    if(offlineStep)return n.plan?.parkToilet===true&&parkToilet?.active(n.id)?n.plan:p;
    const important=p.kind==='rest'||p.kind==='hygiene'||p.kind==='meal';
    const activeNeed=n.plan?.stage==='urgent-break'&&n.plan?.day===p.day;
    const keepPark=n.plan?.parkToilet===true&&parkToilet?.active(n.id)===true;
    if(keepPark||parkToilet?.recover?.(n)===true||!important&&n.toilet>=94&&n.plan?.outdoor===true&&!n.route?.length&&parkToilet?.request(n)===true){
      return {kind:'hygiene',place:'jardin',stage:'urgent-break',day:p.day,key:p.day+':urgent-park-wc',
       parkToilet:true,outdoor:true,label:'Prend une courte pause au jardin'};
    }
    const place=n.plan?.place;
    const publicPlace=['bar','bibliotheque','hopital','place','cantine','gare','sport','laverie'].includes(place);
    const keep=publicPlace&&n.plan.publicToilet===true&&publicToilet?.active(n.id,place)===true;
    if(keep||publicPlace&&!important&&n.toilet>=94&&!n.route?.length&&publicToilet?.request(n)===true){
      return {kind:'hygiene',place,stage:'urgent-break',day:p.day,key:p.day+':urgent-public-'+place,
       publicToilet:true,serviceInterior:true,label:'Prend une courte pause'};
    }
    if((!important||n.plan?.publicToilet===true||n.plan?.parkToilet===true)&&(n.toilet>=94||activeNeed&&n.toilet>66)){
      return {kind:'hygiene',place:'home',stage:'urgent-break',day:p.day,key:p.day+':urgent-break',
       label:'Interrompt son activité pour aller aux toilettes'};
    }
    const ordinary=p.kind==='work'&&['work-a','work-b'].includes(p.stage)&&!p.communityDuty&&!p.dutyId&&
     !p.directorTag&&!p.meetingId&&!p.paidSideShift&&!p.careFixture&&!p.gardenWorkStation&&!p.expansionSite;
    if(!ordinary)return p;
    const shift=p.stage==='work-a'?'premier':'second';
    const absence='A décidé de manquer son '+shift+' bloc de travail pour souffler à la maison.';
    const wasAbsent=n.routineAbsence===p.key||n.journal.some(e=>Math.floor((e.minute-n.profile.shift)/1440)===p.day&&e.text===absence);
    if(wasAbsent)return {key:p.key+'|absence',day:p.day,stage:'chosen-break',kind:'leisure',place:'home',
      homeTask:'personal',label:'A choisi de souffler chez soi plutôt que de faire son quart'};
    // A rare deliberate choice, with a real current reason and individual
    // priorities. An ordinary fixed schedule still wins by default.
    if(n.energy<=31&&n.hunger<85&&n.toilet<80&&modLife(p.day+n.profile.index,4)===0){
     const reason=routineMotives?.(n.id,sim.minute);
     if(reason?.desire==='pause'&&reason.ambition<52&&
        ((reason.emotions?.tristesse||0)>=21||(reason.emotions?.colère||0)>=19||(reason.emotions?.peur||0)>=24)){
      n.routineAbsence=p.key;log(n,absence);
      return {key:p.key+'|absence',day:p.day,stage:'chosen-break',kind:'leisure',place:'home',homeTask:'personal',
        label:'A choisi de souffler chez soi plutôt que de faire son quart'};
     }
    }
    return p;
  }
  const exerciseClaims=new Map();
  const rioTrainingPlan=p=>p.kind==='work'&&p.stage==='work-a'&&p.place==='place'&&p.label==='Répète une figure en douceur'&&!p.serviceInterior&&(!p.directorTag||p.directorTag==='visit');
  const activityGuestIn=spot=>!!activityGuest&&dist(activityGuest,spot)<spot.r;
  function rioPractice(n,p){
    const spotId='east-resonance',spot=GARDEN_ACTIVITY_SPOTS[spotId],now=sim.minute;
    const fallback={...p,key:p.key+'|practice-prep',exerciseBaseKey:p.key,
     serviceInterior:true,communityWorkstation:'route-prep',label:'Dessine un parcours accessible à la Maison des possibles, sans planche'};
    let q=n.gardenLeisure;
    if(q?.key!==p.key){
      if(exerciseClaims.get(q?.spot)===n.id)exerciseClaims.delete(q.spot);
      q=null;
    }
    const usable=hasSkate?.(n.id)===true&&n.energy>=33&&n.hunger<75&&n.toilet<70&&
      !activityObstacles.some(w=>Math.hypot(Math.max(0,Math.abs(w.x-spot.x)-w.w/2),Math.max(0,Math.abs(w.z-spot.z)-w.d/2))<spot.r);
    if(q&&!q.done&&(!usable||n.busy||q.seconds>=125||!q.seconds&&now-q.start>84*rate)){
      q.done=true;
      if(exerciseClaims.get(spotId)===n.id)exerciseClaims.delete(spotId);
    }
    if(q?.done)q.retryAt??=now+100*rate;
    if(!usable||n.busy||q?.done&&q.retryAt>now)return fallback;
    if(!q||q.done){
      const occupied=exerciseClaims.has(spotId)||activityGuestIn(spot)||sim.residents.some(b=>b!==n&&hasStreetBodyLife(b)&&dist(b,spot)<spot.r+.4);
      if(occupied)return fallback;
      q=n.gardenLeisure={key:p.key,spot:spotId,activity:'practice-skate',gearId:'rio:skate_planche',start:now,seconds:0,done:false,blockedAt:null};
      exerciseClaims.set(spotId,n.id);
    }
    // A real short stretch between balance sets; no board is drawn during it.
    // This is not a completed trick, transfer, or paid event.
    q.activity=q.seconds%42<34?'practice-skate':'stretch';
    q.gearId=q.activity==='practice-skate'?'rio:skate_planche':null;
    return {...p,key:p.key+'|garden-movement',stage:'garden-movement',outdoor:true,place:'jardin',streetPoint:spot,
      parkPause:false,leisureSpot:q.spot,leisureActivity:q.activity,leisureGear:q.gearId,exerciseBaseKey:p.key,
      label:q.activity==='practice-skate'?'Travaille son équilibre sur la planche au Jardin des résonances':'S’étire entre deux passages dans l’aire du jardin'};
  }
  function publicLeisurePlan(n,p){
    if(household&&cityReady&&!offlineStep&&n.id==='rio'&&rioTrainingPlan(p))return rioPractice(n,p);
    const spotId=p.pocketPark||(['place','jardin'].includes(p.place)&&!p.parkPause?(n.x<0?'west-mist':'east-resonance'):null);
    const spot=GARDEN_ACTIVITY_SPOTS[spotId],previous=n.gardenLeisure;
    const reserved=spot?exerciseClaims.get(spotId):null;
    const needsClear=n.energy>=33&&n.hunger<75&&n.toilet<70;
    const eligible=household&&cityReady&&!offlineStep&&spot&&p.kind==='leisure'&&p.stage!=='closed-venue'&&
     !p.serviceInterior&&!p.meetingId&&!p.companionId&&!p.communityDuty&&(!p.directorTag||p.directorTag==='visit')&&needsClear;
    const blocked=eligible&&activeObstacles.some(w=>Math.hypot(Math.max(0,Math.abs(w.x-spot.x)-w.w/2),Math.max(0,Math.abs(w.z-spot.z)-w.d/2))<spot.r);
    if(previous?.key===p.key&&previous.done)return p;
    if(!eligible||blocked||n.id==='rio'&&hasSkate?.(n.id)!==true){
      if(previous&&!previous.done){if(exerciseClaims.get(previous.spot)===n.id)exerciseClaims.delete(previous.spot);previous.done=true;}
      return p;
    }
    if(!previous||previous.key!==p.key){
      if(reserved&&reserved!==n.id||activityGuestIn(spot)||n.held||n.busy||n.route?.length||dist(n,spot)>11||
         ambientParticipants.has(n.id)||(!p.pocketPark&&modLife(p.day+n.profile.index,3)!==0)||
         sim.residents.some(b=>b!==n&&hasStreetBodyLife(b)&&dist(b,spot)<spot.r+.4))return p;
      const k=gardenHobby(n,p.day),start=sim.minute;
      n.gardenLeisure={key:p.key,spot:spotId,activity:k,gearId:k==='play-ball'?spotId+':stock:ball':k==='jump-rope'?spotId+':stock:rope':k==='practice-skate'?n.id+':skate_planche':null,start,seconds:0,done:false,blockedAt:null};
      exerciseClaims.set(spotId,n.id);
    }
    const q=n.gardenLeisure;
    if((sim.minute-q.start)>84*rate||q.seconds>=26||n.held||n.busy){
      q.done=true;exerciseClaims.delete(q.spot);return p;
    }
    return {...p,key:p.key+'|garden-movement',stage:'garden-movement',outdoor:true,place:'jardin',streetPoint:spot,parkPause:false,leisureSpot:q.spot,leisureActivity:q.activity,leisureGear:q.gearId,exerciseBaseKey:p.key,
      label:'Se rend à l’aire de mouvement du jardin'};
  }
  function progressGardenLeisure(n,dt){
    const q=n.gardenLeisure,p=n.plan,spot=GARDEN_ACTIVITY_SPOTS[p?.leisureSpot];
    if(!q||!spot||q.done||n.held||n.busy||n.walking||n.route.length||ambientParticipants.has(n.id)||dist(n,spot)>.18)return;
    if(activityGuestIn(spot)||sim.residents.some(b=>b!==n&&hasStreetBodyLife(b)&&dist(b,spot)<spot.r)){
      q.blockedAt??=sim.minute;
      if(sim.minute-q.blockedAt>5*rate){q.done=true;if(exerciseClaims.get(q.spot)===n.id)exerciseClaims.delete(q.spot);}
      return;
    }
    q.blockedAt=null;q.seconds+=dt;
  }
  const atWorkPoint=(a,b)=>a&&b&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&dist(a,b)<.22;
  const workPointClear=(point,r=.34)=>!activityObstacles.some(w=>Math.abs(w.x-point.x)<w.w/2+r&&Math.abs(w.z-point.z)<w.d/2+r);
  function outdoorWorkSite(n,p){
    if(p.expansionSite){
      const outlet=economicDirector?.expansion?.outlet?.(p.expansionSite);
      if(p.expansionTag==='exp_shift'&&outlet?.stage===3&&(outlet.founder===n.id||outlet.hire===n.id)&&
         atWorkPoint(p.streetPoint,{x:outlet.workX,z:outlet.z+(outlet.founder===n.id?0:-.92)}))return {kind:'stall',id:outlet.id,point:p.streetPoint};
      return null;
    }
    const care=Object.hasOwn(GARDEN_CARE_ROUNDS,n.id)?GARDEN_CARE_ROUNDS[n.id]:null;
    if(care&&p.place==='jardin'&&p.stewardVenue===care.venueId&&p.careFixture===care.fixture&&atWorkPoint(p.streetPoint,care.point))
      return {kind:'garden',id:care.fixture,point:care.point,face:{x:care.point.x,z:-29}};
    if(n.id==='vega'&&p.place==='place'&&p.accessFixture===PLACE_ACCESS_INSPECTION.fixture&&atWorkPoint(p.streetPoint,PLACE_ACCESS_INSPECTION.point))
      return {kind:'access',id:p.accessFixture,point:PLACE_ACCESS_INSPECTION.point,face:PLACE_ACCESS_INSPECTION.target};
    if(n.id==='rio'&&p.stage==='garden-movement'&&p.leisureSpot==='east-resonance'&&p.exerciseBaseKey&&hasSkate?.(n.id)===true&&atWorkPoint(p.streetPoint,GARDEN_ACTIVITY_SPOTS[p.leisureSpot]))
      return {kind:'sport',id:p.leisureSpot,point:GARDEN_ACTIVITY_SPOTS[p.leisureSpot]};
    const leg=n.neighbourOutreach?.leg;
    if(n.id==='ines'&&p.stage==='neighbour-outreach'&&leg&&p.outreachId===leg.id&&atWorkPoint(p.streetPoint,leg.point))
      return {kind:'outreach',id:leg.id,point:leg.point,targetId:leg.targetId};
    return null;
  }
  function normalizeWorkPlan(n,p,base){
    if(!household||p.kind!=='work')return p;
    const outside=p.outdoor||p.expansionSite||outdoorByDefault.has(p.place)&&!p.serviceInterior;
    if(!outside&&(p.place==='home'||Object.hasOwn(PLACES,p.place)||Object.hasOwn(SERVICE_PLACES,p.place)))return p;
    const site=outside&&outdoorWorkSite(n,p);
    if(site&&workPointClear(site.point))return p;
    // Retain a valid mandatory indoor shift when external routing supplied a
    // bad flag or a guessed outdoor assignment. Do not credit the rejected job.
    const fallback=p===base||!base?.place?p:base;
    const place=Object.hasOwn(PLACES,fallback.place)||Object.hasOwn(SERVICE_PLACES,fallback.place)?fallback.place:'home';
    const template=fallback.kind==='work'?fallback:p;
    const {streetPoint,expansionSite,expansionTag,careFixture,stewardVenue,accessFixture,leisureSpot,leisureActivity,leisureGear,outreachId,outreachTarget,outreachPoint,directorTag,...indoor}=template;
    const station=place==='place'?(n.id==='rio'?'route-prep':indoor.communityWorkstation):null;
    const gardenWorkStation=place==='jardin'?GREENHOUSE_WORK_STATIONS[n.id]:null;
    const actualBase=base?.kind==='work'&&!base.outdoor&&place===base.place&&(!outdoorByDefault.has(place)||base.serviceInterior);
    if(place==='place'&&!station&&!actualBase&&p.directorTag==='visit'){
      // A generic outdoor shift with no physical job at the Maison is not
      // a claim on an indoor workstation. Use the real leisure planner.
      return publicLeisurePlan(n,{...indoor,place,kind:'leisure',key:p.key+'|pause-sans-poste',
       outdoor:false,serviceInterior:false,directorTag:'visit',advancesCraft:false,paidSideShift:false,
       label:'Prend une pause, sans poste de travail assigné.'});
    }
    const label=station==='route-prep'?'Dessine un parcours accessible dans la salle communautaire':gardenWorkStation?'S’occupe de son bac dans la serre':
      actualBase?base.label:'Se replie dans un lieu accessible; activité à confirmer';
    return {...indoor,place,kind:'work',key:p.key+'|indoors',exerciseBaseKey:p.exerciseBaseKey||p.outreachBaseKey||p.key,
      outdoor:false,serviceInterior:true,...(station?{communityWorkstation:station}:{}),...(gardenWorkStation?{gardenWorkStation}:{}),
      ...(!station&&!gardenWorkStation&&!actualBase?{advancesCraft:false,paidSideShift:false}:{}),label};
  }
  function confirmWorkSite(n,dt,offline){
    const p=n.plan;
    if(!p||p.kind!=='work')return true;
    if(!household){
      // Accelerated playtests still use a real doorway and an assigned
      // station. Keep the legacy shortcut only for model-only callers.
      if(!p.outdoor&&!p.expansionSite&&insideWorkPresence)return !offline&&insideWorkPresence(n.id,p.place)===true;
      return true;
    }
    if(offline)return false;
    if(p.outdoor||p.expansionSite){
      const site=outdoorWorkSite(n,p);
      if(!site||!atWorkPoint(n,site.point)||!workPointClear(site.point)||n.busy||
         (outsideWorkPresence&&outsideWorkPresence(n.id,site)!==true))return false;
      if(site.kind==='sport'&&(!(n.gardenLeisure?.seconds>0)||n.gardenLeisure.done||n.gardenLeisure.blockedAt!==null))return false;
      if(site.kind==='outreach'&&!outreachPair(n,byId.get(site.targetId),n.neighbourOutreach.leg))return false;
      if(site.face){
        n.heading=Math.atan2(site.face.x-n.x,site.face.z-n.z);
        const old=n.outdoorWork;
        n.outdoorWork={id:site.id,key:p.key,kind:site.kind,seconds:Math.min(3600,(old?.key===p.key?old.seconds:0)+dt)};
      }
      return true;
    }
    return insideWorkPresence?insideWorkPresence(n.id,p.place)===true:true;
  }
  let residentDirections=null, foodWorkApproach=null,paidRetailMealSeat=null,calendarSocialPresence=null;
  function updatePlan(n){
    const base=calendarPlan(n.id,sim.minute),routed=economicDirector?.route(n,base,sim.minute)||base;
    let requested=residentDirections?.(n,routed,sim.minute);
    const revision=(n.plan?.parkToilet===true||n.plan?.publicToilet===true||!requested||requested.requestedWalk&&(n.toilet>=94||n.plan?.stage==='urgent-break'))?flexibleRoutine(n,routed):routed;
    // A voluntary detour remains on the calendar during a private break;
    // resume it only if its own provider still accepts it afterwards.
    if(revision.stage==='urgent-break')requested=null;
    const revised=requested||revision;
    const pause=!requested&&revision===routed?(socialPausePlan(n,routed,base)||plazaFallbackPlan(n,routed,base)):null;
    const candidate=requested||pause||publicLeisurePlan(n,revised===routed?homePlan(n,routed):revised);
    let plan=requested||normalizeWorkPlan(n,outreachPlan(n,candidate),base);
    const foodVenue=foodWorkVenue(plan,{includeCantineMeals:physicalCantineMeals,includeBakeryMeals:physicalBakeryMeals,includeGrocerMeals:physicalGrocerMeals}),approach=foodVenue&&foodWorkApproach?.(foodVenue);
    if(approach)plan={...plan,foodApproach:approach,...(physicalCantineMeals&&plan.kind==='meal'&&foodVenue==='cantine'?{cantineMealDoor:true}:{}),
     ...(physicalBakeryMeals&&plan.kind==='meal'&&foodVenue==='boulangerie'?{bakeryMealDoor:true}:{}),
     ...(physicalGrocerMeals&&['meal','work'].includes(plan.kind)&&foodVenue==='epicerie'?{grocerMealDoor:true}:{})};
    // The first calendar plan may exist before the real shop doors are
    // loaded. Refresh a Cantine worker's entrance even without a new shift.
    const cantineApproachChanged=(['cantine','boulangerie'].includes(foodVenue)||foodVenue==='epicerie'&&(plan.groceryDoor===true||plan.grocerMealDoor===true))&&approach&&!n.heldInterior&&
      (n.plan?.foodApproach?.x!==approach.x||n.plan?.foodApproach?.z!==approach.z);
    if(!n.plan||plan.key!==n.plan.key||cantineApproachChanged){
      const initialPlan=!n.plan;n.routeGeneration=(n.routeGeneration||0)+1;n.recoveryKey=null;n.recoveryPending=false;n.trafficWait=0;n.detourCooldown=0;n.yields=0;
      if(ambientParticipants.has(n.id))clearAmbient();
      contactWalks.delete(n.id);
      n.plan=plan;
      if(plan.parkToilet)n.route=[];
      else if(!plan.publicToilet){n.destination=destinationLife(n.profile,plan.place,plan);n.route=makeRoute(n,n.destination,n.profile.index,openAvenue);}
      // A reserved public fixture is in the resident's already-observed room.
      // Its real indoor walk is owned by exploration, not the street route.
      n.resonanceInspection=null;
      n.outdoorWork=null;
      if(household)n.walking=n.route.length>0;
      n.publicMotion=publicActivityLife(plan)?{anchor:{...n.destination},stop:0,startedAt:sim.minute,waitingUntil:household?null:n.publicMotion?.waitingUntil??null}:null;
      const effort=(plan.outreachBaseKey||plan.exerciseBaseKey||plan.key).replace(/:garden-care-(?:west-mist|east-resonance)/,':work-a');
      // Work already performed belongs to the authored shift, not the
      // director's visit label, a brief water break, or the restart itself.
      const sameWork=base.kind==='work'&&plan.kind==='work'&&plan.place===base.place;
      const calendarEffort=sameWork&&(effort===base.key||effort===base.key+'|visit'||
        base.servicePayroll===true&&plan.servicePayroll===true&&plan.dutyId===base.dutyId);
      const effortKey=calendarEffort?base.key:effort;
      const legacyCalendarEffort=calendarEffort&&n.lastTaskKey===base.key+'|visit';
      if(plan.stage!=='urgent-break'&&n.lastTaskKey!==effortKey&&!(initialPlan&&n.id==='nova'&&plan.paidSideShift&&n.lastTaskKey===`${plan.day}:work-b`)){
        if(!legacyCalendarEffort)n.workProgress=0;
        n.lastTaskKey=effortKey;
      }
    }else if(plan.leisureSpot&&plan.leisureActivity!==n.plan.leisureActivity)n.plan=plan;
  }
  function continuePublicActivity(n){
    const motion=n.publicMotion;
    if(!motion)return;
    const host=byId.get('ines'),leg=host?.neighbourOutreach?.leg;
    // Free only from the optional pacing loop at a checked sidewalk stop.
    // The partner's own work, meals and other plan transitions still win.
    if(leg?.targetId===n.id&&outreachPair(host,n,leg))return;
    const closed=household&&n.plan.stage==='closed-venue',park=household&&n.plan.parkPause;
    // Quiet visitors use a stable, real park anchor. A bounded presentation
    // reservation may move them on to an actual seat, never into the roadway.
    if(!closed&&n.plan.kind==='leisure'&&n.plan.parkPause&&n.plan.pocketPark)return;
    if(!motion||motion.finishedKey||!closed&&!park&&(n.plan.parkPause||n.plan.settledBreak)||n.route.length||ambientParticipants.has(n.id))return;
    // Short, staggered activity stops alternate with real pavement walks. This
    // state is transient: saves keep actual coordinates and earned life state.
    if(motion.waitingUntil===null){motion.waitingUntil=sim.minute+(closed?3+n.profile.index%4:park?9+n.profile.index%9:2+n.profile.index%4)*rate;return;}
    if(sim.minute<motion.waitingUntil)return;
    // A brief look around is enough for an informal visit. Once that
    // window has passed, the routine can pick actual leisure at home.
    if(closed&&motion.stop>=1||(park&&n.plan.kind==='leisure'||household&&informalPlazaVisit(n.plan))&&motion.stop>=2){
      motion.finishedKey=n.plan.key;return;
    }
    for(let attempt=0;attempt<4;attempt++){
      motion.stop++;
      const offset=(household&&n.plan.pocketPark?[.82,0,-.82,0]:[2.2,0,-2.2,0])[(motion.stop-1)%4]*(modLife(n.plan.day,2)?-1:1);
      n.destination={x:motion.anchor.x,z:clampLife(motion.anchor.z+offset,-102,27)};
      if(Math.hypot(n.x-n.destination.x,n.z-n.destination.z)>.05)break;
    }
    // Stay in this activity's strip instead of repeatedly crossing commuter
    // lanes. Work duties inside rooms and private routines never use this path.
    n.route=Math.hypot(n.x-n.destination.x,n.z-n.destination.z)>.05?[{x:n.x,z:n.destination.z},{...n.destination}].filter((p,i,a)=>Math.hypot(p.x-(i?a[i-1].x:n.x),p.z-(i?a[i-1].z:n.z))>.05):[];
    n.walking=n.route.length>0;motion.waitingUntil=null;
  }
  function progressHousehold(n,dt){
    const s=n.homeRoutine,t=n.plan.homeTask,rule=HOME_CHORES[t];
    if(!s||!rule?.seconds||n.busy||n.plan.place!=='home'||n.plan.key!==s.key+':'+s.step||
       Math.hypot(n.x-n.destination.x,n.z-n.destination.z)>.12||
       householdPresence&&householdPresence(n.id,n.plan.key,t)!==true)return;
    s.seconds=Math.min(rule.seconds,s.seconds+dt);
    if(s.seconds+1e-8<rule.seconds)return;
    s.last={id:`home:${s.key}:${s.step}`,task:t,minute:Math.floor(sim.minute)};
    s.care=Math.min(100,s.care+rule.care);s.step++;s.seconds=0;
    log(n,`${n.name} ${rule.done}.`);
  }
  function progressResonanceInspection(n,dt){
    const assigned=GARDEN_CARE_ROUNDS.yuna;
    if(n.id!=='yuna'||n.plan?.careFixture!==assigned.fixture||n.plan.kind!=='work'||n.held||n.busy||
      Math.hypot(n.x-assigned.point.x,n.z-assigned.point.z)>.18)return;
    const inspection=n.resonanceInspection??={key:n.plan.key,seconds:0,completedAt:null};
    inspection.seconds=Math.min(inspection.seconds+dt,3600);
    n.heading=Math.atan2(16.2-n.x,-29-n.z);
    if(inspection.completedAt===null&&inspection.seconds>=YUNA_RESONANCE_TEST_SECONDS){
      const text='Yuna a testé le pupitre et vérifié la réponse des membranes du Jardin des résonances.';
      inspection.completedAt=Math.floor(sim.minute);
      if(!n.journal.some(e=>worldDay(e.minute)===worldDay(sim.minute)&&e.text===text))log(n,text);
    }
  }
  for(const n of sim.residents){updatePlan(n);if(!records.has(n.id))initializeRoutineLife(n,sim.minute,rate,openAvenue,pocketVisits,greenhouseWork);else walkRouteLife(n,0);}
  cityReady=true;
  function step(dt,offline=false){const dm=dt*rate;sim.minute+=dm;
    const obstacles=streetObstacles?.();
    activeObstacles=obstacles||[];activityObstacles=streetActivityObstacles?.()||activeObstacles;offlineStep=offline;
    const guest=!offline?readActivityGuest?.():null;
    activityGuest=Number.isFinite(guest?.x)&&Number.isFinite(guest?.z)?{x:guest.x,z:guest.z}:null;
    const traffic=obstacles?.length||openAvenue?Object.assign([...sim.residents],{obstacles,openAvenue,paceMultiplier}):sim.residents;
    // Register the residents who are leaving this step before anyone moves.
    // Otherwise an earlier walker can step into a late mover's starting spot.
    if(openAvenue)for(const n of sim.residents)if(!n.held)updatePlan(n);
    for(const n of sim.residents){if(n.held){
      releaseAmbient(n.id);n.walking=false;
      // Talking spends active time, not a meal, rest, attendance or work
      // progress. Other holds (e.g. airborne hand-offs) keep their own policy.
      if(!offline&&conversationHolds.has(n.id)){
        n.energy=clampLife(n.energy-dm*.04,0,100);
        n.hunger=clampLife(n.hunger+dm*.035,0,100);
        n.toilet=clampLife(n.toilet+dm*.065,0,100);
      }
      continue;
    }if(!openAvenue)updatePlan(n);
      revalidateContactWalk(n,offline);
      const exchange=ambientParticipants.get(n.id);
      if(exchange&&(!ambientFree(n)||!ambientFree(byId.get(exchange.partnerId))||sim.minute>=exchange.untilMinute))clearAmbient();
      if(ambientParticipants.has(n.id)){n.walking=false;n.heading=ambientParticipants.get(n.id).heading;}else if(!offline&&n.plan.parkToilet&&parkToilet?.active(n.id))parkToilet.step(n,dt,id=>sim.confirmPublicToilet(id));else {if(!contactWalks.has(n.id))continuePublicActivity(n);walkRouteLife(n,dt*clampLife(movementFactor?.(n.id)??1,.5,1),traffic);if(contactWalks.has(n.id)&&!n.route.length)clearContactWalk(n);}
      if(n.recoveryPending){
       n.recoveryPending=false;
       if(n.recoveryKey!==n.plan.key)n.recoveryKey=n.plan.key;
      }
      if(n.recoveryKey===n.plan.key&&!n.route.length){
       n.recoveryKey=null;
       if(!Number.isFinite(n.lastTrafficReport)||sim.minute-n.lastTrafficReport>35){
        n.lastTrafficReport=sim.minute;economicDirector?.recordTraffic?.(n,sim.minute,'detour_arrival');
       }
      }
      const kind=n.plan.kind,arrived=n.route.length===0,hasPortion=arrived&&kind==='meal'&&(!economicDirector||economicDirector.consumeMeal(n,sim.minute));
      const needsRetailSeat=paidRetailMealSeat&&(physicalGrocerMeals&&n.plan.place==='epicerie'||physicalBakeryMeals&&n.plan.place==='boulangerie');
      const hasFood=hasPortion&&(!needsRetailSeat||(!offline&&paidRetailMealSeat(n.id,n.plan.key,n.plan.place)===true));
      n.energy=clampLife(n.energy+dm*(arrived&&kind==='rest'?.15:arrived&&kind==='leisure'?(n.plan.homeTask==='personal'?.035+(n.homeRoutine?.care||0)*.00012:n.plan.homeTask?-.015:.035):-.04),0,100);
      // A full portion is eaten during the remaining break, only at the table.
      n.hunger=advanceMealHunger(n.hunger,dm,hasFood,n.plan.directorTag==='refuge');
      // A scheduled bathroom break relieves the need only after reaching home.
      n.toilet=clampLife(n.toilet+dm*(arrived&&kind==='hygiene'&&n.plan.place==='home'?-7:arrived&&kind==='rest'?.025:.065),0,100);
      n.social=clampLife(n.social-dm*.018,0,100);
      if(!arrived)continue;
      if(!offline&&n.plan.leisureSpot)progressGardenLeisure(n,dt);
      if(!offline&&n.plan.homeTask)progressHousehold(n,dt);
      const onWorkSite=kind==='work'&&confirmWorkSite(n,dt,offline);
      if(onWorkSite&&n.plan.careFixture)progressResonanceInspection(n,dt);
      if(onWorkSite&&n.plan.advancesCraft!==false){n.workProgress+=dm*(n.energy<15||n.hunger>90?.55:1);if(n.workProgress>=45){n.workProgress-=45;n.xp++;n.project++;if(economicDirector) economicDirector.wage(n,sim.minute);else n.credits+=3+n.profile.index%4;if(n.project%4===0)log(n,`${n.name} avance : « ${n.profile.goal} » (${Math.floor(n.project/4)} étape${n.project>=8?'s':''}).`);if(n.xp%8===0)log(n,`${n.name} gagne de l’expérience dans son métier : niveau ${1+Math.floor(n.xp/8)}.`);}}
      if(onWorkSite&&n.plan.servicePayroll===true&&n.plan.stage==='service-b'&&n.plan.advancesCraft===false){
       n.workProgress=Math.min(45,n.workProgress+dm);
       const salaryMinute=Math.floor(sim.minute);
       if(n.workProgress>=45&&n.servicePayAttemptMinute!==salaryMinute&&economicDirector){
        n.servicePayAttemptMinute=salaryMinute;
        if(economicDirector.wage(n,sim.minute,{service:true}))n.workProgress=0;
       }
      }
      if(onWorkSite&&n.plan.paidSideShift&&n.workProgress<45){
        const before=n.workProgress;n.workProgress=Math.min(45,n.workProgress+dm);
        if(before<45&&n.workProgress>=45){if(economicDirector)economicDirector.wage(n,sim.minute);else n.credits+=3+n.profile.index%4;}
      }
      if(kind==='meal'&&hasPortion&&n.lastMealKey!==n.plan.key){n.lastMealKey=n.plan.key;if(!economicDirector)n.credits=Math.max(0,n.credits-2);}
      if(n.plan.directorTag&&(kind!=='work'||onWorkSite))economicDirector?.act(n,sim.minute);
      // Booked outings earn social credit only from their witnessed
      // completion. Nearby map anchors are not a second, invisible reward.
      if(kind==='social'&&!n.plan.outingId){
       const p=n.plan,friend=byId.get(p.companionId||n.friend),q=friend?.plan;
       const ready=q?.kind==='social'&&!q.outingId&&!friend.walking&&!friend.held&&!friend.route.length;
       const calendar=!!p.friendWindow;
       // Map coordinates are staging anchors, not an indoor meeting. Keep
       // calendar credit tied to the same real pair and room as dialogue.
       const available=f=>!f.busy&&f.energy>=24&&f.hunger<=80&&f.toilet<=75;
       const together=ready&&(calendar?!offline&&q.meetingId===p.meetingId&&q.companionId===n.id&&
        q.place===p.place&&q.key===p.key&&available(n)&&available(friend)&&calendarSocialPresence?.(n,friend,p.place)===true:
        !q.friendWindow&&Math.hypot(friend.x-n.x,friend.z-n.z)<5);
       if(together){
        n.social=clampLife(n.social+dm*.35,0,100);n.socialProgress+=dm;
        if(n.socialProgress>=20){
         n.socialProgress-=20;n.friendship=clampLife(n.friendship+4,0,100);
         if(n.friendship===4||n.friendship%20===0)log(n,`${n.name} et ${friend.name} apprennent à mieux se connaître.`);
        }
       }else n.social=clampLife(n.social+dm*.08,0,100);
      }
      if(kind==='leisure')n.social=clampLife(n.social+dm*.03,0,100);
    }
    economicDirector?.settleEarnedWages?.(sim.minute);
    const host=byId.get('ines'),leg=host?.neighbourOutreach?.leg;
    if(leg)leg.ready=!offline&&outreachPair(host,byId.get(leg.targetId),leg);
  }
  sim.installDirector=director=>{economicDirector=director;economicDirector?.installPaidRetailMealSeat?.(paidRetailMealSeat);for(const n of sim.residents)updatePlan(n);};
  sim.alignClock=minute=>{
    if(!Number.isFinite(minute)||minute<0||minute>1e8)return;
    const largeJump=Math.abs(sim.minute-minute)>.05;
    sim.minute=minute;
    if(largeJump){clearAmbient();if(!sim.paused)for(const n of sim.residents)if(!n.held)updatePlan(n);}
  };
  sim.advance=(seconds,{offline=false}={})=>{if(offline||sim.paused)clearAmbient();if(sim.paused||!Number.isFinite(seconds)||seconds<=0)return;let remaining=Math.min(seconds,MAX_OFFLINE_SECONDS)*(offline?1:sim.speed);while(remaining>0){const dt=Math.min(.5,remaining);step(dt,offline);remaining-=dt;}};
  // Call once per frame with ambientDialogue.participantStates(), or [] when the
  // scene is inactive. Positions remain untouched. A repeated stale state cannot
  // renew the 18-second/36-city-minute maximum, even when no controller updates.
  sim.setAmbientParticipants=(states=[],{time,paused=false}={})=>{
    if(paused||sim.paused||!Number.isFinite(time)||!Array.isArray(states)||states.length!==2||states[0]?.id===states[1]?.id){clearAmbient();return;}
    const valid=states.every(state=>{
      const n=byId.get(state?.id),partner=states.find(other=>other?.id===state?.partnerId);
      return ambientFree(n)&&partner&&partner.partnerId===state.id&&partner.exchangeId===state.exchangeId&&
        typeof state.exchangeId==='string'&&state.exchangeId.length<=120&&!retiredAmbientExchanges.has(state.exchangeId)&&state.planKey===n.plan.key&&
        Number.isFinite(state.heading)&&Number.isFinite(state.startedAt)&&Number.isFinite(state.expiresAt)&&
        time>=state.startedAt&&time<state.expiresAt&&time-state.startedAt<MAX_AMBIENT_SECONDS;
    });
    if(!valid){clearAmbient();return;}
    const currentIds=new Set(states.map(state=>state.id));
    for(const id of ambientParticipants.keys())if(!currentIds.has(id))releaseAmbient(id);
    for(const state of states){
      const previous=ambientParticipants.get(state.id);
      const untilMinute=previous?.exchangeId===state.exchangeId?previous.untilMinute:sim.minute+Math.min(MAX_AMBIENT_SECONDS,state.expiresAt-time)*rate;
      if(sim.minute>=untilMinute){clearAmbient();return;}
      ambientParticipants.set(state.id,{exchangeId:state.exchangeId,partnerId:state.partnerId,heading:state.heading,untilMinute});
      const n=byId.get(state.id);n.walking=false;n.heading=state.heading;
    }
  };
  sim.installResidentDirections=planner=>{residentDirections=typeof planner==='function'?planner:null;};
  sim.installPaidRetailMealSeat=resolver=>{paidRetailMealSeat=typeof resolver==='function'?resolver:null;economicDirector?.installPaidRetailMealSeat?.(paidRetailMealSeat);};
  sim.installCalendarSocialPresence=resolver=>{calendarSocialPresence=typeof resolver==='function'?resolver:null;};
  sim.installFoodWorkApproach=resolver=>{foodWorkApproach=typeof resolver==='function'?resolver:null;};
  sim.installPublicToilet=service=>{publicToilet=service&&['request','active','proof'].every(k=>typeof service[k]==='function')?service:null;};
  sim.installParkToilet=service=>{parkToilet=service&&['request','active','proof','step'].every(k=>typeof service[k]==='function')?service:null;};
  sim.confirmPublicToilet=id=>{
    const n=byId.get(id);
    if(!n||sim.paused||offlineStep||n.held||n.route?.length||n.toilet<87)return false;
    const proof=n.plan?.parkToilet===true?parkToilet?.proof(id):n.plan?.publicToilet===true?publicToilet?.proof(id,n.plan.place):false;
    if(proof!==true)return false;
    n.toilet=60;
    return true;
  };
  sim.replanResident=id=>{const n=byId.get(id);if(!n||n.held||sim.paused)return false;updatePlan(n);return true;};
  const guidedRetries=new Map();
  sim.retryResidentRoute=(id,place,expectedRequest,expectedAnchor)=>{
    const n=byId.get(id),last=guidedRetries.get(id);
    if(!n||sim.paused||n.held||n.busy||!n.walking||!n.route.length||n.plan?.place!==place||
      expectedRequest!==undefined&&(typeof expectedRequest!=='string'||!expectedRequest||n.plan.playerRequest!==expectedRequest)||
      expectedAnchor!==undefined&&(!expectedAnchor||typeof expectedAnchor.plan!=='string'||n.plan.key!==expectedAnchor.plan||
       expectedAnchor.generation!==undefined&&expectedAnchor.generation!==n.routeGeneration||
       ![expectedAnchor.x,expectedAnchor.z].every(Number.isFinite)||
       !n.destination||Math.hypot(n.destination.x-expectedAnchor.x,n.destination.z-expectedAnchor.z)>=.02)||
      (n.trafficWait||0)<1||(last?.key===n.plan.key&&sim.minute-last.at<12*rate))return false;
    guidedRetries.set(id,{key:n.plan.key,at:sim.minute});
    const before=n.route,naturalCooldown=n.detourCooldown;
    // Same collision-checked manoeuvres as the pedestrian, without waiting
    // for its current retry timer. Never advance coordinates or attendance.
    n.detourCooldown=0;
    yieldPedestrianLife(n,Object.assign([...sim.residents],{obstacles:streetObstacles?.()||activeObstacles,openAvenue}),{preserveDestination:true});
    if(n.route===before){n.detourCooldown=Math.max(n.detourCooldown||0,naturalCooldown||0);return false;}
    n.recoveryPending=true;return true;
  };
  sim.get=id=>byId.get(id);
  sim.availability=id=>{const n=byId.get(id);if(!n)return {canTalk:false,reason:'Cette personne est introuvable.'};if(n.plan.kind==='rest'&&!n.route.length)return {canTalk:false,reason:n.name+' dort chez soi. Revenez après son réveil.'};if(n.plan.kind==='hygiene'&&!n.route.length)return {canTalk:false,reason:n.name+(n.plan.publicToilet?' prend un moment pour faire une pause.':' prend un moment dans sa salle d’eau. Revenez après sa pause.')};if(n.plan.kind==='work'&&!n.walking&&/sceptique|pragmatique|précise|tenace|méthodique|perfectionniste|sérieuse|méticuleux/.test(n.personality)&&n.workProgress<25)return {canTalk:false,reason:n.name+' : « '+speakTaskLife(n.plan.label)+' On peut se parler après. »'};return {canTalk:true,reason:''};};
  sim.meet=(id,{resume=false}={})=>{const n=byId.get(id);if(!n)return;clearAmbient();conversationHolds.add(id);n.held=true;n.walking=false;if(resume)return;const day=worldDay(sim.minute);if(n.lastVisitDay!==day){n.lastVisitDay=day;n.bond=clampLife(n.bond+5,0,100);log(n,`${n.name} a partagé un moment avec la voyageuse.`);}};
  sim.release=(id,{entrusted=false}={})=>{
    const n=byId.get(id);if(!n)return null;
    const conversation=conversationHolds.delete(id);
    n.held=false;
    if(!conversation)return null;
    if(sim.paused||entrusted)return 'deferred';
    const before=n.plan.key;
    // Reuse the current leg only if the live planner still wants it. A
    // changed assignment starts from the same physical point; neither this
    // method nor a delayed conversation response can relocate the actor.
    updatePlan(n);
    const expired=revalidateContactWalk(n);
    n.walking=n.route.length>0;
    return expired||before!==n.plan.key?'replanned':'resumed';
  };
  sim.encourage=id=>{const n=byId.get(id);if(!n||n.lastHelpDay===worldDay(sim.minute))return false;n.lastHelpDay=worldDay(sim.minute);n.bond=clampLife(n.bond+8,0,100);n.social=clampLife(n.social+12,0,100);log(n,`${n.name} garde votre encouragement pour son projet.`);return true;};
  sim.context=id=>{const n=byId.get(id);if(!n)return null;return {kind:n.plan.kind,place:n.plan.place,stage:n.plan.stage,walking:n.route.length>0,minute:Math.floor(sim.minute),energy:Math.round(n.energy),hunger:Math.round(n.hunger),toilet:Math.round(n.toilet),social:Math.round(n.social),level:1+Math.floor(n.xp/8),project:Math.floor(n.project/4),bond:Math.floor(n.bond)};};
  sim.describe=id=>{const n=byId.get(id);if(!n)return null;return {activity:n.held?'Prend un moment pour vous écouter':n.walking?`En route · ${placeNameLife(n.plan.place,n.plan.kind)}`:n.plan.label,place:placeNameLife(n.plan.place,n.plan.kind),mood:n.energy<22?'Fatigue':n.hunger>78?'Un peu faim':n.toilet>75?'Besoin de toilettes':n.social<25?'Envie de compagnie':'Bonne forme',level:1+Math.floor(n.xp/8),friend:byId.get(n.friend)?.name,relationship:n.bond>=35?'Confiance':n.bond>=15?'Connaissance':'Premiers échanges',next:nextPlanLife(n.id,sim.minute,{parkPlans:openAvenue,pocketVisits})};};
  sim.snapshot=(savedAt=Date.now())=>({version:LIFE_VERSION,minute:sim.minute,speed:sim.speed,paused:sim.paused,savedAt,events:sim.events.slice(-20),residents:sim.residents.map(n=>({...Object.fromEntries(['id','x','z','energy','hunger','toilet','social','xp','credits','project','bond','friendship','workProgress','socialProgress','lastVisitDay','lastHelpDay','lastMealKey','lastTaskKey','journal'].map(k=>[k,n[k]])),...(n.homeRoutine?{homeRoutine:readHouseholdLife(n.homeRoutine)}:{}),...(n.plazaFallback?{plazaFallback:n.plazaFallback}:{})}))});
  if(typeof directorFactory==='function'){sim.director=directorFactory(sim);sim.installDirector(sim.director);}
  if(offlineCatchUp&&valid&&!sim.paused&&Number.isFinite(saved.savedAt)){const gap=clampLife((now-saved.savedAt)/1000,0,MAX_OFFLINE_SECONDS);if(gap>30){const before=sim.minute;sim.advance(gap,{offline:true});sim.offlineMinutes=sim.minute-before;}}
  return sim;
}
export function placeNameLife(place,kind=''){return place==='home'?(kind==='hygiene'?'Sa salle d’eau':'Son domicile'):PLACES[place]?.name||SERVICE_PLACES[place]?.name||'Le quartier';}
export function nextPlanLife(id,minute,options){const current=lifePlan(id,minute,options);for(let d=5;d<=1440;d+=5){const next=lifePlan(id,minute+d,options);if(next.key!==current.key)return `${formatWorldTime(minute+d)} · ${next.label.toLocaleLowerCase('fr')} · ${placeNameLife(next.place,next.kind)}`;}return '';}
function contextActivityLife(id,profile,context,fallback){if(context.stage==='park-quiet'||context.stage==='park-social'){const plan=lifePlan(id,finiteLife(context.minute,1100,0,1e8),{parkPlans:true,pocketVisits:true});if(plan.stage===context.stage)return plan.label;}const task=typeof context.stage==='string'&&context.stage.startsWith('home-')?context.stage.slice(5):'';if(context.place==='home'&&Object.hasOwn(HOME_CHORES,task))return homePlanLabelLife(id,task,Math.floor((finiteLife(context.minute,1100,0,1e8)-profile.shift)/1440));if(context.stage==='personal-home')return INDIVIDUAL_ROUTINES[id].homeActivity;if(context.stage?.startsWith('friend-')){const plan=lifePlan(id,finiteLife(context.minute,1100,0,1e8));if(plan.stage===context.stage&&plan.place===context.place)return plan.label;}return ({'service-a':getCommunityDuty(id,'a')?.label,'service-b':getCommunityDuty(id,'b')?.label,'work-a':profile.tasks[0],'work-b':profile.tasks[1],meal:MEAL_LABELS[context.place],breakfast:BREAKFAST_LABELS[context.place],errand:profile.errands.find(a=>a.place===context.place)?.label,social:'Retrouve le voisinage',leisure:profile.leisureActivities.find(a=>a.place===context.place)?.label,rest:'Dort chez soi','hygiene-evening':'Fait une pause aux toilettes avant de dormir','hygiene-morning':'Passe aux toilettes et se prépare après le réveil','rendez-vous':'Partage un moment avec le voisinage'})[context.stage]||fallback;}
export function lifeContextText(id,context){
  const p=LIFE_PROFILES[id];if(!p||!context||!['work','meal','errand','social','leisure','rest','hygiene'].includes(context.kind)||!(context.place==='home'||Object.hasOwn(PLACES,context.place)||Object.hasOwn(SERVICE_PLACES,context.place)))return '';
  const num=(key,fallback,max)=>Math.round(finiteLife(context[key],fallback,0,max));
  const plan=lifePlan(id,num('minute',1100,1e8));plan.label=contextActivityLife(id,p,context,plan.label);
  return getServiceDialogue(id,context,LIFE_PROFILES)+'\n'+`État du jeu local (fiction) : ${context.walking===true?'en route vers ':''}${placeNameLife(context.place,context.kind)}. Routine interrompue pour parler à Cindy : ${plan.label}. Énergie ${num('energy',60,100)}/100, faim ${num('hunger',30,100)}/100, besoin de toilettes ${num('toilet',20,100)}/100. Métier niveau ${num('level',1,10000)}. Projet personnel : ${p.goal}, ${num('project',0,1e6)} étapes accomplies. Lien avec la voyageuse : ${num('bond',0,100)}/100. Ces valeurs décrivent une simulation, pas des actions réelles. Ne prétends pas changer cet état par tes paroles.`;
}
const SPOKEN_TASKS={
 'Prépare':'Je prépare','Prend':'Je prends','Vérifie':'Je vérifie','Ajuste':'J’ajuste','Teste':'Je teste','Cherche':'Je cherche',
 'Observe':'J’observe','Compare':'Je compare','Mesure':'Je mesure','Écoute':'J’écoute','Récupère':'Je récupère',
 'Répète':'Je répète','Anime':'J’anime','Trie':'Je trie','Répare':'Je répare','Installe':'J’installe','Inspecte':'J’inspecte',
 'Recalibre':'Je recalibre','Relève':'Je relève','Recueille':'Je recueille','Remet':'Je remets','Dépose':'Je dépose',
 'Protège':'Je protège','Mange':'Je mange','Cuisine':'Je cuisine','Accorde':'J’accorde','Bricole':'Je bricole','Dessine':'Je dessine',
 'Assemble':'J’assemble','Range':'Je range','Corrige':'Je corrige','Choisit':'Je choisis','Étudie':'J’étudie','Soigne':'Je soigne',
 'Oriente':'J’oriente','Lit':'Je lis','Joue':'Je joue','Classe':'Je classe','Explore':'J’explore','Échange':'J’échange','Partage':'Je partage',
 'Sert':'Je sers','Nettoie':'Je nettoie','Essuie':'J’essuie','Retrouve':'Je retrouve','Compose':'Je compose','Ferme':'Je ferme','Ouvre':'J’ouvre',
 'Accueille':'J’accueille','Tient':'Je tiens','Tisse':'Je tisse','Forge':'Je forge','Voit':'Je vois'
};
function speakTaskLife(label){
 if(!label)return 'Je termine mon tour.';
 const [word]=label.split(' '),starter=SPOKEN_TASKS[word];
 const sentence=starter?starter+label.slice(word.length):'Je suis sur ça : '+label.charAt(0).toLocaleLowerCase('fr')+label.slice(1);
 return sentence.replace(/chez soi/g,'chez moi').replace(/son petit-déjeuner/g,'mon petit-déjeuner').replace(/son repas/g,'mon repas').replace(/[.!?]+$/,'')+'.';
}
export function publicWorkplaceLife(id){
 const n=LIFE_PROFILES[id],place=n?.work;
 if(!place||place==='home'||place==='seuil'||!Object.hasOwn(PLACES,place))return null;
 const name=PLACES[place].name;
 return {name,phrase:placeArticleLife(place)+name};
}
function placeArticleLife(place){
 return ({atelier:'aux ',archives:'aux ',gare:'au ',fabrique:'à la ',cantine:'à la ',place:'à la ',boulangerie:'à la ',bibliotheque:'à la ',galerie:'à la ',consigne:'à la ',epicerie:'à l’',ecole:'à l’'})[place]||'au ';
}
function enRouteLife(context){
 if(context.place==='home')return 'Je rentre chez moi.';
 return 'Je vais '+placeArticleLife(context.place)+placeNameLife(context.place,context.kind)+'.';
}
export function currentActivityReplyLife(id,context){
 if(!lifeContextText(id,context))return '';
 if(context.kind==='rest')return 'Je prends un moment tranquille.';
 if(context.kind==='hygiene')return 'Je prends une petite pause.';
 if(context.walking===true)return enRouteLife(context);
 const p=LIFE_PROFILES[id],plan=lifePlan(id,finiteLife(context.minute,1100,0,1e8));
 return speakTaskLife(contextActivityLife(id,p,context,plan.label));
}
export function demoLifeReply(id,context,input,role=''){
  if(!lifeContextText(id,context))return '';
  const p=LIFE_PROFILES[id],s=lifePlan(id,finiteLife(context.minute,1100,0,1e8)),goal=p.goal.toLocaleLowerCase('fr');s.label=contextActivityLife(id,p,context,s.label);
  if(/projet|ambition|évolu|evolu|rêve|reve/.test(input))return `J’aimerais ${goal}. Pour l’instant, ${speakTaskLife(p.tasks[1]).replace(/^Je /,'je ').replace(/^J’/,'j’')}`;
  if(context.kind==='hygiene'&&context.place!=='home')return 'Je prends une courte pause. On se retrouve après.';
 if(context.kind==='hygiene'&&/toilett|hygiène|hygiene|salle.d.eau|pause|où vas|ou vas|où all|ou all|routine|journée|journee|horaire|que fais|fais.quoi|fais.tu|occup/.test(input))return context.walking?'Je rentre chez moi pour une courte pause dans ma salle d’eau. On pourra discuter après.':'Je prends une courte pause dans ma salle d’eau. Reviens dans quelques minutes.';
  if(/où vas|ou vas|où all|ou all/.test(input))return enRouteLife(context);
  if(/routine|journée|journee|horaire/.test(input))return `${context.walking?enRouteLife(context):speakTaskLife(s.label)} Ensuite, ${nextPlanLife(id,context.minute)}.`;
  if(/que fais|fais.quoi|fais.tu|occup|travail|métier|metier/.test(input))return `${role?'Moi, je suis '+role+'. ':''}${context.walking?enRouteLife(context):speakTaskLife(s.label)}`;
  return '';
}
