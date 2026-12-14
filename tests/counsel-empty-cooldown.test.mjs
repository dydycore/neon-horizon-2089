import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourLife,socialScene} from '../public/neighbour-life.js';
const room={type:'venue',venueId:'vetements',buildingId:'building-6'};
const outside={type:'not-public'};
const make=(id,x,loc)=>({id,x,z:0,loc,energy:80,hunger:20,toilet:20,plan:{key:id,kind:'leisure',place:'vetements'}});
test('an interrupted silent approach releases Zara for a new consultation, without reporting the abandoned one',()=>{
 const leon=make('leon',0,room),zara=make('zara',1,room),nova=make('nova',2,outside),cast=[leon,zara,nova];
 const delivered=[],heardAt=[];let seconds=0;
 const scheduler=createNeighbourLife({residents:cast,groundedOnly:true,purposefulSpeech:true,realTime:true,
  worldScene:(a,b)=>[a.id,b.id].includes('zara')?{
   documented:true,moment:a.id+':'+b.id,topic:'Conseil pratique',delta:2,approach:true,consultation:{actor:a.id==='zara'?b.id:a.id},
   lines:['Tu as un moment pour regarder cette fixation ?','Oui, montre-moi ce que tu as changé.','J’ai essayé les deux positions.','Compare seulement la tenue sous charge.'].map((text,i)=>({text,speakerId:i%2?b.id:a.id,listenerId:i%2?a.id:b.id}))
  }:null,onConsulted:r=>delivered.push(r.actor),onHeardLine:l=>heardAt.push({speaker:l.speakerId,listener:l.listenerId,seconds})});
 const tick=time=>{seconds=time;scheduler.advance({time,minute:640+time/60,locate:n=>n.loc,
  visibleRoom:socialScene(room),visibleActors:cast.filter(n=>n.loc===room)});};
 tick(0);leon.loc=outside;nova.loc=room;
 tick(.65);tick(1.3);tick(1.95);
 assert.deepEqual(scheduler.speakingWith('nova'),[]);assert.deepEqual(delivered,[]);
 for(let t=2.6;t<=26;t+=.65)tick(t);
 const newLine=heardAt.find(l=>[l.speaker,l.listener].includes('nova'));
 assert.ok(newLine&&newLine.seconds<4,'the new visit begins before the old long cooldown ends');
 assert.deepEqual(delivered,['nova']);
 const rows=scheduler.archive().rows.filter(r=>r.lines.length>1);
 assert.equal(rows.length,1);
 assert.deepEqual(rows[0].people.slice().sort(),['nova','zara']);
 assert.equal(rows[0].outcome,'complete');
});
