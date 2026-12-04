// Short, medium, then long term. Each place is a real Aurora destination.
// These are intentions, not claims that an item, class or agreement exists.
const step=(kind,place,label)=>Object.freeze({kind,place,label});
const v=(place,label)=>step('visit',place,label);
const p=(place,label)=>step('practice',place,label);
const s=(module,label)=>Object.freeze({kind:'study',place:'ecole',label,module});
const g=(title,...steps)=>Object.freeze({title,steps:Object.freeze(steps)});
const plan=(...items)=>Object.freeze(items);
export const RESIDENT_GOAL_CATALOG=Object.freeze({
 nova:plan(
  g('Dessiner un seuil qui rappelle la pluie',v('place','Observer les entrées que les passants choisissent quand il pleut'),p('atelier','Esquisser deux seuils à comparer')),
  g('Mettre un souvenir en plan',v('archives','Repérer les conditions de consultation des récits'),p('atelier','Ébaucher une pièce à partir d’un souvenir qu’elle peut raconter')),
  g('Ouvrir une maison des mémoires',s('access','Étudier les dégagements d’une passerelle accessible'),p('atelier','Revoir la circulation sur le plan'),v('galerie','Repérer où proposer une présentation du projet'))),
 iris:plan(
  g('Distinguer les pousses les plus robustes',v('jardin','Repérer les bacs où le sol reste humide'),p('jardin','Comparer l’état des pousses dans deux zones')),
  g('Préparer une palette de plantes de toit',v('belvedere','Observer les zones exposées au vent depuis le belvédère'),p('jardin','Choisir les espèces candidates selon leur tolérance')),
  g('Faire renaître une forêt sur les toits',v('marche','Repérer le comptoir auquel demander des semences'),p('jardin','Préparer une première implantation en tenant compte des filtres de pluie'))),
 orion:plan(
  g('Repérer une approche moins éblouissante',v('observatoire','Repérer les enseignes qui gênent la lecture du ciel'),p('gare','Comparer deux approches sur le tracé de la navette')),
  g('Préparer une relève de nuit',s('repair','S’exercer à isoler une panne de connecteur sur banc-école'),p('gare','Réviser la vérification de départ à expliquer à une relève')),
  g('Rétablir une liaison entre les tours',v('belvedere','Observer le corridor entre les tours depuis un point autorisé'),p('gare','Monter un dossier de liaison avec un trajet de repli'))),
 elio:plan(
  g('Rejouer le rythme de la halte',v('gare','Écouter les intervalles entre deux annonces'),p('musique','Reproduire le rythme de mémoire')),
  g('Faire dialoguer rails et jardin',v('jardin','Écouter les silences entre les sons du vent'),p('musique','Essayer un contraste entre motif régulier et pauses')),
  g('Composer la symphonie d’Aurora',p('musique','Relier ses motifs en trois mouvements courts'),v('place','Repérer un coin où proposer une répétition à des heures calmes'))),
 sora:plan(
  g('Préciser le signalement d’un objet',v('police','Repérer le guichet des objets retrouvés et ses conditions'),p('archives','Séparer sur une fiche les détails vus des détails supposés')),
  g('Organiser les indices sans confondre les personnes',s('archive','Apprendre à comparer des relevés sans mélanger leurs contextes'),p('archives','Revoir une méthode de classement par lieu et période')),
  g('Retrouver les propriétaires des objets perdus',p('archives','Préparer une liste de critères d’identification sans détails publics'),v('police','Repérer quand présenter cette méthode au guichet'))),
 tao:plan(
  g('Équilibrer le bouillon du jour',v('marche','Comparer les légumes de saison visibles aux étals'),p('cafe','Revoir ses proportions pour obtenir un bouillon moins salé')),
  g('Retrouver une saveur décrite de mémoire',v('bibliotheque','Chercher les modalités de consultation des récits sonores'),p('cafe','Concevoir deux variantes à partir des arômes qu’il se rappelle')),
  g('Créer un repas de quartier sans gaspillage',v('cantine','Observer le service et la taille des portions'),p('cafe','Calculer un menu qui réutilise les mêmes ingrédients entre plats'))),
 lyra:plan(
  g('Dégager une ligne de visée',v('belvedere','Repérer un angle où les néons sortent du champ'),p('observatoire','Comparer cet angle à sa zone d’observation actuelle')),
  g('Trier ce que disent les anciennes cartes du ciel',v('bibliotheque','Chercher les catégories de cartes consultables'),p('observatoire','Séparer les repères réutilisables des erreurs possibles')),
  g('Rouvrir une fenêtre sur le ciel',p('observatoire','Ébaucher une séance avec un tracé de secours si le ciel se couvre'),v('place','Repérer où informer le public sans masquer le passage'))),
 kael:plan(
  g('Isoler la panne d’un robot-jardinier',v('electronique','Repérer les types de connecteurs qu’on peut vérifier au comptoir'),p('fabrique','Comparer les symptômes avant de demander une pièce')),
  g('Éviter un changement de module inutile',s('repair','Vérifier si une panne suit un cordon ou le module'),p('fabrique','Appliquer la logique du test à son diagnostic')),
  g('Remettre une génération de robots en service',p('fabrique','Construire une liste de vérifications pour plusieurs modèles'),v('jardin','Repérer les tâches qui pourraient justifier leur remise en service'))),
 ada:plan(
  g('Vérifier le nom d’un ancien quai',v('gare','Repérer les inscriptions encore lisibles à la halte'),p('archives','Comparer les variantes de nom sans trancher sans source')),
  g('Accorder les dates des récits et des plans',s('archive','Apprendre à séparer des relevés dont les périodes diffèrent'),p('archives','Annoter les dates certaines et les dates à confirmer')),
  g('Reconstituer la mémoire de l’ancienne gare',p('archives','Ébaucher une chronologie indiquant les trous à combler'),v('bibliotheque','Repérer un espace où proposer de consulter cette chronologie'))),
 miko:plan(
  g('Comparer deux détours de livraison',v('jardin','Repérer un passage dégagé entre le jardin et la rue'),v('gare','Observer où le détour rejoint la tournée')),
  g('Rendre une tournée praticable aux heures de pointe',v('place','Repérer où la circulation à pied ralentit'),p('gare','Réordonner les arrêts sans agrandir les trajets')),
  g('Relier les voisins par une tournée commune',s('access','Vérifier qu’un trajet garde assez de dégagement dans les virages'),p('gare','Esquisser un point de collecte et un trajet de repli'))),
 sol:plan(
  g('Trouver un accord de couleurs qui résiste à la pluie',v('place','Observer comment un sol sombre change les couleurs'),p('galerie','Comparer deux contrastes pour la prochaine esquisse')),
  g('Rendre la fresque lisible dans la pénombre',v('observatoire','Regarder quelles teintes restent lisibles à distance'),p('galerie','Recomposer une portion de fresque en valeurs claires et sombres')),
  g('Terminer la fresque des saisons perdues',p('galerie','Relier les saisons avec un motif qui revient sans se répéter'),v('place','Repérer où inviter des regards extérieurs sans bloquer la circulation'))),
 vega:plan(
  g('Repérer ce qui encombre la place',v('place','Inspecter les accès à pied aux deux extrémités'),p('place','Noter les endroits où deux personnes se croisent mal')),
  g('Prévoir un passage praticable en soirée',s('access','Comparer le dégagement en ligne droite et dans un virage'),p('place','Appliquer la mesure au parcours qu’elle inspecte')),
  g('Rendre la place accueillante à tous',v('jeux','Observer comment un lieu distribue les participants autour des tables'),p('place','Proposer une implantation qui garde le passage et les assises accessibles'))),
 nami:plan(
  g('Comparer deux écoulements de pluie',v('jardin','Repérer les points où l’eau s’accumule'),p('jardin','Distinguer infiltration et ruissellement sur son croquis')),
  g('Établir un relevé de brume comparable',s('archive','Apprendre à comparer des données sur la même période'),p('jardin','Préparer une grille qui sépare pluie et condensation')),
  g('Améliorer la réserve d’eau du quartier',v('observatoire','Chercher où confronter ses observations aux relevés locaux'),p('jardin','Préparer un essai de récupération avec limite de débordement'))),
 leon:plan(
  g('Comprendre le retard d’un cadran',v('atelier','Repérer le mécanisme qu’il veut examiner'),p('atelier','Comparer les symptômes selon le sens du mouvement')),
  g('Préparer un modèle d’horloge réparable',s('repair','S’exercer à vérifier une panne sans remplacer les parties intactes'),p('atelier','Réfléchir à une manière de rendre le mécanisme accessible')),
  g('Restaurer l’horloge du temps lent',p('atelier','Planifier une remise au point par étapes réversibles'),v('cafe','Repérer un lieu où proposer de faire essayer le cadran'))),
 zara:plan(
  g('Repérer les vestes faciles à reprendre',v('vetements','Comparer les fermetures des vêtements exposés'),p('atelier','Dessiner une fermeture remplaçable sans démonter la veste')),
  g('Faire suivre la lumière sans enfermer le mouvement',p('atelier','Comparer deux positions de fibre sur une coupe de veste'),v('galerie','Observer quelles lignes restent lisibles en lumière faible')),
  g('Préparer une collection réparable',p('atelier','Préparer des patrons dont les pièces d’usure se changent seules'),v('vetements','Repérer où proposer une démonstration de reprise'))),
 remy:plan(
  g('Retrouver l’origine d’une annotation',v('bibliotheque','Repérer les références consultables d’un récit'),p('archives','Vérifier si la remarque est contemporaine du texte')),
  g('Classer des versions sans perdre leurs divergences',s('archive','Comparer uniquement des sources ayant la même portée'),p('archives','Préparer des notices qui distinguent les variantes')),
  g('Ouvrir une collection de choix oubliés',p('archives','Ébaucher un parcours en partant de trois bifurcations'),v('bibliotheque','Repérer comment proposer la collection en lecture publique'))),
 yuna:plan(
  g('Repérer les heures où le jardin est le plus calme',v('jardin','Écouter où le vent couvre le bruit de la rue'),p('jardin','Comparer les zones calmes sans ajouter de son')),
  g('Accorder une réponse discrète au vent',v('musique','Repérer les timbres qui restent doux à faible volume'),p('jardin','Préparer un essai qui s’arrête quand le vent tombe')),
  g('Faire chanter le jardin sans troubler ses animaux',p('jardin','Définir un seuil prudent et des heures de silence'),v('place','Repérer où partager le projet sans faire jouer le jardin en continu'))),
 axel:plan(
  g('Localiser un bruit répétitif sur la ligne',v('gare','Repérer le secteur où il entend la vibration'),p('gare','Comparer les observations de deux passages')),
  g('Préparer un diagnostic que sa relève peut suivre',s('repair','Identifier le composant qui suit un défaut sur le banc-école'),p('gare','Ébaucher une liste de contrôles sur le rail de service')),
  g('Réduire les vibrations de la ligne du nord',p('gare','Classer les secteurs à examiner par répétition du défaut'),v('fabrique','Repérer à quel atelier demander un avis sur un support'))),
 lila:plan(
  g('Trouver une meilleure fin à son conte',v('cafe','Écouter la cadence des conversations sans reprendre leurs propos'),p('place','Répéter deux fins en variant les silences')),
  g('Écrire un conte qui accueille les retards',v('gare','Observer la durée des pauses entre annonces depuis le quai public'),p('place','Découper le conte en scènes qu’on peut rejoindre en cours')),
  g('Rassembler les récits de trois générations',v('bibliotheque','Repérer comment demander l’autorisation de citer des récits'),p('place','Préparer une veillée avec trois invitations distinctes, à confirmer'))),
 noor:plan(
  g('Trouver une ombre qui repose les yeux',v('jardin','Comparer une ombre de feuillage et une ombre de mur'),p('galerie','Dessiner un contraste qui ne dépend pas d’un écran')),
  g('Écarter les reflets près des assises',v('place','Repérer les assises éclairées de face par les enseignes'),p('galerie','Esquisser une orientation qui laisse circuler les passants')),
  g('Créer un refuge loin des écrans',p('galerie','Préparer deux plans ouverts qui limitent l’éblouissement'),v('jardin','Repérer un lieu public compatible avec le projet'))),
 finn:plan(
  g('Distinguer un semis fragile de ses voisins',v('jardin','Repérer le bac à surveiller sans déplacer les plants'),p('jardin','Comparer l’état des feuilles et l’humidité du sol')),
  g('Mieux documenter l’origine des graines',v('marche','Repérer où comparer les étiquettes de variétés'),p('jardin','Préparer une fiche d’origine sans compléter au hasard les dates')),
  g('Sauver une variété de graines oubliée',v('archives','Chercher où confronter la description de la variété'),p('jardin','Prévoir deux conditions de semis pour ne pas risquer tout le lot'))),
 ines:plan(
  g('Préparer une rencontre sans imposer de sujet',v('place','Repérer un coin où parler sans déranger les passants'),p('place','Formuler une question ouverte à proposer aux voisins')),
  g('Distinguer les accords des désaccords utiles',v('jeux','Observer comment un lieu rend le tour de parole visible'),p('place','Préparer un ordre de discussion qui laisse une place aux objections')),
  g('Faire aboutir la charte de voisinage',p('place','Rédiger une proposition qui distingue les règles et les points ouverts'),v('police','Repérer où demander un avis sur la procédure, sans promettre un accord'))),
 rio:plan(
  g('Délimiter un exercice sans cascade',v('place','Repérer le plat où les passants circulent le moins'),p('place','Repérer une ligne de freinage à pied')),
  g('Trouver un itinéraire pour une première sortie',v('gare','Repérer les bifurcations et les zones à laisser libres'),v('jardin','Vérifier les raccords accessibles depuis la rue')),
  g('Créer un parcours accessible aux débutants',s('access','Vérifier le passage d’un gabarit dans un virage'),p('place','Préparer trois niveaux de parcours qui ne demandent aucune figure'))),
 maya:plan(
  g('Repérer les pièces qui se trient mal',v('consigne','Observer les catégories effectivement acceptées'),p('fabrique','Distinguer les matériaux réutilisables de ceux à écarter')),
  g('Réserver le bon matériau pour chaque usage',v('marche','Comparer les objets récupérables visibles'),p('fabrique','Ébaucher une règle de tri par état plutôt que par apparence')),
  g('Réduire les déchets de la fabrique',s('repair','Apprendre à isoler une panne avant d’écarter une pièce'),p('fabrique','Préparer un parcours de récupération par catégories'))),
 oscar:plan(
  g('Recaler la préparation du premier café',v('boulangerie','Observer quand les clients du matin commencent à arriver'),p('cafe','Réviser l’ordre des préparations courtes')),
  g('Proposer une boisson de céréales à petit prix',v('epicerie','Comparer les formats de céréales disponibles'),p('cafe','Estimer le nombre de portions et le coût par tasse')),
  g('Créer un café abordable pour tous',v('cantine','Observer comment les portions sont annoncées au comptoir'),p('cafe','Préparer une carte courte avec des prix soutenables'))),
 selene:plan(
  g('Dessiner une étoile à partir d’un trajet raté',v('galerie','Observer les lignes que les reflets déforment'),p('observatoire','Esquisser un groupe d’étoiles à partir de ce tracé')),
  g('Éviter que ses constellations éblouissent',v('place','Repérer les enseignes déjà dominantes'),p('observatoire','Comparer deux façons de réduire la lumière vers la rue')),
  g('Créer une carte céleste collective',p('observatoire','Préparer un format où chaque ajout conserve son origine'),v('galerie','Repérer où proposer une première collecte de dessins'))),
 amir:plan(
  g('Trouver la pièce d’usure d’un banc',v('place','Repérer les zones où le mobilier s’abîme le plus'),p('atelier','Dessiner une pièce qu’on pourrait remplacer séparément')),
  g('Donner une deuxième vie à une chute de bois',v('marche','Comparer les longueurs de bois récupérable visibles'),p('atelier','Tracer une coupe qui conserve la plus grande surface utile')),
  g('Fabriquer des bancs réparables',s('access','Étudier comment garder un dégagement suffisant autour d’une assise'),p('atelier','Préparer un assemblage qui laisse changer une latte sans démonter le banc'))),
 tess:plan(
  g('Identifier l’angle qui accélère le vent',v('place','Comparer le ressenti au bord de la place et près d’une façade'),p('observatoire','Reporter les deux directions sur une esquisse')),
  g('Distinguer une rafale d’un vent durable',s('archive','Comparer des relevés recueillis sur des périodes équivalentes'),p('observatoire','Séparer sur sa carte les rafales et les courants réguliers')),
  g('Tracer des chemins à l’abri des rafales',v('belvedere','Vérifier les obstacles qui dévient le vent depuis le toit'),p('observatoire','Préparer un parcours abrité et son itinéraire de repli'))),
 hugo:plan(
  g('Éviter la projection floue sur un mur clair',v('cinema','Observer la taille de l’image et la distance au premier rang'),p('galerie','Comparer deux placements possibles pour le projecteur')),
  g('Écarter une panne avant la séance',s('repair','Vérifier la différence entre un cordon défectueux et un appareil défaillant'),p('galerie','Préparer l’ordre des vérifications avant projection')),
  g('Monter un cinéma itinérant gratuit',v('place','Repérer une surface et des accès qui conviendraient à une séance'),p('galerie','Ébaucher un programme transportable avec solution de repli'))),
 anouk:plan(
  g('Modeler une courbe tirée d’une flaque',v('jardin','Regarder les bords des flaques sans les reproduire à l’identique'),p('atelier','Essayer deux profils de coupelle')),
  g('Garder l’humidité sans noyer les racines',v('jardin','Repérer les contenants où le drainage semble le plus régulier'),p('atelier','Ébaucher deux ouvertures de drainage à comparer')),
  g('Créer des pots qui économisent l’eau',p('atelier','Concevoir deux prototypes avec des volumes de réserve différents'),v('jardin','Repérer un emplacement où demander de comparer les prototypes'))),
 enzo:plan(
  g('Redresser une enseigne qui penche',v('place','Observer les lignes de référence autour de l’enseigne'),p('fabrique','Préparer un réglage qui respecte l’angle de vue de la rue')),
  g('Écarter le faux diagnostic d’un hologramme',s('repair','Apprendre à isoler un connecteur plutôt que changer le module'),p('fabrique','Revoir sa séquence de diagnostic avant commande')),
  g('Rendre les enseignes moins gourmandes',v('electronique','Comparer les caractéristiques des commandes d’éclairage visibles'),p('fabrique','Ébaucher un réglage à faible puissance et son protocole d’essai'))),
 hana:plan(
  g('Repérer un coin fréquenté par les pollinisateurs',v('jardin','Observer les visites aux plantes sans déplacer les insectes'),p('jardin','Noter les moments et les zones où ils reviennent')),
  g('Distinguer les visites des présences durables',s('archive','Comparer des séries de relevés qui couvrent la même période'),p('jardin','Revoir le classement de ses observations par durée')),
  g('Relier les petits habitats du quartier',v('place','Repérer les interruptions entre zones plantées depuis les accès publics'),p('jardin','Esquisser des points de relais en évitant les passages fréquentés'))),
 lucas:plan(
  g('Rendre une voix plus intelligible sans la déformer',v('musique','Écouter comment un espace silencieux change la perception d’une voix'),p('archives','Préparer les réglages à essayer sur une copie de travail')),
  g('Laisser les auteurs choisir ce qu’ils transmettent',v('bibliotheque','Repérer comment les droits de consultation sont affichés'),p('archives','Préparer une distinction entre conservation, écoute et rediffusion')),
  g('Sauvegarder les voix que leurs auteurs veulent transmettre',s('archive','Apprendre à préserver le contexte en comparant deux relevés'),p('archives','Préparer une fiche d’origine et d’autorisation avant chaque sauvegarde'))),
 jade:plan(
  g('Vérifier une arrivée de passerelle',v('gare','Observer où les passants changent de direction'),p('atelier','Reporter le virage sur le plan plutôt que supposer une arrivée droite')),
  g('Préparer une maquette que les voisins peuvent lire',v('place','Repérer les points de vue qui rendent les itinéraires compréhensibles'),p('atelier','Simplifier les repères de la maquette sans enlever les obstacles')),
  g('Relier deux terrasses isolées',p('atelier','Préparer des options de liaison avec leurs accès de part et d’autre'),v('belvedere','Vérifier depuis un accès public si les deux directions sont plausibles'))),
 pavel:plan(
  g('Inventer un problème d’échecs à deux solutions',v('jeux','Observer les ouvertures choisies sans interrompre les joueurs'),p('place','Construire une position dont deux plans restent jouables')),
  g('Apprendre un jeu où ses réflexes ne suffisent pas',v('jeux','Repérer une règle de jeu qu’il ne connaît pas'),p('place','Rejouer mentalement un tour en appliquant cette règle')),
  g('Organiser un tournoi intergénérationnel',v('jeux','Vérifier les types de tables et les contraintes d’espace'),p('place','Préparer des rondes courtes et des places pour regarder sans jouer'))),
 aisha:plan(
  g('Décrire le parfum de la pluie sans nommer la pluie',v('jardin','Relever des contrastes d’odeurs au bord des plantes'),p('marche','Écrire trois accords à partir de sensations plutôt que de noms')),
  g('Trouver un accord que deux personnes perçoivent différemment',v('epicerie','Comparer les familles d’arômes des produits visibles'),p('marche','Préparer deux variantes à présenter séparément')),
  g('Composer un parfum des jardins retrouvés',v('bibliotheque','Repérer comment demander à lire des descriptions de jardins'),p('marche','Composer le plan d’un accord et marquer ses inspirations à confirmer'))),
 nils:plan(
  g('Distinguer une chute de pression du bruit de mesure',v('belvedere','Observer le ciel et le sens du vent au même moment'),p('observatoire','Comparer la tendance à ses mesures précédentes')),
  g('Éviter une fausse alerte en cas de rafale isolée',s('archive','Apprendre à ne pas mélanger une pointe horaire et une moyenne'),p('observatoire','Définir une durée minimale avant de déclencher une alerte')),
  g('Améliorer l’alerte locale des tempêtes',v('place','Repérer les lieux publics où une information serait lisible'),p('observatoire','Préparer des messages séparant veille, alerte et fin d’alerte'))),
 romy:plan(
  g('Écrire un mouvement lisible avec moins de points',v('gare','Observer les rythmes de départ depuis les zones publiques'),p('place','Répéter au sol plusieurs espacements pour un même motif')),
  g('Préparer une répétition annulable en cas de vent',v('belvedere','Observer le sens des rafales depuis l’accès public'),p('place','Définir une chorégraphie de repli qui reste au sol')),
  g('Créer un spectacle sans troubler les oiseaux',v('jardin','Repérer les zones actives avant de choisir un itinéraire'),p('place','Dessiner un ballet qui évite ces zones et garde des plages de silence'))),
 kian:plan(
  g('Préparer un raccord de taxi facile à repérer',v('electronique','Comparer les références des attaches et connecteurs disponibles'),p('fabrique','Ébaucher un panneau d’accès qui permet de distinguer les raccords')),
  g('Faciliter la montée des voyageurs à bord',s('access','Calculer le passage d’un gabarit dans un virage serré'),p('fabrique','Prévoir la largeur utile autour de la porte et du rangement des bagages')),
  g('Faire entrer des taxis volants réparables en service',v('gare','Repérer au terminus un point d’essai sans gêner la circulation existante'),p('fabrique','Préparer les contrôles d’un prototype avant de demander son premier trajet d’essai'))),
 lou:plan(
  g('Identifier une entrée visible depuis la rue',v('gare','Comparer les accès publics sans entrer en zone fermée'),p('gare','Reporter ce qui est visible et ce qui reste inconnu')),
  g('Séparer deux versions du réseau sous la ville',s('archive','Comparer des traces qui portent sur la même période'),v('archives','Repérer où demander des plans anciens autorisés')),
  g('Retrouver les tracés sous Aurora',p('gare','Ébaucher une carte qui signale les sections non confirmées'),v('bibliotheque','Chercher où soumettre son relevé sans présenter les hypothèses comme des faits'))),
 sacha:plan(
  g('Distinguer un défaut de fichier d’un défaut d’affichage',v('cinema','Observer comment le même contraste change sur grand écran'),p('galerie','Préparer une comparaison sans altérer l’original')),
  g('Retrouver une version exploitable sans effacer l’ancienne',v('archives','Repérer où comparer les références de versions'),p('galerie','Préparer une copie de travail et conserver l’état d’origine')),
  g('Sauver une collection d’art devenue illisible',s('archive','Apprendre à ne comparer que des sources dont la mesure concorde'),p('galerie','Dresser un ordre de restauration en signalant les éléments incertains'))),
 emma:plan(
  g('Trouver un motif solaire qui suit une feuille abîmée',v('jardin','Observer le tracé des nervures sur quelques feuilles'),p('atelier','Esquisser un motif qui peut changer de longueur')),
  g('Faire tenir une couture sur une fibre souple',v('vetements','Comparer les reprises visibles sur des pièces existantes'),p('atelier','Préparer deux coutures à tester sous la même tension')),
  g('Installer des auvents sur la place',v('place','Repérer les zones d’ombre manquantes sans bloquer les passages'),p('atelier','Ébaucher des panneaux réparables pour ces zones'))),
 diego:plan(
  g('Choisir un reflet où la tour tient en entier',v('place','Repérer les flaques sans s’avancer dans la circulation'),p('galerie','Comparer deux cadrages possibles à partir de sa position')),
  g('Construire une petite série liée par une heure de lumière',v('observatoire','Observer où la lumière tombe à l’heure choisie'),p('galerie','Préparer l’ordre des prises selon l’orientation')),
  g('Raconter Aurora à travers ses flaques',p('galerie','Ébaucher une suite de vues qui fonctionne même sans pluie le jour prévu'),v('bibliotheque','Repérer où proposer une présentation publique de la série'))),
 alba:plan(
  g('Prévoir un plat qui survit à un ingrédient manquant',v('epicerie','Comparer deux remplacements disponibles'),p('cafe','Estimer ce que chaque variante change au nombre de portions')),
  g('Donner une tâche claire aux bénévoles',v('place','Repérer un point de rassemblement qui laisse le trottoir libre'),p('place','Préparer des tâches courtes qui n’exigent pas toutes le même horaire')),
  g('Organiser une fête où chacun a une place',v('cantine','Observer comment disposer un service sans bloquer les tables'),p('place','Préparer le parcours de la fête, un coin calme et un repli météo'))),
 theo:plan(
  g('Créer une énigme à objets avec plus d’un chemin',v('jeux','Repérer quelles règles les joueurs comprennent sans explication longue'),p('fabrique','Tracer deux suites d’indices qui conduisent à des solutions différentes')),
  g('Rendre un jeu jouable quand un indice manque',v('place','Observer les points publics qui resteront visibles malgré les passants'),p('fabrique','Préparer une façon de récupérer un indice sans arrêter la partie')),
  g('Créer un jeu qui relie les générations',s('access','Apprendre à repérer les points de blocage d’un parcours'),p('fabrique','Préparer deux niveaux d’indices et un essai accessible'))),
 freya:plan(
  g('Retrouver ce que dit une mesure de glace',v('bibliotheque','Repérer où consulter les références de séries anciennes'),p('archives','Noter l’unité et le contexte avant de comparer les chiffres')),
  g('Expliquer un désaccord entre deux relevés',v('observatoire','Repérer les types de mesures que les habitants peuvent comparer'),p('archives','Préparer un exemple de mesures qui ne répondent pas à la même question')),
  g('Rendre l’histoire du climat accessible',p('archives','Ébaucher une frise et séparer les points établis des hypothèses'),v('galerie','Repérer où proposer cette frise avec une version courte'))),
 malik:plan(
  g('Reconnaître deux métaux avant de choisir une pièce',v('marche','Observer les étiquettes des pièces métalliques récupérées'),p('fabrique','Comparer les caractéristiques nécessaires à un support')),
  g('Savoir quand garder une partie intacte du montage',s('repair','Apprendre à vérifier si le défaut suit une pièce ou son raccord'),p('fabrique','Préparer un diagnostic qui évite de remplacer tout le support')),
  g('Renforcer les antennes du quartier',v('belvedere','Observer les supports exposés depuis l’espace public'),p('fabrique','Classer les renforts à examiner avant de proposer une intervention'))),
 cora:plan(
  g('Réparer une veste sans effacer son histoire',v('vetements','Observer les reprises et coutures encore visibles'),p('atelier','Ébaucher une réparation qui conserve la forme d’origine')),
  g('Faire tenir une poche de voyage sans alourdir le vêtement',v('laverie','Observer comment les tissus réagissent au pliage'),p('atelier','Préparer deux angles de pose à comparer sous tension')),
  g('Ouvrir un vestiaire de voyages réparés',v('gare','Repérer où des voyageurs pourraient lire une information sur les reprises'),p('atelier','Préparer un tri par usage et un modèle de fiche de réparation'))),
 ilan:plan(
  g('Repérer une vue d’aube facile à atteindre',v('jardin','Repérer où le parcours est déjà bien éclairé'),p('observatoire','Préparer une description simple du trajet à pied')),
  g('Prévoir un détour sans marches pour sa promenade',s('access','Vérifier comment un virage ou un rétrécissement change l’accessibilité'),p('observatoire','Préparer un trajet de repli pour les passages trop étroits')),
  g('Faire découvrir le ciel à tout le quartier',v('belvedere','Repérer les angles de vue et les limites d’accès du public'),p('observatoire','Préparer une sortie courte et une version pour les matins couverts'))),
 uma:plan(
  g('Formuler une question sur les machines sans dicter la réponse',v('place','Repérer où une discussion à deux ne gênerait pas les autres'),p('archives','Écrire deux formulations qui laissent place au désaccord')),
  g('Distinguer ce qu’un outil fait de ce qu’on lui prête',v('electronique','Observer les fonctions annoncées sur des appareils visibles'),p('archives','Préparer un cas avec une fonction attestée et une hypothèse à vérifier')),
  g('Écrire une charte des technologies choisies',s('archive','S’exercer à séparer des sources dont les contextes ne correspondent pas'),p('archives','Rédiger une proposition avec choix, refus possible et révision des décisions')))
});
