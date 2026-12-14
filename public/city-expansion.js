// Ambitions are offers in a closed fictional world. Plans, hiring, stock, money
// and physical occupancy are checked here; no language model modifies them.
const sites=[
 {id:'verriere',name:'La Verrière des saisons',founder:'aisha',applicants:['miko','finn','yuna'],x:-8.5,z:-65.6,product:'fruits',item:'Fruits des serres',price:3,skill:'approvisionnement et accueil',baseXp:3,hireXp:9,seedDelay:220,colour:[.25,.78,.59]},
 {id:'recup',name:'La Soupe des Récupérateurs',founder:'oscar',applicants:['kian','cora','tess'],x:-8.5,z:-71,product:'soupe',item:'Soupe des voisins',price:4,skill:'logistique et service',baseXp:5,hireXp:11,seedDelay:640,colour:[.93,.56,.29]},
 {id:'levain',name:'Le Pain des Passerelles',founder:'alba',applicants:['zara','romy','diego'],x:-8.5,z:-76.4,product:'pain',item:'Pain aux céréales',price:2,skill:'accueil et préparation',baseXp:6,hireXp:12,seedDelay:1040,colour:[.53,.63,.97]}
].map(s=>Object.freeze({...s,workX:s.x+1.9,applicants:Object.freeze(s.applicants),colour:Object.freeze(s.colour)}));
export const GROWTH_SITES=Object.freeze(sites);
// The soup counter backs onto the Gallery entrance. Keep the existing
// meeting/worker anchor and a pedestrian lane behind its shallower counter.
export const growthSiteFootprint=s=>({x:s.id==='recup'?-7.6:s.x,z:s.z,w:s.id==='recup'?.8:2.6,d:4.2});

const knownSites=new Map(sites.map(s=>[s.id,s])), limit=1e8;
const validInt=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const exact=(o,keys)=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===keys;
const day=m=>Math.floor(m/1440)+1;
const round=m=>Math.max(0,Math.min(limit,Math.floor(m)));
const phases=['Projet','Permis accordé','Local en chantier','Commerce ouvert'];
const isFree=base=>base.kind==='errand'||base.kind==='leisure';
const stable=n=>n&&!n.walking&&!n.held&&!n.route?.length;
const at=(n,s)=>stable(n)&&Math.hypot(n.x-s.workX,n.z-s.z)<1.25;
const entryTypes=new Set(['demand','permit','build','open','application','offer','hired','supply','sale','wait','learn']);
export function validateExpansion(s,validActor){
 if(!(exact(s,'anchor,events,outlets,version')||exact(s,'anchor,events,mandates,outlets,version'))||s.version!==1||!validInt(s.anchor,0,limit)||
 !Array.isArray(s.outlets)||s.outlets.length>sites.length||!Array.isArray(s.events)||s.events.length>120)return false;
 const IDs=new Set(),employees=new Set();
 for(const r of s.outlets){
  if(!exact(r,'app,formed,hire,id,last,minute,sold,stage,stock')||!knownSites.has(r.id)||IDs.has(r.id)||
   !validInt(r.stage,0,3)||!validInt(r.minute,0,limit)||!validInt(r.stock,0,24)||!validInt(r.sold,0,limit)||
   !r.last||Array.isArray(r.last)||typeof r.last!=='object'||Object.keys(r.last).length>52||
   Object.entries(r.last).some(([id,value])=>!validActor(id)||typeof value!=='string'||value.length>95)||
   !r.formed||Array.isArray(r.formed)||typeof r.formed!=='object'||Object.keys(r.formed).length>3||
   Object.entries(r.formed).some(([id,value])=>!knownSites.get(r.id).applicants.includes(id)||!validActor(id)||!validInt(value,1,8)))return false;
  const site=knownSites.get(r.id);
  if(!validActor(site.founder)||r.stage<3&&(r.stock||r.hire||r.app))return false;
  if(r.app&&(!exact(r.app,'day,id,state')||!site.applicants.includes(r.app.id)||!validInt(r.app.day,1,1e6)||!['applied','offered'].includes(r.app.state)))return false;
  if(r.hire){if(!site.applicants.includes(r.hire)||!validActor(r.hire)||employees.has(r.hire)||r.app)return false;employees.add(r.hire);}
  IDs.add(r.id);
 }
 if(Object.hasOwn(s,'mandates')){
  if(!s.mandates||Array.isArray(s.mandates)||typeof s.mandates!=='object'||Object.keys(s.mandates).length>sites.length)return false;
  for(const [id,c] of Object.entries(s.mandates)){
   const site=knownSites.get(id),row=s.outlets.find(r=>r.id===id);
   if(!site||!row||row.stage<2||!exact(c,'accepted,opened')||!validInt(c.opened,0,limit)||
      (row.stage===3?(!validInt(c.accepted,c.opened,row.minute)):c.accepted!==null))return false;
  }
 }
 return s.events.every(e=>exact(e,'id,minute,note,npc,type')&&knownSites.has(e.id)&&validActor(e.npc)&&validInt(e.minute,0,limit)&&entryTypes.has(e.type)&&typeof e.note==='string'&&e.note.length<=175);
}
const freshSite=(s)=>({id:s.id,stage:0,minute:0,stock:0,sold:0,hire:null,app:null,formed:{},last:{}});
export function createCityExpansion({residents=[],saved,minute=1100,finance}={}){
 const actors=new Map(residents.map(n=>[n.id,n])),available=sites.filter(s=>actors.has(s.founder));
 const restored=validateExpansion(saved,id=>actors.has(id))?saved:null;
 const anchor=restored?.anchor??round(minute);
 const outlets=new Map(available.map(s=>{const row=restored?.outlets.find(x=>x.id===s.id);return [s.id,row?{...row,app:row.app?{...row.app}:null,formed:{...row.formed},last:{...row.last}}:freshSite(s)];}));
 const events=(restored?.events||[]).map(e=>({...e})), pending=new Map(), moments=new Map();
 const cases=new Map(Object.entries(restored?.mandates||{}).map(([id,row])=>[id,{...row}]));
 let revision=0;
 function log(s,n,minute,type,note){
  events.push({id:s.id,npc:n.id,minute:round(minute),type,note});if(events.length>120)events.shift();
  if(['application','offer','hired','sale'].includes(type))moments.set(n.id,{type,minute,id:s.id});
  revision++;
 }
 const placed=(n,base,s,tag,label,goal,thought)=>({
  goal,thought,plan:{...base,expansionSite:s.id,expansionTag:tag,directorTag:tag,outdoor:true,
   serviceInterior:false,
   // A clerk and a visitor use distinct positions at the same real counter.
   // No customer, founder or hire has to overlap another body to trade.
   streetPoint:{x:s.workX,z:s.z+(tag==='exp_shift'?(n.id===s.founder?0:-.92):['exp_buy','exp_learn','exp_apply','exp_accept'].includes(tag)?.94:0)},
   place:'marche',label,key:base.key+'|'+tag+'-'+s.id}
 });
 const worker=(s,r)=>[actors.get(s.founder),actors.get(r.hire)].find(n=>at(n,s)&&n.plan?.expansionSite===s.id&&n.plan.kind==='work');
 const oldTrade=n=>available.find(s=>outlets.get(s.id)?.hire===n.id||s.founder===n.id&&outlets.get(s.id)?.stage===3);
 const hungerUrgent=n=>n.hunger>72||n.toilet>74||n.energy<23;
 function plan(n,base,m){
  const trade=oldTrade(n),owner=available.find(s=>s.founder===n.id),own=outlets.get(owner?.id);
  // A paid switch begins at a new regular work block. Explicit public duties
  // (and hence mission-essential coverage) never move.
  if(trade&&base.kind==='work'&&!base.communityDuty){
   return placed(n,base,trade,'exp_shift',n.id===trade.founder?'Tient son nouveau comptoir':'Assure son nouveau poste',
    n.id===trade.founder?'Faire tourner son commerce':'Prendre son nouveau poste','Je prends ce quart au nouveau comptoir, les services publics restent couverts.');
  }
  if(!isFree(base)||hungerUrgent(n)||base.companionId)return null;
  if(owner&&own.stage<3&&m>=anchor+owner.seedDelay){
   const options=[
    ['exp_permit','Examine le terrain et dépose sa demande','Ouvrir '+owner.name,'Je dois avoir assez de crédits de côté et réussir à obtenir ce terrain.'],
    ['exp_frame','Monte l’ossature du local','Construire son local','Le permis est accordé. Si le dépôt a deux pièces disponibles, je peux monter l’ossature.'],
    ['exp_open','Installe le comptoir et prépare le premier stock','Ouvrir son comptoir','Il faut un premier stock et une réserve pour tenir; je n’ouvre pas un comptoir vide.']
   ];
   if(own.stage===0&&(n.xp<owner.baseXp||n.credits<39)){
    return {plan:base,goal:options[0][2],thought:n.xp<owner.baseXp?'Je dois faire mes preuves dans mon métier avant de demander ce local.':'Il me manque des crédits pour le permis et pour continuer à manger.'};
   }
   if(own.stage>0&&m-own.minute<100)return null;
   return placed(n,base,owner,...options[own.stage]);
  }
  if(trade)return null;
  if(isFree(base)){
   const vacancy=available.find(s=>{const r=outlets.get(s.id);return r.stage===3&&!r.hire&&s.applicants.includes(n.id)&&(!r.app||r.app.id===n.id);});
   if(vacancy){
    const r=outlets.get(vacancy.id);
    if(r.app?.state==='applied')return {plan:base,goal:'Attendre une réponse',thought:'J’ai laissé mon nom. Je garde mon travail actuel tant que je n’ai pas d’offre.'};
    if(r.app?.state==='offered'&&m>=r.minute)return placed(n,base,vacancy,'exp_accept','Revient au comptoir pour confirmer son nouveau poste','Changer de travail','L’offre est claire et le service de quartier reste compatible. Je vais confirmer.');
    if(!r.app){
     if(n.xp+(r.formed[n.id]||0)<vacancy.hireXp){
      return placed(n,base,vacancy,'exp_learn','Se forme au comptoir sur un créneau libre','Apprendre '+vacancy.skill,'Je préfère faire un essai accompagné avant de postuler.');
     }
     return placed(n,base,vacancy,'exp_apply','Va se présenter pour le poste annoncé','Postuler au comptoir','J’ai assez d’expérience. Je me présente sans quitter mon poste actuel.');
    }
   }
   if(base.kind==='errand'&&n.credits>=12&&finance.pantry(n)<8&&n.profile.index%3===day(m)%3){
    const known=available.find(s=>{const r=outlets.get(s.id);return r.stage===3&&r.stock>0&&worker(s,r);});
    if(known)return placed(n,base,known,'exp_buy','Va voir les produits du nouveau comptoir','Découvrir le comptoir','Je peux essayer un produit du coin sans les prendre sur mon prochain repas.');
   }
  }
  return null;
 }
 function routeGuard(n,s,m){
  const r=outlets.get(s.id);if(!r||!at(n,s))return null;
  const p=n.plan,key=p.key;
  if(r.last[n.id]===key)return null;
  const next=pending.get(n.id);
  if(next?.key!==key){pending.set(n.id,{key,minute:m});return null;}
  if(m-next.minute<8)return null;
  return r;
 }
 function reject(s,n,m,why){log(s,n,m,'wait',why);return false;}
 function act(n,m){
  const p=n.plan,s=knownSites.get(p?.expansionSite);
  if(!s||!p.expansionTag||p.expansionTag==='exp_shift'||!isFree(p))return false;
  const r=routeGuard(n,s,m);if(!r)return false;
  r.last[n.id]=p.key;
  switch(p.expansionTag){
   case 'exp_permit':
    if(n.id!==s.founder||r.stage!==0||m-anchor<s.seedDelay||n.xp<s.baseXp||!finance.invest(n,23,{materials:1,reserve:16}))return reject(s,n,m,'Permis en attente : expérience, pièce et réserve de 16 crédits après les frais requises.');
    r.stage=1;r.minute=round(m);log(s,n,m,'permit',s.name+' a obtenu un lot et payé son permis.');return true;
   case 'exp_frame':
    if(n.id!==s.founder||r.stage!==1||m-r.minute<100||!finance.invest(n,12,{materials:2,reserve:12}))return reject(s,n,m,'Montage repoussé : le permis, deux pièces et une réserve sont nécessaires.');
    r.stage=2;r.minute=round(m);log(s,n,m,'build','L’ossature de '+s.name+' est montée. Pas encore de vente.');return true;
   case 'exp_open':
    if(n.id!==s.founder||r.stage!==2||m-r.minute<100||!finance.invest(n,10,{food:10,reserve:12}))return reject(s,n,m,'Ouverture refusée : le comptoir doit avoir un premier stock et le propriétaire une réserve.');
    r.stage=3;r.stock=10;r.minute=round(m);if(cases.has(s.id))cases.get(s.id).accepted=r.minute;log(s,n,m,'open',s.name+' ouvre, avec un premier stock et un poste affiché.');return true;
   case 'exp_learn':
    if(r.stage!==3||r.hire||!s.applicants.includes(n.id)||!worker(s,r)||!finance.invest(n,2,{reserve:12}))return reject(s,n,m,'La formation demande un comptoir ouvert, un formateur présent et une petite réserve.');
    r.formed[n.id]=Math.min(8,(r.formed[n.id]||0)+3);log(s,n,m,'learn','Fait un essai accompagné : accueil, stock et préparation.');return true;
   case 'exp_apply':
    if(r.stage!==3||r.hire||r.app||oldTrade(n)||!s.applicants.includes(n.id)||n.xp+(r.formed[n.id]||0)<s.hireXp)return reject(s,n,m,'Candidature en attente : poste et expérience doivent être confirmés par Master of the Game.');
    r.app={id:n.id,day:day(m),state:'applied'};log(s,n,m,'application','Dépose une candidature et garde son poste actuel en attendant.');return true;
   case 'exp_accept':
    if(r.stage!==3||r.hire||r.app?.id!==n.id||r.app.state!=='offered'||oldTrade(n)||n.xp+(r.formed[n.id]||0)<s.hireXp||actors.get(s.founder).credits<12)return reject(s,n,m,'Changement refusé : offre, qualification et réserve de fonctionnement obligatoires.');
    r.hire=n.id;r.app=null;r.minute=round(m);log(s,n,m,'hired','Accepte le poste. Ses prochains quarts non essentiels auront lieu à '+s.name+'.');return true;
   case 'exp_buy':
    if(r.stage!==3||r.stock<1||finance.pantry(n)>=8||!worker(s,r)||!finance.trade(n,actors.get(s.founder),s.price,8))return reject(s,n,m,'Pas d’achat : le comptoir doit être ouvert, approvisionné et abordable.');
    r.stock--;r.sold++;finance.portion(n);log(s,n,m,'sale','Achète : '+s.item+' · '+s.price+' crédits.');return true;
   default:return false;
  }
 }
 function onWage(n,m){
  const s=knownSites.get(n.plan?.expansionSite),r=outlets.get(s?.id);
  if(!r||r.stage!==3||!at(n,s)||n.id!==s.founder&&n.id!==r.hire)return;
  if(n.id===s.founder&&r.app?.state==='applied'&&day(m)>r.app.day){
   if(n.credits>=12&&actors.get(r.app.id).xp+(r.formed[r.app.id]||0)>=s.hireXp){
    r.app.state='offered';r.minute=round(m);log(s,n,m,'offer','Une offre est affichée : qualification et réserve vérifiées. La candidature reste libre.');
   }
  }
  if(r.stock<12&&finance.invest(n,3,{food:4,reserve:12})){r.stock+=4;log(s,n,m,'supply','Réapprovisionne quatre portions à partir du stock de la ville.');}
 }
 function outlet(id){
  const s=knownSites.get(id),r=outlets.get(id);if(!s||!r)return null;
  const onDuty=worker(s,r);
  return {...s,...r,status:phases[r.stage],ready:r.stage===3&&r.stock>0&&!!onDuty,staff:onDuty?.name||null,
   ownerName:actors.get(s.founder)?.name,hireName:actors.get(r.hire)?.name||null,applicantName:actors.get(r.app?.id)?.name||null};
 }
 function reportVacancy(id,minute){
  const row=outlets.get(id);
  if(!row||row.stage!==2||!validInt(Math.floor(minute),row.minute,limit)||cases.has(id))return false;
  cases.set(id,{opened:round(minute),accepted:null});revision++;return true;
 }
 function mandate(id){
  const site=knownSites.get(id),row=outlets.get(id),c=cases.get(id),n=actors.get(site?.founder);
  if(!row||row.stage<2||!n)return null;
  const confirm=row.stage===3,backup=confirm&&row.hire?actors.get(row.hire):null;
  const atWork=worker(site,row);
  return {id,name:site.name,stage:row.stage,caseOpened:c?.opened??null,acceptedAt:c?.accepted??null,
   candidate:n.name,profession:n.role||null,skill:site.skill,minimumExperience:site.baseXp,hasExperience:n.xp>=site.baseXp,
   status:!confirm?'vacant':backup?'staffed':'assigned',
   operator:confirm?n.name:null,backup:backup?.name||null,contact:confirm?atWork?.name||null:null,
   siteId:site.id};
 }
 function saleToPlayer(id,actorPoint,charge,m){
  const s=knownSites.get(id),v=outlet(id),r=outlets.get(id),owner=actors.get(s?.founder);
  if(!v?.ready||!owner||owner.credits+s.price>limit||!actorPoint||Math.hypot(actorPoint.x-s.workX,actorPoint.z-s.z)>2.7)return {ok:false,message:'Approchez du comptoir ouvert. Il faut une personne présente et du stock.'};
  const receipt=charge(s.product);
  if(!receipt?.ok)return receipt||{ok:false,message:'Achat non effectué.'};
  r.stock--;r.sold++;owner.credits+=s.price;log(s,owner,m,'sale','Une portion est vendue à Cindy. Le prix rejoint le comptoir.');return receipt;
 }
 function scene(a,b,{place,minute}){
  if(place!=='street')return null;
  const s=knownSites.get(a.plan?.expansionSite);
  if(!s||s.id!==b.plan?.expansionSite||!at(a,s)||!at(b,s))return null;
  const buyer=[a,b].find(n=>{const x=moments.get(n.id);return x&&x.id===s.id&&minute-x.minute<25&&['application','sale','hired'].includes(x.type);});
  if(!buyer)return null;
  const other=buyer.id===a.id?b:a,kind=moments.get(buyer.id).type;
  const texts=kind==='sale'?['Je prends un peu de ce que tu vends. C’est pour ce soir.','C’est prêt. J’écris le prix sur l’ardoise.']:
   kind==='hired'?['J’ai accepté le poste. Je commence au prochain quart.','Je te montre les stocks avant la première commande.']:
   ['J’ai laissé ma candidature. Je garde mon poste tant que je n’ai pas de réponse.','Bonne idée. L’offre sera affichée ici si elle est approuvée.'];
  return {moment:s.id+':'+buyer.id+':'+moments.get(buyer.id).minute,reward:'transaction',delta:0,
   lines:texts.map((text,i)=>({speakerId:i?other.id:buyer.id,listenerId:i?buyer.id:other.id,text}))};
 }
 return {plan,act,onWage,outlet,saleToPlayer,scene,mandate,reportVacancy,
  get revision(){return revision;},all:()=>available.map(s=>outlet(s.id)),events:()=>events.slice(-14).reverse(),
  role: id=>{const n=actors.get(id),s=n&&oldTrade(n);return s?(id===s.founder?'Tient ':'Employé du comptoir : ')+s.name:null;},
  reply(id,txt){
   if(!/(?:commerce|comptoir|nouveau poste|emploi|postul|recrut|magasin)/i.test(txt))return null;
   const n=actors.get(id),s=n&&oldTrade(n);return s?(id===s.founder?'J’ai ouvert '+s.name+'. Je vends '+s.item.toLowerCase()+' quand quelqu’un est au comptoir.':'Je travaille maintenant à '+s.name+'. Mes quarts publics sont restés les mêmes.'):null;
  },
  snapshot:()=>({anchor,version:1,...(cases.size?{mandates:Object.fromEntries([...cases].map(([id,c])=>[id,{...c}]))}:{}),outlets:[...outlets.values()].map(r=>({...r,app:r.app?{...r.app}:null,last:{...r.last},formed:{...r.formed}})),events:events.map(e=>({...e}))})};
}
