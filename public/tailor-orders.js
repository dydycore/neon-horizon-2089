const minute = 60_000;
const day = 1440 * minute;
const limits = { quote: day, history: 48, attempt: 5 * minute, workGap: 2 * minute };
const palettes = {
  nuit: { fabric: '#23233f', trim: '#77eacb', words: /noir|sombre|nuit|black/iu },
  glace: { fabric: '#2e5876', trim: '#a9eaff', words: /bleu|glace|cyan|blue/iu },
  braise: { fabric: '#782c42', trim: '#ffae77', words: /rouge|orange|braise|red/iu },
  iris: { fabric: '#523575', trim: '#efa7ed', words: /rose|violet|mauve|purple|pink/iu },
  mousse: { fabric: '#355d4a', trim: '#d7ed9b', words: /vert|olive|mousse|green/iu },
  perle: { fabric: '#9e8d79', trim: '#ffefba', words: /blanc|ivoire|beige|cream/iu }
};
const cuts = {
  veste: { label:'Veste sur mesure', fabric:2, thread:1, clasp:1, effort:20, path:'M150 57 105 74 62 140 103 166 127 129 123 254 237 254 233 129 257 166 298 140 255 74 210 57Q202 85 180 90Q157 84 150 57Z', seam:'M180 90V255 M131 130 155 125V150H132 M205 125H229L228 150H205' },
  manteau: { label:'Manteau sur mesure', fabric:3, thread:1, clasp:2, effort:30, path:'M149 56 105 77 61 159 99 178 130 130 110 269H250L230 130 261 178 299 159 255 77 211 56 180 96Z', seam:'M180 96V269 M130 170 158 164 151 188 M230 170 202 164 209 188' },
  robe: { label:'Robe sur mesure', fabric:3, thread:2, clasp:1, effort:28, path:'M143 52H163Q180 75 197 52H217Q206 93 223 109L207 143 254 262Q181 288 106 262L153 143 137 109Q154 93 143 52Z', seam:'M152 145Q180 151 208 145 M166 150 145 265 M194 150 215 265' },
  foulard: { label:'Foulard sur mesure', fabric:1, thread:1, clasp:0, effort:12, path:'M110 59Q177 83 249 59L265 108 231 130 260 248 217 269 181 150 145 255 96 242 139 131 92 102Z', seam:'M99 92Q180 126 258 93 M106 225 151 239 M213 250 255 229' },
  pantalon: { label:'Pantalon sur mesure', fabric:2, thread:2, clasp:1, effort:22, path:'M123 64H237L255 255 199 262 180 151 161 262 105 255Z', seam:'M123 85H237 M180 85V150 M125 92 151 113 M235 92 209 113' },
  haut: { label:'Haut sur mesure', fabric:2, thread:1, clasp:0, effort:16, path:'M149 63 109 73 65 119 103 150 127 130 123 231H237L233 130 257 150 295 119 251 73 211 63Q180 97 149 63Z', seam:'M125 213H235 M114 80 125 127 M246 80 235 127' }
};
export const TAILOR_SUPPLIES = Object.freeze({
  textile_fibre: Object.freeze({label:'Fibre recyclée', unitCost:4}),
  textile_fil: Object.freeze({label:'Fil de couture', unitCost:2}),
  textile_attache: Object.freeze({label:'Attache réparable', unitCost:2})
});
export const TAILOR_MAKERS = Object.freeze(['zara','cora','emma']);
const sketchCache = new Map();
const statuses = new Set(['quote','supplies','transport','sewing','ready','completed','expired','failed']);
const isTime = n => Number.isSafeInteger(n) && n >= 0 && n <= 8.5e15;
const copy = obj => JSON.parse(JSON.stringify(obj));
const owns = (obj,key) => Object.hasOwn(obj,key);
const cleanText = s => typeof s === 'string' ? Array.from(s.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/gu,' ').trim()).slice(0,240).join('') : '';
const publicOrder = o => ({...copy(o),image: sketchTailorDesign(o.design)});
const reject = (reason,order) => order ? {ok:false,reason,order:publicOrder(order)} : {ok:false,reason};
const success = order => ({ok:true,order:publicOrder(order)});

export function designTailorGarment(request) {
  const text = cleanText(request);
  const kind = /pantalon|jean|jogging/iu.test(text) ? 'pantalon' :
    /manteau|parka|imperméable/iu.test(text) ? 'manteau' :
    /robe|jupe/iu.test(text) ? 'robe' :
    /foulard|écharpe/iu.test(text) ? 'foulard' :
    /chemise|chandail|pull|haut|corsage|t-shirt/iu.test(text) ? 'haut' : 'veste';
  const palette = Object.entries(palettes).find(([,p]) => p.words.test(text))?.[0] ?? 'nuit';
  const finish = /lumi|scène|fluor|spectacle|dj|vj|neon|néon/iu.test(text) ? 'lueur' :
    /brod|motif|géom/iu.test(text) ? 'brode' : 'mat';
  return {kind,palette,finish};
}
function validDesign(d) {
  return d && owns(cuts,d.kind) && owns(palettes,d.palette) && ['lueur','brode','mat'].includes(d.finish);
}
export function sketchTailorDesign(design) {
  if(!validDesign(design))return '';
  const key=[design.kind,design.palette,design.finish].join(':');
  if(sketchCache.has(key))return sketchCache.get(key);
  const {fabric,trim}=palettes[design.palette];
  const {path,seam}=cuts[design.kind];
  const details=design.finish==='brode' ? '<path d="M144 119l12-12 12 12-12 12ZM193 119l12-12 12 12-12 12Z" fill="none" stroke-width="1.4"/>' :
    design.finish==='lueur' ? '<path d="M147 106h65m-51 6h37" stroke-width="3" stroke-linecap="round" opacity=".7"/>' : '';
  const image='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 310"><defs><pattern id="f" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7 7 0" stroke="#fff" stroke-opacity=".07"/></pattern></defs><rect width="360" height="310" rx="16" fill="#111a26"/><path d="M29 31H331V279H29Z M180 24V286 M23 155H337" fill="none" stroke="#314354" stroke-dasharray="2 7"/><path d="'+path+'" fill="'+fabric+'" stroke="'+trim+'" stroke-width="2.2" stroke-linejoin="round"/><path d="'+path+'" fill="url(#f)"/><g stroke="'+trim+'"><path d="'+seam+'" fill="none" stroke-dasharray="4 3" opacity=".8"/>'+details+'</g></svg>';
  const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(image);
  sketchCache.set(key,url);
  return url;
}
function terms(design) {
  const c=cuts[design.kind];
  const supplies=[{id:'textile_fibre',quantity:c.fabric},{id:'textile_fil',quantity:c.thread}];
  if(c.clasp)supplies.push({id:'textile_attache',quantity:c.clasp});
  const materialCost=supplies.reduce((n,p)=>n+p.quantity*TAILOR_SUPPLIES[p.id].unitCost,0);
  const effort=c.effort+(design.finish==='mat'?0:5);
  return {supplies,materialCost,effort,price:materialCost+Math.ceil(effort*.8),label:c.label};
}
function readOrder(o) {
  if(!o||!/^(?:zara|cora|emma)-[1-9]\d{0,8}$/u.test(o.id)||!TAILOR_MAKERS.includes(o.npcId)||!o.id.startsWith(o.npcId+'-')||!statuses.has(o.status)||!validDesign(o.design)||
     !isTime(o.createdAt)||!isTime(o.dueAt)|| (o.dueAt-o.createdAt)<(terms(o.design).effort+45)*minute||o.dueAt>o.createdAt+7*day||
     !Number.isSafeInteger(o.workMs)||o.workMs<0||o.workMs>terms(o.design).effort*minute)return null;
  const {id,npcId,status,createdAt,dueAt,design,workMs}=o;
  const request=cleanText(o.request), t=terms(design);
  const times={};
  for(const field of ['acceptedAt','suppliesAt','readyAt','completedAt']){
    const value=o[field];
    if(value!==null&&!isTime(value))return null;
    times[field]=value;
  }
  const {acceptedAt,suppliesAt,readyAt,completedAt}=times;
  const online=o.channel==='vestiaire', receivedAt=o.receivedAt;
  if(Object.hasOwn(o,'channel')&&!online||!online&&Object.hasOwn(o,'receivedAt')||
     online&&(npcId!=='zara'||receivedAt!==null&&(!isTime(receivedAt)||suppliesAt===null||receivedAt<=suppliesAt))||
     status==='transport'&&(!online||suppliesAt===null||receivedAt!==null||workMs!==0)||
     online&&['sewing','ready','completed'].includes(status)&&!isTime(receivedAt))return null;
  if(acceptedAt!==null&&(acceptedAt<createdAt||acceptedAt>=createdAt+limits.quote||acceptedAt>=dueAt))return null;
  if(suppliesAt!==null&&(acceptedAt===null||suppliesAt<acceptedAt))return null;
  if(readyAt!==null&&(suppliesAt===null||readyAt-(receivedAt??suppliesAt)<t.effort*minute))return null;
  if(completedAt!==null&&(readyAt===null||completedAt<readyAt))return null;
  if((['quote','expired'].includes(status)&&acceptedAt!==null)||
     (['supplies','transport','sewing','ready','completed','failed'].includes(status)&&acceptedAt===null)||
     (['quote','supplies','expired'].includes(status)&&(suppliesAt!==null||workMs!==0))||
     (['sewing','ready','completed'].includes(status)&&suppliesAt===null)||
     (['ready','completed'].includes(status)!==(readyAt!==null))||
     ((status==='completed')!==(completedAt!==null))||
     (status==='sewing'&&workMs>=t.effort*minute)||
     (['ready','completed'].includes(status)&&workMs!==t.effort*minute))return null;
  return {id,npcId,status,createdAt,dueAt,design:{kind:design.kind,palette:design.palette,finish:design.finish},request,workMs,...times,...t,...(online?{channel:o.channel,receivedAt}:{})};
}

/** Absolute timestamps are integer in-game milliseconds. Omit/inactivate ticks when the game closes.
 *  Hooks are synchronous and must not throw. Return true only after full, atomic purchase/settlement.
 */
export const isWearableTailorOrder=o=>o?.status==='completed'&&['veste','manteau','robe','haut','pantalon'].includes(o.design?.kind);
export function createTailorOrders({saved,buySupplies,onEvent,onReady,settlePickup}={}) {
  const orders = new Map();
  const workSample = new Map();
  const nextPurchase = new Map();
  const busy = new Set();
  let sequence=0;
  const entries=Array.isArray(saved?.orders) ? saved.orders.slice(-limits.history) : [];
  for(const input of entries){
    const o=readOrder(input);
    if(!o||orders.has(o.id))continue;
    if(['supplies','transport','sewing','ready'].includes(o.status)&&[...orders.values()].some(p=>p.npcId===o.npcId&&['supplies','transport','sewing','ready'].includes(p.status)))continue;
    orders.set(o.id,o);
    sequence=Math.max(sequence,Number(o.id.split('-').at(-1)));
  }
  if(Number.isInteger(saved?.sequence)&&saved.sequence>=0&&saved.sequence<=999_999_998) sequence=Math.max(sequence,saved.sequence);
  const relevant = (npcId,...states) => [...orders.values()].find(o=>o.npcId===npcId&&states.includes(o.status));
  function emit(type,o,now){onEvent?.({type,order:publicOrder(o),now});}
  // Favor pruning inactive orders; do not remove a garment that's being sewn or awaiting pickup.
  function trim(){
    while(orders.size>limits.history){
      const first=[...orders.values()].find(o=>['expired','failed'].includes(o.status));
      if(!first)break;
      orders.delete(first.id);
    }
  }
  function expire(o,now){
    o.status='expired';emit('expired',o,now);
  }
  function quote({npcId='zara',request,now,requestedDueAt,channel}={}){
    if(!isTime(now)||!isTime(now+7*day))return reject('clock');
    if(!TAILOR_MAKERS.includes(npcId)||channel!=null&&(channel!=='vestiaire'||npcId!=='zara'))return reject('maker');
    if(busy.has(npcId))return reject('busy');
    const open=relevant(npcId,'supplies','transport','sewing','ready');
    if(open)return reject('busy',open);
    const description=cleanText(request);
    if(!description)return reject('request');
    const design=designTailorGarment(description), t=terms(design);
    const earliest=now+(t.effort+45)*minute;
    if(requestedDueAt!=null&&(!isTime(requestedDueAt)||requestedDueAt<earliest||requestedDueAt>now+7*day))return {...reject('deadline'),earliest,latest:now+7*day};
    if(sequence>=999_999_998)return reject('capacity');
    const old=relevant(npcId,'quote');
    if(old)expire(old,now);
    if(orders.size>=limits.history&&![...orders.values()].some(p=>['expired','failed'].includes(p.status)))return reject('capacity');
    const id=npcId+'-'+(++sequence), dueAt=requestedDueAt??earliest;
    const o={id,npcId,request:description,design,createdAt:now,dueAt,status:'quote',acceptedAt:null,suppliesAt:null,readyAt:null,completedAt:null,workMs:0,...t,...(channel==='vestiaire'?{channel,receivedAt:null}:{})};
    orders.set(id,o);trim();emit('quote',o,now);
    return success(o);
  }
  function accept(id,now){
    const o=orders.get(id);
    if(!o)return reject('order');
    if(!isTime(now)||now<o.createdAt)return reject('clock',o);
    if(o.status!=='quote'||busy.has(o.npcId))return reject('state',o);
    if(now>=Math.min(o.createdAt+limits.quote,o.dueAt)){expire(o,now);return reject('expired',o);}
    if(relevant(o.npcId,'supplies','transport','sewing','ready'))return reject('busy',o);
    o.acceptedAt=now;o.status='supplies';emit('accepted',o,now);
    return success(o);
  }
  function route(npcId){
    const o=relevant(npcId,'supplies','transport','sewing');
    return o?.status==='supplies'?'shop':o?.status==='transport'?'transport':o?.status==='sewing'?'atelier':null;
  }
  function tick({now,active,npcId,atShop=false,atAtelier=false}={}){
    if(active!==true||!isTime(now)){
      if(npcId!=null){workSample.delete(npcId);nextPurchase.delete(npcId);}
      else{workSample.clear();nextPurchase.clear();}
      return reject('inactive');
    }
    if(!TAILOR_MAKERS.includes(npcId))return reject('maker');
    if(busy.has(npcId))return reject('busy');
    const q=relevant(npcId,'quote');
    if(q&&now>=Math.min(q.createdAt+limits.quote,q.dueAt))expire(q,now);
    const o=relevant(npcId,'supplies','transport','sewing');
    if(!o)return reject('order');
    if(now<o.acceptedAt)return reject('clock',o);
    if(o.status==='supplies'){
      if(atShop!==true)return reject('shop',o);
      if(now<(nextPurchase.get(npcId)??0))return reject('retry',o);
      nextPurchase.set(npcId,now+limits.attempt);
      let paid=false;
      busy.add(npcId);
      try{paid=buySupplies?.(publicOrder(o))===true;}finally{busy.delete(npcId);}
      if(!paid){emit('supplies-unavailable',o,now);return reject('supplies',o);}
      nextPurchase.delete(npcId);
      o.suppliesAt=now;o.status=o.channel==='vestiaire'?'transport':'sewing';emit('supplies-bought',o,now);
      return success(o);
    }
    if(now<o.suppliesAt)return reject('clock',o);
    if(o.status==='transport'){
      if(atAtelier!==true||atShop===true||now<=o.suppliesAt)return reject('transport',o);
      o.receivedAt=now;o.status='sewing';emit('supplies-received',o,now);
      return success(o);
    }
    if(o.receivedAt!=null&&now<o.receivedAt)return reject('clock',o);
    if(atAtelier!==true){workSample.delete(npcId);return reject('atelier',o);}
    const last=workSample.get(npcId);
    if(last!==undefined&&last>now)return reject('clock',o);
    workSample.set(npcId,now);
    if(last===undefined||now===last||now-last>limits.workGap)return success(o);
    const started=o.workMs>0;
    o.workMs=Math.min(o.effort*minute,o.workMs+now-last);
    if(!started)emit('sewing',o,now);
    if(o.workMs>=o.effort*minute){
      workSample.delete(npcId);
      o.readyAt=now;o.status='ready';
      emit('ready',o,now);
      onReady?.(publicOrder(o));
    }
    return success(o);
  }
  function reschedule(id,dueAt,now){
    const o=orders.get(id);
    if(!o||!['supplies','transport','sewing'].includes(o.status)||!isTime(now)||!isTime(dueAt)||dueAt<=o.dueAt||
       dueAt<now+30*minute||dueAt>o.createdAt+7*day)return reject('deadline',o);
    o.dueAt=dueAt;emit('rescheduled',o,now);return success(o);
  }
  function pickup(id,now){
    const o=orders.get(id);
    if(!o)return reject('order');
    if(o.status==='completed'){
      if(!isTime(now)||now<o.completedAt)return reject('clock',o);
      // Replay the receipt, not the delivery or the payment.
      return {...success(o),duplicate:true};
    }
    if(o.status!=='ready'||busy.has(o.npcId))return reject('state',o);
    if(!isTime(now)||now<o.readyAt)return reject('clock',o);
    const item={id:'tailor-'+o.id,orderId:o.id,makerId:o.npcId,label:o.label,design:{...o.design},image:sketchTailorDesign(o.design)};
    let settled=false;
    busy.add(o.npcId);
    try {settled=settlePickup?.(publicOrder(o),copy(item))===true;}finally{busy.delete(o.npcId);}
    if(!settled)return reject('payment',o);
    o.completedAt=now;o.status='completed';emit('completed',o,now);
    return {...success(o),item};
  }
  return {quote,accept,tick,route,reschedule,pickup,wearable:id=>isWearableTailorOrder(orders.get(id)),snapshot:()=>({version:1,sequence,orders:[...orders.values()].map(copy)}),list:()=>[...orders.values()].map(publicOrder)};
}

export function validateTailorOrders(saved,known=()=>true){
 if(!saved||typeof saved!=='object'||Array.isArray(saved)||Object.keys(saved).sort().join(',')!=='orders,sequence,version'||saved.version!==1||
  !Number.isSafeInteger(saved.sequence)||saved.sequence<0||saved.sequence>999999998||!Array.isArray(saved.orders)||saved.orders.length>limits.history)return false;
 const ids=new Set(),active=new Set();
 for(const entry of saved.orders){
  const o=readOrder(entry);
  if(!o||ids.has(o.id)||!known(o.npcId)||Number(o.id.split('-').at(-1))>saved.sequence||
   Object.keys(entry).sort().join(',')!==Object.keys(o).sort().join(',')||entry.request!==o.request||
   entry.price!==o.price||entry.materialCost!==o.materialCost||entry.effort!==o.effort||entry.label!==o.label||
   JSON.stringify(entry.supplies)!==JSON.stringify(o.supplies))return false;
  ids.add(o.id);
  if(['quote','supplies','transport','sewing','ready'].includes(o.status)){if(active.has(o.npcId))return false;active.add(o.npcId);}
 }
 return true;
}
