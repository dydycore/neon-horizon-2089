// Episodes grow from a mutual bond. A later chapter is only unlocked by a
// chapter that both people actually stayed to finish; rumours remain speech.
const topics=[
 ['place','Faire une place qui ne s’impose pas',
  'Quand tu prends les choses en main, je te laisse faire. Après, je t’en veux de ne pas m’avoir demandé mon avis.',
  'Je croyais que tu me laissais choisir parce que ça t’arrangeait. Je n’ai pas pris ton silence pour un refus.',
  'Des fois, j’ai un avis mais pas encore les mots. J’ai besoin que tu me laisses une deuxième chance de parler.',
  'D’accord. Quand on choisit ensemble, je vais d’abord te demander si tu veux du temps.',
  'La dernière fois, je t’ai demandé de me laisser du temps avant de choisir. J’y ai repensé : à force d’attendre, je peux aussi te laisser tout porter.',
  'Ce n’est pas grave si tu ne réponds pas en même temps que moi. Ce qui m’aide, c’est de savoir si on remet le choix à plus tard.',
  'Alors je vais dire « j’ai un avis, laisse-moi y penser », au lieu de te laisser deviner.',
  'Et je ne prendrai plus le silence comme un oui. Là, on sait quoi faire des deux côtés.'],
 ['idee','Essayer sans se mettre en vitrine',
  'J’ai envie de bricoler quelque chose à moi, mais je me vois déjà expliquer pourquoi ça n’a rien donné.',
  'Tu pourrais avoir un premier essai que tu ne montres à personne. C’est toi qui choisis quand il devient public.',
  'Je n’ai pas peur de manquer d’idées. J’ai peur de devoir transformer chaque idée en preuve que je sers à quelque chose.',
  'Alors ne choisis pas un résultat à montrer. Choisis une question que tu aimerais enfin trancher.',
  'Je repense à ton idée de choisir une question plutôt qu’un résultat. Ça ne veut pas dire que je dois tout essayer moi-même.',
  'Non. Si tu veux un coup de main, tu peux demander une chose précise, pas remettre ton idée à quelqu’un.',
  'Si je manque d’un outil, je vais le dire comme ça. Je ne vais pas demander qu’on juge mon projet au complet.',
  'Ça me va. Tu gardes la décision; la personne qui t’aide n’a pas besoin de devenir ton jury.'],
 ['temps','La limite entre aider et s’épuiser',
  'Je dis oui aux gens parce que ça me plaît de les aider. Le lendemain, j’ai surtout l’impression qu’on m’a pris ma soirée.',
  'Tu peux aimer aider et ne pas être disponible. Le dire au début me laisserait le temps de demander ailleurs.',
  'Ça m’embête de poser une limite avant d’être épuisé. J’ai toujours peur qu’elle ait l’air inventée.',
  'Tu n’as pas besoin d’attendre d’être à bout pour que la limite compte avec moi.',
  'L’autre fois, tu me disais de poser ma limite avant d’être à bout. Je crois que j’ai besoin de savoir quoi dire quand c’est toi qui demandes.',
  'Dis-moi simplement ce que tu peux offrir. Une demi-heure et « pas ce soir » sont deux réponses utiles.',
  'Alors je ne vais plus promettre de revenir plus tard si je sais déjà que je n’en ai pas envie.',
  'D’accord. Et moi, je ne te demanderai pas une deuxième fois dans la même soirée.'],
 ['transmettre','Apprendre sans faire semblant',
  'Quand quelqu’un me regarde travailler, j’ai tendance à cacher tout ce que j’ai essayé avant que ça marche.',
  'Ça donne l’impression qu’il faut deviner du premier coup. J’apprendrais plus en te voyant refaire ton erreur.',
  'Je pourrais expliquer ce que j’ai mal compris. Mais pas si on me demande de jouer l’expert pendant toute la démonstration.',
  'Montre un seul essai raté. Je peux poser une question, puis te laisser reprendre à ta façon.',
  'Tu voulais voir un essai raté plutôt qu’une démonstration parfaite. Je sais lequel je voudrais garder, mais pas ce que je veux en tirer.',
  'Commence par le signe qui t’a fait changer d’idée. Le détail qui se voit vaut mieux que dix conseils vagues.',
  'Bon. Si on en fait une démonstration, je la finirai sur ce signe. Je n’ai pas besoin de tout enseigner.',
  'C’est précis. Et si j’ai encore un doute, je pourrai te dire exactement où j’ai décroché.'],
 ['devoir','Quand le service ressemble à une dette',
  'Des fois je refuse un coup de main juste parce que je sais pas ce que la personne va attendre de moi après.',
  'Je comprends. Pour moi, il y a une différence entre rendre service et proposer un échange. Je préfère le dire tout de suite.',
  'Même avec toi. Quand les règles restent floues, je dois deviner si je peux dire non la prochaine fois.',
  'Entre nous, si j’attends quelque chose, je le nomme avant. Sinon ça reste un service.',
  'On s’était dit de nommer les attentes avant de se rendre service. J’y tiens aussi quand ça va dans l’autre sens.',
  'Oui. Si je t’aide gratuitement, je ne veux pas décider plus tard que tu me devais un retour.',
  'C’est ça. Je veux pouvoir apprécier le geste sans calculer le prochain.',
  'Alors on garde cette règle. Elle est plus simple que de tenir les comptes après coup.'],
 ['doute','Changer d’avis sans perdre la face',
  'J’ai de la misère à admettre que j’ai changé d’avis après avoir défendu une idée aussi fort.',
  'Ce qui me fâcherait, ce serait que tu changes la version de ce qui s’est dit. Pas que tu voies les choses autrement.',
  'Je peux dire ce qui m’a fait douter, sans effacer ce que je pensais avant.',
  'Oui. Dis-moi le détail qui a changé quelque chose, pas seulement la nouvelle conclusion.',
  'Tu m’as demandé de dire ce qui m’avait fait douter. Ça m’a fait réaliser que je confonds souvent un bon exemple avec une preuve.',
  'C’est déjà une distinction. On peut garder l’exemple sans lui demander de décider du reste.',
  'Alors je vais dire « ça m’a convaincu d’essayer », plutôt que « ça prouve que j’ai raison ».',
  'Je peux travailler avec ça. Et je peux ne pas arriver à la même conclusion que toi.'],
 ['distance','Revoir quelqu’un sans pression',
  'Quand je tiens à quelqu’un, je passe trop de temps à chercher la bonne raison de le revoir. Après, je n’écris rien.',
  'Avec moi, « j’aimerais te revoir » suffit. Je peux être occupé sans que ça veuille dire que je te repousse.',
  'Ce qui me gêne, c’est que je ne sais pas toujours si je laisse de l’espace ou si je disparais.',
  'On n’a pas besoin de fixer une date pour se dire que l’envie est là. Ça enlève un peu de pression.',
  'L’autre fois, on parlait de se revoir sans promesse. Je veux garder ça simple, mais je ne veux pas que ça sonne comme de l’indifférence.',
  'Alors dis-moi que ça te ferait plaisir. Je peux répondre à ça sans sortir mon horaire.',
  'Ça me ferait plaisir. Et si ce n’est pas la bonne journée, j’aimerais mieux que tu me le dises franchement.',
  'Marché conclu. On ne transforme pas un refus pour aujourd’hui en réponse pour toujours.'],
 ['parole','Garder une confidence à la bonne place',
  'Je voulais te reparler d’une chose que je n’ai pas encore dite aux autres. Mais j’ai peur que ça devienne une histoire de quartier.',
  'Tu peux me dire la limite avant de me dire le reste. Et tu peux garder le reste pour toi, même après avoir commencé.',
  'J’avais besoin d’entendre ça. Ce que je veux maintenant, c’est être écouté sans qu’on me demande de décider tout de suite.',
  'D’accord. Je peux t’écouter sans m’approprier ce que tu me racontes.',
  'Je repense à ce que tu m’as dit sur le droit de m’arrêter. Je ne veux pas tout raconter. Je veux seulement qu’on soit clair là-dessus.',
  'On l’est. Notre conversation n’est pas une autorisation de parler à ta place.',
  'Ça me rassure plus qu’une promesse de tout régler. Aujourd’hui, ça me suffit.',
  'Entendu. Je ne vais pas relancer la question pour remplir le silence.']
];
const interior={
 place:['Quand je me tais, je n’ai pas pour autant renoncé.','Je dois écouter le désaccord au lieu de compter les signes d’approbation.'],
 idee:['Si mon essai ne donne rien, ça ne dit pas tout de moi.','Je veux proposer une façon d’essayer, pas une autre obligation.'],
 temps:['Je suis à l’aise de rendre service; c’est le mot non qui m’accroche.','J’aurais préféré une réponse honnête dès le début.'],
 transmettre:['Mon erreur fait encore partie de ce que j’ai appris. Je voudrais arrêter de la cacher.','Je pourrais apprendre quelque chose si je ne coupe pas trop vite la parole.'],
 devoir:['Ce qui pèse, c’est le retour qu’on ne me demande pas tout de suite.','J’ai déjà pris un silence pour un accord. Je ne veux pas refaire ça.'],
 doute:['Si je reconnais le doute, je n’ai pas à effacer tout le chemin que j’ai fait.','J’ai le droit de ne pas être convaincu par le même détail.'],
 distance:['J’ai confondu laisser respirer et attendre que l’autre fasse tout le premier pas.','Un refus aujourd’hui ne devrait jamais devenir une punition demain.'],
 parole:['Je veux pouvoir arrêter de parler sans me sentir redevable d’une suite.','Je vais garder cette limite même si j’ai encore des questions.']
};
const index=new Map(topics.map(t=>[t[0],t]));
const quiet=new Set(['archives','bibliotheque','galerie','jardin','bar','cafe','cantine','place','belvedere','musique','sport','jeux','serre_semences','club_resonance','street']);
const hash=s=>[...s].reduce((h,c)=>Math.imul(h^c.codePointAt(0),16777619)>>>0,2166136261);
const free=n=>n?.plan&&['social','leisure','meal'].includes(n.plan.kind)&&!n.walking&&!n.route?.length&&!n.busy&&!n.held&&n.energy>=30&&n.hunger<76&&!(n.toilet>74);
const tone=n=>/direct|franc|pragmat/i.test(n.personality||'')?'franc':/réserv|calme|introvert|discr|timid/i.test(n.personality||'')?'calme':/invent|curieux|imagin|joue|créati/i.test(n.personality||'')?'curieux':'ouvert';
const opener={
 franc:['Je vais le dire simplement.','J’ai un truc à te dire, mais je veux pas tourner autour.'],
 calme:['On peut rester ici un peu ?','J’hésitais à t’en parler.'],
 curieux:['J’ai une idée qui me revient par bouts.','J’ai remarqué une chose chez moi.'],
 ouvert:['Je peux te parler franchement ?','Ça tombe bien que ce soit toi.']
};
const welcomes={
 franc:['Oui. Je peux entendre la version pas arrangée.','Vas-y, je ne suis pas en train de partir.'],
 calme:['Oui. Prends le temps qu’il faut.','Je reste avec toi.'],
 curieux:['Oui. Je veux savoir quel détail t’a fait tiquer.','Dis-moi ce qui te reste en tête.'],
 ouvert:['Bien sûr. C’est quoi qui te travaille ?','Oui. Je t’écoute, pas besoin de préparer ton texte.']
};
const dreads={
 franc:['Si je dis seulement ce qui est facile, on va se comprendre de travers.','J’ai le réflexe de régler la situation. Je vais attendre.'],
 calme:['Je n’aurais pas commencé cette phrase avec n’importe qui.','Je peux laisser un silence, ce n’est pas un reproche.'],
 curieux:['Ça me tente de lancer une hypothèse. Mieux vaut partir de ce que je vis vraiment.','J’ai deux explications en tête. La sienne compte davantage, là.'],
 ouvert:['J’aimerais qu’on se rapproche, mais pas juste en se disant des belles choses.','Je n’ai pas besoin de trouver tout de suite quelque chose à raconter sur moi.']
};
export function chapterInfo(value){
 const m=/^lien:([a-z]+):([12])$/.exec(typeof value==='string'?value:'');if(!m||!index.has(m[1]))return null;
 return {id:m[1],part:Number(m[2]),title:index.get(m[1])[1]};
}
// `history` is bounded to this pair and includes only started transcripts.
export function closeNeighbourScene(a,b,{place,minute,relation={},tie,history=[],recent=[],strictRecent=false,respect=()=>true}={}){
 if(!Number.isFinite(minute)||!quiet.has(place)||!free(a)||!free(b)||!respect(a)||!respect(b))return null;
 const closeness=Math.max(relation.friendship||0,relation.love||0);
 if((closeness<38&&!(tie?.count>=3&&tie.affinity>=4))||(relation.enmity||0)>=23||(relation.rivalry||0)>50)return null;
 if(history.some(e=>minute-e.minute<110))return null;
 const pair=[a.id,b.id].sort().join(':'),salt=hash(pair+':'+Math.floor(minute/1440));
 const prior=new Map();
 for(const e of history){const ch=chapterInfo(e.beat);if(ch&&e.outcome==='complete')prior.set(e.beat,e);}
 let subject,part=1,author;
 const continuation=history.slice().reverse().find(e=>{
  const ch=chapterInfo(e.beat);return ch?.part===1&&e.outcome==='complete'&&minute-e.minute>=180&&!prior.has('lien:'+ch.id+':2');
 });
 if(continuation){subject=index.get(chapterInfo(continuation.beat).id);part=2;author=continuation.lines?.[0]?.[0];}
 else{
  const unused=topics.map((_,i)=>topics[(i+salt)%topics.length]).filter(t=>!prior.has('lien:'+t[0]+':1'));
  subject=unused.find(t=>!recent.includes('lien:'+t[0]+':1'))||(!strictRecent?unused[0]:null);
 }
 if(!subject||strictRecent&&part===2&&recent.includes('lien:'+subject[0]+':2'))return null;
 if(author===b.id||!author&&(hash(a.id+salt)%2)) [a,b]=[b,a];
 const id=subject[0],beat='lien:'+id+':'+part,at=part===1?2:6;
 const start=part===1?opener[tone(a)][salt%2]:tone(a)==='franc'?'J’ai une suite, pas une nouvelle question.':'Je pensais encore à notre dernière discussion.';
 const welcome=part===1?welcomes[tone(b)][(salt>>>2)%2]:tone(b)==='curieux'?'Qu’est-ce qui a bougé pour toi depuis ?':'Je me souviens. Tu peux reprendre où tu veux.';
 const texts=[start,welcome,subject[at],subject[at+1],subject[at+2],subject[at+3]];
 if(closeness>=57){
  texts.splice(4,0,tone(a)==='franc'?'Ce que je dis là, c’est pas ce que je pensais réussir à dire.':'Je pensais être capable de le dire sans hésiter.', 
   tone(b)==='calme'?'Tu peux hésiter. Ça ne m’empêche pas d’écouter.':'J’écoute ce que tu me dis, pas la vitesse à laquelle tu trouves les mots.');
 }
 // Interior monologue comes from the role each inhabitant has in this
 // *particular* exchange; no mandatory repeated filler per line.
 const ideas=[dreads[tone(a)][0],dreads[tone(b)][1],
  part===1?interior[id][0]:'Je veux revenir sur notre décision, pas recommencer la discussion à zéro.',
  part===1?interior[id][1]:'Est-ce que mon conseil de l’autre fois lui laissait vraiment assez de place ?'];
 if(closeness>=57)ideas.push('J’avais presque changé de sujet. Une réponse franche me ferait plus de bien.','C’est important de ne pas répondre à sa place.');
 ideas.push(part===1?'Je peux nommer ce dont j’ai besoin sans promettre quelque chose que je ne ferai pas.':'Cette fois je sais ce que notre accord veut dire dans la pratique.',
  'Je peux laisser cette décision reposer. Une autre question n’ajouterait rien.');
 if(closeness>=72||place==='bar'&&closeness>=57){
  const after={
   place:['Si je me tais encore, ne change pas le choix pour moi. Dis-moi juste ce qui doit être décidé aujourd’hui.','D’accord. Une échéance claire vaut mieux qu’un silence qu’on interprète.'],
   idee:['Et si je change de question en cours d’essai, je veux garder la trace de ce qui m’a fait bifurquer.','Oui. Le détour fait partie du résultat, même s’il ne donne rien à montrer.'],
   temps:['Si la réponse est non, j’aimerais aussi qu’on puisse continuer à passer une bonne soirée.','Bien sûr. Je suis ici pour te voir, pas uniquement pour demander ton aide.'],
   transmettre:['Si on a deux méthodes qui marchent, je ne veux pas obliger tout le monde à apprendre la mienne.','On pourrait comparer le détail que chacune rend plus facile, sans décréter une gagnante.'],
   devoir:['J’aimerais qu’on puisse revenir sur un service si la demande a grossi en cours de route.','Oui. Ce que tu as accepté au départ n’est pas une permission pour rajouter le reste.'],
   doute:['Même si on n’est pas d’accord à la fin, j’aimerais savoir où nos chemins se sont séparés.','Alors on garde deux explications tant qu’un fait ne permet pas de les départager.'],
   distance:['Et des fois, on peut juste dire qu’on s’est ennuyé de l’autre. Ça ne m’engage pas à être disponible tout de suite.','Exact. L’envie ne nous oblige pas à remplir l’horaire.'],
   parole:['Si je veux qu’on fasse quelque chose plus tard, je te le demanderai. Aujourd’hui, je veux seulement être entendu.','Je peux faire ça. Je ne traiterai pas cette conversation comme une tâche à régler.']
  }[id];
  texts.push(...after);ideas.push('Il me reste une limite à dire avant de repartir.','Le dernier détail précise ce qu’on s’est réellement dit.');
 }
 return {beat,topic:beat,moment:pair+':'+beat,lines:texts.map((text,i)=>({text,speakerId:i%2?b.id:a.id,listenerId:i%2?a.id:b.id})),
  thoughts:ideas,approach:true,reward:'bond',delta:2};
}
