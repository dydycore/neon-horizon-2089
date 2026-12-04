// Optional words for the player, never automatic NPC speech or latent biography.
const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
export function getEncounterOptions({npcId, clues=[], flags=[], history=[], friendship={}, life={}, memory={}}={}) {
 const known=new Set(clues), discovered=new Set(flags), said=new Set(history.filter(m=>m?.role==='user').map(m=>normalize(m.content)));
 const candidates=[];
 if(!known.has('place_aurora'))candidates.push('Excuse-moi, où sommes-nous ?');
 else if(!known.has('year_2089'))candidates.push('Quelle année sommes-nous ?');
 if(life.walking||life.kind==='work')candidates.push('Je te dérange ?');
 if(memory.npcId===npcId&&memory.hasHeardPastClaim)candidates.push('Tu me crois quand je parle de mon époque ?');
 if(!discovered.has('work'))candidates.push('Tu fais quoi dans le quartier ?');
 else candidates.push('Qu’est-ce qui te plaît dans ce que tu fais ?');
 if(discovered.has('social'))candidates.push('Avec qui aimes-tu passer du temps ?');
 if(discovered.has('goal'))candidates.push('Comment avance ce qui te tient à cœur ?');
 candidates.push('Comment tu vas aujourd’hui ?','C’est quoi, une bonne journée pour toi ?');
 const suggestions=candidates.filter(q=>!said.has(normalize(q))).slice(0,3);
 const familiar=Number(friendship.interactionCount)>=3;
 return {
  suggestions,
  canSuggestVisit:friendship.apartmentInvited===true||(familiar&&(discovered.has('routine')||discovered.has('social')||Number(friendship.trust)>=40)),
  canSuggestPrivateVenues:familiar&&discovered.has('social'),
  introduction:Number(friendship.interactionCount)>0?'Une conversation à reprendre':'Vous faites connaissance'
 };
}
