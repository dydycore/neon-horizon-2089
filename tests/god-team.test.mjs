import test from 'node:test';
import assert from 'node:assert/strict';
import {createGodTeam,resetGodTeam,validateGodTeam} from '../public/god-team.js';
import {createGodWorkshop} from '../public/god-workshop.js';
import {prepareSaveExport,parseSaveImport,projectCindyResetSave} from '../public/save-transfer.js';

const s=()=>createGodWorkshop();
const log=(w,{kind='assise',target='building-3:venue:cafe',reason='blocked',minute=800}={})=>w.record({kind,target,reason,minute});
const rig=({saved,w=s(),release='test-a'}={})=>{
 let enabled=false,writes=0;
 const g=createGodTeam(saved,{release,reads:w.list,active:()=>enabled,onChange:()=>writes++});
 return {w,g,start:()=>{enabled=true;},stop:()=>{enabled=false;},writes:()=>writes};
};
test('real observation runs a specialist and waits for a matching in-game proof',()=>{
 const r=rig();log(r.w);
 assert.equal(r.g.observe(800),false);assert.equal(r.g.view().agents.length,0);
 r.start();assert.equal(r.g.observe(800),true);
 assert.equal(r.g.view().missions[0].state,'queued');
 r.g.observe(800);
 assert.equal(r.g.view().missions[0].state,'awaiting');
 assert.equal(r.g.observe(800),false);
 assert.equal(r.w.verify({kind:'assise',target:'other-seat',minute:801,proof:'seat_pose'}),null);
 assert.equal(r.w.verify({kind:'assise',target:'building-3:venue:cafe',minute:801,proof:'screen_frames'}),null);
 r.g.observe(801);assert.equal(r.g.view().missions[0].state,'awaiting');
 assert.ok(r.w.verify({kind:'assise',target:'building-3:venue:cafe',minute:801,proof:'seat_pose'}));
 r.g.observe(801);const {missions:[m],agents:[a]}=r.g.view();
 assert.equal(m.state,'verified');assert.equal(m.proof,'seat_pose');
 assert.equal(a.closed,1);assert.equal(a.status,'veille');
 assert.ok(validateGodTeam(r.g.snapshot()));
});
test('independent observations reuse their specialist, preserve missions through export/import, and never reopen a duplicate',()=>{
 const r=rig();r.start();log(r.w);
 log(r.w,{kind:'trajet',target:'tao',reason:'traffic_stall'});
 log(r.w,{type:'machine',kind:'machine',target:'room:machine',reason:'no_effect'});
 r.g.observe(800);r.g.observe(801);r.g.observe(802);
 assert.equal(r.g.view().agents.length,3);
 assert.deepEqual(r.g.view().agents.map(a=>a.id).sort(),['obs-assise','obs-machine','obs-trajet']);
 assert.equal(r.g.view().missions.length,3);
 log(r.w,{kind:'trajet',target:'tao',reason:'traffic_stall',minute:803});r.g.observe(803);
 assert.equal(r.g.view().missions.length,3);
 const snapshot={version:1,minute:803,residents:[{id:'tao',credits:0}],godTeam:r.g.snapshot(),godWorkshop:r.w.snapshot()};
 const round=save=>parseSaveImport(prepareSaveExport(save,{exportedAt:1700000000000}).text).save;
 const restored=rig({w:r.w,saved:round(snapshot).godTeam});restored.start();
 assert.equal(restored.g.observe(803),false);
 assert.deepEqual(restored.g.snapshot(),r.g.snapshot());
 const reset=projectCindyResetSave(snapshot,{scope:'residents'});
 assert.equal(reset.godTeam.cycle,2);assert.deepEqual(reset.godTeam.agents,snapshot.godTeam.agents);
 const newGame=rig({w:r.w,saved:reset.godTeam});newGame.start();newGame.g.observe(803);
 assert.ok(newGame.g.view().missions.every(m=>m.state==='obsolete'));
 assert.equal(projectCindyResetSave(snapshot,{scope:'cindy'}).godTeam.cycle,1);
});
test('a stale version and a reset cannot close a new mission using their old work',()=>{
 const a=rig();a.start();log(a.w);a.g.observe(800);a.g.observe(800);
 const b=rig({w:a.w,saved:a.g.snapshot(),release:'test-b'});b.start();b.g.observe(800);
 assert.equal(b.g.view().missions.find(m=>m.release==='test-a').state,'obsolete');
 assert.equal(b.g.view().missions.find(m=>m.release==='test-b').state,'queued');
 const reset=resetGodTeam(b.g.snapshot(),a.w.list());
 assert.equal(reset.cycle,2);assert.equal(reset.ignored.length,1);
 assert.ok(reset.missions.every(m=>m.state==='obsolete'));
});

test('a mission-specific hypothesis is persisted once and never serves as proof',()=>{
 const r=rig();r.start();log(r.w);
 r.g.observe(800);r.g.observe(800);
 const id=r.g.view().missions[0].id,ticket=r.g.startAnalysis(id,800);
 assert.ok(ticket);assert.equal(ticket.mission.expected,'seat_pose');
 assert.equal(r.g.startAnalysis(id,800),null);
 assert.ok(r.g.finishAnalysis(ticket,{note:'Vérifier la place avant de confirmer.',next:'verifier_effet',minute:800}));
 const m=r.g.view().missions[0];
 assert.equal(m.proof,null);assert.equal(m.state,'awaiting');
 assert.equal(m.analysis.next,'verifier_effet');
 assert.equal(r.g.startAnalysis(id,800),null);
 assert.ok(validateGodTeam(r.g.snapshot()));
 assert.deepEqual(rig({saved:r.g.snapshot()}).g.snapshot(),r.g.snapshot());
});
test('results are dropped after a newer observation, pause, cancellation or proof',()=>{
 for(const mode of ['new','pause','cancel','verified']){
  const r=rig();r.start();log(r.w);r.g.observe(800);
  const id=r.g.view().missions[0].id,t=r.g.startAnalysis(id,800);
  if(mode==='new')log(r.w,{minute:801});
  if(mode==='pause')r.stop();
  if(mode==='cancel')r.w.control({kind:'assise',target:t.mission.target,minute:801,action:'cancel'});
  if(mode==='verified')r.w.verify({kind:'assise',target:t.mission.target,minute:801,proof:'seat_pose'});
  assert.equal(r.g.finishAnalysis(t,{note:'Vérifier la posture du personnage.',next:'verifier_effet',minute:801}),false,mode);
  assert.equal(r.g.view().missions[0].analysis,undefined);
 }
});

test('God creates a bounded specialized profile only once, then reuses it for an independent case after reload',()=>{
 const a=rig();a.start();
 assert.equal(a.g.view().agents.length,0);
 log(a.w,{kind:'machine',reason:'no_effect',target:'cafe:one',minute:800});
 a.g.observe(800);a.g.observe(800);
 const first=a.g.view().agents[0];
 assert.equal(first.id,'obs-machine');assert.deepEqual(first.kinds,['machine']);
 a.w.verify({kind:'machine',target:'cafe:one',proof:'machine_effect',minute:801});
 a.g.observe(801);
 assert.equal(a.g.view().agents[0].status,'veille');
 const b=rig({w:a.w,saved:a.g.snapshot()});b.start();
 log(b.w,{kind:'machine',reason:'no_effect',target:'cafe:two',minute:805});
 log(b.w,{target:'building-3:venue:cafe',minute:805});
 b.g.observe(805);b.g.observe(805);
 assert.equal(b.g.view().agents.filter(x=>x.id===first.id).length,1);
 assert.equal(b.g.view().agents.find(x=>x.id===first.id).observed,2);
 assert.equal(b.g.view().missions.find(x=>x.target==='cafe:two').agent,first.id);
 const state=b.g.snapshot();
 state.missions.find(x=>x.target==='cafe:two').agent='obs-assise';
 assert.equal(validateGodTeam(state),false,'a specialist cannot take over a different type of evidence');
});
test('existing broad specialists and old saved missions remain readable',()=>{
 const a=rig();a.start();log(a.w);a.g.observe(800);
 const previous=a.g.snapshot();
 previous.agents[0].id='scene';previous.missions[0].agent='scene';
 assert.ok(validateGodTeam(previous));
 const b=rig({w:a.w,saved:previous});b.start();b.g.observe(800);
 assert.equal(b.g.view().missions[0].agent,'scene');
 assert.ok(b.g.startAnalysis(b.g.view().missions[0].id,800));
});

test('independent specialists can start together, and one specialist cannot start two missions in the same observation pass',()=>{
 const r=rig();r.start();
 for(const target of ['room:machine-a','room:machine-b'])log(r.w,{kind:'machine',reason:'no_effect',target});
 log(r.w,{kind:'trajet',reason:'traffic_stall',target:'tao'});
 r.g.observe(800);r.g.observe(800);
 const rows=r.g.view().missions;
 assert.equal(rows.filter(m=>m.state==='awaiting').length,2);
 assert.equal(rows.filter(m=>m.agent==='obs-machine'&&m.state==='queued').length,1);
 assert.equal(rows.find(m=>m.agent==='obs-trajet').state,'awaiting');
 r.g.observe(801);assert.ok(r.g.view().missions.every(m=>m.state==='awaiting'));
});

test('revoking permission drops a late hypothesis without stopping local proof collection',()=>{
 const r=rig();r.start();log(r.w);r.g.observe(800);r.g.observe(800);
 const id=r.g.view().missions[0].id,old=r.g.startAnalysis(id,800);
 assert.ok(old);
 assert.equal(r.g.controlAnalysis(id,'revoke'),true);
 assert.equal(r.g.startAnalysis(id,800),null);
 const hypothesis={note:'Vérifier la posture auprès du bon siège.',next:'verifier_effet',minute:800};
 assert.equal(r.g.finishAnalysis(old,hypothesis),false);
 assert.ok(validateGodTeam(r.g.snapshot()));
 const checkpoint=parseSaveImport(prepareSaveExport({version:1,minute:800,residents:[{id:'tao',credits:0}],
  godTeam:r.g.snapshot(),godWorkshop:r.w.snapshot()},{exportedAt:1700000000000}).text).save;
 const restored=rig({w:r.w,saved:checkpoint.godTeam});restored.start();
 assert.equal(restored.g.view().missions[0].analysisRevoked,true);
 assert.equal(restored.g.startAnalysis(id,800),null);
 assert.equal(restored.g.controlAnalysis(id,'allow'),true);
 const newTicket=restored.g.startAnalysis(id,800);assert.ok(newTicket);
 assert.equal(restored.g.finishAnalysis(old,hypothesis),false);
 assert.equal(restored.g.controlAnalysis(id,'revoke'),true);
 assert.equal(restored.w.verify({kind:'assise',target:old.mission.target,proof:'seat_pose',minute:801}).state,'verified');
 restored.g.observe(801);
 assert.equal(restored.g.view().missions[0].proof,'seat_pose');
 assert.equal(restored.g.view().missions[0].analysis,undefined);
});

test('a trial release and return through save export preserves progress and renews the unresolved mandate, not its permission',()=>{
 const base='revision-a',candidate='revision-b',start=rig({release:base});
 start.start();log(start.w,{kind:'mediasuivi',target:'tao:doux:770:remise',venue:'bar',reason:'exhibit_delivery_wait'});
 // Use a real venue-scoped handoff plus unrelated economic progress.
 assert.ok(start.w.record({kind:'mediasuivi',target:'tao:doux:770:remise',venue:'bar',reason:'exhibit_delivery_wait',minute:800}));
 start.g.observe(800);start.g.observe(800);
 const [before]=start.g.view().missions;
 const oldTicket=start.g.startAnalysis(before.id,800);
 assert.ok(oldTicket);assert.ok(start.g.controlAnalysis(before.id,'revoke'));
 const at=1700000000000,basis={version:1,minute:800,residents:[{id:'tao',credits:43}],
  godWorkshop:start.w.snapshot(),godTeam:start.g.snapshot()};
 const exportSave=save=>prepareSaveExport(save,{exportedAt:at}).text;
 const restore=text=>parseSaveImport(text).save;
 const checkpoint=exportSave(basis),trial=restore(checkpoint);
 const trialWork=createGodWorkshop(trial.godWorkshop),b=rig({w:trialWork,saved:trial.godTeam,release:candidate});
 b.start();b.g.observe(800);b.g.observe(800);
 const [copied]=b.g.view().missions;
 assert.equal(copied.state,'awaiting');
 assert.equal(copied.analysisRevoked,true);assert.equal(b.g.startAnalysis(copied.id,800),null);
 const staged=restore(exportSave({...trial,godWorkshop:trialWork.snapshot(),godTeam:b.g.snapshot()}));
 const restoredWork=createGodWorkshop(staged.godWorkshop),back=rig({w:restoredWork,saved:staged.godTeam,release:base});
 back.start();back.g.observe(800);back.g.observe(800);
 const [renewed]=back.g.view().missions;
 assert.equal(renewed.release,base);assert.equal(renewed.state,'awaiting');
 assert.notEqual(renewed.id,before.id);assert.equal(renewed.first,before.first);
 assert.equal(renewed.analysisRevoked,true);
 assert.equal(back.g.startAnalysis(renewed.id,800),null);
 assert.equal(back.g.finishAnalysis(oldTicket,{note:'Une remarque précédente sans valeur de preuve.',next:'verifier_effet',minute:800}),false);
 assert.equal(back.g.view().missions.filter(m=>m.state==='obsolete').length,2);
 assert.ok(restoredWork.verify({kind:'mediasuivi',target:renewed.target,proof:'exhibit_handoff',minute:801}));
 back.g.observe(801);assert.equal(back.g.view().missions[0].state,'verified');
 assert.equal(staged.residents[0].credits,43);assert.deepEqual(restore(checkpoint),basis);
 assert.ok(validateGodTeam(back.g.snapshot()));
});

test('pause then resume in the same game minute invalidates the in-flight analysis, without stopping another dossier',()=>{
 const r=rig();r.start();log(r.w);
 const unrelated='room:other';
 log(r.w,{kind:'machine',target:unrelated,reason:'no_effect'});
 r.g.observe(800);
 const m=r.g.view().missions.find(x=>x.kind==='assise'),old=r.g.startAnalysis(m.id,800);
 assert.ok(old);
 const result={note:'Observer uniquement ce siège sur place.',next:'verifier_effet',minute:800};
 assert.ok(r.w.control({kind:m.kind,target:m.target,action:'pause',minute:800}));
 r.g.observe(800);
 assert.equal(r.g.view().missions.find(x=>x.id===m.id).state,'suspended');
 assert.ok(r.w.control({kind:m.kind,target:m.target,action:'resume',minute:800}));
 r.g.observe(800);
 const fresh=r.g.startAnalysis(m.id,800);assert.ok(fresh);
 assert.equal(r.g.finishAnalysis(old,result),false);
 assert.equal(r.g.finishAnalysis(fresh,result),true);
 assert.ok(r.g.view().missions.some(x=>x.target===unrelated&&x.state==='awaiting'));
});

test('reactivating a cancelled same-minute God dossier opens a fresh mission but does not re-enable a revoked analysis',()=>{
 const r=rig();r.start();log(r.w);r.g.observe(800);
 const [m]=r.g.view().missions,old=r.g.startAnalysis(m.id,800);assert.ok(old);
 assert.ok(r.g.controlAnalysis(m.id,'revoke'));
 assert.ok(r.w.control({kind:m.kind,target:m.target,action:'cancel',minute:800}));r.g.observe(800);
 assert.ok(r.w.control({kind:m.kind,target:m.target,action:'resume',minute:800}));r.g.observe(800);
 const [fresh,cancelled]=r.g.view().missions;
 assert.equal(cancelled.state,'cancelled');assert.notEqual(fresh.id,m.id);assert.equal(fresh.first,m.first);
 assert.equal(fresh.analysisRevoked,true);assert.equal(r.g.startAnalysis(fresh.id,800),null);
 r.g.observe(800);r.g.observe(800);assert.equal(r.g.view().missions.length,2);
 assert.ok(r.w.verify({kind:m.kind,target:m.target,proof:'seat_pose',minute:801}));r.g.observe(801);
 assert.equal(r.g.view().missions[0].state,'verified');
 assert.ok(validateGodTeam(r.g.snapshot()));
});

test('Agents overview reports real states, keeps proposals separate and does not promote expired work',async()=>{
 const {summarizeGodActivity}=await import('../public/god-team.js');
 const rows=[
  {kind:'cinema',target:'film',first:10,last:20,state:'diagnostic'},
  {kind:'lumiere',target:'salle',first:12,last:23,state:'verified',proof:'light_pixels'},
  {kind:'capacite',target:'en-cours',first:13,last:22,state:'diagnostic'},
  {kind:'capacite',target:'ancienne',first:11,last:24,state:'diagnostic'},
 ];
 const agents=[{id:'obs-cinema',label:'Cinéma et grands écrans',observed:1,closed:0}];
 const missions=[{id:'mission',agent:'obs-cinema',kind:'cinema',target:'film',first:10,state:'awaiting',cycle:2,release:'r2',label:agents[0].label,signal:'s2',analysis:{signal:'s2',note:'Vérifier un vrai écran.'}}];
 const tasks=[{target:'en-cours',stage:'tested',stale:false},{target:'ancienne',stage:'active',stale:true}];
 const input={rows,view:{agents,missions},tasks,release:'r2',cycle:2,running:true};
 const open=summarizeGodActivity(input);
 assert.equal(open.open,2);assert.equal(open.verified,1);
 assert.deepEqual(open.selected.map(r=>r.status),['tested','awaiting']);
 assert.equal(open.selected[0].verified,false);
 assert.equal(open.selected[1].analysis,'Vérifier un vrai écran.');
 assert.equal(open.selected[1].agent,'Cinéma et grands écrans');
 assert.equal(open.agents[0].onMission,true);
 const completed=summarizeGodActivity({...input,filter:'verified'});
 assert.deepEqual(completed.selected.map(r=>r.proof),['light_pixels']);
 const historical=summarizeGodActivity({...input,filter:'all',cycle:3,running:false});
 assert.equal(historical.selected[0].status,'archive');
 assert.equal(historical.selected.at(-1).status,'observed');
 assert.equal(historical.selected.at(-1).analysis,null);
 assert.equal(historical.agents[0].onMission,false);
 assert.equal(summarizeGodActivity({}).selected.length,0);
 assert.equal(rows[0].status,undefined,'read-only projection');
});

test('Angels is a Firmament entry, not a left-menu button, reading existing data without starting AI',async()=>{
 const {readFileSync}=await import('node:fs');
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.doesNotMatch(html.match(/<aside class="objective">.*?<\/aside>/s)[0],/id="agentsButton"/);
 assert.match(html,/<div id="cityServiceRoutes" hidden>.*id="agentsButton"[^>]+aria-controls="agentsDialog">Angels/);
 assert.match(html,/<dialog id="agentsDialog" aria-labelledby="agentsTitle">/);
 assert.match(html,/<h2 id="agentsTitle">Angels<\/h2>/);
 assert.match(js,/Angels · Missions/);
 assert.match(html,/<button id="directorButton">God<\/button>/);
 assert.match(html,/<h2 id="directorTitle">God<\/h2>/);
 const exploration=readFileSync(new URL('../public/exploration.js',import.meta.url),'utf8');
 assert.match(exploration,/phone\.onclick=\(\)=>host\.openCityView\('phone'\)/);
 assert.doesNotMatch(html+exploration,/master of (?:the )?game/i);
 const panel=js.slice(js.indexOf("const agentsDialog="),js.indexOf("function openPeople()"));
 assert.match(panel,/godWorkshop.list\(\).*godTeam.view\(\).*godCapabilityWork.tasks\(\)/s);
 assert.match(panel,/openGodWorkshopCase\(r.kind,r.target\)/);
 assert.doesNotMatch(panel,/fetch\(|saveLife\(|startAnalysis\(|\.advance\(/);
});

test('rotated God dossiers and specialist missions remain readable after both real save resets',async()=>{
 const {summarizeGodActivity}=await import('../public/god-team.js');
 const r=rig();r.start();
 for(let i=0;i<53;i++){
  const at=800+3*i,target='room:screen-'+i;
  assert.ok(log(r.w,{kind:'cinema',target,minute:at,reason:'black'}));
  r.g.observe(at);r.g.observe(at);
  assert.ok(r.w.verify({kind:'cinema',target,minute:at+1,proof:'screen_frames'}));
  r.g.observe(at+1);
 }
 assert.equal(r.w.archived()[0].target,'room:screen-0');
 assert.equal(r.g.snapshot().history[0].target,'room:screen-0');
 assert.ok(log(r.w,{kind:'cinema',target:'room:pending',reason:'black',minute:990}));
 r.g.observe(990);
 let save={version:1,minute:990,residents:[{id:'hugo',credits:8}],godTeam:r.g.snapshot(),godWorkshop:r.w.snapshot()};
 const round=s=>parseSaveImport(prepareSaveExport(s,{exportedAt:1700000000000}).text).save;
 for(const scope of ['cindy','residents','residents']){
  save=round(projectCindyResetSave(save,{scope}));
  const w=createGodWorkshop(save.godWorkshop),team=createGodTeam(save.godTeam,{release:'test-a',reads:w.list,active:()=>true});
  team.observe(990);
  const result=summarizeGodActivity({rows:w.list(),archivedRows:w.archived(),view:team.view(),release:'test-a',cycle:team.cycle,filter:'all'});
  assert.equal(result.selected.find(d=>d.target==='room:screen-0').proof,'screen_frames');
  assert.equal(result.missionHistory.find(d=>d.target==='room:screen-0').agent,'Cinéma et grands écrans');
  assert.equal(result.missionHistory.find(d=>d.target==='room:pending').state,scope==='cindy'?'awaiting':'archive');
  assert.equal(result.selected.find(d=>d.target==='room:pending').status,scope==='cindy'?'awaiting':'archive');
  assert.equal(result.missionHistory.length,54);
 }
 assert.equal(save.residents[0].credits,8);
});

test('Angels gives dossiers priority and supports direct views and search without leaving the panel',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const js=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const panel=html.slice(html.indexOf('<dialog id="agentsDialog"'),html.indexOf('</dialog>',html.indexOf('<dialog id="agentsDialog"')));
 assert.ok(panel.indexOf('data-agent-view="open"')<panel.indexOf('id="agentsRows"'));
 assert.ok(panel.indexOf('id="agentsRows"')<panel.indexOf('Voir l’équipe des Angels'));
 assert.match(panel,/<label[^>]*>Rechercher un dossier <input id="agentsSearch" type="search"/);
 assert.match(html,/id="godWorkshopShortcut"[^>]*>Voir les chantiers/);
 const buttons=['open','verified','all'].map(agentView=>({dataset:{agentView},setAttribute(key,value){this[key]=value;}}));
 const search={},calls=[];
 const context={agentSearch:search,agentPageLimit:99,agentView:'open',agentsDialog:{querySelectorAll:()=>buttons},
   renderAgents(force){calls.push([context.agentView,context.agentPageLimit,force]);}};
 const handlers=js.slice(js.indexOf("for(const button of agentsDialog.querySelectorAll"),js.indexOf("$('#agentsMore').onclick"));
 runInNewContext(handlers,context);
 buttons[2].onclick();
 assert.deepEqual(buttons.map(x=>x['aria-pressed']),['false','false','true']);
 context.agentPageLimit=48;search.oninput();
 buttons[1].onclick();
 assert.deepEqual(calls,[['all',24,true],['all',24,true],['verified',24,true]]);
 const searchLogic=js.slice(js.indexOf(' const normalize=s=>String(s??'),js.indexOf(' const result=selected.slice'));
 const rows=[{kind:'cinema',agent:'Scène',target:'cinema'},{kind:'lumiere',agent:'Lampes',target:'gallery'}];
 const filtered=runInNewContext(searchLogic+'; selected.length===1&&selected[0].kind==="cinema"&&missions.length===1;',{
  agentSearch:{value:'CINEMA'},godNames:{cinema:'Cinéma',lumiere:'Éclairage'},godReasonLabels:{},agentCaseStates:{},
  a:{selected:rows,missionHistory:rows}
 });
 assert.equal(filtered,true);
});

test('GOD-T06: an Angel in veille exposes only its bounded procedure and verified proof, without starting work',()=>{
 const a=rig();a.start();log(a.w,{kind:'cinema',target:'screen-1',reason:'black'});
 a.g.observe(800);a.g.observe(800);
 const id='obs-cinema';
 assert.equal(a.g.recall(id).status,'mission');
 a.w.verify({kind:'cinema',target:'screen-1',minute:801,proof:'screen_frames'});
 a.g.observe(801);
 log(a.w,{kind:'cinema',target:'unverified-screen',minute:802,reason:'black'});a.g.observe(802);
 const saved=resetGodTeam(a.g.snapshot(),a.w.list()),b=rig({w:a.w,saved,release:'test-b'});
 const before=b.g.snapshot(),beforeRev=b.g.revision;
 const profile=b.g.recall(id);assert.equal(profile.status,'veille');assert.match(profile.procedure,/commande ou un menu ne suffit pas/);
 assert.deepEqual(profile.checks,[{kind:'cinema',proof:'screen_frames'}]);
 assert.deepEqual(profile.proofs,[{kind:'cinema',proof:'screen_frames',minute:801,cycle:1,release:'test-a'}]);
 assert.equal(b.g.recall('non-catalogue'),null);
 profile.proofs[0].proof='forged';assert.equal(b.g.recall(id).proofs[0].proof,'screen_frames');
 assert.equal(b.g.startAnalysis(before.missions[0].id,802),null);
 assert.deepEqual(b.g.snapshot(),before);assert.equal(b.g.revision,beforeRev);assert.equal(b.writes(),0);
});

test('ARCH-T25: an incompatible profile leaves the dossier intact and cannot start a check',()=>{
 const a=rig();a.start();log(a.w);a.g.observe(800);
 const saved=a.g.snapshot(),id=saved.agents[0].id;
 assert.deepEqual([saved.agents[0].profileVersion,saved.agents[0].procedureVersion],[1,1]);
 saved.agents[0].procedureVersion=2;
 const b=rig({w:a.w,saved});b.start();
 const before=b.g.snapshot();
 const profile=b.g.recall(id);
 assert.equal(profile.status,'incompatible');assert.equal(profile.procedure,null);
 assert.deepEqual(b.g.snapshot(),before);assert.equal(b.writes(),0);
 assert.equal(b.g.startAnalysis(before.missions[0].id,800),null);
 b.g.observe(800);
 assert.equal(b.g.view().missions[0].state,'suspended');
 assert.equal(b.g.view().missions[0].id,before.missions[0].id);
});

test('the Firmament distinguishes 16 built-in roles from three Angels who received real dossiers',async()=>{
 const {summarizeGodActivity}=await import('../public/god-team.js');
 const r=rig(),summarize=running=>summarizeGodActivity({view:r.g.view(),release:'test-a',cycle:1,running});
 const empty=summarize(false);
 assert.equal(empty.roleCount,16);assert.equal(empty.agents.length,0);
 assert.equal(empty.roster.length,16);assert.ok(empty.roster.every(x=>x.status==='unassigned'));
 assert.equal(r.g.snapshot().agents.length,0);assert.equal(r.writes(),0);
 r.start();log(r.w);log(r.w,{kind:'trajet',target:'tao',reason:'traffic_stall'});
 log(r.w,{kind:'machine',target:'room:machine',reason:'no_effect'});
 r.g.observe(800);
 const snapshot=r.g.snapshot(),writes=r.writes(),summary=summarize(true);
 assert.equal(summary.agents.length,3);
 assert.equal(summary.agents.filter(x=>x.onMission).length,3);
 assert.equal(summary.roster.filter(x=>x.status==='unassigned').length,13);
 assert.equal(new Set(summary.roster.map(x=>x.id)).size,16);
 assert.deepEqual(r.g.snapshot(),snapshot);assert.equal(r.writes(),writes);
});

test('ARCH-T29: the real Angel button does not submit an old dossier after the permission wait',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const handler=source.slice(source.indexOf('async function askGodMission('),source.indexOf('const godArtRequest='));
 const outcomes=[];
 for(const supersede of [true,false]){
  const r=rig();r.start();log(r.w);r.g.observe(800);r.g.observe(800);
  const m=r.g.view().missions[0],life={paused:false,minute:800}, button={disabled:false},feedback={};
  let permit;const gate=new Promise(y=>{permit=y;});
  const submitted=[];
  const ask=runInNewContext('let godMissionRequest=null;'+handler+';askGodMission',{
   godTeam:r.g,life,started:true,worldSession:{owned:true},document:{hidden:false},AbortController,
   directAPIPermit:()=>gate,providerSpendGate:{status:()=>false},dossierForGodTarget:()=>null,
   npcs:[],assistanceCases:{list:()=>[]},
   fetch:async(_,req)=>{submitted.push(JSON.parse(req.body));return {ok:true,json:async()=>({mode:'openai',advice:'Observe ce siège avant toute conclusion.',next:'verifier_effet'})};},
   noteProviderUsage(){},renderGodTeam(){}
  });
  const run=ask(m,button,feedback);
  if(supersede){life.minute=801;log(r.w,{minute:801});}
  permit(true);await run;
  const current=r.g.view().missions[0];
  outcomes.push({supersede,count:submitted.length,note:!!current.analysis,state:current.state,proof:current.proof});
  assert.equal(button.disabled,false);
 }
 assert.deepEqual(outcomes,[
  {supersede:true,count:0,note:false,state:'awaiting',proof:null},
  {supersede:false,count:1,note:true,state:'awaiting',proof:null}
 ]);
});

test('a verified Angel stays credited and searchable after a release change or a resident reset',async()=>{
 const {summarizeGodActivity}=await import('../public/god-team.js');
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const js=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const searchLogic=js.slice(js.indexOf(' const normalize=s=>String(s??'),js.indexOf(' const result=selected.slice'));
 const r=rig(),target='building-9:venue:galerie',name='Éclairage et rendu';
 r.start();
 assert.ok(r.w.record({kind:'lumiere',target,venue:'galerie',reason:'adjusted',minute:800}));
 r.g.observe(800);r.g.observe(800);
 assert.ok(r.w.verify({kind:'lumiere',target,proof:'light_pixels',minute:801}));
 r.g.observe(801);
 assert.ok(log(r.w,{kind:'cinema',target:'another-room',reason:'black',minute:805}));
 r.g.observe(805);r.g.observe(805);
 const save=JSON.parse(JSON.stringify({workshop:r.w.snapshot(),team:r.g.snapshot()}));
 assert.ok(validateGodTeam(save.team));
 for(const [release,snapshot,expectedPending] of [['test-a',save.team,'awaiting'],['test-b',save.team,'archive'],
  ['test-a',resetGodTeam(save.team,r.w.list()),'archive']]){
  const w=createGodWorkshop(save.workshop),g=createGodTeam(snapshot,{release,reads:w.list,active:()=>true});
  const input={rows:w.list(),view:g.view(),release,cycle:g.cycle,filter:'all'};
  const result=summarizeGodActivity(input);
  assert.equal(result.selected.find(x=>x.target===target)?.agent,name);
  assert.equal(result.missionHistory.find(x=>x.target===target)?.agent,name);
  assert.equal(result.selected.find(x=>x.target==='another-room')?.status,expectedPending);
  assert.equal(result.agents.some(a=>a.onMission&&a.label===name),false);
  assert.equal(runInNewContext(searchLogic+'; selected.length===1&&selected[0].agent===missions[0].agent;',{
   a:result,agentSearch:{value:'eclairage et rendu'},godNames:{},godReasonLabels:{},agentCaseStates:{}
  }),true);
  assert.deepEqual(g.snapshot().missions,snapshot.missions,'reading cannot reactivate, transfer or rewrite a mission');
 }
 const w=createGodWorkshop(save.workshop),g=createGodTeam(save.team,{release:'test-a',reads:w.list});
 const input={rows:w.list(),view:g.view(),release:'test-a',cycle:g.cycle,filter:'all'};
  for(const change of [{first:799},{last:802},{proof:'screen_frames'}]){
   const rows=input.rows.filter(x=>x.target===target).map(x=>({...x,...change}));
   assert.equal(summarizeGodActivity({...input,rows}).selected[0].agent,'God');
  }

});
