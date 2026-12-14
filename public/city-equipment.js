// A deliberate request from a resident and a bounded in-world decision.
// Neither text nor a model reply can create inventory or release a vehicle.
export const DELAY=6, SERVICE_PRICE=6, TRIAL_MINUTES=120;
const time=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e8;
const cantineCook=id=>id==='tao'||id==='alba';
const ingredientKey=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{1,38}$/.test(s);
const lotKey=s=>typeof s==='string'&&/^[a-z0-9:-]{1,65}$/.test(s);
const exact=(v,k)=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join()===k;
const phases=['requested','granted','used','expired'];
export function validateCityEquipment(s,known=()=>true){
 return (exact(s,'request,version')||exact(s,'ingredient,request,version'))&&s.version===1&&
  (!Object.hasOwn(s,'ingredient')||validIngredient(s.ingredient,known))&&(s.request===null||(
  exact(s.request,'at,grant,lot,owner,phase')&&s.request.owner==='miko'&&known('miko')&&
  time(s.request.at)&&lotKey(s.request.lot)&&phases.includes(s.request.phase)&&(
   s.request.phase==='requested'?s.request.grant===null:exact(s.request.grant,'at,expires')&&
    time(s.request.grant.at)&&s.request.grant.at>=s.request.at&&time(s.request.grant.expires)&&
    s.request.grant.expires===s.request.grant.at+TRIAL_MINUTES)));
}
function validIngredient(r,known){
 return exact(r,'actor,at,decided,ingredient,lot,phase')&&cantineCook(r.actor)&&known(r.actor)&&time(r.at)&&ingredientKey(r.ingredient)&&(r.ingredient==='fruit-toit'||r.phase==='requested')&&
  (r.phase==='requested'?r.decided===null&&r.lot===null:r.phase==='allowed'?time(r.decided)&&r.decided>=r.at&&r.lot===null:
    r.phase==='received'&&time(r.decided)&&r.decided>=r.at&&/^fruit-toit:[0-9]{1,9}:[1-3]$/.test(r.lot));
}
// Read-only public status. Never expose internal approvals or claim a
// recipe was sold because it was delivered, or because its lot was archived.
export function cantineIngredientProgress(request,lots=[]){
 if(!validIngredient(request,()=>true))return null;
 const kind=request.ingredient==='fruit-toit'?'roof':'unknown';
 let stage=request.phase==='requested'?'source':'handoff';
 if(request.phase==='received'){
  const lot=Array.isArray(lots)?lots.find(l=>l?.id===request.lot&&time(l.receivedAt)&&l.receivedAt>=request.decided):null;
  if(!lot)stage='history';
  else if(!time(lot.preparedAt)||lot.preparedAt<lot.receivedAt)stage='kitchen';
  else stage=time(lot.servedAt)&&lot.servedAt>=lot.preparedAt?'served':'ready';
 }
 return {requester:request.actor,kind,stage};
}
const duplicate=r=>r&&{...r,grant:r.grant&&{...r.grant}};
export function createCityEquipment({saved,onChange,onIngredient}={}){
 const restored=validateCityEquipment(saved)?saved:null;
 let row=duplicate(restored?.request??null),ingredient=restored?.ingredient?{...restored.ingredient}:null,clock=null,cargoKey=null,walking=0;
 const view=()=>duplicate(row),ingredientView=()=>ingredient&&{...ingredient};
 function askIngredient({actor,item,minute,prepared}={}){
  if(ingredient||!cantineCook(actor)||!ingredientKey(item)||!time(minute)||prepared!==true)return false;
  ingredient={actor,ingredient:item,at:minute,decided:null,lot:null,phase:'requested'};onIngredient?.(ingredientView());return true;
 }
 function reviewIngredient({minute,scenarioOK,sourceOK}={}){
  if(ingredient?.phase!=='requested'||ingredient.ingredient!=='fruit-toit'||!time(minute)||minute<ingredient.at||scenarioOK!==true||sourceOK!==true)return false;
  ingredient.phase='allowed';ingredient.decided=minute;onIngredient?.(ingredientView());return true;
 }
 function receiveIngredient(lot){
  if(ingredient?.phase!=='allowed'||!/^fruit-toit:[0-9]{1,9}:[1-3]$/.test(lot?.id)||lot.grower!=='player'||
    !time(lot.receivedAt)||lot.receivedAt<ingredient.decided||Number(lot.id.split(':')[1])!==lot.receivedAt||!cantineCook(lot.receivedBy))return false;
  ingredient.lot=lot.id;ingredient.phase='received';onIngredient?.(ingredientView());return true;
 }
 function emit(){onChange?.(view());}
 function sample({minute,cargo,walking:inMotion,live}={}){
  if(live!==true||!Number.isFinite(minute)||minute<0||minute>=1e8){clock=null;return false;}
  const delta=clock===null?0:minute-clock,at=Math.floor(minute);clock=minute;
  if(row?.phase==='granted'&&at>=row.grant.expires){row.phase='expired';emit();}
  if(!lotKey(cargo?.id)||!['jardin','gare'].includes(cargo.source)){cargoKey=null;walking=0;return false;}
  if(cargo.id!==cargoKey){cargoKey=cargo.id;walking=0;return false;}
  if(inMotion!==true||delta<=0||delta>1)return false;
  walking+=delta;
  if(walking<DELAY||row&&(row.phase==='granted'||row.phase==='requested'||row.lot===cargo.id))return false;
  row={owner:'miko',lot:cargo.id,at,phase:'requested',grant:null};emit();return true;
 }
 function review({minute,routeOK,scenarioOK,reserve}={}){
  if(row?.phase!=='requested'||!time(minute)||minute<row.at||minute>1e8-TRIAL_MINUTES||
     routeOK!==true||scenarioOK!==true||typeof reserve!=='function'||reserve(SERVICE_PRICE)!==true)return false;
  row.phase='granted';row.grant={at:minute,expires:minute+TRIAL_MINUTES};emit();return true;
 }
 function eligible({owner,minute,cargo,destination,work}={}){
  return row?.phase==='granted'&&owner===row.owner&&time(minute)&&minute>=row.grant.at&&minute<row.grant.expires&&
   work===true&&lotKey(cargo?.id)&&['gare','jardin'].includes(cargo.source)&&destination==='venue:cantine';
 }
 function arrival({owner,destination,work,emergency}={}){
  if(row?.phase!=='granted'||owner!==row.owner||destination!=='venue:cantine'||work!==true||emergency)return false;
  row.phase='used';emit();return true;
 }
 return Object.freeze({sample,review,eligible,arrival,view,askIngredient,reviewIngredient,receiveIngredient,ingredientView,
  snapshot:()=>({version:1,request:view(),...(ingredient?{ingredient:ingredientView()}: {})})});
}
