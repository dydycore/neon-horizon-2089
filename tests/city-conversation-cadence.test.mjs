import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourLife,socialScene,validSocialLog} from '../public/neighbour-life.js';
import {contextualNeighbourLines,civilianDrive} from '../public/neighbour-topics.js';
import {createCityMemory} from '../public/city-memory.js';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
import {createLifeSimulation} from '../simulation.mjs';
import {characters} from '../characters.mjs';

const venue=(id,buildingId=id)=>({type:'venue',venueId:id,buildingId});
const actor=(id,x,kind,loc,personality='curieuse et imaginative')=>({id,name:id,x,z:0,loc,personality,energy:80,hunger:30,toilet:20,social:58,plan:{kind,place:loc.venueId,key:id+kind}});
const noSpecial={scene:()=>null,started:()=>{},completed:()=>{},priority:()=>0,relation:()=>({friendship:38})};
function run(world,duration,{minute=600,realTime=true,visible}={}){
 for(let time=0;time<=duration;time+=.65)world.advance({time,minute:minute+Math.floor(realTime?time/60:time*2),locate:n=>n.loc,...(visible?{visibleRoom:socialScene(visible[0].loc),visibleActors:visible}:{})});
 return world.archive().rows;
}
test('real-time schedules produce repeat visits to meaningful work, leisure and meal conversations without replaying an opening immediately',()=>{
 const pairs=[['axel','orion','work','gare'],['ada','sora','work','archives'],['iris','nova','leisure','jardin'],['zara','aisha','leisure','galerie'],['miko','sol','meal','cantine'],['hana','emma','meal','cafe']];
 const cast=pairs.flatMap(([a,b,kind,place])=>[actor(a,0,kind,venue(place)),actor(b,1,kind,venue(place),'douce et réservée')]);
 const world=createNeighbourLife({residents:cast,groundedOnly:true,realTime:true,social:noSpecial,thoughtFor:(n,_p,{variant=0})=>n.name+' réfléchit au prochain essai '+['sur le matériel.','avec une autre personne.','et au temps nécessaire.','et à ce qui compte vraiment.'][variant]});
 const rows=run(world,600),regular=rows.filter(row=>row.people.length===2&&row.outcome==='complete');
 const kind=k=>regular.filter(r=>r.context.every(x=>x.kind===k||k==='meal'&&x.kind==='meal_break'));
 assert.ok(regular.length>=15);
 for(const k of ['work','leisure','meal'])assert.ok(kind(k).length>=4);
 assert.ok(rows.filter(r=>r.outcome==='thought').length>=35);
 assert.ok(kind('work').every(r=>r.lines.length===4&&r.lines[2][1].endsWith('?')));
});
test('shopping, sport, and discovery use grounded questions with different listener positions',()=>{
 const a=actor('jade',0,'errand',venue('marche'));
 const b=actor('tao',1,'errand',a.loc,'réservée');
 const select=rows=>rows[0];
 const exact=contextualNeighbourLines(a,b,{place:'marche',persona:'exact',choose:select});
 const soft=contextualNeighbourLines(a,b,{place:'marche',persona:'soft',choose:select});
 assert.equal(exact[0],soft[0]);assert.notEqual(exact[1],soft[1]);assert.match(exact[0],/magasines/);
 assert.match(contextualNeighbourLines(a,b,{place:'sport',persona:'soft',choose:select})[0],/sportive/);
 assert.equal(civilianDrive(a),'curiosity');assert.equal(civilianDrive(b),'reserve');
 const cast=[a,b,actor('iris',0,'leisure',venue('sport')),actor('hana',1,'leisure',venue('sport'))];
 const separate=run(createNeighbourLife({residents:cast,realTime:true,groundedOnly:true,social:noSpecial}),75);
 for(const place of ['marche','sport'])assert.ok(separate.some(r=>r.place===place&&r.outcome==='complete'));
});
test('nearby four- and five-person groups alternate, save, and never include a passerby across the room',()=>{
 const cafe=venue('cafe'),names=['nova','jade','tao','hana','iris','lila'];
 for(const count of [4,5]){
  const cast=names.slice(0,count+1).map((id,i)=>actor(id,i===count?20:i*.55,'leisure',cafe));
  const world=createNeighbourLife({residents:cast,groundedOnly:true,realTime:true});
  const row=run(world,55,{visible:cast}).find(r=>r.group&&r.outcome==='complete');
  assert.ok(row);assert.equal(row.people.length,count);assert.equal(new Set(row.lines.map(l=>l[0])).size,count);
  assert.ok(row.group.turns.every((t,i)=>t.heardBy.length===count-1&&t.heardBy.includes(t.to)&&!t.heardBy.includes(row.lines[i][0])&&!t.heardBy.includes(cast.at(-1).id)));
  assert.ok(validSocialLog(row,id=>names.includes(id)));
  const stamp=Date.UTC(2026,10,27),saved=createLifeSimulation(characters,null,stamp).snapshot(stamp);
  assert.deepEqual(parseSaveImport(prepareSaveExport({...saved,neighbourLife:world.snapshot()},{exportedAt:stamp}).text).save.neighbourLife,world.snapshot());
 }
});
test('only people who actually heard an important comment can bring that comment back after reload',()=>{
 const cafe=venue('cafe'),cast=['nova','jade','tao','hana','iris','lila'].map((id,i)=>actor(id,i*.65,'leisure',cafe));
 const [a,b,other]=cast;
 const memory=createCityMemory({residents:cast});
 const remark='Être à la même table, ce n’est pas être obligé de parler.';
 assert.equal(memory.hear({speakerId:a.id,listenerId:b.id,text:'Bonjour, je te souhaite une bonne journée.'},{minute:600,place:'cafe',importantOnly:true}),false);
 assert.equal(memory.hear({speakerId:a.id,listenerId:b.id,text:remark},{minute:600,place:'cafe',importantOnly:true}),true);
 const again=createCityMemory({residents:cast,saved:memory.snapshot()});
 assert.equal(again.scene(a,other,{minute:605,place:'cafe',minAge:5}),null);
 const recall=again.scene(a,b,{minute:605,place:'cafe',minAge:5});
 assert.ok(recall?.lines.some(x=>/table où on peut rester sans parler/.test(x.text)));
 assert.ok(recall.lines.every(x=>!x.text.includes(remark)));
 again.complete(recall.memory,605);
 assert.equal(again.scene(a,b,{minute:606,place:'cafe',minAge:5}),null);
});

test('an outdoor group can talk at a shared park stop without holding a passerby or the route',()=>{
 const a=actor('nova',7,'leisure',venue('jardin')),b=actor('jade',8,'leisure',a.loc),c=actor('tao',8.5,'leisure',a.loc);
 const caster=[a,b,c];for(const n of caster){n.loc=null;n.z=15;n.plan={...n.plan,outdoor:true,parkPause:true};}
 const crossing=actor('hana',8,'social',venue('jardin'));crossing.loc=null;crossing.z=15;crossing.walking=true;crossing.route=[{x:3,z:20}];
 const cast=[...caster,crossing],world=createNeighbourLife({residents:cast,groundedOnly:true,realTime:true});
 world.advance({time:0,minute:600,locate:n=>n.loc,visibleRoom:'street',visibleActors:cast});
 const line=world.view({time:0,room:'street',visible:cast,observer:a})[0];
 assert.equal(line?.members?.length,3);assert.equal(line.hold,null);assert.ok(!line.members.includes(crossing.id));
 assert.equal(run(world,44,{visible:undefined}).find(r=>r.group)?.outcome,'complete');
 assert.equal(crossing.walking,true);
});

test('an actually witnessed later calendar visit can change subject after the authored dialogue is exhausted',()=>{
 const place='observatoire',loc=venue(place);
 const cast=['lyra','selene'].map((id,i)=>actor(id,i,'social',loc));
 const assign=slot=>cast.forEach((n,i)=>Object.assign(n,{plan:{kind:'social',place,key:slot+':friend-lyra:selene',meetingId:'lyra:selene',companionId:cast[1-i].id}}));
 const start=6065,later=start+4*1440,init={residents:cast,groundedOnly:true,purposefulSpeech:true,realTime:true,allowDistantSpeech:true};
 assign(3);const world=createNeighbourLife({...init,scheduledFriendWitness:()=>true});
 const first=run(world,110,{minute:start}).filter(row=>row.outcome==='complete');
 assert.equal(first.length,1);
 const saved=world.snapshot();
 assign(7);
 const absent=createNeighbourLife({...init,saved,scheduledFriendWitness:()=>false});
 assert.equal(run(absent,110,{minute:later}).filter(row=>row.outcome==='complete').length,1);
 let witnessed=true;
 const interrupted=createNeighbourLife({...init,saved,scheduledFriendWitness:()=>witnessed});
 for(let time=0;time<=100;time+=.65){
  if(interrupted.archive().rows.some(row=>row.minute>=later&&row.lines.length>=2))witnessed=false;
  interrupted.advance({time,minute:later+Math.floor(time/60),locate:n=>n.loc});
 }
 const seen=interrupted.archive().rows.filter(row=>row.minute>=later);
 assert.equal(seen.length,1);
 assert.equal(seen[0].outcome,'interrupted');
 assert.equal(seen[0].lines.length,2);
 const second=createNeighbourLife({...init,saved,scheduledFriendWitness:()=>true});
 const completed=run(second,165,{minute:later}).filter(row=>row.outcome==='complete');
 assert.equal(completed.length,2);
 assert.notEqual(completed.at(-1).lines[0][1],first[0].lines[0][1]);
 assert.deepEqual(new Set(completed.at(-1).lines.map(([id])=>id)),new Set(['lyra','selene']));
 const sameVisit=createNeighbourLife({...init,saved:second.snapshot(),scheduledFriendWitness:()=>true});
 assert.equal(run(sameVisit,110,{minute:later+4}).filter(row=>row.outcome==='complete').length,2);
 assert.equal(cast.every(n=>n.plan.place===place&&n.plan.kind==='social'),true);
});
