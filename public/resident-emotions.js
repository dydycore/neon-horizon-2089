// Temporary effects of heard dialogue, separate from skills, relationships and world facts.
export const EMOTIONS=Object.freeze(['joie','tristesse','peur','colère','dégoût']);
const reasons=Object.freeze({
 interest:'Un sujet qui lui tient à cœur',support:'Un geste de soutien ou de reconnaissance',
 relief:'Un apaisement',loss:'Une perte qui le touche',danger:'Une menace qui le concerne',
 boundary:'Une limite ou une valeur heurtée',aversion:'Quelque chose de répugnant ou d’avarié'
});
const topics=[
 /\b(?:logements?|habitations?|architecture|maisons?|plans? des pieces|espaces? habitables?)\b/,
 /\b(?:archives?|memoires?|chronologies?|provenances?|temoignages?|recits?|souvenirs?)\b/,
 /\b(?:jardins?|serres?|plantes?|graines?|recoltes?|botanique|arrosage|filtration|eau)\b/,
 /\b(?:rails?|passerelles?|navettes?|taxis?|trajets?|itineraires?|transports?|balises?|quais?)\b/,
 /\b(?:repas|plats?|cuisin\w*|portions?|cafe|cafes|nourriture|recettes?|saveurs?|ingredients?)\b/,
 /\b(?:musiques?|concerts?|rythmes?|acoustique|sonore|sons?|melodies?)\b/,
 /\b(?:textiles?|vetements?|coutures?|coupe|coiffure|tissus?)\b/,
 /\b(?:repar\w*|mecanismes?|fixations?|moteurs?|outils?|prototypes?|ateliers?)\b/,
 /\b(?:etoiles?|ciel|astronomie|constellations?)\b/,
 /\b(?:fresques?|expositions?|peinture|ombres?|lumieres?|projections?|cinema|films?)\b/,
 /\b(?:jeux?|joueurs?|parties?|regles? du jeu)\b/,
 /\b(?:consentement|confiances?|permission|confidentialite|voix privees?|limites? personnelles?)\b/,
 /\b(?:gaspillage|recyclage|dechets?|reemploi)\b/
];
const fold=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’‘]/g,"'");
const minuteOk=m=>Number.isInteger(m)&&m>=0&&m<=1e8;
const signed=n=>Math.max(-36,Math.min(36,n));
const score=n=>Math.max(0,Math.min(100,Math.round(n)));
const zero=()=>EMOTIONS.map(()=>0);
const RELAX_MINUTES=180;
const own=(r,k)=>Object.hasOwn(r,k);
function keys(o,k){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===k;}
export function validateResidentEmotions(saved,known){
 if(!keys(saved,'rows,version')||saved.version!==1||!Array.isArray(saved.rows)||saved.rows.length>52)return false;
 const ids=new Set();
 for(const row of saved.rows){
  if(!keys(row,'id,minute,offsets,reason')||!known(row.id)||ids.has(row.id)||!minuteOk(row.minute)||!own(reasons,row.reason)||
     !Array.isArray(row.offsets)||row.offsets.length!==5||row.offsets.some(x=>!Number.isInteger(x)||Math.abs(x)>36))return false;
  ids.add(row.id);
 }
 return true;
}
const matches=(t,profile)=>topics.filter(p=>p.test(t)&&p.test(profile)).length;
const fears=(t,profile)=>fold(t).match(/\b[a-z]{6,}\b/g)?.filter(w=>new RegExp('\\b'+w+'\\b').test(profile)).some(w=>!['quelqu','pouvait','ensemble','vraiment','devrait','toujours','personne','pouvoir'].includes(w));
const explicitQuotes=/«[^«»]*»|“[^“”]*”|„[^„“]*“|"[^"]*"/gu;
const lossClaim=/\b(?:on a perdu|j'ai perdu|est detruit|a ete detruit|on a du annuler|le projet est abandonne|a echoue|a disparu)\b/;
const uncertainLoss=/\b(?:peut[- ]etre|je (?:crois|pense|suppose) qu|il (?:parait|se peut|semble) qu|possiblement|si (?:jamais|on|j'|le|la|les)|au cas ou)\b/;
function saysLoss(t){
 return (t.match(/[^.!?;]+[.!?;]?/g)||[]).some(clause=>!clause.endsWith('?')&&!uncertainLoss.test(clause)&&lossClaim.test(clause));
}
function evaluate(t,profile,bond,traits){
 // A quote can be the topic of a sentence without being addressed to
 // the listener. Keep the surrounding words, including genuine support.
 t=t.replace(explicitQuotes,' ').replace(/\s+/g,' ').trim();
 if(!t||/^[«"“„]|\b(?:imaginons|dans (?:ce|le) (?:film|roman)|a dit que|je cite)\b/.test(t))return null;
 const interests=matches(t,profile.interest),values=matches(t,profile.values),stakes=matches(t,profile.concern)||fears(t,profile.concern);
 if(/\b(?:n'\w+|ne \w+) (?:pas|jamais)\b.{0,12}\b(?:dangereux|menace|avarie|immonde|perdu|detruit|gache)\b/.test(t))return null;
 const sensitivity=/empath|sensibl|chaleur|enthousias/.test(traits)?1.15:/placide|calme solide|detache/.test(traits)?.85:1;
 const close=.7+Math.max(0,Math.min(100,bond))/150;
 const result=(why,changes)=>({reason:why,changes:EMOTIONS.map(k=>Math.round((changes[k]||0)*sensitivity))});
 if(/\b(?:aucun danger|en securite maintenant|le risque est ecarte|la menace est ecartee)\b/.test(t)&&stakes)return result('relief',{peur:-8,joie:3});
 if(/\b(?:nourriture avariee|repas avarie|moisissure dans|pourri dans|odeur nauseabonde|repugnant|degueulasse)\b/.test(t))return result('aversion',{dégoût:Math.round(5+3*interests),joie:-2});
 if(/\b(?:t'es (?:inutile|stupide)|tu es (?:inutile|stupide)|je me fous de ton|on s'en fout de ton|tais[- ]toi)\b/.test(t)||
    values&&/\b(?:sans (?:leur |sa |ton )?(?:permission|consentement)|on va imposer|c'est injuste|c'est du gaspillage)\b/.test(t))
  return result('boundary',{colère:Math.round(6+3*close+2*values),joie:-4});
 if((stakes||interests)&&/\b(?:danger immediat|risque de s'effondrer|menace|n'est plus sur|n'est plus sure|pourrait ceder|pourrait s'effondrer)\b/.test(t))
  return result('danger',{peur:stakes?11:6,joie:-3});
 if((interests||stakes||bond>=40)&&saysLoss(t))
  return result('loss',{tristesse:interests||stakes?10:5,joie:-4});
 if(/\b(?:merci pour|je suis fier de toi|je suis fiere de toi|j'admire ton|je peux t'aider|je suis la pour toi|je te crois|ca me fait plaisir de t'aider)\b/.test(t))
  return result('support',{joie:Math.round(4+4*close+interests),tristesse:-3,colère:-2});
 if(interests&&/\b(?:j'aimerais|mon reve|je reve|j'adore|j'aime|j'ai toujours voulu|ca me plait|ca me passionne|j'ai reussi|on a reussi|tu testerais|on pourrait|j'ai envie)\b/.test(t))
  return result('interest',{joie:Math.min(9,3+3*interests),tristesse:-1});
 return null;
}
export function createResidentEmotions({residents=[],saved,profileFor,mindFor,relation}={}){
 const cast=new Map(residents.map(n=>[n.id,n])),profiles=new Map(),rows=new Map(),recent=new Map();
 let revision=0;
 if(validateResidentEmotions(saved,id=>cast.has(id)))for(const r of saved.rows)rows.set(r.id,{...r,offsets:[...r.offsets]});
 const faded=(r,m)=>r&&m>=r.minute?r.offsets.map(v=>Math.round(v*Math.max(0,1-(m-r.minute)/RELAX_MINUTES))):zero();
 function hear({listenerId,speakerId,text,minute}={}){
  const n=cast.get(listenerId);
  minute=Math.floor(minute);
  if(!n||n.sleeping||listenerId===speakerId||!minuteOk(minute)||typeof text!=='string'||text.length>700)return false;
  const t=fold(text).trim().replace(/\s+/g,' '),old=rows.get(listenerId);
  if(old&&minute<old.minute)return false;
  let profile=profiles.get(listenerId);
  if(!profile){
   const p=profileFor?.(listenerId)||{},mind=mindFor?.(listenerId)||{};
   profile={interest:fold([p.passion,p.desire,p.work,mind.competence?.expertise].join(' ')),values:fold(p.values),
    concern:fold([p.fear,p.needs,mind.emotion?.baseline].join(' ')),traits:fold([n.personality,mind.emotion?.baseline].join(' '))};
   profiles.set(listenerId,profile);
  }
  const bond=relation?.(listenerId,speakerId)||{},affinity=Math.max(bond.trust||0,bond.friendship||0);
  const effect=evaluate(t,profile,affinity,profile.traits);
  if(!effect)return false;
  // Guard repetition in the current session; no raw lines or speaker IDs go into the save.
  let token=2166136261;
  for(const c of t.replace(/[^a-z0-9 ]/g,''))token=Math.imul(token^c.charCodeAt(0),16777619);
  const finger=speakerId+':'+token,seen=recent.get(listenerId)||new Map(),when=seen.get(finger);
  if(when!==undefined&&minute-when<25)return false;
  seen.delete(finger);seen.set(finger,minute);
  if(seen.size>24)seen.delete(seen.keys().next().value);
  recent.set(listenerId,seen);
  const offsets=faded(old,minute),next=offsets.map((v,i)=>signed(v+effect.changes[i]));
  if(next.every((v,i)=>v===offsets[i]))return false;
  rows.set(listenerId,{id:listenerId,minute,offsets:next,reason:effect.reason});revision++;
  return true;
 }
 function apply(id,minute,baseline){
  const r=rows.get(id),offsets=faded(r,minute);
  const scores=Object.fromEntries(EMOTIONS.map((k,i)=>[k,score((baseline.scores[k]||0)+offsets[i])]));
  const dominant=EMOTIONS.reduce((best,k)=>scores[k]>scores[best]?k:best,EMOTIONS.includes(baseline.dominant)?baseline.dominant:EMOTIONS[0]);
  const changed=offsets.some(Boolean);
  return {...baseline,scores,dominant,conversationEffect:changed?reasons[r.reason]:null};
 }
 // A strong, recent effect can tip an optional social decision. Fit the
 // reaction to the listener instead of treating it as somebody else's order.
 function wantsQuiet(id,minute,sociability){
  const row=rows.get(id),age=minute-(row?.minute??Infinity);
  if(!row||age<3||age>=25||!['boundary','loss','danger','aversion'].includes(row.reason))return false;
  const [joy,...strain]=faded(row,minute),social=sociability?.();
  if(!Number.isFinite(social))return false;
  return Math.max(...strain)-joy>=6+score(social)*.1;
 }
 return Object.freeze({hear,apply,wantsQuiet,get revision(){return revision;},
  snapshot:()=>({version:1,rows:[...rows.values()].map(r=>({...r,offsets:[...r.offsets]}))})});
}
