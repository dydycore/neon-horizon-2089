// Local game only. The pilot starts with two finite sets of shared supplies.
export const GARDEN_ROOF_ID='roof:building-0';
export const GARDEN_PLANT_MINUTES=12, GARDEN_BERRY_MINUTES=18;
export const ROOF_BERRY_SEED='semence_baie_azur', ROOF_BERRY_FRUIT='baie_azur';
const cropMinutes=id=>id===ROOF_BERRY_FRUIT?GARDEN_BERRY_MINUTES:GARDEN_PLANT_MINUTES;
const supplies=Object.freeze({terre:1,engrais:2,eau:4});
const limit=2,batch=2,maxRefills=10000;
const integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
export function validateRoofGarden(s){
 if(!s||!['harvested,mask,remaining,version','crop,harvested,mask,remaining,version',
    'harvested,mask,refills,remaining,version','crop,harvested,mask,refills,remaining,version'].includes(Object.keys(s).sort().join(','))||
    s.version!==1||Object.hasOwn(s,'refills')&&!integer(s.refills,1,maxRefills))return false;
 const capacity=limit+(s.refills||0);
 return (!Object.hasOwn(s,'crop')||s.crop===ROOF_BERRY_FRUIT&&s.remaining!==null)&&
  integer(s.harvested,0,capacity)&&integer(s.mask,0,7)&&
  (s.remaining===null||integer(s.remaining,0,cropMinutes(s.crop))&&s.mask===7)&&
  (s.harvested<capacity||s.mask===0&&s.remaining===null)&&
  (!s.refills||s.harvested>=capacity-1);
}
export function roofGardenLayout(roof){
 if(roof?.id!==GARDEN_ROOF_ID||roof.w<6.5||roof.d<6.5)return null;
 const {x,z,height:y}=roof;
 return {bed:{x,z:z-2.36,y:y+.62,w:3.18,d:1.04},lift:{x,z:z+2.5,y:y+1.04,w:1.72,d:.68},
  collector:{x:x-2.15,z:z-2.36,y,w:.94,d:.92},arrival:{x,z:z+1.47,yaw:-Math.PI,pitch:0}};
}
export function gardenWalkable(roof,x,z){
 const layout=roofGardenLayout(roof);
 return !layout||![layout.bed,layout.lift,layout.collector].some(g=>Math.abs(x-g.x)<g.w/2+.24&&Math.abs(z-g.z)<g.d/2+.24);
}
export function roofBedInReach(roof,player){
 const bed=roofGardenLayout(roof)?.bed;
 return !!bed&&gardenWalkable(roof,player.x,player.z)&&Math.hypot(player.x-bed.x,player.z-bed.z)<=1.75;
}
export function createRoofGarden(saved){
 let {mask,remaining,harvested,crop,refills=0}= validateRoofGarden(saved)?saved:{mask:0,remaining:null,harvested:0};
 let previous=null,transferring=false;
 const capacity=()=>limit+refills;
 function view(){
  return {crop:crop||'fruit_toit',growMinutes:cropMinutes(crop),phase:remaining===0?'ready':remaining!==null?'growing':harvested>=capacity()?'depleted':mask===7?'prepared':'empty',
   remaining,harvested,...(refills?{refills}:{}),inputs:Object.fromEntries(Object.entries(supplies).map(([key,bit])=>[key,{added:!!(mask&bit),stock:capacity()-harvested-Number(!!(mask&bit))}]))};
 }
 function apply(action,{near=false,minute,receive,sowSeed,consumeKit}={}){
  if(!near||transferring||!integer(minute,0,1e8))return false;
  if(action==='refill-kit'){
   if(refills>=maxRefills||harvested!==capacity()||mask!==0||remaining!==null||typeof consumeKit!=='function')return false;
   transferring=true;
   try{if(consumeKit()!==true)return false;refills++;return true;}
   finally{transferring=false;}
  }
  if(Object.hasOwn(supplies,action)){
   const bit=supplies[action];
   if(harvested>=capacity()||remaining!==null||mask&bit)return false;
   mask|=bit;return true;
  }
  if((action==='plant'||action==='plant-berries')&&remaining===null&&mask===7&&harvested<capacity()){
   if(action==='plant-berries'){
    if(typeof sowSeed!=='function')return false;
    transferring=true;
    try{if(sowSeed(ROOF_BERRY_SEED)!==true)return false;}
    finally{transferring=false;}
    crop=ROOF_BERRY_FRUIT;
   }
   remaining=cropMinutes(crop);previous=minute;return true;
  }
  if(action!=='harvest'||remaining!==0||typeof receive!=='function')return false;
  transferring=true;
  try{
   if(receive(batch,crop||'fruit_toit')!==true)return false;
   harvested++;remaining=null;mask=0;previous=null;crop=undefined;return true;
  }finally{transferring=false;}
 }
 function advance(minute,active){
  if(!active||!integer(minute,0,1e8)){previous=null;return false;}
  if(minute===previous)return false;
  const progressed=minute===previous+1&&previous!==null;
  previous=minute;
  if(!progressed||!(remaining>0))return false;
  remaining--;return remaining===0;
 }
 return {view,apply,advance,snapshot:()=>({version:1,mask,remaining,harvested,...(refills?{refills}:{}),...(crop?{crop}:{})})};
}
