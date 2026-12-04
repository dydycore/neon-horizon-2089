# Grand cahier God : réception par lots

Référence : Grand cahier God, Architecture, agents et évolution, édition 29 novembre 2026, 149 pages. Il prescrit 118 scénarios. Les correspondances ci-dessous ne valent pas réception des scénarios du PDF.

| Domaine | Constat avant intervention | Preuve ajoutée à ce lot | Reste à recevoir |
| --- | --- | --- | --- |
| God et observateurs (§14–15, §22, lot F) | Le régisseur possède des diagnostics locaux durables, mais n’avait pas de registre de spécialistes. | `god-team.js` relie les signaux existants à Navigation, Scène et objets, Services et dialogues. Les contrôles bornés tournent dans la session qui possède le monde. La sauvegarde et la vue des missions conservent cycle, version, motif et preuve corrélée. | Analyse OpenAI par mission sur demande, bornée et sans mutation. Restent : mandat révocable, profils nouveaux validés, reprise par bail et contrôle navigateur. |
| Chaise, lumière, trajet, cinéma (§18) | Contrôleurs et preuves dédiées dans le code; couverture partielle. | Test effectué du signal d’assise à la preuve reçue; aucun changement de l’action sur le siège. | Réception visuelle des parcours, cinéma externe et réparation générale des capacités absentes. |
| Continuité (§14.18, §17, §26) | Pause hors session, verrou d’onglet, export et deux resets existants. | Aller-retour du nouveau registre en sauvegarde d’essai. Le reset complet garde les spécialistes, invalide les missions en cours; le reset de Cindy ne recrée pas leur cycle. | Activer une version candidate et vérifier une partie récente après migration et retour arrière. |
| Conscience du monde (§9–11, §21) | La clé OpenAI déjà configurée sert à l’analyse manuelle de God et aux paroles/pensées libres; les faits sont bornés par l’observateur de scènes. | Pas de nouvel appel payant pour ce registre. | Relier des diagnostics ciblés à OpenAI et compléter la supervision des scènes liées aux actes. |
| Croyances et énergie (§24, §27) | État de croyance et quelques transactions prouvées existent. | Non modifiés. Le cahier permet le mot God dans les croyances fictives, mais pas de révéler le régisseur technique. | Épreuve des tempéraments, souhaits acceptés ou différés et transferts d’énergie avec provenance et conservation. |
| Atelier et publication (§14, §16, §29, lot G) | Sites publie le jeu depuis un artefact testé; ce n’est pas un atelier piloté depuis le jeu. | Le registre ne prétend ni compiler ni publier. | Environnement isolé, contrats de construction, évaluation indépendante, preuves sur candidat et activation compatible. |

Piste de vérification : `node --test tests/god-team.test.mjs tests/god-workshop.test.mjs`. La sauvegarde de la joueuse n'est pas utilisée comme fixture. La réception complète réclame les injections et preuves prescrites au §27, puis le bilan du §26.

## Lot fabrique de spécialistes (§15)

God crée au premier dossier l'identité spécialisée nécessaire parmi les types actuellement reliés au moteur (sièges, circulation, guides, cinéma, lumière, machines, gestes, promesses, dialogues et accueil). La fabrique réutilise la même identité après sauvegarde et remise en veille. Les trois profils historiques restent lisibles. Chaque spécialiste ne lit que les preuves prévues pour son type de dossier; au plus deux spécialistes commencent un contrôle dans un même passage. Tests : création par le moteur, réactivation après recharge, isolation de types de preuve et répartition de missions. Ce lot ne crée pas de nouveaux outils autonomes à partir d'un prompt, ne lance pas d'atelier de code et ne constitue pas la réception intégrale du §15.

## Pensées dans le chat de la joueuse (§21)

Les tours libres déjà envoyés à OpenAI demandent une pensée fictive et une parole distinctes dans le même appel. Le chat rend la pensée avant la parole quand elle existe; le journal Conversations affiche déjà les pensées seules et celles des scènes libres entre habitants. La pensée validée survit à la réouverture du chat mais n’entre pas dans les paroles ni dans l’historique parlé transmis. Une réponse de secours ou une action déterministe ne reçoit pas une fausse pensée OpenAI. Preuves : requête et sortie du Worker avec OpenAI simulé, confidentialité, conservation, ordre d’affichage (tests/player-thoughts.test.mjs). Les preuves ne couvrent ni les frais réels ni une réception visuelle dans une session connectée.

## Contestation du grand écran (GOD-T02, partie cinéma)

« Non, ça fait toujours rien » peut rouvrir le dossier du film en cours, même si un autre film a été sélectionné dans le programme. God suit la salle et le film, pas la salle seule. Un nouvel essai du même film garde le dossier et n’est vérifié que par de nouveaux échantillons du même écran et de la même tentative. Les anciennes preuves restent historiques; les dossiers sauvegardés sans identifiant de film ne sont pas attribués arbitrairement. Test : deux films dans la même salle, observation inadéquate, relance, preuve puis nouvelle contestation, dans tests/cinema-surface.test.mjs. Cet essai du moteur ne valide ni l’affichage YouTube ni le cas générique pour toutes les mécaniques.

## Capacité manquante : preuve du lecteur externe (§14.22, §16)

Lorsqu’une personne conteste un lecteur externe effectivement chargé en salle, God ouvre un seul chantier typé dans cette partie et pour cette version. Le jeu sait afficher un lecteur externe mais ne peut pas observer son image comme celle d’un film natif. Le journal signale qu’aucun atelier isolé n’est raccordé. Il ne conserve ni URL ni texte, et ni le démarrage du lecteur ni une preuve native ne valent réparation. La partie seule qui possède la session active peut enregistrer le dossier. Cycle et version bornent son suivi. La logique des transitions est testée avec des justificatifs simulés; il n’existe encore aucun adaptateur qui construit ou publie une correction depuis le jeu. Test : tests/god-capability-supervisor.test.mjs.

## Répétition de construction hors jeu (GOD-T09, §16.3)

Lancer `node scripts/god-candidate.mjs` pour compiler une copie temporaire des sources de développement et rejouer les cinq suites ciblées du cinéma et de God. Les processus Node reçoivent un environnement minimal, le droit de lire et d’écrire seulement la copie, et aucun ordre de publication. Le script n’accepte ni code, ni chemin, ni commande fournie par un dialogue ou une sauvegarde. Ce n’est pas un service de bac à sable pour code non approuvé. Les tests ciblés simulent le service d’IA lorsqu’il intervient.

Les options `--exercise-build-failure` et `--exercise-test-failure` injectent des échecs prédéfinis dans la copie uniquement. Le rapport distingue l’empreinte des entrées, la construction, les tests et l’empreinte du Worker. Si la construction échoue, rien n’est testé ou activé. Un test raté conserve un statut d’échec, même lorsque le Worker a pu être compilé. Tous les rapports de cette répétition restent « activation non demandée » et « preuve de scène non exécutée ».

Cette répétition est un contrôleur de développement, pas un atelier raccordé au jeu. Elle ne résout ni la vérification des pixels d’un lecteur externe, ni la migration et le retour arrière, ni la validation visuelle du scénario GOD-T09 en production.

La fiche du chantier actif permet de télécharger un dossier minimal (capacité, lieu, cycle, génération, version de base déclarée). Il ne contient ni conversation ni lien vidéo, et n’autorise aucune exécution automatique. Pour une reprise par la personne qui développe, passer ce fichier sur l’entrée standard de `node scripts/god-candidate.mjs --dossier-stdin`. Le rapport attache ces métadonnées à l’essai; il n’authentifie pas à lui seul la provenance de la version de base. Aucun rapport n’est réimporté comme preuve de la partie.

## Référence complémentaire : Moteur universel, objets, usages et inventions

PDF reçu le 29 novembre : 90 pages, 72 familles d’objets et 60 scénarios prescrits. Il est ajouté au panneau Références de God et ne remplace pas le Grand Cahier. Le chapitre 18 affine les raisons d’un échec d’usage, le lien avec le vrai objet et la preuve à vérifier après activation. Le chapitre 21 place le socle de God et l’atelier avant le gym et les autres extensions. Le prototype décrit dans le PDF n’est pas un jeu ni une fonctionnalité reçue.

### Retour du rapport de l’atelier (lecture seulement)

La fiche du chantier peut afficher, sans sauvegarde ni transfert, un rapport local JSON correspondant à son cycle, sa génération et sa version de base. L’essai lit aussi l’identifiant de la candidate effectivement compilée dans ses ressources. Une compilation ou un test signalé en échec reste indiqué comme tel. Le fichier n’est pas signé : « rapport local non attesté » reste visible même si les essais sont signalés réussis. Aucun fichier n’est accepté comme preuve de scène, lancement ou autorisation de modifier la partie. L’évolution vers un émetteur authentifié et l’essai automatisé sur le vrai écran restent ouverts.

### Décision plus récente : pensées hors du chat

Les paroles restent seules dans le fil de dialogue. Les pensées privées générées pendant les échanges avec Cindy, y compris celles des sauvegardes antérieures, sont maintenant lisibles dans une section séparée de l’Observatoire. Aucun surcroît d’appels, aucune réinjection dans l’historique parlé. Le panneau de chat n’affiche plus le moral interne : il donne un signe concret seulement lorsque le jeu a observé l’activité, par exemple l’interruption d’un geste avant de parler.

### Cinéma : distinguer écran hors champ et lecteur inaccessible

Le lecteur externe échantillonne cinq points de sa surface projetée et vérifie si le lecteur reçoit réellement les clics à ces points. Pour cette mesure du premier élément interactif, voir [CSSOM View](https://www.w3.org/TR/cssom-view/). Elle ne prouve pas la présence d’une image, le démarrage de la vidéo, ni un élément visuel transparent aux clics. Le lecteur n’ajoute aucun script tiers : le chargement du cadre n’est jamais une confirmation du film. Le bouton Signaler un écran noir au cinéma ouvre le même dossier God que le dialogue; le lecteur peut rester ouvert pour un nouvel essai. Aucune URL ajoutée au dossier, aucun essai externe déclenché par les tests.

### Observatoire : conversations parlées au premier plan (§21)

L’onglet Discussions OpenAI affiche les échanges réellement prononcés par au moins deux habitants, y compris les échanges interrompus après deux répliques et les archives sauvegardées. Il ne présente ni pensées seules ni texte inventé à la place d’une réponse manquante. Les pensées seules sont moins prioritaires que les échanges sur le même rythme de requêtes, sans ouvrir de budget supplémentaire. Le service peut répondre en JSON structuré; seuls les tours prononcés sont conservés et étiquetés OpenAI. Les tests n’utilisent pas de crédits du compte.

### Mandat d’analyse révocable par mission (§15)

L’analyse OpenAI d’une mission peut être désactivée depuis l’Équipe de God. La dernière demande client est interrompue si elle concerne cette mission, et une réponse retardée est rejetée même si l’analyse est réautorisée. Cette décision est enregistrée pour la mission existante; les observations et preuves locales restent indépendantes. Un appel déjà parvenu au fournisseur n’est pas effacé de sa facturation. Le test vérifie la révocation, la sauvegarde, le rejet de l’ancien ticket et l’acceptation séparée de la vraie preuve du moteur. Ce mandat est réservé à l’analyse, pas à l’écriture de code ni à la publication.

### Conversations publiques hors champ et diagnostic du service

Les habitants peuvent utiliser une occasion de dialogue libre même dans un autre lieu public que la caméra, lorsque leurs présences coïncident; la scène visible reste prioritaire. Aucun domicile ni déplacement privé n’entre dans ce générateur. Les paroles valides ne sont plus écartées parce qu’une pensée facultative manque ou est invalide. L’Observatoire indique si le service est en préparation, a rendu des répliques, ou ne les a pas fournies; recevoir du texte ne prouve pas que les tours ont été prononcés. Le rythme d’appels existant et l’interdiction du faux dialogue local restent inchangés.

### Reprise d’un mandat d’atelier (§15.7, OBJ-T39)

Les chantiers de capacité actuels peuvent être suspendus et repris dans le journal de God sans repartir de zéro ni créer un doublon. Si un atelier devait recevoir un mandat, le contrôleur lui donne un droit temporaire d’écriture de cinq minutes de jeu : le renouvellement doit arriver avant son expiration, pour la même révision du mandat, la même partie et la même version. Un droit expiré, suspendu ou issu d’une ancienne session ne permet pas de rendre un résultat. À la reprise, un mandat non confirmé revient en attente, avec le dossier conservé et un nouveau numéro; une autre attribution est nécessaire. Le simple signal de présence ne valide pas un test.

Ces cas sont exercés avec un atelier simulé, sans nouveaux appels OpenAI. L’atelier de construction isolé n’est pas raccordé dans le jeu publié. Cela ne prouve ni une reprise de compilation réelle, ni une modification activée, ni une image à l’écran.

### Cohérence entre parole, souvenir et objet réel

Le cas Sora/Lucas sépare trois choses : un sujet déjà évoqué, le nom précis d’un objet et une action enregistrée par le moteur. Le chat reçoit un résumé typé du souvenir récent uniquement si l’habitant a réellement prononcé une réplique pertinente dans une conversation publique à plusieurs voix. Les pensées et les dialogues privés ne servent pas de preuve. Le lieu et les objets transmis à OpenAI proviennent de la présence et de la visibilité effectivement observées. Le journal de God indique quand une réplique a été corrigée ou empêchée; il ne consigne ni la conversation ni une trouvaille inexistante. Ce contrôle porte sur les demandes d’objets perdus et les annonces de trouvaille reconnues. Il ne remplace pas une validation universelle du sens de toutes les phrases ni un nouveau moteur d’objets trouvés.

### Mémoire de sujets, sans réciter l’archive

Pour les habitants, un sujet reconnu dans les tours réellement prononcés retient un thème, le partenaire, le lieu et le moment. Les anciennes citations de cette mémoire sont converties en sujets lors du chargement; le fil d’archives joint reste lisible et n’est pas réécrit. Les simples salutations et les pensées ne comptent pas comme sujets partagés. Une relance peut reprendre un point important avec ses propres mots. Les contextes OpenAI n’envoient que des sujets publics appartenant à l’habitant interrogé ou aux interlocuteurs de la scène, sans la formulation originale. Un sujet ne confirme aucune action. Cette mémoire est bornée et ne garantit pas de classer chaque thème libre.

### Reprise des rapports d’écran après plusieurs versions

Une demande explicite d’essai sur la nouvelle version reçoit un nouveau mandat, sans preuve reprise de l’ancienne. Au plafond du journal, seule une ancienne copie du même dossier, restée bloquée sans atelier et sans preuve pendant le même cycle, peut céder sa place. Les dossiers suspendus, testés, vérifiés ou d’une autre capacité ne sont pas effacés. Même en revenant à une ancienne version, un mandat retient un nouveau numéro : les anciens résultats ne sont pas acceptés sur cette seule base.

### Indication vers un contenu absent : photos d’événements

Le Cadre des usages d’Aurora de la Mnémothèque contient des fragments écrits, pas un album public des événements. Les indications reconnues qui promettent ces photos sont corrigées avant affichage; une indication déjà dans le fil peut recevoir une correction à la réouverture du chat. Le cadre permet aussi de signaler l’indication. God ouvre un dossier de catalogue, conservé sans recopier le dialogue. Une correction verbale, un croquis et un film ailleurs ne ferment pas le dossier. L’historique réel de Cindy n’a pas été consulté pour identifier l’habitante et aucun faux album n’a été créé.

### Chaîne réelle : conversation, création, remise et consultation

Une conversation sur les images manquantes peut proposer une illustration publique à un habitant qui sait produire une image. La validation est distincte d’une promesse. Le projet exige du travail à la Galerie; l’œuvre terminée est ensuite acheminée à la Mnémothèque. Elle entre dans son catalogue seulement après présence réelle de Rémy pendant son quart et arrivée de l’artiste. L’illustration déposée apparaît dans le Cadre des usages d’Aurora, et son dépôt est consigné et conservé à la reprise. Il ne s’agit pas de photographies historiques ni d’une preuve que l’événement dont parlait l’habitante a eu lieu; le dossier des photos reste ouvert.

### Ordinateur du catalogue

Le Cadre reste dédié aux textes. Un ordinateur visible dans l’allée de la Mnémothèque s’ouvre par F à portée; son catalogue affiche les illustrations réellement déposées auprès de Rémy, pas les travaux en cours. Recherche par titre, auteur et jour de dépôt. Une illustration ne comble pas l’absence de photos d’événements. Le test utilise la géométrie et l’interaction du vrai lieu avec un navigateur simulé; aucun appel IA ni changement de sauvegarde.

### Une œuvre voyage après sa création : copie du Virage

Noor peut accepter sur place une copie d’une illustration déjà cataloguée. Son mandat réserve un seul emplacement; l’original reste consultable à la Mnémothèque. Rémy remet la copie à l’artiste sur place, le transport est suivi et repris après rechargement, puis Noor reçoit la copie. Le mur n’affiche l’œuvre qu’après l’installation, qui demande une présence distincte pendant son service. L’image miniature du mur vient de la même illustration que le panneau de consultation. Aucune photo d’un événement passé n’est inventée et le dossier des photos reste ouvert. Vérifications : absence/refus, fermeture, dédoublonnage, reprise et consultation au mur.

### Promesse de photos dans une conversation entre habitants (§21, §22)

La même vérification appliquée au chat direct couvre maintenant les propositions de répliques publiques : une scène où OpenAI envoie les habitants voir des photos d’événements absentes de la Mnémothèque n’est pas jouée. La session active signale l’écart au dossier existant de God, sans conserver la proposition rejetée, sans dédoubler le dossier et sans ajouter de paroles de remplacement. Une idée de créer un album ou une pensée privée reste possible. Le chantier demeure ouvert : une illustration exposée, une parole bloquée ou un signalement ne prouve pas qu’un album d’événements existe. Tests du Worker avec réponse simulée et du raccord côté jeu en session active. Cette règle vise les indications vers l’album, pas toute contradiction libre.

### Un engagement d’exposition reste à suivre après l’accord (§14.4, §26.4)

God observe deux étapes distinctes pour la copie du Virage : récupération auprès de Rémy puis remise à Noor. Un dossier apparaît après 15 minutes de jeu consécutives si l’artiste a le trajet prévu et que le destinataire est réellement disponible sur place sans que la remise ait lieu. Fermeture, service indisponible, pause et rechargement interrompent le comptage; un dossier déjà consigné survit au rechargement. Le spécialiste Remises d’œuvres est créé à la première mission. L’état de la même remise, confirmé par le moteur à la bonne adresse avec les deux habitants, clôt cette étape seulement. Cela ne fait pas avancer les personnages par téléportation, ne dit pas que le mur est prêt et ne change pas le dossier des photos d’événements. Tests de retard, interruption, reprise, dédoublonnage, preuve et conservation de l’original.

Quand l’artiste est réellement coincé sur le trajet identifié, God peut demander au moteur un détour contrôlé vers la même destination. Pas de réaffectation, de déplacement forcé ou d’intervention en véhicule. Le trajet du même lieu mais d’un autre engagement ne passe pas le contrôle. La première ouverture du dossier est la seule demande de détour de ce suivi; le moteur et sa surveillance ordinaire restent responsables des déplacements suivants. Un détour accepté est indiqué comme tel, jamais comme une remise réelle ou une installation. Vérification du moteur avec collision, des refus de mandat différent et du branchement sans seconde tentative à la recharge.

### Retour de version : continuité des observateurs (§14.18, §16, §26)

Une observation encore ouverte reçoit une nouvelle mission même quand le jeu revient à une version déjà utilisée. Les anciennes missions restent en historique et ne bloquent plus la nouvelle. Un ancien résultat consultatif ne peut pas devenir une preuve et une analyse OpenAI désactivée pour ce dossier n’est pas réactivée par le changement de version. La reprise n’efface pas l’avancement de la partie d’essai. Le test passe par l’export et l’import avec deux identifiants de version, simule le retour, contrôle les anciens billets, puis enregistre une preuve distincte de remise d’œuvre. Ce test est compris dans la répétition isolée de l’atelier via la suite God Team. Il ne déploie pas de version candidate et ne réinstalle pas un ancien binaire en production.

### Retour de version : ne pas reprendre un mandat d’activation périmé

Si un dossier de construction a déjà reçu un mandat dans une version plus récente, revenir au même numéro de version ne réautorise pas son ancien mandat. Le contrôle compare les générations du même chantier; l’ancien rapport ne peut ni vérifier, ni interrompre, ni renouveler le dossier. Une nouvelle demande repart du diagnostic avec une génération neuve. Le test reproduit un rapport d’activation tardif dans le code réel de référence v138, puis constate son refus dans le candidat. Le même format de journal est relu par v138. Le rapport utilisé dans cette vérification est simulé : aucun atelier n’a activé une capacité ni effectué de retour en production.

### Compatibilité : œuvre livrée pendant une mise à jour (§16, §26)

Le test `exhibition saved` commence un transport avec la version de référence, exporte une partie fictive en transit, puis termine la livraison et l’accrochage avec le candidat. Le candidat écrit une nouvelle sauvegarde, et c’est celle-ci (pas l’ancienne) qu’on recharge dans la référence. Le cadre et l’ordinateur s’ouvrent par la même interaction F qu’en jeu, avec la géométrie et les fonctions de dessin des deux versions. Les traces de dessin de la copie et de l’original sont identiques, et une seconde remise ne survient pas. Les crédits et la copie initiale en transit restent inchangés. Répété avec le vrai code v134 puis v137 comme référence, et le code v139 comme candidat.

Exécution ordinaire : `node --test --test-name-pattern='exhibition saved' tests/object-ui.test.mjs`. Pour comparer une version, extraire son code dans une copie temporaire et définir `NEON_EXHIBIT_REFERENCE` vers la racine de cette copie lors du test. L’essai contrôle la sauvegarde et les appels à Canvas dans un environnement d’écran simulé; il n’est ni une capture WebGL ni un retour de la production. Aucun fichier de joueuse ni clé API n’entre dans cet essai.

### Une demande devient une image du quartier (§21, §22, §26)

On peut demander à un artiste apte (par exemple Diego) une planche du Jardin des résonances pour la Mnémothèque. Le jeu vérifie que ce jardin fait partie de la ville, reconnaît la demande de création sans confondre consultation ou photographie, puis offre une confirmation en présence de l’artiste. Un personnage non spécialiste oriente vers Diego sans créer la commande. La commande acceptée exige le travail à la Galerie et la remise à Rémy; avant cela, personne ne peut ouvrir cette planche au catalogue. L’image originale reprend les membranes, l’allée et le pupitre du jardin; elle est dessinée par le jeu, pas générée à partir d’une photo ni d’un appel payant. On peut demander cette planche précisément à Noor au Virage sans substituer une autre illustration. Les identifiants et le format de sauvegarde restent compatibles, mais une version antérieure au nouveau dessin utiliserait l’ancienne présentation de ce style public. Le dossier des photos d’événements reste ouvert.

### L’œuvre est accrochée, mais l’image est-elle lisible ? (§22, §26)

Quand la joueuse ouvre la copie au mur du Virage, un observateur vérifie le panneau ouvert. Il échantillonne les pixels réellement dessinés dans la portion visible du canevas, après avoir confirmé que le point de contrôle n’est pas couvert. L’identité de la copie, le lieu et la minute d’accrochage doivent être ceux du panneau. L’état « livré » ou « accroché » ne vaut pas preuve d’image; un panneau recouvert ou sorti de l’écran n’est pas un échec. Une image vide ou illisible reçoit un avertissement, et God affiche la dernière lecture locale dans son panneau d’équipe. Aucun pixel, image, ni nouveau type de dossier n’est sauvegardé; l’observation ne prétend pas mesurer le mur en 3D. Tests avec échantillons synthétiques et contrôle de changement de lieu et d’installation.

### Les habitants connaissent le calendrier civil d’Aurora

La première journée correspond au 1er janvier 2089 (début à 13 h inchangé). La date et l’horloge partagent la minute de la sauvegarde, pas l’heure de l’appareil. Les répliques de date viennent du moteur pour tous les habitants, pas de leur accès à une preuve d’enquête; Ada et Lyra peuvent toujours corroborer l’année d’arrivée. Le mois et l’année apparaissent à l’horloge. Les dialogues libres reçoivent la même date au moment de leur génération. Les contradictions explicites sur le présent sont corrigées dans le chat ou bloquées dans l’échange ambiant, sans interdire les souvenirs ni une mention de 2026. Tests sur les 50 profils, changements de mois et d’année et service simulé. Aucun nouveau champ ni changement d’heure dans la sauvegarde.

### Coordination : l’autrice ne peut pas se remettre sa propre copie pendant son quart (§14, cas GOD-T04)

Si l’illustration exposée est de Noor, une seule personne distincte est affectée au transport : Diego, inscrit au jeu. Noor garde son quart et son rôle de réception. Si le transporteur n’existe pas, l’accord est refusé sans réserver de copie. L’ordre ne constitue pas une présence : le trajet ne prend pas le dessus sur le travail de Diego, et la copie n’est transmise qu’aux lieux ouverts avec les personnes réellement présentes. La personne qui transporte reste la même après recharge sans changer le schéma de sauvegarde. Le journal attribue le déplacement à Diego, l’installation à Noor, et l’image continue de porter le nom de Noor. Test : doublon, personne absente, autre personnage sur la route, remise et accrochage séparés. C’est une règle de répartition définie pour ce cas, pas un planificateur multi-agents capable de déléguer toutes les tâches du jeu.

### Une mire pour isoler une panne du grand écran (§18, GOD-T02)

Le programme du Cinéma des lucarnes propose « Tester le grand écran (mire) » seulement quand l’écran est libre. Le jeu projette deux couleurs sur le même écran que le film. Il confirme la mire uniquement si le rendu a affiché les deux couleurs sur au moins deux points correspondants de l’écran, dans la salle visible. Pas de résultat si l’écran est hors de vue; le test s’arrête si la partie est en pause ou si on quitte la salle. Le résultat de session est séparé des preuves de film et du dossier YouTube. Aucune vidéo, aucun paiement ni accès externe n’est déclenché. Tests de rendu simulé et de preuves distinctes; pas de capture vidéo d’une vraie session.

Une contestation du film local offre désormais deux actions distinctes : « Tester l’écran pour ce film » ou relancer le même titre. Le premier bouton lie la mire à la salle, au film et à la tentative du dossier. Deux contestations rapprochées ne font pas deux dossiers, mais une ancienne mesure ne répond pas à la nouvelle. Le programme affiche ce qu’a donné cette mire pour le bon titre, sans fermer le dossier de lecture. Dès que le film est relancé, il faut deux nouvelles images de cette tentative pour vérifier la lecture. La mesure de mire reste propre à la session; aucun résultat n’est transféré à un lecteur YouTube, à un autre film ou à la prochaine ouverture du jeu.

### Refus personnel : respecter la porte fermée (§14.5, GOD-T03)

La décision d’un habitant sur l’accès à son appartement ou à un lieu privé vient de la relation réelle du jeu. Même avec OpenAI activé, le texte de cette décision n’est plus réécrit par le modèle : il ne peut pas dire « entre » quand la porte reste fermée, ni inventer l’accord d’un autre hôte. Un refus n’ouvre pas de panne pour God et une réplique du moteur ne clôt pas un dossier de liaison OpenAI existant. En cas de refus d’une visite, le chat propose d’ouvrir un brouillon de rendez-vous dans un lieu public; aucun lieu n’est débloqué ni aucun rendez-vous réservé sans passer par l’horaire habituel. Un retrait d’invitation ne produit pas cette relance. Tests de refus répété, de confiance inchangée, de présence avant ouverture et de non-réservation.

### Le spécialiste est absent : le dépôt reste en suivi (§14.4, GOD-T05)

Quand l’illustration est prête et que Rémy n’est pas là, le projet reste sous le même identifiant. L’artiste et le panneau « Illustrations en attente de dépôt » peuvent donner un créneau possible si l’emploi du temps de l’artiste et le service de Rémy coïncident avec une période d’ouverture. En l’absence de créneau connu, le jeu le dit. Aucun remplaçant ou dépôt n’est inventé; Rémy et l’artiste doivent être réellement à la Mnémothèque pour publier l’illustration. Quand la question identifie la planche du Jardin des résonances, une autre œuvre déjà publiée ne sert pas de réponse. La prévision utilise l’horloge civile du jeu et ne change ni les horaires ni la sauvegarde. Tests de fermeture, absence malgré l’horaire, reprise réelle et conservation du dossier.

### L’atelier ouvre maintenant le paquet réellement compilé (§16.3, GOD-T09)

Après compilation et vérification de syntaxe, la répétition exécute le Worker produit dans la copie isolée. Elle contrôle la concordance du numéro de version entre l’écran de départ et le fichier de version, la route d’état sans clé, le module du cinéma et une vraie réponse locale datée. Aucun appel sortant n’est autorisé par cette sonde. La compilation peut réussir alors que le paquet échoue : l’exercice `--exercise-bundle-failure` retire une route uniquement dans la copie et doit s’arrêter avant les tests restants. Les anciens rapports restent lisibles. Le nouveau rapport local distingue compilation, réponse du paquet et tests, sans activer quoi que ce soit ni faire passer une preuve de scène ou de vidéo.

### Une mise à jour ne doit pas reprendre une partie amputée (§14.18, §16, GOD-T09)

À l’ouverture d’une version attendue, si un point de reprise est présent, le jeu vérifie la sauvegarde active avant de permettre le démarrage. Il refuse de démarrer à vide ou d’abandonner des dossiers non reconnus dans les sections God, cinéma et demandes aux habitants. Une partie plus récente que la copie reste la source si elle est compatible; la copie est offerte au téléchargement et n’est jamais rétablie automatiquement. Une mise à jour attend aussi la fin du test de mire. Les tests injectent une version de section inconnue, puis vérifient que la nouvelle sauvegarde et la copie antérieure restent distinctes et intactes. Ce contrôle ne couvre pas chaque sous-système et ne déclenche pas un retour de version en production.

### Une illustration publique devient un fichier utilisable (§22, §26)

La planche affichée à la Mnémothèque ou au mur du Virage peut être téléchargée en PNG. Le fichier sort du canevas effectivement ouvert : il ne fabrique pas une nouvelle image, ne crée pas d’album d’événements et n’est pas envoyé. Pour le mur, le jeu revérifie la même copie et la même installation; pour le catalogue, il exige le même dépôt. Changer d’image ou de lieu pendant l’encodage annule l’action. Le catalogue indique la date civile du dépôt, qui ne change pas avec la date courante. Tests : un dessin pas encore déposé n’est pas éligible, fichier vide signalé et ancienne sélection rejetée. Aucun changement de format de sauvegarde.

### Un PNJ peut bouger sans réussir à passer (§14, GOD-T12)

Le moteur peut reculer devant un obstacle, réessayer, et refaire la même boucle. L'observateur de God tient maintenant compte du progrès vers la destination d'origine et des signaux de circulation répétés : un pas de côté ne suffit pas à remettre son compteur à zéro. Il ouvre un seul diagnostic pour ce blocage persistant, sans plainte de la joueuse. Un nouvel objectif ou une autre destination ne prouve pas la reprise de ce trajet. La tentative guidée par God vérifie les collisions et ne remplace pas le point d'arrivée. Le dossier ne se ferme que lorsque le trajet recommence réellement à progresser vers le même point (ou l'atteint).

Test avec le moteur de simulation : une obstruction solide produit plusieurs allers-retours et ouvre le dossier; deux habitants qui s'arrêtent volontairement pour se parler restent à leur place, sans dossier. Une fois l'obstacle retiré dans le test, le même trajet progresse et ferme le dossier. Pas de vérification visuelle en navigateur ni de prétention que God supprime seul un obstacle infranchissable.

### Une commande d'éclairage peut répondre sans changer l'image (§14, GOD-T11)

À la Galerie des reflets, un niveau enregistré ne prouve pas un changement visible. Sur trois observations comparables (même salle, angle, mode de rendu et révision), si la variation attendue n'apparaît pas, le panneau le signale et God garde un diagnostic non résolu. Un autre angle ou un onglet masqué ne compte pas comme preuve. Après rechargement, le niveau reste et le diagnostic aussi, mais les mesures de l'ancienne session ne sont pas réutilisées. Une nouvelle comparaison peut attester l'effet; le circuit voisin n'est pas touché. Test du code de lecture d'image et du journal avec un framebuffer synthétique, pas une mesure visuelle sur le vrai écran de Cindy. Ce lot traite l'éclairage de la galerie, non toutes les assises et tous les circuits.

### Garder les actes réalisés pendant une construction (§14, GOD-T13)

La mise à jour prépare sa copie à partir de l'état courant au point calme, pas à partir du début de la construction. Elle compare une deuxième fois la sauvegarde active après avoir écrit la copie. Une version qui démarre ne peut pas reprendre un état à une minute antérieure à celle de cette copie ni ignorer les sections protégées présentes dans la copie. Les déplacements d'objets, les reçus et stocks du commerce, le solde et les articles portés ainsi que l'historique de conversation rejoignent les premières sections protégées. Une incompatibilité ne déclenche aucune restauration automatique.

Essai avec les contrôleurs du jeu et un stockage synthétique : acheter deux pains une seule fois, déplacer le plateau du café, terminer un échange, puis activer le contrôle de reprise. Après reprise, on retrouve le vrai reçu, le solde débité une seule fois, la position du plateau et le contenu du même échange. Une ancienne copie, une section disparue, une version inconnue et un solde non lisible sont refusés. Il s'agit d'un essai du mécanisme de reprise, pas d'une migration de la vraie sauvegarde ou d'une activation autonome par God. Le contrôle ne couvre pas toutes les parties de la sauvegarde.

### Reprendre la lecture d’une conversation après une mise à jour (§14, GOD-T14)

Une conversation ouverte bloque toujours l’actualisation automatique. Lorsqu’une nouvelle version est détectée, « Mettre à jour et reprendre » permet de choisir le moment sans envoyer le texte en cours. La commande attend une réponse, une projection ou une transaction en cours et exige une sauvegarde confirmée. Le texte non envoyé (sauf secret reconnaissable) et la position de lecture sont conservés localement hors de la sauvegarde exportée. Quand la nouvelle version démarre avec la même sauvegarde, le jeu rouvre le dialogue si le même habitant est toujours joignable; sinon le brouillon reste disponible quand on lui reparle pendant cette session. La reprise ne déclenche pas de nouvel appel, de nouveau témoignage, ni de nouveau rendez-vous. Le brouillon est retiré de la copie temporaire une fois repris.

Tests sur contrôleur de mise à jour, stockage local simulé, restauration du composeur et de la position, refus si tâche en cours, et absence de convocation d’un habitant qui n’est pas sur place. La première version qui ajoute le bouton le rend disponible pour une mise à jour ultérieure; l’ancien jeu ne peut pas afficher un bouton qui n’y était pas.

### Les séances du cinéma dans l’agenda du téléphone (§22, identité d’événement)

La rubrique Agenda du téléphone affiche les séances effectivement demandées au Cinéma des lucarnes. Chaque entrée garde l’identifiant du film et de la demande d’origine. Elle dépend directement du programme déjà sauvegardé et ne lance ni second calendrier ni seconde projection. La date civile est celle du jeu; l’heure d’une préparation reste indicative. Les états « en préparation », « prêt » et « déjà projeté » sont distincts; lorsque la salle est fermée, rien n’est annoncé comme disponible sur place. Les rendez-vous indiquent aussi une date civile.

Le test traverse la fin de janvier 2089 avec deux séances distinctes prévues au même moment : aucune disponibilité de l’autre côté d’une pause sans progression, identifiants stables, un lancement enregistré sans doublon, et l’autre film reste simplement prêt. Ce sont des entrées de programme, pas une preuve d’album, de capture photo ou de participation à un événement. Les fêtes de quartier ne sont pas encore reliées à ce parcours.

### Première image témoin d’une séance réelle du cinéma (§22, provenance)

Une séance native vérifiée peut conserver une miniature du grand écran tel qu’il était réellement composé. Le jeu prélève la zone visible de la projection dans le canevas d’affichage, pas le fichier source du film, une illustration, une image externe, une mire ou l’écran entier. La miniature est liée à la salle, au film, à sa demande d’origine et à la tentative qui a produit l’image. Chaque séance conserve au plus une preuve; une autre séance ou une relance ne remplace pas l’image historique. L’Agenda du téléphone peut montrer cette miniature pour la séance correspondante après reprise. Ce lot ne dépose rien chez Rémy et ne résout pas le dossier de l’album de la Mnémothèque. Aucun ancien événement sans capture n’est reconstitué.

Tests de recadrage avec canevas simulé, témoin de la même salle/tentative seulement, refus croisé de deux films, doublons et reprise par export/import. Le navigateur réel et le futur transfert vers la Mnémothèque n’ont pas été validés.

### Remise d’une image témoin à Rémy (§22, chaîne de création et de catalogue)

Après une projection réellement visible, ouvre « Plus » en parlant à Rémy à la Mnémothèque et remets-lui l’image de cette séance. La commande vérifie sa présence réelle, le poste, l’heure d’ouverture, le lieu et la session active. Elle ne duplique pas l’image. L’ordinateur de l’allée la propose sous « Images des séances du cinéma », à part des illustrations. Si un suivi est ouvert pour cette séance, God le clôt seulement quand l’image exacte se charge dans le catalogue encore ouvert. Ni le dossier générique des anciennes photos du quartier ni une autre séance ne sont fermés par cette image.

Essai avec deux séances distinctes, une seule capture, refus de remise à un mauvais habitant ou en son absence, et rechargement avant et après remise. Sous DOM simulé, seul le chargement de la bonne image dans l’aperçu encore sélectionné et la rubrique ouverte confirme son suivi. Si l’image a chargé avant l’ouverture, ouvrir la rubrique recontrôle son état. Les retours d’un aperçu remplacé, d’un onglet masqué et d’une miniature trop petite ne fournissent pas de preuve. Aucune prise de vues d’une fête de quartier, aucune image inventée ou envoyée hors du jeu.

### Préflight obligatoire des sauvegardes dans l’atelier (§16, GOD-T15)

La sonde du paquet compilé vérifie que les modules de reprise et de démarrage servis sont les mêmes que ceux de la construction. Elle exécute la règle de reprise avec une partie synthétique contenant un achat, une réplique et un journal God. Une section de conversation incompatible doit bloquer le démarrage sans altérer ni cette sauvegarde ni la copie vérifiée. L’ancien état lisible peut ensuite être repris dans l’essai sans remise à zéro. L’exercice `--exercise-save-gate-failure` enlève ce garde-fou uniquement dans une copie d’atelier : la compilation réussit, mais la sonde arrête le candidat. Ni migration réelle ni retour automatique en production n’est déclenché. Ce contrôle est additionnel à la suite, et ne valide pas tous les cas du chapitre.

### Une image du cinéma reste récupérable après un retour de version (§16, GOD-T16)

Avant un rechargement orchestré par le jeu, les images du grand écran et les dates de dépôt sont copiées séparément. Le jeu exige que la copie soit relue à l’identique. Si une version antérieure réécrit la progression sans ces champs, elle ne touche pas à cette copie. Dans une version compatible, Aide → « Exporter ou importer votre partie » → « Copie des images du cinéma » donne accès aux JPEG conservés et indique les dépôts conservés dans la copie. Aucun remplacement de la partie, remboursement ou nouveau dépôt n’est effectué.

Répétition limitée : achat avec reçu unique, capture et dépôt synthétiques après le début de l’essai, écriture simulant un ancien lecteur, puis récupération de l’image sans remplacer le nouveau solde. Ce n’est ni un retour de version réellement activé ni une réintégration automatique de l’œuvre dans le monde. Un rechargement manuel qui contourne le point de reprise n’est pas couvert.

### Deux publications rapprochées : seule la version encore publiée peut prendre le relais (§16, GOD-T17)

Au dernier moment avant de sauvegarder et recharger, le jeu relit le numéro réellement publié sans cache. Si la version a changé pendant l’attente, l’ancienne ne peut plus préparer un checkpoint; la nouvelle attend son propre moment calme. Si la consultation expire ou si une action commence entre-temps, le jeu ne recharge pas. La commande manuelle et l’automatisme partagent la même préparation, et une demande depuis le chat ne peut pas basculer sur un autre interlocuteur pendant la vérification. Tests de deux manifestes et appels simultanés. Cela couvre la course côté jeu, non la fusion automatique de deux chantiers source ou le verrouillage multi-développeurs hors du jeu.

### Suspendre les trois usages d’OpenAI à la fermeture ou en pause (§14, GOD-T18)

La pause, le masquage ou la sortie arrêtent les demandes de conversation, les échanges des habitants et les analyses de God en cours côté navigateur. Une autorisation en attente de verrou revérifie que l’onglet détient encore la partie avant de compter une tentative. Une question déjà écrite reste dans l’historique; elle n’est pas renvoyée automatiquement. Aucun travail IA ne peut commencer depuis un onglet qui n’a pas obtenu la partie. Si le serveur reçoit le signal de fermeture, il transmet l’annulation à la requête fournisseur; une requête déjà traitée par le fournisseur peut toutefois rester facturable. Le compteur local indique des tentatives et non une facture OpenAI.

Tests avec faux fournisseur pour les trois routes : abandon après départ, aucune seconde requête, abandon avant départ, refus d’une analyse en pause, attente de verrou et réponse tardive ignorée. Les tests complémentaires de session vérifient le verrou à deux onglets et l’heure sauvegardée. Aucun vrai appel, calcul de frais, rapprochement de facture ni essai de fermeture réelle du navigateur.

### Les chiffres du fournisseur restent distincts des dépenses (§14, début de GOD-T19)

Les réponses des trois usages existants (chat, voisins et God) transmettent uniquement les totaux de jetons donnés par le fournisseur. Le filtre de cohérence ne supprime pas ce reçu si une réponse est rejetée après génération. Une voie locale ne crée pas de reçu; une réponse du serveur sans chiffres après une tentative fournisseur porte la mention inconnue. Aide distingue tentatives locales et jetons observés par voie dans ce navigateur, sans transformer les jetons en dollars. Un échange interrompu dont le navigateur ne reçoit aucun retour peut ne pas apparaître dans les totaux : la facture fournisseur reste la référence. Aucun plafond de 100 $, 200/50 ou autre n’est réinstallé.

Essais sans accès réel : retour filtré, retour sans usage, voix locale, stockage et dédoublonnage. Ni limite financière partagée, ni réservation de clés, ni rapprochement entre navigateurs, ni paiement réel du média ou du code n’est implémenté par ce lot.

### Un échange oublié ne revient pas d’une copie locale (§14, volet de GOD-T20)

« Oublier ses échanges locaux » vise aussi le brouillon suspendu et les copies locales préparées avant mise à jour, import ou redémarrage. Seuls les textes, perceptions privées, citations et promenades avec l’habitant choisi sont retirés. Les autres habitants, les dossiers techniques, les effets physiques, les catégories découvertes et les relations sont inchangés. Une réponse tardive reste ignorée. Une copie que le jeu ne peut pas relire est signalée; les exports téléchargés et les données déjà envoyées au fournisseur ne sont pas touchés.

Le test couvre brouillon, relecture d’une copie et conservation des autres effets. Ce volet ne démontre pas encore l’annulation partielle d’un chantier partagé, son budget et l’apprentissage par bénéficiaire.

### Bilan lisible des vingt cas du noyau (§14.24)

Le panneau God → Références → « Bilan des 20 scénarios de God » indique, pour chaque cas du noyau, le comportement couvert et ce qu’il faut encore vérifier ou construire. Le tableau est daté et ne change aucun dossier. Il ne compte ni les 118 scénarios complets du cahier, ni une validation navigateur ou une réparation autonome qui n’a pas eu lieu.

### Point de départ vérifié dans l’atelier (§16, GOD-T06/GOD-T17)

Le dossier téléchargé depuis God nomme une version de départ. Avant d’attacher un résultat à ce dossier, la répétition vérifie que sa copie compilée produit exactement cet identifiant de version. Une erreur de version arrête l’essai sans rapport de réussite; un dossier réel ne peut pas être combiné avec une injection de panne. « local » demeure réservé au développement sans identité publiée. Cette règle protège la répétition de la version de départ, non la signature d’un rapport tiers, la fusion d’un candidat modifié ou l’activation d’une nouvelle capacité.

### Une capacité installée n’est pas encore une capacité démontrée (§14, volet GOD-T06)

Le plan autorisé du projecteur automatique est désormais raccordé à son dossier de preuve. Sans opérateur ni projecteur installé, la demande ne peut pas être disponible immédiatement. Les quatre minutes actives d’installation peuvent ensuite rendre le bon film disponible sans opérateur. Cela ouvre le dossier sans le fermer. Seul le rendu natif du même film, sur le même écran et pour la tentative courante, peut ensuite vérifier l’automatisation; une autre salle, un autre film ou un opérateur présent au départ ou à la preuve ne comptent pas. Un lancement par le personnel suivi de son départ ne peut donc pas servir de preuve pour l’automate. Après rechargement, le dossier de préparation reste utilisable si l’installation, le même film au programme et le suivi ouvert coïncident. Une nouvelle tentative et de nouveaux pixels sont obligatoires. Ni l’ancienne tentative ni une preuve déjà enregistrée ne sont recréées.

L’essai passe par l’installation et le programme réels avec échantillons d’écran simulés. Le plan est écrit et borné à l’avance : God ne génère, ne compile et ne publie pas du code depuis le jeu. Ce volet ne remplace pas GOD-T06 intégral ni ne rapproche le lecteur YouTube.

### Conserver un paquet réellement testé, sans le publier (§16, atelier)

L’atelier local peut conserver l’archive exacte après compilation, sonde du Worker et tests : `node scripts/god-candidate.mjs --export-tested-package < dossier.json`. La sortie annonce l’emplacement d’un dossier temporaire qui contient uniquement le paquet de publication et son rapport. Le rapport contient l’empreinte SHA-256 du paquet; le paquet contient seulement le Worker et la configuration d’hébergement, sans source de test, clé ou sauvegarde. L’empreinte du Worker est vérifiée de nouveau avant archivage.

Sur le dossier correspondant dans God, « Lire un rapport d’essai local » puis « Comparer le paquet local » comparent les octets sur le navigateur, sans transfert. Un échec de compilation, de sonde ou de tests ne produit pas de paquet. Une correspondance des deux fichiers n’atteste ni l’identité du constructeur, ni la publication, ni l’activation, ni l’effet dans la partie. Ce premier export conserve la répétition de la version de départ : il ne produit pas de modification autonome du lecteur externe.

### Reprendre un chantier sur la version courante (§16, GOD-T17)

God propose « Reprendre sur cette version » pour le plus récent dossier encore ouvert de la même partie, lorsque le jeu est actif. La commande ouvre un suivi pour la version courante avec un numéro de mandat supérieur. Le problème et le lieu restent; l’ancien mandat, ses essais, sa preuve éventuelle et son droit d’exécution ne sont pas repris. Un dossier suspendu, annulé ou vérifié n’est pas redémarré par cette commande. La reprise ne fusionne pas de code et indique encore l’absence d’atelier raccordé.

La reprise de la partie protège aussi les bagages du cahier d’objets : si la copie contenait une valise, le démarreur refuse une section supprimée ou un contenant dont le contenu et les propriétaires ne sont plus cohérents. Le test donne la valise à Kaël avec une sacoche imbriquée puis vérifie qu’elle est toujours à lui, que les quantités survivent, et qu’un deuxième don ne peut pas survenir. Le test n’effectue aucun retour sur la sauvegarde réelle.

### Deux points de récupération distincts (§14 et §17, GOD-T15/GOD-T16)

Si un démarrage ou la lecture de la sauvegarde échoue, l’écran peut proposer deux fichiers différents : « Télécharger la partie actuelle » et « Télécharger la copie avant mise à jour ». Le premier relit au clic les octets du navigateur pour garder les événements plus récents, même si la version courante ne peut pas les interpréter. Le deuxième reste la copie fixe du point de contrôle. Deux copies identiques ne produisent pas de bouton redondant. Le téléchargement n’ouvre pas de partie, ne restaure pas la copie et n’écrit pas sur la sauvegarde. Les fichiers sont locaux et peuvent contenir des conversations à garder privées.

Essai avec démarrage forcé en échec, copie ancienne et capacité fictive plus récente : les deux téléchargements correspondent aux deux états exacts; la partie actuelle n’est pas écrasée. Il reste à vérifier le retour réel à une version antérieure et la conversion ou réintégration d’un objet incompatible. Aucun retour en arrière automatique n’a été ajouté.

### Le reçu d’un don de crédits reste acquis (§14, GOD-T13/GOD-T16)

La reprise traite le journal de dons comme un dossier à conserver. Elle vérifie le format, le compteur et les reçus existants, sauf les plus anciens lorsque la limite normale est atteinte. L’essai passe par un don de 12 crédits à Hana après le point de départ : les deux soldes concordent et une seconde confirmation ne refait pas le versement. Le journal absent, vidé ou modifié bloque la reprise sans écraser la partie. Les anciennes parties dépourvues de journal ne sont pas invalidées pour cette seule raison. Cela ne valide pas encore le retour de production ni la conversion d’objets après un retrait de capacité.

### Vérification interne du paquet d’atelier (§14, GOD-T09)

Après la comparaison de l’empreinte du fichier, God lit le paquet local avec une limite de décompression. Il exige les deux fichiers de livraison prévus et compare aussi l’empreinte du programme embarqué au rapport. Une archive avec une empreinte extérieure recalculée mais un programme différent est refusée. Les fichiers ne sont ni extraits sur disque ni exécutés par l’interface. Aucun rapport local, même cohérent, ne prouve l’identité de son auteur, une activation ou le résultat d’une scène. La recompilation exacte de la version de départ est nommée comme telle, sans la présenter comme une nouvelle capacité.

### Premier essai isolé d’une variante réellement différente (§14, GOD-T06/T09)

L’atelier peut prendre un dossier de l’écran externe et compiler une seconde version avec une capacité écrite et bornée à l’avance : relancer manuellement le même lecteur depuis la même salle et la même session. Il vérifie d’abord que la version réellement compilée correspond au dossier, applique uniquement le plan connu, puis exige un nouvel identifiant de paquet. En pause, ailleurs, sans contrôle de la partie ou depuis une ancienne commande, cette relance est bloquée. Elle ne lit pas l’image de YouTube et ne produit aucune preuve de lecture.

Commande de développement : `node scripts/god-candidate.mjs --rehearse-external-retry < dossier.json`. Le rapport reconnaît cette variante et le paquet est exporté seulement après les contrôles. L’option reste désactivée sur la version publique du code et n’est pas proposée dans le Site publié. L’atelier ne lit ni n’exécute du code issu du dossier, n’active pas le paquet et ne déclare pas le chantier vérifié. Restent l’attestation, l’activation contrôlée et la preuve de scène.

### Conditions réelles de placement du lecteur externe (§14, GOD-T06/T10)

Le lecteur n’est plus affiché sur un quadrilatère qui déborde du cadre ou dont les dimensions utiles descendent sous 200 × 200 pixels CSS après la perspective. Le message invite à changer de place ou à ouvrir la vidéo sur YouTube. Le diagnostic vérifie aussi les bords et les coins des commandes plutôt que de compter quelques clics au centre. L’essai de relance de l’atelier revalide ces conditions, la salle et la possession de la session, et un ancien bouton ne relance pas la vidéo une seconde fois. Le test utilise une surface simulée à 390 pixels de large ; aucune preuve de diffusion réelle. L’intégration actuelle ne reçoit pas les codes YouTube 101/150/153 ni l’événement de blocage de lecture automatique, donc ne les déduit pas d’un écran vide.

Références : [Dimensions et contrôles du lecteur intégré](https://developers.google.com/youtube/terms/required-minimum-functionality) et [événements et erreurs du lecteur](https://developers.google.com/youtube/iframe_api_reference).

### Lecteur séparé dans la salle (§14, GOD-T10)

Le bouton « Ouvrir le lecteur dans une fenêtre » offre, au cinéma, une présentation plane avec ses commandes sous la vidéo, pour les angles et écrans où la projection 3D est trop petite. Seul ce clic remonte l’adresse YouTube déjà choisie; le lecteur précédent est retiré, et une ancienne commande ne monte pas un deuxième lecteur. Le panneau ne s’ouvre pas si sa largeur ou sa hauteur utile descend sous 200 pixels; la fermeture et la perte de la salle ou de la session retirent le lecteur. Le bouton « Revenir au grand écran » revient à la surface normale. Cette présentation ne prouve pas ce qu’on voit dans le monde : aucun dossier d’image du grand écran ne peut être clôturé par ce panneau. Tests de l’interface simulée, sans réseau; la diffusion YouTube dans un vrai navigateur reste à constater.

### Index complet du dernier PDF

Le dernier fichier téléversé « Grand Cahier God · Architecture, agents et évolution (2) » contient 149 pages. Son index côté jeu cite les 118 identifiants et leur page de départ, vérifiés contre ce fichier précis : 20 GOD-T, 28 CAS, 8 RM, 12 INV, 10 DG et 40 ARCH-T. Les titres sont des repères de recherche; le PDF reste la définition de chaque test. Les 20 états du noyau demeurent partiels ou ouverts. Les 98 autres affichent « Bilan individuel à établir », ce qui ne dit ni que rien n’existe pour eux ni que le scénario est reçu. Les identifiants pourront servir au rapprochement des preuves et au bilan des écarts sans compter les réceptions deux fois.

### Basculer le vrai paquet construit, puis reprendre l’ancien en répétition (§14 et §17)

Pour le plan fixe de relance du lecteur, la sonde sert successivement les deux Workers réellement compilés : base, variante, puis base. Chaque étape contrôle le numéro affiché sur la page et le drapeau effectivement livré par le Worker. Les contrôleurs de sauvegarde sont identiques dans ces deux livraisons et vérifiés avant réutilisation. Entre les bascules, une partie synthétique réalise un don, puis le retour reprend le fichier récent plutôt que l’ancien. Le reçu et les deux soldes restent en place sans refaire le don. Le paquet d’essai n’est pas exporté si ce parcours échoue. Ce parcours local ne publie ni n’active une candidate sur le Site, ne teste pas les pixels et ne prouve pas la migration d’un objet incompatible.

### Parcours de test du lecteur dans une partie séparée (§14, GOD-T06/T10)

La variante de relance du lecteur peut désormais être essayée dans l’interface du jeu via `/?qa=1&cinemaTrial=1`. Le bandeau identifie la partie d’essai, les données du jeu restent dans la session du test et les appels OpenAI sont désactivés. Il faut encore ouvrir le cinéma et soumettre un lien de sa propre initiative. Le paramètre `cinemaTrial=1` seul ne change ni la partie normale ni ses commandes. La relance reste conditionnée à la même salle, au même lecteur et à une surface utilisable. L’ouverture de cette session ne constitue pas une autorisation de publier la variante, une preuve de lecture ou une intégration automatique de God.

La fenêtre affiche la vraie commande et non une promesse de dialogue; les essais exécutés restent des tests de contrôleurs et d’interface simulée sans chargement d’une vidéo YouTube.

### Mire locale dans le lecteur d’essai (§14, GOD-T10 / CAS-16)

Dans la partie d’essai avec la relance du cinéma activée, la commande « Essayer le lecteur sans YouTube » monte une mire autonome et identifiée dans le même emplacement et avec les mêmes commandes de placement qu’un lecteur externe. La fenêtre et la relance utilisent cette mire sans URL ni réseau. Le bouton de signalement au régisseur est absent pour ce test; la mire ne peut ni ouvrir un incident YouTube ni prouver une vidéo. Les tests vérifient l’entrée de jeu simulée, le refus hors QA, le bac à sable du cadre et l’absence de source externe.

### Lampe de l’atelier : dossier lié au modèle et non au bouton (CAS-08 / RM-06, partiel)

Le vrai essai de réparation compare l’action acceptée au matériau émissif de la lampe dans le modèle actif de la même pièce. Le savoir-faire, le lot de pièces et le résultat conservé ne sont pas confondus avec une image effectivement visible. Si le matériau manque, God ouvre un seul dossier pour cet appareil dans cet atelier. Après la réparation, le bouton de revérification actualise le modèle et peut clore ce même dossier sans rendre un composant ni avancer l’horloge. Les actions refusées, l’ancienne interface ouverte ailleurs et une mesure inexistante ne valident rien. Tests du modèle réel et de l’interface. Reste la mesure du rendu à l’écran et la réception complète des scénarios, notamment réservations, états d’usage, sortie et autres lampes.

Le témoin de cette lampe dispose aussi d’une preuve distincte de pixels. Le jeu retient trois échantillons du vrai cadre, avant la réparation; après l’essai et fermeture du panneau, il exige le même angle, la même résolution, le même rendu, la même pièce et une vue libre dans la même session. Le journal distingue ce constat de l’état du modèle. Un témoin hors cadre, une reprise, une autre vue ou une simple nouvelle lecture du modèle ne suffisent jamais. Ce contrôle mesure le témoin en façade, pas toute la pièce. Tests par le vrai rasteriseur de compatibilité; pas d’essai WebGL en session publiée.

### Prologue : finitions du décor d’arrivée

Le prologue conserve ses interactions et ses indices, mais les voûtes, cadres, assise, boîtiers et valise ont de vraies courbes de géométrie. Les finitions de céramique, d’émail rainuré et de textile sont réservées à cette pièce, sans téléchargement d’images. Le sol reçoit un éclairage de proximité et une ombre douce sous la banquette, calculés pour ce lieu. Les versions WebGL et de compatibilité utilisent les mêmes motifs; le rendu logiciel a été vérifié en paysage et en portrait. Aucun changement à la progression ni au format de sauvegarde.

### Inventaire sans piège clavier (INV01)

La touche I ouvre l’inventaire en jeu, et Tab reste la navigation clavier native. La saisie, les raccourcis modifiés, les répétitions et un autre dialogue ouvert ne déclenchent rien. Le bouton Inventaire reste visible et utilisable au toucher. Fermer et Échap ramènent le focus au bouton d’origine ou à la scène, et effacent les commandes de déplacement enfoncées, sans changer de salle ni voler le focus à un autre dialogue qui s’ouvre. Test d’interface simulée : raccourcis, focus, sortie de l’inventaire et position inchangée. Réception clavier et tactile sur navigateur réel non effectuée.

### Retrouver un transfert de crédits sans le relancer (INV11, crédits locaux)

Le numéro est réservé dans la sauvegarde avant la confirmation. La confirmation règle les deux soldes et écrit le reçu dans la même sauvegarde, avant la réplique du personnage. Si l’affichage échoue ou si le panneau ferme, Inventaire → Mes transferts de crédits permet de rechercher ce numéro dans les reçus conservés de la même partie. Une annulation après règlement ne débite ni ne rembourse. Sans reçu conservé, le jeu ne déduit pas un paiement, ni ne relance la demande. Le test simule une réplique interrompue, puis recharge le reçu exact sans second effet. Ce parcours concerne les crédits fictifs locaux, pas des transactions réseau ou des paiements réels.

### Rangement à domicile et commandes périmées (INV02, partiel)

L’inventaire distingue les rangements du logement où Cindy se trouve du sac qu’elle porte. Il indique l’occupation du frigo, du placard et de la penderie et permet de les repérer, sans accès distant. Le transfert se fait auprès du meuble. Un contrôle fermé ou remplacé ne peut plus transférer une unité; un double clic sur le même contrôle ne déplace pas de deuxième objet. Le parcours de test prend une banane en main, range les deux unités par deux commandes distinctes, constate leur absence du sac et des commandes de consommation dans la rue, recharge, puis en reprend une. Le décor de la main n’est pas une copie. Les capacités, les trois catégories et l’expiration du bail sont couvertes séparément. Restent le raccordement de la tenue et des identités d’objets uniques pour la réception intégrale d’INV02.

### Retrouver un constat et annuler le bon suivi (GOD-T20, première partie)

Chaque dossier conservé a une référence exacte, recherchable dans Chantiers et historique. Le constat courant est téléchargeable localement : état, motif, minutes du jeu et type de preuve réellement consigné. Ce résumé n’inclut aucun dialogue ni URL et ne fait pas office de rapport signé ou de reçu de coût. La commande d’annulation ou de reprise refuse un ancien panneau si le dossier a changé; elle demande la partie active et arrête uniquement le suivi, sans prétendre annuler les actes passés. Un essai annule un suivi, conserve le résultat distinct d’un autre film et retrouve ces deux références après export et recharge. Cela ne couvre pas encore l’annulation par bénéficiaire d’un chantier partagé, la répartition des coûts ni l’apprentissage par acteur.

### Répétition d’une reprise invalide et retour au paquet de secours (GOD-T13/T15/T16, partiel)

La validation du point calme et de la reprise refuse désormais la disparition du registre des objets déposés quand la partie en possédait un. Une reprise ne peut ni réutiliser un ancien numéro, ni attribuer celui d’un objet encore au sol à un autre article ou emplacement. Une reprise après une récupération légitime reste possible; une partie plus ancienne qui n’avait pas ce registre n’est pas refusée pour cette seule raison.

La répétition locale utilise les deux Workers réellement compilés, sans réseau. La copie effectue un achat et un dépôt après la capture de départ. Une migration simulée qui ferait disparaître le registre est refusée avant la bascule. Après un don réalisé dans la candidate, une reprise défectueuse injectée marque la récupération; la copie préparée et les derniers octets restent distincts. Le paquet de secours reprend ces derniers octets : achat conservé, objet au sol au même identifiant, reçu sans deuxième versement. Aucun site n’est activé ni ramené en arrière dans cet essai; il ne convertit pas d’objet dépendant d’une capacité retirée et ne prouve pas la reprise dans un vrai navigateur.

### Motif d’attente au point calme (GOD-T14/T17, partiel)

Quand une nouvelle version est annoncée, le bandeau distingue une action encore ouverte, le délai au calme, un manifeste non confirmé, l’impossibilité d’enregistrer le point de reprise et la copie des médias non vérifiée. Un nouveau manifeste efface la raison liée à la version précédente. Une tentative refusée ne recharge pas; l’actualisation de la conversation utilise le même diagnostic sans envoyer son brouillon. Les motifs restent de simples codes locaux, sans contenu de sauvegarde. Le test force le refus, un remplacement de manifeste puis une reprise; il ne déploie pas de candidate dans une session utilisateur.

### Relancer seulement le trajet observé (GOD-T12, partiel)

Un blocage continu dans la rue donne au régisseur un repère de trajet (routine et destination exactes) et un numéro d’observation propre à la session active. Le mécanisme de détour compare encore la routine et le point d’arrivée juste avant d’agir. Un simple lieu homonyme, un rendez-vous changé ou une conversation volontaire ne déclenche donc pas ce détour. La preuve de déplacement porte sur le même numéro; un ancien constat n’efface pas un nouveau blocage au même lieu. Les repères précis restent en mémoire locale de la session, pas dans le journal durable. Les scènes d’essai confrontent un mur réel, une conversation de contrôle et deux trajets au même lieu. Ce lot ne remplace ni l’horaire, ni la réservation, ni la collision, et ne traite pas encore tous les blocages intérieurs.

### Un refus de visite n’est pas une panne (GOD-T03, visite au palier)

Le jeu distingue le silence, le manque de disponibilité et le choix de garder son logement privé. Seul ce dernier est enregistré comme réponse observée, sans recopier les mots ni supposer un motif intime. Le journal ne le confond pas avec une visite réalisée, et aucun dossier de défaut n’est ouvert. L’alternative permet de consulter les lieux publics depuis le palier, sans prendre rendez-vous ni ouvrir l’appartement. L’essai du vrai contrôle de porte confirme qu’un refus ne change ni permission, ni personnalité, ni horaire, ni solde et ne devient pas un souvenir de visite après reprise. Ce lot ne couvre pas la vente d’un bien personnel.

### Dépôt : repérer un créneau court sans inventer une présence (GOD-T05, partiel)

La prévision examine les minutes réelles de la simulation. Elle ignore un chevauchement trop court et peut trouver un créneau de neuf minutes qui commence entre deux repères de cinq minutes. Ni un horaire ni une prévision ne rendent l’illustration publique : l’artiste et Rémy doivent se trouver à l’intérieur de la Mnémothèque ouverte. L’essai traverse un premier créneau trop court, un second où Rémy ne se présente pas, puis une vraie remise du même projet dans l’essai moteur. Aucun remplacement ni mutation d’horaire; pas de preuve pour les autres services.

### Deux œuvres, un seul cadre (GOD-T04, partiel)

Deux demandes portant sur des illustrations différentes ne peuvent pas réserver le même cadre du Virage, même à la même minute. Le moteur enregistre la première réservation avant de notifier le journal et la retrouve après recharge. Pas de réservation depuis un onglet passif, caché ou en pause. Noor parle de l’étape réelle (réservation, récupération, livraison ou accrochage), sans annoncer un départ pendant le quart du transporteur. L’accrochage ne certifie pas l’image visible. L’essai vérifie une concurrence sur le cadre et les quatre actes uniques. La sélection entre deux exécutants autorisés avec solution de repli reste à éprouver.

### Le contrôleur refuse une bascule tant que la conversation ou la reprise n’est pas prête (GOD-T09/GOD-T14, partiel)

La répétition utilise le contrôleur de mise à jour et lit le manifeste servi par les deux Workers réellement compilés. Un échange ouvert empêche la mise à jour automatique; même sur demande, une projection puis un registre de sauvegarde incomplet bloquent le rechargement. Quand ces deux obstacles sont levés, le point de reprise contient le brouillon et sa position de lecture; l’essai recharge une fois seulement. Il garde le parcours de secours sur les dernières données. C’est un essai local, pas une activation sur le site ni une conversation rouverte dans un navigateur; aucun message n’est envoyé.

### Réouvrir un suivi sans recevoir un résultat périmé (GOD-T18/T20, partiel)

Mettre un suivi en pause ou l’annuler invalide aussitôt l’analyse en cours de ce dossier. La relance dans la même minute n’accepte pas l’ancienne réponse. Réactiver un dossier annulé ouvre une nouvelle mission unique, sans réautoriser une analyse révoquée. Les autres dossiers et les actes passés restent intacts. La preuve doit encore provenir de l’action dans le jeu. Tests locaux du superviseur, sans appel à OpenAI ni preuve d’annulation de frais chez le fournisseur.

### Modèle choisi et modèle observé ne sont pas la même mesure (GOD-T19, partiel)

L’aide du jeu indique le modèle configuré, puis, pour chaque voie, le dernier nom de modèle réellement renvoyé par le fournisseur et le délai mesuré côté serveur. Le compteur ne présente pas un réglage comme un appel réussi, ni une mesure comme une moyenne. Les anciens compteurs locaux restent lisibles et aucune réplique, clé ou facture n’est stockée. Ce tableau n’est ni une preuve d’accès au modèle pour toutes les futures requêtes ni un plafond de dépenses. Les tests simulent OpenAI sans faire d’appel payant.

### Ilan : le départ est une action, pas une réplique (ARCH-T02/03, partiel)

« On y va enseble » passe par le trajet accompagné, même avec cette faute. Un lieu mentionné par un modèle ne peut servir de destination que s’il correspond à l’itinéraire actuel du personnage et que le moteur contrôle le vrai accès public. Un lieu non confirmé doit être précisé. Quand le départ est accepté par le moteur, le chat ferme et le bandeau identifie le guide et le lieu. En cas de fermeture du lieu ou de quart, le personnage le dit sans faire de promesse. Les formulations comme « Allons jusqu’au jardin à ton rythme » ne sont plus acceptées en tant que départ si elles proviennent du texte généré. L’essai ouvre le véritable contrôleur d’accompagnement et confirme le premier déplacement avec le navigateur de rue du moteur, sur un scénario isolé. Il ne prétend pas rejouer la partie réelle de Cindy.

### La question sans réponse reste visible (DG-02 / GOD-T18, partiel)

Une question dont aucune réponse n’est conservée est signalée à la réouverture du dialogue, même après rechargement. Le statut ne se fait pas passer pour une réplique du personnage et n’invente pas la cause de l’interruption après coup. La commande remet uniquement le texte dans la saisie si elle est libre; elle ne fait aucun renvoi, n’écrase pas un brouillon et refuse un bouton périmé. Les tests reprennent une copie de conversation locale et vérifient les contrôles, sans message livré à OpenAI.

### Quand le fournisseur signale son plafond (GOD-T18/T19, partiel)

Le jeu distingue les 429 de plafond de projet ou d’organisation des ralentissements ordinaires. Après ce signal, l’onglet ne renvoie pas d’appel concerné sur la même clé pour le reste de cette session. Les voies à clé distincte ne sont pas présumées appartenir au même projet. La simulation locale reste jouable; une question refusée reste au fil et une mission de God ne reçoit pas de fausse preuve. Aucun modèle payant de secours, changement de plafond, calcul de facture ou nouvelle tentative automatique n’est ajouté. Essais sur trois voies avec réponses simulées. [Codes de plafond OpenAI](https://developers.openai.com/api/docs/guides/spend-limits).

### Une assise différente ne prouve pas le siège signalé (CAS-07, partiel)

Une demande liée à un siège précis ne se ferme pas si la joueuse s’assoit sur un autre siège dans la même pièce. Un constat plus récent rend l’ancien bouton inutilisable et une preuve antérieure au dernier constat est refusée. Un signalement général sans siège identifié peut être suivi d’une assise constatée sur une place libre. La preuve vient toujours du contrôleur de posture et ne transforme pas la position assise en réparation d’un autre siège. Tests de dossier et régressions de la commande de conversation.

### Se relever en gardant un objet en main (CAS-06, réception moteur/DOM)

Le parcours d’essai utilise le vrai inventaire et le vrai banc du parc. Cindy prend sa bouteille en main, s’assoit, puis une collision temporaire bloque sa sortie. Une tentative de déplacement ne traverse pas l’obstacle et affiche le blocage; l’inventaire indique qu’il faut se relever pour déposer, mais la bouteille reste en main. Une fois la sortie dégagée, F ramène Cindy debout dans une position sûre, avec les commandes rétablies. L’essai compare l’objet tenu, son stock, le sol et les crédits, puis rouvre la sauvegarde de test pour confirmer qu’il n’y a ni perte ni double. Pas de test en navigateur ni de système de déplacement de chaise ajouté.

### Une vraie chaise mobile au café (CAS-05, réception moteur/DOM)

La commande près de la chaise du côté gauche propose un déplacement latéral et une vérification devant la porte. Le passage dangereux et un trajet occupé ou réservé sont refusés sans modifier la scène. Le déplacement autorisé conserve la même identité, déplace son support dans le même instant que le rendu, remplace les approches et réutilise la révision de navigation de la pièce pour les habitants. Cindy peut ensuite s’y asseoir et se relever au nouvel emplacement. Le test exerce le panneau, le refus, le changement, la réouverture de sauvegarde et la protection des boutons périmés. Les chaises des autres lieux restent fixes. Il ne s’agit pas d’une autorisation de déplacer des meubles arbitraires.

### Récupérer la vraie commande du siège signalé (CAS-07, parcours de récupération)

Le journal **Assises · demandes et preuves** propose **Revérifier cette assise** uniquement sur place. Si un siège précis est déjà lié au dossier, la répétition ne bascule pas vers un autre siège et ne ferme pas la demande parce que Cindy est assise ailleurs. Le moteur vérifie à nouveau le support, le trajet, la place et les réservations. Si l’action est utilisable, le journal rouvre le vrai panneau de cette assise sans changer la position; Cindy doit choisir **S’asseoir**. Aucun changement d’ambiance ou de lumière ne résout la demande. Le test retire temporairement le support d’un vrai banc, persiste le dossier, restaure le support et vérifie que le bouton ne produit de preuve qu’après une assise réelle. Le jeu ne reconstruit pas automatiquement un siège détruit et ne retire pas les obstacles.

### Accusé du circuit de la Galerie des reflets (analogue de CAS-08)

Le bouton affiche une commande en attente. Le niveau et le dossier ne changent qu’au premier traitement par la scène active, si la partie est au premier plan et autorisée. Un numéro de commande non réutilisé dans la session distingue les demandes abandonnées des nouvelles demandes, même à révision égale. Un départ de la pièce abandonne la commande non appliquée; la sauvegarde ne contient ni commande en attente ni échantillon de rendu. Un accusé ne prouve toujours pas l’effet à l’écran : la comparaison par pixels demeure indépendante. Les tests pilotent le vrai raccord moteur avec un accusé différé, dupliqué, ancien ou de la mauvaise salle. Ce parcours couvre le panneau de la galerie, pas la réception complète des CAS-08 à CAS-10 ni la commande en langage naturel.

### Galerie des reflets : deux sources distinctes, avec essai réversible (CAS-10, volet réglage)

Deux lampes physiques, gauche orange et droite bleue, ont désormais chacune trois niveaux et leur propre révision. L’essai est un état de session, non une modification permanente. Le quitter restaure la préférence seulement si l’essai est encore celui qui s’applique ; une préférence enregistrée entre-temps prévaut. Quitter la galerie ou recharger termine les essais sans toucher aux préférences. Le réglage général reste indépendant. Le moteur ajuste l’émission de chaque luminaire ; le jeu ne certifie ni un éclairage des surfaces autour de chaque lampe, ni une commande par dialogue, ni une preuve de pixels par lampe. Ces trois points restent à intégrer et à tester.

Le volet rendu ajoute deux plaques mates réceptrices et deux faisceaux locaux sans chevauchement. Le moteur WebGL calcule la tache par fragment et le mode de compatibilité par petite face. Un test du véritable rasteriseur compare trois pixels par plaque : régler la gauche change uniquement les points à gauche, puis régler la droite uniquement ceux de droite. Le bouton ne dit pas que le joueur a vu l’effet. Le suivi de preuves individuel dans le journal et la commande par dialogue ne sont pas encore intégrés.

Le volet preuve relie chaque lampe à son dossier dans le journal. Après un changement, il compare trois points sur chacun des panneaux à appareil et vue identiques. Il ne valide le panneau visé que si les trois points suivent le sens attendu et que les trois points voisins restent stables. Une obstruction, un changement dans l’autre lampe, un changement de caméra ou une référence périmée ne certifient rien. Trois lectures valides sans l’effet attendu signalent l’absence de confirmation. La commande à partir d’un dialogue reste à raccorder.

En conversation sur place, une demande nommant une seule lampe et un niveau prépare une commande, sans changer la scène ni attribuer de pouvoirs particuliers à l’habitant. Le bouton explicite permet de confirmer une préférence ou un essai. Le jeu revérifie la proximité, la salle, le droit d’agir et la révision de la lampe. Il distingue ensuite le réglage appliqué de l’effet mesuré et ne confirme aucun effet en l’absence de pixels comparables. Les commandes imprécises demandent une précision ; hors galerie, elles ne donnent pas accès aux lampes. Le parcours s’arrête à cette commande bornée ; il ne rend pas une promesse verbale exécutable dans d’autres lieux.

### Éclairage général demandé au chat (CAS-08)

À portée d’un habitant dans la galerie, une demande comme « augmente l’éclairage général » prépare un seul bouton de confirmation. Il y a trois états distincts : attente du circuit, réglage appliqué, et variation mesurée ou non. L’accusé de la scène exige la salle active et la révision exacte ; les anciennes commandes, un départ avant traitement et une répétition ne changent pas le niveau. L’éclairage général est une préférence ; pour un essai réversible, il faut nommer une lampe individuelle. Un test du vrai gestionnaire retarde l’accusé, change de salle, puis distingue la mutation légitime de la preuve d’image.

### Contester l’effet dans le chat de la galerie (CAS-09)

« Je ne vois pas de différence dans l’éclairage général » vise le dernier réglage réellement appliqué dans la session. Le signalement ne touche pas l’intensité ni les lampes et ne transforme pas une commande en attente en résultat. Il rouvre le même dossier et rend caduque la comparaison précédente. Une répétition conserve ce dossier sans écrire le même signalement une deuxième fois. Le jeu propose de revenir au niveau précédent puis de comparer sans bouger. Après rechargement, les mesures ne sont pas restaurées : on peut réaliser un nouvel essai, tandis que le dossier durable reste indépendant.

## Suite proposée : du dossier à une vraie correction et à ses images

- **Fonctionne aujourd’hui :** le jeu détecte certains écarts, les confie à des observateurs spécialisés et conserve diagnostics et preuves dans Agents. Un dossier borné peut partir vers l’atelier local. Une répétition sur une copie construit et teste un candidat prédéfini; elle ne permet pas à God en ligne de modifier le code. Les œuvres procédurales du jeu et les images témoins du cinéma peuvent déjà devenir des fichiers; ni l’une ni l’autre ne démontre la génération d’un nouvel élément à la demande d’un agent.
- **Premier parcours à raccorder :** God transmet un problème précis avec les critères d’acceptation. Un agent développeur se limite à une branche isolée; un autre contrôle les changements, les tests, et la sauvegarde à partir d’une partie synthétique. L’atelier renvoie le candidat, une comparaison avant/après et le rapport. L’agent n’obtient ni accès à la partie réelle ni secret de production. Une proposition ne compte pas comme une correction livrée.
- **Publication distincte :** prévisualisation privée, activation au point calme après approbation, protection de la sauvegarde et possibilité de retour. God ne clôt le dossier que lorsque la preuve vient de la scène et de la version activée.
- **Créations distinctes :** un agent artiste reçoit un mandat et renvoie un fichier image ou un nouvel accessoire avec une prévisualisation. Le candidat vérifie que le fichier est utilisé au bon endroit, qu’il respecte la direction artistique et le budget du jeu, puis livre avec le code et son rapport. Rester sur une création inspectable avant de généraliser aux objets interactifs.

### Premier chantier d’art et de code : Balise Prismatique

Dans Régisseur → God → Chantiers et historique, « Préparer une création : balise Prismatique » enregistre et exporte un mandat attaché au cycle et à la version de la partie. Ce mandat contient une capacité et un lieu prédéfinis, jamais du code, un chemin, une commande ou des données de la joueuse.
L’atelier de développement peut recevoir ce dossier avec `node scripts/god-candidate.mjs --rehearse-avenue-art < dossier.json`. Il vérifie la version de départ, effectue une modification de source limitée à la recette approuvée, compile un paquet distinct et valide les modules et le parcours protégé. La variante réserve l’image à la partie d’essai ouverte avec `/?qa=1&artTrial=1`; elle ne s’active ni dans la version publique du code, ni dans une partie normale. Le rapport peut être comparé aux octets du paquet sans les exécuter depuis le navigateur. Ce premier patron éprouve le transfert dossier → code différent → aperçu, pas une génération de code libre, un atelier hébergé en tâche de fond ni une activation automatique. Le dossier ne devient pas vérifié par la seule compilation.

### Aiguillage de l’atelier local et répétition de retour arrière (§14–16, GOD-T06 / GOD-T15 / GOD-T17)

Une seule entrée locale, `node scripts/god-candidate.mjs --dispatch-dossier < dossier.json`, associe le type validé du dossier à la recette approuvée (relance du lecteur ou balise Prismatique). Le dossier ne peut fournir ni code, ni plan, ni chemin. Un dossier d’une autre version est refusé. Les deux variantes passent maintenant par la répétition d’activation et de retour arrière. Pour la balise, le contrôleur charge le module réellement servi et vérifie le verrou d’essai et les opérations de dessin; il ne mesure pas les pixels affichés par un navigateur. Une migration incomplète doit empêcher le passage. Après retour à la version précédente, le solde, l’objet déposé et l’achat de la partie synthétique restent lisibles, sans répéter le transfert de crédits.

Ce n’est pas encore une liaison depuis le jeu en ligne, une attestation indépendante, un déploiement ou une réception complète. Les deux recettes restent prédéfinies. Les autres capacités du PDF ne sont pas automatiquement générées ni validées.

### File de mandats locale

Le module d’atelier `scripts/god-local-intake.mjs` accepte les deux formats de mandat existants et les associe à une référence compilée précise. Un doublon relit le même travail; une génération plus récente invalide une réponse tardive. Un seul chantier s’exécute à la fois. Le statut « prêt » exige les contrôles, la répétition d’aller-retour et les empreintes du nouveau paquet. Le rapport ne contient aucun chemin de fichier et ne dit pas que la correction est activée, ni que la scène est vérifiée. La file est en mémoire, bornée à une session, et n’est pas encore accessible depuis le jeu.

### Premier raccord du jeu d’essai à l’atelier local

Sur une copie de développement, après `node scripts/build.mjs`, lancer `node scripts/god-local-bridge.mjs`, puis ouvrir `http://127.0.0.1:5183/?qa=1`. Dans God : Chantiers et historique, préparer la balise Prismatique puis cliquer « Construire un essai local ». Le jeu transmet le mandat courant à la file et relit le compte rendu de la construction séparée. L’adresse répond uniquement sur la boucle locale, l’atelier doit être démarré exprès et la partie d’essai utilise un stockage séparé. Les requêtes hors origine, versions périmées et données ajoutées au mandat sont refusées. Le rapport ne modifie ni la sauvegarde ni la version active; aucune activation, publication ou modification libre du code. Le lanceur Windows ordinaire et le jeu hébergé n’offrent pas ce bouton.

### Aperçu sur une origine locale séparée

`node scripts/god-local-preview.mjs < dossier.json` reconstruit la recette approuvée depuis la version de départ, refait les tests, vérifie les empreintes de l’archive et du programme, puis sert le candidat seul sur un port local éphémère. Le démarrage impose le mode QA et la variante du dossier. Aucune archive choisie par la joueuse n’est exécutée, aucun accès à la version d’origine, à l’atelier ou à OpenAI n’est ouvert depuis cet aperçu. Le port se ferme après dix minutes ou à l’arrêt du programme. Le test compare les deux versions et vérifie la présence de la balise dans le module réellement servi; il ne mesure pas les pixels du navigateur, ne rend pas le lien accessible depuis un autre ordinateur et n’active rien dans la partie.

### Ouvrir le paquet déjà testé depuis God (atelier de développement local)

Une fois le chantier prêt, « Préparer l’aperçu du candidat testé » ressert le paquet déjà construit, sans le recompiler. Les empreintes de l’archive et du programme sont revérifiées avant l’ouverture. « Ouvrir l’aperçu isolé » vise une autre origine sur la boucle locale, avec une partie d’essai, sans API en écriture et sans réseau externe autorisé. L’aperçu se ferme à dix minutes, quand le mandat est remplacé ou à l’arrêt de l’atelier. Les essais réels HTTP lisent la bonne variante de la balise et le manifeste du candidat, tout en confirmant que le jeu de départ ne change pas. Pas de publication, d’activation ni de preuve de pixels. Cette commande reste réservée à l’atelier de développement local.

### GOD-T06 : comparaison reproductible du mur de service

`node --test --test-name-pattern='balise Prismatique' tests/rendering.test.mjs` compare la vraie géométrie de l’avenue au point de vue x=0, y=1,68, z=25, tourné vers son mur de service (z=31,78), en lumière fixe. Le test utilise le dessin source de la balise, les triangles d’encre et le moteur de rendu logiciel du jeu. L’essai ne modifie que des pixels appuyés sur le mur, devant sa surface selon le tampon de profondeur. Sans l’un des deux verrous QA, ou après le retour au réglage d’origine, les pixels et la profondeur sont à nouveau identiques. Le contrôle du paquet servi est distinct de ce test de rendu. Il ne s’agit ni d’une capture de navigateur/WebGL, ni d’une activation dans une partie, ni d’une recette reçue.

### CAS-08 à CAS-10 : le cadrage fait partie de la preuve

Le zoom de la loupe fait désormais partie du cadrage comparé pour l’éclairage général et les deux lampes. À position de caméra inchangée, deux zooms ne désignent pas forcément la même surface. En mode de compatibilité, l’éclairage général ignore aussi le tampon lu s’il ne correspond pas à l’intensité appliquée et aux dimensions actuelles. Le test du vrai échantillonneur injecte une image nettement plus claire d’un autre zoom, puis une image obsolète. Ni l’une ni l’autre ne certifie l’effet. Trois images comparables sans changement ouvrent le diagnostic d’absence d’effet; un nouveau changement comparable peut encore être confirmé. Les trois scénarios sont reliés aux preuves et aux limites dans le registre, sans marquer la recette en navigateur comme terminée.

### CAS-11 à CAS-13 : ne pas confondre lecture et écran visible

Le film local lancé depuis le cinéma ferme le menu. Si le chat ou un panneau couvre la scène, les images ne comptent plus comme preuve. Le jeu écarte aussi les pixels quasi noirs, proches du cadre noir du projecteur, et les points illisibles au lieu de valider une variation de bruit ou d’interrompre la boucle de rendu. Le test appelle le vrai raccord de lancement et de composition avec une sortie d’écran contrôlée : deux images quasi noires et deux images couvertes ne produisent aucun succès; après disparition de l’obstruction, deux images lisibles différentes valident la même tentative. Cette preuve ne simule ni une lecture YouTube réelle ni un refus d’autoplay du navigateur (CAS-14), et ne remplace pas la recette visuelle.

### CAS-16 : le refus externe ne remplace pas le choix

Si le lecteur externe est actif et que Cindy signale un écran noir dans le chat de la salle, le jeu ouvre le diagnostic et retire le lecteur sans déclarer une réussite. Il laisse deux choix explicites : consulter les films d’Aurora, ou revoir dans le champ de la télé le lien déjà choisi. Rétablir le champ ne déclenche aucune requête média et n’enregistre pas le lien dans la sauvegarde. Le test appelle le vrai gestionnaire de chat et exerce les deux boutons, sans réseau externe. La recette en navigateur avec refus d’intégration et vrai film local reste à faire. Ce parcours ne couvre pas un blocage d’autoplay et ne prétend pas y remédier.

### CAS-15 : Enzo n’obtient pas les commandes par sa seule présence

Le jeu utilise la même liste de projectionnistes autorisés pour la préparation planifiée et le pupitre en activité. La présence requiert un quart de travail dans la salle et un déplacement terminé, pas simplement un nom dans l’horaire. Sur place, Enzo peut expliquer les pièces du projecteur sans se déclarer autorisé; il indique le seul opérateur trouvé ou offre de consulter l’état de la séance. Le jeu ne consigne plus une planification sans opérateur comme une action personnelle du créateur du film. Les tests pilotent le vrai moteur et le vrai raccord du chat. Ils n’attestent ni une réparation physique accomplie ni une projection observée dans un navigateur.

### GOD-T06 : rappeler un Angel en veille, sans le faire travailler

Le volet God, sous « Angels · Missions », donne accès au carnet de chaque Angel observateur déjà créé. La fiche rappelle sa procédure, les preuves que son rôle admet et jusqu’à cinq preuves confirmées, datées par cycle et version. Le carnet ne rend aucune mission active, ne transmet aucune analyse, ne déclenche pas d’appel OpenAI et ne modifie ni la partie ni le journal. Le test vérifie la lecture après remise à zéro et changement de version, en écartant une mission sans preuve. Ce rappel concerne les observateurs reliés au jeu; la preuve exacte de la balise après une activation de bout en bout n’est pas encore attachée à un carnet d’Angel.

### CAS-01 à CAS-04 : assise et réservation avant la preuve à l’écran

Le registre relie maintenant les quatre premiers cas à leurs essais moteur. Il existe un aller-retour « s’asseoir, se lever », un refus qui laisse l’occupant en place avec une autre assise disponible, un essai simultané où une unique chaise garde le même titulaire malgré des listes d’arrivée inversées, et un scénario injecté de séparation. Pour ce dernier, l’interaction directe ne déplace jamais Cindy et le vrai gestionnaire de chat ouvre un dossier de passage bloqué plutôt que d’inventer un refus social ou une réparation. Les quatre documents de suivi de ces scénarios indiquent aussi ce qui manque, notamment l’observation dans le navigateur.

### CAS-17 à CAS-23 : circulation et attente légitime

Deux nouveaux essais du moteur couvrent d’une part les arrivées simultanées en cantine, avec personnel, clients et visiteurs répartis selon leurs activités, et d’autre part une pause en plein passage à deux sens : les mêmes titulaires, coordonnées et temps d’animation se conservent et la reprise suit exactement la trace sans pause. Le registre sépare ces essais du passage à deux sens déjà couvert, de l’exclusion des files et conversations du détecteur de panne et du détour après l’apparition d’un obstacle. Pas de recette complète : le test conjoint d’une file lente servie près d’un échange, la séquence d’oscillation à graine fixe et l’encombrement matériel valise plus chariot restent à établir.

### CAS-24 et CAS-28 : intention confirmée et continuité

Au café, un ordre actuel comme « Peux-tu déplacer cette chaise ? » peut ouvrir ses options depuis la conversation, sans déplacer automatiquement l’objet. Le récit au passé, la citation, la négation et l’hypothèse ne touchent ni au monde ni au journal. La commande est revalidée à l’usage (même salon, interlocuteur accessible, partie active), puis le bouton physique existant contrôle support, occupants et passage. Le test pilote le vrai raccord du chat et la vraie chaise. Le registre pointe aussi séparément vers la preuve de continuité des biens à la mise à jour et de remise au seuil sûr d’une ancienne position invalide. Pour CAS-28, ces deux preuves n’ont pas encore été assemblées en une seule vraie session.

### CAS-27 : reçu répété, pas une deuxième remise

Relancer la même confirmation d’une commande de vêtement terminée relit son reçu, y compris après rechargement. La réponse indique qu’il s’agit d’une répétition et ne contient pas un objet à livrer : aucun paiement, transfert, notification ou nouvel enregistrement. Une horloge antérieure à la remise ne donne pas ce reçu et un échec de paiement avant remise reste un échec. Les tests de commande et d’intégration conservent une vente et les mêmes soldes. La recette en navigateur avec la réponse retardée et les écrans maximaux du cahier reste partielle.

### Conversations : reprise entre habitants et reprise du chat joueur

Dans une reprise entre deux habitants, l’exemple historique de Pavel et Zara se terminait après la seule phrase « Attends, je recule pour vérifier les deux angles. » Le moteur reproduit ce cas à partir du reste enregistré du dialogue et laisse maintenant la discussion remise, sans mouvement inventé ni gain d’affinité de conclusion. Une seule réponse qui répond réellement à la question peut toujours clore un échange. Le test vérifie la réplique, le sujet, l’absence de conséquence fabriquée et le classement conservé après recharge. Ce changement ne modifie pas la cadence de la ville.

Le scénario DG-03 du PDF est distinct : Cindy reprend elle-même son chat avec Pavel puis Zara. Le registre désigne comme preuves partielles l’isolement déjà éprouvé par interlocuteur et la reprise d’un brouillon sans l’envoyer. La séquence complète, y compris la suppression des banalités sans perdre les souvenirs importants, reste à vérifier.

Le parcours DG-03/DG-06 est désormais joué par le vrai gestionnaire de chat avec réponses simulées : recharge des historiques de Pavel et Zara, disparition des plus anciennes banalités, reprise de deux sujets différents et réception de Zara avant Pavel. La réponse tardive de Pavel est conservée pour lui seulement et n’apparaît pas dans le chat de Zara. La séparation des voix en génération réelle, l’ergonomie en navigateur et la rétention sémantique d’un sujet plus ancien que la fenêtre d’historique restent non prouvées.

### RM-01 et RM-04 à RM-06 : préciser le responsable, la cible et la preuve

Le registre distingue les preuves existantes sur le responsable d’un lieu, la machine sélectionnée, l’occupation ou la réservation et la preuve d’effet. Le témoin de l’atelier ne compare désormais pas deux zooms différents et, dans le rendu logiciel, écarte une image d’une géométrie précédente. Le test passe par le vrai échantillonneur et injecte un vieux tampon et un grandissement différent; seule l’image comparable active la preuve. La lampe et l’embarquement sont des essais distincts, pas un parcours complet d’une même machine en navigateur. Les RM-02/03/07/08 ne sont pas couverts par cette passe.

### RM-02 et RM-03 : une responsabilité n’est ni une promesse ni une permission universelle

Le cas de vacance s’appuie sur le comptoir réel : même dossier après sauvegarde, projet sans titulaire jusqu’à l’affectation, et relais enregistré seulement après acceptation. Le dialogue sépare maintenant explicitement le mandat public de la permission d’intervenir sur un bien privé : une demande directe à la personne responsable du lieu renvoie à l’accord du propriétaire du bien, sans rechercher d’adresse privée ni ouvrir d’action. Le test appelle ce véritable raccord avec le responsable du café. Ce résultat n’accorde aucune permission et n’atteste pas la visite du navigateur.

### RM-07 et RM-08 : éviter le conseil fantôme, conserver une utilisation en cours

À l’atelier, les paroles du registre ne suffisent pas à garantir la commande de la radio. La réponse vérifie le vrai lien d’activité dans la pièce, retire le conseil F et ouvre un seul dossier s’il manque. Un objet décoratif portant le même identifiant ne compte pas. Si la commande réapparaît, elle redevient accessible sans clore le dossier par simple lecture. Le test retire puis remet ce lien dans la scène; il ne démontre pas une réparation de code autonome ni le retour final en navigateur. La continuité d’un vol payé et de ses bagages au rechargement couvre une partie distincte de RM-08.

### INV01, INV03 et INV04 : focus, portions et conteneurs

Les contrôles de consommation ignorent un bouton périmé, après un nouveau rendu, dans l’inventaire comme dans une valise. Les essais réutilisent le même bouton deux fois et vérifient une seule portion et un seul repas, dont un parcours main → sol → recharge → reprise → consommation. La lampe fixe ne devient pas portable. Les essais de focus conservent la pièce et rendent la navigation à la scène ou au bouton d’origine. Le portage de la valise prouve une partie d’INV04 seulement. Il reste le vrai navigateur et l’équipement d’un vêtement avec place pleine, pas de résultat global sur les rangements du domicile.

### INV08 : une validation à la caisse, un achat

Reproduit sur le raccord réel de la caisse avec stock et porte-monnaie d’essai : le même ancien bouton achetait deux lots de fruits, à 3 cr. chacun, et faisait passer le solde de 60 à 54 au lieu de 57. La caisse invalide maintenant ses anciens contrôles avant la transaction et refuse un clic d’une caisse fermée ou remplacée. Une nouvelle commande explicite reste possible. Le panneau donne le solde avant et après; le refus pour fonds insuffisants laisse le stock intact. Le dernier reçu par caisse conserve désormais le montant et les deux soldes après recharge. Les anciens reçus restent lisibles sans inventer leurs soldes; le contrôle rejette un reçu où la différence ne correspond pas au prix. Au comptoir des trouvailles, le même ancien bouton ne peut plus vendre deux unités de métal. Le souvenir du parcours ne possède pas de bouton de revente; la commande adressée au moteur est refusée explicitement, sans altérer solde ni objet. Les gestes dans un vrai navigateur et le rejeu pour les commandes qui utilisent le réseau restent à valider.

### INV10 : donner précisément ce qui a été affiché

La confirmation d’une valise compare la liste des contenants, les propriétaires et leurs contenus au moment de valider. Si le contenu d’un petit sac a changé depuis la présentation, rien ne change de main et il faut refaire l’offre. Une commande remplacée ou réutilisée est ignorée. Le don d’un descendant emprunté et un rangement qui formerait un cycle ne changent aucun objet. La sauvegarde conserve les mêmes identifiants et quantités après le vrai transfert dans le moteur. Restent la validation visuelle et la répétition de la récompense initiale dans ce même parcours.

### INV11 : l’ancien panneau ne relance rien

Le reçu existant se retrouve par son numéro après rechargement, même si le dialogue a échoué. Un ancien bouton du panneau Crédits pouvait encore réserver un numéro après remplacement du panneau; la génération du panneau protège maintenant l’offre et la confirmation. Le test pilote le raccord de jeu et constate l’absence de sauvegarde ou de réservation au clic périmé, puis la sauvegarde du vrai reçu avant la réplique et l’absence de débit lors d’une annulation tardive. Ce sont des transferts locaux synchrones; reste un parcours avec réponse réseau perdue sur une transaction qui en dépend et la recette en navigateur.

### INV07 : contrôler le retour d’un prêt existant

Le prêt de sacoche conserve le propriétaire et son contenu après sauvegarde. Un don du bagage emprunté et un retour avant de le vider ne changent rien; la restitution après vidage n’est pas répétable. Les commandes périmées du panneau bagages ne peuvent plus ranger une deuxième portion, ni relancer un prêt, un déplacement ou un retour. La preuve concerne un contenant du Vestiaire, pas encore un prêt d’outil ni un mandat de revente.

### INV05 : transférer un lot sans supprimer les unités restantes

Le panneau propose de ranger ou reprendre une seule unité, ou toutes les unités. Un lot trop gros reste à la source et le panneau suggère une quantité moindre. Le moteur accepte une quantité exacte et vérifie avant de conclure les contraintes du bagage ou des poches. Un test déplace trois pains, recharge, puis en reprend deux; la quantité totale reste douze. La réservation d’une partie d’un lot et le suivi de la provenance unitaire ne sont pas reliés à ce transfert.

### INV06 : offrir n’est plus donner

Un objet du sac doit d’abord être offert, puis confirmé pour un destinataire nommé. Si la quantité du sac change entre les deux, la proposition n’est plus valable. Refus de l’habitant, rangement insuffisant ou annulation ne déplacent rien. Le moteur et la sauvegarde règlent le don avant la réplique facultative; la parole ne crée pas de transfert. Le scénario de crédit conserve ses reçus séparés. Reste le cas d’une conviction de réception sincère mais fausse et sa correction explicite dans le vrai jeu.

### GOD-T06 : reconnaître la version réellement ouverte en aperçu

Le lien du chantier n’apparaît que si l’atelier renvoie la même recette, la même version compilée et un port distinct de l’atelier. L’adresse ne peut déclencher que la variante demandée; le panneau affiche la version précise et l’heure d’expiration. Le navigateur ne suit plus un lien expiré ou lié à un dossier remplacé. Le test du panneau rejette un aperçu cinéma proposé à la place de la balise; le test HTTP compare aussi le manifeste réellement servi. Rien n’est activé dans la partie et aucune preuve de pixels n’en découle.

### GOD-T06 : exiger la comparaison du rendu avant d’annoncer le paquet prêt

La recette de la balise ne peut plus réussir sur le seul dessin source ou le nombre de traits. Dans sa copie de construction, l’atelier sert le module de base et le module du candidat déjà compilés, contrôle leur vrai verrou de variante, vérifie que le code du moteur servi correspond à celui du test, puis compare le dessin au mur de service dans le moteur logiciel. Sans modification locale des pixels appuyés sur la bonne surface, ou avec le moindre changement quand le mode d’essai est absent, la construction n’est pas annoncée « prête ». Cette preuve est automatisée hors navigateur, pas l’observation d’une partie activée.

L’atelier transmet explicitement le résultat de comparaison du mur à la carte du chantier. Un paquet Balise produit par l’atelier sans ce résultat n’est pas annoncé prêt. Le rapport importé manuellement est toujours non attesté : même s’il mentionne le contrôle logiciel, il n’est jamais présenté comme une scène jouée, une activation ou une confirmation de God.

### INV12 : préserver l’achat effectué pendant un chantier

Une sauvegarde récente pouvait contenir un registre de caisse plus vieux mais bien formé, et passer la vérification de reprise. Le comparateur refuse maintenant le numéro reculé, la disparition ou la modification d’un reçu retenu et un changement du stock sans nouveau numéro d’événement. Un achat réellement plus récent reste admissible. La vérification reproduit ce mélange de données et confirme l’achat payé, les deux soldes du reçu et la reprise inchangée. Reste le mandat God pour réparer une liaison de transfert manquante, sa construction, son activation et la répétition de la demande.

### CAS-20 : deux pas ne prouvent pas qu’un habitant avance

Le suivi extérieur distingue une marche qui avance d’un aller-retour autour du même point et sans progrès vers un objectif stable. Quand deux marcheurs proches signalent cette boucle, la règle de détour choisit un seul cédant selon un ordre stable. Elle réutilise la vérification des obstacles, des corps et des portes, sans téléporter ni changer l’objectif. Les tests exercent la détection déterministe et refusent un arrêt, une avancée normale ou une nouvelle destination. Il manque un essai de la boucle complète avec deux corps réels, jusqu’à leur arrivée.

Le contrôleur des rues est aussi exercé avec deux vrais corps de simulation qui reproduisent l’oscillation à état d’entrée déterministe. La même personne fait le premier pas latéral avant que les trajets reprennent; aucun saut ni chevauchement, et inverser l’ordre des habitants ne change aucun point. L’essai contrôle la reprise des trajets par son entrée synthétique. Il ne remet pas en scène un blocage apparu spontanément dans la ville du navigateur.

### CAS-22 : attendre Cindy et la valise au seuil

Les corps sur le seuil tiennent compte séparément de Cindy au sol et des bagages réellement posés dans la rue. Un départ de l’intérieur attend tant que l’un ou l’autre occupe le seuil. Le contrôle ne pousse pas la caméra et ne modifie pas le registre des bagages. Le test déplace Cindy seule, met la valise de côté seule, puis vérifie le passage continu lorsque les deux sont éloignées. La valise n’est pas une preuve de chariot chargé ou d’objets visibles en navigateur.

### DG-04 : écarter une réponse préparée dans une autre pièce

Un tour portant sur le lieu ou l’état d’une action ne peut plus publier un résultat préparé avant le déplacement de Cindy ou de l’habitant. L’ancien résultat ne donne ni preuve, ni découverte, ni changement de relation. La question reste dans le fil pour reprise sur place, sans relance automatique et sans modifier les paroles déjà publiées. Un échange sans enjeu de lieu continue normalement. Le test traverse le raccord asynchrone du jeu; reste la reprise dans la vraie scène avec croyance sincère mais erronée.

### DG-01 : ne pas republier la même réponse sans raison

Le raccord du dialogue retient le même brouillon que la dernière réplique, après normalisation des espaces et guillemets typographiques. La première parole n’est pas modifiée et aucun indice du doublon ne passe; la nouvelle question reste ouverte. Un « Peux-tu répéter ? » peut reprendre la réplique, alors qu’un « Pourquoi tu répètes la même chose ? » n’est pas un consentement. Il ne s’agit pas d’une détection des paraphrases, ni d’une vérification croisée des identifiants et de la rétention de tous les panneaux.

### DG-08 : une confidence n’est pas une piste publique

Une confidence explicitement marquée entre habitants ne devient pas un sujet réinjecté dans une nouvelle scène ou une piste publique sur un objet. L’annonce ferme la réutilisation de l’échange et retire sa mémoire dérivée récente pour les mêmes interlocuteurs au même lieu. Le test recharge la mémoire, vérifie l’exclusion et conserve un souvenir public indépendant. Le registre d’observation n’est pas réécrit; reste à vérifier ses droits d’accès, le dialogue direct et les caches en jeu.

### Redire une consigne sans en créer une nouvelle (DG-09, partiel)

Le chat direct différencie « Redis-moi la consigne » ou « On peut refaire cette étape ? »
d'une citation, d'une négation ou d'une remarque sur une boucle. Il accepte une redite
demandée et garde la progression dans le même fil; une demande explicite de simplification
n'est pas satisfaite par une copie exacte. Le rejeu utilise des réponses synthétiques et
n'exécute aucun exercice dans la scène. Vérifier ensuite le parcours pédagogique dans le
navigateur, avec reprise après rechargement. DG-07 reste distinct (identité de l'émission
dans deux panneaux).

**Rejeu du cursus aux Repères, copie locale :** dans Chrome, une direction
d’essai affecte Jade et Amir à l’école sans leur attribuer de séance, de note,
de certificat ni de position d’arrivée. Amir est encore dehors à 13 h 59 :
aucun point, aucun exercice. La vraie navigation le fait entrer à 14 h 24.
Le cahier met en scène l’erreur (un virage trop étroit), la correction et
l’épreuve indépendante (114 cm de dégagement pour un gabarit de 105 cm).
À 14 h 43, le vrai dossier de formation indique un test validé, un seul point
de compétence, et le résultat reste unique au rechargement. Il s’agit d’un
exercice simulé avec le cahier de l’école, pas d’un obstacle mesuré
physiquement ni d’une démonstration que le chat libre peut déclencher le cours.
DG-09 reste partiel pour le lien entre une demande en chat libre et le cursus.

### Une émission de quartier dans deux vues (DG-07, partiel)

L'émission archivée et la bulle en cours partagent le même identifiant, conservé à la
sauvegarde. Un enregistrement recopié avec le même identifiant est ignoré à la recharge;
un second échange identique mais d'identifiant distinct n'est pas effacé. Les anciens
journaux sans identifiant reçoivent une identité sans comparer leurs textes. Les cartes
de lecture distinguent pensée et parole et retiennent le défilement au retour du fil.
La recette du focus et du chargement des archives en vrai navigateur reste à faire.

### Protéger le nouveau cycle d’une réponse en retard (ARCH-T22, partiel)

La pompe média doit posséder la session et le remplacement de sauvegarde
ne doit pas être en cours, à l’ouverture comme à la remise. Un résultat
préparé par l’ancienne partie ne peut transformer ni le reçu ni la pièce
jointe dans l’archive de la nouvelle. Une copie d’essai conserve les cas
God lors des deux projections de remise à zéro. Reste l’essai navigateur
complet avec anciennes mémoires et les procédures des Angels.

### Réintégration sur la copie de reprise (ARCH-T17 à ARCH-T21)

La copie séparée retrouve les générations de trajet, l’attente légitime
sans fausse preuve, la libération de la voie IA à l’expiration, l’horloge
sociale sans rattrapage et la reprise volontaire de la question répétée.
Ces essais locaux ne remplacent pas les preuves antérieures du lot complet
ni les essais en navigateur. Les chantiers conservés dans l’autre copie
doivent être réintégrés avant de substituer cette version à celle-ci.

### Retrouver directement le mur d’essai (GOD-T06, ouvert)

Sur le candidat local seulement, le bouton « Voir la balise sur le mur »
évite l’introduction et place la caméra aux coordonnées du contrôle pixels.
Le test du paquet vérifie que la version normale n’expose pas cette entrée.
Ni l’aperçu ni le test logiciel n’activent la capacité dans une partie. Le
test auprès de l’écran, l’activation contrôlée, le retour arrière sur la
partie d’essai et le rappel de procédure par un Angel restent à confirmer.

### Réintégrer les preuves de cohérence (ARCH-T13 et DG-10, partiels)

Une scène prévue comme confidence protège également son préfixe interrompu.
Le registre garde un indicateur privé, pas la fin qui n’a pas été dite. La
preuve négative de rappel est comparée au même échange devenu public. Une
trouvaille sans preuve laisse un diagnostic persistant, sans que la réception
d’une réponse soit prise pour une correction. Dans le navigateur local à la
Galerie des reflets, le bouton d’essai n’agit qu’avec Diego présent. Deux réponses
locales simulant un signal de trouvaille non confirmée sont rejetées par
le même garde du jeu. Le moteur conserve un diagnostic unique, toujours
non résolu après rechargement, où aucun nouvel essai n’est déclenché.
La fiche de God a été vérifiée dans « Services et détails du quartier » :
« Cohérence des souvenirs · Diego », état « À vérifier ». Elle renvoie
désormais à un nouvel échange du même habitant au même lieu, plutôt qu’à
l’observation d’une image de cinéma. Ni l’échange ambiant spontané, ni le
filtre du prestataire, ni la réparation distincte ne sont validés par cet essai.

### Retrouver les engagements sans les doubler (ARCH-T08 à T10, partiels)

Le dossier de patrouille garde son numéro après réaffectation. Une observation
périmée ou le passage de l’ancien agent ne clôt pas la rencontre. Dans un
rejeu en navigateur au jour 2, la disponibilité de départ et l’ordre des
deux agents ont été préparés pour l’essai, mais aucun parcours ni état du
dossier n’a été écrit. Sora a ouvert la demande à 15 h 18 sur le vrai chat.
L’appel prioritaire d’Ilan à 15 h 20 a transféré le même dossier à Nils et
l’accueil l’a signalé. Ni sa marche ni son entrée en salle n’ont terminé le
dossier. Après arrivée confirmée à 15 h 25, le vrai début de conversation
a marqué l’entretien avec Nils; la même demande est restée terminée au
rechargement. Le scénario où l’ancien agent ouvre un chat à portée et où
un horodatage périmé est soumis reste couvert au moteur seulement.
Une
cargaison régionale ne réapprovisionne pas la caisse pendant le premier
instant de reprise ou lors d’un instant répété. Le reçu et le numéro de
confirmation d’un achat sont liés et autorisent la lecture du même reçu sans
effet secondaire. Dans le navigateur local, Cindy a demandé des bananes
à Finn puis a utilisé la vraie caisse pendant la rupture. Le lot régional
de cinq est parti sans remplir le rayon. Pendant un rechargement et
l’absence de personnel au comptoir, le stock est resté à zéro. Quand
Finn est revenu, la livraison unique a ajouté cinq bananes, affichées à
la caisse et toujours présentes au second rechargement. Dans un second
rejeu en navigateur, seul le portefeuille de départ (10 crédits fictifs)
a été préparé. Le vrai chat et la caisse ont déclenché à nouveau la commande,
la livraison et le texto de Finn. Un clic sur « Payer 3 cr. · Banane » a
produit un reçu de caisse nº 5, débité 10 → 7 crédits, ajouté une banane au
sac et réduit le rayon de 5 à 4. Après recharge, le solde 7, la banane
dans le sac, le rayon 4 et une seule ligne de vente ont persisté. Le reçu
a été vu avant la recharge. La seconde source et l’horloge périmée
ne sont pas validées au navigateur.

Pour ARCH-T10, un contrôle dédié a masqué le retour visuel du paiement
dans une copie Chrome isolée, après l’écriture par le vrai bouton de
caisse. Les fruits des serres étaient huit en rayon. Après rechargement, un
bouton d’essai a renvoyé les paramètres et le numéro exacts de la vente
au vrai moteur de caisse : même reçu nº 1; quantité changée refusée;
une seule vente, 7 crédits après le débit de 3, sept en rayon et un seul
article au sac. Le reçu original 10 → 7 est visible dans la caisse normale.
Le masquage et le bouton n’existent que dans l’essai : aucune panne réseau
réelle, ni bouton de reprise offert au joueur, n’ont été testés.

### Reprendre les preuves d’apprentissage (ARCH-T11 et T12, partiels)

Deux recettes différentes paient leurs ingrédients, donnent deux portions et
gagnent chacune leur pratique. Une copie de preuve ne peut donner de points.
Au centre, le droit d’enseigner et la présence sont revérifiés avant l’épreuve.
Le travail reste en mémoire pendant la révocation et dans une autre salle; seul
le retour et la réussite de l’épreuve indépendante donnent de l’expérience.
Reste à parcourir les deux interfaces en navigateur.

### Reprendre la scène de cinéma et le mois glissant (ARCH-T14 et T15, partiels)

Diego répond au signalement d’écran noir sans relancer le lecteur, réécrire
une ancienne parole ou transformer un lancement en preuve d’image. L’Agenda
distingue les rendez-vous du mois civil glissant, les autres dates et
l’historique. Le 31 janvier ne crée aucune occurrence le 28 ou le 29 février;
ces dates bornent seulement l’affichage. Le vrai Agenda du téléphone a
été ouvert avec trois calendriers d’essai préparés : au 31 janvier 2089,
le 28 février est dans le mois et le 1er mars dans les autres dates; au
31 janvier 2092, la borne est le 29 février; au 31 décembre 2089, elle
est le 31 janvier 2090. Une entrée annulée reste dans l’historique même
si sa date tombe dans le mois. Le vrai bouton a ensuite annulé Lucas au
31 janvier 2090 : l’annulation est restée au rechargement, sans retirer
le rendez-vous de Diego hors fenêtre. Seul le calendrier et les entrées
initiales ont été préparés; l’essai ne valide pas une réservation de
plusieurs semaines par le chat, ni la scène de cinéma de ce bloc.

### Contrôles combinés de la copie de reprise

ARCH-T17 à T20 : génération du trajet observée par le moteur et le diagnostic;
discussion légitime pendant la disparition d’un obstacle, avec reprise
physique; permission IA tardive à côté d’un habitant qui poursuit sa
marche; pause simultanée d’un trajet, d’une commande réglée et d’un dialogue.
Les vérifications restent locales, pas des recettes intégrales en navigateur.

ARCH-T16 : le retrait du poste d’objectif dans le moteur fait rejoindre
à Hugo sa vraie table de fiches, avec ardoise et gestes, sans changer son
plan. La même réplique ne prétend pas qu’il a réparé le projecteur.

### Rattacher une réaction commune au déplacement vérifié (DG-05, partiel)

Le test relie directement la conversation à la vraie table du café et à son
contrôleur. Si une personne occupe le passage, le déplacement n’a pas lieu
et une réaction en double est écartée. Si le mouvement est confirmé, les deux
réactions restent attribuées séparément et ne passent au journal qu’avec le
reçu. Dans Chrome local, une scène d’essai a préparé Ada, Orion, les deux
positions du témoin et une réaction identique. Le moteur a pris la décision sur
la géométrie du café chargé : passage occupé, table inchangée, aucun reçu et
une seule attribution; passage libre, changement de côté, reçu et deux
attributions. Le vrai écran God affiche séparément le refus (une personne
occupe le trajet) et l’autorisation. La scène n’a pas attendu une rencontre
spontanée des deux habitants et n’a pas vérifié le rendu d’animation.
Un second essai a transmis les deux échanges terminés à la vraie interface
de l’Observatoire, sans modifier sa logique de lecture. « Toutes les
archives » affiche les paroles des deux issues. La recherche de la réaction
intérieure donne zéro résultat; celle de la conclusion prononcée après
refus donne un échange. Le fichier exporté de cette vue garde les trois
répliques et aucune pensée. Les données d’essai sont temporairement
raccordées à la source de lecture; ce n’est pas une preuve de rencontre
spontanée, de rechargement de l’archive ou d’une autre cause physique.

### Transporter une transaction récente pendant un changement (ARCH-T23, partiel)

La sonde de l’atelier utilise les vrais moteurs de caisse et de rendez-vous
pendant le passage entre les deux Workers. Une ancienne vue de caisse, un
lien effacé ou un rendez-vous absent ne passent pas le garde-fou. La réussite
automatisée conserve les biens, le reçu et le solde après retour, sans payer
une deuxième fois. Le navigateur et l’usage effectif de la nouvelle capacité
dans la copie activée restent à vérifier.

### Injecter une panne et refuser un retour périmé (ARCH-T24, partiel)

Dans la répétition des deux paquets compilés, la candidate rejette une
migration privée du registre des objets. Le retour refuse ensuite une
ancienne copie et un échec d’écriture du point de contrôle, avec un
diagnostic distinct et sans rechargement. Sur une copie compatible et
relue à l’identique, le retour conserve le deuxième achat, le transfert
de crédits, les objets et l’annulation du rendez-vous. Un dossier terminé
ne peut pas redevenir une réservation active par migration. Il reste à
rejouer l’échec et le retour en vrai navigateur, sur la copie d’essai.

### Retrouver le spécialiste sans lancer d’IA en veille (ARCH-T25, partiel)

Après fermeture du premier contrôleur, un nouveau processus relit la même
identité, les versions du profil et de sa procédure, et la preuve archivée.
Ouvrir le carnet n’appelle pas l’IA, ne lit pas le flux d’observation et ne
modifie rien. Un nouvel incident déclenche un mandat distinct pour le même
Angel. Un profil ou une procédure inconnus gardent le carnet et ses preuves,
mais bloquent l’attribution, suspendent le mandat et ne peuvent pas être
rétrogradés silencieusement lors d’un rechargement. La reprise du
service après un nouvel incident reste à vérifier dans le navigateur.

Dans le navigateur local, la panne d’image du film natif crée un dossier
auquel correspond l’Angel « Cinéma et grands écrans ». Dans Firmament →
Angels, le dossier de la projection attend une preuve. Après retrait
manuel de la panne d’essai et relance, la deuxième tentative du même film
et du même dossier mesure des images qui changent. Le dossier est alors
« Résultat vérifié »; il reste dans les résultats après rechargement.
L’équipe montre le même rôle en veille, une mission reçue et une preuve
confirmée. L’Angel ne répare pas la vidéo par lui-même, et aucun nouveau
mandat du même spécialiste après reprise n’a été exercé dans le navigateur.
L’ancien profil incompatible reste couvert au moteur.

### Valider le rôle, l’outil et le droit séparément (ARCH-T26, partiel)

L’atelier opt-in ne crée d’identité candidate qu’à partir de la recette
locale relue. Le dossier envoyé par le jeu ne fournit ni modèle, ni outil,
ni droit, ni code. Le profil doit correspondre exactement à celui de la
recette et l’outil d’essai doit être raccordé. Le droit est contrôlé à la
réception, avant l’exécution, à la fin et avant l’aperçu. Un outil absent,
un profil incorrect et un droit refusé ont des réponses distinctes.
L’essai avec le vrai Worker ne légitime pas une activation dans le jeu.
Le catalogue reste borné à deux recettes, pas à des rôles arbitraires.

### Attribuer chaque signal sans multiplier le mandat (ARCH-T27, partiel)

Le cinéma conserve une courte liste de constats codés par source et
tentative, sans texte privé. Cindy signale l’écran, le lecteur indique
l’absence de preuve d’image et la mire peut être non concluante. Le même
film dans la même salle garde un dossier et un mandat, et répéter le même
constat n’ajoute rien. Un autre film reste distinct; la mire ne certifie
pas une lecture. Deux achats identiques à la même minute restent deux
intentions lorsqu’ils ont deux confirmations. Aucun regroupement général
n’est attesté.

Rejoué dans Chrome, sur une partie d’essai locale : première tentative
avec image noire injectée, signalement à Diego, mire hors champ.
Un seul dossier de panne cinéma associe les trois sources d’essai 1
et attend encore une preuve. Les autres dossiers (dont la promesse de
Diego) restent distincts. Le raccourci « Voir le dossier complet » des
Angels masquait la fiche derrière un volet fermé; il ouvre maintenant le
volet parent. Le détail du film montre les trois sources. Après retrait
manuel de la panne, la deuxième tentative conserve le même dossier et
obtient la preuve d’image native; le dossier passe à « Résultat vérifié »
dans Firmament. Pas d’autoréparation ni de validation du lecteur externe.

### Ne jamais rendre l’ancien exécuteur à nouveau autoritaire (ARCH-T28, partiel)

Sur le même journal, un superviseur ne peut ni renouveler ni terminer le
mandat vivant de l’autre, même en connaissant sa génération. Deux reprises
à la même échéance ne produisent qu’une nouvelle délégation. Le résultat
retardé est refusé et un rappel déclenché durant l’examen d’une preuve
ne peut pas écraser l’état plus récent. Le retour utile de l’ancien
travail n’est pas encore rapproché comme pièce distincte; les processus
du navigateur et la réception du changement restent à vérifier.

Un contrôle moteur supplémentaire reproduit le changement d’autorité
pendant la lecture d’une preuve. Avant correction, mettre la simulation
en pause dans le témoin laissait passer le résultat. Juste avant
d’écrire, l’atelier revérifie maintenant la session, la version, le
mandat et sa durée de validité, même si le dossier lui-même n’a pas
changé. Les cinq cas d’interruption simulée sont refusés et le cas
témoin sans interruption est accepté. Aucun résultat n’est activé par
ce test, et il ne teste pas deux processus de navigateur distincts.

### Garder le constat sans donner de droits (ARCH-T29, partiel)

En analyse d’Angel, le Worker transmet le dossier codé et la minute,
sans l’inventaire de la scène, ses transactions ou de contenu multimédia.
Il lie le type de cas au rôle, au motif et à la preuve attendue. Un
message, lien ou champ d’image ajouté au dossier est refusé. La réponse
doit contenir seulement une note et un prochain contrôle consultatif.
Un test du Worker avec fournisseur simulé confirme qu’une analyse valide
s’ajoute au carnet mais ne crée ni preuve, ni mandat, ni action. La
réception dans le vrai navigateur et le mandat séparé restent à vérifier.

### Intégrer ensemble l’écran et le geste de lancement (ARCH-T30, partiel)

La recette cinéma compose deux contributions locales relues : le module
d’écran et le geste visible en session d’essai. Leur contrat versionné
doit correspondre; fichier manquant, versions incompatibles, déclaration
de contrat en double ou marqueur ambigu empêchent la composition. L’atelier ne touche pas à la base.
La sonde inspecte les deux ressources du même Worker compilé et vérifie
que le geste reste indisponible hors essai. Ce sont des contributions
bornées à une recette, pas deux Angels autonomes. Le clic et la lecture
dans le vrai navigateur restent à recevoir; aucun résultat vidéo ni
activation ne sont annoncés.

### Séparer attente légitime et absence de progression (ARCH-T31, partiel)

L’attente en file et l’accès obstrué ne partagent plus la même réponse.
Une assise vérifiée pendant la pause-repas autorise à dire « j’attends
mon repas », pas « je mange » ni « je cuisine ». La file ne déclenche
pas de dossier d’inaction. La surveillance de mouvement ne tourne pas
en pause ou en onglet non propriétaire et les secondes en file ne
comptent pas au prochain blocage. Les tests couvrent les diagnostics
et leurs paroles, pas le déroulement de cuisine et de circulation en
vrai navigateur.

### Revalider la cause avant de réutiliser une procédure (ARCH-T32, partiel)

Le même écran noir peut être un problème de placement, un chargement,
une image non confirmée ou un refus signalé par la joueuse. Le refus
d’un lecteur externe n’est pas automatiquement observable dans l’iframe.
Son signalement écrit seulement un motif codé, ne réactive pas l’ancien
chantier et suspend le chantier courant s’il est ouvert. La reprise d’une
ancienne recette exige un nouveau constat de lecteur accessible dans la
version courante. Un essai vérifie le raccord de ce chemin au vrai
contrôleur de dossiers, pas le lecteur externe dans le navigateur.

### Souhaiter un objet sans l’acheter ni le dire aux voisins (ARCH-T33, partiel)

Trois habitants peuvent former un souhait pour un article réellement
catalogué, pendant un moment calme confirmé. God lit le souhait et les
contraintes; aucune commande ni dépense ne suit. Le carnet reste local
et le point d’entrée des voisins refuse les données ajoutées à ce sujet.
Une sauvegarde d’essai retrouve le souhait et le stock ne bouge pas.
Le déroulement en navigateur et les futurs reçus d’acquisition des PNJ
restent à vérifier.

### Un même résultat, deux lectures privées (ARCH-T34, partiel)

À l’issue d’un essai réellement achevé par le moteur, la personne qui a
donné le conseil peut aussi constater le résultat si elle est présente,
immobile et disponible, dans la même salle. Un seul reçu relie le fait aux
deux habitants. Le panneau privé de God affiche les interprétations sans
modifier la conviction, les dépenses ou la relation de l’un ou de l’autre;
l’absence, un dialogue seul ou un doublon ne crée pas de reçu. Une reprise
recharge la preuve, et un nouveau départ des habitants la retire sans
perdre les compteurs anonymes. Le test local exerce toutes les étapes d’un
projet; le constat visuel en jeu dans le navigateur reste à faire.

### Reporter un souhait jusqu’au retour d’un article (ARCH-T35, partiel)

Le carnet privé garde un objet et sa condition exacte, même après une
reprise ou lorsque le personnage retourne à sa routine. Il ne passe pas
de commande. Le stock du commerce est lu uniquement en temps de jeu actif.
Une commande distincte et le délai seuls ne lèvent pas l’attente : l’article
doit apparaître dans le stock après une livraison reçue par le personnel.
Le journal note alors le stock constaté, sans annoncer d’achat ni de
réalisation. Le test local exerce la vraie livraison et le passage par une
sauvegarde; l’interface du Firmament reste à observer au navigateur.

### Comptabiliser une conversion fictive de 6 unités (ARCH-T36, partiel)

Le premier calibrage qui mesure réellement une hausse d’éclairage à la
Galerie inscrit une seule opération : 100 unités de réserve au départ,
94 en réserve après l’essai, 4 affectées à l’éclairage et 2 à la
dissipation thermique. Les trois comptes totalisent toujours 100.
Le réglage, la preuve d’image et l’inscription comptable sont distincts.
Un changement de caméra, une mesure manquante ou un recalibrage ne crée
pas une seconde opération. Le registre réapparaît avec sa preuve après
reprise. Il ne débite ni monnaie, ni énergie personnelle, ni fret
régional; il modélise un essai fictif, pas une mesure thermique. Le
parcours et le panneau dans le navigateur restent à observer.

### Traiter un refus comme un choix, pas comme une panne (ARCH-T37, partiel)

Une demande de visite privée peut être refusée par le personnage qui
décide effectivement de cet accès. Le vrai refus du jeu donne au dossier
privé un constat horodaté, « sans intervention : choix du résident
respecté », non un chantier. Ni la pièce, ni la relation, ni le calendrier
ne sont modifiés par le constat. La proposition de se rencontrer en
public est un brouillon que la joueuse choisit d’ouvrir; elle ne vaut ni
accord ni rendez-vous. L’essai exerce la réponse du Worker et le raccord
du client, la persistance et la déduplication sans appel payant. Le
parcours conjoint à la porte et dans le Firmament reste à voir au
navigateur.

### Suivre une conséquence sans indice moral (ARCH-T38, partiel)

Le dossier privé lit les faits déjà consignés du projet : premier essai
bloqué, conseil réellement transmis, réaction du destinataire et résultat
éventuellement vérifié. Une invitation de conversation ne compte pas, un
jeton recopié ne valide pas un échange, et l’absence de réaction est
dite comme telle. Les heures et acteurs sont ceux du moteur. Le dossier
ne modifie ni ressources ni relation et ne déduit aucune faute de la faim,
de l’état de santé ou de l’argent. La même chaîne se relit après reprise;
la promenade et la consultation du panneau au navigateur restent à faire.

### Faire évoluer la pratique sans convertir les habitants (ARCH-T39, partiel)

Une séance de réflexion intérieure est observée après deux minutes du
jeu au même domicile ou sur le même banc, pendant un loisir calme.
Une avance brutale, une pause intermédiaire, un passage ou un second
échantillon du même jour ne donnent pas une séance supplémentaire. Le
nombre de séances persistantes modifie le rapport privé à la pratique,
mais la conviction et l’envie de reprendre restent distinctes. Le
sceptique peut prendre goût à la visualisation sans cesser de douter.
Une conviction n’est ni un ordre, ni un résultat matériel, ni une
autorisation. Le test porte sur deux profils et leur reprise locale; il
reste à voir plusieurs journées et le carnet dans le navigateur.

### Garder une pratique sans accorder de récompense (ARCH-T40, partiel)

Le panneau rapproche l’habitude observée et le souhait encore différé
sans transformer l’un en autorisation de l’autre. L’essai local exerce
le vrai raccord de réflexion avec les horaires sur sept jours simulés,
un banc dans le scénario d’essai, une reprise et le refus réel du moteur.
Travail, repas et rencontres continuent. Aucun achat, réapprovisionnement,
transfert énergétique, déverrouillage ni réussite ne découle du nombre
de séances. Il reste à observer cette succession et son affichage dans
le navigateur de la partie d’essai.

### Relancer une machine via le geste du candidat compilé (ARCH-T06, partiel)

Le dossier du cinéma peut remettre la recette de relance à l’atelier
local plutôt que déclarer l’écran réparé. La répétition compare les
deux Workers compilés et appelle le gestionnaire exact du bouton
distribué avec le nouveau moteur. La version de départ et la partie
ordinaire n’offrent pas la commande d’essai. Celle-ci ne remonte la mire
qu’une fois, après chargement, dans la salle active et avec ses commandes
dégagées; ni pause, ni changement de pièce, ni vieux bouton ne peuvent
la relancer. La mire reste locale et le nouvel état dit encore qu’aucune
image n’est confirmée. Le retour arrière et la sauvegarde sont éprouvés
sur une copie. Le clic et l’image physique au navigateur ne sont pas
prétendus vérifiés par la fixture DOM.

### Distinguer un démarrage non observé d’un refus de diffusion (CAS-14, partiel)

La commande « La lecture ne démarre pas » conserve une observation
distincte du signalement d’un refus de l’éditeur. Si le lecteur est
accessible, la joueuse voit exactement où cliquer : Lecture, dans la
vidéo. S’il ne reçoit pas la souris, une fenêtre séparée reste
disponible. Aucun signalement ne relance en boucle ni ne ferme le cas
comme « joué », même après rechargement. Le vrai rejet de lecture et
le démarrage après clic restent à observer dans un navigateur; le
chargement d’une iframe, la mire et la visibilité ne prouvent pas
qu’une vidéo externe joue.

### Changer un exemplaire sans repeindre la boutique (CAS-25, partiel)

Deux lampes d’exposition du Comptoir électronique ont la même forme
et deux identifiants stables. L’aperçu est lié à une seule lampe et
disparaît à l’annulation ou à la fermeture de la caisse; confirmer
en présence du personnel garde la finition de cet exemplaire seulement.
Cet essai de vitrine est gratuit : aucune quantité, commande, vente ou
somme n’est modifiée. Le scénario teste les boutons réels avec une
fixture, la réapparition après reprise et la géométrie indépendante de
la seconde lampe. Il reste à constater la finition dans le navigateur
depuis la boutique.

### Décrire l’objet absent sans créer d’inventaire (CAS-26, partiel)

Le Comptoir électronique suit la planche à assistance, absente du
catalogue de vente ordinaire. Le suivi distingue diagnostic de rupture,
fabrication financée déjà engagée, commande du port, réception encore
attendue et exemplaire véritablement inscrit en réserve. Le personnel
doit être présent pour ouvrir le diagnostic, qui ne déclenche ni achat
ni production. La fabrication locale laisse une trace quand le stock
est réellement crédité, sans faire passer l’exemplaire pour vendu.
Les tests suivent les deux chemins existants. Un type totalement inédit,
son transport physique et la remise nominative complète restent à
valider en jeu.

### Confirmer un troc sans demi-échange (INV09, partiel)

Le troc disponible en conversation porte sur deux objets que l’habitant
transporte réellement. Cindy met un pain, un composant et un complément
chiffré en contrepartie. L’accord et le clic visent le même jeton d’offre
à durée courte, avec contrôle de proximité, de confiance, d’inventaire
et de place. Offre remplacée, objet manquant, refus ou rejouement ne
font aucun mouvement partiel. Le test exerce les deux vrais inventaires
et leurs soldes, la disparition d’un objet et la sauvegarde d’essai.
La réception visuelle reste à faire dans le navigateur.

### Garder le détail demandé après trois détours (DG-02, partiel)

Le gestionnaire de chat reconnaît quelques répliques entièrement vagues en
réponse à une question précise de personne, de lieu ou de moment. Il retient
le brouillon sans changer l’historique publié et propose de remettre la
question ouverte dans la saisie. God note un motif borné, sans enregistrer
le texte de la question ou du brouillon. Reposer la même question oriente le
service vers le détail demandé, sans appel automatique supplémentaire.
L’essai sur le gestionnaire réel et des réponses simulées retient trois
détours distincts, puis accepte une limite précise. Une réponse valide en
JSON ne ferme pas le constat. Les formes non reconnues et la validation
dans un vrai navigateur restent à couvrir.

### Confirmer la pose et libérer la même chaise (ARCH-T01, partiel)

Le test relie la demande réelle dans le chat, l’exploration du Café
des passages et le reçu de God. Une fois la chaise identifiée, un
obstacle est ajouté entre l’offre et le clic : la position, la posture
debout et la hauteur de caméra ne changent pas et le constat reste
ouvert. Après dégagement et nouveau contrôle, Cindy s’assoit à la
bonne position et orientation; la hauteur de caméra descend et le
reçu du siège est émis. Le lever reprend la position praticable et
rend la place disponible; un ancien bouton ne peut plus déclencher
une pose. Reste le contrôle visuel de la caméra et des réservations dans
le navigateur. ARCH-T04 a été renommé dans l’index pour correspondre
au titre du PDF (poste partagé et annulation, pas échange d’information);
aucune preuve ne lui est attribuée dans ce lot.

### Quitter la pose assise après un vrai accord (ARCH-T02, partiel)

Le test associe le gestionnaire d’accompagnement et la fermeture réelle
du chat au moteur de déplacement et à la réservation du banc. Le verrou
de discussion se libère. Réinjecté avant la marche, il préserve la pose
assise et ne fabrique aucun progrès. Une fois supprimé, le banc est libéré
et la marche part vers le même jardin malgré l’ancien plan de détente.
Cindy reste d’abord sur le côté : le guide ne se transforme pas en
suiveur. L’arrivée vue par le moteur correspond au repère choisi. La
transition animée et sa lisibilité restent à vérifier dans le navigateur.

### Contrôler une porte qui ferme après l’accord (ARCH-T03 / EXT-02, partiels)

Le trajet suivait seulement l’horaire affiché entre deux mises à jour,
alors que la porte vérifiait déjà la présence effective du personnel.
Les deux utilisent maintenant la même règle d’accès. Le guide attend
Cindy si elle prend du retard et garde le même objectif. Si l’accueil
ferme, la promenade est interrompue avec un motif clair, sans preuve
d’arrivée et sans franchir la porte; la suspension ne lance pas de
contrôle de disponibilité. L’essai ouvert contrôle le bon seuil puis
la présence effective dans la pièce au lieu de conclure dès le
changement de scène. Le parcours intégral incluant le hall et la
présentation au service doit encore être joué dans le navigateur.

### Partager un poste rare sans mimer un travail (ARCH-T04 / EXT-106)

En limitant l’Atelier des Lucioles à un établi de réparation, le moteur
affichait à tort un geste de travail chez le second ouvrier sans poste.
Il affiche maintenant une pose neutre pendant l’attente, avec une réponse
concrète dans le chat. La double annulation est rejouée sans doublon :
le poste reste associé au premier corps jusqu’à sa sortie, puis passe au
second, qui y marche et prend sa pose de réparation. Les essais du moteur,
du dialogue et de la collision passent; le rendu en navigateur reste à
recevoir. EXT-106 a été ajouté comme cas découvert pendant l’essai.

### Voir le film local après l’accord de Diego (ARCH-T05, partiel)

La demande au vrai programme choisit Reflets de l’avenue avec Diego.
L’essai reprend la caméra et le compositeur réels du jeu et peint la
surface de la salle sur un canevas natif, dont il relit les pixels,
sans stub de lecture des couleurs. Un écran derrière la caméra et
une texture réellement noire ne donnent aucune preuve. En rétablissant
les images, le même essai confirme exactement le film, la salle et la
tentative après les premières images visibles et différentes. La
lecture dans un navigateur et le lecteur externe restent à vérifier.

### Séparer un refus de médiation et une demande d’agent (ARCH-T07 / EXT-107)

Au vrai comptoir, « je ne veux pas de médiation, je veux parler à un
agent » ne dépend plus d’une réponse du modèle. Le refus seul ne fait
partir personne et laisse un bouton de demande volontaire. Le test
exerce le vrai gestionnaire, le contrôle de présence réel et le premier
message d’entretien : affectation, priorité, réaffectation, présence
puis conversation de proximité. Une formulation négative ou citée ne
déclenche pas l’intention nouvellement prise en charge. Pas de contact
externe. Les déplacements et l’entretien dans un navigateur restent
à recevoir. Les 118 scénarios ont désormais une revue; ce n’est pas
la réception des 118 cas.

### Jauges de compétence inventées · pilote local

Dans Firmament → God et Angels → Dossiers des habitants, le panneau « Créer une
jauge de God » rattache un nom inédit à un habitant et à une source attestable
déjà branchée au moteur (exercice de formation validé, fabrication terminée
ou activité vérifiée). La jauge apparaît à 0 XP dans la fiche Profil; ni le
nom ni une intention ne rapportent de points. Seul un reçu ultérieur de la
même personne et du bon type fait avancer la jauge. Un reçu réutilisé, attribué
à une autre personne, ou enregistré avant la création (y compris la même
minute) n’accorde rien. Les cours guidés et autonomes permettent d’atteindre
Autonome; une variante de travail unique atteint au plus Initié dans ce pilote.

La suggestion locale de God privilégie une preuve liée au métier; elle ne crée
rien sans le bouton de confirmation. La définition et son nom sont des données
locales bornées, pas du code. La
sauvegarde v1 reste acceptée; en v2, la définition et les preuves de la partie
sont conservées. La réinitialisation de Cindy garde la progression; celle des
habitants conserve les définitions de God et réinitialise leurs points. Le seuil
de nouvelle preuve reprend à l’heure du nouveau cycle, indépendamment de la
date de création originale.
Ce lot ne branche ni choix autonome par l’IA, ni formation inventée à partir
de rien, ni exécution de code, ni publication. La création se fait dans le
panneau local et ne consomme pas d’appels API.

### Trajet réel vers le Poste et entretien, deuxième preuve ARCH-T07

Essai local à partir de 13 h 30, avec les horaires, le moteur de déplacements
extérieurs, le vrai bâtiment et le placement intérieur. Inès est présente;
Ilan est affecté, marche, franchit le vrai seuil et se place dans la salle.
Ni l’affectation, ni la marche, ni la présence pendant l’entrée, ni la reprise
d’un chat, ni une interaction à cinq mètres ne confirment l’entretien.
L’ouverture normale du vrai gestionnaire de conversation à portée ferme le
même dossier une fois. Sans réseau ni sauvegarde réelle. À compléter :
réception visuelle dans le navigateur et vérification du quart sans agent.

### Image sur le grand écran après le geste local (ARCH-T06, complément)

Le véritable bouton « Tester le grand écran (mire) » appelle le vrai moteur
de composition. Le test utilise le plan réel du cinéma et un raster local :
les pixels du centre changent entre les deux couleurs. Une seule couleur,
le regard tourné ailleurs, un écran couvert ou une sortie de salle ne
valident rien. Le résultat confirme uniquement la projection de la mire
native. La commande isolée de relance du lecteur externe a sa répétition
d’activation distincte; son rendu dans un navigateur et la lecture externe
restent non vérifiés.

### Reprendre au seuil du prologue après un accès refusé

En cas de blocage de la session à la sortie, le prologue conserve la valise
et le levier, puis affiche le vrai motif : un autre onglet, une sauvegarde
plus récente ou la protection indisponible. L’avis reste à l’écran tant
qu’aucune autre interaction ne le remplace. L’essai local rejoue le même
parcours et confirme une seule entrée, un seul équipement du bagage et
une seule sauvegarde après déblocage. Aucun changement de partie réelle.

### Échéance et indisponibilité au Poste (ARCH-T07, complément)
Local, avant le prochain tick : un clic arrivé à l'échéance d'une demande
rend celle-ci expirée et ne produit aucune rencontre. Le trajet demandé
ne peut pas être prolongé par un état d'affichage en retard. Quand une
personne assignée cesse d'être disponible, la notification ne parle
d'appel prioritaire que si l'horaire le confirme; dans les autres cas,
elle indique seulement l'indisponibilité et le maintien de la demande.
Tests du gestionnaire et du texte réellement utilisé, non du navigateur.

### Reprendre le même aperçu après expiration (GOD-T06, complément)
En atelier local, utiliser l'un des liens de comparaison expirés ne
charge plus un onglet mort et remet le bouton de préparation sur la
carte. Un nouveau clic de préparation reprend le même mandat déjà
testé, sans reconstruction ni nouvelle activation. Le test de carte
utilise une horloge d'essai; le test HTTP vérifie séparément le vrai
paquet et sa réouverture sur une origine d'essai. Réception visuelle
du navigateur toujours ouverte.

### Référence Smallville : distinguer l'invitation de la rencontre
Dans l'essai local Alba/Vega, les répliques ont été produites puis
prononcées par le vrai moteur d'échanges selon le calendrier de
la scène. La proposition seule n'écrit rien, le rendez-vous est
placé après le quart de Vega; la troisième personne n'est ni
invitée ni comptée. L'agenda conserve le quart. La présence est
testée séparément : un trajet en cours ou un autre local n'est pas
une arrivée; le bon lieu pour les deux produit un reçu unique et
la trace survit au rechargement. Horaires et positions de contrôle
fixés par le test : ce n'est ni un trajet joué dans le navigateur,
ni une invitation de groupe relayée de proche en proche.

### Une vraie plage peut commencer entre deux quarts d'heure
L'audit des horaires existants d'Alba et Vega a révélé des plages
communes de trente minutes qui ne contiennent aucun créneau complet
de vingt-huit minutes commençant au quart d'heure. Les ouvertures et
obligations restent les mêmes. Si la recherche habituelle échoue, le
moteur vérifie les minutes restantes et propose une plage complète
seulement si le lieu est ouvert et les deux personnes libres à
chaque minute. La date trouvée n'atteste pas qu'ils se sont présentés.

### Le même lieu ne prouve pas le même rendez-vous
La plage du calendrier de base peut être occupée par une obligation
plus prioritaire, comme le souper. À partir d'une réservation d'essai
préexistante, Alba marche jusqu'au refuge, franchit le seuil puis
termine son déplacement intérieur. Vega rejoint le même refuge pour
son repas, pas pour la sortie. Aucune trace de rendez-vous réalisé
n'est produite. Cet essai vérifie les vrais moteurs de déplacement
et de présence sur la copie locale; il ne confirme ni une partie
au navigateur ni une sortie complète avec ces horaires.

### 2 décembre · l’atelier isolé compile de nouveau le jeu courant

Le build normal était sain, mais le lot fermé de sources transmis à la
répétition de God datait d’avant le café rénové et la galerie des designs.
Une exécution diagnostique à droits identiques a montré le fichier
`cafe-aurores-room.mjs` absent, avant même les contrôles. Le lot autorise
explicitement ce module et les seules images `NN.jpg` du répertoire
public de galerie, comme le build normal. Il n’inclut ni donnée de jeu
personnelle, ni source proposée par un personnage, ni chemin fourni par
une demande. Le build témoin produit désormais la même version que le
build direct. GOD-T09 : la référence réussit, puis l’atelier rejette un
build brisé, un contrôle qui échoue, une route manquante et une reprise
non sûre. L’essai ne déclenche aucune activation dans le jeu ni preuve
visuelle : ces états restent non demandés ou non testés.

### 2 décembre · le paquet compilé est de nouveau lisible par l’atelier

La compilation de référence produit un exécutable d’environ 22,3 Mio
non compressé et 13,1 Mio compressé. La vérification rejetait donc
le contenu après décompression même quand son empreinte extérieure
était exacte. L’exportateur et le lecteur appliquent les mêmes plafonds :
16 Mio pour le fichier reçu, 24 Mio décompressés. La structure à deux
fichiers, leurs chemins exacts, le manifeste et les deux empreintes ne
changent pas. Cela n’ajoute pas de possibilité d’activation. Seul un
candidat préparé par l’atelier local contrôlé peut être servi par son
aperçu isolé; le transfert d’archives à exécuter n’est pas pris en charge.

Vérification du 2 décembre : 11 contrôles ciblés réussis. Le paquet de
référence est reconnu, les deux recettes limitées produisent des
paquets distincts et vérifiables, le serveur local sert bien la version
choisie sans remplacer la version de départ, puis ferme son aperçu.
Une empreinte incorrecte et une archive hors limites restent refusées.
C’est une preuve de livraison locale et d’isolement, pas une preuve
visuelle à l’écran ni une réception complète de GOD-T09.

### 2 décembre · le panneau signale un mandat dépassé (GOD-T13, partiel)

Le panneau d’atelier garde le mandat exact (cycle, version, génération)
avec sa demande. Le contrôleur écartait déjà un résultat reçu après un
changement de partie, mais la carte pouvait continuer d’afficher
« construit et teste ». Elle indique maintenant que le mandat ne
correspond plus à cette partie au lieu de proposer un aperçu.
Un test du vrai gestionnaire avec le vrai superviseur et réponse
différée a reproduit le défaut, puis passe pour un changement de
cycle et, séparément, un changement de version. Le contrôle ne remet
ni rapport ni lien dans le nouveau chantier et ne change pas la
sauvegarde de test. La réponse est contrôlée dans le test : il ne
s’agit pas d’un changement réel de partie pendant une construction.
Les essais indépendants d’aller-retour des deux Workers compilés et
de la reprise récente restent distincts; aucune activation réelle.

### 2 décembre · comparer le même mur dans le candidat contrôlé (GOD-T06, partiel)

Les deux anciens échecs de rendu étaient des défauts des montages
de test. Le test du bouton d’entrée emportait par accident le code
clavier et une deuxième définition de l’Observatoire. Il extrait
maintenant seulement le gestionnaire exact et le contrôle avec et
sans drapeau QA, avec et sans la recette, dans les deux vues et
avec refus d’ouverture de session. La façade est répétée dans le
même tampon de rendu, avec le raccord et la salle réellement
livrés du Café, sans sauter leur code. Les deux ciblés passent.

Paquet issu de la recette prédéfinie, vérifié par empreinte, servi
en aperçu de développement sans clé ni API. Deux onglets Chrome
à 10 h, au même point et au même angle. Les deux boutons dédiés
ouvrent directement le mur, hors prologue, dans des sauvegardes
QA. Le symbole clair est visible au centre en mode candidat;
en mode référence, même mur et mêmes lignes, sans le symbole.
Cela vérifie une différence rendue dans le jeu et sa séparation
de la référence. Aucun code inventé par un personnage, aucune
activation de référence, aucun résultat autonome général;
la réception complète du scénario reste ouverte.

### 2 décembre · éclairage appliqué et preuve dans la vraie Galerie (GOD-T11)

Essai Chrome isolé en rendu de compatibilité. Avant correction, Forte
et Faible étaient acceptés mais le même recadrage du mur avait des
octets JPEG identiques. « Je ne vois pas de différence » a laissé
le dossier sans preuve, sans changer le niveau. Le raster de la salle
aménagée a reproduit la différence limitée : la lumière générale
ne s’appliquait pas aux matériaux des murs et du plancher ajoutés
par la finition de la salle. Seuls ces matériaux sont maintenant
inclus dans la Galerie, dans les deux chemins de rendu. Les lampes
individuelles, la portée du réglage et le prologue restent distincts.

En rechargeant la même copie, une autre erreur réelle interrompait le
dessin : le raccourci de l’album de Diego faisait appeler le dessin
d’un objet d’histoire sans matériau. Le dessin limite désormais son
entrée aux objets d’histoire avec une phase connue; les interactions
de l’album et du frigo ne sont pas retirées. Test red/green du vrai
dessin dynamique et de la vraie géométrie habillée, avec profondeur
identique d’un éclairage à l’autre et plancher extérieur au circuit
inchangé quand le mode Galerie est éteint.

Après correction : rechargement dans la même copie, Faible puis Forte
au même point et au même angle, murs et sol visiblement plus clairs.
Le panneau a indiqué « La variation a été mesurée sur l’image » et le
journal a marqué le même dossier Vérifié, avec le calibrage fictif
mesuré. WebGL n’a pas été rejoué dans ce navigateur. Le test porte sur
ce circuit, non l’ensemble des objets ni les 118 scénarios.

### Répétition en ville : trajet de Kaël (GOD-T12)

Dans Chrome, session locale isolée de 16 h 40 : un obstacle d’essai dans l’avenue
fait reculer Kaël et l’empêche de continuer. Sans demande ou conversation de la
joueuse, un seul signalement pour Kaël apparaît dans *God → Services et détails du
quartier → Chantiers et historique*. Iris et Tao, arrêtés volontairement dans la
scène témoin, n’ont eu aucun dossier; d’autres marcheurs ont eu des dossiers,
non examinés dans cet essai. Quand le banc d’essai libère le passage, Kaël
franchit la zone, atteint la même ancre, et le même dossier passe à « Vérifié »
après « Actualiser les dossiers ». Aucune correction autonome d’un obstacle
infranchissable n’est démontrée.

Le test de régression isole aussi un faux négatif distinct : une vraie arrivée
après un dernier segment de 15 cm ne passait pas le seuil générique de progression.
Le moniteur distingue désormais cette arrivée à l’ancre exacte d’une personne
immobile à quelques centimètres de cette ancre. Ce segment très court est testé
dans le moniteur; l’essai Chrome porte sur la reprise observable dans la rue.
Le témoin temporaire est extérieur à la copie de travail livrable. Aucune
publication, ni modification de la sauvegarde de jeu.

### La copie de Noor : une personne disponible et un titre choisi (GOD-T04)

Les horaires de départ révélaient un dossier piégé : Diego avait parfois un
créneau pour remettre la copie à Noor, mais aucun pour la récupérer auprès de
Rémy pendant la période regardée. Le Virage pouvait quand même réserver son
unique cadre. Pour une **nouvelle** réservation de l’œuvre de Noor, le jeu
cherche deux plages compatibles sur les trois prochains jours : retrait en
présence prévue de Rémy, puis remise en présence prévue de Noor. Diego garde la
priorité; Cora est le seul repli autorisé. Sans chemin compatible, pas de
réservation. L’attribution est conservée et un autre habitant à la même adresse
n’est pas autorisé à ramasser ou remettre la copie. Pour une réservation
ancienne déjà faite avec Diego, aucune réattribution automatique. Aucun horaire
modifié, aucune présence déduite de la prévision et l’original reste au catalogue
au nom de Noor.

Le dialogue ne réserve plus l’œuvre placée en tête de liste quand plusieurs
titres sont possibles, et n’en choisit pas un autre sur un titre absent ou un
refus. Le comptoir offre aussi les titres publiés : il faut être réellement
près du comptoir, Noor présente à son poste et la partie active. Choisir la
bonne œuvre n’exige donc pas de se faufiler derrière le bar pour lui parler.

Dans Chrome, deux titres prépubliés dans une partie d’essai isolée à 20 h 35.
Depuis le vrai comptoir du Virage, « Ombres et seuils » réserve le cadre et
désigne Cora au futur, sans prétendre qu’elle est partie. « Nuancier des
saisons » est refusé, et après rechargement la même réservation revient avec
la même personne. Dans les tests du contrôleur, arrivée aux deux lieux,
retrait, remise et accrochage par Noor sont distincts et sans doublon, mais le
trajet de Cora et l’accrochage n’ont pas encore été observés dans le navigateur.

Après reprise de la même sauvegarde d’essai, l’horloge a été avancée au
jour 2 dans la copie de répétition et jouée en accéléré. À 17 h 20,
l’ordre du trajet est réellement entré dans le plan de Cora. À 17 h 37,
la porte de la Mnémothèque indiquait encore « aucun membre du personnel
sur place ». À 17 h 52, le créneau était fini, Cora reprenait un autre
trajet et la copie était toujours réservée. Ni retrait, ni remise, ni
accrochage ajouté à cette vérification. La reprise d’un saut horaire et le
temps accéléré ne permettent pas de conclure à un blocage identique dans
une partie à vitesse normale. Rejouer le créneau avec un départ plus tôt,
un temps de trajet réaliste et une présence confirmée de Rémy.

### Reprise du trajet de Cora et apparition de l’œuvre sur le mur (GOD-T04)

Répétition dans la vraie ville Chrome, sur une sauvegarde isolée contenant
la réservation de 20 h 35 et deux illustrations de départ. L’essai commence
au jour 2 à 17 h 19 avec les positions et routines de départ du moteur :
Rémy est à la Mnémothèque, Cora au Vestiaire. On laisse avancer la scène à
une minute fictive par quatre secondes au lieu de deux minutes par seconde.
Cora quitte le Vestiaire, parcourt la rue, franchit le seuil et le moteur
enregistre le retrait auprès de Rémy à 17 h 27. La copie est uniquement
« récupérée », ni livrée ni exposée.

Après recharge, la copie reste en transport avec Cora. Un saut **d’horloge
d’essai** rapproche le second créneau; aucune remise, position d’arrivée,
présence ou installation n’est injectée. À 21 h 22, Cora est toujours au
souper et Noor au Virage. Le travail de transport ne remplace pas ce repas.
Reprise du trajet après 21 h 26, puis remise à Noor au Virage à 21 h 35 et
accrochage par Noor à 21 h 36. Les captures avant/après du même angle dans
la salle montrent le mur vide, puis l’illustration visible. Le panneau
de consultation n’a pas été ouvert dans cette répétition. Le test moteur
GOD-T04 utilise désormais aussi le souper prévu par les vrais calendriers
et vérifie qu’il ne termine aucune remise. Ce scénario reste borné à
l’exposition de Noor : pas de répartition générale, ni preuve de
fonctionnement de tous les horaires, ni suivi de 118 cas annoncé.

### Sol répond sans ouvrir (GOD-T03, Chrome)

À 11 h 25 en session locale isolée, le vrai bouton de visite amène
au palier par l’ascenseur, sans entrer dans le logement. Frapper puis
sonner suscitent deux formulations claires de refus de Sol et aucune
option d’acceptation. Il n’y a qu’une seule note de refus dans le carnet
interne, aucune invitation, visite ou panne associée à Sol, et aucun
changement du solde de la joueuse. « Voir les lieux publics » ouvre
le répertoire filtré « Dehors », sans nouvelle permission. La recharge
de cet onglet rétablit le palier et la même unique note, sans transformer
le refus en visite. L’inspection des états du carnet et des incidents
s’appuie sur la lecture seule du moteur d’essai; le refus, le palier et le
répertoire ont été vus dans l’interface normale. Le téléphone n’a pas
ouvert le journal depuis le palier dans cet essai. Cette vérification
concerne la visite de Sol, pas une vente ni tous les types de réponse.

Complément : la note existait dans le carnet, mais le filtre « Choix et
refus » de God n’y était pas raccordé. Il reprend maintenant uniquement
les refus réellement observés au palier, vérifiés par leur identifiant
d’événement. Il ne remonte ni la réplique, ni le numéro de porte, ni une
visite acceptée ou une simple action portant un libellé identique.
Après reprise de la même session, le vrai panneau téléphone → Firmament
→ God → « Choix et refus » affiche une ligne pour Sol à 11 h 25,
« A gardé son appartement privé. Aucune invitation donnée. » L’observation
restait unique, le solde inchangé et aucun dossier de panne n’a été ouvert.
Le précédent problème de clic dans le test était dû au bandeau QA qui
recouvrait les commandes du palier; ce bandeau n’est pas livré.

### Le catalogue attend la vraie remise (GOD-T05, Chrome)

Rejeu à la Mnémothèque avec une illustration d’essai de Cora prête mais
pas déposée. Avant de faire patienter Rémy sur un vrai trajet d’essai,
l’ordinateur du catalogue a été ouvert à portée. Il annonce un créneau
possible et aucune illustration publiée. Cora entre à 17 h 26; Rémy
est encore en route pendant plusieurs minutes et rien n’est déposé.
Il rentre réellement, et la simulation enregistre le dépôt à 17 h 41.
Avant la correction, la notification annonçait l’œuvre disponible mais
l’ordinateur ouvert gardait le résultat vide et la prévision périmée.

Le vrai événement de dépôt rafraîchit désormais le catalogue s’il est
encore ouvert à la Mnémothèque. Il conserve le filtre et une illustration
déjà sélectionnée si elle répond toujours au filtre, actualise la liste
et retire l’ancienne ligne d’attente. Le rejeu Chrome a conservé la
recherche « couture » et rendu le bon titre ouvrable sans recharger. Le
détail donne Cora et la date du dépôt, le 2 janvier 2089. Aucun
remplaçant ni preuve de remise ou de dépôt injectés par le témoin. La
configuration du départ de Rémy en rue a été provoquée uniquement dans
la répétition. Pas de changement à la sauvegarde ou au lien privé.

### La demande de Diego reste liée à la vraie salle (GOD-T01)

Deux copies de jeu isolées, avec les véritables lieux et horaires. Dans
la Galerie à 13 h 40, Diego indiquait le Cinéma des lucarnes et ne
programmait pas de film, mais le journal ouvrait quand même un dossier
de projection sans salle ni titre. Le correctif laisse cette action
comme une orientation. Un titre explicitement nommé peut rester dans
le fil de dialogue à court terme avec le même résident, pas dans une
réservation. Répétition depuis la Galerie : bouton d’orientation et
zéro dossier, zéro film programmé.

Dans le Cinéma à 20 h 40, avec Diego présent et le service ouvert, la
même demande nommant *Les fenêtres du dernier tram* et « On est là déjà »
donnent l’action pour ce titre sur place. Aucun renvoi vers l’entrée.
Un seul dossier correspondant à cette salle et à ce film est visible.
L’action lancée, la salle constate les images et le dossier devient
« Vérifié ». Les deux horaires ont été répétés dans des sessions
distinctes; la conservation du titre pendant le passage de l’une à
l’autre est vérifiée dans le test du dialogue, pas un déplacement
continu pendant plusieurs heures. Aucun lecteur externe, déploiement
ou changement de la sauvegarde principale.

### Retourner dans la même salle n’actualise pas une réponse (DG-04, Chrome)

Réponse locale contrôlée et retardée, sans requête externe. Dans une
session d’essai de la Galerie, la joueuse a demandé si le calibrage
était terminé, est sortie, puis est rentrée avant le retour du brouillon.
Avant correction, la réponse était publiée et enregistrée : le lieu
avait le même identifiant après retour, alors que la visite avait changé.

Le dialogue portant sur le lieu conserve maintenant le numéro de cette
visite, en mémoire de session. Une sortie ou une entrée dans une autre
pièce change ce numéro; ouvrir un panneau seul ne le change pas.
Le rejeu Chrome écarte « Oui, le calibrage est terminé dans cette pièce »,
sans l’attribuer à Diego ni la conserver. La question reste sans réponse.
Après rechargement, « Remettre dans la saisie » la recopie sans envoyer
une nouvelle demande. Les tests distinguent l’aller-retour d’une question
sans enjeu de scène, qui peut encore recevoir sa réponse normalement.
Aucune écriture de contexte de salle dans la sauvegarde ni changement
du lien privé. Ce test ne force aucune action de calibrage.

### Recette du dialogue direct · DG-01 (3 déc. 01 h 53 UTC)

Dans la Galerie à 13 h 40, une partie d'essai dans Chrome passe par le vrai chat de Diego. Après sa première réplique sur les trios de jazz, la question sur le dernier concert reçoit un brouillon identique injecté localement. Le jeu conserve une seule réplique et laisse la question ouverte. Après rechargement, « Remettre dans la saisie » récupère la question mot pour mot sans requête. « Peux-tu répéter ? » affiche bien la seconde occurrence. Pour « Explique-le en mots plus simples », le même texte n'est pas accepté; le fil peut toutefois recevoir une reformulation distincte. La non-divulgation de l'indice joint au doublon est couverte par l'essai automatisé, pas par la lecture de tous les panneaux. Ces réponses d'essai ne mesurent pas le comportement d'un fournisseur. DG-01 reste partiel pour l'identité des publications entre panneaux et la purge; DG-09 reste partiel pour l'exercice réel.

### Recette Observatoire · DG-07 (3 déc. 02 h 05 UTC)

Au démarrage local de 10 h, le moteur a joué l’échange Cora–Amir aux Ateliers des Lucioles. Dans « Depuis mon arrivée » et « Toutes les archives », la même carte nh-1 présente les trois tours, une seule fois dans chaque vue. Après avoir copié cette ligne par le banc de test dans la sauvegarde isolée puis rechargé, les archives conservent une seule carte nh-1. Avant le correctif, choisir le mode arrivée au clavier fermait « Filtres et options » : Chrome rendait le focus au corps de la page. Le correctif le replace sur le libellé du menu sans défiler lorsque le bouton focalisé allait disparaître. Rejoué en Chrome. Le test automatisé couvre les deux modes qui replient le menu. Restent l’identifiant de l’émission visible au-dessus des habitants et le retour d’un défilement long en vrai navigateur.

### Recette des questions précises · DG-02 (3 déc. 02 h 13 UTC)

À la Galerie, le vrai chat de Diego a reçu trois brouillons locaux différents qui contournaient la même question précise sur un concert. Avant, le fil et la sauvegarde affichaient trois copies de la question et trois avertissements. Tant que cette question exacte demeure la dernière parole de Cindy et qu’un constat de réponse évasive reste ouvert, une nouvelle tentative utilise à présent la même question et remplace son avis de reprise. La première parole de Diego reste inchangée. En Chrome : une question, un avis, un constat sans le texte; une quatrième tentative admet une limite précise plutôt qu’un nom inventé. Après recharge, cette limite et la question unique restent dans l’historique, sans renvoi ni avis en attente. Deux nouvelles formulations distinctes ne sont pas fusionnées par la règle. Le constat n’est pas clos par réception d’un brouillon et aucune qualité de fournisseur externe n’est mesurée.

### Recette des confidences · DG-08 (3 déc. 02 h 23 UTC)

Dans une partie d’essai Chrome, une parole publique, une confidence au drapeau privé et une ancienne confidence reconnue par ses mots figuraient dans la sauvegarde isolée. Avant, les trois apparaissaient dans l’Observatoire. La vue partagée écarte maintenant la confidence avant le rendu, la recherche et l’export, sans réécrire le journal; un échange actif attend sa fin pour ne pas être épinglé avant que le statut soit connu. Le résumé « Échanges entre habitants » de God applique le même filtre. Après recharge, seule la parole publique reste parmi les trois entrées d’essai dans les vues de l’Observatoire, et le résumé la conserve. La recherche reste vide sur la confidence; l’export et le rappel par le moteur sont couverts par les tests. Restent la remise en scène d’une confidence qui se marque tard et le rappel en chat direct. Aucune suppression de sauvegarde ni changement de droits.

### Reprendre deux fils séparés · DG-03 et DG-06 (3 déc. 02 h 32 UTC)

Dans Chrome à 13 h 40, Cindy pose une question de jazz à Diego à la Galerie; l’essai retarde sa réponse. Elle ouvre ensuite le vrai chat d’Oscar au Café pour une question de classique. Le banc d’essai rend la réponse d’Oscar avant celle de Diego, alors que le Café est toujours à l’écran. Le violoncelle ne se retrouve que chez Oscar et la contrebasse ne se retrouve que chez Diego. Après recharge, les deux conversations retrouvent leur propre question et leur propre réponse sans refaire une requête. Le changement de lieu s’effectue avec des raccourcis de déplacement d’essai jusqu’aux lieux réels; aucun fournisseur n’est appelé. La coupe de l’ancien bavardage et l’envoi du contexte propre à Pavel ou Zara sont contrôlés séparément en test automatique. Le rappel libre des souvenirs anciens, les voix et l’icône de réponse hors chat ne font pas partie de cette preuve.

### Poste de quartier · confirmer l’arrivée visible (ARCH-T07)

Dans le jeu local, Inès respecte « Non, pas de médiation » sans ouvrir
de demande. L’action distincte ouvre un entretien, et Ilan peut être
en route ou redevenir indisponible sans qu’un entretien soit déclaré.
Avant le correctif, le jeu annonçait « Ilan est arrivé » alors que son
personnage marchait encore à l’intérieur : la position canonique l’avait
déjà rattaché à la salle, sans dire si l’approche 3D était finie.

Quand Cindy est dans la même salle, le contrôleur attend maintenant un
personnage effectivement rendu et arrivé au terme de son déplacement.
Dans un nouvel essai Chrome à 14 h 01, Ilan a été assigné, a attendu un
nouveau créneau, puis a franchi le seuil. À 14 h 38, il est toujours en
route pendant la marche intérieure. À 14 h 41, il est actif et immobile,
l’invitation à lui parler apparaît. En ouvrant sa vraie conversation à
portée, Ilan dit que l’accueil lui a transmis la demande et le dossier
passe à « rencontré ». Le raccourci d’essai ne déplace que la joueuse.
Reste à observer l’accueil fermé et les autres réaffectations en jeu.

### Poste de quartier · message transmis hors ouverture (ARCH-T07)

Parcours Chrome local à partir du Café, horloge de la sauvegarde d’essai.
À 12 h 36, Oscar répond qu’elle a laissé un message au Poste fermé. À la
demande de suivi, elle confirme que personne ne l’a encore pris en charge.
Le moteur indique un relais d’Oscar sans dossier ni agent affecté. Après
rechargement, à 12 h 41, ce même relais subsiste. À 13 h 07, l’horaire
d’ouverture est commencé mais le personnel n’est pas sur place : le
relais attend toujours. À 13 h 19, l’accueil est présent et le relais
devient une demande qui attend encore un agent, sans faux entretien.
La commande d’essai rapproche uniquement le joueur d’Oscar; elle ne
place ni personnel, ni agent, et ne force aucun résultat.

Cela complète le parcours positif avec Ilan et le refus sans médiation
déjà documentés. Un quart entier sans agent et son expiration restent
à rejouer dans le navigateur (expiration couverte par test moteur).

#### ARCH-T03 · fermeture du Café pendant un guidage visible

Dans Chrome local, la sauvegarde d’essai démarre à 13 h 53. La mise
en place assigne à Ilan une pause en rue et un lien de confiance
pour tester le chemin accepté, sans forcer sa réponse ni l’arrivée.
À 13 h 56, la demande « Peux-tu me guider au Café des Aurores? »
déclenche le vrai trajet. Cindy reste sur place; à 13 h 57, le
jeu indique « Ilan t’attend ». À 14 h, la fermeture normale fait
disparaître le trajet. Le message explique que le Café est fermé
et que le trajet n’est pas terminé; aucune arrivée n’est annoncée.
La branche avec reprise et traversée du vrai seuil reste à rejouer.

#### ARCH-T03 · reprise et entrée ensemble au Café ouvert

Même mise en place d’essai à 13 h 26; seuls les pas de Cindy sont
assistés après l’accord. Ilan marche de lui-même puis attend à 13 h 29.
Quand Cindy le rattrape à 13 h 30, le guidage reprend vers le même Café.
À 13 h 32, l’interface affiche « Ilan t’attend devant Café des aurores ».
Le vrai bouton F ouvre cette devanture. Cindy est dans le Café pendant
que le jeu affiche encore « Ilan passe la porte… » et ne donne aucune
preuve d’arrivée à ce stade. À 13 h 35, le jeu annonce le repère et
termine le guidage. L’entrée directe en RDC ne prouve pas le scénario
distinct avec hall et présentation à l’accueil.

#### ARCH-T04 / EXT-106 · établi partagé dans Chrome

Dans le véritable atelier, une copie d’essai limite les réservations à
l’établi atelier:2 et prépare Léon et Axel sur le même quart. Dans le
premier essai, le chat d’Axel confirme « J’attends qu’un poste se libère
avant de commencer » et sa pose est neutre, sans réservation. La version
du scénario qui n’inscrit pas Axel au service ferme l’atelier quand
Léon quitte son quart; elle ne suffit pas à recevoir le transfert.

Second essai avec service inscrit à l’horaire d’Axel dans la copie
seulement : à 12 h 04, Léon travaille, Axel attend. La double action
d’annulation d’essai garde la réservation de Léon pendant sa sortie;
ni double réservation ni chevauchement observé. Axel prend
atelier:2 à 12 h 05 et y marche avant de démarrer sa pose de réparation.
À 12 h 07, son chat confirme « J’examinais une pièce à mon poste ».
Le changement de quart est une commande d’essai, pas un nouveau bouton
du jeu. La preuve ne change aucun horaire ni mobilier de la vraie partie.

#### ARCH-T02 · Yuna se lève et mène au bon jardin

À 17 h 10 au Jardin des résonances, Yuna prend sa pause normale sur le
banc nord. Dans la première partie locale, la demande exacte « Guide-moi
au Jardin des résonances » était refusée : le mot « jardin » sélectionnait
la devanture de la Serre des racines, alors fermée. Le trajet extérieur
nommé ne passe plus par cette recherche de devanture. Une demande de
serre reste soumise à son propre accès. Le test contre la devanture
fermée échoue avec l’ancien code et passe après correction.

Dans une nouvelle partie Chrome, la même demande ferme le chat, Yuna
dégage son banc, commence à marcher devant Cindy et attend quand Cindy
ne la suit pas. Après les pas de Cindy, le repère du jardin est confirmé à
17 h 11. L’essai initialise la confiance et aide à déplacer Cindy
seulement, sans assigner la pose ni le mouvement de Yuna. L’occupation
du même banc par Cindy et la retenue de dialogue périmée n’ont pas été
rejouées dans Chrome; la dernière est couverte par le moteur.

#### CAS-13 / ARCH-T05 · la preuve se fait sur le grand écran

Dans Chrome à 20 h 40, Cindy demande à Diego « Les fenêtres du dernier
tram » et lance le vrai bouton de projection. La copie d’essai fournit
des images presque noires au compositeur sans changer le détecteur.
Tentative 1, écran cadré : lecture active sans image confirmée; fin en
diagnostic, programme toujours prêt et dossier God non validé. À la
deuxième tentative, la panne d’essai est retirée mais Cindy regarde la
sortie. Aucune preuve tant que l’écran reste hors champ. Elle se
retourne dans cette même lecture : deux images visibles et différentes
déclenchent la confirmation, le programme indique « diffusé » et la
preuve se rattache au même dossier. Après recharge : un dossier,
deux tentatives, preuve conservée, aucune lecture relancée. Aucun
lecteur ni service externe. Ce cas ne couvre pas YouTube ni l’autoplay.

#### CAS-10 · deux lampes, mesures séparées dans Chrome

Dans la vraie Galerie, menu de God, la commande permanente « Forte »
de la lampe orange a fait monter les trois points de son panneau, sans
variation à droite (145,8 / 146,6 / 145,0, mode compatibilité). Le
jeu a confirmé l’effet. Après recharge, l’orange est restée forte et
le bleu est revenu à sa préférence normale; le faible à droite était
seulement un essai.

Le premier angle et certains passages ne donnaient pas assez de
points comparables pour attester le changement du bleu. Avec un
cadrage décalé de 0,44 m, le retour du bleu de fort à normal a
été déclaré mesuré : 159,2 / 167,0 / 159,0 à 151,2 / 156,4 / 151,1,
gauche inchangée à 150,6 / 155,8 / 150,8. Ce même essai a été
remplacé par une préférence « Faible », conservée après recharge sans
modifier l’orange. Ce test passe par le menu et non le dialogue; le
rendu WebGL et le retour de pièce restent distincts. Aucune lumière
ou forme n’a été créée ou remplacée.

#### CAS-08 / CAS-10 · du dialogue à la preuve d’éclairage

Dans Chrome local, Cindy demande à Diego « Monte la lampe orange ».
Les deux niveaux restent normaux pendant l’offre. « Régler · Lampe
gauche · forte » change uniquement le réglage de gauche; le jeu
annonce l’application mais pas la preuve. La copie d’essai conserve
l’ancien éclairage dans le seul compositeur logiciel pendant environ
0,875 s, sans modifier les règles de lecture des pixels. Revenue au
même cadrage, Cindy observe l’attente puis le verdict « Effet mesuré
sur la lampe choisie ». La gauche monte de 150,6 / 155,8 / 150,8 à
158,0 / 166,2 / 158,3, la droite reste à 151,2 / 156,4 / 151,1.
La même demande répétée ne propose pas de seconde commande. Le retard
d’affichage de la lampe est testé en jeu; l’accusé obsolète du circuit
général reste du ressort des tests moteur, pas de cette scène.

#### CAS-15 · le pupitre dépend du projectionniste réellement présent

Deux parties Chrome isolées au vrai Cinéma des lucarnes. La copie
d’essai donne à Enzo une visite au cinéma, pas un quart ou une
permission. La conversation n’est ouverte que lorsqu’il est arrivé.
À 20 h 48, Hugo est en service et présent; à « Tu peux m’aider à
brancher le projecteur? », Enzo précise son propre rôle et nomme Hugo.
Le bouton « Vérifier le pupitre » ouvre le vrai programme, sans action
de réparation ni lancement. À 20 h, Diego est présent au cinéma mais le
pupitre est vide. La même question reçoit « Personne n’est de service
au pupitre pour l’instant » et donne le même accès au programme. Aucun
film ni promesse n’est créé par ces réponses. Le parcours ne prétend
pas avoir réparé un branchement.

#### ARCH-T29 · Revalider avant d’envoyer la demande

Le bouton d’analyse pouvait préparer le dossier puis l’envoyer après
l’attente de permission, même si le constat avait changé entre-temps.
Le résultat périmé était refusé au retour, mais la demande était déjà
partie. Le bouton revérifie désormais la version du constat, la mission,
son autorisation et l’activité de la partie juste avant l’envoi. Test
du vrai gestionnaire avec transport simulé : zéro envoi pour l’ancien
constat, un seul pour le cas stable, sans preuve de jeu dans les deux cas.

Chrome local : sur le dossier d’activité déjà signalé, le bouton reçoit
une réponse de test produite dans le navigateur (pas d’appel API, pas le
Worker). La note apparaît dans le carnet, séparée et étiquetée comme
hypothèse. Dans Firmament → Angels, le dossier attend encore une preuve.
Ce test n’établit ni le résultat de l’observation, ni un nouveau mandat.
