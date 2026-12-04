# Néon Horizon : audit de calendrier des 50 habitants

**Référence du jeu : `b8f332f`. Audit de source, sans changement du moteur, du site ou de la sauvegarde.**

## À retenir

Les cinquante habitants ont un horaire calculable pour chacun des trente jours examinés. Le jeu **n’a pas de calendrier mensuel** consultable pour ces cinquante personnes. L’heure et le jour affichés proviennent de la minute de jeu sauvegardée. L’onglet **Habitants** présente notamment la prochaine activité, le prochain travail ou retour au domicile et un journal d’observations limité à trois jours et 72 événements par habitant. L’**Agenda** du téléphone affiche les rendez-vous de Cindy, pas l’ensemble des horaires ou des engagements de la population. L’Observatoire ne propose pas encore la grille mensuelle demandée.

Cette différence ne relève pas d’un manque de données initiales : le moteur peut déjà projeter les routines. Il manque une vue datée utilisable, une attribution claire entre prévision et engagement confirmé, et les mécanismes de modification, de réservation et de rappel décrits dans le cahier.

## Ce qui existe dans la projection

- **1 500 journées**, inspectées à la minute de 00 h à 24 h, y compris la partie de J1 antérieure à l’heure de départ. Aucune de ces minutes n’a été jouée par le script. Pour une partie neuve, le code fixe actuellement l’ouverture à **13 h au jour 1**, conformément à la consigne plus récente de Cindy, et non à l’ancienne référence de 18 h 20 du cahier.
- **Un seul modèle de quart par personne** sur ces 30 jours, 420 minutes chaque jour civil examiné pour les 50. Son contenu comprend les postes de communauté existants, parfois une ronde, et une fenêtre de repas principal séparée. Pas de semaine de travail ou de congés périodiques implicitement générés. Les vacances, nouvelles carrières et rendez-vous individuels existent comme décisions de partie distinctes, hors de cette projection d’une ville neuve.
- **4 à 17 profils de journée distincts par habitant**, selon le cycle de quatre jours, les choix récurrents de loisir et de course, les arrangements avec certains proches, les variantes de lieux et le calcul des soupers. Ces variations n’impliquent pas 30 journées composées individuellement.
- Toutes les journées contiennent un créneau de **repas principal**, du **sommeil** et des **pauses sanitaires**. Un souper supplémentaire est prévu dans **1 432/1 500** journées : aucun pour Axel et Orion dans cette fenêtre, et aucun dans huit journées de Noor. Cela ne prouve pas un repas sauté à l’exécution : l’économie, l’accès, les besoins et les détours peuvent changer le résultat. Les deux rythmes tardifs et le créneau de souper relatif au quart méritent un test métier avant modification.
- Les visites amicales codées et restituées des deux côtés représentent **47 280 minutes-personne**, soit 23 640 minutes de projets de rencontre communs, et aucune minute de visite projetée unilatéralement au sein de ce sous-ensemble. Ce ne sont ni des présences ni des conversations observées. Les recherches d’Inès et les dialogues autonomes, par exemple, doivent être vérifiés au moment où le lieu et les interlocuteurs existent réellement.
- **1 484 journées** contiennent au moins une minute de destination nominale que le catalogue public de départ marque fermée (321 160 minutes au total). Ce n’est pas une preuve de passage par une porte fermée : la projection brute ne résout ni les replis lors d’une fermeture, ni l’argent, les stocks, les relations et les décisions d’une partie. Une future vue doit l’indiquer et distinguer la destination nominale d’une alternative réellement retenue.

## Rapprochement avec les PDF

**Bible intégrale des 50 habitants, section B des fiches (200 tableaux).** Les quatre jours de base de chacun des 50 dossiers ont été relus à la minute : 288 000 minutes au total, comparées au plan de base sans les variantes de parc et de souper. **196/200 tableaux concordent** pour les libellés d’activité et les lieux renseignés après normalisation de la typographie. L’unique divergence concerne **Yuna, pp. 559–560**, quatre fois de 06 h 10 à 09 h 10 : le code a remplacé le libellé des carillons de plantes par la vérification des plants et des bacs. **720 minutes** de libellé diffèrent, sans décalage de lieu ni d’heure du plan comparé. En mode de jeu réel, le test du pupitre du Jardin des résonances au cours de ce quart est une variante distincte : ne pas réintroduire la promesse générale d’une plante qui chante pour coller au texte historique.

**Monde vivant, calendriers et activités, §3 pp. 21–27.** Le cahier exige une date civile structurée et un **mois glissant inclusif**, jusqu’au même numéro du mois suivant ou son dernier jour valide. Il ne demande pas de remplacer le cycle de quatre jours par une semaine grégorienne. Le présent échantillon est de 30 jours pour l’audit demandé, pas une validation de la fenêtre prescrite. Aucune conversion de « Jour 1 » en date de 2089 n’est présentée comme implémentée.

| Exigence | État dans le code inspecté |
|---|---|
| CAL-01–02 : ancrage civil et mois glissant | Minute conservée, horloge logique stable; ancrage civil et fenêtre non trouvés. Les dates d’export ne sont pas celles d’Aurora. T-CAL-01 à 04 non reçus. |
| CAL-03 : horaires de tous et connaissances séparées | Fiches des 50, journal et prévision courte; pas de calendrier complet par habitant ni de comparaison. La population sauvegardable est limitée à 50 : l’extension du registre de T-CAL-05 n’est pas satisfaite. |
| CAL-04–05 : états, engagements et arbitrage | Preuves partielles dans les journaux et mécanismes de rendez-vous. Pas de contrat d’événement unifié (prévu, confirmé, en cours, fait, annulé), temps de trajet, poste et réservation atomique. T-CAL-06 seulement partiellement couvert par des mécanismes distincts. |
| CAL-06 : récurrences et exceptions | Le cycle des routines existe; pas de séries récurrentes civiles identifiées ni d’exceptions d’occurrence à persister. T-CAL-07 et 08 non reçus. |
| CAL-07 : accords et rappels | Les rendez-vous de Cindy et sorties des PNJ ont stockage et conditions propres. Leur fusion, la preuve d’accord durable en cas de panne de stockage et les rappels par occurrence à acquitter/reporter ne sont pas attestés. T-CAL-09 à 10 ouverts. |
| CAL-08 : exécution et reprise | Les tests locaux d’horloge et d’agenda conservent la minute hors session. Ni calendrier mensuel livré, ni parcours complet d’avance volontaire à travers un engagement, ni réception clavier/lecteur d’écran du mois. T-CAL-11 partiel et T-CAL-12 ouvert. |

## Reproduire et consulter

```sh
node scripts/audit-month-planning.mjs
node scripts/audit-month-planning.mjs --format csv > 50-habitants-30-jours.csv
node scripts/audit-month-planning.mjs --actor ines --start-day 42 --days 30 --format json
pdftotext -layout "Bible_50_habitants.pdf" /tmp/bible-aurora.txt
node scripts/audit-month-planning.mjs --bible-text /tmp/bible-aurora.txt
node --test tests/audit-month-planning.test.mjs
```

Le CSV est ordonné par habitant et jour; il contient tous les segments avec début, fin exclusive, type, lieu, code de routine et drapeau de fermeture nominale. Les heures de fin à 24 h signalent une découpe à minuit, pas un deuxième événement. Le JSON inclut le détail quotidien et, en option, les écarts de la Bible avec leurs pages. Aucun fichier de partie n’est requis ni lu. Les loisirs et discussions dépendant de l’état dynamique ne sont pas inventés pour remplir le journal.

**Suite recommandée :** ajouter d’abord la date civile et la fenêtre glissante en conservant exactement la minute et le démarrage à 13 h; raccorder une vue de lecture à cette projection, aux ouvertures et aux engagements existants; ajouter ensuite les exceptions et rappels avec identifiants stables et preuves d’arrivée. Les gestes et l’exécution de chaque activité demandent des tests de vie réelle séparés, notamment pour les horaires nocturnes et les replis.

## Résultats par habitant (jours 1 à 30)

| Habitant | Début du quart de base | Jours distincts | Travail (min/j) | Repos (min/j) | Soupers | Jours à lieu nominal fermé | Minutes de contact concordantes |
|---|---:|---:|---:|---:|---:|---:|---:|
| Ada | 09:20 | 13 | 420–420 | 510–510 | 30 | 30 | 2700 |
| Alba | 12:10 | 14 | 420–420 | 510–510 | 30 | 30 | 1380 |
| Amir | 08:20 | 13 | 420–420 | 510–510 | 30 | 30 | 1260 |
| Anouk | 09:20 | 12 | 420–420 | 510–510 | 30 | 30 | 1260 |
| Axel | 22:20 | 4 | 420–420 | 495–495 | 0 | 30 | 1050 |
| Aïsha | 10:20 | 13 | 420–420 | 510–510 | 30 | 30 | 1260 |
| Cora | 09:20 | 16 | 420–420 | 510–510 | 30 | 30 | 1440 |
| Diego | 13:00 | 9 | 420–420 | 510–510 | 30 | 30 | 0 |
| Emma | 07:20 | 13 | 420–420 | 510–510 | 30 | 30 | 1440 |
| Enzo | 15:00 | 8 | 420–420 | 510–510 | 30 | 30 | 1320 |
| Finn | 06:20 | 13 | 420–420 | 510–510 | 30 | 30 | 1260 |
| Freya | 08:00 | 13 | 420–420 | 510–510 | 30 | 30 | 1440 |
| Hana | 05:10 | 13 | 420–420 | 510–510 | 30 | 30 | 0 |
| Hugo | 16:30 | 11 | 420–420 | 465–465 | 30 | 30 | 0 |
| Ilan | 03:00 | 16 | 420–420 | 510–510 | 30 | 30 | 0 |
| Inès | 09:00 | 16 | 420–420 | 510–510 | 30 | 30 | 0 |
| Iris | 06:10 | 13 | 420–420 | 510–510 | 30 | 30 | 1260 |
| Jade | 08:00 | 16 | 420–420 | 510–510 | 30 | 30 | 1440 |
| Kaël | 08:10 | 9 | 420–420 | 510–510 | 30 | 26 | 1260 |
| Kian | 08:20 | 10 | 420–420 | 510–510 | 30 | 25 | 0 |
| Lila | 18:00 | 8 | 420–420 | 510–510 | 30 | 30 | 0 |
| Lou | 21:00 | 8 | 420–420 | 510–510 | 30 | 30 | 0 |
| Lucas | 10:20 | 12 | 420–420 | 510–510 | 30 | 30 | 1260 |
| Lyra | 20:00 | 8 | 420–420 | 510–510 | 30 | 30 | 1440 |
| Léon | 09:10 | 13 | 420–420 | 510–510 | 30 | 30 | 1440 |
| Malik | 06:10 | 13 | 420–420 | 510–510 | 30 | 30 | 0 |
| Maya | 07:20 | 14 | 420–420 | 510–510 | 30 | 23 | 1260 |
| Miko | 07:00 | 17 | 420–420 | 510–510 | 30 | 30 | 1440 |
| Nami | 07:00 | 13 | 420–420 | 510–510 | 30 | 30 | 1440 |
| Nils | 04:00 | 17 | 420–420 | 510–510 | 30 | 30 | 1360 |
| Noor | 16:00 | 7 | 420–420 | 510–510 | 22 | 30 | 880 |
| Nova | 10:00 | 12 | 420–420 | 510–510 | 30 | 30 | 2700 |
| Orion | 19:20 | 4 | 420–420 | 480–480 | 0 | 30 | 1050 |
| Oscar | 04:00 | 17 | 420–420 | 510–510 | 30 | 30 | 1440 |
| Pavel | 11:10 | 14 | 420–420 | 510–510 | 30 | 30 | 2710 |
| Rio | 12:10 | 12 | 420–420 | 510–510 | 30 | 30 | 0 |
| Romy | 16:10 | 8 | 420–420 | 510–510 | 30 | 30 | 0 |
| Rémy | 10:00 | 13 | 420–420 | 510–510 | 30 | 30 | 0 |
| Sacha | 12:00 | 14 | 420–420 | 510–510 | 30 | 30 | 0 |
| Sol | 12:10 | 16 | 420–420 | 510–510 | 30 | 30 | 2200 |
| Sora | 11:10 | 13 | 420–420 | 510–510 | 30 | 30 | 0 |
| Sélène | 18:10 | 8 | 420–420 | 510–510 | 30 | 30 | 1440 |
| Tao | 05:20 | 11 | 420–420 | 510–510 | 30 | 30 | 1440 |
| Tess | 07:00 | 16 | 420–420 | 510–510 | 30 | 30 | 1360 |
| Théo | 10:20 | 16 | 420–420 | 510–510 | 30 | 30 | 1270 |
| Uma | 14:10 | 12 | 420–420 | 510–510 | 30 | 30 | 0 |
| Véga | 16:20 | 8 | 420–420 | 510–510 | 30 | 30 | 0 |
| Yuna | 06:10 | 15 | 420–420 | 510–510 | 30 | 30 | 0 |
| Zara | 11:20 | 16 | 420–420 | 510–510 | 30 | 30 | 0 |
| Élio | 14:00 | 8 | 420–420 | 510–510 | 30 | 30 | 1380 |
