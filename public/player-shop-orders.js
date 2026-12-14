// Player-facing fictional retail stock. Shop ownership, wallet and the bag
// remain in the city/survival controllers; only confirmed transactions move stock.
const item=(id,name,category,price,stock,cap,aliases=[],supplier=null)=>Object.freeze({id,name,category,price,stock,cap,aliases:Object.freeze(aliases),supplier:supplier?Object.freeze(supplier):null});
const supply=(quantity,cost,delay)=>({quantity,cost,delay});
const groceries=Object.freeze([
 item('banane','Banane','Fruits frais',3,0,8,['bananes','banana'],supply(5,8,24)),
 item('fruits','Fruits des serres','Fruits frais',3,8,12,['fruit','fruits','fruit des serres'],supply(5,8,18)),
 item('pain','Pain aux céréales','Boulangerie',2,10,16,['pain','pains','cereales'],supply(6,7,15)),
 item('eau','Eau filtrée','Boissons',1,12,18,['eau','bouteille eau'],supply(6,4,12)),
 item('soupe','Soupe des voisins','Prêt-à-manger',4,6,10,['soupe','soupes'],supply(4,8,18)),
 item('semence_baie_azur','Semences de baie azur','Jardinage',3,3,3,['semences','graines','baie azur']),
]);
const apparel=Object.freeze([
 item('manteau','Manteau des passerelles','Vêtements',13,4,8,['manteau','manteaux','veste','vestes'],supply(3,18,28)),
 item('foulard','Foulard de fibre recyclée','Accessoires',6,5,9,['foulard','foulards','echarpe','echarpes'],supply(4,13,24)),
 item('veste_irisee','Veste irisée','Vêtements',17,3,7,['veste irisee','veste de scene'],supply(3,21,25)),
 item('pantalon_cendre','Pantalon cendré','Vêtements',10,4,8,['pantalon','pantalons','pantalon cendre'],supply(4,18,25)),
 item('gants_aurore','Gants d’aurore','Accessoires',7,5,9,['gant','gants'],supply(4,13,22)),
]);
const electronics=Object.freeze([
 item('lampe','Lampe de lecture','Éclairage',7,5,9,['lampe','lampes','lampe de lecture'],supply(4,15,20)),
 item('radio','Radio de quartier','Audio',12,3,7,['radio','radios','recepteur'],supply(3,18,26)),
 item('veilleuse','Veilleuse à lumière douce','Éclairage',8,5,9,['veilleuse','veilleuses'],supply(4,16,22)),
]);
const house=Object.freeze([
 item('marmite','Marmite à induction','Cuisine',9,4,8,['marmite','marmites','casserole'],supply(4,18,25)),
 item('rangement','Module de rangement','Maison',10,3,6,['rangement','etagere','etageres'],supply(3,16,27)),
 item('terre_toit','Sac de terre pour bac','Jardinage',4,4,8,['terre','substrat','sac de terre'],supply(4,9,22)),
 item('engrais_toit','Dose d’engrais pour bac','Jardinage',3,4,8,['engrais','compost','fertilisant'],supply(4,7,20)),
 electronics[0],
]);
const bread=Object.freeze([groceries[2],groceries[3],groceries[4]]);
export const PLAYER_SHOP_PRODUCTS=Object.freeze({epicerie:groceries,vetements:apparel,electronique:electronics,marche:house,boulangerie:bread});
const shopIds=Object.keys(PLAYER_SHOP_PRODUCTS), keyFor=(v,id)=>v+':'+id;
const lookup=(venue,id)=>Object.hasOwn(PLAYER_SHOP_PRODUCTS,venue)?PLAYER_SHOP_PRODUCTS[venue].find(p=>p.id===id):null;
const all=shopIds.flatMap(venue=>PLAYER_SHOP_PRODUCTS[venue].map(p=>[keyFor(venue,p.id),p]));
export const MAX_PLAYER_SHOP_LOG=100;
const itemByKey=new Map(all), cap=48, logCap=MAX_PLAYER_SHOP_LOG, max=1e8;
const introducedStock=new Set(['epicerie:semence_baie_azur','marche:terre_toit','marche:engrais_toit']);
export const REGIONAL_BANANAS=Object.freeze({town:'Val-des-Serres',supply:20,lot:5,cost:8,energy:8,cargoEnergy:2});
export const REGIONAL_EXPORT=Object.freeze({lot:2,reserve:1,total:4,openingBalance:12,cargoEnergy:2,delay:24,demand:8});
const exportNew=()=>({sent:0,received:0,pending:null,receipt:null});
const regionalNew=()=>({sent:0,received:0,pending:null,available:8,inTransit:0,recovering:0});
const BANANA_KEY='epicerie:banane';
// The grocery pilot uses only the prepared soup reserve, not the
// Cantine's ingredient depot or the regional fruit circuit.
export const SOUP_DEPOT_CAPACITY=24;
const isSoupFreight=(venue,id)=>venue==='epicerie'&&id==='soupe';
export const SOIL_DEPOT_CAPACITY=16,FEED_DEPOT_CAPACITY=16;
const isSoilFreight=(venue,id)=>venue==='marche'&&id==='terre_toit';
const isFeedFreight=(venue,id)=>venue==='marche'&&id==='engrais_toit';
const isBanana=(venue,id)=>venue==='epicerie'&&id==='banane';
const bananaProof=(e,origin)=>({clerk:e.clerk,minute:e.minute,orderId:e.orderId,origin,quantity:e.quantity,receiptId:e.id});
const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const minute=m=>integer(m,0,max);
const clerkId=s=>typeof s==='string'&&/^[a-z][a-z0-9_-]{0,39}$/.test(s);
const record=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===k;
const norm=s=>typeof s==='string'?s.slice(0,400).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim():'';
function aliases(p){return [p.id,p.name,...p.aliases].map(norm);}
const phrase=(s,a)=>(' '+s+' ').includes(' '+a+' ');
export function findShopProduct(venue,text){
 const q=norm(text);if(!q||!Object.hasOwn(PLAYER_SHOP_PRODUCTS,venue))return null;
 return PLAYER_SHOP_PRODUCTS[venue].find(p=>aliases(p).some(a=>phrase(q,a)))||null;
}
export const DISPLAY_LAMP_TONES=Object.freeze({
 graphite:Object.freeze({label:'Graphite',rgb:Object.freeze([.26,.32,.38])}),
 ambre:Object.freeze({label:'Ambre',rgb:Object.freeze([.82,.38,.12])}),
 turquoise:Object.freeze({label:'Turquoise',rgb:Object.freeze([.10,.69,.66])})
});
// The two actual products occupy distinct lanes of one existing plinth.
export const MARKET_GARDEN_DISPLAY=Object.freeze({x:5.8,z:-5.5,y:1.31,width:3.9,depth:2.4});
const displayColours=Object.freeze({bag:[.29,.36,.24],bagSeam:[.55,.59,.39],reinforced:[.17,.23,.19],
 soilBadge:[.78,.52,.28],capsule:[.24,.37,.40],collar:[.53,.70,.64],doseBadge:[.47,.88,.71]});
export function drawMarketGardenShelf({box,cylinder},counts){
 const {x,y,z}=MARKET_GARDEN_DISPLAY,c=displayColours;
 const valid=n=>Number.isInteger(n)?Math.max(0,Math.min(8,n)):0;
 for(let i=0;i<valid(counts?.soil);i++){
  const xx=x-1.31+(i%2)*.65,zz=z-.82+Math.floor(i/2)*.54;
  // Weighted reusable pouch with inner folds, fastening band and separate label.
  box(xx,y+.09,zz,.49,.18,.35,c.bag,9);
  box(xx,y+.23,zz,.46,.13,.32,c.bag,0);
  box(xx,y+.309,zz,.40,.034,.26,c.bagSeam,9);
  box(xx,y+.34,zz,.24,.03,.10,c.reinforced,9);
  for(const d of [-.225,.225])box(xx+d,y+.188,zz,.026,.20,.295,c.bagSeam,9);
  box(xx,y+.23,zz+.163,.22,.084,.012,c.soilBadge,13);
 }
 for(let i=0;i<valid(counts?.feed);i++){
  const xx=x+.70+(i%2)*.56,zz=z-.82+Math.floor(i/2)*.54;
  cylinder(xx,y+.118,zz,.145,.236,c.capsule,9,12);
  cylinder(xx,y+.25,zz,.124,.034,c.collar,9,12);
  cylinder(xx,y+.276,zz,.093,.026,c.reinforced,9,12);
  box(xx,y+.18,zz+.141,.115,.04,.012,c.doseBadge,1.29);
 }
}
const displayLamps=Object.freeze([
 Object.freeze({id:'lampe-a',model:'lecture',label:'Lampe A',x:-6.44,y:1.50,z:5.78}),
 Object.freeze({id:'lampe-b',model:'lecture',label:'Lampe B',x:-5.16,y:1.50,z:5.78})
]);
const isDisplayLamp=id=>displayLamps.some(x=>x.id===id);
export function drawDisplayLamps(api,items){
 for(const {x,y,z,tone} of items){
  const color=DISPLAY_LAMP_TONES[tone].rgb;
  api.box(x,y+.032,z,.36,.064,.29,color,9);
  api.cylinder(x,y+.19,z,.025,.29,[.46,.54,.55],9,10);
  api.box(x,y+.36,z,.40,.12,.24,color,9);
  api.box(x,y+.294,z,.31,.013,.17,[.86,.84,.67],.78);
 }
}
const validDisplayFinishes=rows=>rows===undefined||Array.isArray(rows)&&rows.length<=displayLamps.length&&
 new Set(rows.map(r=>r?.id)).size===rows.length&&rows.every(r=>record(r,'id,revision,tone')&&isDisplayLamp(r.id)&&
 Object.hasOwn(DISPLAY_LAMP_TONES,r.tone)&&integer(r.revision,1,1000000));
export function validatePlayerShopOrders(s,known=()=>true){
 const staff=id=>clerkId(id)&&known(id);
 if(!s||!['log','nextId','orders','stock','version'].every(k=>Object.hasOwn(s,k))||Object.keys(s).some(k=>!['bananaReceipt','displayFinishes','log','nextId','orders','regional','stock','soupDepotUnits','soilDepotUnits','feedDepotUnits','version'].includes(k))||!validDisplayFinishes(s.displayFinishes)||s.version!==1||!integer(s.nextId,1,Number.MAX_SAFE_INTEGER-128)||
  !Array.isArray(s.orders)||s.orders.length>cap||!Array.isArray(s.log)||s.log.length>logCap||
  !s.stock||typeof s.stock!=='object'||Array.isArray(s.stock)||all.some(([k])=>!Object.hasOwn(s.stock,k)&&!introducedStock.has(k))||
  !Object.entries(s.stock).every(([key,value])=>itemByKey.has(key)&&integer(value,0,itemByKey.get(key).cap)))return false;
 if(s.soupDepotUnits!==undefined&&(!integer(s.soupDepotUnits,0,SOUP_DEPOT_CAPACITY)||s.soupDepotUnits%4))return false;
 if(s.soilDepotUnits!==undefined&&(!integer(s.soilDepotUnits,0,SOIL_DEPOT_CAPACITY)||s.soilDepotUnits%4))return false;
 if(s.feedDepotUnits!==undefined&&(!integer(s.feedDepotUnits,0,FEED_DEPOT_CAPACITY)||s.feedDepotUnits%4))return false;
 const ids=new Set();
 if(!s.orders.every(r=>{
  const p=lookup(r?.venue,r?.item);
  const freight=r?.freight;
  const storeOrder=Object.hasOwn(r||{},'source');
  if(storeOrder&&(!isSoupFreight(r.venue,r.item)||r.source!=='store'))return false;
  const normal=record(r,storeOrder?'clerk,created,id,item,placed,remaining,source,state,venue':'clerk,created,id,item,placed,remaining,state,venue');
  const physical=record(r,storeOrder?'clerk,created,freight,id,item,placed,remaining,source,state,venue':'clerk,created,freight,id,item,placed,remaining,state,venue')&&
   (isSoupFreight(r.venue,r.item)&&s.soupDepotUnits!==undefined||isSoilFreight(r.venue,r.item)&&s.soilDepotUnits!==undefined||isFeedFreight(r.venue,r.item)&&s.feedDepotUnits!==undefined)&&r.state==='ordered'&&
   record(freight,'carrier,moved,pickedAt,reserved')&&typeof freight.moved==='boolean'&&typeof freight.reserved==='boolean'&&
   (freight.pickedAt===null?freight.carrier===null&&!freight.moved:['miko','hugo'].includes(freight.carrier)&&staff(freight.carrier)&&freight.reserved&&r.remaining===0&&minute(freight.pickedAt)&&freight.pickedAt>r.placed);
  if(!(normal||physical)||!p?.supplier||!staff(r.clerk)||!minute(r.created)||!integer(r.id,1,s.nextId-1)||ids.has(r.id))return false;
  ids.add(r.id);
  return r.state==='requested'?r.placed===null&&r.remaining===p.supplier.delay:
   r.state==='ordered'&&minute(r.placed)&&r.placed>=r.created&&integer(r.remaining,0,p.supplier.delay);
 }))return false;
 const carriers=s.orders.flatMap(r=>r.freight?.carrier?[r.freight.carrier]:[]);
 if(new Set(carriers).size!==carriers.length)return false;
 if(new Set(s.orders.map(r=>keyFor(r.venue,r.item))).size!==s.orders.length)return false;
 const reg=s.regional,b=REGIONAL_BANANAS;
 const exportSale=reg?.export,unit=REGIONAL_EXPORT;
 if(reg!==undefined&&((!record(reg,'available,inTransit,pending,received,recovering,sent')&&
  !record(reg,'available,export,inTransit,pending,received,recovering,sent'))||
  !integer(reg.sent,0,b.supply/b.lot)||!integer(reg.received,0,reg.sent)||
  ![reg.available,reg.inTransit,reg.recovering].every(n=>integer(n,0,b.energy))||
  reg.available+reg.inTransit+reg.recovering!==b.energy||
  reg.inTransit!==(reg.pending===null?0:b.cargoEnergy)+(exportSale?.pending?unit.cargoEnergy:0)||reg.sent-reg.received!==(reg.pending===null?0:1)||
  (reg.pending!==null&&!s.orders.some(r=>r.id===reg.pending&&r.state==='ordered'&&isBanana(r.venue,r.item)))))return false;
 if(exportSale!==undefined){
  const id=r=>integer(r.id,1,s.nextId-1),pending=exportSale?.pending,receipt=exportSale?.receipt;
  if(!record(exportSale,'pending,receipt,received,sent')||!integer(exportSale.sent,0,unit.demand/unit.lot)||
   !integer(exportSale.received,0,exportSale.sent)||exportSale.sent-exportSale.received!==(pending===null?0:1)||
   exportSale.sent*unit.total>unit.openingBalance+reg.sent*b.cost||
   pending!==null&&(!record(pending,'grower,id,remaining,sentAt')||!id(pending)||!staff(pending.grower)||!minute(pending.sentAt)||!integer(pending.remaining,0,unit.delay))||
   (receipt===null)!==(exportSale.received===0)||receipt!==null&&(!record(receipt,'arrivedAt,grower,id,sentAt')||
   !id(receipt)||!staff(receipt.grower)||!minute(receipt.sentAt)||!minute(receipt.arrivedAt)||receipt.arrivedAt-receipt.sentAt<unit.delay||
   pending&&pending.id<=receipt.id))return false;
 }
 const proof=s.bananaReceipt;
 if(proof!==undefined){
  if(!record(proof,'clerk,minute,orderId,origin,quantity,receiptId')||!staff(proof.clerk)||!minute(proof.minute)||
   !integer(proof.receiptId,2,s.nextId-1)||!integer(proof.orderId,1,proof.receiptId-1)||
   !['epicerie','region'].includes(proof.origin)||!integer(proof.quantity,1,b.lot)||
   (proof.origin==='region'&&(!reg?.received||proof.quantity!==b.lot))||!integer(s.stock[BANANA_KEY],1,proof.quantity)||
   s.orders.some(row=>isBanana(row.venue,row.item)))return false;
  const row=s.log.find(e=>e?.id===proof.receiptId);
  if(row&&(!isBanana(row.venue,row.item)||!['delivered','local_delivered'].includes(row.type)||
    proof.origin==='region'&&row.type!=='delivered'||row.orderId!==proof.orderId||row.clerk!==proof.clerk||
    row.minute!==proof.minute||row.quantity!==proof.quantity))return false;
  const latest=s.log.findLast(e=>e&&isBanana(e.venue,e.item)&&['delivered','local_delivered'].includes(e.type));
  if(latest&&latest.id>proof.receiptId)return false;
 }
 const units=new Set();
 return s.log.every(e=>{
  const p=lookup(e?.venue,e?.item);
  if(e?.type==='kitchen_purchase')return isBanana(e.venue,e.item)&&record(e,'clerk,id,item,minute,orderId,quantity,total,type,unitId,venue')&&
   staff(e.clerk)&&minute(e.minute)&&integer(e.id,1,s.nextId-1)&&integer(e.orderId,1,e.id-1)&&e.quantity===1&&e.total===p.price&&
   typeof e.unitId==='string'&&/^banane-(?:region|epicerie):[0-9]{1,9}:[0-9]{1,9}:[1-5]$/.test(e.unitId)&&
   Number(e.unitId.split(':')[2])===e.orderId&&Number(e.unitId.split(':')[1])<=e.minute&&!units.has(e.unitId)&&!!units.add(e.unitId);
  const withBalance=record(e,'balanceAfter,balanceBefore,clerk,id,item,minute,orderId,quantity,total,type,venue');
  const validBalance=e?.type==='sale'&&Number.isSafeInteger(e.balanceBefore)&&Number.isSafeInteger(e.balanceAfter)
   &&e.balanceAfter>=0&&e.balanceBefore-e.balanceAfter===e.total;
  return !!p&&(record(e,'clerk,id,item,minute,orderId,quantity,total,type,venue')||withBalance&&validBalance)&&(staff(e.clerk)||e.type==='sale'&&e.clerk==='echo')&&minute(e.minute)&&integer(e.id,1,s.nextId-1)&&
   (e.type==='sale'?e.orderId===null&&integer(e.quantity,1,5)&&e.total===p.price*e.quantity:
    !!p.supplier&&integer(e.orderId,1,s.nextId-1)&&
   ((isBanana(e.venue,e.item)&&['local_purchase','local_delivered'].includes(e.type)&&integer(e.quantity,1,3)&&
     (e.total===0||e.type==='local_purchase'&&e.total===e.quantity*2))||
   e.quantity===p.supplier.quantity&&
    (e.type==='ordered'?e.total===p.supplier.cost:(['requested','delivered','denied'].includes(e.type)||e.type==='stock_check'&&isSoupFreight(e.venue,e.item))&&e.total===0)));
 })&&s.log.every((e,i)=>!i||s.log[i-1].id<e.id);
}
export function createPlayerShopOrders({saved,known,isClerkAtCounter,terminalOpen,residentMealTerminalOpen,residentBasketTerminalOpen,localOvenBread=false,authorizeSupplier,payRegional,localBananas,settleLocalBananas,settlePurchase,balanceOfBuyer,canExport,withdrawExport,settleExport,onExport,onEvent,soupCourier,soilCourier,canAuditSoup}={}){
 const restored=validatePlayerShopOrders(saved,known)?saved:null;
 const stock={...Object.fromEntries(all.map(([key,p])=>[key,p.stock])),...restored?.stock};
 const copyOrder=r=>({...r,...(r.freight?{freight:{...r.freight}}:{})});
 const orders=(restored?.orders||[]).map(copyOrder),log=(restored?.log||[]).map(e=>({...e}));
 const finishes=new Map((restored?.displayFinishes||[]).map(r=>[r.id,{...r}]));
 let displayDraft=null;
 function displayCopies(draft){
  return displayLamps.map(p=>({...p,tone:draft&&draft===displayDraft&&draft.id===p.id?draft.tone:finishes.get(p.id)?.tone||'graphite'}));
 }
 function previewDisplay(id,tone){
  if(!isDisplayLamp(id)||!Object.hasOwn(DISPLAY_LAMP_TONES,tone)||tone===(finishes.get(id)?.tone||'graphite'))return null;
  return displayDraft=Object.freeze({id,tone,revision:finishes.get(id)?.revision||0});
 }
 function clearDisplayPreview(){displayDraft=null;}
 function confirmDisplay(draft,{clerk,minute:m}={}){
  if(!draft||draft!==displayDraft||!minute(m)||!staffed('electronique',clerk,m))return false;
  const previous=finishes.get(draft.id)?.revision||0;
  if(draft.revision!==previous||previous>=1000000)return false;
  finishes.set(draft.id,{id:draft.id,tone:draft.tone,revision:previous+1});displayDraft=null;revision++;
  return true;
 }

 const region=typeof payRegional==='function'?(restored?.regional?{...restored.regional}:regionalNew()):null;
 const former=log.findLast(e=>isBanana(e.venue,e.item)&&['delivered','local_delivered'].includes(e.type));
 // Legacy saves adopt only an existing receipt for the remaining stock.
 // Untraceable old bananas remain purchasable in retail; never invent a regional origin.
 let bananaReceipt=restored?.bananaReceipt?{...restored.bananaReceipt}:
  former&&integer(stock[BANANA_KEY],1,former.quantity)?bananaProof(former,former.type==='delivered'&&region?.received?'region':'epicerie'):null;
 const exportEnabled=!!region&&[canExport,withdrawExport,settleExport].every(fn=>typeof fn==='function');
 const initialExport=restored?.regional?.export;
 const outbound=region&&(initialExport||exportEnabled)?initialExport?structuredClone(initialExport):exportNew():null;
 if(outbound)region.export=outbound;
 const buyerBalance=()=>REGIONAL_EXPORT.openingBalance+region.sent*REGIONAL_BANANAS.cost-outbound.received*REGIONAL_EXPORT.total;
 const circuit=()=>region?{town:REGIONAL_BANANAS.town,stock:REGIONAL_BANANAS.supply-region.sent*5,cr:region.sent*8,
  moving:(region.sent-region.received)*5,delivered:region.received*5,energy:{available:region.available,inTransit:region.inTransit,recovering:region.recovering},
  ...(outbound?{export:{quantity:REGIONAL_EXPORT.lot,total:REGIONAL_EXPORT.total,sent:outbound.sent*REGIONAL_EXPORT.lot,delivered:outbound.received*REGIONAL_EXPORT.lot,
   balance:buyerBalance(),held:outbound.pending?REGIONAL_EXPORT.total:0,pending:outbound.pending?{...outbound.pending}:null,receipt:outbound.receipt?{...outbound.receipt}:null}}:{})}:null;
 let soupDepotUnits=restored?.soupDepotUnits??SOUP_DEPOT_CAPACITY;
 let soilDepotUnits=restored?.soilDepotUnits??SOIL_DEPOT_CAPACITY;
 let feedDepotUnits=restored?.feedDepotUnits??FEED_DEPOT_CAPACITY;
 const isFeed=row=>isFeedFreight(row.venue,row.item);
 const isSoil=row=>isSoilFreight(row.venue,row.item);
 const courier=row=>isSoil(row)||isFeed(row)?soilCourier:isSoupFreight(row.venue,row.item)?soupCourier:null;
 const freightAtReceivingPost=(row,route=courier(row))=>{
  const f=row.freight;
  return !!(f?.reserved&&f.carrier&&f.pickedAt!==null&&f.moved&&route&&
   (route.atStore?.(f.carrier,row.id)??route.atGrocer?.(f.carrier,row.id))===true);
 };
 const depotStock=row=>isFeed(row)?feedDepotUnits:isSoil(row)?soilDepotUnits:soupDepotUnits;
 const reserve=(row,q)=>{if(isFeed(row))feedDepotUnits-=q;else if(isSoil(row))soilDepotUnits-=q;else soupDepotUnits-=q;};
 // A single collection point serializes pickups, not trips. A crate
 // waiting for a closed shop belongs to its courier, not to the dock.
 const pendingPickup=()=>orders.find(r=>r.freight?.reserved&&r.freight.pickedAt===null&&courier(r));
 const custody=id=>id==='miko'||id==='hugo'?orders.find(r=>r.freight?.carrier===id):null;
 const freightView=row=>row?{...liveView(row),venue:row.venue,item:row.item}:null;
 const liveView=row=>row?{id:row.id,remaining:row.remaining,pickedAt:row.freight.pickedAt,moved:row.freight.moved,carrier:row.freight.carrier}:null;
 // Migrate a previously paid order without charging it again. It waits
 // for a reserved lot and the same physical pickup as a new order.
 for(const row of orders){
  if(row.state==='ordered'&&courier(row)&&!row.freight)
   row.freight={reserved:false,pickedAt:null,moved:false,carrier:null};
 }
 let nextId=restored?.nextId??1,last=null,busy=false,revision=0;
 const breadFromOven=(v,id)=>localOvenBread&&v==='boulangerie'&&id==='pain';
 const staffed=(v,c,m)=>clerkId(c)&&(!known||known(c))&&isClerkAtCounter?.(v,c,m)===true;
 const fail=reason=>({ok:false,reason});
 function event(type,venue,p,clerk,m,orderId,quantity,total,balances,receivedOrigin,source){
  const e={id:nextId++,type,venue,item:p.id,clerk,minute:m,orderId,quantity,total,...balances};
  if(receivedOrigin&&isBanana(venue,p.id))bananaReceipt=bananaProof(e,receivedOrigin);
  log.push(e);if(log.length>logCap)log.shift();revision++;
  onEvent?.({...e,name:p.name,channel:type==='ordered'?'phone':'counter',...(source==='store'?{source}: {})});
  return {...e};
 }
 function request({venue,item:id,clerk,minute:m}={},source){
  const p=lookup(venue,id);
  if(!p?.supplier||!minute(m))return fail('unsupported');
  if(busy||!staffed(venue,clerk,m))return fail('counter');
  if(stock[keyFor(venue,id)]>0&&!(source==='store'&&isSoupFreight(venue,id)&&soupShelfNeedsCrate()))return fail('stocked');
  const existing=orders.find(r=>r.venue===venue&&r.item===id);
  if(existing)return {ok:true,existing:true,order:copyOrder(existing)};
  if(breadFromOven(venue,id))return fail('oven');
  if(orders.length>=cap)return fail('limit');
  const row={id:nextId++,venue,item:id,clerk,created:m,placed:null,remaining:p.supplier.delay,state:'requested',
   ...(source==='store'?{source}:{})};
  orders.push(row);
  event(source==='store'?'stock_check':'requested',venue,p,clerk,m,row.id,p.supplier.quantity,0,undefined,undefined,source);
  return {ok:true,existing:false,order:copyOrder(row)};
 }
 function advanceExport(m){
  if(!exportEnabled)return;
  const u=REGIONAL_EXPORT, shipment=outbound.pending;
  if(shipment){
   shipment.remaining=Math.max(0,shipment.remaining-1);revision++;
   if(shipment.remaining||m-shipment.sentAt<u.delay)return;
   const receipt={id:shipment.id,grower:shipment.grower,sentAt:shipment.sentAt,arrivedAt:m};
   if(settleExport({...receipt,count:u.lot,total:u.total})!==true)return;
   outbound.receipt=receipt;outbound.received++;outbound.pending=null;
   region.inTransit-=u.cargoEnergy;region.recovering+=u.cargoEnergy;
   onExport?.({type:'received',...receipt,count:u.lot,total:u.total,minute:m});
   return;
  }
  // Only surplus first-hand harvest, never groceries imported into the shop.
  // A local order has first refusal even while another carrier is in motion.
  if(outbound.sent*u.lot>=u.demand||buyerBalance()<u.total||region.available<u.cargoEnergy||
   orders.some(r=>isBanana(r.venue,r.item)))return;
  const offer=localBananas?.();
  if(!offer||!clerkId(offer.grower)||known&&!known(offer.grower)||!integer(offer.quantity,u.lot+u.reserve,3)||canExport(offer.grower,m)!==true)return;
  if(withdrawExport({grower:offer.grower,count:u.lot,minute:m})!==true)return;
  const row={id:nextId++,grower:offer.grower,sentAt:m,remaining:u.delay};
  outbound.pending=row;outbound.sent++;region.available-=u.cargoEnergy;region.inTransit+=u.cargoEnergy;revision++;
  onExport?.({type:'sent',...row,count:u.lot,total:0,minute:m});
 }
 function advance({minute:m,active,getClerks}={}){
  if(active!==true||!minute(m)){last=null;return;}
  // Movement can happen between two clock ticks; observe the body each
  // frame and checkpoint custody before the next settlement.
  for(const cargo of orders)if(cargo.freight?.carrier&&!cargo.freight.moved&&courier(cargo)?.moving?.(cargo.freight.carrier,cargo.id)===true){
   cargo.freight.moved=true;revision++;
   courier(cargo).onProgress?.({phase:'transport',orderId:cargo.id,item:cargo.item,minute:m,carrier:cargo.freight.carrier});
  }
  if(last!==null&&m<=last||busy)return;
  const progressed=last!==null&&m-last===1;last=m;
  busy=true;
  try{
   // Work is based on observed consecutive minutes, never browser downtime or
   // a manual six-hour clock jump. Paid deliveries also need a physical receiver.
   if(region&&progressed&&region.recovering>0){region.recovering--;region.available++;revision++;}
   const localBananaDemand=orders.some(r=>isBanana(r.venue,r.item));
   for(const row of [...orders]){
    const p=lookup(row.venue,row.item),q=p.supplier.quantity,key=keyFor(row.venue,row.item);
    if(row.state==='requested'){
     if(!progressed||m<=row.created)continue;
     // Only old orders already paid can complete their previous contract.
     // Pending unpaid requests must never start a supplier charge for oven bread.
     if(breadFromOven(row.venue,row.item)){
      orders.splice(orders.indexOf(row),1);event('denied',row.venue,p,row.clerk,m,row.id,q,0,undefined,undefined,row.source);continue;
     }
     const physical=!!courier(row);
     // The request belongs to the store. A real colleague can take it
     // over at the same staffed counter; their name goes on the order.
     const available=getClerks?.(row.venue);
     const clerk=[row.clerk,...(Array.isArray(available)?available:[])].find(id=>staffed(row.venue,id,m));
     if(!clerk)continue;
     const decision={venue:row.venue,item:row.item,name:p.name,clerk,minute:m,orderId:row.id,quantity:q,total:p.supplier.cost};
     const banana=isBanana(row.venue,row.item)&&region;
     if(banana){
      const offer=localBananas?.();
      const local=offer&&clerkId(offer.grower)&&integer(offer.quantity,1,3)?Math.min(offer.quantity,p.cap-stock[key]):0;
      const settled=local?settleLocalBananas?.({...decision,grower:offer.grower,quantity:local,total:local*2}):null;
      if(settled&&(settled.paid===0||settled.paid===local*2)){
       stock[key]+=local;orders.splice(orders.indexOf(row),1);
       event('local_purchase',row.venue,p,clerk,m,row.id,local,settled.paid);event('local_delivered',row.venue,p,clerk,m,row.id,local,0,undefined,'epicerie');continue;
      }
     }
     const approved=stock[key]+q<=p.cap&&(!physical||depotStock(row)>=q)&&(banana?region.pending===null&&circuit().stock>=q&&region.available>=REGIONAL_BANANAS.cargoEnergy&&payRegional(decision)===true:authorizeSupplier?.(decision)===true);
     if(!approved){
      orders.splice(orders.indexOf(row),1);event('denied',row.venue,p,clerk,m,row.id,q,0,undefined,undefined,row.source);continue;
     }
     row.state='ordered';row.placed=m;row.clerk=clerk;
     if(physical){
      reserve(row,q);
      row.freight={reserved:true,pickedAt:null,moved:false,carrier:null};
     }
     if(banana){region.pending=row.id;region.sent++;region.available-=REGIONAL_BANANAS.cargoEnergy;region.inTransit+=REGIONAL_BANANAS.cargoEnergy;}
     event('ordered',row.venue,p,clerk,m,row.id,q,p.supplier.cost,undefined,undefined,row.source);continue;
    }
    if(progressed)row.remaining=Math.max(0,row.remaining-1);
    if(!progressed||row.remaining||stock[key]+q>p.cap)continue;
    const freight=row.freight;
    const route=courier(row);
    if(freight){
     if(!route)continue;
     if(!freight.reserved){
      if(depotStock(row)<q)continue;
      reserve(row,q);freight.reserved=true;revision++;
     }
     if(freight.pickedAt===null){
      if(pendingPickup()!==row)continue;
      const carrier=m>row.placed?route.atDepot?.(row.id):null;
      if(['miko','hugo'].includes(carrier)&&(!known||known(carrier))&&!custody(carrier)){
       freight.pickedAt=m;freight.carrier=carrier;revision++;
       route.onProgress?.({phase:'pickup',orderId:row.id,item:row.item,minute:m,carrier});
      }
      continue;
     }
     if(!freight.moved||m<=freight.pickedAt||!freightAtReceivingPost(row,route))continue;
    }
    const available=getClerks?.(row.venue),clerk=[row.clerk,...(Array.isArray(available)?available:[])].find(c=>staffed(row.venue,c,m)&&(!freight||route.canReceive?.(c,row.id,freight.carrier)===true));
    if(!clerk)continue;
    const regionalReceipt=region?.pending===row.id;
    if(regionalReceipt){
     region.pending=null;region.received++;region.recovering+=REGIONAL_BANANAS.cargoEnergy;region.inTransit-=REGIONAL_BANANAS.cargoEnergy;
    }
    stock[key]+=q;orders.splice(orders.indexOf(row),1);event('delivered',row.venue,p,clerk,m,row.id,q,0,undefined,regionalReceipt?'region':'epicerie',row.source);
   }
   if(progressed&&(outbound?.pending||!localBananaDemand))advanceExport(m);
  }finally{busy=false;}
  // Finn sees actual portions left on the shelves, not predicted demand.
  // A working counter, supplier stock and budget all get first veto.
  if(progressed&&m%10===0&&soupCourier&&canAuditSoup&&soupAuditNeeded()){
   const clerk=canAuditSoup(m,lookup('epicerie','soupe').supplier.cost);
   if(clerk)request({venue:'epicerie',item:'soupe',clerk,minute:m},'store');
  }
 }
 function soupShelfNeedsCrate(){
  const soup=stock['epicerie:soupe'];
  // Do not wait for the very last item to sell when the existing household
  // basket cannot be filled. Only food eligible for that basket counts.
  return soup===0||soup+stock['epicerie:pain']+stock['epicerie:fruits']<3;
 }
 function soupAuditNeeded(){
  return soupShelfNeedsCrate()&&soupDepotUnits>=lookup('epicerie','soupe').supplier.quantity&&
   !orders.some(r=>isSoupFreight(r.venue,r.item));
 }
 function buy({venue,item:id,clerk,minute:m,quantity=1,confirmation}={}){
  const p=lookup(venue,id),key=keyFor(venue,id);
  if(!p||!minute(m)||!integer(quantity,1,5))return fail('unsupported');
  if(confirmation!==undefined){
   if(!integer(confirmation,1,nextId))return fail('stale');
   if(confirmation<nextId){
    const sale=log.find(e=>e.id===confirmation&&e.type==='sale');
    if(!sale||sale.venue!==venue||sale.item!==id||sale.clerk!==clerk||sale.quantity!==quantity)return fail('stale');
    return {ok:true,item:id,venue,clerk,minute:sale.minute,quantity,total:sale.total,name:p.name,receipt:{...sale},replayed:true};
   }
  }
  if(busy||(clerk==='echo'?terminalOpen?.(venue,m)!==true:!staffed(venue,clerk,m)))return fail('counter');
  if(stock[key]<quantity)return fail('stock');
  busy=true;
  try{
   const bill={item:id,venue,clerk,minute:m,quantity,total:p.price*quantity,name:p.name};
   const before=balanceOfBuyer?.();
   if(settlePurchase?.(bill)!==true)return fail('payment');
   const after=balanceOfBuyer?.();
   const balances=Number.isSafeInteger(before)&&Number.isSafeInteger(after)&&after>=0&&before-after===bill.total
    ?{balanceBefore:before,balanceAfter:after}:undefined;
   stock[key]-=quantity;
   if(key===BANANA_KEY&&!stock[key])bananaReceipt=null;
   const receipt=event('sale',venue,p,clerk,m,null,quantity,bill.total,balances);
   return {ok:true,...bill,receipt};
  }finally{busy=false;}
 }
 function catalogue(venue,query=''){
  if(!Object.hasOwn(PLAYER_SHOP_PRODUCTS,venue))return [];
  const q=norm(query);
  const matches=p=>!q||q.split(' ').every(word=>[...aliases(p),norm(p.category)].some(text=>text.includes(word)));
  return PLAYER_SHOP_PRODUCTS[venue].filter(matches).map(p=>{
   const count=stock[keyFor(venue,p.id)],o=orders.find(r=>r.venue===venue&&r.item===p.id);
   return {id:p.id,name:p.name,category:p.category,price:p.price,stock:count,canOrder:count===0&&!!p.supplier&&!o&&!breadFromOven(venue,p.id),order:o?copyOrder(o):null,...(o?.freight&&freightAtReceivingPost(o)?{atReceivingPost:true}:{}),...(breadFromOven(venue,p.id)?{restock:'oven'}:{})};
  });
 }
 function shelveBakeryBread(count){
  const key='boulangerie:pain',p=lookup('boulangerie','pain');
  if(busy||count!==3||stock[key]+count>p.cap)return false;
  stock[key]+=count;revision++;return true;
 }
 function bakeryBread(){
  const p=lookup('boulangerie','pain');
  return {stock:stock['boulangerie:pain'],price:p.price,name:p.name};
 }
 function takeBakeryBread(settle,{clerk,minute:m}={}){
  const quote=bakeryBread();
  if(busy||!quote.stock||!minute(m)||!(clerk==='echo'?residentMealTerminalOpen?.('boulangerie',m)===true:staffed('boulangerie',clerk,m))||typeof settle!=='function')return null;
  busy=true;
  try{
   if(settle(quote)!==true)return null;
   stock['boulangerie:pain']--;revision++;
   // The city director records the resident transaction once, not as a
   // purchase by the player. Both ledgers save after the completed action.
   return quote;
  }finally{busy=false;}
 }
 function groceryBasket(credits,maximum=3){
  if(!Number.isFinite(credits)||credits<0||!integer(maximum,1,3))return null;
  // Keep the usual varied basket when it fits. Smaller baskets favour
  // the lower price; they don't spend a resident's last credit for variety.
  for(let units=maximum;units>=1;units--){
   let best=null;
   for(let bread=0;bread<=units;bread++)for(let fruit=0;fruit<=units-bread;fruit++){
    const portions=[['pain',bread],['fruits',fruit],['soupe',units-bread-fruit]].filter(([,n])=>n>0);
    if(portions.some(([id,n])=>stock[keyFor('epicerie',id)]<n))continue;
    const items=portions.map(([id,quantity])=>{const p=lookup('epicerie',id);return {id,name:p.name,price:p.price,quantity};});
    const price=items.reduce((sum,p)=>sum+p.price*p.quantity,0);
    if(price>credits)continue;
    if(best&&(units===3
     ?best.items.length>items.length||best.items.length===items.length&&best.price<=price
     :best.price<price||best.price===price&&best.items.length>=items.length))continue;
    best={price,units,items};
   }
   if(best)return best;
  }
  return null;
 }
 function groceryMeal(credits){
  if(!Number.isFinite(credits)||credits<0)return null;
  for(const id of ['soupe','pain','fruits']){
   const p=lookup('epicerie',id);
   if(stock[keyFor('epicerie',id)]>0&&p.price<=credits)return {id,name:p.name,price:p.price};
  }
  return null;
 }
 function takeGroceryMeal(credits,settle,{clerk,minute:m}={}){
  if(busy||!minute(m)||!(clerk==='echo'?residentMealTerminalOpen?.('epicerie',m)===true:staffed('epicerie',clerk,m))||typeof settle!=='function')return null;
  const quote=groceryMeal(credits);
  if(!quote)return null;
  busy=true;
  try{
   if(settle(quote)!==true)return null;
   stock[keyFor('epicerie',quote.id)]--;revision++;return quote;
  }finally{busy=false;}
 }
 function takeGroceryBasket(credits,settle,{clerk,minute:m,maximum=3}={}){
  if(busy||!minute(m)||!(clerk==='echo'?residentBasketTerminalOpen?.('epicerie',m)===true:staffed('epicerie',clerk,m))||typeof settle!=='function')return null;
  const quote=groceryBasket(credits,maximum);
  if(!quote)return null;
  busy=true;
  try{
   if(settle(quote)!==true)return null;
   for(const {id,quantity} of quote.items)stock[keyFor('epicerie',id)]-=quantity;
   // The resident journal saves after both the real shelves and the
   // buyer's carried portions have changed. No synthetic shop restock.
   revision++;return quote;
  }finally{busy=false;}
 }
 function kitchenOffer(){
  const p=lookup('epicerie','banane'),count=stock[BANANA_KEY],lot=bananaReceipt;
  if(!lot||!count||count>lot.quantity)return null;
  return {id:'banane-'+lot.origin+':'+lot.minute+':'+lot.orderId+':'+count,actor:lot.clerk,created:lot.minute,price:p.price};
 }
 function requestKitchenStock(clerk,m){
  if(!region||!minute(m)||m%10!==0||stock['epicerie:banane']!==0)return false;
  const local=localBananas?.();
  const hasLocal=local&&clerkId(local.grower)&&integer(local.quantity,1,3);
  if(!hasLocal&&(region.pending!==null||circuit().stock<REGIONAL_BANANAS.lot||region.available<REGIONAL_BANANAS.cargoEnergy))return false;
  // The clerk authorizes the request on location; actual payment at placement
  // belongs to payRegional, so personal cash cannot block a staffed store.
  return request({venue:'epicerie',item:'banane',clerk,minute:m}).ok;
 }
 function takeKitchen(id,settle,{clerk,minute:m}={}){
  const offer=kitchenOffer();
  if(busy||!offer||id!==offer.id||!minute(m)||m<offer.created||!staffed('epicerie',clerk,m)||typeof settle!=='function')return null;
  busy=true;
  try{
   if(settle(offer)!==true)return null;
   const proof={id:nextId++,type:'kitchen_purchase',venue:'epicerie',item:'banane',clerk,minute:m,
    orderId:bananaReceipt.orderId,quantity:1,total:offer.price,unitId:offer.id};
   stock[BANANA_KEY]--;if(!stock[BANANA_KEY])bananaReceipt=null;
   // Do not call the retail save/notification hook between pickup and the
   // food chain recording custody. The dispatch hook saves both together.
   log.push(proof);if(log.length>logCap)log.shift();revision++;
   return {...offer};
  }finally{busy=false;}
 }
 function soupDelivery(){
  const row=orders.find(r=>isSoupFreight(r.venue,r.item)&&r.freight?.reserved);
  return liveView(row);
 }
 function retailFreight(venue,{readyToReceive=false}={}){
  return freightView(orders.find(r=>r.freight?.reserved&&(!readyToReceive||r.freight.moved)&&(!venue||r.venue===venue)));
 }
 return {request:details=>request(details),advance,buy,soupDelivery,soupAuditNeeded,retailFreight,
  retailPickup:()=>freightView(pendingPickup()),retailFreightOf:id=>freightView(custody(id)),
  wholesaleSoilStock:()=>soilDepotUnits,wholesaleFeedStock:()=>feedDepotUnits,
  marketGardenShelf:()=>({soil:stock['marche:terre_toit'],feed:stock['marche:engrais_toit']}),wholesaleSoupStock:()=>soupDepotUnits,bakeryBread,takeBakeryBread,shelveBakeryBread,groceryBasket,takeGroceryBasket,groceryMeal,takeGroceryMeal,kitchenOffer,requestKitchenStock,takeKitchen,displayCopies,previewDisplay,clearDisplayPreview,confirmDisplay,checkoutConfirmation:()=>nextId,catalogue,circuit,finder:findShopProduct,
  isStocked:(v,id)=>Number.isInteger(stock[keyFor(v,id)])&&stock[keyFor(v,id)]>0,
  orders:venue=>orders.filter(r=>!venue||r.venue===venue).map(copyOrder),
  journal:()=>log.map(e=>({...e})),
  latestReceipt:venue=>{
   const e=log.findLast(e=>e.type==='sale'&&e.venue===venue);
   return e?{...e,name:lookup(e.venue,e.item).name}:null;
  },
  snapshot:()=>({version:1,nextId,stock:{...stock},...(bananaReceipt?{bananaReceipt:{...bananaReceipt}}:{}),orders:orders.map(copyOrder),...((soupCourier||restored?.soupDepotUnits!==undefined)?{soupDepotUnits}:{}),...((soilCourier||restored?.soilDepotUnits!==undefined)?{soilDepotUnits}:{}),...((soilCourier||restored?.feedDepotUnits!==undefined)?{feedDepotUnits}:{}),log:log.map(e=>({...e})),...(region?{regional:structuredClone(region)}:{}),...(finishes.size?{displayFinishes:[...finishes.values()].map(r=>({...r}))}:{})}),
  get revision(){return revision;}};
}
