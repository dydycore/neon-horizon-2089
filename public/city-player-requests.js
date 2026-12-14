// The game master validates fictional requests against the simulated world.
// Save descriptors only; media is generated on demand and no API is called.
export const PUBLIC_MEETING_VENUES=['cafe','place','jardin','bar','galerie','musique','cinema','marche','cantine','bibliotheque'];
export const MEDIA_TYPES={voice:'Voix',sound:'Son',image:'Image',film:'Vidéo'};
const portfolio={
 elio:{voice:'Voix des quais',sound:'Pulsation du métro'},
 lucas:{voice:'Annonce du tram restaurée',sound:'Bande restaurée du passage'},
 lila:{voice:'Conte de minuit',image:'Scène du conte'},
 yuna:{sound:'Carillon des racines'},aisha:{sound:'Notes de pluie'},tao:{sound:'Cuisine après le service'},
 hugo:{film:'Les fenêtres du dernier tram'},noor:{film:'Ombres au refuge',image:'Ombres et seuils'},
 diego:{film:'Reflets de l’avenue',image:'Reflets sur verre'},romy:{film:'Ballet des drones'},sacha:{film:'Restauration nocturne'},
 sol:{image:'Nuancier des saisons'},zara:{image:'Étude de matière'},cora:{image:'Essai de couture'},emma:{image:'Architecture textile'},
};
const studios={voice:'musique',sound:'musique',image:'galerie',film:'cinema'};
const styles={doux:'Doux',rythme:'Rythmé',sombre:'Sombre',lumineux:'Lumineux'};
export const MEDIA_STYLES=Object.freeze({...styles});
// Public projects use a reserved existing style slot, keeping save layout
// readable by earlier versions. Private portfolios keep their own palette.
export const RESONANCE_LIBRARY_STYLE='rythme';
export const RESONANCE_ART_TITLE='Les membranes du Jardin des résonances';
const libraryPhrase=message=>String(message??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const namedResonance=q=>/\bjardin des resonances\b/.test(q);
export function isResonanceIllustrationRequest(message){
 const q=libraryPhrase(message);
 return namedResonance(q)&&/\b(?:mnemotheque|mediatheque|catalogue)\b/.test(q)&&
  /\b(?:illustration|illustrer|dessin|dessiner|croquis|affiche|planche)\b/.test(q)&&
  /\b(?:peux|pourrais|voudrais|aimerais|veux|creer|dessiner|illustrer|commande|propose)\b/.test(q)&&
  !/\b(?:pas besoin|veux pas|voudrais pas|laisse tomber|annul\w*|expos\w*|accroch\w*)\b/.test(q);
}
export const resonanceLibraryArt=r=>!!r?.library&&r.format==='image'&&r.style===RESONANCE_LIBRARY_STYLE;
export function selectPublicExhibition(rows,question){
 const raw=libraryPhrase(question),q=raw.replace(/[’']/g,' ');
 const works=rows.filter(r=>r.format==='image'&&r.library);
 const published=r=>Number.isInteger(r?.library?.published);
 if(/\b(?:pas besoin|annul\w*|laisse tomber|n expose pas|n accroche pas|ne pas|(?:veux|voudrais|dois|devrais|faut) pas|pas d exposition)\b/.test(q))
  return {named:false,work:null,issue:'declined'};
 const norm=value=>libraryPhrase(value).replace(/[^a-z0-9]+/g,' ').trim();
 const mention=norm(raw),quoted=[...raw.matchAll(/«([^»]+)»|"([^"]+)"/g)].map(m=>norm(m[1]||m[2]));
 const base=r=>norm(r.title?.split(' · ')[0]),full=r=>norm(r.title);
 const includes=token=>token&&(' '+mention+' ').includes(' '+token+' ');
 const matches=quoted.length?works.filter(r=>quoted.some(title=>title===full(r)||title===base(r))):works.filter(r=>includes(base(r)));
 const planted=namedResonance(q);
 const choices=planted&&!quoted.length&&!matches.length?works.filter(resonanceLibraryArt):matches;
 if(choices.length>1||quoted.length>1)return {named:true,work:null,issue:'ambiguous'};
 if(choices.length===1||planted||quoted.length)
  return {named:true,work:published(choices[0])?choices[0]:null,issue:published(choices[0])?null:'unpublished'};
 const available=works.filter(published);
 return {named:false,work:available.length===1?available[0]:null,issue:available.length>1?'ambiguous':null};
}

const lifeMinute=m=>Number.isInteger(m)&&m>=0&&m<=1e8;
const ident=s=>typeof s==='string'&&/^[a-z][a-z0-9_:-]{0,31}$/.test(s);
const keys=(r,s)=>r&&Object.keys(r).sort().join(',')===s;
const libraryCopy=row=>({...row,...(row.library?{library:{...row.library,...(row.library.exhibit?{exhibit:{...row.library.exhibit}}:{})}}:{})});
function validLibrary(r){
 const lib=r.library,ex=lib?.exhibit;
 return r.custom&&r.format==='image'&&(keys(lib,'published')||keys(lib,'exhibit,published'))&&
  (lib.published===null||lifeMinute(lib.published)&&lib.published>=r.created&&r.status!=='pending')&&
  (ex===undefined||lifeMinute(lib.published)&&(keys(ex,'accepted,carried,delivered,placed')||keys(ex,'accepted,carried,courier,delivered,placed')&&r.npc==='noor'&&ex.courier==='cora')&&lifeMinute(ex.accepted)&&ex.accepted>=lib.published&&
   (ex.carried===null||lifeMinute(ex.carried)&&ex.carried>=ex.accepted)&&
   (ex.delivered===null||lifeMinute(ex.carried)&&lifeMinute(ex.delivered)&&ex.delivered>=ex.carried)&&
   (ex.placed===null||lifeMinute(ex.delivered)&&lifeMinute(ex.placed)&&ex.placed>ex.delivered));
}
const free=p=>p&&!p.meetingId&&!p.communityDuty&&['social','leisure','errand','idle'].includes(p.kind);
const notBusy=n=>n&&!n.held&&!n.busy&&!n.walking&&!n.route?.length&&n.energy>=20&&n.hunger<86&&n.toilet<85;
const asMin=m=>Math.floor(m);
export function publicLibraryCatalogue(rows,query='',name=id=>id){
 const normal=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
 const terms=normal(query).split(/\s+/).filter(Boolean);
 return rows.filter(r=>r.format==='image'&&Number.isInteger(r.library?.published))
  .map(r=>({...r,author:name(r.npc),day:Math.floor(r.library.published/1440)+1}))
  .filter(r=>terms.every(term=>normal(r.title+' '+r.author+' Jour '+r.day+' illustration').includes(term)))
  .sort((a,b)=>b.library.published-a.library.published);
}
export function publicLibraryProjectReply(rows,{resident,question}={}){
 const q=String(question||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 if(!/\b(?:illustrations?|dessins?|affiches?|planches?)\b/.test(q)||!/(?:mnemothe|mediathe|bibliothe|catalogue|depot|depose|pret|fini|voir|trouver|ou est)/.test(q))return null;
 if(/\b(?:creer|fabriquer|demarrer|commander|lancer|proposer)\b/.test(q))return null;
 const specific=namedResonance(q);
 const relevant=rows.filter(r=>r.library&&(!specific||resonanceLibraryArt(r))&&(resident==='remy'||r.npc===resident));
 const work=relevant.find(r=>Number.isInteger(r.library.published))||relevant[0];if(!work)return null;
 if(Number.isInteger(work.library.published))return {id:work.id,published:true,text:'Oui. « '+work.title+' » est sur l’ordinateur du catalogue, dans la Mnémothèque. C’est une illustration, pas une photo.'};
 return {id:work.id,published:false,text:resident==='remy'?'Cette illustration n’a pas encore été déposée.':work.status==='pending'?'Je travaille encore sur l’illustration. Elle n’est pas au catalogue.':'L’illustration est prête, mais je ne l’ai pas encore remise à Rémy.'};
}
export const genresFor=id=>Object.keys(portfolio[id]||{});
// Use the game portfolio as the source of truth for offers in dialogue.
const mediaWords={
 image:/\b(?:images?|illustrations?|dessins?|croquis|affiches?|planches?|dessiner|illustrer)\b/,
 voice:/\b(?:voix|narrations?)\b/,
 sound:/\b(?:sons?|audio|musiques?|melodies?|ambiances? sonores?)\b/,
 film:/\b(?:films?|videos?|clips?|courts[ -]metrages?)\b/
};
export const creativePortfolio=id=>genresFor(id).map(format=>({format,label:MEDIA_TYPES[format],title:portfolio[id][format],studio:studios[format]}));
export function creativeBrief(id){
 const media=creativePortfolio(id);
 return 'Créations réellement commandables à cet habitant : '+(media.length?media.map(m=>m.label).join(', '):'aucune commande de création sur mesure')+'. Il peut proposer ses propres formats (« je peux » ou conditionnel). Une offre ne lance rien. Ne prétends pas qu’un nouveau média est terminé ou envoyé sans preuve.';
}
const creativeNegation=/\b(?:pas besoin|ne (?:peux|pourrais|veux|vais) pas|je ne|je n|annul\w*|laisse tomber|juste (?:voir|regarder|ecouter))\b/;
const terms=q=>Object.entries(mediaWords).filter(([,re])=>re.test(q)).map(([id])=>id);
export function creativeQuestion(message){
 const q=libraryPhrase(message).replace(/[’']/g,' ');
 if(creativeNegation.test(q))return null;
 const formats=terms(q);
 const query=/\b(?:tu (?:sais|peux|pourrais|fais|crees)|(?:sais|peux|pourrais)[ -]tu|tes creations|vos creations|ton portfolio)\b/.test(q);
 const creation=/\b(?:creer|cree|dessiner|illustrer|composer|enregistrer|fabriqu\w*|generer|tourner|realiser|commander|produire)\b/.test(q)||
  /\b(?:faire|fais)\b.{0,35}\b(?:un|une|du|des)\b/.test(q);
 if(!creation&&!query)return null;
 if(query&&!formats.length&&/\b(?:creations?|portfolio|formats?|creer)\b/.test(q))return {format:null};
 if(formats.length>1)return query?{format:null}:null;
 if(formats.length&&(creation||query&&!/\b(?:montr\w*|voir|ecouter|jouer|regarder)\b/.test(q)))return {format:formats[0]};
 return null;
}
export function unverifiedCreativeCompletion(line){
 const q=libraryPhrase(line).replace(/[’']/g,' ');
 return q.split(/[.!?;]+/).some(part=>terms(part).length>0&&
  /\b(?:je (?:t )?ai|j ai|je viens de)\b.{0,32}\b(?:envoye|cre[eé]|dessine|termine|compose|enregistre|depose|remis|envoyer|creer|dessiner|terminer|composer|enregistrer|deposer|remettre)\b/.test(part));
}
export function creativeSpokenOffer(id,line){
 const q=libraryPhrase(line).replace(/[’']/g,' ');
 for(const part of q.split(/[.!?;]+/)){
  if(creativeNegation.test(part))continue;
  const offered=terms(part);
  if(offered.length!==1||!/\bje (?:peux|pourrais|te propose de)\b/.test(part)||
    !/\b(?:faire|creer|dessiner|illustrer|composer|enregistrer|fabriquer|tourner|realiser|produire|preparer)\b/.test(part)||
    /\b(?:ecouter|regarder|retrouver|deja fini|deja envoye)\b/.test(part))continue;
  const format=offered[0];return {format,allowed:genresFor(id).includes(format)};
 }
 return null;
}
export function validateCityPlayerRequests(s,known=ident){
 return (keys(s,'media,meetings,version')||keys(s,'media,meetings,version,witnesses'))&&s.version===1&&Array.isArray(s.meetings)&&s.meetings.length<=48&&Array.isArray(s.media)&&s.media.length<=64&&
  s.meetings.every(r=>keys(r,'at,created,npc,status,venue')&&known(r.npc)&&PUBLIC_MEETING_VENUES.includes(r.venue)&&[r.at,r.created].every(lifeMinute)&&r.at>r.created&&['planned','waiting','met','missed','cancelled'].includes(r.status))&&
  s.media.every(r=>(keys(r,'created,custom,format,npc,status,style,worked')||keys(r,'created,custom,format,library,npc,status,style,worked')&&validLibrary(r))&&known(r.npc)&&Object.hasOwn(portfolio[r.npc]||{},r.format)&&Object.hasOwn(styles,r.style)&&lifeMinute(r.created)&&typeof r.custom==='boolean'&&['pending','ready','received'].includes(r.status)&&Number.isInteger(r.worked)&&r.worked>=0&&r.worked<=30&&(!r.custom?r.status==='received':r.status==='pending'?r.worked<30:r.worked===30))&&
  (s.witnesses===undefined||Array.isArray(s.witnesses)&&s.witnesses.length<=50&&s.witnesses.every(v=>keys(v,'minute,npc,venue')&&known(v.npc)&&PUBLIC_MEETING_VENUES.includes(v.venue)&&lifeMinute(v.minute))&&new Set(s.witnesses.map(v=>v.npc)).size===s.witnesses.length)&&
  new Set(s.meetings.map(meetingId)).size===s.meetings.length&&new Set(s.media.map(mediaId)).size===s.media.length&&s.media.filter(r=>r.library?.exhibit).length<=1&&s.media.every(r=>r.library?.exhibit?.courier===undefined||known(r.library.exhibit.courier));
}
const meetingId=r=>'meeting:'+r.npc+':'+r.at;
const mediaId=r=>'media:'+r.npc+':'+r.format+':'+(r.custom?r.style:'portfolio')+(r.library?':public':'');
const view=r=>({...libraryCopy(r),id:'format' in r?mediaId(r):meetingId(r),...('format' in r?{title:resonanceLibraryArt(r)?RESONANCE_ART_TITLE:portfolio[r.npc][r.format]+(r.custom?' · '+styles[r.style].toLowerCase():'')}:null)});
const EXHIBIT_WATCH_MINUTES=15;
// Noor cannot return her own copy to herself at work. Existing dossiers
// keep their original carrier. For new ones these are the only two eligible
// carriers, in order of preference; there is no general task delegation.
const noorExhibitCouriers=['diego','cora'];
const courierFor=r=>r.library?.exhibit?.courier||(r.npc==='noor'?noorExhibitCouriers[0]:r.npc);
const exhibitStage=ex=>ex.placed!==null?'mounted':ex.delivered!==null?'delivered':ex.carried!==null?'carried':'reserved';
export function exhibitReservationLine(result,name){
 if(!result.ok)return result.reason;
 if(result.stage==='mounted')return 'La même copie est déjà accrochée au Virage. L’original reste à la Mnémothèque.';
 if(result.stage==='delivered')return 'La copie est déjà arrivée au Virage, mais elle n’est pas encore accrochée.';
 if(result.stage==='carried')return name+' a déjà récupéré la copie. Elle n’a pas encore été remise au Virage.';
 return (result.existing?'Le cadre est déjà réservé. ':'Oui, je réserve le cadre. ')+name+' pourra récupérer la copie quand son horaire et celui de Rémy le permettront. L’original reste à la Mnémothèque.';
}
const exhibitHandoffTarget=(r,phase)=>courierFor(r)+':'+r.style+':'+r.library.exhibit.accepted+':'+phase;
export function createCityPlayerRequests({residents=[],saved,planAt,isOpen,isOpenNow,relation,canReserveExhibit=()=>true,forecastExhibit=false,onEvent,onNotice,onExhibitCheck}={}){
 const cast=new Map(residents.map(n=>[n.id,n])),known=id=>cast.has(id);
 const valid=validateCityPlayerRequests(saved,known);
 const meetings=valid?saved.meetings.map(r=>({...r})):[],media=valid?saved.media.map(libraryCopy):[];
 const seen=new Map(valid?(saved.witnesses||[]).map(({npc,venue,minute})=>[npc,{venue,minute}]):[]),expressed=new Set();
 let last=null,revision=0,exhibitWatch=null;
 const arrivalNotified=new Set(meetings.filter(r=>r.status==='waiting').map(meetingId));
 const change=(r,status,at,memo,actor=r.npc)=>{if(status)r.status=status;revision++;onEvent?.({row:view(r),minute:at,memo,actor});};
 const doorOpen=(id,m)=>isOpen?.(id,m)!==false;
 const studioNames={musique:'au Studio des échos',galerie:'à la Galerie des reflets',cinema:'au Cinéma des lucarnes'};
 function appointment(npc,venue,at,now){
  now=asMin(now);at=asMin(at);
  if(!known(npc)||!PUBLIC_MEETING_VENUES.includes(venue)||![at,now].every(lifeMinute)||at<now+12||at>now+4320)return {ok:false,reason:'Choisis un lieu public et une heure dans les trois prochains jours, avec au moins 12 minutes de trajet.'};
  if((relation?.(npc)||0)<1)return {ok:false,reason:'On ne se connaît pas encore assez pour prévoir ça.'};
  if(meetings.length>=48)return {ok:false,reason:'Ton agenda est plein.'};
  if(meetings.some(r=>['planned','waiting'].includes(r.status)&&(r.npc===npc||Math.abs(r.at-at)<38)))return {ok:false,reason:'Il y a déjà un rendez-vous qui empiète sur ce créneau.'};
  for(let m=at-10;m<=at+20;m++){if(!doorOpen(venue,m))return {ok:false,reason:'Ce lieu est fermé pendant ce créneau.'};if(!free(planAt?.(npc,m)))return {ok:false,reason:'J’ai déjà quelque chose à ce moment-là. Essaie une autre heure.'};}
  const row={npc,venue,at,created:now,status:'planned'};if(meetings.some(r=>meetingId(r)===meetingId(row)))return {ok:false,reason:'Ce rendez-vous est déjà dans ton agenda.'};
  meetings.push(row);change(row,null,now,'Accepte le rendez-vous et réserve le trajet.');return {ok:true,row:view(row)};
 }
 function mediaRequest(npc,format,style,custom,now,{library=false}={}){
  now=asMin(now);
  if(library&&(!custom||format!=='image'||!known('remy')))return {ok:false,reason:'Cette illustration ne peut pas être remise au catalogue.'};
  if(!lifeMinute(now)||!known(npc)||!Object.hasOwn(MEDIA_TYPES,format)||!Object.hasOwn(styles,style))return {ok:false,reason:'Ce format ou ce style n’est pas possible.'};
  if(!genresFor(npc).includes(format)){
   const other=[...cast.values()].find(n=>genresFor(n.id).includes(format));
   return {ok:false,reason:other?'Je ne travaille pas dans ce format. Essaie '+other.name+'.':'Ce n’est pas un format que je peux fabriquer.'};
  }
  if(custom&&(relation?.(npc)||0)<1)return {ok:false,reason:'Je peux te montrer une création existante. Pour une commande, j’aimerais qu’on se connaisse un peu mieux.'};
  const row={npc,format,style,custom:!!custom,created:now,status:custom?'pending':'received',worked:0,...(library?{library:{published:null}}:{})};
  const existing=media.find(r=>mediaId(r)===mediaId(row));if(existing)return {ok:true,row:view(existing),existing:true};
  if(media.length>=64||custom&&media.some(r=>r.npc===npc&&r.status==='pending'))return {ok:false,reason:'Il y a déjà trop de créations en cours. Attends que je termine la mienne.'};
  media.push(row);change(row,null,now,custom?'Accepte la création et prévoit de travailler '+studioNames[studios[format]]+'.':'Remet une création qui existe dans son portfolio.');
  return {ok:true,row:view(row)};
 }
 function forecastCourier(id,start){
  if(!known(id)||!known('remy'))return false;
  const end=Math.min(1e8,start+3*1440),minimum=9,transfer=12;
  function slot(from,venue,staff){
   let span=0;
   for(let m=from;m<=end;m++){
    const duty=doorOpen(venue,m)?planAt?.(staff,m):null;
    const eligible=duty?.kind==='work'&&duty.place===venue&&free(planAt?.(id,m));
    span=eligible?span+1:0;
    if(span===minimum)return m;
   }
   return null;
  }
  const pickup=slot(start,'bibliotheque','remy');
  return pickup!==null&&slot(pickup+transfer,'bar','noor')!==null;
 }
 function proposeExhibit(id,now,{keeper,present}={}){
  if(!canReserveExhibit())return {ok:false,reason:'Reprends la partie dans l’onglet actif avant de réserver le cadre.'};
  const minute=asMin(now),row=media.find(r=>mediaId(r)===id);
  if(!lifeMinute(minute)||keeper!=='noor'||cast.get(keeper)?.plan?.kind!=='work'||cast.get(keeper)?.plan?.place!=='bar'||present!==true||!doorOpen('bar',minute)||
   !Number.isInteger(row?.library?.published)||row.library.published>minute)return {ok:false,reason:'Il faut une œuvre publiée et l’accord de Noor sur place pendant son service.'};
  if(row.library.exhibit)return {ok:true,row:view(row),existing:true,courier:courierFor(row),stage:exhibitStage(row.library.exhibit)};
  if(media.some(r=>r.library?.exhibit))return {ok:false,reason:'Le Virage a déjà réservé son cadre à une autre illustration.'};
  const courier=forecastExhibit&&row.npc==='noor'?noorExhibitCouriers.find(id=>forecastCourier(id,minute)):courierFor(row);
  if(!courier||!known(courier))return {ok:false,reason:forecastExhibit&&row.npc==='noor'?
   'Je ne trouve pas de créneau compatible pour le retrait et la remise dans les trois prochains jours. Rien n’a été réservé.':
   'Il manque une personne pour transporter cette copie. Rien n’a été réservé.'};
  row.library.exhibit={accepted:minute,carried:null,delivered:null,placed:null,...(courier==='cora'&&row.npc==='noor'?{courier}:{})};
  change(row,null,minute,'Noor accepte une copie d’exposition. L’original reste au catalogue.','noor');
  return {ok:true,row:view(row),courier,stage:'reserved'};
 }
 const displayCopyId=r=>'cadre:'+mediaId(r);
 function libraryDepositStatus(id,raw){
  const row=media.find(r=>mediaId(r)===id),now=asMin(raw),venue='bibliotheque';
  if(!row?.library||!lifeMinute(now))return null;
  if(Number.isInteger(row.library.published))return {state:'published',minute:row.library.published};
  if(row.status==='pending')return {state:'studio'};
  if(!known('remy')||typeof planAt!=='function')return {state:'waiting',minute:null};
  // A forecast is just a public work interval. It cannot record the actual
  // handoff, which still requires the artist and Rémy on site.
  const compatible=minute=>{
   if(!lifeMinute(minute)||!doorOpen(venue,minute))return false;
   const shift=planAt('remy',minute);
   return shift?.kind==='work'&&shift.place===venue&&free(planAt(row.npc,minute));
  };
  // An opening, a shift or a reservation can begin between five-minute
  // marks. Scan each minute once so a short real overlap is not skipped.
  const duration=9, latestStart=now+1440;
  let run=0;
  for(let minute=now;minute<latestStart+duration;minute++){
   run=compatible(minute)?run+1:0;
   if(run===duration)return {state:'waiting',minute:minute-duration+1};
  }
  return {state:'waiting',minute:null};
 }
 function witness(id,venue,minute){
  if(!known(id)||!PUBLIC_MEETING_VENUES.includes(venue)||(relation?.(id)||0)<1||!lifeMinute(asMin(minute)))return;
  seen.set(id,{venue,minute:asMin(minute)});
 }
 const appointmentAt=(id,at)=>meetings.find(r=>r.npc===id&&['planned','waiting','met'].includes(r.status)&&at>=r.at-10&&at<=r.at+20);
 function bookedSlot(id,minute){
  const r=appointmentAt(id,asMin(minute));
  if(!r||!doorOpen(r.venue,minute))return null;
  const key=meetingId(r);return {kind:'social',place:r.venue,key,meetingId:key,appointmentMinute:r.at,label:'Rendez-vous prévu avec Cindy'};
 }
 function plan(n,base,minute){
  const at=asMin(minute);if(!free(base)||!n||n.energy<20||n.toilet>84||n.hunger>86)return null;
  const r=appointmentAt(n.id,at);
  let place,label,key;
  if(r&&doorOpen(r.venue,at)){place=r.venue;label='Va retrouver Cindy à l’heure convenue';key=meetingId(r);}
  else{
   const pending=media.find(r=>r.npc===n.id&&r.status==='pending');
   if(pending&&doorOpen(studios[pending.format],at)){place=studios[pending.format];label='Travaille sur '+portfolio[n.id][pending.format];key=mediaId(pending);}
   else{
    const show=media.find(r=>r.library?.exhibit?.delivered===null&&courierFor(r)===n.id);
    if(show){
     const transit=show.library.exhibit.carried!==null,place=transit?'bar':'bibliotheque',keeper=transit?'noor':'remy',shift=planAt?.(keeper,at);
     if(doorOpen(place,at)&&shift?.kind==='work'&&shift.place===place)
      return {day:base.day,stage:'exhibit-route',kind:'social',place,outdoor:false,serviceInterior:true,key:displayCopyId(show)+':'+place,
       playerRequest:displayCopyId(show)+':'+place,label:transit?'Livre la copie au Virage':'Va chercher la copie à la Mnémothèque',directorTag:'visit'};
    }
    const toPublish=media.find(r=>r.npc===n.id&&r.library?.published===null&&r.status!=='pending');
    const curatorPlan=planAt?.('remy',at);
    if(toPublish&&doorOpen('bibliotheque',at)&&curatorPlan?.kind==='work'&&curatorPlan.place==='bibliotheque')
     return {day:base.day,stage:'public-deposit',kind:'social',place:'bibliotheque',outdoor:false,serviceInterior:true,label:'Apporte son illustration à la Mnémothèque',key:'depot:'+mediaId(toPublish),playerRequest:'depot:'+mediaId(toPublish),directorTag:'visit'};
    const lastSeen=seen.get(n.id),finished=media.find(r=>r.npc===n.id&&!r.library&&r.status==='ready'),canLook=lastSeen&&at-lastSeen.minute>=4&&at-lastSeen.minute<65;
    if(canLook&&(finished||n.profile?.index%4===0)&&!expressed.has(n.id+':'+lastSeen.minute)){
     const alternatives=[lastSeen.venue,'place','cafe'].filter((id,i,a)=>a.indexOf(id)===i);
     place=alternatives[Math.min(alternatives.length-1,Math.floor((at-lastSeen.minute-4)/18))];
     if(!doorOpen(place,at))return null;
     label=finished?'Cherche Cindy pour lui remettre une création':'Passe à un endroit où Cindy vient parfois';key='cherche:'+n.id+':'+lastSeen.minute+':'+place;
    }
   }
  }
  if(!place)return null;
  return {day:base.day,stage:r?'player-appointment':'player-request',kind:'social',place,outdoor:false,serviceInterior:true,label,key,playerRequest:key,directorTag:'visit',...(r?{meetingId:key}:{})};
 }
 function advance({minute,locate,active,withPlayer}={}){
  const at=asMin(minute);if(!active||!lifeMinute(at)){last=null;exhibitWatch=null;return;}
  // Presence can change between two clock ticks. Media work below still
  // advances at most once per consecutive minute.
  for(const r of meetings){
   if(!['planned','waiting'].includes(r.status)||at<r.at)continue;
   const n=cast.get(r.npc),id=meetingId(r);
   const reason=at>r.at+20?'window-ended':!doorOpen(r.venue,at)?'venue-closed':null;
   if(reason){
    change(r,'missed',at,reason==='venue-closed'?'Le rendez-vous ne peut pas avoir lieu : le lieu est fermé.':'Le créneau du rendez-vous est terminé.');
    onNotice?.({type:'missed',row:view(r),reason});continue;
   }
   const here=n?.plan?.playerRequest===id&&locate?.(n)?.venueId===r.venue;
   // A short closure can end before the booked slot does. Revoke live
   // presence (and hold any queued arrival text), not the reservation.
   if((here||r.status==='waiting')&&isOpenNow&&isOpenNow(r.venue,at)!==true){
    if(r.status==='waiting')change(r,'planned',at,'Le lieu est momentanément fermé. Le créneau reste réservé.');
    continue;
   }
   if(here&&notBusy(n)){
    if(withPlayer?.(r.npc,r.venue))change(r,'met',at,'Retrouve Cindy en personne à l’endroit convenu.');
    else if(r.status!=='waiting'){
     change(r,'waiting',at,'Arrive sur place et attend Cindy.');
     if(!arrivalNotified.has(id)){arrivalNotified.add(id);onNotice?.({type:'waiting',row:view(r)});}
    }
   }else if(r.status==='waiting')change(r,'planned',at,here?
    'Est sur place mais momentanément indisponible. Le créneau reste réservé.':
    'Ne confirme plus la présence au lieu du rendez-vous. Le créneau reste réservé.');
  }
  if(last===at)return;
  const delta=last!==null&&at-last===1?1:0;last=at;if(!delta)exhibitWatch=null;
  const curator=cast.get('remy');
  for(const r of media){
   const n=cast.get(r.npc),place=studios[r.format],ex=r.library?.exhibit;
   if(ex&&ex.placed===null&&delta){
    const keeper=cast.get('noor'),onDuty=(staff,id)=>notBusy(staff)&&staff.plan?.kind==='work'&&staff.plan.place===id&&locate(staff)?.venueId===id&&doorOpen(id,at);
    if(ex.delivered!==null&&at>ex.delivered&&onDuty(keeper,'bar')){
     ex.placed=at;change(r,null,at,'Noor installe la copie sur le mur du Virage.','noor');onNotice?.({type:'exhibited',row:view(r)});
    }else if(ex.delivered===null){
     const pickup=ex.carried===null,target=pickup?'bibliotheque':'bar',staff=pickup?curator:keeper,courier=cast.get(courierFor(r));
     const phase=pickup?'retrait':'remise',caseId=exhibitHandoffTarget(r,phase);
     const due=onDuty(staff,target),routeKey=displayCopyId(r)+':'+target;
     if(due&&courier!==staff&&notBusy(courier)&&locate(courier)?.venueId===target&&courier.plan?.playerRequest===routeKey){
      if(pickup)ex.carried=at;else ex.delivered=at;
      exhibitWatch=null;
      onExhibitCheck?.({state:'completed',target:caseId,venue:target,phase,minute:at});
      change(r,null,at,pickup?'Récupère auprès de Rémy la copie pour le Virage.':'Remet la copie à Noor; accrochage encore à faire.',courier.id);
     }else if(due&&courier?.plan?.playerRequest===routeKey){
      const span=exhibitWatch?.target===caseId&&exhibitWatch.minute===at-1?exhibitWatch.span+1:1;
      exhibitWatch={target:caseId,minute:at,span};
      if(span===EXHIBIT_WATCH_MINUTES)onExhibitCheck?.({state:'waiting',target:caseId,venue:target,phase,minute:at,resident:courier.id,author:r.npc,routeKey});
     }else exhibitWatch=null;
    }
   }
   if(r.library?.published===null&&r.status!=='pending'&&delta&&doorOpen('bibliotheque',at)&&
    notBusy(n)&&notBusy(curator)&&locate(n)?.venueId==='bibliotheque'&&locate(curator)?.venueId==='bibliotheque'&&
    curator.plan?.kind==='work'&&curator.plan.place==='bibliotheque'&&n.plan?.playerRequest==='depot:'+mediaId(r)){
    r.library.published=at;change(r,null,at,'Remet l’illustration à Rémy, qui l’ajoute au catalogue public.');onNotice?.({type:'published',row:view(r)});continue;
   }
   if(r.status!=='pending'||!delta||!doorOpen(place,at)||!notBusy(n)||locate(n)?.venueId!==place||n.plan?.playerRequest!==mediaId(r))continue;
   r.worked++;
   if(r.worked===30){change(r,'ready',at,'Création terminée au studio. Peut la remettre à Cindy.');onNotice?.({type:'ready',row:view(r)});}
  }
 }
 function greet(id){
  const r=media.find(r=>r.npc===id&&!r.library&&r.status==='ready');
  const n=cast.get(id),lastSeen=seen.get(id);
  if(r)return 'Cindy, je te cherchais. Ta création est prête, j’ai de quoi te faire voir.';
  if(n?.plan?.playerRequest?.startsWith('cherche:')&&lastSeen)return 'Ah, Cindy! Je repensais à notre dernière conversation. T’as une minute?';
  return null;
 }
 function markGreeted(id){
  if(seen.has(id)){if(expressed.size>=120)expressed.delete(expressed.values().next().value);expressed.add(id+':'+seen.get(id).minute);}
 }
 function pickup(id,npc,minute,near){
  const r=media.find(r=>mediaId(r)===id);
  if(!r||r.library||r.npc!==npc||r.status!=='ready'||!near||!lifeMinute(asMin(minute)))return false;
  change(r,'received',asMin(minute),'Remet la création à Cindy. Elle rejoint son album.');return true;
 }
 function arrivalTextDisposition({key,npcId}={}){
  // Other appointment notices (including housing) do not assert live presence.
  if(typeof key!=='string'||!key.startsWith('meeting:')||!key.endsWith('-arrive'))return 'send';
  const r=meetings.find(candidate=>candidate.npc===npcId&&meetingId(candidate)===key.slice(0,-7));
  return r?.status==='waiting'?'send':r?.status==='planned'?'wait':'discard';
 }
 return {get revision(){return revision;},exhibitCarrier:()=>{const r=media.find(r=>r.library?.exhibit?.carried!=null&&r.library.exhibit.delivered===null);return r?courierFor(r):null;},proposeExhibit,barExhibit:()=>{const r=media.find(r=>Number.isInteger(r.library?.exhibit?.placed));return r?view(r):null;},libraryDepositStatus,publicIllustrations:()=>media.filter(r=>Number.isInteger(r.library?.published)).map(view),appointment,arrivalTextDisposition,mediaRequest,bookedSlot,plan,advance,witness,greet,markGreeted,pickup,
  cancel(id,minute){const r=meetings.find(r=>meetingId(r)===id);if(!r||!['planned','waiting'].includes(r.status)||!lifeMinute(asMin(minute)))return false;change(r,'cancelled',asMin(minute),'Cindy a annulé le rendez-vous. Le créneau est libéré.');return true;},
  meetings:()=>meetings.map(view).reverse(),media:()=>media.map(view).reverse(),snapshot:()=>({version:1,meetings:meetings.map(r=>({...r})),media:media.map(libraryCopy),witnesses:[...seen.entries()].map(([npc,r])=>({npc,...r}))})};
}

const normalizedMove=text=>String(text??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function readResidentMoveRequest(input,{recent=false}={}){
 const q=normalizedMove(input);
 if(/\b(?:pourquoi|comment|quand)\b.{0,35}\b(?:rentres?|retournes?|bouges?|pars)\b/.test(q)&&!/^je te demande/.test(q))return null;
 if(/\b(?:ne (?:bouges?|pars|rentres?) pas|reste ici|veux pas que tu)\b/.test(q))return null;
 if(/\b(?:retournes?|rentres?|reviens|vas?|pars|part)\b.{0,32}\bchez toi\b/.test(q))return 'home';
 if(/\b(?:boug(?:e|es|er)|chang(?:e|es|er)|deplac(?:e|es|er)|all(?:er|e)|va|pars|tass(?:e|er))\b.{0,27}\b(?:ailleurs|autre (?:coin|endroit|place)|d ici|du passage|un peu)\b/.test(q)||
    /\b(?:tu (?:ne )?peu[xst]? pas rester ici|je te demande de bouger|sors du passage|degage le passage|tu dois bouger)\b/.test(q))return 'away';
 if(recent&&/^(?:ok |oui |alors )?(?:va y|vas y|allez|fais le)(?: maintenant| la)?$/.test(q))return 'repeat';
 return null;
}
const moveShape=(r,known)=>keys(r,'arrived,created,epoch,id,kind,point,venue')&&known(r.id)&&
 ['home','away'].includes(r.kind)&&lifeMinute(r.created)&&Number.isSafeInteger(r.epoch)&&r.epoch>=0&&r.epoch<=1e8&&
 (r.arrived===null||lifeMinute(r.arrived)&&r.arrived>=r.created)&&
 (r.kind==='home'?r.venue==='home'&&r.point===null:r.point===null?ident(r.venue)&&r.venue!=='home':r.venue==='street'&&keys(r.point,'x,z')&&
 Number.isFinite(r.point.x)&&Math.abs(r.point.x)<=62&&Number.isFinite(r.point.z)&&r.point.z>=-103&&r.point.z<=30);
export function validateResidentDirections(value,known=ident){
 return keys(value,'rows,version')&&value.version===1&&Array.isArray(value.rows)&&value.rows.length<=50&&
  value.rows.every(r=>moveShape(r,known))&&new Set(value.rows.map(r=>r.id)).size===value.rows.length;
}
const moveLabel=r=>r.kind==='home'?'Rentre chez soi à pied':r.venue==='street'?'Se décale vers un passage dégagé':'Change de lieu à pied';
const movedKey=r=>'move-request:'+r.id+':'+r.created+':'+r.epoch;
export function createResidentDirections({residents=[],saved,isVenueOpen}={}){
 const cast=new Set(residents.map(r=>r.id)),known=id=>cast.has(id),rows=new Map((validateResidentDirections(saved,known)?saved.rows:[]).map(r=>[r.id,structuredClone(r)]));
 const baseProtected=plan=>!plan||['work','meal','rest','hygiene','sleep'].includes(plan.kind)||plan.communityDuty||plan.meetingId||plan.playerRequest;
 const valid=r=>r&&rows.get(r.id)?.epoch===r.epoch;
 const closed=(venue,m)=>venue!=='home'&&venue!=='street'&&isVenueOpen?.(venue,m)===false;
 function ask(actor,kind,{minute,view,near,safePoint,chooseVenue}={}){
  const at=Math.floor(minute),id=actor?.id,current=rows.get(id);
  if(!known(id)||!lifeMinute(at)||!['home','away','repeat'].includes(kind)||near!==true)return {ok:false,reason:'absent'};
  if(current&&at>=current.created&&at-current.created<=20&&(kind==='repeat'||kind===current.kind)&&current.arrived===null)
   return closed(current.venue,at)?{ok:false,reason:'closed'}:{ok:true,replay:true,row:structuredClone(current)};
  if(kind==='repeat'&&current?.arrived!=null&&at>=current.arrived&&at-current.created<=20)return {ok:true,replay:true,row:structuredClone(current)};
  if(kind==='repeat')return {ok:false,reason:'no_request'};
  if(actor.busy||actor.plan?.kind==='rest'||actor.plan?.kind==='hygiene'||actor.plan?.meetingId||
     baseProtected(actor.plan)&&!(kind==='away'&&view?.kind==='street'&&!actor.plan.communityDuty&&actor.plan.kind==='work'))return {ok:false,reason:'duty'};
  if(kind==='home'&&view?.ownHome)return {ok:false,reason:'home'};
  const point=kind==='away'&&view?.kind==='street'?safePoint?.():null;
  const venue=kind==='home'?'home':point?'street':chooseVenue?.();
  const row={id,kind,created:at,epoch:(current?.epoch||0)+1,arrived:null,point:point?{x:point.x,z:point.z}:null,venue};
  if(!moveShape(row,known))return {ok:false,reason:'blocked'};
  if(closed(venue,at))return {ok:false,reason:'closed'};
  rows.set(id,row);return {ok:true,row:structuredClone(row)};
 }
 function plan(actor,base,minute){
  const r=rows.get(actor?.id),at=Math.floor(minute);
  // A new mandatory shift, meal or private break gets the right of way.
  if(!r||!lifeMinute(at)||at<r.created||at-r.created>20||r.arrived!==null&&at-r.arrived>=5||closed(r.venue,at)||
     baseProtected(base)&&!(r.kind==='away'&&r.venue==='street'&&base.kind==='work'&&!base.communityDuty))return null;
  return {kind:'leisure',place:r.venue==='street'?'place':r.venue,label:r.arrived!==null?
   r.kind==='home'?'Prend un moment tranquille chez soi':'Prend un moment à l’écart':moveLabel(r),key:movedKey(r),day:base.day,
   stage:r.venue==='home'?'personal-home':'player-direction',requestedWalk:r.id,exerciseBaseKey:base.key,
   ...(r.point?{outdoor:true,streetPoint:{...r.point},parkPause:true}:{outdoor:false,serviceInterior:r.venue!=='home'})};
 }
 function witness(actor,view,minute){
  const r=rows.get(actor?.id),at=Math.floor(minute);
  if(!r||r.arrived!==null||!lifeMinute(at)||at<r.created||at-r.created>20||closed(r.venue,at)||
     actor.plan?.key!==movedKey(r)||actor.walking||actor.route?.length)return null;
  const reached=r.venue==='home'?view?.ownHome===true||view?.loc?.type==='apartment'&&view.loc.residentId===actor.id:
   r.point?view?.kind==='street'&&!view.walking&&!view.waiting&&view.position&&Math.hypot(view.position.x-r.point.x,view.position.z-r.point.z)<.42:
   view?.kind==='room'&&view.loc?.venueId===r.venue;
  if(!reached)return null;
  r.arrived=at;return structuredClone(r);
 }
 return {ask,plan,witness,forget(row){if(valid(row))rows.delete(row.id);},get:id=>rows.get(id)?structuredClone(rows.get(id)):null,
  snapshot:()=>({version:1,rows:[...rows.values()].map(r=>structuredClone(r))}),pending:()=>[...rows.values()].filter(r=>r.arrived===null),key:movedKey};
}
