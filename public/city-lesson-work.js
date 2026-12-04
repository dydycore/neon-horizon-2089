// Versioned exercise data: archived work is reconstructed from the immutable
// workbook revision and numeric inputs, not from NPC dialogue or an API.
export const WORKBOOK_VERSION=2;
export const TERMINAL_WORKBOOK=3;
export const ADAPTED_WORKBOOK=4;
export const MENTOR_LEARNING=Object.freeze({
 access:Object.freeze({insight:'Le participant a retenu le segment le plus visible et oublié le virage.',nextTime:'Demander quel endroit du trajet a été mesuré avant de montrer le gabarit.',warmup:'Avant les chiffres : où, exactement, doit-on prendre la mesure sur ce trajet ?'}),
 archive:Object.freeze({insight:'Le participant a confondu une unité identique avec une période de mesure identique.',nextTime:'Faire lire la durée de collecte sur chaque fiche avant de parler de moyenne.',warmup:'Avant de calculer, lis à voix haute la durée de collecte sur chaque fiche.'}),
 repair:Object.freeze({insight:'Le participant a voulu remplacer la maquette avant d’isoler le cordon.',nextTime:'Faire nommer la seule pièce changée entre les deux essais avant de corriger.',warmup:'Avant de conclure, nomme la seule pièce qu’on change entre les deux essais.'})
});
export const WORKBOOK=Object.freeze({
 access:{goal:'Vérifier qu’une passerelle reste accessible jusque dans le virage.',prerequisite:'Savoir lire les longueurs sur un plan.',materials:'Plan-école, ruban gradué, gabarit de chariot.',price:0,artifact:'Fiche de dégagement'},
 archive:{goal:'Comparer seulement les relevés qui mesurent le même phénomène à la même échelle.',prerequisite:'Savoir lire une date et une unité.',materials:'Trois fiches d’archives anonymisées et un registre.',price:0,artifact:'Fiche de comparaison'},
 repair:{goal:'Isoler un connecteur défaillant sans remplacer une pièce intacte.',prerequisite:'Savoir débrancher une maquette sur le banc scolaire.',materials:'Banc basse tension fictif, deux cordons et un module témoin.',price:0,artifact:'Fiche de diagnostic'}
});
const stages=['objectif','question','explication','exemple','exercice','erreur','reformulation','correction','nouvel essai','test','réponse','vérification'];
export const LESSON_STEPS=stages.length;
const bound=(value,n)=>((value%n)+n)%n;
function workbook(module,seed,version){
 const q=bound(seed,5),b=bound(seed,2);
 if(module==='access'){
  const straight=136+q*4, turn=76+q*4, minimum=100+b*5, independent=114+q*3;
  return {
   lesson:'Sur une courbe, il faut relever le dégagement le plus faible sur toute la trajectoire, pas seulement sur le segment droit. Le gabarit doit pouvoir tourner.',
   example:'Cas témoin : un passage de 130 cm en ligne droite tombe à 85 cm au virage. Avec un gabarit de 100 cm, le plan échoue de 15 cm.',
   prompt:`Mesure fictive : ${straight} cm en ligne droite, ${turn} cm au virage. Le gabarit demande ${minimum} cm. Peut-il passer ?`,
   first:{basis:straight,decision:1}, firstText:`Il passe : je lis ${straight} cm et c’est supérieur à ${minimum} cm.`,
   check:x=>x.basis===turn&&x.decision===Number(turn>=minimum),
   fix:'Ne garde que la plus petite des deux largeurs : c’est elle qui détermine si le chariot peut finir son virage.',
   corrected:{basis:turn,decision:Number(turn>=minimum)}, correctedText:`Au virage il reste ${turn} cm. Il manque ${minimum-turn} cm. Je marque ce point sur le plan, sans valider le passage.`,
   test:`Nouveau tracé : 133 cm sur le segment droit, ${independent} cm au virage, même gabarit de ${minimum} cm. Note la largeur décisive et le verdict.`,
   exam:{basis:independent,decision:Number(independent>=minimum)}, examText:`La mesure décisive est ${independent} cm : le gabarit de ${minimum} cm peut passer. J’ai noté les deux mesures, pas seulement le verdict.`,
   verify:x=>x.basis===independent&&x.decision===Number(independent>=minimum),
   report:`Dégagement vérifié : ${independent} cm au virage; marge de ${independent-minimum} cm.`
  };
 }
 if(module==='archive'){
  const year=2074+q,a=11+q,c=17+q, exA=24+q,exB=30+q,average=(a+c)/2,exAverage=(exA+exB)/2;
  return {
   lesson:'Note l’unité, le lieu et la période avant de combiner des mesures. La durée de collecte fait partie de la donnée.',
   example:'Deux hauteurs moyennes annuelles du même quai, 12 et 16 cm, donnent 14 cm. Un maximum de la seule semaine d’avril n’entre pas dans ce calcul.',
   prompt:`Au même quai : A et C sont des moyennes annuelles de ${year} de ${a} et ${c} cm. B donne un maximum hebdomadaire de 90 cm. Que combines-tu ?`,
   first:{basis:7,decision:(a+90+c)/3},firstText:'Je combine A, B et C. Ce sont des centimètres dans les trois fiches.',
   check:x=>x.basis===5&&x.decision===average,fix:'Garde A et C. B est un maximum hebdomadaire : l’unité est la même, mais pas la mesure ni la période.',
   corrected:{basis:5,decision:average},correctedText:`Je garde A et C; la moyenne fait ${average} cm. Je classe B à part et j’écris pourquoi.`,
   test:`Sur un autre quai, D et E sont des moyennes annuelles comparables de ${exA} et ${exB} cm. F est une pointe horaire de 80 cm. Calcule le résultat et cite les sources.`,
   exam:{basis:3,decision:exAverage},examText:`D et E seulement, pour une moyenne de ${exAverage} cm. F reste au registre, mais ne fait pas partie du calcul.`,
   verify:x=>x.basis===3&&x.decision===(exA+exB)/2,report:`Comparaison vérifiée : D et E, moyenne ${exAverage} cm. F exclue (pointe horaire).`
  };
 }
 if(module==='repair'){
  const suspect=b?'vert':'cuivre', other=b?'cuivre':'vert';
  const independentlyCord=version>=2&&b===1;
  return {
   lesson:'Sur ce banc fictif le connecteur et la pièce se testent séparément. Essaie d’abord la même pièce avec un cordon témoin, puis inverse pour voir si la panne se déplace.',
   example:'Si la même lampe s’allume dès qu’on lui donne le cordon témoin, jeter la lampe serait une erreur. Confirme ensuite que le défaut suit le cordon suspect.',
   prompt:`La maquette s’éteint avec le cordon ${suspect}. Avec le cordon témoin ${other} et la même pièce, elle fonctionne. Quelle pièce retires-tu du service ?`,
   first:{basis:0,decision:0},firstText:'Je commande une nouvelle maquette; elle s’éteint avec le premier montage.',
   check:x=>x.basis===1&&x.decision===1,fix:'Tu as déjà prouvé que la même maquette marche avec un autre cordon. Inverse les cordons sur les deux montages et vérifie que le défaut suit le cordon.',
   corrected:{basis:1,decision:1},correctedText:`Le défaut suit le cordon ${suspect} sur les deux montages. Je retire ce cordon du banc et garde la maquette.`,
   test:independentlyCord?'Sur une nouvelle lampe, une première fiche annonce que la lampe est défectueuse. La lampe et le témoin s’allument avec le cordon bleu, mais aucun avec le violet. Quel élément retires-tu du service ?':'Deux autres cordons allument le témoin; la pièce à diagnostiquer ne s’allume avec aucun des deux. Où est la panne et quelle preuve retiens-tu ?',
   exam:independentlyCord?{basis:3,decision:1}:{basis:2,decision:2},examText:independentlyCord?'Le défaut suit le câble violet avec les deux lampes. Je mets le violet à l’écart. Le bleu confirme que les lampes fonctionnent.':'Cette fois les deux cordons font fonctionner le témoin. La panne reste avec la pièce à diagnostiquer sur les deux montages; je retire la pièce, pas les cordons.',
   verify:x=>independentlyCord?x.basis===3&&x.decision===1:x.basis===2&&x.decision===2,report:independentlyCord?'Diagnostic vérifié : les deux lampes fonctionnent avec le bleu; défaut isolé au violet.':'Diagnostic vérifié : le défaut suit la pièce sur les deux montages; les deux cordons font fonctionner le témoin.'
  };
 }
 return null;
}
export function lessonCase(module,seed,version=WORKBOOK_VERSION){return module==='repair'?(version>=2?bound(seed,2):0):bound(seed,5);}
export function lessonEvidence(module,seed,count=LESSON_STEPS,{examReady=true,version=WORKBOOK_VERSION}={}){
 const w=workbook(module,seed,version);if(!w)return null;
 const submitted=examReady?w.exam:w.first;
 const firstPassed=w.check(w.first),retryPassed=w.check(w.corrected),examPassed=examReady&&w.verify(submitted);
 const transcript=[
 ['mentor',version===ADAPTED_WORKBOOK?MENTOR_LEARNING[module].warmup:WORKBOOK[module].goal],
 ['learner',version===TERMINAL_WORKBOOK?'Je lis la méthode avant de choisir ma réponse.':'Qu’est-ce qui compte le plus pour décider ? J’aimerais être sûr de la méthode.'],
 ['mentor',w.lesson],['mentor',w.example],['mentor',w.prompt],
 ['learner',w.firstText],
 ['learner',version===TERMINAL_WORKBOOK?'Je relis le retour affiché pour comprendre mon erreur.':'Est-ce que tu peux reformuler avec ce que je viens de faire ? Je veux voir où mon raisonnement dérape.'],
 ['mentor',(firstPassed?'C’est juste. ':'Pas encore. ')+w.fix],
 ['learner',w.correctedText],['mentor',w.test],['learner',examReady?w.examText:'J’ai perdu le fil. J’ai repris la première réponse au lieu d’examiner les nouvelles données.'],
 ['mentor',(examPassed&&retryPassed?'Vérification réussie sans aide. ':(version===TERMINAL_WORKBOOK?'Vérification non réussie. Nouvel exercice disponible après une pause. ':'Vérification non réussie : je te propose une pause et un nouvel essai sur un autre cas. '))+(examPassed?w.report:'Aucune attestation délivrée.')]
 ].slice(0,count).map(([role,text],i)=>({role,text,stage:stages[i]}));
 return {transcript,artifact:count>=LESSON_STEPS?{title:WORKBOOK[module].artifact,result:examPassed?w.report:'Aucune attestation délivrée; nouvel essai nécessaire.',firstPassed,retryPassed,examPassed,first:{...w.first},corrected:{...w.corrected},independent:{...submitted}}:null,verified:count>=LESSON_STEPS&&retryPassed&&examPassed};
}
