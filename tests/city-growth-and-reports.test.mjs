import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,lifePlan} from '../simulation.mjs';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
import {createCitySocial,validateSocialSave} from '../public/city-social.js';
import {createReports} from '../public/city-reports.js';
import {createNeighbourLife,validSocialLog} from '../public/neighbour-life.js';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';

const factory=(saved=null,time=2000)=>createLifeSimulation(characters,saved,time,{offlineCatchUp:false,directorFactory:sim=>createCityDirector({residents:sim.residents,enableExpansion:true,minute:sim.minute,fresh:!saved,saved:saved?.cityDirector})});
const money=s=>s.director.overview().treasury+s.residents.reduce((t,n)=>t+n.credits,0);
test('three property projects unfold from budgets and work; vacancy, application, offer and actual career changes are observable',()=>{
 const sim=factory(),d=sim.director,total=money(sim);
 assert.deepEqual(d.expansion.all().map(o=>o.stage),[0,0,0]);assert.ok(d.expansion.all().every(o=>!o.ready));
 for(let i=0;i<10;i++){sim.advance(720);assert.equal(money(sim),total);assert.ok(d.expansion.all().every(o=>o.stock>=0));}
 assert.equal(d.expansion.all().filter(o=>o.stage===3).length,3);
 assert.ok(d.expansion.all().filter(o=>o.hire).length>=2);
 assert.ok(d.expansion.all().some(o=>o.sold>=1));
 const hired=d.expansion.all().find(o=>o.hire).hire;
 let seenNew=false,seenPublic=false;
 for(let i=0;i<700;i++){sim.advance(1);const n=sim.get(hired),base=lifePlan(hired,sim.minute);if(n.plan.expansionTag==='exp_shift'){seenNew=true;assert.equal(n.plan.kind,'work');assert.equal(base.kind,'work');}if(base.communityDuty&&!n.held){seenPublic=true;assert.equal(n.plan.place,base.place);}}
 assert.ok(seenNew&&seenPublic);
 const snapshot={...sim.snapshot(2000),cityDirector:d.snapshot()};
 assert.equal(validateDirectorSave(snapshot.cityDirector,id=>!!sim.get(id)),true);
 const saved=parseSaveImport(prepareSaveExport(snapshot).text).save;
 const restored=factory(saved,10000000);assert.equal(restored.minute,sim.minute);assert.equal(money(restored),money(sim));assert.deepEqual(restored.director.expansion.snapshot(),d.expansion.snapshot());
});
test('a counter cannot sell without stock, an actual staff member, and physical access',()=>{
 const sim=factory();let attempts=0;
 const out=sim.director.expansion.saleToPlayer('verriere',{x:-6.6,z:-65.6},()=>{attempts++;return {ok:true};},sim.minute);
 assert.equal(out.ok,false);assert.equal(attempts,0);
});
const actor=(id,x,place='fabrique')=>({...characters.find(n=>n.id===id),x,z:0,walking:false,hunger:20,energy:70,social:45,plan:{kind:'leisure',key:'base',place}});
test('an interrupted report remains pending; a resumed meeting gives a reply and closes the request',()=>{
 const a=actor('kael',0),b=actor('maya',1),r=createReports([a,b]);
 let m=1100,s=null;
 for(;m<1500&&!s;m+=30)s=r.scene(a,b,{place:'fabrique',minute:m});
 assert.ok(s&&s.lines.length>=2);r.started(s.report,m);assert.equal(r.report(a.id)[0].state,'pending');
 const restored=createReports([a,b],r.snapshot()),second=restored.scene(a,b,{place:'fabrique',minute:m+200});
 assert.match(second.lines[0],/avais demandé/);
 restored.complete(second.report,m+210);
 assert.equal(restored.report(b.id)[0].state,'received');
 assert.match(second.lines.join(' '),/relevé|copie/);
});
test('two negative meetings create a rivalry, not automatic friendship; a received report can cement a cooperative alliance',()=>{
 const a=actor('kael',0),b=actor('maya',1),c=actor('malik',2),model=createCitySocial({residents:[a,b,c]});
 for(const m of [1500,3000])model.completed(a,b,{minute:m,positive:false,disagreement:true});
 assert.ok(model.report(a.id).links.some(x=>x.name===b.name&&x.status==='Rivalité'));
 model.completed(a,c,{minute:4300,positive:true,reward:'alliance'});
 assert.ok(model.report(a.id).links.some(x=>x.name===c.name&&x.status==='Alliance'));
 assert.ok(validateSocialSave(model.snapshot(),id=>[a,b,c].some(n=>n.id===id)));
});
test('quoted speech and fictional thoughts are saved separately, with old transcripts still valid',()=>{
 const a=actor('kael',0),b=actor('malik',1),n=createNeighbourLife({residents:[a,b],thoughtFor:n=>n.id==='kael'?'Je veux d’abord tester la pièce.':'Je veux vérifier l’étiquette.'});
 for(let t=0;t<=9;t+=.5)n.advance({time:t,minute:1100+t,locate:()=>null});
 const row=n.archive().rows[0];assert.ok(row.lines.length>=4);assert.equal(row.thoughts.length,2);
 assert.notEqual(row.lines[0][1],row.thoughts[0][1]);assert.equal(validSocialLog(row,id=>[a.id,b.id].includes(id)),true);
 const old={...row};delete old.thoughts;delete old.turnThoughts;assert.equal(validSocialLog(old,id=>[a.id,b.id].includes(id)),true);
 assert.deepEqual(createNeighbourLife({residents:[a,b],saved:n.snapshot()}).archive().rows[0].thoughts,row.thoughts);
});

test('RM-02: a real unassigned counter keeps one dossier through appointment, hire and reload',()=>{
 let sim=factory(),exp=sim.director.expansion,id='recup';
 const st=()=>exp.outlet(id).stage;
 assert.equal(exp.reportVacancy(id,sim.minute),false,'a future project is not a venue');
 for(let step=0;step<1000&&st()<2;step++)sim.advance(12);
 assert.equal(st(),2);
 const recorded=exp.mandate(id);
 assert.equal(recorded.operator,null);assert.equal(recorded.backup,null);assert.equal(recorded.contact,null);
 assert.equal(recorded.candidate,'Oscar');
 const cash=money(sim);
 assert.ok(exp.reportVacancy(id,sim.minute));assert.ok(!exp.reportVacancy(id,sim.minute+1));assert.equal(money(sim),cash);
 const opened=exp.mandate(id).caseOpened;
 const reload=()=>{
  const saved=parseSaveImport(prepareSaveExport({...sim.snapshot(2000),cityDirector:sim.director.snapshot()}).text).save;
  sim=factory(saved,99999999);exp=sim.director.expansion;
 };
 reload();
 assert.equal(exp.mandate(id).caseOpened,opened);assert.equal(exp.mandate(id).acceptedAt,null);
 for(let step=0;step<1000&&st()<3;step++)sim.advance(12);
 assert.equal(st(),3);
 const assigned=exp.mandate(id);
 assert.equal(assigned.operator,'Oscar');assert.ok(assigned.acceptedAt>opened);
 assert.equal(assigned.backup,null);
 assert.ok(exp.events().some(e=>e.id===id&&e.type==='open'&&e.npc==='oscar'&&e.minute===assigned.acceptedAt));
 let sawOffer=false;
 for(let step=0;step<1800&&!exp.mandate(id).backup;step++){
  sim.advance(12);if(exp.outlet(id).app?.state==='offered'){sawOffer=true;assert.equal(exp.mandate(id).backup,null);}
 }
 assert.ok(sawOffer);
 const final=exp.mandate(id);
 assert.ok(final.backup);assert.notEqual(final.backup,final.operator);assert.equal(final.acceptedAt,assigned.acceptedAt);
 assert.equal(final.contact,exp.outlet(id).staff);
 reload();assert.equal(exp.mandate(id).backup,final.backup);assert.equal(exp.mandate(id).acceptedAt,assigned.acceptedAt);
 assert.equal(money(sim),cash);
});

test('an errand to drink cannot open or complete a public report exchange',()=>{
 const speaker=actor('ines',0,'place'),keeper=actor('vega',1,'place');
 const model=createCitySocial({residents:[speaker,keeper],extended:true,groundedOnly:true});
 speaker.plan={kind:'errand',place:'place',key:'eau:ines:1348',stage:'boire',waterDuty:true};
 keeper.plan={kind:'work',place:'place',key:'reception',serviceInterior:true,communityDuty:true};
 assert.equal(model.scene(speaker,keeper,{place:'place',minute:1348})?.report??null,null);
 const old=speaker.plan;
 speaker.plan={kind:'leisure',place:'place',key:'pause'};
 const offer=model.scene(speaker,keeper,{place:'place',minute:1348});
 assert.ok(offer?.report?.topic==='passage');
 model.started(speaker,keeper,{minute:1348,report:offer.report});
 assert.equal(model.snapshot().dossiers[0].state,'pending');
 keeper.plan={...keeper.plan,key:'eau:vega:1348',stage:'pause-eau-travail',waterDuty:true};
 assert.equal(model.scene(speaker,keeper,{place:'place',minute:1348})?.report??null,null);
 assert.equal(model.snapshot().dossiers[0].state,'pending');
 speaker.plan=old;
 assert.equal(model.scene(speaker,keeper,{place:'place',minute:1348})?.report??null,null);
 speaker.plan={kind:'leisure',place:'place',key:'pause'};
 keeper.plan={kind:'work',place:'place',key:'reception',serviceInterior:true,communityDuty:true};
 const restored=createCitySocial({residents:[speaker,keeper],saved:model.snapshot(),extended:true,groundedOnly:true});
 const resumed=restored.scene(speaker,keeper,{place:'place',minute:1349});
 assert.match(resumed.lines[0],/avais demandé/);
 restored.completed(speaker,keeper,{minute:1350,report:resumed.report,positive:true,reward:resumed.reward});
 assert.equal(restored.snapshot().dossiers[0].state,'received');
});

test('a report topic cannot dominate a work break across different pairs; pending follow-ups still work',()=>{
 const residents=[actor('kael',0),actor('maya',1),actor('malik',2),actor('anouk',3),
  actor('ada',4,'archives'),actor('sora',5,'archives'),actor('remy',6,'archives')];
 const model=createReports(residents);
 const pairs=(list)=>list.flatMap((a,i)=>list.slice(i+1).map(b=>[a,b]));
 const ready=(m,place,list)=>pairs(list).filter(([a,b])=>createReports(residents).scene(a,b,{place,minute:m}));
 const fab= residents.slice(0,4), archives=residents.slice(4);
 const minute=Array.from({length:120},(_,i)=>600+i).find(m=>ready(m,'fabrique',fab).length>=2&&ready(m,'archives',archives).length>0);
 assert.ok(Number.isFinite(minute));
 const [[a,b],[c,d]]=ready(minute,'fabrique',fab),[e,f]=ready(minute,'archives',archives)[0];
 const scene=model.scene(a,b,{place:'fabrique',minute});
 model.started(scene.report,minute);
 assert.equal(model.scene(c,d,{place:'fabrique',minute:minute+1}),null);
 assert.ok(model.scene(e,f,{place:'archives',minute:minute+1}),'a different topic can still come up');
 const restored=createReports(residents,JSON.parse(JSON.stringify(model.snapshot())));
 assert.equal(restored.scene(c,d,{place:'fabrique',minute:minute+1}),null,'does not reset on reload');
 const follow=restored.scene(a,b,{place:'fabrique',minute:minute+1});
 assert.match(follow.lines[0],/avais demandé/);
 restored.complete(follow.report,minute+1);
 assert.ok(restored.scene(c,d,{place:'fabrique',minute:minute+120}),'not permanently blocked');
});
