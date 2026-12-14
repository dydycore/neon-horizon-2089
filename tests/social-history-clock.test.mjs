import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourLife,validSocialLog} from '../public/neighbour-life.js';
const pair=['ines','vega'];
const row=(minute,topic,extra={})=>({people:pair,minute,place:'cafe',subject:'Conversation sociale',story:'',outcome:'complete',origin:'openai',
 lines:[['ines',topic],['vega','Moi aussi, le début était drôle.']],...extra});
const recent=row(450,'J’ai aimé le film de quartier.');
const future=row(940,'Je me rappelle le concert qui a suivi.');
function run(rows,start=600,seconds=1800){
 const people=pair.map((id,i)=>({id,name:id,x:1+i,z:0,energy:80,hunger:20,toilet:15,social:50,route:[],
  plan:{kind:'leisure',place:'cafe',key:id+'-pause'}}));
 let sent,t=0;
 const model=createNeighbourLife({residents:people,saved:{version:1,ties:[],log:rows},groundedOnly:true,
  purposefulSpeech:true,realTime:true,allowDistantSpeech:true,autonomousPublicTalk:p=>p==='cafe',
  generatePublicSocial:x=>{if(!sent)sent=x;return new Promise(()=>{});}});
 for(;!sent&&t<seconds;t++)model.advance({time:t,minute:start+t/60,visibleRoom:'gare:gare',visibleActors:[],
  locate:()=>({type:'venue',buildingId:'cafe',venueId:'cafe'})});
 return {sent,archive:model.archive().rows};
}
test('a future restored conversation does not silence a pair or enter current generator context',()=>{
 assert.ok([recent,future].every(x=>validSocialLog(x,id=>pair.includes(id))));
 for(const extra of [future,{...future,outcome:'interrupted'}]){
  const {sent,archive}=run([recent,extra]);
  assert.ok(sent);
  assert.deepEqual(sent.socialHistory.map(x=>x.minute),[450]);
  assert.deepEqual(sent.priorTopics.map(x=>x.minute),[450]);
  assert.equal(sent.avoid.length,2,'only the current prior exchange enters the anti-repeat list');
  assert.ok(archive.some(x=>x.minute===940),'keeps archive history intact');
 }
});
test('an elapsed real conversation resumes eligibility without bypassing its cooldown',()=>{
 const beforeCooldown=run([recent,future],940,300);
 assert.equal(beforeCooldown.sent,undefined);
 const afterCooldown=run([recent,future],1010);
 assert.ok(afterCooldown.sent);
 assert.deepEqual(afterCooldown.sent.socialHistory.map(x=>x.minute),[940]);
});
