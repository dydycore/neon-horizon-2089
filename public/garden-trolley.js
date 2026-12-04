// One depot trolley. It does not create either shipment or settle a sale.
const primary=id=>typeof id==='string'&&/^cereales-serre:(0|[1-9][0-9]{0,8}):0$/.test(id);
const extra=id=>typeof id==='string'&&/^banane:(0|[1-9][0-9]{0,8}):[0-2]$/.test(id);
const when=m=>Number.isInteger(m)&&m>=0&&m<=1e8;
const carrier=id=>id==='miko'||id==='nami';
export const TROLLEY_WIDTH=.51;
export function validateGardenTrolley(s,known=()=>true){
 return !!s&&!Array.isArray(s)&&Object.keys(s).sort().join()==='back,carrier,extra,extraAt,picked,primary,primaryAt,version'&&
 s.version===1&&carrier(s.carrier)&&known(s.carrier)&&primary(s.primary)&&extra(s.extra)&&when(s.picked)&&
 [s.extraAt,s.primaryAt].every(n=>n===null||when(n)&&n>s.picked)&&
 (s.back===null||when(s.back)&&s.extraAt!==null&&s.primaryAt!==null&&s.back>=Math.max(s.extraAt,s.primaryAt));
}
export function createGardenTrolley(saved,known=()=>true){
 let row=validateGardenTrolley(saved,known)?{...saved}:null,loading=false;
 const view=()=>row&&{...row};
 const owns=id=>!!row&&row.carrier===id&&row.back===null;
 const returnDue=id=>owns(id)&&row.primaryAt!==null&&row.extraAt!==null;
 function loan({actor,lot,minute,atDepot,pathClear,takeFruit}={}){
  if(loading||row?.back===null||!carrier(actor)||!known(actor)||!primary(lot)||!when(minute)||atDepot!==true||pathClear!==true||
   typeof takeFruit!=='function'||row?.primary===lot)return false;
  loading=true;
  try{
   const fruit=takeFruit();
   if(!extra(fruit)||row?.extra===fruit)return false;
   row={version:1,carrier:actor,primary:lot,extra:fruit,picked:minute,primaryAt:null,extraAt:null,back:null};
   return true;
  }finally{loading=false;}
 }
 function receipt(lot,minute){
  if(!row||row.back!==null||!when(minute)||minute<=row.picked)return false;
  const key=row.primary===lot?'primaryAt':row.extra===lot?'extraAt':null;
  if(!key||row[key]!==null)return false;
  row[key]=minute;return true;
 }
 function returnCart(actor,minute,atDepot){
  if(atDepot!==true||!returnDue(actor)||!when(minute)||minute<Math.max(row.primaryAt,row.extraAt))return false;
  row.back=minute;return true;
 }
 return {view,snapshot:view,owns,returnDue,loan,receipt,returnCart};
}
