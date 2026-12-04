# Jardin → Cantine : plan d’essai local

Un fruit retiré du Jardin garde son numéro jusqu’à une portion achetée à la Cantine. Le service normal ne dépend pas de la récolte. Cette version ne représente pas encore le véhicule de livraison en 3D.

- [ ] Test rouge : conserver la durée restante d’un lot après pause, saut d’horloge et rechargement; attendre un commis pour recevoir/préparer; pas de deuxième débit ou portion.
- [ ] Implémenter le temps joué dans city-food-chain.js; accepter les anciennes parties et réserver le produit au menu réel de la Cantine.
- [ ] Brancher l’offre au comptoir existant (exploration.js, game.js); ventes uniquement au bon comptoir, en partie active et avec réception/préparation réelles. L’offre se met à jour sans retirer le menu habituel.
- [ ] Tester la provenance, les absences et refus, le prix, le journal, le sac et la reprise. Vérifier le paquet et livrer seulement en local.
