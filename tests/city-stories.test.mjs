import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityStories,CITY_STORIES,CITY_PROPS,validateCityStories} from '../public/city-stories.js';
import {createNeighbourLife,SOCIAL_MAX_HISTORY} from '../public/neighbour-life.js';
import {filterArchive} from '../public/city-observer.js';
import {lifePlan, createLifeSimulation, PLACES} from '../simulation.mjs';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
import {buildInteriorCatalog,residentInterior} from '../interiors.mjs';
import {characters} from '../characters.mjs';

const minute=1100;
const find=(city,id,phase,start=minute)=>{for(let m=start;m<10000;m++)if(city.phase(id,m)===phase)return m;return Infinity;};
test('all three arcs have existing NPCs working the original shifts, reach closure and alter six on-site exhibits',()=>{
 const city=createCityStories({minute,planAt:lifePlan});
 const finishes={};
 for(const story of CITY_STORIES){
  const mid=find(city,story.id,1),end=find(city,story.id,2);finishes[story.id]=end;
  assert.ok(mid>minute&&end>mid&&end<minute+3300);
  for(const [i,t]of [mid,end].entries()){const beat=story.beats[i],p=lifePlan(beat.worker,t-18);assert.equal(p.kind,beat.kind);assert.equal(p.place,beat.place);}
  for(const artifact of story.props){
   assert.equal(city.atVenue(artifact.venue,minute)[0].stage,0);
   const during=city.atVenue(artifact.venue,mid)[0],after=city.atVenue(artifact.venue,end)[0];
   assert.notEqual(during.status,after.status);
  }
 }
 assert.equal(new Set(CITY_PROPS.map(p=>p.venue)).size,6);
 assert.ok(finishes.table>finishes.eau);
});

test('the day moves without being witnessed, later evidence stays available and two current sources unlock a choice',()=>{
 const city=createCityStories({minute,planAt:lifePlan});
 const end=find(city,'signal',2);
 assert.deepEqual(city.notebook(end),[]);
 assert.equal(city.choose('signal','public',end),false);
 city.inspect('quai',end);
 assert.equal(city.notebook(end)[0].comparison,null);
 city.inspect('etalon',end+2200);
 assert.match(city.notebook(end+2200)[0].comparison,/n’est pas une preuve/);
 assert.equal(city.choose('signal','public',end+2200),true);
 assert.equal(city.choose('signal','quiet',end+2201),false);
 assert.equal(city.atVenue('gare',end+2201)[0].notice,'');
 const restored=createCityStories({saved:city.snapshot(),minute:end+3000,planAt:lifePlan});
 assert.match(restored.atVenue('gare',end+4300)[0].notice,/panne/);
 assert.equal(validateCityStories(restored.snapshot()),true);
});

test('sources have differing answers that evolve; characters do not know Cindy’s private journal',()=>{
 const city=createCityStories({minute,planAt:lifePlan});
 assert.equal(city.ask('kael','Comment je reviens chez moi ?',minute),null);
 assert.equal(city.ask('kael','Panneau de la gare ?',minute,false).known,true);
 assert.equal(city.ask('sora','Panneau de la gare ?',minute).known,false);
 assert.deepEqual(city.notebook(minute),[]);
 const a=city.ask('malik','Panneau de la gare ?',minute),b=city.ask('kael','Panneau de la gare ?',minute),after=city.ask('kael','Panneau de la gare ?',find(city,'signal',2));
 assert.notEqual(a.text,b.text);assert.notEqual(b.text,after.text);
 assert.equal(city.notebook(minute)[0].reports.length,3);
 assert.equal(city.overhear('eau:0',0),true);
 assert.equal(city.overhear('eau:0',0),false);
 assert.equal(city.overhear('eau:0',2),false);
 assert.match(city.notebook(minute)[1].fragments[0].text,/réserve baisse/);
 assert.equal(city.notebook(minute)[1].fragments.length,1);
});

const actor=(id,x)=>({id,x,z:0,energy:90,hunger:5,social:35,plan:{kind:'social',key:'stand'}});
test('observer records a remote conversation live with only actually emitted turns',()=>{
 const story=createCityStories({minute,planAt:lifePlan}),cast=[actor('malik',0),actor('kael',1)];
 const social=createNeighbourLife({residents:cast,storyDialogue:story.conversation});
 const step=time=>social.advance({time,minute:minute+time*2,locate:()=>null});
 step(0);
 assert.deepEqual(social.view({time:0,observer:{x:90,z:0},room:'street',visible:cast}),[]);
 assert.deepEqual(social.archive().rows,[],'no conversation is logged before the answer');
 for(let t=.5;t<=2;t+=.5)step(t);
 const first=social.archive().rows[0];assert.equal(first.story,'signal:0');assert.equal(first.lines.length,2);
 assert.match(first.lines[0][1],/date impossible/);
 for(let t=2.5;t<=15;t+=.5)step(t);
 const row=social.archive().rows[0];assert.equal(row.lines.length,3);assert.equal(row.outcome,'complete');
 assert.equal(filterArchive([row],{person:'malik',other:'kael',town:'street',day:'1',query:'DATE impossible'}).length,1);
 assert.equal(filterArchive([row],{other:'rival'}).length,0);
 assert.deepEqual(story.notebook(minute),[],'observer is independent from Cindy’s discoveries');
 assert.deepEqual(createNeighbourLife({residents:cast,saved:social.snapshot()}).archive().rows,social.snapshot().log);
});
test('pause and absence do not generate transcript material; running history can be exported with progress',()=>{
 const story=createCityStories({minute,planAt:lifePlan}),cast=[actor('malik',0),actor('kael',1)];
 const social=createNeighbourLife({residents:cast,storyDialogue:story.conversation});
 social.advance({time:0,minute,locate:()=>null});
 social.advance({time:1,minute,locate:()=>null,paused:true});
 social.advance({time:4,minute,locate:()=>null,paused:true});
 assert.deepEqual(social.archive().rows,[]);
 social.advance({time:40,minute:minute+8,locate:()=>null});
 assert.equal(social.archive().rows[0].outcome,'thought');
 assert.equal(social.archive().rows[0].lines.length,0);
 assert.equal(social.archive().rows[0].story,'');
 assert.match(social.archive().rows[0].thoughts[0][1],/date impossible/);
 const state={...createLifeSimulation(characters).snapshot(12345),cityStories:story.snapshot(),neighbourLife:social.snapshot()};
 const result=parseSaveImport(prepareSaveExport(state,{includeConversations:false}).text).save;
 assert.deepEqual(result.cityStories,state.cityStories);
 assert.deepEqual(result.neighbourLife,state.neighbourLife);
 assert.ok(SOCIAL_MAX_HISTORY>=400);
 state.neighbourLife.log[0].people[0]='unknown';
 assert.throws(()=>prepareSaveExport(state),/Sauvegarde invalide/);
});

test('all nine story scenes arise with real city residents; no one needs to be followed by the player',()=>{
 const buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18)if(z!==-32)
  for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const life=createLifeSimulation(characters),catalog=buildInteriorCatalog(buildings,life.residents,PLACES);
 const city=createCityStories({planAt:lifePlan}),social=createNeighbourLife({residents:life.residents,storyDialogue:city.conversation});
 const locate=n=>residentInterior(n,catalog);
 for(let t=0;t<1800;t+=.5){if(t)life.advance(.5);social.advance({time:t,minute:life.minute,locate});}
 const ids=new Set(social.archive().rows.map(row=>row.story).filter(Boolean));
 assert.deepEqual([...ids].sort(),CITY_STORIES.flatMap(s=>[0,1,2].map(p=>s.id+':'+p)).sort());
 assert.equal(city.notebook(life.minute).length,0);
});
