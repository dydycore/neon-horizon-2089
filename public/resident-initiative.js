// Personal projects evolve from evidence. Dialogue never grants resources or
// applies an action: only a completed consultation and a later trial can do so.
const fields=Object.freeze({
 atelier:['la solidité de la fixation','un gabarit démontable','La première fixation tient à vide, pas quand on la sollicite.','As-tu une façon de tester la fixation sous charge sans acheter de matériel ?','Essaie le gabarit de récupération, puis vérifie s’il se démonte sous la même charge.','Le gabarit tient sous la charge d’essai et reste démontable.'],
 jardin:['l’humidité sous la surface','une mesure en profondeur','La surface sèche ne dit rien sur l’eau retenue plus bas.','À quelle profondeur est-ce que tu vérifies la terre avant d’arroser ?','Compare les bacs à la profondeur des racines avant de sortir l’arrosoir.','La comparaison en profondeur confirme quel bac a besoin d’eau.'],
 gare:['l’heure réelle du passage','un relevé à deux colonnes','Les heures prévues et observées se mélangent sur le relevé.','Comment tu notes un retard sans qu’on le prenne pour un nouvel horaire ?','Garde une colonne pour l’heure annoncée et une autre pour ce que tu observes sur le quai.','Le second relevé sépare correctement les deux heures.'],
 place:['les passages les plus étroits','un parcours d’essai','Le premier parcours laisse trop peu de place quand on se croise.','Tu regarderais quoi avant d’inviter les gens à emprunter ce passage ?','Mesure le point le plus étroit et essaie le parcours dans les deux sens.','Le nouveau parcours d’essai évite le point de croisement trop étroit.'],
 archives:['la provenance des deux versions','un index par origine','Le classement par titre mélange deux sources différentes.','Comment tu fais pour garder deux versions sans perdre la trace de leur source ?','Inscris la date et la provenance sur deux fiches, sans écraser la version précédente.','Les deux versions restent consultables et leurs sources sont distinctes.'],
 cafe:['les portions qui restent','une fiche de service','Le premier comptage ne distingue pas les portions servies de celles qui restent.','Si mon compte ne colle pas en fin de service, tu reprendrais quoi en premier ?','Sépare une portion préparée d’une portion servie avant de recompter.','Le second comptage distingue les portions préparées, servies et restantes.'],
 observatoire:['le réglage de référence','une comparaison à réglage égal','Même sans changement dehors, les deux mesures ne sont pas prises avec le même réglage.','Qu’est-ce que tu figerais comme réglage pour comparer ces deux mesures ?','Prends les deux mesures avec le même angle et la même référence, puis note le réglage exact.','Les deux mesures deviennent comparables quand le réglage est tenu fixe.'],
 fabrique:['le courant au démarrage','un test par composant','Le prototype s’arrête, mais le premier essai ne montre pas quel composant décroche.','Quand un prototype coupe au démarrage, par quel composant tu commencerais ?','Débranche les modules secondaires et vérifie l’alimentation avant de les rebrancher un à un.','Le test isole le module en cause sans acheter une pièce à l’aveugle.'],
 galerie:['le contraste dans la pénombre','un essai à deux lumières','Le détail visible à la table disparaît quand l’éclairage de la salle baisse.','Tu ferais quel essai pour éviter qu’un détail disparaisse quand les lumières baissent ?','Teste le même détail à deux intensités et compare depuis la place du public.','Le détail retenu reste lisible dans les deux ambiances d’essai.'],
 marche:['la lisibilité des étiquettes','un contrôle sans repère de couleur','Le premier tri repose sur deux couleurs trop semblables.','Si deux paquets se ressemblent, quel repère ajouterais-tu pour éviter une confusion ?','Ajoute un repère lisible sans couleur, puis essaie le tri sans regarder l’ancien code.','Les deux paquets d’essai sont distingués même sans leur couleur.'],
});
const materialBudgets={atelier:5,fabrique:6,galerie:4};
export const RESIDENT_FIELDS=Object.freeze(Object.keys(fields));
const peers=Object.freeze({atelier:['fabrique'],jardin:['observatoire'],gare:['observatoire','atelier'],place:['atelier','gare'],archives:['galerie'],cafe:['marche'],observatoire:['gare','jardin'],fabrique:['atelier'],galerie:['observatoire','archives'],marche:['cafe','archives']});
const stages=['goal','tested','blocked','advised','adapted','verified'];
const spec=(id,profiles)=>profiles?.[id]&&Object.hasOwn(fields,profiles[id].work)?fields[profiles[id].work]:null;
const idOk=x=>typeof x==='string'&&/^[a-z_]{1,40}$/.test(x);
const resourcesOk=n=>n?.energy>=24&&n.hunger<=80&&(n.toilet??0)<78&&!n.held&&!n.sleeping&&!n.busy;
const idle=n=>resourcesOk(n)&&n.plan&&!n.walking&&!n.route?.length&&!['rest','hygiene','sleep'].includes(n.plan.kind);
const sameRecord=(r,k)=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).sort().join(',')===k;
export function validateResidentInitiatives(saved,known){
 if(!sameRecord(saved,'rows,version')||saved.version!==1||!Array.isArray(saved.rows)||saved.rows.length>52*stages.length)return false;
 const last=new Map();
 for(const r of saved.rows){
  if(!sameRecord(r,'actor,minute,partner,place,stage')||!known(r.actor)||!idOk(r.place)||!Number.isInteger(r.minute)||r.minute<0||r.minute>1e8)return false;
  const prev=last.get(r.actor),i=prev?stages.indexOf(prev.stage)+1:0;
  if(i>=stages.length||r.stage!==stages[i]||prev&&r.minute<=prev.minute)return false;
  if(i<3?r.partner!==null:!known(r.partner)||r.partner===r.actor||i>3&&prev.partner!==r.partner)return false;
  last.set(r.actor,r);
 }
 return true;
}
export function createResidentInitiatives({residents=[],profiles={},saved,relation,personality,venueOpen,baseAt,invest,canExploreProject,canWitnessProject,adjustEmotion,onEvent,onVerified}={}){
 const cast=new Map(residents.map(n=>[n.id,n])),known=id=>cast.has(id);
 const rows=(validateResidentInitiatives(saved,known)?saved.rows:[]).filter(r=>spec(r.actor,profiles)).map(r=>({...r}));
 const latest=new Map(rows.map(r=>[r.actor,r])),seeking=new Map(),progress=new Map(),lastAdvisor=new Map();
 const consultationOffers=new WeakSet();
 const histories=new Map();for(const r of rows){if(!histories.has(r.actor))histories.set(r.actor,[]);histories.get(r.actor).push(r);if(r.stage==='advised')lastAdvisor.set(r.partner,r.minute);}
 let previous=null,revision=0;
 const getName=id=>cast.get(id)?.name||id;
 const analysts=n=>/\b(?:INTP|INTJ|ISTP)\b|hypothèse|contre-exemple|compare|isole|distingue/i.test(personality?.(n.id)||'')||/analyt|méthod/i.test(n.personality||'');
 function drive(n){
  const i=profiles[n.id]?.index||0,s=latest.get(n.id)?.stage,t=n.personality||'';
  const bound=v=>Math.max(0,Math.min(100,Math.round(v)));
  return {curiosity:bound(28+(i*17)%44+(analysts(n)?11:0)+(s==='advised'?6:0)),
   ambition:bound(27+(i*13)%56+(/tenace|ambiti|détermin/i.test(t)?12:0)+(s==='verified'?8:0)),
   risk:bound(21+(i*19)%58+(/audac|aventure|impuls/i.test(t)?13:0)-(s==='blocked'?9:0)+((n.credits??25)>50?6:0)),
   sociability:bound(28+(i*11)%41+(/ouvert|sociabl|chaleure|enjou/i.test(t)?19:0)-(/introver|discr|réserv/i.test(t)?17:0)+(s==='advised'?7:0)-(n.energy<38?10:0))};
 }
 function budget(n){
  const cost=materialBudgets[profiles[n.id]?.work]||0;
  return {cost,reserve:drive(n).risk>=55?12:20};
 }
 function facts(r){
  const s=spec(r.actor,profiles),p=profiles[r.actor],n=cast.get(r.actor);
  const label={goal:'Choisit un but',tested:'Premier essai',blocked:'Blocage constaté',advised:'Conseil obtenu',adapted:'Change de méthode',verified:'Résultat vérifié'}[r.stage];
  const note={goal:p.goal+' : commencer par vérifier '+s[0]+'.',tested:'Vérifie '+s[0]+' pendant son activité à '+(p.work==='place'?'la place':'son lieu de travail')+'.',
   blocked:s[2],advised:getName(r.partner)+' propose : '+s[4],adapted:'Adopte '+s[1]+' pour le prochain essai; garde la trace du premier échec.',verified:s[5]}[r.stage];
  const feeling={goal:analysts(n)?'curiosité':'envie',tested:'anticipation',blocked:analysts(n)?'frustration':'inquiétude',advised:'soulagement',adapted:'détermination',verified:'fierté'}[r.stage];
  return {...r,label,note,feeling,partnerName:r.partner?getName(r.partner):null,project:p.goal};
 }
 function record(n,stage,m,place,partner=null,witnessed=false){
  const r={actor:n.id,stage,minute:Math.floor(m),place,partner};
  rows.push(r);latest.set(n.id,r);if(!histories.has(n.id))histories.set(n.id,[]);histories.get(n.id).push(r);revision++;progress.delete(n.id);
  if(stage==='advised'){seeking.delete(n.id);lastAdvisor.set(partner,r.minute);}
  if(stage==='verified')onVerified?.({...facts(r),present:witnessed});
  onEvent?.(facts(r));
 }
 function score(a,b){
  const field=profiles[a.id]?.work,skill=profiles[b.id]?.work;
  if(field!==skill&&!peers[field]?.includes(skill))return -Infinity;
  const r=relation?.(a.id,b.id)||{};
  if((r.enmity||0)>=28||(r.rivalry||0)>=52)return -Infinity;
  return (skill===field?24:8)+Math.min(24,b.xp||0)+(r.trust||0)*.22+(r.friendship||0)*.13+((skill!==field&&(r.friendship||0)<20)?6:0);
 }
 function actual(n,locate){
  const l=locate(n);
  if(l)return l.type==='venue'?l:null;
  return Number.isFinite(n.x)&&Number.isFinite(n.z)?{venueId:'street',buildingId:'street'}:null;
 }
 function pair(a,b,locate){
  if(!idle(a)||!idle(b)||a.id===b.id||!Number.isFinite(score(a,b)))return false;
  const x=actual(a,locate),y=actual(b,locate);
  if(!x||!y||x.buildingId!==y.buildingId||x.venueId!==y.venueId||x.level!==y.level)return false;
  return x.venueId!=='street'||Math.hypot(a.x-b.x,a.z-b.z)<=3.7;
 }
 // A small stable day-to-day baseline; real needs and recent outcomes still
 // outweigh it. The same resident on the same simulation day survives reload.
 function dailyTone(id,minute){
  const day=Number.isFinite(minute)?Math.floor(minute/1440):0;
  let hash=2166136261;
  for(const c of id+':'+day)hash=Math.imul(hash^c.charCodeAt(0),16777619);
  return (hash>>>0)%15-7;
 }
 function temperament(n,minute){
  const l=latest.get(n.id),remaining=(l&&Number.isFinite(minute)&&minute>=l.minute)?Math.max(0,1-(minute-l.minute)/240):0;
  const tone=dailyTone(n.id,minute);
  const needs=Math.max(0,Math.min(1,(62-(n.energy??62))/42)),hunger=Math.max(0,Math.min(1,((n.hunger??38)-38)/42));
  const u=Math.round(Math.max(needs,hunger)*24),reaction=l?.stage,v=Math.round(remaining*21),analytic=analysts(n);
  const score={joie:Math.max(0,21+tone-u+(reaction==='verified'?v*2:reaction==='advised'?v:0)),
   tristesse:7+Math.max(0,-tone)+u+(reaction==='blocked'&&!analytic?v:0),colère:5+Math.round(u/3)+(reaction==='blocked'&&analytic?v:0),
   peur:8+Math.round(u/2)+(reaction==='blocked'?v:0),dégoût:3+Math.round(hunger*9)};
  const dominant=Object.entries(score).sort((a,b)=>b[1]-a[1])[0][0];
  const nuance=reaction==='verified'&&remaining>.35?'fierté':reaction==='advised'&&remaining>.35?'soulagement':
   reaction==='blocked'&&remaining>.35?(analytic?'frustration':'inquiétude'):u>=16?'fatigue et tension':dominant==='joie'?'calme':'un peu sur la réserve';
  const baseline={dominant,nuance,scores:score};
  return adjustEmotion?.(n.id,minute,baseline)??baseline;
 }
 const canAsk=(a,b,m)=>m-(lastAdvisor.get(b.id)??-999)>=15&&(b.xp>=1||profiles[a.id].work!==profiles[b.id].work);
 function advance({minute,locate,locateWitness,paused=false}={}){
  if(paused||!Number.isFinite(minute)||minute<0||minute>1e8||typeof locate!=='function'){
   previous=null;progress.clear();return;
  }
  if(previous!==null&&minute>=previous&&minute-previous<1)return;
  const dt=previous!==null&&minute>previous&&minute-previous<=4?minute-previous:0;
  if(!dt){progress.clear();if(previous!==null)seeking.clear();}
  previous=minute;
  for(const n of cast.values()){
   const p=profiles[n.id],l=latest.get(n.id),stage=l?.stage;
   if(!spec(n.id,profiles)||stage==='verified')continue;
   if(stage==='blocked'){
    if(!resourcesOk(n)||minute-l.minute<4){seeking.delete(n.id);continue;}
    const old=seeking.get(n.id),peer=old&&cast.get(old.id),where=peer&&actual(peer,locate);
    if(old&&old.until>minute&&idle(peer)&&where?.venueId===old.place&&venueOpen?.(old.place,minute)===true&&canAsk(n,peer,minute)&&Number.isFinite(score(n,peer)))continue;
    seeking.delete(n.id);
    if(n.plan?.kind!=='leisure'||n.plan.meetingId||n.plan.communityDuty||n.plan.directorTag&&n.plan.directorTag!=='visit'&&n.plan.directorTag!=='study')continue;
    const choices=[...cast.values()].filter(b=>b.id!==n.id&&idle(b)&&canAsk(n,b,minute)).map(b=>({b,where:actual(b,locate),score:score(n,b)}))
     .filter(({where,score})=>Number.isFinite(score)&&where?.venueId&&where.venueId!=='street'&&venueOpen?.(where.venueId,minute)===true)
     .sort((a,b)=>b.score-a.score||a.b.id.localeCompare(b.b.id));
    const first=choices[0];if(first)seeking.set(n.id,{id:first.b.id,place:first.where.venueId,until:minute+18});
    continue;
   }
   if(!idle(n)||n.plan.kind!=='work'||n.plan.place!==p.work){progress.delete(n.id);continue;}
   if(!stage&&canExploreProject?.(n,Math.floor(minute),()=>locateWitness?.(n))===false){progress.delete(n.id);continue;}
   const loc=actual(n,locate);
   if(!loc||loc.venueId!=='street'&&loc.venueId!==p.work||loc.venueId==='street'&&!['jardin','place'].includes(p.work)&&!n.plan.outdoor||
    venueOpen?.(p.work,minute)===false){progress.delete(n.id);continue;}
   if(l&&Math.floor(minute)<=l.minute)continue;
   const key=n.plan.key+':'+(stage||'idle');
   const old=progress.get(n.id),elapsed=old?.key===key?old.elapsed+dt:0;
   progress.set(n.id,{key,elapsed});
   if(!stage&&elapsed>=5+(p.index||0)%7)record(n,'goal',minute,p.work);
   else if(stage==='goal'&&elapsed>=4)record(n,'tested',minute,p.work);
   else if(stage==='tested'&&elapsed>=6)record(n,'blocked',minute,p.work);
   else if(stage==='advised'&&elapsed>=3)record(n,'adapted',minute,p.work,l.partner);
   else if(stage==='adapted'&&elapsed>=7){
    const {cost,reserve}=budget(n);
    if(cost&&typeof invest==='function'&&invest(n,cost,{reserve,materials:1},minute)!==true)continue;
    const observer=cast.get(l.partner);
    const ownerPlace=locateWitness?.(n),observerPlace=observer&&locateWitness?.(observer);
    const witnessed=ownerPlace?.type==='venue'&&observerPlace?.type==='venue'&&ownerPlace.venueId===p.work&&
     observerPlace.venueId===p.work&&ownerPlace.buildingId===observerPlace.buildingId&&
     ownerPlace.level===observerPlace.level&&pair(n,observer,locateWitness)&&
     canWitnessProject?.(n,observer,ownerPlace)!==false;
    record(n,'verified',minute,p.work,l.partner,witnessed);
   }
  }
 }
 function route(n,base,m){
  if(latest.get(n.id)?.stage==='adapted'&&base.kind==='leisure'&&!base.meetingId&&resourcesOk(n)&&n.energy>=43&&n.hunger<=60&&typeof invest==='function'){
   const job=profiles[n.id]?.work,{cost,reserve}=budget(n);
   const already=n.plan?.stage==='initiative-extra'&&n.plan?.key===base.key+'|initiative-extra';
   if(already||cost&&n.credits<cost+reserve&&drive(n).ambition>=50&&baseAt?.(n.id,m+58)?.key===base.key&&
     venueOpen?.(job,m)===true&&venueOpen?.(job,m+58)===true&&[...cast.values()].some(p=>p.id!==n.id&&idle(p)&&p.plan.kind==='work'&&p.plan.place===job)){
    return {...base,kind:'work',place:job,stage:'initiative-extra',key:base.key+'|initiative-extra',serviceInterior:true,
     outdoor:false,directorTag:'visit',paidSideShift:true,advancesCraft:false,label:'Prend un bloc de travail de plus pour financer son projet'};
   }
  }
  const aim=seeking.get(n.id),peer=aim&&cast.get(aim.id);
  if(!aim||aim.until<=m||latest.get(n.id)?.stage!=='blocked'||!resourcesOk(n)||!idle(peer)||
   base.kind!=='leisure'||base.meetingId||base.communityDuty||venueOpen?.(aim.place,m)!==true)return null;
  return {...base,key:base.key+'|counsel|'+aim.id,place:aim.place,outdoor:false,serviceInterior:true,directorTag:'visit',
     ...(n.id==='nova'?{consultationPeer:aim.id}:{}),
   label:'Va demander conseil à '+getName(aim.id)+' pour son projet'};
 }
 function scene(a,b,{place,minute,locate}){
  if(typeof locate!=='function'||!pair(a,b,locate)||place!=='street'&&venueOpen?.(place,minute)===false)return null;
  for(const [n,helper] of [[a,b],[b,a]]){
   const l=latest.get(n.id),aim=seeking.get(n.id);
   if(l?.stage!=='blocked'||minute-l.minute<4||!canAsk(n,helper,minute)||aim&&aim.id!==helper.id)continue;
   const s=spec(n.id,profiles),rel=relation?.(n.id,helper.id)||{},familiar=(rel.trust||0)>=20||(rel.friendship||0)>=25;
   
   const other=getName(helper.id),style=(profiles[n.id].index||0)%4;
   const contact=(familiar?[
    other+', t’as deux minutes pour mon essai ?', 'Hé '+other+'. J’ai pensé à toi quand mon essai a bloqué.',
    other+'… je peux te montrer un détail ?', 'Ça tombe bien que je te croise, '+other+'. J’ai un doute à vérifier.'
   ]:[
    'Salut '+other+'. On m’a dit que tu connaissais ça.', 'Bonjour. C’est toi '+other+' ? J’aurais besoin d’un avis.',
    'Je te dérange, '+other+' ? C’est à propos d’un essai.', 'Hé, salut. Toi qui travailles là-dedans, tu pourrais me dire si je me trompe ?'
   ])[style];
   const cue=analysts(n)?'J’ai une mesure, mais elle ne me donne pas la cause. ':'J’ai essayé quelque chose et je bloque. ';
   const talk=[contact,(familiar?['Oui. Raconte-moi ce qui n’a pas marché.','Je t’écoute, j’ai un moment.','Montre-moi ce qui t’arrête.']:['Salut. Ça dépend, c’est pour quoi ?','Bonjour. Explique-moi d’abord ce que tu as essayé.','Vas-y. Si je ne sais pas, je te le dirai.'])[(profiles[helper.id].index||0)%3],cue+s[2],s[4]];
   // Ask the actual question before the answer; the final line is the resident's next step.
   const lines=[talk[0],talk[1],cue+s[2],'Qu’est-ce que tu veux savoir avant de recommencer ?',s[3],s[4],
    'Je peux reprendre avec '+s[1]+'. Mais si ça ne donne toujours rien, je te ramène les deux résultats.',
    'Garde-les séparés. C’est la comparaison qui va nous dire quoi changer, pas juste le dernier résultat.',
    familiar?'Merci de me le dire franchement. Je vais le refaire avant de te promettre quoi que ce soit.':'Merci pour le coup de main. Je vais te laisser poursuivre et reprendre l’essai de mon côté.',
    familiar?'Parfait. Tu me raconteras ce que tu as trouvé.':'Pas de souci. Bonne chance pour ton prochain essai.'];
   const token=Object.freeze({actor:n.id,partner:helper.id,blocked:l.minute,place});
   consultationOffers.add(token);
   return {documented:true,approach:place!=='street',moment:'conseil:'+n.id+':'+l.minute,topic:'conseil:'+n.id,delta:2,consultation:token,
    lines:lines.map((text,i)=>({text,speakerId:i%2?helper.id:n.id,listenerId:i%2?n.id:helper.id}))};
  }
  return null;
 }
 function complete(token,minute){
  const l=token&&latest.get(token.actor),n=token&&cast.get(token.actor);
  if(!l||!consultationOffers.has(token)||!Number.isFinite(minute)||minute>1e8||l.stage!=='blocked'||token.blocked!==l.minute||
    Math.floor(minute)<=l.minute||!known(token.partner)||!idOk(token.place))return false;
  consultationOffers.delete(token);
  record(n,'advised',minute,token.place,token.partner);return true;
 }
 function reply(id,input){
  const l=latest.get(id);
  if(!l||!/\b(?:projet|initiative|essai|blocage|tentative|conseil|prototype)\b/i.test(input)||
   !/\b(?:comment|quoi|raconte|avance|avances|abouti|chang[ée]|tent[ée]|demand[ée]|résultat|essai)\b/i.test(input))return null;
  const s=spec(id,profiles);
  const previous=histories.get(id)?.find(r=>r.stage==='advised');
  if(l.stage==='verified')return s[5]+' '+(previous?'Le conseil de '+getName(previous.partner)+' m’a fait reprendre autrement.':'');
  if(l.stage==='advised'||l.stage==='adapted')return 'Mon premier essai a bloqué. '+getName(l.partner)+' m’a conseillé de changer le test; je ne saurai si ça tient qu’après l’avoir refait.';
  if(l.stage==='blocked')return s[2]+' '+(seeking.has(id)?'Je vais demander un avis à '+getName(seeking.get(id).id)+'.':'Je cherche quelqu’un qui peut m’aider à reprendre l’essai.');
  return 'Je commence par '+s[0]+'. Je n’ai pas encore de résultat.';
 }
 // A read-only chain of actual events, without a moral balance or a
 // guessed judgement from needs, money or a resident's personality.
 function causalView(){
  const stages=['blocked','advised','adapted','verified'];
  return [...histories.values()].map(history=>{
   const relevant=history.filter(r=>stages.includes(r.stage));
   if(relevant.length<2)return null;
   const [cause,transmission,reaction=null,result=null]=relevant.map(facts);
   return {id:'consultation:'+cause.actor+':'+cause.minute,actorId:cause.actor,cause,transmission,reaction,result};
  }).filter(Boolean).sort((a,b)=>(b.result||b.reaction||b.transmission).minute-(a.result||a.reaction||a.transmission).minute);
 }
 return Object.freeze({advance,route,scene,complete,reply,causalView,solved:id=>latest.get(id)?.stage==='verified',
  sociabilityFor(id){const n=cast.get(id);return n?drive(n).sociability:null;},
  emotionFor(id,minute){const n=cast.get(id);return n?temperament(n,minute):null;},
  report(id,minute){const n=cast.get(id),p=profiles[id];if(!n||!spec(id,profiles))return null;
   const l=latest.get(id),target=seeking.get(id);
   const funding=budget(n);
   return {goal:p.goal,drives:drive(n),funding:l?.stage==='adapted'&&funding.cost&&typeof invest==='function'?{...funding,short:Math.max(0,funding.cost+funding.reserve-n.credits)}:null,emotion:temperament(n,minute),status:l?facts(l):null,steps:(histories.get(id)||[]).map(facts),target:target?getName(target.id):null};},
  events:()=>rows.slice().reverse().map(facts),get revision(){return revision;},snapshot:()=>({version:1,rows:rows.map(r=>({...r}))})});
}
