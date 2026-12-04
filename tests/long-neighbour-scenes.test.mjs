import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourLife,validSocialLog} from '../public/neighbour-life.js';
import {longNeighbourScene,longTalkInfo} from '../public/long-neighbour-scenes.js';
import {createLifeSimulation} from '../simulation.mjs';
import {characters} from '../characters.mjs';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';

const free=(id,x=0)=>({id,x,z:0,energy:82,hunger:16,toilet:20,plan:{kind:'leisure',key:id+':leisure',place:'cafe'},route:[],social:70,personality:id==='ada'?'analytique':'réservée'});
const participants=()=>[free('ada'),free('tao',.8)];
const locate=()=>({type:'venue',buildingId:'fixture',venueId:'cafe'});
test('long conversation grows with closeness, has answered relaunches and ends on a statement',()=>{
 const [a,b]=participants();
 for(const [friendship,count] of [[12,16],[56,20],[87,24]]){
  const scene=longNeighbourScene(a,b,{place:'cafe',minute:1100,relation:{friendship}});
  assert.equal(scene.lines.length,count);
  assert.equal(longTalkInfo(scene.beat).part,1);
  assert.ok(scene.lines.every((l,i)=>l.text.length<=165&&(!i||l.speakerId!==scene.lines[i-1].speakerId)));
  for(let i=2;i<count-2;i+=4){
   const [q,answer,elaboration]=scene.lines.slice(i,i+3);
   assert.match(q.text,/\?$/);assert.match(answer.text,/^[^?]+[.][^?]+\?$/);
   assert.doesNotMatch(elaboration.text,/\?$/);
  }
  assert.doesNotMatch(scene.lines.at(-1).text,/\?$/);
 }
});
test('while walking or on shift there is no long dialogue; next chapter continues the same thread without repeating questions',()=>{
 const [a,b]=participants(),m=1100;
 assert.equal(longNeighbourScene(a,b,{place:'street',minute:m}),null);
 assert.equal(longNeighbourScene(a,{...b,walking:true},{place:'cafe',minute:m}),null);
 assert.equal(longNeighbourScene(a,{...b,plan:{kind:'work'}},{place:'cafe',minute:m}),null);
 const first=longNeighbourScene(a,b,{place:'cafe',minute:m,relation:{friendship:88}});
 const row={beat:first.beat,minute:m,outcome:'complete',lines:first.lines.map(l=>[l.speakerId,l.text])};
 const second=longNeighbourScene(b,a,{place:'cafe',minute:m+95,relation:{friendship:88},history:[row]});
 assert.equal(longTalkInfo(second.beat).part,2);
 assert.equal(second.lines[0].speakerId,first.lines[0].speakerId);
 assert.match(second.lines[0].text,/L’autre fois/);
 const asked=new Set(first.lines.filter(l=>l.text.endsWith('?')).map(l=>l.text));
 assert.ok(second.lines.every(l=>!asked.has(l.text)));
 assert.notEqual(longTalkInfo(longNeighbourScene(a,b,{place:'cafe',minute:m+95,history:[{...row,outcome:'interrupted'}]}).beat).part,2);
});
test('a long exchange runs on the actual archive path and survives reload; urgent departure does not invent answers',()=>{
 const res=participants();
 const w=createNeighbourLife({residents:res,allowLongTalk:()=>true,social:{relation:()=>({friendship:85}),priority:()=>0,started:()=>{},completed:()=>{}}});
 for(let t=0;t<=14;t+=.5)w.advance({time:t,minute:1100+t/60,locate});
 const early=w.archive().rows.find(r=>r.beat?.startsWith('echange:'));
 assert.ok(early);assert.equal(early.outcome,'active');assert.ok(early.lines.length<8);
 for(let t=14.5;t<=169;t+=.5)w.advance({time:t,minute:1100+t/60,locate});
 const row=w.archive().rows.find(r=>r.beat?.startsWith('echange:'));
 assert.equal(row.lines.length,24);assert.equal(row.outcome,'complete');
 assert.ok(validSocialLog(row,id=>res.some(n=>n.id===id)));
 assert.ok(!validSocialLog({...row,beat:undefined},id=>res.some(n=>n.id===id)));
 const restored=createNeighbourLife({residents:res,saved:w.snapshot()});assert.deepEqual(restored.archive().rows,[row]);
 const life=createLifeSimulation(characters);
 const pkg=prepareSaveExport({...life.snapshot(1),neighbourLife:w.snapshot()});
 assert.equal(parseSaveImport(pkg.text).save.neighbourLife.log[0].lines.length,24);
 const interrupted=createNeighbourLife({residents:res,allowLongTalk:()=>true});
 for(let t=0;t<=28;t+=.5){
  if(t===14)res[1].plan={kind:'work',key:'tao:shift',place:'cafe'};
  interrupted.advance({time:t,minute:1300+t/60,locate});
 }
 const partial=interrupted.archive().rows.find(r=>r.beat);
 assert.equal(partial.outcome,'interrupted');assert.ok(partial.lines.length<10);
});
