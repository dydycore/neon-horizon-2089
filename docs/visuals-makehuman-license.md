# Néon Horizon — tête pilote MakeHuman
This offline asset is a modified extraction of basal mesh **hm08** by MakeHuman Community, explicitly released under **CC0 1.0 Universal** (2020) in the upstream OBJ header. No user-contributed textures, clothing, paid content, commercial scans or Mixamo files are included. Colors, baking, transformations and integration script are original for this pilot.

- Source: https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj
- Source SHA-256: `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c`
- Upstream license: https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md
- Official policy: https://static.makehumancommunity.org/about/license.html
- CC0 legal text: https://creativecommons.org/publicdomain/zero/1.0/legalcode
- Upstream header notices: Data Collection AB (2020), Joel Palmius (2020), Jonas Hauquier (2020).
- Source groups used: body above the neck crop, helper-l-eye, helper-r-eye. No full body content deployed or included.
- Tool: Blender 4.3.2, built-in Decimate modifier. Run `blender -b -t 2 -P build_head.py -- base.obj OUTPUT_DIRECTORY`.
- Preview is a standalone Blender render, not a screenshot of the game. The game still owns hair, wardrobe, locomotion, gestures, contacts, held objects and all simulation activity.

## Rendu et suite
L’asset compact final compte 432 triangles, réservé au niveau proche de Rio; les autres distances, gestes, vêtements, objets et comportements restent natifs. Le niveau de détails du moteur reste déterminant. Le rendu logiciel ajoute une interpolation de l’éclairage par sommet pour le visage et la coiffure proche uniquement; WebGL emploie des normales lissées. Les silhouettes de chaussures et le tissu ont aussi été retouchés sans importer la population entière. Ceci est un pilote anatomique, pas la conversion complète de 50 personnages. Avant d’élargir : préparer des morphologies cohérentes avec l’âge et la silhouette des personnages, régler les cheveux et raccords, ajouter un second maillage/style correctement licencié si nécessaire, et mesurer trois niveaux de détail sur le moteur, pas seulement des portraits hors jeu.

## Portraits de la population

La géométrie de la tête hm08 s’applique désormais aux 50 profils au niveau de détail proche, avec largeur de tête, profondeur, longueur et volume de mâchoire variables. Les 12 teints bruns, les cheveux et les vêtements sont indépendants. La réalisation ne modifie ni les identités ni les données de sauvegarde. Les versions à distance utilisent des silhouettes allégées et la même palette de peau. La marche conserve les pas du moteur et ajoute un transfert latéral et une contre-rotation du buste et de la tête, sans ajouter de squelette ni d’API.
