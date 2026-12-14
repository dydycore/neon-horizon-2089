import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {PLACES} from '../simulation.mjs';
import {getCharacterLifeProfile} from '../lore.mjs';
import {RESIDENT_GOAL_CATALOG as catalog} from '../public/resident-goal-catalog.js';
import {createResidentLifeGoals,residentGoalIntentAt,residentGoalsCatalog,validGoalCatalog,validateResidentLifeGoals} from '../public/resident-life-goals.js';
import {trainingArchiveRows} from '../public/city-observer.js';
const who='orion';
const resident=(place='observatoire')=>({id:who,x:PLACES[place].x,z:PLACES[place].z,energy:75,hunger:30,
 plan:{key:'leisure',kind:'leisure',place}});
const school=(venueId)=>({type:'venue',venueId,buildingId:'confirmed-room'});
function feed(goals,start,count,locate,station,paused=false){
 for(let m=start;m<start+count;m++)goals.advance({minute:m,locate,station,paused});
}
test('canonical fifty: 3–4 short, 2 medium, 1 long grounded plan with canon ambitions and school modules',()=>{
 assert.equal(validGoalCatalog(characters,PLACES),true);
 assert.equal(characters.length,50);
 for(const n of characters){
  const plans=residentGoalsCatalog(n.id);
  assert.ok([6,7].includes(plans.length));
  assert.equal(plans.filter(p=>p.horizon==='Moyen terme').length,2);
  assert.equal(plans.filter(p=>p.horizon==='Long terme').length,1);
  assert.equal(catalog[n.id][2].title,getCharacterLifeProfile(n.id).desire);
 }
});
test('an aspiration chooses a real optional trip; it does not replace shifts, appointments or unmet needs',()=>{
 const n=resident(),base={...n.plan,place:'cafe'};
 const goals=createResidentLifeGoals({residents:[n],places:PLACES,baseAt:()=>base,venueOpen:()=>true});
 const slots=[900,2340,3780].map(m=>[m,goals.route(n,base,m)]);
 const [m,route]=slots.find(([,r])=>r);
 assert.equal(route.place,'observatoire');assert.equal(route.key,'leisure|objectif:short-core:0');
 for(const kind of ['work','meal','hygiene','sleep','rest'])assert.equal(goals.route(n,{...base,kind},m),null);
 assert.equal(goals.route(n,{...base,meetingId:'confirmed'},m),null);
 n.energy=19;assert.equal(goals.route(n,base,m),null);
 n.energy=70;
 const closed=createResidentLifeGoals({residents:[n],places:PLACES,baseAt:()=>base,venueOpen:()=>false});
 assert.equal(closed.route(n,base,m),null);assert.equal(closed.summary(m).pending[0].id,who);
});
test('only actually present residents gain visit progress, and a completed visit persists without spoiling the whole plan',()=>{
 const n=resident();let goals=createResidentLifeGoals({residents:[n]});
 feed(goals,100,10,()=>null);assert.equal(goals.report(who,120).done,0);
 feed(goals,120,10,()=>school('observatoire'),undefined,true);assert.equal(goals.report(who,130).done,0);
 n.walking=true;feed(goals,130,8,()=>school('observatoire'));assert.equal(goals.report(who,138).done,0);
 n.walking=false;feed(goals,140,4,()=>school('observatoire'));assert.equal(goals.report(who,144).done,1);
 const save=goals.snapshot();assert.equal(validateResidentLifeGoals(save,id=>id===who),true);
 goals=createResidentLifeGoals({residents:[n],saved:save});
 assert.equal(goals.report(who,182).done,1);
 const intent=goals.currentIntent(who,182);
 assert.deepEqual(intent,residentGoalIntentAt(who,intent.index));
 assert.deepEqual(Object.keys(intent).sort(),['index','label','place']);
 assert.equal(validateResidentLifeGoals({version:1,rows:[{id:who,minute:0,step:3}]},x=>x===who),false);
});
test('practice needs time at a real station, study requires matching verified exercise, and no credit from old lessons',()=>{
 const n=resident(),saved={version:1,rows:[{id:who,minute:200,step:0}]};
 const goals=createResidentLifeGoals({residents:[n],saved,places:PLACES});
 Object.assign(n.plan,{place:'gare',goalTrack:'short-core',goalTrackStep:1});
 feed(goals,234,10,()=>school('gare'),()=>false);assert.equal(goals.report(who,243).done,1);
 feed(goals,246,8,()=>school('gare'),()=>true);assert.equal(goals.report(who,253).done,2);
 Object.assign(n.plan,{goalTrack:'medium-core',goalTrackStep:0});
 const schoolRecord={npc:who,module:'repair',started:1800,minute:1819,verified:true,xp:1};
 assert.equal(goals.graduate({...schoolRecord,started:1510}),false);
 assert.equal(goals.graduate({...schoolRecord,verified:false}),false);
 assert.equal(goals.graduate({...schoolRecord,module:'archive'}),false);
 assert.equal(goals.graduate(schoolRecord),true);
 assert.equal(goals.graduate(schoolRecord),false);
 assert.equal(goals.report(who,1820).done,3);
});
test('a blocked project leaves another short plan eligible, and routes have distinct keys',()=>{
 const n=resident(),base={...n.plan,place:'cafe'};
 const goals=createResidentLifeGoals({residents:[n],places:PLACES,baseAt:()=>base,venueOpen:id=>id!=='observatoire'});
 const slots=[900,2340,3780].map(m=>[m,goals.route(n,base,m)]);
 const [m,route]=slots.find(([,r])=>r);
 assert.notEqual(route.place,'observatoire');assert.match(route.key,/\|objectif:short-[abc]:0$/);
 assert.ok(goals.report(who,m).blockedTracks.some(row=>row.track==='short-core'));
 n.plan=route;assert.equal(goals.route(n,base,m+1).key,route.key);
});
test('a lost outing keeps its goal but rotates to another available project on the next discretionary slot',()=>{
 const n=resident(),base={...n.plan,place:'cafe'};
 let future=base;
 const goals=createResidentLifeGoals({residents:[n],places:PLACES,baseAt:()=>future,venueOpen:()=>true});
 const [m,route]=[900,2340,3780].map(m=>[m,goals.route(n,base,m)]).find(([,r])=>r);
 assert.equal(route.goalTrack,'short-core');
 n.plan=route;
 future={...base,key:'another-leisure'};
 const other=goals.route(n,future,m+30);
 assert.ok(other);
 assert.notEqual(other.goalTrack,route.goalTrack);
 assert.equal(goals.report(who,m+30).done,0);
});
test('legacy serial save migrates exactly and completing one short alone unlocks both medium goals',()=>{
 const n=resident();
 const saved={version:1,rows:[{id:who,minute:100,step:0},{id:who,minute:140,step:1},{id:who,minute:1580,step:2}]};
 const goals=createResidentLifeGoals({residents:[n],saved,places:PLACES});
 const converted=goals.snapshot();
 assert.equal(converted.version,2);
 assert.deepEqual(converted.rows.map(r=>[r.track,r.step]),[['short-core',0],['short-core',1],['medium-core',0]]);
 assert.equal(validateResidentLifeGoals(converted,id=>id===who),true);
 assert.ok(goals.report(who,1580).plan.filter(p=>p.horizon==='Moyen terme').every(p=>p.status!=='done'));
 assert.equal(goals.report(who,1579).plan.find(p=>p.id==='medium-a').status,'later');
 assert.equal(goals.report(who,1580).plan.find(p=>p.id==='medium-a').status,'available');
 assert.equal(validateResidentLifeGoals({...converted,rows:[...converted.rows,{id:who,track:'long-core',step:0,minute:1581}]},id=>id===who),false);
 assert.equal(validateResidentLifeGoals({...converted,rows:[...converted.rows,{id:who,track:'short-a',step:0,minute:1580}]},id=>id===who),false);
 const withMedium={version:2,rows:[...converted.rows,{id:who,track:'medium-core',step:1,minute:1620}]};
 assert.equal(validateResidentLifeGoals(withMedium,id=>id===who),true);
 const later=createResidentLifeGoals({residents:[n],saved:withMedium});
 assert.equal(later.report(who,4500).plan.find(p=>p.id==='long-core').status,'available');
 assert.ok(later.report(who,4500).plan.filter(p=>p.id==='medium-a'||p.id==='short-a').every(p=>p.status==='available'));
 assert.equal(new Set(goals.report(who,1600).plan.flatMap(p=>p.steps.map(s=>s.index))).size,goals.report(who,1600).total);
});
test('contact requires the actual partner and place; navigating or incomplete dialogue never counts',()=>{
 const def=characters.flatMap(n=>residentGoalsCatalog(n.id).filter(p=>p.horizon==='Court terme').flatMap(p=>p.steps.filter(s=>s.kind==='contact').map(s=>({id:n.id,s})))).find(Boolean);
 assert.ok(def,'written catalogue includes a short goal with a contact');
 const {id,s}=def,n={...resident(s.place),id},peer={...resident(s.place),id:s.partner};
 const saved={version:2,rows:Array.from({length:s.step},(_,i)=>({id,minute:100+i*40,step:i,track:s.track}))};
 const goals=createResidentLifeGoals({residents:[n,peer],saved,places:PLACES});
 const e={actor:id,partner:s.partner,place:s.place,minute:250,completed:true,track:s.track,step:s.step};
 feed(goals,224,8,()=>school(s.place),()=>true);
 assert.equal(goals.report(id,250).plan.find(p=>p.id===s.track).steps[s.step].state,'next');
 assert.equal(goals.contact({...e,completed:false}),false);
 assert.equal(goals.contact({...e,partner:'missing'}),false);
 assert.equal(goals.contact({...e,place:'missing'}),false);
 assert.equal(goals.contact({...e,step:99}),false);
 assert.equal(goals.contactIntent(id,s.partner,s.place,250)?.track,s.track);
 assert.equal(goals.contact(e),true);
 assert.equal(goals.contact(e),false);
 assert.equal(goals.report(id,250).plan.find(p=>p.id===s.track).steps[s.step].state,'done');
});
test('a terminal transcript never invents a second human participant',()=>{
 const [row]=trainingArchiveRows([{minute:3,mentorId:null,npc:who,subject:'Examen',transcript:[{speakerId:null,text:'Question',stage:'test'},{speakerId:who,text:'Réponse',stage:'réponse'}]}]);
 assert.deepEqual(row.people,[who]);assert.deepEqual(row.lines.map(l=>l[0]),['terminal-ecole',who]);
});

test('a brief interruption between samples cannot finish a practice session',()=>{
 const n=resident('gare');
 Object.assign(n.plan,{goalTrack:'short-core',goalTrackStep:1});
 const goals=createResidentLifeGoals({residents:[n],saved:{version:1,rows:[{id:who,minute:200,step:0}]},places:PLACES});
 const locate=()=>school('gare');
 const at=(minute,available=true)=>goals.advance({minute,locate,station:()=>available});
 for(let m=246;m<=251;m++)at(m);
 assert.equal(goals.report(who,251).done,1);
 // A short interruption is observed although less than one city minute has elapsed.
 at(251.25,false);at(251.75,true);at(252);
 assert.equal(goals.report(who,252).done,1);
 for(let m=253;m<=258;m++)at(m);
 assert.equal(goals.report(who,258).done,2);
});

test('leaving a visit for a short urgent break clears the old proof even within the minute',()=>{
 const n=resident(),goals=createResidentLifeGoals({residents:[n]});
 const at=minute=>goals.advance({minute,locate:()=>school('observatoire')});
 at(240);at(241);
 n.toilet=98;at(241.1);n.toilet=25;at(241.6);at(242);
 assert.equal(goals.report(who,242).done,0);
 at(243);at(244);
 assert.equal(goals.report(who,244).done,1);
});
