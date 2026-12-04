// Métier, liens de voisinage et loisirs restent trois raisons distinctes d’agir.
// Les libellés décrivent des intentions; la simulation confirme les actes.
const v=(place,label)=>Object.freeze({kind:'visit',place,label});
const p=(place,label)=>Object.freeze({kind:'practice',place,label});
const s=(module,label)=>Object.freeze({kind:'study',place:'ecole',module,label});
const c=(place,partner,label)=>Object.freeze({kind:'contact',place,partner,label});
const g=(title,...steps)=>Object.freeze({title,steps:Object.freeze(steps)});
const a=(medium,...short)=>Object.freeze({short:Object.freeze(short),medium});
export const RESIDENT_GOAL_ADDITIONS=Object.freeze({
 nova:a(
  g('Préparer une promenade des façades jamais bâties',v('bibliotheque','Repérer les récits publics qui parlent de maisons abandonnées avant construction'),c('archives','ada','Comparer avec Ada un lieu imaginable et un lieu attesté'),p('atelier','Tracer deux arrêts et indiquer clairement lequel relève de la fiction')),
  g('Montrer une idée encore fragile à Jade',p('atelier','Choisir un seul détail du croquis dont elle veut parler'),c('atelier','jade','Demander à Jade ce qu’elle comprend du détail et écouter sa réponse')),
  g('Dessiner une façade juste pour le plaisir',v('galerie','Repérer une composition qui lui plaît sans l’étudier pour le travail'),p('atelier','Essayer un croquis libre sans le transformer en projet')),
  g('Prendre une vraie pause avec Sol',v('galerie','Choisir un endroit où la visite ne dérange pas le travail'),c('galerie','sol','Parler d’une œuvre qui les intrigue sans solliciter un avis sur son chantier'))),
 iris:a(
  g('Donner une place au jardin qui pousse sans consigne',c('jardin','hana','Comparer avec Hana les coins où le passage humain est rare'),p('jardin','Définir ce qu’elle laisserait intact pendant une semaine')),
  g('Apprendre une recette simple sans transformer le jardin en cuisine',v('cantine','Regarder comment s’organise le repas partagé'),c('cafe','tao','Demander à Tao une manière de cuisiner les fanes et lui proposer sa propre idée')),
  g('Retrouver Finn sans parler rendement',v('jardin','Choisir un passage où elle peut s’arrêter un instant'),c('jardin','finn','Échanger avec Finn sur les plantes qu’ils aiment sans chercher à en acheter')),
  g('Faire une pause près du feuillage',v('jardin','Passer par l’entrée publique du jardin'),v('belvedere','Prendre l’air sans transformer la sortie en relevé'))),
 orion:a(
  g('Préparer le passage de relais à une équipe qu’il connaît',c('gare','axel','Demander à Axel quels symptômes il signalerait avant un départ'),p('gare','Répéter un passage de relais qui distingue urgence et entretien courant')),
  g('Changer d’air avant son quart de nuit',v('sport','Repérer l’espace d’exercice accessible sans réservation'),v('belvedere','Faire une pause à l’air libre avant de rentrer vers la halte')),
  g('Mettre Miko à l’aise sur un retard de tournée',p('gare','Comparer les points où un retard peut être signalé sans bloquer l’accès'),c('gare','miko','Écouter son idée pour prévenir les gens sans promettre une arrivée exacte'))),
 elio:a(
  g('Composer une improvisation qui se transmet à l’oreille',c('jardin','yuna','Comparer avec Yuna les sons qu’on retient après une seule écoute'),p('musique','Répéter un motif bref avec un silence facile à reconnaître'),c('place','lila','Demander à Lila quelle version elle peut se rappeler sans l’enregistrer')),
  g('Écouter l’histoire d’une voisine sans l’enregistrer',v('place','Trouver un endroit propice à une discussion tranquille'),c('place','lila','Écouter Lila raconter ce qu’elle souhaite partager et lui laisser choisir la suite')),
  g('Laisser un intervalle respirer dans son morceau',v('musique','Choisir une séance tranquille pour répéter'),p('musique','Jouer la même phrase avec deux pauses de longueur différente'))),
 sora:a(
  g('Préparer un jeu de pistes sans impliquer une vraie personne disparue',c('fabrique','theo','Discuter avec Théo des limites d’un indice inventé'),v('jeux','Repérer une table où discuter du jeu sans interrompre une partie'),p('archives','Inventer une piste clairement étiquetée comme fiction')),
  g('Échanger une recommandation de récit mystérieux',v('bibliotheque','Repérer un espace de discussion à voix basse'),c('archives','remy','Comparer avec Rémy deux genres de fins sans divulguer la dernière scène')),
  g('Apprendre à lâcher une piste trop faible',v('place','Faire un tour pour prendre du recul'),p('archives','Relire un indice et noter la raison de le laisser en suspens'))),
 tao:a(
  g('Préparer un premier service de dégustation sans dette pour les invités',c('place','alba','Demander à Alba comment accueillir quelqu’un qui ne veut goûter à rien'),v('cantine','Observer l’espace libre devant le comptoir'),p('cafe','Prévoir deux petites portions et un refus facile')),
  g('Apprendre une habitude de cuisine d’Oscar',v('cafe','Vérifier qu’il y a un moment calme au café'),c('cafe','oscar','Écouter une astuce d’Oscar et lui décrire un geste qu’il peut essayer')),
  g('Manger une fois sans évaluer la recette',v('cantine','Choisir un arrêt tranquille pendant le service'),v('place','Faire un détour sur la place au lieu de retourner tout de suite au travail')),
  g('Trouver une odeur de cuisine qui n’est pas un parfum',v('marche','Comparer des étals sans rien commander'),c('marche','aisha','Décrire à Aïsha une note d’épice et écouter celle qu’elle distingue'))),
 lyra:a(
  g('Préparer une première observation pour les gens qui voient peu les étoiles',c('observatoire','ilan','Demander à Ilan quels obstacles ses visiteurs lui signalent'),s('access','Tester le dégagement d’un parcours au banc-école'),p('observatoire','Ébaucher un chemin et une option assise depuis des accès publics')),
  g('Se laisser surprendre par une image du ciel',v('galerie','Regarder les œuvres sans chercher si leur ciel est exact'),c('observatoire','selene','Dire à Sélène quelle forme l’a intriguée et lui demander comment elle invente les siennes')),
  g('Éviter une veille qui commence dans le bruit',v('belvedere','Trouver un coin d’observation à l’écart'),p('observatoire','Vérifier quelle préparation peut être faite sans allumer plus d’écrans'))),
 kael:a(
  g('Préparer un diagnostic ouvert aux collègues',c('fabrique','maya','Comparer avec Maya les composants qui valent une réparation'),s('repair','Isoler le défaut sur le banc sans remplacer d’office le module'),p('fabrique','Faire une démonstration qui explique pourquoi chaque essai est nécessaire')),
  g('Parler d’une machine absolument inutile',v('jeux','Chercher un mécanisme simple qui le fait sourire'),c('fabrique','theo','Décrire l’idée à Théo et écouter son contre-exemple')),
  g('Faire réparer moins de choses et mieux',v('electronique','Regarder quels connecteurs sont consultables sans achat'),p('fabrique','Choisir un seul diagnostic à reprendre au lieu d’ouvrir deux réparations'))),
 ada:a(
  g('Préparer un parcours qui garde la parole des témoins intacte',s('archive','S’entraîner à distinguer la période de collecte et la période racontée'),c('archives','lucas','Comparer avec Lucas une citation publique et une parole à laisser hors exposition'),p('archives','Préparer une notice où une absence reste une absence')),
  g('Relire une hésitation plutôt qu’un discours célèbre',v('bibliotheque','Vérifier quelles notices sont consultables librement'),p('archives','Comparer deux manières de signaler une phrase raturée')),
  g('Prendre des nouvelles de Freya hors réunion',v('archives','Attendre un moment où aucune consultation n’est en cours'),c('archives','freya','Lui demander ce qui l’enthousiasme dehors et écouter sa réponse'))),
 miko:a(
  g('Préparer un créneau de tournée qu’elle peut déléguer',c('gare','orion','Comparer avec Orion les renseignements indispensables pour passer un relais'),v('place','Repérer un endroit public où attendre sans bloquer le passage'),p('gare','Préparer des étapes de tournée qui admettent un retard')),
  g('Prendre un détour sans regarder la montre',v('jardin','Repérer la partie la moins encombrée du jardin'),v('belvedere','Rejoindre un point de vue différent de son parcours de livraison')),
  g('Mieux connaître Kian sans demander une réparation',v('fabrique','Vérifier l’accès public avant de chercher Kian'),c('fabrique','kian','Discuter de leurs détours préférés sans faire intervenir une course'))),
 sol:a(
  g('Préparer une ébauche à plusieurs regards sans choisir un gagnant',c('galerie','diego','Écouter comment Diego décrit une même lumière vue de loin'),v('place','Repérer une surface d’observation accessible à plusieurs tailles'),p('galerie','Faire une composition qui garde deux contrastes en tension')),
  g('Débloquer une mauvaise association de couleurs',v('vetements','Repérer un contraste surprenant dans les vêtements exposés'),p('galerie','L’essayer dans un petit essai qui peut être abandonné')),
  g('Écouter ce que Noor aime dans la pénombre',v('galerie','Regarder une œuvre avant de formuler son propre commentaire'),c('galerie','noor','Comparer leurs préférences sans tenter de les réconcilier'))),
 vega:a(
  g('Apprendre à accueillir une visite qui s’arrête à l’entrée',s('access','Vérifier les virages et les zones de dégagement d’un accès'),c('place','ines','Comparer avec Inès une bienvenue et une demande trop insistante'),p('place','Répéter un accueil bref qui ne demande pas de laisser ses coordonnées')),
  g('Se réserver un loisir où rien n’est à arbitrer',v('jeux','Aller voir les jeux coopératifs disponibles'),c('place','pavel','Lui demander quel jeu lui laisse perdre sans rendre de comptes')),
  g('Savoir qui a besoin d’un endroit pour souffler',v('place','Repérer les assises accessibles loin des zones de passage'),c('place','alba','Demander à Alba ce qui rendrait une pause possible pendant sa rencontre')),
  g('Faire un tour sans tenir le guichet',v('place','Partir par un accès public sans déplacer de mobilier'),v('jardin','Retrouver un chemin tranquille loin de la gestion des places'))),
 nami:a(
  g('Préparer un relevé d’eau qui intéresse les gens du jardin',c('jardin','iris','Demander à Iris ce qu’un bon relevé l’aiderait à décider'),s('archive','Comparer seulement des mesures prises dans des conditions proches'),p('jardin','Préparer des repères différents pour une flaque et une réserve')),
  g('Suivre une goutte pour le plaisir de dessiner',v('jardin','Choisir un point où l’eau est visible depuis le passage'),p('jardin','Esquisser la direction probable sans annoncer de mesure')),
  g('Connaître quelqu’un qui travaille avec d’autres matières',v('atelier','Vérifier quand le passage aux ateliers est possible'),c('atelier','anouk','Comparer leurs mots pour décrire un objet qui retient l’eau'))),
 leon:a(
  g('Préparer une consultation qui ne promet pas de sauver toutes les horloges',c('atelier','amir','Comparer avec Amir les réparations qu’on peut annuler sans dommage'),s('repair','S’exercer à isoler un défaut sur un seul module'),p('atelier','Préparer un ordre d’examen avant de promettre une restauration')),
  g('Prendre une pause sans mesurer le temps',v('cafe','Trouver le café ouvert pendant un créneau libre'),v('jardin','Revenir par le jardin plutôt que par le trajet le plus court')),
  g('Demander un récit à Cora plutôt qu’un horaire',v('atelier','Attendre hors du plan de travail de Cora'),c('atelier','cora','Échanger sur les objets qu’on garde sans qu’ils soient encore utiles'))),
 zara:a(
  g('Préparer un essayage où personne ne doit se justifier',c('atelier','cora','Demander à Cora une façon de proposer un ajustement sans commenter le corps'),v('vetements','Repérer un secteur à l’écart des passages les plus fréquentés'),p('atelier','Préparer deux options de réglage qu’on peut refuser')),
  g('Essayer un accord de couleurs sans objectif de vente',v('galerie','Repérer deux teintes qui changent de relation selon l’endroit'),p('atelier','Esquisser cet accord sur une ligne simple')),
  g('Demander à Emma ce que ses mains préfèrent',v('atelier','Attendre un moment où l’établi est libre'),c('atelier','emma','Comparer une fibre facile à plier et une fibre qui garde sa forme'))),
 remy:a(
  g('Préparer un petit cycle de récits qui se contredisent',s('archive','Vérifier quelles sources peuvent être comparées sans gommer leurs différences'),c('archives','ada','Demander à Ada quel désaccord devrait rester en marge du classement'),p('archives','Choisir un ordre qui n’impose pas une seule version')),
  g('Sortir de sa catégorie de lecture habituelle',v('bibliotheque','Explorer une section publique qu’il fréquente moins'),c('archives','sora','Demander à Sora quel récit gagne à rester inachevé')),
  g('Repérer un endroit pour lire sans commenter',v('jardin','Prendre une pause avant de retourner aux rayons'),v('bibliotheque','Chercher un coin d’écoute qui ne gêne pas les autres lecteurs'))),
 yuna:a(
  g('Prévoir une expérience sonore qui garde un bouton d’arrêt',c('place','elio','Demander à Élio à quel moment un son devient envahissant'),v('jardin','Repérer les espaces qu’il faudrait laisser totalement silencieux'),p('jardin','Préparer un essai qui peut être interrompu sans déplacer le public')),
  g('Mettre des mots sur un silence avec Hana',v('jardin','Rejoindre une zone tranquille par le passage public'),c('jardin','hana','Échanger sur un endroit qu’elles préfèrent laisser sans intervention')),
  g('Écouter un nouveau timbre sans l’utiliser au jardin',v('musique','Prendre un temps d’écoute au studio ouvert'),v('jardin','Revenir par un passage calme sans démarrer un essai')),
  g('Vérifier un petit poste avant une répétition',v('jardin','Regarder si un espace de travail est libre'),p('jardin','Reprendre une seule comparaison de sons plutôt que lancer l’ensemble'))),
 axel:a(
  g('Préparer un entretien de ligne compréhensible hors de son équipe',c('gare','orion','Comparer les signaux qu’un pilote peut vraiment observer avec ceux de l’atelier'),s('repair','Valider une méthode pour repérer un défaut intermittent'),p('gare','Préparer une procédure courte avec un point où interrompre l’essai')),
  g('Imaginer une courbe sans trajet à optimiser',v('belvedere','Observer les lignes qui se croisent depuis un accès autorisé'),p('gare','Ébaucher ce tracé sans le faire passer pour un vrai rail')),
  g('Discuter mécanique avec Kian sans donner une leçon',v('fabrique','Attendre qu’un poste de travail soit accessible'),c('fabrique','kian','Lui demander comment il veut distinguer les constats des suppositions sur un véhicule'))),
 lila:a(
  g('Préparer une veillée qu’on peut rejoindre sans connaître la première scène',c('place','alba','Demander à Alba comment annoncer une activité sans la rendre obligatoire'),v('cafe','Observer où un retardataire peut entrer sans traverser le groupe'),p('place','Répéter deux façons de rappeler le début en une phrase')),
  g('Raconter un conte en dehors de ses heures habituelles',v('place','Repérer un endroit ouvert qui laisse le passage libre'),p('place','Répéter une courte scène sans préparer de public')),
  g('Parler rythme avec Élio sans remplir le silence',v('musique','Écouter un motif bref au studio quand il est ouvert'),c('place','elio','Lui proposer une pause dans une histoire et écouter son impression'))),
 noor:a(
  g('Préparer une présentation qui protège les silhouettes anonymes',c('galerie','diego','Comparer avec Diego les cadrages où un corps serait encore reconnaissable'),v('place','Repérer où la vue du public change le cadrage'),p('galerie','Préparer deux versions qui gardent l’attention sur la lumière')),
  g('Passer un moment sans produire d’image',v('jardin','Trouver une assise loin du passage'),v('galerie','Regarder une œuvre sans préparer de croquis')),
  g('Apprendre le contraste que Sol éviterait',v('galerie','Repérer un endroit où la lumière n’est pas dirigée vers le public'),c('galerie','sol','Comparer leurs goûts sur une seule zone et accepter le désaccord'))),
 finn:a(
  g('Préparer une façon de comparer des semis avec le moins d’étiquettes possible',s('archive','Apprendre à ne pas confondre des observations faites à des dates différentes'),c('jardin','iris','Demander à Iris quelles différences sont visibles sans manipuler les plantes'),p('jardin','Concevoir une fiche qui sépare le relevé et le nom encore incertain')),
  g('Faire rire Hana à propos d’une plante banale',v('jardin','Repérer un coin qu’ils peuvent observer sans déplacer les plants'),c('jardin','hana','Échanger une anecdote sur un détail que personne ne viendrait photographier')),
  g('Comparer des habitudes de repas sans chercher une semence',v('cantine','Regarder comment se partagent les portions'),c('cafe','tao','Demander ce qu’il prépare quand il ne veut faire aucune découverte'))),
 ines:a(
  g('Préparer un premier tour de table où le refus compte autant que l’accord',c('place','vega','Demander à Véga comment rendre une sortie facile sans faire lever tout le groupe'),v('jeux','Repérer une disposition qui donne à chacun le même accès à la parole'),p('place','Préparer deux questions qui restent utiles même après un refus')),
  g('Passer une pause où personne ne lui demande de trancher',v('jeux','Faire un tour à la maison des jeux pour son propre plaisir'),c('place','pavel','Demander à Pavel un problème d’échecs à discuter sans arbitrer un conflit')),
  g('Mieux connaître Alba en dehors d’un comité',v('place','Chercher un coin où leur rencontre ne prend pas la place d’une réunion'),c('place','alba','Parler d’une activité qu’elles font pour elles et pas pour le quartier')),
  g('Prendre l’air après une conversation fatigante',v('jardin','Passer à l’écart de la circulation de la place'),v('belvedere','Faire une courte sortie sans préparer de compte rendu'))),
 rio:a(
  g('Essayer un parcours sur lequel les passants gardent la priorité',c('place','vega','Demander à Véga où les gens ont besoin de ralentir'),s('access','Vérifier le dégagement pendant un virage au banc-école'),v('place','Revenir vérifier si les zones de repli restent dégagées')),
  g('Se trouver un complice pour une promenade lente',v('jardin','Repérer un tronçon agréable même sans planche'),c('gare','miko','Demander à Miko quel détour elle ferait rien que pour le paysage')),
  g('Jouer sans transformer ça en compétition',v('jeux','Repérer les activités avec une sortie facile'),c('place','pavel','Comparer avec Pavel les jeux où perdre ne coupe pas l’envie de recommencer'))),
 maya:a(
  g('Mettre à l’essai une règle de réparation avant rachat',c('fabrique','kael','Demander à Kaël comment distinguer une panne localisée d’un objet entier à refaire'),s('repair','Vérifier un diagnostic sur le banc-école'),p('fabrique','Préparer une grille où le coût d’un essai reste visible')),
  g('Reconnaître la provenance d’un seul matériau',v('marche','Comparer les informations données sur deux objets de récupération'),p('fabrique','Préparer une note qui garde le doute si la provenance manque')),
  g('Mieux connaître Malik par son goût des métaux',v('fabrique','S’arrêter hors des espaces où l’on travaille'),c('fabrique','malik','L’écouter comparer deux sons distincts et lui décrire ce qu’elle entend')),
  g('Se changer les idées ailleurs que devant l’établi',v('jardin','Marcher sans regarder ce qui pourrait être récupéré'),v('jeux','Découvrir les jeux publics sans chercher à réparer la borne'))),
 oscar:a(
  g('Refaire une carte qui ne devine pas les goûts des habitués',c('cafe','tao','Demander à Tao comment laisser le client choisir sans pression'),v('cantine','Repérer comment une préparation est annoncée sans profil personnel'),p('cafe','Rédiger des descriptions de boissons sans les attribuer à des types de personnes')),
  g('Aller écouter sans servir personne',v('musique','Choisir un moment où le studio partagé est ouvert'),v('place','Revenir tranquillement et garder l’écoute pour lui')),
  g('Démarrer une conversation qui n’est pas une commande',v('cafe','Attendre que le comptoir se calme'),c('cafe','alba','Demander à Alba quelle activité lui a fait plaisir récemment, sans parler de son menu'))),
 selene:a(
  g('Essayer une constellation qu’on peut redessiner ou refuser',c('observatoire','lyra','Demander à Lyra comment elle signale que le dessin n’est pas une carte du ciel'),v('galerie','Repérer un coin où l’on peut voir l’image sans traverser le public'),p('observatoire','Préparer un dessin lisible sans demander aux visiteurs d’y croire')),
  g('Laisser un tracé manqué devenir un dessin à part',v('belvedere','Choisir une direction qu’elle regarde rarement'),p('observatoire','Tracer une forme libre à partir du trajet au lieu de corriger le brouillon')),
  g('Connaître le point de vue d’Ilan sur le ciel couvert',v('observatoire','Vérifier si l’espace commun est libre'),c('observatoire','ilan','Discuter de ce qu’ils aiment regarder même lorsqu’aucune étoile n’est visible'))),
 amir:a(
  g('Préparer une réparation qui conserve la trace voulue par le propriétaire',c('atelier','cora','Comparer avec Cora ce qu’elle garde lorsqu’elle reprend une couture'),v('marche','Repérer les pièces réutilisables sans s’engager à les acheter'),p('atelier','Faire une ébauche où la partie remplacée reste facile à repérer')),
  g('Apprendre comment Iris nomme un arbre',v('jardin','Regarder un arbre depuis le passage public'),c('jardin','iris','Lui demander quel nom elle lui donne et partager un autre mot qu’il connaît')),
  g('Vérifier si une assise est utile avant de vouloir la modifier',v('place','Regarder comment les gens s’assoient ou passent autour'),p('atelier','Faire deux croquis dont un qui ne change rien à la structure'))),
 tess:a(
  g('Préparer une carte qui reste corrigeable après son premier retour de terrain',c('observatoire','nils','Comparer avec Nils les signes qui justifient un nouvel examen sur place'),v('belvedere','Revoir l’angle où elle a le moins confiance dans son tracé'),p('observatoire','Indiquer la zone à revérifier plutôt que tirer un trait définitif')),
  g('Faire un trajet qu’elle ne mettra pas sur sa carte',v('jardin','Choisir le chemin le plus plaisant, pas le plus abrité'),v('place','Atteindre un autre coin du quartier sans ouvrir de relevé')),
  g('Demander à Lou ce qu’une carte ne doit pas affirmer',v('gare','Regarder les plans depuis l’accès public'),c('gare','lou','Comparer ce qu’un plan permet de voir et ce qu’il faut laisser en pointillé'))),
 hugo:a(
  g('Préparer une discussion qui accepte deux lectures d’un même film',c('galerie','sacha','Demander à Sacha pourquoi une version peut donner une autre impression'),v('cinema','Repérer comment laisser sortir ceux qui ne veulent pas discuter'),p('galerie','Préparer deux questions auxquelles personne n’est obligé de répondre')),
  g('Prendre une place de spectateur pour une fois',v('cinema','Vérifier les créneaux affichés sans prétendre qu’une séance est prévue'),v('galerie','Aller regarder une image sans se mettre à préparer une projection')),
  g('Écouter le premier souvenir de cinéma de Diego',v('galerie','Repérer où discuter sans gêner les regards'),c('galerie','diego','Échanger chacun un détail de lumière dont ils se rappellent, sans juger le souvenir'))),
 anouk:a(
  g('Préparer un essai de prise en main qui accepte plusieurs gestes',c('atelier','amir','Demander à Amir où une prise fatigue selon la position de la main'),v('jardin','Repérer une surface stable accessible pour un éventuel essai'),p('atelier','Tracer deux prises en main sans déclarer l’une universellement meilleure')),
  g('Faire une forme sans retrouver son modèle',v('jardin','Observer une flaque puis quitter le lieu sans chercher à la copier'),p('atelier','Modeler de mémoire seulement si le matériel est là, sinon esquisser deux formes')),
  g('Parler d’eau avec quelqu’un qui la mesure',v('jardin','Choisir un endroit pour s’arrêter sans empiéter sur les plantations'),c('jardin','nami','Comparer ce qu’elles remarquent autour du bord d’un contenant'))),
 enzo:a(
  g('Préparer une illusion lumineuse avec une explication accessible',c('galerie','sol','Demander à Sol à quel moment un contraste ressemble à un défaut'),s('repair','Vérifier un montage simple au lieu de supposer sa cause'),p('fabrique','Préparer une démonstration qui montre l’astuce après l’effet')),
  g('Observer un tour sans penser à le reproduire',v('jeux','Regarder les éléments visuels des jeux publics'),v('galerie','Choisir une image qui conserve son intérêt même si on connaît l’illusion')),
  g('Faire lire une enseigne à quelqu’un qui n’y travaille pas',v('place','Repérer une enseigne lisible depuis un endroit dégagé'),c('place','vega','Demander à Véga ce qu’elle lit d’abord et écouter ce qui la ralentit'))),
 hana:a(
  g('Préparer une découverte d’insectes qui ne demande aucune capture',c('jardin','iris','Demander à Iris quels passages évitent les plantes fragiles'),v('jardin','Repérer les secteurs observables en restant sur le passage'),p('jardin','Préparer une courte liste de détails observables sans toucher aux insectes')),
  g('Choisir un détail qui ne ferait pas une belle photo',v('jardin','Rester un moment près d’un secteur discret sans déplacer les feuilles'),p('jardin','Noter la forme ou le déplacement qui la surprend')),
  g('Entendre où Yuna préfère ne rien ajouter',v('jardin','Choisir un arrêt loin du point de musique'),c('jardin','yuna','Comparer ce qu’elles entendent sans intervention sonore'))),
 lucas:a(
  g('Préparer un dépôt vocal avec un vrai choix de retrait',c('archives','ada','Demander à Ada comment elle conserve un contexte sans tout rendre public'),s('archive','Séparer des sources d’origine et d’époque différentes'),p('archives','Faire un exemple où la note de retrait reste distincte du contenu')),
  g('Décrire un timbre sans demander de copie',v('musique','Écouter depuis un espace partagé ouvert'),p('archives','Esquisser une description qui ne permet pas d’identifier une personne')),
  g('Prendre des nouvelles de Rémy sans ouvrir le registre',v('archives','Choisir une heure où les consultations ne pressent pas'),c('archives','remy','Discuter d’une histoire qu’ils ne veulent pas nécessairement conserver'))),
 jade:a(
  g('Préparer une maquette à lire avec une seule main',c('atelier','nova','Demander à Nova quelle partie d’un plan se lit mal en deuxième regard'),s('access','S’exercer à distinguer un virage d’une largeur en ligne droite'),p('atelier','Ébaucher une maquette avec deux points de prise et une zone de passage')),
  g('Tester une nouvelle façon de montrer une direction',v('place','Repérer une entrée ambiguë sans suivre les passants'),p('atelier','Dessiner un repère qui se lit sans ouvrir toute la maquette')),
  g('Mieux connaître Amir hors chantier',v('atelier','Attendre qu’il ait laissé son poste'),c('atelier','amir','Discuter d’un objet qu’ils trouvent intuitif, sans lui demander de le construire'))),
 pavel:a(
  g('Préparer une petite rencontre où les débutants peuvent proposer une règle',c('fabrique','theo','Demander à Théo comment laisser une personne sortir d’un jeu sans pénalité'),v('jeux','Repérer où discuter sans interrompre de partie'),p('place','Préparer une manche courte et un moyen clair de l’arrêter')),
  g('Découvrir un jeu où il ne reconnaît aucun réflexe d’échecs',v('jeux','Repérer les règles disponibles d’un jeu différent'),p('place','Vérifier qu’il peut expliquer ce qu’il a compris sans repasser aux échecs')),
  g('Prendre des nouvelles d’Inès sans demander le verdict',v('place','Repérer une assise libre qui ne gêne pas les autres'),c('place','ines','Parler de ce qu’elle apprécie dans un jeu et écouter sa réponse')),
  g('Observer une partie sans conseiller les joueurs',v('jeux','Chercher une place en retrait du jeu'),v('jardin','Prendre le chemin du jardin et laisser les joueurs poursuivre seuls'))),
 aisha:a(
  g('Préparer une séance d’essai où un parfum ne prétend pas raconter une vie',c('archives','lucas','Demander à Lucas comment il respecte une association qu’on ne veut pas conserver'),v('marche','Repérer une zone où une personne peut comparer sans bloquer l’étal'),p('marche','Préparer une description qui invite à dire non ou ne rien dire')),
  g('Écouter Tao décrire une odeur sans la nommer',v('cafe','Vérifier qu’on peut parler sans gêner le service'),c('cafe','tao','Échanger chacun une sensation, puis comparer les mots choisis')),
  g('Prendre l’air sans chercher d’accord à composer',v('jardin','Repérer un endroit éloigné des étals'),v('belvedere','Poursuivre la promenade sans prendre de note sensorielle'))),
 nils:a(
  g('Préparer une prévision qui donne plusieurs choix au lieu d’un ordre',c('observatoire','tess','Demander à Tess quel signe de terrain change son itinéraire'),s('archive','Comparer des relevés pris sur une période équivalente'),p('observatoire','Préparer un avis qui sépare risque, incertitude et choix des gens')),
  g('Regarder les nuages sans faire de prévision',v('belvedere','Repérer une vue ouverte depuis l’accès public'),v('jardin','Terminer la sortie sans ouvrir ses relevés')),
  g('Demander à Romy de quoi elle a réellement besoin pour répéter',v('place','Vérifier qu’il reste un endroit où parler'),c('place','romy','Comparer une rafale qui gêne sa répétition et une qui n’en change rien'))),
 romy:a(
  g('Préparer une répétition qui garde le droit de varier son geste',c('place','elio','Comparer avec Élio une pulsation commune et une entrée libre'),v('place','Repérer une zone de repli dégagée'),p('place','Répéter un motif au sol avec deux chemins compatibles')),
  g('Apprendre le mouvement que Rio fait sans y penser',v('place','Regarder depuis un côté qui laisse le passage libre'),c('place','rio','Lui demander quel déplacement lui paraît naturel, avec ou sans planche')),
  g('Passer au studio pour être auditrice',v('musique','Rejoindre une zone d’écoute ouverte'),v('jardin','Finir par une marche sans chercher à caler son pas sur le morceau'))),
 kian:a(
  g('Préparer une fiche de diagnostic lisible pour la relève des taxis',c('fabrique','malik','Demander à Malik comment repérer une contrainte sur le support du plan de taxi'),s('repair','Tester l’isolement du défaut au lieu de changer l’ensemble'),p('fabrique','Ébaucher un ordre de vérification que la relève peut reprendre sans lui')),
  g('Découvrir le détour le moins pratique, mais le plus beau',v('jardin','Repérer un endroit agréable à atteindre à pied'),c('gare','miko','Échanger un détour qui vaut le temps qu’il prend')),
  g('Faire une pause loin des réparations',v('jeux','Regarder une activité à laquelle il peut s’intéresser sans toucher à la borne'),v('place','Passer un moment sur la place avant de reprendre ses réglages'))),
 lou:a(
  g('Préparer une carte publique qui ne donne pas les accès interdits',c('archives','ada','Comparer avec Ada les lieux dont le nom historique est bien attesté'),v('gare','Vérifier les indications visibles depuis les zones publiques'),p('gare','Tracer seulement les portions visitables et distinguer le reste en hypothèse')),
  g('Aller voir un endroit dont le nom lui plaît',v('bibliotheque','Chercher les noms de lieux dans les notices publiques'),v('belvedere','Finir à un point ouvert sans suivre de passage technique')),
  g('Apprendre à connaître Tess par ses voyages rêvés',v('observatoire','Attendre un moment où elle n’interrompt pas le travail'),c('observatoire','tess','Comparer deux parcours qu’elles aimeraient imaginer sans les annoncer comme réels'))),
 sacha:a(
  g('Préparer une restauration qui garde une trace avant et après',c('galerie','diego','Demander à Diego quel détail d’une image lui sert de repère'),s('archive','Vérifier l’origine et la portée avant de comparer deux versions'),p('galerie','Proposer une façon de revenir à l’état retenu sans écraser l’original')),
  g('Voir une image qui fonctionne malgré son défaut',v('cinema','Observer les affiches ou les images réellement disponibles'),p('galerie','Noter sans corriger ce que le défaut a changé dans sa lecture')),
  g('Échanger avec Hugo sur le plaisir de revoir un film',v('galerie','Attendre un moment où Hugo est disponible'),c('galerie','hugo','Lui demander quel détail il remarque seulement après la première fois'))),
 emma:a(
  g('Préparer une toile d’ombre remplaçable sans dossier préalable',c('place','vega','Demander à Véga quels usages doivent rester possibles sous l’auvent'),s('access','Vérifier la place nécessaire autour d’une assise au banc-école'),p('atelier','Dessiner un panneau qui se reprend sans démonter tout le motif')),
  g('Retrouver le plaisir de dessiner hors production',v('jardin','Repérer un détail de feuille sans la décrocher'),p('atelier','Recomposer son dessin avec un motif sans usage prévu')),
  g('Mieux connaître Cora par un geste de couture',v('atelier','Choisir un endroit où observer sans prendre son poste'),c('atelier','cora','Échanger sur une couture facile à reprendre la prochaine fois'))),
 diego:a(
  g('Préparer une courte série où les passants ne deviennent pas des sujets involontaires',c('galerie','noor','Demander à Noor quel reflet laisse deviner un visage sans qu’on le voie de face'),v('place','Repérer deux cadrages depuis les zones accessibles'),p('galerie','Choisir des angles où la lumière domine sans identifier les personnes')),
  g('Attendre une lumière sans devoir l’attraper',v('observatoire','Choisir un endroit où attendre sans gêner la vue'),v('belvedere','Clore la promenade même si le ciel change autrement que prévu')),
  g('Faire décrire le même endroit sans image',v('galerie','Repérer une œuvre avec une lumière qui l’intrigue'),c('galerie','sol','Comparer leur première impression avant de proposer un cadrage'))),
 alba:a(
  g('Préparer la première rencontre qui peut être relayée ou reportée',c('place','ines','Demander à Inès quel créneau elle pourrait réellement envisager et noter seulement ce qu’elle confirme'),c('place','vega','Comparer le lieu, la place disponible et une autre heure si quelqu’un travaille'),v('place','Revenir vérifier les accès sans considérer une invitation comme une présence')),
  g('Mieux connaître Tao autour d’un repas qui n’est pas une fête',v('cafe','Trouver un moment où l’accueil n’est pas débordé'),c('cafe','tao','Échanger une recette ordinaire et une raison de la préparer juste pour soi')),
  g('Préparer un message facile à décliner',v('place','Repérer où le bruit permet une conversation à deux'),p('place','Répéter une invitation courte qui laisse une réponse négative possible')),
  g('Redécouvrir une activité sans s’en rendre responsable',v('jeux','Regarder les activités proposées sans réserver de table'),v('jardin','Passer un moment au calme avant son prochain service'))),
 theo:a(
  g('Préparer un premier prototype dont on peut sortir sans perdre',c('place','pavel','Demander à Pavel quel arrêt lui semblerait clair au milieu d’une manche'),v('jeux','Observer quelles commandes sont lisibles sans démonstration'),p('fabrique','Ébaucher une fin de manche et une sortie qui ne dépendent pas d’une victoire')),
  g('Se faire raconter une fausse piste qui reste amusante',v('archives','Ne pas demander de détails sur une enquête réelle'),c('archives','sora','Comparer deux façons de signaler un indice fictif sans gâcher le jeu')),
  g('Laisser quelqu’un d’autre choisir les règles une fois',v('jeux','Repérer un jeu dont les règles sont présentées sur place'),c('place','pavel','Discuter d’un choix de règle sans chercher à réécrire la partie')),
  g('Simplifier le premier choix d’une énigme',v('jeux','Repérer la première décision demandée par une borne publique'),p('fabrique','Préparer une version où il n’y a qu’une décision à prendre au départ'))),
 freya:a(
  g('Préparer une rencontre qui distingue l’amélioration des pertes anciennes',c('archives','ada','Demander à Ada comment décrire une amélioration sans raccourcir l’histoire qui la précède'),s('archive','Comparer des relevés couvrant la même période'),p('archives','Préparer un exemple avec une amélioration mesurée et une limite explicitement inconnue')),
  g('Observer une plante sans l’utiliser comme preuve de climat',v('jardin','Repérer une plante qui l’étonne sans la toucher'),p('jardin','Décrire ce qu’elle voit sans extrapoler à toute la ville')),
  g('Prendre un moment de voisinage avec Iris',v('jardin','Attendre hors de la zone où elle entretient les pousses'),c('jardin','iris','Échanger sur une plante qu’elles n’auraient pas pensé aimer'))),
 malik:a(
  g('Préparer un support qu’une autre équipe peut réellement démonter',c('fabrique','kian','Comparer avec Kian les attaches qui révèlent leur fonctionnement'),s('repair','Vérifier une panne simple sans démonter inutilement l’ensemble'),p('fabrique','Ébaucher une suite de contrôles et un point d’arrêt si une pièce résiste')),
  g('Écouter les outils comme de la musique',v('atelier','Écouter depuis l’espace de passage sans gêner la fabrication'),v('musique','Reconnaître une cadence proche dans un endroit sans montage à finir')),
  g('Échanger avec Maya sur une pièce qu’il vaut mieux garder',v('fabrique','Attendre un endroit où l’essai est au repos'),c('fabrique','maya','Comparer ce qui justifie de garder un support plutôt que de le remplacer'))),
 cora:a(
  g('Préparer un accueil couture qui ne demande pas l’histoire de la veste',c('atelier','zara','Vérifier quelles mesures une retouche exige vraiment'),v('vetements','Repérer un coin qui ne transforme pas un essayage en spectacle'),p('atelier','Préparer un choix entre retour à l’identique, reprise visible et absence de retouche')),
  g('Apprendre un pli que la couture n’a pas besoin de cacher',v('laverie','Repérer un espace de pliage utilisable'),p('atelier','Comparer deux façons de garder la même forme après pliage')),
  g('Écouter Léon raconter un objet gardé pour rien',v('atelier','Vérifier qu’il n’est pas en train d’ajuster un mécanisme'),c('atelier','leon','Partager une petite histoire d’objet sans proposer de réparation'))),
 ilan:a(
  g('Préparer une visite dont les questions choisissent le trajet',c('observatoire','lyra','Demander à Lyra quelles questions de débutants reviennent, même quand le ciel est couvert'),s('access','Tester le dégagement d’un virage dans un parcours simple'),v('belvedere','Vérifier deux arrêts où la visite peut facilement se raccourcir')),
  g('Trouver sa propre nouvelle question sur le ciel',v('jardin','Se promener sans chercher un trajet de guide'),c('observatoire','selene','Lui demander quel élément elle inventerait plutôt que d’expliquer')),
  g('Goûter à un détour sans le faire visiter',v('jardin','Rejoindre un accès qu’il prend moins souvent'),v('belvedere','Regarder la vue sans enchaîner sur un discours prêt à servir'))),
 uma:a(
  g('Préparer une démonstration où les gens peuvent refuser l’outil',c('fabrique','kael','Demander à Kaël ce qu’un appareil fait quand on refuse une option'),v('electronique','Repérer les commandes qu’on peut vérifier sans faire d’achat'),p('archives','Écrire un cas qui permet de distinguer accepter, refuser et différer')),
  g('Écouter un bon argument contraire au sien',v('bibliotheque','Repérer une section publique en dehors de ses lectures usuelles'),c('archives','remy','Échanger une recommandation qui la met réellement en désaccord')),
  g('Passer une conversation sans chercher un débat',v('place','Choisir une heure où le passage laisse de la place'),c('place','ines','Demander ce qui lui ferait plaisir aujourd’hui sans défendre un principe')))
});
