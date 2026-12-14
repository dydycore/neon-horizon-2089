import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityAmbitions,validateCityAmbitions} from '../public/city-ambitions.js';
import {characters} from '../characters.mjs';
import {createLifeSimulation,PLACES} from '../simulation.mjs';
import {buildInteriorCatalog,residentInterior} from '../interiors.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
const person=(id,place='fabrique',kind='work')=>({id,name:id,x:5.8,z:-17,energy:80,hunger:20,plan:{key:id,kind,place}});
const norm=n=>({type:'venue',venueId:n.plan.place,buildingId:n.id==='kael'?'factory':n.room||'factory'});
const roll=(actual,from,to,locate=norm)=>{for(let minute=from;minute<=to;minute++)actual.advance({minute,locate});};

test('projects stop when participants are absent, blocked, on a different floor or after a paused clock',()=>{
 const kael=person('kael'),maya=person('maya'),visited=[],t=createCityAmbitions({residents:[kael,maya],onAction:e=>visited.push(e)});
 maya.room='elsewhere';roll(t,0,35);assert.equal(t.overview()[0].stage,0);
 maya.room='factory';roll(t,36,39);t.advance({minute:40,locate:norm,paused:true});
 t.advance({minute:840,locate:norm});roll(t,841,844);assert.equal(t.overview()[0].stage,0);
 roll(t,845,880);
 assert.equal(t.overview()[0].complete,true);assert.equal(visited.length,3);
 assert.equal(visited[2].actor,'kael');assert.equal(visited[2].partner,'maya');assert.match(visited[2].note,/ouvre le banc/);
 roll(t,881,950);assert.equal(visited.length,3);
 const s=t.snapshot();assert.equal(validateCityAmbitions(s,id=>['kael','maya'].includes(id)),true);
 const restored=createCityAmbitions({residents:[kael,maya],saved:s});assert.equal(restored.overview()[0].complete,true);
});

test('a listening session does not claim to welcome a guest unless someone actually attends',()=>{
 const noor=person('noor','bar'),nova=person('nova','bar'),sacha=person('sacha','bar'),elio=person('elio','bar','leisure'),t=createCityAmbitions({residents:[noor,nova,sacha,elio]});
 noor.plan.place='galerie';elio.walking=true;roll(t,0,35);assert.equal(t.overview()[0].stage,1);
 noor.plan.place='bar';roll(t,36,53);assert.equal(t.overview()[0].stage,1);
 elio.walking=false;roll(t,54,72);assert.equal(t.overview()[0].complete,true);
 assert.equal(t.events()[0].guest,'elio');
});

test('three activities can arise from the actual schedule of 50 residents without extra wages or changed routes',context=>{
 const buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18){
  if(z===-32)continue;
  for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 }
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const now=1_000,opts={offlineCatchUp:false};
 const sim=createLifeSimulation(characters,null,now,opts),control=createLifeSimulation(characters,null,now,opts);
 const catalog=buildInteriorCatalog(buildings,sim.residents,{...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))});
 const t=createCityAmbitions({residents:sim.residents});
 for(let i=0;i<6800;i++){sim.advance(.6);control.advance(.6);t.advance({minute:sim.minute,locate:n=>residentInterior(n,catalog)});}
 context.diagnostic(JSON.stringify(t.overview().map(p=>({id:p.id,stage:p.stage,partner:p.currentPartner}))));
 assert.ok(t.overview().every(p=>p.complete),JSON.stringify(t.overview()));
 assert.ok(t.overview().every(p=>p.stage>0),JSON.stringify(t.overview()));
 assert.deepEqual(sim.snapshot(now),control.snapshot(now));
});

test('the Virage cannot announce its staff handover while a colleague is still at the outer door',async()=>{
 const {readFile}=await import('node:fs/promises');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const wiring=game.match(/ambitions\.advance\(\{minute:life\.minute,locate:[^,]+,paused:life\.paused\}\)/)?.[0];
 assert.ok(wiring);
 const nova=person('nova','bar'),sacha=person('sacha','bar'),noor=person('noor','bar');
 const bar={type:'venue',venueId:'bar',buildingId:'virage-qa'};
 const events=[],ambitions=createCityAmbitions({residents:[nova,sacha,noor],onAction:e=>events.push(e)});
 let outside=true;
 const from=game.indexOf('function ambitionLocation(');
 const adapter=from<0?'':game.slice(from,game.indexOf('function daybookEventPlace(',from));
 const tick=new Function('life','ambitions','locateNeighbour','groundedSocialLocation',adapter+';'+wiring);
 const play=minute=>tick({minute,paused:false},ambitions,()=>bar,n=>n===sacha&&outside?null:bar);
 for(let m=600;m<=607;m++)play(m);
 assert.equal(ambitions.overview()[0].stage,0);
 assert.equal(ambitions.overview()[0].elapsed,0);
 assert.equal(events.length,0);
 outside=false;
 for(let m=608;m<=613;m++)play(m);
 assert.equal(ambitions.overview()[0].stage,0,'arrival does not inherit time at the door');
 play(614);play(615);
 assert.equal(ambitions.overview()[0].stage,1);
 assert.equal(events.length,1);
 assert.equal(events[0].actor,'nova');assert.equal(events[0].partner,'sacha');
});
