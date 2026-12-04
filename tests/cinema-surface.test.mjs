import test from 'node:test';
import assert from 'node:assert/strict';
import {createCinemaSurfaceCases,validateCinemaSurfaceSave,cinemaQuadVisible,cinemaSightClear,cinemaComplaint,CINEMA_SURFACE} from '../public/cinema-surface.js';
const roomId='building-18:venue:cinema',film='last-tram',input={roomId,film,requester:'diego',at:100};
const witness=(r,overrides={})=>({roomId,screenId:CINEMA_SURFACE.id,sequence:r.sequence,attempt:r.attempts,mediaTime:.1,sample:42,sampleMask:31,visible:true,at:101,...overrides});
test('a selection and ready menu cannot claim a projection; visible changing pixels on the same screen are required',()=> {
 const c=createCinemaSurfaceCases();c.prepare(input,false);assert.equal(c.latest(roomId).stage,'selection');
 const r=c.start(input);assert.equal(r.stage,'playing');
 for(const pt of [witness(r,{visible:false}),witness(r,{roomId:'building-19:venue:cinema'}),witness(r,{screenId:'wrong'}),witness(r),witness(r,{mediaTime:.2})])assert.equal(c.observe(pt),false);
 assert.equal(c.observe(witness(r,{mediaTime:.34,sample:43})),true);
 assert.equal(c.live().stage,'verified');assert.equal(c.stop(102,'done').stage,'ended');
 assert.equal(validateCinemaSurfaceSave(c.snapshot()),true);
});
test('black-screen report reopens the same dossier without duplicating requests or inventing a fix',()=>{
 const c=createCinemaSurfaceCases();const a=c.start(input);c.stop(110,'done');
 assert.equal(c.latest(roomId).stage,'diagnostic');
 const b=c.report(roomId,110);
 assert.equal(c.report(roomId,112).sequence,a.sequence);assert.equal(c.list().length,1);
 assert.equal(c.prepare({...input,at:113},false).stage,'diagnostic');
 assert.equal(b.reason,'reported');assert.equal(c.start({...input,at:115}).attempts,2);
 const restored=createCinemaSurfaceCases(c.snapshot());
 assert.equal(restored.latest(roomId).stage,'interrupted');assert.equal(restored.live(),null);
});
test('invalid objects, future asset IDs and unsafe unsaved identifiers cannot add a dossier',()=>{
 const c=createCinemaSurfaceCases();assert.equal(c.select({...input,film:'unknown'}),null);
 assert.equal(c.select({...input,roomId:'building-1:venue:bar'}),null);
 assert.equal(c.select({...input,requester:undefined}).requester,'hugo');
 const s=c.snapshot();s.cases[0].ref='anything';assert.equal(validateCinemaSurfaceSave(s),false);
});
test('screen must appear on camera; tall foreground furniture can occlude it',()=>{
 const q=[{x:-.4,y:.2,w:9},{x:.4,y:.2,w:9},{x:.4,y:-.1,w:9},{x:-.4,y:-.1,w:9}];
 assert.ok(cinemaQuadVisible(q,[0,1.68,4]));
 assert.ok(!cinemaQuadVisible(q,[0,1.68,-10]));
 assert.ok(!cinemaQuadVisible(q.map(p=>({...p,x:p.x+2})),[0,1.68,4]));
 assert.ok(cinemaSightClear([0,1.68,4],CINEMA_SURFACE,[{x:0,z:0,w:1,d:1,height:1.3}]));
 assert.ok(!cinemaSightClear([0,1.68,4],CINEMA_SURFACE,[{x:0,z:0,w:1,d:1,height:3.1}]));
});
test('ordinary Quebec French failures refer back to a known request',()=>{
 for(const x of ['Non, ça ne marche pas','je vois rien','L’écran reste noir','sa marche pas','je vois pas le film','Je vois un écran noir, la projection ne marche pas.','L’écran est noir','La projection marche pas'])assert.equal(cinemaComplaint(x),true,x);
 for(const x of ['J’aimerais voir un film','On est déjà au cinéma','L’écran fonctionne','Le film commence sur un écran noir','La projection ne marche pas mal du tout'])assert.equal(cinemaComplaint(x),false,x);
});

test('external video rectangle follows all four screen corners, including perspective',async()=>{
 const {cinemaScreenTransform}=await import('../public/cinema-surface.js');
 const quad=[{x:110,y:96},{x:541,y:142},{x:506,y:392},{x:143,y:371}],w=480,h=270;
 const m=cinemaScreenTransform(quad,w,h);assert.equal(m.length,16);
 for(const [i,[x,y]] of [[0,0],[w,0],[w,h],[0,h]].entries()){
  const k=m[3]*x+m[7]*y+m[15];
  assert.ok(Math.abs((m[0]*x+m[4]*y+m[12])/k-quad[i].x)<.001);
  assert.ok(Math.abs((m[1]*x+m[5]*y+m[13])/k-quad[i].y)<.001);
 }
 assert.equal(cinemaScreenTransform(Array(4).fill(quad[0]),w,h),null);
});

test('a failed projection cannot be verified by old attempt frames, changed sample positions or an invalid timestamp',()=>{
 const c=createCinemaSurfaceCases(), first=c.start(input);
 c.report(roomId,105,film);
 const next=c.start({...input,at:106});
 assert.equal(next.sequence,first.sequence);
 assert.equal(next.attempts,first.attempts+1);
 assert.equal(c.observe(witness(first,{at:107})),false);
 assert.equal(c.observe(witness(first,{at:107,mediaTime:.25,sample:43})),false);
 assert.equal(c.observe(witness(next,{at:107})),false);
 assert.equal(c.observe(witness(next,{at:107,mediaTime:.25,sample:86,sampleMask:15})),false);
 assert.equal(c.observe(witness(next,{at:105,mediaTime:.33,sample:27,sampleMask:15})),false);
 assert.equal(c.live().stage,'playing');
 assert.equal(c.observe(witness(next,{at:107,mediaTime:.4,sample:19,sampleMask:15})),false);
 assert.equal(c.observe(witness(next,{at:107,mediaTime:.52,sample:35,sampleMask:15})),true);
 assert.equal(c.live().verifiedAt,107);
});

test('GOD-T02 cinema: a repeated complaint follows the active film, and a different film cannot close it',async()=>{
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const {createGodTeam}=await import('../public/god-team.js');
 const {cinemaDossierTarget}=await import('../public/cinema-surface.js');
 assert.ok(cinemaComplaint('Non, ça fait toujours rien.'));
 const g=createGodWorkshop(),c=createCinemaSurfaceCases();
 const team=createGodTeam(undefined,{release:'test',active:()=>true,reads:g.list});
 const target=cinemaDossierTarget(roomId,film),other='avenue-light';
 const record=(r,minute)=>g.record({kind:'cinema',target:cinemaDossierTarget(r.roomId,r.film),venue:'cinema',reason:'black',minute});
 const proof=r=>g.verify({kind:'cinema',target:cinemaDossierTarget(r.roomId,r.film),proof:'screen_frames',minute:r.verifiedAt});
 const first=c.start(input);
 c.prepare({...input,film:other},false);
 const reported=c.report(roomId,101);
 assert.equal(reported.sequence,first.sequence);
 assert.equal(reported.film,film);
 assert.equal(record(reported,101).state,'diagnostic');
 assert.equal(record(c.report(roomId,101,film),101),null);
 team.observe(101);team.observe(101);
 assert.equal(team.view().missions.length,1);
 assert.equal(team.view().missions[0].target,target);
 const different=c.start({...input,film:other,at:102});
 c.observe(witness(different,{at:102}));
 assert.equal(c.observe(witness(different,{at:102,mediaTime:.25,sample:43})),true);
 assert.equal(proof(c.live()),null);
 assert.equal(g.list()[0].state,'diagnostic');
 c.stop(103,'done');
 const retry=c.start({...input,at:104});
 assert.equal(retry.sequence,first.sequence);
 assert.equal(retry.attempts,first.attempts+1);
 assert.equal(c.observe(witness(first,{at:104})),false);
 c.observe(witness(retry,{at:104}));
 assert.equal(c.observe(witness(retry,{at:104,mediaTime:.25,sample:44})),true);
 assert.equal(proof(c.live()).state,'verified');
 team.observe(104);
 assert.equal(team.view().missions[0].state,'verified');
 const again=c.report(roomId,105,film);
 assert.equal(again.sequence,first.sequence);
 assert.equal(again.verifiedAt,104); // Previous result remains history, not current proof.
 assert.equal(record(again,105).state,'diagnostic');
 assert.equal(proof(again),null);
 assert.equal(createGodWorkshop(g.snapshot()).list()[0].target,target);
});

test('external-player placement distinguishes off-screen, loading and an obstructed input surface without proving pixels',async()=>{
 const {externalCinemaPlacement,cinemaScreenTransform}=await import('../public/cinema-surface.js');
 const frame={},blockingPanel={};
 const matrix=cinemaScreenTransform([{x:210,y:150},{x:668,y:125},{x:590,y:394},{x:226,y:360}],640,360);
 const base={sameRoom:true,loaded:true,frame,matrix,viewport:{width:800,height:600},atPoint:()=>frame};
 assert.equal(externalCinemaPlacement({...base,sameRoom:false}),'inactive');
 assert.equal(externalCinemaPlacement({...base,matrix:null}),'out-of-view');
 assert.equal(externalCinemaPlacement({...base,loaded:false}),'loading');
 assert.equal(externalCinemaPlacement({...base,atPoint:undefined}),'unmeasured');
 assert.equal(externalCinemaPlacement({...base,atPoint:()=>blockingPanel}),'occluded');
 assert.equal(externalCinemaPlacement({...base,viewport:{width:50,height:50}}),'out-of-view');
 assert.equal(externalCinemaPlacement(base),'accessible-unverified');
});

test('God verifies a two-colour test pattern only where the same screen points show both colours',async()=>{
 const {createCinemaPatternCheck,CINEMA_CHECK_PALETTES}=await import('../public/cinema-surface.js');
 const check=createCinemaPatternCheck('building-9:venue:cinema');
 const A=[...CINEMA_CHECK_PALETTES[0],255],B=[...CINEMA_CHECK_PALETTES[1],255];
 assert.equal(createCinemaPatternCheck('building-9:venue:bar'),null);
 assert.equal(check.observe(1,[B,B]),false);
 assert.equal(check.observe(0,[A,A]),false);
 assert.equal(check.observe(1,[A,A]),false);
 assert.equal(check.observe(1,[null,B,B]),false);
 assert.equal(check.result(),null);
 assert.equal(check.observe(1,[B,B]),true);
 assert.deepEqual(check.result(),{roomId:'building-9:venue:cinema',screenId:'ecran-lucarnes',sampleMask:3});
 assert.equal(check.observe(1,[B,B]),false);
});

test('the cinema test button renders to the real screen compositor, never confirms a film, and stops when leaving',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const {createCinemaPatternCheck,CINEMA_CHECK_PALETTES,CINEMA_SURFACE}=await import('../public/cinema-surface.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const code=game.slice(game.indexOf('function startNativeScreenCheck('),game.indexOf('function stopExternalCinema()'));
 let color=null,composited=null,passes=0;const notes=[],explore={room:{id:'building-9:venue:cinema',colliders:[]}};
 const result=runInNewContext('let nativeScreenCheck=null,lastNativeScreenCheck=null;'+code+
  '({start:startNativeScreenCheck,draw:drawNativeScreenCheck,receipt:()=>lastNativeScreenCheck,pending:()=>!!nativeScreenCheck})',{
  explore,atCinema:()=>true,worldSession:{owned:true},life:{minute:800,paused:false},activeCinemaFilm:null,externalCinema:null,cinemaHasStaff:()=>true,cityVenueOpenAt:()=>true,
  serviceCatalog:{},createCinemaPatternCheck,CINEMA_CHECK_PALETTES,CINEMA_SURFACE,
  document:{createElement:()=>({getContext:()=>({set fillStyle(s){if(s.startsWith('rgb'))color=s.slice(4,-1).split(',').map(Number);},fillRect(){}})})},
  cinemaDialog:{close(){}},keys:{},joy:{},canvas:{focus(){}},toast:t=>notes.push(t),atmosphere:{width:480,height:270},
  fx:{getImageData:()=>({data:composited?[...composited,255]:[0,0,0,0]})},project:()=>({x:0,y:0,w:1}),cinemaQuadVisible:()=>true,cinemaSightClear:()=>true,
  projectedFacadeStrips:()=>[[{}, {}, {}]],drawFacadeTriangle:()=>{passes++;composited=color;}
 });
 assert.equal(result.start(),true);assert.equal(result.start(),false);
 result.draw(null,null,0,true);assert.equal(passes,0);
 result.draw(null,null,180,false);assert.equal(result.receipt(),null);
 result.draw(null,null,1000,false);assert.equal(result.receipt().verified,true);
 assert.match(notes.at(-1),/lecture d’une vidéo reste à vérifier/);
 assert.equal(result.start(),true);explore.room.id='building-1:venue:bar';
 result.draw(null,null,1500,false);assert.equal(result.pending(),false);
});

test('a black-screen complaint accepts a mire only for the same film, show attempt and latest complaint',async()=>{
 const {createCinemaComplaintChecks}=await import('../public/cinema-surface.js');
 const checks=createCinemaComplaintChecks(),d=createCinemaSurfaceCases();
 const roomId='building-9:venue:cinema',film='last-tram',at=800;
 d.start({roomId,film,at});
 const a=d.report(roomId,at,film),first=checks.mark(a),result={verified:true,minute:800};
 assert.ok(first);
 assert.equal(checks.finish(first,{...a,film:'avenue-light'},result),false);
 assert.equal(checks.finish(first,{...a,attempts:a.attempts+1},result),false);
 assert.equal(checks.finish(first,a,result),true);
 assert.deepEqual(checks.read(a),{...result,film});
 assert.equal(d.latest(roomId,film).verifiedAt,null);
 const second=checks.mark(d.report(roomId,at,film));
 assert.notEqual(first,second);
 assert.equal(checks.read(a),null);
 assert.equal(checks.finish(first,a,result),false);
 assert.equal(checks.finish(second,a,result),true);
 const resumed=d.start({roomId,film,at:801});
 assert.equal(checks.read(resumed),null);
 assert.equal(checks.finish(second,resumed,result),false);
 assert.equal(d.latest(roomId,film).stage,'playing');
 assert.equal(d.latest(roomId,film).verifiedAt,null);
});

test('a stored cinema thumbnail belongs to a single verified showing, never another film, a replay, or the source canvas',async()=>{
 const {createCinemaCaptures,validateCinemaCaptures,captureCompositedCinemaScreen}=await import('../public/cinema-surface.js');
 const {createCinemaProgram}=await import('../public/cinema-program.js');
 const {parseSaveImport,prepareSaveExport}=await import('../public/save-transfer.js');
 const canvas={width:800,height:600},raster='data:image/jpeg;base64,/9j/'+('AbCd'.repeat(35)),ops=[];
 const make=()=>({getContext:()=>({fillRect:(...a)=>ops.push(a),drawImage:(...a)=>ops.push(a)}),
  toDataURL:(...a)=>{ops.push(a);return raster;}});
 const p=(x,y)=>({x,y,w:1});
 const photo=captureCompositedCinemaScreen(canvas,[p(-.5,.5),p(.5,.5),p(.5,-.5),p(-.5,-.5)],make);
 assert.equal(photo,raster);assert.equal(ops[1][0],canvas);
 assert.deepEqual(ops[1].slice(1,5),[200,150,400,300]);assert.deepEqual(ops[2],['image/jpeg',.68]);
 assert.equal(captureCompositedCinemaScreen(canvas,[p(1.1,.5),p(1.5,.5),p(1.5,-.5),p(1.1,-.5)],make),null);
 const c=createCinemaSurfaceCases(),captures=createCinemaCaptures();
 const program=createCinemaProgram({isOpen:()=>true,projectionist:()=> 'hugo'});
 program.request(film,100);program.request('avenue-light',100);
 const a=c.start(input),packet={witness:c.live(),roomId,film,sequence:a.sequence,at:101,image:photo,attempt:a.attempts};
 assert.equal(captures.remember({...packet,event:program.publicOccurrences(101).find(e=>e.film===film)}),null);
 c.observe(witness(a));assert.equal(c.observe(witness(a,{mediaTime:.34,sample:43})),true);
 program.show(film,101,true);
 const event=program.publicOccurrences(101).find(e=>e.film===film);
 assert.equal(captures.remember({...packet,event,witness:{...c.live(),film:'avenue-light'}}),null);
 assert.equal(captures.remember({...packet,event,witness:c.live(),attempt:a.attempts+1}),null);
 const row=captures.remember({...packet,event,witness:c.live()});
 assert.equal(row.eventId,event.id);
 assert.equal(captures.remember({...packet,event,witness:c.live()}),null);
 const save={version:1,minute:101,residents:[{id:'hugo'}],cinemaProgram:program.snapshot(),cinemaCaptures:captures.snapshot()};
 const restored=parseSaveImport(prepareSaveExport(save,{includeConversations:false,exportedAt:0}).text).save;
 assert.equal(validateCinemaCaptures(restored.cinemaCaptures),true);
 assert.deepEqual(createCinemaCaptures(restored.cinemaCaptures).read(row.eventId),row);
 assert.equal(createCinemaCaptures(restored.cinemaCaptures).read('cinema:avenue-light:100'),null);
 assert.equal(validateCinemaCaptures({version:1,rows:[{...row,image:'https://example.invalid/not-a-capture.jpg'}]}),false);
});

test('Rémy accepts only the exact capture on site; the library opens only that event after reload',async()=>{
 const {createCinemaArchive,validateCinemaArchive,createCinemaCaptures}=await import('../public/cinema-surface.js');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const {runInNewContext}=await import('node:vm');
 const {readFile}=await import('node:fs/promises');
 const make=(film,seq)=>({eventId:'cinema:'+film+':100',film,requested:100,roomId,sequence:seq,attempt:1,at:105,image:'data:image/jpeg;base64,/9j/'+('AbCd'.repeat(35-seq))});
 const left=make('last-tram',1),right=make('avenue-light',2);
 let captures=createCinemaCaptures({version:1,rows:[right]});
 let archive=createCinemaArchive(null,{capture:id=>captures.read(id)});
 const permit={curator:'remy',venue:'bibliotheque',permitted:true,minute:110};
 assert.equal(archive.deposit(left.eventId,permit),null,'a different image cannot fill the request');
 assert.equal(archive.deposit(right.eventId,{...permit,curator:'diego'}),null);
 assert.equal(archive.deposit(right.eventId,{...permit,permitted:false}),null);
 assert.equal(archive.deposit(right.eventId,{...permit,venue:'cinema'}),null);
 const workshop=createGodWorkshop();
 for(const target of [left.eventId,right.eventId,'bibliotheque-event-photos'])
  workshop.record({kind:'catalogue',target,venue:'bibliotheque',reason:'event_album_missing',minute:108});
 archive=createCinemaArchive(JSON.parse(JSON.stringify(archive.snapshot())),{capture:id=>captures.read(id)});
 assert.equal(archive.deposit(right.eventId,permit).image,right.image);
 assert.equal(archive.deposit(right.eventId,permit),null);
 assert.equal(validateCinemaArchive(archive.snapshot()),true);
 archive=createCinemaArchive(JSON.parse(JSON.stringify(archive.snapshot())),{capture:id=>captures.read(id)});
 assert.equal(archive.read(left.eventId),null);
 assert.equal(archive.read(right.eventId).deposited,110);
 const {projectCindyResetSave,parseSaveImport,prepareSaveExport}=await import('../public/save-transfer.js');
 let checkpoint={version:1,minute:116,residents:[{id:'hugo'}],godWorkshop:workshop.snapshot(),
  cinemaCaptures:captures.snapshot(),cinemaArchive:archive.snapshot()};
 for(const scope of ['cindy','residents']){
  checkpoint=parseSaveImport(prepareSaveExport(projectCindyResetSave(checkpoint,{scope}),{exportedAt:0}).text).save;
  const restoredCaptures=createCinemaCaptures(checkpoint.cinemaCaptures);
  const restoredArchive=createCinemaArchive(checkpoint.cinemaArchive,{capture:restoredCaptures.read});
  assert.equal(restoredArchive.read(right.eventId).image,right.image,'saved image matches exactly after '+scope+' reset');
  assert.equal(restoredArchive.read(left.eventId),null);
 }

 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const source=game.slice(game.indexOf('function renderLibraryScreenings('),game.indexOf('function renderChatLife('));
 const el=(tag,text)=>({tag,text,children:[],append(...v){this.children.push(...v);},replaceChildren(...v){this.children=v;}});
 const host=el('div'),screenings=[left,right].map(x=>({id:x.eventId,title:'Séance '+x.film}));
 const image={isConnected:true,closest:()=>({open:true}),naturalWidth:192,naturalHeight:108};
 const env={cinemaProgram:{publicOccurrences:()=>screenings},cinemaArchive:archive,cinemaCaptures:captures,life:{minute:116,paused:false},
  explore:{current:{venueId:'bibliotheque'}},textEl:el,actionButton:(text,run)=>({text,run}),civilGameDate:()=>({label:'1er janvier 2089'}),
  document:{createElement:()=>image,hidden:false},started:true,worldSession:{owned:true},host,godWorkshop:workshop,saveLife:()=>{}};
 runInNewContext(source+';renderLibraryScreenings(host);',env);
 const rightButton=host.children[0].children.find(x=>x.text==='Ouvrir · Séance avenue-light');
 assert.ok(rightButton);rightButton.run();
 assert.equal(workshop.list().filter(x=>x.proof).length,0,'receipt alone is not proof of opening');
 const section=host.children[0];
 image.onload();
 assert.equal(workshop.list().filter(x=>x.proof).length,0,'a collapsed preview is not confirmation');
 section.open=true;env.document.hidden=true;section.ontoggle();
 assert.equal(workshop.list().filter(x=>x.proof).length,0,'a hidden tab is not confirmation');
 env.document.hidden=false;
 const stale=image.onload,next={...image},result=section.children.at(-1);
 env.document.createElement=()=>next;rightButton.run();
 stale();image.onerror();
 assert.equal(result.children.length,3,'a stale error cannot append to the current preview');
 assert.equal(workshop.list().filter(x=>x.proof).length,0,'the replaced image cannot confirm a different preview');
 next.naturalHeight=1;next.onload();
 assert.equal(workshop.list().filter(x=>x.proof).length,0,'a broken strip is not a readable image');
 next.naturalHeight=108;section.ontoggle();
 assert.deepEqual(workshop.list().filter(x=>x.proof).map(x=>x.target),[right.eventId]);
 assert.equal(image.src,right.image);
});

test('GOD-T16: a separate recovery copy retains the post-update image when a prior client rewrites the rest',async()=>{
 const {createCinemaContinuity}=await import('../public/cinema-surface.js');
 const {createSurvival}=await import('../public/survival.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)};
 const continuity=createCinemaContinuity({storage,key:'test-save'});
 const bag=createSurvival({version:2,credits:20,inventory:{}});
 const shop=createPlayerShopOrders({isClerkAtCounter:()=>true,settlePurchase:bill=>bag.buyRetailItem(bill.item,bill.quantity,bill.total,()=>true)});
 const actor='zara',at=110;
 assert.ok(shop.buy({venue:'boulangerie',item:'pain',clerk:actor,quantity:2,minute:at}).ok);
 const eventId='cinema:last-tram:100',image='data:image/jpeg;base64,/9j/'+('AbCd'.repeat(35));
 const cap={eventId,image,film,requested:100,at:105,attempt:1,sequence:1,roomId};
 const live={version:1,minute:at,residents:[{id:actor}],playerShop:shop.snapshot(),exploration:{version:1,survival:bag.snapshot()},
  cinemaCaptures:{version:1,rows:[cap]},cinemaArchive:{version:1,rows:[{id:eventId,deposited:106}]}};
 const original=JSON.stringify(live);storage.setItem('test-save',original);
 assert.equal(continuity.protect(live),true);assert.equal(storage.getItem('test-save'),original);
 // Prior-client schema fixture, limited to the fields it saves.
 const {cinemaCaptures,cinemaArchive,...legacy}=JSON.parse(storage.getItem('test-save'));
 storage.setItem('test-save',JSON.stringify({...legacy,minute:112}));
 const restored=createCinemaContinuity({storage,key:'test-save'});
 assert.equal(restored.protect(legacy),true,'an older save without images cannot erase the backup');
 assert.deepEqual(restored.read(),{version:1,captures:cinemaCaptures,archive:cinemaArchive});
 assert.equal(createSurvival(JSON.parse(storage.getItem('test-save')).exploration.survival).snapshot().credits,16);
 assert.equal(createPlayerShopOrders({saved:JSON.parse(storage.getItem('test-save')).playerShop}).snapshot().log.filter(x=>x.type==='sale').length,1);
 const refused=createCinemaContinuity({storage:{getItem:()=>null,setItem(){}},key:'test-save'});
 assert.equal(refused.protect(live),false);
 assert.equal(restored.protect({...live,cinemaCaptures:{version:88,rows:[cap]}}),false);
 assert.deepEqual(restored.read().captures,cinemaCaptures);
});

test('external player requires complete projected spans and unobstructed lower controls',async()=>{
 const {externalCinemaGeometry,externalCinemaPlacement,cinemaScreenTransform}=await import('../public/cinema-surface.js');
 const frame={},viewport={width:390,height:640};
 const rect=(left,top,w,h)=>cinemaScreenTransform([{x:left,y:top},{x:left+w,y:top},{x:left+w,y:top+h},{x:left,y:top+h}],640,360);
 const place=(matrix,hit=()=>frame)=>externalCinemaPlacement({sameRoom:true,loaded:true,frame,matrix,viewport,atPoint:hit});
 assert.equal(place(rect(20,50,350,197)),'too-small');
 assert.equal(place(rect(20,50,350,200)),'accessible-unverified');
 assert.equal(place(rect(-1,50,350,240)),'out-of-view');
 assert.equal(place(rect(20,50,350,240),(x,y)=>y>265&&x>330?{}:frame),'occluded');
 const skew=cinemaScreenTransform([{x:20,y:50},{x:340,y:80},{x:290,y:280},{x:55,y:185}],640,360);
 assert.equal(externalCinemaGeometry(skew,viewport).status,'too-small');
});

test('candidate retry button reuses the sanitized video only once, in the same session and usable view',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInContext,createContext}=await import('node:vm');
 const {CINEMA_TRIAL_FIXTURE,externalPlayerRetryAllowed,externalCinemaPlacement,externalCinemaPanelSize,cinemaScreenTransform}=await import('../public/cinema-surface.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const source=game.slice(game.indexOf('function stopExternalCinema()'),game.indexOf('function drawExternalCinema('));
 const nodes=[],requests=[],controls=()=>env.externalCinema.controls;
 const el=(tag)=>({tag,style:{},children:[],setAttribute(){},append(...a){this.children.push(...a);},addEventListener(kind,callback){this[kind]=callback;},showModal(){this.open=true;},remove(){this.gone=true;},
  set src(url){requests.push(url);}});
 let occluded=false;
 const env={CINEMA_TRIAL_FIXTURE,qaMode:false,externalCinema:null,nativeScreenCheck:null,activeCinemaFilm:null,life:{paused:false},worldSession:{owned:true},
  explore:{room:{id:'building-1:venue:cinema'}},atCinema:()=>true,canUseAuroraTv:()=>true,
  document:{createElement:el,body:{append(...a){nodes.push(...a);}},elementFromPoint:()=>occluded?{}:env.externalCinema.frame},
  textEl:el,actionButton:(label,run)=>({label,run}),externalPlayerRetryAllowed,
  cinemaRetryTrial:true,externalCinemaPlacement,externalCinemaPanelSize,innerWidth:390,innerHeight:640,auroraTv:{close(){}},cinemaCue:{}};
 const ctx=createContext(env);
 const video={embed:'https://player.invalid/embedded',watch:'https://player.invalid/watch'};
 const mount=runInContext(source+';mountExternalCinema',ctx);
 mount(video);
 const retry=controls().children.find(x=>x.label==='Réessayer ce lecteur');
 const matrix=cinemaScreenTransform([{x:20,y:50},{x:370,y:50},{x:370,y:290},{x:20,y:290}],640,360);
 env.externalCinema.matrix=matrix;
 retry.run();assert.equal(requests.length,1); // Not yet loaded.
 env.externalCinema.frame.load();occluded=true;retry.run();assert.equal(requests.length,1);
 occluded=false;env.worldSession.owned=false;retry.run();assert.equal(requests.length,1);
 env.worldSession.owned=true;env.explore.room.id='ailleurs';retry.run();assert.equal(requests.length,1);
 env.explore.room.id='building-1:venue:cinema';retry.run();retry.run();
 assert.deepEqual(requests,[video.embed,video.embed]);
 assert.equal(env.externalCinema.loaded,false);
 const toPanel=controls().children.find(b=>b.label==='Ouvrir le lecteur dans une fenêtre');
 env.innerWidth=240;const projected=env.externalCinema;
 toPanel.run();assert.equal(requests.length,2);assert.strictEqual(env.externalCinema,projected);
 env.innerWidth=390;toPanel.run();assert.equal(requests.length,3);assert.equal(projected.frame.gone,true);
 const displayed=env.externalCinema;
 assert.equal(displayed.panel.open,true);assert.equal(displayed.frame.width,334);assert.equal(displayed.frame.height,200);
 assert.ok(displayed.panel.children.includes(displayed.frame));
 assert.equal(controls().children.some(x=>x.label==='Signaler un écran noir'),false);
 toPanel.run();assert.equal(requests.length,3);
 displayed.panel.cancel({preventDefault(){}});
 assert.equal(env.externalCinema,null);assert.equal(displayed.frame.gone,true);assert.equal(displayed.panel.gone,true);
 assert.equal(externalCinemaPanelSize({width:300,height:300}),null);
 assert.deepEqual(externalCinemaPanelSize({width:1200,height:800}),{width:640,height:360});
 assert.equal(mount(CINEMA_TRIAL_FIXTURE),false);
 env.qaMode=true;assert.equal(mount(CINEMA_TRIAL_FIXTURE),true);
 assert.equal(requests.length,3); // no external URL for the synthetic iframe
 const local=env.externalCinema;
 assert.match(local.frame.srcdoc,/Aucune vidéo YouTube/);
 assert.equal(local.synthetic,true);
 assert.equal(controls().children.some(x=>x.label==='Signaler un écran noir'||x.href),false);
 assert.equal(runInContext('reportExternalScreen(externalCinema)',ctx),null);
});

test('the player retry URL opt-in only works in a separately stored QA session',async()=>{
 const {externalPlayerRetryTrial,EXTERNAL_PLAYER_RETRY_TRIAL}=await import('../public/cinema-surface.js');
 const {readFile}=await import('node:fs/promises');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 assert.equal(externalPlayerRetryTrial({qa:true,request:'1'}),true);
 for(const settings of [{qa:false,request:'1'},{qa:true,request:'0'},{qa:true,request:true},{qa:'1',request:'1'},{}])
  assert.equal(externalPlayerRetryTrial(settings),EXTERNAL_PLAYER_RETRY_TRIAL);
 assert.match(game,/const cinemaRetryTrial=qaMode&&EXTERNAL_PLAYER_RETRY_CONTRACT===CINEMA_RETRY_EXPECTED_CONTRACT/);
 assert.match(game,/externalPlayerRetryTrial\({qa:qaMode,request:cinemaRetryRequest}\)/);
 assert.match(game,/createSaveStorage\(qaMode\)/);
 assert.match(game,/allowed=\(\)=>!qaMode&&started/);
});

test('CAS-12/13: the real local film compositor cannot certify a covered or black screen',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function watchAtCinema('),source.indexOf('function startNativeScreenCheck('));
 const roomId='building-9:venue:cinema',film={id:'last-tram',title:'Dernier tram',duration:3};
 const cases=createCinemaSurfaceCases(),notices=[];let drawn=0,showings=0,sample=4,unreadable=false;
 const cinemaDialog={open:true,close(){this.open=false;}};
 const ctx={atCinema:()=>true,explore:{room:{id:roomId,colliders:[]}},life:{minute:830,paused:false},projectorAudit:{beginNative(){},verifyNative:()=>false},
  serviceCatalog:{},cinemaHasStaff:()=>true,cityVenueOpenAt:()=>true,cinemaDialog,cinemaCue:{},cinemaThread:{npcId:'diego'},cinemaSurfaceCases:cases,
  cinemaProgram:{view:()=>[film],canWatch:()=>true,show:()=>showings++,publicOccurrences:()=>[]},document:{createElement:()=>({getContext:()=>({fillRect(){},drawImage(){}})})},
  stopExternalCinema(){},keys:{},joy:{},canvas:{focus(){}},soundscape:{cue(){}},toast:t=>notices.push(t),signalCinema:t=>notices.push(t),
  fx:{getImageData(){if(unreadable)throw Error('test readback');return {data:[sample,sample,sample,255]};}},
  atmosphere:{width:480,height:270},project:(_vp,x,y)=>({x:x/10,y:y/9,w:1}),cinemaQuadVisible:()=>true,cinemaSightClear:()=>true,
  projectedFacadeStrips:()=>[[{},{},{}]],drawFacadeTriangle(){drawn++;},cityMediaFrame(){},CINEMA_SURFACE,worldSession:{owned:true},
  projectionPromises:{confirmFrame:()=>false},cinemaDossierTarget:()=>roomId,godWorkshop:{verify:()=>false}};
 const realm=runInNewContext('let activeCinemaFilm=null,nativeScreenCheck=null;'+code+';({watch:watchAtCinema,draw:drawCinemaSurface})',ctx);
 realm.watch(film.id);
 assert.equal(cinemaDialog.open,false);
 assert.equal(cases.live().requester,'diego');
 const initial=cases.live();
 const draw=(ms,p,covered=false)=>{sample=p;realm.draw([],[],ms,covered);};
 draw(0,5);draw(200,16);
 assert.ok(drawn>0,'time and source advance within one attempt');
 assert.equal(cases.live().stage,'playing');
 const priorDrawn=drawn;
 draw(400,130,true);draw(600,240,true);
 assert.equal(drawn,priorDrawn);
 assert.equal(cases.live().verifiedAt,null);assert.equal(showings,0);
 unreadable=true;draw(800,180);unreadable=false;
 draw(1000,120);assert.equal(showings,0);
 draw(1200,190);assert.equal(showings,1);
 assert.equal(cases.live().stage,'verified');
 assert.deepEqual([cases.live().sequence,cases.live().attempts],[initial.sequence,1]);
 assert.match(notices.at(-1),/Projection visible/);
});

test('CAS-16: reporting external failure offers a local choice and retains the old link without reloading it',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const {parseYouTubeVideo}=await import('../public/aurora-tv.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const code=game.slice(game.indexOf('function cinemaIntent('),game.indexOf('cinemaCue.onclick='));
 const expl={room:{id:'building-9:venue:cinema'}},notes=[],controls=[],events=[],input={},note={};
 const video=parseYouTubeVideo('https://youtu.be/M7lc1UVf-VE');
 assert.ok(video?.watch);
 const env={atCinema:()=>true,performance:{now:()=>0},cinemaThread:null,cinemaComplaint,
  explore:expl,life:{paused:false},worldSession:{owned:true},auroraTvInput:input,auroraTvNote:note,
  externalCinema:{synthetic:false,roomId:expl.room.id,video},reportExternalScreen(v){assert.strictEqual(v,env.externalCinema);events.push('report');},
  stopExternalCinema(){events.push('stop');env.externalCinema=null;},recordResidentLine(_n,_txt,line){notes.push(line);},
  $:()=>({append(...a){controls.push(...a);}}),actionButton:(label,run)=>({label,run}),
  takeCinemaAction:a=>events.push(a.kind),closeChat:()=>events.push('close-chat'),openAuroraTv:()=>{events.push('review-input');return true;}};
 const ask=runInNewContext(code+';cinemaIntent',env);
 assert.equal(ask({id:'diego'},'L’écran reste noir'),true);
 assert.deepEqual(events,['report','stop']);assert.match(notes[0],/sans lancer un autre film/);
 assert.deepEqual(controls.map(c=>c.label),['Choisir un film d’Aurora','Revoir mon lien YouTube']);
 expl.room.id='building-9:venue:other';controls[1].run();assert.equal(input.value,undefined);
 expl.room.id='building-9:venue:cinema';
 env.life.paused=true;controls[1].run();assert.equal(input.value,undefined);
 env.life.paused=false;controls[1].run();
 assert.equal(input.value,video.watch);assert.match(note.textContent,/Rien ne se charge/);
 assert.deepEqual(events,['report','stop','close-chat','review-input']);
 controls[0].run();assert.equal(events.at(-1),'program');assert.ok(!events.includes('film'));
});

test('ARCH-T32: reported media refusal never reuses the old screen repair or becomes image proof',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const {externalScreenDiagnosis}=await import('../public/cinema-surface.js');
 const {createGodWorkshop,queueExternalScreenVerification,exportGodCapabilityTask}=await import('../public/god-workshop.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const code=game.slice(game.indexOf('function reportExternalScreen('),game.indexOf('function mountExternalCinema('));
 const g=createGodWorkshop();let release='123456789012abcd',now=900,writes=0;
 const k=g.capabilitySupervisor({authority:()=>true,active:()=>true,scope:()=>({cycle:'1',version:release}),minute:()=>now,builderAvailable:()=>false});
 const externalCinema={roomId:'building-4:venue:cinema',lastStatus:'accessible-unverified',video:{watch:'https://example.invalid/private'}};
 const messages=[];
 const ctx={atCinema:()=>true,life:{minute:now,paused:false},gameRelease:release,worldSession:{owned:true},
  explore:{current:{venueId:'cinema'},room:{id:externalCinema.roomId}},externalCinema,externalScreenDiagnosis,godWorkshop:g,godCapabilityWork:k,
  queueExternalScreenVerification,saveLife:()=>writes++,toast:m=>messages.push(m),externalCinemaStatus:()=>''};
 const report=refused=>runInNewContext(code+';reportExternalScreen(externalCinema,'+refused+')',ctx);
 externalCinema.lastStatus='occluded';assert.equal(report(false),null);assert.equal(k.tasks().length,0);
 externalCinema.lastStatus='accessible-unverified';
 const original=report(false);assert.equal(original.stage,'no_builder');assert.ok(exportGodCapabilityTask(k,original.target));
 release='ab234567890123cd';ctx.gameRelease=release;ctx.life.minute=++now;
 assert.equal(report(true),null);
 assert.equal(k.tasks().filter(r=>!r.stale).length,0);
 const issue=g.list().find(r=>r.target==='external-reader:'+release);
 assert.equal(issue.reason,'external_media_reported');assert.equal(issue.proof,null);
 assert.equal(g.verify({...issue,proof:'screen_frames',minute:now}),null);
 assert.match(messages.at(-1),/Aucun correctif lancé/);
 assert.doesNotMatch(JSON.stringify(g.snapshot()),/example\.invalid|https/);
 const newIssue=report(false);assert.equal(newIssue.stage,'no_builder');assert.notEqual(newIssue.target,original.target);
 assert.equal(report(true),null);assert.equal(k.tasks().find(r=>r.target===newIssue.target).state,'suspended');
 assert.equal(exportGodCapabilityTask(k,newIssue.target),null);
 assert.ok(writes>=4);
 assert.match(game,/if\(plan&&reuseAllowed\(\)\)/);
});

test('CAS-14: a stalled external start prompts a real user click without autoplay loops or false proof',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const source=game.slice(game.indexOf('function reportExternalAutoplay('),game.indexOf('function mountExternalCinema('));
 const rig=new Function('scope','with(scope){'+source+';return reportExternalAutoplay;}');
 let writes=0,plays=0;
 const reader={roomId:'building-2:venue:cinema',synthetic:false,lastStatus:'accessible-unverified',note:{},
  frame:{play(){plays++;}}};
 const journal=createGodWorkshop();
 const env={externalCinema:reader,atCinema:()=>true,explore:{room:{id:reader.roomId}},life:{paused:false,minute:845},
  worldSession:{owned:true},godWorkshop:journal,gameRelease:'trial',saveLife:()=>writes++};
 const report=rig(env);
 env.life.paused=true;assert.equal(report(reader),false);env.life.paused=false;
 assert.equal(report({...reader}),false);
 assert.equal(report(reader),true);assert.equal(report(reader),false);
 assert.match(reader.note.textContent,/Clique sur Lecture dans la vidéo/);
 assert.match(reader.note.textContent,/image n’est pas confirmée/);
 assert.equal(writes,1);assert.equal(plays,0);
 const saved=journal.snapshot(),resumed=createGodWorkshop(saved),[r]=resumed.list();
 assert.equal(r.reason,'external_autoplay_reported');assert.equal(r.state,'diagnostic');
 assert.equal(resumed.verify({kind:'cinema',target:r.target,proof:'screen_frames',minute:846}),null);
 assert.equal(r.proof,null);
 assert.match(game,/actionButton\('La lecture ne démarre pas',\(\)=>reportExternalAutoplay\(mount\)\)/);
 assert.match(game,/v.autoplayReported\?externalAutoplayInstruction\(state\):externalCinemaStatus/);
});

test('an on-site cinema report opens the dossier before a generic promise correction can swallow it',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const handler=game.slice(game.indexOf('async function sendMessage(txt)'),game.indexOf(' if(npcOverseerReference(txt)'));
 for(const here of [true,false]){
  const calls=[],n={id:'hugo'};
  const env={chatNpc:n,dialogueRequests:new Map(),containsObviousSecret:()=>false,
   cityRequests:{witness(){}},explore:{current:{venueId:here?'cinema':'street'}},life:{minute:120},histories:{},
   atCinema:()=>here,cinemaComplaint,cinemaIntent(_n,txt){calls.push('dossier');return cinemaComplaint(txt);},
   projectionPromises:{correctBlackScreen(){calls.push('generic');return 'Generic';}},recordResidentLine(){}};
  const ask=runInNewContext(handler+'\n}\nsendMessage',env);
  await ask('Je vois un écran noir, la projection ne marche pas.');
  assert.deepEqual(calls,here?['dossier']:['generic']);
 }
});

test('Bible scientifique §24: 30 signaux du même écran gardent un dossier et un mandat',async()=>{
 const {readFileSync}=await import('node:fs');
 const {createGodTeam}=await import('../public/god-team.js');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const {cinemaDossierTarget}=await import('../public/cinema-surface.js');
 const godWorkshop=createGodWorkshop(),cases=createCinemaSurfaceCases();
 const team=createGodTeam(undefined,{release:'bible-24',active:()=>true,reads:godWorkshop.list});
 let saves=0;
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const gateway=game.slice(game.indexOf('function recordCinemaObservation('),game.indexOf('function cinemaHasStaff('));
 const record=new Function('worldSession','godWorkshop','cinemaDossierTarget','saveLife',gateway+';return recordCinemaObservation;')(
  {owned:true},godWorkshop,cinemaDossierTarget,()=>saves++);
 const a=cases.start(input);assert.equal(a.stage,'playing');
 const failed=cases.stop(101,'done');assert.equal(failed.stage,'diagnostic');
 for(let i=0;i<30;i++){assert.equal(record(failed,'lecteur',101+i),i===0);team.observe(101+i);}
 assert.equal(saves,1);
 assert.equal(godWorkshop.list().length,1);
 assert.equal(team.view().missions.length,1);
 const aTarget=cinemaDossierTarget(roomId,film);
 const aMission=team.view().missions[0].id;
 assert.equal(team.view().missions[0].state,'awaiting');
 const bInput={...input,film:'avenue-light',at:132};
 const waiting=cases.prepare(bInput,true);
 assert.equal(waiting.stage,'waiting');
 team.observe(132);
 assert.equal(team.view().missions.length,1,'l’attente du programme ne constitue pas un signal');
 const b=cases.start({...bInput,at:133});
 const second=cases.stop(134,'done');
 assert.notEqual(b.sequence,a.sequence);
 assert.equal(record(second,'lecteur',134),true);team.observe(134);team.observe(134);
 assert.equal(saves,2);
 assert.equal(godWorkshop.list().length,2);
 assert.equal(team.view().missions.length,2);
 assert.equal(team.view().missions.find(row=>row.target===aTarget).id,aMission);
 assert.equal(team.view().agents.length,1);
 assert.ok(team.view().missions.every(row=>row.state==='awaiting'&&!row.proof));
});
