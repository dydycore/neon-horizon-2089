import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createGodLighting,validateGodLighting,supportsGodLighting,drawGalleryLamps,GALLERY_LAMPS,GOD_LIGHTING_LEVELS,galleryAmbientDispute,galleryAmbientIntent,galleryLampIntent,offerGalleryLamp,confirmGalleryLamp,createGalleryLampEvidence} from '../public/god-lighting.js';
const gallery={roomId:'building-9:venue:galerie',venueId:'galerie'},cinema={roomId:'building-12:venue:cinema',venueId:'cinema'};
const request=(light,ctx,level,opts={})=>light.request({...ctx,level,expectedRevision:light.setting(ctx).revision,permitted:true,...opts});
const ack=(light,ctx,ticket,opts={})=>light.acknowledge({...ctx,revision:ticket.revision,commandId:ticket.commandId,permitted:true,...opts});
const command=(light,ctx,level,opts={})=>{
 const r=request(light,ctx,level,opts);
 if(r.state!=='awaiting')return r;
 const applied=ack(light,ctx,r);
 assert.equal(applied.state,'applied');
 return {...r,state:applied.state,changed:true,setting:light.setting(ctx)};
};
let sampleTime=0;
const sample=(light,ctx,luminance,opts={})=>light.observe({...ctx,revision:light.setting(ctx).revision,mode:'webgl',viewKey:'fixed-cam:1',time:++sampleTime,luminance,...opts});

test('only the public gallery circuit supports explicit authorized commands; chrome and neighbouring rooms do not change',()=>{
 const light=createGodLighting();
 assert.equal(supportsGodLighting(gallery),true);
 assert.equal(supportsGodLighting({...gallery,roomId:'building-9:apartment:someone'}),false);
 assert.equal(command(light,cinema,2).reason,'unsupported');
 assert.equal(command(light,gallery,2,{permitted:false}).reason,'not-permitted');
 assert.equal(command(light,gallery,3).reason,'invalid-level');
 assert.equal(command(light,gallery,2).state,'applied');
 assert.equal(light.setting(gallery).factor,1.36);
 assert.equal(light.setting(cinema).factor,1);
 assert.equal(light.setting({...gallery,roomId:'building-7:venue:galerie'}).factor,1);
});

test('fixed-camera samples prove only visible directional changes in the exact room, mode and revision',()=>{
 const light=createGodLighting();
 sample(light,gallery,118);
 const up=command(light,gallery,2);
 assert.equal(up.state,'applied');assert.equal(light.read(gallery).state,'applied');
 assert.equal(sample(light,gallery,151,{mode:'compatibility'}),null);
 assert.equal(sample(light,gallery,151,{viewKey:'moved:2'}),null);
 assert.equal(sample(light,gallery,151,{revision:0}),null);
 assert.equal(sample(light,gallery,100),null);
 assert.equal(sample(light,gallery,120),null);
 assert.equal(light.read(gallery).state,'applied');
 const proof=sample(light,gallery,145);
 assert.equal(proof.state,'verified');assert.equal(proof.delta,27);
 assert.equal(light.dispute(gallery).state,'contested');
 assert.equal(sample(light,gallery,145),null);
});

test('compatibility mode can verify a reversible dimming, but stale commands cannot restore old values',()=>{
 const light=createGodLighting();
 sample(light,gallery,160,{mode:'compatibility'});
 command(light,gallery,0);
 assert.equal(sample(light,gallery,105,{mode:'compatibility'}).state,'verified');
 assert.equal(command(light,gallery,1,{expectedRevision:0}).reason,'conflict');
 const res=command(light,gallery,1);
 assert.equal(res.setting.factor,1);assert.equal(res.setting.revision,2);
 assert.equal(sample(light,gallery,161,{mode:'compatibility'}).state,'verified');
});

test('restoring a save preserves intensity, not proof from a previous browser frame',()=>{
 const a=createGodLighting();
 sample(a,gallery,118);
 command(a,gallery,2);sample(a,gallery,145);
 const saved=a.snapshot();assert.equal(validateGodLighting(saved),true);
 const b=createGodLighting(JSON.parse(JSON.stringify(saved)));
 assert.equal(b.setting(gallery).factor,1.36);assert.equal(b.read(gallery),null);
 assert.equal(sample(b,gallery,145),null);
 for(const bad of [{...saved,secret:'raw'},{...saved,room:{...saved.room,level:9}},{...saved,room:{...saved.room,roomId:cinema.roomId}}])assert.equal(validateGodLighting(bad),false);
});

test('GOD-T11: an accepted gallery adjustment with no effect stays unresolved across reload and can be measured again',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const start=game.indexOf('let chatAmbientTicket=');
 const code=game.slice(start,game.indexOf('const godLightPanel=',start))+';sampleGodLighting';
 let godLighting=createGodLighting(),godWorkshop=createGodWorkshop(),saved=0,bright=95,covered=false;
 const pixels=new Uint8Array(64*48*4),frame={width:64,height:48,image:{data:pixels}};
 const eyes={x:0,z:0,yaw:.4,pitch:0}, document={hidden:false}, canvas={width:64,height:48};
 document.elementFromPoint=()=>covered?{}:canvas;
 const renderNpcs=[];
 const configure=()=>runInNewContext(code,{supportsGodLighting,GALLERY_LAMPS,canvas,document,player:eyes,explore:{worldConsequences:{decorativePower:1}},innerWidth:64,innerHeight:48,
   chatAmbientMatches:()=>false,chatNpc:null,drag:false,renderNpcs,project:()=>({x:0,y:.04,w:2}),
   started:true,life:{paused:false,minute:825},moving:false,gl:null,softwareFrame:frame,
   godLightContext:()=>gallery,godLighting,godWorkshop,worldSession:{owned:true},saveLife:()=>saved++});
 let render=configure();
 const view=(t,light=bright,modal=null,zoom=1,stale=false)=>{
  for(let i=0;i<pixels.length;i+=4)pixels.set([light,light,light,255],i);
  const setting=godLighting.setting(gallery);
  if(!stale)frame.godLight=setting.factor;
  render(t,setting,{eye:[0,1.6,0],daylight:.65,vp:[],modal,zoom});
 };
 const adjust=level=>{
  assert.equal(command(godLighting,gallery,level).changed,true);
  godWorkshop.record({kind:'lumiere',target:gallery.roomId,venue:'galerie',reason:'adjusted',minute:825});
 };
 view(0);
 adjust(2);
 assert.equal(command(godLighting,cinema,2).reason,'unsupported');
 assert.equal(godLighting.setting(cinema).factor,1);
 document.hidden=true;view(1,145);document.hidden=false;
 eyes.yaw=.8;view(2,145);eyes.yaw=.4;
 covered=true;view(3,145);covered=false;
 view(4,145,{});
 renderNpcs.push({x:0,z:2});view(5,145);renderNpcs.pop();
 view(5.4,145,null,1.7); // Same camera position, different lens.
 frame.godLight=1;view(5.8,145,null,1,true); // Readback is still from the old setting.
 assert.equal(godLighting.read(gallery).state,'applied');
 view(6.2);view(7);
 assert.equal(godWorkshop.list()[0].reason,'adjusted');
 assert.equal(godWorkshop.list()[0].proof,null);
 view(8);
 assert.equal(godLighting.read(gallery).state,'no-effect');
 assert.equal(godWorkshop.list()[0].reason,'no_difference');
 assert.equal(godWorkshop.list()[0].proof,null);assert.equal(saved,1);
 godLighting=createGodLighting(JSON.parse(JSON.stringify(godLighting.snapshot())));
 godWorkshop=createGodWorkshop(JSON.parse(JSON.stringify(godWorkshop.snapshot())));
 render=configure();
 assert.equal(godLighting.setting(gallery).level,2);assert.equal(godLighting.read(gallery),null);
 assert.equal(godWorkshop.list()[0].proof,null);
 view(9);adjust(0);view(10,62);
 assert.equal(godWorkshop.list()[0].proof,'light_pixels');assert.equal(saved,2);
 assert.equal(godLighting.energyReport(),null,'dimming is not the calibration');
 adjust(2);view(11,145);
 assert.deepEqual(godLighting.energyReport().after,{reserve:94,lighting:4,heat:2});
 assert.equal(saved,3);
 view(12,145);
 assert.equal(saved,3,'the next rendered frame is not a second receipt');
});


test('CAS-08 gallery analogue: wait before engine acknowledgement and reject stale or duplicate frames',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const js=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const code=js.slice(js.indexOf('function applyGodLightRequest('),js.indexOf('let lastGodLightSample='));
 const light=createGodLighting(),workshop=createGodWorkshop();
 let ctx=gallery, saves=0, access=true;
 const document={hidden:false}, life={paused:false,minute:825}, worldSession={owned:true};
 const tick=runInNewContext(code+';applyGodLightRequest',{
  godLightContext:()=>ctx,godLighting:light,godWorkshop:workshop,saveLife:()=>saves++,
  document,life,worldSession,started:true,explore:{escortAuthorized:()=>access},chatAmbientTicket:null,chatAmbientMatches:()=>false
 });
 sample(light,gallery,90);
 const up=request(light,gallery,2);
 assert.equal(up.state,'awaiting');assert.equal(light.read(gallery).state,'awaiting');
 assert.equal(light.setting(gallery).factor,1);assert.equal(light.snapshot().room,null);
 assert.equal(request(light,gallery,0).reason,'await-engine');
 assert.equal(ack(light,cinema,up),null);
 assert.equal(ack(light,gallery,up,{revision:up.revision-1}),null);
 assert.equal(sample(light,gallery,155,{revision:up.revision}),null);
 life.paused=true;tick();life.paused=false;
 document.hidden=true;tick();document.hidden=false;
 worldSession.owned=false;tick();worldSession.owned=true;
 access=false;tick();access=true;
 assert.equal(saves,0);assert.equal(workshop.list().length,0);
 tick();
 assert.equal(light.setting(gallery).factor,1.36);assert.equal(light.read(gallery).state,'applied');
 assert.equal(workshop.list()[0].proof,null);
 assert.equal(ack(light,gallery,up),null);
 tick();assert.equal(saves,1);assert.equal(workshop.list()[0].count,1);
 assert.equal(sample(light,gallery,130).state,'verified');
 const down=request(light,gallery,0);assert.equal(down.state,'awaiting');
 ctx=cinema;tick();ctx=gallery;tick();
 assert.equal(ack(light,gallery,down),null);
 assert.equal(light.setting(gallery).factor,1.36);
 assert.equal(saves,1);
 const replacement=request(light,gallery,0);
 assert.equal(replacement.revision,down.revision);
 assert.notEqual(replacement.commandId,down.commandId);
 assert.equal(ack(light,gallery,down),null);
 assert.equal(light.setting(gallery).level,2);
 tick();assert.equal(light.setting(gallery).level,0);
 assert.equal(saves,2);
});

test('CAS-09: a repeated frame and an expired baseline cannot close the gallery case',()=>{
 const light=createGodLighting();
 sample(light,gallery,95,{time:1});
 command(light,gallery,2);
 assert.equal(sample(light,gallery,95,{time:2}),null);
 assert.equal(sample(light,gallery,140,{time:2}),null);
 assert.equal(sample(light,gallery,140,{time:37}),null);
 assert.equal(light.read(gallery).state,'applied');
});

test('CAS-10: real gallery draw calls isolate each light and stale restoration cannot override a newer preference',()=>{
 const light=createGodLighting();
 const sampleMeshes=(state=light,ctx=gallery)=>{
  const cells=[];drawGalleryLamps(state,ctx,(...args)=>cells.push(args));return cells;
 };
 const read=(lampId)=>light.lampSetting({...gallery,lampId});
 const change=(lampId,level,temporary=false,overrides={})=>{
  const before=read(lampId);
  return light.setLamp({...gallery,lampId,level,temporary,expectedRevision:before.revision,expectedSessionId:before.sessionId,permitted:true,...overrides});
 };
 const baseline=sampleMeshes();
 assert.equal(baseline.length,6);
 assert.ok(baseline.slice(0,3).every(p=>p[0]<0));assert.ok(baseline.slice(3).every(p=>p[0]>0));
 assert.equal(sampleMeshes(light,cinema).length,0);
 const originalRight=change('right',0,true);
 const trial=change('left',2,true);
 assert.equal(read('left').preference,1);
 assert.notDeepEqual(sampleMeshes().slice(0,3),baseline.slice(0,3));
 assert.notDeepEqual(sampleMeshes().slice(3),baseline.slice(3));
 const currentRight=sampleMeshes().slice(3);
 const saved=change('left',0);
 assert.equal(saved.revision,1);assert.equal(saved.sessionId,null);
 assert.deepEqual(sampleMeshes().slice(3),currentRight);
 assert.equal(read('right').sessionId,originalRight.sessionId);
 assert.equal(light.endLampSession({...gallery,lampId:'left',permitted:true,sessionId:trial.sessionId,expectedRevision:0}),null);
 assert.equal(read('left').level,0);
 assert.equal(change('left',2,false,{expectedRevision:0,expectedSessionId:trial.sessionId}),null);
 assert.equal(change('left',2,false,{permitted:false}),null);
 assert.equal(light.setting(gallery).factor,1);
 const snapshot=JSON.parse(JSON.stringify(light.snapshot()));
 assert.equal(validateGodLighting(snapshot),true);
 assert.equal(validateGodLighting({...snapshot,lamps:{...snapshot.lamps,rows:[snapshot.lamps.rows[0],snapshot.lamps.rows[0]]}}),false);
 assert.equal(validateGodLighting({...snapshot,lamps:{...snapshot.lamps,roomId:cinema.roomId}}),false);
 const reload=createGodLighting(snapshot);
 assert.deepEqual(sampleMeshes(reload).slice(0,3),sampleMeshes().slice(0,3));
 assert.deepEqual(sampleMeshes(reload).slice(3),baseline.slice(3));
 light.departure(cinema);
 assert.equal(read('right').sessionId,null);assert.equal(read('right').level,1);assert.equal(read('left').level,0);
 const again=change('left',2,true);
 assert.notEqual(again.sessionId,trial.sessionId);
 assert.equal(light.endLampSession({...gallery,lampId:'left',permitted:true,sessionId:again.sessionId,expectedRevision:1}).level,0);
});

test('CAS-10: the real gallery surfaces brighten locally without changing the other side, in the compatibility rasterizer',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createInteriorRoom}=await import('../interiors.mjs');
 const {surfaceMaterialModulation}=await import('../public/surface-materials.js');
 const {gallerySurfaceLight,galleryLightPowers}=await import('../public/god-lighting.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const cut=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)));
 const raster=new Function('room','surfaceMaterialModulation','gallerySurfaceLight','powers',
  'let vertices=[];'+cut('const vert=','const solid=')+cut('function multiply(','let player=')+cut('function project(','function drawAtmosphere(')+`
   const width=640,height=400,eye=[0,1.68,-3],vp=matrix(eye,0,.04,width/height);
   const pixels=new Uint32Array(width*height),depth=new Float32Array(pixels.length);
   room.draw({box,cylinder,sphere});softwareRoomLight=1;softwareGalleryPower=powers;
   drawSoftwareMesh(vertices,vp,eye,true,pixels,depth,width,height);
   return [-1.15,1.15].map(x=>[-.41,0,.41].map(dx=>{
    const p=project(vp,x+dx,1.94,-9.086),i=Math.floor((.5-p.y*.5)*height)*width+Math.floor((p.x*.5+.5)*width);
    if(!(depth[i]>0))throw Error('no visible surface');
    const color=pixels[i];
    return .2126*(color&255)+.7152*((color>>>8)&255)+.0722*((color>>>16)&255);
   }));
  `);
 const room=createInteriorRoom({id:'building-9',label:'Galerie',h:36,floorCount:7,venueIds:['galerie'],apartmentIds:[]},{type:'venue',venueId:'galerie'});
 const gl=createGodLighting(),set=(lampId,level)=>gl.setLamp({...gallery,lampId,level,expectedRevision:gl.lampSetting({...gallery,lampId}).revision,expectedSessionId:null,permitted:true});
 const render=()=>raster(room,surfaceMaterialModulation,gallerySurfaceLight,galleryLightPowers(gl,gallery));
 set('left',0);set('right',0);
 const low=render();set('left',2);
 const left=render();
 assert.ok(left[0].every((v,i)=>v>low[0][i]+8),JSON.stringify({low,left}));
 assert.deepEqual(left[1],low[1]);
 set('right',2);
 const both=render();
 assert.ok(both[1].every((v,i)=>v>low[1][i]+8));
 assert.deepEqual(both[0],left[0]);
 for(const p of [[0,1.9,-9.086,1],[1.15,1.94,-4,1],[1.15,1.94,-9.086,-1]])
  assert.deepEqual(gallerySurfaceLight(...p,[.98,.98]),[0,0,0]);
});

test('CAS-10: independent pixel evidence requires comparable pixels on both panels and the same lamp states',async()=>{
 const {createGalleryLampEvidence}=await import('../public/god-lighting.js');
 const model=createGodLighting(),witness=createGalleryLampEvidence(model);
 const same=[[90,90,90],[105,105,105]],up=[[108,109,110],same[1]],both=[up[0],[115,117,125]];
 const frame=(time,pixels=same,opts={})=>witness.observe({...gallery,mode:'compatibility',viewKey:'1|2|3',time,pixels,...opts});
 const set=(lampId,level,time,temporary=false)=>{
  const ctx={...gallery,lampId},before=model.lampSetting(ctx);
  assert.ok(model.setLamp({...ctx,permitted:true,level,temporary,expectedRevision:before.revision,expectedSessionId:before.sessionId}));
  return witness.changed(ctx,{before,time});
 };
 frame(1);
 assert.equal(set('left',2,2).outcome,'awaiting');
 assert.deepEqual(frame(3,both),[]);
 assert.deepEqual(frame(4,up,{viewKey:'2|3|4'}),[]);
 assert.deepEqual(frame(5,up,{mode:'webgl'}),[]);
 assert.equal(frame(6,up)[0].outcome,'visible');
 assert.equal(witness.read({...gallery,lampId:'right'}),null);
 assert.equal(set('right',0,7,true).outcome,'awaiting');
 assert.equal(witness.read({...gallery,lampId:'left'}),null);
 assert.deepEqual(frame(8,up),[]);
 assert.deepEqual(frame(8,up),[]);
 assert.deepEqual(frame(9,up),[]);
 assert.equal(frame(10,up)[0].outcome,'unchanged');
 witness.departure(cinema);
 assert.equal(witness.read({...gallery,lampId:'right'}),null);
 assert.equal(set('right',2,11).outcome,'no-reference');
 frame(12,up);
 set('left',0,13);
 set('right',0,14);
 assert.deepEqual(frame(15,same),[]);
 assert.notEqual(witness.read({...gallery,lampId:'left'})?.outcome,'visible');
});

test('CAS-10 dialogue recognizes one explicit request and leaves ambiguous requests untouched',()=>{
 assert.deepEqual(galleryLampIntent('Peux-tu baisser la lumière bleue pour la séance ?'),{kind:'offer',lampId:'right',level:0,temporary:true});
 assert.deepEqual(galleryLampIntent('Monte la lampe à gauche stp'),{kind:'offer',lampId:'left',level:2,temporary:false});
 assert.deepEqual(galleryLampIntent('Règle la lampe orange au niveau normal.'),{kind:'offer',lampId:'left',level:1,temporary:false});
 assert.deepEqual(galleryLampIntent('Augmente la lumière'),{kind:'clarify'});
 assert.deepEqual(galleryLampIntent('Baisse la lampe gauche et la droite'),{kind:'clarify'});
 assert.deepEqual(galleryLampIntent('Règle la lampe orange au niveau faible ou fort'),{kind:'clarify'});
 for(const q of ['Pourquoi tu baisses la lampe bleue ?', 'Ne baisse pas la lampe bleue', 'La lampe bleue est forte', 'Je suis à droite du cinéma'])assert.equal(galleryLampIntent(q),null,q);
});
test('CAS-10 dialogue awaits confirmation, exact room and current revision; evidence is independent',()=>{
 const m=createGodLighting(),proof=createGalleryLampEvidence(m),l={...gallery,lampId:'left'},r={...gallery,lampId:'right'};
 const req=galleryLampIntent('Peux-tu monter la lampe orange pour voir ?');
 const offer=offerGalleryLamp(m,gallery,req);
 const old=m.lampSetting(l),neighbour=m.lampSetting(r),save=m.snapshot();
 const frame=(time,pixels)=>proof.observe({...gallery,mode:'compatibility',viewKey:'fixed:1',time,pixels});
 assert.equal(offerGalleryLamp(m,cinema,req),null);
 assert.deepEqual(m.snapshot(),save);
 frame(1,[[90,90,90],[95,95,95]]);
 assert.equal(confirmGalleryLamp(m,{...gallery,permitted:false},offer),null);
 assert.equal(confirmGalleryLamp(m,{...cinema,permitted:true},offer),null);
 assert.equal(confirmGalleryLamp(m,{...gallery,roomId:'building-10:venue:galerie',permitted:true},offer),null);
 assert.deepEqual(m.lampSetting(l),old);
 const applied=confirmGalleryLamp(m,{...gallery,permitted:true},offer);
 assert.deepEqual(applied.before,old);
 assert.equal(applied.after.level,2);
 assert.deepEqual(m.lampSetting(r),neighbour);
 assert.deepEqual(m.snapshot(),save);
 assert.equal(confirmGalleryLamp(m,{...gallery,permitted:true},offer),null);
 assert.equal(proof.changed(l,{before:applied.before,time:2}).outcome,'awaiting');
 assert.deepEqual(frame(3,[[110,110,110],[101,101,101]]),[]);
 assert.equal(frame(4,[[110,110,110],[95,95,95]])[0].outcome,'visible');
 const competing=offerGalleryLamp(m,gallery,galleryLampIntent('Baisse la lampe orange'));
 m.setLamp({...l,level:2,expectedRevision:applied.after.revision,expectedSessionId:applied.after.sessionId,permitted:true});
 assert.equal(confirmGalleryLamp(m,{...gallery,permitted:true},competing),null);
 assert.equal(m.lampSetting(l).preference,2);
 assert.deepEqual(m.lampSetting(r),neighbour);
});

test('CAS-10 actual chat UI offers one action and never announces rendered proof at confirmation',()=>{
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 function harness(){
  const m=createGodLighting(),w=createGalleryLampEvidence(m),resident={id:'diego'};
  const ctx={godLightContext:()=>gallery,supportsGodLighting,residentWithinReach:()=>true,galleryLampIntent,offerGalleryLamp,
   confirmGalleryLamp,godLighting:m,chatLampOffer:null,chatLampObservation:null,chatNpc:resident,GALLERY_LAMPS,
   GOD_LIGHTING_LEVELS:['Faible','Normale','Forte'],life:{paused:false},document:{hidden:false},worldSession:{owned:true},
   explore:{escortAuthorized:()=>true},performance:{now:()=>2000},toast:t=>notices.push(t),closeChat:()=>{ctx.chatNpc=null;},
   recordResidentLine:(_n,_t,line)=>notices.push(line),galleryLampChanged:(c,before)=>w.changed(c,{before,time:2}),
   actionButton:(textContent,onclick)=>({textContent,onclick,isConnected:true,remove(){this.isConnected=false;}}),
   $:()=>host};
  const host={rows:[],append(c){this.rows.push(c);}},notices=[];
  const handle=runInNewContext(source.slice(source.indexOf('function handleGalleryLampDialogue('),source.indexOf('async function sendMessage('))+'; handleGalleryLampDialogue',ctx);
  return {m,w,ctx,host,notices,say:q=>handle(resident,q)};
 }
 const {m,w,ctx,host,notices,say}=harness(),r={...gallery,lampId:'right'};
 w.observe({...gallery,time:1,mode:'compatibility',viewKey:'fixed:1',pixels:[[90,90,90],[100,100,100]]});
 assert.equal(say('Baisse la lampe bleue pour voir'),true);
 assert.equal(m.lampSetting(r).level,1);
 const obsolete=host.rows[0];
 assert.equal(say('Baisse la lampe bleue pour la séance'),true);
 obsolete.onclick();
 assert.equal(m.lampSetting(r).level,1);
 ctx.worldSession.owned=false;
 host.rows[1].onclick();
 assert.equal(m.lampSetting(r).level,1);
 assert.equal(ctx.chatNpc.id,'diego');
 ctx.worldSession.owned=true;
 assert.equal(say('Baisse la lampe bleue pour voir'),true);
 host.rows[2].onclick();
 assert.equal(m.lampSetting(r).level,0);
 assert.equal(m.lampSetting(r).preference,1);
 assert.equal(ctx.chatNpc,null);
 assert.equal(w.read(r).outcome,'awaiting');
 assert.match(notices.at(-1),/pour vérifier l’effet/);
 assert.ok(notices.every(t=>!/Effet mesuré/.test(t)));
});

test('CAS-08 chat and real scene acknowledgement preserve pending, applied and proof as distinct states',()=>{
 const js=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const code=js.slice(js.indexOf('let chatAmbientTicket='),js.indexOf('let lastGodLightSample='))+
  js.slice(js.indexOf('function chatAmbientMatches('),js.indexOf('function handleGalleryLampDialogue('));
 let room=gallery,allowed=true;
 const m=createGodLighting(),resident={id:'diego'},events=[];
 const host={controls:[],append(c){this.controls.push(c);}};
 const ctx={godLightContext:()=>room,godLighting:m,galleryAmbientIntent,galleryAmbientDispute,GOD_LIGHTING_LEVELS,
  supportsGodLighting,chatNpc:resident,residentWithinReach:()=>true,chatLampOffer:null,
  started:true,document:{hidden:false},life:{minute:875,paused:false},worldSession:{owned:true},
  explore:{escortAuthorized:()=>allowed},performance:{now:()=>2000},recordResidentLine:(_n,_q,a)=>events.push(a),
  $:()=>host,actionButton:(textContent,onclick)=>({textContent,onclick,isConnected:true,remove(){this.isConnected=false;}}),
  godWorkshop:{record:()=>events.push('God: adjusted')},saveLife:()=>events.push('saved'),toast:a=>events.push(a)
 };
 const {requestFromChat,tick}=runInNewContext(code+';({requestFromChat:handleGalleryAmbientDialogue,tick:applyGodLightRequest})',ctx);
 assert.equal(galleryAmbientIntent('Monte la lampe orange'),null);
 assert.deepEqual(galleryAmbientIntent('Essaie la lumière ambiante forte un instant'),{kind:'persistent-only'});
 assert.equal(requestFromChat(resident,'Peux-tu augmenter l’éclairage général ?'),true);
 const first=host.controls[0];
 assert.equal(m.read(gallery),null);
 first.onclick();first.onclick();
 const firstTicket=m.read(gallery);
 assert.equal(firstTicket.state,'awaiting');assert.match(first.textContent,/attente/i);
 assert.equal(m.setting(gallery).level,1);assert.equal(events.length,1);
 allowed=false;tick();assert.equal(first.textContent,'En attente du circuit…');
 room=cinema;tick();assert.match(first.textContent,/quitté/);
 room=gallery;allowed=true;tick();assert.equal(m.setting(gallery).level,1);
 assert.equal(requestFromChat(resident,'Peux-tu augmenter l’éclairage général ?'),true);
 const second=host.controls[1];second.onclick();first.onclick();
 const ticket=m.read(gallery);
 assert.equal(ticket.revision,firstTicket.revision);
 assert.notEqual(ticket.commandId,firstTicket.commandId);
 assert.equal(ack(m,gallery,firstTicket),null);
 assert.match(second.textContent,/attente/i);
 tick();tick();
 assert.equal(m.setting(gallery).level,2);assert.equal(m.read(gallery).state,'applied');assert.match(second.textContent,/pour vérifier/);
 assert.equal(events.filter(e=>e==='saved').length,1);
 assert.equal(m.lampSetting({...gallery,lampId:'left'}).level,1);
});

test('CAS-09 spoken report reopens the same circuit case without replaying the command or accepting late pixels',async()=>{
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const between=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
 const m=createGodLighting(),workshop=createGodWorkshop(),resident={id:'diego'},replies=[];
 let room=gallery,saves=0,allowed=true;
 const life={minute:721,paused:false},d={hidden:false};
 const ctx={godLightContext:()=>room,godLighting:m,godWorkshop:workshop,galleryAmbientDispute,galleryAmbientIntent,GOD_LIGHTING_LEVELS,
  supportsGodLighting,chatNpc:resident,residentWithinReach:()=>true,chatLampOffer:null,
  started:true,document:d,life,worldSession:{owned:true},explore:{escortAuthorized:()=>allowed},
  recordResidentLine:(_n,_q,a)=>replies.push(a),saveLife:()=>saves++};
 const run=runInNewContext('let chatAmbientTicket=null;'+between('function markGalleryAmbientDispute','const godLightPanel=')+
  between('function chatAmbientMatches','function handleGalleryLampDialogue')+
  ';({report:handleGalleryAmbientDialogue,mark:markGalleryAmbientDispute})',ctx);
 const target=gallery.roomId,phrase='Je vois pas de différence dans l’éclairage général';
 const rows=()=>workshop.list();
 assert.equal(galleryAmbientDispute('La lampe bleue a pas changé'),false);
 assert.equal(galleryAmbientDispute('Si l’éclairage général reste pareil'),false);
 assert.equal(galleryAmbientDispute(phrase),true);
 assert.equal(run.report(resident,phrase),true);assert.match(replies.at(-1),/Aucun réglage/);assert.equal(saves,0);
 sample(m,gallery,85);
 const queued=request(m,gallery,2);
 assert.equal(run.report(resident,phrase),true);assert.match(replies.at(-1),/en attente/);
 assert.ok(ack(m,gallery,queued));
 workshop.record({kind:'lumiere',target,venue:'galerie',reason:'adjusted',minute:720});
 assert.equal(sample(m,gallery,120).state,'verified');
 workshop.verify({kind:'lumiere',target,proof:'light_pixels',minute:720});
 allowed=false;run.report(resident,phrase);assert.equal(rows()[0].state,'verified');
 allowed=true;room=cinema;assert.equal(run.report(resident,phrase),false);
 room=gallery;
 assert.equal(run.mark(gallery,queued.commandId+1),null);
 const before=m.snapshot();
 assert.equal(run.report(resident,phrase),true);assert.match(replies.at(-1),/niveau précédent : normale/);
 assert.deepEqual(m.snapshot(),before);
 assert.equal(sample(m,gallery,160),null);
 assert.equal(m.read(gallery).state,'contested');
 assert.equal(rows().length,1);
 assert.deepEqual([rows()[0].target,rows()[0].first,rows()[0].proof,rows()[0].state,rows()[0].reason],
  [target,720,null,'diagnostic','no_difference']);
 life.minute=725;assert.equal(run.report(resident,phrase),true);
 assert.equal(rows()[0].count,2);assert.equal(saves,1);
});

test('ARCH-T36: one measured calibration allocates 6 as 4+2 with no extra debit after reload',async()=>{
 const {parseSaveImport,prepareSaveExport}=await import('../public/save-transfer.js');
 let light=createGodLighting();
 assert.equal(light.energyReport(),null);
 assert.equal(command(light,cinema,2).reason,'unsupported');
 assert.equal(command(light,gallery,2,{permitted:false}).reason,'not-permitted');
 sample(light,gallery,100,{minute:820});
 command(light,gallery,2);
 assert.equal(light.energyReport(),null,'applied command has no observed destination yet');
 assert.equal(sample(light,gallery,135,{viewKey:'other:1',minute:821}),null);
 assert.equal(light.energyReport(),null);
 assert.equal(sample(light,gallery,135,{minute:822}).energyRecorded,true);
 const record=light.energyReport(),sum=x=>Object.values(x).reduce((a,b)=>a+b,0);
 assert.deepEqual(record.before,{reserve:100,lighting:0,heat:0});
 assert.deepEqual(record.after,{reserve:94,lighting:4,heat:2});
 assert.equal(sum(record.before),sum(record.after));
 assert.equal(record.proof.delta,35);assert.equal(record.proof.revision,1);
 assert.equal(sample(light,gallery,136,{minute:823}),null);
 const snapshot=light.snapshot();
 assert.equal(validateGodLighting({...snapshot,energy:{...snapshot.energy,unassigned:2}}),false);
 assert.equal(validateGodLighting({...snapshot,energy:{...snapshot.energy,revision:2}}),false);
 const save=parseSaveImport(prepareSaveExport({version:1,minute:825,residents:[{id:'hana'}],godLighting:snapshot},{exportedAt:1700000000000}).text).save;
 light=createGodLighting(save.godLighting);
 assert.deepEqual(light.energyReport(),record);
 sample(light,gallery,140,{minute:825});
 command(light,gallery,1);assert.equal(sample(light,gallery,112,{minute:826}).state,'verified');
 command(light,gallery,2);assert.equal(sample(light,gallery,145,{minute:827}).energyRecorded,undefined);
 assert.deepEqual(light.energyReport(),record);
});

test('GOD-T11: the ambient circuit lights the fitted gallery walls and floors in the real rasterizer',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createInteriorRoom}=await import('../interiors.mjs');
 const {premiumRoomPrimitives,drawPremiumCityRoom}=await import('../public/city-premium.js');
 const {surfaceMaterialModulation}=await import('../public/surface-materials.js');
 const {gallerySurfaceLight,galleryLightPowers}=await import('../public/god-lighting.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const cut=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)));
 const draw=new Function('room','premiumRoomPrimitives','drawPremiumCityRoom','surfaceMaterialModulation','gallerySurfaceLight','powers','factor',
  'let vertices=[];'+cut('const vert=','const solid=')+cut('function multiply(','let player=')+cut('function project(','function drawAtmosphere(')+`
  const width=480,height=320,eye=[0,1.68,5.4],vp=matrix(eye,0,0,width/height);
  const pixels=new Uint32Array(width*height),depth=new Float32Array(pixels.length);
  const api={box,cylinder,sphere,tri};room.draw(premiumRoomPrimitives(api,room));drawPremiumCityRoom(api,room);
  softwareRoomLight=0;softwareGalleryPower=powers;softwareGodLight=factor;
  drawSoftwareMesh(vertices,vp,eye,true,pixels,depth,width,height);
  return {pixels,depth,width,height};
  `);
 const room=createInteriorRoom({id:'building-9',label:'Galerie',h:36,floorCount:7,venueIds:['galerie'],apartmentIds:[]},{type:'venue',venueId:'galerie'});
 const state=createGodLighting();
 const set=level=>{
  const ticket=state.request({...gallery,level,permitted:true,expectedRevision:state.setting(gallery).revision});
  assert.equal(ticket.state,'awaiting');
  assert.equal(state.acknowledge({...gallery,...ticket,permitted:true}).state,'applied');
  return state.setting(gallery).factor;
 };
 const render=(powers,factor)=>draw(room,premiumRoomPrimitives,drawPremiumCityRoom,surfaceMaterialModulation,gallerySurfaceLight,powers,factor);
 const powers=galleryLightPowers(state,gallery),lo=set(0),hi=set(2),a=render(powers,lo),b=render(powers,hi);
 assert.deepEqual(b.depth,a.depth,'lighting never alters geometry');
 let changes=0;
 for(let y=103;y<245;y++)for(let x=185;x<296;x++){
  const i=y*a.width+x;
  if(a.depth[i]&&((b.pixels[i]&255)-(a.pixels[i]&255))>=8)changes++;
 }
 assert.ok(changes>4500,'the actual matte gallery surfaces should brighten, not just a small sign: '+changes);
 // With the gallery flag off, the same material contract must not spread
 // to another setting or to the theatrical introduction.
 const off0=render(null,lo),off1=render(null,hi);
 const floor=(frame)=>frame.pixels[222*frame.width+233];
 assert.equal(floor(off0),floor(off1));
});

test('GOD-T11: the gallery photo action is not passed to the dynamic mesh renderer as a story prop',async()=>{
 const {readFile}=await import('node:fs/promises');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const draw=game.slice(game.indexOf('function drawNeighbourObjects('),game.indexOf('function inspectNeighbourObject('));
 const palette=game.match(/^const storyMaterials=.*;$/m)?.[0];assert.ok(palette);
 const objects=[{id:'diego-album-gallery',x:0,z:-6.2,interactionAnchor:{x:0,y:1.8,z:-7.7},run(){}}];
 const calls=[];
 const render=new Function('cityProps','drawHouseholdObjects','neighbourObjects','player','life','box','cylinder',palette+'\n'+draw+'\nreturn drawNeighbourObjects;')(
  {draw(){}},()=>{},()=>objects,{x:0,z:0},{minute:887},(...row)=>{assert.ok(row[6]?.every(Number.isFinite),'only authored mesh records have material colors');calls.push(row);},()=>{});
 render({}, {type:'venue',venueId:'galerie'},1);
 assert.equal(calls.length,0);
 objects.push({id:'vitrine',theme:'signal',stage:1,x:0,z:-5});
 render({}, {type:'venue',venueId:'galerie'},2);
 assert.ok(calls.length>1,'ordinary visible story props still draw');
});
