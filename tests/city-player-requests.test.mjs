import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityPlayerRequests,validateCityPlayerRequests,exhibitReservationLine} from '../public/city-player-requests.js';
import {createCityDirector} from '../public/city-director.js';
import {makeCityAudio,cityMediaFrame,cityVoiceLine} from '../public/city-media-player.js';
const person=(id,index=0)=>({id,name:id,profile:{index},energy:80,hunger:30,toilet:10,route:[],plan:{kind:'leisure',place:'cafe'}});
function fixture({saved,trust=5}={}){
 const a=person('elio'),b=person('hugo',1),c=person('zara',2),events=[],notices=[];
 const state=createCityPlayerRequests({residents:[a,b,c],saved,relation:()=>trust,
  planAt:(id,m)=>({kind:m>=390&&m<480?'work':'leisure',place:'cafe'}),
  isOpen:(id,m)=>id!=='bar'||m>=960&&m<1400,onEvent:e=>events.push(e),onNotice:e=>notices.push(e)});
 return {a,b,c,state,events,notices};
}
test('explicit meeting reserves only an open venue and an available, known resident',()=>{
 const {a,state,events,notices}=fixture(),locate=n=>({venueId:n.where});
 assert.equal(state.appointment('elio','cafe',410,300).ok,false);
 assert.equal(state.appointment('elio','bar',510,490).ok,false);
 assert.equal(state.appointment('elio','cafe',515,510).ok,false);
 assert.equal(state.appointment('elio','apartments',600,550).ok,false);
 const r=state.appointment('elio','cafe',600,550);assert.ok(r.ok);
 assert.equal(state.appointment('hugo','cafe',610,550).ok,false);
 assert.equal(state.appointment('elio','galerie',680,550).ok,false);
 const base={kind:'leisure',place:'place'};
 assert.equal(state.plan(a,{kind:'work'},592),null);
 assert.equal(state.plan(a,base,589),null);
 a.plan=state.plan(a,base,592);assert.equal(a.plan.place,'cafe');assert.equal(a.plan.playerRequest,r.row.id);
 a.where='jardin';state.advance({minute:600,locate,active:true,withPlayer:()=>true});assert.equal(state.meetings()[0].status,'planned');
 a.where='cafe';state.advance({minute:601,locate,active:true,withPlayer:()=>false});assert.equal(state.meetings()[0].status,'waiting');
 assert.equal(notices[0].type,'waiting');
 state.advance({minute:602,locate,active:true,withPlayer:()=>true});assert.equal(state.meetings()[0].status,'met');
 assert.equal(events.length,3);
 assert.equal(fixture({trust:0}).state.appointment('elio','cafe',600,550).ok,false);
 assert.equal(validateCityPlayerRequests(state.snapshot()),true);
});
test('media capacity and physical studio time are required; save/reload and inactive time do not complete it',()=>{
 const {state,a}=fixture();
 assert.equal(state.mediaRequest('zara','voice','doux',false,540).ok,false);
 assert.equal(state.mediaRequest('hugo','film','sombre',false,540).row.status,'received');
 const r=state.mediaRequest('elio','voice','lumineux',true,540);assert.ok(r.ok);assert.equal(r.row.status,'pending');
 assert.equal(state.mediaRequest('elio','sound','rythme',true,541).ok,false);
 const locate=n=>({venueId:n.where});
 const plan=state.plan(a,{kind:'leisure'},541);assert.equal(plan.place,'musique');assert.equal(plan.playerRequest,r.row.id);
 a.plan=plan;a.where='place';
 state.advance({minute:541,locate,active:true});
 state.advance({minute:542,locate,active:true});
 assert.equal(state.media().find(x=>x.id===r.row.id).worked,0);
 a.where='musique';
 for(let m=543;m<=551;m++)state.advance({minute:m,locate,active:true});
 assert.equal(state.media().find(x=>x.id===r.row.id).worked,9);
 const reload=fixture({saved:state.snapshot()});
 reload.a.plan=plan;reload.a.where='musique';
 reload.state.advance({minute:565,locate,active:false});
 reload.state.advance({minute:600,locate,active:true});
 assert.equal(reload.state.media().find(x=>x.id===r.row.id).worked,9);
 for(let m=601;m<=621;m++)reload.state.advance({minute:m,locate,active:true});
 assert.equal(reload.state.media().find(x=>x.id===r.row.id).status,'ready');
 reload.state.witness('elio','cafe',621);
 assert.equal(reload.state.plan(reload.a,{kind:'idle'},628).place,'cafe');
 assert.equal(reload.state.plan(reload.a,{kind:'idle'},647).place,'place');
 assert.match(reload.state.greet('elio'),/prête/);
 assert.equal(reload.state.pickup(r.row.id,'elio',647,false),false);
 assert.equal(reload.state.pickup(r.row.id,'elio',647,true),true);
 assert.equal(reload.state.pickup(r.row.id,'elio',647,true),false);
 assert.equal(reload.state.media().find(x=>x.id===r.row.id).status,'received');
 assert.equal(validateCityPlayerRequests(reload.state.snapshot()),true);
});
test('an expired meeting does not teleport a resident toward the player',()=>{
 const {a,state,notices}=fixture();
 assert.ok(state.appointment('elio','cafe',600,550).ok);
 state.advance({minute:624,active:false,locate:()=>null});assert.equal(state.meetings()[0].status,'planned');
 state.advance({minute:624,active:true,locate:()=>null});assert.equal(state.meetings()[0].status,'missed');
 assert.equal(notices[0].type,'missed');assert.equal(state.plan(a,{kind:'idle'},624),null);
});
test('master of game keeps accepted and refused fictional requests in its persisted journal',()=>{
 const a=person('elio');a.credits=30;
 const dir=createCityDirector({residents:[a],playerRequestPlan:(n,b,m)=>m===540?{...b,place:'cafe',kind:'social',playerRequest:'meeting'}:null});
 const base={key:'free',kind:'leisure',place:'place'};
 assert.equal(dir.route(a,base,540).playerRequest,'meeting');
 dir.recordPlayerRequest('elio',540,true,'Se rend au rendez-vous.');
 dir.recordPlayerRequest('elio',542,false,'Le lieu est fermé.');
 assert.deepEqual(dir.journal().map(e=>e.action),['player_no','player_yes']);
});
test('media yields actual WAV bytes, a narration script and time-varying film frames',()=>{
 const row={id:'media:elio:voice:portfolio',npc:'elio',format:'voice',style:'doux',title:'Voix des quais'};
 const a=makeCityAudio(row),dv=new DataView(a);
 assert.equal(Buffer.from(a).subarray(0,4).toString(),'RIFF');assert.equal(dv.getUint32(24,true),16000);
 assert.ok(Buffer.from(a).subarray(1200).some(v=>v!==0));
 assert.notDeepEqual(Buffer.from(a),Buffer.from(makeCityAudio({...row,id:'media:elio:voice:rythme',style:'rythme'})));
 assert.match(cityVoiceLine(row),/quai/);
 const trace=t=>{const calls=[];const ctx={createLinearGradient:()=>({addColorStop(){}}),fillRect:(...a)=>calls.push(a),beginPath(){},lineTo(){},moveTo(){},stroke(){},fillText(){}};cityMediaFrame(ctx,{...row,format:'film'},t);return calls;};
 assert.notDeepEqual(trace(0),trace(3));
});
test('the search is based only on a remembered public encounter and survives a save',()=>{
 const {a,state}=fixture();
 state.witness('elio','apartment',540);
 assert.equal(state.snapshot().witnesses.length,0);
 state.witness('elio','cafe',541);
 const {state:renewed,a:actor}=fixture({saved:state.snapshot()});
 assert.equal(renewed.plan(actor,{kind:'leisure'},546).place,'cafe');
 assert.equal(renewed.plan(actor,{kind:'work'},550),null);
 assert.equal(renewed.plan(actor,{kind:'leisure'},611),null);
});

test('a public illustration only reaches the catalogue after actual studio work and a handoff during the curator’s shift',()=>{
 const diego=person('diego'),remy=person('remy'),events=[];
 const make=saved=>createCityPlayerRequests({residents:[diego,remy],saved,relation:()=>4,isOpen:()=>true,
  planAt:id=>id==='remy'?{kind:'work',place:'bibliotheque'}:{kind:'leisure'},onEvent:e=>events.push(e)});
 const locate=n=>n.where?{venueId:n.where}:null;
 const s=make(),r=s.mediaRequest('diego','image','lumineux',true,540,{library:true});
 assert.equal(r.ok,true);assert.equal(s.publicIllustrations().length,0);
 assert.equal(s.mediaRequest('diego','image','lumineux',true,541,{library:true}).existing,true);
 assert.equal(s.plan(diego,{kind:'work'},541),null);
 diego.plan=s.plan(diego,{kind:'leisure'},541);assert.equal(diego.plan.place,'galerie');diego.where='galerie';
 for(let minute=541;minute<=571;minute++)s.advance({minute,active:true,locate});
 assert.equal(s.media()[0].status,'ready');assert.equal(s.publicIllustrations().length,0);
 assert.equal(s.pickup(r.row.id,'diego',572,true),false);
 const restored=make(s.snapshot());
 diego.plan=restored.plan(diego,{kind:'leisure'},573);assert.equal(diego.plan.place,'bibliotheque');
 remy.plan={kind:'work',place:'bibliotheque'};
 diego.where='bibliotheque';remy.where='place';
 for(let minute=573;minute<=575;minute++)restored.advance({minute,active:true,locate});
 assert.equal(restored.publicIllustrations().length,0);
 remy.where='bibliotheque';
 restored.advance({minute:576,active:false,locate});
 restored.advance({minute:577,active:true,locate});assert.equal(restored.publicIllustrations().length,0);
 restored.advance({minute:578,active:true,locate});restored.advance({minute:579,active:true,locate});
 const [work]=restored.publicIllustrations();
 assert.equal(work.library.published,578);assert.equal(work.format,'image');
 assert.equal(events.filter(e=>e.row.library.published===578).length,1);
 assert.ok(validateCityPlayerRequests(restored.snapshot()));
 assert.deepEqual(make(restored.snapshot()).publicIllustrations(),[work]);
});

test('the artist and curator only point to an illustration after the catalogue holds it',async()=>{
 const {publicLibraryProjectReply}=await import('../public/city-player-requests.js');
 const question='Où voir ton illustration à la médiathèque ?';
 const pending={npc:'diego',title:'Reflets sur verre',status:'pending',library:{published:null}};
 assert.match(publicLibraryProjectReply([pending],{resident:'diego',question}).text,/pas au catalogue/);
 assert.match(publicLibraryProjectReply([pending],{resident:'remy',question}).text,/pas encore été déposée/);
 assert.match(publicLibraryProjectReply([{...pending,status:'ready'}],{resident:'diego',question}).text,/pas encore remise/);
 const deposited={...pending,status:'ready',library:{published:561}};
 assert.equal(publicLibraryProjectReply([deposited],{resident:'sora',question}),null);
 assert.equal(publicLibraryProjectReply([deposited],{resident:'remy',question:'Où sont les photos de la fête ?'}),null);
 assert.equal(publicLibraryProjectReply([deposited],{resident:'diego',question:'Peux-tu créer une illustration à la médiathèque ?'}),null);
 assert.match(publicLibraryProjectReply([deposited],{resident:'remy',question}).text,/Reflets sur verre.*ordinateur.*pas une photo/);
});

test('the library catalogue searches published titles, authors and deposit dates only',async()=>{
 const {publicLibraryCatalogue}=await import('../public/city-player-requests.js');
 const work={title:'Reflets sur verre',npc:'diego',format:'image',library:{published:2000}};
 const rows=[work,{...work,title:'En atelier',library:{published:null}},{...work,title:'Film',format:'film'}];
 assert.deepEqual(publicLibraryCatalogue(rows,'DIEGO JOUR 2 Reflets',()=> 'Diégo').map(r=>r.title),[work.title]);
 assert.equal(publicLibraryCatalogue(rows,'En atelier').length,0);
 assert.equal(publicLibraryCatalogue(rows,'Film').length,0);
});

test('one physical exhibit copy survives transit and is only visible after Noor mounts it',()=>{
 const artist=person('diego'),remy=person('remy'),noor=person('noor');
 remy.plan={kind:'work',place:'bibliotheque'};noor.plan={kind:'work',place:'bar'};
 const time=800,locate=n=>n.where?{venueId:n.where}:null,events=[];
 const save={version:1,meetings:[],media:[{npc:'diego',format:'image',style:'lumineux',created:600,custom:true,status:'ready',worked:30,library:{published:780}}]};
 const make=(saved,open=true)=>createCityPlayerRequests({residents:[artist,remy,noor],saved,relation:()=>5,isOpen:id=>id!=='bar'||open,
  planAt:id=>id==='remy'?remy.plan:id==='noor'?noor.plan:{kind:'leisure'},onEvent:e=>events.push(e)});
 const state=make(save),id=state.publicIllustrations()[0].id;
 assert.equal(state.proposeExhibit(id,time,{keeper:'noor',present:false}).ok,false);
 assert.equal(make(save,false).proposeExhibit(id,time,{keeper:'noor',present:true}).ok,false);
 assert.equal(state.proposeExhibit(id,time,{keeper:'noor',present:true}).ok,true);
 assert.equal(state.proposeExhibit(id,time+1,{keeper:'noor',present:true}).existing,true);
 assert.equal(state.barExhibit(),null);assert.equal(state.exhibitCarrier(),null);
 artist.plan=state.plan(artist,{kind:'leisure'},801);assert.equal(artist.plan.place,'bibliotheque');
 artist.where=remy.where='bibliotheque';
 state.advance({minute:801,locate,active:true});state.advance({minute:802,locate,active:true});
 assert.equal(state.exhibitCarrier(),'diego');
 const reopened=make(state.snapshot());assert.equal(reopened.exhibitCarrier(),'diego');assert.equal(reopened.publicIllustrations()[0].id,id);
 artist.plan=reopened.plan(artist,{kind:'leisure'},803);assert.equal(artist.plan.place,'bar');
 reopened.advance({minute:803,locate,active:true});reopened.advance({minute:804,locate,active:true});
 assert.equal(reopened.barExhibit(),null);
 artist.where=noor.where='bar';
 reopened.advance({minute:805,locate,active:true});assert.equal(reopened.exhibitCarrier(),null);assert.equal(reopened.barExhibit(),null);
 reopened.advance({minute:806,locate,active:false});reopened.advance({minute:807,locate,active:true});assert.equal(reopened.barExhibit(),null);
 reopened.advance({minute:808,locate,active:true});reopened.advance({minute:809,locate,active:true});
 assert.equal(reopened.barExhibit().id,id);assert.equal(reopened.barExhibit().library.exhibit.placed,808);
 assert.equal(events.filter(e=>e.row.library.exhibit.placed===808).length,1);
 assert.ok(validateCityPlayerRequests(reopened.snapshot()));assert.deepEqual(make(reopened.snapshot()).barExhibit(),reopened.barExhibit());
});

test('God observes a delayed exhibition handoff only while the assigned route and duty are real; matched transfer proves only that stage',async()=>{
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const {createGodWorkshop,validateGodWorkshop}=await import('../public/god-workshop.js');
 const {createGodTeam,validateGodTeam}=await import('../public/god-team.js');
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const artist=person('diego'),remy=person('remy'),noor=person('noor');
 remy.plan={kind:'work',place:'bibliotheque'};noor.plan={kind:'work',place:'bar'};
 remy.where='bibliotheque';noor.where='bar';artist.where='place';
 const detours=[];let flying=false;
 const life={paused:false,retryResidentRoute:(...args)=>{detours.push(args);return args[1]==='bibliotheque';}},worldSession={owned:true},document={hidden:false};
 const obs=[],startSave={version:1,meetings:[],media:[{npc:'diego',format:'image',style:'doux',created:600,custom:true,status:'ready',worked:30,library:{published:780}}]};
 let saved=0,journal=createGodWorkshop();
 const callback=()=>runInNewContext(game.slice(game.indexOf('function reportExhibitHandoff('),game.indexOf('cityRequests=createCityPlayerRequests('))+'reportExhibitHandoff',
  {godWorkshop:journal,life,document,worldSession,airMobility:{active:()=>flying},saveLife:()=>saved++});
 const controller=(snapshot)=>{
  const record=callback();
  return createCityPlayerRequests({residents:[artist,remy,noor],saved:snapshot,relation:()=>5,
   isOpen:(id,m)=>id!=='bibliotheque'||m>=831,planAt:id=>id==='remy'?remy.plan:id==='noor'?noor.plan:{kind:'leisure'},
   onEvent:()=>saved++,onExhibitCheck:check=>{obs.push(check);record(check);}});
 };
 let state=controller(startSave);
 assert.ok(state.proposeExhibit(state.publicIllustrations()[0].id,800,{keeper:'noor',present:true}).ok);
 artist.plan={kind:'social',playerRequest:'cadre:media:diego:image:doux:public:bibliotheque'};
 const locate=n=>({venueId:n.where}),tick=(start,end,active=true)=>{for(let m=start;m<=end;m++)state.advance({minute:m,active,locate});};
 tick(801,830); // closed
 tick(831,838);
 tick(839,850,false); // breaks the sequence, no virtual elapsed time from a pause
 tick(851,864);
 assert.equal(journal.list().length,0);
 tick(865,870);
 const [pending]=journal.list();assert.equal(pending.target,'diego:doux:800:retrait');assert.equal(pending.state,'diagnostic');
 assert.equal(pending.reason,'exhibit_pickup_detour');
 assert.deepEqual(detours,[['diego','bibliotheque','cadre:media:diego:image:doux:public:bibliotheque']]);
 assert.equal(obs.filter(e=>e.state==='waiting').length,1);
 assert.equal(pending.proof,null);assert.ok(validateGodWorkshop(journal.snapshot()));
 const team=createGodTeam(undefined,{release:'test',reads:()=>journal.list(),active:()=>true});
 team.observe(pending.last);team.observe(pending.last);
 assert.equal(team.view().missions[0].state,'awaiting');
 assert.equal(team.view().missions[0].agent,'obs-mediasuivi');
 assert.ok(validateGodTeam(team.snapshot()));
 assert.equal(journal.record({kind:'mediasuivi',target:pending.target,venue:'bar',reason:pending.reason,minute:871}),null);
 journal=createGodWorkshop(journal.snapshot());state=controller(state.snapshot());tick(871,887); // repeated observation after reload
 assert.equal(journal.list()[0].count,2);
 assert.equal(detours.length,1);
 artist.where='bibliotheque';tick(888,888);
 assert.equal(journal.list()[0].proof,'exhibit_handoff');assert.equal(journal.list()[0].state,'verified');
 team.observe(888);assert.equal(team.view().missions[0].state,'verified');
 assert.equal(state.exhibitCarrier(),'diego');assert.equal(state.barExhibit(),null);
 artist.plan=state.plan(artist,{kind:'leisure'},889);flying=true;tick(889,904);assert.equal(detours.length,1);flying=false;
 const delivery=journal.list().find(r=>r.target.endsWith(':remise'));
 assert.equal(delivery.state,'diagnostic');assert.equal(delivery.venue,'bar');assert.equal(delivery.reason,'exhibit_delivery_wait');
 artist.where='bar';tick(905,905);
 assert.equal(journal.list().find(r=>r.target===delivery.target).state,'verified');
 assert.equal(state.barExhibit(),null); // actual installation is different
 tick(906,906);
 assert.equal(state.barExhibit().library.exhibit.placed,906);
 assert.equal(journal.list().length,2);
 assert.ok(saved>0);
});

test('the resonance garden commission stays a drawing through workshop, deposit and exhibition selection',async()=>{
 const {isResonanceIllustrationRequest,selectPublicExhibition,publicLibraryCatalogue,RESONANCE_LIBRARY_STYLE,RESONANCE_ART_TITLE}=await import('../public/city-player-requests.js');
 const q='Peux-tu dessiner le Jardin des résonances pour la Mnémothèque ?';
 assert.equal(isResonanceIllustrationRequest(q),true);
 assert.equal(isResonanceIllustrationRequest('Je veux pas commander une planche du Jardin des résonances pour la Mnémothèque.'),false);
 assert.equal(isResonanceIllustrationRequest('Où est le dessin du Jardin des résonances à la Mnémothèque ?'),false);
 assert.equal(isResonanceIllustrationRequest('Peux-tu exposer la planche du Jardin des résonances qui est à la Mnémothèque ?'),false);
 assert.equal(isResonanceIllustrationRequest('Peux-tu me montrer les photos du Jardin des résonances à la Mnémothèque ?'),false);
 const artist=person('diego'),remy=person('remy'),noor=person('noor');
 remy.plan={kind:'work',place:'bibliotheque'};remy.where='bibliotheque';
 const plain={npc:'diego',format:'image',custom:true,style:'lumineux',created:500,status:'ready',worked:30,library:{published:560}};
 const init=saved=>createCityPlayerRequests({residents:[artist,remy,noor],saved,relation:()=>4,planAt:id=>id==='remy'?remy.plan:null});
 const c=init({version:1,meetings:[],media:[plain]}),base={kind:'leisure'};
 const result=c.mediaRequest('diego','image',RESONANCE_LIBRARY_STYLE,true,600,{library:true});
 assert.equal(result.row.title,RESONANCE_ART_TITLE);assert.equal(c.mediaRequest('diego','image',RESONANCE_LIBRARY_STYLE,true,600,{library:true}).existing,true);
 assert.equal(selectPublicExhibition(c.publicIllustrations(),'Peux-tu exposer la planche du Jardin des résonances ?').work,null);
 artist.plan=c.plan(artist,base,601);artist.where='galerie';
 const locate=n=>({venueId:n.where});
 for(let minute=601;minute<=631;minute++)c.advance({minute,locate,active:true});
 assert.equal(c.media().find(r=>r.id===result.row.id).status,'ready');
 assert.equal(c.publicIllustrations().length,1);
 artist.plan=c.plan(artist,base,632);artist.where='bibliotheque';
 c.advance({minute:632,locate,active:true});
 const pub=c.publicIllustrations(),selected=selectPublicExhibition(pub,'Exposer la planche du Jardin des résonances').work;
 assert.equal(pub.length,2);assert.equal(selected.id,result.row.id);
 assert.equal(publicLibraryCatalogue(pub,'membranes résonances')[0].title,RESONANCE_ART_TITLE);
 const ops=[];
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(obj,k)=>obj[k]||((...a)=>ops.push([k,...a]))});
 cityMediaFrame(ctx,selected,0);
 const source=init(c.snapshot()).publicIllustrations().find(r=>r.id===selected.id);
 assert.deepEqual(source,selected);
 const first=ops.splice(0);assert.ok(first.some(e=>e[0]==='quadraticCurveTo'));
 assert.ok(first.some(e=>e[0]==='fillText'&&e[1]==='AURORA  /  ILLUSTRATION DU JARDIN PUBLIC'));
 cityMediaFrame(ctx,source,0);assert.deepEqual(ops,first);
 assert.ok(validateCityPlayerRequests(c.snapshot()));
});

test('the actual garden dialogue only creates a commission after confirmation near a known, capable creator',async()=>{
 const {readFile} = await import('node:fs/promises');
 const {runInNewContext}=await import('node:vm');
 const {isResonanceIllustrationRequest,RESONANCE_LIBRARY_STYLE,genresFor}=await import('../public/city-player-requests.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const part=game.slice(game.indexOf(' if(isResonanceIllustrationRequest(txt)'),game.indexOf(' if(concreteMoveRequest(n,txt))'));
 const n={id:'diego'},life={minute:800,paused:false},worldSession={owned:true};
 let near=true,trust=0,created=0,offer=null;
 const scope={n,life,worldSession,chatNpc:n,txt:'Peux-tu dessiner le Jardin des résonances pour la Mnémothèque ?',
  streetSpaces:{spaces:[{id:'east-resonance'}]},isResonanceIllustrationRequest,RESONANCE_LIBRARY_STYLE,genresFor,relationships:{},getRelationship:()=>({trust}),
  recordResidentLine(){},toast(){},saveLife(){},residentWithinReach:()=>near,actionButton:(label,callback)=>({textContent:label,callback}),
  $:()=>({append:button=>offer=button}),cityRequests:{mediaRequest:(...a)=>{
   assert.deepEqual(a.slice(0,5),['diego','image','rythme',true,800]);assert.equal(a[5].library,true);created++;return {ok:true};
  }}};
 const go=()=>runInNewContext('(function(){'+part+'})()',scope);
 go();assert.equal(offer,null);
 trust=3;go();assert.equal(offer.textContent,'Commander la planche du Jardin');assert.equal(created,0);
 near=false;offer.callback();assert.equal(created,0);
 near=true;offer.callback();assert.equal(created,1);assert.equal(offer.disabled,true);
});

test('the wall image needs readable nonblank pixels in its visible panel, not just an installed copy',async()=>{
 const {observeExhibitCanvas}=await import('../public/city-media-player.js');
 const pixels=new Uint8ClampedArray(48*32*4);
 const box=()=>({left:10,right:106,top:15,bottom:79});
 let canvas={width:48,height:32,isConnected:true,getBoundingClientRect:box,checkVisibility:()=>true,
  getContext:()=>({getImageData:()=>({data:pixels})})};
 let cover=false;
 const opts={viewportWidth:120,viewportHeight:90,hitTest:()=>cover?{}:canvas};
 assert.equal(observeExhibitCanvas(canvas,opts),'blank');
 for(let y=0;y<32;y++)for(let x=0;x<48;x++){
  const k=(y*48+x)*4;pixels[k]=x*5;pixels[k+1]=y*7;pixels[k+2]=80;pixels[k+3]=255;
 }
 assert.equal(observeExhibitCanvas(canvas,opts),'pixels');
 cover=true;assert.equal(observeExhibitCanvas(canvas,opts),null);cover=false;
 assert.equal(observeExhibitCanvas(canvas,{...opts,viewportHeight:34}),null);
 canvas.checkVisibility=()=>false;assert.equal(observeExhibitCanvas(canvas,opts),null);
 canvas.checkVisibility=()=>true;
 canvas.getContext=()=>{throw Error('Cannot read canvas');};assert.equal(observeExhibitCanvas(canvas,opts),'unreadable');
 canvas.isConnected=false;assert.equal(observeExhibitCanvas(canvas,opts),null);
});

test('the live canvas reading cannot verify an older exhibit after the room or copy changes',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const part=game.slice(game.indexOf('let lastExhibitCanvas=null;'),game.indexOf('let barArtworkCache=null;'));
 const r={id:'a',title:'Étude',library:{exhibit:{placed:801}}};let mounted=r,check;
 const holder={append(){}},explore={current:{venueId:'bar'}};
 const rig=runInNewContext(part+'({queue:queueLiveExhibitCheck,get:()=>lastExhibitCanvas})',{
  requestAnimationFrame:cb=>{check=cb;},started:true,worldSession:{owned:true},document:{hidden:false},explore,
  cityRequests:{barExhibit:()=>mounted},observeExhibitCanvas:()=> 'pixels',innerWidth:480,innerHeight:270,life:{minute:820}
 });
 rig.queue({},r,holder);mounted={...r,library:{exhibit:{placed:806}}};check();assert.equal(rig.get(),null);
 mounted=r;rig.queue({},r,holder);explore.current.venueId='bibliotheque';check();assert.equal(rig.get(),null);
 explore.current.venueId='bar';rig.queue({},r,holder);check();assert.equal(rig.get().result,'pixels');
 assert.equal(rig.get().minute,820);
});

test('Noor can exhibit her own work without abandoning the bar or receiving a copy from herself',()=>{
 const noor=person('noor'),diego=person('diego'),remy=person('remy'),sol=person('sol');
 noor.plan={kind:'work',place:'bar'};remy.plan={kind:'work',place:'bibliotheque'};
 noor.where='bar';remy.where='bibliotheque';diego.where='bibliotheque';sol.where='bibliotheque';
 const save={version:1,meetings:[],media:[{npc:'noor',format:'image',style:'lumineux',custom:true,created:605,status:'ready',worked:30,library:{published:780}}]};
 const events=[],options={planAt:id=>id==='noor'?noor.plan:id==='remy'?remy.plan:{kind:'leisure'},relation:()=>5,onEvent:e=>events.push(e)};
 const absent=createCityPlayerRequests({...options,residents:[noor,remy,sol],saved:save});
 assert.equal(absent.proposeExhibit(absent.publicIllustrations()[0].id,800,{keeper:'noor',present:true}).ok,false);
 assert.deepEqual(absent.snapshot().media,save.media);
 const make=saved=>createCityPlayerRequests({...options,residents:[noor,diego,remy,sol],saved});
 const state=make(save),id=state.publicIllustrations()[0].id;
 assert.equal(state.proposeExhibit(id,800,{keeper:'noor',present:true}).courier,'diego');
 assert.equal(state.proposeExhibit(id,800,{keeper:'noor',present:true}).existing,true);
 const free={kind:'leisure'};
 assert.equal(state.plan(noor,free,801),null);
 assert.equal(state.plan(sol,free,801),null);
 assert.equal(state.plan(diego,{kind:'work'},801),null);
 const locate=n=>({venueId:n.where}),advance=(ctrl,...mins)=>mins.forEach(minute=>ctrl.advance({minute,active:true,locate}));
 const route=state.plan(diego,free,801);
 assert.match(route.playerRequest,/^cadre:media:noor:/);
 sol.plan=route;advance(state,801,802);
 assert.equal(state.exhibitCarrier(),null);
 diego.plan=route;advance(state,803);
 assert.equal(state.exhibitCarrier(),'diego');
 const r=make(state.snapshot());assert.equal(r.exhibitCarrier(),'diego');
 diego.plan=r.plan(diego,free,804);diego.where='bar';
 advance(r,804,805);assert.equal(r.barExhibit(),null);
 advance(r,806);assert.equal(r.barExhibit().npc,'noor');assert.equal(r.barExhibit().id,id);
 advance(r,807,808);
 assert.deepEqual(events.map(e=>e.actor),['noor','diego','diego','noor']);
 assert.equal(r.publicIllustrations()[0].id,id);
 assert.deepEqual(noor.plan,{kind:'work',place:'bar'});
 assert.ok(validateCityPlayerRequests(r.snapshot()));
});

test('God keeps the same deposit waiting for the curator and forecasts a shift without simulating a handoff',()=>{
 const remy=person('remy'),artist=person('diego'),actors=[remy,artist],at=31*1440-1;
 const seed={version:1,meetings:[],media:[{npc:'diego',format:'image',style:'rythme',custom:true,created:at-60,status:'ready',worked:30,library:{published:null}}]};
 const available=at+15;
 const schedule=(id,m)=>id==='remy'&&m>=available&&m<available+45?{kind:'work',place:'bibliotheque'}:{kind:'leisure',place:'galerie'};
 const start=(saved,planAt=schedule)=>createCityPlayerRequests({residents:actors,saved,planAt,isOpen:(_,m)=>m>=available,relation:()=>4});
 const original=start(seed),id=original.media()[0].id;
 assert.deepEqual(original.libraryDepositStatus(id,at),{state:'waiting',minute:available});
 assert.deepEqual(original.snapshot().media,seed.media);
 assert.equal(original.plan(artist,{kind:'leisure'},at),null);
 assert.deepEqual(start(seed,()=>null).libraryDepositStatus(id,at),{state:'waiting',minute:null});
 assert.deepEqual(start(seed,(person,m)=>person==='diego'?{kind:'work'}:schedule(person,m)).libraryDepositStatus(id,at),{state:'waiting',minute:null});
 const controller=start(JSON.parse(JSON.stringify(original.snapshot()))),locate=n=>({venueId:n.where});
 artist.where='bibliotheque';remy.where='cafe';
 artist.plan=controller.plan(artist,{kind:'leisure'},available);
 controller.advance({minute:available,locate,active:true});
 controller.advance({minute:available+1,locate,active:true});
 assert.equal(controller.publicIllustrations().length,0);
 remy.where='bibliotheque';remy.plan=schedule('remy',available+2);
 controller.advance({minute:available+2,locate,active:true});
 assert.deepEqual(controller.libraryDepositStatus(id,available+2),{state:'published',minute:available+2});
 assert.equal(controller.publicIllustrations()[0].id,id);
});

test('a named planche reply cannot route the player to an unrelated older drawing',async()=>{
 const {publicLibraryProjectReply}=await import('../public/city-player-requests.js');
 const ordinary={id:'ordinary',npc:'diego',format:'image',style:'doux',status:'ready',library:{published:140},title:'Autre illustration'};
 const specific={...ordinary,id:'specific',style:'rythme',status:'ready',library:{published:null},title:'Membranes'};
 const response=publicLibraryProjectReply([ordinary,specific],{resident:'remy',question:'Est-ce que la planche du Jardin des résonances a été déposée ?'});
 assert.equal(response?.published,false);assert.equal(response.id,'specific');
});

test('a published illustration downloads only its actual attached PNG, never an unapproved or stale canvas',async()=>{
 const {exportPublicIllustration}=await import('../public/city-media-player.js');
 const work={id:'media:diego:image:rythme:public',title:'Les membranes du Jardin des résonances',format:'image',library:{published:870}};
 let encode,approved=true;const downloads=[],errors=[];
 const canvas={isConnected:true,toBlob(fn,type){assert.equal(type,'image/png');encode=fn;}};
 const opt={isCurrent:()=>approved,save:(b,name)=>downloads.push([b,name]),onError:()=>errors.push(true)};
 assert.equal(exportPublicIllustration(canvas,{...work,library:{published:null}},opt),false);
 assert.equal(encode,undefined);
 assert.equal(exportPublicIllustration(canvas,work,opt),true);
 const old=encode;approved=false;old(new Blob(['old'],{type:'image/png'}));assert.equal(downloads.length,0);
 approved=true;assert.equal(exportPublicIllustration(canvas,work,opt),true);
 const png=new Blob([Uint8Array.from([137,80,78,71])],{type:'image/png'});
 encode(png);assert.deepEqual(downloads,[[png,'les-membranes-du-jardin-des-resonances-aurora.png']]);
 assert.equal(exportPublicIllustration(canvas,work,opt),true);encode(null);assert.equal(errors.length,1);
 assert.equal(exportPublicIllustration(canvas,work,opt),true);canvas.isConnected=false;encode(png);assert.equal(downloads.length,1);
});

test('a nine-minute off-grid deposit window is discoverable without asserting the specialist is present',()=>{
 const remy=person('remy'),artist=person('diego'),minute=800;
 const short=m=>m>=801&&m<=808,valid=m=>m>=812&&m<=820,later=m=>m>=825&&m<=840;
 const open=(_,m)=>short(m)||valid(m)||later(m);
 const shift=(id,m)=>id==='remy'&&(short(m)||valid(m)||later(m))?{kind:'work',place:'bibliotheque'}:{kind:'leisure',place:'galerie'};
 const saved={version:1,meetings:[],media:[{npc:'diego',format:'image',style:'rythme',custom:true,created:720,status:'ready',worked:30,library:{published:null}}]};
 const events=[],make=save=>createCityPlayerRequests({residents:[artist,remy],saved:save,isOpen:open,planAt:shift,onEvent:e=>events.push(e)});
 const wait=make(saved),id=wait.media()[0].id;
 assert.deepEqual(wait.libraryDepositStatus(id,minute),{state:'waiting',minute:812});
 assert.deepEqual(wait.snapshot().media,saved.media);
 const state=make(JSON.parse(JSON.stringify(wait.snapshot()))),locate=n=>({venueId:n.where});
 const advance=(...minutes)=>minutes.forEach(minute=>state.advance({minute,active:true,locate}));
 artist.where='bibliotheque';remy.where='cafe';remy.plan=shift('remy',812);
 artist.plan=state.plan(artist,{kind:'leisure'},812);
 advance(812,813,814);assert.deepEqual(state.publicIllustrations(),[]);
 assert.deepEqual(state.libraryDepositStatus(id,813),{state:'waiting',minute:825});
 artist.plan=state.plan(artist,{kind:'leisure'},825);remy.plan=shift('remy',825);remy.where='bibliotheque';
 advance(825,826,827);
 assert.deepEqual(state.libraryDepositStatus(id,827),{state:'published',minute:826});
 assert.deepEqual(state.publicIllustrations().map(x=>x.id),[id]);
 assert.deepEqual(events.map(x=>[x.actor,x.minute]),[['diego',826]]);
});

test('two published illustrations cannot claim the same frame, and a repeated request reports the actual stage',()=>{
 const noor=person('noor'),diego=person('diego'),sol=person('sol'),remy=person('remy');
 noor.where='bar';remy.where='bibliotheque';diego.where=sol.where='bibliotheque';
 noor.plan={kind:'work',place:'bar'};remy.plan={kind:'work',place:'bibliotheque'};
 let active=false,state,id,other,race;
 const conditions={keeper:'noor',present:true},free={kind:'leisure'},events=[];
 const saved={version:1,meetings:[],media:[noor,sol].map(n=>({npc:n.id,format:'image',style:'lumineux',custom:true,created:700,status:'ready',worked:30,library:{published:780}}))};
 const make=save=>createCityPlayerRequests({residents:[noor,diego,sol,remy],saved:save,
  planAt:id=>id==='noor'||id==='remy'?({noor,remy})[id].plan:free,canReserveExhibit:()=>active,
  onEvent:e=>{events.push(e);if(events.length===1)race=state.proposeExhibit(other,800,conditions);}});
 state=make(saved);[id,other]=state.publicIllustrations().map(r=>r.id);
 assert.equal(state.proposeExhibit(id,800,conditions).ok,false);
 assert.equal(state.revision,0);
 active=true;
 const reserve=state.proposeExhibit(id,800,conditions);assert.equal(reserve.stage,'reserved');
 assert.equal(reserve.courier,'diego');assert.equal(race.ok,false);
 assert.match(exhibitReservationLine(reserve,'Diego'),/pourra.*quand son horaire/);
 assert.equal(state.plan(diego,{kind:'work'},801),null);
 assert.equal(state.plan(sol,free,801),null);
 state=make(JSON.parse(JSON.stringify(state.snapshot())));
 assert.equal(state.proposeExhibit(other,801,conditions).ok,false);
 assert.equal(state.proposeExhibit(id,801,conditions).existing,true);
 const advance=(...minutes)=>minutes.forEach(minute=>state.advance({minute,active:true,locate:n=>({venueId:n.where})}));
 diego.plan=state.plan(diego,free,801);advance(801,802);
 assert.match(exhibitReservationLine(state.proposeExhibit(id,802,conditions),'Diego'),/déjà récupéré/);
 diego.where='bar';diego.plan=state.plan(diego,free,803);advance(803);
 assert.match(exhibitReservationLine(state.proposeExhibit(id,803,conditions),'Diego'),/pas encore accrochée/);
 advance(804,805);
 const same=state.proposeExhibit(id,805,conditions);
 assert.equal(same.stage,'mounted');assert.match(exhibitReservationLine(same,'Diego'),/déjà accrochée/);
 assert.equal(state.barExhibit().id,id);
 assert.equal(state.publicIllustrations().find(r=>r.id===other).library.exhibit,undefined);
 assert.deepEqual(events.map(e=>e.actor),['noor','diego','diego','noor']);
});

test('a creative spoken offer matches verified resident skills but only an explicit order creates media',async()=>{
 const {creativePortfolio,creativeBrief,creativeQuestion,creativeSpokenOffer,unverifiedCreativeCompletion}=await import('../public/city-player-requests.js');
 const {state}=fixture();
 assert.deepEqual(creativeQuestion('Est-ce que tu peux me faire une image ?'),{format:'image'});
 assert.deepEqual(creativeQuestion('C’est quoi ton portfolio ?'),{format:null});
 assert.equal(creativeQuestion('Tu peux me montrer ton croquis ?'),null);
 assert.equal(creativeQuestion('Je ne veux pas commander une image.'),null);
 assert.deepEqual(creativeSpokenOffer('zara','Si tu veux, je peux te préparer une illustration.'),{format:'image',allowed:true});
 assert.deepEqual(creativeSpokenOffer('hugo','Je pourrais te dessiner une image.'),{format:'image',allowed:false});
 assert.equal(creativeSpokenOffer('zara','Je ne peux pas te dessiner une image.'),null);
 assert.match(creativeBrief('zara'),/Image/);assert.equal(creativePortfolio('mira').length,0);
 assert.equal(unverifiedCreativeCompletion('Je t’ai envoyé une image.'),true);
 assert.equal(unverifiedCreativeCompletion('Je peux te dessiner une image.'),false);
 assert.equal(state.media().length,0);
 const r=state.mediaRequest('zara','image','doux',true,780);assert.equal(r.ok,true);
 assert.equal(r.row.status,'pending');assert.equal(r.row.worked,0);
 assert.equal(state.mediaRequest('zara','image','doux',true,781).existing,true);
 assert.equal(state.media().length,1);
});

test('the dialogue button opens the real order form only for the current artist, at no cost',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const {creativePortfolio,creativeQuestion,genresFor}=await import('../public/city-player-requests.js');
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const block=source.slice(source.indexOf('function appendCreativeOffer('),source.indexOf('function phoneIntent('));
 const artist={id:'zara',name:'Zara'},buttons=[],opened=[],lines=[],worldSession={owned:true};
 runInNewContext(block+";localCreativeOffer(chatNpc,'Tu peux me faire une image ?');",{
  creativePortfolio,creativeQuestion,genresFor,chatNpc:artist,npcs:[artist],worldSession,life:{paused:false},residentWithinReach:()=>true,
  requestPrompt:null,recordResidentLine:(_a,_b,t)=>lines.push(t),$ :()=>({append:b=>buttons.push(b)}),
  actionButton:(label,click)=>({label,click}),openCityPhone:(...a)=>opened.push(a),toast:()=>{}
 });
 assert.equal(lines.length,1);assert.match(lines[0],/Je peux préparer une illustration/);
 assert.equal(buttons.length,1);assert.equal(opened.length,0);
 worldSession.owned=false;buttons[0].click();assert.equal(opened.length,0);
 worldSession.owned=true;buttons[0].click();assert.deepEqual(opened,[['media-request','zara','image']]);
});

test('GOD-T04: a shared frame is not reserved for the wrong or an unspecified illustration',async()=>{
 const {selectPublicExhibition}=await import('../public/city-player-requests.js');
 const make=(npc,title,published=700)=>({npc,title,id:npc,format:'image',library:{published}});
 const one=make('sol','Nuancier des saisons · lumineux'),two=make('noor','Ombres et seuils · lumineux');
 const works=[one,two];
 assert.equal(selectPublicExhibition(works,'Peux-tu exposer une illustration ?').work,null);
 assert.equal(selectPublicExhibition(works,'Accroche l’illustration « Ombres et seuils ».').work,two);
 assert.equal(selectPublicExhibition(works,'Expose l’illustration « Une autre ville ».').work,null);
 assert.equal(selectPublicExhibition(works,'N’expose pas l’illustration « Ombres et seuils ».').work,null);
 assert.equal(selectPublicExhibition(works,'Peux-tu exposer les illustrations Nuancier des saisons et Ombres et seuils ?').work,null);
 assert.equal(selectPublicExhibition([one,make('noor','Ombres et seuils',null)],'Expose l’illustration « Ombres et seuils ».').work,null);
 assert.equal(selectPublicExhibition([one],'Peux-tu exposer cette illustration ?').work,one);
});

test('GOD-T04: the real schedules allow one designated alternate without changing authorship',async()=>{
 const {lifePlan,supperPlan,LIFE_PROFILES,PLACES}=await import('../simulation.mjs');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const [noor,diego,cora,remy]=['noor','diego','cora','remy'].map((id,i)=>person(id,i));
 noor.plan={kind:'work',place:'bar'};remy.plan={kind:'work',place:'bibliotheque'};
 noor.where='bar';remy.where='bibliotheque';cora.where=diego.where='bibliotheque';
 const source={version:1,meetings:[],media:[{npc:'noor',format:'image',style:'lumineux',custom:true,created:710,status:'ready',worked:30,library:{published:790}}]};
 const planAt=(id,minute)=>{const base=lifePlan(id,minute,{pocketVisits:true,foundPropertyRound:true});return supperPlan(id,base,minute)||base;};
 const events=[],options={planAt,isOpen:(id,m)=>cityVenueOpenAt(catalog,id,m),forecastExhibit:true,onEvent:e=>events.push(e)};
 const make=(saved,residents=[noor,diego,cora,remy])=>createCityPlayerRequests({...options,saved,residents});
 const conditions={keeper:'noor',present:true};
 const absent=make(source,[noor,diego,remy]),id=absent.publicIllustrations()[0].id;
 assert.equal(absent.proposeExhibit(id,1235,conditions).ok,false,'Diego has no compatible pickup window');
 assert.equal(absent.revision,0);
 const state=make(source);
 const reserve=state.proposeExhibit(id,1235,conditions);
 assert.equal(reserve.courier,'cora');
 assert.match(exhibitReservationLine(reserve,'Cora'),/pourra/);
 const packed=JSON.parse(JSON.stringify(state.snapshot()));
 assert.ok(validateCityPlayerRequests(packed));
 const restored=make(packed);
 assert.equal(restored.proposeExhibit(id,1236,conditions).courier,'cora');
 assert.equal(restored.proposeExhibit(id,1236,conditions).existing,true);
 assert.equal(restored.exhibitCarrier(),null);
 const read=n=>({venueId:n.where}), step=m=>restored.advance({minute:m,active:true,locate:read});
 assert.equal(restored.plan(diego,{kind:'leisure'},2484),null);
 const route=restored.plan(cora,planAt('cora',2484),2484);
 assert.equal(route.place,'bibliotheque');
 diego.plan=route;
 step(2483);step(2484);assert.equal(restored.exhibitCarrier(),null);
 cora.plan=route;step(2485);step(2486);assert.equal(restored.exhibitCarrier(),'cora');
 cora.where='bar';
 assert.equal(planAt('cora',2701).kind,'meal');
 assert.equal(restored.plan(cora,planAt('cora',2701),2701),null,'a supper break remains authoritative');
 cora.plan=planAt('cora',2701);
 step(2700);step(2701);
 assert.equal(restored.exhibitCarrier(),'cora');assert.equal(restored.barExhibit(),null);
 cora.plan=restored.plan(cora,planAt('cora',2730),2730);
 assert.equal(cora.plan.place,'bar');
 step(2729);step(2730);assert.equal(restored.barExhibit(),null);
 step(2731);step(2732);
 assert.equal(restored.barExhibit().id,id);assert.equal(restored.barExhibit().npc,'noor');
 assert.equal(restored.publicIllustrations().length,1);
 assert.deepEqual(events.map(e=>e.actor),['noor','cora','cora','noor']);
 assert.deepEqual(noor.plan,{kind:'work',place:'bar'});
});

test('GOD-T04: the Virage counter validates actual presence and reserves only the chosen title',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const match=source.match(/function appendExhibitionCounter\(holder,atCounter\)\{[\s\S]*?\n\}/);
 assert.ok(match,'a working exhibition control must be registered on the actual counter');
 const point={venue:'bar',noor:true,atCounter:true},calls=[],output=[];
 const candidate={id:'sol',npc:'sol',title:'Title'};
 const textEl=(tag,text)=>({tag,text,setAttribute(){}});
 const section=()=>({append(...els){output.push(...els);}}),btn=(title,click)=>({title,click});
 const env={explore:{get current(){return {venueId:point.venue};},confirmedWorkPresence:()=>point.noor},
  life:{minute:1235},cityRequests:{publicIllustrations:()=>[candidate],proposeExhibit:(...a)=>{calls.push(a);return {ok:true,courier:'cora'};}},
  textEl:(tag,txt)=>tag==='section'?section():textEl(tag,txt),actionButton:btn,npcName:id=>id,exhibitReservationLine:()=> 'reserved'};
 const add=runInNewContext(match[0]+'\nappendExhibitionCounter',env);add({append(){}},()=>point.atCounter);
 assert.equal(calls.length,0);
 const action=output.find(x=>x.click);
 point.atCounter=false;action.click();assert.equal(calls.length,0);
 point.atCounter=true;point.noor=false;action.click();assert.equal(calls.length,0);
 point.noor=true;point.venue='cafe';action.click();assert.equal(calls.length,0);
 point.venue='bar';action.click();assert.equal(calls.length,1);
 assert.equal(calls[0][0],candidate.id);assert.equal(calls[0][2].keeper,'noor');
});

test('GOD-T05: a real deposit refreshes the open catalogue and clears the pending note',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const {publicLibraryCatalogue}=await import('../public/city-player-requests.js');
 const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const at=src.indexOf(' renderLibraryIllustrations:host=>');
 const end=src.indexOf(' },getCityWindow:',at)+2;
 const body=src.slice(at,end);
 assert.match(src,/if\(type==='published'\)\{[^}]*libraryCatalogueRefresh/s);
 const nodes=[];let open=true,minute=800,published=null,focus='bibliotheque';
 function element(tag,text=''){const n={tag,textContent:text,value:'',children:[],open:false,isConnected:true,
  append(...args){this.children.push(...args);},replaceChildren(...args){this.children=args;},
  setAttribute(){},closest(){return {open};}};nodes.push(n);return n;}
 const work=()=>({id:'x',title:'Essai',npc:'cora',format:'image',status:'ready',library:{published}});
 const env={document:{createElement:element},explore:{get current(){return {venueId:focus};}},libraryCatalogueRefresh:null,
  textEl:element,requestInput:(label,input)=>input,cityRequests:{media:()=>[work()],publicIllustrations:()=>published===null?[]:[work()],libraryDepositStatus:()=>({state:'waiting'})},
  life:{get minute(){return minute;}},libraryDepositLine:()=> 'Dépôt en attente.',publicLibraryCatalogue,npcName:id=>id,actionButton:(text,click)=>({text,click})};
 runInNewContext('({'+body+'}).renderLibraryIllustrations(host)',{...env,get libraryCatalogueRefresh(){return env.libraryCatalogueRefresh;},set libraryCatalogueRefresh(cb){env.libraryCatalogueRefresh=cb;},host:element('section')});
 const search=nodes.find(n=>n.tag==='input'),details=nodes.find(n=>n.tag==='details'),status=nodes.find(n=>n.textContent.includes('Aucune illustration'));
 assert.ok(status);assert.equal(details.hidden,false);search.value='essai';
 published=801;minute=801;
 assert.equal(typeof env.libraryCatalogueRefresh,'function');
 assert.equal(env.libraryCatalogueRefresh(),true);
 assert.equal(details.hidden,true);assert.equal(search.value,'essai');
 assert.match(status.textContent,/Choisis une illustration/);
 open=false;assert.equal(env.libraryCatalogueRefresh(),false);
 open=true;focus='bar';assert.equal(env.libraryCatalogueRefresh(),false);
});

test('an appointment stops claiming the resident is on site after departure, even within the same minute',()=>{
 const {a,state,notices}=fixture(),locate=n=>({venueId:n.where}),base={kind:'leisure',place:'place'};
 const r=state.appointment('elio','cafe',600,550);
 assert.ok(r.ok);
 a.plan=state.plan(a,base,600);a.where='cafe';
 let cindy=false;
 const observe=minute=>state.advance({minute,locate,active:true,withPlayer:()=>cindy});
 observe(600.02);
 assert.equal(state.meetings()[0].status,'waiting');
 assert.deepEqual(notices.map(n=>n.type),['waiting']);
 a.busy=true;cindy=true;observe(600.05);
 assert.equal(state.meetings()[0].status,'planned','being there but busy is not waiting or meeting Cindy');
 a.busy=false;
 a.where='street';cindy=true;observe(600.1);
 assert.equal(state.meetings()[0].status,'planned','Cindy being nearby is not a meeting if the resident is gone');
 assert.equal(state.bookedSlot('elio',600)?.meetingId,r.row.id,'the actual appointment remains reserved');
 assert.equal(validateCityPlayerRequests(state.snapshot()),true);
 cindy=false;a.where='cafe';observe(600.3);
 assert.equal(state.meetings()[0].status,'waiting');
 assert.deepEqual(notices.map(n=>n.type),['waiting'],'returning does not repeat the arrival alert');
 cindy=true;observe(600.5);
 assert.equal(state.meetings()[0].status,'met');
 a.where='street';observe(600.9);
 assert.equal(state.meetings()[0].status,'met','a verified meeting remains in history');
});

test('a venue confirmed closed during an appointment gives a truthful notice, not a no-show',async()=>{
 const {readFile}=await import('node:fs/promises');
 const a=person('elio'),notices=[],memos=[];
 let barOpen=true;
 const state=createCityPlayerRequests({residents:[a],relation:()=>5,planAt:()=>({kind:'leisure'}),
  isOpen:()=>barOpen,onNotice:e=>notices.push(e),onEvent:e=>memos.push(e.memo)});
 const booking=state.appointment('elio','bar',990,965);
 assert.ok(booking.ok);
 a.plan=state.plan(a,{kind:'leisure'},980);
 barOpen=false;
 state.advance({minute:990,active:true,locate:()=>({venueId:'bar'}),withPlayer:()=>true});
 assert.equal(state.meetings()[0].status,'missed');
 assert.equal(notices[0].reason,'venue-closed');
 assert.match(memos.at(-1),/lieu est fermé/);
 state.advance({minute:991,active:true,locate:()=>null});
 assert.equal(notices.length,1);
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const start=source.indexOf(" onNotice:({type,row",source.indexOf("cityRequests=createCityPlayerRequests("));
 const handler='({'+source.slice(start,source.indexOf("\n }});",start))+'\n }}).onNotice';
 const texts=[],toasts=[],saves=[];
 const deliver=new Function('toast','cityTexts','life','wardrobeClock','placeNameLife','saveLife','return '+handler)(
  t=>toasts.push(t),{notify:t=>texts.push(t)},{get:()=>({name:'Élio'})},()=>990,()=> 'Bar du Virage',()=>saves.push(texts.length));
 deliver(notices[0]);
 assert.deepEqual(saves,[1],'persist the missed notice after it is queued');
 assert.match(texts[0].text,/Bar du Virage.*fermé/);
 assert.doesNotMatch(texts[0].text,/s’est manqués/);
 assert.match(toasts[0],/lieu est fermé/);
});
