// Public noticeboard for capabilities that actually exist in Aurora.
// A name in the register is not presence, consent, or an authorization token.
const freeze=row=>Object.freeze({...row,people:Object.freeze([...(row.people||[])])});
export const AURORA_CAPABILITIES=Object.freeze([
 {id:'projection',venue:'cinema',title:'Préparer une projection',who:'specialist',people:['hugo','selene'],manual:'Programme des films près du pupitre.',next:'Le projecteur automatique peut être installé par le Régisseur; la lecture doit encore être vérifiée en salle.'},
 {id:'housing',venue:'place',title:'Visite, location et achat d’un logement',who:'specialist',people:['vega'],manual:'Guichet Régie immobilière.',next:'Demande une visite; le contrat se signe avec la Régie, pas à la porte d’un logement.'},
 {id:'recruit',venue:'ecole',title:'Candidature et orientation professionnelle',who:'specialist',people:['jade','freya','uma'],manual:'Guichet Centre de recrutement.',next:'Dépose une candidature; une présence et une épreuve peuvent être nécessaires.'},
 {id:'flying',venue:'gare',title:'Réserver une voiture volante',who:'automatic',people:['orion','axel'],manual:'Téléphone → Vols, ou comptoir du terminus.',next:'La répartition est automatisée; présente-toi à l’aire publique avant de monter.'},
 {id:'fitting',venue:'vetements',title:'Commande de vêtement ou de création textile',who:'specialist',people:['zara','cora','emma'],manual:'Parle à la personne qui accepte cette commande.',next:'Un devis n’est pas un vêtement livré.'},
 {id:'repair',venue:'atelier',title:'Atelier de réparation et tri',who:'fixture',manual:'F au poste de l’atelier.',next:'Il faut être au poste; les ressources et la place disponible sont vérifiées par l’atelier.'},
 {id:'electronics',venue:'electronique',title:'Achat et commande de pièces',who:'roster',manual:'Terminal d’achat Écho du Comptoir électronique.',next:'Écho vérifie le stock et la place dans ton inventaire; un article hors stock peut nécessiter une demande de réassort.'},
 {id:'meal',venue:'cantine',title:'Service de repas',who:'roster',manual:'Terminal d’achat Écho, à la Cantine.',next:'La cuisine prépare et dépose les bols. Écho remet seulement les portions disponibles quand la Cantine est ouverte.'},
 {id:'coffee',venue:'cafe',title:'Service au café',who:'roster',manual:'Comptoir du Café des aurores.',next:'Demande au personnel présent; les habitués ne servent pas à sa place.'},
 {id:'bar',venue:'bar',title:'Service au Virage',who:'roster',manual:'Comptoir du bar.',next:'Le service requiert un membre de l’équipe disponible.'},
 {id:'market',venue:'marche',title:'Achat au marché',who:'roster',manual:'Terminal d’achat Écho du Marché circulaire.',next:'Le lieu doit être ouvert. L’article payé est ajouté directement à ton inventaire.'},
 {id:'food',venue:'epicerie',title:'Achat de provisions',who:'roster',manual:'Terminal d’achat Écho de l’Épicerie des saisons.',next:'Le lieu doit être ouvert. Seuls les produits en stock peuvent être achetés.'},
 {id:'bake',venue:'boulangerie',title:'Achat de pain et de provisions',who:'roster',manual:'Terminal d’achat Écho de la boulangerie.',next:'Le pain doit être disponible au rayon. Le terminal ne le fabrique pas.'},
 {id:'deposit',venue:'consigne',title:'Dépôt de canettes et bouteilles',who:'automatic',people:['axel'],manual:'Utilise la borne de consigne.',next:'Seuls les contenants réellement possédés sont repris.'},
 {id:'refuge',venue:'place',title:'Eau, sanitaires et repos de base',who:'automatic',people:['vega'],manual:'Installe-toi au refuge sur place.',next:'Les installations essentielles ne dépendent pas du guichet immobilier.'}
].map(freeze));
const all=new Map(AURORA_CAPABILITIES.map(x=>[x.id,x]));
export function resolveVenueCapability(id,{venue,resident,minute=0,present,schedule,open}={}){
 const a=all.get(id),v=a&&venue?.(a.venue);
 if(!a||!v||v.access!=='public')return null;
 const guard=actor=>typeof actor==='string'&&resident?.(actor)?.name;
 const roster=Array.from(new Set((v.staff??[]).map(s=>s.npcId)));
 const availableHere=actor=>open?.(a.venue,minute)===true&&present?.(actor,a.venue)===true;
 const members=(a.who==='roster'?roster:a.people).filter(guard);
 const staff=members.map(id=>({id,name:guard(id),onDuty:a.who!=='automatic'&&availableHere(id)}));
 const isOpen=open?.(a.venue,minute)===true,system=a.who==='automatic';
 let next=null;
 if(!system&&a.who!=='fixture'&&staff.length&&!staff.some(x=>x.onDuty)&&schedule){
  for(let t=Math.floor(minute)+5;t<=minute+1440;t+=5){
   if(open?.(a.venue,t)!==true)continue;
   const nextPerson=staff.find(row=>{const plan=schedule(row.id,t);return plan?.kind==='work'&&plan.place===a.venue;});
   if(nextPerson){next={minute:t,name:nextPerson.name};break;}
  }
 }
 const status=system?'automatic':!isOpen?'closed':a.who==='fixture'?'fixture':staff.some(s=>s.onDuty)?'present':!staff.length?'unassigned':'absent';
 const owner=guard(v.operatorId)||null;
 return {...a,guidance:a.next,name:v.name,owner,ownerLabel:v.operatorLabel,staff,next,status};
}
const words=text=>String(text??'').normalize('NFD').toLowerCase().replace(/\p{Diacritic}/gu,'').replace(/[’']/g,' ').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const topics={
 projection:/\b(?:projectionniste|projecteur|projection|cinema|film)\b/,
 housing:/\b(?:logement|appartement|regie immobiliere|bail)\b/,
 recruit:/\b(?:recrutement|candidature|embauche|emploi)\b/,
 flying:/\b(?:vol|voiture volante|terminus)\b/,
 fitting:/\b(?:couture|vetement|tailleur|vestiaire)\b/,
 repair:/\b(?:atelier de reparation|reparateur|reparer)\b/,
 electronics:/\b(?:pieces electroniques|comptoir electronique)\b/,
 market:/\b(?:marche circulaire|marche)\b/,
 food:/\b(?:epicerie|provisions)\b/,
 bake:/\b(?:boulangerie|pain)\b/,
 meal:/\b(?:cantine|repas)\b/,
 coffee:/\b(?:cafe des aurores|cafe)\b/,
 bar:/\b(?:bar|virage)\b/,
 deposit:/\b(?:consigne|canettes)\b/,
 refuge:/\b(?:refuge|dormir|sanitaires)\b/
};
export function parseVenueCapabilityQuestion(text,site){
 const q=words(text);
 if(!/^(?:est ce que tu sais )?(?:qui (?:est|peut|s occupe|gere|travaille|a la charge)\b|a qui\b|ou (?:est|aller|trouver)\b|quel (?:est le )?(?:responsable|technicien)\b)/.test(q))return null;
 if(/\b(?:habite|domicile|chez elle|chez lui|numero personnel|adresse privee)\b/.test(q))return null;
 const found=Object.entries(topics).find(([,re])=>re.test(q));if(found)return found[0];
 if(/\b(?:responsable|s occupe|travaille|peut m aider)\b/.test(q))return AURORA_CAPABILITIES.find(x=>x.venue===site)?.id??null;
 return null;
}

// A separate registry lane: holding a mandate is not working a shift,
// owning a building, repairing a machine or authorizing an expense.
const publicFacilities=new Set(['sport','jardin','gare','archives','place','observatoire','bibliotheque','hopital','belvedere','ecole','police','west-mist','east-resonance']);
const venueAliases=Object.freeze({
 sport:['salle de sport','salle des mouvements','salle de mouvements','gym','gymnase'],
 jeux:['arcade','arcade des possibles','maison des jeux','salle de jeux'],
 atelier:['atelier des lucioles','ateliers des lucioles','atelier de reparation','atelier'],
 jardin:['jardin des racines','serre des racines'],fabrique:['fabrique partagee'],cafe:['cafe','cafe des aurores'],
 bar:['bar','le virage','virage'],cinema:['cinema','cinema des lucarnes'],
 archives:['archives des voix','archives'],bibliotheque:['bibliotheque','mnemotheque des voix'],
 place:['place des possibles','maison des possibles','refuge'],observatoire:['observatoire','parvis de l observatoire'],
 electronique:['comptoir electronique','electronique des etincelles'],
 vetements:['vestiaire des secondes vies','vestiaire des couleurs','vestiaire'],
 'west-mist':['jardin des pluies lentes'],'east-resonance':['jardin des resonances']
});
const privateLanguage=/\b(?:appartement|domicile|numero prive|telephone prive|adresse privee|chez lui|chez elle|ou habite)\b/;
export function privateStewardIntervention(text,{venue,speakerId}={}){
 if(!speakerId||venue?.access!=='public'||venue.operatorId!==speakerId||typeof text!=='string'||/["«»“”]/.test(text))return null;
 const q=words(text);
 if(!/^(?:(?:peux tu|pourrais tu|tu peux|je veux que tu|est ce que tu peux) )?(?:modifie[r]?|repare[r]?|deplace[r]?|repein(?:s|dre)|remplace[r]?|ouvre|ouvrir|change[r]?)\b/.test(q))return null;
 const boundary=/\b(?:appartement|domicile|chez lui|chez elle|bien prive|objet prive|machine privee|appareil prive|appartient a|propriete privee)\b/.test(q);
 if(!boundary)return null;
 return {line:(venue.administratorId==='echo'?'Je travaille dans ce lieu; Écho l’administre. Ce bien reste privé. ':'Je suis responsable de ce lieu, pas de ce bien privé. ')+'Je ne peux ni le modifier ni t’en donner l’accès. Demande l’accord de la personne qui en est propriétaire.'};
}
export function parseVenueStewardQuestion(text,{here=null,previous=null,venues=[]}={}){
 const q=words(text);
 if(!q||privateLanguage.test(q))return null;
 const question=/\b(?:qui|quel(?:le)?|contact|responsable|proprietaire|patron|boss|gerant|direction|ca appartient)\b/.test(q);
 if(!question)return null;
 const technician=/\b(?:repare|reparer|reparation|diagnostic|technicien(?:ne)?|brise|brisee|panne|verifie)\b/.test(q);
 const upkeep=/\b(?:menage|nettoie|nettoyage|entretien|entretenir)\b/.test(q);
 const bill=/\b(?:paie|paye|payent|finance|financeur|payeur|factures|regle les depenses)\b/.test(q);
 const presence=/\b(?:est la|sur place|de service|disponible|remplace|travaille ici|travaille la|au poste|son quart|quand|quelle heure)\b/.test(q);
 const owner=/\b(?:a qui|possede|appartient|proprietaire|detient)\b/.test(q);
 const role=/\b(?:responsable|patron|boss|gerant|direction|gere|coordonne|s occupe|en charge|tient|contact|dirige|administre)\b/.test(q);
 if(!technician&&!upkeep&&!bill&&!presence&&!owner&&!role)return null;
 if(/\b(?:objet a moi|mon objet|mon appareil|ma radio|mon compte|ma facture|mes factures|mon ordinateur|mon vetement)\b/.test(q))return null;
 const universe=venues.filter(v=>v?.id&&v.name);
 const match=[];
 for(const v of universe){
  for(const label of [v.name,...(venueAliases[v.id]||[])]){
   const key=words(label);if(key&&(' '+q+' ').includes(' '+key+' '))match.push({id:v.id,size:key.length});
  }
 }
 match.sort((a,b)=>b.size-a.size);
 const explicit=match[0]?.id;
 if(explicit&&match.some(m=>m.size===match[0].size&&m.id!==explicit))return {venueId:null,kind:'ambiguous'};
 const id=explicit||here||previous;
 const localReference=/\b(?:ici|la|ce lieu|cet endroit|cette place|l endroit|cette salle|cette machine|cet appareil|les factures|le menage|la radio|cette radio|le responsable|la responsable|il est|elle est|ce projecteur|les appareils)\b/.test(q);
 // Don't replace ordinary trades, social talk, or where-to-find-X referrals
 // merely because Cindy is inside a business.
 if(!explicit&&!localReference&&!(previous&&presence)&&!/^(?:et )?(?:c est qui|qui|a qui|quel est|quelle est)\s+(?:qui )?(?:le |la |les |un |une )?(?:boss|patron|responsable|proprietaire|gerant|contact|s occupe|gere|coordonne|possede|detient|paie|paye|fait le menage)\b/.test(q))return null;
 if(!id)return {venueId:null,kind:'unspecified'};
 const device=/\bradio\b/.test(q)?'radio':/\b(?:projecteur|projection|ecran)\b/.test(q)?'projection':
  /\b(?:materiel|machine|appareil|ecran|poste|entrainement)\b/.test(q)?'equipment':null;
 return {venueId:id,kind:technician?'repair':bill?'payment':upkeep?'upkeep':owner?'owner':presence?'availability':'responsible',device};
}
const names=list=>new Set(Array.isArray(list)?list:[]);
const pointName=v=>v.kind==='cooperative'?'Le collectif « '+v.name+' » détient le lieu.':
 v.kind==='public'||v.kind==='automated'?'C’est une installation du quartier, pas la propriété personnelle du responsable.':
 'Aucun propriétaire individuel n’est indiqué.';
const publicSpecialties=Object.freeze({
 sport:{device:'equipment',id:'kian',role:'contrôle du matériel partagé',task:'Kian vérifie le matériel partagé pendant son quart. Ça ne lui donne pas le droit de modifier tout appareil. Aucun mandat de réparation précis n’est affiché.'},
 atelier:{device:'radio',id:null,role:'poste en libre-service',task:'La radio est au poste de réparation des Ateliers. Approche de l’établi et appuie sur F pour lancer le diagnostic. Aucun technicien n’est promis à cette radio.',action:'repair_radio'},
 cinema:{device:'projection',id:'hugo',substitute:'selene',role:'projection',task:'Hugo et Sélène sont habilités à préparer les projections. Ça ne confirme pas une réparation matérielle : consulte le Programme des films près du pupitre.'}
});
export function summarizeVenueSteward(v,{resident,service,minute=0,plan,formatMinute,device=null,kind='responsible',speaker}={}){
 if(!v)return null;
 const name=id=>id?resident?.(id)?.name||null:null;
 const operator=name(v.operatorId);
 const owner=name(v.ownerId);
 const present=names(service?.staffPresentIds), busy=names(service?.staffBusyIds), expected=names(service?.staffExpectedIds);
 const nextFor=id=>{
  if(!id||!v.staff?.some(x=>x.npcId===id))return null;
  const roster=v.staff.find(x=>x.npcId===id)?.blocks||[];
  // Schedule here means a roster entry at a public location, never a promise
  // of physical presence or a peek at the NPC's private agenda.
  if(!roster.length)return null;
  const day=Math.floor(minute/1440)*1440;
  for(const d of [0,1440])for(const start of roster.map(x=>x.start).sort((a,b)=>a-b)){
   const t=day+d+start;if(t<=Math.floor(minute)||plan&&!(plan(id,t)?.kind==='work'&&plan(id,t)?.place===v.id))continue;
   return t;
  }
  return null;
 };
 const presence=id=>present.has(id)?'available':busy.has(id)?'busy':expected.has(id)?'scheduled':'unconfirmed';
 const role=operator?{id:v.operatorId,name:operator,label:v.operatorLabel,status:presence(v.operatorId),next:service?nextFor(v.operatorId):null}:null;
 const team=[...new Set([...(v.staff||[]).map(x=>x.npcId),...present,...busy])].filter(id=>name(id)).map(id=>({id,name:name(id),status:presence(id)}));
 const raw=publicSpecialties[v.id],special=raw&&(raw.device===device||device==='equipment')?raw:null;
 const helper=special?.id?[special.id,special.substitute].filter(id=>name(id)).map(id=>({name:name(id),status:presence(id)})):[];
 const availability=role?.status==='available'?operator+' est de service sur place.':
  role?.status==='busy'?operator+' est au poste, mais occupé en ce moment.':
  role?.status==='scheduled'?operator+' est prévu au service; sa présence au poste n’est pas confirmée.':
  operator?'Je ne peux pas confirmer que '+operator+' est au poste en ce moment.':'Aucun responsable n’est encore inscrit dans le registre.';
 const others=team.filter(x=>x.id!==v.operatorId&&x.status==='available').map(x=>x.name);
 const hours=role?.next!=null&&formatMinute?' Prochain début de quart prévu : '+formatMinute(role.next)+'.':'';
 const lead=role?.status==='available'?' Tu peux lui parler sur place.':others.length?' Tu peux demander à '+others.join(' ou ')+' au poste.':
  service?.venueOpen===false?' Reviens à l’ouverture ou consulte les horaires sur la fiche du lieu.':
  ' Consulte la fiche du lieu pour l’entrée et les horaires.';
 const administered=v.administratorId==='echo';
 const assignment=administered?'Écho administre le lieu.':operator?(speaker?.id===v.operatorId?'C’est moi, '+operator+'. Mon rôle : '+v.operatorLabel.toLocaleLowerCase('fr')+'.':
  operator+' : '+v.operatorLabel.toLocaleLowerCase('fr')+'.'):'Je n’ai pas de responsable identifié pour ce lieu.';
 const possession=owner?owner+' en est propriétaire.':pointName(v);
 let line;
 if(kind==='payment')line=(v.payerLabel?'Les dépenses enregistrées passent par '+v.payerLabel+'.':administered?'Les dépenses autorisées passent par la caisse du lieu.':'Le registre n’indique pas qui règle les factures de ce lieu. Le mandat de responsable ne suffit pas à le déterminer.')+' '+assignment+lead;
 else if(kind==='upkeep')line=(v.maintenanceLabel?v.maintenanceLabel:'Je n’ai pas d’affectation confirmée pour le ménage ou l’entretien de ce lieu.')+' '+assignment+lead;
 else if(kind==='repair')line=(special?special.task:'Je n’ai pas de technicien confirmé pour cet appareil. La personne qui coordonne le lieu n’est pas automatiquement celle qui le répare.')+
  ' '+assignment+' '+availability+(helper.some(h=>h.status==='available')?' Sur place pour ce rôle : '+helper.filter(h=>h.status==='available').map(h=>h.name).join(' ou ')+'.':'')+lead;
 else {const description=!administered&&owner&&owner===operator?(speaker?.id===v.operatorId?'C’est moi, '+operator+', qui possède et gère le lieu.':operator+' possède et gère le lieu.'):
   kind==='owner'?possession+' '+assignment:assignment+' '+possession;
  line=description+' '+availability+hours+lead;
 }
 return {id:v.id,name:v.name,kind:v.kind,role,owner,holder:possession,team,hours:v.hours||null,maintenance:v.maintenanceLabel||null,payer:v.payerLabel||null,
  scope:v.scope||null,line,action:special?.action||null,availability,helper,open:service?.venueOpen??null,
  publicFacility:publicFacilities.has(v.id)};
}
