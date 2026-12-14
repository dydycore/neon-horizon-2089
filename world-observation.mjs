// Read-only world facts. Never infer a purchase, visibility or presence from a plan.
const text=(value,max)=>typeof value==='string'&&value.length>0&&value.length<=max&&
 !/[<>\u0000-\u001f]|https?:\/\/|api.?key|mot de passe|\b(?:sk-proj-|sk-[a-z0-9]{12})/iu.test(value);
const exact=(value,fields)=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every(k=>fields.includes(k));
const position=o=>o&&Number.isFinite(o.x)&&Number.isFinite(o.z);
const beverageNames={ferment:'Ferment alcoolisé',citrus:'Boisson froide aux agrumes, sans alcool'};
export function observedBeverage(rows,id,minute){
 const row=rows.find(e=>e.npc===id&&e.action==='bar_drink'&&e.receipt?.place==='bar'&&e.receipt.units===1&&
 e.receipt.clerkId&&e.cost>0&&Number.isInteger(e.minute)&&e.minute<=minute&&minute-e.minute<=45);
 if(!row)return null;
 const drink=/^Boit un verre de ferment alcoolisé servi au Virage\./.test(row.note)?'ferment':
 /^Prend une boisson sans alcool au Virage\./.test(row.note)?'citrus':null;
 return drink?{drink,label:beverageNames[drink],place:'bar',minute:row.minute}:null;
}
export function observeWorldScene({minute,actors,presence,portraits,objects=[],transactions=[],canSee}){
 if(!Number.isInteger(minute)||!Array.isArray(actors))return [];
 return actors.slice(0,5).flatMap(actor=>{
  const p=presence(actor.id);
  const inPublic=p?.kind==='street'||p?.kind==='room'&&p.loc?.type==='venue';
  if(!inPublic)return [];
  const place=p.kind==='room'?p.label:p.publicArea?.label||'Dans la rue';
  const appearance=portraits(actor.id);
  const view=position(actor)?objects.filter(o=>o.id!==actor.id&&text(o.label,84)&&position(o)&&Math.hypot(o.x-actor.x,o.z-actor.z)<=6&&
    canSee?.(actor,o)===true).sort((a,b)=>Math.hypot(a.x-actor.x,a.z-actor.z)-Math.hypot(b.x-actor.x,b.z-actor.z))
   .map(o=>o.label):[];
  const drink=observedBeverage(transactions,actor.id,minute);
  return [{id:actor.id,place,...(text(appearance,130)?{appearance}:{}),visible:[...new Set(view)].slice(0,4),...(drink?{drink}:{})}];
 });
}
export function validWorldEvidence(rows,known,at){
 return Array.isArray(rows)&&rows.length<=5&&new Set(rows.map(r=>r?.id)).size===rows.length&&rows.every(r=>
  exact(r,['id','place','appearance','visible','drink','recent'])&&known(r.id)&&text(r.place,84)&&
  (r.appearance===undefined||text(r.appearance,130))&&Array.isArray(r.visible)&&r.visible.length<=4&&r.visible.every(v=>text(v,84))&&
  (r.recent===undefined||exact(r.recent,['kind','minute'])&&r.id==='oscar'&&r.recent.kind==='washed_cup'&&
   Number.isInteger(r.recent.minute)&&r.recent.minute>=0&&Number.isInteger(at)&&r.recent.minute<=at&&at-r.recent.minute<=10)&&
  (r.drink===undefined||exact(r.drink,['drink','label','place','minute'])&&Object.hasOwn(beverageNames,r.drink.drink)&&
   r.drink.label===beverageNames[r.drink.drink]&&r.drink.place==='bar'&&Number.isInteger(r.drink.minute)&&
   r.drink.minute>=0&&(!Number.isInteger(at)||r.drink.minute<=at&&at-r.drink.minute<=45)));
}

// Only the resident's own public spoken turns are evidence of what they said.
// A claim made in dialogue never proves that an item exists or changed hands.
const plain=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’'-]/g,' ').replace(/\s+/g,' ');
const objectTopics={
 keyring:/\b(?:porte\s*cles?|(?:(?:des|les|mes|tes|ses|trois|deux|une|la|ma|ta|sa|trousseau de|jeu de)\s+cles?)(?!\s+(?:du mystere|du probleme|de la reussite|de lecture|de voute|api)\b))\b/,
 bag:/\b(?:valise|sac a dos)\b/,
 wallet:/\b(?:portefeuille|porte monnaie)\b/,
 bracelet:/\bbracelet\b/,
 found_object:/\b(?:objet(?:s)? (?:abandonn\w*|perdu\w*|trouv\w*)|objets? trouvailles)\b/
};
const topicOf=line=>Object.entries(objectTopics).find(([,pattern])=>pattern.test(plain(line)))?.[0];
export function publicObjectQuestion(latest,history=[]){
 const q=plain(latest);
 if(!/\b(?:trouv\w*|perdu\w*|ramass\w*|parl\w*|dit|mentionn\w*|vu|recuper\w*|souvi\w*|donne\w*|rendre|rend\w*|depose\w*|jete\w*|lanc\w*|echange\w*|possede\w*)\b/.test(q)&&!/\b(?:tu (?:l|les) as|(?:l|les) as tu|vous les avez)\b/.test(q))return null;
 const topic=topicOf(q)||history.slice(-5).reverse().map(turn=>topicOf(turn?.content)).find(Boolean);
 return topic||null;
}
export function marksPrivateAside(text){
 const q=plain(text);
 return /\b(?:(?:ca|cela) reste entre (?:nous(?: deux)?|toi et moi|vous et moi)|gard(?:e|ons|ez) (?:ca|cela) entre (?:nous(?: deux)?|toi et moi|vous et moi)|garde (?:ca|cela) pour toi|ne (?:le |la )?(?:repete|dis) (?:ca |cela )?a personne|je te le dis en confidence|c est confidentiel)\b/.test(q);
}
export function isPrivateObservation(row){
 return row?.privateAside===true||row?.lines?.some(line=>marksPrivateAside(line?.[1]))===true;
}
export function recentPublicObjectTalk(rows,{resident,topic,minute,publicPlace}={}){
 if(!Object.hasOwn(objectTopics,topic)||!Number.isInteger(minute))return null;
 let general=null;
 for(let j=rows.length-1;j>=0;j--){
  const r=rows[j];
  if(isPrivateObservation(r)||r.outcome==='thought'||r.outcome==='action'||!publicPlace(r.place)||r.minute>minute||minute-r.minute>2880||
   !r.people.includes(resident)||new Set(r.lines.map(l=>l[0])).size<2)continue;
  for(let i=r.lines.length-1;i>=0;i--){
   const [who,line]=r.lines[i],reported=topicOf(line);
   if(who!==resident||!reported||reported!==topic&&reported!=='found_object')continue;
   const other=r.group?.turns?.[i]?.to||r.people.find(id=>id!==resident&&r.lines.some(l=>l[0]===id));
   if(!other||other===resident)continue;
   const heard={topic,match:reported===topic?'exact':'general',partner:other,place:r.place,minute:r.minute};
   if(heard.match==='exact')return heard;
   general??=heard;
  }
 }
 return general;
}
export function validPublicObjectTalk(data,known,publicPlace){
 return exact(data,['topic','match','partner','place','minute'])&&Object.keys(data).length===5&&Object.hasOwn(objectTopics,data.topic)&&
  ['exact','general'].includes(data.match)&&known(data.partner)&&publicPlace(data.place)&&Number.isInteger(data.minute)&&data.minute>=0&&data.minute<=1e8;
}
export function objectTalkConflict(reply,mentioned){
 const line=plain(reply);
 const denies=/\b(?:parl\w*|dit|mentionn\w*) (?:a )?(?:absolument )?personne\b|\b(?:jamais|pas) (?:en )?(?:parl\w*|mentionn\w*|dit)\b|\baucun souvenir\b/.test(line);
 const action=/(?:\bj ai |\bj en ai |\bje (?:(?:l|les|le|la|en) )?ai |\bje (?:te|lui|vous) (?:l |les |le |la )?ai )(?:vu\w*|trouve\w*|ramasse\w*|recupere\w*|pris\w*|garde\w*|rendu\w*|depose\w*|remis\w*|donne\w*|jete\w*|lance\w*)\b/;
 const possession=/\b(?:je (?:l|les|le|la) ai (?:sur moi|avec moi|en main|dans (?:ma poche|mon sac))|(?:elles|ils) sont (?:sur moi|dans (?:ma poche|mon sac)))\b/;
 const promised=/\bje (?:peux |vais )(?:te |lui |vous )?(?:(?:le|la|les|l) )?(?:rendre|remettre|deposer|lancer|jeter)\b/;
 const physical=line.split(/[.!?;,:]+|\b(?:mais|pourtant)\b/).some(sentence=>!/^\s*(?:si |est ce que |peut etre )/.test(sentence)&&
  !/\b(?:pas|jamais|rien|aucun|aucune|ni)\b/.test(sentence)&&(action.test(sentence)||possession.test(sentence)||promised.test(sentence)));
 return physical?'unconfirmed_item':mentioned&&denies?'denied_public_exchange':null;
}
// A literal object claim can originate from the model, not just from a
// player's question. A remembered topic is not a verified object receipt.
export function explicitPublicObjectClaim(line){
 return !!topicOf(line)&&objectTalkConflict(line,false)==='unconfirmed_item';
}
export function ungroundedPublicObjectClaim(lines){
 let nearby=false;
 return lines.findIndex(line=>{
  if(topicOf(line))nearby=true;
  return nearby&&objectTalkConflict(line,false)==='unconfirmed_item';
 });
}

// A reading station is not an event-photo collection. No event photos are
// registered in the Mnémothèque's current public catalogue.
export const LIBRARY_EVENT_PHOTO_REPLY='Je me suis mal exprimé : le Cadre des usages d’Aurora à la Mnémothèque donne accès à des textes, pas à des photos d’événements. Je ne peux pas te les promettre.';
const libraryWords=/\b(?:mediatheque|mnemotheque|bibliotheque)\b/;
const eventImages=/\b(?:photos?|photographies?|cliches?|album(?:s)?(?: photo)?)\b/;
export function libraryPhotoQuestion(line,prior=''){
 const q=plain(line),context=plain(prior);
 return eventImages.test(q)&&libraryWords.test(q)||
  eventImages.test(context)&&libraryWords.test(context)&&/\b(?:photo\w*|album|trouv\w*|voit|vois|voir|cherche\w*)\b/.test(q);
}
export function unsupportedLibraryPhotoReferral(line){
 const q=plain(line);
 return libraryWords.test(q)&&eventImages.test(q)&&
 !/\b(?:pas de|aucun\w*|sans photo|ne (?:sais|peux|pourrai)|ne sont pas|n y (?:a|en a) pas|pas (?:encore )?(?:disponibles?|depose\w*|expose\w*))\b/.test(q)&&
 /\b(?:voir|consulter|trouver|regarder|disponibles?|depose\w*|expose\w*|pourras?|sont|n hesite pas|va |allez|se trouvent)\b/.test(q);
}

// Compare claims against each actor's own current observation, not the union.
export function socialEvidenceStillPresent(before,now){
 return before.length>0&&before.every(row=>{
  const fresh=now.find(r=>r.id===row.id&&r.place===row.place);
  return fresh&&row.visible.every(label=>fresh.visible.includes(label))&&
   (!row.drink||fresh.drink?.drink===row.drink.drink&&fresh.drink?.minute===row.drink.minute)&&
   (!row.recent||fresh.recent?.kind===row.recent.kind&&fresh.recent?.minute===row.recent.minute);
 });
}
