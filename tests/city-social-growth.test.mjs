import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitySocial,validateSocialSave} from '../public/city-social.js';
import {characters} from '../characters.mjs';
const cast=()=>characters.map(n=>({...n,plan:{kind:'leisure',place:'cafe'},social:30,energy:80,hunger:20,toilet:15}));
const named=(cast,id)=>cast.find(n=>n.id===id);
const context=(day,place='cafe')=>({place,minute:day*1440+620});

test('existing couples deepen one conversation at a time without losing the old save format',()=>{
 const castNow=cast(),tao=named(castNow,'tao'),oscar=named(castNow,'oscar');
 const legacy={version:1,pairs:[['oscar:tao',0,0,20,'couple',0]]};
 const city=createCitySocial({residents:castNow,saved:legacy,extended:true});
 const link=()=>city.report('tao').links.find(l=>l.id==='oscar');
 const start=link();
 assert.equal(start.status,'En couple');assert.ok(start.love>0);
 assert.equal(city.report('alba').links.find(l=>l.id==='vega').status,'En couple');
 assert.equal(city.report('tess').links.find(l=>l.id==='nils').status,'En couple');
 const scene=city.scene(tao,oscar,context(0));
 assert.ok(scene.lines.length>=4&&scene.lines.length<=6);
 assert.equal(scene.lines.length,scene.thoughts.length);
 assert.ok(scene.lines.every(line=>line.length<=160));
 assert.equal(scene.reward,'bond');
 city.completed(tao,oscar,{...context(0),reward:scene.reward,substantive:true});
 assert.ok(link().love>start.love);assert.ok(link().friendship>start.friendship);
 const dayOne=link();
 city.completed(tao,oscar,{...context(0),reward:scene.reward,substantive:true});
 assert.deepEqual(link(),dayOne,'same-day repeats do not farm points');
 assert.notEqual(city.scene(tao,oscar,context(2)).lines.join(' '),scene.lines.join(' '));
 assert.deepEqual(createCitySocial({residents:castNow,saved:city.snapshot(),extended:true}).report('tao').links,city.report('tao').links);
 assert.equal(validateSocialSave(city.snapshot(),id=>!!named(castNow,id)),true);
 assert.equal(validateSocialSave({...city.snapshot(),feelings:[['oscar:tao',120,20,40]]},id=>!!named(castNow,id)),false);
});

test('a long disagreement has the right speakers; separate gauges preserve friendship and tension',()=>{
 const castNow=cast(),nami=named(castNow,'nami'),nils=named(castNow,'nils');
 const city=createCitySocial({residents:castNow,extended:true});
 const link=()=>city.report('nami').links.find(l=>l.id==='nils');
 for(let d=0;d<4;d++)city.completed(nami,nils,context(d));
 const before=link();
 const dispute=Array.from({length:10},(_,i)=>city.scene(nils,nami,{...context(4),minute:context(4).minute+i*50})).find(scene=>scene?.reward==='rivalry');
 assert.ok(dispute);assert.ok(dispute.lines.length>=4&&dispute.lines.length<=6);
 assert.equal(dispute.speakers[0],'nami','the plant technician states the concern even when input order is reversed');
 assert.ok(dispute.speakers.every((speaker,i)=>i===0||speaker!==dispute.speakers[i-1]));
 assert.ok(dispute.lines.every(line=>line.length<=160));
 city.completed(nami,nils,{...context(4),reward:'rivalry',positive:false,disagreement:true,substantive:true});
 assert.ok(link().rivalry>before.rivalry);
 assert.ok(link().friendship>0&&link().friendship<before.friendship);
});

test('a tired partner does not owe a serious conversation, and an ordinary exchange stays ordinary',()=>{
 const castNow=cast(),tao=named(castNow,'tao'),oscar=named(castNow,'oscar');
 const city=createCitySocial({residents:castNow,extended:true});
 oscar.energy=15;
 assert.equal(city.scene(tao,oscar,context(2)),null);
 oscar.energy=70;
 assert.equal(city.scene(named(castNow,'freya'),named(castNow,'pavel'),context(2)),null);
 const classic=createCitySocial({residents:castNow});
 assert.equal(classic.scene(tao,oscar,context(2)).lines.length,2);
});

test('the city starts with varied relationships for all 50, seeded from real work teams and established ties',async()=>{
 const {characters}=await import('../characters.mjs');
 const {createLifeSimulation,LIFE_PROFILES,PLACES}=await import('../simulation.mjs');
 const {buildServiceCatalog}=await import('../services.mjs');
 const sim=createLifeSimulation(characters);
 const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const social=createCitySocial({residents:sim.residents,extended:true,initialNeighbours:true,serviceCatalog});
 assert.ok(sim.residents.every(n=>social.report(n.id).links.length));
 assert.ok(sim.residents.flatMap(n=>social.report(n.id).links).some(v=>v.status==='Collègues'&&v.colleagueVenue&&v.friendship<32));
 assert.ok(social.relation('nami','nils').rivalry>=33);
 assert.ok(social.relation('tao','oscar').love>=65);
 const save=social.snapshot();assert.ok(validateSocialSave(save,id=>sim.get(id)!==undefined));
 const safe=createCitySocial({residents:sim.residents,saved:save,extended:true,initialNeighbours:true,serviceCatalog});
 assert.deepEqual(safe.snapshot(),save);
});

test('coworkers establish contact and then finish a real exchange about their shared work',()=>{
 const castNow=cast(),tao=named(castNow,'tao'),oscar=named(castNow,'oscar'),alba=named(castNow,'alba');
 // Use a non-romantic pair with overlapping legitimate shifts.
 const serviceCatalog={cafe:{name:'Café des aurores',roster:[{npcId:'tao'},{npcId:'alba'}]}};
 const city=createCitySocial({residents:castNow,extended:true,initialNeighbours:true,serviceCatalog});
 tao.plan={kind:'work',place:'cafe'};
 alba.plan={kind:'work',place:'cafe'};
 const scene=city.scene(tao,alba,context(0,'cafe'));
 assert.equal(scene.mood,'collègues');
 assert.equal(scene.lines.length,4);
 assert.equal(scene.thoughts.length,4);
 assert.doesNotMatch(scene.lines[0],/\?$/);
 assert.match(scene.lines.join(' '),/comptoir|plateau|tasses/);
 alba.plan.place='cantine';assert.equal(city.scene(tao,alba,context(0,'cafe')),null);
 oscar.plan={kind:'leisure',place:'cafe'};tao.plan={kind:'leisure',place:'cafe'};
 city.completed(tao,oscar,{...context(0),reward:'bond'});
 const compact=city.scene(tao,oscar,context(0));
 assert.equal(compact.mood,'quotidien');assert.equal(compact.lines.length,3);
 assert.doesNotMatch(compact.lines[0],/\?$/);
});

test('distinct interactions adjust gauges immediately even within one day, without promoting or replaying exact scenes',()=>{
 const everyone=cast(),a=named(everyone,'tao'),b=named(everyone,'oscar');
 const city=createCitySocial({residents:everyone,extended:true});
 const link=()=>city.report(a.id).links.find(l=>l.id===b.id);
 const start=link();
 const first=['Un moment ensemble, maintenant?',{text:'Ça me ferait plaisir.'}];
 const second=['J’ai gardé deux places près de la fenêtre.','Je prends celle près de toi.'];
 city.completed(a,b,{minute:600,reward:'bond',place:'cafe',lines:first});
 const afterFirst=link();
 assert.ok(afterFirst.friendship>start.friendship);assert.ok(afterFirst.love>start.love);
 city.completed(a,b,{minute:661,reward:'bond',place:'cafe',lines:second});
 const afterSecond=link();
 assert.ok(afterSecond.friendship>afterFirst.friendship);assert.ok(afterSecond.love>afterFirst.love);
 assert.equal(afterSecond.days,afterFirst.days);
 city.completed(a,b,{minute:840,reward:'bond',place:'cafe',lines:[{text:'Ca me ferait PLAISIR !'},'Un moment ensemble maintenant']});
 assert.deepEqual(link(),afterSecond,'same dialogue on the same day is not a new change');
 city.completed(a,b,{minute:880,reward:'rivalry',positive:false,disagreement:true,place:'place',lines:['Tu m’as coupé deux fois.','Ne me prête pas cette intention.']});
 const afterConflict=link();
 assert.ok(afterConflict.enmity>afterSecond.enmity);assert.ok(afterConflict.rivalry>afterSecond.rivalry);
 assert.ok(afterConflict.love<afterSecond.love);
 assert.equal(afterConflict.past[0].kind,'conflit');
 assert.equal(afterConflict.past[0].quote,'Ne me prête pas cette intention.');
 assert.equal(afterConflict.past[0].delta.love,-2);
 assert.equal(afterConflict.past[0].minute,880);
 assert.equal(afterConflict.present.enmity,afterConflict.enmity);
 const roundTrip=createCitySocial({residents:everyone,saved:city.snapshot(),extended:true});
 assert.deepEqual(roundTrip.report(a.id).links,city.report(a.id).links);
 const corrupt=structuredClone(city.snapshot());
 corrupt.history[0][1][0][4][0]=101;
 assert.equal(validateSocialSave(corrupt,id=>!!named(everyone,id)),false);
});

test('colleagues, familiarity and uncertain expectations reflect actual work and viewpoint',()=>{
 const everyone=cast(),a=named(everyone,'ada'),b=named(everyone,'elio');
 a.plan=b.plan={kind:'work',place:'archives'};
 const serviceCatalog={archives:{name:'Archives des voix',roster:[{npcId:'ada'},{npcId:'elio'}]}};
 const city=createCitySocial({residents:everyone,initialNeighbours:true,extended:true,serviceCatalog});
 const link=()=>city.report(a.id).links.find(l=>l.id===b.id);
 const before=link(),conversation={reward:'bond',minute:620,place:'archives',lines:['J’ai retrouvé ces deux fiches.','Je vérifie les dates.']};
 city.completed(a,b,conversation);const after=link();
 assert.ok(after.colleague>before.colleague&&after.familiarity>before.familiarity);assert.equal(after.love,0);
 city.completed(a,b,{minute:720,reward:'transaction',positive:false,place:'cafe',lines:['Le café coûte trois crédits.','Je te paie maintenant.']});
 const purchase=link();
 assert.equal(purchase.past[0].kind,'achat');assert.ok(purchase.familiarity>after.familiarity);
 assert.equal(purchase.friendship,after.friendship);assert.equal(purchase.colleague,after.colleague);
 for(const minute of [730,740,750,760,770,780,790])city.completed(a,b,{
  minute,reward:'bond',substantive:true,place:'archives',lines:['On reprend la fiche '+minute,'Je la relis.']
 });
 assert.ok(link().friendship>=45);
 assert.match(link().future,/probablement|pourrait/i);
 assert.notEqual(link().future,city.report(b.id).links.find(l=>l.id===a.id).future);
 assert.equal(link().past.length,7);
});

test('a richer starting network seeds varied familiar faces without overwriting real disagreements or old saves',async()=>{
 const {getSocialCircle}=await import('../lore.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const locals=cast(),publicRoutines=id=>{const p=LIFE_PROFILES[id];return [p.work,p.leisure,...p.leisureActivities.map(v=>v?.place)];};
 const options={residents:locals,extended:true,initialNeighbours:true,publicCircles:getSocialCircle,publicRoutines};
 const city=createCitySocial(options);
 const counts=locals.map(n=>locals.filter(b=>b!==n&&city.relation(n.id,b.id).status!=='inconnus').length);
 assert.ok(Math.min(...counts)>=2);assert.ok(new Set(counts).size>=3);assert.ok(Math.max(...counts)<20);
 const ta=locals.find(n=>n.id==='tao'),os=locals.find(n=>n.id==='oscar');
 const initial=city.relation(ta.id,os.id).friendship;
 city.completed(ta,os,{minute:800,place:'cafe',positive:false,disagreement:true,lines:['Je ne suis pas d’accord.']});
 const saved=city.snapshot();assert.ok(city.relation(ta.id,os.id).friendship<initial);
 const reloaded=createCitySocial({...options,saved});
 assert.deepEqual(reloaded.relation(ta.id,os.id),city.relation(ta.id,os.id));
});

test('resident conversations name the supply centre, not an active railway station',()=>{
 const residents=cast(),tao=named(residents,'tao'),oscar=named(residents,'oscar');
 for(const n of [tao,oscar])n.plan.place='gare';
 for(const extended of [false,true]){
  const city=createCitySocial({residents,extended,saved:{version:1,pairs:[['oscar:tao',0,0,20,'couple',0]]}});
  const lines=Array.from({length:12},(_,day)=>city.scene(tao,oscar,context(day,'gare'))?.lines||[]).flat();
  assert.doesNotMatch(lines.join(' '),/\b(?:la|à la) gare\b/i);
  if(!extended)assert.match(lines.join(' '),/le centre d’approvisionnement/i);
 }
});
