// Authored audio excerpts. Listening suggests an idea; it never spends credits,
// grants a skill or creates materials, food, a prototype or a garment.
export const AUDIOBOOKS=Object.freeze({
 cuisine:Object.freeze({title:'Les restes qui ont du goût',domain:'Cuisine',resident:'tao',seconds:26,
  text:'Avant de jeter les tiges comestibles des légumes, sens-les et goûte un petit morceau si elles sont fraîches. Leur parfum peut servir de base à un bouillon. Essaie deux petits bols : dans le premier, garde le bouillon tel quel. Dans le deuxième, ajoute une note acidulée juste avant de goûter. Tu sauras ce que chaque ingrédient change.',
  idea:'J’essaierais deux petits bouillons avec les mêmes restes. Je changerais juste le trait de vinaigre.'}),
 fabrication:Object.freeze({title:'Le petit atelier qui répare',domain:'Fabrication',resident:'kael',seconds:28,
  text:'Quand une petite roue cogne, pose d’abord le chariot vide sur un plan droit. Fais tourner la roue à la main et marque son point de départ. Si elle cogne toujours au même endroit, inspecte le bord et le point de fixation séparément. Change une chose à la fois et note ce que tu entends. Tu pourras refaire la comparaison demain.',
  idea:'Je pourrais dessiner un gabarit pour comparer une roue de chariot avant et après le réglage.'}),
 couture:Object.freeze({title:'Une couture qui suit le mouvement',domain:'Vêtements',resident:'cora',seconds:26,
  text:'Commence par bâtir une manche dans une chute, plutôt que de couper ton tissu final. Passe le bras dedans et plie le coude. Regarde où le tissu tire avant de déplacer une couture. Marque l’endroit sur le patron, défais le bâti et ajoute un peu d’aisance. Compare les deux versions avec le même geste.',
  idea:'Avant de couper le tissu final, je veux essayer une manche dans une chute et plier le coude.'})
});
const validTime=n=>Number.isInteger(n)&&n>=0&&n<=1e8;
const bookFor=id=>Object.entries(AUDIOBOOKS).find(([,book])=>book.resident===id);
const personal=p=>p?.place==='home'&&p.kind==='leisure'&&p.stage==='personal-home'&&!p.meetingId&&!p.companionId;
export function validateResidentAudiobooks(v,known=()=>true){
 return v?.version===1&&Object.keys(v).sort().join(',')==='rows,version'&&Array.isArray(v.rows)&&v.rows.length<=Object.keys(AUDIOBOOKS).length&&
  new Set(v.rows.map(r=>r?.id)).size===v.rows.length&&v.rows.every(r=>r&&Object.keys(r).sort().join(',')==='book,heard,id,noted'&&known(r.id)&&
   bookFor(r.id)?.[0]===r.book&&validTime(r.heard)&&(r.noted===null||validTime(r.noted)&&r.noted>=r.heard));
}
export function createResidentAudiobooks({saved,baseAt,onEvent}={}){
 const rows=new Map(validateResidentAudiobooks(saved)?saved.rows.map(r=>[r.id,{...r}]):[]);
 const progress=new Map();
 function plan(n,b,m){
  const item=bookFor(n?.id),row=rows.get(n?.id);
  if(!item||!personal(b)||n.held||n.busy||n.hunger>=76||n.energy<24||n.toilet>=78||
      row?.noted!=null||!Number.isFinite(m))return null;
  if(typeof baseAt==='function'){
   const next=baseAt(n.id,m+2);
   if(!personal(next)||next.key!==b.key.replace(/\|visit$/,''))return null;
  }
  const [book,data]=item,step=row?'note':'listen';
  return {...b,key:b.key+'|audio-'+book+'-'+step,audiobook:book,audiobookStep:step,
   homeTask:step==='listen'?'personal':'project',label:step==='listen'?'Écoute « '+data.title+' »':'Note une idée après son livre audio'};
 }
 function advance({residents=[],minute,seconds,active=false,at}={}){
  if(!active||!Number.isFinite(seconds)||seconds<=0||seconds>.35||!validTime(Math.floor(minute))){progress.clear();return 0;}
  let changed=0;
  for(const n of residents){
   const p=n?.plan,item=bookFor(n?.id),saved=rows.get(n?.id);
   const step=saved?'note':'listen',task=step==='listen'?'personal':'project';
   if(!item)continue;
   const [book,data]=item;
   if(saved?.noted!=null||p?.audiobookStep!==step||p?.audiobook!==book||!personal(p)||p.homeTask!==task||
       n.held||n.busy||n.walking||n.hunger>=76||n.energy<24||n.toilet>=78||at?.(n.id,p.key,task)!==true){
    progress.delete(n.id);continue;
   }
   const last=progress.get(n.id),elapsed=(last?.key===p.key?last.seconds:0)+seconds;
   if(elapsed+1e-8<(step==='listen'?data.seconds:7)){progress.set(n.id,{key:p.key,seconds:elapsed});continue;}
   progress.delete(n.id);
   const time=Math.floor(minute);
   if(step==='listen')rows.set(n.id,{id:n.id,book,heard:time,noted:null});
   else if(time>=saved.heard)saved.noted=time;
   else continue;
   changed++;
   onEvent?.({id:n.id,book,step,minute:time,title:data.title,...(step==='note'?{idea:data.idea}:{})});
  }
  return changed;
 }
 return {plan,advance,snapshot:()=>({version:1,rows:[...rows.values()].map(r=>({...r}))})};
}
