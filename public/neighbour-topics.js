// Short grounded beats, not a pool of greetings. Every variation in one row
// shares a concrete object or problem and answers it before changing subject.
const topics={
 bar:[
  ['J’avais pas prévu de rester, mais ça fait du bien d’être ici sans avoir à régler quelque chose.','Reste un peu si t’en as envie. Moi, j’ai pas besoin qu’on remplisse le silence.','On a donc le droit de venir sans ordre du jour. J’approuve.','Je comprends. Prends le temps qu’il te faut, ça ne me dérange pas.','Je vais rester. Juste le temps d’une chanson… peut-être deux.'],
  ['Quelle musique tu mets quand tu veux oublier une très mauvaise journée ?','Quelque chose que je connais par cœur. Comme ça, au moins, je sais comment ça se termine.','Quelque chose d’assez honteux pour que ça me fasse rire tout de suite.','Une chanson qu’on m’a déjà mise quand j’en avais besoin. J’aime qu’elle me ramène là.','C’est drôle. J’allais te donner un titre, mais c’est la personne qui me revient.'],
  ['Je t’ai vu regarder la porte. Tu préfères qu’on se trouve un coin moins bruyant ?','Oui. On peut rester ici, mais à l’écart du comptoir.','Ça paraît tant que ça ? Oui, je veux réussir à t’entendre.','Merci de demander. Le bruit m’épuise, pas ta compagnie.','Je te suis. Je préfère une vraie conversation à quatre bouts de phrase.'],
  ['Tu aimerais faire quoi, si tu pouvais prendre l’après-midi juste pour toi ?','Apprendre quelque chose sans avoir à devenir excellent. J’ai oublié comment on fait ça.','Sortir sans plan et me perdre dans un coin où je connais personne.','Voir une personne à qui j’ai longtemps remis d’écrire. Rien de spectaculaire.','On dirait qu’on a tous un truc qu’on repousse pour rien.'],
 ],

 cafe:[
  ['L’ardoise du café indique encore deux tasses pour nous.','Laisse la deuxième. J’arrive avant qu’elle refroidisse.','Deux? Ils ont enfin compris comment je fonctionne.','Garde la deuxième, je prends la chaise du bout.','D’accord, je la laisse au bord du comptoir.'],
  ['Le bouton de l’infusion douce est éteint.','Prends l’autre, côté tasse. Le voyant a juste lâché.','Il voulait un matin de congé. Essaie le bouton du dessous.','Le bouton du dessous marche. Je viens de l’utiliser.','Ah, oui. Celui-là réagit.'],
  ['Ils ont tourné le banc vers la vitre. On entend moins le comptoir.','Et le passage est plus large. Laisse-le comme ça.','Bon, la vitre va enfin voir du monde.','Oui. À cette place-là, je reste un peu.','Je me mets de ce côté, alors.'],
 ],
 cantine:[
  ['Le bouillon est encore chaud. On partage le pain?','Oui. Coupe-le ici, il y a une planche.','Ça dépend de ce que tu appelles moitié.','Oui, prends le bout croustillant si tu le veux.','J’en laisse un peu sur la planche.'],
  ['Le plateau penche quand tu le poses à gauche.','C’est la table. Décale-le vers le milieu.','Le bol essaie de prendre la sortie. Mets-le au centre.','Attends, pose-le au milieu avec le mien.','Ça tient là, merci.'],
  ['Tu prends la dernière louche ou je garde le bol?','Garde-le. Je vais chercher une cuillère au comptoir.','Une louche pour moi, le fond pour les braves.','Garde le fond si tu veux, j’en ai eu assez.','OK, je laisse le bol ici.'],
 ],
 marche:[
  ['Les cagettes de retour ont changé de côté.','Oui, les vides vont derrière la borne, pas sous l’étal.','Elles ont déménagé de trois pas. Derrière la borne.','Dépose-la derrière la borne avec les autres.','Je vais la mettre avec les vides.'],
  ['Ces deux sachets ont la même couleur. Lequel va à l’ombre?','Celui avec le trait bleu. La couleur du sachet ne suffit pas.','Le bleu, à moins que tu veuilles du céleri en plein soleil.','Celui qui a le trait bleu. Donne, je te le montre.','Je note le trait plutôt que la couleur, cette fois.'],
  ['La balance saute d’un chiffre quand on touche au panier.','Relâche l’anse une seconde, puis lis le poids.','Le panier pèse aussi tes bonnes intentions, apparemment. Lâche l’anse.','Laisse-le posé tout seul. Le chiffre va se fixer.','Voilà, il ne bouge plus.'],
 ],
 jardin:[
  ['Le bord du bac est sec, mais le fond colle encore.','Attends avant d’arroser. Vérifie sous la deuxième feuille.','Alors on évite la baignade des racines, cette fois.','Laisse-lui une heure. Le dessous est encore humide.','Je garde l’arrosoir de côté.'],
  ['Les petits insectes reviennent sur ce coin de la serre.','Ils prennent la bordure au soleil. Évite de déplacer le bac.','Au moins, eux n’ont pas besoin de réserver. Laisse le bac là.','Je les ai vus. On peut arroser par l’autre côté.','Je passe par le côté, alors.'],
  ['Tu entends la corde contre la membrane?','Oui. Remonte l’attache d’un cran, pas plus.','Si je la laisse, elle va demander à jouer au studio. Remonte l’attache.','Une marche plus haut, ça devrait arrêter le frottement.','Je la remonte d’un cran.'],
 ],
 gare:[
  ['Le voyant reste allumé après le retrait d’une caisse.','Vérifie le numéro de lot au registre : le voyant peut avoir du retard.','Le voyant est toujours le dernier au courant. Regarde le numéro de lot.','Je me fie au numéro du lot. Ce voyant prend son temps.','Je regarde le numéro, merci.'],
  ['Tu passes la housse par la rampe ou par l’escalier?','Rampe. La housse est trop large pour le virage en haut.','Par l’escalier, si tu veux la plier en accordéon. Donc la rampe.','Rampe. Je te tiens un coin si tu veux.','On prend la rampe.'],
  ['J’ai entendu la roue du chariot cogner deux fois.','On regarde l’attache et la roue avant de le charger.','J’aimerais mieux vérifier que de l’entendre tousser dans une pente.','Je vais le pousser à vide pour isoler le bruit.','D’accord, je tiens la caisse.'],
 ],
 atelier:[
  ['La vis reprend de travers quand je serre d’un seul côté.','Dévisse-la d’un tour. Ensuite, serre les deux en alternant.','Elle essaie de s’évader. Desserre et reprends des deux côtés.','Desserre-la un peu. Je tiens la plaque pendant que tu reprends.','Je reprends doucement, alors.'],
  ['Il reste une pièce sans étiquette sur la table.','Mesure le diamètre avant de la mettre dans le bac cuivre.','Pas dans le bac mystère. Mesure-la d’abord.','Laisse-la dehors. On vérifie le diamètre après.','Je la sépare des pièces prêtes.'],
  ['La lampe s’allume seulement quand je soulève le fil.','C’est le contact. Cherche du jeu sous la borne.','Ta lampe n’a pas besoin d’un massage. Regarde sous la borne.','Regarde la borne sous le fil. C’est probablement là que ça lâche.','J’arrête de tirer dessus; je vérifie la borne.'],
 ],
 archives:[
  ['Deux cartouches portent le même titre, mais pas le même témoin.','Garde les deux fiches. Inscris la source, pas une fusion.','Des jumelles qui ne se parlent pas. Mets leur source sur chaque fiche.','Je garderais la version de chaque personne séparément.','Je note les deux signatures, alors.'],
  ['La deuxième voix disparaît sous la première.','Écoute une strate à la fois. La copie reste inchangée.','Laissons-leur chacun un tour de parole. Coupe une strate.','Passe sur la deuxième seule. On l’entendra enfin.','Là, j’entends la fin de la phrase.'],
  ['Cette correction n’est pas datée. On remplace l’ancienne?','Non. Garde les deux tant que la correction n’est pas datée.','Non. Sinon, demain on corrige la correction. Laisse les deux.','Garde l’ancienne à côté, juste au cas.','Je mets la correction à côté.'],
 ],
 place:[
  ['Le banc laisse un petit passage, mais pas assez pour un chariot.','Teste par le bord gauche avant de bouger le banc.','Le chariot ne sait pas marcher de côté. Essaie par la gauche.','Il y a plus de place à gauche. On peut vérifier ensemble.','Je fais le tour par la gauche.'],
  ['L’annonce est lisible depuis la borne, pas depuis la rampe.','Tourne le panneau vers la rampe. On le lira dans les deux sens.','Les gens de la rampe ont des yeux aussi. Tourne-le un peu.','Si tu le tournes vers la rampe, je pense qu’on garde les deux vues.','Attends, je recule pour vérifier les deux angles.'],
  ['Les gens s’arrêtent devant le panneau et bloquent la porte.','Il faut le lire un pas plus loin. Le coin de la place est libre.','C’est une porte, pas une salle d’attente. Mets le panneau à côté.','Le coin de la place est libre. On pourrait lire sans gêner.','Oui, on le verrait encore du chemin.'],
 ],
 arts:[
  ['Le reflet prend toute la place sur le bord de l’image.','Décale la lumière d’un cran. Ne monte pas l’intensité.','Si le mur vole la vedette, change l’angle, pas la puissance.','Un petit changement d’angle suffira, je pense.','Oui, le bord recommence à apparaître.'],
  ['Le dernier motif ressemble trop au premier.','Garde le premier. Change juste la pause avant le dernier.','Même motif, pas le même timing : fais-le attendre un peu.','Attends un battement de plus sur le dernier.','D’accord, je reprends juste la fin.'],
 ],
 maison:[
  ['Je garde cette housse ou je la porte au vestiaire?','Si le zip ferme, le vestiaire peut reprendre le reste.','Teste le zip. Ça nous évite un sac qui se vide en chemin.','Essaie le zip une fois. Après, le vestiaire devrait la prendre.','Il ferme encore. Je la mets de côté.'],
  ['Le bout de mon câble tient avec une boucle, pas avec le clip.','Garde la boucle, mais montre le clip à l’atelier.','Si la boucle devient une invention officielle, tu nous la montres. Passe à l’atelier.','L’atelier peut regarder le clip. Laisse la boucle en attendant.','Je garde la boucle jusqu’à l’atelier.'],
 ],
 avenue:[
  ['Le courant entre les tours pousse la porte du côté droit.','Passe à gauche, près de la façade. Ça coupe le vent.','Passe à gauche ou le vent garde ton manteau.','À gauche, derrière la façade, on sent presque rien.','Merci, je longe la façade.'],
  ['J’ai pris la passerelle haute. Il y a moins de place au virage.','Reste au sol si tu portes quelque chose de large.','La passerelle n’a pas grandi depuis hier. Passe par en bas.','En bas, il y a la rampe et un virage plus large.','Je prends la rampe en bas.'],
  ['L’enseigne s’efface quand tu passes près du mur.','Éloigne-toi d’un pas. Elle réduit l’éclat quand on est proche.','Elle ne te boude pas. Recule d’un pas, tu vas voir.','Essaie un pas en arrière. Le texte revient doucement.','Ah oui, je la lis d’ici.'],
  ['Je vais attendre le temps d’une rame. Ici on dit « une rame de pause », mais je te jure que je reste pas longtemps.','Ça me va. On attend sous le toit jusqu’à ce que les portes se referment.','Chez toi, les rames de pause ont toujours deux arrêts. Viens, on attend sous le toit.','D’accord. Le toit coupe le vent en attendant.','Je me tasse près du poteau.'],
  ['La borne est passée en veille douce. J’aperçois le plan sans que l’écran me flashe dans les yeux.','C’est le réglage de soir. Approche la main si tu veux éclairer le plan un instant.','C’est sa façon de murmurer. Approche la main, tu vas voir le plan.','Tu peux le lire comme ça, ou approcher la main pour qu’il s’éclaire.','Je vais la laisser en veille. Je vois assez.'],
  ['Le tram aérien couvre l’annonce au coin.','Lis la borne fixe. Elle garde l’annonce jusqu’au prochain départ.','Le tram a toujours le dernier mot. La borne garde le texte.','La borne garde le texte. Tu peux le lire en passant.','J’irai voir en traversant la place.'],
 ],
};
const livedMoments={
 meal:[
  ['J’ai envie de rester à table cinq minutes de plus. Quand je mange debout, j’ai l’impression d’être encore à mon quart.','Prends-les. Je préfère finir tranquillement aussi.','On n’est pas un comptoir automatique. Cinq minutes, ça se prend.','Oui. J’ai besoin de décrocher moi aussi.','Ça fait du bien de pas surveiller l’heure pendant deux bouchées.'],
  ['Tu fais quoi quand t’as un creux juste après que les comptoirs ferment ?','Je regarde ce qu’il reste chez moi avant de repartir. Sinon, le refuge peut dépanner.','J’essaie d’abord de pas négocier avec une porte barrée. Après, je regarde ce qu’il reste chez moi.','S’il me reste rien à cuisiner, je vais voir au refuge.','Ça me donne au moins une autre option. Merci.'],
 ],
 street:[
  ['Je vois deux horaires sur la borne. Tu te fies à celui qui défile ou à celui qui reste fixe ?','Le fixe. Celui qui défile, c’est l’heure du prochain passage si rien ne change.','Le fixe. Le texte qui court essaie toujours de nous faire courir avec lui.','Je prends le fixe aussi. Ça m’évite de changer de trajet pour rien.','Je vais arrêter de suivre la ligne qui bouge, alors.'],
  ['Avec ce bruit-là, j’entends rien à l’annonce. Tu regardes où pour savoir si la traversée est libre ?','Le témoin au sol, au coin. Le panneau en hauteur indique surtout les directions.','En bas. Le grand panneau est joli mais il te dira pas quand passer.','Le petit témoin au sol. Attends une seconde avant d’avancer.','Ah oui, je le vois. Je vais attendre ici.'],
  ['Tu trouves ça facile, toi, de demander ton chemin ici ? Tout a l’air évident quand on connaît déjà les détours.','Non. J’ai fini par retenir les lieux plutôt que les flèches. Je demande le prochain repère, pas tout le trajet.','Les habitués donnent des directions comme si on avait grandi sur le même banc. Demande juste un repère.','Je demande une étape à la fois. C’est moins gênant si je dois redemander.','C’est vrai, j’ai pas besoin de tout retenir d’un coup.'],
 ],
 atelier:[
  ['Je tourne autour de cette réparation depuis un bout. Comment tu sais quand ça vaut la peine d’arrêter ?','Quand j’ai identifié ce que je ne sais pas vérifier. Après ça, je demande un deuxième avis au lieu de serrer encore.','Quand mon deuxième essai ressemble trop au premier. Je fais regarder la pièce par quelqu’un d’autre.','Quand je change trois choses à la fois sans savoir laquelle a aidé. Je prends une pause, puis je demande un avis.','Ça me ferait gagner du temps de dire ce que j’ai déjà essayé, au lieu de repartir à zéro.'],
  ['On devrait noter aussi les pièces qui ont lâché ? Pas juste celles qui sont prêtes à retourner au comptoir.','Oui. Écris ce qui a cassé, et à quel moment. Ça évite de répéter la même réparation demain.','Oui. Les pièces cassées nous donnent souvent le meilleur compte rendu.','J’aimerais ça. Il faut laisser assez de détails pour la personne qui prend la suite.','Bon. Je vais garder une note séparée pour les pièces à revoir.'],
 ],
 marche:[
  ['T’achètes le nécessaire d’abord ou tu commences par ce qui te fait envie ? Je dépasse toujours ce que j’avais prévu.','Le nécessaire. Après, je garde quelques crédits pour changer d’idée devant les étals.','Je me donne le droit à une seule mauvaise décision gourmande par tournée. Le reste, je le compte avant.','Je choisis un repas à préparer. Ça me laisse moins de choses à décider au comptoir.','Oui, faire un repas au lieu d’une liste vague, c’est moins facile de s’éparpiller.'],
 ],
 jardin:[
  ['On me dit souvent de noter plus de chiffres. Mais comment tu notes qu’un coin de la serre sent différent aujourd’hui ?','Écris l’endroit et l’heure. Ça devient une observation que quelqu’un d’autre peut vérifier.','Écris le coin et l’heure. Après, on pourra se chicaner sur ce que ça sent pour vrai.','Commence par l’endroit. Ce que tu remarques compte même si tu ne peux pas encore l’expliquer.','J’aime mieux ça que d’inventer une explication trop vite.'],
 ],
 archives:[
  ['Il y a une phrase qui me fait changer d’avis, mais c’est juste une personne qui s’en souvient. Je fais quoi de ça ?','Garde-la comme témoignage. Ne la mets pas dans la colonne des faits vérifiés.','Tu l’écoutes sans lui donner les clés de toute l’histoire. Mets-la à part.','Tu peux garder cette voix et dire clairement qu’elle n’est pas confirmée.','D’accord. Je peux la prendre au sérieux sans décider que tout est réglé.'],
 ]
};
// Street talk has its own lived subjects instead of using the next turn
// in someone's route as an excuse to ask everyone for directions.
const streetLetters=[
 ['Je viens d’entendre quelqu’un rire tout seul. Ça m’a fait du bien sans même savoir pourquoi.','Ça s’attrape, des fois. Comme bâiller, mais en mieux.','T’as attrapé un rire sans même payer l’entrée.','C’est comme emprunter un peu de la bonne humeur de quelqu’un.','Ça m’a sorti de ma tête, au moins pour une minute.'],
 ['Je me suis promis de garder une heure juste pour moi cette semaine. J’hésite encore sur ce que j’en ferais.','Commence par pas la remplir pour les autres. Le reste peut attendre.','Le défi, c’est de pas trouver quatre corvées à faire pendant cette heure-là.','Tu peux décider au dernier moment. C’est encore ton heure.','J’aime ça, pas avoir à choisir d’avance.'],
 ['J’ai hésité à dire que j’avais besoin d’aide aujourd’hui. Finalement, ça a pris cinq minutes.','C’est souvent la demande qui prend le plus de temps, pas l’aide.','Cinq minutes de vrai travail et deux heures à le répéter dans ta tête ?','T’as bien fait. On a le droit de pas tout savoir faire.','La prochaine fois, je vais essayer d’en parler plus tôt.'],
 ['J’ai encore un air coincé dans la tête depuis hier soir. Le pire, c’est que je connais juste le refrain.','Invente les couplets. T’as déjà la moitié du travail.','Le refrain a signé un bail et refuse de partir.','Au moins, tu peux le fredonner sans chercher les mots.','Je le garde encore un peu, alors.'],
 ['J’ai gardé un petit papier avec un mot gentil qu’on m’a écrit. Je pensais que je le jetterais le lendemain.','Ça sert pas à grand-chose, jusqu’au jour où ça sert exactement à ça.','Le papier a gagné sa place. C’est plus rare qu’on pense.','On retient plus longtemps les mots qu’on ne s’attendait pas à entendre.','C’est ça. Je l’avais pas vu venir.'],
 ['J’ai dit oui trop vite à quelque chose cette semaine. Là, je cherche comment changer d’idée sans que ça sonne comme une excuse.','Dis ce que tu peux tenir, pas ce que t’aurais aimé pouvoir faire.','T’as le droit de corriger un oui. C’est pas gravé dans le plancher.','Tu peux être honnête sans tout expliquer.','Je vais commencer par dire ce que je peux vraiment faire.'],
 ['On dirait qu’on me demande tout le temps des nouvelles de mon travail. Personne me demande ce que j’aime faire quand j’en sors.','Et si tu pouvais choisir, ce serait quoi aujourd’hui ?','D’accord, pas le travail. Dis-moi plutôt ce qui t’a fait sourire.','Je t’écoute. C’est quoi qui te fait décrocher ?','Ces temps-ci, j’aime finir quelque chose juste pour le plaisir de l’avoir fait.'],
 ['Je trouve ça drôle qu’on retienne davantage une odeur qu’une date. Le premier repas que j’ai cuisiné ici, je le sens encore.','J’ai pareil avec les sons. Une note et je sais exactement où j’étais.','Les dates rentrent mal dans le nez, c’est peut-être pour ça.','Il y a des souvenirs qu’on retrouve sans les chercher.','C’est rassurant, de savoir qu’il en reste quelque chose.'],
];
const alias={boulangerie:'cantine',epicerie:'marche',fabrique:'atelier',electronique:'atelier',consigne:'marche',pawnshop:'marche',
 bibliotheque:'archives',serre_semences:'jardin',observatoire:'avenue',belvedere:'avenue',galerie:'arts',cinema:'arts',musique:'arts',
 laverie:'maison',vetements:'maison',atelier_reversible:'atelier',ecole:'place',jeux:'place',sport:'place',police:'place',hopital:'place'};
const names={bar:'au Virage',cafe:'au Café des aurores',cantine:'à la Cantine des voisins',boulangerie:'à la boulangerie',marche:'au Marché circulaire',epicerie:'à l’épicerie',
 jardin:'au Jardin des racines',atelier:'aux Ateliers des Lucioles',fabrique:'à la Fabrique partagée',gare:'au centre d’approvisionnement',
 archives:'aux Archives des voix',bibliotheque:'à la Mnémothèque',place:'à la Place des possibles',galerie:'à la Galerie des reflets',
 musique:'au Studio des résonances',cinema:'au cinéma des Lucarnes',observatoire:'au parvis de l’observatoire',electronique:'au comptoir électronique',home:'chez moi'};
const catalog=place=>topics[alias[place]||place]||null;
const personaIndex=type=>({exact:1,play:2,soft:3})[type]||1;
export function concreteNeighbourTopics(a,b,{place,persona,choose,withClose=true}={}){
 const moving=!!(a.walking||b.walking);
 // A street exchange can use an actual destination, but does not pretend to
 // happen inside a shop. Both walkers must be heading to the same venue.
 const shared=a.plan?.place===b.plan?.place?a.plan?.place:null;
 let domain=place==='street'?null:catalog(place);
 if(!domain&&!moving&&place!=='street')domain=catalog(shared);
 if(!domain)domain=topics.avenue;
 const extra=place==='street'?streetLetters:livedMoments[alias[place]||place]||[];
 const meals=!moving&&['cafe','cantine','boulangerie'].includes(place)&&(a.plan?.kind==='meal'||b.plan?.kind==='meal')?livedMoments.meal:[];
 const row=choose(place==='street'?[...extra,...domain.filter(r=>!/(porte.*pousse|passerelle haute|s efface)/i.test(r[0]))]:[...domain,...extra,...meals],'scene');
 const second=row[personaIndex(persona)];
 const lines=[row[0],second];
 if(withClose&&!moving)lines.push(row[4]);
 return lines;
}
// These starters are opinions or questions, never a report about an
// unobserved object, obstruction or task. Moving strangers can simply pass by.
const humanTopics=[
 ['Tu préfères qu’on te dise tout de suite quand t’as fait une erreur, ou qu’on attende d’être seuls ?','Qu’on attende. Devant tout le monde, je me défends avant même d’écouter.','Même si le reste de l’équipe va refaire la même erreur ?','Dans ce cas, corrige ce qu’on fait, pas la personne. On peut reprendre le détail après.'],
 ['Ça t’arrive de dire oui juste pour pas décevoir quelqu’un ?','Oui. Et après je fais comme si c’était l’autre qui m’en demandait trop.','Tu réponds quoi maintenant, quand t’es pas sûr ?','Je donne une heure à laquelle je peux répondre. Ça laisse un vrai choix aux deux.'],
 ['Si t’avais une soirée libre chaque semaine, tu apprendrais quoi ?','Quelque chose où personne s’attend à ce que je sois bon. Dessiner, peut-être.','Tu voudrais qu’on te montre ou tu commencerais seul ?','Seul au début. Après, j’aimerais qu’on me dise ce qu’on voit, pas ce que je dois corriger.'],
 ['Ça fait quoi pour toi, un bon voisin ?','Quelqu’un qui remarque que je vais pas bien sans me demander de tout raconter.','Et toi, tu trouverais quoi à lui dire ?','Je demanderais si je peux repasser demain. Des fois c’est plus simple que « ça va ? ».'],
 ['Quand tu manges avec quelqu’un, tu préfères raconter ta journée ou juste souffler ?','Souffler d’abord. Sinon je repasse ma journée dans ma tête en mangeant trop vite.','Pis quand tu veux en parler, tu le dis comment ?','Je commence par le seul bout qui m’est resté. Le reste peut attendre.'],
 ['Tu serais du genre à prêter ta recette ou à la garder pour toi ?','Je la donnerais. Mais j’aimerais goûter la version de l’autre.','Même si elle change l’ingrédient que tu trouves le plus important ?','Surtout là. J’ai envie de savoir ce qui lui manquait dans la mienne.'],
 ['T’as déjà changé d’idée sur ce que tu voulais faire de ta vie ?','Plus souvent que je le dis. Y a des projets que j’aimais mieux raconter que faire.','Comment tu fais la différence aujourd’hui ?','Je me demande si je le ferais encore si personne ne pouvait le voir.'],
 ['Quand t’aimes un endroit, t’aimes mieux y retourner ou en trouver un autre ?','Y retourner. J’aime reconnaître les bruits avant de reconnaître les gens.','Même si t’as le choix de voir quelque chose de neuf ?','Oui. C’est souvent quand j’arrête de chercher du nouveau que je remarque ce qui change.']
];
export function groundedEverydayLines(a,b,{place,choose,relation,tie}){
 if(a.walking||b.walking||a.route?.length||b.route?.length||
    [a,b].some(n=>['work','errand'].includes(n.plan.kind)))return null;
 if(place==='cantine'&&[a,b].every(n=>/recette|cuisine partagée/i.test(n.plan?.label||''))){
  return choose([...sharedKitchenTopics,...humanTopics.filter((_,i)=>i===4||i===5)],'scene');
 }
 const close=(relation?.friendship||0)>=34||(relation?.love||0)>=45||(tie?.count||0)>=2;
 const indices=['cafe','cantine','boulangerie'].includes(place)?(close?[4,5,1,3,6,7]:[4,5]):close?[0,1,2,3,6,7]:[2,7];
 return choose(indices.map(i=>humanTopics[i]),'scene');
}
// Social beginnings and endings are separate beats, tied to how the people
// already know each other and to whether they can actually stop here.
export function stageNeighbourMeeting(a,b,{lines,choose,place,relation,encounters=0,inAHurry=false,atCounter=false,canPause=false}){
 const name=b.name||'',friend=relation?.friendship>=38,known=friend||encounters>0||Boolean(relation?.colleagueVenue)||relation?.friendship>=12;
 const inMotion=!!(a.walking||b.walking);
 const text=lines[0],reply=lines[1];
 const nameSuffix=name&&known?', '+name:'';
 if(inMotion&&!canPause||inAHurry){
  const lead=known?(choose(['Hé'+nameSuffix+' !','Une seconde'+nameSuffix+' !','Je te retiens pas'+nameSuffix+'.'],'croisement')):
   choose(['Excuse-moi.','Salut, je te retiens pas.','Pardon, juste vite fait.'],'croisement');
  const end=inAHurry?choose(['Je te laisse finir, merci.','Ça marche. Fais ce que tu as à faire.','Pas de souci, je te retiens pas.'],'fin-courte'):(lines[2]||choose(['Merci, je continue par là.','Je vois. Merci, bonne route.','D’accord, je te laisse passer.'],'fin-en-route'));
  const opener=lead+' '+text;
  return [opener.length<=165?opener:text,reply,...(end?[end]:[])];
 }
 const open=!atCounter&&place==='bar'?[
  ['Salut. C’est libre à côté de toi ?','Oui. Tu peux t’installer.'],
  ['Hé'+nameSuffix+'. Ça te dérange si je reste avec toi un moment ?','Non, ça me fait plaisir.'],
  ['Salut. Tu veux un peu de compagnie, ou tu préfères rester tranquille ?','Un peu de compagnie, ça me va.']
 ]:atCounter?[
  ['Bonjour. C’est ici pour commander ?','Oui. Dis-moi ce que tu prends.'],
  ['Salut. Tu peux me servir, ou je dois attendre mon tour ?','C’est bon, c’est à toi. Vas-y.'],
  ['Bonjour, j’attendais que tu finisses. Tu as un moment ?','Oui, je peux te servir.']
 ]:friend?[
  ['Ah, te voilà'+nameSuffix+'. T’as une minute ?','Oui, reste un peu. Qu’est-ce qu’il y a ?'],
  ['Hé'+nameSuffix+'. Ça tombe bien, je voulais t’en parler.','Dis-moi. Je suis pas pressé.'],
  ['Tu restes un peu'+nameSuffix+' ? J’ai quelque chose à te montrer.','Je peux rester. Montre-moi.'],
  ['Ah, je suis content de te croiser'+nameSuffix+'. Je peux rester avec toi une minute ?','Bien sûr. T’avais quelque chose en tête ?'],
  ['Je te cherchais pas, mais ça tombe bien que tu sois là.','Ça tombe bien pour quoi ?'],
  ['Hé'+nameSuffix+'. Si tu ne pars pas tout de suite, j’aimerais te montrer un truc.','Je reste. Fais-moi voir.']
 ]:known?[
  ['Salut'+nameSuffix+'. Tu as une seconde ?','Oui, je t’écoute.'],
  ['Ah, bonjour'+nameSuffix+'. Je peux te demander un truc ?','Oui, vas-y.'],
  ['T’as un petit moment'+nameSuffix+' ?','Oui. Qu’est-ce qui se passe ?'],
  ['Salut'+nameSuffix+'. Je me demandais si je pouvais t’interrompre.','Oui, j’étais justement en train de prendre une pause.'],
  ['Hé'+nameSuffix+'. Je peux marcher à côté de toi une minute ?','On peut rester ici un moment. Je n’ai pas fini ma pause.'],
  ['Je te reconnais'+nameSuffix+'. Est-ce que je peux t’embêter deux secondes ?','Tu ne m’embêtes pas. Qu’est-ce qu’il y a ?']
 ]:[
  ['Bonjour. Excuse-moi de te déranger, t’as une seconde ?','Oui, dis-moi.'],
  ['Salut. Je peux te demander un renseignement ?','Bien sûr. Je t’écoute.'],
  ['Excuse-moi. Tu as un petit moment ?','Oui, je peux m’arrêter une seconde.'],
  ['Bonjour. Désolé de te faire signe comme ça. J’aurais besoin d’un avis.','Qu’est-ce que tu voudrais savoir ?'],
  ['Je peux te poser une question ? Je ne veux pas te faire perdre ton temps.','Vas-y. J’ai un moment.'],
  ['Bonjour. Je me demandais à qui demander, je peux te parler une seconde ?','Bien sûr. Qu’est-ce qui se passe ?']
 ];
 const opening=choose(open,'approche:'+place);
 const closing=lines.slice(2);
 if(!closing.length)closing.push(choose(friend?['Merci de m’avoir écouté. Je te laisse reprendre.','Bon, je te laisse. On s’en reparle si ça change.']:
  ['Merci, je te laisse tranquille. Bonne suite.','D’accord, merci de t’être arrêté.','C’est bon, merci. Je te laisse continuer.'],'fin:'+place));
 return [...opening,text,reply,...closing].slice(0,6);
}
export function shortNeighbourDeferral(n,{place,persona}={}){
 const next=names[n.plan?.place];
 if(place==='street'&&(n.toilet>75||n.energy<24))return ['Je te prends pas longtemps. Tout va bien ?','Oui, merci. Je vais prendre une pause et je te reviens si on se recroise.'];
 if(n.toilet>75)return ['Tu as deux secondes? C’est pour le détour près du tram.','Juste après ma pause. La borne du coin devrait encore avoir le plan.'];
 if(n.hunger>80&&next&&n.walking)return ['Tu sais où on peut manger dans le coin?','Je passe '+next+'. Pour manger sans payer, c’est au refuge sur la place.'];
 if(n.hunger>80)return ['Je peux te demander pour le panneau du coin?','Après mon repas? En attendant, regarde la petite ligne fixe, sous la flèche.'];
 if(n.energy<24)return ['Tu as vu si la rampe sous la passerelle est ouverte?','J’ai pas vérifié. La borne à l’entrée montre le trajet au sol.'];
 const local=place==='cafe'||place==='cantine'?'Le comptoir prend encore les demandes?':place==='gare'?'La prochaine collecte est confirmée ?':'Tu as pu regarder le relevé?';
 const content=place==='cafe'||place==='cantine'?'Je termine une commande. Regarde l’ardoise au comptoir, elle est à jour.':place==='gare'?'Je vérifie l’inventaire. S’il y a une collecte confirmée, elle sera au tableau des commandes.':persona==='exact'?'Pas encore. Je termine la mesure avant de te dire n’importe quoi.':'Je finis mon quart. Laisse le relevé sur la table.';
 return [local,content];
}

// These are possible subjects, not reports of tasks the engine didn't run.
// The listener's temperament changes their answer, rather than only the greeting.
const everydaySubjects={
 work:[
  ['Sur ce quart, tu préfères corriger une méthode en équipe ou l’essayer une fois de ton côté ?','Je la teste d’abord à petite échelle. On compare les résultats avant de changer la méthode.','En équipe, si j’ai le droit d’être le cobaye et de me tromper en premier.','J’irais voir la personne qui l’utilise le plus. J’aimerais savoir ce qui lui complique le travail.','Et si le premier essai est pire que l’ancienne méthode ?','Alors on garde ce qui fonctionne. Essayer ne nous oblige pas à recommencer pareil.'],
  ['Quand quelqu’un commence sur notre quart, tu lui montres quoi avant de lui parler de vitesse ?','Le signe qui permet de savoir que le travail est bien fait. La vitesse vient plus tard.','Où demander de l’aide. Ça évite de faire semblant pendant trois heures.','Une étape qu’il ou elle peut essayer sans avoir peur de se tromper.','Tu lui ferais expliquer la méthode à sa façon après ?','Oui, comme ça je vois ce que j’ai mal expliqué, moi aussi.'],
  ['Si on gagne du temps au travail en ajoutant une étape à quelqu’un d’autre, est-ce encore un progrès ?','On devrait mesurer le temps des deux côtés. Sinon on déplace juste le problème.','Seulement si le travail de l’autre rentre par magie dans mon horaire. Je n’y compterais pas.','J’irais lui demander ce que ça change dans sa journée avant qu’on décide.','Qu’est-ce qu’on pourrait regarder pour trancher ?','Une journée normale, pas une journée choisie parce que tout roule.']
 ],
 shop:[
  ['Quand tu magasines pour un projet, tu choisis d’abord le prix ou ce que tu pourras réparer plus tard ?','Si je peux remplacer juste la pièce usée, je compare le coût sur plusieurs années.','Ça dépend. Si ça me prend trois outils rares pour l’ouvrir, je passe mon tour.','Je demande si je peux voir comment c’est monté. Après, je choisis sans me presser.','Et s’il n’y a rien qui convient aujourd’hui ?','Je garde mes crédits et je demande si ça se commande. Mieux que d’acheter pour rien.'],
  ['Si tu pouvais demander une modification à un objet au lieu d’en acheter un neuf, tu commencerais où ?','À la pièce qui lâche le plus. J’aimerais pouvoir la changer sans démonter le reste.','À ce qui me fait toujours pester la première minute que je m’en sers.','À la prise en main. Si c’est fatigant à tenir, je finis par ne plus m’en servir.','Tu demanderais conseil à qui avant d’essayer ?','À quelqu’un qui fait des réparations ici. Moi, je peux expliquer le problème sans prétendre avoir la solution.']
 ],
 sport:[
  ['Si on essaie une activité sportive ensemble, tu préfères un défi ou prendre le temps de trouver ton rythme ?','Un petit défi mesurable, mais pas avant de savoir ce qu’on peut tenir.','Un jeu, tant que le perdant n’a pas à inventer une excuse.','Trouver mon rythme. Je reste plus longtemps quand personne ne compte les points.','On essaie quoi si on n’a pas le même niveau ?','Chacun choisit son rythme, et on se retrouve à la pause. Pas besoin de suivre l’autre à tout prix.'],
  ['Qu’est-ce qui te ferait revenir à une activité où tu n’es pas encore bon ?','Une chose précise que je peux améliorer la prochaine fois.','Quelqu’un qui rit avec moi, pas de moi.','Avoir le droit d’observer un moment avant de me lancer.','Tu pourrais montrer à quelqu’un ce qui t’a aidé, après ?','Oui, en lui demandant d’abord s’il veut une piste ou juste pratiquer.']
 ],
 curiosity:[
  ['Si tu pouvais apprendre quelque chose de complètement en dehors de ton métier, tu choisirais quoi ?','Quelque chose où je peux comparer deux façons de faire, puis comprendre pourquoi elles marchent.','Un loisir où je peux être mauvais sans qu’on me donne un prix de participation.','Quelque chose qu’on apprend avec les mains. J’écoute mieux quand je peux essayer une étape.','Tu commencerais seul ou avec quelqu’un qui sait déjà faire ?','Une démonstration, puis un essai à moi. Comme ça j’ai une vraie question à lui poser ensuite.'],
  ['T’as déjà envie d’inventer un truc juste parce que personne ne l’a essayé ici ?','Oui, tant que je peux tester une petite version avant d’y passer des semaines.','Juste pour voir la tête des gens au premier essai, ça me tente.','J’aimerais le faire à deux. L’autre verrait vite ce que je ne remarque plus.','Et si l’essai marche seulement à moitié ?','On garde la moitié utile, puis on se demande à qui elle pourrait servir.'],
  ['Est-ce qu’il y a une idée que tu gardes pour plus tard même si tu voudrais l’essayer maintenant ?','Je veux d’abord savoir quelle partie de l’idée tient sans matériel coûteux.','Plusieurs. Des fois, c’est la version minuscule qui me donne vraiment envie.','Oui, je cherche surtout avec qui je pourrais en parler sans que ça devienne une promesse.','Qu’est-ce qui te ferait passer de l’idée à un premier essai ?','Une question que je peux régler aujourd’hui. Tout le reste pourra attendre.']
 ]
};
export function civilianDrive(n){
 const s=n.personality||n.profile?.personality||'';
 if(/curieu|imagin|invent|créati|explor/i.test(s))return 'curiosity';
 if(/ambiti|détermin|entrepren|persév|compétiti/i.test(s))return 'initiative';
 if(/réserv|introvert|discr|calme|patient/i.test(s))return 'reserve';
 return 'observation';
}
const quietErrand=n=>n.plan.kind==='errand'&&!n.route?.length&&!n.walking;
const browsing=new Set(['marche','epicerie','electronique','vetements','boulangerie','trouvailles']);
const actualCoworkers=(a,b,place)=>place!=='street'&&[a,b].every(n=>n.plan.kind==='work'&&n.plan.place===place);
// Link an actual workplace to a problem and a test. No repair, installation,
// sale or other outcome is awarded by the dialogue alone.
const workAt={
 galerie:[
  ['Pour l’exposition, tu testerais d’abord le projecteur ou l’angle des ombres ?','L’angle, à puissance fixe. Si le contour reste flou dans les deux positions, on examinera le projecteur.','L’angle. Si je monte la lumière tout de suite, je vais finir par éclairer les gens plutôt que l’ombre.','L’angle, sans changer la lumière. J’aimerais vérifier si le contour reste lisible du fond de la salle.','Qu’est-ce qu’on compare pour savoir si l’angle aide vraiment ?','Le même contour depuis deux places. S’il reste lisible des deux côtés, on garde cet angle pour le prochain essai.'],
  ['Si quelqu’un doit reprendre l’installation d’ombres derrière nous, quel réglage on lui montre en premier ?','L’angle du projecteur. Je noterais le repère de départ pour qu’on puisse revenir en arrière.','L’angle. Sinon la personne va tourner tous les boutons en pensant que l’installation est capricieuse.','Le repère de départ. Après ça, la personne pourra essayer un autre angle sans avoir peur de perdre le premier.','Tu lui donnerais aussi une façon de vérifier son résultat ?','Oui. Qu’elle regarde le même contour à deux distances et garde le réglage seulement si les deux restent lisibles.'],
  ['Pour comparer deux projections, on garde le même fond ou on essaie les deux sur des surfaces différentes ?','Le même fond au départ. Sinon impossible de séparer le projecteur et la surface.','Le même fond. Pas besoin d’inviter une troisième variable à la fête.','Je commencerais avec le même fond. Ensuite, on pourra voir si l’autre surface rend le travail plus agréable à regarder.','Alors qu’est-ce qu’on note pour ne pas mélanger les deux essais ?','La surface et la distance à chaque essai. On ne conclut rien sur la machine si on a changé les deux ensemble.']
 ],
 gare:[
  ['Pour un relevé du dépôt, tu inscrirais l’heure où tu l’as pris ou celle affichée sur la borne ?','Les deux, dans deux colonnes. La mesure ne devient pas un horaire de départ.','Les deux. Sinon c’est la borne qui va nous faire dire qu’on est en retard.','Les deux, avec une note pour la personne qui prendra la suite.','Et si les heures ne concordent pas, qu’est-ce qu’on transmet au prochain quart ?','Je laisserais les deux valeurs en indiquant laquelle vient de la borne. Personne ne doit prendre une mesure pour un départ confirmé.'],
  ['Si on compare les vibrations du chariot, on écoute à vide ou avec une caisse ? ?','Depuis le même endroit aux deux essais, sinon la comparaison ne vaut rien.','Du même banc. J’aimerais comparer le bruit, pas nos talents d’acrobates.','Je resterais au même endroit, loin du passage, pour que le prochain quart puisse refaire l’essai.','Et on note quoi à part l’endroit ?','L’heure et le poids de la charge. Sans ça, on garde l’observation sans poser de diagnostic.']
 ],
 archives:[
  ['Si deux cartouches racontent la même histoire, par quoi tu commencerais pour savoir si ce sont deux témoignages ?','Par la source de chaque cartouche. Même titre, ça ne veut pas dire même témoin.','Je lirais la signature avant de leur déclarer qu’elles sont jumelles.','J’écouterais les deux, mais j’écrirais le nom de la source à côté de chacune.','Et si l’une des versions n’est pas datée ?','On garde les deux et on marque celle qui n’est pas datée. On ne remplace pas une version sur une supposition.'],
  ['Avant de corriger une notice ici, tu garderais la copie précédente ou juste le nom de la personne qui corrige ?','La copie et le nom. Sans les deux, on ne peut pas refaire le chemin.','La vieille copie aussi; le nom seul ne nous dira pas ce qu’on vient de changer.','Je garderais la copie précédente. Quelqu’un peut avoir besoin de comprendre l’écart plus tard.','Et pour que le prochain quart s’y retrouve ?','Une note avec la date et le détail corrigé. On ne fusionne pas deux sources pour faire disparaître l’écart.']
 ]
};
const sharedKitchenTopics=[
 ['Si on échange une recette à la cantine, tu notes les proportions ou la texture qui te dit que c’est prêt ?', 'La texture d’abord. Une quantité ne dit pas ce que le feu a fait au repas.', 'Et si quelqu’un veut faire une portion sans refaire toute la recette ?', 'On lui donne le repère de texture et la quantité pour une portion. Il pourra ajuster sans gaspiller.'],
 ['Dans la cuisine partagée, tu préfères laisser les recettes au complet ou juste la version que d’autres peuvent reprendre rapidement ?', 'Une version courte, mais avec le remplacement que j’ai vérifié. Je ne donnerais pas une idée non testée comme une recette.', 'Qu’est-ce qu’on écrit si on n’a pas essayé le remplacement ?', 'On marque « à essayer » à côté. Comme ça, la prochaine personne sait ce qui est sûr et ce qui reste à découvrir.'],
 ['Pour comparer deux façons d’épaissir une soupe, tu ferais deux marmites ou juste deux petits bols ?', 'Deux petits bols au départ. C’est plus simple de garder les quantités comparables.', 'Qu’est-ce qui te ferait garder l’une des deux façons ?', 'Celle qui garde la soupe facile à servir une fois refroidie. On goûtera les deux avant de décider.']
];
export function neighbourSubject(text,place){
 const t=String(text||'');
 if(/projecteur|projection|ombres/.test(t))return 'Lumière et réglages à la galerie';
 if(/relevé du dépôt|vibrations du chariot/.test(t))return 'Relevés du dépôt';
 if(/cartouches|corriger une notice/.test(t))return 'Vérifier les sources aux archives';
 if(/recette|épaissir une soupe/.test(t)&&place==='cantine')return 'Essais et recettes à la cuisine partagée';
 if(/sportive|rythme.*niveau/.test(t))return 'Choisir comment pratiquer ensemble';
 if(/magasines|modifier.*objet/.test(t))return 'Acheter ou réparer pour un projet';
 if(/bon voisin|bon voisinage/.test(t))return 'Comment prendre des nouvelles d’un voisin';
 if(/changer d’idée.*faire de ta vie/.test(t))return 'Reconnaître un projet qui nous tient à cœur';
 if(/apprendrais quoi|en dehors de ton métier/.test(t))return 'Apprendre un nouveau loisir';
 if(/une idée que tu gardes|envie d’inventer/.test(t))return 'Passer d’une idée à un premier essai';
 if(/retourner ou en trouver un autre/.test(t))return 'Revenir au même endroit ou en découvrir un autre';
 return '';
}
export function contextualNeighbourLines(a,b,{place,choose,persona}={}){
 const work=actualCoworkers(a,b,place);
 const shop=browsing.has(place)&&![a,b].some(n=>n.plan.kind==='work')&&[a,b].some(quietErrand);
 const sport=['sport','jeux'].includes(place)&&![a,b].some(n=>n.plan.kind==='work');
 const drive=civilianDrive(a);
 const type=work?'work':shop?'shop':sport?'sport':'curiosity';
 const rows=type==='work'&&workAt[place]?workAt[place]:everydaySubjects[type];
 const selected=type==='curiosity'&&drive==='reserve'?[rows[0],rows[2]]:type==='curiosity'&&drive==='initiative'?[rows[2],rows[1],rows[0]]:rows;
 const row=choose(selected,'scene');
 return [row[0],row[personaIndex(persona)],row[4],row[5]];
}
