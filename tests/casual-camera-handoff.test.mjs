import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourLife} from '../public/neighbour-life.js';

function scene(distantClear){
 const residents=['ines','vega'].map((id,i)=>({id,name:id,x:i+1,z:0,energy:85,hunger:10,toilet:10,social:60,route:[],plan:{kind:'leisure',place:'cafe',key:id+'-pause'}}));
 const spoken=[];
 const life=createNeighbourLife({residents,realTime:true,groundedOnly:true,purposefulSpeech:true,allowDistantSpeech:true,
  autonomousPublicTalk:p=>p==='cafe',canNearbyTalk:()=>true,distantTalkWitness:()=>distantClear,onHeardLine:event=>spoken.push(event.text)});
 const tick=(t,near)=>life.advance({time:t,minute:600+t/60,locate:()=>({type:'venue',buildingId:'cafe',venueId:'cafe'}),
  visibleRoom:near?'cafe:cafe':'gare:gare',visibleActors:near?residents:[],observer:{x:0,z:0}});
 let t=0;
 for(;t<10&&!spoken.length;t++)tick(t,true);
 assert.equal(spoken.length,1,'the exchange really began on screen');
 for(;t<24;t++)tick(t,false);
 return {spoken,rows:life.archive().rows};
}
test('an on-camera local chat does not invent a later answer once off camera and out of hearing',()=>{
 const {spoken,rows}=scene(false);
 assert.equal(spoken.length,1);
 assert.ok(!rows.some(r=>r.outcome==='complete'&&r.lines.length>1));
});
test('leaving a visible chat does not stop the dialogue if the neighbours can still hear each other',()=>{
 const {spoken,rows}=scene(true);
 assert.ok(spoken.length>=2);
 assert.ok(rows.some(r=>r.outcome==='complete'&&r.lines.length>1));
});
