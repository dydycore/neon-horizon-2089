import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourLife,passingGreeting,validSocialLog} from '../public/neighbour-life.js';
import {createResidentInitiatives} from '../public/resident-initiative.js';

const a={id:'lea',x:7,z:-26,personality:'curieuse',energy:70,hunger:35,toilet:20,walking:true,plan:{kind:'leisure',place:'jardin',key:'loisir'}};
const b={...a,id:'tom',x:8,personality:'réservé',key:'pause'};
const mood=(joie,peur=8)=>()=>({scores:{joie,peur}});
const ordinary={distance:1,relation:{friendship:72},emotionFor:mood(38)};
const eligibleMinute=(start=600)=>Array.from({length:28},(_,i)=>start+i*20).find(minute=>passingGreeting(a,b,{...ordinary,minute}));

test('passing greetings depend on actual emotion, hostility, proximity and personality',()=>{
 const minute=eligibleMinute(),base={...ordinary,minute};
 assert.ok(Number.isFinite(minute));
 const greeting=passingGreeting(a,b,base);
 assert.equal(greeting.lines[0].speakerId,a.id);
 assert.deepEqual(passingGreeting(b,a,base),greeting);
 assert.ok(greeting.lines.every(l=>/salut|bonjour|journée|matin|bonsoir|soirée|merci/i.test(l.text)));
 for(const ctx of [{...base,emotionFor:mood(7,38)},{...base,relation:{enmity:51}},
  {...base,tie:{affinity:-5}},{...base,distance:3}])assert.equal(passingGreeting(a,b,ctx),null);
 assert.equal(passingGreeting({...a,busy:true},b,base),null);
});

test('a visible passing greeting completes without stopping, reappearing after reload, or feeding memory',()=>{
 const minute=eligibleMinute();
 const run=(sim,actors,report)=>{
  for(let time=1;time<=17;time+=.2){
   sim.advance({time,minute,locate:()=>null,visibleRoom:'street',visibleActors:actors});
   const lines=sim.view({time,room:'street',visible:actors,observer:a});
   if(lines.length)report?.(lines);
  }
 };
 const residents=[a,b],options={residents,groundedOnly:true,realTime:true,emotionFor:ordinary.emotionFor,social:{relation:()=>ordinary.relation,scene:()=>null,
  completed(){assert.fail('passing greeting altered relationship');}},memory:{scene:()=>null,hear(){assert.fail('passing greeting entered factual memory');}}};
 const sim=createNeighbourLife(options);let visible=0;
 run(sim,residents,lines=>{visible++;assert.ok(lines.every(l=>l.hold===null));});
 assert.ok(visible>0);
 const rows=sim.archive().rows;
 assert.equal(rows.length,1);
 assert.equal(rows[0].subject,'Salut au passage');
 assert.equal(rows[0].outcome,'complete');
 assert.ok(validSocialLog(rows[0],id=>residents.some(n=>n.id===id)));
 const reloaded=createNeighbourLife({...options,saved:sim.snapshot()});
 run(reloaded,residents);
 assert.equal(reloaded.archive().rows.length,1);
 const blocked=createNeighbourLife({...options,residents:[a,{...b,motionQueued:true}]});
 run(blocked,[a,{...b,motionQueued:true}]);
 assert.equal(blocked.archive().rows.length,0);
});

test('daily emotion is stable across reload and changes with day and current needs',()=>{
 const actor={...a,walking:false};
 const create=saved=>createResidentInitiatives({residents:[actor],saved});
 const sim=create(),base=sim.emotionFor(actor.id,600);
 assert.deepEqual(base,sim.emotionFor(actor.id,609));
 assert.deepEqual(base,create(sim.snapshot()).emotionFor(actor.id,600));
 assert.ok([1,2,3,4,5].some(d=>sim.emotionFor(actor.id,600+1440*d).scores.joie!==base.scores.joie));
 actor.hunger=84;
 assert.ok(sim.emotionFor(actor.id,600).scores.joie<base.scores.joie);
});

test('a real blocked object test adds worry; a verified retry adds joy, then fades',()=>{
 const make=stages=>createResidentInitiatives({residents:[a,b],profiles:{lea:{work:'atelier',goal:'Tester une fixation'}},
  saved:{version:1,rows:stages.map((stage,i)=>({actor:a.id,stage,minute:600+i,place:'atelier',partner:i>=3?b.id:null}))}});
 const blocked=make(['goal','tested','blocked']);
 const resolved=make(['goal','tested','blocked','advised','adapted','verified']);
 const baseline=make([]);
 assert.ok(blocked.emotionFor(a.id,606).scores.peur>baseline.emotionFor(a.id,606).scores.peur);
 assert.ok(resolved.emotionFor(a.id,606).scores.joie>baseline.emotionFor(a.id,606).scores.joie);
 assert.deepEqual(resolved.emotionFor(a.id,900),baseline.emotionFor(a.id,900));
});
