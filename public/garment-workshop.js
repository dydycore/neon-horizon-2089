// Clothing is composed on demand, not duplicated into every possible outfit.
// The source inventory and a fitting receipt are separate. A shared skeleton
// name, an asset thumbnail, or a catalogue entry cannot assert a wearable fit.
export const GARMENT_SLOTS=Object.freeze(['top','trousers','shoe','outerwear','headwear','accessory','onepiece']);
export const GARMENT_TINTS=Object.freeze({
 original:null,
 petrol:Object.freeze({label:'Pétrole',color:Object.freeze([.19,.40,.43])}),
 cuivre:Object.freeze({label:'Cuivre',color:Object.freeze([.64,.34,.22])}),
 ivoire:Object.freeze({label:'Blanc ivoire',color:Object.freeze([.94,.92,.86])}),
 sable:Object.freeze({label:'Sable',color:Object.freeze([.73,.62,.45])}),
 glacier:Object.freeze({label:'Glacier',color:Object.freeze([.41,.64,.74])}),
 encre:Object.freeze({label:'Encre',color:Object.freeze([.22,.27,.35])})
});
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,95}$/.test(x);
const slot=x=>GARMENT_SLOTS.includes(x);
const owns=(o,k)=>Object.hasOwn(o,k);
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const fail=reason=>({ok:false,reason});
export function createGarmentWorkshop({bodies=[],pieces=[],fittings=[]}={}){
 const model=new Map(),clothes=new Map(),verified=new Set();
 const key=(b,p)=>b+'|'+p;
 for(const x of bodies){
  if(!id(x?.id)||!id(x.bind)||model.has(x.id))throw Error('Invalid wardrobe body');
  model.set(x.id,Object.freeze({id:x.id,bind:x.bind,label:String(x.label||x.id)}));
 }
 for(const x of pieces){
  if(!id(x?.id)||!slot(x.slot)||!id(x.bind)||clothes.has(x.id)||!Array.isArray(x.zones)||
    x.zones.some(v=>!id(v))||new Set(x.zones).size!==x.zones.length||x.zones.length>8)throw Error('Invalid wardrobe piece');
  clothes.set(x.id,Object.freeze({id:x.id,slot:x.slot,bind:x.bind,label:String(x.label||x.id),zones:Object.freeze([...x.zones])}));
 }
 for(const x of fittings){
  const b=model.get(x?.body),p=clothes.get(x?.piece);
  if(!b||!p||b.bind!==p.bind||x.verified!==true)throw Error('Invalid fitting receipt');
  verified.add(key(x.body,x.piece));
 }
 function options(body,where){
  if(!model.has(body)||!slot(where))return [];
  return [...clothes.values()].filter(p=>p.slot===where&&verified.has(key(body,p.id)));
 }
 function compile(input){
  if(!plain(input)||Object.keys(input).some(k=>!['body','pieces'].includes(k)))return fail('invalid-design');
  const body=model.get(input.body);
  if(!body||!plain(input.pieces)||Object.keys(input.pieces).some(k=>!slot(k)))return fail('unknown-body-or-slot');
  const outfit={};
  for(const where of GARMENT_SLOTS){
   if(!owns(input.pieces,where))continue;
   const x=input.pieces[where],p=plain(x)&&clothes.get(x.id);
   if(!p||p.slot!==where||!verified.has(key(body.id,p.id)))return fail('unverified-fitting');
   if(Object.keys(x).some(k=>!['id','dyes'].includes(k))||x.dyes!==undefined&&!plain(x.dyes))return fail('invalid-dye');
   const dyes={};
   for(const [zone,color] of Object.entries(x.dyes||{})){
    if(!p.zones.includes(zone)||typeof color!=='string'||!owns(GARMENT_TINTS,color))return fail('invalid-dye');
    if(color!=='original')dyes[zone]=color;
   }
   outfit[where]=Object.freeze({id:p.id,dyes:Object.freeze(dyes)});
  }
  if(outfit.onepiece&&(outfit.top||outfit.trousers))return fail('one-piece-conflict');
  return {ok:true,design:Object.freeze({body:body.id,pieces:Object.freeze(outfit)})};
 }
 return Object.freeze({bodies:()=>[...model.values()],options,compile});
}
// Preserve the rest coordinates, normals and cloth microtexture encoding.
// The compiler marks eligible material zones per source triangle; mesh height
// or a guessed color cannot accidentally make skin or eyes dyeable.
export function dyeGarmentMesh(points,zones,dyes){
 if(!(points instanceof Float32Array)||points.length%30||!Array.isArray(zones)||
   zones.length!==points.length/30||!plain(dyes))throw Error('Invalid garment surface');
 const requested=new Map(Object.entries(dyes).map(([zone,tone])=>{
  if(!id(zone)||typeof tone!=='string'||!owns(GARMENT_TINTS,tone))throw Error('Invalid garment dye');
  return [zone,GARMENT_TINTS[tone]?.color];
 }));
 if(!requested.size)return points;
 let result=null;
 for(let i=0;i<zones.length;i++){
  const rgb=requested.get(zones[i]);if(!rgb)continue;
  for(let j=i*30;j<(i+1)*30;j+=10){
   const material=points[j+9]>=64?23+Math.floor((points[j+9]-64)/262144):points[j+9];
   if(material<23||material>26)continue;
   result ||= points.slice();
   const shade=.55+.75*(points[j+6]*.2126+points[j+7]*.7152+points[j+8]*.0722);
   for(let k=0;k<3;k++)result[j+6+k]=Math.min(1,rgb[k]*shade*.78+points[j+6+k]*.22);
  }
 }
 return result||points;
}

// First real fitting: source assembly Survival05 + BillW10. The ranges
// come from the six FBX piece triangle counts, in emitted order;
// hands, footwear, face and hair are in independent untouched ranges.
export const UMA_FITTING=Object.freeze({
 id:'uma',body:'BillW10-Survival05',headStart:3316,triangleCount:3892,
 top:Object.freeze({id:'Survival05-Chest',first:0,last:816}),
 trousers:Object.freeze({id:'Survival05-Leg',first:1832,last:2504})
});
export function umaFittingZones(rig,posed){
 const row=UMA_FITTING;
 if(rig?.nativeHeadStart!==row.headStart||rig.indices?.length!==row.triangleCount*3||
  !(posed instanceof Float32Array)||posed.length!==row.triangleCount*30)return null;
 const zones=Array(row.triangleCount).fill(null);
 for(const slot of ['top','trousers']){
  const p=row[slot];
  zones.fill(slot,p.first,p.last);
 }
 return zones;
}

export const GARMENT_FINISHES=Object.freeze({
 original:null,
 coton:Object.freeze({label:'Coton mat',material:23}),
 velours:Object.freeze({label:'Velours',material:24}),
 technique:Object.freeze({label:'Textile technique',material:26}),
 satin:Object.freeze({label:'Satin doux',material:31})
});
export function finishGarmentMesh(points,zones,finishes){
 if(!(points instanceof Float32Array)||points.length%30||!Array.isArray(zones)||
    zones.length!==points.length/30||!plain(finishes))throw Error('Invalid garment surface');
 const selected=new Map(Object.entries(finishes).map(([zone,key])=>{
  if(!id(zone)||typeof key!=='string'||!owns(GARMENT_FINISHES,key))throw Error('Invalid garment finish');
  return [zone,GARMENT_FINISHES[key]?.material];
 }));
 let result;
 for(let i=0;i<zones.length;i++){
  const to=selected.get(zones[i]);if(!to)continue;
  const from=23+Math.floor((points[i*30+9]-64)/262144);
  if(![23,24,26].includes(from)||from===to||points[i*30+9]<64)continue;
  result ||= points.slice();
  for(let j=i*30+9;j<(i+1)*30;j+=10)result[j]+=(to-from)*262144;
 }
 return result||points;
}

export const HAIR_TINTS=Object.freeze({
 original:null,
 noir:Object.freeze({label:'Noir bleuté',color:Object.freeze([.20,.22,.26])}),
 cendre:Object.freeze({label:'Blond cendré',color:Object.freeze([.74,.66,.53])}),
 cuivre:Object.freeze({label:'Cuivre',color:Object.freeze([.73,.35,.18])}),
 argent:Object.freeze({label:'Argent',color:Object.freeze([.79,.82,.87])})
});
export function tintWorkshopHair(points,zones,key){
 if(!Object.hasOwn(HAIR_TINTS,key))throw Error('Invalid hair tint');
 const tone=HAIR_TINTS[key];
 if(!tone)return points;
 if(!(points instanceof Float32Array)||!Array.isArray(zones)||zones.length*30!==points.length)throw Error('Invalid hair surface');
 let result;
 for(let i=0;i<zones.length;i++){
  if(zones[i]!=='hair')continue;
  result ||= points.slice();
  for(let j=i*30;j<(i+1)*30;j+=10){
   const luma=points[j+6]*.2126+points[j+7]*.7152+points[j+8]*.0722;
   const shade=.54+.62*luma;
   for(let k=0;k<3;k++)result[j+6+k]=Math.min(1,shade*tone.color[k]);
  }
 }
 return result||points;
}
