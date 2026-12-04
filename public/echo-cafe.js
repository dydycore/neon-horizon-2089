// This local console only speaks about counted supplies. It cannot change
// quantities, promise an order, or attribute a message to a missing worker.
export function createEchoCafeWatch(){
 let signalled=null,notice=null;
 function observe({potable,beans,worker,inCafe=false,active=false,playedSeconds}={}){
  if(!active||!inCafe||!Number.isFinite(playedSeconds))return null;
  if(![potable,beans].every(n=>Number.isSafeInteger(n)&&n>=0))return null;
  const code=potable===0?(beans===0?'both':'water'):beans===0?'beans':null;
  if(!code){signalled=null;notice=null;return null;}
  if(!worker?.id||!worker?.name||worker.station!=='cafe:11')return null;
  if(signalled===code)return null;
  const issue={both:'la réserve d’eau traitée et le bac à grains sont vides',water:'la réserve d’eau traitée est vide',beans:'le bac à grains est vide'}[code];
  signalled=code;
  notice=Object.freeze({id:worker.id,code,expires:playedSeconds+7,
   message:worker.name+' : '+issue+'. La machine ne peut pas servir de tasse.'});
  return notice;
 }
 function current(playedSeconds,workerId){
  return notice&&notice.id===workerId&&playedSeconds<notice.expires?notice:null;
 }
 function report({potable,beans,workerId}){
  if(![potable,beans].every(n=>Number.isSafeInteger(n)&&n>=0))return '';
  const code=potable===0?(beans===0?'both':'water'):beans===0?'beans':null;
  if(!code)return '';
  if(notice&&notice.id===workerId&&notice.code===code)return notice.message;
  const issue={both:'la réserve d’eau traitée et le bac à grains sont vides',water:'la réserve d’eau traitée est vide',beans:'le bac à grains est vide'}[code];
  return 'Machine indisponible : '+issue+'.';
 }
 return {observe,current,report,hide(){notice=null;}};
}

// Counter availability is advisory until the exact same gate is checked at
// the click. Only coffee depends on the machine; food and water keep their rules.
export function cafeOrderBlocker({near,inBrew,clerk,potable,beans}={}){
 if(!near)return 'Approche de la caisse du Café.';
 if(inBrew)return 'Une tasse est déjà en préparation.';
 if(![potable,beans].every(n=>Number.isSafeInteger(n)&&n>=0))return 'Le stock de la machine ne peut pas être vérifié.';
 if(!potable&&!beans)return 'Il manque de l’eau traitée et des grains.';
 if(!potable)return 'Il manque de l’eau traitée.';
 if(!beans)return 'Le bac à grains est vide.';
 if(!clerk)return 'Attends qu’une personne soit devant la machine.';
 return '';
}
