// Le journal ne conserve pas le texte libre. Les causes et preuves viennent des
// fonctions du monde, jamais d'une réponse de personnage ou d'une supposition.
const LIMIT=24, id=/^[a-z0-9:_-]{1,100}$/i;
const diagnostic=['ready','approach','occupied','blocked','unsupported','seated'];
const reasons=[...diagnostic,'verified'];
const worldMinute=m=>Number.isInteger(m)&&m>=0&&m<=1e8;
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[’']/g,' ').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
// Only a direct, current request can open the real chair controls.
export function isChairMoveRequest(txt){
 if(typeof txt!=='string'||/["«»“”]/.test(txt))return false;
 const q=norm(txt);
 return /^(?:(?:peux tu|pourrais tu|tu peux|tu pourrais|je veux|j aimerais|je voudrais|comment (?:je peux|puis je)|s il te plait) )?(?:deplacer|deplace|decaler|decale|tasser|tasse) (?:cette|la) chaise(?: (?:ici|sur le cote|un peu|s il te plait))*$/.test(q);
}
export function isSeatingRequest(txt){
 const q=norm(txt);
 // A request to move furniture or to speak to a seated person is not a request to sit.
 if(/\b(?:deplac(?:er|e)|tass(?:er|e)|vend(?:s|re)|achet(?:er|e)|fabriqu(?:er|e)|repar(?:er|e)|prendre (?:la|une) chaise)\b/.test(q))return false;
 const action=/\b(?:m?as{1,2}e?oi(?:r|re|res)|m?as{1,2}ir[e]?|masure|asseye[rz]?|assieds?|sit down|take a seat)\b/.test(q);
 const seat=/\b(?:chaise|siege|banc|tabouret|fauteuil|assise)\b/.test(q);
 if(action)return /\b(?:je|tu|j|m|moi|me|commen?t|aide|help|can i|i can|ou|sur|place|impossible|pourquoi|peu[xst]?|(?:j)?arriv\w*)\b/.test(q)||/^(?:m?asseoir|m?assoir|m?assir|masure|sit down)$/.test(q);
 return seat&&/\b(?:comment|ne marche pas|j arrive pas|pas capable|peux pas|peu pas|n arrive pas|pas acces|pas de bouton)\b/.test(q);
}
export function isSeatingFollowUp(txt){
 return /^(?:mais )?(?:je |j |ca |toujours |non )?(?:peu[x]? pas|arrive pas|ne peux pas|n arrive pas|pas acces|marche pas|impossible)(?: encore| toujours| ici| la)?$/.test(norm(txt))||
  /^(?:comment (?:je fais|faire)|j ai pas acces|je n ai pas acces)$/.test(norm(txt));
}
export const SEAT_DIAGNOSES=Object.freeze({
 ready:'Il y a une place libre à portée. Tu peux l’essayer.',
 approach:'J’ai trouvé une place libre. Approche-toi du devant du siège, puis utilise F.',
 occupied:'Les places à proximité sont occupées ou réservées. Je ne vais déplacer personne.',
 blocked:'Je n’ai pas trouvé de passage dégagé jusqu’à une place proche. Réessaie quand le passage se libère.',
 unsupported:'Je ne trouve pas de siège utilisable à proximité. Le blocage est noté; aucune réparation n’est annoncée.',
 seated:'Tu es déjà assise. Utilise F pour te relever.',
 verified:'Tu as pris place. Le jeu a vérifié la position assise sur le siège.'
});
function validRow(r){
 return r&&typeof r==='object'&&!Array.isArray(r)&&Object.keys(r).length===7&&Object.keys(r).every(k=>['scene','venue','reportedBy','reason','at','updated','seat'].includes(k))&&typeof r.scene==='string'&&id.test(r.scene)&&
  (r.venue===null||typeof r.venue==='string'&&id.test(r.venue))&&
  (r.reportedBy===null||typeof r.reportedBy==='string'&&id.test(r.reportedBy))&&
  reasons.includes(r.reason)&&worldMinute(r.at)&&worldMinute(r.updated)&&r.updated>=r.at&&
  (r.seat===null||typeof r.seat==='string'&&id.test(r.seat))&&
  (!['ready','approach','verified'].includes(r.reason)||r.seat!==null);
}
export function validateAssistanceCases(v){
 return v?.version===1&&Object.keys(v).length===2&&Array.isArray(v.rows)&&v.rows.length<=LIMIT&&v.rows.every(validRow)&&
  new Set(v.rows.map(r=>r.scene)).size===v.rows.length;
}
const clean=r=>({scene:r.scene,venue:r.venue,reportedBy:r.reportedBy,reason:r.reason,at:r.at,updated:r.updated,seat:r.seat});
export function createAssistanceCases(saved){
 const rows=new Map(validateAssistanceCases(saved)?saved.rows.map(r=>[r.scene,clean(r)]):[]);let revision=0;
 function report({scene,venue=null,reportedBy=null,reason,seat=null,minute}={}){
  if(!diagnostic.includes(reason))return null;
  const previous=rows.get(scene);
  if(previous?.reason===reason&&previous.seat===seat)return {changed:false,row:clean(previous)};
  const row={scene,venue,reportedBy,reason,at:previous?.reason==='verified'?minute:previous?.at??minute,updated:minute,seat};
  if(!validRow(row))return null;
  if(!rows.has(scene)&&rows.size>=LIMIT)rows.delete(rows.keys().next().value);
  rows.delete(scene);rows.set(scene,row);revision++;
  return {changed:true,row:clean(row)};
 }
 function verify({scene,seating,minute}={}){
  const r=rows.get(scene);
  if(!r||r.reason==='verified'||!worldMinute(minute)||minute<r.updated||seating?.scene!==scene||!seating.seat?.id||r.seat!==null&&seating.seat.id!==r.seat)return false;
  const verified={...r,reason:'verified',seat:seating.seat.id,updated:minute};
  if(!validRow(verified))return false;
  rows.set(scene,verified);revision++;return true;
 }
 function sameOffer(expected){
  const row=rows.get(expected?.scene);
  return !!row&&row.reason!=='verified'&&['scene','seat','reason','updated','at'].every(k=>row[k]===expected[k]);
 }
 const list=()=>[...rows.values()].sort((a,b)=>b.updated-a.updated).map(clean);
 return {report,verify,sameOffer,list,snapshot:()=>({version:1,rows:list()}),get revision(){return revision;}};
}
