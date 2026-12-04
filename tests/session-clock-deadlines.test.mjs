import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,LIFE_PROFILES,PLACES} from '../simulation.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {buildInteriorCatalog,residentInterior} from '../interiors.mjs';
import {createCityDirector} from '../public/city-director.js';
import {createCitySupply} from '../public/city-supply.js';
import {advanceSessionGame,REAL_GAME_MINUTES_PER_SECOND,sessionClockView} from '../public/real-game-clock.js';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';

const cast=characters.filter(n=>n.id==='enzo');
const services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
const rooms=buildInteriorCatalog([{x:18,z:-62,w:12,d:12,h:24}],cast,PLACES);
const open=minute=>cityVenueOpenAt(services,'electronique',minute);
const locate=n=>residentInterior(n,rooms);

function session({saved=null,wall=0,startMinute=1379}={}){
 const life=createLifeSimulation(cast,saved,wall,{startMinute,offlineCatchUp:false,openAvenue:true,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND});
 const director=createCityDirector({residents:life.residents,saved:saved?.cityDirector});
 const supply=createCitySupply({residents:life.residents,saved:saved?.citySupply,capacityStatus:director.capacityStatus,paySupply:director.paySupply,deliverSupply:director.deliverSupply});
 const enzo=life.get('enzo');
 const tick=(seconds,active=true)=>{
  const played=advanceSessionGame(life,seconds,{active});
  supply.advance({minute:life.minute,elapsed:played,paused:!active,locate:n=>open(life.minute)?locate(n):null});
 };
 const snapshot=stamp=>({...life.snapshot(stamp),cityDirector:director.snapshot(),citySupply:supply.snapshot()});
 return {life,director,supply,enzo,tick,snapshot};
}

test('electronics closing and a paid supplier order follow active game time after reopening an older save',()=>{
 const initial=session({wall:1000});
 assert.equal(open(initial.life.minute),true);
 // Advance Enzo the last approach, if the initial cohort assigned him one.
 for(let i=0;i<600&&initial.enzo.walking;i++)initial.tick(.05);
 assert.equal(locate(initial.enzo)?.venueId,'electronique');
 assert.match(initial.supply.publicReply('enzo','Peux-tu commander des écrans ?', {minute:initial.life.minute,locate}),/passer la commande/);
 assert.equal(initial.director.journal().filter(r=>r.action==='shop_order').length,1);
 const archived={...initial.snapshot(1000),clockEpochDay:20406};
 const {save}=parseSaveImport(prepareSaveExport(archived,{exportedAt:1000}).text);
 const resumed=session({saved:save,wall:1000+4*3600_000});
 resumed.tick(4*3600,false);
 assert.equal(resumed.life.minute,save.minute);
 assert.ok(open(resumed.life.minute));
 assert.deepEqual(locate(resumed.enzo),locate(initial.enzo));
 assert.deepEqual(resumed.supply.snapshot(),save.citySupply);
 assert.deepEqual(resumed.director.snapshot(),save.cityDirector);
 let closed=0,last=open(resumed.life.minute),lastPlan=resumed.enzo.plan.key,changes=0;
 for(let i=0;i<70;i++){
  resumed.tick(1);
  const now=open(resumed.life.minute);
  if(last&&!now)closed++;
  if(resumed.enzo.plan.key!==lastPlan){changes++;lastPlan=resumed.enzo.plan.key;}
  last=now;
 }
 assert.equal(closed,1);assert.equal(changes,1);
 assert.notEqual(locate(resumed.enzo)?.venueId,'electronique');
 assert.deepEqual(resumed.director.snapshot(),save.cityDirector,'no duplicate payment/receipt while the order is in transit');
 const remaining=resumed.supply.snapshot().orders[0].remaining;
 assert.ok(remaining>16&&remaining<17);
});

test('an overnight wall-clock suspension does not roll the saved day, but playing across midnight does',()=>{
 const prior=session({startMinute:1439.5,wall:1000});
 const resumed=session({saved:prior.snapshot(1000),wall:1000+2*86_400_000});
 resumed.tick(2*86_400,false);
 assert.equal(sessionClockView(resumed.life.minute).label,'Jour 1 · 11:59 PM');
 for(let i=0;i<32;i++)resumed.tick(1);
 assert.equal(sessionClockView(resumed.life.minute).label,'Jour 2 · 12:00 AM');
});

test('ARCH-T20: foreground gaps and hidden frames accrue no speech time and no game minute',async()=>{
 const {activeFrameElapsed}=await import('../public/real-game-clock.js');
 const {createSceneClock}=await import('../public/presentation.js');
 const {life}=session(),t=createSceneClock(),before=life.minute;
 for(const [raw,active] of [[.5,false],[300,true],[0,true]]){
  t.advance(activeFrameElapsed(raw,{active}),{started:true});
  advanceSessionGame(life,raw,{active});
 }
 assert.equal(life.minute,before);assert.equal(t.seconds,0);
 t.advance(activeFrameElapsed(.5),{started:true});advanceSessionGame(life,.5);
 assert.equal(t.seconds,.5);assert.ok(life.minute>before);
});

test('ARCH-T15: rolling agenda clips to a short month without carrying dates past its visual window',async()=>{
 const {civilGameDate,civilGameMonthWindow}=await import('../lore.mjs');
 const {readFileSync}=await import('node:fs');
 const at=(y,m,d)=>(Date.UTC(y,m-1,d)-Date.UTC(2089,0,1))/60000;
 for(const [from,end] of [[[2089,1,31],[2089,2,28]],[[2092,1,31],[2092,2,29]],[[2089,12,31],[2090,1,31]]]){
  const start=at(...from),window=civilGameMonthWindow(start+778);
  assert.equal(window.start,start);
  assert.equal(window.endExclusive,at(...end)+1440);
  assert.deepEqual(civilGameDate(window.endExclusive-1),civilGameDate(at(...end)));
 }
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const section=source.slice(source.indexOf(" }else if(phoneTab==='agenda'){")+31,source.indexOf(" }else if(phoneTab==='album'){"));
 const code=section.slice(section.indexOf('  const rows='));
 const rows=[
  {npc:'lucas',venue:'cafe',status:'planned',at:at(2089,2,28),id:'inside'},
  {npc:'adam',venue:'cafe',status:'planned',at:at(2089,3,1),id:'outside'},
  {npc:'sora',venue:'cafe',status:'cancelled',at:at(2089,2,28),id:'archive'}
 ];
 const make=(tag,text)=>({tag,text,children:[],get childElementCount(){return this.children.length;},append(...nodes){this.children.push(...nodes);}});
 const phoneContent=make('section'),deps={cityRequests:{meetings:()=>rows},life:{minute:at(2089,1,31)},civilGameMonthWindow,civilGameDate,phoneContent,
  textEl:make,actionButton:label=>make('button',label),npcName:id=>id,placeNameLife:id=>id,formatWorldTime:()=>'',cinemaProgram:{publicOccurrences:()=>[]}};
 const before=structuredClone(rows);
 new Function(...Object.keys(deps),code)(...Object.values(deps));
 assert.ok(phoneContent.children.some(e=>e.tag==='article'&&e.children[0].text.startsWith('lucas')));
 const details=phoneContent.children.filter(e=>e.tag==='details');
 assert.equal(details.length,2);
 assert.match(details[0].children[1].children[0].text,/adam/);assert.match(details[1].children[1].children[0].text,/sora/);
 assert.deepEqual(rows,before);
});

test('ARCH-T20: one suspension cannot advance a walker, a paid shop order, or an ongoing exchange',async()=>{
 const {activeFrameElapsed}=await import('../public/real-game-clock.js');
 const {createSceneClock}=await import('../public/presentation.js');
 const {createNeighbourLife}=await import('../public/neighbour-life.js');
 const s=session({wall:1000}),socialClock=createSceneClock();
 for(let i=0;i<600&&s.enzo.walking;i++)s.tick(.05);
 s.supply.publicReply('enzo','Peux-tu commander des écrans ?', {minute:s.life.minute,locate});
 const goal={x:4.5,z:-2};
 Object.assign(s.enzo,{x:4.5,z:-34,walking:true,route:[goal],destination:goal,publicMotion:null});
 const actors=['nova','jade'].map((id,i)=>({id,x:i,z:0,energy:75,hunger:32,personality:'calme',plan:{kind:'social',key:'test'}}));
 const conversation=createNeighbourLife({residents:actors,groundedOnly:true,
  worldScene:(a,b)=>({topic:'La terrasse',moment:'terrasse',approach:true,delta:2,
   lines:Array.from({length:5},(_,i)=>({speakerId:i%2?b.id:a.id,listenerId:i%2?a.id:b.id,text:'Texte du scénario '+i}))}),
  generateScene:({ex})=>ex.solo?null:Promise.resolve({lines:['Tu viens ?','Un instant.','On va à la terrasse ?','Oui, allons-y.','On se rejoint là.']})
 }),cafe={type:'venue',buildingId:'b1',venueId:'cafe'};
 const frame=(raw,hidden=false)=>{
  const active=activeFrameElapsed(raw,{active:!hidden});
  const time=socialClock.advance(active,{started:true,hidden,paused:s.life.paused});
  s.tick(raw,!hidden);
  if(!hidden)conversation.advance({time,minute:s.life.minute,locate:()=>cafe});
 };
 frame(0);await Promise.resolve();
 for(let i=0;i<8;i++)frame(.5);
 const before=s.snapshot(1000),archive=structuredClone(conversation.archive().rows);
 assert.ok(before.citySupply.orders[0].remaining>0);assert.ok(s.enzo.z<goal.z);assert.ok(archive.length>0);
 for(const [gap,hidden] of [[.5,true],[25,true],[300,false],[0,false]])frame(gap,hidden);
 assert.deepEqual(s.snapshot(1000),before);assert.deepEqual(conversation.archive().rows,archive);
 assert.equal(s.life.paused,false);
 for(let i=0;i<25;i++)frame(.5);
 assert.ok(s.life.minute>before.minute);assert.ok(s.enzo.z>before.residents[0].z);
 assert.ok(conversation.archive().rows[0].lines.length>archive[0].lines.length);
 assert.equal(s.director.journal().filter(r=>r.action==='shop_order').length,1);
});
