# Néon Horizon · Décors récupérés du FBX Intro Room

Les deux envois `Lvl_IntroRoom.fbx` et `Lvl_IntroRoom(1).fbx` ont le
même SHA-256 b48e0b4e63c94f8092fee22a3d17a626f6f3b24d2cf4e71f0a25dbaba00767b1.

Blender importe 682 maillages, dont 339 maillages de collision UCX et
343 maillages affichables (exemplaires répétés inclus). Le mannequin
existe avec trois niveaux de détail, mais le squelette et le nœud nommé
BP_Anim ne portent aucune action, et le FBX ne fournit pas de courbe
d'animation. Lecture brute du FBX : une piste vide « Unreal Take » et trois seules poses de liaison (BindPose), une par niveau de détail. Les 16 références d'images ne contiennent pas de pixels
embarqués et ne se résolvent pas en fichiers d'image fournis. Les valeurs
de teinte des matériaux FBX, elles, sont lisibles.

L'import reproductible récupère douze éléments : poutre, bloc chanfreiné,
profil courbe, corniche, rampe, renfort, barre, capot, tube, balise ronde,
disque et lentille (1 876 triangles avant placement). Le moteur reprend
cinq teintes du fichier comme base, puis les accorde au métal, au verre
lumineux et aux néons du jeu; ce ne sont pas les shaders Unreal d'origine.
Les éléments sont instanciés sur des façades et sur des équipements de
rue déjà présents. Ne pas instancier les duplicatas de la scène, ses
collisions, ses volumes de déclenchement, ses affiches sans images, son
ciel ou son mannequin. Aucun nouvel obstacle, équipement interactif,
changement de PNJ ou de sauvegarde.

Pour les mouvements et les textures originaux, il faut les ressources
correspondantes dans le projet Unreal, ou un export des animations 3D avec
le squelette et les images séparées. Le présent FBX ne les remplace pas.
