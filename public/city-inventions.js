// An idea is not a world action. Only an authored, affordable recipe reaches
// production; actual output is finite, and exists only after on-site work.
const MAX_MINUTE=1e8, MAX_DREAMS=24, MAX_BATCHES=3, MIN_BATCH_GAP=1440, FINISH_PAUSE=180;
const STAPLES='cereales-serre',MILL='farine-jardin';
const RENEWABLE_CROPS=new Set([STAPLES,'banane']);
const recipes=Object.freeze({
 [STAPLES]:Object.freeze({name:'Céréales de la serre',item:'céréales des serres',yields:16,minutes:1440,cost:5,reserve:0,food:0,materials:0,
  places:Object.freeze(['jardin']),actors:Object.freeze(['iris','nami']),
  plan:'Sème un bac de céréales et contrôle son eau. Il faut une journée de croissance.',
  finish:'Récolte 16 unités mûres. Elles entrent dans le stock de la serre.'}),
 [MILL]:Object.freeze({name:'Farine du Jardin',item:'farine du Jardin',yields:16,minutes:12,cost:0,reserve:0,food:0,materials:0,
  places:Object.freeze(['jardin']),actors:Object.freeze(['nami']),
  plan:'Charge un lot entier de céréales mûres au moulin. Il n’y a pas encore de farine disponible.',
  finish:'Récupère les seize mesures de farine du moulin. Elles sont en réserve au Jardin, pas au fournil.'}),
 banane:Object.freeze({name:'Bananes de la serre',item:'banane',yields:3,minutes:2880,cost:8,reserve:12,food:2,materials:1,
  places:Object.freeze(['jardin']),actors:Object.freeze(['iris','finn','nami','hana']),
  plan:'Entretenir un bananier déjà en fruits : eau, tuteur et deux jours pour finir la maturation.',
  finish:'Récolte trois bananes mûres. Elles entrent dans la réserve du Jardin.'}),
 'lampe-reparee':Object.freeze({name:'Lampe de banc remise en service',item:'lampe réparée',yields:1,minutes:45,cost:5,reserve:11,food:0,materials:1,
  places:Object.freeze(['fabrique']),actors:Object.freeze(['kael','maya','enzo','malik']),
  plan:'Déposer la lampe défaillante de l’établi, vérifier le contact et réserver une pièce de remplacement.',
  finish:'Termine le remplacement et teste l’interrupteur. La lampe réparée retourne au stock de l’atelier.'}),
 'skate-assiste':Object.freeze({name:'Planche de skate à assistance',item:'skate_planche',yields:1,minutes:60,cost:8,reserve:12,food:0,materials:2,
  places:Object.freeze(['fabrique']),actors:Object.freeze(['kael','maya','malik']),
  plan:'Réserver les matériaux, assembler le plateau et ses roues, puis vérifier sa stabilité à l’établi.',
  finish:'La planche a été assemblée et testée. Un exemplaire est livré au stock du comptoir électronique.',stockOutput:true}),
 'pince-modulaire':Object.freeze({name:'Pince de service à poignée interchangeable',item:'pince modulaire',yields:1,minutes:90,cost:7,reserve:12,food:0,materials:2,
  places:Object.freeze(['atelier']),actors:Object.freeze(['anouk','amir','emma','leon']),
  plan:'Prévoir une charnière et une poignée récupérée. Tester la pince avec une charge avant de la donner au comptoir.',
  finish:'Assemble les deux pièces et teste la prise. Une pince modulaire est disponible à l’atelier.'})
});
const imaginations=Object.freeze({
 'banane-infinie':'Et si une banane repoussait instantanément à chaque bouchée? Ce serait drôle, mais aucune serre ne peut faire ça.',
 'vaisselle-teleportee':'J’imagine des bols qui se téléportent du comptoir à l’évier. Il faut encore les porter pour vrai.',
 'lampe-eternelle':'Une lampe qui éclaire sans recevoir d’énergie… une belle idée pour une histoire, pas pour cet établi.'
});
const imaginativeActors=['elio','sol','cora','romy','theo','zara','lila','uma'];
const validMinute=m=>Number.isInteger(m)&&m>=0&&m<=MAX_MINUTE;
const exact=(r,k)=>r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).sort().join(',')===k;
const bucket=(m)=>Math.floor(m/1440);
const owns=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const norm=m=>typeof m==='number'&&Number.isFinite(m)&&m>=0&&m<=MAX_MINUTE?Math.floor(m):null;
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
function canUsePlace(n,recipe,locate){
 if(!n?.plan||n.walking||n.route?.length||n.held||n.busy||n.sleeping||
    !['work','leisure','errand','social'].includes(n.plan.kind)||!recipe.places.includes(n.plan.place)||typeof locate!=='function')return false;
 const location=locate(n);
 if(location)return ['venue','outdoor'].includes(location.type)&&location.venueId===n.plan.place;
 // The Garden work plot is open-air (residentInterior intentionally returns
 // null there). In that case require the actual surface coordinates.
 return n.plan.place==='jardin'&&Math.hypot(n.x-5.8,n.z+17)<=5.5;
}
export const INVENTION_RECIPES=recipes;
// Read only the recognized product's fulfillment path. No arbitrary request
// can create a recipe, create stock, place an order or assign an owner.
export function skateSupplyStage({stock,projects,shipment,inRetailCatalogue}={}){
 if(!Number.isInteger(stock)||stock<0||stock>3||inRetailCatalogue!==false)return null;
 if(stock>0)return {status:'in-stock',label:'Exemplaire en réserve au comptoir. Aucune vente ni remise confirmée.',stock};
 const project=Array.isArray(projects)&&projects.find(p=>p?.recipe==='skate-assiste'&&p.finishedAt===null);
 if(project)return {status:'in-workshop',label:'Fabrication engagée en atelier. Aucun exemplaire remis au comptoir.',stock};
 const pending=shipment?.id==='skate_import'?shipment.pending:null;
 if(pending&&Number.isInteger(pending.remaining)&&pending.remaining>=0)return {
  status:pending.remaining?'in-transit':'await-receipt',
  label:pending.remaining?'Commande du port en livraison. Rien n’est en stock.':'Livraison au dépôt. Le personnel du comptoir doit encore la réceptionner.',stock
 };
 return {status:'missing',label:'Aucune planche au catalogue de la caisse ni en réserve. Une fabrication ou une commande doit être validée avant de pouvoir en obtenir une.',stock};
}

export function validateCityInventions(saved,known){
 if(!exact(saved,'dreams,projects,version')&&!exact(saved,'dreams,projects,uses,version')||saved.version!==1||typeof known!=='function'||
   !Array.isArray(saved.projects)||saved.projects.length>Object.keys(recipes).length*MAX_BATCHES||
   !Array.isArray(saved.dreams)||saved.dreams.length>MAX_DREAMS)return false;
 const perRecipe=new Map(),dreamKeys=new Set(),counts=new Map();
 for(const r of saved.projects){
  if(!(r?.recipe===MILL?exact(r,'actor,finishedAt,minute,recipe,source'):exact(r,'actor,finishedAt,minute,recipe'))||!known(r.actor)||!owns(recipes,r.recipe)||!validMinute(r.minute))return false;
  const recipe=recipes[r.recipe],prior=perRecipe.get(r.recipe)||[];
  if(!recipe.actors.includes(r.actor)||prior.length>=MAX_BATCHES||prior.length&&(
   prior.at(-1).minute+MIN_BATCH_GAP>r.minute||prior.at(-1).finishedAt===null||prior.at(-1).finishedAt+FINISH_PAUSE>r.minute)||
   r.finishedAt!==null&&(!validMinute(r.finishedAt)||r.finishedAt<r.minute+recipe.minutes))return false;
  prior.push(r);perRecipe.set(r.recipe,prior);
  if(r.finishedAt!==null)counts.set(r.recipe,(counts.get(r.recipe)||0)+recipe.yields);
 }
 const milling=perRecipe.get(MILL)||[],harvests=perRecipe.get(STAPLES)||[];
 if(milling.length>1||milling.some(p=>{
  if(typeof p.source!=='string'||!/^cereales-serre:(0|[1-9][0-9]{0,8}):0$/.test(p.source))return true;
  const source=Number(p.source.split(':')[1]),row=harvests.find(h=>h.minute===source);
  return source+recipes[STAPLES].minutes>p.minute||(!row?!(harvests[0]?.minute>source):
   row.finishedAt===null||row.finishedAt>p.minute||(saved.uses?.[STAPLES]||0)<recipes[STAPLES].yields);
 }))return false;
 for(const d of saved.dreams){
  if(!exact(d,'actor,idea,minute')||!known(d.actor)||!owns(imaginations,d.idea)||!validMinute(d.minute))return false;
  const key=d.actor+':'+bucket(d.minute);
  if(dreamKeys.has(key))return false;dreamKeys.add(key);
 }
 if(Object.hasOwn(saved,'uses')){
  if(!saved.uses||typeof saved.uses!=='object'||Array.isArray(saved.uses)||Object.keys(saved.uses).some(id=>
   !owns(recipes,id)||!Number.isInteger(saved.uses[id])||saved.uses[id]<1||saved.uses[id]>(counts.get(id)||0)))return false;
 }
 return true;
}
export function createCityInventions({residents=[],saved,invest,onAction,needsOutput,storeOutput,wantStaples,investStaples,canMill,atMill}={}){
 const cast=new Map(residents.map(n=>[n.id,n]));
 const safe=validateCityInventions(saved,id=>cast.has(id))?saved:null;
 const projects=(safe?.projects||[]).map(r=>({...r})),dreams=(safe?.dreams||[]).map(r=>({...r})),blocked=new Map();
 const uses={...(safe?.uses||{})};
 let revision=0,nextScan=0,settlingStaples=false;
 function publish(actor,recipe,minute,type){
  revision++;
  const e=recipes[recipe];
  if(e)onAction?.({type,actor,recipe,minute,label:e.name,note:type==='fabrication'?e.finish:e.plan});
 }
 // Keep the ledger bounded without imposing a lifetime production cap.
 // Only a whole spent harvest at the oldest end may leave the active shelf.
 const canRotate=(id,prior)=>RENEWABLE_CROPS.has(id)&&prior.length===MAX_BATCHES&&
  prior[0]?.finishedAt!==null&&(uses[id]||0)>=recipes[id].yields;
 const atCrop=(actor,locate)=>{const p=actor&&locate?.(actor);return actor?.plan?.kind==='work'&&p?.type==='venue'&&p.venueId==='jardin';};
 function millTask(minute){
  const at=norm(minute);
  if(at===null)return null;
  const p=projects.find(x=>x.recipe===MILL);
  if(p)return p.finishedAt===null?{actor:p.actor,ready:p.minute+recipes[MILL].minutes,source:p.source}:null;
  const lot=stapleOffer(at);
  return lot&&canMill?.(lot,at)===true?{actor:'nami',ready:at,source:lot.id}:null;
 }
 function startMill(actor,at){
  const task=millTask(at);
  if(!task||task.actor!==actor.id||task.ready>at||projects.some(p=>p.recipe===MILL)||atMill?.(actor)!==true)return false;
  if(!reserveStapleLot(task.source,at,()=>true))return false;
  projects.push({actor:actor.id,recipe:MILL,minute:at,finishedAt:null,source:task.source});
  publish(actor.id,MILL,at,'projet');return true;
 }
 function propose(npcId,recipeId,{minute,locate}={}){
  const at=norm(minute),actor=cast.get(npcId),recipe=owns(recipes,recipeId)?recipes[recipeId]:null;
  if(at===null||!actor||!recipe||!recipe.actors.includes(npcId)||!canUsePlace(actor,recipe,locate))return false;
  if(recipeId===MILL)return startMill(actor,at);
  if(recipe.stockOutput&&needsOutput?.(recipeId)!==true)return false;
  const staples=recipeId===STAPLES;
  if(staples&&(settlingStaples||wantStaples?.()!==true||!atCrop(actor,locate)))return false;
  const prior=projects.filter(p=>p.recipe===recipeId);
  const rotate=canRotate(recipeId,prior);
  if(prior.length>=MAX_BATCHES&&!rotate||prior.some(r=>r.finishedAt===null)||prior.some(r=>r.minute+MIN_BATCH_GAP>at||r.finishedAt+FINISH_PAUSE>at))return false;
  const paid=staples?investStaples?.(actor,recipe.cost,at):invest?.(actor,recipe.cost,{reserve:recipe.reserve,food:recipe.food,materials:recipe.materials});
  if(!paid){
   const prior=blocked.get(npcId);
   if(!prior||prior.recipe!==recipeId||at-prior.minute>=60){
    blocked.set(npcId,{recipe:recipeId,label:recipe.name,minute:at,note:'Projet en attente : crédits, réserve personnelle ou fournitures insuffisants.'});
    revision++;
   }
   return false;
  }
  if(rotate){
   projects.splice(projects.indexOf(prior[0]),1);
   uses[recipeId]-=recipe.yields;if(uses[recipeId]===0)delete uses[recipeId];
  }
  blocked.delete(npcId);projects.push({actor:npcId,recipe:recipeId,minute:at,finishedAt:null});publish(npcId,recipeId,at,'projet');
  return true;
 }
 function imagine(npcId,idea,{minute}={}){
  const at=norm(minute),actor=cast.get(npcId);
  if(at===null||!actor||!owns(imaginations,idea)||dreams.some(d=>d.actor===npcId&&bucket(d.minute)===bucket(at)))return false;
  dreams.push({actor:npcId,idea,minute:at});if(dreams.length>MAX_DREAMS)dreams.shift();
  revision++; // No onAction, no ledger entry, no charge, no material object.
  return true;
 }
 function advance({minute,locate,paused=false}={}){
  const at=norm(minute);
  if(paused||at===null||at<nextScan)return;
  nextScan=at+12;
  for(const p of projects){
   if(p.finishedAt!==null)continue;
   const e=recipes[p.recipe];
   if(at>=p.minute+e.minutes&&canUsePlace(cast.get(p.actor),e,locate)&&(p.recipe!==STAPLES||atCrop(cast.get(p.actor),locate))&&
      (p.recipe!==MILL||atMill?.(cast.get(p.actor))===true)){
    if(e.stockOutput){
     if(storeOutput?.(cast.get(p.actor),e.item,e.yields,at)!==true)continue;
     uses[p.recipe]=(uses[p.recipe]||0)+e.yields;
    }
    p.finishedAt=at;publish(p.actor,p.recipe,at,'fabrication');
   }
  }
  for(const [id,e] of Object.entries(recipes)){
   const prior=projects.filter(p=>p.recipe===id),last=prior.at(-1);
   if(last&&(last.finishedAt===null||at-last.minute<MIN_BATCH_GAP||at-last.finishedAt<FINISH_PAUSE)||prior.length>=MAX_BATCHES&&!canRotate(id,prior))continue;
   const eligible=e.actors.filter(id=>canUsePlace(cast.get(id),e,locate)).sort((a,b)=>hash(b+bucket(at))-hash(a+bucket(at)));
   for(const actor of eligible)if(propose(actor,id,{minute:at,locate}))break;
  }
  const day=bucket(at);
  if(!dreams.some(d=>bucket(d.minute)===day)){
   const eligible=imaginativeActors.filter(id=>{
    const n=cast.get(id);return n?.plan?.kind==='leisure'&&!n.walking&&!n.route?.length&&!n.sleeping&&!n.held&&!n.busy;
   });
   const npc=eligible[hash('rêve:'+day)%eligible.length],ideas=Object.keys(imaginations);
   if(npc)imagine(npc,ideas[hash(npc+day)%ideas.length],{minute:at});
  }
 }
 const projectView=r=>{const e=recipes[r.recipe];return {...r,label:e.name,item:e.item,quantity:r.finishedAt===null?0:e.yields,
  place:e.places[0],note:r.finishedAt===null?e.plan:e.finish,readyAfter:r.minute+e.minutes,cost:e.cost,food:e.food,materials:e.materials};};
 function overview(){
  const stock=Object.fromEntries(Object.keys(recipes).filter(k=>k===STAPLES?wantStaples||projects.some(p=>p.recipe===k):k!==MILL||projects.some(p=>p.recipe===k)).map(k=>[k,0]));
  for(const p of projects)if(p.finishedAt!==null)stock[p.recipe]+=recipes[p.recipe].yields;
  for(const [id,n] of Object.entries(uses))stock[id]-=n;
  return {projects:projects.map(projectView),stock};
 }
 function objectsAt(place){
  return Object.entries(recipes).filter(([,recipe])=>recipe.places.includes(place)).flatMap(([id,recipe])=>
   projects.filter(p=>p.finishedAt!==null&&p.recipe===id).flatMap(
    p=>Array.from({length:recipe.yields},(_,i)=>({id:id+':'+p.minute+':'+i,recipe:id,item:recipe.item,actor:p.actor,created:p.finishedAt}))).slice(uses[id]||0));
 }
 // Use only after the caller has checked its own access/location/transaction.
 // No output can be withdrawn before it has materialized at the right site.
 function takeProduce(id,quantity=1,expectedUnit=null){
  if(!owns(recipes,id)||id===MILL||id===STAPLES&&settlingStaples||!Number.isInteger(quantity)||quantity<1)return false;
  const produced=projects.filter(p=>p.finishedAt!==null&&p.recipe===id).length*recipes[id].yields;
  if(produced-(uses[id]||0)<quantity)return false;
  if(expectedUnit!==null){
   if(quantity!==1||typeof expectedUnit!=='string')return false;
   const first=objectsAt(recipes[id].places[0]).find(x=>x.recipe===id);
   if(first?.id!==expectedUnit)return false;
  }
  uses[id]=(uses[id]||0)+quantity;revision++;return true;
 }
 function millBagOffer(minute){
  const at=norm(minute),p=projects.find(p=>p.recipe===MILL&&p.finishedAt!==null);
  if(at===null||!p||p.finishedAt>at)return null;
  const used=uses[MILL]||0;
  if(used!==0)return null; // first bag only; later consignments need independent receipts
  return {id:MILL+':'+p.minute+':0',source:p.source,quantity:2};
 }
 function takeMillBag(id,quantity,minute){
  const offer=millBagOffer(minute);
  if(!offer||offer.id!==id||quantity!==offer.quantity)return false;
  uses[MILL]=quantity;revision++;return true;
 }
 function stapleOffer(minute){
  const at=norm(minute),quantity=recipes[STAPLES].yields;
  if(at===null)return null;
  const first=objectsAt('jardin').filter(x=>x.recipe===STAPLES).slice(0,quantity);
  const id=first[0]?.id;
  if(!id||first.length!==quantity||!id.endsWith(':0')||first.some((u,i)=>u.created>at||u.id!==id.slice(0,-1)+i))return null;
  return {id,quantity,actor:first[0].actor};
 }
 function reserveStapleLot(id,minute,settle){
  const offer=stapleOffer(minute);
  if(settlingStaples||!offer||offer.id!==id||typeof settle!=='function')return false;
  settlingStaples=true;
  try{
   if(settle()!==true)return false;
   uses[STAPLES]=(uses[STAPLES]||0)+offer.quantity;revision++;
   return true;
  }finally{settlingStaples=false;}
 }
 return Object.freeze({advance,propose,imagine,overview,objectsAt,takeProduce,millTask,millBagOffer,takeMillBag,stapleOffer,reserveStapleLot,get revision(){return revision;},
  report:id=>({blocked:blocked.has(id)?{...blocked.get(id)}:null,projects:projects.filter(p=>p.actor===id).map(projectView),thoughts:dreams.filter(d=>d.actor===id).map(d=>({minute:d.minute,text:imaginations[d.idea]}))}),
  snapshot:()=>({version:1,projects:projects.map(p=>({...p})),dreams:dreams.map(d=>({...d})),...(Object.keys(uses).length?{uses:{...uses}}:{})})
 });
}
