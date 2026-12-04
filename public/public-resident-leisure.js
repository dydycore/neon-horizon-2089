const activities=Object.freeze({
 'practice-skate':'Travaille son équilibre sur sa planche','play-ball':'Fait rebondir son ballon','jump-rope':'Saute à la corde','dance':'Danse','stretch':'S’étire',
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function publicResidentLeisure(n,{spots,actors=[],player=null,obstacles=[],reducedMotion=false,ownsSkate}={}){
 const p=n?.plan,q=n?.gardenLeisure,spot=spots?.[p?.leisureSpot];
 if(!spot||!q||q.done||q.key+'|garden-movement'!==p.key||q.spot!==p.leisureSpot||
   q.activity!==p.leisureActivity||!Object.hasOwn(activities,q.activity)||!Number.isFinite(q.seconds)||q.seconds<=0||
   n.interior||n.walking||n.held||n.busy||n.motionQueued||n.route?.length||n.seatId||
   n.conversationGesture||n.streetTransitionPhase!=='street'||!Number.isFinite(n.x)||!Number.isFinite(n.z)||distance(n,spot)>.22)return null;
 const gear=q.activity==='play-ball'?q.spot+':stock:ball':q.activity==='jump-rope'?q.spot+':stock:rope':q.activity==='practice-skate'?n.id+':skate_planche':null;
 if(gear&&(q.gearId!==gear||p.leisureGear!==gear))return null;
 if(q.activity==='practice-skate'&&ownsSkate?.(n.id)!==true)return null;
 if(player&&distance(player,spot)<spot.r||actors.some(a=>a.id!==n.id&&distance(a,spot)<spot.r)||
   obstacles.some(o=>Math.hypot(Math.max(0,Math.abs(o.x-spot.x)-o.w/2),Math.max(0,Math.abs(o.z-spot.z)-o.d/2))<spot.r))return null;
 if(reducedMotion)return {pose:q.activity,label:'Prend une pause dans l’aire d’activité',heading:spot.heading};
 return {pose:q.activity,label:activities[q.activity],heading:spot.heading};
}

const curiousWords={
 'practice-skate':['Tu t’exerces à garder l’équilibre avant d’essayer une figure ?','Oui. Je travaille l’appui du pied, pas la vitesse.'],
 'play-ball':['Tu joues à quoi avec le ballon ?','Je travaille le rebond, une main à la fois.'],
 'jump-rope':['Tu comptes les sauts ou tu suis juste le rythme ?','Je garde un rythme qui me laisse respirer.'],
 'dance':['Tu travailles tes pas ou tu danses juste pour le plaisir ?','Pour le plaisir. Je reprends le passage qui me plaît.'],
 'stretch':['Tu prends une pause pour t’étirer ?','Oui, je me dégourdis un peu avant de repartir.']
};
export function parkInterestScene(a,b,{minute,space,curiosity=()=>0,relation={},projectFor=()=>null,leisureFor=()=>null,recent=[]}={}){
 if(!space||!Number.isFinite(minute)||[a,b].some(n=>!n?.id||n.walking||n.held||n.route?.length||
  n.motionQueued||n.trafficWait>.3||!(n.energy>=32)||n.toilet>72||n.hunger>78)||
  !(distance(a,b)<=2.55)||Math.max(relation.rivalry||0,relation.enmity||0)>=32)return null;
 for(const [ask,other] of [[a,b],[b,a]].sort(([x],[y])=>curiosity(y.id)-curiosity(x.id))){
  const interest=curiosity(ask.id);
  if(interest<49)continue;
  const pose=leisureFor(other)?.pose,activity=Object.hasOwn(curiousWords,pose)?curiousWords[pose]:null;
  const project=projectFor(other.id);
  const goal=project?.goal?.trim().replace(/[.!?]+$/,'');
  const topic=activity?'pratique:'+pose:project?.status&&goal&&goal.length<=98?'projet:'+other.id:null;
  if(!topic||!activity&&interest<59&&(relation.friendship||0)<25)continue;
  const moment='parc:'+ask.id+':'+other.id+':'+topic+':'+Math.floor(minute/1440);
  if(recent.includes(moment))continue;
  const talk=activity||['Sur quoi tu travailles ces jours-ci ?', 'Mon projet : '+goal.charAt(0).toLowerCase()+goal.slice(1)+'.'];
  return {documented:true,delta:1,moment,topic:moment,
   lines:talk.map((text,i)=>({text,speakerId:i?other.id:ask.id,listenerId:i?ask.id:other.id}))};
 }
 return null;
}

export function streetContactTraits(n,{motive,emotion}={}){
 const words=String(n?.personality||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 const seed=[...String(n?.id||'')].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,0);
 const category=motive?.sociability??50,quietType=category<39||/introvert|reserv|discret|solitai/.test(words);
 const openType=category>=59||/extravert|chaleur|enjou|sociabl|enthou/.test(words);
 const temperament=openType&&!quietType?'sociable':quietType?'réservé':'entre les deux';
 const want=Math.min(100,Math.round((typeof n?.social==='number'?(100-n.social)*.56:28)+(openType?43:quietType?18:33)+(n?.plan?.kind==='social'?13:0)));
 const confront=20+((seed>>>4)%38)+(/direct|franc|contes|impuls|combati/.test(words)?25:0)-(/patien|calme|discret|douce/.test(words)?16:0);
 const conflict=confront>=52?'aime débattre':confront<=31?'évite les tensions':'choisit ses batailles';
 const edgy=conflict==='aime débattre'||emotion==='colère';
 const quiet=quietType&&want<64||emotion==='tristesse'&&want<75||n?.plan?.stage==='park-quiet'&&want<72;
 return {temperament,want,conflict,edgy,quiet,emotion};
}
export function streetContactMotive(a,b,{recent=[],minute,projectFor,driveFor,known=false,relation={}}={}){
 if(!Number.isFinite(minute)||[a,b].some(n=>!n?.id||!['leisure','social'].includes(n.plan?.kind)||n.walking||n.route?.length||
  n.held||n.busy||n.motionQueued||n.hunger>76||n.energy<32||n.toilet>72))return null;
 const id=[a.id,b.id].sort().join(':'),tag='rencontre:'+id+':'+Math.floor(minute/1440);
 if(recent.includes(tag))return null;
 const [host,guest]=[a,b].sort((x,y)=>(driveFor?.(y.id)?.want||0)-(driveFor?.(x.id)?.want||0));
 const mine=driveFor?.(host.id),theirs=driveFor?.(guest.id);
 if(!mine||!theirs||mine.want<62||theirs.quiet||mine.quiet||relation.enmity>=30)return null;
 const goal=projectFor?.(host.id)?.trim().replace(/[.!?]+$/,'');
 if(!goal||goal.length>75)return null;
 const contention=known&&relation.rivalry>=28&&(mine.edgy||theirs.edgy);
 const first=known?'Sur mon projet, je veux '+goal.charAt(0).toLowerCase()+goal.slice(1)+'. J’aimerais ton avis.':
  'Salut, moi c’est '+host.name+'. En ce moment, je veux '+goal.charAt(0).toLowerCase()+goal.slice(1)+'.';
 const lines=contention?[first+' Je commencerais par un essai.','Je ne commencerais pas par un essai. Je demanderais d’abord un autre avis.',
  'Là-dessus, on ne se comprend pas. Je préfère qu’on en reparle une autre fois.']:
  [first,known?(theirs.emotion==='joie'?'Ça me fait plaisir que tu m’en parles. Tu veux commencer où ?':
   theirs.emotion==='tristesse'?'Je n’ai pas beaucoup d’énergie aujourd’hui, mais je peux t’écouter un peu.':
   'On peut en parler. Par quoi tu veux commencer ?'):
   'Moi, c’est '+guest.name+(theirs.emotion==='joie'?' ! Content de te rencontrer. Tu veux commencer où ?':'. Qu’est-ce que tu veux essayer en premier ?')];
 return {documented:true,moment:tag,topic:tag,thread:{kind:contention?'friction':'project',actor:host.id,title:goal.charAt(0).toLowerCase()+goal.slice(1)},delta:contention?-1:1,...(contention?{reward:'rivalry'}:{}),
  lines:lines.map((text,i)=>({text,speakerId:i%2?guest.id:host.id,listenerId:i%2?host.id:guest.id}))};
}
