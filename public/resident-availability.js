// Estimates only: no appointments booked, no work schedule altered.
const freeKinds=new Set(['leisure','social','meal']);
const clock=m=>{const t=Math.floor(m)%1440;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');};
const period=(start,now)=>Math.floor(start/1440)===Math.floor(now/1440)?'aujourd’hui':'demain';
export function nextConversationWindow({id,minute,planAt,canMeet=()=>true,min=14}={}){
 if(typeof id!=='string'||!Number.isFinite(minute)||minute<0||typeof planAt!=='function')return null;
 const matches=at=>{
  const p=planAt(id,at);
  return p?.place&&p.place!=='home'&&freeKinds.has(p.kind)&&p.meetingId===undefined&&canMeet(p.place,at,p)!==false?p:null;
 };
 const now=Math.floor(minute);
 const slotKey=p=>p?.key+'|'+(p?.pocketPark||p?.place||'')+'|'+p?.kind;
 let start=null,first=null;
 for(let at=now+2;at<=now+1440;at++){
  const p=matches(at);
  if(!p){start=null;first=null;continue;}
  if(!first||slotKey(first)!==slotKey(p)){start=at;first=p;}
  if(at-start<min)continue;
  let end=at;
  while(end<Math.min(start+85,now+1440)&&slotKey(matches(end+1))===slotKey(first))end++;
  return {start,end,place:first.pocketPark||first.place,label:first.label,kind:first.kind};
 }
 return null;
}
export function quickConversationReply({resident,question,minute,planAt,canMeet,placeName}={}){
 const slot=nextConversationWindow({id:resident?.id,minute,planAt,canMeet});
 const q=typeof question==='string'?question.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,''):'';
 if(!slot)return 'Là, je termine mon travail. Je ne peux pas te donner d’heure fiable. Tu peux revenir me voir quand tu me croises hors de mon quart.';
 const start=clock(slot.start);
 const today=period(slot.start,minute);
 const where=typeof placeName==='function'?placeName(slot.place):slot.place;
 const later='Je devrais être libre vers '+start+' '+today+', près de « '+where+' ».';
 if(/\b(ou|endroit|retrouv|comment|adresse)/.test(q))return 'On pourrait se retrouver près de « '+where+' », vers '+start+' '+today+'. Si mon horaire change, ce n’est pas un rendez-vous garanti.';
 if(/\b(quand|heure|libre|dispon|parler|finis|termine)/.test(q))return later+' Ça peut bouger si mon quart déborde.';
 return 'Je t’ai entendu, mais je ne peux pas m’arrêter longtemps. '+later;
}
export function homeRingState(resident,{present,invitable=false,invited=false}={}){
 if(!resident||!present||resident.walking||resident.route?.length||resident.plan?.place!=='home'||['rest','sleep'].includes(resident.plan.kind)||resident.sleeping===true)return 'silent';
 if(resident.held||resident.busy||['work','hygiene','sleep'].includes(resident.plan?.kind)||resident.energy<25||resident.hunger>87||(resident.toilet??0)>80)return 'busy';
 return invited||invitable?'welcome':'private';
}

// The line at a door describes an offer, not a grant of access. Persona
// changes the delivery; presence and verified relationship own the decision.
const doorVoices={
 reserved:{
  busy:['J’ai entendu. Je ne peux pas te recevoir maintenant. Repasse plus tard, d’accord ?','Désolé, c’est pas le bon moment. Je ne peux pas te recevoir.'],
  private:['Salut. Je préfère qu’on fasse connaissance ailleurs avant d’inviter chez moi.','Je t’entends. Je garde mon appart privé pour l’instant. On peut se parler dehors une autre fois.'],
  welcome:['Oui, tu peux entrer si tu veux. J’ai un moment tranquille.','Salut. Si t’as un peu de temps, entre.']
 },
 warm:{
  busy:['Salut ! Je suis là, mais je ne peux pas te recevoir maintenant. Une autre fois ?','Contente que tu sois passée. Je ne peux pas te recevoir tout de suite, par contre.'],
  private:['Ah, salut ! Je préfère qu’on jase dehors pour le moment. Au plaisir de te recroiser.','Hé ! C’est gentil de passer. Je garde les visites à la maison pour les gens que je connais mieux.'],
  welcome:['Hé, salut ! Entre si ça te dit, j’ai un moment.','Ah, c’est toi ! Tu peux rentrer si t’as envie de rester un peu.']
 },
 playful:{
  busy:['La sonnette a gagné, je l’ai entendue ! Mais je ne peux pas te recevoir là.','Toc toc, bien reçu. Je ne peux pas te recevoir tout de suite.'],
  private:['Je reconnais le toc toc. Pour la visite, je préfère qu’on se croise d’abord dehors.','Salut ! La porte est pas fâchée après toi, je garde juste mon espace privé.'],
  welcome:['Ah, bonne surprise ! Entre, si tu veux. J’ai un moment.','C’est toi ? Viens donc faire un tour, si t’as le temps.']
 },
 direct:{
  busy:['J’ai entendu. Je ne peux pas te recevoir maintenant.','Je suis là, mais pas disponible. Je ne peux pas te recevoir tout de suite.'],
  private:['Bonjour. Je ne reçois pas de visite privée pour le moment.','Salut. Je préfère parler dehors plutôt que de recevoir chez moi.'],
  welcome:['Salut. Tu peux entrer si tu veux, j’ai un moment.','Oui, je te fais une place. Entre si ça te va.']
 }
};
export function homeDoorReply(resident,{result,ring,minute=0}={}){
 if(result==='silent')return 'Personne ne répond. Réessaie à un autre moment.';
 const trait=resident?.personality||resident?.profile?.personality||'';
 const style=/drôl|taquin|espièg|sarcas|joueu/i.test(trait)?'playful':
  /réserv|discr|introvert|méticul|scepti|secret/i.test(trait)?'reserved':
  /généreu|chaleur|sociab|accueill|douce|bienveill/i.test(trait)?'warm':'direct';
 const lines=doorVoices[style][result];if(!lines)return '';
 const time=Number.isFinite(minute)?Math.max(0,Math.floor(minute/15)):0;
 return '« '+lines[(time+(ring==='doorbell'?1:0))%lines.length]+' »';
}

// A remembered visit is separate from knowing the address, ringing or
// holding an invitation. The look-up is scoped to the speaker by the caller.
export function doorVisitMemoryReply({question,minute,lookup}={}){
 const q=String(question||'').toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu,'').replace(/[’']/g,' ').trim();
 if(!/\b(?:souviens|rappelles|rappel)\b/.test(q)||!/(?:ma visite(?: chez toi)?|je suis (?:passee?|venue?|entre[ei]e?) chez toi|ta porte (?:et|puis).{0,26}(?:entre|rentre))/.test(q))return '';
 const visit=typeof lookup==='function'?lookup():null;
 if(!visit||!Number.isFinite(visit.minute)||!Number.isFinite(minute)||visit.minute>minute)return 'Je ne me rappelle pas qu’on se soit vus chez moi. Cogner à ma porte, ça ne veut pas toujours dire qu’on s’est vus.';
 const days=Math.floor(minute/1440)-Math.floor(visit.minute/1440);
 return days===0?'Oui, tu es passée chez moi aujourd’hui. C’est toi qui as choisi d’entrer quand je t’ai invitée.':
  days===1?'Oui, tu es passée chez moi hier. Je t’avais invitée à entrer quand tu as cogné.':
  'Oui, je me souviens de t’avoir reçue chez moi. Je t’avais invitée à entrer au palier.';
}

// Brief work-related exchanges can be worth a short pause. This does not
// reserve a service or make a person available for personal conversation.
export function acceptsQuickRequest(resident,{question,tie,tailor=false,already=false}={}){
 if(!resident?.plan||resident.plan.kind!=='work'||resident.held||resident.busy||resident.walking||resident.route?.length||
  already||resident.energy<34||resident.hunger>78||(resident.toilet??0)>74)return false;
 const q=String(question||'').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
 const trade=/\b(?:acheter|achat|commander|commande|devis|prix|payer|recuperer|livraison)\b/.test(q);
 const clothing=/\b(?:vetement|veste|robe|manteau|pantalon|foulard|chandail|tissu)\b/.test(q);
 if(tailor&&trade&&clothing)return true;
 if(trade&&['cafe','cantine','boulangerie','epicerie','marche','bar','vetements','electronique','pawnshop'].includes(resident.plan.place))return true;
 const exact=/outil|cable|composant|prototype|vehicule|repare|materiau/.test(q);
 if(exact&&['atelier','fabrique','electronique','gare'].includes(resident.plan.place))return true;
 return (tie?.trust||0)>=68&&/\b(?:projet|devenir|essai|idee|conseil)\b/.test(q)&&resident.energy>=55;
}
