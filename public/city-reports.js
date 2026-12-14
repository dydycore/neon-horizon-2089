// Public, fictional working documents, exchanged only between residents
// actually meeting in a compatible place. Incomplete exchanges stay pending.
const records={
 rails:{places:['gare','street'],keepers:['orion','axel','miko','lou'],name:'relevé du quai',detail:'J’ai noté le numéro du quai et l’heure séparément.'},
 pieces:{places:['atelier','fabrique','street'],keepers:['kael','malik','maya','anouk','amir'],name:'relevé des pièces',detail:'La colonne du milieu indique ce qui a été testé, pas tout le stock.'},
 eau:{places:['jardin','marche','street'],keepers:['iris','nami','hana','finn'],name:'relevé d’arrosage',detail:'Le bac témoin est dans une colonne à part.'},
 passage:{places:['place','ecole','cafe','street'],keepers:['vega','jade','ilan','emma','ines'],name:'relevé de la passerelle',detail:'J’ai distingué le passage au sol du trajet en hauteur.'},
 copies:{places:['archives','bibliotheque','street'],keepers:['sora','ada','lucas','freya','remy','uma'],name:'relevé des copies',detail:'Chaque version garde sa source. Les voix privées n’y sont pas.'}
};
const max=80, REPORT_TOPIC_SPACING=20;
const between=(a,b)=>a<b?a+':'+b:b+':'+a;
const idFor=r=>between(r.requester,r.provider)+':'+r.topic;
const validPlace=(n,r)=>r.places.includes(n.plan?.place)||n.plan?.kind==='work'&&r.keepers.includes(n.id);
const atWork=n=>n.plan?.kind==='work'||n.hunger>78||n.energy<27;
const cleanRow=(r,known)=>r&&Object.keys(r).sort().join(',')==='minute,provider,requester,state,topic'&&
 Object.hasOwn(records,r.topic)&&known(r.requester)&&known(r.provider)&&r.provider!==r.requester&&records[r.topic].keepers.includes(r.provider)&&
 Number.isInteger(r.minute)&&r.minute>=0&&r.minute<=1e8&&['pending','received','declined'].includes(r.state);
export function validateReports(rows,known){
 return Array.isArray(rows)&&rows.length<=max&&rows.every(r=>cleanRow(r,known))&&new Set(rows.map(idFor)).size===rows.length;
}
export function createReports(residents=[],saved=[]){
 const cast=new Map(residents.map(n=>[n.id,n]));
 const store=new Map(validateReports(saved,id=>cast.has(id))?saved.map(r=>[idFor(r),{...r}]):[]);
 let revision=0;
 const obj=(r,state,minute)=>({...r,state,minute:Math.max(0,Math.min(1e8,Math.floor(minute)))});
 function eligible(a,b,{place,minute}={}){
  if(!a||!b||!Number.isFinite(minute))return null;
  // Sharing a room with a keeper does not mean either person can exchange a
  // report. A verified water round owns that stop, even at the work venue.
  if([a,b].some(n=>n.walking||n.held||n.plan?.waterDuty===true))return null;
  const key=between(a.id,b.id),prior=[...store.values()].find(r=>r.state==='pending'&&between(r.requester,r.provider)===key);
  let topic,provider,requester,mode;
  if(prior&&records[prior.topic].places.includes(place)){
   ({topic,provider,requester}=prior);mode='follow';
  }else{
   for(const [id,rec]of Object.entries(records)){
    if(!rec.places.includes(place)||place==='street'&&!validPlace(a,rec)&&!validPlace(b,rec))continue;
    const candidates=[a,b].filter(n=>rec.keepers.includes(n.id));
    if(!candidates.length||!candidates.some(p=>validPlace(p,rec)))continue;
    const pi=candidates[0],ri=pi.id===a.id?b:a;
    if(store.has(idFor({topic:id,requester:ri.id,provider:pi.id}))||store.has(idFor({topic:id,requester:pi.id,provider:ri.id})))continue;
    // Keep reports occasional and grounded in a reason to compare work.
    if(!rec.keepers.includes(ri.id)&&!validPlace(ri,rec))continue;
    // Different colleagues still draw from the same fictional report.
    // Previous receipts survive reload; a pending reply above can still proceed.
    if([...store.values()].some(r=>r.topic===id&&r.minute<=minute&&minute-r.minute<REPORT_TOPIC_SPACING))continue;
    if((Math.floor(minute/30)+[...key].reduce((n,c)=>n+c.charCodeAt(0),0))%4!==0)continue;
    topic=id;provider=pi.id;requester=ri.id;mode=Math.floor(minute/180)%2?'ask':'offer';break;
   }
  }
  if(!topic||!provider||!requester)return null;
  const row={topic,provider,requester},r=records[topic],busy=atWork(cast.get(provider))&&((Math.floor(minute/60)+provider.length)%3===0);
  const result=busy?'declined':'received';
  const ask=mode==='follow'?'Tu avais demandé mon '+r.name+'.':mode==='offer'?'J’ai apporté le '+r.name+'. Tu veux la copie publique?':'Tu peux me passer ton '+r.name+'?';
  const yes=r.detail;
  let lines,speakers;
  if(mode==='follow'||mode==='offer'){
   speakers=[provider,requester,provider];
   lines=busy?[ask,'Oui, seulement si tu as la version publique.','Elle n’est pas prête. Je préfère ne rien transmettre.']:[ask,'Oui, la copie publique me suffit.',yes];
  }else{
   speakers=[requester,provider,requester];
   lines=busy?[ask,'Pas cette copie-là, elle n’est pas prête.','D’accord, je ne la prends pas comme source.']:[ask,yes,'Merci, je la note comme relevé, pas comme verdict.'];
  }
  return {lines,speakers,report:{...row,result},reward:result==='received'?'alliance':'report',delta:result==='received'?1:0};
 }
 function started(row,minute){
  if(!row)return;
  const {topic,provider,requester}=row,mark={topic,provider,requester},key=idFor(mark);
  if(store.has(key)||!cleanRow(obj(mark,'pending',minute),id=>cast.has(id)))return;
  if(store.size>=max){const old=[...store].find(([,r])=>r.state!=='pending')||[...store][0];store.delete(old[0]);}
  store.set(key,obj(mark,'pending',minute));revision++;
 }
 function complete(row,minute){
  if(!row)return;
  const key=idFor(row),old=store.get(key);if(!old||old.state!=='pending')return;
  const r=obj(old,row.result,minute);if(!cleanRow(r,id=>cast.has(id)))return;
  store.set(key,r);revision++;
 }
 return {
  scene:eligible,started,complete,
  report:id=>[...store.values()].filter(r=>r.provider===id||r.requester===id).slice(-6).reverse().map(r=>({
   ...r,topicLabel:records[r.topic].name,other:cast.get(r.provider===id?r.requester:r.provider)?.name,
   status:r.state==='pending'?'Réponse attendue':r.state==='received'?'Copie transmise':'Pas transmis, refus expliqué'
  })),
  get revision(){return revision;},snapshot:()=>[...store.values()].map(r=>({...r}))
 };
}
