// Private player conversations never enter this system. Deeper scenes are
// earned by the two inhabitants' actual link and time spent together.
const scripts=[
 {key:'heures',topic:'Le temps qu’on garde pour soi',ask:'T’arrive-tu de rentrer et de réaliser que tu n’as rien fait pour toi de la journée ?',
  answer:'Oui. Je prends chaque pause comme une réserve pour la prochaine tâche. Ça finit par déborder jusque chez moi.',
  fear:'Ce qui m’inquiète, c’est de me mettre à trouver ça normal.',
  contrast:'Une soirée tranquille n’a pas besoin de mériter sa place dans ton horaire.',
  decide:'Ce soir je garde le temps qu’il me reste. Je ne reprends pas une autre tâche pour remplir le vide.',
  close:'D’accord. Alors on termine la soirée sans en faire un autre projet.'},
 {key:'changer',topic:'Changer de métier ou changer de rythme',ask:'Quand tu imagines une autre vie, c’est ton métier que tu changerais ou la façon dont tu passes tes journées ?',
  answer:'Souvent, c’est le rythme. Je ne déteste pas mon travail; je déteste ne plus choisir quand il s’arrête.',
  fear:'J’ai peur de me découvrir moins utile si je ne réponds pas à tout le monde.',
  contrast:'Pour moi, ce n’est pas ton utilité qui me donne envie de te revoir.',
  decide:'Je vais arrêter d’appeler ça une envie de tout quitter. Ce qu’il me faut d’abord, c’est une limite.',
  close:'Ça me semble plus juste. Tu peux aimer ce que tu fais et demander que ça prenne moins de place.'},
 {key:'rester',topic:'Partir ou rester dans le quartier',ask:'Tu te vois encore habiter dans ce quartier dans dix ans ?',
  answer:'Je ne sais pas. Les routines me rassurent, mais parfois elles me servent d’excuse pour ne rien essayer ailleurs.',
  fear:'Ce qui me manquerait, ce ne sont pas les bâtiments. Ce sont les gens qui remarquent quand je ne viens pas.',
  contrast:'Tu pourrais aller voir ailleurs sans décider de tout laisser. Une absence et un départ, ce n’est pas pareil.',
  decide:'D’accord. Je vais me donner le droit d’explorer sans promettre de partir.',
  close:'C’est une bonne distinction. Et tu n’as pas à la défendre devant moi.'},
 {key:'prix',topic:'Quand un service devient une dette',ask:'Quand quelqu’un te rend souvent service, tu te sens aidé ou obligé de trouver quoi lui rendre ?',
  answer:'Les deux. J’aime qu’on pense à moi. Je me crispe quand je ne sais pas si le prix viendra plus tard.',
  fear:'C’est pour ça que je demande rarement de l’aide la deuxième fois.',
  contrast:'J’aime mieux qu’on dise franchement si c’est un service ou un échange. Ça laisse la place de dire non.',
  decide:'Entre nous, on fait ça. S’il y a une attente, on la nomme avant.',
  close:'Entendu. Pas de dette cachée entre nous.'},
 {key:'talent',topic:'Apprendre sans devoir se prouver',ask:'Qu’est-ce que tu essaierais si personne n’était là pour juger ton premier essai ?',
  answer:'Je commencerais peut-être une chose où j’accepte d’être mauvais. Ici tout le monde finit par connaître le rôle que tu joues bien.',
  fear:'Ce n’est pas de rater qui me bloque. C’est d’être obligé d’expliquer pourquoi j’ai essayé.',
  contrast:'On pourrait juste garder ton premier essai pour toi. Personne n’a besoin de le voir pour qu’il ait de la valeur.',
  decide:'Oui. Si j’essaie, je le fais pour voir ce que ça me fait, pas pour l’annoncer.',
  close:'Ça me va. Je ne demanderai pas un résultat la prochaine fois.'},
 {key:'silence',topic:'Le silence et la confiance',ask:'Tu trouves ça gênant, un silence entre deux personnes qui se connaissent bien ?',
  answer:'Moins qu’avant. Mais j’ai encore le réflexe de meubler, au cas où l’autre pense que je m’ennuie.',
  fear:'Je me rends compte que parfois je finis par ne plus écouter la personne que j’essaie de mettre à l’aise.',
  contrast:'Quand tu n’as rien à ajouter, avec moi tu n’as pas besoin de trouver une autre question.',
  decide:'D’accord. On peut laisser cette discussion se finir là sans que personne l’ait ratée.',
  close:'Oui. Je suis bien ici, même sans suite.'}
];
const hash=s=>[...s].reduce((a,c)=>Math.imul(a^c.codePointAt(0),16777619)>>>0,2166136261);
const free=n=>n?.age>=18&&['social','leisure'].includes(n.plan?.kind)&&!n.held&&!n.walking&&!(n.route?.length)&&!n.busy&&n.energy>=35&&n.hunger<78&&!(n.toilet>74);
export function barConversation(a,b,{minute,relation={},recent=[],open=false}={}){
 if(!open||!Number.isFinite(minute)||!free(a)||!free(b)||a.id===b.id)return null;
 const pair=[a.id,b.id].sort().join(':'),day=Math.floor(minute/1440),seed=hash(pair+':'+day);
 const near=Math.max(relation.friendship||0,relation.love||0),familiar=relation.familiarity||0;
 const topicPool=scripts.map((_,i)=>scripts[(i+seed%scripts.length)%scripts.length]).filter(t=>!recent.includes('bar:'+t.key));
 if(!topicPool.length)return null;
 const chosen=topicPool[0];
 if(seed%2)[a,b]=[b,a];
 const quiet=Math.min(a.social??55,b.social??55)<30;
 if((near<28&&quiet)||(relation.enmity||0)>=34||((relation.rivalry||0)>=45&&near<45))return null;
 const tier=near>=58&&!quiet?'trusted':near>=30||familiar>=48?'known':'new';
 if(tier==='new'&&recent.includes('bar:accueil'))return null;
 const greeting=seed%3===0?'Je peux m’asseoir un peu ?':seed%3===1?'Hé. Tu prends ton temps, toi aussi ?':'Salut. Il te reste un peu de place ?';
 const welcome=tier==='new'?'Oui, j’ai un petit moment.':'Oui. Je suis ici pour souffler un peu, pas pour me dépêcher.';
 const hint=(n)=>/curie|imagin|express|franc|enjou/i.test(n.personality||'');
 const lines=tier==='new'?
  [greeting,welcome,'Qu’est-ce que tu préfères ici, le calme ou la musique ?',seed%2?'Le calme. On s’entend sans avoir à forcer.':'La musique, mais juste assez pour pouvoir parler. Ça me va comme ça.']:
  tier==='known'?[greeting,welcome,chosen.ask,chosen.answer,chosen.contrast,chosen.decide]:
  [greeting,welcome,chosen.ask,chosen.answer,hint(a)?'Je me demande ce qui te retient le plus là-dedans.':'Tu peux me le dire sans que je cherche à te donner une solution.',
   chosen.fear,chosen.contrast,chosen.decide,hint(a)?'C’est dit. On laisse cette décision à sa place, sans en faire une promesse de plus.':'Je comprends mieux ce que tu voulais dire. Pas besoin d’aller plus loin ce soir.',chosen.close];
 const thoughts=tier==='trusted'?
  ['J’ai envie d’aborder un vrai sujet.','Avec cette personne, je peux prendre mon temps.','Je vais poser une question, pas donner une leçon.',
   'Je peux dire où j’en suis, même si ce n’est pas réglé.','Mieux vaut écouter le point qui manque.','C’est difficile à dire; je n’ai pas besoin de l’enjoliver.',
   'Je peux répondre à ça sans décider pour cette personne.','Cette distinction me donne quelque chose de concret.','Je veux laisser de la place à ce qu’on vient de se dire.','On a vraiment parlé; je n’ai pas besoin de meubler.']:undefined;
 return {moment:'bar:'+pair+':'+Math.floor(minute/45),topic:'bar:'+(tier==='new'?'accueil':chosen.key),approach:true,
  ...(tier==='trusted'?{reward:'bond',thoughts}:{}),delta:1,
  lines:lines.map((text,i)=>({speakerId:i%2?b.id:a.id,listenerId:i%2?a.id:b.id,text}))};
}
