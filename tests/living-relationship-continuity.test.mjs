import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourLife,validSocialLog,socialScene} from '../public/neighbour-life.js';
import {livingThreadIndex} from '../public/relation-continuity.js';

const line=(a,b,text)=>({speakerId:a,listenerId:b,text});
const people=['tao','oscar'];
const actor=id=>({id,name:id,x:id==='tao'?1:2,z:1,hunger:25,energy:75,toilet:25,route:[],plan:{kind:'social',key:'free'}});
const base={minute:780,place:'cafe',people,story:'',outcome:'complete',lines:[['tao','Je veux refaire mon bouillon.'],['oscar','Je veux y goûter.']],
 thread:{kind:'project',actor:'tao',title:'refaire un bouillon plus léger'}};

test('same participants remember a specific project after reload in a different public room',()=>{
 const a=actor('tao'),b=actor('oscar');const residents=[a,b];
 assert.equal(validSocialLog(base,id=>people.includes(id)),true);
 const saved=JSON.parse(JSON.stringify({version:1,log:[base],ties:[]}));
 const w=createNeighbourLife({residents,saved,purposefulSpeech:true,groundedOnly:true});
 assert.equal(w.continuity(1500).length,1);
 const location={type:'venue',buildingId:'b',venueId:'galerie'};
 for(let t=0;t<=15;t++) w.advance({time:t,minute:1500+t/60,locate:()=>location,visibleRoom:socialScene(location),visibleActors:residents});
 const row=w.snapshot().log.at(-1);
 assert.equal(row.thread.source,780);
 assert.equal(row.place,'galerie');assert.equal(row.lines[0][0],'oscar');
 assert.match(row.lines[0][1],/bouillon/);assert.doesNotMatch(row.lines[1][1],/j’ai réussi|j’ai préparé/);
 assert.equal(w.continuity(1501).length,0);
 const updated=createNeighbourLife({residents,saved:JSON.parse(JSON.stringify(w.snapshot())),groundedOnly:true});
 assert.equal(updated.continuity(1502).length,0);
});

test('Angel tracks established topics, not private talk, interrupted first turns, strangers or fabricated outcomes',()=>{
 const a=actor('tao'),b=actor('oscar');
 const log=[base,{...base,minute:800,outcome:'interrupted'},
  {...base,minute:810,privateAside:true},{...base,minute:820,lines:[base.lines[0]]}];
 const x=livingThreadIndex(log,900);
 assert.deepEqual(x.pending.map(t=>t.minute),[780]);
 assert.equal(x.scene(a,actor('rio'),{place:'cafe'}),null);
 assert.equal(x.scene({...a,walking:true},b,{place:'cafe'}),null);
 const conflict={...base,outcome:'disagreement',thread:{...base.thread,kind:'friction'}};
 const reply=livingThreadIndex([conflict],900).scene(a,b,{place:'cafe'});
 assert.equal(reply.delta,0);assert.match(reply.lines[1].text,/pas changé d’avis/);
 assert.equal(livingThreadIndex([base],9000).pending.length,0);
});

test('a documented topic can resume on a safe street without the player, but not if sight is lost',()=>{
 const a={...actor('tao'),x:7,z:5},b={...actor('oscar'),x:7,z:6};
 function run({distant=true,clear=()=>true,visible=()=>true,stop=()=>true,heard=[]}={}){
  let time=0;
  const w=createNeighbourLife({residents:[a,b],saved:{version:1,log:[base],ties:[]},groundedOnly:true,purposefulSpeech:true,realTime:true,
   allowDistantSpeech:distant,autonomousPublicTalk:p=>p==='street',passingWitness:n=>visible(time,n)?n:null,
   distantTalkWitness:()=>clear(time),canGreet:()=>clear(time),canStopHere:()=>stop(time),onHeardLine:e=>heard.push(e)});
  for(time=0;time<=15;time+=.25) w.advance({time,minute:2220+time/60,locate:()=>null,visibleRoom:'venue:elsewhere:cafe',visibleActors:[]});
  return w.archive().rows.filter(r=>r.thread?.source===base.minute);
 }
 const normal=run();
 assert.equal(normal.length,1);
 assert.equal(normal[0].place,'street');assert.equal(normal[0].outcome,'deferred');assert.equal(normal[0].lines.length,2);
 assert.match(normal[0].lines[0][1],/bouillon/);
 assert.equal(run({distant:false}).length,0);
 assert.equal(run({visible:()=>false}).length,0);
 assert.equal(run({stop:()=>false}).length,0);
 assert.equal(run({clear:()=>false}).length,0);
 const heard=[];
 assert.equal(run({clear:t=>t<1,heard}).length,0);
 assert.equal(heard.length,1);assert.match(heard[0].text,/bouillon/);
});

test('an indoor reprise needs actual speaking distance, even within the same venue',()=>{
 const a=actor('tao'),b=actor('oscar'),residents=[a,b];
 const location={type:'venue',buildingId:'b',venueId:'galerie'},room=socialScene(location);
 function run({local=false,visible=()=>true,heard=[]}={}){
  let time=0;
  const w=createNeighbourLife({residents,saved:{version:1,log:[base],ties:[]},groundedOnly:true,purposefulSpeech:true,realTime:true,
   allowDistantSpeech:true,autonomousPublicTalk:p=>p==='galerie',
   distantTalkWitness:()=>visible(time),canNearbyTalk:()=>visible(time),onHeardLine:e=>heard.push(e)});
  for(time=0;time<=15;time+=.25) w.advance({time,minute:2220+time/60,locate:()=>location,
   visibleRoom:local?room:'venue:elsewhere:cafe',visibleActors:local?residents:[]});
  return w.archive().rows.filter(r=>r.thread?.source===base.minute);
 }
 for(const local of [true,false]){
  assert.equal(run({local}).length,1);
  assert.equal(run({local,visible:()=>false}).length,0);
  const heard=[];
  assert.equal(run({local,visible:t=>t<1,heard}).length,0);
  assert.equal(heard.length,1);assert.match(heard[0].text,/bouillon/);
 }
});

test('a restored topic with metagame knowledge cannot seed continuity, but its ordinary dialogue is preserved',()=>{
 const residents=people.map(actor);
 const saved=JSON.parse(JSON.stringify({version:1,log:[{
  ...base,thread:{...base.thread,title:'Aurora est un jeu vidéo'}
 }],ties:[]}));
 const w=createNeighbourLife({residents,saved,groundedOnly:true});
 assert.deepEqual(w.archive().rows[0].lines,base.lines);
 assert.equal(w.archive().rows[0].thread,undefined);
 assert.equal(w.continuity(900).length,0);
});
