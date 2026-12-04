// All scenes consist of answered questions and distinct follow-up beats.
// The speakers propose possibilities, not unverified completed transactions.
const topics={
 recettes:{title:'Comparer deux petites portions de soupe',places:['cantine'],
  beats:[
   ['Pour la recette de soupe, si on réduit tout de moitié, tu réduis le bouillon de moitié aussi ?','Pas d’un coup. Dans un petit bol, je garderais un peu de bouillon à part pour pouvoir ajuster.','Et comment tu sais qu’il en manque, au lieu d’avoir juste trop de chaleur ?','Tu laisses refroidir une cuillère. Si elle nappe trop la cuillère à température de service, tu ajoutes un peu de bouillon.'],
   ['Tu ferais un bol témoin ou tu modifies juste la petite portion ?','Deux portions de la même soupe. Tu ne changes qu’une chose pour pouvoir expliquer l’écart.','D’accord, un bol sans ajout et un avec une mesure de bouillon. On les goûterait à la même température.','Oui. Et on évite de corriger le sel avant d’avoir comparé la texture. Sinon on change deux choses en même temps.'],
   ['Si on devait laisser une note à la prochaine personne, on écrit quoi ?','La quantité ajoutée et le résultat à la cuillère. Et on garde la recette de départ à côté.','Même si les deux portions sont bonnes ?','Oui. Si les deux marchent, on note à quoi chacune sert : la plus épaisse pour un bol, l’autre si on doit en resservir.'],
   ['Quel détail pourrait nous faire abandonner le test ?','Si on ne peut pas partir de la même soupe, les deux bols ne répondent plus à la même question.','Alors on attend d’avoir deux portions du même lot. On ne déclare pas la recette meilleure juste parce qu’on l’aime.','Voilà. Il nous faut un essai comparable, pas une recette officielle.'],
   ['Tu demanderais l’avis de quelqu’un avant de décider ?','Oui, après lui avoir dit qu’il n’y a pas de bonne réponse. Je lui demanderais surtout comment elle se sert.','Une personne qui sert plusieurs bols remarquerait peut-être autre chose que nous.','D’accord. On garde son avis à côté du test au lieu d’en faire un vote.'],
   ['On sait assez de choses pour présenter une nouvelle recette ?','Pas avant de faire le test. On peut seulement expliquer ce qu’on veut comparer.','Alors on garde une note d’essai séparée de la recette.','Parfait. Pas de recette modifiée tant qu’on n’a pas comparé les deux bols.']]},

 partage:{title:'Partager le travail sans tout porter',places:['cafe','cantine','bar','place','marche','boulangerie'],
  beats:[
   ['Quand on fait quelque chose pour le quartier, qui décide de ce qui est assez bien ?','Souvent, la personne qui prend tout en charge. Mais pourquoi ça te gêne, cette façon-là ?','Parce que celle qui se propose en premier finit par porter le projet au complet. Les autres se demandent surtout si on veut vraiment leur aide.','Alors on peut annoncer ce qui manque au lieu de demander « qui veut aider ? » à tout le monde.'],
   ['Si je viens pour une demi-heure, qu’est-ce qui ferait une vraie différence ?','Faire quelque chose qui a une fin : ranger le matériel d’essai, par exemple. Qu’est-ce que toi, tu refuserais ?','Devenir la personne qu’on rappelle chaque fois que ça déborde. J’ai envie de donner un coup de main, pas de prendre un quart à vie.','C’est juste. On pourrait le dire avant de se distribuer les tâches.'],
   ['Et si personne ne prend la dernière tâche ?','On en fait moins. Tu préférerais annuler le projet ou couper une partie qui n’est pas essentielle ?','Couper quelque chose. Même si je l’aimais, ça ferait moins de tort que de l’imposer à quelqu’un.','D’accord. On garde le droit de faire plus simple sans désigner un coupable.'],
   ['Qu’est-ce qui te ferait savoir que tu peux partir sans laisser les autres dans le trouble ?','Que quelqu’un sache ce que j’ai terminé et ce qui reste. Tu veux une note détaillée ?','Pas besoin. Deux lignes et le nom de la personne qui reprend. Je veux pouvoir finir après toi sans recommencer.','Ça me va. Et s’il n’y a personne pour reprendre, je te le dis avant que tu partes.'],
   ['Comment on fait pour laisser aussi de la place aux gens qui n’osent pas s’offrir ?','On décrit des tâches petites et claires. Tu penses qu’il faut les inviter un par un ?','Pas forcément. Je demanderais ce qui les intéresse, sans insister s’ils veulent juste regarder.','Oui. Regarder peut suffire la première fois.'],
   ['C’est quoi, la première chose à changer alors ?','La façon de demander. On nomme l’effort, l’heure de fin et ce qu’on peut laisser tomber. Ça te convient ?','Oui. Comme ça chacun peut dire oui à la même chose, pas à une promesse vague.','On s’entend là-dessus. Je préfère commencer avec cette règle qu’avec une nouvelle liste de tâches.']]},
 garder:{title:'Garder la bonne trace',places:['archives','bibliotheque','galerie','cafe','club_resonance','musique'],
  beats:[
   ['Si deux souvenirs du même moment se contredisent, tu garderais les deux ?','Oui, si les deux personnes veulent les transmettre. Qu’est-ce qui t’embête dans l’idée d’en choisir un seul ?','La version la plus nette passe souvent pour la plus vraie. Des fois, c’est juste celle de la personne la plus à l’aise de raconter.','Alors on sépare la précision de la confiance qu’on lui accorde.'],
   ['Mettons que quelqu’un ne veut plus que sa voix soit entendue. On retire aussi ce qu’on a appris ?','On retire sa voix si elle lui appartient. Pour le reste, sais-tu faire la différence entre ce que tu as vu et ce qu’on t’a confié ?','Je garderais ce que je peux confirmer autrement, mais je ne transformerais pas la confidence en souvenir anonyme.','Oui. Enlever un nom ne suffit pas si tout le monde sait de qui on parle.'],
   ['Qu’est-ce qu’on fait du blanc que ça laisse ?','On peut dire qu’il manque une version. Est-ce que tu as besoin de savoir laquelle pour faire confiance au reste ?','Non. J’ai surtout besoin qu’on ne me raconte pas une certitude parce qu’il manquait une voix.','On garde le blanc visible au lieu de le remplir avec une hypothèse.'],
   ['Et une version qui change avec le temps, tu l’écrases ou tu gardes la première ?','Je demanderais d’abord à la personne. Est-ce qu’elle corrige une erreur ou est-ce qu’elle veut dire les choses autrement ?','Si elle corrige une date, je garde la correction. Si elle se rappelle autre chose, j’aimerais distinguer les versions sans lui dire qu’elle se trompe.','Oui, la chronologie des versions ne doit pas devenir un classement de leur honnêteté.'],
   ['Est-ce qu’il faut qu’on soit d’accord avant de garder deux versions ?','Non. On peut juste s’entendre pour dire où elles se séparent. Ça te laisserait quelle marge ?','Assez pour lire les deux sans me sentir obligée de faire trancher quelqu’un d’autre.','On peut faire ça : nommer ce qu’on ignore et ne pas choisir à leur place.'],
   ['Si on devait résumer ça à quelqu’un dehors, on lui dirait quoi ?','Qu’on peut vérifier un détail sans juger la personne qui le raconte. Est-ce que j’oublie quelque chose ?','Oui : on n’a pas le droit de publier une voix juste parce qu’elle aiderait à trancher.','Tu as raison. La permission fait partie de la méthode, pas de la décoration.']]},
 place:{title:'Le droit de prendre son temps',places:['place','jardin','bar','belvedere','galerie','serre_semences','jeux','sport'],
  beats:[
   ['Pour toi, c’est quoi qui fait qu’un endroit donne envie de rester ?','Pouvoir y être sans qu’on me demande ce que je viens faire. Et toi, tu t’arrêtes dès que ça devient trop plein ?','Pas toujours. C’est surtout quand je dois constamment me lever pour laisser du monde passer. Je ne me repose plus vraiment.','Alors il manque une place à l’écart du passage, pas juste un banc de plus.'],
   ['Et si cette place est si cachée que les gens la trouvent jamais ?','J’indiquerais l’endroit depuis le chemin, sans mettre un grand panneau au milieu. Est-ce que tu voudrais voir les passants de ton siège ?','Un peu. Je veux pouvoir reconnaître quelqu’un qui arrive, mais pas que toute l’avenue ait les yeux sur moi.','On peut être visible sans être exposé. C’est une différence que les plans montrent mal.'],
   ['Tu ferais comment pour savoir si c’est reposant pour quelqu’un d’autre ?','Je lui demanderais où cette personne s’arrête déjà. Tu commencerais par ceux qui fréquentent le lieu ?','Aussi par ceux qui le traversent sans s’arrêter. Eux voient peut-être l’obstacle qui m’échappe.','Oui. Sinon on améliore le lieu uniquement pour les gens à qui il convient déjà.'],
   ['On devrait déplacer du mobilier tout de suite ou regarder une journée de plus ?','Regarder un autre moment. Tu testerais plutôt quand ça déborde, ou quand c’est tranquille ?','Les deux. Si l’obstacle existe juste le soir, je ne veux pas pénaliser les gens qui s’y reposent le matin.','D’accord. Et on ne décide pas d’un déplacement si le passage doit devenir plus serré.'],
   ['Est-ce que c’est correct de laisser un coin sans aucune activité organisée ?','Oui. Ne rien attendre des gens, ça fait partie de son intérêt. Est-ce que tu viendrais si ce coin était moins animé ?','Oui, surtout après un quart. Je n’ai pas envie de devoir socialiser pour avoir le droit de rester.','Ça aussi, c’est vivre dans le quartier.'],
   ['C’est quoi le détail qu’on devrait regarder la prochaine fois ?','Où les gens se placent d’eux-mêmes quand les bancs sont libres. Tu regarderas de ton côté ?','Oui. On n’a pas besoin de déplacer quoi que ce soit avant d’avoir vu ça.','Parfait. Pour l’instant, on profite du coin nous aussi.']]},
 essai:{title:'Comprendre un échec sans condamner l’idée',places:['atelier','fabrique','atelier_reversible','electronique','jardin','ecole','cafe','jeux'],
  beats:[
   ['Si un premier essai échoue, comment tu décides si l’idée vaut encore le coup ?','Je regarde si l’essai testait vraiment ce que je voulais savoir. Quand est-ce que toi, tu lâches l’affaire ?','Quand le prochain essai ressemble exactement au premier et coûte aussi cher. Refaire ne me rassure pas toujours.','Alors on cherche une différence à tester avant de remettre de l’argent dedans.'],
   ['Si le matériel manque, est-ce que demander à quelqu’un vaut la peine ?','Oui, si tu sais ce que cette personne peut débloquer. Tu lui demanderais une pièce, un avis ou un peu de temps ?','Un avis d’abord. Je ne veux pas emprunter la mauvaise pièce juste parce que quelqu’un serait prêt à me la laisser.','C’est une distinction utile. Poser une question coûte moins cher que remplacer au hasard.'],
   ['Comment tu fais quand personne n’est d’accord sur la cause ?','Je demande quel résultat changerait l’avis de chacun. Toi, qu’est-ce qui pourrait te faire abandonner ton hypothèse ?','Si je reproduis le défaut avec une deuxième méthode contrôlée, je saurai au moins que mon premier montage n’explique pas tout.','Et si le défaut disparaît, ça donne une piste, pas une preuve que le reste est solide.'],
   ['Ça vaut la peine de garder un vieux prototype qui n’a pas marché ?','Oui, si on peut dire à quoi il sert encore. Tu le garderais entier ?','Pas si les pièces seraient utiles ailleurs. Je garderais la mesure et la configuration qui ont permis de comprendre.','Alors le prochain essai commence avec un renseignement, même si la pièce a une autre vie.'],
   ['Et si on n’a toujours pas assez de crédits pour la suite ?','On réduit la taille du test ou on attend. Tu serais à l’aise de garder une réserve pour vivre avant d’y remettre de l’argent ?','Oui. Je ne veux pas avoir à défendre un achat juste parce que je l’ai déjà fait.','C’est raisonnable. Le projet n’a pas à prendre toute la place.'],
   ['On retient quoi avant de se quitter ?','Une question, un essai différent et un point où on arrête. Tu veux commencer par lequel ?','Par la question. Si je l’écris bien, je saurai mieux à qui demander de l’aide.','Alors la prochaine fois, on parlera de ce que le test a changé, pas de sa taille.']]},
 heure:{title:'Quand l’horaire officiel ne suffit pas',places:['gare','observatoire','belvedere','archives','place','cafe'],
  beats:[
   ['Quand la borne et ce que les gens voient ne concordent pas, à quoi tu te fies ?','Je regarde ce que chaque source est en train de mesurer. Toi, tu peux dire laquelle est la plus récente ?','Pas toujours. Quand un affichage est propre et l’autre semble improvisé, je donne trop vite raison à celui qui a l’air officiel.','Alors on vérifie l’heure et l’origine avant de s’en servir.'],
   ['Et si quelqu’un attend une réponse tout de suite ?','Je dis ce que je sais, puis ce que je ne peux pas confirmer. Est-ce que tu le laisserais attendre ici ?','Seulement s’il peut attendre sans rater une autre option. Sinon j’aimerais lui nommer le trajet de rechange, sans le pousser à le prendre.','Oui. Donner deux possibilités honnêtes vaut mieux que promettre l’impossible.'],
   ['Si plusieurs personnes me disent la même chose, est-ce que c’est une vérification ?','Pas si elles ont toutes lu le même panneau. Tu chercherais une source différente où ?','Au point de départ ou auprès de quelqu’un qui a vraiment fait le trajet. Je demanderais quand, pas seulement si ça marche.','L’heure change le sens de la réponse. Ça évite d’utiliser une bonne info au mauvais moment.'],
   ['Qu’est-ce qu’on écrit dans une note de trajet ?','L’heure, le lieu et si c’est une annonce ou une observation. Tu veux noter aussi où ça peut devenir faux ?','Oui. Si la liaison change à la fermeture, je ne veux pas que ma note ait l’air de marcher toute la journée.','C’est un bon endroit pour écrire la limite.'],
   ['Et quand il n’y a aucun détour raisonnable ?','Je le dis. Est-ce que tu préférerais une réponse ferme ou une heure où revérifier ?','Une heure réaliste, à moins qu’il n’y ait rien à attendre. Sinon on garde quelqu’un sur place pour rien.','Alors on distingue un retard d’une fermeture.'],
   ['Bon, on fait quoi de ces deux versions ?','On les garde séparées pour l’instant. Est-ce que ça répond à ta question du début ?','Oui. Je peux informer quelqu’un sans inventer de départ.','D’accord. On reverra la conclusion seulement s’il y a un autre fait.']]}
};
const sequel={
 recettes:[
  ['Pour nos deux bols, on avait dit de garder la recette de départ. Où tu noterais la quantité ajoutée ?','Sur la note d’essai, pas dans la recette. Et je préciserais à quelle température on compare.','Ça nous évite de prendre une soupe chaude et épaisse pour un résultat final.','Oui. La température fait partie du test; on ne la laisse pas à deviner.'],
  ['Si la version plus claire se sert mieux mais met trop de temps à refroidir, on fait quoi ?','On ne tranche pas sur un seul critère. Je noterais ce qui change pour le service.','Donc on peut choisir différemment selon la portion ou le moment.','Oui. Une recette utile dit à quoi elle sert.'],
  ['Quelqu’un voudra peut-être refaire l’essai plus tard. Qu’est-ce qu’il lui faut ?','Les deux quantités et le repère de texture, rien de plus.','Je laisserais aussi la note d’origine pour éviter de mélanger les versions.','D’accord. Une note courte qu’on peut refaire vaut mieux qu’une conclusion trop sûre.']
 ],

 partage:[
  ['Notre règle sur les tâches courtes, elle laisse de la place à quelqu’un qui arrive à mi-chemin ?','Oui, si on lui dit ce qui est en cours au lieu de lui demander de choisir à l’aveugle. Comment tu l’accueillerais ?','Je lui montrerais la tâche en une phrase, puis je lui laisserais la possibilité de dire non.','C’est mieux que de lui passer tout le dossier avant même de savoir si ça l’intéresse.'],
  ['Et si la personne qui organise n’a plus envie de recommencer la semaine suivante ?','Je ne prendrais pas ça comme un échec. On pourrait demander ce qu’elle veut transmettre. Qu’est-ce qu’il faudrait conserver, d’après toi ?','Ce qui a été promis et à qui. Les préférences, la personne suivante peut les choisir autrement.','Un relais, pas une copie. Ça me semble plus juste.'],
  ['Ça changerait quoi pour toi si on faisait plus petit mais régulièrement ?','Je pourrais venir sans devoir réorganiser toute ma semaine. Toi, qu’est-ce que tu serais prête à laisser de côté ?','L’idée qu’il faut chaque fois faire mieux que la dernière. J’aimerais déjà que les mêmes gens puissent revenir.','Voilà une raison de garder le projet simple.']],
 garder:[
  ['Tu disais qu’on peut garder un blanc. Si quelqu’un prend ce blanc pour une preuve qu’on lui cache quelque chose ?','Je préciserais qu’une version manque, pas pourquoi. Tu ferais quoi si la personne insistait pour en connaître l’auteur ?','Je redirigerais la discussion vers ce qu’on peut vérifier sans le nommer. Le but, c’est pas de démasquer la personne.','Oui. On peut être transparent sur la méthode sans faire circuler ce qu’on protège.'],
  ['Et si ma propre version est celle qui ne tient plus après vérification ?','Je préférerais que tu ajoutes une correction. Comment tu la présenterais ?','Je dirais à quel moment j’ai compris mon erreur et ce que j’ai vérifié depuis. Je ne dirais pas que le détail n’a jamais existé.','Ça laisse une trace honnête de ce qu’on ignorait au départ.'],
  ['Est-ce qu’on peut lire une version juste pour la comprendre, sans la republier ?','Bien sûr. La lire ne donne pas le droit de la diffuser. Qu’est-ce que tu ferais si tu voulais en citer un bout ?','Je demanderais l’autorisation pour ce bout-là, avec le contexte où ça va apparaître.','Alors on sait quoi demander au lieu de se contenter d’un oui vague.']],
 place:[
  ['Depuis notre discussion, j’hésite entre donner plus d’espace aux passages ou garder la place pour s’asseoir. Pour toi, où est la limite ?','Là où une personne doit se déplacer pour que l’autre passe. Tu garderais quel siège si on ne peut en garder qu’un ?','Celui où quelqu’un peut s’arrêter sans bloquer l’accès. Après, je regarderais si on peut en placer un autre à côté, pas en face.','Oui. Un détour forcé pour les passants et un détour choisi, ce n’est pas la même chose.'],
  ['Est-ce qu’on prendrait la même décision s’il pleuvait ?','Probablement pas. Le seul endroit sec peut devenir vital. Tu mesurerais quoi pendant la pluie ?','La place qui reste vraiment quand les gens laissent un parapluie et attendent. Le trottoir sec sur un plan ne me dit pas ça.','On pourrait observer cette situation avant de décider aujourd’hui.'],
  ['Comment on sait si un coin est calme sans le rendre désert ?','On garde une bonne vue sur le chemin, mais pas tout le bruit. Qu’est-ce qui te ferait y revenir ?','Savoir que je peux m’y asseoir sans devoir me présenter ni commander quelque chose.','Alors ne mettons pas de comptoir au milieu de ce calme.']],
 essai:[
  ['Tu disais de commencer par la question. Comment tu saurais si elle est trop large ?','Si deux résultats opposés pourraient me faire raconter la même conclusion. Tu peux la rétrécir comment ?','En isolant ce qui se produit au premier démarrage au lieu d’essayer de juger tout le prototype.','Voilà une question qu’un essai peut vraiment départager.'],
  ['Si un collègue propose une autre méthode, comment choisir entre les deux sans tout refaire ?','Je comparerais leur coût et ce qu’elles laissent dans l’ombre. Qu’est-ce que tu es prête à sacrifier ?','La vitesse, si elle me fait payer des pièces inutiles. Je veux garder les mesures de la première méthode pour comparer.','D’accord. On ne change pas trois choses juste parce qu’on change d’approche.'],
  ['Qu’est-ce qu’on ferait si on concluait finalement que le projet ne vaut pas le coût ?','On noterait ce qui a révélé le problème. Tu voudras peut-être garder une partie de l’idée pour autre chose ?','Oui. Ça ne m’oblige pas à l’abandonner au complet. Je veux juste arrêter d’y mettre les crédits de mon prochain repas.','C’est une fin honnête. Elle laisse la porte ouverte à une idée moins coûteuse.']],
 heure:[
  ['Notre relevé donnait une heure, mais on n’avait pas parlé du temps d’attente pour revenir en arrière. Tu le mettrais où ?','À côté du trajet de rechange. Est-ce une donnée observée, ou seulement une marge que tu proposes ?','Une marge tant que je n’ai pas fait le détour. Si je le mesure, je dirai à quel moment je suis parti.','Parfait. Le résultat d’une seule traversée ne sera pas une promesse pour demain.'],
  ['Qu’est-ce qui te ferait retirer notre note plutôt que la corriger ?','Si elle dirige quelqu’un vers un accès qui n’existe plus. Tu garderais une version archivée ?','Oui, mais ailleurs, avec la date de fermeture. Pas à côté des indications pour partir maintenant.','Bonne distinction. Une trace pour comprendre n’est pas forcément un plan pour avancer.'],
  ['Tu veux qu’on demande à la prochaine personne ce qu’elle a compris avant de publier le relevé ?','Oui. Demande-lui ce qu’elle ferait, sans lui expliquer la note d’abord. Tu corrigeras quoi si elle se trompe ?','Le mot ou la disposition qui l’a envoyée vers le mauvais quai, pas son choix à elle.','Ça nous donnera un critère concret pour juger de la note.']]
};
const key=s=>typeof s==='string'&&Object.hasOwn(topics,s);
export function longTalkInfo(beat){
 const m=/^echange:([a-z]+):([12])$/.exec(typeof beat==='string'?beat:'');
 return m&&key(m[1])?{id:m[1],part:Number(m[2]),title:topics[m[1]].title,long:true}:null;
}
export const isAvailableForTalk=n=>n?.plan&&['leisure','social'].includes(n.plan.kind)&&!n.walking&&!n.route?.length&&!n.held&&!n.busy&&!n.sleeping&&n.canTalk!==false&&n.energy>=33&&n.hunger<73&&(n.toilet??0)<70;
const hash=s=>[...s].reduce((h,c)=>Math.imul(h^c.codePointAt(0),16777619)>>>0,2166136261);
const opening=['Attends, j’ai envie de savoir ce que t’en penses.','Hé, si t’as le temps, j’ai une vraie question.','Ça tombe bien que ce soit toi. J’ai quelque chose en tête.','Je ne suis pas pressé. On peut parler deux minutes ?'];
const welcome=['Oui. Vas-y, j’ai du temps.','Je t’écoute. Qu’est-ce qui te travaille ?','Oui, je reste encore un peu.','Si ça peut t’aider à y voir clair, je veux bien.'];
const closings=[
 ['Ça me laisse quelque chose de précis à regarder la prochaine fois. Merci.','Tant mieux. On n’est pas obligés de trancher le reste maintenant.'],
 ['C’est assez pour aujourd’hui. J’avais besoin d’en parler sans brûler les étapes.','Je comprends. On pourra reprendre ici, sans tout raconter de nouveau.'],
 ['On n’est pas d’accord sur tout, mais je sais mieux ce que tu veux dire.','Pareil pour moi. Je préfère qu’on s’arrête là plutôt que de forcer une conclusion.']];
const style=n=>/méthodi|précis|scepti|pragmati|analyt/i.test(n.personality||'')?0:/calme|réserv|discr|introvert/i.test(n.personality||'')?2:/enjou|curieu|imagin|créa/i.test(n.personality||'')?1:3;
export function longNeighbourScene(a,b,{place,minute,history=[],recent=[],strictRecent=false,relation={},tie,respect=()=>true}={}){
 if(place==='street'||!Number.isFinite(minute)||!isAvailableForTalk(a)||!isAvailableForTalk(b)||!respect(a)||!respect(b))return null;
 const friendship=Number(relation.friendship)||0,love=Number(relation.love)||0,closeness=Math.max(friendship,love);
 if((relation.enmity||0)>=20||(relation.rivalry||0)>48)return null;
 if(history.some(r=>longTalkInfo(r.beat)&&minute-r.minute<62))return null;
 const cooking=strictRecent&&place==='cantine'&&[a,b].every(n=>/recette|cuisine partagée/i.test(n.plan?.label||''));
 const subjects=Object.entries(topics).filter(([id,v])=>v.places.includes(place)&&(cooking?id==='recettes':id!=='recettes'));
 if(!subjects.length)return null;
 const lived=new Map(history.filter(r=>r.outcome==='complete'&&longTalkInfo(r.beat)).map(r=>[r.beat,r]));
 const reunion=history.slice().reverse().find(r=>{
  const ch=longTalkInfo(r.beat);
  return ch?.part===1&&r.outcome==='complete'&&minute-r.minute>=90&&topics[ch.id].places.includes(place)&&!lived.has('echange:'+ch.id+':2');
 });
 const pair=[a.id,b.id].sort().join(':'),day=Math.floor(minute/1440),seed=hash(pair+':'+day);
 const candidates=subjects.map((_,i)=>subjects[(i+seed)%subjects.length]).filter(([id])=>!lived.has('echange:'+id+':1'));
 const recentHas=id=>recent.includes('echange:'+id+':1');
 const picked=reunion?[longTalkInfo(reunion.beat).id,topics[longTalkInfo(reunion.beat).id]]:candidates.find(([id])=>!recentHas(id))||(!strictRecent?candidates[0]:null);
 if(!picked||strictRecent&&reunion&&recent.includes('echange:'+picked[0]+':2'))return null;
 const [id,topic]=picked,part=reunion?2:1;
 const author=reunion?.lines?.[0]?.[0];
 if(author===b.id||!author&&seed%2===1)[a,b]=[b,a];
 const prefix=part===1?[opening[style(a)],welcome[style(b)]]:[
  'L’autre fois, on parlait de ça : « '+topic.title.toLocaleLowerCase('fr')+' ». J’ai envie d’y revenir.',
  'Je m’en souviens. On peut reprendre où on a arrêté, pas besoin de refaire le début.'];
 // More trust opens more steps. Every retained beat has both answers before the closing.
 const amount=closeness>=70?5:closeness>=48||tie?.count>=4?4:3;
 // The first discussion keeps the most practical next steps for a second meeting.
 const plan=part===1?topic.beats.slice(0,amount):[...sequel[id],topic.beats[5]].slice(0,amount);
 const texts=[...prefix,...plan.flat(),...(!strictRecent?closings[seed%closings.length]:[])];
 const thoughts=Array(texts.length).fill('');
 thoughts[0]=style(a)===2?'Ça me rassure de pouvoir en parler sans les autres.':'Je veux savoir si j’ai laissé passer un détail.';
 thoughts[3]=style(b)===0?'D’abord répondre. Après, je pourrai lui demander ce qui change sa décision.':'Je n’avais pas compris que c’était ça qui lui importait.';
 thoughts[8]='On vient de parler d’un exemple qui change quelque chose. Je veux rester là-dessus.';
 thoughts[texts.length-1]='C’est un bon moment pour s’arrêter. La prochaine discussion pourra partir de là.';
 const beat='echange:'+id+':'+part;
 return {beat,topic:beat,moment:pair+':'+beat,approach:true,reward:'bond',delta:closeness>=42?2:1,longTalk:true,
  thoughts,lines:texts.map((text,i)=>({text,speakerId:i%2?b.id:a.id,listenerId:i%2?a.id:b.id}))};
}
