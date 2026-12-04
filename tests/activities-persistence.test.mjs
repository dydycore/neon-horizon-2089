import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createActivities,createCircuit,toggleCircuit,QUIZ} from '../public/activities.js';

class NodeStub {
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.dataset={};this.style={};this.open=false;this.hidden=false;this._text='';this.events={};this.classList={add(){},remove(){},toggle(){}};}
 set textContent(s){this._text=String(s);this.children=[];}get textContent(){return this._text+this.children.map(n=>n.textContent||'').join('');}
 append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n);}}replaceChildren(...nodes){this._text='';this.children=[];this.append(...nodes);}after(n){this.parent?.append(n);}
 setAttribute(k,v){this.attrs[k]=String(v);}addEventListener(k,fn){this.events[k]=fn;}showModal(){this.open=true;}close(){this.open=false;this.events.close?.();}
}
const descendants=node=>[node,...node.children.flatMap(descendants)];
const buttons=node=>descendants(node).filter(n=>n.tagName==='BUTTON');
const findButton=(node,label)=>buttons(node).find(n=>n.textContent===label);
function click(node,label){const button=findButton(node,label);assert.ok(button,'button '+label);assert.ok(!button.disabled,'enabled '+label);button.onclick();return button;}
function activityFixture(saved){
 let panel=new NodeStub('div'),writes=[],toasts=[],activities;
 activities=createActivities({show(title){panel=new NodeStub('div');const h=new NodeStub('h2');h.textContent=title;panel.append(h);return panel;},el(tag,text,cls){const node=new NodeStub(tag);if(text)node.textContent=text;node.className=cls||'';return node;},button(title,fn){const node=new NodeStub('button');node.textContent=title;node.onclick=fn;return node;},save(){writes.push(JSON.parse(JSON.stringify(activities.snapshot())));},toast:message=>toasts.push(message)},saved);
 return {activities,get panel(){return panel;},writes,toasts,open:venue=>activities.open(venue),click(label){return click(panel,label);},reload(){return activityFixture(writes.at(-1)??saved);}};
}
const roundtrip=value=>JSON.parse(JSON.stringify(value));
function resume(f,venue){f.open(venue);f.click('Reprendre');}
function solveCircuit(f){
 const board=f.activities.snapshot().attempts.circuit.board;
 let solution;
 for(let mask=0;mask<512;mask++){let next=[...board];for(let i=0;i<9;i++)if(mask&(1<<i))next=toggleCircuit(next,i);if(next.every(x=>!x)){solution=mask;break;}}
 assert.notEqual(solution,undefined);
 for(let i=0;i<9;i++)if(solution&(1<<i)){const current=f.activities.snapshot().attempts.circuit.board;f.click(`${i+1} · ${current[i]?'allumé':'éteint'}`);}
}

test('v1 completion records migrate without reset, and snapshots cannot mutate live attempts',()=>{
 const legacy={version:1,completed:{panier:7,circuit:3,ecole:1,bibliotheque:2,custom_visit:1}},f=activityFixture(legacy);
 assert.equal(f.activities.snapshot().version,2);assert.deepEqual(f.activities.completed,legacy.completed);assert.deepEqual(f.activities.snapshot().attempts,{});
 f.open('epicerie');f.click('Lentilles des serres');const snap=f.activities.snapshot();snap.attempts.panier.selected.push('soupe');snap.completed.panier=99;f.activities.completed.panier=100;
 assert.deepEqual(f.activities.snapshot().attempts.panier.selected,['lentilles']);assert.equal(f.activities.completed.panier,7);assert.deepEqual(legacy.completed,{panier:7,circuit:3,ecole:1,bibliotheque:2,custom_visit:1});assert.match(f.panel.textContent,/Panier équilibré : 7/);
});

test('basket selection saves on every change, resumes explicitly, and finishes exactly once',()=>{
 let f=activityFixture();f.open('epicerie');f.click('Lentilles des serres');f.click('Pain aux céréales');const before=roundtrip(f.activities.snapshot());
 f.open('epicerie');assert.match(f.panel.textContent,/Reprendre votre activité/);assert.deepEqual(f.activities.snapshot(),before);assert.ok(!findButton(f.panel,'Lentilles des serres'));f.click('Reprendre');assert.ok(findButton(f.panel,'✓ Lentilles des serres'));
 f=f.reload();f.open('marche');assert.match(f.panel.textContent,/8\/12 points/);f.click('Reprendre');f.click('Soupe de légumes');const validate=findButton(f.panel,'Valider ce panier');validate.onclick();validate.onclick();assert.equal(f.activities.completed.panier,1);assert.match(f.panel.textContent,/Panier réussi/);assert.equal(f.activities.snapshot().attempts.panier.status,'completed');
 f=f.reload();f.open('epicerie');assert.ok(findButton(f.panel,'Voir le résultat'));f.click('Voir le résultat');assert.match(f.panel.textContent,/12\/12 points/);
});

test('restart is explicit and does not erase success or its last detailed result',()=>{
 const f=activityFixture({version:2,completed:{panier:4},attempts:{panier:{status:'completed',selected:['lentilles','fruits','soupe']}}});
 f.open('cafe');f.click('Recommencer');assert.deepEqual(f.activities.snapshot().attempts.panier,{status:'active',selected:[]});assert.equal(f.activities.completed.panier,4);assert.match(f.panel.textContent,/Dernier résultat : 10\/10 crédits fictifs · 13\/12 points/);
 const snap=f.activities.snapshot();snap.lastResults.panier.selected.length=0;assert.equal(f.activities.snapshot().lastResults.panier.selected.length,3);
});

test('repair board and move count survive reload and repeated result views do not win again',()=>{
 let f=activityFixture();f.open('atelier');let board=f.activities.snapshot().attempts.circuit.board;f.click(`3 · ${board[2]?'allumé':'éteint'}`);const saved=f.writes.at(-1);assert.equal(saved.attempts.circuit.moves,1);
 f=f.reload();f.open('electronique');assert.match(f.panel.textContent,/1 manipulation/);assert.deepEqual(f.activities.snapshot().attempts.circuit,saved.attempts.circuit);f.click('Reprendre');solveCircuit(f);assert.equal(f.activities.completed.circuit,1);assert.equal(f.activities.snapshot().attempts.circuit.status,'completed');
 const moves=f.activities.snapshot().attempts.circuit.moves;for(let i=0;i<3;i++){f=f.reload();f.open('atelier');f.click('Voir le résultat');assert.equal(f.activities.completed.circuit,1);assert.match(f.panel.textContent,/Circuit rétabli/);assert.equal(f.activities.snapshot().attempts.circuit.moves,moves);}
});

test('memory retains the exact sequence, input, failure screen, and a single final success',()=>{
 const symbols=['◈ Ambre','● Jade','▲ Azur','■ Rose'];let f=activityFixture();f.open('jeux');const sequence=f.activities.snapshot().attempts.memoire.sequence;f.click('J’ai mémorisé');f.click(symbols[sequence[0]]);f=f.reload();resume(f,'sport');assert.deepEqual(f.activities.snapshot().attempts.memoire.input,[sequence[0]]);
 f.click(symbols[(sequence[1]+1)%4]);f=f.reload();resume(f,'jeux');assert.match(f.panel.textContent,/Le signal a changé/);assert.deepEqual(f.activities.snapshot().attempts.memoire.sequence,sequence);f.click('Réessayer');f.click('J’ai mémorisé');
 for(const symbol of sequence)f.click(symbols[symbol]);assert.equal(f.activities.completed.memoire,1);f=f.reload();f.open('jeux');f.click('Voir le résultat');assert.equal(f.activities.completed.memoire,1);assert.match(f.panel.textContent,/4\/4 signaux/);
});

test('quiz saves answers and feedback so closing after an answer cannot add it twice',()=>{
 let f=activityFixture();f.open('ecole');const first=findButton(f.panel,QUIZ[0].answers[0]);first.onclick();first.onclick();assert.deepEqual(f.activities.snapshot().attempts.ecole.answers,[0]);assert.match(f.panel.textContent,/Une autre piste/);
 f=f.reload();resume(f,'ecole');assert.match(f.panel.textContent,new RegExp(QUIZ[0].why.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));f.click('Continuer');
 for(let index=1;index<QUIZ.length;index++){f.click(QUIZ[index].answers[QUIZ[index].correct]);if(index===QUIZ.length-1){f=f.reload();resume(f,'ecole');}f.click('Continuer');}
 assert.equal(f.activities.completed.ecole,1);assert.match(f.panel.textContent,/3\/4 réponses justes/);assert.ok(f.panel.textContent.includes(QUIZ[0].question));assert.ok(f.panel.textContent.includes(QUIZ[0].answers[0]));
 f=f.reload();f.open('ecole');f.click('Voir le résultat');assert.equal(f.activities.completed.ecole,1);f.click('Recommencer');assert.deepEqual(f.activities.snapshot().attempts.ecole.answers,[]);assert.match(f.panel.textContent,/Dernier résultat : 4\/4 questions répondues · 3\/4 réponses justes/);
});

test('music saves its motif silently and replaying a resumed result never awards another completion',()=>{
 const previousAudio=globalThis.AudioContext,previousTimeout=globalThis.setTimeout;let contexts=0,oscillators=0;const callbacks=[];
 globalThis.setTimeout=fn=>{callbacks.push(fn);return 1;};globalThis.AudioContext=class {state='running';currentTime=0;destination={};constructor(){contexts++;}createOscillator(){oscillators++;return {frequency:{value:0},connect(){},start(){},stop(){}};}createGain(){return {gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}close(){return Promise.resolve();}};
 try{
  let f=activityFixture();f.open('musique');f.click('2 · silence');f.click('7 · silence');const motif=f.activities.snapshot().attempts.musique.notes;f=f.reload();resume(f,'club_resonance');assert.equal(contexts,0);assert.deepEqual(f.activities.snapshot().attempts.musique.notes,motif);f.click('Écouter le motif');assert.equal(contexts,1);assert.equal(oscillators,2);assert.equal(f.activities.completed.musique,1);callbacks.shift()();
  f=f.reload();f.open('musique');f.click('Voir le résultat');assert.equal(contexts,1);assert.match(f.panel.textContent,/Motif conservé/);f.click('Écouter le motif');assert.equal(contexts,2);assert.equal(f.activities.completed.musique,1);assert.deepEqual(f.activities.snapshot().attempts.musique.notes,motif);callbacks.shift()();
 }finally{globalThis.AudioContext=previousAudio;globalThis.setTimeout=previousTimeout;}
});

test('unavailable or denied audio keeps notes saved and never counts a success',async()=>{
 const previousAudio=globalThis.AudioContext,previousWebkit=globalThis.webkitAudioContext;
 try{
  globalThis.AudioContext=undefined;globalThis.webkitAudioContext=undefined;const f=activityFixture();f.open('musique');f.click('1 · silence');f.click('Écouter le motif');assert.equal(f.activities.completed.musique,undefined);assert.match(f.toasts.at(-1),/reste sauvegardé/);
  globalThis.AudioContext=class {state='suspended';resume(){return Promise.reject(new Error('not allowed'));}close(){return Promise.resolve();}};f.click('Écouter le motif');await Promise.resolve();await Promise.resolve();assert.equal(f.activities.completed.musique,undefined);assert.equal(f.activities.snapshot().attempts.musique.notes[0],true);assert.match(f.toasts.at(-1),/n’a pas pu démarrer/);
 }finally{globalThis.AudioContext=previousAudio;globalThis.webkitAudioContext=previousWebkit;}
});

test('stale controls cannot modify replacement attempts or repeat visit completions',()=>{
 const f=activityFixture();f.open('epicerie');const old=findButton(f.panel,'Lentilles des serres');f.open('epicerie');f.click('Recommencer');const before=f.activities.snapshot();old.onclick();assert.deepEqual(f.activities.snapshot(),before);
 f.open('bibliotheque');const reading=findButton(f.panel,'Fragment 1');reading.onclick();reading.onclick();assert.equal(f.activities.completed.bibliotheque,1);assert.match(f.panel.textContent,/Fragments lus : 1/);
});

test('attempt schema is bounded and rejects malformed or inconsistent save data',()=>{
 const f=activityFixture({version:2,completed:{panier:5,memoire:NaN,circuit:1e30,ecole:-1},sequenceSeed:Infinity,attempts:{panier:{status:'completed',selected:['eau']},circuit:{status:'active',board:Array(9).fill(false),moves:100},memoire:{status:'active',sequence:[0,1,2,3],input:[1],phase:'input'},ecole:{status:'completed',answers:[1],phase:'completed'},musique:{status:'active',notes:Array(10000).fill(true)},injected:{status:'active'}},lastResults:{ecole:{status:'active',answers:[],phase:'question'}}});
 const snap=f.activities.snapshot();assert.deepEqual(snap.attempts,{});assert.deepEqual(snap.lastResults,{});assert.deepEqual(snap.completed,{panier:5,circuit:999,ecole:0});assert.equal(snap.sequenceSeed,0);f.open('epicerie');assert.deepEqual(f.activities.snapshot().attempts.panier.selected,[]);assert.equal(f.activities.completed.panier,5);
 const massive=activityFixture({version:2,completed:Object.fromEntries(Array.from({length:1000},(_,i)=>['old_'+i,1]))});assert.ok(Object.keys(massive.activities.completed).length<=64);for(let i=0;i<100;i++)massive.open('unknown_'+i);assert.ok(Object.keys(massive.activities.snapshot().attempts).length<=5);
 const valid=activityFixture({version:2,attempts:{circuit:{status:'active',board:createCircuit(4),moves:1e20},memoire:{status:'completed',sequence:[1,2,3,0],input:[1,2,3,0],phase:'completed'}}});assert.equal(valid.activities.snapshot().attempts.circuit.moves,9999);assert.equal(valid.activities.snapshot().attempts.memoire.status,'completed');
});

test('venue status is pure, maps invitation venues and carries visible progress without economy writes',async()=>{
 const f=activityFixture();const initial=f.activities.snapshot();assert.deepEqual(f.activities.getVenueActivityStatus('atelier_reversible'),{type:'circuit',label:'Circuit réparé',completed:0,state:'idle'});assert.deepEqual(f.activities.snapshot(),initial);assert.equal(f.writes.length,0);
 f.open('musique');const before=f.activities.snapshot(),writes=f.writes.length;const status=f.activities.getVenueActivityStatus('club_resonance');assert.equal(status.state,'active');assert.equal(status.completed,0);assert.match(status.label,/À reprendre/);status.completed=100;assert.deepEqual(f.activities.snapshot(),before);assert.equal(f.writes.length,writes);
 const source=await readFile(new URL('../public/activities.js',import.meta.url),'utf8');assert.ok(!/fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|applySurvivalAction/.test(source));
});

import {characters} from '../characters.mjs';
import {PLACES,createLifeSimulation} from '../simulation.mjs';
function domFixture(){const body=new NodeStub('body'),map=new Map();for(const [selector,tag]of [['#hud','section'],['.objective','aside'],['.district','div'],['#mapCanvas','canvas'],['#help','dialog'],['#coords','small'],['#map','dialog']]){const n=new NodeStub(tag);body.append(n);map.set(selector,n);}return {body,hidden:false,createElement:tag=>new NodeStub(tag),querySelector(sel){if(map.has(sel))return map.get(sel);return this.querySelectorAll(sel)[0]||null;},querySelectorAll(sel){const nodes=descendants(body);if(sel==='dialog[open]')return nodes.filter(n=>n.tagName==='DIALOG'&&n.open);if(sel.startsWith('#'))return nodes.filter(n=>n.id===sel.slice(1));return [];}};}
let explorationSource=await readFile(new URL('../public/exploration.js',import.meta.url),'utf8');
for(const [name,path]of Object.entries({'city-directory':'public/city-directory.js','resident-availability':'public/resident-availability.js','scene-focus':'public/scene-focus.js',interiors:'interiors.mjs',campaign:'campaign.mjs',models:'public/models.js',activities:'public/activities.js',relationships:'relationships.mjs',survival:'public/survival.js','interior-motion':'public/interior-motion.js','street-spaces':'public/street-spaces.js','player-held-object':'public/player-held-object.js','player-luggage':'public/player-luggage.js','player-seating':'public/player-seating.js','street-transitions':'public/street-transitions.js',experiences:'experiences.mjs','narrative-world':'narrative-world.mjs','world-consequences':'world-consequences.mjs','player-dossier':'public/player-dossier.js'}))explorationSource=explorationSource.replaceAll("'/"+name+".js'",JSON.stringify(new URL('../'+path,import.meta.url).href));
const {createExploration}=await import('data:text/javascript;base64,'+Buffer.from(explorationSource).toString('base64'));
function explorationFixture(saved){
 const oldDocument=globalThis.document;globalThis.document=domFixture();const toasts=[],writes=[],sim=createLifeSimulation(characters,null,1000),statuses=new Map();let explore;
 const buildings=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18){if(z===-32)continue;for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});}buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const closed=id=>({venueId:id,status:'closed',deskOpen:false,label:'Guichet fermé.',staffPresentIds:[],staffBusyIds:[],staffExpectedIds:[],staffArrivingIds:[],hours:'08 h 00–20 h 00',alwaysAvailable:[]});
 const host={buildings,residents:sim.residents,places:PLACES,player:{x:0,z:20,yaw:0,pitch:0},toast:message=>toasts.push(message),save:()=>{if(explore)writes.push(roundtrip(explore.snapshot()));},closeChat(){},clearInput(){},getRelationship:()=>({apartmentInvited:false}),canVisitVenue:()=>false,buildGeometry:()=>[],setGeometry(){},getLifeClock:()=>({minute:sim.minute,speed:sim.speed,paused:sim.paused}),getServiceState:id=>statuses.get(id)||closed(id),getPresentationDelta:()=>.05,advanceLifeMinutes:minutes=>{sim.minute+=minutes;return minutes;}};
 explore=createExploration(host,saved);const panel=()=>globalThis.document.querySelector('#exploration');
 return {explore,host,sim,toasts,writes,get panel(){return panel();},control(label){const button=buttons(panel()).find(b=>b.children[0]?.textContent===label||b.textContent===label);assert.ok(button,'control '+label);return button;},click(label){this.control(label).onclick();},enter(id){assert.equal(explore.enter(explore.catalog.venueBuilding[id],{type:'venue',venueId:id}),true);},open(id){const n=sim.residents.find(n=>n.id==='tao');n.plan={kind:'work',place:id,key:'activities-test'};n.route=[];n.walking=false;n.held=false;statuses.set(id,{...closed(id),status:'open',deskOpen:true,label:'Accueil ouvert.',staffPresentIds:['tao']});},closeService(id){statuses.set(id,closed(id));},openActivity(){explore.openNeeds();this.click('Loisirs du lieu');},dispose(){globalThis.document=oldDocument;}};
}

test('real exploration keeps a basket across window dismissal, service closing, moving rooms and reload',()=>{
 let f=explorationFixture();let saved;
 try{
  f.open('epicerie');f.enter('epicerie');const economy=roundtrip(f.explore.snapshot().survival);f.openActivity();f.click('Lentilles des serres');f.click('Pain aux céréales');const attempt=roundtrip(f.explore.snapshot().activities);
  f.panel.close();f.openActivity();assert.match(f.panel.textContent,/Reprendre votre activité/);assert.deepEqual(f.explore.snapshot().activities,attempt);f.click('Reprendre');
  const staleService=f.control('Soupe de légumes');f.closeService('epicerie');staleService.onclick();assert.match(f.toasts.at(-1),/Guichet fermé/);assert.deepEqual(f.explore.snapshot().activities,attempt);
  f.open('epicerie');f.openActivity();f.click('Reprendre');const staleRoom=f.control('Soupe de légumes');f.enter('hopital');staleRoom.onclick();assert.match(f.toasts.at(-1),/lieu où vous l’avez ouverte/);assert.deepEqual(f.explore.snapshot().activities,attempt);
  f.enter('epicerie');f.openActivity();f.click('Reprendre');assert.ok(f.control('✓ Lentilles des serres'));assert.deepEqual(f.explore.snapshot().survival,economy);saved=f.writes.at(-1);assert.deepEqual(saved.activities.attempts.panier.selected,['lentilles','pain']);
 }finally{f.dispose();}
 f=explorationFixture(saved);
 try{
  f.open('epicerie');f.enter('epicerie');f.openActivity();assert.match(f.panel.textContent,/Reprendre votre activité/);f.click('Reprendre');f.click('Soupe de légumes');const validate=f.control('Valider ce panier');validate.onclick();validate.onclick();assert.equal(f.explore.snapshot().activities.completed.panier,1);assert.deepEqual(f.explore.snapshot().survival,saved.survival);
 }finally{f.dispose();}
});

test('a delayed sound start cannot complete a replaced music attempt',async()=>{
 const previousAudio=globalThis.AudioContext;let resolve,closed=0,oscillators=0;
 globalThis.AudioContext=class {state='suspended';resume(){return new Promise(done=>{resolve=done;});}close(){closed++;return Promise.resolve();}createOscillator(){oscillators++;throw new Error('must not play a replaced attempt');}};
 try{
  const f=activityFixture();f.open('musique');f.click('1 · silence');f.click('Écouter le motif');f.click('Nouveau motif');resolve();await Promise.resolve();await Promise.resolve();assert.equal(oscillators,0);assert.equal(closed,1);assert.equal(f.activities.completed.musique,undefined);assert.deepEqual(f.activities.snapshot().attempts.musique.notes,Array(8).fill(false));
 }finally{globalThis.AudioContext=previousAudio;}
});

// Exercise the actual exploration snapshot, rather than a handcrafted transfer fixture.
test('real exploration exports and imports an unfinished activity with location and economy intact',async()=>{
 const {prepareSaveExport,parseSaveImport}=await import('../public/save-transfer.js');
 let f=explorationFixture(),saved;
 try{
  f.open('epicerie');f.enter('epicerie');f.openActivity();f.click('Lentilles des serres');f.click('Pain aux céréales');
  const exploration=roundtrip(f.explore.snapshot());
  const save={...createLifeSimulation(characters,null,1000).snapshot(1000),clues:[],seen:[],knowledge:{},exploration};
  const exported=prepareSaveExport(save,{exportedAt:1000});
  const imported=parseSaveImport(exported.text,{fileName:exported.filename,fileType:exported.mimeType,fileSize:new TextEncoder().encode(exported.text).length});
  assert.deepEqual(imported.save.exploration,exploration);
  assert.deepEqual(save.exploration,exploration,'export must not mutate the running game');
  saved=imported.save.exploration;
 }finally{f.dispose();}
 f=explorationFixture(saved);
 try{
  f.open('epicerie');f.explore.restoreLocation();
  assert.equal(f.explore.current.venueId,'epicerie');
  assert.deepEqual(f.explore.snapshot().survival,saved.survival);
  assert.deepEqual(f.explore.snapshot().activities,saved.activities);
  f.openActivity();f.click('Reprendre');assert.ok(f.control('✓ Lentilles des serres'));assert.ok(f.control('✓ Pain aux céréales'));
  f.click('Soupe de légumes');f.click('Valider ce panier');
  assert.equal(f.explore.snapshot().activities.completed.panier,1);
 }finally{f.dispose();}
});

test('real repeatable UI records only present witnesses, rejects stale completion, and reloads exported memories',async()=>{
 const {prepareSaveExport,parseSaveImport}=await import('../public/save-transfer.js');
 let f=explorationFixture(),saved;
 try{
  f.open('atelier');f.enter('atelier');f.sim.paused=false;
  Object.assign(f.host.player,{x:-3.2,z:5.1});
  for(let frame=0;frame<1600;frame++)f.explore.visibleResidents();
  const people=f.explore.visibleResidents();
  assert.ok(people.some(n=>n.id==='tao'&&n.motionPhase==='active'),'assigned workshop resident really reached a station');
  f.explore.openRepeatable('sort_parts');
  f.click('Lire les étiquettes des bacs');for(let frame=0;frame<1600;frame++)f.explore.visibleResidents();
  f.click('Séparer métal et pièces fragiles');for(let frame=0;frame<1600;frame++)f.explore.visibleResidents();
  const stale=f.control('Compter et remettre le lot · +6 crédits'),before=f.explore.snapshot().survival.credits;
  stale.onclick();
  const completed=roundtrip(f.explore.snapshot());
  assert.equal(completed.survival.repeatableProgress.sort_parts.completedCount,1);
  assert.equal(completed.survival.credits,before+6);
  assert.equal(completed.experiences.journal.length,1);
  assert.ok(completed.experiences.journal[0].witnessIds.includes('tao'),'nearby active witness remembers the real completion');
  assert.equal(completed.experiences.npcs.tao.memories.length,1);
  assert.deepEqual(Object.keys(f.explore.experiencePayload('tao').npcs),['tao']);
  assert.deepEqual(f.explore.experiencePayload('nova').npcs,{});
  stale.onclick();assert.deepEqual(f.explore.snapshot(),completed,'stale double click cannot duplicate rewards or memories');
  const save={...f.sim.snapshot(1000),clues:[],seen:[],knowledge:{},exploration:completed};
  saved=parseSaveImport(prepareSaveExport(save,{exportedAt:1000}).text).save.exploration;
  assert.deepEqual(saved,completed);
 }finally{f.dispose();}
 f=explorationFixture(saved);
 try{
  f.explore.restoreLocation();
  assert.deepEqual(f.explore.snapshot().experiences,saved.experiences);
  assert.deepEqual(f.explore.snapshot().survival.repeatableProgress,saved.survival.repeatableProgress);
  assert.deepEqual(f.explore.experiencePayload('tao').npcs.tao,saved.experiences.npcs.tao);
 }finally{f.dispose();}
});

import {NARRATIVE_POINTS} from '../narrative-world.mjs';
test('notebook UI requires the actual location, persists observations and never shares other notes',()=>{
 let f=explorationFixture(),saved;
 try{
  const point=NARRATIVE_POINTS.find(p=>p.id==='nw_pause');
  assert.equal(f.explore.observe(point),false);assert.deepEqual(f.explore.snapshot().narrative.inspected,[]);
  f.enter('cafe');Object.assign(f.host.player,{x:-6,z:-8});assert.equal(f.explore.observe(point),false);
  Object.assign(f.host.player,{x:point.interiorAnchor.x-2,z:point.interiorAnchor.z});
  assert.equal(f.explore.observe(point),true);assert.match(f.panel.textContent,/Le voyant barré/);
  f.click('Préférer parler sans enregistrement des voix');
  const shade=NARRATIVE_POINTS.find(p=>p.id==='nw_shade');f.enter('jardin');Object.assign(f.host.player,{x:shade.interiorAnchor.x-2,z:shade.interiorAnchor.z});f.explore.observe(shade);
  f.click('Préparer pour Iris seule une demande de chemin ombragé');
  assert.equal(f.explore.narrativePayload('nova'),undefined);assert.equal(f.explore.narrativePayload('orion'),undefined);
  assert.deepEqual(f.explore.narrativePayload('iris').inspected,['nw_pause','nw_shade']);
  saved=roundtrip(f.explore.snapshot());
 }finally{f.dispose();}
 f=explorationFixture(saved);try{assert.deepEqual(f.explore.snapshot().narrative.inspected,saved.narrative.inspected);assert.deepEqual(f.explore.snapshot().narrative.choices,saved.narrative.choices);f.explore.openNotebook();assert.match(f.panel.textContent,/pas encore répondu/);}finally{f.dispose();}
});

test('every narrative lectern has a reachable nearby standing point in its real room',()=>{const f=explorationFixture();try{for(const point of NARRATIVE_POINTS){f.enter(point.venueId);const a=point.interiorAnchor;assert.equal(f.explore.canMove(a.x,a.z+1.2),true,point.id+' approach');}}finally{f.dispose();}});

test('canonical campaign choices refresh visible consequences and grant one persistent souvenir',()=>{let f=explorationFixture(),saved;try{
 for(let guard=0;f.explore.snapshot().campaign.stage<5&&guard<50;guard++){const view=f.explore.campaignView,goal=view.objectives.find(o=>!o.done),action=goal?.pointId?{type:'inspect',pointId:goal.pointId}:{type:'choose',choiceId:view.actions.find(a=>['trace_local'].includes(a.id))?.id};f.explore.campaignEvent(action);}
 assert.equal(f.explore.snapshot().campaign.stage,5);f.enter('jardin');f.explore.campaignEvent({type:'inspect',pointId:'wild_plot'});assert.equal(f.explore.worldConsequences.gardenPlot,'unchanged');f.explore.campaignEvent({type:'choose',choiceId:'make_mosaic'});assert.equal(f.explore.worldConsequences.gardenPlot,'mosaic');
 f.explore.campaignEvent({type:'inspect',pointId:'travel_keepsake'});const before=f.explore.snapshot().survival.credits;f.explore.campaignEvent({type:'choose',choiceId:'carry_cup'});assert.equal(f.explore.snapshot().survival.inventory.souvenir_bol,1);assert.equal(f.explore.snapshot().survival.credits,before);
 f.explore.openNeeds();assert.match(f.panel.textContent,/Petit bol de réemploi/);assert.doesNotMatch(f.panel.textContent,/Vendre.*Petit bol/);saved=roundtrip(f.explore.snapshot());
 f.explore.campaignEvent({type:'choose',choiceId:'carry_thread'});assert.equal(f.explore.snapshot().survival.inventory.souvenir_bol,1);assert.equal(f.explore.snapshot().survival.inventory.souvenir_fil,0);
 }finally{f.dispose();}f=explorationFixture(saved);try{assert.equal(f.explore.worldConsequences.gardenPlot,'mosaic');assert.equal(f.explore.snapshot().survival.inventory.souvenir_bol,1);assert.equal(f.explore.snapshot().survival.credits,saved.survival.credits);}finally{f.dispose();}});
