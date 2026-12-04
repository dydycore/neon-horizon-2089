# Néon Horizon · Le seuil

Prototype narratif de promenade 3D : Cindy apparaît dans une avenue inconnue et cherche où, quand et pourquoi. Vue à la première personne, circulation aérienne, 50 personnages, carnet d’enquête, fiches progressives et commandes tactiles. Rendu procédural stylisé, non photoréaliste. La prospective est une fiction informée par des questions sociales, écologiques et philosophiques, pas une prédiction scientifique. Une campagne originale de science-fiction propose désormais une enquête à missions sur l’origine du passage et un dénouement choisi, dont le retour vers l’époque de départ.

## Jouer
ZQSD/WASD ou flèches pour marcher. Glisser sur la vue pour regarder. E pour parler, F pour interagir, M pour le plan, J pour les missions, Tab pour ouvrir l’inventaire et Échap pour fermer. Sur mobile : joystick à gauche et glissement à droite. Le son est facultatif et désactivé au départ.

## Vie du quartier et découvertes
Au premier lancement, les habitants sont déjà répartis selon leurs horaires. Trois petits rendez-vous extérieurs placent six voisins à différents endroits visibles près de l’arrivée ; Kaël et Malik discutent à environ onze à douze mètres, sans attroupement autour de Cindy. Aucun personnage ne commence à moins de cinq mètres de Cindy. Ces rendez-vous font partie des horaires ; ils ne déplacent pas instantanément les habitants d’une sauvegarde existante.

Les 50 habitants ont chacun des horaires décalés, un métier, deux activités professionnelles, un projet, un loisir, des repas, des provisions, un domicile, un ami et des besoins. Ils marchent sur un réseau de trottoirs et de passages de l’avenue. Le travail fait avancer leurs projets et leur expérience. Des rencontres sur place renforcent leurs liens. Les personnes au sommeil restent chez elles (non rendues dans la rue), dans leur appartement visitable ; le sommeil peut rendre une conversation indisponible. Certains personnages concentrés refusent une interruption de travail.

Une journée prend environ 12 minutes à vitesse normale ; le plan propose pause et ×4. Une conversation immobilise son interlocuteur, pas les autres. Les personnages ne prennent pas de décisions autonomes par IA : leur vie suit un moteur de simulation local avec horaires et besoins. Les domiciles et lieux de travail ont des pièces visitables ; les trajets de rue restent piétons et les transitions entre rue, halls et étages utilisent un chargement de pièce. Les transports personnels ne sont pas pilotables.

Seuls les prénoms sont affichés au départ. Les fiches se remplissent avec les réponses effectivement reçues. Métiers, projets et routines ne sont montrés qu’après découverte. Le carnet d’enquête conserve six indices avec leurs degrés de certitude ; des pistes facultatives aident sans révéler tout le scénario. Le reste de l’univers se découvre en parlant.

La sauvegarde locale contient progression du monde, besoins, projets, rencontres, indices et extraits de réponses retenus dans les fiches. Les derniers échanges sont sauvegardés séparément par habitant : au plus 12 messages, 1 600 caractères par message et 8 000 caractères par personne, avec une limite globale de 128 000 caractères. Les secrets reconnaissables sont écartés, sans garantie de reconnaître toute information sensible ; ne saisissez aucun secret dans le jeu. Au retour après une absence, la simulation rattrape au plus une journée simulée ; elle ne tourne pas sur le serveur pendant l’absence. Pas de synchronisation entre appareils. Une erreur de stockage est signalée dans le plan ; effacer les données du navigateur efface la progression. Un bouton d’oubli individuel avec confirmation efface les derniers échanges, la perception des confidences et les citations retenues ; amitié, invitations, catégories découvertes et missions restent intactes. Une réponse en cours ne peut pas restaurer les informations oubliées.

## Rendu et performances
Le quartier comporte façades étagées, fenêtres géométriques chaudes et froides, vitrines, cadres, auvents, mobilier, arbres, passerelles et véhicules aériens. Les habitants ont des visages sculptés, huit coiffures déterministes, plusieurs coupes de vêtements, des accessoires et des silhouettes variables avec membres articulés. Le rendu WebGL ajoute éclairage chaud/froid, matériaux procéduraux de bois, tissu, pierre et verre, brume, sol humide stylisé, ciel et lune ; les halos et la pluie légère sont facultatifs. Les intérieurs disposent de panneaux en relief, fenêtres encastrées, luminaires, mobilier détaillé et parquet dans les logements. Ce sont des illustrations 3D, pas des modèles photoréalistes, du ray tracing ou un moteur de jeu de niveau AAA.

Les réglages proposent Automatique, Détaillée et Économie. La résolution est plafonnée et les modèles simplifiés à distance ; le mode automatique réduit le budget quand la cadence baisse. Le mode de compatibilité Canvas reste utilisable sans WebGL, avec éclairage simplifié et sans les effets de shader. Son tampon de profondeur par pixel corrige les erreurs de superposition des sols et du mobilier ; il réutilise une image statique lorsque la caméra ne bouge pas. Sa résolution est plafonnée à 960 pixels de large et 480 000 pixels, puis réduite en mode Économie ou quand la cadence baisse. Les performances dépendent de l’appareil et de l’accélération graphique. Les commandes restent identiques et ces réglages ne modifient pas la progression.

## Dialogues et confidentialité
Sans secret configuré, le mode démonstration répond avec des textes préécrits. Il ne prétend pas utiliser OpenAI. L’historique récent est conservé localement, dans les limites décrites ci-dessus, y compris après rechargement. Aucun suivi analytique n’est intégré.

L’intégration OpenAI utilise `OPENAI_API_KEY` comme secret de l’environnement serveur, et éventuellement `OPENAI_MODEL`. Ne jamais mettre la clé dans le HTML, le navigateur, le dépôt Git ou un message ChatGPT. Pour Sites, utiliser le plugin OpenAI Developers et sa procédure de clé approuvée, puis la configuration de secret Sites après confirmation de l’utilisateur. Les API OpenAI sont facturées séparément de ChatGPT. La connexion a été validée sur le site privé ; les tests automatisés n’utilisent que des clés fictives et des réponses simulées.

Le serveur authentifie les requêtes réelles par l’identité fournie par Sites, limite la longueur des messages et le nombre de requêtes dans chaque instance. Cette limite en mémoire n’est pas une garantie de plafond global : garder le site privé et définir aussi un budget et des limites sur le projet OpenAI. Les messages sont transmis à OpenAI uniquement en mode connecté. Le serveur ne conserve pas les conversations ; leur reprise récente est locale au navigateur choisi.

## Construire et vérifier
Node 20+ ; aucune dépendance de rendu.
- `node scripts/build.mjs`
- `node --test tests/*.test.mjs`
- `npm run dev`

La publication utilise le Worker autonome `dist/server/index.js` et le manifeste `.openai/hosting.json`. Les fichiers `public/`, `simulation.mjs`, `lore.mjs`, `characters.mjs` et `server.mjs` sont les sources éditables. La construction intègre dix-huit assets dans le Worker. Les tests de simulation couvrent les 50 habitants, les trajets, la progression, les sauvegardes, les pauses et le rattrapage limité.

## Bâtiments, intérieurs et missions
Chaque tour dessinée de l’avenue a une porte cyan, un hall et un ascenseur. F entre ou examine, E parle, J ouvre les missions. Le plan propose un répertoire des bâtiments et un trajet rapide vers leurs portes. Les lieux de travail et 50 appartements sont des pièces 3D procédurales séparées, pas une simulation continue de tous les étages et couloirs d’une métropole. Une seule pièce est chargée à la fois. Une sortie permanente évite de rester bloqué.

La campagne sauvegarde ses missions, preuves, choix et dénouement localement, sans clé API. Les bornes offrent une alternative aux personnages indisponibles. Les réponses de conversation restent en démonstration tant que l’API n’est pas connectée.

Huit vrais modèles OBJ Quaternius du Cyberpunk Game Kit sont inclus et convertis en maillages colorés locaux : écrans, levier, coffre, carte, cuves, rail et panneau. Ils sont CC0 ; les sources, la licence et les sommes de contrôle sont dans assets/source/quaternius-cyberpunk. Les crédits sont accessibles dans Aide. Aucun élément de Cyberpunk 2077 n’a été repris. La direction visuelle reprend des codes généraux de science-fiction urbaine, pas des personnages, lieux ou assets protégés de ce jeu.

## Vies quotidiennes et mémoire de conversation
La population fictive couvre de jeunes adultes et des personnes plus âgées, de 18 à 84 ans. Les modèles ont variations de cheveux et détails liés à l’âge ; les âges ne sont pas affichés au-dessus des personnages. Repas, sommeil, travail et loisirs continuent. Deux pauses d’hygiène quotidiennes à domicile sont simulées, avec besoin de toilettes borné et sauvegardé ; elles suivent les horaires, pas un déclenchement d’urgence. Les toilettes sont présentes physiquement dans chaque salle d’eau. Les actes intimes restent hors champ. Cindy peut interagir avec les repas, le repos, l’eau, l’hygiène et les toilettes : ces gestes modifient ses jauges, sans animation corporelle réaliste ni système médical.

Les 50 dialogues IA ont des directions individuelles de raisonnement, expertise, limites, langage et tempérament. Les réponses privilégient une ou deux phrases courtes, avec des détails seulement sur demande ; leur plafond est de 160 tokens par échange ordinaire et 240 pour une explication explicitement détaillée. Une objection, une appréciation ou une difficulté exprimée modulent le ton selon le personnage. Ce sont des consignes narratives, pas des scores de QI ni un état psychologique autonome ; aucune nouvelle humeur persistante n’est inventée.

Chaque PNJ conserve séparément un petit état de ce qu’il a entendu sur l’origine déclarée de Cindy. Ce résumé est local, borné et sans texte libre ; il n’est pas partagé automatiquement avec les autres habitants. Les messages récents et ce résumé alimentent aussi les dialogues OpenAI. L’apparence ancienne ne prouve pas un voyage temporel ; les réactions restent individualisées et les secrets narratifs progressifs.

## Étages, lieux de vie et invitations
Les 43 tours affichent des enseignes projetées à leur entrée à moins de 30 mètres, avec les noms exacts des lieux publics qu’elles abritent. Quatre panneaux au plus sur ordinateur, deux sur petit écran ; ils évitent les grandes zones d’interface et sont masqués derrière les volumes des bâtiments. La carte donne aussi les lieux proches en texte. Les nouveaux panneaux ne dévoilent ni appartements ni identités d’habitants et ne montrent les lieux privés qu’après invitation. Il s’agit de panneaux 2D ancrés dans la scène, pas de lettres modélisées en 3D ; l’occultation ne couvre pas chaque détail décoratif.

Les 43 tours ont des niveaux numérotés, une cabine d’ascenseur 3D et des paliers praticables jusqu’au dernier étage. La commande d’étage déclenche un bref trajet simulé puis ouvre le palier sélectionné. Les portes rejoignent les espaces du niveau. Ce n’est pas une cage d’ascenseur physique parcourue en continu. Quatre plans de hall, six plans d’appartement et des variations de mobilier limitent la répétition ; les volumes restent procéduraux et partagent certains éléments.

Les 27 lieux publics de routine et de service incluent désormais cantine, boulangerie, sport, cinéma, musique, arcade, bibliothèque, laverie, hôpital, belvédère, épicerie, école, poste de police, électronique, vêtements, consigne et comptoir de revente, en plus des lieux d’origine. Ils possèdent leurs équipements 3D et sont réellement fréquentés par des habitants pendant leur journée. S’ajoutent le laboratoire d’enquête et trois lieux privés sur invitation, ainsi que les 50 logements et les halls.

Les appartements ne sont plus librement accessibles. L’amitié fictionnelle évolue séparément pour chaque habitant avec les échanges ; une invitation exige une demande explicite et une familiarité suffisante. Les refus respectueux ne sont pas pénalisés. Des propos hostiles peuvent retirer une permission ; la confiance se répare par d’autres conversations. Les textes produits par l’IA ne peuvent pas déverrouiller une porte. Une ancienne visite sauvegardée ne donne aucune autorisation. Ces règles restent un système de jeu local, pas une sécurité multiutilisateur ou un moteur psychologique.

Quatre mini-jeux fonctionnent sans API : panier sous budget fictif, circuit lumineux à réparer, mémoire de signaux et questionnaire scolaire. Le studio permet de composer huit pulsations audibles. Le cinéma propose des courts récits textuels, pas des vidéos ; le vestiaire présente des matières sans changer l’avatar. L’hôpital et le poste de police offrent des accueils et interactions fictifs, sans consultation médicale ni signalement réel. Les autres gestes du quotidien sont des choix et interactions de jeu, pas des services du monde réel.

Le paramètre ?qa=1 ouvre une session de test isolée dans sessionStorage. Elle ne lit ni ne modifie la sauvegarde principale localStorage, et affiche une bannière explicite. Les dialogues récents, compteurs d’amitié, invitations et faits bornés survivent au rechargement dans le stockage choisi. Le mode de test ne lit jamais la sauvegarde principale.

La passe graphique a été contrôlée par rendus hors écran des vrais shaders OpenGL ES et des vrais maillages, ainsi que par le moteur logiciel sans navigateur. Ces mesures de CPU et captures ne démontrent pas une cadence GPU ou mobile particulière. La validation interactive du mode de compatibilité dans le navigateur couvre les enseignes, deux immeubles et leurs destinations, les accès privés, les achats, les besoins et le sommeil. Elle ne garantit pas les performances d’un autre appareil.

## Subsister pendant l’enquête
Une nouvelle partie commence sans crédit fictif, avec un petit kit de secours comprenant deux portions d’eau, deux pains et un fruit. Cinq jauges mesurent repas, eau, énergie, confort des toilettes et hygiène ; 100 signifie une bonne réserve. Elles baissent pendant l’exploration active, pas pendant les dialogues, menus, pause ou absence. Un besoin faible réduit la vitesse à 85 %, puis 70 % au minimum. Il n’y a ni mort automatique ni perte de mission.

Le Comptoir d’une épicerie, du marché, de la boulangerie, de la cantine ou du café vend les produits réellement proposés sur place : eau 1, pain 2, fruits 3, soupe 4, repas 6 crédits fictifs. Acheter place une portion dans le sac ; la consommer est une seconde action qui modifie les jauges. Le défi du panier reste un mini-jeu distinct et ne donne pas gratuitement les produits achetés. Aucun paiement réel ni appel IA n’intervient.

La Place des possibles abrite un refuge accessible sans invitation : accueil solidaire, repas de secours, fontaine, sanitaires, hygiène et sommeil de six heures. Le repos de trente minutes et le sommeil font avancer l’horloge du quartier, même si l’action est choisie pendant une pause, puis rétablissent le réglage de pause. Les appartements invités permettent aussi de dormir. Un tri de pièces de 45 minutes à l’atelier ou à la fabrique rapporte six crédits fictifs, avec 120 minutes vécues avant un autre service. Il n’y a plus d’allocation automatique : les crédits déjà présents dans une sauvegarde ne sont pas retirés. Ces services sont des interactions textuelles avec effets sur l’état du jeu, pas des animations complètes de travail ou de sommeil.

Les enseignes indiquent désormais l’étage du lieu. À chaque porte, une liste nommée propose l’ascenseur puis l’entrée dans la vraie pièce choisie. Les 43 bâtiments possèdent leurs propres niveaux et boutons numérotés, de 4 à 24 étages. Les titres des étages privilégient leurs services réels plutôt que des thèmes génériques. Les invitations sont revérifiées au départ et à l’arrivée.

## Services, horaires et personnel
Les 30 lieux avec accueil humain ont des permanences parmi les 50 habitants existants. Les métiers principaux sont conservés et certains blocs de travail servent à une permanence secondaire explicite. Les horaires sont prévus ; « accueil ouvert » exige un travailleur réellement arrivé, dans la pièce rendue et libre. Les retards, trajets ou conversations peuvent rendre le guichet momentanément indisponible. Le cinéma et plusieurs autres lieux bénéficient de relèves. L’hôpital propose un accueil bénévole d’orientation, sans inventer de qualification médicale, et le poste de quartier un accueil de médiation/objets trouvés.

Les noms présents, horaires et états apparaissent dans les menus des lieux. Les ventes, achats, travaux et activités encadrées sont revérifiés au clic, même après un changement de pièce ou de disponibilité. Les locaux publics, preuves de campagne et services essentiels restent accessibles ; les logements et trois lieux privés gardent leur contrôle par invitation. La consigne est un automate disponible en permanence, sans faux employé.

## Récupération et inventaire
Dix points de rue proposent des objets 3D ramassables avec F à moins de 2,8 mètres : canettes, bouteilles, métal, composants et deux bijoux fictifs issus de bacs de dons. Une collecte prend trois minutes simulées. Les contenants et matériaux reviennent au plus une fois par journée vécue ; les bijoux ne se récupèrent qu’une fois par sauvegarde. Les quantités sont bornées et persistées.

L’inventaire Tab montre les provisions, objets, jauges et crédits. Les contenants rapportent un ou deux crédits dans la Consigne circulaire ou aux bornes de la gare, du marché et de l’épicerie. Le Comptoir des trouvailles reprend métal, composants et bijoux à prix affichés, uniquement quand son accueil est présent. Il s’agit de revente fictionnelle, sans prêt, carte ou argent réel. Toute vente retire effectivement l’objet. La migration v1 vers v2 conserve les acquis et n’applique le départ à zéro qu’aux nouvelles parties.

## Échanges entre voisins
Les proches peuvent échanger des répliques écrites sur leurs intérêts communs s’ils se croisent dans la même scène. Une seule bulle à la fois, alternance de deux ou trois répliques courtes, délai entre les échanges, interruption à la séparation, pendant une conversation avec Cindy, un menu ou une pause. Le libellé « Échange simulé » distingue ces phrases du dialogue IA libre. Aucun appel automatique et aucune confidence du joueur ne sont utilisés.

## Vérification de cette extension
Tests automatisés isolés : migration des parties, collecte/consigne/revente, accès, horaires et présence réelle du personnel sur trois journées de déplacements, contrôle des menus périmés, primitives/collisions des nouvelles salles. Rendus OpenGL ES hors écran des vrais maillages pour consigne, comptoir de revente et hôpital, sans erreur graphique. Ces rendus ne sont pas des captures interactives du navigateur. La nouvelle passe navigateur/IA a été suspendue pour ne pas interférer avec l’onglet utilisé par la joueuse ; elle n’est pas annoncée comme validée.

## Vie visible et activités reprises (version 9)
La présentation utilise une horloge cohérente avec pause et vitesse ×4. Les orientations sont conservées séparément des copies de rendu intérieur : les habitants peuvent se tourner vers Cindy et vers un voisin sans rester bloqués à un angle intermédiaire. Les enseignes évitent la zone de la bulle active.

Les échanges ambiants peuvent immobiliser brièvement deux proches disponibles, avec gestes de parole et d’écoute. Travail, sommeil, hygiène, conversations avec Cindy et changement de routine interrompent ce mécanisme. Il est borné, non sauvegardé et sans appel IA. Il ne simule pas des décisions autonomes ni des confidences propagées.

Café et cantine comportent des places assises liées au mobilier et des postes de service. La bibliothèque propose lecture assise ou debout avec livre ; l’atelier propose travail assis et réparation à l’outil. Les sièges sont attribués sans duplication et les personnes en surnombre restent dans la circulation libre. Les animations ont des variantes simplifiées pour les machines modestes. L’installation dans la pièce reste immédiate : il n’y a pas encore de cheminement continu depuis la porte jusqu’à la chaise ni de transition physique entre rue et étage.

Les tentatives de panier, circuit, mémoire, quiz et musique sont sauvegardées localement. Une fenêtre Reprendre / Recommencer permet de récupérer une activité interrompue, y compris après fermeture d’un accueil ou rechargement. Les résultats sont consultables sans créditer une victoire deux fois. Ces mini-jeux restent des fenêtres 2D et n’ajoutent pas de gains économiques ; les achats et travaux conservent leurs règles distinctes.

Validation : suite automatisée complète, rendu navigateur en session de test sans clé, arrivée et bulle réelle, cantine avec habitants assis et personnel au comptoir, changement de routine observé, navigation autour des tables et reprise d’un panier après rechargement jusqu’à la réussite. Les quarts et la présence des employés sont contrôlés automatiquement sur une journée. Aucun nouveau test de dialogue OpenAI n’a été effectué pour cette passe ; la configuration serveur n’est pas modifiée.

## Version 10 — objets manipulables et cadeaux situés

Trois objets réels de la scène disposent maintenant d'une interaction rapprochée (F, rayon 2,8 m). Le bouton **Objets du lieu** indique leur présence et oriente le regard, sans déplacer automatiquement le joueur.

- Atelier : diagnostiquer, remettre le connecteur puis tester une lampe d'essai fictive. Les mauvais choix ne consomment rien. La lampe reste allumée après réussite et un composant de réemploi rejoint le sac une seule fois ; il peut être revendu selon les règles existantes.
- Jardin : entretenir le bac partagé puis récolter une portion de fruits mûrs. Une seule récolte, sans promesse de repousse simulée. Le bac conserve un état visuel récolté.
- Bibliothèque : ouvrir et lire deux pages originales de fiction sur le quartier. Pages relisibles, aucun indice de campagne ni récompense matérielle.

Élio, Tao, Finn, Iris et Kaël peuvent donner chacun un objet adapté à leur personnalité, une seule fois, en fonction d'une relation individuelle assez établie. Le bouton indique un **échange simulé**, distinct d'un appel IA. Une demande précoce reçoit un refus sans pénalité ; un sac plein conserve la possibilité de revenir. Les paroles libres de l'IA ne créent pas d'objets. Aucun autre habitant ne donne d'objet dans cette version.

La sauvegarde navigateur v1/v2 et tous les anciens soldes/objets sont conservés. Deux petites listes bornées sont ajoutées à l'état de survie : progression de trois objets et cinq cadeaux déjà réclamés. La progression et les récompenses sont vérifiées à chaque clic (lieu, distance, étape, personnage actif et relation). Pas de nouveau secret, transfert privé, paiement réel ni appel IA automatique.

Détails 3D originaux : lampe articulée, joints, outils et composant sur l'établi ; irrigation, fruits, arrosoir et étiquettes du bac ; pages, reliure et lecteur de bibliothèque. Les états changent le dessin de l'objet sans déplacer les meubles, les stations des habitants ou les sorties. Le rendu reste stylisé et procédural, pas photoréaliste ; ces trois interactions sont pilotées par choix dans un panneau, pas par une simulation physique des mains.

Vérification de cette version : tests unitaires/intégration de proximité, réponses erronées, double clic, contrôle périmé, sac plein, dons conditionnels, relecture, migration et états géométriques. En navigateur de test isolé : visite de l'atelier par son entrée et ascenseur, approche à pied, diagnostic erroné puis réparation complète ; composant conservé après rechargement ; arrosage/récolte au jardin et changement visuel du bac ; refus initial de Kaël puis cadeau réel après cinq échanges démo et désactivation de la répétition. Bibliothèque et quatre autres donateurs couverts automatiquement, pas inspectés manuellement dans cette passe. Aucun nouveau test OpenAI réel. Les contrôles préexistants de campagne, accès privés, horaires et vie visible continuent de passer.

## Version 11 — lieux reconnaissables et meubles proportionnés

Sept intérieurs sont recomposés : hôpital, épicerie, école, café, cantine, bibliothèque et atelier. Ils ont des plafonds, sols, éclairages, zones et silhouettes de mobilier propres, et trois panneaux lisibles ancrés dans la scène. Les lits médicaux ont des roulettes, barrières, moniteurs et perfusions ; l'épicerie des rayons, caisses, fruits et meubles froids ; l'école des tables d'étude, tableau, livres et matériel de découverte ; le café une machine, des tasses et une vitrine ; la cantine une ligne de service, des casseroles et une hotte. Bibliothèque et atelier ont des meubles détaillés adaptés à leurs activités. Les grands lits et établis surélevés sont ramenés à des proportions humaines.

L'ancien kiosque central identique et l'ajout automatique de télévision/coffre/levier sont supprimés. Les services des sept lieux se prennent près du vrai meuble ; leur bouton d'accès reste disponible. Les autres lieux reçoivent surtout des enveloppes et détails ciblés, sans prétendre que chaque pièce est entièrement redessinée. Deux modèles Quaternius CC0 déjà présents sont replacés sur des supports précis à l'atelier et à l'électronique. Aucun nouveau pack tiers n'a été intégré : les recherches officielles Kenney et Quaternius ont rencontré des téléchargements indisponibles, documentés dans les sources du projet.

La géométrie originale reste stylisée, sans textures photographiques ni simulation physique de tous les accessoires. La circulation, les étages, invitations, missions, horaires, objets manipulables et sauvegardes sont conservés. Les sept pièces prioritaires utilisent environ 3 510 à 7 812 triangles, modèles inclus ; aucune nouvelle dépendance réseau.

Validation : 280 tests automatisés, incluant parcours par grille avec rayon joueur, stations d'habitants, différences de géométrie indépendantes des couleurs, supports réels des modèles, limites de mémoire, états d'objets et migrations. Contrôle visuel en navigateur isolé des sept lieux, entrée/ascenseur, approche de l'établi et réparation complète, puis approche du comptoir de cantine avec Alba présente et ouverture de la boutique. Le navigateur de contrôle utilise le rendu de compatibilité ; le rendu WebGL sur un appareil accéléré n'est pas validé par cette passe. Aucun appel OpenAI réel ni modification du secret serveur.


## Version 12 — activités, souvenirs et reprise

- Quatre activités à trois étapes : cuisine (recettes pain ou pain + fruit), tri (+6 crédits), radio (un composant contre +10 crédits), jardin (une eau et maturation de 120 minutes vécues, puis deux fruits). Les répétitions ont un délai vécu, ne progressent pas hors session et respectent accueil, proximité, ressources et plafond du sac. La cuisine est aussi proposée dans les 50 cuisines privées après invitation. Les anciens objets uniques et dons ne sont pas réinitialisés.
- Les postes ont des détails visibles liés à leurs étapes : plateau, bacs de tri, radio et plants. Les interactions restent des choix dans un panneau ; pas de physique libre des mains.
- Navigation intérieure de présentation : entrée, marche, installation, activité, sortie ; déplacements bornés autour des meubles, files de départ, pauses et conversations. 52 postes de sept lieux, ainsi que 30 arrivées et départs simultanés, sont couverts automatiquement. Les habitants présents avant l’entrée sont déjà installés. La simulation canonique et la sauvegarde ne sont pas réécrites par cette animation. Le passage entre rue, étages et pièces reste discret.
- Souvenirs d’actions structurés : seuls les habitants actifs, proches dans la même pièce, présents au résultat reçoivent un souvenir. Six souvenirs par habitant, trois dans son contexte de dialogue ; aucune confidence ni mémoire d’un tiers n’est transmise. Le tri puis la radio ouvrent une piste facultative vers le relevé de maintenance déjà autorisé par la campagne. Pas de bonus automatique d’amitié, d’invitation ou d’indice principal.
- Export JSON avec ou sans conversations/citations/perceptions, validation bornée à 4 Mio, aperçu et confirmation avant import, copie de secours locale vérifiée, restauration et position de reprise. Les permissions et collisions sont revérifiées au chargement. Les fichiers ne sont ni synchronisés ni envoyés au serveur. Le mode QA emploie exclusivement le stockage de l’onglet.

Validation : 347 tests réussis avant publication, build Worker autonome, contrôles API simulés de scoping des souvenirs. Dans le navigateur cloud isolé : cuisine complète (deux pains retirés, un repas ajouté, délai affiché), export réel puis réimport avec confirmation/rechargement, inventaire/lieu/journal conservés. Alba présente puis comptoir fermé suivant horaire ; Véga observée au seuil puis une activité assise visible. Le trajet complet continu n’a pas été filmé ; il est couvert par tests de navigation. Le navigateur a utilisé le rendu de compatibilité, environ 31–35 images/s dans cette scène : mesure locale, pas garantie ni validation WebGL. Aucun appel OpenAI payant ni modification du secret pendant cette passe. Les graphismes restent procéduraux stylisés, sans rendu photoréaliste ni nouveaux assets PBR.

Étapes suivantes : enrichir les animations de manipulation et rencontres, davantage d’activités spatiales et de conséquences dans les missions, puis un essai graphique GPU vérifiable. Aucune prétention de jeu AAA ou de six axes totalement achevés.

## Version 14 — journées personnelles et conséquences visibles

Les horaires obligatoires restent distincts du temps libre : travail, repas principal, sommeil et hygiène ne sont pas remplacés par les nouvelles sorties. Le temps libre suit un cycle déterministe de quatre jours, inspiré des passions et valeurs déjà écrites pour chaque habitant. Les moments personnels à domicile et rendez-vous utilisent le graphe de relations canonique, sans partager les confidences de Cindy. Il ne s’agit pas d’un agent autonome inventant toute sa vie.

Des choix déjà présents dans l’enquête ont des effets concrets, dérivés de la campagne validée : parcelle spontanée ou mosaïque au jardin, mur volontairement vide ou deux reconstructions distinguées dans la galerie, table calme ou carnet de récits facultatifs au café. Le carnet de mission indique ces changements et permet de rejoindre le bâtiment correspondant. Les effets ne donnent pas aux habitants une connaissance automatique des choix privés.

La route collective réduit temporairement les seuls éclairages décoratifs hauts des façades ; services essentiels, éclairage des pièces et lampadaires restent inchangés. Le souvenir choisi au marché est ajouté une seule fois au sac, y compris pour une ancienne partie ayant déjà fait ce choix. C’est un objet de récit sans consommation ni valeur de revente. Les soldes, provisions, dons et réparations précédents restent conservés.

Validation visuelle isolée effectuée sur les trois variantes mosaïque, deux reconstructions et carnet facultatif, avec approche à pied et interaction F. Ascenseurs vers galerie et café vérifiés. Souvenir unique, ancien solde de 237 crédits, provisions et réparation conservés après rechargement et export réel. Rendu de compatibilité observé autour de 32–37 images/s dans ces pièces ; ce n’est ni une mesure GPU/WebGL ni une garantie de performance sur d’autres appareils. Aucun appel OpenAI payant pour ces contrôles locaux.

Le module expérimental `street-transitions.js` n’est pas activé ni inclus dans les assets du jeu. Les passages complets entre rue, porte et pièce restent à intégrer avec réservation des seuils et transfert unique de la présentation intérieure. Ne pas déduire une fonctionnalité publiée de la seule présence de ce prototype dans les sources.

Circulation : vitesses individuelles, voies latérales variées, deux sens dans la largeur des passages piétons, dépassements et contrôle continu des corps (marcheurs et personnes arrêtées). Les pieds s’arrêtent visuellement lorsqu’un passage est cédé. Sur huit journées simulées, les 50 habitants atteignent leur repas chaque jour ; séparation minimale de 0,61 m, aucun contact sous 0,55 m et attente individuelle maximale d’une seconde dans ce scénario. Les cas isolés de contre-flux, voisin en conversation, douze piétons denses et anciennes superpositions sont couverts. Ce résultat ne garantit pas tous les scénarios possibles, ne concerne pas le prototype de seuils inactif, et n’interdit pas qu’une courte file naturelle existe.

## Version 15 — supports futurs et passages de portes

La bibliothèque devient la Mnémothèque des voix. Les livres et cahiers 3D ont été remplacés par des docks de cartouches hexagonales, cadres prismatiques à couches lumineuses et ardoises photoniques. Le café reçoit des tables facettées et colonnes d’infusion ; son choix de récit déploie une ardoise plutôt qu’un carnet de papier. Les anciens identifiants de lieux, étapes, récompenses et sauvegardes restent inchangés. Le vocabulaire des habitants, l’interface et les indications de lecture concordent, sans prétendre que ces supports lisent les pensées. Géométrie originale stylisée, pas de texture photographique nouvelle ni de nouveau modèle tiers téléchargé.

Les habitants en lecture manipulent un cadre prismatique. Certains loisirs canoniques déclenchent maintenant dessin au stylet, musique sur lames ou observation attentive : 35 libellés, 26 habitants dans leurs routines actuelles. Les stations de travail, marche et conversations restent prioritaires. L’instrument n’émet pas de son.

Le module de passage rue/porte est désormais activé. Une seule présentation possède un personnage à la fois. Les seuils sont réservés, les arrivées rejoignent la porte réelle ; dans la pièce observée, un départ doit atteindre la sortie avant de réapparaître dehors. Les trajets entre étages non observés restent implicites. Les employés en transit n’ouvrent pas un comptoir. Les anciennes superpositions peuvent se séparer progressivement, sans déplacer l’état canonique ni téléporter les corps.

Validation automatique : 502 tests, dont parcours rue/porte/poste/sortie, 2 000 frames à vitesse 4, pause/conversation, séparation, sauvegardes et noms/floors/lecture migrée. La paire initialement trop proche s’écarte en une frame bornée ; minimum ultérieur du scénario de stress 0,64745 m. Les résultats ne garantissent pas tous les croisements possibles. Les 306 contrats de navigation/actions intérieures comparés restent identiques ; Mnémothèque : 508 primitives, 7 458 triangles. Aucun secret n’est modifié ou intégré au navigateur.

QA visuelle locale en session isolée : Mnémothèque identifiée, marche jusqu’au lecteur, manipulation de l’index puis fragment, rechargement avec lecture accomplie et solde de test 237 préservés. Ada observée approchant la porte du café, retrouvée assise au niveau 3, puis quittant son poste ; le trajet complet n’a pas été filmé sans interruption. Le navigateur utilise le rendu de compatibilité (observations ponctuelles environ 30–60 images/s selon vue), pas un test WebGL. Aucune nouvelle conversation OpenAI payante ; les prompts ont seulement été vérifiés par tests locaux. Les 675 halls/paliers du catalogue réel sont sous 500 primitives (maximum 499).

## Version 19 — volumes distincts et actions dans la scène

Quatre lieux changent réellement de dimensions et de disposition : café compact 12 × 14 m avec comptoir en L ; hôpital 18 × 22 m avec deux salles de soins cloisonnées ; atelier 18 × 16 m sous 6 m de hauteur ; Mnémothèque 14 × 22 m avec alcôves. Le mobilier garde son échelle humaine. Les 294 autres contrats de pièce de la matrice de comparaison restent strictement inchangés, y compris leur géométrie ; il ne s’agit donc pas d’une refonte de tous les lieux.

La sélection intérieure privilégie l’objet proche regardé, avec contrôle de portée et d’obstacles et un petit repère visuel. F revalide la position avant d’agir. Boire, utiliser les sanitaires et s’asseoir sur une place disponible ne demandent plus de panneau de confirmation intermédiaire ; les activités à choix conservent leur panneau. Cinq équipements physiques complètent les services existants : eau et sanitaires au café et à la Mnémothèque, sanitaires à l’hôpital. Aucune permission de service n’est inventée ; les droits d’accès privés et les coûts existants restent identiques.

La navigation est vérifiée avec le rayon du joueur, les approches de chaque poste, les stations des habitants, les indices et les sorties. Une ancienne position devenue extérieure au petit café est rétablie à un point sûr sans effacer crédits ou progression. Les meshes restent entre 5 556 et 7 440 triangles pour ces quatre salles, avec au plus 3,8 % d’augmentation sur l’une d’elles. La sélection n’ajoute ni réseau ni géométrie dynamique lourde.

QA visuelle en navigateur local isolé : quatre entrées et leurs étages, quatre volumes, marche dans les allées, eau puis sanitaires au café avec jauges à 100, fermeture/rechargement avec 237 crédits conservés, lampe déjà réparée toujours reconnue à l’atelier, sélection et lecture du cadre de la Mnémothèque. Aucun appel OpenAI effectué. Ce navigateur utilise le rendu de compatibilité, pas un GPU validé sur le PC de Cindy. Les formes restent stylisées et procédurales ; aucune nouvelle texture photographique ni modèle tiers n’est ajouté ici. Le ralentissement signalé sur son ordinateur reste à confirmer avec son diagnostic local.


## Horaires des portes — incrément après v19

Les pièces publiques et privées suivent désormais les plages d'ouverture prévues de leur lieu. Un employé en trajet ou occupé ferme seulement le guichet, pas la porte pendant les horaires. Les pièces fermées ne sont plus accessibles par l'entrée, le palier, l'ascenseur, un itinéraire guidé ni une ancienne position sauvegardée. Les panneaux distinguent le lieu fermé de l'accueil indisponible et affichent les horaires. Le refuge de la Place des possibles et la Consigne circulaire restent explicitement accessibles 24 h/24, sans ouvrir artificiellement leurs guichets.

Si l'heure de fermeture arrive pendant une visite, le joueur peut marcher vers la sortie, prendre le palier ou sortir directement. Les nouvelles actions sur place, y compris les bornes d'enquête et équipements autonomes du lieu fermé, sont refusées; les provisions du sac restent utilisables. Au chargement dans une pièce désormais fermée, la reprise se fait dehors sans effacer crédits ni progression. Les invitations des logements restent indépendantes et obligatoires. Aucun changement de sauvegarde ou de secret serveur.

### Vie sociale autonome

Les échanges de quartier sont choisis à partir de la présence, du trajet, de l’activité,
des besoins, du tempérament et des rencontres passées. Ils se déroulent à Aurora sans
attendre la joueuse, même dans un autre lieu. Leur état ne réécrit ni les horaires,
ni les trajectoires, ni les indices, ni les conversations directes de Cindy.
Les liaisons évoluent après les échanges terminés; une réponse polie mais pressée
n’ajoute pas de proximité. Les bulles alternent entre interlocuteurs visibles,
sans surcharger l’écran. Aucun appel réseau n’est fait pour cette simulation.
Les liens sociaux sont inclus dans les exports de sauvegarde, sans phrases privées.
Les anciennes sauvegardes restent valides et l’écoute reprend en jouant : les
dialogues de voisinage ne sont pas rejoués pendant que le jeu est fermé.

### Histoires et observatoire

Trois fils se croisent dans six lieux publics. Le stade d’un fil se calcule selon
l’heure du quartier et un quart préexistant; il ne dépend pas d’une visite de
Cindy. Les objets ambrés évoluent, les témoins ne voient pas tous la même chose,
et les traces finales restent inspectables. Deux traces finales suffisent à
recouper une histoire, sans progression obligatoire ni modification de la
mission principale. Une note publique éventuelle apparaît à la prochaine
tournée d’affichage, le lendemain matin dans le jeu.

L’Observatoire est une vue séparée du carnet de Cindy : il affiche les tours de
parole effectivement produits, même loin d’elle, et différencie une conversation
terminée d’un échange interrompu. Il garde les 1 200 échanges les plus récents
en local, avec filtres par interlocuteurs, lieu, jour et texte et export TXT.
Il ne conserve pas les conversations de Cindy dans cette vue. Fermé ou en
pause, le jeu ne génère pas de conversations rétroactives.

### The God, régisseur de la ville

Cinquante habitants ont un budget fictif, des besoins et un garde-manger. Le
régisseur choisit les petites décisions à partir de leur situation et les ouvre
uniquement dans un créneau cohérent. Le salaire passe de la caisse commune au
portefeuille; les achats font le trajet inverse. Manger consomme une portion;
aucun portefeuille ni inventaire ne peut descendre sous zéro. Un habitant à
court de fonds peut se rendre au refuge, qui ne crée pas de crédits.

Au chantier public, le régisseur vérifie présence, créneau libre, autorisation
et matériel avant d’accepter la réservation, l’ossature puis le toit. Les trois
petites maisons apparaissent dans la rue pendant leur construction. Les quarts
prévus ne sont pas changés; seules certaines courses, pauses-repas et activités
libres sont adaptées. L’onglet « The God » montre les intentions fictives, le
budget et les dernières décisions. La simulation est locale et n’envoie ni
pensées ni discussions entre habitants à un service externe.

### Relations, achats et budget d’appels

Des habitants sont déjà ensemble; d’autres se fréquentent après plusieurs
rencontres réellement terminées et une proposition mutuelle. Rien ne se
débloque après un simple achat. Les commerçants peuvent parler à un client
proche après une transaction vérifiée; ces paroles ne prélèvent pas d’argent.
« The God » affiche l’envie actuelle de sociabiliser, les liens et leur rythme.
Les personnages réservés parlent moins et personne n’est forcé de se mettre
en couple. Le jeu ne rattrape plus l’absence à la réouverture.

OpenAI sert aux échanges directs et à la reformulation occasionnelle de
répliques ordinaires entre PNJ lorsque la clé du site est disponible. Les actes,
les rapprochements et les indices restent déterministes. Plafond de 200 appels
par mois dans ce navigateur, dont au plus 50 entre PNJ, et au minimum 75 secondes
entre deux appels automatiques. Si le plafond est atteint ou l’API indisponible,
les échanges entre PNJ gardent leur version locale. Le compteur n’est pas un
plafond en dollars du compte OpenAI et ne couvre pas d’autres appareils ou apps.

### Projets, emplois et lecture de l’Observatoire

Les projets de commerces consomment de vrais crédits et du stock du jeu. Le
terrain, la construction, l’ouverture et les stocks sont visibles dans la rue.
Une candidature ne donne ni poste ni salaire tant que le fondateur n’a pas
approuvé l’offre et que le candidat ne l’a pas acceptée sur place. Le niveau de
métier, la formation, les besoins et les ressources contraignent les ambitions.
Un poste accepté redirige les futurs quarts ordinaires, pas les permanences
publiques. L’acheteur doit être présent; le comptoir ne vend ni hors stock ni
sans personnel.

Les relevés sont des documents fictifs et publics. Une demande interrompue
reste en attente; une réponse clôt le dossier, en transmettant la copie ou en
expliquant pourquoi elle n’est pas disponible. Une coopération peut devenir
une alliance, et plusieurs désaccords un début de rivalité. Les pensées
simulées sont conservées séparément des paroles et n’utilisent pas de crédit IA.
Les fiches du régisseur résument ambitions, compétences, valeurs, craintes et
liens actuels. L’Observatoire épingle les lignes visibles jusqu’à ce que le
lecteur demande explicitement les nouveautés.

Pour essayer GPT-6.2 Astra sur les trois routes IA (dialogue, habitants et missions de God), l’environnement serveur existant accepte `OPENAI_MODEL=gpt-6.2-astra`. Astra utilise explicitement l’effort de raisonnement `low` et une marge bornée de 384 jetons pour son raisonnement; les actions physiques restent dans le moteur. Aucun changement de clé, appel supplémentaire ou service prioritaire payant n’est nécessaire. Vérifier d’abord l’accès et le budget du projet. Les tests HTTP simulés ne mesurent ni la latence réelle ni la facturation.

## Café des Aurores dans la partie principale

Le décor détaillé de la visite du Café des Aurores est chargé comme données dans
le moteur du jeu : même caméra, même scène active, mêmes habitants et même
sauvegarde. Le joueur entre depuis la vraie devanture avec F et ressort dans la
rue. Le raccourci « Rejoindre le Café des Aurores » rejoint cette devanture. Aucun
iframe ni changement d’origine n’est utilisé pour la visite en jeu.

Le comptoir en U, les dix sièges, les sanitaires et les points d’enquête suivent
les coordonnées du décor. Les portes coulissantes sont animées côté rue et côté
salle ; la porte des toilettes se commande avec F des deux côtés, avec collision
du vantail et protection contre un mouvement sur le joueur. Les sièges du décor
intégré sont fixes, avec assise et sortie praticables. Le menu animé affiche les
mêmes sept produits et prix que le vrai comptoir ; croissant, beigne, muffin et
scone passent par les achats, provisions, consommation et rangement existants.

Le rendu WebGL utilise les shaders, textures et 137 562 triangles du décor
original. Le rendu de compatibilité garde une salle simplifiée avec les mêmes
points de service, sièges, portes et collisions. Le chargement du décor ne
modifie pas les réglages ni les secrets de connexion OpenAI.

« Recommencer » remet désormais l’arrivée à 10 h : le même jour si cette heure
n’est pas dépassée, sinon le lendemain. Les heures sautées ne sont pas simulées.
La confirmation décrit le parcours réinitialisé ; les engagements payés et les
acquis protégés restent conservés. Un simple rechargement poursuit la sauvegarde
existante. La permanence d’Oscar au café couvre maintenant 10 h–14 h, après son
service du matin et son repas ; l’accueil exige toujours sa présence réelle.

La vérification interactive utilise `?qa=1&minute=780&cafeTrial=1`, une session
isolée sans appel IA qui rejoint le café. Elle couvre l’entrée et la sortie, le
comptoir et ses produits, ainsi que le redémarrage à 10 h. Les tests ciblés
couvrent la géométrie, les collisions, les sièges, les portes, les achats, les
sauvegardes et l’isolation des états GL. Les shaders et textures exacts ont aussi
été rendus hors écran avec OpenGL ES/Mesa, sans erreur GL. Le navigateur de test
utilise le rendu de compatibilité ; cette vérification ne mesure pas les
performances WebGL sur l’appareil du joueur.
