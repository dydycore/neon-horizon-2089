import test from 'node:test';
import assert from 'node:assert/strict';
import {createGodWorkshop,godCaseReference,validateGodWorkshop,decodeDialogueResponse} from '../public/god-workshop.js';
import {referralFollowUp} from '../public/resident-referrals.js';
import {visiblePortraitDescription} from '../public/visuals.js';
import {characters} from '../characters.mjs';
import {createLifeSimulation,LIFE_PROFILES,placeNameLife} from '../simulation.mjs';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';

test('report, reopen, pause and cancellation preserve one case and accept only the matching observed proof',()=>{
 const g=createGodWorkshop(),seen={kind:'cinema',target:'building-1:venue:cinema',venue:'cinema',reason:'black',minute:550};
 assert.equal(g.record(seen).state,'diagnostic');assert.equal(g.record(seen),null);
 assert.equal(g.verify({...seen,proof:'reply_json'}),null);
 assert.equal(g.verify({...seen,proof:'screen_frames'}).state,'verified');
 assert.equal(g.record({...seen,minute:551}).state,'diagnostic');
 assert.equal(g.control({...seen,minute:552,action:'pause'}).state,'suspended');
 assert.equal(g.verify({...seen,minute:553,proof:'screen_frames'}),null);
 assert.equal(g.control({...seen,minute:553,action:'resume'}).state,'diagnostic');
 assert.equal(g.control({...seen,minute:554,action:'cancel'}).state,'cancelled');
 assert.equal(g.record({...seen,minute:555}),null);assert.equal(g.list().length,1);
 let snapshot=g.snapshot();
 assert.equal(validateGodWorkshop({...snapshot,rows:snapshot.rows.map(r=>({...r,raw:'secret'}))}),false);
 const date=Date.UTC(2026,10,29),saved=createLifeSimulation(characters,null,date).snapshot(date);
 assert.deepEqual(parseSaveImport(prepareSaveExport({...saved,godWorkshop:snapshot},{exportedAt:date}).text).save.godWorkshop,snapshot);
});
test('dialogue decoder rejects HTML even if its status is 200, malformed JSON, and a fake successful HTML reply',async()=>{
 const html='<!DOCTYPE html><html>Erreur</html>';
 await assert.rejects(()=>decodeDialogueResponse(new Response(html,{headers:{'content-type':'text/html'}})),{code:'html'});
 await assert.rejects(()=>decodeDialogueResponse(new Response(html,{headers:{'content-type':'application/json'}})),{code:'invalid'});
 await assert.rejects(()=>decodeDialogueResponse(Response.json({reply:html})),{code:'invalid'});
 assert.equal((await decodeDialogueResponse(Response.json({reply:'Salut !',mode:'demo'}))).reply,'Salut !');
});
test('Léon remains the referent across typo-heavy appearance and workplace follow-ups without sharing his number',()=>{
 const roster=createLifeSimulation(characters,null,0).residents,speaker=roster.find(n=>n.id==='oscar');
 const args={speaker,roster,history:[{role:'assistant',content:'Je pense à Léon. Il répare les mécanismes.'}],
  relation:()=>({}),workplace:id=>LIFE_PROFILES[id]?.work,describe:visiblePortraitDescription,placeName:placeNameLife,canShare:()=>true};
 for(const input of ['quel est son aparence','il resemble a quoi','il resemnl a quoi']){
  const r=referralFollowUp({...args,input});
  assert.equal(r.target,'leon');assert.match(r.text,/Léon.*crâne rasé/);
 }
 const work=referralFollowUp({...args,input:'il trvaille ou as tu son numero'});
 assert.match(work.text,/Léon travaille habituellement/);assert.match(work.text,/Je ne donne pas le numéro/);assert.doesNotMatch(work.text,/\d{3}/);
 assert.equal(referralFollowUp({...args,history:[],input:'il ressemble à quoi ?'}).target,undefined);
 assert.equal(referralFollowUp({...args,input:'Où tu travailles ?'}),null);
});

test('a report about Yuna is not action evidence, nor verified by a successful dialogue envelope',()=>{
 const desk=createGodWorkshop(null,{known:id=>id==='yuna'});
 const row=desk.record({kind:'activite',target:'yuna',venue:'street',reason:'activity_reported',minute:750});
 assert.equal(row.state,'diagnostic');
 assert.equal(desk.verify({kind:'activite',target:'yuna',proof:'reply_json',minute:751}),null);
 assert.equal(desk.verify({kind:'activite',target:'yuna',proof:'activity_seen',minute:751}).state,'verified');
});

test('God records an unsupported claim without storing the conversation or treating it as a physical find',()=>{
 const workshop=createGodWorkshop(null,{known:id=>id==='sora'});
 const incident={kind:'coherence',target:'sora',reason:'unconfirmed_item',minute:840};
 assert.ok(workshop.record(incident));
 assert.equal(workshop.verify({kind:'coherence',target:'sora',proof:'activity_seen',minute:840}),null);
 assert.equal(workshop.verify({kind:'coherence',target:'sora',proof:'coherent_reply',minute:840}).state,'verified');
 assert.deepEqual(Object.keys(workshop.list()[0]).sort(),['count','first','kind','last','proof','reason','state','target','venue']);
 assert.equal(workshop.record({...incident,target:'unknown'}),null);
});

test('the missing library album stays in God’s journal; a text or film is not its proof',()=>{
 const god=createGodWorkshop();
 const caseData={kind:'catalogue',target:'bibliotheque-event-photos',venue:'bibliotheque',reason:'event_album_missing',minute:849};
 assert.ok(god.record(caseData));assert.equal(god.record(caseData),null);
 assert.equal(god.verify({...caseData,proof:'screen_frames'}),null);
 assert.equal(god.verify({...caseData,proof:'coherent_reply'}),null);
 const reopened=createGodWorkshop(god.snapshot());
 assert.equal(reopened.list()[0].state,'diagnostic');
 assert.equal(reopened.list()[0].proof,null);
});

test('GOD-T20 case reference survives export and an older cancellation cannot stop a newer observation',()=>{
 const desk=createGodWorkshop(),at=920;
 const first=desk.record({kind:'cinema',target:'building-4:venue:cinema:avenue-light',venue:'cinema',reason:'black',minute:at});
 const ref=godCaseReference(first);
 assert.equal(ref,'cinema:building-4:venue:cinema:avenue-light');
 assert.equal(desk.receipt(ref).proofCode,null);
 const old=desk.list()[0];
 desk.record({...first,reason:'waiting',minute:at+1});
 assert.equal(desk.control({...first,expected:old,action:'cancel',minute:at+2}),null);
 assert.equal(desk.receipt(ref).state,'diagnostic');
 const other=desk.record({kind:'cinema',target:'building-4:venue:cinema:last-tram',venue:'cinema',reason:'black',minute:at+1});
 const now=desk.list().find(r=>godCaseReference(r)===ref);
 assert.equal(desk.control({...now,expected:now,action:'cancel',minute:at+2}).state,'cancelled');
 assert.equal(desk.verify({...now,proof:'screen_frames',minute:at+3}),null);
 assert.equal(desk.verify({...other,proof:'screen_frames',minute:at+3}).state,'verified');
 const timestamp=Date.UTC(2026,10,29),base=createLifeSimulation(characters,null,timestamp).snapshot(timestamp);
 const imported=parseSaveImport(prepareSaveExport({...base,godWorkshop:desk.snapshot()},{exportedAt:timestamp}).text);
 const reopened=createGodWorkshop(imported.save.godWorkshop);
 const proof=reopened.receipt(godCaseReference(other));
 assert.deepEqual(proof,{format:'neon-god-case-summary',version:1,reference:'cinema:building-4:venue:cinema:last-tram',
  kind:'cinema',venue:'cinema',state:'verified',reason:'black',openedAt:921,updatedAt:923,proofCode:'screen_frames',signalCount:1});
 proof.proofCode='not proof';
 assert.equal(reopened.receipt(godCaseReference(other)).proofCode,'screen_frames');
 assert.equal(reopened.receipt(ref).state,'cancelled');
 assert.equal(reopened.receipt('cinema:unknown'),null);
 assert.doesNotMatch(JSON.stringify(reopened.receipt(ref)),/conversation|url|apiKey|token|cost/i);
});

test('the actual God journal searches an exact reference and rejects a stale or inactive cancel button',async()=>{
 const {readFile}=await import('node:fs/promises'),src=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const draw=src.slice(src.indexOf('function refreshGodJournal('),src.indexOf('godFilter.onchange='));
 const g=createGodWorkshop(),first=g.record({kind:'dialogue',target:'hana',venue:'street',reason:'server',minute:3});
 g.record({kind:'dialogue',target:'leon',venue:'street',reason:'server',minute:3});
 const node=(tag,value='',click)=>({tag,value,click,children:[],append(...nodes){this.children.push(...nodes);}});
 const rows={children:[],replaceChildren(...nodes){this.children=nodes;}},status={},notes=[],downloads=[];
 const {createGodTeam,verifiedGodMissionFor}=await import('../public/god-team.js');
 const team=createGodTeam(null,{release:'fixture',reads:g.list,active:()=>true}),stopped=[];
 team.observe(8);
 const mission=team.view().missions.find(m=>m.target==='hana');
 const d={godTeam:team,verifiedGodMissionFor,godMissionRequest:{id:mission.id},stopGodMission:id=>stopped.push(id),
  godCaseReference,godWorkshop:g,godCapabilityWork:{tasks:()=>[]},godSearch:{value:godCaseReference(first)},godFilter:{value:''},godNames:{dialogue:'Dialogue'},godReasonLabels:{server:'Erreur',offline:'Absent'},godEvidence:{reply_json:'Réponse'},
  life:{minute:8,get:id=>({name:id}),paused:false},worldDay:()=>1,formatWorldTime:m=>String(m),placeNameLife:id=>id,
  textEl:node,actionButton:(label,click)=>node('button',label,click),directorDialog:{scrollTop:0},godJournalRows:rows,godHistoryStatus:status,
  toast:s=>notes.push(s),started:true,worldSession:{owned:true},saveLife(){},downloadGameMedia:(data)=>downloads.push(data)};
 const redraw=new Function(...Object.keys(d),'let godPinned=[],godPinnedRevision=-1;'+draw+';return refreshGodJournal;')(...Object.values(d));
 const button=(text)=>{const walk=nodes=>nodes.flatMap(n=>[n,...walk(n.children)]);return walk(rows.children).find(n=>n.tag==='button'&&n.value===text);};
 redraw(true);assert.equal(rows.children.length,1);
 assert.ok(button('Télécharger le constat actuel'));
 const stale=button('Annuler le suivi').click;
 g.record({...first,reason:'offline',minute:6});
 stale();assert.equal(g.receipt(godCaseReference(first)).state,'diagnostic');assert.match(notes.at(-1),/a changé/);
 d.worldSession.owned=false;button('Annuler le suivi').click();assert.equal(g.receipt(godCaseReference(first)).state,'diagnostic');
 assert.deepEqual(stopped,[]);
 d.worldSession.owned=true;button('Annuler le suivi').click();assert.equal(g.receipt(godCaseReference(first)).state,'cancelled');
 assert.deepEqual(stopped,[mission.id]);assert.equal(team.view().missions.find(m=>m.id===mission.id).state,'cancelled');
 button('Télécharger le constat actuel').click();
 assert.equal(JSON.parse(await downloads[0].text()).state,'cancelled');
 assert.equal(g.receipt('dialogue:leon').state,'diagnostic');
 const target='fixture:galerie';
 g.record({kind:'lumiere',target,venue:'galerie',reason:'adjusted',minute:9});team.observe(9);team.observe(9);
 assert.ok(g.verify({kind:'lumiere',target,proof:'light_pixels',minute:10}));team.observe(10);
 d.godNames.lumiere='Lumière';
 d.godSearch.value='eclairage et rendu';
 redraw(true);assert.equal(rows.children.length,1);
 assert.ok(rows.children[0].children.some(n=>n.value==='Vérifié par : Éclairage et rendu'));

});

test('ARCH-T27: three cinema observations share one mission, while two equal same-minute purchases stay separate',async()=>{
 const {createGodTeam}=await import('../public/god-team.js');
 const {createCinemaSurfaceCases,createCinemaComplaintChecks,cinemaDossierTarget}=await import('../public/cinema-surface.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {createSurvival}=await import('../public/survival.js');
 const desk=createGodWorkshop(),team=createGodTeam(null,{release:'fixture',reads:desk.list,active:()=>true});
 const panels=createCinemaSurfaceCases(),checks=createCinemaComplaintChecks();
 const roomId='building-4:venue:cinema',film='avenue-light',at=800;
 const start=panels.start({roomId,film,at});assert.ok(start);
 const observe=(row,observer,reason,minute=at)=>desk.record({kind:'cinema',target:cinemaDossierTarget(row.roomId,row.film),
  venue:'cinema',reason,minute,signal:{observer,sequence:row.sequence,attempt:row.attempts,minute}});
 const stopped=panels.stop(at,'done');assert.equal(stopped.stage,'diagnostic');
 assert.ok(observe(stopped,'lecteur','unverified_frame'));team.observe(at);team.observe(at);
 const userReport=panels.report(roomId,at,film);
 assert.ok(observe(userReport,'joueuse','black'));
 assert.equal(observe(userReport,'joueuse','black',801),null);
 assert.equal(observe(userReport,'copie','black'),null);
 const check=checks.mark(userReport);assert.ok(check);
 assert.ok(checks.finish(check,panels.latest(roomId,film),{verified:false,minute:at}));
 assert.ok(observe(userReport,'mire','unverified_frame'));
 team.observe(at);
 const id=cinemaDossierTarget(roomId,film), one=desk.list()[0];
 assert.equal(one.target,id);assert.equal(one.count,3);assert.equal(one.reason,'black');
 assert.deepEqual(one.signals.map(x=>x.observer),['lecteur','joueuse','mire']);
 assert.equal(desk.list().length,1);assert.equal(team.view().missions.length,1);
 assert.equal(team.view().missions[0].state,'awaiting');
 assert.equal(team.view().missions[0].proof,null);
 one.signals[0].observer='forged';
 const d=Date.UTC(2026,10,30),state={version:1,minute:at,residents:[{id:'hugo'}],godWorkshop:desk.snapshot(),godTeam:team.snapshot()};
 const save=parseSaveImport(prepareSaveExport(state,{exportedAt:d}).text).save;
 const resumed=createGodWorkshop(save.godWorkshop),restoredTeam=createGodTeam(save.godTeam,{release:'fixture',reads:resumed.list,active:()=>true});
 assert.deepEqual(resumed.receipt('cinema:'+id).signals.map(x=>x.observer),['lecteur','joueuse','mire']);
 assert.equal(restoredTeam.observe(at),false);assert.equal(restoredTeam.view().missions.length,1);
 assert.ok(observe(panels.start({roomId,film:'last-tram',at}),'lecteur','unverified_frame'));
 assert.equal(desk.list().length,2,'another film is not presumed to be the same failure');
 const bag=createSurvival({version:2,credits:20});
 const shop=createPlayerShopOrders({isClerkAtCounter:()=>true,balanceOfBuyer:()=>bag.view.credits,
  settlePurchase:({item,quantity,total})=>bag.buyRetailItem(item,quantity,total,()=>true)});
 const order={venue:'epicerie',item:'pain',clerk:'hana',minute:at};
 const first=shop.buy({...order,confirmation:shop.checkoutConfirmation()}),second=shop.buy({...order,confirmation:shop.checkoutConfirmation()});
 assert.ok(first.ok&&second.ok);assert.notEqual(first.receipt.id,second.receipt.id);
 assert.equal(bag.inventoryCount('pain'),2);assert.equal(bag.view.credits,16);
 assert.equal(shop.buy({...order,confirmation:first.receipt.id}).replayed,true);assert.equal(bag.view.credits,16);
});

test('the Angels deep link and God shortcut reveal the journal inside the collapsed services panel',async()=>{
 const {readFile}=await import('node:fs/promises'),src=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const outer={open:false}, godJournal={open:false,parentElement:{closest:s=>s==='details'?outer:null},
  scrollIntoView(){assert.equal(outer.open,true,'the parent must be expanded before scrolling');},
  querySelector:()=>({focus(){}})
 };
 const godFilter={value:'verified'},godSearch={value:''},button={};
 const start=src.indexOf('function openGodWorkshopCase('),end=src.indexOf('const godAiNote',start);
 const shortcutStart=src.indexOf("$('#godWorkshopShortcut').onclick="),shortcutEnd=src.indexOf("$('#godAngelsShortcut').onclick=",shortcutStart);
 const helpersStart=src.indexOf('function revealGodJournal(');
 const helpers=helpersStart<0?'':src.slice(helpersStart,start);
 const env={godJournal,godFilter,godSearch,godCaseReference,godNames:{cinema:'Projection'},
  closeChat(){},openDirector(){},refreshGodJournal(force){assert.equal(force,true);},$:()=>button};
 const open=new Function(...Object.keys(env),helpers+src.slice(start,end)+src.slice(shortcutStart,shortcutEnd)+';return openGodWorkshopCase;')(...Object.values(env));
 open('cinema','building-36:venue:cinema:avenue-light');
 assert.equal(outer.open,true);assert.equal(godJournal.open,true);
 assert.equal(godFilter.value,'');assert.match(godSearch.value,/^cinema:building-36:venue:cinema:avenue-light$/);
 outer.open=false;godJournal.open=false;
 button.onclick();assert.equal(outer.open,true);assert.equal(godJournal.open,true);
});
