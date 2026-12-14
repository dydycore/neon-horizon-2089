/**
 * Les heures qui restent: standalone, offline narrative campaign.
 * No imports, network, timers, secrets or persistence side effects.
 * The host saves returned state and renders the canon-only view.
 * advanceCampaign(state,event) is PURE and returns a new serializable state.
 * Events: {type:'inspect',pointId}, {type:'talk',npcId}, {type:'choose',choiceId}.
 * Unknown, locked or premature actions are rejected in lastEvent, not executed.
 * All required conversations have an inspectable, asynchronous alternative.
 * This is a fictional game, not a claim about real time travel or the player.
 */
export const CAMPAIGN_VERSION = 1;
const campaignPeople = ['nova','iris','orion','elio','sora','tao','lyra','kael','ada','miko','sol','vega','nami','leon','zara','remy','yuna','axel','lila','noor','finn','ines','rio','maya','oscar','selene','amir','tess','hugo','anouk','enzo','hana','lucas','jade','pavel','aisha','nils','romy','kian','lou','sacha','emma','diego','alba','theo','freya','malik','cora','ilan','uma'];
const campaignVenues = {
  cafe:{x:6.3,z:21},place:{x:6.3,z:-43},archives:{x:-6.3,z:-50},observatoire:{x:6.3,z:-97},atelier:{x:-6.3,z:11},jardin:{x:6.3,z:-17},galerie:{x:-6.3,z:-69},marche:{x:-6.3,z:-15},seuil:{x:0,z:-103}
};
function campaignFreeze(value){if(value&&typeof value==='object'){for(const item of Object.values(value))campaignFreeze(item);Object.freeze(value)}return value}
 // These are public copies of the corresponding public early records, not new evidence.
export const CAMPAIGN_PUBLIC_COPIES=campaignFreeze({
  arrival_map:{venue:'place',label:'Plan d’Aurora · exemplaire du refuge',x:-1.4,z:4},
  welcome_record:{venue:'place',label:'Messages d’accueil · exemplaire du refuge',x:1.4,z:4},
  sky_register:{venue:'archives',label:'Relevé du ciel · publication de l’Observatoire',x:-1.45,z:3.9},
  threshold_plate:{venue:'seuil',hall:true,label:'Plaque de l’ancien passage · reproduction publique',x:-1.45,z:4.2},
  split_record:{venue:'seuil',hall:true,label:'Mémoire matérielle · relevé signé au hall',x:2.35,z:4.2},
  origin_viewer:{venue:'seuil',hall:true,label:'Ancre d’origine · affichage de contrôle au hall',x:-2.35,z:1.75},
  return_check:{venue:'seuil',hall:true,label:'Contrôle croisé · rapport indépendant au hall',x:2.35,z:1.75},
  thermal_balance:{venue:'place',label:'Bilan des réserves thermiques · copie publique du refuge',x:0,z:2.7},
  garden_cells:{venue:'place',label:'Réserves de récupération · inventaire signé au refuge',x:-2.75,z:2.45}
 });
const campaignPointRows = [
 ['arrival_map','cafe','Plan près de l’entrée',0,'Le plan te donne un premier repère : Aurora, quartier des Passerelles. À côté du plan, les messages d’accueil conservent le témoignage sur la date mentionnée dans la lettre de ta mallette.'],
 ['welcome_record','cafe','Messages d’accueil',0,'Témoignage public d’Oscar : « J’ai vu une date qui m’a semblé impossible sur un relevé. Je ne t’ai pas vue arriver. Compare le calendrier civil aux Archives avec le relevé du ciel : deux sources, pas juste mon souvenir. » Les messages d’accueil rappellent que tu peux demander de l’aide sans donner ton nom.'],
 ['civic_clock','archives','Calendrier civil',1,'Le registre civil indique 2089. Sa provenance est donnée ; ce n’est pas seulement une année projetée sur une enseigne.'],
 ['sky_register','observatoire','Relevé du ciel',1,'Un relevé indépendant est compatible avec la date du registre civil. Il confirme l’époque observée, pas encore la manière dont vous y êtes arrivée.'],
 ['threshold_plate','seuil','Plaque de l’ancien passage',2,'Sous une plaque récente apparaît un mot : CONTINUITÉ. Une trace matérielle traverse le vieux joint de la porte. Trois traits sont gravés à côté : celui du milieu est interrompu. Aucun trajet public ne figure dans le registre.'],
 ['maintenance_scan','atelier','Relevé public de l’incident',2,'Un relevé autorisé situe une perturbation au pavillon, juste avant la première observation de votre présence. Il ne décrit ni un appel à votre nom ni une destination choisie.'],
 ['trace_ledger','archives','Dossier d’accueil minimal',3,'Le dossier contient une heure d’observation et une provenance non attestée. Il ne contient pas de consentement à une expérience. Un blanc n’est ni une confession ni la preuve qu’un souvenir a été effacé.'],
 ['phase_coupler','atelier','Table de contrôle du coupleur',4,'Le coupleur porte une ancienne signature de continuité. Il peut servir à comparer les deux côtés du passage sans y faire entrer quelqu’un. La comparaison commence par une copie de test, pas par une personne.'],
 ['thermal_balance','jardin','Bilan des réserves thermiques',4,'Le refroidissement du dispositif peut être assuré avec des réserves locales. Aucun foyer ne doit perdre l’eau ou l’énergie nécessaires à sa vie quotidienne pour votre enquête.'],
 ['stellar_phase','observatoire','Étalon de phase indépendant',4,'L’étalon sépare la date du monde présent de la référence d’origine enregistrée au seuil. Cette référence n’est pas votre biographie : elle décrit l’autre extrémité du passage.'],
 ['boot_log','archives','Journal signé du redémarrage',5,'Un ordre de maintenance visait les réseaux du quartier. Il a réactivé par erreur un prototype de continuité condamné mais encore alimenté. Aucune personne n’était nommée dans cet ordre.'],
 ['split_record','seuil','Mémoire matérielle du seuil',5,'La signature d’arrivée correspond à l’ouverture du prototype pendant le redémarrage. Dans la fiction du jeu, deux versions temporelles d’un même passage se sont brièvement rejointes. Vous l’avez traversé du côté de votre époque.'],
 ['case_review','archives','Table de recoupement',5,'Le journal de maintenance, la trace physique et l’étalon indépendant concordent. L’arrivée n’était ni une convocation ni une mission : un passage ancien s’est ouvert au mauvais moment. La première copie du journal avait masqué l’incident en le résumant comme un simple redémarrage.'],
 ['garden_cells','jardin','Réserves de récupération',6,'Des cellules de récupération peuvent alimenter une ouverture sobre. Le protocole réserve d’abord les besoins essentiels du quartier.'],
 ['quiet_bridge','atelier','Pont de faible puissance',6,'La faible puissance impose deux contrôles indépendants, mais permet une ouverture sans mobiliser la réserve collective. Le voyage n’est pas moins sûr une fois les contrôles terminés.'],
 ['grid_council','place','Décision de délestage volontaire',6,'Une proposition publique autorise une réduction temporaire des éclairages décoratifs, jamais des besoins essentiels. Vous n’avez pas à exposer votre histoire personnelle pour demander ce service.'],
 ['grid_reroute','atelier','Plan de dérivation collectif',6,'La dérivation concentre l’énergie disponible sur un créneau préparé. Une tâche de remise en état est inscrite au programme de maintenance. Le retour reste un choix, pas le paiement d’une dette.'],
 ['origin_viewer','seuil','Fenêtre sur l’ancre d’origine',7,'Le contrôle retrouve l’autre côté du passage à partir de la signature d’arrivée, et non d’une destination inventée. Il ne cherche aucun souvenir privé de Cindy.'],
 ['return_check','seuil','Contrôle croisé du retour',7,'Les deux systèmes indépendants concordent sur la destination. Le retour préparé est un passage continu dans cette fiction, pas une fabrication d’un double à partir de vos données. Le bouton peut encore rester intact.'],
 ['wild_plot','jardin','Parcelle sans rendement',2,'Une parcelle spontanée nourrit des pollinisateurs, mais sa production est imprévisible. Iris et Hana ont laissé deux propositions pour sa prochaine saison.'],
 ['blank_wall','galerie','Le morceau de mur vide',2,'Une fresque perdue n’existe plus que sous deux versions. Sol refuse de présenter une reconstruction comme un original certain.'],
 ['shared_table','cafe','Table sans dossier',1,'La table commune propose de venir sans compte ni justification. Une ardoise photonique demande simplement comment accueillir quelqu’un qui ne souhaite pas parler.'],
 ['repair_bench','atelier','Le robot aux détours',3,'Un robot-jardinier fait un détour régulier. Le relevé montre qu’il évite une petite zone de nidification absente de son plan initial.'],
 ['withdrawn_voice','archives','Une archive et son retrait',3,'La voix elle-même n’est plus disponible, conformément au souhait de son auteur. Une note autorisée raconte pourquoi le retrait doit aussi laisser une trace intelligible.'],
 ['travel_keepsake','marche','Objets de passage',5,'Trois objets non vivants peuvent accompagner un départ : un fil lumineux devenu mat, un petit bol de réemploi ou un billet sans destination. Aucun n’exige de raconter votre passé.']
];
// Place these markers in clear service aisles rather than inside furniture.
const campaignAnchors={garden_cells:{x:1.55,y:1,z:3.8},grid_reroute:{x:-1.4,y:1,z:3.2}};
export const LOCATIONS = campaignFreeze(campaignPointRows.map(([id,venue,label,unlock,text],index)=>({id,pointId:id,venue,label,unlock,text,position:{...campaignVenues[venue]},interiorAnchor:campaignAnchors[id]||{x:(index%3-1)*1.8,y:1,z:-2-(index%2)*1.2},interaction:'inspect'})));
const campaignPoints = new Map(LOCATIONS.map(point=>[point.id,point]));

export const MISSIONS = campaignFreeze([
 {id:'first_bearings',chapter:1,title:'Sans carte',summary:'Le papier dans ta mallette t’envoie au Café des Aurores. Lis le plan et retrouve le témoignage sur la date : tu sauras quoi vérifier ensuite.',question:'Où suis-je, et comment demander de l’aide ici ?',venue:'cafe',completion:'Aurora a un nom et des manières d’accueillir. Personne n’a besoin de connaître votre origine pour vous laisser une place.'},
 {id:'two_dates',chapter:1,title:'Deux façons de compter le temps',summary:'Une enseigne peut se tromper. Comparez une date civile avec un relevé indépendant.',question:'Le futur affiché est-il aussi le futur mesuré ?',venue:'archives',completion:'Deux sources indépendantes situent ce monde en 2089. La date est établie dans le jeu ; votre arrivée reste inexpliquée.'},
 {id:'silent_threshold',chapter:2,title:'Le seuil muet',summary:'Une ancienne porte ne figure plus sur les trajets publics. Étudiez ses traces sans franchir une zone non autorisée.',question:'Le lieu de votre arrivée appartenait-il à un trajet oublié ?',venue:'seuil',completion:'Le pavillon a connu une perturbation avant votre arrivée. Une relation temporelle existe, mais il faut encore comprendre sa cause.'},
 {id:'right_to_trace',chapter:2,title:'À qui appartient une trace ?',summary:'Une enquête peut aider sans confisquer votre histoire. Choisissez comment conserver et faire vérifier les éléments de votre arrivée.',question:'Comment chercher sans céder toute votre vie au dossier ?',venue:'archives',completion:'Vous avez choisi les conditions de votre enquête. Aucun choix ne crée un consentement rétroactif à votre arrivée.'},
 {id:'three_supports',chapter:3,title:'Trois appuis, pas une promesse',summary:'Croisez une mesure technique, un bilan de ressources et une référence indépendante. Aucun essai sur une personne n’est nécessaire.',question:'Peut-on comprendre le passage sans vous demander d’y croire ?',venue:'atelier',completion:'Les trois contrôles convergent : le seuil possède une référence d’origine exploitable. Un retour devient une possibilité à préparer, pas encore un bouton à presser.'},
 {id:'restart_night',chapter:3,title:'La nuit du redémarrage',summary:'Confrontez la version résumée du journal à sa signature complète et aux traces du passage.',question:'Qui a ouvert le seuil, et pourquoi vous ?',venue:'archives',completion:'Dans cette fiction, une maintenance a rouvert un prototype condamné. Le passage reliait brièvement deux états temporels du même lieu. Vous l’avez traversé depuis votre époque. Vous n’aviez été ni choisie ni convoquée.'},
 {id:'return_route',chapter:4,title:'Le prix d’un passage',summary:'Deux préparations rendent le retour possible. Examinez leurs effets sur le quartier, puis choisissez sans confondre aide et dette.',question:'De quelle manière voulez-vous préparer votre retour ?',venue:'place',completion:'La route de retour est prête selon les conditions choisies. Elle ne demande ni copie de vos souvenirs ni renoncement à votre droit de rester.'},
 {id:'last_verification',chapter:4,title:'Aucune ombre derrière vous',summary:'Vérifiez l’ancre d’origine et le contrôle indépendant. Votre décision vient après la preuve, pas avant.',question:'Le passage mène-t-il bien à votre époque ?',venue:'seuil',completion:'L’ancre d’origine a été recoupée. Dans le récit, le passage préparé vous ramène continûment à votre époque. La décision vous appartient encore.'},
 {id:'your_time',chapter:5,title:'Votre époque, votre décision',summary:'Vous savez pourquoi vous êtes arrivée et comment le retour fonctionne dans le récit. Vous pouvez partir, rester ou prendre davantage de temps.',question:'Que faites-vous de la porte qui vous est rendue ?',venue:'seuil',completion:'Vous avez choisi la suite de votre histoire.'}
]);
const campaignMissionIds=new Set(MISSIONS.map(m=>m.id));
export const SIDE_MISSIONS = campaignFreeze([
 {id:'garden_without_score',title:'Ce qui pousse sans permission',pointId:'wild_plot',unlock:2,choices:['keep_wild','make_mosaic'],category:'culture'},
 {id:'the_absent_fresco',title:'Une absence visible',pointId:'blank_wall',unlock:2,choices:['leave_blank','show_versions'],category:'memory'},
 {id:'room_at_the_table',title:'Une place sans question',pointId:'shared_table',unlock:1,choices:['quiet_seat','shared_story'],category:'social'},
 {id:'useful_disobedience',title:'Le détour utile',pointId:'repair_bench',unlock:3,choices:['document_detour','keep_manual_margin'],category:'technology'},
 {id:'right_to_disappear',title:'Le droit de ne plus résonner',pointId:'withdrawn_voice',unlock:3,choices:['retain_authorized_note','mark_absence'],category:'memory'},
 {id:'something_to_carry',title:'Quelque chose à emporter',pointId:'travel_keepsake',unlock:5,choices:['carry_thread','carry_cup','carry_ticket'],category:'relationship'}
]);
const campaignChoiceRows=[
 ['trace_local','main_trace','Garder un carnet local','Les éléments de l’enquête restent dans votre carnet de jeu ; une vérification indépendante sera faite sans copier votre récit personnel.','Vous avez choisi une enquête minimale. Sora dispose des observations, pas d’une biographie de Cindy.'],
 ['trace_shared','main_trace','Autoriser l’audit des traces techniques','Seules les mesures fictives du passage sont partagées dans le récit. Aucune confidence ou donnée réelle n’est envoyée par ce module.','Vous avez choisi de rendre les mesures techniques comparables. Lucas conserve la séparation entre les faits publics et votre histoire personnelle.'],
 ['route_gentle','main_route','Préparer une route sobre','Utiliser les réserves de récupération et un pont de faible puissance. Deux contrôles distincts sont nécessaires.','Le retour sera préparé avec les réserves locales et un protocole sobre. Le quartier conserve son fonctionnement habituel.'],
 ['route_collective','main_route','Préparer une route collective','Utiliser un créneau préparé après un accord public sur les seuls usages décoratifs de l’énergie.','Le quartier a choisi un créneau et prévu la remise en état. Cette aide ne vous impose ni départ ni dette personnelle.'],
 ['validate_return','main_validation','Valider les deux contrôles','Confirmer les résultats concordants. Cela prépare le départ sans encore vous faire partir.','Vous avez validé les contrôles. Le choix final reste entièrement ouvert.'],
 ['return_home','ending','Retourner à mon époque','Clore ce chapitre par un retour effectif dans la fiction. Vous ne perdez pas le carnet conservé sur cet appareil.','Le passage reste ouvert juste assez longtemps. Vous franchissez le seuil et retrouvez votre époque. Ce qui s’est produit n’était pas une mission : maintenant, ce que vous en ferez vous appartient.'],
 ['stay_in_aurora','ending','Rester à Aurora','Choisir de rester dans cette ville. Le seuil est mis au repos ; aucun futur aller-retour automatique n’est promis.','Vous vous détournez de la porte. Rester ne vous transforme pas en propriété de la ville. Aurora devient un lieu que vous choisissez d’habiter, plutôt qu’un endroit où vous êtes seulement arrivée.'],
 ['wait_before_choice','pause','Prendre encore du temps','Laisser le passage au repos et poursuivre les rencontres. Vous pourrez revenir à ce choix sans refaire les contrôles.','Vous demandez du temps. Le passage reste au repos. La ville continue à être un endroit à découvrir, pas un examen à terminer.'],
 ['keep_wild','garden_without_score','Garder la parcelle spontanée','Accepter sa production incertaine pour préserver cet espace vivant.','Iris et Hana conservent une zone sans objectif de rendement. La marge devient une décision, pas un oubli.'],
 ['make_mosaic','garden_without_score','Dessiner une mosaïque d’usages','Alterner petites cultures et espaces spontanés plutôt que choisir une seule logique.','Iris et Hana retiennent une mosaïque révisable. Les usages se partagent l’espace sans prétendre l’avoir optimisé une fois pour toutes.'],
 ['leave_blank','the_absent_fresco','Laisser une partie du mur vide','Rendre visible ce que les archives ne permettent plus de reconstituer.','Sol garde une absence au milieu de la fresque. Les visiteurs pourront demander ce qui manque au lieu de croire à un faux original.'],
 ['show_versions','the_absent_fresco','Montrer les deux versions','Présenter deux reconstructions comme des hypothèses, avec leur provenance.','Sol expose les versions côte à côte. Leur désaccord devient une partie visible de l’œuvre.'],
 ['quiet_seat','room_at_the_table','Prévoir une place silencieuse','Laisser quelqu’un participer sans se présenter ni raconter son histoire.','Tao et Oscar gardent une place où le silence n’est pas une absence de participation.'],
 ['shared_story','room_at_the_table','Proposer un récit facultatif','Inviter à parler, en conservant explicitement le droit de passer son tour.','La table accueille les histoires sans les exiger. L’invitation reste différente d’un formulaire.'],
 ['document_detour','useful_disobedience','Documenter le détour','Conserver l’évitement de la zone vivante en l’expliquant aux responsables de maintenance.','Kaël conserve le détour et rend sa raison lisible. Le robot n’est pas décrété conscient ; son comportement a simplement été compris avant d’être corrigé.'],
 ['keep_manual_margin','useful_disobedience','Garder une marge manuelle','Préserver le détour et permettre une reprise humaine transparente si les conditions changent.','Kaël garde le détour avec un contrôle manuel explicite. La prudence reste révisable et personne ne fait passer une règle pour une vérité éternelle.'],
 ['retain_authorized_note','right_to_disappear','Garder la note autorisée','Préserver l’explication du retrait sans restaurer la voix supprimée.','Lucas conserve ce qui a été autorisé, pas ce qui serait techniquement possible de reconstituer.'],
 ['mark_absence','right_to_disappear','Marquer simplement l’absence','Laisser un repère indiquant que la parole a été retirée, sans nouvelle interprétation.','L’archive reconnaît une limite. L’absence ne sera ni comblée artificiellement ni interprétée comme un aveu.'],
 ['carry_thread','something_to_carry','Choisir un fil devenu mat','Un petit fragment de fibre lumineuse, inerte et sans données personnelles.','Vous gardez un fil lumineux devenu mat. Il ne prouve rien au monde entier ; il vous rappelle un monde que vous avez rencontré.'],
 ['carry_cup','something_to_carry','Choisir un bol de réemploi','Un objet simple, non vivant, fabriqué pour être tenu plutôt que pour démontrer le futur.','Vous gardez un petit bol. Un détail d’usage accompagne votre histoire mieux qu’un objet spectaculaire.'],
 ['carry_ticket','something_to_carry','Choisir un billet sans destination','Un ancien billet qui ne prescrit aucune route.','Vous gardez un billet sans destination. Son absence de réponse vous appartient désormais.' ]
];
const campaignChoices=new Map(campaignChoiceRows.map(([id,group,label,description,consequence])=>[id,{id,choiceId:id,group,label,description,consequence}]));
const campaignLogBook={
  place:{title:'Un nom pour commencer',text:'Le lieu porte le nom d’Aurora. Les premiers usages sociaux se découvrent par l’accueil et la conversation.',source:'Plan et habitants'},
  year:{title:'Une date indépendante de l’enseigne',text:'Le calendrier civil et le relevé du ciel concordent : 2089 dans le monde du jeu.',source:'Archives et observatoire'},
  threshold:{title:'Le passage oublié',text:'Une trace physique et un relevé public situent une perturbation au vieux seuil avant votre arrivée.',source:'Pavillon et atelier'},
  provenance:{title:'Votre origine n’est pas un dossier à remplir de force',text:'Le dossier constate une provenance non attestée. Il ne prouve aucun consentement antérieur.',source:'Dossier minimal'},
  anchors:{title:'Une référence d’origine mesurable',text:'Trois contrôles indépendants permettent de préparer une comparaison des deux côtés sans utiliser vos souvenirs.',source:'Atelier, jardin, observatoire'},
  cause:{title:'Pourquoi vous êtes arrivée',text:'Dans cette fiction, une maintenance a réactivé par erreur un prototype de continuité. Deux états temporels d’un même passage se sont rejoints. Vous l’avez traversé du côté de votre époque. L’incident n’était ni une convocation ni une mission.',source:'Journal signé, trace physique et recoupement'},
  route:{title:'Une route préparée',text:'Les ressources et contrôles correspondant à votre choix rendent le retour possible dans le récit, sans imposer ce choix.',source:'Protocole choisi'},
  destination:{title:'Le droit de choisir après avoir vérifié',text:'L’ancre d’arrivée et le contrôle indépendant identifient le passage vers votre époque. Aucun souvenir privé n’est nécessaire.',source:'Double contrôle du seuil'}
};
const campaignMainFacts=['place','year','threshold','provenance','anchors','cause','route','destination'];
function campaignEmpty(){return {version:CAMPAIGN_VERSION,stage:0,inspected:[],talked:[],stageTalks:{},choices:{},completedMissions:[],sideCompleted:[],journalIds:[],ending:null,decisionDeferred:false,lastEvent:{accepted:false,changed:false,notice:''}}}
function campaignUnique(values,allowed,max=100){return [...new Set(Array.isArray(values)?values.filter(v=>typeof v==='string'&&allowed(v)):[])].slice(0,max)}
function campaignTalked(state,id,stage=state.stage){return (state.stageTalks[String(stage)]||[]).includes(id)}
function campaignHas(state,id){return state.inspected.includes(id)}
function campaignChosen(state,group){return state.choices[group]||null}
function campaignObjective(id,label,done,venue,pointId=null,npcIds=[]){return {id,label,done:!!done,venue,pointId,npcIds}}
function campaignObjectives(state,stage=state.stage){
  const h=id=>campaignHas(state,id),t=id=>campaignTalked(state,id,stage),c=group=>campaignChosen(state,group);
  switch(stage){
    case 0:return [campaignObjective('map','Lire le plan près de l’entrée',h('arrival_map'),'cafe','arrival_map'),campaignObjective('welcome','Parler à deux personnes, ou écouter les messages d’accueil',new Set(state.stageTalks['0']||[]).size>=2||h('welcome_record'),'cafe','welcome_record')];
    case 1:return [campaignObjective('civil','Vérifier le calendrier civil',h('civic_clock'),'archives','civic_clock'),campaignObjective('sky','Comparer avec un relevé du ciel',h('sky_register'),'observatoire','sky_register')];
    case 2:return [campaignObjective('threshold','Examiner la plaque de l’ancien seuil',h('threshold_plate'),'seuil','threshold_plate'),campaignObjective('scan','Comparer le relevé de l’atelier, ou échanger avec Lou et Kaël',h('maintenance_scan')||(t('lou')&&t('kael')),'atelier','maintenance_scan',['lou','kael'])];
    case 3:return [campaignObjective('ledger','Lire les limites du dossier d’accueil',h('trace_ledger'),'archives','trace_ledger'),campaignObjective('policy','Choisir comment vérifier vos traces',!!c('main_trace'),'archives')];
    case 4:return [campaignObjective('coupler','Contrôler le coupleur de phase',h('phase_coupler'),'atelier','phase_coupler'),campaignObjective('water','Vérifier les réserves de refroidissement',h('thermal_balance'),'jardin','thermal_balance'),campaignObjective('phase','Recouper l’étalon de phase',h('stellar_phase'),'observatoire','stellar_phase')];
    case 5:return [campaignObjective('boot','Lire le journal signé du redémarrage',h('boot_log'),'archives','boot_log'),campaignObjective('split','Comparer la mémoire matérielle du seuil',h('split_record'),'seuil','split_record'),campaignObjective('review','Recouper avec Sora, ou utiliser la table de vérification',t('sora')||h('case_review'),'archives','case_review',['sora'])];
    case 6:{const route=c('main_route');return [campaignObjective('route','Choisir une préparation de retour',!!route,'place'),...(route==='route_gentle'?[campaignObjective('cells','Contrôler les réserves de récupération',h('garden_cells'),'jardin','garden_cells'),campaignObjective('bridge','Valider le pont de faible puissance',h('quiet_bridge'),'atelier','quiet_bridge')]:route==='route_collective'?[campaignObjective('council','Lire l’accord sur les usages non essentiels',h('grid_council'),'place','grid_council'),campaignObjective('reroute','Vérifier la dérivation et sa remise en état',h('grid_reroute'),'atelier','grid_reroute')]:[])];}
    case 7:return [campaignObjective('origin','Examiner l’ancre d’origine',h('origin_viewer'),'seuil','origin_viewer'),campaignObjective('check','Lire le contrôle indépendant du retour',h('return_check'),'seuil','return_check'),campaignObjective('validate','Valider les résultats sans encore partir',c('main_validation')==='validate_return','seuil')];
    case 8:return [campaignObjective('decision','Choisir de rentrer, rester ou prendre encore du temps',!!state.ending,'seuil')];
    default:return [];
  }
}
function campaignAddLog(state,id){if(!state.journalIds.includes(id))state.journalIds.push(id)}
function campaignUpdate(state){
  while(state.stage<8&&campaignObjectives(state).every(o=>o.done)){
    const mission=MISSIONS[state.stage];if(!state.completedMissions.includes(mission.id))state.completedMissions.push(mission.id);
    campaignAddLog(state,'mission:'+mission.id);const fact=campaignMainFacts[state.stage];if(fact)campaignAddLog(state,'fact:'+fact);state.stage++;
  }
  if(state.ending&&state.stage===8){state.completedMissions=[...new Set([...state.completedMissions,MISSIONS[8].id])];state.stage=9;campaignAddLog(state,'ending:'+state.ending)}
  for(const side of SIDE_MISSIONS)if(state.choices[side.id]&&!state.sideCompleted.includes(side.id))state.sideCompleted.push(side.id);
  return state;
}
export function createCampaignState(saved=null){
  const state=campaignEmpty();if(!saved||saved.version!==CAMPAIGN_VERSION)return state;
  state.inspected=campaignUnique(saved.inspected,id=>campaignPoints.has(id),LOCATIONS.length);
  state.talked=campaignUnique(saved.talked,id=>campaignPeople.includes(id),50);
  for(let stage=0;stage<=8;stage++)state.stageTalks[String(stage)]=campaignUnique(saved.stageTalks?.[String(stage)],id=>campaignPeople.includes(id),50);
  const choiceSource=saved.choices&&typeof saved.choices==='object'?saved.choices:{};
  for(const [group,id]of Object.entries(choiceSource)){const choice=campaignChoices.get(id);if(choice&&choice.group===group&&group!=='pause')state.choices[group]=id}
  state.ending=['return_home','stay_in_aurora'].includes(state.choices.ending)?state.choices.ending:null;
  state.decisionDeferred=saved.decisionDeferred===true&&!state.ending;
  for(const id of state.inspected)campaignAddLog(state,'point:'+id);
  // Reconstruct canon journal and progress. Never trust saved narrative text,
  // player-provided titles, unknown IDs or a saved stage/completion claim.
  campaignUpdate(state);
  if(state.stage<8){delete state.choices.ending;state.ending=null;state.decisionDeferred=false}
  if(!campaignHas(state,'trace_ledger')||state.stage<3)delete state.choices.main_trace;
  if(state.stage<6)delete state.choices.main_route;
  if(state.stage<7||!campaignHas(state,'origin_viewer')||!campaignHas(state,'return_check'))delete state.choices.main_validation;
  for(const side of SIDE_MISSIONS)if(state.stage<side.unlock||!campaignHas(state,side.pointId))delete state.choices[side.id];
  state.sideCompleted=SIDE_MISSIONS.filter(side=>state.choices[side.id]).map(side=>side.id);
  for(const [group,id]of Object.entries(state.choices))campaignAddLog(state,'choice:'+id);
  if(state.decisionDeferred)campaignAddLog(state,'choice:wait_before_choice');
  return state;
}
function campaignAvailableChoices(state){
  if(state.ending==='return_home')return [];
  const ids=[];
  if(!state.ending){
    if(state.stage===3&&campaignHas(state,'trace_ledger')&&!campaignChosen(state,'main_trace'))ids.push('trace_local','trace_shared');
    if(state.stage===6&&!campaignChosen(state,'main_route'))ids.push('route_gentle','route_collective');
    if(state.stage===7&&campaignHas(state,'origin_viewer')&&campaignHas(state,'return_check')&&!campaignChosen(state,'main_validation'))ids.push('validate_return');
    if(state.stage===8)ids.push('return_home','stay_in_aurora','wait_before_choice');
  }
  for(const side of SIDE_MISSIONS)if(state.stage>=side.unlock&&campaignHas(state,side.pointId)&&!state.choices[side.id])ids.push(...side.choices);
  return ids.map(id=>({...campaignChoices.get(id),type:'choose',requiresConfirmation:id==='return_home'||id==='stay_in_aurora',fictional:true}));
}
function campaignPointAvailable(state,point){
  if(!point||point.unlock>Math.min(state.stage,8))return false;
  if(state.ending)return state.ending==='stay_in_aurora'&&SIDE_MISSIONS.some(side=>side.pointId===point.id);
  if(point.id==='case_review'&&!(campaignHas(state,'boot_log')&&campaignHas(state,'split_record')))return false;
  if(['garden_cells','quiet_bridge'].includes(point.id))return state.choices.main_route==='route_gentle';
  if(['grid_council','grid_reroute'].includes(point.id))return state.choices.main_route==='route_collective';
  return true;
}
export function advanceCampaign(current,event={}){
  const state=createCampaignState(current);const previousStage=state.stage;
  const reject=notice=>{state.lastEvent={accepted:false,changed:false,notice};return state};
  if(!event||typeof event!=='object')return reject('Cette action n’est pas reconnue.');
  if(state.ending&&(state.ending==='return_home'||!['inspect','choose'].includes(event.type)))return reject('Ce chapitre est terminé. Le carnet reste consultable.');
  let notice='',changed=false;
  if(event.type==='talk'){
    const id=event.npcId;if(typeof id!=='string'||!campaignPeople.includes(id))return reject('Cette personne n’appartient pas au quartier.');
    if(!state.talked.includes(id)){state.talked.push(id);changed=true}
    const key=String(state.stage);state.stageTalks[key]??=[];
    if(!state.stageTalks[key].includes(id)){state.stageTalks[key].push(id);changed=true}
    notice='Une rencontre de plus, sans obligation de tout révéler.';
  }else if(event.type==='inspect'){
    const point=campaignPoints.get(event.pointId);if(!point)return reject('Ce point d’enquête n’existe pas.');
    if(!campaignPointAvailable(state,point))return reject('Ce relevé n’est pas encore accessible dans votre enquête.');
    if(!state.inspected.includes(point.id)){state.inspected.push(point.id);changed=true;campaignAddLog(state,'point:'+point.id)}
    notice=point.text;
  }else if(event.type==='choose'){
    const choice=campaignAvailableChoices(state).find(item=>item.id===event.choiceId);
    if(!choice)return reject('Ce choix n’est pas disponible à cette étape.');
    if(choice.group==='pause'){state.decisionDeferred=true;notice=choice.consequence;changed=true;campaignAddLog(state,'choice:'+choice.id)}
    else {state.choices[choice.group]=choice.id;changed=true;notice=choice.consequence;campaignAddLog(state,'choice:'+choice.id);if(choice.group==='ending'){state.ending=choice.id;state.decisionDeferred=false}}
  }else return reject('Cette action n’est pas reconnue.');
  campaignUpdate(state);
  state.lastEvent={accepted:true,changed,notice,missionCompleted:state.stage>previousStage?MISSIONS[previousStage]?.id:null,newStage:state.stage};
  return state;
}
function campaignJournal(state){
  return state.journalIds.map((id,index)=>{
    const [kind,key]=id.split(':');
    if(kind==='point'){const p=campaignPoints.get(key);return p?{id,title:p.label,text:p.text,source:p.venue,kind:'observation',order:index}:null}
    if(kind==='fact'){const p=campaignLogBook[key];return p?{id,...p,kind:'finding',order:index}:null}
    if(kind==='choice'){const p=campaignChoices.get(key);return p?{id,title:p.label,text:p.consequence,source:'Votre choix dans le jeu',kind:'choice',order:index}:null}
    if(kind==='mission'){const p=MISSIONS.find(m=>m.id===key);return p?{id,title:p.title,text:p.completion,source:'Enquête',kind:'milestone',order:index}:null}
    if(kind==='ending'){const p=campaignChoices.get(key);return p?{id,title:key==='return_home'?'Retour à votre époque':'Aurora, par choix',text:p.consequence,source:'Dénouement de fiction',kind:'ending',order:index}:null}
    return null;
  }).filter(Boolean);
}
function campaignResult(state){
  if(!state.ending)return null;
  const returnHome=state.ending==='return_home';
  const keepsake=state.choices.something_to_carry;
  const item={carry_thread:'un fil devenu mat',carry_cup:'un petit bol de réemploi',carry_ticket:'un billet sans destination'}[keepsake];
  const policy=state.choices.main_trace==='trace_local'?'Votre carnet n’a pas été transformé en biographie publique.':'Les traces techniques pourront être examinées sans exposer vos confidences.';
  const route=state.choices.main_route==='route_gentle'?'Le pont a puisé dans les réserves préparées.':'Le créneau collectif se ferme et la remise en état peut commencer.';
  return {id:state.ending,title:returnHome?'Les heures retrouvées':'Les heures choisies',body:campaignChoices.get(state.ending).consequence,epilogue:[policy,route,...(item?[`Vous gardez ${item}.`]:[]),state.sideCompleted.length?`Vous laissez aussi ${state.sideCompleted.length} décision${state.sideCompleted.length>1?'s':''} partagée${state.sideCompleted.length>1?'s':''} dans le quartier.`:'Certaines vies restent encore à découvrir.'],returnedToOrigin:returnHome,stayed:!returnHome,fictional:true,freeplayLabel:returnHome?'Revisiter Aurora après le dénouement':'Continuer à vivre à Aurora',originDate:'Votre époque d’origine, sans inventer de biographie réelle',sequelHook:returnHome?'Le carnet conserve une question qui ne change pas votre retour : que ferez-vous de cette rencontre ?':'Le seuil est au repos. Votre place parmi les habitants se construit désormais par vos rencontres.'};
}
export function getCampaignView(input){
  const state=createCampaignState(input),mission=state.stage<9?MISSIONS[state.stage]:null,objectives=campaignObjectives(state),next=objectives.find(o=>!o.done)||null;
  const actions=campaignAvailableChoices(state);
  const destination=next?{venue:next.venue,pointId:next.pointId,label:next.label,position:{...campaignVenues[next.venue]},npcIds:[...next.npcIds]}:null;
  const facts=state.journalIds.filter(id=>id.startsWith('fact:')).map(id=>id.slice(5));
  return {version:CAMPAIGN_VERSION,title:'Les heures qui restent',mission:mission?{...mission,index:state.stage+1,total:MISSIONS.length}:null,objective:next?.label||'Consulter le dénouement',objectives,destination,venue:destination?.venue||'seuil',actions,availableActions:actions,inspectables:LOCATIONS.filter(p=>campaignPointAvailable(state,p)).map(p=>({id:p.id,pointId:p.id,label:p.label,venue:p.venue,position:{...p.position},interiorAnchor:{...p.interiorAnchor},inspected:state.inspected.includes(p.id)})),journal:campaignJournal(state),completed:!!state.ending,result:campaignResult(state),notice:input?.lastEvent?.notice||'',decisionDeferred:state.decisionDeferred,progress:{completed:state.completedMissions.length,total:MISSIONS.length,sideCompleted:state.sideCompleted.length,sideTotal:SIDE_MISSIONS.length},sideMissions:SIDE_MISSIONS.filter(m=>m.unlock<=Math.min(state.stage,8)).map(m=>({...m,inspected:state.inspected.includes(m.pointId),completed:state.sideCompleted.includes(m.id),selectedChoice:state.choices[m.id]||null})),known:{place:facts.includes('place')?'Aurora':null,year:facts.includes('year')?2089:null,causeKnown:facts.includes('cause'),returnPrepared:facts.includes('destination')},loreClues:[...(facts.includes('place')?['place_aurora']:[]),...(facts.includes('year')?['year_2089']:[]),...(facts.includes('threshold')?['threshold_trace']:[]),...(facts.includes('provenance')?['protected_gap']:[]),...(facts.includes('cause')?['two_clocks','welcome_not_order']:[])],consequences:{tracePolicy:state.choices.main_trace||null,returnRoute:state.choices.main_route||null,keepsake:state.choices.something_to_carry||null,narrativeOnly:true}};
}
const campaignDialogues={
  0:{ilan:'Je peux t’aider à te repérer, pas t’expliquer une arrivée que je n’ai pas vue. Le plan et les messages près de l’entrée du café restent disponibles même lorsque personne ne peut parler.',vega:'Tu peux demander de l’aide sans connaître nos mots. Le plan près du café donne un premier nom au lieu ; après, prends les questions une par une.',oscar:'C’est moi qui ai laissé le témoignage sur la date. Je ne t’ai pas vue arriver, mais je peux te dire quoi vérifier : regarde le plan près de l’entrée, puis compare le calendrier civil aux Archives avec le relevé du ciel.'},
  1:{ada:'Mon registre donne une date, mais tu as raison de vouloir la vérifier. Compare-la avec le relevé du ciel, à l’observatoire.',lyra:'Le relevé du ciel permet un contrôle indépendant du calendrier. Il date notre monde ; il ne prouve pas encore comment tu es venue.'},
  2:{lou:'Le vieux seuil ne correspond à aucun trajet public actuel. Sa plaque peut être examinée depuis l’accès autorisé. Une trace traverse le joint de la porte.',kael:'Le relevé public de l’atelier montre une perturbation au pavillon. Il est consultable même si je suis occupé. Ne laisse personne transformer ce rapprochement en certitude trop vite.'},
  3:{lucas:'Le dossier minimal ne connaît pas ton origine. Tu peux garder un carnet local, ou faire auditer les seules mesures techniques. Ni l’un ni l’autre ne donne le droit d’inventer ton histoire.',ines:'Un accord présent sur une enquête ne devient pas un consentement passé à ce qui t’est arrivé. Choisis les limites avant qu’on te demande de choisir une explication.'},
  4:{kael:'Le coupleur doit être testé sans personne dans le passage. La table de contrôle décrit le résultat et ce qu’il ne permet pas encore de conclure.',nami:'Il faut de quoi refroidir le dispositif sans priver un foyer de ses besoins essentiels. Le bilan des réserves est affiché au jardin.',lyra:'Nous devons distinguer notre date de la référence qui est restée au seuil. L’étalon de phase permet de les comparer sans aller chercher quoi que ce soit dans tes souvenirs.'},
  5:{sora:'Les sources concordent maintenant : la maintenance a réactivé un prototype condamné. Le journal complet ne contient aucune convocation à ton nom. Dans cette histoire, tu as traversé au moment où les deux côtés se rejoignaient. Ce n’était pas une mission.',enzo:'La première copie avait résumé trop de choses sous un seul mot : redémarrage. Une présentation claire peut cacher un événement lorsqu’elle efface ses détails.'},
  6:{ines:'La route sobre utilise des réserves préparées. La route collective utilise un créneau décidé sur les seuls usages non essentiels. Nous pouvons t’aider sans transformer cette aide en dette.',nami:'Aucune des deux routes ne doit prendre l’eau ou l’énergie indispensable à quelqu’un. Les différences portent sur l’organisation et les contrôles, pas sur la valeur de ta vie.',vega:'Préparer le retour ne t’oblige pas à partir. Cette distinction doit rester claire jusqu’au dernier geste.'},
  7:{sora:'La fenêtre de contrôle et la vérification indépendante doivent dire la même chose. Un beau récit ne remplace pas ce dernier recoupement.',uma:'Dans le protocole fictif que tu as vérifié, il s’agit de passer, pas de fabriquer une copie à partir de ton dossier. Tu peux encore demander une pause avant la décision.'},
  8:{vega:'Tu peux rentrer, rester ou prendre encore du temps. Nous ne changerons pas l’accueil que nous t’avons fait pour punir l’un de ces choix.',ilan:'Tu n’as plus besoin de repartir pour fuir une question sans réponse. Et tu n’as pas besoin de rester pour nous prouver quoi que ce soit.',uma:'Savoir pourquoi tu es arrivée ne décide pas à ta place de ce que tu veux faire maintenant.'}
};
export function getCampaignDialogue(npcId,input){
  if(!campaignPeople.includes(npcId))return null;
  const state=createCampaignState(input);if(state.ending)return {reply:state.ending==='return_home'?'Ce chapitre se termine par ton retour. Le carnet garde les rencontres sans prétendre que cette conversation se déroule encore avant le départ.':'Tu as choisi de rester. Nous pouvons continuer à nous découvrir sans que tout revienne à ton arrivée.',missionId:null,topic:'epilogue',actions:[],fictional:true};
  let reply=campaignDialogues[state.stage]?.[npcId]||null;
  // The decisive explanation cannot precede the physical and signed evidence.
  if(state.stage===5&&npcId==='sora'&&!(campaignHas(state,'boot_log')&&campaignHas(state,'split_record')))reply='Je veux comparer le journal signé et la mémoire matérielle du seuil avant de conclure. La table de recoupement reste consultable si je ne suis pas disponible.';
  if(!reply)return null;
  return {reply,missionId:MISSIONS[state.stage].id,topic:'campaign',actions:campaignAvailableChoices(state).filter(c=>c.group.startsWith('main')||c.group==='ending'||c.group==='pause'),fictional:true};
}
export function getCampaignContext(input,npcId){
  const state=createCampaignState(input),view=getCampaignView(state),line=getCampaignDialogue(npcId,state);
  const context={mission:view.mission?{id:view.mission.id,title:view.mission.title,question:view.mission.question}:null,known:view.known,observations:view.journal.filter(e=>['observation','finding','choice'].includes(e.kind)).map(e=>({title:e.title,text:e.text,source:e.source})),npcAuthorizedLine:line?.reply||null,ending:view.result?{title:view.result.title,body:view.result.body}:null};
  return 'CONTEXTE DE CAMPAGNE FICTIVE. Ne pas exposer la solution avant qu’elle figure dans les observations ci-dessous. La plupart des habitants ignorent pourquoi Cindy est arrivée. Ne pas inventer de passé réel, de mission imposée, de consentement antérieur, de nouvelle preuve ou de possibilité réelle de voyage temporel. Les missions progressent uniquement par la logique déterministe du jeu ; une réponse IA ne valide ni objectif ni choix. Ne pas promettre un retour tant que returnPrepared est faux. Les choix sont facultatifs et doivent rester ceux du joueur. Les éléments de campagne ne doivent pas envahir les conversations ordinaires.\n'+JSON.stringify(context);
}
