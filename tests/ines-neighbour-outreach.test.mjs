import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {characters} from '../characters.mjs';
import {createLifeSimulation,lifePlan,LIFE_PROFILES,PLACES} from '../simulation.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {createCityDirector} from '../public/city-director.js';
import {createCityOwnership} from '../public/city-ownership.js';
import {createCityOutings,validateCityOutings} from '../public/city-outings.js';
import {createNeighbourLife} from '../public/neighbour-life.js';
import {advanceSessionGame,REAL_GAME_MINUTES_PER_SECOND} from '../public/real-game-clock.js';
import {createStreetSpaces} from '../public/street-spaces.js';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
const src=fs.readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const layout=src.slice(src.indexOf('let seed=7814'),src.indexOf('const vertexSrc'));
const walls=[...new Function(layout+';return colliders;')(),...createStreetSpaces().colliders];
const pos=n=>({x:n.x,z:n.z});
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const safe=p=>!walls.some(c=>Math.abs(c.x-p.x)<c.w/2+.27-1e-6&&Math.abs(c.z-p.z)<c.d/2+.27-1e-6);
function city({minute=540,cast=characters,saved,factory}={}){
 const sim=createLifeSimulation(cast,saved,3000,{startMinute:minute,openAvenue:true,pocketVisits:true,offlineCatchUp:false,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,directorFactory:factory||((s)=>{
  const own=createCityOwnership({residents:s.residents,serviceCatalog:service});
  return createCityDirector({residents:s.residents,resolveVenue:own.venue,venueOpenAt:(id,m)=>cityVenueOpenAt(service,id,m),minute:s.minute});
 })});
 sim.setStreetObstacles(()=>walls);return sim;
}

test('09:00: Inès physically checks multiple public stops with the fifty real schedules, without claiming anyone answered',t=>{
 const sim=city(),n=sim.get('ines'),origin=pos(n),trips=new Set(),arrived=new Set();let dist=0,previous=origin;
 for(let i=0;i<840;i++){
  advanceSessionGame(sim,.15);const p=n.plan,l=n.neighbourOutreach?.leg;
  assert.ok(safe(n));const dx=d(previous,n);assert.ok(dx<.24);dist+=dx;previous=pos(n);
  if(!p.outreachId)continue;
  assert.equal(p.stage,'neighbour-outreach');assert.equal(p.kind,'work');assert.equal(p.communityDuty,undefined);
  assert.ok(!p.directorTag||p.directorTag==='visit');assert.deepEqual(p.outreachPoint,p.streetPoint);
  trips.add(p.outreachId);if(Number.isFinite(l.arrived))arrived.add(p.outreachId);
 }
 assert.ok(trips.size>=2);assert.ok(arrived.size>=2);assert.ok(dist>25);assert.equal(n.workProgress,0,'the solo search does not imply a confirmed exchange or indoor work');
 assert.ok(!sim.completeNeighbourOutreach('unavailable'));assert.ok(!n.journal.some(r=>/a parlé|invitation acceptée/.test(r.text)));
 const base=lifePlan('ines',721,{parkPlans:true,pocketVisits:true});sim.alignClock(721);
 assert.equal(n.plan.kind,base.kind);assert.equal(n.plan.outreachId,undefined);assert.equal(n.neighbourOutreach,null);
 t.diagnostic(JSON.stringify({trips:trips.size,arrived:arrived.size,metres:Math.round(dist)}));
});

function contactCity(){
 const cast=characters.filter(n=>['ines','iris'].includes(n.id));
 const saved={version:1,minute:550,residents:[{id:'ines',x:5.1,z:-37.2},{id:'iris',x:5.6,z:-32.3}]};
 // An actual public free neighbour in this isolated fixture; never substitute
 // it into the production schedule or mark her as already consulted.
 return city({cast,saved,factory:()=>({route:(n,p)=>n.id!=='iris'?p:{key:'test-public-free',day:0,stage:'park-quiet',kind:'leisure',place:'jardin',label:'Prend l’air',outdoor:true,streetPoint:{x:5.6,z:-32.3},parkPause:true,settledBreak:true}})});
}
const socialStatus=m=>({kind:'social',place:'place',key:'free-'+m});
test('a real approach and complete bilateral bubble are needed to record an invitation; a reservation is not a completed meeting',t=>{
 const s=contactCity(),a=s.get('ines'),b=s.get('iris'),commits=[];
 const outings=createCityOutings({residents:s.residents,places:PLACES,planAt:(_,m)=>m>=1020?socialStatus(m):{kind:'work'},relation:()=>({}),isOpen:()=>true,onAction:r=>{commits.push(r);if(r.from==='ines')assert.equal(s.completeNeighbourOutreach(r.to),true);}});
 const ambient=createNeighbourLife({residents:s.residents,outings,realTime:true,groundedOnly:true});
 assert.equal(outings.scene(a,b,{minute:s.minute,place:'street'}),null);
 let traveled=0,questions=0,notes=0;
 for(let frame=0;frame<270;frame++){
  const old=pos(a);advanceSessionGame(s,.2);traveled+=d(a,old);
  ambient.advance({time:frame*.2,minute:s.minute,locate:()=>null,visibleRoom:'street',visibleActors:s.residents});
  if(!a.neighbourOutreach?.leg?.ready&&commits.length===0)assert.equal(outings.report('ines').length,0);
 }
 const rows=ambient.archive().rows.filter(r=>r.lines.some(([,t])=>t.includes('rencontre entre voisins')));
 questions=rows.flatMap(r=>r.lines).length;notes=commits.length;
 assert.ok(traveled>=3);assert.ok(questions>=5);assert.equal(notes,1);assert.equal(commits[0].from,'ines');assert.equal(commits[0].to,'iris');assert.equal(commits[0].status,'planned');assert.equal(commits[0].metAt,null);
 outings.advance({minute:commits[0].start,locate:()=>null});assert.equal(outings.report('ines')[0].status,'planned','neither person has walked to the future meeting yet');
 assert.ok(validateCityOutings(outings.snapshot(),id=>['ines','iris'].includes(id)));
 const saved={...s.snapshot(1000),cityOutings:outings.snapshot()};
 assert.equal(parseSaveImport(prepareSaveExport(saved,{exportedAt:2000}).text).save.cityOutings.rows[0].status,'planned');
 t.diagnostic(JSON.stringify({traveled,uttered:questions,booked:notes,start:commits[0].start}));
});

test('pause, an absent target and a change of plan never grant an invitation',()=>{
 const s=contactCity(),a=s.get('ines'),b=s.get('iris');
 const outings=createCityOutings({residents:s.residents,places:PLACES,planAt:(_,m)=>socialStatus(m),isOpen:()=>true});
 const state=pos(a);s.paused=true;assert.equal(advanceSessionGame(s,4),0);assert.deepEqual(pos(a),state);s.paused=false;
 let ready=false;for(let i=0;i<160&&!ready;i++){advanceSessionGame(s,.15);ready=a.neighbourOutreach?.leg?.ready===true;}
 assert.ok(ready);const invite=outings.scene(a,b,{minute:s.minute,place:'street'});assert.ok(invite?.outreach);assert.equal(outings.report('ines').length,0);
 s.meet('iris');assert.equal(outings.complete(invite.outing,{minute:s.minute}),false);assert.equal(s.completeNeighbourOutreach('iris'),false);
 assert.equal(outings.report('ines').length,0);
});

test('19:00 on a clean ordinary day, Inès walks to the actual Anouk in the garden and speaks without Cindy',t=>{
 const s=city({minute:1140}),a=s.get('ines'),start=pos(a),events=[];
 const outings=createCityOutings({residents:s.residents,places:PLACES,planAt:lifePlan,isOpen:(id,m)=>cityVenueOpenAt(service,id,m),onAction:r=>{events.push(r);s.completeNeighbourOutreach(r.to);}});
 const ambient=createNeighbourLife({residents:s.residents,outings,realTime:true,groundedOnly:true});
 const targetIds=new Set();let walked=0;
 for(let i=0;i<350&&!events.length;i++){
  const old=pos(a);advanceSessionGame(s,.2);walked+=d(old,a);
  if(a.plan.outreachTarget)targetIds.add(a.plan.outreachTarget);
  ambient.advance({time:i*.2,minute:s.minute,locate:n=>n.plan?.outdoor||n.plan?.place==='place'&&!n.plan?.serviceInterior?null:{type:'venue',buildingId:n.plan?.place||'home',venueId:n.plan?.place||'home'},visibleRoom:'street',visibleActors:s.residents.filter(n=>n.plan?.outdoor||n.plan?.place==='place'&&!n.plan?.serviceInterior)});
 }
 assert.ok(targetIds.has('anouk'));assert.ok(walked>.3);assert.ok(safe(a));assert.equal(events.length,1);
 assert.equal(events[0].from,'ines');assert.equal(events[0].to,'anouk');assert.equal(events[0].metAt,null);
 assert.ok(['planned','declined'].includes(events[0].status));
 t.diagnostic(JSON.stringify({start,targetIds:[...targetIds],walked,actualResponse:events[0].status}));
});

test('a sociably satisfied Inès still carries out her own witnessed neighbourhood visit offscreen',()=>{
 const s=contactCity(),ines=s.get('ines'),iris=s.get('iris'),commit=[];
 ines.social=74;
 const outings=createCityOutings({residents:s.residents,places:PLACES,motivated:true,
  planAt:(_,minute)=>minute>=1020?socialStatus(minute):{kind:'work'},minimumLead:12,relation:()=>({}),isOpen:()=>true,
  onAction:r=>{if(r.from==='ines'){assert.equal(s.completeNeighbourOutreach(r.to),true);commit.push(r);}}});
 const speech=createNeighbourLife({residents:s.residents,outings,realTime:true,groundedOnly:true,purposefulSpeech:true,allowDistantSpeech:true});
 let ready=0;
 for(let i=0;i<400&&!commit.length;i++){
  advanceSessionGame(s,.2);
  if(ines.neighbourOutreach?.leg?.ready)ready++;
  speech.advance({time:i*.2,minute:s.minute,locate:()=>null,visibleRoom:'elsewhere:hall',visibleActors:[]});
 }
 assert.ok(ready>0,'a neighbor was reached, not only planned');
 const discussion=speech.archive().rows.find(r=>r.people.includes('ines')&&r.people.includes('iris')&&r.lines.length>=4);
 assert.ok(discussion,'the visitor actually speaks even without the player nearby');
 assert.equal(commit.length,1);
 assert.equal(commit[0].status,'planned');
 assert.equal(commit[0].metAt,null);
 assert.ok(commit[0].start>commit[0].created);
});
