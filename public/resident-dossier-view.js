const tabs=[
 ['today','Aujourd’hui'],
 ['identity','Profil'],
 ['plans','Objectifs'],
 ['proof','Traces']
];
const horizons=['Court terme','Moyen terme','Long terme'];
const statuses={done:'Terminé',available:'Disponible',blocked:'En attente',later:'Pour plus tard'};
const stepStates={done:'Vérifiée',next:'Prochaine étape',later:'À suivre'};
let nextId=0;

function el(tag,text='',className=''){
 const n=document.createElement(tag);
 if(text!==''&&text!=null)n.textContent=String(text);
 if(className)n.className=className;
 return n;
}
function display(value){
 if(Array.isArray(value))return value.map(display).filter(Boolean).join(' · ');
 if(typeof value==='string')return value.trim();
 if(typeof value==='number'&&Number.isFinite(value))return String(value);
 return value?.label||value?.name||'';
}
function cityTime(value){
 if(!Number.isFinite(value)||value<0)return '';
 const whole=Math.floor(value),hour=String(Math.floor(whole/60)%24).padStart(2,'0'),minute=String(whole%60).padStart(2,'0');
 return `Jour ${Math.floor(whole/1440)+1} · ${hour}:${minute}`;
}
function card(title,...nodes){
 const section=el('section','','nh-dossier-card');
 section.append(el('h5',title),...nodes.filter(Boolean));
 return section;
}
function empty(text){return el('p',text,'nh-dossier-muted');}
function fields(entries){
 const dl=el('dl','','nh-dossier-fields');
 for(const [label,value] of entries){
  const content=display(value);
  if(content)dl.append(el('dt',label),el('dd',content));
 }
 return dl.childElementCount?dl:null;
}

export function renderResidentDossier(host,dossier,{selectedTab='today',onTab,placeName}={}){
 if(!host||!dossier)return;
 const current=tabs.some(([key])=>key===selectedTab)?selectedTab:'today';
 const base='nh-resident-dossier-'+(++nextId),name=display(dossier.name)||'Résident';
 const previousTab=host.contains(document.activeElement)?document.activeElement?.dataset?.dossierTab:null;
 const location=value=>value&&(typeof placeName==='function'?display(placeName(value)):display(value));
 const intentCard=(title,intent)=>{
  const text=display(intent),where=location(intent?.place);
  return card(title,text&&el('p',text),where&&empty(where),!text&&!where&&empty('Rien de confirmé pour le moment.'));
 };
 const root=el('section','','nh-dossier');
 root.setAttribute('aria-labelledby',base+'-title');
 const head=el('header','','nh-dossier-header');
 const portrait=el('div','','nh-dossier-portrait');
 const fallback=el('span',name.split(/\s+/).slice(0,2).map(n=>n.charAt(0)).join('').toLocaleUpperCase('fr'));
 fallback.setAttribute('aria-hidden','true');
 portrait.append(fallback);
 if(typeof dossier.id==='string'&&/^[a-z0-9_-]+$/i.test(dossier.id)){
  const image=el('img');
  image.width=104;image.height=104;image.alt='Portrait de '+name;
  image.addEventListener('error',()=>image.remove(),{once:true});
  image.src='/portraits/'+dossier.id+'.webp';
  portrait.append(image);
 }
 const heading=el('div','','nh-dossier-heading');
 const title=el('h4',name);title.id=base+'-title';
 const meta=[display(dossier.age)&&display(dossier.age)+' ans',display(dossier.sector)].filter(Boolean).join(' · ');
 heading.append(el('p','NÉON HORIZON / FICHE RÉSIDENT','nh-dossier-kicker'),title);
 if(display(dossier.role))heading.append(el('p',display(dossier.role),'nh-dossier-role'));
 if(meta)heading.append(empty(meta));
 head.append(portrait,heading);
 root.append(head);

 const tabList=el('div','','nh-dossier-tabs');
 tabList.setAttribute('role','tablist');tabList.setAttribute('aria-label','Sections de la fiche');
 const change=(key,focus=false)=>{
  if(typeof onTab==='function')onTab(key);
  else renderResidentDossier(host,dossier,{selectedTab:key,onTab,placeName});
  if(focus)host.querySelector(`[data-dossier-tab="${key}"]`)?.focus();
 };
 for(const [key,label] of tabs){
  const button=el('button',label);
  button.type='button';button.setAttribute('role','tab');
  button.id=base+'-tab-'+key;button.setAttribute('aria-controls',base+'-panel-'+key);
  button.setAttribute('aria-selected',String(key===current));
  button.tabIndex=key===current?0:-1;button.dataset.dossierTab=key;
  button.onclick=()=>{if(key!==current)change(key);};
  button.onkeydown=e=>{
   const i=tabs.findIndex(([k])=>k===key);
   const j=e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:e.key==='Home'?0:e.key==='End'?tabs.length-1:null;
   if(j!==null){e.preventDefault();change(tabs[j][0],true);}
  };
  tabList.append(button);
 }
 root.append(tabList);
 for(const [key] of tabs){
  if(key!==current){
   const inactive=el('div');
   inactive.id=base+'-panel-'+key;inactive.hidden=true;inactive.setAttribute('role','tabpanel');
   inactive.setAttribute('aria-labelledby',base+'-tab-'+key);
   root.append(inactive);
  }
 }
 const panel=el('div','','nh-dossier-panel');
 panel.id=base+'-panel-'+current;panel.setAttribute('role','tabpanel');
 panel.setAttribute('aria-labelledby',base+'-tab-'+current);panel.tabIndex=0;
 if(current==='today'){
  const activity=dossier.activity;
  const now=card('En ce moment');
  if(display(activity?.activity))now.append(el('p',display(activity.activity)));
  else now.append(empty(activity?.kind==='paused'?'La ville est en pause.':['private','home'].includes(activity?.kind)?'Activité privée.':'Activité non confirmée.'));
  const where=location(activity?.venueId);
  if(where)now.append(empty(where));
  if(display(activity?.planned))now.append(fields([['Au programme',activity.planned]]));
  panel.append(now,intentCard('Intention actuelle',dossier.intent),intentCard('Pour demain',dossier.tomorrow));
  if(display(dossier.contribution))panel.append(card('Son rôle dans la ville',el('p',display(dossier.contribution)),fields([['Pour qui',dossier.beneficiary]])));
 }else if(current==='identity'){
  const profile=fields([['Personnalité',dossier.personality],['Valeurs',dossier.values],['Passion',dossier.passion],['Besoins',dossier.needs]]);
  const profession=display(dossier.work?.label||dossier.work)||display(dossier.role);
  const work=fields([['Métier',profession],['Poste actuel',dossier.currentJob],['Lieu de travail habituel',location(dossier.workplace)],['Contribution',dossier.contribution],['Bénéficiaires',dossier.beneficiary]]);
  panel.append(card('Personnalité et motivations',profile||empty('Profil non renseigné.')),card('Travail et contribution',work||empty('Travail non renseigné.')));
  if(display(dossier.experience))panel.append(card('Parcours',el('p',display(dossier.experience))));
  const skills=Array.isArray(dossier.skills)?dossier.skills.filter(skill=>display(skill)):[];
  if(skills.length){
   const list=el('ul','','nh-dossier-observations');
   for(const skill of skills){
    const item=el('li'),rank=display(skill.rank)|| (Number.isFinite(skill.level)?'Niveau '+skill.level:'');
    item.append(el('span',display(skill)));
    const progress=[rank,Number.isFinite(skill.xp)?skill.xp+' XP':''].filter(Boolean).join(' · ');
    if(progress)item.append(empty(progress));
    if(skill.custom===true&&skill.source)item.append(empty('Jauge de God · '+skill.source));
    list.append(item);
   }
   panel.append(card('Compétences',list));
  }
 }else if(current==='plans'){
  const goals=Array.isArray(dossier.goals)?dossier.goals:[];
  if(!goals.length)panel.append(empty('Aucun objectif enregistré dans cette fiche.'));
  for(const horizon of [...new Set([...horizons,...goals.map(g=>g.horizon)])]){
   const group=goals.filter(g=>g.horizon===horizon);
   if(!group.length)continue;
   const list=card(horizon||'Autres objectifs');
   for(const goal of group){
    const item=el('details','','nh-dossier-plan');
    const summary=el('summary');
    summary.append(el('span',display(goal.title)),el('span',goal.status==='done'&&horizon==='Long terme'?'Étapes parcourues':statuses[goal.status]||'Planifié','nh-dossier-status'));
    item.append(summary);
    const steps=Array.isArray(goal.steps)?goal.steps:[];
    if(steps.length){
     const listSteps=el('ol');
     for(const step of steps){
      const where=location(step.place),li=el('li');
      li.append(el('span',display(step.label)),empty([stepStates[step.state],where].filter(Boolean).join(' · ')));
      listSteps.append(li);
     }
     item.append(listSteps);
    }
    list.append(item);
   }
   panel.append(list);
  }
 }else{
  const observations=Array.isArray(dossier.observations)?dossier.observations.filter(o=>display(o)).sort((a,b)=>(b.minute??0)-(a.minute??0)):[];
  const evidence=card('Activités enregistrées');
  if(observations.length){
   const list=el('ol','','nh-dossier-observations');
   for(const o of observations){
    const row=el('li'),time=cityTime(o.minute);
    row.append(el('span',display(o)));
    if(time)row.append(empty(time));
    list.append(row);
   }
   evidence.append(list);
  }else evidence.append(empty('Aucune activité vérifiée dans cette fiche pour le moment.'));
  panel.append(evidence);
  if(dossier.preparation){
   const {title,output,minute}=dossier.preparation;
   panel.append(card('Projet de préparation',el('p',display(title)),fields([
    ['Résultat prévu',output],['Statut',cityTime(minute)?'Étapes suivies · '+cityTime(minute):'Non confirmé']
   ])));
  }
  if(display(dossier.proof))panel.append(card('Preuve attendue pour sa contribution',el('p',display(dossier.proof))));
 }
 root.append(panel);host.replaceChildren(root);
 if(previousTab)tabList.querySelector('[aria-selected="true"]')?.focus({preventScroll:true});
}
