# Étude Poly Haven pour Néon Horizon

Vérification du 10 novembre 2026. Recherche volontairement limitée à une piste solide. Aucun modèle, texture ou aperçu téléchargé. Aucun code moteur modifié.

## Décision

Ne pas intégrer un modèle Poly Haven brut dans cette étape. Le modèle vérifié, **Food Apple 01**, n'est pas directement compatible avec le moteur de Néon Horizon. La conversion vers ses seules couleurs de sommets supprimerait une part importante de l'intérêt visuel des textures, sans supprimer le coût des triangles. Continuer les scènes concrètes et les mécaniques avec les accessoires géométriques déjà présents.

Conserver cette pomme comme candidat à un petit essai ultérieur de conversion, plutôt que présenter une géométrie unie comme un asset photoréaliste intégré.

## Source officielle et droits

- [Food Apple 01](https://polyhaven.com/a/food_apple_01), par Oliver Harries. La page officielle était accessible et proposait un téléchargement gratuit lors de cette vérification. Les fichiers binaires n'ont pas été téléchargés ni validés.
- La page indique environ **7 000 triangles**, **0,1 m de largeur**, des résolutions de textures de **1K à 8K**, et les formats **Blend, glTF, USD, FBX et ZIP**.
- Elle affiche **9,21 MB** pour la sélection de téléchargement présentée. Ce n'est pas une taille vérifiée du plus petit paquet glTF, ni une mesure du fichier effectivement transféré.
- Cartes proposées : diffuse, occlusion, normales, rugosité et combinaison AO/rugosité/métallique.
- [Licence Poly Haven](https://polyhaven.com/license) : les modèles et leurs textures sont sous [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). Modification, redistribution et usage commercial sont permis, sans attribution obligatoire. Conserver néanmoins auteur, URL et licence dans un manifeste si un asset est finalement adopté.
- Les aperçus et rendus de démonstration du site ne doivent pas être confondus avec les assets CC0. La licence du site les distingue des modèles et textures.
- [API officielle](https://polyhaven.com/our-api) : un éventuel importeur doit respecter ses conditions propres, notamment User-Agent distinct et attribution si l'API est utilisée en direct dans le produit. Aucun appel API ni importeur n'a été ajouté.

Les pistes `long_life_food` et `tool_cart` n'ont pas été évaluées. Aucune conclusion de disponibilité, poids ou qualité n'est avancée pour elles.

## Compatibilité constatée dans le projet

`public/models.js` produit des triangles non indexés avec dix flottants par sommet : position, normale, RGB, matériau. Le format actuel applique une couleur de matériau par face. `public/game.js` configure les quatre attributs avec un pas de 40 octets, sans UV ni échantillonnage des textures du modèle dans ses shaders. Il possède des motifs procéduraux, pas un import des matériaux PBR Poly Haven.

Une géométrie glTF n'est donc pas directement consommable. Importer seulement positions et normales perdrait les variations de peau, les détails de surface et les propriétés des matériaux. Cuire la diffuse en RGB aux sommets conserverait les grandes variations de couleur, mais pas les normales, la rugosité ni les fins détails de texture. Le format intermédiaire des modèles devrait aussi accepter les couleurs par sommet, ou une approximation par face.

## Budget estimé, non mesuré

Le format courant coûte **120 octets par triangle** : 3 sommets × 10 Float32 × 4 octets.

- Une pomme de 7 000 triangles représente environ **840 000 octets**, soit **0,80 MiB**, pour le seul tableau final de sommets.
- Huit copies développées dans une scène représentent environ **56 000 triangles et 6,72 MB** de données de sommets, hors autres objets, tableaux intermédiaires, source et rendu logiciel.
- Le coût d'un objet statique n'est pas nécessairement rechargé à chaque image. En revanche, un accessoire ajouté au maillage dynamique doit aussi être transformé et transféré lors des mises à jour.
- Budget proposé pour une petite pomme tenue en main : **300 à 600 triangles**, soit **36 à 72 kB** de sommets. Pour le lointain : **60 à 120 triangles**, soit **7,2 à 14,4 kB**. Ce sont des objectifs à valider visuellement, pas des LOD officiels confirmés.

## Essai futur recommandé

1. Prendre un seul glTF officiel avec diffuse 1K, après vérification des dépendances et tailles dans les métadonnées officielles. Enregistrer les empreintes et la provenance.
2. Simplifier vers 300–600 triangles en conservant silhouette et tige, puis échantillonner la diffuse sur les UV pour produire des couleurs de sommets. Vérifier espace colorimétrique, orientation, dimensions réelles et normales.
3. Comparer en gros plan et à distance avec une pomme procédurale légère dans l'éclairage réel du jeu. Ne conserver l'import que si le gain est visible.
4. Vérifier les performances des scènes à plusieurs habitants et le rendu logiciel avant généralisation.

Pour conserver réellement l'aspect photoréaliste complet, il faudrait un chantier distinct : coordonnées UV, chargement des textures, matériaux adaptés, traitement des normales et budgets mobiles. Ce chantier ne doit pas bloquer les activités des habitants.

## Limites de vérification

Disponibilité de la page, licence et caractéristiques éditoriales vérifiées sur les sources officielles. Nombre exact de triangles, structure interne du glTF, LOD disponibles, taille minimale de téléchargement et gain visuel après conversion non mesurés. Aucun refus, quota, contournement, publication ou action sur un ordinateur utilisateur.
