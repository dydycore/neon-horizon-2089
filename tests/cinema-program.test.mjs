import test from 'node:test';
import assert from 'node:assert/strict';
import {createCinemaProgram,validateCinemaProgram,CINEMA_PROGRAM} from '../public/cinema-program.js';
const film=CINEMA_PROGRAM[0].id;
function fixture(saved){
 let present=false;const events=[];
 const state=createCinemaProgram({saved,projectionist:()=>present?'hugo':null,
  isOpen:m=>m>=600&&m<900,planAt:(id,m)=>({kind:id==='hugo'&&m>=640&&m<=890?'work':'rest',place:'cinema'}),onEvent:e=>events.push(e)});
 return {state,events,present:()=>present=true};
}
test('the real projectionist queues a screening, works live, and permits playback only at the cinema',()=>{
 const f=fixture();
 assert.equal(f.state.view().length,3);assert.equal(f.state.request('https://example.com',620).ok,false);
 assert.deepEqual(f.state.request(film,620),{ok:true,state:'planned',start:645});
 for(let m=640;m<647;m++)f.state.tick(m,true);
 assert.equal(f.state.view()[0].state,'planned');
 f.present();f.state.tick(647,true);f.state.tick(648,true);
 const copy=fixture(f.state.snapshot());copy.present();
 copy.state.tick(655,false);copy.state.tick(670,true);
 assert.equal(copy.state.view()[0].work,2);
 for(let m=671;m<=673;m++)copy.state.tick(m,true);
 assert.equal(copy.state.view()[0].state,'ready');
 assert.equal(copy.state.show(film,673,false),null);
 assert.equal(copy.state.show(film,901,true),null);
 assert.equal(copy.state.show(film,673,true)?.title,CINEMA_PROGRAM[0].title);
 assert.equal(copy.state.view()[0].state,'shown');
 assert.equal(validateCinemaProgram(copy.state.snapshot()),true);
});
test('a staffed open program can offer an existing film immediately and avoids duplicate requests',()=>{
 const f=fixture();f.present();
 assert.deepEqual(f.state.request(film,700),{ok:true,state:'ready',start:700});
 assert.equal(f.state.request(film,701).state,'ready');
 assert.equal(f.events.length,1);
 f.state.show(film,702,true);f.state.show(film,703,true);
 assert.equal(f.events.length,2);
});

test('Diego reacts to Cindy’s actual four turns, including spelling and a handoff, without sending her away',async()=>{
 const {resolveCinemaHelp}=await import('../public/cinema-program.js');
 const f=fixture();f.present();
 const lines=['TU PEU EKM METRE UN FILM','ON EST LA DEJA','ESSAYE DE TROUVER COMEMNT METRE UN FIL SUR ECRAN','DEMANDE A AUTIMATE DE LE FAIRE'];
 for(const [i,text] of lines.entries()){
  const r=resolveCinemaHelp(f.state,{text,npcId:'diego',minute:700+i,onSite:true,open:true,following:i>0,preferredFilm:'avenue-light'});
  assert.equal(r.status,'ready',text);assert.equal(r.film.id,'avenue-light');
  if(i===3)assert.equal(r.delegated,true);
 }
 assert.equal(f.events.length,1,'the same follow-up must not create more bookings');
 assert.equal(f.state.show('avenue-light',705,true).title,'Reflets de l’avenue');
});
test('grounding uses the real scene, keeps unrelated and creative requests separate, and never invents readiness',async()=>{
 const {resolveCinemaHelp}=await import('../public/cinema-program.js');
 const f=fixture(),here={npcId:'diego',minute:620,onSite:true,open:true};
 assert.equal(resolveCinemaHelp(f.state,{...here,text:'Tu peux créer un film?'}),null);
 assert.equal(resolveCinemaHelp(f.state,{...here,text:'Je ne veux pas lancer de film'}),null);
 assert.equal(resolveCinemaHelp(f.state,{...here,text:'on est là déjà'}),null);
 assert.equal(resolveCinemaHelp(f.state,{...here,onSite:false,text:'Mets un film'}).status,'directions');
 assert.equal(f.events.length,0);
 assert.equal(resolveCinemaHelp(f.state,{...here,open:false,text:'Mets un film'}).status,'closed');
 assert.equal(resolveCinemaHelp(f.state,{...here,text:'Mets une vidéo YouTube sur l’écran'}).status,'youtube');
 const named=resolveCinemaHelp(f.state,{...here,text:'Mets Les fenêtres du dernier tram sur l’écran'});
 assert.equal(named.status,'planned');assert.equal(named.start,645);
 const follow=resolveCinemaHelp(f.state,{...here,text:'Demande à Autimate de le faire',following:true,preferredFilm:named.film.id});
 assert.equal(follow.film.id,'last-tram');assert.equal(follow.status,'planned');
 assert.equal(f.events.length,1);
});

test('a persistent Régisseur work order installs a real capability without an available projectionist',async()=>{
 const {createRegisseurWorks,validateRegisseurWorks}=await import('../public/cinema-program.js');
 const events=[];
 const make=saved=>createRegisseurWorks(saved,{onEvent:e=>events.push(e)});
 let works=make();
 assert.equal(works.request('arbitrary-code',{film,npcId:'diego',at:600}),null);
 assert.equal(works.request('projecteur_auto',{film:'invalid',npcId:'diego',at:600}),null);
 const settings={planAt:()=>null,projectionist:()=>null,isOpen:m=>m>=600&&m<=800,automation:()=>works.enabled('projecteur_auto')};
 const state=createCinemaProgram(settings);
 assert.equal(state.request(film,600).ok,false);
 works.tick(600,true);
 assert.equal(works.request('projecteur_auto',{film,npcId:'diego',at:600}).remaining,4);
 works.tick(601,true);works.tick(602,true);
 assert.equal(works.request('projecteur_auto',{film,npcId:'diego',at:602}).remaining,2);
 assert.ok(validateRegisseurWorks(works.snapshot()));
 works=make(works.snapshot());
 works.tick(690,false);works.tick(700,true);
 assert.equal(works.read('projecteur_auto').remaining,2,'no progress while closed or from a clock jump');
 works.tick(701,true);works.tick(702,true);
 assert.ok(works.enabled('projecteur_auto'));
 assert.deepEqual(events.map(e=>e.type),['queued','installed']);
 assert.equal(state.request(film,702).state,'ready');
 assert.equal(state.show(film,702,false),null);
 assert.ok(state.show(film,702,true));
 assert.equal(state.show(film,801,true),null);
});

test('the public agenda identifies two distinct screenings across a civil month and reload without inventing playback',async()=>{
 const {civilGameDate}=await import('../lore.mjs');
 const feb=31*1440,ids=['last-tram','avenue-light'],events=[];
 let present=false;
 const create=saved=>createCinemaProgram({saved,isOpen:at=>at>=feb&&at<feb+60,
  planAt:(id,m)=>({kind:id==='hugo'&&m>=feb?'work':'rest',place:'cinema'}),
  projectionist:()=>present?'hugo':null,onEvent:e=>events.push(e)});
 let c=create();
 assert.deepEqual(c.publicOccurrences(feb-2),[]);
 for(const id of ids)assert.deepEqual(c.request(id,feb-2),{ok:true,state:'planned',start:feb+5});
 const jan=c.publicOccurrences(feb-1);
 assert.equal(civilGameDate(feb-1).month,'janvier');assert.equal(civilGameDate(jan[0].plannedAt).month,'février');
 assert.deepEqual(jan.map(e=>e.availableNow),[false,false]);
 assert.notEqual(jan[0].id,jan[1].id);
 const snapshot=JSON.stringify(c.snapshot());
 c=create(JSON.parse(snapshot));
 assert.deepEqual(c.publicOccurrences(feb-1),jan);
 present=true;c.tick(feb-1,false);c.tick(feb,true);
 assert.ok(c.publicOccurrences(feb).every(x=>x.status==='planned'));
 for(let t=feb+1;t<=feb+5;t++)c.tick(t,true);
 assert.equal(events.filter(e=>e.type==='ready').length,2);
 const ready=c.publicOccurrences(feb+5);
 assert.ok(ready.every(e=>e.availableNow&&e.status==='ready'));
 assert.deepEqual(ready.map(e=>e.id),jan.map(e=>e.id));
 c.show(ids[0],feb+6,true);c.show(ids[0],feb+7,true);
 assert.equal(events.filter(e=>e.type==='shown').length,1);
 c=create(c.snapshot());
 assert.equal(c.publicOccurrences(feb+61).find(x=>x.film===ids[0]).status,'shown');
 assert.equal(c.publicOccurrences(feb+61).find(x=>x.film===ids[1]).status,'ready');
 assert.ok(c.publicOccurrences(feb+61).every(x=>!x.availableNow));
 assert.equal(c.publicOccurrences(feb+61).some(x=>Object.hasOwn(x,'photo')),false);
});

test('the reviewed projector installation only earns evidence when its own film reaches the native screen without staff',async()=>{
 const {createRegisseurWorks,createNativeProjectorAudit}=await import('../public/cinema-program.js');
 const {createCinemaSurfaceCases,CINEMA_SURFACE}=await import('../public/cinema-surface.js');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 let active=true,operator=null;
 const workshop=createGodWorkshop(),works=createRegisseurWorks();
 const audit=createNativeProjectorAudit({work:works.read,active:()=>active,operator:()=>operator,record:workshop.record,verify:workshop.verify});
 const r=createCinemaProgram({isOpen:()=>true,automation:()=>works.enabled('projecteur_auto'),projectionist:()=>operator,onEvent:audit.prepared});
 assert.equal(r.request(film,700).ok,false,'no operator, plan or installed circuit yet');
 works.request('projecteur_auto',{film,npcId:'diego',at:700});
 works.tick(700,true);works.tick(701,true);
 active=false;works.tick(702,false);works.tick(717,true);
 assert.equal(r.request(film,717).ok,false);
 active=true;works.tick(718,true);works.tick(719,true);works.tick(720,true);
 assert.equal(r.request(film,720).state,'ready');assert.equal(workshop.list()[0].proof,null);
 const c=createCinemaSurfaceCases(),roomId='building-12:venue:cinema';
 const staffed=c.start({roomId,film,at:720});
 operator='hugo';assert.equal(audit.beginNative(staffed),false);
 const stamp={roomId,screenId:CINEMA_SURFACE.id,at:721,sequence:staffed.sequence,attempt:staffed.attempts,visible:true,mediaTime:.1,sample:100,sampleMask:19};
 c.observe(stamp);assert.ok(c.observe({...stamp,sample:101,mediaTime:.3}));
 operator=null;
 assert.equal(audit.verifyNative({film,roomId,sequence:staffed.sequence,attempt:staffed.attempts,minute:721,witness:c.live()}),false,
  'staff cannot start the film and leave before its automatic proof');
 c.stop(721,'left');
 const native=c.start({roomId,film,at:721});
 assert.equal(audit.beginNative(native),true);
 const event={film,roomId,sequence:native.sequence,attempt:native.attempts,minute:721};
 const sample={roomId,screenId:CINEMA_SURFACE.id,at:721,sequence:native.sequence,attempt:native.attempts,visible:true,mediaTime:.1,sample:100,sampleMask:19};
 assert.equal(audit.verifyNative({...event,witness:c.live()}),false);
 c.observe(sample);assert.ok(c.observe({...sample,sample:101,mediaTime:.3}));
 assert.equal(audit.verifyNative({...event,film:'avenue-light',witness:c.live()}),false);
 assert.equal(audit.verifyNative({...event,roomId:'building-21:venue:cinema',witness:c.live()}),false);
 operator='hugo';assert.equal(audit.verifyNative({...event,witness:c.live()}),false);
 operator=null;assert.equal(audit.verifyNative({...event,witness:c.live()}),true);
 assert.equal(workshop.list()[0].target,'projecteur-auto:cinema');
 assert.equal(workshop.list()[0].proof,'screen_frames');
 assert.equal(audit.verifyNative({...event,witness:c.live()}),false);
});

test('retrying an already planned film while staff are present does not attribute readiness to the automatic projector',()=>{
 let enabled=false,present=null;
 const events=[];
 const p=createCinemaProgram({isOpen:()=>true,automation:()=>enabled,projectionist:()=>present,
  planAt:()=>({kind:'work',place:'cinema'}),onEvent:e=>events.push(e)});
 assert.equal(p.request(film,700).state,'planned');
 enabled=true;present='hugo';
 assert.equal(p.request(film,701).state,'planned');assert.equal(events.length,1);
 present=null;
 assert.equal(p.request(film,702).state,'ready');
 assert.equal(events.at(-1).automated,true);
});

test('projector reload recovers an open preparation but requires fresh native pixels',async()=>{
 const {createRegisseurWorks,createNativeProjectorAudit}=await import('../public/cinema-program.js');
 const {createCinemaSurfaceCases,CINEMA_SURFACE}=await import('../public/cinema-surface.js');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const copy=x=>JSON.parse(JSON.stringify(x.snapshot()));
 let workshop=createGodWorkshop(),works=createRegisseurWorks();
 let program;
 const make=()=>createNativeProjectorAudit({work:works.read,active:()=>true,operator:()=>null,
  programme:f=>program.view().find(r=>r.id===f),
  findDossier:t=>workshop.list().find(r=>r.target===t),record:workshop.record,verify:workshop.verify});
 let audit=make();
 program=createCinemaProgram({isOpen:()=>true,automation:()=>works.enabled('projecteur_auto'),onEvent:audit.prepared});
 works.request('projecteur_auto',{film,npcId:'diego',at:700});
 for(let t=700;t<=704;t++)works.tick(t,true);
 assert.equal(program.request(film,704).state,'ready');
 const roomId='building-12:venue:cinema';
 let surface=createCinemaSurfaceCases();
 const first=surface.start({roomId,film,at:704});audit.beginNative(first);
 const sample=r=>({roomId,screenId:CINEMA_SURFACE.id,at:705,sequence:r.sequence,attempt:r.attempts,visible:true,mediaTime:.1,sample:100,sampleMask:19});
 surface.observe(sample(first));assert.ok(surface.observe({...sample(first),mediaTime:.3,sample:101}));
 const previous=surface.live(),old={film,roomId,sequence:first.sequence,attempt:first.attempts,minute:705,witness:previous};
 workshop=createGodWorkshop(copy(workshop));works=createRegisseurWorks(copy(works));
 program=createCinemaProgram({saved:copy(program),isOpen:()=>true});
 surface=createCinemaSurfaceCases(copy(surface));
 audit=make();assert.equal(audit.verifyNative(old),false);
 const current=surface.start({roomId,film,at:705});
 const retry={film,roomId,sequence:current.sequence,attempt:current.attempts,minute:705};
 assert.equal(audit.beginNative(current),true);
 assert.equal(audit.verifyNative({...retry,witness:previous}),false);
 surface.observe(sample(current));assert.ok(surface.observe({...sample(current),mediaTime:.3,sample:101}));
 assert.equal(audit.verifyNative({...retry,witness:surface.live()}),true);
 assert.equal(make().beginNative({...current,attempts:current.attempts+1}),false,'verified dossier cannot be recovered as pending');
 workshop=createGodWorkshop();
 assert.equal(make().beginNative(current),false,'installation and program alone are not evidence of automatic preparation');
});

test('CAS-15: Enzo can offer a technical referral but presence or an expected shift does not grant the booth',async()=>{
 const {cinemaTechnicalReferral,findCinemaOperator}=await import('../public/cinema-program.js');
 const atWork=id=>({id,walking:false,route:[],plan:{kind:'work',place:'cinema'}});
 const residents=['enzo','diego','hugo','selene'].map(atWork);
 const locations={enzo:{venueId:'cinema'},diego:{venueId:'cinema'},hugo:{venueId:'electronique'}};
 const lookup=()=>findCinemaOperator(residents,locations);
 const request=(opts={})=>cinemaTechnicalReferral('Tu peux m’aider à brancher le projecteur ?', {npcId:'enzo',onSite:true,projectionist:lookup(),...opts});
 assert.equal(lookup(),undefined);assert.deepEqual(request(),{operator:null});
 assert.deepEqual(request({projectionist:'enzo'}),{operator:null});
 assert.equal(request({onSite:false}),null);
 const p=createCinemaProgram({isOpen:()=>true,projectionist:lookup,planAt:(id)=>id==='diego'?{kind:'work',place:'cinema'}:null});
 assert.equal(p.request(film,700).ok,false);
 locations.selene={venueId:'cinema'};
 residents.at(-1).route=[{}];assert.equal(lookup(),undefined);
 residents.at(-1).route=[];assert.equal(lookup(),'selene');
 assert.deepEqual(request(),{operator:'selene'});
 assert.equal(p.request(film,701).state,'ready');
});

test('CAS-15: the chat offers a next action without granting Enzo the projector',async()=>{
 const {cinemaTechnicalReferral}=await import('../public/cinema-program.js');
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function cinemaIntent('),source.indexOf('cinemaCue.onclick='));
 const lines=[],buttons=[],actions=[];let operator=null;
 const ask=runInNewContext(code+';cinemaIntent',{atCinema:()=>true,performance:{now:()=>0},
  cinemaThread:null,cinemaComplaint:()=>false,cinemaTechnicalReferral,cinemaOperator:()=>operator,
  npcName:id=>({selene:'Sélène',hugo:'Hugo'}[id]),recordResidentLine:(_n,_t,line)=>lines.push(line),
  $:()=>({append:b=>buttons.push(b)}),actionButton:(label,run)=>({label,run}),
  takeCinemaAction:({kind})=>actions.push(kind)});
 const request=()=>ask({id:'enzo'},'Il y a une panne du projecteur, peux-tu m’aider ?');
 assert.equal(request(),true);
 assert.match(lines.at(-1),/pas accès aux commandes.*Personne n’est de service/);
 assert.equal(buttons[0].label,'Vérifier le pupitre');assert.deepEqual(actions,[]);
 operator='selene';assert.equal(request(),true);
 assert.match(lines.at(-1),/pas accès aux commandes.*Sélène est de service/);
 buttons.at(-1).run();assert.deepEqual(actions,['program']);assert.ok(lines.every(l=>!l.includes('Hugo')));
});

test('GOD-T01: directions do not open a phantom case, and Diego keeps the named film when already inside',async()=>{
 const {cinemaTechnicalReferral,resolveCinemaHelp,isProjectionist}=await import('../public/cinema-program.js');
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function cinemaIntent('),source.indexOf('cinemaCue.onclick='));
 const f=fixture();f.present();
 const lines=[],buttons=[],requests=[],cases=[],actions=[];
 let here=false,scene='gallery';
 const context={atCinema:()=>here,performance:{now:()=>0},cinemaThread:null,cinemaComplaint:()=>false,
  cinemaTechnicalReferral,resolveCinemaHelp,isProjectionist,genresFor:()=>['film'],cinemaProgram:f.state,cinemaHasStaff:()=>true,
  cinemaSurfaceCases:{prepare:r=>{cases.push(r);return {stage:'requested'};}},
  projectionPromises:{request:r=>requests.push(r)},explore:{room:{id:'building-8:venue:cinema'},jumpToPlace:()=>assert.equal(scene,'gallery')},
  life:{minute:700},cityDirector:{recordPlayerRequest(){}},regisseurWorks:{read:()=>null},
  closeChat(){},npcName:id=>id,recordResidentLine:(_n,_t,line)=>lines.push(line),normalizePlayerRequest:t=>t,
  signalCinema(){},cinemaActionLabel:()=> 'Lancer la projection',$:()=>({append:b=>buttons.push(b)}),actionButton:(label,run)=>({label,run}),
  takeCinemaAction:a=>actions.push(a)};
 const ask=runInNewContext(code+';cinemaIntent',context);
 assert.equal(ask({id:'diego'},'Mets Les fenêtres du dernier tram sur l’écran, un film.'),true);
 assert.match(lines.at(-1),/sur place.*Cinéma des lucarnes/);
 assert.equal(requests.length,0);assert.equal(cases.length,0);assert.equal(f.events.length,0);
 assert.equal(buttons[0].label,'Rejoindre le cinéma');
 buttons[0].run();
 scene='cinema';here=true;
 assert.equal(ask({id:'diego'},'On est là déjà'),true);
 assert.match(lines.at(-1),/déjà au cinéma.*Les fenêtres du dernier tram/);
 assert.equal(cases.length,1);assert.equal(requests.length,1);assert.equal(requests[0].film,'last-tram');
 assert.equal(requests[0].roomId,'building-8:venue:cinema');
 assert.equal(buttons.length,2);assert.equal(buttons[1].label,'Lancer la projection');
 buttons[1].run();assert.equal(actions[0].film,'last-tram');
});

test('a projectionist still in the cinema but busy or assigned elsewhere cannot prepare a queued film',async()=>{
 const {findCinemaOperator}=await import('../public/cinema-program.js');
 const hugo={id:'hugo',held:true,route:[],plan:{kind:'work',place:'cinema'}};
 const locations={hugo:{type:'venue',venueId:'cinema'}};
 const staff=()=>findCinemaOperator([hugo],locations);
 const events=[];
 const c=createCinemaProgram({isOpen:()=>true,projectionist:staff,planAt:id=>id==='hugo'?{kind:'work',place:'cinema'}:null,onEvent:e=>events.push(e)});
 assert.equal(c.request(film,600).state,'planned');
 for(let m=602;m<=604;m++)c.tick(m,true);
 assert.equal(c.view()[0].work,0);
 hugo.held=false;hugo.busy=true;
 c.tick(605,true);assert.equal(c.view()[0].work,0);
 hugo.busy=false;hugo.plan.place='boulangerie';
 c.tick(606,true);assert.equal(c.view()[0].work,0);
 assert.equal(c.canWatch(film,606,true),false);
 hugo.plan.place='cinema';
 for(let m=607;m<=611;m++)c.tick(m,true);
 assert.equal(c.canWatch(film,611,true),true);
 assert.equal(events.filter(e=>e.type==='ready'&&e.actor==='hugo').length,1);
 assert.equal(c.view()[0].state,'ready');
});

test('the actual cinema screen uses current cinema staffing when checking if it can play',async()=>{
 const {readFileSync}=await import('node:fs');
 const {buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES,PLACES}=await import('../simulation.mjs');
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const roster=catalog.cinema.roster.find(r=>r.npcId==='diego'),minute=roster.blocks[0].start+10;
 const life={minute},npcs=[{id:roster.npcId,plan:{kind:'work',place:'cinema'},route:[]}];
 let room=null;
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const source=game.slice(game.indexOf('function cinemaHasStaff(){'),game.indexOf('function watchAtCinema('));
 const hasStaff=new Function('ctx','const {catalog:serviceCatalog,life,npcs,explore,getVenueServiceStatus}=ctx;'+source+';return cinemaHasStaff;')({
  catalog,life,npcs,explore:{residentLocations:()=>room?{[roster.npcId]:{type:'venue',venueId:room}}:{}},getVenueServiceStatus
 });
 assert.equal(hasStaff(),false);
 room='cantine';assert.equal(hasStaff(),false);
 room='cinema';assert.equal(hasStaff(),true);
 npcs[0].walking=true;assert.equal(hasStaff(),false);
});
