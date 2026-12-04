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
function harness({onProfile,thoughts,initialRows,training,onThoughts,externalSource,defaultView,spokenOnly}={}){
 const elements=new Map(),dialog=new Node();
 dialog.querySelector=s=>{if(!elements.has(s))elements.set(s,new Node());return elements.get(s);};
 const row=(sentence,minute=100,place='street')=>({people:['a','b'],place,minute,outcome:'active',lines:[['a',sentence]]});
 let clock='Jour 1',reads=0,rows=initialRows||[row('Première phrase')],version=1,omitted=0;
 if(thoughts)rows[0].thoughts=thoughts;
 globalThis.document={createElement:()=>new Node(),createTextNode:s=>s,body:new Node()};
 const ui=buildCityObserver({dialog,training,defaultView,spokenOnly,people:[{id:'a',name:'Ari'},{id:'b',name:'Bao'}],places:{cafe:{name:'Café'}},onGo:()=>{},onProfile,onThoughts,clock:()=>clock,source:externalSource||{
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
  assert.equal(get('#obsKind').value,'openai-talk');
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
 ];
 const before=structuredClone(source),{ui,get}=harness({initialRows:source,defaultView:true,spokenOnly:true});
 ui.open();const list=get('.observer-list');
 assert.match(list.text,/concert public/);assert.doesNotMatch(list.text,/indigo|ambre|Encore en train/);
 get('.observer-archive').click();assert.doesNotMatch(list.text,/indigo|ambre|Encore en train/);
 const query=get('#obsSearch'); query.value='ambre';query.listeners.input();assert.match(list.text,/Aucun échange/);
 query.value='';query.listeners.input();
 let blob;const real=URL.createObjectURL,timer=globalThis.setTimeout;URL.createObjectURL=b=>{blob=b;return 'blob:test';};globalThis.setTimeout=()=>0;
 try{get('.observer-export').click();}finally{URL.createObjectURL=real;globalThis.setTimeout=timer;}
 const out=await blob.text();assert.match(out,/concert public/);assert.doesNotMatch(out,/indigo|ambre|Encore en train/);
 assert.deepEqual(source,before);
});
