import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourLife,socialScene,SOCIAL_MAX_BUBBLES,validSocialLog} from '../public/neighbour-life.js';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
import {createLifeSimulation,PLACES} from '../simulation.mjs';
import {buildInteriorCatalog,residentInterior} from '../interiors.mjs';
import {characters} from '../characters.mjs';

const actor=(id,x,props={})=>({id,x,z:0,personality:'calme',energy:75,hunger:32,plan:{kind:'social',key:'test'},...props});
const advance=(world,t,{minute=1000+t*2,locate=()=>null,paused=false}={})=>world.advance({time:t,minute,locate,paused});
const watch=(world,t,visible,room='street')=>world.view({time:t,room,visible,observer:{x:0,z:0}});

test('two independent nearby exchanges alternate voices; a third never floods the overlay',()=>{
 const cast=[actor('nova',0),actor('jade',1),actor('finn',-2),actor('iris',-3),actor('tao',.7),actor('oscar',.5)];
 const world=createNeighbourLife({residents:cast});
 advance(world,0);
 const first=watch(world,0,cast);assert.equal(first.length,SOCIAL_MAX_BUBBLES);
 assert.equal(new Set(first.flatMap(l=>[l.speakerId,l.listenerId])).size,4);
 for(let t=.5;t<24;t+=.5){
  advance(world,t);
  for(const line of watch(world,t,cast))assert.ok(line.text.length<=165);
 }
 assert.ok(world.snapshot().ties.length>=2);
});

test('diagnoses and remembers interruptions without altering the actors or transferring private text',()=>{
 const a=actor('nova',0,{hunger:94,playerHistory:['Private player information']});
 const b=actor('jade',1);
 const cast=[a,b],before=structuredClone(cast),world=createNeighbourLife({residents:cast});
 for(let t=0;t<=14;t+=.5)advance(world,t);
 assert.deepEqual(cast,before);
 assert.equal(world.snapshot().ties[0][2],0,'a polite refusal does not deepen the tie');
 const save=world.snapshot(),resumed=createNeighbourLife({residents:cast,saved:save});
 assert.deepEqual(resumed.snapshot(),save);
 assert.deepEqual(watch(resumed,15,cast),[]);
 assert.doesNotMatch(JSON.stringify(save),/playerHistory|Private player/);
});

test('same room required, no bubbles during transitions or when partner has left, no replay after reload',()=>{
 const cast=[actor('nova',0),actor('jade',1)];
 const world=createNeighbourLife({residents:cast});
 const cafe={type:'venue',buildingId:'b1',venueId:'cafe'};
 const park={type:'venue',buildingId:'b2',venueId:'cafe'};
 const room=socialScene(cafe);
 advance(world,0,{locate:n=>n.id==='nova'?cafe:park});
 assert.deepEqual(watch(world,0,cast,room),[]);
 advance(world,1,{locate:()=>cafe});
 assert.ok(watch(world,1,cast,room).length);
 assert.deepEqual(watch(world,1,cast,'street'),[]);
 assert.deepEqual(watch(world,1,[cast[0]],room),[]);
 assert.deepEqual(watch(world,1,[{...cast[0],motionPhase:'leaving'},cast[1]],room),[]);
 assert.deepEqual(watch(world,1,[{...cast[0],x:20},cast[1]],room),[]);
 cast[1].held=true;
 assert.deepEqual(watch(world,1.05,cast,room),[]);
 advance(world,2,{locate:()=>cafe});
 assert.deepEqual(world.snapshot().ties,[]);
 assert.equal(socialScene({type:'apartment',buildingId:'b1'}),null);
});

test('private apartments are not social venues, pausing and resuming does not advance an exchange',()=>{
 const cast=[actor('nova',0),actor('jade',1)];
 const world=createNeighbourLife({residents:cast});
 advance(world,0,{locate:()=>({type:'apartment',buildingId:'b1'})});
 assert.deepEqual(watch(world,0,cast),[]);
 advance(world,1);
 const first=watch(world,1,cast)[0];
 advance(world,2,{paused:true});advance(world,7,{paused:true});
 assert.deepEqual(watch(world,7,cast),[]);
 advance(world,8);
 assert.equal(watch(world,8,cast)[0]?.key,first.key);
});

test('a full day of real routines evolves neighbourhood relations without a player or any changed schedule',()=>{
 const buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18){
  if(z===-32)continue;
  for(const [x,w,d,h] of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 }
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const life=createLifeSimulation(characters),control=createLifeSimulation(characters);
 const catalog=buildInteriorCatalog(buildings,life.residents,PLACES);
 const world=createNeighbourLife({residents:life.residents});
 let streetLines=0;
 for(let t=0;t<=720;t+=.5){
  if(t){life.advance(.5);control.advance(.5);}
  advance(world,t,{minute:life.minute,locate:n=>residentInterior(n,catalog)});
  if(t<45)streetLines+=world.view({time:t,room:'street',visible:life.residents.filter(n=>!residentInterior(n,catalog)),observer:{x:0,z:18}}).length;
 }
 const data=world.snapshot(),count=data.ties.reduce((n,row)=>n+row[1],0),distinct=new Set(data.ties.flatMap(row=>row[0].split(':')));
 assert.ok(count>=35, String(count));
 assert.ok(distinct.size>=30,String(distinct.size));
 assert.ok(streetLines>0,'early conversations near the spawn');
 assert.deepEqual(life.snapshot(12345),control.snapshot(12345));
 const download=prepareSaveExport({...life.snapshot(12345),neighbourLife:data});
 assert.deepEqual(parseSaveImport(download.text).save.neighbourLife,data);
 assert.throws(()=>prepareSaveExport({...life.snapshot(12345),neighbourLife:{version:1,ties:[['nova:unknown',1,1,1000]]}}),/Sauvegarde invalide/);
});


test('the caption shows the opener immediately and then keeps its actual answer beside it',()=>{
 const cast=[actor('nova',0),actor('jade',1)];
 const world=createNeighbourLife({residents:cast,storyDialogue:()=>({id:'signal:0',delta:1,lines:[
  {speakerId:'nova',listenerId:'jade',text:'Tu as le relevé du quai 3 ?'},
  {speakerId:'jade',listenerId:'nova',text:'Oui, j’ai noté le dernier départ dessus.'},
  {speakerId:'nova',listenerId:'jade',text:'Parfait, je vérifie l’heure.'}]})});
 advance(world,0);
 assert.deepEqual(watch(world,0,cast)[0].exchange.map(l=>l.speakerId),['nova']);
 assert.deepEqual(world.archive().rows,[]);
 for(let t=.5;t<=2;t+=.5)advance(world,t);
 const caption=watch(world,2,cast)[0],pair=caption.exchange;
 assert.match(caption.eventId,/^nh-/);
 assert.equal(caption.eventId,world.archive().rows[0].eventId);
 assert.deepEqual(pair.map(({speakerId,text})=>[speakerId,text]),world.archive().rows[0].lines);
 assert.deepEqual(pair.map(l=>l.speakerId),['nova','jade']);
 assert.match(pair[1].text,/dernier départ/);
 for(let t=2.5;t<=8;t+=.5)advance(world,t);
 assert.deepEqual(watch(world,8,cast)[0].exchange.map(l=>l.speakerId),['jade','nova']);
 assert.equal(world.archive().rows[0].lines.length,3);
 assert.equal(watch(world,8,cast)[0].eventId,caption.eventId);
 const saved=world.snapshot(),mirror={...saved.log[0]},distinct={...mirror,eventId:'nh-100'};
 saved.log.push(mirror,distinct);
 const restored=createNeighbourLife({residents:cast,saved});
 assert.deepEqual(restored.archive().rows.map(row=>row.eventId),[caption.eventId,'nh-100']);
 assert.equal(restored.recordThought('nova','Je repense au relevé.',1002,'street'),true);
 assert.equal(restored.archive().rows.at(-1).eventId,'nh-101');
});

test('one-sided openings become a thought, including older saved transcripts, without advancing a relationship',()=>{
 const cast=[actor('nova',0),actor('jade',1)],world=createNeighbourLife({residents:cast});
 advance(world,0);
 cast[1].held=true;advance(world,1);
 const [row]=world.archive().rows;
 assert.equal(row.outcome,'thought');assert.deepEqual(row.lines,[]);assert.equal(row.thoughts.length,1);
 assert.deepEqual(world.snapshot().ties,[]);
 const legacy={version:1,ties:[],log:[{people:['nova','jade'],lines:[['nova','J’ai repensé au détour.']],minute:1000,place:'street',story:'',outcome:'interrupted'}]};
 assert.deepEqual(createNeighbourLife({residents:cast,saved:legacy}).archive().rows[0].thoughts,[['nova','J’ai repensé au détour.']]);
 assert.equal(createNeighbourLife({residents:cast,saved:legacy}).archive().rows[0].outcome,'thought');
});

test('unsaid monologues are logged for a person on their own, never as bubbles or while paused',()=>{
 const cast=[actor('nova',0)],thoughtFor=(n,other,{solo})=>solo?'Je rentrerai avant la pluie.':'Je vais demander.';
 const world=createNeighbourLife({residents:cast,thoughtFor});
 for(let t=0;t<=10;t+=.5)advance(world,t);
 for(let t=10.5;t<=15;t+=.5)advance(world,t,{paused:true});
 assert.deepEqual(world.archive().rows,[]);
 for(let t=15.5;t<=22;t+=.5)advance(world,t);
 const [row]=world.archive().rows;
 assert.deepEqual(row.people,['nova']);assert.deepEqual(row.thoughts,[['nova','Je rentrerai avant la pluie.']]);
 assert.equal(row.outcome,'thought');assert.deepEqual(row.lines,[]);assert.deepEqual(watch(world,22,cast),[]);
 assert.deepEqual(createNeighbourLife({residents:cast,saved:world.snapshot(),thoughtFor}).archive().rows,[row]);
 assert.equal(validSocialLog(row,id=>id==='nova'),true);
});

test('every actual spoken turn can have its own thought, and future turns are not archived early',()=>{
 const cast=[actor('nova',0),actor('jade',1)];
 const world=createNeighbourLife({residents:cast,thoughtFor:(n,other,{turn})=>n.id+' pense '+turn,
  storyDialogue:()=>({id:'signal:0',delta:1,lines:[
   {speakerId:'nova',listenerId:'jade',text:'Tu as vérifié la deuxième copie?'},
   {speakerId:'jade',listenerId:'nova',text:'Oui, elle est datée d’hier.'},
   {speakerId:'nova',listenerId:'jade',text:'Alors je garde les deux versions.'}]})});
 for(let t=0;t<=2;t+=.5)advance(world,t);
 const first=world.archive().rows[0];
 assert.deepEqual(first.turnThoughts,['nova pense 0','jade pense 1']);
 for(let t=2.5;t<=8;t+=.5)advance(world,t);
 const [row]=world.archive().rows;
 assert.deepEqual(row.turnThoughts,['nova pense 0','jade pense 1','nova pense 2']);
 assert.equal(validSocialLog(row,id=>['nova','jade'].includes(id)),true);
 assert.equal(validSocialLog({...row,turnThoughts:['Incomplet.']},id=>['nova','jade'].includes(id)),false);
 const s={...createLifeSimulation(characters).snapshot(12345),neighbourLife:world.snapshot()};
 assert.deepEqual(parseSaveImport(prepareSaveExport(s).text).save.neighbourLife,s.neighbourLife);
});

test('a meaningful scene keeps four to six longer turns and follows actual actions, not intentions',()=>{
 const cast=[actor('nova',0),actor('jade',1)],actions=new Map();
 const letters=[
  'J’ai pris le temps de repenser à ce que tu as dit hier. Ce n’était pas seulement la façon de passer, c’était de manquer de place.',
  'Je suis contente que tu en reparles. Sur le coup j’ai cru que tu remettais en question toute l’idée du comptoir.',
  'Non. J’aimerais garder le plan et déplacer ce plateau pour que le prochain quart puisse poser les tasses.',
  'Attends que j’écarte les miennes. J’ai déjà renversé un bol hier parce qu’on essayait de tout faire en même temps.',
  'Voilà. Je prendrai le chemin vers la gare ensuite.'
 ];
 const make=(id,i)=>({speakerId:id,listenerId:id==='nova'?'jade':'nova',text:letters[i]});
 const world=createNeighbourLife({residents:cast,storyDialogue:()=>({id:'signal:0',delta:1,lines:letters.map((_,i)=>make(i%2?'jade':'nova',i))}),
  observeAction:n=>({movement:'arrive',movementKey:'arrive:cafe',place:'cafe',target:'cafe',event:actions.get(n.id)})});
 for(let t=0;t<=30;t+=.5)advance(world,t);
 const conversation=world.archive().rows.find(r=>r.story);
 assert.deepEqual(conversation.lines.map(l=>l[1]),letters);
 assert.equal(world.archive().rows.some(r=>r.outcome==='action'),false);
 actions.set('nova',{minute:1061,note:'Déplace le plateau bleu vers le bord de la table.'});advance(world,31);
 const follow=world.archive().rows.find(r=>r.outcome==='action');
 assert.ok(follow);
 assert.deepEqual(follow.people,['nova']);assert.equal(follow.action.partner,'jade');assert.match(follow.action.text,/plateau bleu/);
 assert.equal(validSocialLog(follow,id=>cast.some(n=>n.id===id)),true);
 advance(world,32);
 assert.equal(world.archive().rows.filter(r=>r.outcome==='action').length,1);
});

test('a passing hello is not archived as a conversation unless the real question receives an answer',()=>{
 const cast=[actor('nova',0),actor('jade',1)];
 const world=createNeighbourLife({residents:cast});
 for(let t=0;t<=3;t+=.5)advance(world,t);
 assert.deepEqual(world.archive().rows,[]);
 cast[0].held=true;advance(world,4);
 assert.deepEqual(world.archive().rows.map(e=>e.outcome),['thought']);
 assert.equal(world.archive().rows[0].lines.length,0);
});

test('an ordinary stopped pair greets, follows up on a topic and says how they part',()=>{
 const cast=[actor('nova',0),actor('jade',1)];
 const world=createNeighbourLife({residents:cast});
 for(let t=0;t<=17;t+=.5)advance(world,t);
 const row=world.archive().rows.find(r=>r.lines.length>=5);
 assert.ok(row);
 assert.notEqual(row.lines[0][0],row.lines[1][0]);
 assert.notEqual(row.lines[0][1],row.lines[2][1]);
 assert.match(row.lines[1][1],/écoute|dis-moi|vais|vas-y|peux|passe/i);
 assert.equal(row.lines[0][0],row.lines[4][0]);
});

test('T07: an interrupted topic resumes the next day from the first unspoken reply, even after save restore',()=>{
 const a=actor('nova',0),b=actor('jade',1),other=actor('tao',1.4),cast=[a,b,other];
 const cafe={type:'venue',buildingId:'b1',venueId:'cafe'},bar={type:'venue',buildingId:'b2',venueId:'bar'};
 const lines=['J’ai essayé le filtre bleu hier.','Est-ce qu’il a gardé la chaleur du visage ?','Oui. À trente pour cent, la peau reste naturelle.','Je préparerai le même réglage pour demain.','Garde aussi le résultat du test sur le fond mat.','Promis, je te l’apporterai ici.'];
 const heard=[];
 const config={residents:cast,canInteract:(a,b)=>a.id!=='tao'&&b.id!=='tao',
  worldScene(a,b){return {moment:'filtre_unique',topic:lines[0],delta:2,lines:lines.map((text,i)=>({speakerId:i%2?'jade':'nova',listenerId:i%2?'nova':'jade',text}))};},
  memory:{hear(line){heard.push(line);}}};
 const world=createNeighbourLife(config);
 for(let t=0;t<=5;t+=.5)advance(world,t,{locate:()=>cafe});
 assert.deepEqual(world.archive().rows[0].lines.map(x=>x[1]),lines.slice(0,2));
 b.busy=true;advance(world,6,{locate:()=>cafe});
 const snapshot=JSON.parse(JSON.stringify(world.snapshot()));
 assert.equal(snapshot.log[0].outcome,'interrupted');
 assert.equal(snapshot.pending[0].question,lines[1]);
 assert.deepEqual(snapshot.pending[0].remaining.map(x=>x[1]),lines.slice(2));
 assert.equal(world.archive().rows.some(row=>row.lines.some(([,text])=>text===lines[2])),false);
 // Export/import route accepts suspended dialogue without changing old v1 format.
 const stamp=Date.UTC(2026,10,27),saved=createLifeSimulation(characters,null,stamp).snapshot(stamp);
 const exported=prepareSaveExport({...saved,neighbourLife:snapshot},{exportedAt:stamp});
 const persisted=parseSaveImport(exported.text).save.neighbourLife;
 const resumed=createNeighbourLife({...config,saved:persisted});
 assert.equal(resumed.archive().rows.length,1);
 for(let t=20;t<=22;t+=.5)advance(resumed,t,{minute:2440+t,locate:n=>n.id==='jade'?cafe:bar});
 assert.equal(resumed.archive().rows.length,1,'same scene and original participants are required');
 b.busy=false;
 for(let t=22.5;t<40;t+=.5)advance(resumed,t,{minute:2440+t,locate:()=>bar});
 const row=resumed.archive().rows.find(row=>row.resume);
 assert.equal(row?.resume?.question,lines[1]);
 assert.equal(row?.resume?.topic,lines[0]);assert.equal(row?.resume?.place,'cafe');assert.equal(row.place,'bar');
 assert.deepEqual(row.lines.map(x=>x[1]),lines.slice(2));
 assert.deepEqual(resumed.archive().rows[0].lines.map(x=>x[1]),lines.slice(0,2));
 assert.equal(heard.filter(l=>l.text===lines[2]).length,1);
 assert.ok(heard.every(l=>l.speakerId!=='tao'&&l.listenerId!=='tao'));
 assert.ok(resumed.snapshot().ties.some(row=>row[0]==='jade:nova'&&row[1]===1&&row[2]===2));
 assert.deepEqual(resumed.snapshot().pending,undefined);
});

test('a pending disclosure expires and an interrupted transaction or private memory payoff is never resumed',()=>{
 const a=actor('nova',0),b=actor('jade',1),cast=[a,b],cafe={type:'venue',buildingId:'b1',venueId:'cafe'};
 const scripted=(phenomenon)=>({moment:'contre-exemple',topic:'Sommes-nous prêts ?',delta:2,...phenomenon,
  lines:[1,2,3,4,5].map((n,i)=>({speakerId:i%2?b.id:a.id,listenerId:i%2?a.id:b.id,text:'Réplique inédite '+n}))});
 for(const phenomenon of [{reward:'transaction'},{memory:{from:'nova',to:'jade'}},{move:{propId:'table'}}]){
  b.busy=false;const w=createNeighbourLife({residents:cast,worldScene:()=>scripted(phenomenon)});
  for(let t=0;t<=5;t+=.5)advance(w,t,{locate:()=>cafe});
  b.busy=true;advance(w,6,{locate:()=>cafe});
  assert.equal(w.snapshot().pending,undefined);
 }
 b.busy=false;
 const stale={people:['nova','jade'],minute:100,interrupted:102,place:'cafe',topic:'Sujet de la veille',question:'On reprend ?',remaining:[['jade','Ne doit plus se dire.'],['nova','Ne doit pas se dire non plus.']],delta:2};
 const resumed=createNeighbourLife({residents:cast,saved:{version:1,ties:[],log:[],pending:[stale]}});
 advance(resumed,0,{minute:5000,locate:()=>cafe});
 assert.equal(resumed.snapshot().pending,undefined);
 assert.doesNotMatch(JSON.stringify(resumed.archive()),/Ne doit/);
});

test('a one-reply continuation is archived as a real utterance, not as an unspoken thought',()=>{
 const a=actor('nova',0),b=actor('jade',1);
 const previous={people:['nova','jade'],minute:100,interrupted:102,place:'cafe',topic:'La boîte est fermée',question:'Tu as essayé la clé ?',remaining:[['jade','Oui, et elle est sur le crochet.']],delta:2};
 const w=createNeighbourLife({residents:[a,b],saved:{version:1,ties:[],pending:[previous]}});
 for(let t=0;t<9;t+=.5)advance(w,t,{minute:200+t});
 const snapshot=w.snapshot(),r=snapshot.log.find(row=>row.resume);
 assert.equal(r.outcome,'complete');
 assert.deepEqual(r.lines,previous.remaining);
 assert.equal(createNeighbourLife({residents:[a,b],saved:snapshot}).archive().rows.find(row=>row.resume).outcome,'complete');
});

test('three public voices ask and answer in the real scene and archive exactly who hears each turn',()=>{
 const cafe={type:'venue',buildingId:'b1',venueId:'cafe'},cast=[actor('nova',0),actor('jade',1),actor('tao',1.5)];
 const spokenToMemory=[],w=createNeighbourLife({residents:cast,memory:{hear(note){spokenToMemory.push(note);}}});
 const tick=(t,visible=cast)=>w.advance({time:t,minute:1000+t*2,locate:()=>cafe,visibleRoom:socialScene(cafe),visibleActors:visible});
 tick(0);const first=watch(w,0,cast,socialScene(cafe))[0];
 assert.equal(new Set(first.members).size,3);assert.equal(first.group,w.archive().rows[0].group.topic);
 assert.equal(w.archive().rows[0].lines.length,1,'scheduled lines are not heard early');
 assert.deepEqual(watch(w,0,[cast[0],cast[1]],socialScene(cafe)),[]);
 for(let t=.5;t<=33;t+=.5)tick(t);
 const row=w.archive().rows.find(r=>r.group);
 assert.equal(row.outcome,'complete');assert.equal(row.lines.length,6);assert.equal(new Set(row.lines.map(x=>x[0])).size,3);
 assert.equal(row.group.turns[0].to,row.lines[1][0]);
 assert.equal(row.group.turns[1].to,row.lines[2][0]);
 row.group.turns.forEach((turn,i)=>{
  assert.equal(turn.heardBy.length,2);assert.ok(turn.heardBy.includes(turn.to));assert.ok(!turn.heardBy.includes(row.lines[i][0]));
 });
 assert.deepEqual(spokenToMemory,[],'the public template never uses the private transmission channel');
 const stamp=Date.UTC(2026,10,27),saved=createLifeSimulation(characters,null,stamp).snapshot(stamp);
 const data=w.snapshot(),download=prepareSaveExport({...saved,neighbourLife:data},{exportedAt:stamp});
 assert.deepEqual(parseSaveImport(download.text).save.neighbourLife,data);
 assert.deepEqual(createNeighbourLife({residents:cast,saved:data}).snapshot(),data);
});

test('a departed third actor stops the public scene, and a latecomer never receives existing turns',()=>{
 const a=actor('nova',0),b=actor('jade',1),c=actor('tao',1.3),late=actor('hana',2,{busy:true}),cast=[a,b,c,late];
 const cafe={type:'venue',buildingId:'b1',venueId:'cafe'},bar={type:'venue',buildingId:'b2',venueId:'bar'};
 const w=createNeighbourLife({residents:cast});
 for(let t=0;t<=7;t+=.5)advance(w,t,{locate:()=>cafe});
 const prefix=w.archive().rows.find(r=>r.group);assert.ok(prefix.lines.length>=2);
 late.busy=false;
 advance(w,8,{locate:n=>n===c?bar:cafe});
 const stopped=w.archive().rows.find(r=>r.group);
 assert.equal(stopped.outcome,'interrupted');assert.deepEqual(stopped.group.left,['tao']);
 assert.deepEqual(stopped.lines,prefix.lines);
 assert.ok(stopped.group.turns.every(turn=>!turn.heardBy.includes(late.id)));
 assert.equal(w.snapshot().pending,undefined,'trips or later arrivals never replay the old group');
 assert.ok(!watch(w,8,cast,socialScene(cafe)).some(line=>line.members?.includes(c.id)));
});

test('people who are far apart in the visible room do not start a public group',()=>{
 const cafe={type:'venue',buildingId:'b1',venueId:'cafe'},cast=[actor('nova',0),actor('jade',1),actor('tao',2)];
 const w=createNeighbourLife({residents:cast});
 w.advance({time:0,minute:1000,locate:()=>cafe,visibleRoom:socialScene(cafe),visibleActors:cast.map(n=>n.id==='tao'?{...n,x:20}:n)});
 assert.ok(!w.archive().rows.some(r=>r.group));
});

test('traffic interruption clears bubbles and does not save a repeated street-question remainder',()=>{
 const a=actor('nova',4),b=actor('jade',4.9),cast=[a,b];
 const texts=['Tu as remarqué ce détail sur le chemin ?', 'Oui, ça fait trois jours que je l’observe.', 'Je vais faire mon essai demain.', 'On regardera le résultat ensemble.'];
 const w=createNeighbourLife({residents:cast,worldScene:()=>({moment:'real-traffic-scene',topic:texts[0],delta:1,lines:texts.map((text,i)=>({speakerId:i%2?b.id:a.id,listenerId:i%2?a.id:b.id,text}))})});
 for(let t=0;t<=2;t+=.5)w.advance({time:t,minute:1050+t*2,locate:()=>null,visibleRoom:'street',visibleActors:cast});
 assert.ok(w.archive().rows.length);
 b.trafficWait=1.25;
 w.advance({time:3,minute:1056,locate:()=>null,visibleRoom:'street',visibleActors:cast});
 assert.equal(w.archive().rows[0].outcome,'interrupted');
 assert.deepEqual(w.snapshot().pending,undefined);
 assert.deepEqual(w.view({time:3,room:'street',visible:cast,observer:{x:4,z:0}}),[]);
});

test('only a quiet off-lane space can hold pedestrians to talk',async()=>{
 const {streetPauseSpace}=await import('../public/neighbour-life.js');
 const a=actor('nova',6.7,{z:-26}),b=actor('jade',6.8,{z:-27.1});
 assert.equal(streetPauseSpace(a,b,[a,b],[]),true);
 assert.equal(streetPauseSpace({...a,x:4.1},b,[a,b],[]),false);
 assert.equal(streetPauseSpace({...a,z:-44},b,[a,b],[]),false);
 assert.equal(streetPauseSpace(a,b,[a,b,actor('tao',5.7,{z:-26})],[]),false);
 assert.equal(streetPauseSpace(a,b,[a,b],[{x:6.7,z:-26.7,w:.6,d:1}]),false);
});

test('grounded production mode does not invent a street problem for two travellers',()=>{
 const cast=[actor('nova',0,{walking:true,route:[{x:22,z:0}],plan:{kind:'social',place:'home',key:'return'}}),
  actor('jade',1,{walking:true,route:[{x:-22,z:0}],plan:{kind:'social',place:'observatoire',key:'visit'}})];
 const world=createNeighbourLife({residents:cast,groundedOnly:true,realTime:true});
 for(let i=0;i<180;i++)advance(world,i*.65,{minute:1208});
 assert.deepEqual(world.snapshot().log,[]);
});

test('a conversation at a meal has a real follow-up; a reload does not replay its content for nearby residents',()=>{
 const cot={type:'venue',buildingId:'b1',venueId:'cantine'};
 const cast=[actor('nova',0,{plan:{kind:'meal',place:'cantine',key:'lunch'}}),actor('jade',1,{plan:{kind:'leisure',place:'cantine',key:'break'}})];
 const make=(saved,residents=cast)=>createNeighbourLife({residents,saved,realTime:true,groundedOnly:true});
 const world=make(),run=w=>{for(let i=0;i<250;i++)advance(w,i*.65,{minute:1208,locate:()=>cot});};
 run(world);const saved=world.snapshot(),episodes=saved.log.filter(r=>r.people.length===2);
 assert.ok(episodes.length>0);
 for(const row of episodes){
  assert.ok(row.lines.length>=4);
  assert.doesNotMatch(row.lines.map(x=>x[1]).join(' '),/ardoise|passage|table au bout|relais|borne/);
  assert.ok(row.lines.slice(3).some(([,line])=>line.includes('?')));
 }
 const next=make(saved,[...cast,actor('lucas',2),actor('ada',3)]);
 run(next);const all=next.snapshot().log.filter(r=>r.people.length===2&&r.lines.length>=6);
 const topics=all.map(r=>r.lines[2][1]);assert.equal(topics.length,new Set(topics).size);
});

test('the resident profile reports talking only after a real reply and stops while paused or separated',()=>{
 const cast=[actor('nova',0),actor('jade',1)];
 const world=createNeighbourLife({residents:cast});
 advance(world,0);
 assert.deepEqual(world.speakingWith('nova'),[]);
 let t=.5;
 for(;t<9&&!world.speakingWith('nova').length;t+=.5)advance(world,t);
 assert.deepEqual(world.speakingWith('nova'),['jade']);
 assert.deepEqual(world.speakingWith('jade'),['nova']);
 assert.deepEqual(world.speakingWith('tao'),[]);
 advance(world,t,{paused:true});
 assert.deepEqual(world.speakingWith('nova'),[]);
 advance(world,t+.5);
 cast[1].held=true;
 assert.deepEqual(world.speakingWith('nova'),[]);
});

test('new NPC conversations wait for generated lines, and never publish a canned substitute',async()=>{
 const cafe={type:'venue',buildingId:'b1',venueId:'cafe'},room=socialScene(cafe),at={locate:()=>cafe};
 async function play(word,{fail=false,passive=false}={}){
  const cast=[actor('nova',0),actor('jade',1)];
  let delivered=false,resolver;
  let finish;const answer=new Promise(res=>{finish=res;});
  const active=createNeighbourLife({residents:cast,generateScene:({ex})=>{
   if(delivered||passive)return null;delivered=true;
   resolver=()=>finish(fail?null:ex.lines.map((_,i)=>word+' réplique spontanée '+(i+1)+'.'));
   return answer;
  }});
  advance(active,0,at);
  assert.deepEqual(watch(active,0,cast,room),[]);
  assert.deepEqual(active.archive().rows,[]);
  if(!passive)assert.ok(resolver);
  resolver?.();await answerOrSkipped();
  async function answerOrSkipped(){if(!passive)await answer;else await Promise.resolve();}
  for(let t=1;t<32;t++)advance(active,t,at);
  const rows=active.archive().rows;
  if(fail||passive)assert.deepEqual(rows,[]);
  else {
   assert.ok(rows.length);assert.ok(rows.every(row=>row.origin==='openai'));
   assert.ok(rows.flatMap(row=>row.lines).every(([,line])=>line.startsWith(word)));
   assert.ok(rows.every(row=>validSocialLog(row,id=>cast.some(n=>n.id===id))));
  }
  return rows;
 }
 const first=await play('Orange'),next=await play('Vert');
 assert.notEqual(first[0].lines[0][1],next[0].lines[0][1]);
 await play('Échec',{fail:true});await play('Pause',{passive:true});
});

test('an OpenAI exchange is retained once two residents have spoken, even if they stop before the planned third turn',async()=>{
 const cast=[actor('nova',0),actor('jade',1)];
 const cafe={type:'venue',buildingId:'b1',venueId:'cafe'};
 const scenes=createNeighbourLife({residents:cast,groundedOnly:true,
  worldScene:(a,b)=>({topic:'La terrasse',moment:'terrasse',approach:true,delta:2,lines:Array.from({length:5},(_,i)=>({
   speakerId:i%2?b.id:a.id,listenerId:i%2?a.id:b.id,text:'Texte du scénario '+i
  }))}),
  generateScene:({ex})=>ex.solo?null:Promise.resolve({lines:['Tu viens ?','Un instant.','On va à la terrasse ?','Oui, allons-y.','On se rejoint là.'],thoughts:['','','','','']})});
 advance(scenes,0,{locate:()=>cafe});
 await Promise.resolve();
 for(let t=1;t<=4;t++)advance(scenes,t,{locate:()=>cafe});
 const spoken=scenes.archive().rows.filter(r=>r.origin==='openai');
 assert.equal(spoken.length,1);assert.equal(spoken[0].lines.length,2);
 cast[1].held=true;
 advance(scenes,5,{locate:()=>cafe});
 const interrupted=scenes.archive().rows.find(r=>r.origin==='openai');
 assert.equal(interrupted.outcome,'interrupted');assert.equal(interrupted.lines.length,2);
 const reopened=createNeighbourLife({residents:cast,saved:scenes.snapshot()});
 assert.deepEqual(reopened.archive().rows.find(r=>r.origin==='openai'),interrupted);
});

test('the Observatory can retain public conversations outside the camera room without letting private rooms enter the generator',async()=>{
 const cafe={type:'venue',buildingId:'b1',venueId:'cafe'};
 const cast=[actor('nova',0),actor('jade',1),actor('tao',0),actor('iris',1)];
 const locate=n=>['nova','jade'].includes(n.id)?cafe:{type:'apartment',residentId:'tao'};
 const attempts=[];
 const scenes=createNeighbourLife({residents:cast,allowDistantSpeech:true,
  generateScene:({actors,ex})=>{
   attempts.push(actors.map(n=>n.id));
   return ex.solo?null:Promise.resolve(ex.lines.map((_,i)=>'Réplique différente pour ce moment '+(i+1)+'.'));
  }});
 const step=t=>scenes.advance({time:t,minute:800,locate,visibleRoom:'street',visibleActors:[]});
 step(0);await Promise.resolve();
 for(let t=1;t<30;t++){step(t);await Promise.resolve();}
 assert.ok(attempts.length);
 assert.ok(attempts.every(a=>!a.includes('tao')&&!a.includes('iris')));
 assert.ok(scenes.archive().rows.some(r=>r.origin==='openai'&&r.place==='cafe'&&r.lines.length>=2));
 assert.equal(watch(scenes,4,cast,'street').length,0);
});

test('a public resident outside the camera can add a generated thought but a private resident cannot',async()=>{
 const cast=[actor('nova',0),actor('jade',1)];
 const attempts=[];
 const city=createNeighbourLife({residents:cast,allowDistantSpeech:true,realTime:true,
  generateScene:({actors,ex})=>{
   attempts.push(actors.map(n=>n.id));assert.equal(ex.solo,true);
   return Promise.resolve({lines:['Il me reste du temps pour repenser à ce dessin.']});
  }});
 const locate=n=>n.id==='nova'?{type:'venue',buildingId:'b1',venueId:'cafe'}:{type:'apartment',residentId:n.id};
 for(let t=0;t<20;t++){city.advance({time:t,minute:800,locate,visibleRoom:'street',visibleActors:[]});await Promise.resolve();}
 assert.ok(attempts.length>0&&attempts.every(ids=>ids.length===1&&ids[0]==='nova'));
 const [row]=city.archive().rows;
 assert.equal(row.outcome,'thought');assert.equal(row.origin,'openai');
 assert.deepEqual(row.people,['nova']);assert.deepEqual(row.lines,[]);
});

test('a valid generated exchange survives a greeting shared with an earlier conversation',async()=>{
 const cast=[actor('nova',0),actor('jade',1)];
 const cafe={type:'venue',buildingId:'b1',venueId:'cafe'};
 const greeting='Contente de te croiser aujourd’hui.';
 const previous={place:'cafe',minute:200,people:['nova','jade'],story:'',outcome:'complete',origin:'openai',
  lines:[['nova',greeting],['jade','Je vais à la bibliothèque.']]};
 const city=createNeighbourLife({residents:cast,saved:{version:1,ties:[],log:[previous]},
  generateScene:({ex})=>ex.solo?null:Promise.resolve(ex.lines.map((_,i)=>i===0?greeting:'Cette discussion parle du poisson '+i+'.'))});
 for(let t=0;t<30;t++){city.advance({time:t,minute:800,locate:()=>cafe,visibleRoom:socialScene(cafe),visibleActors:cast});await Promise.resolve();}
 assert.ok(city.archive().rows.some(r=>r.origin==='openai'&&r.lines.some(([,line])=>line.includes('poisson'))));
});

test('a one-line Pavel and Zara continuation that only promises a check stays deferred, without inventing movement',()=>{
 const a=actor('pavel',0),b=actor('zara',1),cast=[a,b];
 const original={people:['pavel','zara'],minute:1168,interrupted:1168,place:'street',topic:'L’annonce est lisible depuis la borne, pas depuis la rampe.',
  question:'Excuse-moi. Tu as un petit moment ?',remaining:[['pavel','Attends, je recule pour vérifier les deux angles.']],delta:2};
 const before=structuredClone(cast),w=createNeighbourLife({residents:cast,saved:{version:1,ties:[],pending:[original]}});
 for(let t=0;t<9;t+=.5)advance(w,t,{minute:1170});
 const row=w.archive().rows.find(r=>r.resume);
 assert.equal(row.outcome,'deferred');assert.deepEqual(row.lines,original.remaining);
 assert.equal(row.resume.topic,original.topic);
 assert.ok(!w.archive().rows.some(r=>r.outcome==='action'));
 assert.ok(!w.snapshot().ties.some(([key])=>key==='pavel:zara'));
 assert.deepEqual(cast,before);
 assert.equal(createNeighbourLife({residents:cast,saved:w.snapshot()}).archive().rows.find(r=>r.resume).outcome,'deferred');
});

test('ARCH-T13: a private exchange stopped before the confidence marker never supplies a public object clue',async()=>{
 const cast=[actor('nova',0),actor('jade',1)],cafe={type:'venue',buildingId:'b1',venueId:'cafe'},published=[],heard=[];
 const scenes=createNeighbourLife({residents:cast,groundedOnly:true,memory:{said:line=>heard.push(line),hear:line=>heard.push(line)},
  onConversation:row=>published.push(row),worldScene:(a,b)=>({topic:'La terrasse',moment:'terrasse',approach:true,delta:2,
   lines:Array.from({length:5},(_,i)=>({speakerId:i%2?b.id:a.id,listenerId:i%2?a.id:b.id,text:'Réplique locale '+i}))}),
  generateScene:({ex})=>ex.solo?null:Promise.resolve({lines:[
   'J’ai parlé d’un porte-clés perdu près du comptoir.','D’accord.', 'Ça reste entre nous.', 'Je te le promets.', 'Merci.'
  ]})});
 const step=time=>scenes.advance({time,minute:800,locate:()=>cafe});
 step(0);await Promise.resolve();
 for(let t=1;t<16;t+=.125){
  step(t);
  if(scenes.archive().rows.some(r=>r.lines.length===2)){cast[1].held=true;step(t+1);break;}
 }
 const row=scenes.archive().rows.find(r=>r.origin==='openai');
 assert.equal(row.outcome,'interrupted');assert.equal(row.privateAside,true);assert.equal(row.lines.length,2);
 assert.doesNotMatch(JSON.stringify(row),/reste entre nous/);
 assert.equal(published.length,0);assert.equal(heard.length,0);
 const request=['nova','keyring',850,()=>true];
 assert.equal(scenes.objectTalk(...request),null);
 const reopened=createNeighbourLife({residents:cast,saved:scenes.snapshot()});
 assert.equal(reopened.archive().rows[0].privateAside,true);assert.equal(reopened.objectTalk(...request),null);
 const saved=scenes.snapshot();delete saved.log[0].privateAside;
 assert.equal(createNeighbourLife({residents:cast,saved}).objectTalk(...request)?.match,'exact','the same words would otherwise be a public clue');
});

test('a visible work conversation gets the available model slot before a solo thought',async()=>{
 const actor=(id,x)=>({id,x,z:1,walking:false,hunger:20,energy:80,social:50,plan:{key:'shift',kind:'work',place:'galerie'}});
 const pair=[actor('sol',0),actor('diego',1)],third=actor('tao',5);
 const place={type:'venue',buildingId:'building-galerie',venueId:'galerie'};
 const calls=[];
 const world=createNeighbourLife({residents:[...pair,third],realTime:true,groundedOnly:true,busierPublicLife:true,
  allowDistantSpeech:true,preferSoloThought:()=>true,
  social:{relation:()=>({friendship:48}),scene:()=>null,started(){},priority:()=>0},
  generateScene({actors,ex}){
   calls.push({ids:actors.map(n=>n.id),solo:!!ex.solo});
   if(calls.length>1)return null;
   return Promise.resolve({lines:ex.lines.map((_,i)=>['Tu as vu la lumière sur ce cadre ?','Oui, elle change quand on décale le panneau.','Je vais prendre une note.','Je te laisse le passage.'][i])});
  }});
 const tick=t=>world.advance({time:t,minute:800,locate:n=>n===third?{...place,buildingId:'other'}:place,
  visibleRoom:'building-galerie:galerie',visibleActors:pair});
 tick(0);
 assert.equal(calls[0]?.solo,false);
 assert.deepEqual(calls[0]?.ids.sort(),['diego','sol']);
 await Promise.resolve();
 tick(1);
 const bubble=world.view({time:1,room:'building-galerie:galerie',visible:pair,observer:{x:0,z:0}})[0];
 assert.equal(bubble.exchange.length,1);
 assert.equal(world.archive().rows.filter(r=>r.lines.length>0).length,0,'unanswered first turn is not a conversation');
});

test('the live bubble follows only the current speaker, without moving their words to the listener',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const {nearbySpeechAnchor}=await import('../public/speech-bubble.js');
 const draw=game.slice(game.indexOf('function drawAmbientDialogue('),game.indexOf('const walkingAudio='));
 const personA={id:'nova',name:'Nova',x:-.3,z:0},personB={id:'jade',name:'Jade',x:.3,z:0};
 const first={key:'first',speakerId:'nova',listenerId:'jade',text:'Tu pars ?',story:'quai',turn:0};
 const second={key:'second',speakerId:'jade',listenerId:'nova',text:'Dans une minute.',story:'quai',turn:1};
 const overheard=[];
 const bubble={dataset:{},style:{setProperty(){}},replaceChildren(...rows){this.rows=rows;}};
 const document={createElement:()=>({append(...child){this.children=child;}}),createTextNode:text=>text};
 const ctx={document,ambientLines:[],renderNpcs:[personA,personB],speechHeadHeights:new Map([['nova',1.7],['jade',1.6]]),
  project:(_vp,x)=>({x,y:0,w:1}),innerWidth:1000,innerHeight:600,explore:{indoors:true},
  neighbourBubble:bubble,lastNeighbourBubble:'',nearbySpeechAnchor,isPlayerGreetingSightClear:()=>true,cityStories:{overhear:(id,turn)=>overheard.push([id,turn])}};
 const tick=(line,enabled=true)=>{
  ctx.ambientLines=[line];
  runInNewContext(draw+';drawAmbientDialogue(null,[0,0,0],'+enabled+')',ctx);
 };
 tick({...first,approaching:true});assert.equal(bubble.hidden,true);
 tick(first);
 assert.equal(bubble.rows.length,1);assert.equal(bubble.rows[0].children[1],'Tu pars ?');
 assert.match(bubble.style.transform,/350px/);
 tick({...second,exchange:[first,second]});
 assert.equal(bubble.rows.length,1);
 assert.equal(bubble.rows[0].children[0].textContent,'Jade : ');
 assert.equal(bubble.rows[0].children[1],'Dans une minute.');
 assert.match(bubble.style.transform,/650px/);
 ctx.renderNpcs=[personA];tick(second);
 assert.equal(bubble.hidden,true,'no reassignment to the on-screen listener');
 assert.deepEqual(overheard,[['quai',0],['quai',1]]);
});

test('production purposeful speech gives a real visible pause three readable local turns with both speakers',()=>{
 const cast=[actor('nova',7),actor('jade',8.5)];
 const world=createNeighbourLife({residents:cast,groundedOnly:true,purposefulSpeech:true,realTime:true,
  canNearbyTalk:()=>true,generateScene:()=>assert.fail('Nearby local speech must not require the provider')});
 const steps=(from,to)=>{const lines=new Map();for(let t=from;t<=to;t+=.25){
  world.advance({time:t,minute:600,locate:()=>null,visibleRoom:'street',visibleActors:cast,observer:{x:7,z:4}});
  for(const l of world.view({time:t,room:'street',visible:cast,observer:{x:7,z:4}})){
   assert.equal(l.hold,null,'no change to pedestrian routes');
   if(!lines.has(l.key))lines.set(l.key,l);
  }
 }return [...lines.values()];};
 const lines=steps(0,20);
 assert.equal(lines.length,3);
 assert.equal(new Set(lines.map(l=>l.speakerId)).size,2);
 assert.ok(lines.every(l=>l.until-l.onset>=3.25));
 assert.equal(world.archive().rows[0].outcome,'complete');
 assert.deepEqual(world.archive().rows[0].lines,lines.map(l=>[l.speakerId,l.text]));
 assert.equal(world.snapshot().pending,undefined);
 assert.deepEqual(steps(20.25,26),[]);
});
test('nearby fallback yields to a real event and never starts through a wall or when a resident is occupied',()=>{
 const cast=[actor('nova',7),actor('jade',8.5)];
 const base={residents:cast,groundedOnly:true,purposefulSpeech:true,realTime:true};
 const opts={time:0,minute:600,locate:()=>null,visibleRoom:'street',visibleActors:cast,observer:{x:7,z:4}};
 const view={time:0,room:'street',visible:cast,observer:opts.observer};
 const blocked=createNeighbourLife({...base,canNearbyTalk:()=>false});
 blocked.advance(opts);assert.deepEqual(blocked.view(view),[]);
 const outOfReach=createNeighbourLife(base);
 outOfReach.advance({...opts,observer:{x:7,z:30}});assert.deepEqual(outOfReach.view(view),[]);
 const busy=createNeighbourLife(base);
 cast[0].busy=true;busy.advance(opts);assert.deepEqual(busy.view(view),[]);cast[0].busy=false;
 const event=createNeighbourLife({...base,worldScene:()=>({documented:true,moment:'evidence',topic:'Produits livrés',delta:1,lines:[
  {speakerId:'nova',listenerId:'jade',text:'Le lot vient d’être livré.'},{speakerId:'jade',listenerId:'nova',text:'Parfait, je peux commencer.'}
 ]})});
 event.advance(opts);assert.equal(event.view(view)[0]?.text,'Le lot vient d’être livré.');
});

test('sociability changes who initiates and how often nearby exchanges can start',async()=>{
 const {conversationInitiative}=await import('../public/neighbour-life.js');
 const run=openness=>{
  const cast=[{...actor('nova',7),personality:openness},{...actor('jade',8.5),personality:'réservée et discrète'}];
  const world=createNeighbourLife({residents:cast,groundedOnly:true,purposefulSpeech:true,realTime:true,canNearbyTalk:()=>true});
  const room='street',observer={x:7,z:4};
  const opening=[];
  for(let i=0;i<280;i++){
   const time=i*.65,minute=i<130?600:624;
   world.advance({time,minute,locate:()=>null,visibleRoom:room,visibleActors:cast,observer});
   const line=world.view({time,room,visible:cast,observer})[0];
   if(line?.text&&line.listenerId&&!opening.includes(line.speakerId))opening.push(line.speakerId);
  }
  return {first:opening[0],count:world.archive().rows.filter(r=>r.outcome==='complete').length};
 };
 assert.ok(conversationInitiative({id:'nova',personality:'sociable'})>conversationInitiative({id:'nova',personality:'réservée'}));
 const outgoing=run('très sociable et bavarde'),quiet=run('réservée et discrète');
 assert.equal(outgoing.first,'nova');
 assert.ok(outgoing.count>quiet.count,JSON.stringify({outgoing,quiet}));
 assert.ok(quiet.count>=1,'reserve changes initiative, not whether one may converse at all');
});

test('an offscreen authored grocery meeting needs physical proof of both participants',()=>{
 const where={type:'venue',buildingId:'shop',venueId:'epicerie'};
 const first=actor('axel',0),second=actor('orion',1),cast=[first,second];
 for(const n of cast)n.plan={kind:'social',place:'epicerie',key:'1:friend-axel:orion|visit',
  meetingId:'axel:orion',companionId:n===first?'orion':'axel'};
 for(const enabled of [false,true]){
  const city=createNeighbourLife({residents:cast,allowDistantSpeech:true,purposefulSpeech:true,groundedOnly:true,realTime:true,
   scheduledFriendWitness:(a,b,place)=>enabled&&a.id!==b.id&&place==='epicerie'});
  for(let time=0;time<100;time++)city.advance({time,minute:3945+time/60,locate:()=>where,visibleRoom:'street',visibleActors:[]});
  const rows=city.archive().rows.filter(r=>r.outcome==='complete'&&r.people.includes('axel')&&r.people.includes('orion'));
  assert.equal(rows.length,enabled?1:0);
  if(enabled){assert.equal(rows[0].place,'epicerie');assert.ok(rows[0].lines.length>=2);}
 }
});

test('the Observatory does not archive a thought whose physical evidence has expired before it is written',async()=>{
 const cast=[actor('nova',0)],cafe={type:'venue',buildingId:'b1',venueId:'cafe'};
 let release,stillThere=true;
 const scenes=createNeighbourLife({residents:cast,allowDistantSpeech:true,realTime:true,
  generateScene:({ex})=>ex.solo?new Promise(resolve=>{release=resolve}):null});
 const step=t=>scenes.advance({time:t,minute:800,locate:()=>cafe,visibleRoom:'street',visibleActors:[]});
 for(let t=0;t<12&&!release;t++)step(t);
 assert.equal(typeof release,'function');
 const proof=()=>stillThere;
 release({lines:['La caisse est encore devant moi.'],checkWorld:proof});
 stillThere=false;
 await Promise.resolve();
 assert.deepEqual(scenes.archive().rows,[]);
 for(let t=12;t<36;t++)step(t);
 stillThere=true;release({lines:['Je vais revenir après la pause.'],checkWorld:proof});
 await Promise.resolve();
 assert.equal(scenes.archive().rows[0]?.thoughts?.[0]?.[1],'Je vais revenir après la pause.');
});

test('a one-turn confidence keeps its private status through reload and never becomes an observable thought',()=>{
 const cast=[actor('nova',0),actor('jade',1)];
 const row=(line,i)=>({minute:800+i,place:'cafe',people:['nova','jade'],story:'',
  lines:[['nova',line]],outcome:'interrupted'});
 const flagged={...row('Une nouvelle que je ne veux pas annoncer.',0),privateAside:true};
 const legacy=row('Ça reste entre toi et moi : j’ai une nouvelle.',1);
 const ordinary=row('Je retourne prendre l’air.',2);
 const model=createNeighbourLife({residents:cast,saved:{version:1,ties:[],log:[flagged,legacy,ordinary]}});
 for(const world of [model,createNeighbourLife({residents:cast,saved:model.snapshot()})]){
  const [a,b,c]=world.archive().rows;
  assert.deepEqual(a.lines,flagged.lines);assert.equal(a.privateAside,true);assert.equal(a.outcome,'interrupted');
  assert.deepEqual(b.lines,legacy.lines);assert.equal(b.privateAside,true);assert.equal(b.outcome,'interrupted');
  assert.equal(c.outcome,'thought');assert.deepEqual(c.thoughts,ordinary.lines);
 }
});

test('a calendar conversation stops for an urgent need and resumes unspoken lines only when the same pair returns',()=>{
 const where={type:'venue',buildingId:'shop',venueId:'epicerie'};
 const cast=[actor('axel',0),actor('orion',1)];
 const [axel,orion]=cast;
 for(const n of cast)n.plan={kind:'social',place:'epicerie',key:'1:friend-axel:orion|visit',
  meetingId:'axel:orion',companionId:n===axel?'orion':'axel'};
 const initialPlan=orion.plan;
 const create=saved=>createNeighbourLife({residents:cast,saved,allowDistantSpeech:true,purposefulSpeech:true,groundedOnly:true,realTime:true,
  scheduledFriendWitness:(a,b,place)=>a.id!==b.id&&place==='epicerie'});
 let city=create(),time=0;
 const rows=()=>city.archive().rows.filter(r=>r.place==='epicerie'&&r.lines.length>0);
 const step=(minute,absent=false)=>city.advance({time:time+=.25,minute,locate:n=>absent&&n===orion?null:where,visibleRoom:'street',visibleActors:[]});
 for(let i=0;i<400&&rows().at(-1)?.lines.length!==2;i++)step(2140);
 const spoken=rows().at(-1)?.lines;
 assert.equal(spoken?.length,2);
 // The need can appear between presentation frames before the plan updates.
 orion.toilet=97;
 for(let i=0;i<4;i++)step(2140);
 assert.equal(rows().at(-1)?.outcome,'interrupted');
 orion.plan={kind:'hygiene',key:'1:urgent-break',place:'home'};
 for(let i=0;i<80;i++)step(2145,true);
 assert.deepEqual(rows().flatMap(row=>row.lines),spoken);
 const saved=JSON.parse(JSON.stringify(city.snapshot()));
 assert.equal(saved.pending?.[0]?.calendarKey,initialPlan.key);
 city=create(saved);orion.toilet=30;orion.plan=initialPlan;
 for(let i=0;i<48;i++)step(2149,true);
 assert.deepEqual(rows().flatMap(row=>row.lines),spoken);
 for(let i=0;i<400;i++)step(2150);
 const completed=rows().filter(row=>row.outcome==='complete');
 assert.equal(completed.length,1);
 assert.equal(completed[0].resume?.minute,2140);
 assert.ok(completed[0].lines.length>0&&completed[0].lines.every(l=>spoken.every(before=>l[1]!==before[1])));
 assert.equal(city.snapshot().pending,undefined);
});

test('a calendar continuation respects a changed rivalry when the original pair reunites',()=>{
 const where={type:'venue',buildingId:'shop',venueId:'epicerie'};
 const cast=[actor('axel',0),actor('orion',1)];
 const [axel,orion]=cast;
 for(const n of cast)n.plan={kind:'social',place:'epicerie',key:'1:friend-axel:orion|visit',
  meetingId:'axel:orion',companionId:n===axel?'orion':'axel'};
 const initialPlan=orion.plan;
 let rivalry=0;
 const create=saved=>createNeighbourLife({residents:cast,saved,allowDistantSpeech:true,purposefulSpeech:true,groundedOnly:true,realTime:true,
  social:{relation:()=>({rivalry}),scene:()=>null,priority:()=>0,started:()=>{},completed:()=>{}},scheduledFriendWitness:(a,b,place)=>a.id!==b.id&&place==='epicerie'});
 let city=create(),time=0;
 const rows=()=>city.archive().rows.filter(r=>r.place==='epicerie'&&r.lines.length>0);
 const step=(minute,absent=false)=>city.advance({time:time+=.25,minute,locate:n=>absent&&n===orion?null:where,visibleRoom:'street',visibleActors:[]});
 for(let i=0;i<400&&rows().at(-1)?.lines.length!==2;i++)step(2140);
 const spoken=rows().at(-1)?.lines;
 assert.equal(spoken?.length,2);
 // The need can appear between presentation frames before the plan updates.
 orion.toilet=97;
 for(let i=0;i<4;i++)step(2140);
 assert.equal(rows().at(-1)?.outcome,'interrupted');
 orion.plan={kind:'hygiene',key:'1:urgent-break',place:'home'};
 for(let i=0;i<80;i++)step(2145,true);
 assert.deepEqual(rows().flatMap(row=>row.lines),spoken);
 const saved=JSON.parse(JSON.stringify(city.snapshot()));
 assert.equal(saved.pending?.[0]?.calendarKey,initialPlan.key);
 city=create(saved);orion.toilet=30;orion.plan=initialPlan;
 rivalry=45;
 for(let i=0;i<300;i++)step(2149);
 assert.deepEqual(rows().flatMap(row=>row.lines),spoken,'former allies do not continue the friendly talk during a feud');
 assert.equal(city.snapshot().pending?.[0]?.calendarKey,initialPlan.key);
 rivalry=0;
 for(let i=0;i<400;i++)step(2150);
 const completed=rows().filter(row=>row.outcome==='complete');
 assert.equal(completed.length,1);
 assert.equal(completed[0].resume?.minute,2140);
 assert.ok(completed[0].lines.length>0&&completed[0].lines.every(l=>spoken.every(before=>l[1]!==before[1])));
 assert.equal(city.snapshot().pending,undefined);
});

test('restored group headings and reprise labels cannot leak game knowledge into the Observatory',()=>{
 const residents=[actor('nova',0),actor('jade',1),actor('tao',2)];
 const lines=[['nova','Tu as une minute ?'],['jade','Oui, je t’écoute.']];
 const base={minute:800,place:'cafe',story:'',outcome:'complete',lines};
 const ordinary={...base,people:['nova','jade'],resume:{minute:750,place:'cafe',topic:'Le bouillon',question:'Tu veux goûter ?'}};
 const group={...base,people:['nova','jade','tao'],group:{
  topic:'Aurora est un jeu vidéo',left:[],
  turns:[{to:'jade',heardBy:['jade','tao']},{to:'nova',heardBy:['nova','tao']}]
 }};
 const reprise={...ordinary,minute:801,resume:{...ordinary.resume,question:'Je sais que notre ville est un jeu vidéo.'}};
 const run=createNeighbourLife({residents,saved:{version:1,ties:[],log:[group,reprise,{...ordinary,minute:802}]}});
 const [g,r,o]=run.archive().rows;
 assert.deepEqual(g.lines,lines);assert.deepEqual(g.group.turns,group.group.turns);
 assert.equal(g.group.topic,'Échange de quartier');
 assert.deepEqual(r.lines,lines);assert.equal(r.resume,undefined);
 assert.deepEqual(o.resume,ordinary.resume);
});

test('restored activity captions cannot reveal game knowledge or erase the actual activity',()=>{
 const residents=[actor('nova',0),actor('jade',1)];
 const lines=[['nova','Tu as une minute ?'],['jade','Oui, je t’écoute.']];
 const row={minute:820,place:'cafe',people:['nova','jade'],story:'',outcome:'complete',lines,context:[
  {id:'nova',kind:'work',at:'cafe',target:'',detail:'Aurora est un jeu vidéo'},
  {id:'jade',kind:'leisure',at:'cafe',target:'',detail:'Lire près de la fenêtre'}
 ]};
 const run=createNeighbourLife({residents,saved:{version:1,ties:[],log:[row]}});
 const [observed]=run.archive().rows;
 assert.deepEqual(observed.lines,lines);
 assert.deepEqual(observed.context,[{...row.context[0],detail:''},row.context[1]]);
 assert.equal(row.context[0].detail,'Aurora est un jeu vidéo');
});
