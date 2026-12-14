import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCityPlayerRequests} from '../public/city-player-requests.js';
import {createCityTexts,validateCityTexts} from '../public/city-texts.js';
const known=id=>id==='elio';
function start(saves={}){
 const actor={id:'elio',name:'Elio',energy:85,hunger:20,toilet:5,route:[],plan:{kind:'leisure',place:'cafe'},where:null};
 const texts=createCityTexts(saves.texts,{known});
 const agenda=createCityPlayerRequests({residents:[actor],saved:saves.agenda,relation:()=>5,planAt:()=>({kind:'leisure'}),isOpen:()=>true,
  onNotice:({type,row})=>texts.notify({npcId:row.npc,kind:'appointment',minute:row.at,key:row.id+(type==='waiting'?'-arrive':'-miss'),text:type==='waiting'?'Je suis arrivé.':'Le créneau est passé.'})});
 const meeting=saves.agenda?agenda.meetings()[0]:agenda.appointment('elio','cafe',600,550).row;
 actor.plan=agenda.plan(actor,{kind:'leisure'},595);
 const advance=(minute,where)=>{actor.where=where;agenda.advance({minute,locate:n=>({venueId:n.where}),active:true});};
 const pump=minute=>texts.tick({minute,open:true,appointmentNotice:n=>agenda.arrivalTextDisposition?.(n)});
 return {agenda,texts,meeting,advance,pump,save:()=>({agenda:agenda.snapshot(),texts:texts.snapshot()})};
}

test('a queued arrival survives a brief departure and only delivers once on confirmed return after reload',()=>{
 const old=start();
 old.advance(600,'cafe');
 assert.equal(old.texts.snapshot().queue.length,1);
 old.advance(601,'street');
 assert.equal(old.agenda.meetings()[0].status,'planned');
 const f=start(old.save());
 f.advance(601,'street');
 assert.deepEqual(f.pump(601),[]);
 assert.equal(f.texts.snapshot().queue.length,1);
 f.advance(602,'cafe');
 assert.deepEqual(f.pump(602).map(r=>r.text),['Je suis arrivé.']);
 assert.deepEqual(f.pump(603),[]);
 assert.equal(validateCityTexts(f.texts.snapshot(),known),true);
});

test('a queued arrival is discarded after cancellation or expiry, but the missed notice is not',()=>{
 for(const expired of [false,true]){
  const f=start();
  f.advance(600,'cafe');
  if(expired)f.advance(621,'street');
  else assert.equal(f.agenda.cancel(f.meeting.id,601),true);
  assert.deepEqual(f.pump(expired?621:601).map(r=>r.text),expired?['Le créneau est passé.']:[]);
  assert.equal(f.texts.snapshot().queue.length,0);
  assert.equal(validateCityTexts(f.texts.snapshot(),known),true);
 }
});

test('the game validates current agenda presence before delivering arrival notices',()=>{
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const tick=game.slice(game.indexOf('function tickCityCommunication()'),game.indexOf('const influence=',game.indexOf('function tickCityCommunication()')));
 assert.match(tick,/cityRequests\.advance\(\{minute:life\.minute[^\n]*\n\s*cityTexts\.tick\([^\n]*appointmentNotice:cityRequests\.arrivalTextDisposition/);
});

test('a confirmed arrival text waits through a temporary closure and sends only after reopening',()=>{
 const actor={id:'elio',name:'Elio',energy:85,hunger:20,toilet:5,route:[],plan:{kind:'leisure',place:'cafe'}};
 const texts=createCityTexts(undefined,{known});
 const notices=[];
 let open=true;
 const agenda=createCityPlayerRequests({residents:[actor],relation:()=>5,planAt:()=>({kind:'leisure'}),isOpen:()=>true,
  isOpenNow:()=>open,onNotice:({type,row})=>{notices.push(type);if(type==='waiting')texts.notify({npcId:row.npc,kind:'appointment',minute:row.at,key:row.id+'-arrive',text:'Je suis arrivé.'});}});
 const r=agenda.appointment('elio','cafe',600,550);
 assert.ok(r.ok);
 actor.plan=agenda.plan(actor,{kind:'leisure'},595);
 const advance=(minute,withPlayer=()=>false)=>agenda.advance({minute,locate:()=>({type:'venue',venueId:'cafe'}),active:true,withPlayer});
 const pump=minute=>texts.tick({minute,open:true,appointmentNotice:agenda.arrivalTextDisposition});
 advance(600);
 assert.deepEqual(notices,['waiting']);
 open=false;
 advance(601,()=>true);
 assert.equal(agenda.meetings()[0].status,'planned');
 assert.deepEqual(pump(601),[]);
 open=true;
 advance(602);
 assert.deepEqual(notices,['waiting']);
 assert.deepEqual(pump(602).map(x=>x.text),['Je suis arrivé.']);
 advance(603,()=>true);
 assert.equal(agenda.meetings()[0].status,'met');
});
