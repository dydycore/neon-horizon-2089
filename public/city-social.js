import {createReports,validateReports} from './city-reports.js';
// Private simulation state: fictional preferences, mutual interest and consensual
// relationships. Not inferred from Cindy. Only a coarse current bond and
// existing public relationship gauges may contextualize a public dialogue.
const edge=(a,b)=>a<b?a+':'+b:b+':'+a;
const established=[['tao','oscar'],['tess','nils'],['alba','vega']].map(([a,b])=>edge(a,b));
const possibilities={
 [edge('elio','yuna')]:['écouter sans enregistrer','J’aime comment on peut écouter ici sans tout noter.','Moi aussi. Avec toi, le silence fait partie du moment.'],
 [edge('sol','noor')]:['laisser une place au calme','Même quand on n’est pas d’accord sur la lumière, j’aime travailler à côté de toi.','Moi aussi. Et j’aimerais te voir sans avoir une lampe à régler.'],
 [edge('cora','zara')]:['créer sans faire semblant','J’aime qu’avec toi je puisse essayer un truc sans avoir l’air de devoir réussir.','On pourrait garder un moment juste pour nous deux. Sans essayage.'],
 [edge('amir','anouk')]:['prendre soin des objets imparfaits','Tu es la seule personne à qui je montrerais cette poignée de travers.','Elle est bien. Et le café serait bien aussi, juste nous deux.'],
 [edge('kael','maya')]:['réparer plutôt que jeter','Je crois qu’on est meilleurs ensemble à l’établi. Ça me ferait du bien de te voir ailleurs aussi.','D’accord. Mais on laisse les pièces à l’atelier cette fois.'],
 [edge('sora','lucas')]:['protéger les confidences','Ça fait du bien de parler sans qu’on me demande de remplir tous les blancs.','On peut aussi se voir en dehors des archives, si ça te tente.'],
 [edge('nami','iris')]:['prendre soin du vivant','Je t’aime bien quand tu me fais regarder le bac plutôt que le chiffre.','Ça me ferait plaisir de prendre un café sans parler de capteurs.'],
 [edge('miko','kian')]:['pouvoir choisir son chemin','Un détour sans colis, pour une fois? J’aimerais le faire avec toi.','Oui. Mais c’est toi qui choisis le coin où on s’arrête.']
};
const disputes={
 [edge('nami','nils')]:['Ton chiffre résume toute la serre. Il cache le bac qu’on n’arrive pas à sauver.','Et si on traite un seul bac comme toute la serre, on se trompe aussi.'],
 [edge('diego','lucas')]:['Je peux montrer le reflet sans montrer le visage.','Je veux quand même le même accord pour toute image prise sur place.'],
 [edge('ines','uma')]:['Si la règle ne tient pas sur l’affiche, les gens ne la verront pas.','Une règle courte qui oublie les exceptions ne rend service à personne.'],
 [edge('pavel','theo')]:['Ta règle récompense surtout ceux qui la connaissent déjà.','Alors explique-la d’abord. Enlever la règle ne rendra pas forcément la partie plus juste.']
};
const disagreementVoices={
 [edge('nami','nils')]:['nami','nils'],[edge('diego','lucas')]:['diego','lucas'],
 [edge('ines','uma')]:['ines','uma'],[edge('pavel','theo')]:['pavel','theo']
};
const sharedHistory={
 [edge('tao','oscar')]:{voices:['tao','oscar'], lines:[
  'Je t’ai gardé la place près de la fenêtre. J’ai eu envie de t’attendre au lieu de rentrer seul.',
  'J’aurais dû te prévenir. Au comptoir, une commande en a entraîné une autre, et après j’avais honte d’avoir oublié.',
  'Ce n’est pas les dix minutes. C’est quand la table d’à côté se vide et que je ne sais pas si je dois encore t’attendre.',
  'D’accord. La prochaine fois, je préviens avant de reprendre une commande. Là, je suis content de m’asseoir avec toi.',
  'Moi aussi. Et j’ai gardé le morceau de croûte que tu aimes.']},
 [edge('tess','nils')]:{voices:['tess','nils'],lines:[
  'Quand tu marques mes repères comme « approximatifs », j’ai l’impression que tu penses que je fais mon travail à moitié.',
  'Je voulais signaler que je n’avais pas fait la mesure moi-même. J’ai écrit ça trop vite.',
  'Tu pourrais écrire « noté par Tess ». J’ai besoin qu’on sache d’où ça vient, même si ça bouge demain.',
  'Oui. Et quand je doute, je peux te le dire au lieu de mettre le doute dans le tableau.',
  'Ça me convient. Je ne voulais pas rentrer avec ça sur le cœur.']},
 [edge('alba','vega')]:{voices:['alba','vega'],lines:[
  'J’ai envie de prendre un quart de moins, puis je pense à toutes les personnes que ça oblige à changer leur journée.',
  'Tu me demandes si tu as le droit d’être fatiguée, ou si tu peux refuser le prochain quart?',
  'Un peu des deux. Je n’ai pas envie de découvrir que je ne sais plus quoi faire de mon temps libre.',
  'Essaie un matin. On ira marcher sans décider où. Si tu veux finir seule, tu me le dis.',
  'J’aimerais ça. Juste ne pas savoir d’avance à quelle heure je rentre.']}
};
const coupleVariations=[
 site=>['Je pensais qu’on pourrait se retrouver '+site+' après ton tour. Mais dis-le moi si tu as besoin d’être seul, avant que je me fasse un film.',
 'J’ai besoin de souffler, oui. Pas de t’éviter. J’ai peur que tu entendes la première chose quand j’essaie de dire la deuxième.',
 'Alors on se donne une heure pour nous. Et si on est tous les deux crevés, on ne s’oblige pas à faire comme si ça allait.',
 'Une heure, ça me va. Je préfère être présent moins longtemps que de rester à côté de toi la tête ailleurs.'],
 ()=>['J’ai un peu envie que tu me demandes comment ça s’est passé, avant qu’on commence à parler de demain.',
 'Ah. Je t’ai vu faire comme si tout roulait. J’aurais pu te poser la question au lieu de te croire sur parole.',
 'J’avais pas envie de gâcher le moment. Mais j’ai gardé une mauvaise nouvelle pour moi toute la journée, et là j’en ai plein les épaules.',
 'Raconte-moi juste le bout que tu veux. Demain peut attendre deux minutes.'],
 ()=>['Tu as eu l’air soulagé quand j’ai dit que je pouvais rentrer sans toi. Ça m’a fait drôle.',
 'J’étais soulagé de ne pas avoir à choisir entre te suivre et finir ce que j’avais commencé. Pas de te voir partir.',
 'Je peux comprendre ça. J’aimerais juste que tu me le dises avant que je prenne la décision pour nous deux.',
 'La prochaine fois, je te dirai ce que je veux, au lieu de deviner ce que tu veux entendre.']
];
const friendVariations=[
 ['J’ai hésité avant de venir te voir. Je ne veux pas parler du travail pendant le peu de temps où personne ne nous cherche.',
 'Ça tombe bien. J’ai passé la journée à régler des choses, puis j’ai réalisé que je n’avais pris de nouvelles de personne.',
 'J’avais surtout envie de voir si on était capables de rester ensemble sans avoir un problème à régler.',
 'On peut commencer par rester ici encore cinq minutes. Les problèmes sauront bien nous retrouver après.'],
 ['Tu n’as pas insisté hier quand je suis parti. C’est bizarre à dire, mais ça m’a donné envie de revenir.',
 'Je voyais bien que t’en avais assez. Si je dois me battre pour que tu restes, aucun de nous n’en profite.',
 'J’ai apprécié. D’habitude, je reviens seulement quand j’ai une bonne excuse.',
 'T’en as pas besoin avec moi. Au pire, je te dis que j’ai pas le temps.'],
 ['J’ai pensé à te demander un coup de main, puis je me suis dit que tu devais en avoir assez de toujours aider.',
 'J’aimerais mieux que tu me demandes que de décider à ma place. Je sais dire non.',
 'Je t’ai entendu. Là, j’aimerais surtout que tu m’écoutes. Je ne te demande pas de régler quoi que ce soit.',
 'Ça, je peux le faire.']
];
const handoffs={
 food:[
  ['Bon retour. J’ai laissé le dernier plateau sur le passe-plat; la table près de la vitre n’a pas encore été servie.',
   'Je reprends le plateau. Tu as quand même eu le temps de prendre ta pause?',
   'Pas encore. J’allais la repousser une deuxième fois pour finir de ranger.',
   'Va prendre l’air. Je sers la table et je te laisse une place au bout du comptoir.'],
  ['Je te cherchais. J’ai mis les tasses ébréchées à part, pas avec celles à laver.',
   'Ah, c’est toi qui as dégagé l’étagère. Merci. On les fait vérifier au lieu de les remettre en service.',
   'Oui. J’ai marqué le bac pour que personne ne les reprenne en pensant qu’elles sont propres.',
   'Je vais le dire à la relève. Sinon, le bac va encore faire le tour du comptoir.']
 ],
 workshop:[
  ['Tu tombes bien. J’ai isolé le câble qui chauffait au lieu de le laisser branché pour ton essai.',
   'Merci. Je croyais que c’était l’adaptateur; je serais parti sur la mauvaise pièce.',
   'Je peux te montrer où ça chauffe. Ensuite je te laisse reprendre le banc.',
   'Reste pour le premier test, si tu as deux minutes. Deux paires d’yeux, ça ne fera pas de tort.'],
  ['J’ai fini avec l’étau. Je l’ai laissé libre, mais la seule cale droite est encore sur ma table.',
   'Je la prends le temps de mesurer? Si elle est trop courte, je te la rapporte tout de suite.',
   'Prends-la. Je vais chercher la boîte des chutes plutôt que d’en couper une autre.',
   'Laisse la boîte ouverte alors. Je voudrais voir ce qu’on peut reprendre nous aussi.']
 ],
 transport:[
  ['Content de te croiser. J’ai laissé les notes du premier départ sur le pupitre, pas dans le registre final.',
   'Bonne idée. Il manquait encore l’heure réelle du retour, non?',
   'Oui. J’ai mis un trait à la place; je ne voulais pas qu’on le prenne pour une heure confirmée.',
   'Je vais comparer avec le relevé du quai. On complétera seulement quand les deux chiffres concordent.']
 ],
 archives:[
  ['J’ai trouvé tes deux fiches sur le même dossier. Je les ai laissées séparées.',
   'Merci. Elles se contredisent sur un détail; en les réunissant, on perdrait justement ce qu’il faut vérifier.',
   'Je peux leur donner une référence commune sans toucher au contenu.',
   'Fais ça. Je noterai à côté pourquoi il reste deux versions.']
 ],
 shop:[
  ['J’ai monté la boîte des retours près du comptoir. Celle du dessous n’a pas encore été comptée.',
   'Je reprends le compte de celle du dessous. Tu veux garder la première pour vérifier l’étiquette?',
   'Oui, juste le temps de comparer le code. La dernière fois, deux boîtes identiques avaient des contenus différents.',
   'Garde-la de côté. Si quelqu’un demande, je lui dis qu’on n’a pas fini de vérifier.']
 ],
 common:[
  ['Bon de te voir. J’ai fini ma partie; j’ai laissé un mot pour la relève plutôt que de te faire tout répéter.',
   'Je prends le relais. Qu’est-ce qui n’est pas dans le mot?',
   'Seulement ce qui a changé à la dernière minute. Je te montre avant de partir.',
   'Ça me va. Je préfère que tu me le montres une fois plutôt que d’essayer de le deviner plus tard.'],
  ['Je profite qu’on soit tous les deux ici : j’ai dû laisser un passage de côté pour finir l’accueil.',
   'J’avais vu qu’il manquait une vérification. On fait le tour maintenant ou tu veux passer le relais?',
   'On le fait ensemble. Comme ça, je peux te montrer exactement où je me suis arrêté.',
   'D’accord. Après ça, je prends le relais et tu peux rentrer.']
 ]
};
const workTopics={cafe:'food',cantine:'food',boulangerie:'food',fabrique:'workshop',atelier:'workshop',electronique:'workshop',gare:'transport',archives:'archives',bibliotheque:'archives',marche:'shop',epicerie:'shop',consigne:'shop',vetements:'shop',pawnshop:'shop'};
const catchUps=[
 ['Regarde, j’ai réussi à garder la place près de la vitre. J’espérais te voir avant de rentrer.',
  'J’arrive. J’ai marché un peu plus lentement que d’habitude; je ne voulais pas apporter toute ma journée à table.',
  'Parfait. On regarde dehors un bout, puis tu me racontes juste ce que tu veux.'],
 ['Ça me fait du bien de te voir. J’étais sur le point de refaire la liste de demain au lieu de prendre ma pause.',
  'Laisse-la dans ta poche. Si quelque chose doit nous revenir, ça nous reviendra après deux gorgées.',
  'Je vais essayer. Je n’ai pas besoin de t’expliquer chaque chose pour que tu saches comment je vais.'],
 ['Je n’ai pas réussi à t’attendre dehors, mais j’ai gardé un peu de temps maintenant.',
  'Ça me va. J’aime que tu m’avertisses au lieu de courir pour faire comme si de rien n’était.',
  'Alors je reste un peu. Tu n’as pas besoin de te presser non plus.']
];
const disputeLead={
 [edge('nami','nils')]:['Nils, j’ai vu le tableau de la serre avant de partir. Je voudrais qu’on revienne sur une ligne.','D’accord. J’ai dix minutes. Montre-moi laquelle, qu’on parle du même bac.'],
 [edge('diego','lucas')]:['Lucas, je t’ai vu mettre la photo de côté. Je voudrais comprendre ce qui t’arrête.','Je l’ai gardée pour te répondre en personne. Ça touche l’accord des gens qui étaient là.'],
 [edge('ines','uma')]:['Uma, je viens de lire les corrections sur l’affiche. On n’a pas tout à fait le même problème en tête.','C’est possible. Je voulais te voir avant qu’on la remette au mur.'],
 [edge('pavel','theo')]:['Théo, j’ai ressorti la feuille des règles après la partie. Je n’ai pas aimé comment on a terminé.','Moi non plus. On peut au moins se dire quel passage a fait déraper la partie.']
};
const moodThoughts={
 'collègues':['J’aimerais lui laisser un quart plus simple que le mien.','Bon, on sait au moins par où commencer.','Je peux lui dire ce qui m’a retenu.','Je peux prendre le relais sans tout refaire.'],
 'intimité': ['J’ai besoin qu’on m’entende sans transformer ça en reproche.', 'Ça me touche plus que je veux le montrer.', 'Je peux préciser ce qui m’a blessé sans accuser.', 'Je peux réparer ce qui dépend de moi.', 'Je veux garder un peu de douceur après cet échange.'],
 'confiance': ['Je vais demander au lieu de deviner.', 'Je peux être honnête sans me retirer.', 'Je peux laisser de la place pour les deux.', 'J’ai envie d’être là pour vrai.'],
 'désaccord': ['Ce problème touche un principe qui ne se négocie pas pour moi.', 'Ça m’agace qu’on simplifie mon désaccord.', 'Je tiens encore à faire entendre la nuance.', 'J’aimerais pouvoir vérifier avant de m’engager.', 'On ne sera pas d’accord maintenant, mais c’est plus clair.','Je peux vérifier avant de trancher.'],
 'réconciliation': ['J’en ai assez d’éviter cette personne.', 'Je reconnais un peu ma réaction dans ce que j’entends.', 'Je veux reprendre sans donner une leçon.', 'Écouter ne m’oblige pas à céder.'],
 'amitié': ['Je peux prendre une chance sans préparer une raison parfaite.', 'Ça fait du bien d’avoir un choix.', 'Je n’ose pas toujours nommer ce dont j’ai besoin.', 'Je peux rester encore un peu.'],
 'engagement': ['Je veux oser demander quelque chose qui me tient à cœur.', 'La proposition me plaît; je peux dire oui à mes conditions.', 'Je suis soulagé de l’avoir entendu.', 'Je peux dire ce que signifie être ensemble pour moi.'],
 'attirance': ['Je ne veux pas continuer à faire semblant que c’est juste une rencontre de quartier.', 'Je peux répondre par envie, pas pour faire plaisir.', 'J’ai peur d’en demander trop, trop vite.', 'On peut découvrir la suite à deux.'],
 'rapprochement': ['Je peux profiter du moment au lieu de tout prévoir.', 'J’avais aussi envie que ça dure.', 'J’hésite à laisser paraître que ça compte.', 'Je n’ai pas envie de presser cette personne.']
};
const low=new Set(['ada','lucas','remy','leon','sora','malik','noor','lyra','freya','anouk','nils','selene','kian']);
const outgoing=new Set(['elio','alba','tao','miko','finn','lila','sol','rio','hugo','romy','cora','diego','ilan','theo','zara']);
const slow=new Set(['lucas','sora','noor','lyra','remy','kael','amir','anouk','nils']);
const actions=['proche','alliance','rivalité','rendez-vous','couple'];
const maxMemory=260, historyLimit=7;
const dimensions=['friendship','rivalry','love','enmity','familiarity','colleague'];
const historyKinds={
 rencontre:'Ils se sont parlé.',entraide:'L’un a aidé ou collaboré avec l’autre.',amitie:'Ils ont pris du temps pour discuter.',
 conflit:'Ils ont exprimé leur désaccord.',reconciliation:'Ils ont essayé de résoudre un désaccord.',
 rendezvous:'Ils ont accepté de se revoir.',couple:'Ils ont choisi de se mettre en couple.',
 travail:'Ils ont coordonné leur travail.',achat:'Ils ont parlé d’un échange payé.'
};
const normalizeLine=v=>String(typeof v==='string'?v:v?.text||'').normalize('NFKD').replace(/[\p{M}]/gu,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();

const tags={proche:'Amitié',alliance:'Alliance',rivalité:'Rivalité', 'rendez-vous':'Se fréquentent',couple:'En couple'};
const daily=(min)=>Math.floor(min/1440)+1;
const meter=n=>Math.round(Math.max(0,Math.min(100,n)));
const seedFeelings=r=>({friendship:meter(Math.max(0,r.score)*3+(r.status==='couple'?12:0)),rivalry:meter(Math.max(0,-r.score)*7),love:r.status==='couple'?76:r.status==='rendez-vous'?40:0});
const formatScene=(lines,reward,mood,voices,delta)=>({lines,reward,mood,...(lines.length>3&&Object.hasOwn(moodThoughts,mood)?{thoughts:moodThoughts[mood].slice(0,lines.length)}:{}),...(voices?{speakers:lines.map((_,i)=>voices[i%2])}:{}),...(delta===undefined?{}:{delta})});
const safeInteger=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
export function validateSocialSave(s,known){
 if(!s||Object.keys(s).some(k=>!['pairs','dossiers','feelings','history','version'].includes(k))||s.version!==1||!Array.isArray(s.pairs)||s.pairs.length>maxMemory)return false;
 if(Object.hasOwn(s,'dossiers')&&!validateReports(s.dossiers,known))return false;
 const seen=new Set(),occupied=new Set();
 const validPairs=s.pairs.every(row=>{
  if(!Array.isArray(row)||row.length!==6||typeof row[0]!=='string')return false;
  const [id,days,last,score,status,change]=row,[a,b,...extra]=id.split(':');
  if(extra.length||!(a<b)||!known(a)||!known(b)||seen.has(id)||!safeInteger(days,0,10000)||!safeInteger(last,0,1000000)||
    !safeInteger(score,-12,24)||!['connaissance',...actions].includes(status)||!safeInteger(change,0,1000000))return false;
  if(['rendez-vous','couple'].includes(status)){
   if(occupied.has(a)||occupied.has(b)||!(established.includes(id)||Object.hasOwn(possibilities,id)))return false;
   occupied.add(a);occupied.add(b);
  }
  seen.add(id);return true;
 });
 if(!validPairs)return false;
 if(Object.hasOwn(s,'feelings')){
  if(!Array.isArray(s.feelings)||s.feelings.length>s.pairs.length)return false;
  const measured=new Set();
  if(!s.feelings.every(row=>{
   if(!Array.isArray(row)||![4,7].includes(row.length)||!seen.has(row[0])||measured.has(row[0])||!row.slice(1).every(v=>safeInteger(v,0,100)))return false;
   measured.add(row[0]);return true;
  }))return false;
 }
 if(Object.hasOwn(s,'history')){
  if(!Array.isArray(s.history)||s.history.length>s.pairs.length)return false;
  const knownHistory=new Set();
  if(!s.history.every(row=>{
   if(!Array.isArray(row)||row.length!==2||!seen.has(row[0])||knownHistory.has(row[0])||!Array.isArray(row[1])||!row[1].length||row[1].length>historyLimit)return false;
   knownHistory.add(row[0]);let prior=-1;
   return row[1].every(e=>{
    if(!Array.isArray(e)||![5,6].includes(e.length))return false;
    const [min,place,kind,signature,d,quote]=e;
    if(!safeInteger(min,prior,1e8)||typeof place!=='string'||!(/^[a-z_]{1,40}$/).test(place)||
       typeof kind!=='string'||!Object.hasOwn(historyKinds,kind)||!safeInteger(signature,0,0xffffffff)||
       !Array.isArray(d)||d.length!==dimensions.length||!d.every(x=>safeInteger(x,-100,100))||e.length===6&&(typeof quote!=='string'||quote.length>120||/[\r\n]/.test(quote)))return false;
    prior=min;return true;
   });
  }))return false;
 }
 return true;
}
function socialInterest(n){
 const base=outgoing.has(n.id)?65:low.has(n.id)?26:47;
 const need=Number.isFinite(n.social)?Math.max(0,75-n.social)*.37:6;
 const relief=n.energy<24||n.hunger>80||n.toilet>75;
 return Math.round(Math.max(0,Math.min(100,base+need+(n.plan?.kind==='social'?12:n.plan?.kind==='meal'?5:0)-(relief?35:0))));
}
const meetingPlace=p=>({cafe:'au café',cantine:'à la cantine',marche:'au marché',jardin:'au jardin',place:'sur la place',fabrique:'à la fabrique',gare:'au centre d’approvisionnement',atelier:'à l’atelier'})[p]||'dans le quartier';
const locationName=p=>({cafe:'le café',cantine:'la cantine',marche:'le marché',jardin:'le jardin',place:'la place',fabrique:'la fabrique',gare:'le centre d’approvisionnement',atelier:'l’atelier'})[p]||'ce coin';
export function createCitySocial({residents=[],saved,extended=false,initialNeighbours=false,groundedOnly=false,serviceCatalog,publicCircles,publicRoutines}={}){
 const byId=new Map(residents.map(n=>[n.id,n])),pairs=new Map();
 const safe=validateSocialSave(saved,id=>byId.has(id))?saved:null;
 const reports=createReports(residents,safe?.dossiers),feelings=new Map((safe?.feelings||[]).map(([k,...d])=>[k,Object.fromEntries(dimensions.slice(0,d.length).map((label,i)=>[label,d[i]]))]));
 const history=new Map((safe?.history||[]).map(([k,events])=>[k,events.map(([at,place,kind,signature,d,...extra])=>[at,place,kind,signature,[...d],...extra])]));
 for(const [key,days,last,score,status,change]of safe?.pairs||[])pairs.set(key,{days,last,score,status,change});
 for(const k of established)if(!pairs.has(k)&&k.split(':').every(id=>byId.get(id)?.age>=18))pairs.set(k,{days:0,last:0,score:20,status:'couple',change:0});
 const colleagues=new Map();
 const stableCount=s=>[...s].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,1);
 function seed(k,score,friendship,rivalry=0,status='connaissance'){
  if(!pairs.has(k)&&pairs.size<maxMemory&&k.split(':').every(id=>byId.has(id))){
   pairs.set(k,{days:status==='connaissance'?0:2,last:0,score,status,change:0});
   feelings.set(k,{friendship,rivalry,love:0});
  }
 }
 if(initialNeighbours){
  for(const room of Object.values(serviceCatalog||{})){
   const members=[...new Set((room.roster||[]).map(p=>p.npcId).filter(id=>byId.has(id)))];
   for(let i=0;i<members.length;i++)for(let j=i+1;j<members.length;j++){
    const k=edge(members[i],members[j]);
    if(!colleagues.has(k))colleagues.set(k,room.name);
   }
  }
  for(const k of Object.keys(disputes))seed(k,-5,13+stableCount(k)%8,33+stableCount(k)%26,'rivalité');
  for(const a of residents){
   const b=a.friend||a.friendId;
   if(b&&b!==a.id){
    const k=edge(a.id,b),points=32+stableCount(k)%31;
    seed(k,points>=44?8:3,points,0,points>=44?'proche':'connaissance');
   }
  }
  for(const n of residents){
   const workmates=[...colleagues.keys()].filter(k=>k.split(':').includes(n.id)).sort((a,b)=>stableCount(a)-stableCount(b));
   for(const k of workmates.slice(0,2))seed(k,1,8+stableCount(k)%21);
  }
  // Authored familiar faces and repeated public routines are not instant
  // friendship. Never overwrite an older game's gauges or private history.
  if(typeof publicCircles==='function')for(const n of residents)for(const contact of publicCircles(n.id)||[]){
   const id=contact.npcId;if(id===n.id||!byId.has(id))continue;
   const key=edge(n.id,id),points=20+stableCount(key)%16;
   seed(key,1,points);
  }
  if(typeof publicRoutines==='function'){
   const excluded=new Set(['home','seuil','club_resonance','atelier_reversible','serre_semences']);
   const venues=new Map(residents.map(n=>[n.id,new Set((publicRoutines(n.id)||[]).filter(v=>v&&!excluded.has(v)))]));
   const added=new Map();
   for(const n of residents){
    const rows=residents.filter(b=>b.id!==n.id&&!pairs.has(edge(n.id,b.id))).map(b=>{
     const count=[...venues.get(n.id)].filter(v=>venues.get(b.id).has(v)).length;
     return {id:b.id,count,key:edge(n.id,b.id)};
    }).filter(r=>r.count>0).sort((a,b)=>b.count-a.count||stableCount(a.key)-stableCount(b.key));
    for(const r of rows){
     if((added.get(n.id)||0)>=2||pairs.size>=maxMemory-24)break;
     if((added.get(r.id)||0)>=3)continue;
     seed(r.key,0,8+stableCount(r.key)%9);
     added.set(n.id,(added.get(n.id)||0)+1);added.set(r.id,(added.get(r.id)||0)+1);
    }
   }
  }
  for(const [i,n] of residents.entries()){
   if([...pairs.keys()].some(k=>k.split(':').includes(n.id)))continue;
   const next=residents[(i+1)%residents.length];if(next&&next.id!==n.id)seed(edge(n.id,next.id),0,4+stableCount(n.id)%7);
  }
 }
 function gauges(k,r){
  const base=r?seedFeelings(r):{friendship:0,rivalry:0,love:0},m=feelings.get(k);
  const friends=m?.friendship??base.friendship,romance=m?.love??base.love,rivals=m?.rivalry??base.rivalry;
  return {friendship:friends,rivalry:rivals,love:romance,
   enmity:m?.enmity??meter(Math.max(0,rivals-27)/2),familiarity:m?.familiarity??meter(r?Math.max(6,friends,romance,12+r.days*6):colleagues.has(k)?15:0),
   colleague:m?.colleague??(colleagues.has(k)?meter(24+Math.max(0,r?.score||0)*2):0)};
 }
 function relation(a,b){
  const k=edge(a,b),r=pairs.get(k);
  return {...gauges(k,r),status:r?.status||'inconnus',colleagueVenue:colleagues.get(k)||null};
 }
 function outlook(n,k,r,m){
  if(m.enmity>=30||m.rivalry>=40)return low.has(n.id)?'Préfère garder une certaine distance tant que le désaccord n’est pas réglé.':
    outgoing.has(n.id)?'Pourrait reprendre la discussion si les deux se sentent écoutés.':'Pourrait essayer de travailler malgré le désaccord, s’il y a une raison concrète.';
  if(activeStatus(r))return slow.has(n.id)?'Envisage de garder du temps à deux sans précipiter la suite.':
    'Aimerait trouver un autre moment à deux si l’envie est partagée.';
  if(m.friendship>=45)return outgoing.has(n.id)?'Pourrait proposer une activité ou reprendre la conversation à leur prochaine rencontre.':
    'Se sentirait probablement à l’aise de discuter à nouveau, s’ils se recroisent dans un moment calme.';
  if(colleagues.has(k))return m.colleague>=45?'Pourrait s’appuyer sur cette personne à un prochain quart.':'S’attend surtout à travailler avec cette personne si leurs horaires se recoupent.';
  return low.has(n.id)?'Ne chercherait pas encore à prolonger le contact sans raison précise.':'Pourrait reprendre contact s’ils ont quelque chose en commun.';
 }
 let revision=0,activeRomances=new Map();
 const activeStatus=r=>r.status==='couple'||r.status==='rendez-vous';
 function refreshPartners(){
  activeRomances=new Map();
  for(const [k,r]of pairs)if(activeStatus(r)){const [a,b]=k.split(':');activeRomances.set(a,{other:b,key:k,status:r.status});activeRomances.set(b,{other:a,key:k,status:r.status});}
 }
 refreshPartners();
 const available=n=>n?.age>=18&&!n.held&&!n.walking&&socialInterest(n)>=(slow.has(n.id)?24:36);
 function priority(a,b,{place,time}={}){
  const key=edge(a.id,b.id),pair=pairs.get(key),p=possibilities[key];
  if(!['work','meal','errand'].includes(a.plan.kind)&&!['work','meal','errand'].includes(b.plan.kind)){
   const quiet=Math.min(socialInterest(a),socialInterest(b));
   if(quiet<22&&!pair&&!p)return -30;
  }
  const isPartner=activeStatus(pair||{});
  const canGrow=p&&!activeRomances.has(a.id)&&!activeRomances.has(b.id)&&available(a)&&available(b);
  return Math.floor((socialInterest(a)+socialInterest(b)-92)/8)+(isPartner?12:canGrow?8:0)+(pair?.status==='proche'?3:0);
 }
 function vision(n){
  if(n.plan?.kind==='rest')return 'Dort. Les rencontres reprendront après son réveil.';
  if(n.plan?.kind==='hygiene'||n.held)return 'A besoin d’un moment à soi; le régisseur attend.';
  if(n.plan?.kind==='work')return 'Finit ce qu’il a à faire avant de s’arrêter.';
  if(n.hunger>80||n.energy<24||n.toilet>75)return 'A surtout besoin d’une pause; aucun rapprochement n’est proposé.';
  const a=socialInterest(n);
  return a>=64?'A envie de rencontrer du monde et de parler de quelque chose de concret.':a<32?'Préfère une pause tranquille, sauf avec une personne proche.':'Est disponible pour un échange, à son rythme.';
 }
 function scene(a,b,{place,minute}={}){
  const k=edge(a.id,b.id),state=pairs.get(k),interest=possibilities[k],day=daily(minute),site=locationName(place);
  const busy=[a,b].some(n=>['work','errand'].includes(n.plan.kind)||n.hunger>80||n.energy<24||n.toilet>75);
  if(!a.walking&&!b.walking&&!activeStatus(state||{})){
   const business=reports.scene(a,b,{place,minute});
   if(business)return business;
  }
  if(!groundedOnly&&initialNeighbours&&colleagues.has(k)&&place!=='street'&&a.plan.kind==='work'&&b.plan.kind==='work'&&a.plan.place===place&&b.plan.place===place&&
     !a.walking&&!b.walking&&!a.held&&!b.held&&a.energy>=24&&b.energy>=24&&a.hunger<=80&&b.hunger<=80&&a.toilet<=75&&b.toilet<=75&&state?.last!==day){
   const topic=workTopics[place]||'common',versions=handoffs[topic];
   const availableVersions=versions.length===1?[...versions,...handoffs.common]:versions;
   const pick=(day+Math.floor(minute/90)+stableCount(k))%availableVersions.length;
   return formatScene(extended?availableVersions[pick]:availableVersions[pick].slice(0,2),'bond','collègues',null,1);
  }
  if(busy||a.walking||b.walking)return null;
  if(state?.status==='couple'){
   if(extended&&state.last!==day&&relation(a.id,b.id).love>=58&&(!state.last||day%3!==1)){
    const history=sharedHistory[k];
    if(history&&(day+state.days)%2===1)return formatScene(history.lines,'bond','intimité',history.voices);
    return formatScene(coupleVariations[(day+state.days+a.id.length)%coupleVariations.length](meetingPlace(place)),'bond','confiance');
   }
   const variants=[
    ['Je t’ai gardé la place à côté de moi.','Merci. On reste cinq minutes de plus, avant de rentrer?'],
    ['Tu pensais passer par '+site+' après ton tour?','Oui. On y va ensemble après, si on a le temps.'],
    ['Ta tasse est de l’autre côté. J’ai laissé tomber l’idée de la ranger.','Merci. On se raconte la journée après deux gorgées.']
   ];
   return formatScene(extended?catchUps[(day+Math.floor(minute/100)+stableCount(k))%catchUps.length]:variants[(day+state.score)%variants.length],'bond','quotidien');
  }
  if(disputes[k]&&state?.last!==day&&(Math.floor(minute/50)+a.id.length+b.id.length)%3!==0){
   const voices=disagreementVoices[k];
   if(extended){
    const setup=disputeLead[k],detail=disputes[k];
    const end=state?.status==='rivalité'&&(day+state.days)%2?[
     'Je ne veux pas reprendre la chicane au même endroit. Est-ce qu’on peut au moins noter ce qu’on a vu, séparément?',
     'Oui. Je ne retire pas mon objection, mais je vais écouter la tienne au complet.'
    ]:[
     'Je ne demande pas que tu prennes mon avis pour le tien. Je veux seulement qu’on ne ferme pas la discussion tout de suite.',
     'D’accord. On garde les deux versions et on en reparle quand on aura pu vérifier.'
    ];
    return formatScene(place!=='street'&&(relation(a.id,b.id).rivalry>=25||state?.days>=4)?[...setup,...detail,...end]:[...setup,...detail],
     'rivalry','désaccord',voices,-1);
   }
   return formatScene(disputes[k],'rivalry','désaccord',voices,-1);
  }
  if(extended&&state?.status==='rivalité'&&state.last!==day&&place!=='street'&&socialInterest(a)>=35&&socialInterest(b)>=35){
   return formatScene([
    'Je repense à la dernière fois. J’ai continué de t’écouter comme si tout ce que tu disais était contre moi.',
    'Je me suis braqué aussi. C’était plus simple que d’admettre que j’avais pas compris ce que tu voulais protéger.',
    'Est-ce qu’on peut revenir au point où on n’était plus d’accord, sans repartir de zéro?',
    'Oui. Je peux entendre ta version sans promettre que je vais changer la mienne.'
   ],'repair','réconciliation');
  }
  if(extended&&!interest&&['proche','alliance'].includes(state?.status)&&state.last!==day&&place!=='street'&&relation(a.id,b.id).friendship>=38&&(day+state.days+a.id.length)%3===0){
   return formatScene(friendVariations[(Math.floor(day/2)+state.days+b.id.length)%friendVariations.length],'bond','amitié');
  }
  if(!interest||!available(a)||!available(b)||state?.change===day)return null;
  if(state?.status==='rendez-vous'&&day>=state.change+2&&state.score>=8){
   const proposal=['J’aime qu’on se garde du temps, même quand la ville nous tire ailleurs. Tu veux qu’on soit ensemble?','Oui. Et on se dit les choses quand on a besoin d’espace.'];
   return formatScene(extended?[...proposal,'Ça me soulage que tu le dises. Je veux pouvoir compter sur toi sans devoir tout vivre à deux.','C’est ce que je veux aussi. Rien ne nous oblige à avoir la même journée pour avoir envie de se retrouver.']:proposal,'couple','engagement');
  }
  if(['proche','alliance'].includes(state?.status)&&state.days>=(slow.has(a.id)||slow.has(b.id)?4:3)&&state.score>=6&&!activeRomances.has(a.id)&&!activeRomances.has(b.id)){
   const proposal=[interest[1],interest[2]];
   return formatScene(extended?[...proposal,'J’hésitais à le dire. J’aime ce qu’on a déjà et je ne veux pas te mettre de pression.','Je te le dis parce que j’en ai envie aussi. On choisit un moment qui nous convient et on verra le reste après.']:proposal,'rendez-vous','attirance');
  }
  if(place!=='street'&&interest&&state?.status==='rendez-vous'){
   const quiet=['Ça fait du bien de se retrouver sans rien devoir régler tout de suite.','Oui. On garde encore un moment juste pour nous.'];
   return formatScene(extended&&state.last!==day?[...quiet,'J’ai tendance à prévoir ma sortie quand ça devient important. Là, je n’ai pas envie de partir.','Alors reste. On n’a pas besoin de décider ce que ça veut dire maintenant.']:quiet,'bond','rapprochement');
  }
  return null;
 }
 function completed(a,b,{minute,reward,report,positive=true,disagreement=false,substantive=false,place='street',lines=[],mood}={}){
  if(!byId.has(a?.id)||!byId.has(b?.id)||a.id===b.id||!Number.isFinite(minute)||minute<0||minute>1e8)return;
  reports.complete(report,minute);
  const trade=reward==='transaction';
  if(!positive&&!disagreement&&!trade)return;
  const k=edge(a.id,b.id),day=daily(minute),at=Math.floor(minute),starter=pairs.get(k)||{days:0,last:0,score:0,status:'connaissance',change:0};
  const workplace=colleagues.has(k)&&a.plan?.kind==='work'&&b.plan?.kind==='work'&&a.plan?.place===place&&b.plan?.place===place;
  if(!(/^[a-z_]{1,40}$/).test(typeof place==='string'?place:''))place='street';
  const kind=disagreement?'conflit':reward==='repair'?'reconciliation':trade?'achat':workplace?'travail':
   reward==='couple'?'couple':reward==='rendez-vous'?'rendezvous':reward==='alliance'||reward==='prop'?'entraide':reward==='bond'?'amitie':'rencontre';
  const words=Array.isArray(lines)?lines.slice(0,6).map(normalizeLine).filter(Boolean).sort().join('|'):'';
  const fingerprint=stableCount(kind+'|'+place+'|'+words);
  const past=history.get(k)||[];
  if(past.at(-1)?.[0]>at)return;
  if(past.some(([when,,,sig])=>sig===fingerprint&&(words?daily(when)===day:at-when<30)))return;
  if(!pairs.has(k)&&pairs.size>=maxMemory){
   const droppable=[...pairs].find(([,m])=>m.status==='connaissance');if(!droppable)return;
   const id=droppable[0];pairs.delete(id);feelings.delete(id);history.delete(id);
  }
  const result={...starter},then=gauges(k,pairs.get(k)),now={...then};
  now.familiarity=meter(then.familiarity+(trade?1:substantive?4:2));
  if(workplace)now.colleague=meter(then.colleague+(disagreement?-4:substantive?6:3));
  if(disagreement){
   now.rivalry=meter(then.rivalry+(reward==='rivalry'?12:7));
   now.friendship=meter(then.friendship-(reward==='rivalry'?4:2));
   now.enmity=meter(then.enmity+(reward==='rivalry'||then.rivalry>=30?5:1));
   if(activeStatus(starter))now.love=meter(then.love-2);
  }else if(reward==='repair'){
   now.rivalry=meter(then.rivalry-12);now.enmity=meter(then.enmity-8);now.friendship=meter(then.friendship+5);
  }else if(!trade){
   now.friendship=meter(then.friendship+(reward==='alliance'?8:substantive||reward==='bond'?5:2));
   now.rivalry=meter(then.rivalry-(reward==='alliance'||reward==='bond'?4:1));
   now.enmity=meter(then.enmity-(reward==='alliance'||reward==='bond'?3:1));
   if(activeStatus(starter)&&(reward==='bond'||substantive&&!workplace))now.love=meter(then.love+4);
  }
  // Distinct days still pace labels/milestones; the bars above are immediate.
  if(!trade&&result.last!==day){
   result.days=Math.min(10000,result.days+1);result.score=Math.max(-12,Math.min(24,result.score+(disagreement?-2:2)));result.last=day;
  }
  if(result.status==='connaissance'&&result.days>=2&&result.score>=4){result.status='proche';result.change=day;}
  if(!activeStatus(starter)&&result.score<=-4&&result.days>=2){result.status='rivalité';result.change=day;}
  if(result.status==='rivalité'&&result.score>=2){result.status='connaissance';result.change=day;}
  if(reward==='alliance'&&!activeStatus(result)&&result.status!=='rivalité'&&result.score>=2){result.status='alliance';result.change=day;}
  if(reward==='rendez-vous'&&['proche','alliance'].includes(starter.status)&&possibilities[k]&&available(a)&&available(b)&&!activeRomances.has(a.id)&&!activeRomances.has(b.id)){result.status='rendez-vous';result.change=day;now.love=Math.max(40,now.love);}
  if(reward==='couple'&&starter.status==='rendez-vous'&&available(a)&&available(b)&&activeRomances.get(a.id)?.other===b.id){result.status='couple';result.change=day;now.love=Math.max(65,now.love);}
  const changes=dimensions.map(name=>now[name]-then[name]);
  const fact=kind==='couple'&&result.status!=='couple'||kind==='rendezvous'&&result.status!=='rendez-vous'?'amitie':kind;
  const example=Array.isArray(lines)?lines[disagreement?1:0]:null;
  const quote=String(typeof example==='string'?example:example?.text||'').replace(/\s+/g,' ').trim().slice(0,120);
  pairs.set(k,result);feelings.set(k,now);history.set(k,[...past,[at,place,fact,fingerprint,changes,...(quote?[quote]:[])]].slice(-historyLimit));revision++;
  if(result.status!==starter.status)refreshPartners();
 }
 function report(npc){
  const n=byId.get(npc);if(!n)return null;
  const links=[...pairs].filter(([k,r])=>k.split(':').includes(npc)&&(extended||r.status!=='connaissance'))
   .map(([k,r])=>{const id=k.split(':').find(x=>x!==npc),m=gauges(k,r);
     const past=(history.get(k)||[]).slice().reverse().map(([minute,place,kind,,d,quote])=>({
      minute,place,kind,note:historyKinds[kind],...(quote?{quote}:{}),delta:Object.fromEntries(dimensions.map((name,i)=>[name,d[i]]))
     }));
     return {id,name:byId.get(id).name,status:tags[r.status]||(colleagues.has(k)?'Collègues':'Connaissance'),
      colleagueVenue:colleagues.get(k)||null,since:r.change,days:r.days,score:r.score,...m,present:{...m},past,future:outlook(n,k,r,m)};})
   .sort((a,b)=>Math.max(b.love,b.friendship,b.rivalry,b.colleague)-Math.max(a.love,a.friendship,a.rivalry,a.colleague));
  return {dossiers:reports.report(npc),vision:vision(n),interest:socialInterest(n),links,
   romance:activeRomances.has(npc)?'Ce lien évolue au rythme des deux personnes.':Object.keys(possibilities).some(k=>k.split(':').includes(npc))?'Ouvert à se rapprocher si l’envie est mutuelle.':'Ne cherche pas de relation amoureuse.'};
 }
 return {vision,priority,scene,completed,report,relation,started:(a,b,{minute,report}={})=>reports.started(report,minute),
  get revision(){return revision+reports.revision;},
  snapshot:()=>({version:1,dossiers:reports.snapshot(),pairs:[...pairs].map(([k,r])=>[k,r.days,r.last,r.score,r.status,r.change]),...(feelings.size?{feelings:[...feelings].map(([k,r])=>[k,...dimensions.map(name=>gauges(k,pairs.get(k))[name])])}:{}),...(history.size?{history:[...history].map(([k,v])=>[k,v.map(([at,place,kind,sig,d,...extra])=>[at,place,kind,sig,[...d],...extra])])}:{})})};
}
