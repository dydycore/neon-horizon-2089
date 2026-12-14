import {marksPrivateAside} from '../world-observation.mjs';
// A resident hears claims from people in the same actual scene. These are
// attributed memories, not universal facts and never the player's chat log.
const MAX_ROWS=6,MAX=1e8;
const topics=[
 ['porte_cles',/\bporte[ -]?cles?\b/, 'le porte-clés', 'Revenir sur le porte-clés sans supposer qu’il a été trouvé.'],
 ['valise',/\b(?:valise|sac a dos)\b/, 'la valise ou le sac', 'Vérifier de quel sac il s’agissait.'],
 ['portefeuille',/\b(?:portefeuille|porte.monnaie)\b/, 'le portefeuille', 'Vérifier à qui il pourrait appartenir sans supposer qu’il a été trouvé.'],
 ['bracelet',/\bbracelet\b/, 'le bracelet', 'Vérifier de quel bracelet il s’agissait.'],
 ['objets',/\bobjets? (?:abandonn|perdu|trouv)/, 'les objets perdus ou abandonnés', 'Ne pas confondre le sujet de l’échange avec une trouvaille.'],
 ['loisir',/\b(?:passion|loisir|peindre|fresque|courir|danser|cinema|parfum|photo|jardin)\w*\b/, 'un loisir ou une passion', 'En reparler si le sujet revient naturellement.'],
 ['releve',/relev|registre|source|mesur|version/, 'le relevé', 'Recouper le relevé avant de le répéter.'],
 ['trajet',/passerelle|detour|rame|quai|tram|trajet|traversee|horaire|borne/, 'le trajet', 'Vérifier le trajet la prochaine fois qu’il faut passer par là.'],
 ['repas',/pain|soupe|frigo|portion|repas|tasse|bouillon|comptoir/, 'les provisions et le repas', 'Repenser aux provisions avant le prochain repas.'],
 ['outil',/repar|outil|lampe|plateau|vis|poignee|piece|appareil|cable/, 'le matériel', 'Ne pas modifier le matériel sans savoir ce qui pose problème.'],
 ['quart',/quart|formation|travail|poste|service/, 'le travail', 'Revenir sur la question quand il y aura le temps.'],
 ['social',/coin|silence|chaise|invitation|forc|danser|conversation|meme table|oblige.*parler/, 'un choix ensemble', 'Vérifier le compromis avant de le répéter.']
];
const byTopic=new Map(topics.map(t=>[t[0],t]));
const day=m=>Math.floor(m/1440);
const clean=t=>String(t||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
// A callback is warranted only when a remembered claim has a subject and a
// decision the pair can really make right now. These are verbal agreements, not
// claims that a repair, trip or purchase happened off-screen.
const cases=[
 [/plateau.*(pench|gauche)|(?:table|bord).*(pench|instable).*(plateau|tasse)/, 'au plateau qui penche',
  'C’était en le posant à gauche. On garde ce bord libre pour le service, sans dire que la table est réparée.',
  'Compris. Les tasses vont au milieu. On n’a pas besoin de déplacer toute la table.',
  'Ils décident de laisser le bord gauche libre et de mettre les tasses au milieu.'],
 [/plateau.*bleu|bleu.*plateau/, 'au plateau bleu',
  'Demande-moi avant de le faire glisser : il peut y avoir une tasse sur le bord. Autrement, laisse-le où il est.',
  'D’accord. On ne déplace rien pendant qu’il y a une tasse dessus.',
  'Ils décident de laisser le plateau en place tant qu’il sert.'],
 [/plateau.*orange|orange.*plateau/, 'au plateau orange',
  'Le but, c’est de dégager le centre de la table. S’il reste assez de place pour servir, on ne touche à rien.',
  'D’accord. On garde le centre libre sans déplacer le plateau pour rien.',
  'Ils décident de garder le centre libre et de ne rien déplacer si le service a assez de place.'],
 [/lampe.*(fil|cable|borne|contact)|(?:borne|fil|cable|contact).*lampe/, 'à la lampe et à son fil',
  'Ce que j’ai vu, c’est que la lampe réagissait au fil. Ça ne dit pas encore quelle pièce est en cause.',
  'Alors je ne jette ni la lampe ni le fil. On garde ce symptôme pour savoir quoi faire contrôler.',
  'Ils distinguent la réaction au fil d’un diagnostic et décident de ne remplacer aucune pièce sur cette seule observation.'],
 [/piece.*sans etiquette|(?:etiquette|diametre).*(?:piece|bac cuivre)/, 'à la pièce sans étiquette',
  'On ne connaît pas sa taille. Ne la mets pas avec le cuivre certifié tant que le diamètre n’est pas confirmé.',
  'D’accord. Elle reste séparée des pièces prêtes.',
  'Ils décident de laisser la pièce sans étiquette à part.'],
 [/releve.*quai|quai.*releve|(?:deuxieme heure|heure.*depart).*(quai|releve)/, 'au relevé du quai',
  'L’heure sur mon relevé est une observation, pas une heure de départ annoncée. Je ne peux pas la donner comme horaire.',
  'Alors je la garde à part et je ne m’en sers pas pour annoncer le prochain départ.',
  'Ils décident de garder l’heure comme observation, sans la confondre avec l’horaire annoncé.'],
 [/fleche.*(quai|rame)|(?:quai|rame).*fleche/, 'à la flèche du quai',
  'La flèche peut être en retard. Pour le numéro du quai, fie-toi au numéro fixe, pas à la flèche.',
  'C’est clair. Je me fie au numéro fixe pour choisir mon quai.',
  'Ils décident de se fier au numéro fixe du quai, pas à la flèche.'],
 [/passerelle.*(virage|large)|(?:virage|chariot).*passerelle/, 'à la passerelle et à la rampe',
  'Le risque, c’est le virage en hauteur avec quelque chose de large. Sans chargement, je ne dis pas que la passerelle est fermée.',
  'On est d’accord : avec le chariot, je reste au sol. À pied, je n’ai pas besoin de faire le détour.',
  'Ils choisissent le trajet au sol pour un chargement large, sans supposer la passerelle fermée.'],
 [/deux.*(?:cartouch|fiche|version).*(?:meme titre|differ|separ|source|contradi)|(?:version|correction).*(?:pas date|non date)/, 'aux versions du dossier',
  'On ne sait pas laquelle doit remplacer l’autre. Si on garde les deux et leurs sources, on évite de perdre le désaccord.',
  'Je ne les fusionne pas. Deux versions séparées, chacune avec sa source.',
  'Ils décident de garder les versions séparées et de conserver leurs sources.'],
 [/trait bleu|sachet.*(?:bleu.*ombre|ombre.*bleu)/, 'au sachet à mettre à l’ombre',
  'Le repère, c’est le trait bleu. Deux sachets peuvent avoir la même couleur sans demander le même rangement.',
  'Compris. Je regarde le trait, pas juste la couleur du sachet.',
  'Ils retiennent le trait bleu comme repère de rangement.'],
 [/tasses?.*ebrech|ebrech.*tasses?/, 'aux tasses mises à part',
  'Ce bac est pour les tasses à vérifier, pas celles qu’on remet en service. Autant le laisser séparé de la vaisselle propre.',
  'D’accord. On ne ressert pas avec ces tasses tant qu’on ne les a pas regardées.',
  'Ils décident de conserver les tasses à vérifier dans un bac séparé.'],
 [/(?:ardoise|gard|bord|comptoir).*(?:deuxieme.*tasse|deux.*tasses)|(?:deuxieme.*tasse|deux.*tasses).*(?:ardoise|gard|bord|comptoir)/, 'à la deuxième tasse',
  'Je parlais de la deuxième tasse de tout à l’heure. Pas besoin d’en préparer une autre maintenant.',
  'Parfait. On ne commande rien de plus pour la remplacer.',
  'Ils conviennent qu’il n’y a pas de nouvelle commande à faire.'],
 [/(?:refuge.*(?:manger|repas|portion)|(?:repas|portion).*refuge)/, 'au repas du refuge',
  'C’est une option quand tu n’as rien à préparer. Je ne sais pas si le refuge sert encore à cette heure-ci.',
  'Alors je ne compte pas dessus sans regarder les heures d’ouverture.',
  'Ils retiennent le refuge comme option, sans supposer qu’il est ouvert.'],
 [/meme table.*oblige.*parler/, 'à la table où on peut rester sans parler',
  'C’était mon idée : on peut partager un endroit sans décider à la place de quelqu’un s’il veut de la compagnie.',
  'Oui, je vais demander avant d’engager la conversation, plutôt que de prendre sa présence pour une invitation.',
  'Ils retiennent qu’une place partagée ne crée pas d’obligation de parler.']
];
const questions=[
 'On déplace toute la table, ou on change juste où on pose les tasses?',
 'Faut-il faire glisser le plateau encore une fois, même si on a de la place?',
 'Tu voulais bouger le plateau de nouveau, ou juste garder de la place au milieu?',
 'Tu pensais que le fil était à remplacer, ou seulement que la lumière changeait quand tu le bougeais?',
 'Est-ce qu’elle va avec les pièces prêtes, ou on la laisse à part?',
 'Est-ce une heure de départ que je peux annoncer, ou une heure relevée sur place?',
 'Pour choisir mon quai, je peux me fier à la flèche ou je dois regarder le numéro fixe?',
 'Le problème oblige tout le monde à passer par le bas, ou seulement le monde avec un chargement large?',
 'Est-ce qu’on remplace la première version, ou on garde les deux avec leur source?',
 'Je regarde la couleur du sachet ou la petite ligne bleue pour le rangement?',
 'Le bac, c’est pour les tasses à laver ou celles à vérifier?',
 'Il faut en préparer une autre, ou c’était juste la tasse déjà sur le comptoir?',
 'Je peux compter sur un repas du refuge tout de suite, ou il faut vérifier les heures?'
];
const reasons=[
 'Je ne veux pas déplacer un meuble si une petite précaution suffit.',
 'Je veux éviter que quelqu’un renverse une tasse en aidant.',
 'Je ne veux pas compliquer le prochain service.',
 'Je préfère éviter un achat si on n’a pas identifié la panne.',
 'Je ne veux pas mélanger une pièce douteuse aux pièces prêtes.',
 'Je ne veux pas envoyer quelqu’un au quai à la mauvaise heure.',
 'Il suffit d’un repère que je peux lire sans attendre.',
 'Un détour de plus avec le chariot, ça paraît dans la journée.',
 'Je ne veux pas faire disparaître une version parce qu’elle ne colle pas.',
 'J’ai confondu deux emballages une fois de trop.',
 'Je ne veux pas remettre une tasse abîmée au service.',
 'Je veux éviter une commande et une tasse de trop.',
 'Je veux prévoir un repas sans arriver devant une porte fermée.'
];
const caseIdFor=text=>cases.findIndex(([pattern])=>pattern.test(clean(text)));
const resolutionFor=e=>Number.isInteger(e.caseId)?cases[e.caseId]||null:cases[caseIdFor(e.text)]||null;
const labelFor=(topic,caseId)=>cases[caseId]?.[1].replace(/^(?:à |au |aux )/,'')||byTopic.get(topic)?.[2];
function compactMemory(entry){
 const caseId=entry.caseId??caseIdFor(entry.text);
 return {...entry,text:'Sujet : '+labelFor(entry.topic,caseId),...(caseId>=0?{caseId}:{})};
}
const integer=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
export function validateCityMemory(saved,known){
 if(!saved||Object.keys(saved).sort().join(',')!=='memories,version'||saved.version!==1||!saved.memories||
 typeof saved.memories!=='object'||Array.isArray(saved.memories)||Object.keys(saved.memories).length>52)return false;
 return Object.entries(saved.memories).every(([id,entries])=>known(id)&&Array.isArray(entries)&&entries.length<=MAX_ROWS&&
 entries.every(e=>e&&Object.keys(e).every(k=>['minute','place','recalled','source','text','topic','resolution','caseId','perspective'].includes(k))&&
 (!Object.hasOwn(e,'caseId')||integer(e.caseId,0,cases.length-1))&&(!Object.hasOwn(e,'perspective')||e.perspective==='said')&&known(e.source)&&e.source!==id&&
 integer(e.minute,0,MAX)&&typeof e.place==='string'&&/^[a-z_]{1,40}$/.test(e.place)&&
 byTopic.has(e.topic)&&typeof e.text==='string'&&e.text.length>=8&&e.text.length<=165&&
 (e.recalled===null||integer(e.recalled,e.minute,MAX))&&(!Object.hasOwn(e,'resolution')||e.recalled!==null&&typeof e.resolution==='string'&&e.resolution.length>0&&e.resolution.length<=155)));
}
export function createCityMemory({residents=[],saved}={}){
 const known=new Set(residents.map(n=>n.id)),check=id=>known.has(id);
 const restore=validateCityMemory(saved,check)?saved:null;
 const memories=new Map(Object.entries(restore?.memories||{}).map(([id,rows])=>[id,rows.map(compactMemory)]));
 let revision=0;
 function remember(line,{minute,place,importantOnly=false,said=false}={}){
  const id=said?line?.speakerId:line?.listenerId,source=said?line?.listenerId:line?.speakerId;
  const text=typeof line?.text==='string'?line.text.trim():'';
  if(!check(id)||!check(source)||id===source||marksPrivateAside(text)||text.length<15||text.length>165||!Number.isFinite(minute)||!(/^[a-z_]{1,40}$/.test(place||'')))return false;
  const normalized=clean(text),topic=topics.find(([,pattern])=>pattern.test(normalized))?.[0],caseId=caseIdFor(text);
  if(!topic||importantOnly&&caseId<0||/[?？]\s*$/.test(text)&&!['porte_cles','valise','portefeuille','bracelet','objets'].includes(topic))return false;
  const rows=memories.get(id)||[],stamp=Math.max(0,Math.min(MAX,Math.floor(minute)));
  const entry=compactMemory({source,text,topic,minute:stamp,place,recalled:null,...(said?{perspective:'said'}:{})});
  if(rows.some(e=>e.source===source&&e.text===entry.text&&e.perspective===entry.perspective&&e.place===place&&day(e.minute)===day(stamp)))return false;
  memories.set(id,[...rows,entry].slice(-MAX_ROWS));revision++;return true;
 }
 function hear(line,context){return remember(line,context);}
 function said(line,context){return remember(line,{...context,said:true});}
 function scene(a,b,{minute,place,relationship,minAge=20}={}){
  if(!a||!b||a.walking||b.walking||a.held||b.held||a.busy||b.busy||a.energy<24||b.energy<24||a.hunger>78||b.hunger>78||
     a.plan?.kind==='work'||b.plan?.kind==='work'||!Number.isFinite(minute))return null;
  if(minAge>=20&&Math.floor(minute/45)%2!==0)return null;
  for(const [n,other] of [[a,b],[b,a]]){
   const e=(memories.get(n.id)||[]).slice().reverse().find(m=>m.source===other.id&&m.perspective!=='said'&&m.recalled===null&&m.place===place&&minute-m.minute>=minAge&&minute-m.minute<=2880&&resolutionFor(m));
   if(!e)continue;
   const resolved=resolutionFor(e),[,subject,answer,decision]=resolved,caseIndex=cases.indexOf(resolved);
   // The shared subject is recalled; no copy of the earlier line survives.
   const lines=[
    'Je repensais '+subject+'.',
    'Oui, je me souviens qu’on en a parlé.',
    questions[caseIndex]||'Donc si la personne s’assoit près de nous, on lui laisse le choix de participer ?',
    answer,decision
   ];
   const thoughts=[
    reasons[caseIndex]||'Je veux garder la différence entre être accueilli et être obligé de parler.',
    caseIndex%2?'Je peux rappeler ce que j’ai effectivement remarqué.':'Je n’ai pas envie que ça devienne plus compliqué que nécessaire.',
    caseIndex%3===0?'Je préfère une réponse claire pour la suite.':'J’aimerais ne pas continuer à hésiter là-dessus.',
    caseIndex%2?'Je peux répondre à ça sans inventer le reste.':'Il vaut mieux dire exactement ce que l’on sait.',
    caseIndex%3===0?'D’accord, je n’ai pas besoin de revenir sur le sujet encore une fois.':'Cette décision me suffit pour le moment.'
   ];
   return {lines:lines.map((text,i)=>({text,speakerId:i%2?other.id:n.id,listenerId:i%2?n.id:other.id})),delta:1,
    thoughts,memory:{id:n.id,source:other.id,minute:e.minute,text:e.text,place:e.place}};
  }
  return null;
 }
 function complete(key,minute){
  const e=key&&(memories.get(key.id)||[]).find(m=>m.source===key.source&&m.minute===key.minute&&m.text===key.text&&
    m.place===key.place&&m.perspective!=='said'&&m.recalled===null);
  const result=e&&resolutionFor(e);
  if(e&&result&&Number.isFinite(minute)&&minute>=e.minute){e.recalled=Math.floor(Math.min(MAX,minute));e.resolution=result[4];revision++;}

 }
 function forgetAside({people,place,since}={}){
  if(!Array.isArray(people)||!people.every(check)||!Number.isInteger(since))return;
  const involved=new Set(people);
  for(const id of involved){
   const rows=memories.get(id);if(!rows)continue;
   const kept=rows.filter(r=>!involved.has(r.source)||r.place!==place||r.minute<since);
   if(kept.length!==rows.length){memories.set(id,kept);revision++;}
  }
 }
 function subjects(id,{minute,publicPlace,partner}={}){
  const rows=(memories.get(id)||[]).slice().reverse().filter(e=>publicPlace(e.place)&&e.minute<=minute&&minute-e.minute<=2880&&(!partner||partner===e.source));
  const distinct=new Set();
  return rows.flatMap(e=>{
   const summary=labelFor(e.topic,e.caseId),key=e.source+':'+summary;
   if(!summary||distinct.has(key))return [];
   distinct.add(key);
   return [{partner:e.source,place:e.place,minute:e.minute,subject:summary}];
  }).slice(0,3);
 }
 function objectRecall(id,topic,minute,publicPlace){
  const map={keyring:'porte_cles',bag:'valise',wallet:'portefeuille',bracelet:'bracelet',found_object:'objets'};
  if(!Object.hasOwn(map,topic))return null;
  const rows=(memories.get(id)||[]).slice().reverse().filter(e=>e.perspective==='said'&&publicPlace(e.place)&&e.minute<=minute&&minute-e.minute<=2880);
  const exact=rows.find(e=>e.topic===map[topic]),found=exact||rows.find(e=>e.topic==='objets');
  return found?{topic,match:exact?'exact':'general',partner:found.source,place:found.place,minute:found.minute}:null;
 }
 function report(id){
  const rows=(memories.get(id)||[]).slice().reverse();
  const pending=rows.find(e=>e.perspective!=='said'&&e.recalled===null&&resolutionFor(e));
  return {entries:rows.map(e=>({...e,subject:resolutionFor(e)?.[1].replace(/^(?:à |au |aux )/,'')||byTopic.get(e.topic)[2]})),
   want:pending?byTopic.get(pending.topic)[3]:null};
 }
 return Object.freeze({hear,said,subjects,objectRecall,scene,complete,report,forgetAside,get revision(){return revision;},
 snapshot:()=>({version:1,memories:Object.fromEntries([...memories].map(([id,rows])=>[id,rows.map(e=>({...e}))]))})});
}
