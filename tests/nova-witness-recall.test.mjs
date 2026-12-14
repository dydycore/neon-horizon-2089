import test from 'node:test';
import assert from 'node:assert/strict';
import {createResidentBeliefs} from '../public/resident-beliefs.js';
import {createNeighbourLife,socialScene,validSocialLog} from '../public/neighbour-life.js';
import {readFileSync} from 'node:fs';
import {isPlayerGreetingSightClear} from '../public/player-greetings.js';

const location={type:'venue',venueId:'atelier',buildingId:'atelier-b'},
  data=['nova','kael','jade'].map((id,i)=>({id,name:id,x:i*.9,z:0,energy:80,hunger:20,toilet:10,credits:20,xp:7,outlook:'skeptic',plan:{kind:'leisure',place:'atelier',key:id}}));
const [nova,kael,jade]=data,peer={actor:'nova',partner:'kael',stage:'verified',minute:600,place:'atelier'};
test('only the verified witness and Nova can recall the trial; matching outlook does not erase real knowledge',()=>{
 const registry=createResidentBeliefs({residents:data});
 assert.equal(registry.observeSharedProject({...peer,present:false}),false);
 assert.equal(registry.observeSharedProject({...peer,stage:'advised',present:true}),false);
 assert.equal(registry.novaWitnessDialogue('nova','kael',{minute:640,place:'atelier'}),null);
 assert.ok(registry.observeSharedProject({...peer,present:true}));
 assert.equal(registry.novaWitnessDialogue('nova','kael',{minute:605,place:'atelier'}),null);
 assert.equal(registry.novaWitnessDialogue('nova','jade',{minute:640,place:'atelier'}),null);
 assert.equal(registry.novaWitnessDialogue('kael','jade',{minute:640,place:'atelier'}),null);
 const copy=createResidentBeliefs({residents:data,saved:registry.snapshot()});
 const scene=copy.novaWitnessDialogue('kael','nova',{minute:640,place:'atelier'});
 assert.equal(scene.lines[0].speakerId,'kael');
 assert.match(scene.lines[3].text,/J’aimerais/);
 assert.equal(scene.delta,1);
 assert.equal(copy.novaWitnessDialogue('nova','kael',{minute:4921,place:'atelier'}),null);
});

test('later physical exchange is actually spoken, is not AI-rewritten, is saved and does not repeat',()=>{
 const registry=createResidentBeliefs({residents:data});
 registry.observeSharedProject({...peer,present:true});
 let world,rewrites=0;
 const opts={residents:[nova,kael],groundedOnly:true,purposefulSpeech:true,realTime:true,
   worldScene:(a,b,ctx)=>registry.novaWitnessDialogue(a.id,b.id,{...ctx,heard:world.heardTopic}),
   polishScene:()=>{rewrites++;return null;}};
 world=createNeighbourLife(opts);
 function run(m){for(let time=0;time<=50;time+=.65)world.advance({time,minute:m,locate:()=>location,visibleRoom:socialScene(location),visibleActors:[nova,kael]});}
 run(640);
 const row=world.archive().rows.find(r=>r.subject==='Retour sur l’essai de Nova');
 assert.equal(row.outcome,'complete');
 assert.equal(row.lines.length,4);assert.equal(row.lines[0][0],'kael');
 assert.ok(validSocialLog(row,id=>[nova.id,kael.id].includes(id)));
 assert.equal(rewrites,0);
 assert.equal(nova.credits,20);assert.equal(nova.xp,7);
 world=createNeighbourLife({...opts,saved:world.snapshot()});
 assert.ok(world.heardTopic(row.subject,['kael','nova'],600));
 run(700);
 assert.equal(world.archive().rows.filter(r=>r.subject===row.subject).length,1);
});

test('the real game connector declines a passing, far or screened listener even if their memory exists',()=>{
 const registry=createResidentBeliefs({residents:data});
 registry.observeSharedProject({...peer,present:true});
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const fn=source.slice(source.indexOf('function novaProjectRecall('),source.indexOf('function neighbourWorldScene('));
 const positions=(a,b,colliders=[])=>new Function('alcohol','residentBeliefs','neighbourLife','groundedSocialLocation','goalRoomSample','isPlayerGreetingSightClear',
 fn+';return novaProjectRecall;')({stage:()=>0},registry,{heardTopic:()=>false},()=>location,()=>({actors:new Map([[a.id,a],[b.id,b]]),room:{activityStations:[],colliders}}),isPlayerGreetingSightClear);
 const ctx={place:'atelier',minute:640};
 assert.ok(positions(nova,kael)(nova,kael,ctx));
 assert.equal(positions(nova,kael)(nova,{...kael,walking:true},ctx),null);
 assert.equal(positions(nova,{...kael,x:6})(nova,kael,ctx),null);
 assert.equal(positions(nova,kael,[{x:.45,z:0,w:.25,d:.6,h:3}])(nova,kael,ctx),null);
 assert.equal(positions(nova,jade)(nova,jade,ctx),null);
});
