# Atelier des tenues · réception locale

La référence est le projet MyProject dans Unreal. Les exports sont archivés
par pièce d’origine : ne pas réexporter un doublon qui a un équivalent dans
le catalogue final. Les 89 groupes d’origine ne sont pas 89 habitants
créés ni des tenues validées sur toutes les tailles. Les 893 pièces
vérifiées à l’import ont des UV finis. Les deux images source sont 64×64
et 100×100. Les tissus d’essai sont calculés dans le moteur, pas annoncés
comme des images HD recréées ni comme des matériaux Unreal portés à l’identique.

## Ce qu’on peut essayer dans la copie locale
Firmament → Atelier des tenues : Bergs04, Bergs06, Bill01 ou Bill02. Les hauts,
pantalons, mains, chaussures, cheveux et tête sont issus des pièces séparées
du projet et chargés à la demande. Les couples haut/pantalon autorisés
viennent de huit vérifications de couture au repos; chacun se visualise
sur les deux silhouettes de sa famille. Deux poses en mouvement passent
les vérifications de géométrie, mais ne prouvent pas l’absence de pénétration
dans toutes les animations. L’essayage ne dépense, ne crée et n’équipe rien
dans la ville. Trois matières textiles et cinq teintes, modifiables
séparément, ne touchent ni les yeux, la peau, les cheveux ou les mains.
Aucun chargement des 24 maillages au démarrage de la carte.

## Direction confirmée
Environ quinze gabarits féminins et masculins, avec proportions et hauteur
ajustées séparément. La sélection provisoire de donneurs authentiques
féminins est BillW07, BillW10, Bergs04, BillW08, BillW01, BillW02, BillW06,
BillW04; côté masculin Bill04, Bill11, Bill05, Bill06, Bill03, Bill12,
Bill08. Ce ne sont pas des morphologies terminées. Les os mesurés sont
proches d’un même patron : il faut vraiment construire et vérifier les
variations de poitrine, hanches et épaules, puis refaire les contrôles de
couture et de mouvement sur chaque morphologie. Pas d’amincissement par
simple étirement de tous les axes. Les yeux, lèvres, expressions, coiffures,
barbes, boucles et gabarits sont des décisions séparées; la teinte des yeux
n’est pas automatiquement celle de la tenue. Exiger l’accord avant un
essayage sur un habitant; vêtement choisi selon son métier et ses goûts.

Zara garde le Vestiaire avec une spécialité locale de coiffure, barbe et
maquillage de scène. Compétence de départ, aucune XP ni prestation attribuée
par un dialogue. Atelier à construire : modèle volontaire, deux looks
comparés sous un éclairage cohérent, validation du choix et aperçu d’un
geste réel. Pas encore de séance jouable ni de salon annoncé.

## Ajuster le vêtement à la silhouette
Le sélecteur Silhouette distingue la coupe originale pour chacune des quatre
sources (bassin plus large ou plus étroit à l'intérieur de sa famille), puis
propose les variantes compatibles avec les pièces. La taille, les épaules, la
poitrine, la taille vestimentaire, les hanches et les cuisses ne changent pas au
même taux. Le haut a une marge locale supplémentaire à la ceinture, fondue
avant les manches; les normales sont rectifiées et l'échantillonnage de
matière provient du maillage original. Les dimensions affichées sont mesurées
sur les triangles des vêtements, et non sur un corps nu supposé.

Vingt essayages transformés passent la comparaison avec leur tenue d'origine,
sur 8 positions (repos et 7 phases de marche), pour 160 couples tenue/position.
Le test recompte les triangles traversés à la taille, aux poignets, au col et
aux chevilles. Une hausse dans l'une de ces zones bloque la variante. Ce test
comparatif ne certifie pas des sources libres de toute intersection ni les
autres animations. Les couches de peau sous les habits ne sont pas dans les
24 pièces de ce pilote; une simulation du tissu sur des corps complets reste
à construire. Reproduire les calculs : `node --test tests/wardrobe-fit.test.mjs`.
Pour évaluer d'autres marges : `node scripts/audit-wardrobe-fit.mjs .12 .18 .24`.

## Finis et coiffure du pilote
Blanc ivoire est une teinte, pas une coupe ni une matière. Le satin a son
propre grain doux et son reflet dans les deux chemins de rendu. Il peut
être comparé au coton avec la même coupe, la même couleur et le même éclairage.
La matière ne recolore ni la peau ni les pièces rigides. Le sélecteur
Couleur des cheveux (noir bleuté, blond cendré, cuivre ou argent)
n'agit que sur le maillage de coiffure du personnage affiché. Bill02 reste
à sa couleur d'origine parce que les surfaces superposées parasitent la teinte. Quatre coupes
sources s'aperçoivent en changeant de modèle; pas encore de changement de
coupe indépendant ni d'accès aux 73 coiffures archivées dans l'essayage.

La vérification a été étendue à la pose assise et à un geste penché pour
ramasser un objet. Les 20 ajustements déjà proposés passent ces deux
comparaisons supplémentaires, soit 200 contrôles tenue/pose au total. Le
contrôle reste comparatif, et ne valide pas toutes les poses du jeu.

## Tenues des habitants : références en lecture seule
Firmament sépare maintenant les vrais habitants et l'atelier pilote. La
rubrique Tenues des habitants affiche les 50 noms, charge le modèle choisi
sans précharger les autres et rend la tenue complète ou le détail du tissu
sous quatre angles, avec le style équipé et le gabarit du moteur. Elle
ne crée pas de tenue, ne change rien sur l'habitant et ne donne aucun accès
au contenu de l'atelier d'essai. Les maillages des 50 répondent au test
d'inventaire; les interactions et le rendu local sont vérifiés sur Inès
et Zara. La finition de chaque costume et la réception navigateur restent
distinctes.

## Passe régionale intégrée aux 50 vrais habitants
Les silhouettes sont affectées à 15 coupes de corps en plus de leur taille
originale. Dans leur tenue existante, seuls le haut du torse, le ventre,
les hanches et les cuisses changent légèrement. Le moteur de rendu courant
utilise les nouvelles coordonnées, avec le même squelette et les mêmes
UV. La déformation de silhouette ne touche ni au visage, ni aux poignets
extérieurs, ni aux chaussures. L'atelier d'essai est indépendant.

Passe de finition nommée : mâchoire et arcade de Zara et Alba; reflets
de Zara, Iris, Alba, Sol, Diego, Enzo, Finn et Théo; couleurs des barbes
ajustées pour Sol, Diego, Enzo, Finn et Théo. Aucun sourcil n'est
automatiquement teint comme les cheveux, et aucune nouvelle barbe n'est
attribuée. Les visages Blender natifs restent en place. Planche du moteur
de jeu : `node scripts/render-resident-polish-board.mjs chemin.png`.

Contrôles sur les 50 : même ossature, mêmes indices, zones protégées
inchangées pour la silhouette, positions finies et même modèle à toutes
les distances, poses de repos, marche, assise et geste penché. Ce n'est
pas une garantie visuelle individuelle des 50 visages ni de toutes les
intersections de tissu. Rien n'a été déployé.
