// Voluntary invitations affect only genuinely free time. An agreement is not
// the meeting itself: both residents must independently arrive at the venue.
const venues={bar:'au bar',cafe:'au café',jardin:'au Jardin des racines',marche:'au Marché circulaire',place:'sur la place'};
const shy=new Set(['ada','kael','nils','sora','lucas','noor','lyra','malik','leon','freya','anouk','kian','selene']);
const bold=new Set(['elio','alba','miko','sol','tao','yuna','hugo','romy','zara','diego','theo','ilan','rio','cora']);
const MAX_MINUTE=1e8,MAX_ROWS=80,WINDOW=28,LOOKAHEAD=7*60,COMMUNITY_LOOKAHEAD=10*60,PERSON_COOLDOWN=180,PAIR_COOLDOWN=360;
const types=new Set(['planned','declined','met','missed']);
const integer=(n,a=0,b=MAX_MINUTE)=>Number.isInteger(n)&&n>=a&&n<=b;
const timing=m=>Number.isFinite(m)&&m>=0&&m<=MAX_MINUTE?Math.floor(m):null;
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const idFor=r=>r.from+':'+r.to+':'+r.created;
const hour=m=>{const v=m%1440;return Math.floor(v/60)+' h'+(v%60?' '+String(v%60).padStart(2,'0'):'');};
const free=p=>p&&['social','leisure'].includes(p.kind)&&!p.communityDuty&&!p.serviceInterior&&(!p.directorTag||p.directorTag==='visit')&&!p.expansionSite&&!p.meetingId;
const stop=n=>!n||n.held||n.walking||n.route?.length||n.sleeping||n.busy;
const ready=n=>n.energy>=30&&n.hunger<=78&&n.toilet<=72;
function communityApproach(host,guest,place='street'){
 const p=host?.plan,l=host?.neighbourOutreach?.leg;
 return place==='street'&&host?.id==='ines'&&p?.stage==='neighbour-outreach'&&p.outreachTarget===guest?.id&&
  typeof p.outreachId==='string'&&l?.id===p.outreachId&&l.targetId===guest.id&&Number.isFinite(l.arrived)&&l.ready===true&&!l.finished&&
  !stop(host)&&!stop(guest)&&free(guest.plan)&&![host,guest].some(n=>n.motionQueued||n.trafficWait>.45||n.detourCooldown>0)&&
  Math.hypot(host.x-guest.x,host.z-guest.z)<=2.65;
}
const outside={jardin:[5.8,-17],place:[5.8,-43]};
export function outingMeetingWitness(a,b,place,witness,clear){
 const x=witness(a.id),y=witness(b.id);
 if(!x?.actor||!y?.actor||!x.layout||!y.layout||x.view.loc?.type!=='venue'||y.view.loc?.type!=='venue'||
    x.view.loc.venueId!==place||y.view.loc.venueId!==place||x.view.loc.buildingId!==y.view.loc.buildingId||x.view.floor!==y.view.floor)return false;
 if(![x,y].every(({actor})=>[actor.x,actor.z].every(Number.isFinite)&&
    !actor.held&&!actor.walking&&!actor.motionQueued&&actor.motionPhase==='active'&&!actor.inWashroom&&!actor.toiletTrip))return false;
 if(x.actor.plan?.key!==a.plan?.key||y.actor.plan?.key!==b.plan?.key)return false;
 const gap=Math.hypot(x.actor.x-y.actor.x,x.actor.z-y.actor.z);
 return gap>=.55&&gap<=2.55&&clear(x.actor,y.actor,x.layout.colliders)===true;
}

const gauge=n=>Math.round(Math.max(0,Math.min(100,n)));
export function residentDrives(n,link={}){
 const sociability=bold.has(n?.id)?72:shy.has(n?.id)?32:52;
 const missing=100-(Number.isFinite(n?.social)?n.social:50);
 const affection=Number.isFinite(link.love)?link.love:0,friendship=Number.isFinite(link.friendship)?link.friendship:0;
 const personal=n?.profile?.values||[];
 const purpose=n?.profile?.goal;
 return {sociability,companionship:gauge(.68*missing+.32*sociability),affection:gauge(.6*missing+.25*affection+.15*friendship),
  ambition:gauge((purpose?55:25)+(n?.plan?.kind==='work'?20:0)+(personal.length?5:0)-(n?.energy<30?25:0))};
}
// Calendar forecasts do not advance any characters or write to the save.
export function residentAgenda(id,minute,planAt,limit=8){
 const start=timing(minute);
 if(start===null||typeof planAt!=='function')return [];
 const rows=[];let prior='';
 const end=Math.min(MAX_MINUTE,start+1440);
 for(let m=start;m<=end;m++){
  const p=planAt(id,m);if(!p){prior='';continue;}
  const key=JSON.stringify([p.key,p.kind,p.place,p.meetingId]);
  if(key===prior){rows.at(-1).end=m+1;continue;}
  if(rows.length===limit)break;
  prior=key;rows.push({start:m,end:m+1,kind:p.kind,place:p.place,label:p.label||'',confirmed:!!p.meetingId});
 }
 return rows;
}
export function validateCityOutings(saved,known){
 if(!saved||Object.keys(saved).sort().join(',')!=='rows,version'||saved.version!==1||!Array.isArray(saved.rows)||saved.rows.length>MAX_ROWS||typeof known!=='function')return false;
 const ids=new Set(),reserved=new Set();
 return saved.rows.every(r=>{
  if(!r||Object.keys(r).sort().join(',')!=='created,from,metAt,reason,start,status,to,venue'||
   typeof r.from!=='string'||typeof r.to!=='string'||!known(r.from)||!known(r.to)||r.from===r.to||!integer(r.created)||!types.has(r.status)||
   typeof r.venue!=='string'||!Object.hasOwn(venues,r.venue)||
   typeof r.reason!=='string'||r.reason.length>140||/[\r\n]/.test(r.reason))return false;
  const id=idFor(r);if(ids.has(id))return false;ids.add(id);
  if(r.status==='declined')return r.start===null&&r.metAt===null;
  if(!integer(r.start,r.created+8,Math.min(MAX_MINUTE-WINDOW,r.created+(r.from==='ines'?COMMUNITY_LOOKAHEAD:LOOKAHEAD))))return false;
  if(r.status==='planned'){
   if(reserved.has(r.from)||reserved.has(r.to))return false;
   reserved.add(r.from);reserved.add(r.to);
  }
  return r.status==='met'?integer(r.metAt,r.start,r.start+WINDOW-1):r.metAt===null;
 });
}
export function createCityOutings({residents=[],saved,relation=()=>null,planAt,places=venues,isOpen,isOpenNow,memory,onAction,canMeet,motivated=false,minimumLead=12}={}){
 const cast=new Map(residents.map(n=>[n.id,n]));
 const rows=validateCityOutings(saved,id=>cast.has(id))?saved.rows.map(r=>({...r})):[];
 let revision=0;
 const offered=new WeakSet(),outreachOffers=new WeakMap(),slotMemo=new Map();
 const subject=n=>n?.name||n?.id||'';
 const blocked=(id,min,outreach=false)=>rows.some(r=>(r.from===id||r.to===id)&&(r.status==='planned'||
  (min>=r.created&&min-r.created<PERSON_COOLDOWN&&!(outreach&&r.from===id&&r.status==='declined'))));
 function open(place,at){
  if(!Object.hasOwn(places,place))return false;
  const t=at%1440;
  return (place!=='bar'||t>=16*60&&t<23*60)&&(!isOpen||isOpen(place,at));
 }
 function slot(a,b,pick,min,lookahead=LOOKAHEAD){
  if(typeof planAt!=='function')return null;
  const first=min+Math.max(8,Math.min(180,minimumLead)),last=Math.min(min+lookahead,MAX_MINUTE-WINDOW);
  for(let start=Math.ceil(first/15)*15;start<=last;start+=15){
   const end=start+WINDOW-1;
   const candidates=pick.filter(p=>open(p,start)&&open(p,end));
   if(!candidates.length)continue;
   // Verify the whole slot, even a short service or a closing at midnight.
   let freeAll=true;
   for(let t=start;t<=end;t++){
    if(!free(planAt(a.id,t))||!free(planAt(b.id,t))){freeAll=false;break;}
    for(let i=candidates.length-1;i>=0;i--)if(!open(candidates[i],t))candidates.splice(i,1);
    if(!candidates.length){freeAll=false;break;}
   }
   if(freeAll)return {start,venue:candidates[0]};
  }
  // Prefer quarter-hour starts, but do not report a calendar conflict if
  // a complete shared window fits only between those convenient marks.
  if(first>last)return null;
  const lengths=pick.map(()=>0);
  for(let t=first;t<=last+WINDOW-1;t++){
   const together=free(planAt(a.id,t))&&free(planAt(b.id,t));
   for(let i=0;i<pick.length;i++){
    lengths[i]=together&&open(pick[i],t)?lengths[i]+1:0;
    if(lengths[i]===WINDOW)return {start:t-WINDOW+1,venue:pick[i]};
   }
  }
  return null;
 }
 function scene(a,b,{place,minute}={}){
  const at=timing(minute);
  if(at===null||a?.id===b?.id||cast.get(a?.id)!==a||cast.get(b?.id)!==b||stop(a)||stop(b))return null;
  const community=communityApproach(a,b,place)?a:communityApproach(b,a,place)?b:null;
  if((!community&&(!free(a.plan)||!free(b.plan)))||blocked(a.id,at,community===a)||blocked(b.id,at,community===b))return null;
  const link=relation(a.id,b.id)||{};
  if((link.enmity||0)>=28||(link.rivalry||0)>=40)return null;
  const intimate=(link.love||0)>=42,close=(link.friendship||0)>=55,coworkers=(link.colleague||0)>=28;
  const sharedPause=place!=='street'&&[a,b].every(n=>n.plan.kind==='social'&&n.plan.place===place);
  const growFriendship=motivated&&[(link.familiarity||0)>=12,sharedPause].some(Boolean)&&
   [a,b].some(n=>residentDrives(n,link).companionship>=(sharedPause?69:61));
  if(!community&&!intimate&&!close&&!coworkers&&(link.familiarity||0)<30&&!growFriendship)return null;
  const rank=n=>{
   const d=residentDrives(n,link);
   return motivated?d.companionship+((close||intimate)?12+d.affection*.12:0)-(n.plan.paidSideShift?d.ambition*.25:0):
   (bold.has(n.id)?35:shy.has(n.id)?(intimate||close?13:0):20)+(n.social<55?5:0);
  };
  const scoreA=rank(a),scoreB=rank(b);
  const [host,guest]=community?(community===a?[a,b]:[b,a]):scoreA>scoreB||scoreA===scoreB&&hash(a.id+b.id+Math.floor(at/70))%2?[a,b]:[b,a];
  // A verified outreach leg is already a chosen civic task, not an
  // impulsive social proposal. The personal-drive threshold should not
  // mute Inès mid-task; physical access, needs and mutual choice still apply.
  if((!community&&rank(host)<(motivated?45:12))||!ready(host))return null;
  if(rows.some(r=>((r.from===a.id&&r.to===b.id)||(r.from===b.id&&r.to===a.id))&&at-r.created<PAIR_COOLDOWN))return null;
  const candidate=community?['place','cafe','jardin','marche']:shy.has(guest.id)||shy.has(host.id)?['jardin','cafe','place','marche']:['bar','cafe','jardin','place','marche'];
  if(!(host.age>=18&&guest.age>=18)&&candidate[0]==='bar')candidate.shift();
  const choices=candidate.filter(p=>Object.hasOwn(places,p));if(!choices.length)return null;
  const cacheKey=host.id+':'+guest.id+':'+at+(community?':outreach':'');
  if(slotMemo.size>160)slotMemo.clear();
  if(!slotMemo.has(cacheKey))slotMemo.set(cacheKey,slot(host,guest,choices,at,community?COMMUNITY_LOOKAHEAD:LOOKAHEAD));
  const selected=slotMemo.get(cacheKey),first=selected?.venue||choices[0];
  const wantQuiet=shy.has(guest.id)&&!close&&!intimate&&(!motivated||residentDrives(guest,link).companionship<58);
  const reason=!ready(guest)?'Je suis trop fatigué pour prévoir autre chose aujourd’hui.':
   wantQuiet?'Je préfère garder un moment tranquille. Ce n’est pas contre toi.':!selected?'On n’a pas de moment libre en commun aujourd’hui.':'';
  const subjectMemory=memory?.(host.id,guest.id,at);
  const recent=typeof subjectMemory==='string'?subjectMemory.replace(/[\r\n]/g,' ').trim().slice(0,72):'';
  const asTopic=s=>s.startsWith('le ')?'du '+s.slice(3):s.startsWith('les ')?'des '+s.slice(4):/^(?:un |une )/.test(s)?'d’'+s:'de '+s;
  const about=recent.replace(/ (et|ou) (?=(?:le |les |la |l[’']|un |une ))/g,'\n$1\n').split('\n').map((part,i)=>i%2?part:asTopic(part)).join(' ');
  const setup=community?'Je prépare une rencontre entre voisins. Tu as une minute ?':recent?'On avait parlé '+about+'.':
   intimate?'J’aimerais qu’on se voie sans courir vers le prochain truc.':coworkers?
    'On se parle surtout quand il y a un quart à finir. Ça me ferait du bien de te voir en dehors de ça.':
    shy.has(host.id)?'J’hésitais à te le proposer, mais j’aimerais bien qu’on passe un moment ensemble.':
    'Ça me fait plaisir de te croiser. J’avais envie de sortir un peu et j’ai pensé à toi.';
  const question=community?(selected?'On pourrait parler de l’accueil des nouveaux '+venues[first]+', vers '+hour(selected.start)+'. Ça te dirait ?':'Ça te dirait de parler de l’accueil des nouveaux un de ces jours ?'):
   selected?first==='bar'?'Ça te dit d’aller prendre un verre au bar Le Virage vers '+hour(selected.start)+' ?':'Ça te dirait de me retrouver '+venues[first]+' vers '+hour(selected.start)+'?':'Ça te dirait d’aller '+venues[first]+' quand on aura un moment?';
  const acknowledge=community?'Une minute, oui. Qu’est-ce que tu voudrais aborder ?':intimate?'Oui, je vois. On a rarement le temps de rester ensemble juste pour nous.':
   shy.has(guest.id)?'Je t’écoute. J’apprécie que tu me le demandes directement.':'Ah oui? Je suis curieux de savoir ce que tu avais en tête.';
  const accept=shy.has(guest.id)?'Ça me va, si on peut se prendre un coin tranquille. Je te retrouve là-bas.':
   intimate?'Oui. Je m’arrange pour y être, et on verra sur place si on a envie de rester.':'Bonne idée. Je te retrouve là-bas, ça me laissera le temps de finir ce que je fais.';
  const lines=[setup,acknowledge,question,reason||accept,reason?'Pas de souci. On n’est pas obligés de prévoir quelque chose.':'Parfait. On y va chacun de notre côté et on se rejoint là-bas.'].map((text,i)=>({
   speakerId:i%2?guest.id:host.id,listenerId:i%2?host.id:guest.id,text
  }));
  const row=Object.freeze({created:at,from:host.id,to:guest.id,metAt:null,reason,venue:first,start:reason?null:selected.start,status:reason?'declined':'planned'});
  offered.add(row);
  if(community)outreachOffers.set(row,host.plan.outreachId);
  return {lines,reward:'outing',delta:reason?0:1,outing:row,...(community?{outreach:host.plan.outreachId}:{}),moment:'outing:'+idFor(row)};
 }
 function canComplete(offer,{minute}={}){
  const at=timing(minute);
  const route=offer&&outreachOffers.get(offer),host=cast.get(offer?.from),guest=cast.get(offer?.to);
  if(at===null||!offer||!offered.has(offer)||!validateCityOutings({version:1,rows:[offer]},id=>cast.has(id))||!['declined','planned'].includes(offer.status)||
   at<offer.created||at-offer.created>Math.max(8,minimumLead)||blocked(offer.from,at,!!route)||blocked(offer.to,at)||
   route&&(host?.plan?.outreachId!==route||!communityApproach(host,guest)))return false;
  if(offer.status==='planned'){
   if(stop(host)||stop(guest)||!ready(host)||!ready(guest)||!route&&!free(host.plan)||!free(guest.plan)||at>=offer.start)return false;
   // A player appointment or shift change may have landed during the exchange.
   for(let m=offer.start;m<offer.start+WINDOW;m++)if(!open(offer.venue,m)||!free(planAt?.(host.id,m))||!free(planAt?.(guest.id,m))){
    slotMemo.clear();return false;
   }
  }
  return rows.length<MAX_ROWS||rows.some(r=>r.status!=='planned');
 }
 function complete(offer,clock){
  if(!canComplete(offer,clock))return false;
  if(rows.length>=MAX_ROWS){
   const drop=rows.findIndex(r=>r.status!=='planned');if(drop<0)return false;
   rows.splice(drop,1);
  }
  offered.delete(offer);rows.push({...offer});revision++;onAction?.(view(offer));return true;
 }
 const outingAt=(id,minute)=>rows.find(o=>['planned','met'].includes(o.status)&&minute>=o.start&&minute<o.start+WINDOW&&(o.from===id||o.to===id));
 function bookedSlot(id,minute){
  const r=outingAt(id,minute);
  if(!r||!open(r.venue,minute))return null;
  const other=r.from===id?r.to:r.from,key='sortie:'+idFor(r);
  return {kind:'social',place:r.venue,key,meetingId:key,label:'Sortie prévue avec '+subject(cast.get(other))};
 }
 function plan(n,base,minute){
  const r=outingAt(n.id,minute);
  if(!r||!free(base)||!open(r.venue,minute)||n.energy<20||n.toilet>84||n.hunger>86)return null;
  const other=r.from===n.id?r.to:r.from;
  return {day:base.day,place:r.venue,kind:'social',stage:'outing',outdoor:false,serviceInterior:true,
   label:'Retrouve '+subject(cast.get(other))+' '+venues[r.venue],key:'sortie:'+idFor(r),companionId:other,meetingId:'sortie:'+idFor(r), outingId:idFor(r)};
 }
 function arrived(n,r,locate){
  if(stop(n)||!n.plan||n.plan.outingId!==idFor(r)||n.plan.place!==r.venue||typeof locate!=='function')return false;
  const position=locate(n);
  if(n.plan.serviceInterior===true)return position?.type==='venue'&&position.venueId===r.venue;
  if(position)return ['venue','outdoor'].includes(position.type)&&position.venueId===r.venue;
  const point=outside[r.venue];return !!point&&Math.hypot(n.x-point[0],n.z-point[1])<=5.5;
 }
 function advance({minute,locate,paused=false}={}){
  const at=timing(minute);if(paused||at===null)return;
  for(const r of rows){
   if(r.status!=='planned'||at<r.start)continue;
   if(at>=r.start+WINDOW){r.status='missed';r.reason='Les deux personnes ne se sont pas retrouvées sur place pendant le créneau.';}
   else if(!open(r.venue,at)||!arrived(cast.get(r.from),r,locate)||!arrived(cast.get(r.to),r,locate)||
    canMeet&&canMeet(cast.get(r.from),cast.get(r.to),r.venue)!==true||
    // Forecasts use the roster; attendance also needs a presently open venue.
    isOpenNow&&isOpenNow(r.venue,at)!==true)continue;
   else{r.status='met';r.metAt=at;}
   revision++;onAction?.(view(r));
  }
 }
 function view(r){
  return {...r,id:idFor(r),fromName:subject(cast.get(r.from)),toName:subject(cast.get(r.to)),where:venues[r.venue],
   label:r.status==='planned'?'Ont prévu de se retrouver':r.status==='declined'?'Invitation déclinée':r.status==='met'?'Se sont effectivement retrouvés':'Sortie manquée'};
 }
 return Object.freeze({scene,complete,canComplete,bookedSlot,plan,advance,get revision(){return revision;},
  report:id=>rows.filter(r=>r.from===id||r.to===id).slice().reverse().map(view),
  snapshot:()=>({version:1,rows:rows.map(r=>({...r}))})});
}
