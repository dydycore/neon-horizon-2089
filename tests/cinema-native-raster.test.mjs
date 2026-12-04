import test from 'node:test';
import assert from 'node:assert/strict';
import {createCinemaSurfaceCases,CINEMA_SURFACE} from '../public/cinema-surface.js';

test('ARCH-T05: Diego’s real screening becomes a visible image on the room’s composited screen before it is announced',async(t)=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm'),{createRequire}=await import('node:module');
 const {join}=await import('node:path');
 const {createCinemaProgram,resolveCinemaHelp}=await import('../public/cinema-program.js');
 const {createInteriorRoom}=await import('../interiors.mjs');
 const {cityMediaFrame}=await import('../public/city-media-player.js');
 const {cinemaQuadVisible,cinemaSightClear,cinemaDossierTarget}=await import('../public/cinema-surface.js');
 const require=createRequire(import.meta.url);let createCanvas;
 try{({createCanvas}=require('@napi-rs/canvas'));}catch{
  try{({createCanvas}=require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||'/nonexistent','@napi-rs/canvas')));}
  catch{return t.skip('native canvas unavailable');}
 }
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const line=(name)=>{const from=source.indexOf('function '+name+'(');return source.slice(from,source.indexOf('\n',from));};
 const compositor=source.slice(source.indexOf('function drawFacadeTriangle('),source.indexOf('// A single light outline'));
 const cinema=source.slice(source.indexOf('function watchAtCinema('),source.indexOf('function startNativeScreenCheck('));
 const building={id:'building-9',label:'Cinéma',floorCount:4,venueIds:['cinema'],apartmentIds:[],venueNames:{}};
 const room=createInteriorRoom(building,{type:'venue',venueId:'cinema'}),roomId=room.id;
 const cases=createCinemaSurfaceCases(),events=[],notices=[],audit=[];
 const programme=createCinemaProgram({isOpen:()=>true,projectionist:()=> 'diego',onEvent:e=>events.push(e)});
 const offering=resolveCinemaHelp(programme,{text:'Peux-tu mettre un film sur le grand écran ?',npcId:'diego',minute:810,onSite:true,open:true,preferredFilm:'avenue-light'});
 assert.equal(offering?.film.id,'avenue-light');assert.equal(offering.status,'ready');
 const surface=createCanvas(720,420),width=surface.width,height=surface.height,fx=surface.getContext('2d');
 const eye=[0,1.67,7],cinemaDialog={open:true,close(){this.open=false;}};
 let killPicture=false;
 const ctx={atCinema:()=>true,explore:{room},life:{minute:810,paused:false},projectorAudit:{beginNative(){},verifyNative:()=>false},
  cinemaHasStaff:()=>true,cinemaDialog,cinemaCue:{},cinemaThread:{npcId:'diego'},cinemaSurfaceCases:cases,cinemaProgram:programme,
  document:{createElement:()=>createCanvas(1,1)},stopExternalCinema(){},keys:{},joy:{},canvas:{focus(){}},soundscape:{cue(){}},toast:s=>notices.push(s),
  fx,atmosphere:surface,cinemaQuadVisible,cinemaSightClear,
  cityMediaFrame(c,row,time){if(killPicture){c.fillStyle='#000';c.fillRect(0,0,480,270);}else cityMediaFrame(c,row,time);},
  CINEMA_SURFACE,worldSession:{owned:false},cinemaDossierTarget,
  projectionPromises:{confirmFrame:()=>false},godWorkshop:{verify:r=>{audit.push(r);return false;}}};
 const compiled=[line('multiply'),line('matrix'),line('project'),line('clipNear'),compositor,cinema].join('\n');
 const api=runInNewContext('let activeCinemaFilm=null,nativeScreenCheck=null;'+compiled+';({watch:watchAtCinema,draw:drawCinemaSurface,matrix,project})',ctx);
 assert.equal(cinemaSightClear(eye,CINEMA_SURFACE,room.colliders),true);
 const vp=api.matrix(eye,0,.07,width/height),hidden=api.matrix(eye,Math.PI,0,width/height);
 const frame=(matrix,time)=>{fx.clearRect(0,0,width,height);api.draw(matrix,eye,time);return fx.getImageData(0,0,width,height).data;};
 const pixels=data=>{let lit=0;for(let i=0;i<data.length;i+=4)if(data[i+3]>150&&Math.max(data[i],data[i+1],data[i+2])>20)lit++;return lit;};
 api.watch('avenue-light');
 assert.equal(cases.live().requester,'diego');assert.equal(cases.live().roomId,roomId);
 const seq=cases.live().sequence;
 assert.equal(pixels(frame(hidden,0)),0);
 assert.equal(pixels(frame(hidden,220)),0);
 assert.equal(cases.live().verifiedAt,null);assert.equal(audit.length,0);
 killPicture=true;
 assert.equal(pixels(frame(vp,500)),0);assert.equal(pixels(frame(vp,720)),0);
 assert.equal(cases.live().verifiedAt,null);assert.equal(audit.length,0);
 killPicture=false;
 const first=frame(vp,940);assert.ok(pixels(first)>600);assert.equal(audit.length,0);
 let changed=0;
 for(const ts of [1150,1370,1600,1820,2050,2240,2470,2700,2930]){
  const next=frame(vp,ts);
  changed=Math.max(changed,next.reduce((n,v,i)=>n+Number(v!==first[i]),0));
  if(audit.length)break;
 }
 assert.ok(changed>200);
 assert.equal(cases.live().stage,'verified');
 assert.equal(cases.live().sequence,seq);assert.equal(cases.live().attempts,1);
 assert.equal(audit.length,1);assert.equal(audit[0].target,roomId+':avenue-light');assert.equal(audit[0].proof,'screen_frames');
 assert.match(notices.at(-1),/Projection visible.*Reflets de l’avenue/);
});

test('ARCH-T06: the cinema menu launches a real local test and only the active, visible screen can prove the two colors',async t=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm'),{createRequire}=await import('node:module');
 const {join}=await import('node:path');
 const {createCinemaPatternCheck,CINEMA_CHECK_PALETTES,cinemaQuadVisible,cinemaSightClear}=await import('../public/cinema-surface.js');
 const {createInteriorRoom}=await import('../interiors.mjs');
 const require=createRequire(import.meta.url);let createCanvas;
 try{({createCanvas}=require('@napi-rs/canvas'));}catch{
  try{({createCanvas}=require(join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||'/nonexistent','@napi-rs/canvas')));}
  catch{return t.skip('native canvas unavailable');}
 }
 const src=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const line=name=>{const a=src.indexOf('function '+name+'(');return src.slice(a,src.indexOf('\n',a));};
 const render=src.slice(src.indexOf('function drawFacadeTriangle('),src.indexOf('// A single light outline'));
 const testPattern=src.slice(src.indexOf('function startNativeScreenCheck('),src.indexOf('function stopExternalCinema('));
 const menu=src.slice(src.indexOf('function renderCinema('),src.indexOf(' const work=regisseurWorks.read',src.indexOf('function renderCinema(')))+'}';
 const room=createInteriorRoom({id:'building-9',label:'Cinéma',floorCount:4,venueIds:['cinema'],apartmentIds:[],venueNames:{}},{type:'venue',venueId:'cinema'});
 const screen=createCanvas(720,420),fx=screen.getContext('2d'),notices=[],buttons=[];
 const dialogue={open:true,close(){this.open=false;}};
 const ctx={explore:{room},cinemaDialog:dialogue,cinemaRows:{replaceChildren(...nodes){buttons.splice(0,Infinity,...nodes);}},
  cinemaMessage:{},lastCinemaNotice:'',cinemaRetryTrial:false,qaMode:true,
  openAuroraTv(){assert.fail('A native test must not open an external player');},actionButton:(label,run)=>({label,run}),
  atCinema:()=>true,cinemaHasStaff:()=>true,worldSession:{owned:true},life:{paused:false,minute:810},
  document:{createElement:()=>createCanvas(1,1)},canvas:{focus(){}},toast:s=>notices.push(s),
  keys:{},joy:{},fx,atmosphere:screen,CINEMA_SURFACE,CINEMA_CHECK_PALETTES,
  createCinemaPatternCheck,cinemaQuadVisible,cinemaSightClear};
 const api=runInNewContext('let nativeScreenCheck=null,lastNativeScreenCheck=null,activeCinemaFilm=null,externalCinema=null;'
  +['multiply','matrix','project','clipNear'].map(line).join('\n')+render+testPattern+menu+
  ';({matrix,project,draw:drawNativeScreenCheck,menu:renderCinema,state:()=>[!!nativeScreenCheck,lastNativeScreenCheck]})',ctx);
 const eye=[0,1.67,7],front=api.matrix(eye,0,.07,720/420),back=api.matrix(eye,Math.PI,0,720/420);
 const step=(vp,ts,covered=false)=>{
  fx.clearRect(0,0,720,420);api.draw(vp,eye,ts,covered);
  const e=fx.getImageData(0,0,720,420).data;let opaque=0;
  for(let i=3;i<e.length;i+=4)if(e[i]>150)opaque++;
  return opaque;
 };
 function start(){dialogue.open=true;api.menu();const b=buttons.find(x=>x.label==='Tester le grand écran (mire)');assert.ok(b&&!b.disabled);b.run();assert.equal(api.state()[0],true);}
 start();
 assert.equal(step(back,0),0);
 assert.equal(step(front,900,true),0);
 assert.equal(api.state()[1],null);
 assert.ok(step(front,1100)>1000);
 ctx.explore.room={...room,id:'building-10:venue:cinema'};
 assert.equal(step(front,2000),0);assert.equal(api.state()[0],false);assert.equal(api.state()[1],null);
 ctx.explore.room=room;start();
 const center=api.project(front,CINEMA_SURFACE.x,CINEMA_SURFACE.y,CINEMA_SURFACE.z);
 const x=Math.round((center.x*.5+.5)*720),y=Math.round((.5-center.y*.5)*420);
 const hashes=[];
 for(const ts of [3000,3180,3400,3920,4120,4320]){
  if(!api.state()[0])break;
  assert.ok(step(front,ts)>1000);
  const bytes=fx.getImageData(x-10,y-10,20,20).data;
  hashes.push(bytes.reduce((a,b,i)=>(a+Math.imul(i+1,b))>>>0,0));
  if(ts<3850)assert.equal(api.state()[1],null,'same-color frames do not prove the pattern');
 }
 assert.ok(new Set(hashes).size>1,'the two rendered screen colors differ');
 assert.equal(api.state()[0],false);assert.equal(api.state()[1]?.verified,true);
 assert.match(notices.at(-1),/La lecture d’une vidéo reste à vérifier séparément/);
});
