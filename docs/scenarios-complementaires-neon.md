# Néon Horizon : scénarios complémentaires

Le registre [scenarios-complementaires-neon.tsv](scenarios-complementaires-neon.tsv)
ajoute 55 protocoles : cinq signalés avec Cindy (EXT-01 à EXT-05) et 50
nouveaux (EXT-06 à EXT-55). Ils ne changent ni le dénominateur de 118 ni
les statuts du Grand Cahier God. Chaque ligne donne un déclencheur,
une manipulation et un résultat observable. P1 d’abord; P2 ensuite.

Les deux premiers contrôles automatisés complémentaires ciblent EXT-01
(transition réelle de service et logique de pancarte à l’épicerie) et
EXT-03 (deux achats concurrents du dernier stock, puis recharge et
contrôle des soldes). Aucun des deux n’est une réception complète dans
le navigateur. Pour les autres lignes, ne pas confondre des mécanismes
déjà testés séparément avec l’exécution du nouveau scénario combiné.

Exécuter sur une sauvegarde d’essai, sans clé réelle ni publication.
Consigner la version, les étapes réellement effectuées, les résultats et
l’endroit où les observer. Les scénarios qui dépendent d’une capacité non
raccordée restent à tester : y noter le blocage plutôt que simuler un succès.

## Deuxième lot : EXT-56 à EXT-105

[Registre des 50 cas suivants](scenarios-complementaires-neon-lot2.tsv).
Il reste séparé du premier lot de 55 et du Grand Cahier. Les preuves
partielles décrivent exactement ce qui a été rejoué : commandes réelles
du moteur, calculs, dialogues ciblés, rendu logiciel ou serveur compilé
sur une adresse locale. Aucun cas ne porte le statut « Validé en jeu »
sans contrôle de bout en bout dans un navigateur sur une partie d’essai.
Pour un élément pas encore présent, observer et consigner le manque plutôt
que forcer un état fictif.

Les nouveaux cas rencontrés pendant les essais, plutôt que générés
d’avance, sont dans [Découvertes en test](scenarios-complementaires-neon-decouvertes.tsv).
