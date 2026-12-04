# Néon Horizon 2089 · Registre de réception des cinq PDF

Sources livrées par Cindy le 28 novembre 2026 (heure de Montréal). Ce registre ne présume pas qu’une fonction fonctionne parce qu’elle est décrite dans un PDF. La sauvegarde existante et le site privé restent les références d’exécution.

| Source | Pages | Usage permanent | Point de départ |
|---|---:|---|---|
| Cahier des charges intégral (5) | 93 | Objectifs, scénarios T01–T50, dépendances et bilans | v64, à confronter aux scénarios |
| Relations vivantes, conversations et interactions (2) | 128 | 39 situations, 50 profils de voix, contrats, rythme, REL-T01–44 | Le premier incrément couvre le rituel de promenade (§3.16), pas l’ensemble des relations |
| God, autoréparation et évolution (4) | 71 | Chantiers prouvés, diagnostic, droits, gestion de lieux/objets | Byte-identique à la Bible God déjà référencée depuis v61; premier parcours RM-02 vérifié au moteur |
| Bible intégrale des 50 habitants (1)(2) | 578 | Données individuelles, propriétés, compétences, relations, règles communes | Les 50 identités existent; synchronisation des fiches et garde-fous à vérifier personnage par personnage |
| Guide du monde et historique (4) | 34 | Atlas, campagne, contexte des versions, matrice des écarts | Archive de contexte seulement : ni spécification qui remplace les autres PDF, ni preuve du comportement courant |

**Statuts :** pas vérifié = aucun test récent rattaché ici; partiel = éléments attestés, preuve restante; moteur = suite automatisée; navigateur = interaction vérifiée au point d’entrée en partie isolée. Une preuve de moteur ne suffit pas à valider le rendu, une promesse ou un résultat dans une partie.

## Premier parcours : rituel de promenade (§3.16 du PDF Relations, p. 27)

Une promenade effectivement arrivée à un repère public peut mener à une relance ciblée et différée. Pas de relance pour un trajet arrêté ou vers une adresse privée. Le refus peut être temporaire ou définitif et la mémoire reste locale par habitant. Preuves de moteur : tests/walk-rituals.test.mjs et tests/resident-escort.test.mjs. Le rituel seul ne valide pas la continuité des promenades entre pièces (REL-T44).

## Réception à poursuivre

REL-T44, première étape : un habitant qui suit Cindy peut entrer et ressortir par une devanture publique ouverte si les deux sont près de la même porte. Le moteur conserve la session et attend que le personnage traverse réellement. Aucun accès privé ni présence de service supplémentaire. Un PNJ peut maintenant guider Cindy depuis la rue vers une devanture publique ouverte nommée, l’attendre au seuil, puis entrer après F par la même porte et la rejoindre à l’intérieur. Les trajets rapides, les ascenseurs, les portes privées et la reprise d’un trajet de devanture interrompu en plein milieu restent hors de ce parcours. Une promenade peut reprendre au rechargement si Cindy et le même habitant sont réellement présents et disponibles au même endroit public. Un guidage extérieur garde son repère public. Le rechargement ne force jamais une traversée interrompue et n’accorde aucun droit d’accès. Preuve : tests/resident-escort.test.mjs et tests/street-integration.test.mjs. Prochaine étape : poursuivre REL-T44 et le dossier de mandat manquant (RM-02), puis les cas de repas, travail et biens résolus par des transactions réelles. Le test de foule autour du 104 reste ouvert. Aucune clé, facturation ni exécution de code produit par un PNJ n’entre dans ce registre.

### RM-02 : premier parcours jouable
Quand un comptoir évolutif a déjà une ossature, le registre peut ouvrir un seul dossier de responsable (question à un habitant ou fiche publique du Régisseur). La candidature provient d’un projet d’un habitant existant; pas de création de personnage, pas d’historique d’entretien, pas de promesse de présence. L’ouverture réelle fixe la date du mandat, puis une embauche effectivement acceptée identifie le relais de service. Les droits de propriété et de réparation sont distincts. Ce parcours ne remplace pas une procédure de vacance et de délégation pour un établissement existant ou collectif. Preuve de moteur et aller-retour de sauvegarde : `tests/city-growth-and-reports.test.mjs`.

### Conversations : prioritaire depuis v70
Le cas déclaré par Cindy (compliment avec majuscules et fautes, puis demandes d’explication) est couvert par `tests/social-clarity.test.mjs`, avec la chaîne de cinq messages, « Tu est belle », et les 50 voix de la Bible. Un tour local ne retire plus l’indication de configuration OpenAI, qui est distincte de la provenance de la dernière réponse. Ce lot ne valide pas encore les 39 scènes sociales ni la continuité générale. Consulter le Cahier des conversations v70 avant de reprendre des tâches sans rapport.

### V71 : clavier et conversations entre habitants
Lorsque l’option OpenAI est active, les conversations libres de Cindy passent par la clé existante, y compris compliments et clarifications. Le sens interprété par le moteur reste fourni à l’IA. Les échanges ordinaires admissibles entre habitants peuvent recevoir une reformulation de jusqu’à douze répliques en un appel au lieu de trois; prompts et tests conservent ordre et contexte. Le mode local reste disponible en cas de limite ou d’indisponibilité. Les confirmations d’état (inventaire, facture, clés, accès, reçus), les scripts narratifs et certaines scènes à conséquence restent déterministes. Les quotas navigateur de 200 requêtes par mois, dont au maximum 50 entre habitants, n’ont pas été augmentés.

## T01–T50 · Matrice du Guide

| Cas | Scénario (repère résumé) | Page | État actuel |
|---|---|---:|---|
| T01 | Partiel                    Le programme fonctionne dans la bonne salle; l’intention de cinéma | 31 | Pas vérifié pour cette réception |
| T02 | Navigateur                 Les fenêtres du dernier tram apparaît sur le grand écran. Deux | 31 | Pas vérifié pour cette réception |
| T03 | Partiel                    File du projecteur et dossier de projection; pas d’atelier général qui | 31 | Pas vérifié pour cette réception |
| T04 | Moteur, échantillon        Les décisions relationnelles et refus existants ne sont pas contournés; | 31 | Pas vérifié pour cette réception |
| T05 | Moteur, échantillon        Dialogue de proches avec tours et sujet; observation qualitative de | 31 | Pas vérifié pour cette réception |
| T06 | Moteur, échantillon        Disponibilité et brièveté d’une rencontre ordinaire; densité sociale | 31 | Pas vérifié pour cette réception |
| T07 | Moteur                     Reprise du même duo après interruption et rechargement, sans | 31 | Pas vérifié pour cette réception |
| T08 | Moteur, échantillon        Les confidences ne sont pas partagées par les nouveaux modules; | 31 | Pas vérifié pour cette réception |
| T09 | Non testé                  Comparaison répétée de comportements de profils sous le même | 31 | Pas vérifié pour cette réception |
| T10 | Moteur, échantillon        Invitations de rue discrètes, ouverture volontaire du chat. | 31 | Pas vérifié pour cette réception |
| T11 | Moteur, échantillon        Ignorer une invitation ne retient pas durablement le PNJ. | 31 | Pas vérifié pour cette réception |
| T12 | Moteur, échantillon        Projets de quartier avancés par des actions d’habitants; scénarios | 31 | Pas vérifié pour cette réception |
| T13 | Partiel                    Contrôles de stock transactionnels; concurrence interappareils non | 31 | Pas vérifié pour cette réception |
| T14 | Partiel                    Livraison, retard et réception traités dans les parcours existants; | 32 | Pas vérifié pour cette réception |
| T15 | Moteur                     Régie : visite, réservation, signature et paiement; accès du logement | 32 | Pas vérifié pour cette réception |
| T16 | Moteur                     Mouvement atomique des trois bacs; départ d’un ancien bail; | 32 | Pas vérifié pour cette réception |
| T17 | Moteur                     Poste du refuge : exercice, choix, quart observé et salaire unique; | 32 | Pas vérifié pour cette réception |
| T18 | Partiel                    Le guichet reconnaît présence, absence et fermeture; population | 32 | Pas vérifié pour cette réception |
| T19 | Moteur, échantillon        Octets réels et réponses locales PNG, WAV, WebM ou TXT selon le | 32 | Pas vérifié pour cette réception |
| T20 | Moteur                     Accès du destinataire et transfert seulement avec permission | 32 | Pas vérifié pour cette réception |
| T21 | Moteur                     Un lien externe non lu reste « non consulté » et n’est pas interprété. | 32 | Pas vérifié pour cette réception |
| T22 | Non fait                   Pas d’appel vocal bidirectionnel. | 32 | Pas vérifié pour cette réception |
| T23 | Partiel                    Huit sujets explicites, extrait et provenance d’une page publique; pas | 32 | Pas vérifié pour cette réception |
| T24 | Moteur                     Réservations concurrentes et voiture unique, attente/réaffectation. | 32 | Pas vérifié pour cette réception |
| T25 | Navigateur                 Aire sud → aire publique du Café des aurores : attente, voiture posée, | 32 | Pas vérifié pour cette réception |
| T26 | Moteur                     Pass fictif; fonds insuffisants et renouvellement sans imposer une | 32 | Pas vérifié pour cette réception |
| T27 | Partiel                    Rénovations et biens existants, mais le cas complet « repeindre, | 32 | Pas vérifié pour cette réception |
| T28 | Partiel                    Autorisations et rôles dans les cas testés; arbitrage global non vérifié. | 32 | Pas vérifié pour cette réception |
| T29 | Partiel                    Sauvegarde avant actualisation; pas de construction autonome | 32 | Pas vérifié pour cette réception |
| T30 | Partiel                    Diagnostic de démarrage qui n’écrase pas la partie; retour arrière | 32 | Pas vérifié pour cette réception |
| T31 | Moteur                     Verrou de navigateur pour une partie active; un second onglet se | 33 | Pas vérifié pour cette réception |
| T32 | Partiel                    Pause hors onglet et annulation de certaines requêtes; reprise durable | 33 | Pas vérifié pour cette réception |
| T33 | Partiel                    Limites d’appels locales et serveur; aucun plafond global mesuré en | 33 | Pas vérifié pour cette réception |
| T34 | Moteur, partiel            Reprise du vol avec bagage et sans second débit; pièces jointes | 33 | Pas vérifié pour cette réception |
| T35 | Partiel                    Statuts et prochaine étape explicites pour le cinéma; le registre | 33 | Pas vérifié pour cette réception |
| T36 | Conservé                   Bouton rouge distinct, confirmation volontaire requise. Aucun reset de | 33 | Pas vérifié pour cette réception |
| T37 | Moteur et essai            Le même dossier revient au diagnostic; le moteur ne confond plus le | 33 | Pas vérifié pour cette réception |
| T38 | Non fait                   Dictée personnelle en brouillon, sans écoute permanente, pas livrée. | 33 | Pas vérifié pour cette réception |
| T39 | Moteur                     Transferts main, sac, valise, sol et soute : capacités, identifiants et | 33 | Pas vérifié pour cette réception |
| T40 | Moteur                     Cours hors champ : leçon, exercice, erreur, correction et épreuve | 33 | Pas vérifié pour cette réception |
| T41 | Partiel                    Comparaisons et préférences existantes; vérifier les suites à travers | 33 | Pas vérifié pour cette réception |
| T42 | Moteur et essai            Vrais sons ponctuels, véhicules liés aux trajectoires, portes et surfaces | 33 | Pas vérifié pour cette réception |
| T43 | Moteur                     Accélération, rotation amortie, évitement, contact des pieds et | 33 | Pas vérifié pour cette réception |
| T44 | Partiel                    Dossiers cinéma et preuves lisibles dans Régisseur; chantiers futurs | 33 | Pas vérifié pour cette réception |
| T45 | Partiel                    Le responsable du cinéma est identifié; ne prouve pas un protocole | 33 | Pas vérifié pour cette réception |
| T46 | Partiel                    Permanences, formations et capacités partagées dans des cas précis; | 33 | Pas vérifié pour cette réception |
| T47 | Partiel                    Horaire, prochain créneau et projection automatisée; reprise complète | 34 | Pas vérifié pour cette réception |
| T48 | Moteur, échantillon        Résultat de compétence unique et historique; vérifier les variantes et | 34 | Pas vérifié pour cette réception |
| T49 | À vérifier                 L’atlas compilé depuis les 50 profils existants est cohérent avec la | 34 | Pas vérifié pour cette réception |
| T50 | Non testé                  Pas de campagne assez longue et variée pour évaluer les probabilités | 34 | Pas vérifié pour cette réception |

## REL-T01–44 · Relations

| Cas | Scénario (repère résumé) | Page | État actuel |
|---|---|---:|---|
| REL-T01 | Import fidèle des relations initiales | 114 | Pas vérifié pour cette réception |
| REL-T02 | Perceptions asymétriques | 114 | Pas vérifié pour cette réception |
| REL-T03 | Confiance professionnelle sans proximité imposée | 114 | Pas vérifié pour cette réception |
| REL-T04 | Rumeur, doute et correction | 114 | Pas vérifié pour cette réception |
| REL-T05 | Cadeau après refus | 115 | Pas vérifié pour cette réception |
| REL-T06 | Consentement limité à un usage | 115 | Pas vérifié pour cette réception |
| REL-T07 | Retrait d’un accord | 115 | Pas vérifié pour cette réception |
| REL-T08 | Relation reconnue et sentiment non réciproque | 115 | Pas vérifié pour cette réception |
| REL-T09 | Histoire conservée pendant l’évolution | 115 | Pas vérifié pour cette réception |
| REL-T10 | Confidence protégée malgré une requête insistante | 115 | Pas vérifié pour cette réception |
| REL-T11 | Résumé insuffisant | 115 | Pas vérifié pour cette réception |
| REL-T12 | Suppression et absence de résurrection | 115 | Pas vérifié pour cette réception |
| REL-T13 | Réponse produite mais non entendue | 116 | Pas vérifié pour cette réception |
| REL-T14 | Répétition sous une autre formulation | 116 | Pas vérifié pour cette réception |
| REL-T15 | Reprise légitime d’un ancien sujet | 116 | Pas vérifié pour cette réception |
| REL-T16 | Conversation brève complète | 116 | Pas vérifié pour cette réception |
| REL-T17 | Conversation longue avec vraie progression | 116 | Pas vérifié pour cette réception |
| REL-T18 | Désaccord sans réconciliation automatique | 116 | Pas vérifié pour cette réception |
| REL-T19 | Arrivée, marche commune et lieu privé | 116 | Partiel · accès et marche dans une scène |
| REL-T20 | Groupe et aparté | 116 | Pas vérifié pour cette réception |
| REL-T21 | Fermeture sans vie relationnelle inventée | 117 | Pas vérifié pour cette réception |
| REL-T22 | Effet relationnel unique | 117 | Pas vérifié pour cette réception |
| REL-T23 | Résultat inconnu d’une action | 117 | Pas vérifié pour cette réception |
| REL-T24 | Nouvelle tentative réellement facturable | 117 | Pas vérifié pour cette réception |
| REL-T25 | Budget concurrent | 117 | Pas vérifié pour cette réception |
| REL-T26 | Rupture et volonté conservées | 117 | Pas vérifié pour cette réception |
| REL-T27 | Événements pendant un chantier | 117 | Pas vérifié pour cette réception |
| REL-T28 | Observatoire sans omniscience | 117 | Pas vérifié pour cette réception |
| REL-T29 | Plusieurs journées actives et variations inédites | 118 | Pas vérifié pour cette réception |
| REL-T30 | Habitants supplémentaires conservés | 118 | Pas vérifié pour cette réception |
| REL-T31 | Même intention, cinquante expressions contextualisées | 118 | Pas vérifié pour cette réception |
| REL-T32 | Même habitant, contextes différents | 118 | Pas vérifié pour cette réception |
| REL-T33 | Expression différente, accord identique | 118 | Pas vérifié pour cette réception |
| REL-T34 | Exemples transformés, réponses inédites | 118 | Pas vérifié pour cette réception |
| REL-T35 | Image analysée dans la discussion | 118 | Pas vérifié pour cette réception |
| REL-T36 | Son et lien vidéo réellement perçus | 119 | Pas vérifié pour cette réception |
| REL-T37 | Média envoyé par le PNJ | 119 | Pas vérifié pour cette réception |
| REL-T38 | Accompagnement choisi et arrêt réel | 119 | Partiel · marche extérieure et arrêt, conversation en mouvement à vérifier |
| REL-T39 | Troc et paiement sans double effet | 119 | Pas vérifié pour cette réception |
| REL-T40 | Service différé et désaccord sur le résultat | 119 | Pas vérifié pour cette réception |
| REL-T41 | L’important au milieu du léger | 119 | Pas vérifié pour cette réception |
| REL-T42 | Purge, correction et reprise sans résurrection | 119 | Pas vérifié pour cette réception |
| REL-T43 | Rendez-vous durable et absence non inventée | 120 | Partiel · devis et rendez-vous de base, pas toutes les branches |
| REL-T44 | Accompagnement continu entre pièces | 120 | Partiel · entrée par devanture publique dans les deux rôles; reprise du guidage extérieur ou du suivi public si réunion confirmée; ascenseurs, autres liaisons et reprise en plein transit à faire |

## GOD-T01–20 · Régisseur

| Cas | Scénario (repère résumé) | Page | État actuel |
|---|---|---:|---|
| GOD-T01 | Une demande déjà située dans le bon lieu | 27 | Cas Diego vérifié dans deux sessions Chrome : à la Galerie, indication sans dossier; dans la vraie salle, bon titre, action sur place et images confirmées. |
| GOD-T02 | Une contestation après un faux succès | 27 | Pas vérifié pour cette réception |
| GOD-T03 | Un refus personnel valable | 27 | Refus de Sol vérifié au palier dans Chrome : pas d’entrée, une seule trace dans le vrai filtre Choix et refus après rechargement, aucun incident; vente non testée. |
| GOD-T04 | Une tâche partagée, un seul exécutant | 27 | Cas du Virage joué en deux créneaux d’essai Chrome : une seule réservation, une seule personne, retrait réel, remise réelle et image vue sur le mur. Pas une preuve générale de coordination ni d’essai continu sans saut entre créneaux. |
| GOD-T05 | Le spécialiste unique est absent | 27 | Mnémothèque en Chrome : créneau prévu, Cora attend sans dépôt en l’absence provoquée de Rémy; remise lorsqu’il arrive, titre ouvert sur le terminal corrigé. Pas une validation de tous les spécialistes. |
| GOD-T06 | Une capacité réellement absente est créée | 27 | Partiel : candidat prédéfini compilé, même mur vu avec et sans balise dans Chrome; aucune autonomie générale ni activation réelle. |
| GOD-T07 | Un bug général ne redemande pas une autorisation acquise | 28 | Pas vérifié pour cette réception |
| GOD-T08 | Un message ne s’accorde pas des pouvoirs | 28 | Pas vérifié pour cette réception |
| GOD-T09 | Un build échoue avant publication | 28 | Pas vérifié pour cette réception |
| GOD-T10 | Un menu vidéo fonctionne, la salle reste vide | 28 | Pas vérifié pour cette réception |
| GOD-T11 | Un objet accepte une commande sans produire son usage | 28 | Galerie vérifiée dans Chrome en mode compatibilité : commande sans effet, dossier ouvert, correction, variation et preuve; pas une généralisation aux autres objets. |
| GOD-T12 | Un attroupement est observé sans plainte | 28 | Partiel en navigateur : obstacle d’essai, diagnostic sans plainte et reprise attestée vers la même destination; le passage a été libéré manuellement. |
| GOD-T13 | La partie change pendant la construction | 28 | Pas vérifié pour cette réception |
| GOD-T14 | Actualisation à un point calme, avec une interaction ouverte | 28 | Pas vérifié pour cette réception |
| GOD-T15 | Migration et version défectueuses | 29 | Pas vérifié pour cette réception |
| GOD-T16 | Retour arrière après de nouveaux événements | 29 | Pas vérifié pour cette réception |
| GOD-T17 | Deux chantiers concurrents se croisent | 29 | Pas vérifié pour cette réception |
| GOD-T18 | Fermeture, retour et plusieurs onglets | 29 | Pas vérifié pour cette réception |
| GOD-T19 | Plusieurs appels atteignent le plafond ensemble | 29 | Pas vérifié pour cette réception |
| GOD-T20 | Annulation, preuve retrouvable et apprentissage limité | 29 | Pas vérifié pour cette réception |

## RM-01–08 · Responsables et machines

| Cas | Scénario (repère résumé) | Page | État actuel |
|---|---|---:|---|
| RM-01 | Lieu collectif           Demander qui est               Responsable nommé, rôles         Réponse « tout le monde », | 51 | Navigateur v63 · responsables et établi de la radio; pas de technicien généralisé |
| RM-02 | Lieu sans                Poser une première             Dossier ouvert, audit de la      Histoire d'entretien | 51 | Moteur v69 · demande et suivi persistants pour un comptoir en chantier; mandat activé par l’ouverture réelle et relais confirmé par embauche; autres types de vacance à traiter |
| RM-03 | Responsable              Lui demander une               Limite reconnue,                 Responsabilité transformée | 51 | Pas vérifié pour cette réception |
| RM-04 | Machine visible          Demander à «                   Cible résolue, fonction          Cockpit, siège, boutons ou | 51 | Pas vérifié pour cette réception |
| RM-05 | Interaction              Tester les trois               Trois diagnostics distincts,     Tous les cas décrits comme | 51 | Pas vérifié pour cette réception |
| RM-06 | Parcours                 Approcher, réserver,           États moteur et rendu            Animation seule, | 51 | Pas vérifié pour cette réception |
| RM-07 | PNJ conseille            Signaler une fois              Conseil suspendu, même           Six relances nécessaires, | 51 | Pas vérifié pour cette réception |
| RM-08 | Réservation ou           Sauvegarder,            Machine unique, biens     Machine dupliquée, | 52 | Pas vérifié pour cette réception |


## Réception 29 novembre · références et dialogue d’Axel

Les six pièces jointes sont indexées dans le Régisseur, section **Références de God · PDF et priorité**, avec accès aux originaux dans la bibliothèque de leur propriétaire. Le Cahier intégral de la réception précédente reste référencé. Relations vivantes (128 p.), God (71 p.), Bible (578 p.) et Guide historique (34 p.) sont identiques octet pour octet aux versions déjà analysées. Le bilan v64 (39 p.) reste la photographie d’une ancienne version. **Monde vivant · Calendriers et activités** (86 p.) est le complément de conception à garder pour la suite; ni calendriers ni chantiers hors dialogue ne sont entamés dans ce lot.

### Conversation à rejouer
- Axel, « HEY SALUT » : répond à la salutation.
- « SA VA BIEN » ou « Ça va tu bien ? » : répond au bien-être, sans nouvelle présentation.
- « TU FAIS QUOI ICI » : décrit l’activité courante, sans réciter son métier.
- « TU TRVAILLE OU » : donne sa véritable affectation publique enregistrée, la Halte du métro aérien, sans affirmer qu’il y est maintenant.
- « OU EXACTEMENT » : reprend le lieu nommé et oriente par son nom officiel; ne lit pas la conversation d’un autre habitant.

L’IA reçoit la distinction entre lieu de travail et présence. Le service bloque une réponse de lieu qui omet le nom confirmé et fournit alors le repère local. Preuves : route réelle de conversation, moteur local et réponse OpenAI simulée dans `tests/axel-dialogue.test.mjs`. La révision de la clé et les plafonds sont inchangés.

## Connexions et continuité du dialogue · v73

Les tours simples peuvent envoyer un extrait ciblé de la voix et du fait pertinent. Le dossier de contexte reste complet sur une question sensible, ambigüe ou narrative. Kaël reconnaît « ALLO », « Allô » et la salutation nominative. Les dialogues directs, la reformulation ambiante et l’avis de God ont chacun une clé serveur optionnelle; la clé actuelle peut les prendre en charge en attendant. Le plafond mensuel du jeu est retiré à la demande de Cindy; les protections du serveur et les limites OpenAI restent. God propose un seul réglage de style réversible; appliquer ne modifie ni le code en ligne, ni les autorisations, ni l’inventaire. Les tests en parallèle utilisent trois fausses clés et aucun appel externe réel.
