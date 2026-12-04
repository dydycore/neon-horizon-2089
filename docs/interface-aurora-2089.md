# Direction et recette des interfaces · Aurora 2089

Toutes les interfaces utilisables dans le jeu sont dans le périmètre
(Sentinel_68c6d4b535848191ad876c305eb68731). Les pages extérieures (galerie de
designs et visite autonome) ne comptent pas comme écrans du jeu; les traiter
séparément. Travail sur copie locale, sans publication ni changement de
sauvegarde ou de commandes. Garder Finance personnelle séparée de Firmament.

## Langage commun, formes propres à chaque usage

Fond carbone, reflets d’acier, verre sombre et accents lumineux ponctuels.
Turquoise pour navigation et information; ambre pour attente et attention;
rouge réservé aux avertissements critiques. Ne jamais communiquer l’état
seulement par couleur. Reprendre une famille de traits et de découpes, pas
un panneau identique à chaque écran. Mouvement court et fonctionnel; désactivé
si mouvement réduit. Pas de surcouche permanente au centre de la vue 3D.

| Lot | Écrans à couvrir | Forme et parcours à éprouver |
|---|---|---|
| 1 · Téléphone | Accueil, Firmament, God, Angels, Observatoire, Réseau Aurora, Économie de la ville, Finance, Contacts, Textos, Agenda, Album, Appels, Vols, Commandes, tenues et atelier, appel entrant/actif, rendez-vous, devis, création | Téléphone d’Aurora, console de pilotage et archives visuellement distinctes. Ouvrir, agir, revenir au bon écran. |
| 2 · Jouer | Accueil et reprise, HUD et interactions, inventaire, alertes, statuts, carte, ascenseur et entrée/sortie | Lunette discrète, carte d’orientation et sac à gauche. Voir la rue en jouant; trouver puis fermer l’itinéraire et retrouver les commandes. |
| 3 · Dialogues et enquête | Conversation, fiche occupée, bulles, idées, échange d’objets, journal, missions, repères, objets d’histoire, fiches habitants, dossiers et création d’habitants | Identifier qui parle; distinguer parole, choix, objet et preuve. Consolider les textes longs derrière une action volontaire. |
| 4 · Dans les lieux | Achat, Emploi, Logement, responsabilité d’un lieu, croissance de la ville, cinéma et lecteur, terminaux, tablette, fabrication et mécanique locale | Chaque lieu garde sa marque et son contexte. Lire le prix/l’état puis confirmer une action seulement au bon endroit. |
| 5 · Système et cas limites | Aide, connexion et paramètres, retour, pause et reprise, redémarrage, notices d’erreur, vide et chargement | Alertes lisibles sans effet décoratif envahissant; focus et état clair. Aucune activation involontaire. |

Critère de fin par écran : nouveau rôle visuel reconnaissable, navigation
souris et clavier avec retour, lecture à 360 px de large et en paysage,
aucun contrôle perdu. Pas de défilement pour les raccourcis au format
ordinaire; contenu long en pages ou volets ciblés plutôt qu’une liste
interminable. Vérifier le contraste et la version à mouvement réduit.
Tester dans la partie locale et signaler les écrans non testés plutôt
que marquer un lot complet parce que son CSS existe.

**État initial :** accueil Firmament seulement refondu. Les huit sorties et
les retours God/Angels/Économie sont couverts par le test de navigation;
le contrôle visuel dans le navigateur reste à faire. Aucun autre écran
de la liste n’est considéré comme terminé.


Premier essai Chrome à 1363 × 936 : les huit raccourcis sont visibles sans
défilement. Le clavier ouvre God, Angels, Économie et Réseau Aurora et
retourne correctement à Firmament. L’essai a aussi repéré le bandeau mis
en trois colonnes par le style général des en-têtes et une flèche non
dessinée. Style local corrigé (bandeau vertical, flèche tracée en CSS).
Contrôle visuel de cette retouche et format étroit encore à faire.

### Contrôle sur fenêtre étroite

Chrome, partie d’essai rendue dans un cadre de 360 × 640 px : le bandeau
corrigé et les flèches sont visibles. Les huit raccourcis tiennent dans
l’écran de Firmament sans défilement (zone interne 308 × 461 px).
Allers-retours God et Angels au clavier. Pas de test sur téléphone physique.

### Affichage d’exploration · premier lot

Cadres de terrain, teinte de l’horloge et accents du rail d’inventaire
refaits sans toucher aux commandes. À 360 × 640, dans la rue après sortie du
Café, la colonne d’état s’étendait sur le menu d’enquête (bord gauche 119).
Après empilement du libellé, de l’horloge et des besoins à droite : bord
gauche 206, pas de chevauchement avec enquête/crédits/inventaire, centre
dégagé. L’inventaire et la carte s’ouvrent au clavier depuis cette vue.
Le menu d’enquête complet reste défilable pour les actions secondaires;
ce point et le design intérieur de la carte et de l’inventaire restent ouverts.

### Plan Aurora · première recette

Nouveau plan quadrillé avec bâtiments et axe de circulation, repères
distingués par forme et couleur, légende en texte, destination et habitants
séparés. Entrées, horaires et trajets gardent les mêmes données. À 360 × 640
dans la copie d’essai, recherche de la Boulangerie du matin : la carte se
ferme et Cindy arrive à la vraie porte; le jeu l’indique fermée, sans forcer
l’entrée. « Habitants et échos » → Oscar retrouve la vraie fiche avec accès
à sa fiche de simulation. Sur petit écran, la légende était trop loin dans
la liste; elle est replacée sous le plan. Rejouer cette retouche et vérifier
la vue large; aucun changement de comportement de téléportation.
Le contrôle Chrome sur ordinateur après la retouche confirme la légende
visible immédiatement sous le plan (558 × 369 px). Le parcours à 360 px a
été vérifié avant ce seul déplacement de légende; pas de test sur mobile physique.

### Inventaire · module de terrain

Mallette ambre, cases numérotées, porte-monnaie distinct et trois jauges
reliées aux vrais compteurs de cases, litres et kilogrammes. Les options
du bagage sont dans un volet, sous le contenu, et le raccourci est toujours
à gauche. Chrome 360 × 640 : valise ramassée depuis la rue; les 12 cases
sont visibles sans défiler à l’ouverture, 3 occupées et 9 libres. Boire
l’eau dans le premier essai rétablit la soif et libère une case. Nouveau
parcours après réorganisation : reprendre le fruit puis le remettre
affiche 3 → 2 → 3 cases occupées sans duplication. Le volet ouvre toujours
les commandes de lettre et de dépose. Test de persistance de la valise
au moteur; format ordinateur pas encore rejoué pour ce lot.

### Dialogue de proximité

Panneau distinct du téléphone : forme de canal, lieu et activité visibles,
signal du mode local conservé. Nom et couleur différencient les messages
de Cindy et du personnage. Les commandes secondaires restent dans
les volets Plus et Idées, et la zone de saisie reste fixe sous le fil.
Le raccourci de fiche/mémoire ouvre maintenant explicitement le volet
Habitants du plan avant de défiler (au lieu de le laisser fermé).

Chrome à 360 × 640 px, partie test avec Oscar présent au comptoir : le jeu
affiche sa réponse locale à une question sur son travail. Fil mesuré à
279 px et saisie visible, sans débordement horizontal. Plus → Mémoire locale
ouvre la bonne fiche et ses contrôles. La fixture rapproche la caméra,
mais ne fournit ni interlocuteur, ni réponse, ni souvenir. Les dialogues
multilingues, forme paysage et panneau d’échange d’objets ne sont pas
recettés par ce lot.

### Enquête et échanges de proximité

Carnet et missions reprennent une forme de dossier de terrain qui
distingue l’indice, sa source et son niveau de certitude. Repères et
témoignages reprennent ce cadre sans changer leurs données ni ajouter
de progrès. L’échange utilise une passerelle distincte, avec les trois
modes Donner, Recevoir, Crédits clairement marqués.

Chrome 360 × 640 : « Examiner » le plan réellement à portée a coché
l’objectif de la mission. Le carnet sans indice affiche seulement une
suggestion, pas un fait enregistré. Au comptoir avec Oscar, les trois
onglets s’ouvrent, puis Retour au chat replace le curseur dans la saisie.
Le solde d’essai est resté à zéro; aucun don ou débit n’a été autorisé
par la recette. Dans les vues vides, le faux numéro du carnet et un
encart de crédits sans texte sont retirés (retouche après capture).

### Comptoir 01 · Café des Aurores

Le verre fumé et le rail cuivre distinguent le comptoir des écrans
municipaux; les prix et le solde s’affichent sur des segments menthe.
La vitrine et les provisions reprennent uniquement les articles que
le moteur vend. L’état de service reste dynamique et dépend des
personnes réellement présentes. Le prix, la portée, le solde et la
limite du sac sont toujours contrôlés avant l’achat. L’interface indique
le résultat et donne accès au sac; elle ne simule pas un geste d’Oscar.

Essai Chrome à 360 × 640 px : position préparée devant la vraie caisse,
ouverture par « F · Payer au comptoir », Oscar présent, un croissant
acheté (30 → 27 crédits fictifs), ticket et une portion dans le sac.
Aucun débordement horizontal; la zone de contenu défile. Casse du titre
et affichage des quantités nulles retouchés après la capture. Le service
physique du café et le menu 3D ne font pas partie de cette vérification.

Le menu reste lisible dans la pièce quand le comptoir n’a pas de
personnel disponible; les achats sont alors désactivés. Le montage de
test fait arriver Oscar dans la scène : la même commande s’active sans
fermer l’écran. Le parcours d’achat actuel reste une remise directe
dans le sac. La gestuelle existante de préparation et de remise est
reliée au ferment du Virage, pas encore à une boisson des Aurores.

Vérification supplémentaire en navigateur, 360 × 640 : l’horloge
d’essai avancée après la fermeture, la vraie interaction F ouvre
la vitrine et affiche les horaires. Les sept commandes sont
désactivées; les 30 crédits fictifs sont intacts et la sortie reste
libre. Dans la simulation automatisée, le même bouton se réactive
au retour du personnel, sans rouvrir le menu.
