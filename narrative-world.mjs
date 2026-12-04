/** Private, optional notebook. Pure bounded state, no imports, broadcasts or campaign writes.
 * Host supplies context.campaign (validated campaign state) for actual inspected evidence.
 * Events: inspect/pointId, compare/hypothesisIds:[a,b], corroborate/hypothesisId,
 * choose/choiceId. All are also exposed as explicit view.actions (choose).
 */
export const NARRATIVE_VERSION = 1;
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
const venues={cafe:{x:6.3,z:21},jardin:{x:6.3,z:-17},atelier:{x:-6.3,z:11},marche:{x:-6.3,z:-15},archives:{x:-6.3,z:-50},observatoire:{x:6.3,z:-97},place:{x:6.3,z:-43},seuil:{x:0,z:-103}};
const rows=[
 ['nw_chime','cafe','Trois notes sans moteur','observation',[],"Trois notes graves passent au-dessus du toit, puis un souffle. Aucun moteur familier ne suit. Sous la fenêtre, une flèche lumineuse se replie quand le passage se vide."],
 ['nw_sign','marche','Une enseigne qui attend','observation',[],"L’enseigne affiche : « Besoin de moins ? Demandez une demi-part. » Ses lettres deviennent mates quand vous approchez. Le prix, lui, ne change pas."],
 ['nw_shade','jardin','Prends de l’ombre','observation',[],"Une pancarte dit « Prends de l’ombre ». Ici ce n’est pas un avertissement : le banc reste libre, l’eau est accessible et personne ne demande votre nom."],
 ['nw_parts','atelier','Une couture lumineuse','observation',[],"Une lampe démontée éclaire encore la table. Chaque pièce porte une languette de retrait. « Laisse du jeu », lit-on sur la boîte des vis : assez de marge pour réparer."],
 ['nw_pause','cafe','Le voyant barré','observation',[],"Sur une petite scène, un voyant d’enregistrement est barré. La musique continue. Une note précise : « Cette chanson reste entre les personnes présentes. »"],
 ['nw_facade','place','Une façade hésitante','observation',[],"Des lamelles d’ombre pivotent, s’arrêtent, puis reviennent. Un écriteau manuscrit corrige l’écran : le capteur confond encore le reflet de la verrière avec du soleil direct."],
 ['nw_date','archives','Lecture : le calendrier décoratif','hypothesis',['arrival_map'],"Une annotation non signée suppose que le calendrier civil serait une ancienne convention décorative. Elle ne cite aucun relevé indépendant."],
 ['nw_route','observatoire','Témoignage : le trajet oublié','hypothesis',['arrival_map'],"Dans une note publique autorisée, Orion se souvient d’un trait lumineux près du pavillon. Il suppose qu’une ancienne navette y passait ; il n’a vu ni véhicule ni passager."],
 ['nw_invitation','place','Lecture : quelqu’un devait venir','hypothesis',['arrival_map'],"Une ancienne affiche d’accueil dit « Une place vous attend ». Une annotation de lecteur y voit une invitation personnelle. L’affiche ne nomme personne et ne donne aucun rendez-vous."],
 ['nw_water','jardin','Le trop-plein des corolles','observation',[],"Au Jardin des pluies lentes, le pupitre montre où va l’eau quand la réserve est pleine : aux racines, par capillarité. Ce n’est pas de l’eau potable. Ce repère aide à comprendre ce que le quartier protège quand il parle de réserves."],
 ['nw_gap','archives','Lecture : le blanc du dossier','hypothesis',['arrival_map'],"Une fiche de méthode expose une erreur fréquente : interpréter un champ vide comme un souvenir effacé. C’est une hypothèse de lecteur, pas le contenu du dossier ni un souvenir de Cindy."]
];
export const NARRATIVE_POINTS=freeze(rows.map(([id,venueId,label,kind,requires,text],i)=>({id,pointId:id,venueId,venue:venueId,label,kind,requires,text,position:{...venues[venueId]},interiorAnchor:{x:rows.slice(0,i).filter(row=>row[1]===venueId).length%2?-2.1:2.1,y:1.4,z:4.3},interaction:'inspect',...(id==='nw_water'?{streetHotspotId:'mist-regulator'}:{})})));
const points=new Map(NARRATIVE_POINTS.map(p=>[p.id,p]));
const hypotheses=freeze({
 nw_date:{source:'Annotation anonyme du calendrier, non vérifiée',requires:['civic_clock','sky_register'],conclusion:'Le registre civil et le relevé indépendant concordent : Aurora est en 2089 dans cette fiction. L’hypothèse du calendrier purement décoratif est contredite. Cela n’explique pas votre arrivée.',status:'contredite'},
 nw_route:{source:'Note publique autorisée d’Orion, observation indirecte',requires:['threshold_plate','maintenance_scan'],conclusion:'Le registre ne comporte aucun trajet public ; une perturbation locale est documentée. Le trait lumineux ne suffit pas à identifier une navette. La cause du passage reste à établir.',status:'non étayée'},
 nw_invitation:{source:'Affiche publique et annotation de lecteur, distinctes',requires:['welcome_record','boot_log','split_record','case_review'],conclusion:'Les traces recoupées établissent dans la fiction une réactivation accidentelle pendant une maintenance. L’affiche était un accueil général, pas une convocation : personne ne vous avait choisie.',status:'contredite'},
 nw_gap:{source:'Fiche publique de méthode, exemple d’interprétation',requires:['trace_ledger','withdrawn_voice'],conclusion:'Le dossier ne renseigne pas la provenance ; le droit de retrait explique pourquoi certaines archives sont absentes. Aucun de ces faits ne prouve qu’un souvenir de Cindy a été effacé. Ce blanc ne décrit pas sa biographie.',status:'non étayée'}
});
const has=(a,id)=>a.includes(id);
const unique=(value,valid,max)=>Array.isArray(value)?[...new Set(value.filter(x=>typeof x==='string'&&valid(x)))].slice(0,max):[];
const pairKey=ids=>ids.slice().sort().join(':');
const validPair=s=>{const ids=s.split(':');return ids.length===2&&ids[0]!==ids[1]&&ids.every(id=>hypotheses[id])&&pairKey(ids)===s;};
export function createNarrativeState(saved){
 const source=saved&&typeof saved==='object'?saved:{};
 const inspected=unique(source.inspected,id=>points.has(id),NARRATIVE_POINTS.length);
 const comparisons=unique(source.comparisons,id=>validPair(id)&&id.split(':').every(x=>has(inspected,x)),6);
 const corroborated=unique(source.corroborated,id=>!!hypotheses[id]&&comparisons.some(p=>p.split(':').includes(id)),4);
 const choices={recording:['local','none'].includes(source.choices?.recording)?source.choices.recording:null,guide:['iris','orion','private'].includes(source.choices?.guide)?source.choices.guide:null};
 if(!has(inspected,'nw_pause'))choices.recording=null;
 if(!has(inspected,'nw_shade')||!choices.recording)choices.guide=null;
 return {version:NARRATIVE_VERSION,inspected,comparisons,corroborated,choices,lastEvent:{accepted:false,changed:false,notice:''}};
}
const evidence=context=>unique(context?.campaign?.inspected,id=>typeof id==='string',100);
const available=(p,context)=>p.requires.every(id=>has(evidence(context),id));
const checked=(state,id,context)=>has(state.corroborated,id)&&hypotheses[id].requires.every(p=>has(evidence(context),p));
function actions(state,context){
 const out=[];const found=Object.keys(hypotheses).filter(id=>has(state.inspected,id));
 for(let i=0;i<found.length;i++)for(let j=i+1;j<found.length;j++){const ids=[found[i],found[j]],key=pairKey(ids);if(!has(state.comparisons,key))out.push({id:'compare:'+key,label:`Comparer : ${points.get(ids[0]).label} / ${points.get(ids[1]).label}`});}
 for(const id of found)if(!checked(state,id,context)&&state.comparisons.some(p=>p.split(':').includes(id))&&hypotheses[id].requires.every(p=>has(evidence(context),p)))out.push({id:'corroborate:'+id,label:'Recouper : '+points.get(id).label});
 if(has(state.inspected,'nw_pause'))out.push({id:'record:none',label:'Préférer parler sans enregistrement des voix'},{id:'record:local',label:'Garder mes propres notes privées, sans enregistrer les voix'});
 if(has(state.inspected,'nw_shade')&&state.choices.recording)out.push({id:'guide:private',label:'Garder ma demande pour moi'},{id:'guide:iris',label:'Préparer pour Iris seule une demande de chemin ombragé'},{id:'guide:orion',label:'Préparer pour Orion seul une demande de chemin facile à repérer'});
 return out.map(a=>({...a,choiceId:a.id,type:'choose',private:true}));
}
export function advanceNarrative(current,event={},context={}){
 const state=createNarrativeState(current);let id=event?.choiceId;
 if(event?.type==='compare'&&Array.isArray(event.hypothesisIds)&&event.hypothesisIds.length===2&&event.hypothesisIds.every(x=>typeof x==='string'))id='compare:'+pairKey(event.hypothesisIds);
 if(event?.type==='corroborate')id='corroborate:'+event.hypothesisId;
 const before=JSON.stringify(state);
 if(event?.type==='inspect'){
  const p=points.get(event.pointId);if(!p||!available(p,context))return {...state,lastEvent:{accepted:false,changed:false,notice:'Ce repère n’est pas encore accessible.'}};
  if(!has(state.inspected,p.id))state.inspected.push(p.id);
 }else if(['choose','compare','corroborate'].includes(event?.type)){
  if(!actions(state,context).some(a=>a.id===id))return {...state,lastEvent:{accepted:false,changed:false,notice:'Il manque une observation, une comparaison ou une source déjà consultée.'}};
  if(id.startsWith('compare:'))state.comparisons.push(id.slice(8));
  else if(id.startsWith('corroborate:')){if(!has(state.corroborated,id.slice(12)))state.corroborated.push(id.slice(12));}
  else if(id.startsWith('record:'))state.choices.recording=id.slice(7);
  else if(id.startsWith('guide:'))state.choices.guide=id.slice(6);
 }else return state;
 state.lastEvent={accepted:true,changed:before!==JSON.stringify(state),notice:'Carnet privé mis à jour.'};return state;
}
export function getNarrativeView(input,context={}){
 const state=createNarrativeState(input);
 const journal=state.inspected.filter(id=>available(points.get(id),context)).map(id=>{
  const p=points.get(id),h=hypotheses[id],resolved=h&&checked(state,id,context);
  return {id,label:p.label,kind:p.kind,certainty:h?(resolved?h.status:'hypothèse'):'observé',text:p.text,source:h?.source||'Observation directe du quartier',comparison:state.comparisons.filter(pair=>pair.split(':').includes(id)),conclusion:resolved?h.conclusion:null,missingEvidence:h?h.requires.filter(p=>!has(evidence(context),p)):[],private:true};
 });
 const guide=state.choices.guide;
 const route=guide==='iris'?{npcId:'iris',venueId:'jardin',text:'Vous choisissez les repères du jardin pour chercher de l’ombre. Votre demande sera transmise à Iris uniquement si vous lui parlez ; elle n’a pas encore répondu.'}:guide==='orion'?{npcId:'orion',venueId:'observatoire',text:'Vous choisissez les repères fixes de l’avenue vers l’observatoire. Votre demande sera transmise à Orion uniquement si vous lui parlez ; il n’a pas encore répondu.'}:null;
 const choices=actions(state,context);
 return {title:'Un monde à apprivoiser',route:route?{...route,label:route.venueId==='jardin'?'Rejoindre le jardin · trajet rapide':'Rejoindre l’observatoire · trajet rapide'}:null,choices, journal,inspectables:NARRATIVE_POINTS.filter(p=>available(p,context)).map(p=>({id:p.id,pointId:p.id,label:p.label,kind:p.kind,venueId:p.venueId,venue:p.venueId,position:{...p.position},interiorAnchor:{...p.interiorAnchor},inspected:has(state.inspected,p.id),...(p.streetHotspotId?{streetHotspotId:p.streetHotspotId}:{})})),actions:choices,availableActions:choices,consequences:{route,recording:state.choices.recording,dialogueOption:state.choices.recording==='none'?'Je préfère parler sans enregistrement.':state.choices.recording==='local'?'Je garde seulement mes propres notes, pour moi.':null,disclosedTo:['iris','orion'].includes(guide)?[guide]:[],campaignBlocking:false},notice:input?.lastEvent?.notice||'',private:true};
}
/** Only explicitly named recipient sees a narrow route request; no notebook/dialogue sharing. */
export function getNarrativeContext(input,npcId){
 const state=createNarrativeState(input);if(!['iris','orion'].includes(npcId)||state.choices.guide!==npcId)return '';
 return npcId==='iris'?'La joueuse a préparé pour cet échange avec vous uniquement une demande au sujet de son besoin d’un chemin ombragé. Indiquez les bancs vers le jardin. Ne prétendez connaître ni son passé, ni son carnet, ni ses conversations.':'La joueuse a préparé pour cet échange avec vous uniquement une demande au sujet de son besoin d’un chemin facile à repérer. Indiquez les repères fixes vers l’observatoire. Ne prétendez connaître ni son passé, ni son carnet, ni ses conversations.';
}

/** Strict save-validator. Unknown fields/prose never enter the stored notebook. */
export function validateNarrativeState(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const keys=['version','inspected','comparisons','corroborated','choices','lastEvent'];
 if(Object.keys(value).some(k=>!keys.includes(k))||value.version!==NARRATIVE_VERSION)return false;
 if(!value.choices||Object.keys(value.choices).sort().join(',')!=='guide,recording')return false;
 const clean=createNarrativeState(value);
 for(const key of ['inspected','comparisons','corroborated','choices'])if(JSON.stringify(value[key])!==JSON.stringify(clean[key]))return false;
 const e=value.lastEvent;
 return !!e&&Object.keys(e).sort().join(',')==='accepted,changed,notice'&&typeof e.accepted==='boolean'&&typeof e.changed==='boolean'&&typeof e.notice==='string'&&e.notice.length<=200;
}
