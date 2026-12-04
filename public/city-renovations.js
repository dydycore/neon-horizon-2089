// Resident-led renovations persist separately from conversation prose. Only
// bounded changes to real rooms can be approved, funded and built.
export const PAINTS=Object.freeze({
 cuivre:Object.freeze({label:'Cuivre rosé',wall:[.58,.30,.24],fascia:[.46,.20,.13],trim:[.94,.63,.43]}),
 jade:Object.freeze({label:'Jade fumé',wall:[.21,.43,.37],fascia:[.11,.33,.27],trim:[.63,.88,.67]}),
 prune:Object.freeze({label:'Prune électrique',wall:[.43,.24,.48],fascia:[.32,.13,.38],trim:[.88,.62,.98]})
});
const paintKey='vestiaire_paint',paintSpec=k=>Object.hasOwn(PAINTS,k??'')?PAINTS[k]:null;
export const RENOVATIONS=Object.freeze({
 cafe_table:Object.freeze({venue:'cafe',actor:'tao',title:'Coin de service du café',cost:4,material:1,work:4,need:2,
  thought:'À force de servir ici, je vois que la table d’appoint tombe mal. Je veux la rapprocher du côté service et fixer ses patins.',
  benefit:'La table d’appoint est rapprochée du comptoir et fixée. Le passage principal reste dégagé.'}),
 fabrique_window:Object.freeze({venue:'fabrique',actor:'kael',title:'Fenêtre de la Fabrique',cost:12,material:2,work:9,need:3,
  thought:'Je reprends les mêmes soudures dans l’ombre. Avec une fenêtre près du banc, je verrais mieux les petits défauts.',
  benefit:'Une fenêtre fermée laisse entrer la lumière près de l’établi.'}),
 [paintKey]:Object.freeze({venue:'vetements',actor:'zara',title:'Nouvelle peinture du Vestiaire',cost:16,material:2,work:12,need:2,
  thought:'Le mur du fond avale la lumière, et ma devanture se perd dans la rue. Je vais les repeindre sans boucher les vitrines.',
  benefit:'Le mur du fond et la devanture ont été repeints sans changer les accès ni la propriété.'})
});
const ids=Object.keys(RENOVATIONS),max=1e8,themes=new Set(['thought','later','yes','built','refused','choice']),reasons=new Set(['layout','money','stock','busy','owner']);
const keys=(x,k)=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join(',')===k;
const integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const spec=id=>typeof id==='string'&&Object.hasOwn(RENOVATIONS,id)?RENOVATIONS[id]:null;
export function validateRenovations(s,known){
 if(!keys(s,'events,projects,version')||s.version!==1||!Array.isArray(s.projects)||s.projects.length>ids.length||
  new Set(s.projects.map(p=>p?.id)).size!==s.projects.length||!Array.isArray(s.events)||s.events.length>44)return false;
 return s.projects.every(p=>{
  const r=spec(p?.id);
  return r&&known(r.actor)&&(p.id===paintKey?keys(p,'done,effort,id,noticed,phase,thought,tone')&&!!paintSpec(p.tone):keys(p,'done,effort,id,noticed,phase,thought'))&&integer(p.noticed,0,r.need)&&
   (p.phase==='observe'?p.noticed<r.need&&p.thought===null:p.noticed===r.need&&integer(p.thought,0,max))&&
   (p.phase==='observe'||p.phase==='proposed'?p.effort===0&&p.done===null:p.phase==='build'?integer(p.effort,0,r.work-1)&&p.done===null:
    p.phase==='finished'&&p.effort===r.work&&integer(p.done,p.thought,max));
 })&&s.events.every(e=>spec(e?.id)&&known(spec(e.id).actor)&&themes.has(e.kind)&&integer(e.minute,0,max)&&(
  e.kind==='refused'||e.kind==='choice'?
   e.id===paintKey&&keys(e,'id,kind,minute,reason,requester,tone')&&!!paintSpec(e.tone)&&(e.requester==='player'||known(e.requester))&&
   (e.kind==='refused'?e.reason==='owner'||e.reason==='busy':e.reason===null&&s.projects.some(p=>p.id===paintKey))
   :keys(e,'id,kind,minute,reason')&&(e.kind==='later'?reasons.has(e.reason):e.reason===null)&&s.projects.some(p=>p.id===e.id)));
}
export function createCityRenovations({residents=[],saved,stock,prepare,invest,owns,onEvent}={}){
 const people=new Map(residents.map(a=>[a.id,a])),known=id=>people.has(id);
 const restore=validateRenovations(saved,known)?saved:null;
 const data=new Map((restore?.projects||[]).map(p=>[p.id,{...p}]));
 const log=(restore?.events||[]).map(e=>({...e}));
 const idle=new Map();let last=null,carry=0,revision=0;
 const explain={layout:'La pièce ne permet pas cet aménagement sans gêner le passage ou toucher une autre installation.',money:'Le budget ne suffit pas sans entamer sa réserve pour vivre.',stock:'Les matériaux nécessaires ne sont pas encore disponibles.',busy:'La zone de travaux est occupée ou le projet est déjà engagé.',owner:'La personne n’a pas le droit de modifier cette boutique.'};
 function paintProject(){let p=data.get(paintKey);if(!p){p={id:paintKey,done:null,effort:0,noticed:0,phase:'observe',thought:null,tone:'jade'};data.set(paintKey,p);}return p;}
 function event(e){
  const s=spec(e.id);
  const color=paintSpec(e.tone??data.get(e.id)?.tone)?.label;
  const note=e.kind==='refused'?explain[e.reason]+(color?' Proposition écartée : '+color+'.':''):
   e.kind==='choice'?'Zara retient la teinte '+color+' pour son commerce.':
   e.kind==='thought'?s.thought:e.kind==='later'?explain[e.reason]:e.kind==='yes'?
   'Vérifie le lieu et autorise les travaux. Le paiement se fera à la pose.'+(color?' Teinte retenue : '+color+'.':''):s.benefit+(color?' Nouvel aspect : '+color+'.':'');
  return {...e,npc:s.actor,actor:s.actor,place:s.venue,title:s.title,note,
   cost:e.kind==='built'?s.cost:0,material:e.kind==='built'?s.material:0,thought:s.thought};
 }
 function record(id,kind,minute,reason=null,extra={}){
  if(kind==='later'){
   const prev=log.findLast(e=>e.id===id);
   if(prev?.kind==='later'&&prev.reason===reason&&minute-prev.minute<120)return;
  }
  const e={id,kind,minute,reason,...extra};log.push(e);if(log.length>44)log.shift();
  revision++;onEvent?.(event(e));
 }
 function choosePaint({requester,tone,minute,adoptedBy}={}){
  if((requester!=='player'&&!known(requester))||!paintSpec(tone)||!Number.isFinite(minute)||minute<0||minute>max)return {ok:false,reason:'invalid'};
  const owner=RENOVATIONS[paintKey].actor;
  const refuse=reason=>{const prior=log.findLast(e=>e.kind==='refused'&&e.requester===requester&&e.reason===reason&&e.tone===tone);
   if(!prior||Math.floor(minute)-prior.minute>=10)record(paintKey,'refused',Math.floor(minute),reason,{requester,tone});return {ok:false,reason};};
  if(!known(owner)||owns?.(owner,'vetements')!==true||(requester!==owner&&adoptedBy!==owner))return refuse('owner');
  const p=paintProject();
  if(p.phase==='build'||p.phase==='finished')return refuse('busy');
  if(p.tone!==tone||!log.some(e=>e.kind==='choice')){
   p.tone=tone;record(paintKey,'choice',Math.floor(minute),null,{requester,tone});
  }
  return {ok:true,tone};
 }
 function advance({minute,locate,elapsed,paused=false}={}){
  if(paused||!Number.isFinite(minute)||minute<0||minute>max||typeof locate!=='function'){last=null;carry=0;idle.clear();return;}
  const delta=last===null?0:minute-last;last=minute;
  if(delta<0||delta>.055&&!(Number.isFinite(elapsed)&&elapsed<=2&&Math.abs(delta-elapsed)<.05)){carry=0;idle.clear();return;}
  if(delta<=0)return;
  carry+=delta;if(carry<1)return;
  carry-=1;
  const tick=Math.floor(minute);
  for(const id of ids){
   const s=spec(id),n=people.get(s.actor);
   if(!n||n.plan?.kind!=='work'||n.plan?.place!==s.venue||n.held||n.walking||n.route?.length||n.busy||n.sleeping||n.energy<23||n.hunger>85)continue;
   const room=locate(n);if(room?.type!=='venue'||room.venueId!==s.venue||!room.buildingId)continue;
   let p=id===paintKey?paintProject():data.get(id);if(!p){p={id,done:null,effort:0,noticed:0,phase:'observe',thought:null};data.set(id,p);}
   if(p.phase==='finished')continue;
   if(p.phase==='observe'){
    p.noticed++;
    if(p.noticed>=s.need){p.thought=tick;p.phase='proposed';record(id,'thought',tick);}
    continue;
   }
   if((idle.get(id)||0)>minute)continue;
   const defer=why=>{record(id,'later',tick,why);idle.set(id,minute+5);};
   if(id===paintKey&&owns?.(n.id,s.venue)!==true){defer('owner');continue;}
   if(!Number.isFinite(n.credits)||n.credits<s.cost+12){defer('money');continue;}
   if((stock?.()?.materials??0)<s.material){defer('stock');continue;}
   if(p.phase==='proposed'){
    if(id===paintKey&&tick-p.thought<5)continue;
    const site=prepare?.(id,room,{check:true});
    if(!site?.ok){defer(site?.reason==='busy'?'busy':'layout');continue;}
    p.phase='build';record(id,'yes',tick);
    continue;
   }
   if(p.effort<s.work-1){p.effort++;revision++;continue;}
   // Recheck taking payment and installing in the same simulation step.
   const site=prepare?.(id,room,{check:false});
   if(!site?.ok||typeof site.install!=='function'){defer(site?.reason==='busy'?'busy':'layout');continue;}
   if(invest?.(n,s.cost,{reserve:12,materials:s.material})!==true){defer('money');continue;}
   site.install();
   p.effort=s.work;p.phase='finished';p.done=tick;record(id,'built',tick);
  }
 }
 const report=p=>{
  const latest=log.findLast(e=>e.id===p.id&&e.kind!=='refused');
  return {...p,...spec(p.id),latest:latest?event(latest):null};
 };
 return Object.freeze({
  advance,choosePaint,paintStatus:()=>{const p=data.get(paintKey);return p?{tone:p.tone,phase:p.phase}:null;},paint:()=>data.get(paintKey)?.phase==='finished'?paintSpec(data.get(paintKey).tone):null,complete:id=>data.get(id)?.phase==='finished',
  reports:()=>[...data.values()].filter(p=>p.phase!=='observe').map(report),
  events:()=>log.slice().reverse().map(event),
  get revision(){return revision;},
  snapshot:()=>({version:1,projects:[...data.values()].map(p=>({...p})),events:log.map(e=>({...e}))})
 });
}
