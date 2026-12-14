import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildCityObserver} from '../public/city-observer.js';
import {createNeighbourLife,passingGreeting} from '../public/neighbour-life.js';
import {createNeighbourAICadence} from '../public/api-budget.js';
import worker from '../server.mjs';

class Node {
 value=''; children=[]; listeners={}; scrollTop=0; replacements=0; open=false; disabled=false;
 constructor(){this.textContent='';}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;this.replacements++;this.scrollTop=0;}
 after(node){this.next=node;}
 setAttribute(key,value){this[key]=value;}
 addEventListener(type,handler){this.listeners[type]=handler;}
 showModal(){this.open=true;}
 close(){this.open=false;}
 click(){if(!this.disabled)this.onclick?.();}
 remove(){}
 get text(){return this.textContent+this.children.map(n=>typeof n==='string'?n:n.text).join(' ');}
}
function harness({onProfile,thoughts,initialRows,training,onThoughts,onResidentTexts,externalSource,defaultView,spokenOnly,thoughtView}={}){
 const elements=new Map(),dialog=new Node();
 dialog.querySelector=s=>{if(!elements.has(s))elements.set(s,new Node());return elements.get(s);};
 const row=(sentence,minute=100,place='street')=>({people:['a','b'],place,minute,outcome:'active',lines:[['a',sentence]]});
 let clock='Jour 1',reads=0,rows=initialRows||[row('Première phrase')],version=1,omitted=0;
 if(thoughts)rows[0].thoughts=thoughts;
 globalThis.document={createElement:()=>new Node(),createTextNode:s=>s,body:new Node()};
 const ui=buildCityObserver({dialog,training,defaultView,spokenOnly,thoughtView,people:[{id:'a',name:'Ari'},{id:'b',name:'Bao'}],places:{cafe:{name:'Café'}},onGo:()=>{},onProfile,onThoughts,onResidentTexts,clock:()=>clock,source:externalSource||{
  get archiveVersion(){return version;},
  archive(){reads++;return structuredClone({version,rows,omitted});}
 }});
 return {ui,dialog,get:dialog.querySelector,change(){rows[0].lines.push(['b','suite en direct']);rows.push(row('Nouvelle discussion',1600,'cafe'));clock='Jour 2';version++;},reads:()=>reads,replace(next,omittedNow=omitted){rows=next;omitted=omittedNow;version++;}};
}
test('l’arrivée de lignes et de nouveaux échanges ne touche ni au texte ni au défilement',()=>{
 const {ui,dialog,get,change,reads}=harness();
 ui.open();
 const refresh=get('.observer-export').next,list=get('.observer-list'),first=list.children[0];
 assert.equal(refresh.disabled,true);
 list.scrollTop=81;dialog.scrollTop=210;change();
 for(let i=0;i<10;i++)ui.render();
 assert.equal(refresh.disabled,false);
 assert.equal(list.children[0],first);
 assert.equal(list.replacements,1);
 assert.equal(list.scrollTop,81);
 assert.equal(dialog.scrollTop,210);
 assert.equal(reads(),1);
 assert.doesNotMatch(list.text,/direct|Nouvelle/);
 assert.doesNotMatch(get('#obsPlace').text,/Café/);
 assert.match(get('.observer-clock').text,/Jour 1/);
 refresh.click();
 assert.equal(refresh.disabled,true);
 assert.match(list.text,/suite en direct/);
 assert.match(list.text,/Nouvelle discussion/);
 assert.match(get('#obsPlace').text,/Café/);
 assert.equal(dialog.scrollTop,0);
 assert.equal(reads(),2);
});
test('les filtres et l’export restent sur la vue épinglée, puis la réouverture actualise',async()=>{
 const {ui,dialog,get,change,reads}=harness();
 ui.open();change();ui.render();
 const list=get('.observer-list'),search=get('#obsSearch');
 search.value='nouvelle';search.listeners.input();
 assert.match(list.text,/Aucun échange/);
 search.value='premiere';search.listeners.input();
 assert.match(list.text,/Première phrase/);
 assert.doesNotMatch(list.text,/suite en direct/);
 let exported;
 const realCreate=URL.createObjectURL,realTimer=globalThis.setTimeout;
 URL.createObjectURL=blob=>{exported=blob;return 'blob:test';};
 globalThis.setTimeout=()=>0;
 try{get('.observer-export').click();}
 finally{URL.createObjectURL=realCreate;globalThis.setTimeout=realTimer;}
 const transcript=await exported.text();
 assert.match(transcript,/Première phrase/);
 assert.doesNotMatch(transcript,/suite en direct|Nouvelle discussion/);
 assert.equal(reads(),1);
 dialog.close();ui.render();
 assert.equal(reads(),1);
 ui.open();
 assert.equal(reads(),2);
 assert.match(list.text,/suite en direct/);
});
test('les pensées fictives sont distinctes des paroles, recherchables et exportables; les fiches ciblent le bon personnage',async()=>{
 let selected;
 const {ui,get,change}=harness({onProfile:id=>{selected=id;},thoughts:[['b','Je préfère le silence.']]});
 ui.open();
 const list=get('.observer-list'),card=list.children[0],heading=card.children[0];
 heading.children[2].click();
 assert.equal(selected,'b');
 assert.equal(heading.children[2]['aria-label'],'Voir la fiche de Bao');
 assert.match(card.children[2].text,/Pensées \(fiction\).*Bao.*Je préfère le silence/s);
 assert.match(card.children[3].text,/Paroles.*Ari.*Première phrase/s);
 const search=get('#obsSearch');
 search.value='prefere';search.listeners.input();
 assert.equal(list.children.length,1);
 assert.match(list.text,/Je préfère le silence/);
 change();ui.render();
 assert.doesNotMatch(list.text,/suite en direct/);
 let exported;
 const realCreate=URL.createObjectURL,realTimer=globalThis.setTimeout;
 URL.createObjectURL=blob=>{exported=blob;return 'blob:test';};
 globalThis.setTimeout=()=>0;
 try{get('.observer-export').click();}
 finally{URL.createObjectURL=realCreate;globalThis.setTimeout=realTimer;}
 assert.match(await exported.text(),/Pensées \(fiction\)\nBao : Je préfère le silence.\n\nParoles\nAri : Première phrase/);
 search.value='';search.listeners.input();
 get('.observer-export').next.click();
 assert.doesNotMatch(list.children[0].text,/Pensées \(fiction\)/);
});

test('on lit chaque pensée avant la parole de la même personne; les pensées seules se filtrent séparément',async()=>{
 const dialogue={people:['a','b'],minute:101,place:'street',outcome:'complete',lines:[['a','Le relevé du quai?'],['b','Je l’ai ici.'],['a','Je vais vérifier le départ.']],turnThoughts:['Je dois demander.','Je lui donne la copie.','Ce détail compte.']};
 const thought={people:['a'],minute:102,place:'street',outcome:'thought',lines:[],thoughts:[['a','Il est temps de rentrer.']]};
 const {ui,get,change}=harness({initialRows:[dialogue,thought]});
 ui.open();
 const list=get('.observer-list');
 assert.equal(list.children.length,2);
 const sequence=/Ari.*Pensée.*Je dois demander.*Parole.*Le relevé du quai.*Bao.*Pensée.*Je lui donne la copie.*Parole.*Je l’ai ici.*Ari.*Pensée.*Ce détail compte.*Parole.*Je vais vérifier/s;
 assert.match(list.children[1].text,sequence);
 assert.doesNotMatch(list.children[0].text,/Parole/);
 assert.match(get('.observer-count').text,/1 échange · 1 pensée/);
 const kind=get('#obsKind');kind.value='thought';kind.listeners.change();
 assert.match(list.text,/temps de rentrer/);assert.doesNotMatch(list.text,/Bao/);
 kind.value='dialogue';kind.listeners.change();assert.match(list.text,sequence);
 const txt=await (async()=>{
  let exported;
  const realCreate=URL.createObjectURL,realTimer=globalThis.setTimeout;
  URL.createObjectURL=blob=>{exported=blob;return 'blob:test';};globalThis.setTimeout=()=>0;
  try{get('.observer-export').click();}finally{URL.createObjectURL=realCreate;globalThis.setTimeout=realTimer;}
  return exported.text();
 })();
 assert.match(txt,sequence);
});

const resolved=(text,n=100)=>({people:['a','b'],place:'street',minute:n,outcome:'complete',lines:[['a',text],['b','Je te réponds.']]});

test('the new session starts at arrival and Continue walks forward without changing the open batch',()=>{
 const previous=[resolved('Hier, en archive.'),resolved('Autre discussion passée.')];
 const {ui,dialog,get,replace}=harness({initialRows:previous,});
 ui.startSession();
 const scene=Array.from({length:11},(_,i)=>resolved('Échange de partie '+String(i+1).padStart(2,'0'),140+i));
 replace([...previous,...scene.slice(0,9)]);
 ui.open();const list=get('.observer-list'),next=get('.observer-continue'),current=list.children[0];
 assert.equal(get('.observer-tools').hidden,true);
 assert.equal(get('.observer-more').hidden,true);
 assert.equal(list.children.length,8);
 assert.match(list.text,/Échange de partie 01.*Échange de partie 08/s);
 assert.doesNotMatch(list.text,/Hier|Échange de partie 09/);
 dialog.scrollTop=142;replace([...previous,...scene]);ui.render();
 assert.equal(dialog.scrollTop,142);assert.equal(list.children[0],current);
 assert.match(get('.observer-next-status').text,/3 nouvelles/);
 next.click();
 assert.equal(list.children.length,11);assert.match(list.text,/Échange de partie 08.*Échange de partie 09.*Échange de partie 11/s);
 assert.equal(list.children[0],current);assert.equal(dialog.scrollTop,142);
 assert.equal(next.disabled,true);
 get('.observer-archive').click();
 assert.equal(get('.observer-tools').hidden,false);
 assert.match(list.text,/Hier, en archive/);
 const search=get('#obsSearch');search.value='hier';search.listeners.input();
 assert.match(list.text,/Hier, en archive/);assert.doesNotMatch(list.text,/Échange de partie/);
 get('.observer-current').click();
 assert.match(list.text,/Échange de partie 09.*Échange de partie 11/s);
 dialog.close();ui.open();assert.match(list.text,/Échange de partie 09.*Échange de partie 11/s);
});

test('an unfinished dialogue does not block newer completed rows and expiry does not break Continue',()=>{
 const {ui,dialog,get,replace}=harness({initialRows:[]});
 ui.startSession();ui.open();
 const list=get('.observer-list'),next=get('.observer-continue');
 assert.equal(next.disabled,true);
 const open={...resolved('Conversation encore active.'),outcome:'active'};
 replace([open,resolved('Dialogue suivant.')]);ui.render();
 assert.match(list.text,/Dialogue suivant/);assert.doesNotMatch(list.text,/encore active/);
 replace([{...open,outcome:'complete'},resolved('Dialogue suivant.')]);ui.render();
 next.click();
 assert.match(list.text,/Dialogue suivant.*encore active/s);
 assert.equal(list.children.length,2);
 replace([resolved('Conversation après élagage.')],10);ui.render();
 assert.match(get('.observer-next-status').text,/plus anciennes/);
 assert.match(list.text,/Dialogue suivant/);
 next.click();
 assert.match(list.text,/Conversation après élagage/);
 assert.match(list.text,/Dialogue suivant/);
});

test('a resident profile opens their entire retained archive in a dedicated view',()=>{
 const {ui,get}=harness({initialRows:[
  resolved('Échange entre Ari et Bao.'),
  {people:['b'],minute:110,place:'street',outcome:'thought',lines:[],thoughts:[['b','Pensée du seul Bao.']]},
  {people:['b'],minute:117,place:'street',outcome:'action',lines:[],action:{label:'Arrivée',text:'Retrouve la librairie.',partner:'a'}}
 ]});
 ui.startSession();ui.openFor('a');
 const list=get('.observer-list');
 assert.equal(get('#obsPerson').value,'a');
 assert.match(list.text,/Échange entre Ari et Bao|Retrouve la librairie/);
 assert.doesNotMatch(list.text,/Pensée du seul Bao/);
 assert.equal(get('.observer-tools').hidden,false);
});

test('course evidence appears in filtered archives and retains transcript plus artifact on export',async()=>{
 const training={revision:()=>1,events:()=>[{minute:100,npc:'a',mentorId:'b',subject:'Passerelle',verified:true,
  transcript:[{speakerId:'b',stage:'correction',text:'Mesure le virage'},{speakerId:'a',stage:'réponse',text:'Le gabarit peut passer'}],
  artifact:{title:'Fiche d’essai',result:'Marge de 11 cm'}}]};
 const {ui,get}=harness({training,initialRows:[]});
 ui.open();
 const kind=get('#obsKind');kind.value='lesson';kind.listeners.change();
 const list=get('.observer-list');assert.match(list.text,/Passerelle.*Compétence vérifiée.*correction.*Mesure le virage.*Marge de 11 cm/s);
 const search=get('#obsSearch');search.value='marge de 11';search.listeners.input();assert.match(list.text,/Marge de 11 cm/);
 let exported;
 const realCreate=URL.createObjectURL,realTimer=globalThis.setTimeout;
 URL.createObjectURL=blob=>{exported=blob;return 'blob:test';};globalThis.setTimeout=()=>0;
 try{get('.observer-export').click();}finally{URL.createObjectURL=realCreate;globalThis.setTimeout=realTimer;}
 assert.match(await exported.text(),/correction.*Mesure le virage.*Marge de 11 cm/s);
});

test('une reprise dans l’observatoire reste une entrée distincte, datée et recherchable par sujet',()=>{
 const original={people:['a','b'],place:'cafe',minute:100,outcome:'interrupted',lines:[['a','As-tu retrouvé la clé ?'],['b','J’irai voir.']]};
 const continuation={people:['a','b'],place:'street',minute:1600,outcome:'complete',lines:[['b','Elle est sur le crochet.']],resume:{place:'cafe',minute:100,topic:'Clé bleue',question:'As-tu retrouvé la clé ?'}};
 const {ui,get}=harness({initialRows:[original,continuation]});
 ui.open();const list=get('.observer-list');
 assert.equal(list.children.length,2);
 assert.match(list.text,/Reprise d’un échange interrompu · jour 1/);
 assert.match(list.text,/Sujet repris : Clé bleue/);
 assert.match(list.text,/Dernière question en suspens/);
 assert.match(list.text,/Elle est sur le crochet/);
});

test('un groupe affiché nomme le sujet, le locuteur, le destinataire, les auditeurs et le départ',()=>{
 const {ui,get}=harness({initialRows:[{
  people:['a','b','c'],place:'cafe',minute:100,outcome:'interrupted',
  lines:[['a','Vous êtes mieux près de la vitre ?'],['b','Moi oui. Et toi ?'],['c','Je préfère le banc.']],
  group:{topic:'Une pause ensemble',left:['c'],turns:[{to:'b',heardBy:['b','c']},{to:'c',heardBy:['a','c']},{to:'a',heardBy:['a','b']}]}
 }]});
 ui.open();const list=get('.observer-list');
 assert.match(list.text,/Discussion publique à trois · Une pause ensemble/);
 assert.match(list.text,/Ari → Bao/);
 assert.match(list.text,/Entendu par : Bao, c/);
 assert.match(list.text,/Départ avant la fin : c/);
 get('#obsSearch').value='Une pause ensemble';ui.render(true);
 assert.equal(list.children.length,1);
});

test('player conversation thoughts remain in a separate explicit Observer disclosure',()=>{
 const ids=[];
 const {ui,get}=harness({onThoughts:id=>{ids.push(id);return [{name:'Ari',thoughts:['Une hésitation privée.']}];}});
 ui.open();
 assert.deepEqual(ids,[]);
 const privatePanel=get('.observer-direct-thoughts'),thoughtHost=get('#observerPlayerThoughts');
 privatePanel.open=true;privatePanel.listeners.toggle();
 assert.match(thoughtHost.text,/Une hésitation privée/);
 assert.doesNotMatch(get('.observer-list').text,/Une hésitation privée/);
 ui.openFor('a');
 assert.equal(ids.at(-1),'a');
 privatePanel.open=false;get('.observer-thought-refresh').listeners.click();
 assert.equal(ids.length,2);
});

test('Discussions OpenAI opens the retained spoken exchanges, not solo thoughts or local scenes',()=>{
 const active={minute:721,place:'street',people:['a','b'],outcome:'active',origin:'openai',lines:[['a','Tu as un moment ?'],['b','Oui, je te rejoins.']]};
 const closed={...active,minute:720,outcome:'interrupted',lines:[['a','Le café ouvre ?'],['b','Dans une minute.']]};
 const solo={minute:720,place:'street',people:['a'],outcome:'thought',origin:'openai',lines:[],thoughts:[['a','Pensée non prononcée.']]};
 const local={...closed,origin:undefined,lines:[['a','Contrôle local.'],['b','Rien à signaler.']]};
 const {ui,get}=harness({initialRows:[closed,solo,local,active]});
 ui.open();
 get('.observer-openai').click();
 assert.equal(get('#obsKind').value,'openai-talk');
 assert.match(get('.observer-list').text,/Tu as un moment/);
 assert.match(get('.observer-list').text,/Le café ouvre/);
 assert.doesNotMatch(get('.observer-list').text,/Pensée non prononcée|Contrôle local/);
 assert.equal(get('.observer-openai')['aria-pressed'],'true');
 get('.observer-archive').click();
 assert.equal(get('#obsKind').value,'');
 assert.match(get('.observer-list').text,/Contrôle local/);
});


test('the empty OpenAI view shows its first real exchange automatically, then pins the reader',()=>{
 const {ui,get,replace}=harness({initialRows:[]});
 ui.startSession();ui.open();get('.observer-openai').click();
 const list=get('.observer-list');
 const thought={people:['a'],minute:100,place:'cafe',outcome:'thought',origin:'openai',thoughts:[['a','Je réfléchis.']],lines:[]};
 replace([thought]);ui.render();assert.doesNotMatch(list.text,/réfléchis/);
 const exchange={...resolved('Première réponse OpenAI.'),origin:'openai'};
 replace([thought,exchange]);ui.render();
 assert.match(list.text,/Première réponse OpenAI/);
 const card=list.children[0];list.scrollTop=47;
 replace([thought,exchange,{...resolved('Autre discussion OpenAI.'),origin:'openai'}]);ui.render();
 assert.equal(list.children[0],card);assert.equal(list.scrollTop,47);
 assert.doesNotMatch(list.text,/Autre discussion/);
 assert.equal(get('.observer-export').next.disabled,false);
});

test('speech and optional thoughts carry separate labelled styles without a numbered marker per turn',()=>{
 const {ui,get}=harness({initialRows:[{
  ...resolved('Un coup de main ?'),outcome:'interrupted',origin:'openai',turnThoughts:['Je n’ose pas insister.','']
 }]});
 ui.open();
 const card=get('.observer-list').children[0],timeline=card.children.find(node=>node.className==='observer-timeline');
 assert.equal(timeline.role,'list');
 assert.equal(timeline.children[0].role,'listitem');
 assert.ok(timeline.children[0].children.some(node=>node.className==='observer-thinking'&&node.text.includes('Pensée')));
 assert.ok(timeline.children[0].children.some(node=>node.className==='observer-voice'&&node.text.includes('Parole')));
 assert.equal(timeline.children[1].children.some(node=>node.className==='observer-thinking'),false);
 assert.match(card.text,/Interrompu.*Un coup de main.*Je te réponds/s);
});

test('from authenticated worker to Observatory: public greetings, colleagues, a shop exchange and a standalone thought',async()=>{
 const oldFetch=globalThis.fetch,oldNow=Date.now;
 let t=0, calls=[],pending=[];
 const origin='https://fixture.test', street=['rio','jade'], gallery=['diego','sol'], shop=['zara','cora'];
 const actor=(id,x,plan,walking=false)=>({id,x,z:0,personality:'curieux',energy:75,hunger:32,social:61,toilet:12,plan,walking});
 const cast=[actor(street[0],7,{kind:'leisure',place:'jardin',key:'walk1'},true),
  actor(street[1],8,{kind:'leisure',place:'jardin',key:'walk2'},true),
  ...gallery.map((id,i)=>actor(id,i,{kind:'work',place:'galerie',key:'shift'+id,serviceInterior:true})),
  ...shop.map((id,i)=>actor(id,i,{kind:'errand',place:'vetements',key:'shop'+id})),
  actor('finn',0,{kind:'leisure',place:'jardin',key:'quiet'}),
  actor('noor',0,{kind:'leisure',place:'home',key:'private'})];
 const affinity={friendship:72};
 const start=Array.from({length:60},(_,i)=>780+i*6).find(minute=>passingGreeting(cast[0],cast[1],{minute,more:true,distance:1,relation:affinity}));
 assert.ok(Number.isFinite(start));
 const cadence=createNeighbourAICadence(),sounds=[];
 const linesFor=(input)=>input.scene==='pensee'?['Je pourrais reprendre ce projet demain.']:
   input.scene==='passage'?['Salut !','Salut !']:
   input.turns.map((_,i)=>(input.place==='galerie'?'La lampe du mur':'Ce tissu de la vitrine')+' : '+['tu l’as regardé ?','Ah, oui.','Je compare les deux.','C’est plus clair.','Vas-y.','Super.'][i]);
 globalThis.fetch=async(_,options)=>{
  const body=JSON.parse(options.body),input=JSON.parse(body.input);
  calls.push(input);
  const lines=linesFor(input);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({lines,thoughts:lines.map(()=>'' )})}]}]});
 };
 Date.now=()=>1_000_000+t*1000;
 const model=({actors,ex,now})=>{
  if(!cadence.take(now,{thought:ex.solo===true}))return null;
  const speakers=actors.map(n=>n.id),scene=ex.solo?'pensee':ex.passing?'passage':'discussion';
  const input={place:ex.place,speakers,generation:{nonce:String(Math.round(t*1000)).padStart(16,'0'),minute:start+Math.floor(t/60),scene,
   turns:ex.lines.map(l=>l.speakerId),thoughts:true,encounters:[],world:[],
   actors:actors.map((n,i)=>({id:n.id,activity:ex.context[i].kind,detail:ex.context[i].detail,energy:n.energy,hunger:n.hunger,social:n.social})),
   relationship:{count:0,affinity:0,friendship:72,love:0,professional:20,rivalry:0}}};
  const reply=worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',body:JSON.stringify(input),headers:{
   origin,'content-type':'application/json','oai-authenticated-user-id':'cadence-end-to-end'}}),{OPENAI_API_KEY:'fixture-not-real'}).then(async res=>{assert.equal(res.status,200);const data=await res.json();assert.equal(data.mode,'openai');return data;});
  pending.push(reply);return reply;
 };
 const world=createNeighbourLife({residents:cast,groundedOnly:true,realTime:true,busierPublicLife:true,allowDistantSpeech:true,
  canGreet:()=>true,preferSoloThought:cadence.preferThought,generateScene:model,social:{relation:()=>affinity,scene:()=>null,priority:()=>0,started(){},completed(){}}});
 const venue=(venueId)=>({type:'venue',buildingId:'building-'+venueId,venueId});
 const location=n=>{
  if(street.includes(n.id)&&t<5)return null;
  if(gallery.includes(n.id)&&t>=18&&t<62)return venue('galerie');
  if(shop.includes(n.id)&&t>=45&&t<110)return venue('vetements');
  if(n.id==='finn')return venue('jardin');
  return {type:'apartment'};
 };
 try{
  const {ui,get}=harness({externalSource:world});ui.startSession();ui.open();
  for(t=0;t<=115;t+=.5){
   world.advance({time:t,minute:start+Math.floor(t/60),locate:location,visibleRoom:'street',visibleActors:t<5?cast.slice(0,2):[]});
   for(const line of world.view({time:t,room:'street',visible:cast.slice(0,2),observer:{x:7,z:0}})){
    sounds.push(line);assert.equal(line.hold,null);
   }
   if(pending.length)await Promise.all(pending.splice(0));
   ui.render();get('.observer-continue').click();
  }
  const rows=world.archive().rows;
  assert.ok(sounds.length);
  assert.ok(sounds.some(row=>row.exchange.length===1&&/Salut/.test(row.exchange[0].text)),'the first greeting is visible before its reply');
  for(const [which,place] of [[street,'street'],[gallery,'galerie'],[shop,'vetements']]){
   assert.ok(rows.some(r=>r.origin==='openai'&&r.place===place&&r.lines.length>=2&&which.every(id=>r.people.includes(id))),place);
  }
  assert.ok(rows.some(r=>r.outcome==='thought'&&r.lines.length===0));
  assert.ok(calls.every(c=>c.cast.every(n=>n.id!=='noor')));
  assert.match(get('.observer-list').text,/Salut !/);
  assert.match(get('.observer-list').text,/lampe du mur/);
  assert.match(get('.observer-list').text,/tissu de la vitrine/);
  assert.match(get('.observer-list').text,/reprendre ce projet/);
  get('.observer-openai').click();
  assert.doesNotMatch(get('.observer-list').text,/reprendre ce projet/);
  assert.match(get('.observer-list').text,/Salut !|tissu de la vitrine/);
 }finally{globalThis.fetch=oldFetch;Date.now=oldNow;}
});

test('the compact game view opens directly to conversations, appends on scroll and folds away all tools',()=>{
 const retained=Array.from({length:65},(_,i)=>({...resolved('Conversation '+String(i+1).padStart(2,'0'),300+i),origin:'openai'}));
 const thought={people:['b'],minute:500,outcome:'thought',place:'street',lines:[],thoughts:[['b','Une pensée sans échange.']]};
 const previous=globalThis.IntersectionObserver;
 let onIntersect,watched,root;
 globalThis.IntersectionObserver=class{
  constructor(callback,options){onIntersect=callback;root=options.root;}
  observe(node){watched=node;}
 };
 try{
  const {ui,dialog,get,replace}=harness({initialRows:[...retained,thought],defaultView:true});
  ui.startSession();ui.open();
  assert.equal(root,dialog);assert.equal(watched,get('.observer-more'));
  assert.equal(get('.observer-options').open,false);
  assert.equal(get('#obsKind').value,'dialogue');
  const list=get('.observer-list'),first=list.children[0];
  assert.equal(list.children.length,30);
  assert.match(first.text,/Conversation 65/);
  assert.doesNotMatch(list.text,/Une pensée sans échange/);
  const refresh=get('.observer-feed-actions').children[0];
  assert.equal(refresh.hidden,true);
  dialog.scrollTop=180;
  onIntersect([{isIntersecting:true}]);
  assert.equal(list.children[0],first);assert.equal(list.children.length,60);assert.equal(dialog.scrollTop,180);
  onIntersect([{isIntersecting:true}]);assert.equal(list.children.length,65);
  assert.equal(watched.hidden,true);
  replace([...retained,thought,{...resolved('Une nouvelle à lire.',505),origin:'openai'}]);ui.render();
  assert.equal(refresh.hidden,false);assert.equal(list.children[0],first);assert.equal(dialog.scrollTop,180);
  get('.observer-options').open=true;
  get('.observer-archive').click();
  assert.match(list.text,/Une pensée sans échange/);
  dialog.close();ui.open();
  assert.equal(get('.observer-options').open,false);
  assert.match(list.children[0].text,/Une nouvelle à lire/);
  assert.doesNotMatch(list.text,/Une pensée sans échange/);
 }finally{if(previous===undefined)delete globalThis.IntersectionObserver;else globalThis.IntersectionObserver=previous;}
});

test('DG-07: one archived emission appears in both views without replay, and the live reading position returns',()=>{
 const {ui,get,dialog,replace}=harness({initialRows:[],defaultView:true});
 ui.startSession();
 const row={...resolved('Le relevé du quai est vérifié.'),eventId:'nh-1',origin:'openai',turnThoughts:['Je me demande si Bao a lu la note.','']};
 replace([row]);ui.open();
 const list=get('.observer-list');
 assert.equal(list.children[0]['data-observation-event'],'nh-1');
 assert.match(list.text,/Pensée.*Je me demande.*Parole.*Le relevé/s);
 get('.observer-current').click();
 assert.equal(list.children.length,1);
 assert.equal(list.children[0]['data-observation-event'],'nh-1');
 list.scrollTop=57;dialog.scrollTop=105;
 get('.observer-archive').click();
 const search=get('#obsSearch');search.value='quai';search.listeners.input();
 assert.equal(list.children.length,1);
 assert.equal(list.children[0]['data-observation-event'],'nh-1');
 get('.observer-current').click();
 assert.equal(list.children.length,1);
 assert.equal(list.children[0]['data-observation-event'],'nh-1');
 assert.equal(list.scrollTop,57);assert.equal(dialog.scrollTop,105);
});

test('la vue du jeu montre les deux voix réellement entendues et exclut les pensées du rendu, des filtres et de l’export',async()=>{
 const source=[
 {people:['a','b'],origin:'openai',minute:100,place:'street',outcome:'interrupted',
  lines:[['a','Je passe au quai.'],['b','On se retrouve là-bas.']],thoughts:[['b','Marqueur secret déclaré']],turnThoughts:['Doute intérieur','Fil invisible']},
 {people:['a'],origin:'openai',minute:101,place:'cafe',outcome:'thought',lines:[],thoughts:[['a','Pensée seule masquée']]},
 {people:['a','b'],origin:'openai',minute:102,place:'street',outcome:'active',lines:[['a','Une seule voix.']]}
 ];
 const before=structuredClone(source);let thoughtReads=0;
 const {ui,get}=harness({initialRows:source,defaultView:true,spokenOnly:true,onThoughts(){thoughtReads++;return [];}});
 get('.observer-direct-thoughts').open=true;
 ui.open();const list=get('.observer-list'),query=get('#obsSearch');
 assert.match(list.text,/Je passe au quai/);assert.match(list.text,/On se retrouve là-bas/);
 assert.doesNotMatch(list.text,/secret|intérieur|invisible|masquée|Une seule voix/);
 query.value='marqueur secret';query.listeners.input();assert.doesNotMatch(list.text,/Je passe/);
 query.value='';query.listeners.input();
 let blob;const real=URL.createObjectURL,timer=globalThis.setTimeout;URL.createObjectURL=b=>{blob=b;return 'blob:test';};globalThis.setTimeout=()=>0;
 try{get('.observer-export').click();}finally{URL.createObjectURL=real;globalThis.setTimeout=timer;}
 const out=await blob.text();
 assert.match(out,/Je passe au quai/);assert.doesNotMatch(out,/secret|intérieur|invisible|masquée|Une seule voix|Pensée/i);
 assert.equal(thoughtReads,0);assert.deepEqual(source,before);
});

test('DG-07: choosing a reading mode with the keyboard moves focus out of its collapsing menu',()=>{
 const {ui,get}=harness({defaultView:true});
 ui.open();
 const options=get('.observer-options'),summary=new Node();
 options.querySelector=selector=>selector==='summary'?summary:null;
 options.contains=node=>[get('.observer-current'),get('.observer-openai')].includes(node);
 summary.focus=()=>{document.activeElement=summary;};
 for(const selector of ['.observer-current','.observer-openai']){
  options.open=true;
  const mode=get(selector);document.activeElement=mode;
  mode.click();
  assert.equal(options.open,false);
  assert.equal(document.activeElement,summary);
 }
});

test('DG-08: shared reading, search and export omit marked and legacy confidences without deleting public speech or rewriting the source',async()=>{
 const source=[
  {...resolved('Le concert public ouvre à midi.',100),eventId:'nh-501',origin:'openai'},
  {...resolved('Marqueur privé indigo côtier',101),eventId:'nh-502',origin:'openai',privateAside:true},
  {...resolved('Je te le dis en confidence : ambre immobile.',102),eventId:'nh-503',origin:'openai'},
  {...resolved('Encore en train de parler.',103),eventId:'nh-504',outcome:'active',origin:'openai'},
  {...resolved('Ça reste entre toi et moi : balcon d’ardoise.',104),eventId:'nh-505',origin:'openai'},
  {...resolved('Une course entre toi et moi, jusqu’au parc ?',105),eventId:'nh-506',origin:'openai'},
 ];
 const before=structuredClone(source),{ui,get}=harness({initialRows:source,defaultView:true,spokenOnly:true});
 ui.open();const list=get('.observer-list');
 assert.match(list.text,/concert public/);assert.doesNotMatch(list.text,/indigo|ambre|Encore en train|ardoise/);
 get('.observer-archive').click();assert.doesNotMatch(list.text,/indigo|ambre|Encore en train|ardoise/);
 const query=get('#obsSearch'); query.value='ardoise';query.listeners.input();assert.match(list.text,/Aucun échange/);
 query.value='';query.listeners.input();
 let blob;const real=URL.createObjectURL,timer=globalThis.setTimeout;URL.createObjectURL=b=>{blob=b;return 'blob:test';};globalThis.setTimeout=()=>0;
 try{get('.observer-export').click();}finally{URL.createObjectURL=real;globalThis.setTimeout=timer;}
 const out=await blob.text();assert.match(out,/concert public/);assert.match(out,/course entre toi et moi/);assert.doesNotMatch(out,/indigo|ambre|Encore en train|ardoise/);
 assert.deepEqual(source,before);
});

test('l’Observatoire sans clé montre le premier échange local terminé, avec OpenAI en filtre facultatif',()=>{
 const {ui,get,replace}=harness({initialRows:[],defaultView:true,spokenOnly:true});
 ui.open();
 const list=get('.observer-list'),spoken={...resolved('Le tour du jardin est confirmé.'),origin:'local'};
 replace([{...spoken,outcome:'active'}]);ui.render();assert.doesNotMatch(list.text,/tour du jardin/);
 replace([spoken]);ui.render();assert.match(list.text,/tour du jardin/);
 get('.observer-openai').click();assert.doesNotMatch(list.text,/tour du jardin/);
 get('.observer-archive').click();assert.match(list.text,/tour du jardin/);
});

test('opening the Observatory keeps grounded local conversations running without OpenAI or a second world',async()=>{
 const {observerAllowsNearby}=await import('../public/city-observer.js');
 const state={reading:true,started:true,ownsWorld:true};
 assert.equal(observerAllowsNearby?.(state),true);
 for(const change of [{reading:false},{started:false},{ownsWorld:false},{paused:true},{hidden:true},{airborne:true},{directChat:true}]){
  assert.equal(observerAllowsNearby({...state,...change}),false);
 }
 const people=['a','b'].map((id,i)=>({id,name:id,x:i+1,z:0,energy:80,hunger:25,toilet:22,route:[],
  plan:{kind:'leisure',place:'cafe',key:id+'-pause'}}));
 const cafe={buildingId:'cafe',venueId:'cafe',type:'venue'},room='cafe:cafe';
 const location=()=>cafe;
 let requests=0;
 const engine=createNeighbourLife({residents:people,realTime:true,groundedOnly:true,purposefulSpeech:true,
  generateScene:()=>{requests++;return null;}});
 const h=harness({defaultView:true,spokenOnly:true,externalSource:engine});
 h.ui.open();
 for(let t=0;t<22;t++){
  engine.advance({time:t,minute:600+t/60,locate:location,visibleRoom:room,visibleActors:people,
   observer:observerAllowsNearby(state)?{x:1.5,z:1}:null});
  h.ui.render();
 }
 assert.equal(requests,0);
 const talk=engine.archive().rows.find(x=>x.outcome==='complete');
 assert.ok(talk?.lines.length>=2);
 assert.match(h.get('.observer-list').text,/Une pause au café|Échange terminé/);
 assert.doesNotMatch(h.get('.observer-list').text,/Aucune conversation/);
});

test('two inhabitants talk about their own lives in a public venue while Cindy is elsewhere',async()=>{
 const people=['ines','vega','romy','oscar'].map((id,i)=>({id,name:id,x:i*.8+1,z:0,energy:78,hunger:18,toilet:15,
  social:30,route:[],plan:{kind:'leisure',place:i<2?'cafe':'bibliotheque',key:id+'-pause'}}));
 const locate=n=>({type:'venue',buildingId:'building-'+n.plan.place,venueId:n.plan.place});
 let requests=0;const heard=[];
 const engine=createNeighbourLife({residents:people,realTime:true,groundedOnly:true,purposefulSpeech:true,
  autonomousPublicTalk:p=>['cafe','bibliotheque'].includes(p),generateScene:()=>{requests++;return null;},
  onHeardLine:line=>heard.push(line)});
 const h=harness({defaultView:true,spokenOnly:true,externalSource:engine});
 const tick=(t,opts={})=>{engine.advance({time:t,minute:600+t/60,locate,visibleRoom:'building-gare:gare',visibleActors:[],observer:{x:0,z:0},...opts});h.ui.render();};
 h.ui.open();
 for(let t=0;t<1800;t++)tick(t);
 const rows=engine.archive().rows.filter(x=>x.outcome==='complete');
 assert.deepEqual([...new Set(rows.map(r=>r.place))].sort(),['bibliotheque','cafe']);
 assert.equal(requests,0);
 assert.ok(heard.length>=6);
 for(const row of rows){
  assert.match(row.subject,/fin de semaine|pause dehors|café|Choisir un film|Un détour|moment tranquille|jeu entre amis|chanson en tête|dernière bouchée|jour de congé|Un peu de lecture|Marcher sans but|Le coin tranquille|Prendre son temps|Après le quart|Une vraie pause|Le souper|soirée à deux|rythme à deux|vieilles habitudes|Sans se forcer|film de trop|Des envies différentes|Garder ça simple|Garder ses distances|Pas maintenant|Le volume|Choisir pour deux|Prendre deux minutes|Le droit de chialer|Ne pas insister|Le choix du film|Un truc improvisé|Une recommandation|Pas le même avis|Décrocher|Un raccourci possible|Un passage libre|Pas très bavard|La place à côté|Rester civil|Un espace à partager|Une autre fois|Pas de pression|Un film, peut-être/i);
  assert.ok(row.lines.length>=2&&row.lines.length<=3);
  assert.notEqual(row.lines[0][0],row.lines[1][0]);
  for(const [who,words] of row.lines){assert.ok(row.people.includes(who));assert.doesNotMatch(words,/grand projet|dans la vie|premier pas/i);}
 }
 assert.match(h.get('.observer-list').text,/fin de semaine|pause dehors|café|Choisir un film|Un détour|moment tranquille|jeu entre amis|chanson en tête|dernière bouchée|jour de congé|Un peu de lecture|Marcher sans but|Le coin tranquille|Prendre son temps|Après le quart|Une vraie pause|Le souper|soirée à deux|rythme à deux|vieilles habitudes|Sans se forcer|film de trop|Des envies différentes|Garder ça simple|Garder ses distances|Pas maintenant|Le volume|Choisir pour deux|Prendre deux minutes|Le droit de chialer|Ne pas insister|Le choix du film|Un truc improvisé|Une recommandation|Pas le même avis|Décrocher|Un raccourci possible|Un passage libre|Pas très bavard|La place à côté|Rester civil|Un espace à partager|Une autre fois|Pas de pression|Un film, peut-être/i);
 const restored=createNeighbourLife({residents:people,saved:engine.snapshot(),groundedOnly:true});
 assert.deepEqual(restored.archive().rows.filter(x=>x.outcome==='complete'),rows);
});

test('not even an autonomous exchange is recorded across venues, on duty, in transit or in a private room',()=>{
 for(const kind of ['split','work','transit','private','paused']){
  const people=['ines','vega'].map((id,i)=>({id,name:id,x:1+i,z:0,energy:70,hunger:18,toilet:16,social:40,route:[],
   ...(kind==='transit'&&i===1?{motionQueued:true}:{}),
   plan:{kind:kind==='work'&&i===0?'work':'leisure',place:'cafe',key:id+'-pause'}}));
  const engine=createNeighbourLife({residents:people,realTime:true,groundedOnly:true,purposefulSpeech:true,
   autonomousPublicTalk:p=>p==='cafe'});
  for(let t=0;t<1800;t+=1){
   engine.advance({time:t,minute:600+t/60,paused:kind==='paused',visibleRoom:'other:gare',visibleActors:[],
    locate:n=>({type:kind==='private'?'apartment':'venue',buildingId:'test',venueId:kind==='split'&&n.id==='vega'?'bar':'cafe'})});
  }
  assert.equal(engine.archive().rows.length,0,kind);
 }
});

test('an autonomous chat stops if a participant actually leaves before a reply',()=>{
 const people=['ines','vega'].map((id,i)=>({id,name:id,x:1+i,z:0,energy:70,hunger:18,toilet:16,social:40,route:[],
  plan:{kind:'leisure',place:'cafe',key:id+'-pause'}}));
 let departed=false,turns=0;
 const engine=createNeighbourLife({residents:people,realTime:true,groundedOnly:true,purposefulSpeech:true,
  autonomousPublicTalk:p=>p==='cafe',onHeardLine:()=>{turns++;departed=true;}});
 for(let t=0;t<1800;t++)engine.advance({time:t,minute:600+t/60,visibleRoom:'other:gare',visibleActors:[],
  locate:n=>({type:'venue',buildingId:'test',venueId:departed&&n.id==='vega'?'bar':'cafe'})});
 assert.equal(turns,1);
 assert.equal(engine.archive().rows.length,0);
});

test('after a real workshop report, the same two neighbours turn to a personal subject at 10h without Cindy',async()=>{
 const {createCitySocial}=await import('../public/city-social.js');
 const people=['cora','amir'].map((id,i)=>({id,name:id,x:1+i,z:0,energy:80,hunger:20,toilet:15,
  social:42,route:[],plan:{kind:'work',place:'atelier',key:id+'-work'}}));
 const original=people.map(n=>({...n.plan}));
 const social=createCitySocial({residents:people,groundedOnly:true,extended:true,initialNeighbours:true});
 const engine=createNeighbourLife({residents:people,social,purposefulSpeech:true,groundedOnly:true,realTime:true,allowDistantSpeech:true,
  autonomousPublicTalk:p=>p==='atelier',workplaceSocialBreak:p=>p==='atelier'});
 const h=harness({defaultView:true,spokenOnly:true,externalSource:engine});h.ui.open();
 for(let t=0;t<60;t++){
  engine.advance({time:t,minute:600+t/60,visibleRoom:'cafe:cafe',visibleActors:[],
   locate:()=>({type:'venue',buildingId:'atelier',venueId:'atelier'})});h.ui.render();
 }
 const rows=engine.archive().rows.filter(r=>r.outcome==='complete');
 assert.ok(rows.some(r=>r.lines.some(([,line])=>/relevé des pièces/.test(line))));
 const row=rows.find(r=>/fin de semaine|pause dehors|café|Choisir un film|Un détour|moment tranquille|jeu entre amis|chanson en tête|dernière bouchée|jour de congé|Un peu de lecture|Marcher sans but|Le coin tranquille|Prendre son temps|Après le quart|Une vraie pause|Le souper|soirée à deux|rythme à deux|vieilles habitudes|Sans se forcer|film de trop|Des envies différentes|Garder ça simple|Garder ses distances|Pas maintenant|Le volume|Choisir pour deux|Prendre deux minutes|Le droit de chialer|Ne pas insister|Le choix du film|Un truc improvisé|Une recommandation|Pas le même avis|Décrocher|Un raccourci possible|Un passage libre|Pas très bavard|La place à côté|Rester civil|Un espace à partager|Une autre fois|Pas de pression|Un film, peut-être/i.test(r.subject));
 assert.ok(row);assert.equal(row.minute,600);assert.equal(row.place,'atelier');
 assert.ok(row.lines.length>=2);
 assert.notEqual(row.lines[0][0],row.lines[1][0]);
 assert.doesNotMatch(row.lines.map(([,line])=>line).join(' '),/grand projet|dans la vie|premier pas/i);
 assert.deepEqual(people.map(n=>n.plan),original);
 h.get('.observer-archive').click();
 assert.match(h.get('.observer-list').text,/fin de semaine|pause dehors|café|Choisir un film|Un détour|moment tranquille|jeu entre amis|chanson en tête|dernière bouchée|jour de congé|Un peu de lecture|Marcher sans but|Le coin tranquille|Prendre son temps|Après le quart|Une vraie pause|Le souper|soirée à deux|rythme à deux|vieilles habitudes|Sans se forcer|film de trop|Des envies différentes|Garder ça simple|Garder ses distances|Pas maintenant|Le volume|Choisir pour deux|Prendre deux minutes|Le droit de chialer|Ne pas insister|Le choix du film|Un truc improvisé|Une recommandation|Pas le même avis|Décrocher|Un raccourci possible|Un passage libre|Pas très bavard|La place à côté|Rester civil|Un espace à partager|Une autre fois|Pas de pression|Un film, peut-être/i);
});

test('public social scene uses the authenticated OpenAI lane and its emitted dialogue enters the OpenAI filter',async()=>{
 const {default:worker}=await import('../server.mjs');
 const origin='https://neon.example';
 const words=['Tu fais quoi de bon cette fin de semaine ?', 'J’aimerais jouer aux échecs dehors, s’il fait assez doux.', 'Ça me tente. On pourrait en reparler demain.'];
 const oldFetch=globalThis.fetch;let requested=0,seenScene,questionnaire=false;
 globalThis.fetch=async(url,options)=>{
  requested++;assert.equal(url,'https://api.openai.com/v1/responses');
  assert.equal(options.headers.Authorization,'Bearer test-fixture-not-a-key');
  const outgoing=JSON.parse(options.body);seenScene=JSON.parse(outgoing.input);
  assert.match(outgoing.instructions,/une conversation sociale en public/);
  assert.match(outgoing.instructions,/Cherche un prétexte immédiat/);
  assert.match(outgoing.instructions,/N’impose pas une réaction symétrique/);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify((questionnaire?["C’est quoi ton plus grand rêve ?", "Je sais pas.", "Et quel est le premier pas qui dépend de toi ?"]:words).slice(0,seenScene.turns.length))}]}]});
 };
 try{
  for(const mode of ['provider','offline','interview']){
   const useProvider=mode!=='offline',generated=mode==='provider';questionnaire=mode==='interview';
   const people=['ines','vega'].map((id,i)=>({id,name:id,x:1+i,z:0,energy:80,hunger:20,toilet:15,social:50,route:[],plan:{kind:'leisure',place:'cafe',key:id+'-pause'}}));
   const pending=[];
   const model=({actors,ex})=>{
    if(!useProvider)return Promise.resolve(null);
    const speakers=actors.map(n=>n.id);
    const g={place:'cafe',speakers,generation:{nonce:'abcdefghijklmnop',minute:600,turns:ex.lines.map(l=>l.speakerId),actors:actors.map(n=>({id:n.id,activity:'leisure',detail:'',hunger:20,energy:80,social:50})),
     relationship:{count:0,affinity:0,friendship:0,love:0,professional:0,rivalry:0},scene:'pause_sociale',bond:ex.bond,socialMove:ex.socialMove,encounters:[],world:[]}};
    const task=worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'social-only-fixture'},body:JSON.stringify(g)}),
     {OPENAI_API_KEY:'test-fixture-not-a-key'}).then(async res=>{assert.equal(res.status,200);return res.json();});
    pending.push(task);return task;
   };
   const sim=createNeighbourLife({residents:people,groundedOnly:true,purposefulSpeech:true,realTime:true,allowDistantSpeech:true,
    autonomousPublicTalk:p=>p==='cafe',generatePublicSocial:model});
   const h=harness({defaultView:true,spokenOnly:true,externalSource:sim});h.ui.open();
   for(let s=0;s<1800&&!sim.archive().rows.some(row=>row.outcome==='complete');s++){
    sim.advance({time:s,minute:600+s/60,visibleRoom:'gare:gare',visibleActors:[],locate:()=>({type:'venue',buildingId:'cafe',venueId:'cafe'})});
    if(pending.length)await Promise.all(pending.splice(0));
    await Promise.resolve();h.ui.render();
   }
   const row=sim.archive().rows.find(r=>r.outcome==='complete');assert.ok(row);
   assert.equal(row.origin,generated?'openai':undefined);
   h.get('.observer-openai').click();
   if(generated){
    assert.equal(row.subject,'Conversation sociale');assert.deepEqual(row.lines.map(l=>l[1]),words.slice(0,row.lines.length));
    assert.match(h.get('.observer-list').text,/cette fin de semaine/);
   }else{
    assert.match(h.get('.observer-list').text,/Aucune discussion OpenAI/);
    h.get('.observer-archive').click();assert.match(h.get('.observer-list').text,/fin de semaine|pause dehors|café|Choisir un film|Un détour|moment tranquille|jeu entre amis|chanson en tête|dernière bouchée|jour de congé|Un peu de lecture|Marcher sans but|Le coin tranquille|Prendre son temps|Après le quart|Une vraie pause|Le souper|soirée à deux|rythme à deux|vieilles habitudes|Sans se forcer|film de trop|Des envies différentes|Garder ça simple|Garder ses distances|Pas maintenant|Le volume|Choisir pour deux|Prendre deux minutes|Le droit de chialer|Ne pas insister|Le choix du film|Un truc improvisé|Une recommandation|Pas le même avis|Décrocher|Un raccourci possible|Un passage libre|Pas très bavard|La place à côté|Rester civil|Un espace à partager|Une autre fois|Pas de pression|Un film, peut-être/i);
   }
  }
  assert.equal(requested,2);assert.equal(seenScene.scene,'pause_sociale');assert.equal(seenScene.bond,'acquaintance');assert.match(seenScene.socialMove,/^(casual|offer|boundary|notice)$/);assert.deepEqual(seenScene.world,[]);
 }finally{globalThis.fetch=oldFetch;}
});

test('the city’s existing couples, longstanding friends, strangers and rivals do not get interchangeable small talk',async()=>{
 const {createCitySocial}=await import('../public/city-social.js');
 const {socialBondForDialogue}=await import('../public/neighbour-life.js');
 const testCases=[
  {ids:['oscar','tao'],expected:'couple',sub:/souper|soirée à deux|rythme à deux|Le volume|Choisir pour deux|Prendre deux minutes/},
  {ids:['cora','jade'],expected:'close_friends',sub:/habitudes|Sans se forcer|film de trop|Le droit de chialer|Ne pas insister|Le choix du film/,oldFriends:true},
  {ids:['noor','oscar'],expected:'acquaintance',sub:/coin tranquille|Prendre son temps|Un passage libre|Pas très bavard|La place à côté/},
  {ids:['diego','lucas'],expected:'strained',sub:/Garder ses distances|Pas maintenant|Rester civil|Un espace à partager/}
 ];
 for(const {ids,expected,sub,oldFriends} of testCases){
  const people=ids.map((id,i)=>({id,name:id,age:33,x:1+i,z:0,energy:80,hunger:20,toilet:15,social:50,route:[],
   plan:{kind:'leisure',place:'cafe',key:id+'-pause'}}));
  const s=createCitySocial({residents:people,initialNeighbours:true,groundedOnly:true,
   ...(oldFriends?{saved:{version:1,pairs:[['cora:jade',18,0,20,'proche',0]]}}:{})});
  const base=s.relation(...ids);assert.equal(socialBondForDialogue(base),expected);
  const states=[];
  const sim=createNeighbourLife({residents:people,social:{relation:s.relation,scene:()=>null,priority:()=>0},groundedOnly:true,purposefulSpeech:true,
   allowDistantSpeech:true,autonomousPublicTalk:p=>p==='cafe',generatePublicSocial:({ex})=>{states.push(ex.bond);return null;}});
  for(let t=0;t<7200&&!sim.archive().rows.some(row=>row.outcome==='complete');t+=1)
   sim.advance({time:t,minute:600+t/60,visibleRoom:'gare:gare',visibleActors:[],locate:()=>({type:'venue',buildingId:'cafe',venueId:'cafe'})});
  const row=sim.archive().rows.find(r=>r.outcome==='complete');assert.ok(row,expected);
  assert.match(row.subject,sub);assert.equal(states[0],expected);
  if(expected==='strained')assert.equal(row.lines.length,2);
  assert.deepEqual(s.relation(...ids),base,'no relationship is changed or created by small talk');
 }
 assert.equal(socialBondForDialogue({status:'connaissance',love:90}),'acquaintance','attraction is not partnership');
});

test('an enemy ++ pair does not get voluntary public small talk even at the same venue',()=>{
 const people=['diego','lucas'].map((id,i)=>({id,name:id,x:1+i,z:0,energy:80,hunger:20,toilet:15,social:50,route:[],plan:{kind:'leisure',place:'cafe',key:id+'-pause'}}));
 let requests=0;
 const sim=createNeighbourLife({residents:people,groundedOnly:true,purposefulSpeech:true,allowDistantSpeech:true,
  social:{relation:()=>({status:'rivalité',enmity:81,rivalry:85}),scene:()=>null,priority:()=>0},
  autonomousPublicTalk:p=>p==='cafe',generatePublicSocial:()=>{requests++;return null;}});
 for(let t=0;t<7200;t++)sim.advance({time:t,minute:600+t/60,visibleRoom:'gare:gare',visibleActors:[],
  locate:()=>({type:'venue',buildingId:'cafe',venueId:'cafe'})});
 assert.equal(requests,0);assert.equal(sim.archive().rows.length,0);
});

test('a changed public scene cuts the unsaid line before the Observatory can record it',async()=>{
 const people=['ines','vega'].map((id,i)=>({id,name:id,x:1+i,z:0,energy:80,hunger:20,toilet:15,social:50,route:[],plan:{kind:'leisure',place:'cafe',key:id+'-pause'}}));
 const spoken=[];
 let checks=0, calls=0;
 const sim=createNeighbourLife({residents:people,groundedOnly:true,purposefulSpeech:true,realTime:true,allowDistantSpeech:true,
  autonomousPublicTalk:p=>p==='cafe',onHeardLine:line=>spoken.push(line.text),
  generatePublicSocial:({ex})=>{
   calls++;
   return Promise.resolve({lines:ex.lines.map((_,i)=>['On reste un peu ici ?', 'Oui, la chaise est encore là.', 'Je reviens.'][i]),
    checkWorld:()=>++checks<=2});
  }});
 for(let t=0;t<1800&&(!calls||checks<3);t++){
  sim.advance({time:t,minute:600+t/60,visibleRoom:'gare:gare',visibleActors:[],locate:()=>({type:'venue',buildingId:'cafe',venueId:'cafe'})});
  await Promise.resolve();
 }
 assert.equal(calls,1);assert.equal(checks,3);
 assert.deepEqual(spoken,['On reste un peu ici ?']);
 assert.ok(!sim.archive().rows.some(r=>r.lines.some(([,line])=>line==='Oui, la chaise est encore là.')));
});

test('the explicit thoughts view lists silent reflections only, not confidences or words',()=>{
 const solo={people:['a'],minute:88,outcome:'thought',place:'cafe',lines:[],thoughts:[['a','Ça m’a fait du bien de manger.']]};
 const talked={people:['a','b'],minute:89,outcome:'complete',place:'cafe',lines:[['a','Salut !'],['b','Bonne journée !']],turnThoughts:['Confidence intérieure','']};
 const {ui,get}=harness({initialRows:[solo,talked,{...solo,place:'home',thoughts:[['a','Pensée à la maison']]},{...solo,privateAside:true,thoughts:[['a','Pensée secrète']]}],
  defaultView:true,spokenOnly:true,thoughtView:true});
 ui.open();const list=get('.observer-list');
 assert.match(list.text,/Bonne journée/);assert.doesNotMatch(list.text,/du bien de manger|Confidence intérieure/);
 get('.observer-solo-thoughts').click();
 assert.match(list.text,/Pensée · sans échange/);assert.match(list.text,/du bien de manger/);
 assert.doesNotMatch(list.text,/Bonne journée|Confidence intérieure|Pensée à la maison|Pensée secrète/);
 get('.observer-openai').click();assert.doesNotMatch(list.text,/du bien de manger/);
});

test('casual public greeting works while walking without the model or a stop',()=>{
 const actors=['elio','iris'].map((id,i)=>({id,name:id,x:1+i,z:0,walking:true,energy:80,hunger:20,toilet:10,social:60,
  route:[{x:5,z:0}],plan:{kind:'leisure',place:'street',key:id+'-walk'}}));
 let calls=0, heard=0;
 const sim=createNeighbourLife({residents:actors,groundedOnly:true,purposefulSpeech:true,busierPublicLife:true,realTime:true,
  allowDistantSpeech:true,canGreet:()=>true,passingWitness:n=>n,generateScene:()=>{calls++;return null;},onHeardLine:()=>heard++});
 for(let t=0;t<120&&!sim.archive().rows.some(row=>row.outcome==='complete');t++)
  sim.advance({time:t,minute:600+t/60,visibleRoom:'street',visibleActors:actors,locate:()=>null});
 const row=sim.archive().rows.find(row=>row.outcome==='complete');
 assert.equal(row?.subject,'Salut au passage');
 assert.equal(row.lines.length,2);assert.equal(calls,0);assert.equal(heard,2);
 assert.ok(actors.every(a=>a.walking&&a.route.length===1&&!a.held));
});

test('a grounded solo thought is recorded with no spoken turn or shared reply',async()=>{
 const {validSocialLog}=await import('../public/neighbour-life.js');
 const person={id:'iris',name:'Iris',x:0,z:0,route:[],energy:85,hunger:15,toilet:12,social:60,
  plan:{kind:'leisure',place:'cafe',key:'iris-after-meal'}};
 const sim=createNeighbourLife({residents:[person],groundedOnly:true,purposefulSpeech:true,realTime:true,
  thoughtFor:()=> 'Ça m’a fait du bien de manger.',onHeardLine:()=>assert.fail('silence cannot be heard')});
 for(let t=0;t<60;t++)sim.advance({time:t,minute:600+t/60,locate:()=>({type:'venue',buildingId:'cafe',venueId:'cafe'})});
 const row=sim.archive().rows.find(r=>r.outcome==='thought');
 assert.ok(row);assert.deepEqual(row.lines,[]);assert.equal(row.context?.[0].at,'cafe');
 assert.equal(validSocialLog(row,id=>id==='iris'),true);assert.deepEqual(sim.speakingWith('iris'),[]);
});

test('switching to the session view never leaves the archive refresh button active above the queue',()=>{
 const older={...resolved('Archive déjà lue.',600),eventId:'old'};
 const {ui,get,dialog,replace}=harness({initialRows:[older],defaultView:true,spokenOnly:true});
 const list=get('.observer-list'),refresh=get('.observer-feed-actions').children[0];
 ui.startSession();ui.open();
 replace([older,{...resolved('Nouveau dialogue en ville.',610),eventId:'new'}]);ui.render();
 assert.equal(refresh.hidden,false);assert.equal(refresh.disabled,false);
 get('.observer-current').click();
 assert.equal(refresh.hidden,true);assert.equal(refresh.disabled,true);
 assert.match(list.text,/Nouveau dialogue en ville/);
 list.scrollTop=57;dialog.scrollTop=105;
 replace([older,{...resolved('Nouveau dialogue en ville.',610),eventId:'new'},{...resolved('Autre échange.',615),eventId:'later'}]);ui.render();
 refresh.click(); // Simulate a previously focused control after a mode switch.
 assert.equal(list.scrollTop,57);assert.equal(dialog.scrollTop,105);
 assert.match(get('.observer-next-status').text,/1 nouvelle entrée/);
 get('.observer-continue').click();assert.match(list.text,/Autre échange/);
 get('.observer-archive').click();assert.match(list.text,/Archive déjà lue/);
});


test('the Observatory lists resident text delivery without the words or a spoken conversation card',()=>{
 const rows=[{from:'a',to:'b',minute:601,kind:'sent',text:'Private conversation content'}];
 const {ui,get}=harness({onResidentTexts:()=>rows});
 ui.open();
 const panel=get('.observer-resident-texts'),list=get('.observer-resident-texts-list');
 panel.open=true;panel.listeners.toggle();
 assert.match(list.text,/Ari → Bao · message envoyé/);
 assert.doesNotMatch(list.text,/Private conversation/);
 assert.doesNotMatch(get('.observer-list').text,/message envoyé/);
 rows.unshift({from:'b',to:'a',minute:613,kind:'reply',text:'Private second line'});
 get('.observer-resident-texts-refresh').listeners.click();
 assert.match(list.text,/Bao → Ari · réponse envoyée/);
 assert.match(list.text,/Ari → Bao · message envoyé/);
 assert.match(list.text,/10:13/);
 assert.match(list.text,/10:01/);
 assert.doesNotMatch(list.text,/Private/);
});

test('a distant local fallback needs actual witnesses and stops when the passage is lost',()=>{
 const people=['ines','vega'].map((id,i)=>({id,name:id,x:1+i,z:0,energy:80,hunger:20,toilet:15,social:50,route:[],plan:{kind:'leisure',place:'cafe',key:id+'-pause'}}));
 let open=false,checks=0,lines=[];
 const sim=createNeighbourLife({residents:people,groundedOnly:true,purposefulSpeech:true,realTime:true,allowDistantSpeech:true,
  autonomousPublicTalk:p=>p==='cafe',distantTalkWitness:()=>{checks++;return open;},generatePublicSocial:()=>null,
  onHeardLine:e=>{lines.push(e.text);open=false;}});
 const tick=t=>sim.advance({time:t,minute:600+t/60,visibleRoom:'gare:gare',visibleActors:[],locate:()=>({type:'venue',buildingId:'cafe',venueId:'cafe'})});
 let t=0;for(;t<1800;t++)tick(t);
 assert.equal(lines.length,0);
 assert.ok(checks>0);
 open=true;
 for(;t<3600;t++)tick(t);
 assert.equal(lines.length,1);
 assert.ok(!sim.archive().rows.some(r=>r.outcome==='complete'&&r.lines.length>1));
});

test('the archive counts training separately from spoken social exchanges',()=>{
 const training={events:()=>[{minute:105,mentorId:'a',npc:'b',subject:'Finition',transcript:[{speakerId:'a',stage:'practice',text:'Pose le joint ici.'}]}]};
 const {ui,get}=harness({initialRows:[resolved('Tu reviens demain ?')],training});
 ui.open();
 assert.match(get('.observer-count').text,/^1 échange · 1 formation · 2 entrées en tout$/);
 const kind=get('#obsKind');kind.value='lesson';kind.listeners.change();
 assert.match(get('.observer-count').text,/^0 échanges · 1 formation/);
 assert.match(get('.observer-list').text,/Pose le joint ici/);
});

test('standalone thought export names the moment rather than an exchange and omits unrelated context',async()=>{
 const solo={people:['a'],minute:88,outcome:'thought',place:'cafe',lines:[],thoughts:[['a','Une pause fait du bien.'],['b','Pensée d’un autre.']],
  context:[{id:'a',kind:'leisure',detail:'près de la fenêtre'},{id:'b',kind:'work',detail:'Contexte d’un autre'}]};
 const {ui,get}=harness({initialRows:[solo],defaultView:true,spokenOnly:true,thoughtView:true});
 ui.open();get('.observer-solo-thoughts').click();
 let blob;const oldCreate=URL.createObjectURL,oldTimer=globalThis.setTimeout;
 URL.createObjectURL=b=>{blob=b;return 'blob:thought-test';};globalThis.setTimeout=()=>0;
 try{get('.observer-export').click();}finally{URL.createObjectURL=oldCreate;globalThis.setTimeout=oldTimer;}
 assert.equal(document.body.children.at(-1).download,'neon-horizon-pensees.txt');
 const txt=await blob.text();
 assert.match(txt,/À ce moment-là\nAri : En temps libre · près de la fenêtre/);
 assert.match(txt,/Une pause fait du bien/);
 assert.doesNotMatch(txt,/Au début de l’échange|Contexte d’un autre|Pensée d’un autre/);
});
