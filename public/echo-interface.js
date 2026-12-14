// Écho is an authored city character. Her replies and user actions are bounded
// by the game services, not instructions parsed as code or a new simulation loop.
export const ECHO_TOPICS=Object.freeze([
 ['water','Eau'],['coffee','Café'],['food','Repas'],['here','Ici']
].map(Object.freeze));
const match=(s,re)=>re.test(s);
const text=v=>typeof v==='string'?v.slice(0,150):'';
const count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const route=(target,label)=>({id:'route:'+target,label});
export function echoTopic(input){
 if(typeof input!=='string')return 'home';
 const q=input.slice(0,180).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 if(match(q,/\b(cafe|cafetiere|espresso|tasse|grains)\b/))return 'coffee';
 if(match(q,/\b(eau|citerne|boire|bois|gourde|soif|robinet|verre)\b/))return 'water';
 if(match(q,/\b(cantine|manger|mange|repas|faim|refuge|nourriture)\b/))return 'food';
 if(match(q,/\b(ouvert|ferme|horaire|heures|ici|lieu)\b/))return 'here';
 return 'home';
}
const allowed=Object.freeze({'route:place':'place','route:cantine':'cantine','route:cafe':'cafe','route:bar':'bar','route:bibliotheque':'bibliotheque'});
export function echoPerform(action,context,guide){
 if(!Object.hasOwn(allowed,action)||!context?.owned||context.paused||context.hidden||typeof guide!=='function')return false;
 return guide(allowed[action])===true;
}
export function echoReply(topic,state={}){
 const {water,coffee,cantine,venue}=state;
 const ready=count(water?.potable),raw=count(water?.raw);
 if(topic==='water'){
  if(state.waterReview==='à_recontrôler')return {message:'Les lectures de la réserve ne concordent pas. Je ne peux pas te confirmer un point d’eau du réseau. Le Refuge a sa propre réserve.',actions:[route('place','À pied vers le Refuge')]};
  const point=state.publicTap;
  const option=ready>0&&['cafe','bar','bibliotheque'].includes(point?.id)?[route(point.id,'À pied vers '+text(point.name))]:[];
  const message=ready===null?'Je ne peux pas lire la réserve pour le moment.':ready===0?'Le réseau est à sec. Une gourde déjà remplie garde son eau. Le Refuge a sa propre réserve.':ready+' unités d’eau traitée sont disponibles'+(raw===null?'.':'; la citerne contient '+raw+' unités brutes.')+(option.length?' Je peux t’indiquer un point ouvert.':' Je ne peux pas confirmer un point public ouvert maintenant.');
  return {message,actions:[...option,route('place','À pied vers le Refuge')]};
 }
 if(topic==='coffee'){
  const reason=!coffee?'Je ne peux pas confirmer l’état du Café.':coffee.open!==true?'Le Café n’est pas ouvert pour le moment.':ready===0?'Le Café est ouvert, mais la machine n’a plus d’eau.':coffee.beans===0?'La machine est à court de grains.':'Le Café est ouvert. La commande se fait au comptoir; la tasse est servie seulement si quelqu’un est au poste.';
  return {message:reason,actions:coffee?.open===true?[route('cafe','À pied vers le Café')]:[]};
 }
 if(topic==='food'){
  const bowls=count(cantine?.ready),available=cantine?.open===true&&bowls>0;
  const fallback=' Au Refuge, le repas de secours est toujours gratuit et déjà prêt.';
  const status=available?(bowls===1?'1 portion est prête':bowls+' portions sont prêtes')+' au terminal d’achat de la Cantine.':
   cantine?.open===false?'La Cantine est fermée.':
   cantine?.open!==true||bowls===null?'Je ne peux pas confirmer le stock du terminal pour le moment.':
   cantine.awaitingDeposit===true?'Un bol est cuit, mais il n’a pas encore été déposé au terminal.':
   cantine.cooking?.atPlate===true&&count(cantine.cooking.remaining)>0?'La cuisson est en cours : environ '+cantine.cooking.remaining+' min en jeu, puis il faut déposer le bol au terminal.':
   cantine.preparing===true?'La cuisine a des ingrédients, mais le terminal n’a aucun bol prêt à distribuer.':
   'Le terminal n’a aucun bol prêt à distribuer.';
  return {message:status+(available?'':fallback),
   actions:[...(available?[route('cantine','À pied vers la Cantine')]:[]),route('place','À pied vers le Refuge')]};
 }
 if(topic==='here')return {message:venue?.name&&venue?.label?text(venue.name)+' : '+text(venue.label):'Tu peux me retrouver sur les bornes et les ordinateurs du quartier. Demande-moi où boire, où manger, ou si le Café est ouvert.',actions:[]};
 return {message:"Je suis Écho. Je lis l’état des services d’Aurora. Dis-moi ce que tu cherches : de l’eau, un café, un repas ou un renseignement sur cet endroit.",actions:[]};
}
