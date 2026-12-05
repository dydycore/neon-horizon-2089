import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ARRIVAL_MARK,ARRIVAL_RECORDER,ARRIVAL_TRACE,ARRIVAL_TRACE_LANDED,arrivalBeatsBetween,ARRIVAL_SPAWN,arrivalCanStand,arrivalFocus,drawArrivalRoom,moveInArrival,arrivalFxFrame,drawArrivalFx,createArrivalOpening,needsArrivalOpening} from '../public/arrival-opening.js';
import {ARRIVAL_NOTE} from '../public/survival.js';

test('a new opening requires both an equipped bag choice and the release lever, not a quest solution',()=>{
 const s=createArrivalOpening();
 for(const invalid of ['exit','power','inspect-campaign','grant-clue'])assert.equal(s.act(invalid),false);
 assert.equal(s.act('bag'),true);assert.equal(s.act('exit'),false);
 assert.equal(s.act('inspect'),true);assert.equal(s.act('power'),true);assert.equal(s.view().ready,true);
 assert.equal(s.act('exit'),true);assert.equal(s.act('exit'),false);assert.equal(s.act('bag'),false);
 assert.match(ARRIVAL_MARK,/interrompu/);
});
test('only a fresh or explicitly reset save can reach the new opening',()=>{
 assert.equal(needsArrivalOpening(null),true);
 for(const save of [undefined,{}, {exploration:{location:{type:'street'}}},{exploration:{arrivalPending:true,location:{type:'street'}}},{exploration:{arrivalPending:true,campaign:{}}}])
  assert.equal(needsArrivalOpening(save),false);
 assert.equal(needsArrivalOpening({exploration:{arrivalPending:true}}),true);
});
test('the new 3D room has real collision and the threshold opens only with both prerequisites',()=>{
 const s=createArrivalOpening(),p={x:0,z:-3.7,yaw:0};
 const walk=(frames,move)=>Array.from({length:frames},()=>moveInArrival(p,{dt:.04,...move},s.view()));
 assert.ok(walk(40,{mz:-1}).every(x=>!x));assert.ok(p.z> -4.55);
 s.act('inspect');s.act('power');
 assert.ok(walk(40,{mz:-1}).every(x=>!x),'do not leave the bag behind');
 s.act('bag');
 assert.equal(arrivalCanStand(-2.14,-1.9,s.view()),false,'no walk through bench');
 assert.equal(arrivalCanStand(1.98,-4.43,s.view()),false,'no walk through console');
 assert.equal(arrivalCanStand(2,-5.25,s.view()),false,'no crossing through the wall beside the door');
 assert.ok(walk(50,{mz:-1}).some(Boolean));assert.ok(p.z>=-6.05);
});
test('only nearby visible objects can act, and the bag and door change their meshes',()=>{
 const s=createArrivalOpening(),screen=()=>({x:0,y:0,w:1});
 assert.equal(arrivalFocus(ARRIVAL_SPAWN,s.view(),screen),null);
 const atBag={x:-2.2,z:-.8};
 assert.equal(arrivalFocus(atBag,s.view(),()=>({x:0,y:0,w:-1})),null);
 assert.equal(arrivalFocus(atBag,s.view(),screen,{pointer:{x:.9,y:.9,strict:true}}),null);
 assert.equal(arrivalFocus(atBag,s.view(),screen,{pointer:{x:0,y:0,strict:true}}).action,'bag');
 const atConsole={x:2,z:-3.24};
 assert.equal(arrivalFocus(atConsole,s.view(),screen).action,'inspect');
 const render=()=>{const calls=[];drawArrivalRoom((...args)=>calls.push(args),s.view());return calls;};
 const initial=render();s.act('inspect');
 assert.equal(arrivalFocus(atConsole,s.view(),screen).action,'power');
 s.act('power');assert.equal(render().some(([x,y,z,w])=>x===0&&w===1.82),true);
 s.act('bag');assert.equal(arrivalFocus(atBag,s.view(),screen),null);
 const opened=render();assert.ok(opened.length<initial.length);
 assert.ok(opened.some(([x,y,z,w])=>x===-1.82&&w===1.82));
});
test('game wiring uses the city 3D camera, motion and threshold; existing saves and inaccessible worlds stay protected',async()=>{
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
 assert.match(game,/if\(arrivalActive\)\{renderArrivalRoom\(ts\);return;\}/);
 assert.match(game,/if\(crossed\)void enterWorld\(true\)/);
 assert.match(game,/renderSoftware\(vp,eye,\{geometry:arrivalGeometry/);
 assert.match(game,/bind\(arrivalBuffer\);gl.drawArrays\(gl.TRIANGLES/);
 assert.match(html,/<section id="arrivalOpening"/);
 assert.doesNotMatch(html,/<dialog id="arrivalOpening"|id="arrivalExit"/);
 const start=game.indexOf('const arrivalHud='),code=game.slice(start,game.indexOf("addEventListener('keydown'",start));
 function install(stored,{allowed=true,invalid=false,qa=false,params=''}={}){
  const map=new Map(),writes=[],notices=[];
  const $=id=>{if(id==='dialog[open]')return null;if(!map.has(id))map.set(id,{dataset:{},style:{},hidden:true,setAttribute(){},append(){}});return map.get(id);};
  const query=new URLSearchParams(params),cafeTrial=qa&&query.get('cafeTrial')==='1';
  const ctx={$,stored,cafeTrial,avenuePrismPreviewPose:()=>null,query,localSaveInvalid:invalid,createArrivalOpening,needsArrivalOpening,ARRIVAL_MARK,ARRIVAL_NOTE,ARRIVAL_SPAWN,acquireWorld:async()=>allowed,
   cityObserver:{startSession(){}},cafeAurores:{load(){}},explore:{restoreLocation:()=>writes.push('location'),equipArrivalBag:()=>{writes.push('bag');return true;},arrivalCityHint:({hasBag})=>hasBag?'Premier chemin confirmé':'Sans bagage',campaignView:{loreClues:[]}},
   groundCourts:new Map(),restoreAirRoof(){},syncCitySound(){},graphics:{effects:true,sound:false,volume:0},toast:text=>notices.push(text),discoverClue(){},fx:null,gl:null,reducedMotion:false,
   refreshLifeUI(){},saveLife:()=>writes.push('save'),canvas:{focus(){}},qaMode:qa,storageAvailable:false};
  const api=new Function(...Object.keys(ctx),'let last,started=false,keys,joy,drag;'+code+'return {interactArrival,enterWorld};')(...Object.values(ctx));
  return {$,writes,notices,allow(){allowed=true;},...api};
 }
 const fresh=install(null,{params:'laboTrial=1'}),f=fresh.$;f('#start').onclick();
 assert.equal(f('#arrivalOpening').hidden,false);assert.deepEqual(fresh.writes,[]);assert.equal(await fresh.enterWorld(true),false);
 f('#arrivalRead').onclick();assert.equal(f('#arrivalPaper').hidden,true);
 for(const action of ['bag','inspect','power'])fresh.interactArrival({action});
 // Do not read before crossing: the real inventory still gets the bag.
 assert.equal(f('#arrivalPaper').hidden,true);assert.equal(await fresh.enterWorld(true),true);assert.equal(await fresh.enterWorld(true),false);
 assert.equal(f('#arrivalOpening').hidden,true);assert.deepEqual(fresh.writes,['location','bag','save']);
 assert.deepEqual(fresh.notices,['Premier chemin confirmé']);
 // EXT-96: the clue is reachable from the physical bag, never before it.
 const search=install(null),ui=search.$;
 ui('#start').onclick();
 ui('#arrivalRead').onclick();assert.equal(ui('#arrivalPaper').hidden,true);
 const atBag={x:-2.2,z:-.8},onScreen=()=>({x:0,y:0,w:1});
 const opening=createArrivalOpening();
 const realTarget=arrivalFocus(atBag,opening.view(),onScreen);
 assert.equal(realTarget.action,'bag');search.interactArrival(realTarget);
 assert.equal(ui('#arrivalRead').hidden,false);
 ui('#arrivalRead').onclick();assert.equal(ui('#arrivalPaper').hidden,false);
 assert.equal(ui('#arrivalPaper').textContent,ARRIVAL_NOTE);assert.deepEqual(search.writes,[]);
 search.interactArrival({action:'inspect'});search.interactArrival({action:'power'});
 assert.equal(await search.enterWorld(true),true);
 assert.deepEqual(search.writes,['location','bag','save']);
 const previous=install({version:1,exploration:{location:{type:'street'}}});
 previous.$('#start').onclick();await Promise.resolve();assert.deepEqual(previous.writes,['location','save']);
 const blocked=install(null,{allowed:false});blocked.$('#start').onclick();
 for(const action of ['bag','inspect','power'])blocked.interactArrival({action});
 blocked.$('#worldSessionStatus').textContent='Cet onglet a une ancienne partie en mémoire. Recharge pour reprendre la dernière sauvegarde.';
 assert.equal(await blocked.enterWorld(true),false);
 assert.equal(blocked.$('#arrivalOpening').hidden,false);assert.deepEqual(blocked.writes,[]);
 assert.match(blocked.$('#arrivalStatus').textContent,/ancienne partie/);
 assert.doesNotMatch(blocked.$('#arrivalStatus').textContent,/ouverte ailleurs/);
 // Do not reset the bag or lever on a refused acquisition. A normal
 // retry after the real blocker is lifted crosses once, not twice.
 blocked.allow();
 assert.equal(await blocked.enterWorld(true),true);
 assert.equal(await blocked.enterWorld(true),false);
 assert.deepEqual(blocked.writes,['location','bag','save']);
});
test('an arrival and a lever press have distinct visible effects; no flashing or delayed crossing in reduced motion',()=>{
 const as=(elapsed,opts={})=>arrivalFxFrame({elapsed,...opts});
 assert.equal(as(0).entry,0);
 const live=as(1);assert.equal(live.entry,1);
 assert.equal(as(5).entry,0);
 assert.equal(as(1,{reduced:true}).entry,0);
 assert.equal(as(1,{effects:false}).entry,0);
 assert.equal(as(10,{ready:true,powered:true,powerAge:0,readyAge:0}).canCross,false);
 assert.ok(as(10,{ready:true,powered:true,powerAge:.4,readyAge:.4}).surge>.8);
 assert.equal(as(11,{ready:true,powered:true,powerAge:1,readyAge:1}).canCross,true);
 assert.equal(as(11,{ready:true,powered:true,powerAge:0,readyAge:0,reduced:true}).canCross,true);
 const render=frame=>{const calls=[];drawArrivalFx((...args)=>calls.push(args),frame);return calls;};
 assert.ok(render(live).length>render(as(5)).length+20);
 assert.ok(render(live).every(row=>row.slice(0,6).every(Number.isFinite)));
});
test('the passage instrument is inspectable, fits the existing narrative evidence and does not reveal the closing decision',async()=>{
 const campaign=await readFile(new URL('../campaign.mjs',import.meta.url),'utf8');
 assert.match(campaign,/Trois traits sont gravés à côté : celui du milieu est interrompu/);
 assert.match(campaign,/La signature d’arrivée correspond à l’ouverture du prototype pendant le redémarrage/);
 assert.match(ARRIVAL_RECORDER,/Origine.*vide/);
 assert.doesNotMatch(ARRIVAL_RECORDER,/prototype|retour|2089|époque/i);
 const state=createArrivalOpening().view();
 assert.equal(arrivalFocus({x:-1.91,z:-3.4},state,(_x,_y,z)=>({x:0,y:0,w:z< -3.4?1:-1})).action,'recorder');
 assert.deepEqual(state,{seen:false,bag:false,powered:false,finished:false,ready:false});
});
test('the actual compatibility rasterizer shows an in-room change at the spawn on desktop and narrow screens',async()=>{
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
 const {surfaceMaterialModulation,arrivalCeramicPool}=await import('../public/surface-materials.js');
 const sample=new Function('room','effect','surfaceMaterialModulation','arrivalCeramicPool','spawn','state','arrivalFrame','width','height',
  'let vertices=[];'+cut('const vert=','function cylinder(')+cut('function multiply(','let player=')+cut('function project(','function drawAtmosphere(')+`
  softwareRoomLight=.85;softwareGodLight=arrivalFrame.light;
  const eye=[spawn.x,1.67,spawn.z],vp=matrix(eye,spawn.yaw,spawn.pitch,width/height);
  const pixels=new Uint32Array(width*height),depth=new Float32Array(pixels.length);
  room(box,state,{animated:true,triangle:tri});drawSoftwareMesh(vertices,vp,eye,true,pixels,depth,width,height);
  vertices=[];effect(box,arrivalFrame,tri);drawSoftwareMesh(vertices,vp,eye,true,pixels,depth,width,height,true);
  return pixels;
  `);
 const state=createArrivalOpening().view();
 for(const [w,h] of [[620,360],[360,620]]){
  const render=(effects)=>sample(drawArrivalRoom,drawArrivalFx,surfaceMaterialModulation,arrivalCeramicPool,ARRIVAL_SPAWN,state,arrivalFxFrame({elapsed:1,effects}),w,h);
  const off=render(false),on=render(true);
  assert.ok(on.filter((v,i)=>v!==off[i]).length>w*h*.25);
  assert.ok(on.filter((v,i)=>{
   const rgb=x=>[x&255,(x>>>8)&255,(x>>>16)&255];const a=rgb(v),b=rgb(off[i]);
   return a[2]-b[2]>60&&a[1]-b[1]>40;
  }).length>30,'the discharge is visibly brighter than the wall, not only a subtle global tint');
 }
});
test('arrival events are timed once; the printed witness is a physical result, not a menu or an explanation of the ending',()=>{
 const scenes=arrivalBeatsBetween(-1,3.22);
 assert.deepEqual(scenes.map(b=>b.at),[0,.75,1.8,3.15]);
 assert.deepEqual(arrivalBeatsBetween(.75,1.8).map(x=>x.at),[1.8]);
 assert.equal(arrivalBeatsBetween(1.8,1.8).length,0);
 assert.match(ARRIVAL_TRACE,/même heure.*ne se superposent pas.*resté fermé/);
 const state=createArrivalOpening().view(),eye={x:.62,z:1.1};
 const project=(_x,_y,z)=>({x:0,y:0,w:Math.abs(z-.35)<.01?1:-1});
 assert.equal(arrivalFocus(eye,state,project),null);
 assert.equal(arrivalFocus(eye,state,project,{traceLanded:true}).action,'trace');
 const paper=elapsed=>{const out=[];drawArrivalFx((...args)=>out.push(args),arrivalFxFrame({elapsed}));return out.find(([x,y,z,w])=>w===.19&&z>=.19&&x>=.60);};
 assert.equal(paper(1.7),undefined);
 assert.ok(paper(1.94)[1]>paper(ARRIVAL_TRACE_LANDED+.01)[1]);
});
test('maximalist set dressing stays away from the central route and the usable clues',()=>{
 const view=createArrivalOpening().view();
 for(let z=4.3;z>=-4.4;z-=.095)assert.ok(arrivalCanStand(0,z,view),String(z));
 assert.equal(arrivalCanStand(-4.08,-.2,view),false);
 assert.equal(arrivalCanStand(3.95,-2.22,view),false);
 assert.equal(arrivalCanStand(-2.2,-.75,view),true);
 assert.equal(arrivalCanStand(1.98,-3.3,view),true);
});
test('the premium room emits textured curved surfaces without inflating the first-person scene geometry past its budget',()=>{
 const faces=[],boxes=[];
 drawArrivalRoom((...a)=>boxes.push(a),createArrivalOpening().view(),{animated:true,triangle:(...a)=>faces.push(a)});
 assert.ok(faces.length>1000,'the curvature is geometry, not a screen overlay');
 assert.ok(faces.length+boxes.length*12<10000,'bounded on the software renderer as well');
 for(const m of [9,11,12,13])assert.ok(faces.some(f=>f[5]===m)||boxes.some(f=>f[7]===m));
 assert.ok(faces.some(f=>Math.abs(f[3][0])>.2&&Math.abs(f[3][1])>.2),'arched ceiling has diagonal normals');
 assert.ok(faces.every(f=>f.slice(0,4).every(v=>v.every(Number.isFinite))));
});

test('a visual label identifies the actual unlocking panel, never the recorder and never through the door',async()=>{
 const {arrivalConsoleGuide}=await import('../public/arrival-opening.js');
 const s=createArrivalOpening(),p=(x,y,z)=>{assert.ok(x>1&&y>1&&z<-4);return {x:.4,y:.2,w:2};};
 assert.deepEqual(arrivalConsoleGuide(s.view(),p),{left:70,top:40});
 assert.equal(arrivalConsoleGuide(s.view(),()=>({x:1.2,y:.2,w:2})),null);
 assert.equal(arrivalConsoleGuide(s.view(),()=>({x:0,y:0,w:-1})),null);
 assert.equal(s.view().powered,false);
 s.act('inspect');s.act('power');assert.equal(arrivalConsoleGuide(s.view(),p),null);
});

test('unlocking label only appears after a locked door inspect and remains a non-interactive HUD marker',async()=>{
 const {readFile}=await import('node:fs/promises');
 const [game,html,css]=await Promise.all(['game.js','index.html','style.css'].map(x=>readFile(new URL('../public/'+x,import.meta.url),'utf8')));
 assert.match(html,/<span id="arrivalConsoleGuide"[^>]*aria-hidden="true" hidden>Panneau de déverrouillage<\/span>/);
 assert.match(css,/\.arrival-console-guide\{[^}]*pointer-events:none/);
 assert.match(game,/arrivalLookForConsole=false/);
 assert.match(game,/arrivalLookForConsole=!state\.powered/);
 assert.match(game,/guide=arrivalLookForConsole&&!modal&&!openingBusy&&hit\?\.id!=='console'&&arrivalConsoleGuide/);
});

test('walk from the actual arrival spawn to the bag, locked door, lever, then cross without teleporting',async()=>{
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const line=name=>source.split('\n').find(l=>l.startsWith('function '+name+'('));
 const camera=new Function(line('multiply')+'\n'+line('matrix')+'\n'+line('project')+'\nreturn {matrix,project};')();
 const p={...ARRIVAL_SPAWN},flow=createArrivalOpening();
 const view=()=>flow.view();
 let steps=0;
 function walkTo(x,z){
  for(let tries=0;Math.hypot(x-p.x,z-p.z)>.025&&tries<180;tries++){
   const dx=x-p.x,dz=z-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
   assert.equal(moveInArrival(p,{dt:.04,mx:(dx*c+dz*s)/.138,mz:(dz*c-dx*s)/.138},view()),false);
   assert.ok(arrivalCanStand(p.x,p.z,view()));steps++;
  }
  assert.ok(Math.hypot(x-p.x,z-p.z)<=.025,'could reach '+x+', '+z);
 }
 function focus(x,y,z){
  const dx=x-p.x,dz=z-p.z,eye=[p.x,1.67,p.z];
  p.yaw=Math.atan2(dx,-dz);p.pitch=Math.atan2(y-eye[1],Math.hypot(dx,dz));
  const vp=camera.matrix(eye,p.yaw,p.pitch,16/9);
  return arrivalFocus(p,view(),(x,y,z)=>camera.project(vp,x,y,z));
 }
 walkTo(-2.2,-.8);
 assert.equal(focus(-2.2,1.12,-1.67)?.action,'bag');assert.equal(flow.act('bag'),true);
 walkTo(0,-.8);walkTo(0,-3.36);
 assert.equal(focus(0,1.18,-4.75)?.action,'door');assert.equal(flow.act('exit'),false);
 walkTo(1.98,-3.36);
 assert.equal(focus(1.98,1.43,-4.06)?.action,'inspect');assert.equal(flow.act('inspect'),true);
 assert.equal(focus(1.98,1.43,-4.06)?.action,'power');assert.equal(flow.act('power'),true);
 walkTo(0,-3.36);
 p.yaw=0;
 let crossed=false;
 for(let i=0;i<40&&!crossed;i++)crossed=moveInArrival(p,{mz:-1,dt:.04},view());
 assert.equal(crossed,true);
 assert.ok(steps>35&&p.z< -5.46);
 assert.equal(flow.act('exit'),true);assert.equal(flow.act('exit'),false);
});

test('a confirmed normal restart goes directly to the original prologue',async()=>{
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 assert.ok(game.includes('if(showArrival&&!qaMode&&stored?.exploration?.arrivalPending===true)queueMicrotask(openArrivalRoom);'));
});
