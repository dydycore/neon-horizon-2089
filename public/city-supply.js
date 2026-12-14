import {CRAFT_PARTS} from './city-crafting.js';
// Fictional procurement. Need, budget, transport, receiving and shelf space
// are distinct. Supplier orders are never sent outside the game.
const config=Object.freeze({
 cantine:Object.freeze({id:'cantine',name:'Cantine des voisins',manager:'alba',staff:['alba','tao'],kind:'food',goods:'unités d’ingrédients de base',quantity:16,cost:9,low:64,cap:400,delay:12,
  words:/\b(?:ingredients?|bouffe|nourriture|repas|legumes?|portions?|provisions?|fruit)\b/}),
 electronique:Object.freeze({id:'electronique',name:'Comptoir électronique',manager:'enzo',staff:['enzo','lucas'],kind:'materials',goods:'composants de réparation',quantity:6,cost:12,low:11,cap:100,delay:18,
  words:/\b(?:composants?|pieces?|electronique|radio|circuit|cartes?|resistances?|ecrans?|ordinateurs?)\b/}),
 skate_import:Object.freeze({id:'skate_import',venue:'electronique',name:'Comptoir électronique · livraison du port',manager:'enzo',staff:['enzo','lucas'],kind:'skate',goods:'planche de skate à assistance',quantity:1,cost:16,low:0,cap:3,delay:24,
  words:/\b(?:skate(?:board)?|planche de skate)\b/}),
 bibliotheque:Object.freeze({id:'bibliotheque',name:'Mnémothèque des voix',manager:'ada',staff:['ada','remy'],kind:'media',goods:'cartouches de consultation',quantity:5,cost:8,low:2,cap:14,delay:16,
  words:/\b(?:cartouches?|chroniques?|archives?|mediatheque|bibliotheque|supports?|livres?)\b/})
});
const MORNING_REASON='À l’ouverture, Tao commande le lot prévu par Alba.';
const componentFrom=s=>/\b(?:ecrans?|afficheurs?)\b/.test(s)?'screen':/\b(?:cartes? de calcul)\b/.test(s)?'board':/\b(?:cellules?|batteries?)\b/.test(s)?'cell':/\bdiodes?\b/.test(s)?'diode':/\bboitiers?\b/.test(s)?'housing':null;
const validComponent=x=>x===undefined||x===null||Object.hasOwn(CRAFT_PARTS,x);
const rows=Object.values(config),max=1e8,MAX_LOG=36,MEDIA_START=6,DEPOT_START=64;
const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const record=(x,list)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===list;
const norm=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const cleanReason=s=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=110;
const place=id=>typeof id==='string'&&Object.hasOwn(config,id)?config[id]:null;
const bounded=m=>Math.max(0,Math.min(max,Math.floor(m)));
const gardenLot=(id,m)=>typeof id==='string'&&/^cereales-serre:(0|[1-9][0-9]{0,8}):0$/.test(id)&&Number(id.split(':')[1])+1440<=m;
const GARDEN_PRICE=7, RELIEF_DELAY=30, GARDEN_RELIEF='nami', DEPOT_RELIEF='hugo';
const ECHO_PROPOSAL_TTL=90, ECHO_NEED_LEAD=16;
const validCantineCargo=(r,known)=>r.site==='cantine'&&known('miko')&&r.remaining===0&&
 (record(r,'minute,moved,pickedAt,reason,remaining,site')||record(r,'carrier,minute,moved,pickedAt,reason,remaining,site')&&r.carrier===DEPOT_RELIEF&&known(r.carrier)||(record(r,'lot,minute,moved,pickedAt,reason,remaining,site')||record(r,'carrier,lot,minute,moved,pickedAt,reason,remaining,site')&&r.carrier===GARDEN_RELIEF&&known(r.carrier))&&gardenLot(r.lot,r.minute))&&
 integer(r.pickedAt,r.minute+1,max)&&typeof r.moved==='boolean';
const validLockerCargo=(r,known)=>r.site==='cantine'&&r.remaining===0&&r.moved===true&&
 (record(r,'depositedAt,minute,moved,pickedAt,reason,remaining,site')&&known('miko')||
  record(r,'carrier,depositedAt,minute,moved,pickedAt,reason,remaining,site')&&r.carrier===DEPOT_RELIEF&&known(r.carrier))&&
 integer(r.pickedAt,r.minute+1,max)&&integer(r.depositedAt,r.pickedAt+1,max);
export function cantineLockerLayout(door,canStand,entrances=[]){
 if(!door||![door.x,door.z,door.yaw].every(Number.isFinite)||typeof canStand!=='function')return null;
 const c=Math.cos(door.yaw),s=Math.sin(door.yaw);
 const point=(side,depth)=>({x:door.x+c*side-s*depth,z:door.z+s*side+c*depth});
 for(const side of [2.52,-2.52,3.05,-3.05,4.45,-4.45,4.85,-4.85]){
  const approach=point(side,1.22),face=point(side,.16);
  // Reserve both the existing front-door width and the box's own half-width.
  // An empty sidewalk cell in front of a neighbouring door is not a wall bay.
  if(entrances.some(e=>e?.door&&Math.hypot(e.door.x-face.x,e.door.z-face.z)<(e.width||2.15)/2+.72))continue;
  if(canStand(approach.x,approach.z,.39))return {approach,face,yaw:door.yaw};
 }
 return null;
}
export function validateCitySupply(value,known){
 if((!record(value,'events,media,orders,version,visits,wear')&&!record(value,'events,media,orders,retired,version,visits,wear')&&
     !record(value,'cantineDepot,events,media,orders,version,visits,wear')&&!record(value,'cantineDepot,events,media,orders,retired,version,visits,wear'))||
    Object.hasOwn(value,'cantineDepot')&&(!known('alba')||!integer(value.cantineDepot,0,DEPOT_START)||value.cantineDepot%config.cantine.quantity)||Object.hasOwn(value,'retired')&&!integer(value.retired,0,max)||value.version!==1||!integer(value.media,0,config.bibliotheque.cap)||!integer(value.wear,0,2)||
    !value.visits||typeof value.visits!=='object'||Array.isArray(value.visits)||Object.keys(value.visits).length>52||
    !Object.entries(value.visits).every(([id,k])=>known(id)&&typeof k==='string'&&k.length>0&&k.length<=100)||
    !Array.isArray(value.orders)||value.orders.length>rows.length||new Set(value.orders.map(r=>r?.site)).size!==value.orders.length||
    !Array.isArray(value.events)||value.events.length>MAX_LOG)return false;
 if(!value.orders.every(r=>{const f=place(r?.site);return f&&known(f.manager)&&(record(r,'minute,reason,remaining,site')||record(r,'component,minute,reason,remaining,site')&&r.site==='electronique'&&validComponent(r.component)||validCantineCargo(r,known)||validLockerCargo(r,known)||r.site==='cantine'&&record(r,'lot,minute,reason,remaining,site')&&r.remaining===0&&gardenLot(r.lot,r.minute))&&integer(r.minute,0,max)&&
    Number.isFinite(r.remaining)&&r.remaining>=0&&r.remaining<=f.delay&&cleanReason(r.reason);}))return false;
 return value.events.every(r=>{
  const f=place(r?.site);return f&&(record(r,'actor,minute,reason,site,type')||record(r,'actor,component,minute,reason,site,type')&&r.site==='electronique'&&validComponent(r.component)||r.site==='cantine'&&record(r,'actor,lot,minute,reason,site,type')&&gardenLot(r.lot,r.minute))&&['shop_order','shop_supply'].includes(r.type)&&
    known(r.actor)&&(r.type==='shop_order'?r.actor===f.manager:f.staff.includes(r.actor))&&integer(r.minute,0,max)&&cleanReason(r.reason);
 });
}
// A carried shipment is already in the courier’s custody. A regular
// shift can defer pickup, but it must not abandon a crate halfway.
export function cantineDutyAllowed(base,duty,{cargo,venueOpen}={}){
 if(!base||!duty||base.meetingId||venueOpen===false)return false;
 return base.kind!=='work'||base.place==='gare'||duty.relief===true&&duty.task==='collect'&&base.place==='jardin'||duty.task==='deliver'&&duty.place==='cantine'&&!!cargo;
}
// The pickup site must admit the courier now, and must still be open
// around the supplier’s expected arrival when he starts walking early.
export function cantinePickupWindow(base,duty,minute,openAt){
 if(duty?.task!=='collect'||!['gare','jardin'].includes(duty.place)||!Number.isFinite(minute)||typeof openAt!=='function')return false;
 return cantineDutyAllowed(base,duty,{venueOpen:openAt(duty.place,minute)===true})&&
   (duty.eta==null||openAt(duty.place,duty.eta)===true)&&openAt('cantine',Math.max(minute,duty.eta??minute)+50)===true;
}
// A carrier owns the paid crate until receipt. Only accept the depot run
// if the route has a free block; otherwise keep that person's commitments.
export function depotRouteWindow(minute,baseAt){
 if(!Number.isFinite(minute)||typeof baseAt!=='function')return false;
 for(let offset=0;offset<=165;offset+=5){
  const b=baseAt(minute+offset);
  if(!b||b.meetingId||['sleep','rest','hygiene'].includes(b.kind)||
     b.kind==='work'&&b.place!=='gare')return false;
 }
 return true;
}
// Stock ordered but not yet picked up is not a work load. Track each
// ingredient independently even when a trolley carries two of them.
export function cantineDeliveryCargo(actor,staples,produce){
 if(typeof actor!=='string'||!actor)return null;
 if(staples?.id)return {...staples,kind:'staples'};
 return produce?.status==='carrying'&&produce.carrier===actor&&produce.id?
  {id:produce.id, source:produce.source,kind:'produce'}:null;
}
// A dispatch, an air arrival and a staffed handoff are separate facts.
// This read model cannot reserve a shipment or change either inventory.
export function describeCantineFreight(job,{ride,planKey,venueOpen,inside=false,atPost=false,receiverReady=false,name,kind='staples'}={}){
 if(job?.status!=='carrying'||!job.carrier)return job;
 const who=typeof name==='string'&&name.trim()?name:'Le livreur';
 const load=kind==='produce'?'le lot de fruits':'la caisse';
 const Load=load[0].toUpperCase()+load.slice(1);
 let stage='in-transit',detail=who+' transporte '+load+'.';
 const flight=ride?.work===true&&ride.owner===job.carrier&&ride.to==='venue:cantine'&&
   typeof planKey==='string'&&ride.planKey===planKey;
 if(flight&&ride.phase==='aboard'){
  stage='in-flight';detail=who+' transporte '+load+' en vol de service.';
 }else if(flight&&ride.phase==='holding'){
  stage='flight-hold';detail='Le vol de service attend une aire dégagée. '+Load+' est encore à bord.';
 }else if(flight&&ride.phase==='landed'){
  stage='landing';detail=kind==='produce'?'Le vol est arrivé. Le lot de fruits doit encore passer au comptoir.':
   'Le vol de service est arrivé. La caisse doit encore être remise au comptoir.';
 }else if(venueOpen===false){
  stage='closed';detail='La Cantine est fermée. '+who+' garde '+load+' jusqu’à la réouverture.';
 }else if(inside){
  stage=atPost?(receiverReady?'handoff':'awaiting-receiver'):'near-counter';
  detail=atPost?(receiverReady?who+' est au poste de remise. La réception reste à confirmer.':
   who+' est au poste de remise, mais personne ne peut réceptionner '+load+'.'):
   who+' est dans la Cantine, pas encore au poste de remise.';
 }else if(flight&&['reserved','en_route','waiting'].includes(ride.phase)){
  stage='boarding';detail=who+' attend d’embarquer avec '+load+'.';
 }
 return {...job,stage,detail,nearCounter:inside&&venueOpen===true};
}
export function createCitySupply({residents=[],saved,capacityStatus=()=>({}),paySupply,deliverSupply,onAction,cantineCourier,morningCantineDelegate,anticipateDepotPickup,depotRelief,cantineLocker,localStaples,getSkateStock,allowSkateImport,deliverSkate}={}){
 const cast=new Map(residents.map(a=>[a.id,a])),known=id=>cast.has(id);
 const restore=validateCitySupply(saved,known)?saved:null;
 const pending=new Map((restore?.orders||[]).map(r=>[r.site,{...r}]));
 const visits=new Map(Object.entries(restore?.visits||{}));
 // A pre-upgrade pending order already represents money spent, so adopt it without another debit.
 let cantineDepot=restore?.cantineDepot??DEPOT_START-(pending.has('cantine')&&!pending.get('cantine').lot?config.cantine.quantity:0);
 const finiteDepot=!!cantineCourier&&known('alba');
 const log=(restore?.events||[]).map(r=>({...r})),retryAt=new Map();
 let media=restore?.media??MEDIA_START,wear=restore?.wear??0,retired=restore?.retired??0,revision=0,last=null,scan=0;
 let echoProposal=null,echoRefusal=null,collecting=null;
 const actorName=id=>cast.get(id)?.name||id;
 const collector=()=>{
  const who=cantineCourier?.available?collecting:'miko';
  return who&&cantineCourier?.carryingOther?.(who)!==true?who:null;
 };
 const pickupText=(p,short=false)=>{
  const who=collector(),where=p.lot?'au Jardin':'au centre d’approvisionnement';
  return who?(short?'Attend ':'Le lot attend ')+actorName(who)+' '+where+(short?'':'.'):
   (short?'Attend un créneau de retrait ':'Le lot payé attend un créneau de retrait ')+where+(short?'':'.');
 };
 const stock=s=>{
  const counts=capacityStatus();
  const n=s.kind==='media'?media:s.kind==='skate'?getSkateStock?.():s.id==='cantine'?(counts?.cantineFood??counts?.food):counts?.[s.kind];
  return Number.isFinite(n)&&n>=0?Math.min(s.cap,Math.floor(n)):null;
 };
 function staffAt(n,s,locate,{talk=false}={}){
  const site=s.venue||s.id;
  if(!n||n.plan?.place!==site||n.plan.kind!=='work'||n.walking||n.route?.length||n.sleeping||!talk&&(n.held||n.busy)||typeof locate!=='function')return null;
  const room=locate(n);
  return room?.type==='venue'&&room.venueId===site&&room.buildingId?room.buildingId:null;
 }
 function describe(e){
  const s=place(e.site),ordering=e.type==='shop_order';
  const goods=e.lot?'unités de céréales du Jardin':e.component?CRAFT_PARTS[e.component].label+' (unités)':s.goods;
  const price=e.lot?GARDEN_PRICE:s.cost;
  return {...e,...(ordering&&e.site==='cantine'&&e.reason===MORNING_REASON?{confirmedBy:'tao'}:{}),kind:s.kind,place:s.venue||s.id,shop:s.name,goods,quantity:s.quantity,cost:ordering?price:0,
   name:actorName(e.actor),note:ordering?'Commande de '+s.quantity+' × '+goods+ ' ('+price+' cr.)'+(s.kind==='skate'?' au port d’une autre ville':'')+'. '+e.reason:
    'Réception de '+s.quantity+' × '+goods+'. Le stock est réapprovisionné.'};
 }
 function publish(e){
  log.push(e);if(log.length>MAX_LOG)log.shift();revision++;
  onAction?.(describe(e));
 }
 const partStock=(id)=>capacityStatus()?.parts?.[id]??null;
 const morningAuthorization=(s,minute,locate)=>{
  const day=Math.floor(minute/1440),time=minute%1440;
  return s.id==='cantine'&&finiteDepot&&time>=560&&time<=647&&stock(s)===0&&
   !log.some(e=>e.site===s.id&&e.type==='shop_order'&&Math.floor(e.minute/1440)===day)&&
   staffAt(cast.get('tao'),s,locate)&&morningCantineDelegate?.('tao',minute)===true;
 };
 function order(s,reason,minute,locate,{talk=false,component=null,morning=false}={}){
  const manager=cast.get(s.manager);
  if(pending.has(s.id))return 'pending';
  if(s.kind==='skate'&&allowSkateImport?.()!==true)return 'local';
  if(!manager||!staffAt(manager,s,locate,{talk})&&!(morning&&morningAuthorization(s,minute,locate)))return 'absent';
  const available=stock(s);
  if(available===null||available+s.quantity>s.cap||component&&(partStock(component)===null||partStock(component)+s.quantity>12))return 'full';
  const at=bounded(minute),offer=s.id==='cantine'&&cantineCourier?localStaples?.offer?.(at):null;
  const local=offer?.quantity===s.quantity&&gardenLot(offer.id,at);
  const fromDepot=!local&&finiteDepot&&s.id==='cantine';
  if(fromDepot&&cantineDepot<s.quantity)return 'depot';
  const part=local?{lot:offer.id}:component?{component}:{};
  const e={site:s.id,actor:s.manager,minute:at,reason,type:'shop_order',...part};
  // A garden purchase transfers only the business funds; the same crop is
  // removed from its available shelf and reserved for the named order.
  if(local){
   if(localStaples.reserve?.(offer,at,GARDEN_PRICE)!==true)return 'budget';
  }else if(paySupply?.(s.manager,at,s.cost,describe(e).note,s.venue||s.id)!==true)return 'budget';
  if(fromDepot)cantineDepot-=s.quantity;
  pending.set(s.id,{site:s.id,minute:at,reason,remaining:local?0:s.delay,...part});publish(e);return 'placed';
 }
 function receive(s,p,minute,locate){
  const available=stock(s);
  if(available===null||available+s.quantity>s.cap||p.component&&(partStock(p.component)===null||partStock(p.component)+s.quantity>12))return;
  const person=s.staff.find(id=>staffAt(cast.get(id),s,locate)&&
  (p.depositedAt!=null?cantineLocker?.receiver?.(id,minute,carrierOf(p))===true:
   s.id!=='cantine'||!cantineCourier?.receiver||cantineCourier.receiver(id,minute,carrierOf(p))===true));if(!person)return;
  const e={site:s.id,actor:person,minute:bounded(minute),reason:p.reason,type:'shop_supply',...(p.lot?{lot:p.lot}:p.component?{component:p.component}:{})};
  // The hook applies the entire physical delivery; an unavailable receiver or
  // missing storage leaves it pending without paying a second time.
  const note=describe(e).note;
  const delivered=s.kind==='skate'?deliverSkate?.(person,e.minute,s.quantity,note):
   deliverSupply?.(person,e.minute,s.kind,s.quantity,note,p.component??null,s.venue||s.id);
  if(delivered!==true)return;
  if(s.kind==='media')media+=s.quantity;
  pending.delete(s.id);if(s.id==='cantine')collecting=null;publish(e);
 }
 const carrierOf=p=>p?.pickedAt!=null?(p.carrier||'miko'):null;
 const lockerContains=p=>p?.depositedAt!=null;
 function approaching(p){
  return anticipateDepotPickup===true&&typeof cantineCourier?.available==='function'&&!p.lot&&
   p.remaining>0&&p.remaining<=config.cantine.delay;
 }
 function collectDuty(p,id,minute){
  return {id:'cantine-'+p.minute,task:'collect',place:p.lot?'jardin':'gare',...(approaching(p)&&Number.isFinite(minute)?{eta:Math.ceil(minute+p.remaining)}:{}),...(id===GARDEN_RELIEF?{relief:true}:id===DEPOT_RELIEF?{depotRelief:true}:{})};
 }
 function duty(id){
  const p=pending.get('cantine');
  if(!cantineCourier||!known(id)||!p||lockerContains(p)||p.remaining>0&&!approaching(p))return null;
  const carrier=carrierOf(p);
  if(carrier)return carrier===id?{id:'cantine-'+p.minute,task:'deliver',place:'cantine'}:null;
  return collector()===id?collectDuty(p,id):null;
 }
 function cantineTrip(p,minute,active,locate){
  if(!active||!known('miko'))return;
  const at=bounded(minute),carrier=carrierOf(p);
  if(lockerContains(p)){
   if(at>p.depositedAt)receive(config.cantine,p,minute,locate);
   return;
  }
  if(!carrier){
   if(at<=p.minute)return;
   const available=id=>cantineCourier.available?.(id,at,collectDuty(p,id,minute))===true;
   // Keep a valid assignee on the route already started. An outstanding
   // order may have a local substitute, but a loaded crate never changes hands.
   const previous=collecting;
   if(cantineCourier.available){
    if(!collecting||!available(collecting)){
     const backup=p.lot?at-p.minute>=RELIEF_DELAY?GARDEN_RELIEF:null:depotRelief===true?DEPOT_RELIEF:null;
     collecting=available('miko')?'miko':backup&&known(backup)&&available(backup)?backup:null;
    }
   }else collecting='miko';
   if(previous!==collecting)revision++;
   if(p.remaining>0||!collecting||cantineCourier.carryingOther?.(collecting)===true||cantineCourier.at?.(collecting,'collect',p.lot?'jardin':'gare')!==true)return;
   const who=collecting;collecting=null;
   p.pickedAt=at;p.moved=false;if(who!=='miko')p.carrier=who;
   revision++;cantineCourier.onProgress?.('pickup',at,p.lot?'jardin':'gare',p.lot,who);
   return;
  }
  if(!p.moved&&cantineCourier.moved?.(carrier)===true){
   p.moved=true;revision++;cantineCourier.onProgress?.('travel',at,'cantine',p.lot,carrier);
  }
  if(!p.moved||at<=p.pickedAt)return;
  if(!p.lot&&cantineLocker?.at?.(carrier,at)===true){
   p.depositedAt=at;revision++;
   cantineLocker.onDeposited?.(carrier,at);
   cantineCourier.onProgress?.('deposit',at,'cantine',null,carrier);
   return;
  }
  if(cantineCourier.at?.(carrier,'deliver')===true)receive(config.cantine,p,minute,locate);
 }
 function consults(minute,locate){
  const s=config.bibliotheque;
  if(!media||!known(s.manager))return;
  const librarian=s.staff.find(id=>staffAt(cast.get(id),s,locate));
  // Readers can use the library's self-service terminal even if the human
  // receiving desk is empty. Suppliers still need a clerk physically present.
  const room=librarian?locate(cast.get(librarian)):null;
  for(const n of cast.values()){
   if(!['leisure','errand','social'].includes(n.plan?.kind)||n.plan.place!==s.id||n.held||n.walking||n.route?.length||n.sleeping||
      typeof n.plan.key!=='string'||n.plan.key.length>90||!n.plan.key)continue;
   const at=locate(n);
   if(at?.type!=='venue'||at.venueId!==s.id||!at.buildingId||room&&at.buildingId!==room.buildingId)continue;
   const key=Math.floor(minute/1440)+':'+n.plan.key;
   if(visits.get(n.id)===key)continue;
   visits.set(n.id,key);wear++;
   // Three actual consultations wear one borrowed support out.
   if(wear===3){
    wear=0;media--;retired=Math.min(max,retired+1);revision++;
    onAction?.({actor:n.id,minute:bounded(minute),type:'shop_use',kind:'media',place:s.id,
     note:'Consulte une cartouche au terminal. Après trois consultations, un support usé est retiré du stock.'});
    if(!media)break;
   }
  }
 }
 function proposeEchoCantine(minute){
  const s=config.cantine,stockNow=stock(s);
  if(!finiteDepot||!integer(minute,0,max)||stockNow===null)return {ok:false,reason:'indisponible'};
  if(pending.has(s.id))return {ok:false,reason:'en-cours'};
  if(echoProposal&&minute<=echoProposal.until)return {ok:false,reason:'déjà-proposé'};
  if(stockNow>s.low+ECHO_NEED_LEAD)return {ok:false,reason:'stock-suffisant'};
  echoRefusal=null;
  echoProposal={at:minute,until:Math.min(max,minute+ECHO_PROPOSAL_TTL)};
  revision++;return {ok:true};
 }
 function applyEchoProposal(minute,locate){
  const s=config.cantine;
  if(!echoProposal)return;
  if(minute<echoProposal.at||minute>echoProposal.until||pending.has(s.id)){
   echoProposal=null;revision++;return;
  }
  if(!staffAt(cast.get(s.manager),s,locate))return;
  const now=stock(s);
  const result=now!==null&&now<=s.low+ECHO_NEED_LEAD
   ?order(s,'Alba accepte la proposition de réapprovisionnement préparée par Écho.',minute,locate)
   :'stock-suffisant';
  echoProposal=null;echoRefusal=result==='placed'?null:{reason:result,minute:bounded(minute)};revision++;
 }
 function advance({minute,locate,paused=false,elapsed}={}){
  if(paused||!Number.isFinite(minute)||minute<0||minute>max||typeof locate!=='function'){last=null;scan=0;return;}
  const delta=last===null?0:minute-last;
  const active=delta>0&&(Number.isFinite(elapsed)?
   elapsed>0&&elapsed<=2&&Math.abs(delta-elapsed)<.08:delta<=.055)?delta:0;
  const fresh=last===null||delta<0||delta>.055&&!active;
  last=minute;
  if(active>0)for(const p of pending.values()){
   const moving=p.remaining>0;p.remaining=Math.max(0,p.remaining-active);
   if(moving&&p.remaining===0)revision++;
  }
  scan+=active;
  if(!fresh&&scan<.25)return;
  scan=0;
  consults(minute,locate);
  applyEchoProposal(minute,locate);
  for(const s of rows){
   const p=pending.get(s.id);
   if(p){
    if(s.id==='cantine'&&cantineCourier){
     if(p.remaining<=0||approaching(p))cantineTrip(p,minute,active,locate);
    }else if(p.remaining<=0)receive(s,p,minute,locate);
    continue;
   }
   const available=stock(s);
   const component=s.id==='electronique'?Object.keys(CRAFT_PARTS).find(id=>partStock(id)===0)??null:null;
   if(available===null||available>s.low&&!component||minute<(retryAt.get(s.id)||0))continue;
   const managerPresent=staffAt(cast.get(s.manager),s,locate);
   if(!managerPresent){
    // An opening-only standing delegation: Tao confirms, Alba's existing
    // venue account pays, and the single order still needs a real collector.
    if(morningAuthorization(s,minute,locate)&&order(s,MORNING_REASON,minute,locate,{morning:true})==='budget')retryAt.set(s.id,minute+15);
    continue;
   }
   const reasons={food:'Le comptoir risque de manquer pour les prochains repas.',materials:'Il ne reste pas assez de pièces pour les réparations prévues.',media:'Les consultations ont usé les cartouches disponibles.',skate:'Une planche manque; la Fabrique locale ne peut pas couvrir le besoin.'};
   if(order(s,component?'Le bac de ce composant est vide.':reasons[s.kind],minute,locate,{component})==='budget')retryAt.set(s.id,minute+15);
  }
 }
 function publicReply(id,text,{minute,locate,paused=false}={}){
  if(typeof text!=='string'||!Number.isFinite(minute)||minute<0||minute>max)return null;
  const q=norm(text);
  const s=id===config.skate_import.manager&&config.skate_import.words.test(q)?config.skate_import:rows.find(item=>item.manager===id);if(!s)return null;
  const component=s.id==='electronique'?componentFrom(q):null;
  if(!component&&!s.words.test(q)||!/\b(?:commande[rsz]?|besoin|manqu\w*|reapprovision\w*|remplace[rz]?|renouvel\w*|stock|as-tu|reste|reserv\w*)\b/.test(q))return null;
  if(paused)return 'La ville est en pause. Les commandes reprennent quand le jeu repart.';
  if(!staffAt(cast.get(id),s,locate,{talk:true}))return 'Je m’occupe de ces commandes quand je suis à mon comptoir.';
  const p=pending.get(s.id),quantity=component?partStock(component):stock(s);
  const cancelled=/\b(?:annul\w*|ne\s+(?:commande|reapprovisionne)\s+pas|pas\s+besoin|evite\s+de\s+commander|n.en\s+commande\s+pas)\b/.test(q);
  const request=/\b(?:commande[rsz]?|reapprovision\w*|remplace[rz]?|renouvel\w*|j.ai besoin|il me manque)\b/.test(q);
  const question=/\b(?:as-tu besoin|tu as besoin|il te manque|est-ce qu.il manque)\b/.test(q);
  const balanceLine=quantity===null?'Je ne peux pas confirmer le stock.':quantity>0?'Il en reste en stock.':'Il n’en reste plus pour le moment.';
  const pendingLine=p&&(lockerContains(p)?'La caisse est au casier. Elle attend sa réception par la Cantine.':
   p.remaining>0?'Le lot est encore en chemin.':s.id==='cantine'&&cantineCourier?
    (p.pickedAt==null?pickupText(p):actorName(carrierOf(p))+' a le lot. Le stock changera quand on l’aura reçu.'):
    'Le lot est arrivé au dépôt. Il reste à le réceptionner et à lui faire de la place.');
  if(cancelled)return p?'Je ne passe pas une autre commande. '+pendingLine:'Je ne passe pas de commande.';
  if(p&&component&&p.component&&p.component!==component){
   return request&&!question?'Une autre commande est déjà en cours. Cette pièce n’est pas dans le lot.':
    balanceLine+' Cette pièce n’est pas dans le lot en cours.';
  }
  if(p)return p.remaining>0?'J’en ai commandé. '+pendingLine:pendingLine;
  if(!request||question)return balanceLine;
  if(s.kind==='skate'&&allowSkateImport?.()!==true)return 'Je n’en commande pas au port pour le moment : je vérifie d’abord si une planche locale peut suffire.';
  if(quantity!==null&&quantity>(component?2:s.low*2))return 'Le stock suffit pour l’instant. Je vais attendre d’en utiliser avant d’en commander.';
  const result=order(s,'Une demande a été faite au comptoir pendant le quart.',minute,locate,{talk:true,component});
  return result==='placed'?'Je viens de passer la commande. Le stock ne changera qu’à la réception.':result==='budget'?'Je n’ai pas assez de crédits pour ce lot et pour garder ma réserve.':
   result==='depot'?'Le grossiste est en rupture. La Cantine ne paie rien pour un lot indisponible.':
   result==='full'?'Je ne peux pas commander ce lot : il n’y a pas assez de place.':'Je ne peux pas passer la commande pour le moment.';
 }
 function report(s){
  const p=pending.get(s.id);
  return {id:s.id,place:s.venue||s.id,name:s.name,manager:s.manager,managerName:actorName(s.manager),kind:s.kind,goods:s.goods,stock:stock(s),capacity:s.cap,localStock:s.kind==='media',low:s.low,...(s.kind==='media'?{retired,wear}:{} ),
   ...(finiteDepot&&s.id==='cantine'?{supplier:{name:'Grossiste des denrées',depot:'gare',available:cantineDepot},echoProposal:echoProposal?{...echoProposal}:null,echoRefusal:echoRefusal?{...echoRefusal}:null}:{}),
   parts:s.id==='electronique'?Object.fromEntries(Object.entries(CRAFT_PARTS).map(([k,x])=>[x.label,partStock(k)])):null,
   pending:p?{...p,remaining:Math.ceil(p.remaining),quantity:s.quantity,cost:p.lot?GARDEN_PRICE:s.cost,status:lockerContains(p)?'Au casier · attend l’équipe':p.remaining>0?'En livraison':s.id==='cantine'&&cantineCourier?(p.pickedAt==null?pickupText(p,true):'Transporté par '+actorName(carrierOf(p))):'À réceptionner',...(p.pickedAt==null?{}:{carrier:carrierOf(p)})}:null};
 }
 function cantineCargo(id){
  const p=pending.get('cantine');
  if(!p||!cantineCourier||lockerContains(p)||id!==carrierOf(p))return null;
  return {id:p.lot||'cantine-'+p.minute,source:p.lot?'jardin':'gare',quantity:config.cantine.quantity};
 }
 function transport(){
  const p=pending.get('cantine');if(!p||!cantineCourier)return null;
  if(lockerContains(p))return {id:'cantine-'+p.minute,source:'gare',carrier:null,status:'locker',detail:'Caisse au casier, en attente de la réception par l’équipe.'};
  const carrier=carrierOf(p),assigned=collector();
  const ready=p.remaining<=0&&!!assigned, enRoute=approaching(p)&&!!assigned;
  return {id:p.lot||'cantine-'+p.minute,source:p.lot?'jardin':'gare',carrier:carrier||(ready||enRoute?assigned:null),
   status:carrier?'carrying':enRoute?'approaching':p.remaining>0?'supplier':ready?'assigned':'waiting'};
 }
 return Object.freeze({advance,proposeEchoCantine,publicReply,duty,cantineCargo,transport,skatePending:()=>pending.has('skate_import'),report:id=>{const s=place(id)||rows.find(r=>r.manager===id);return s&&known(s.manager)?report(s):null;},
  overview:()=>rows.filter(s=>known(s.manager)&&(s.kind!=='skate'||typeof getSkateStock==='function'||pending.has(s.id))).map(report),events:()=>log.slice().reverse().map(describe),
  get revision(){return revision;},
  snapshot:()=>({version:1,media,wear,retired,...(finiteDepot||restore?.cantineDepot!==undefined?{cantineDepot}:{}),visits:Object.fromEntries(visits),orders:[...pending.values()].map(p=>({...p,remaining:Math.max(0,Math.round(p.remaining*1e6)/1e6)})),events:log.map(e=>({...e}))})
 });
}
