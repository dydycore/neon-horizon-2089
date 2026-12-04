import test from 'node:test';
import assert from 'node:assert/strict';
import { triageGodMachine } from '../public/god-machine-triage.js';

const fixture = {venue:'garage',id:'lift-1',visible:true,inspected:true,authorized:true,
  availability:'available',bindings:[{intent:'board',id:'board_lift'}]};
const input = {venue:'garage',intent:'board',candidates:[fixture]};
const diagnose = (patch, args = {}) => triageGodMachine({...input,candidates:[{...fixture,...patch}],...args});
const first = {id:'try-1',venue:'garage',machineId:'lift-1',actionId:'board_lift',revision:19,expectedEffect:'occupant_in_cabin'};
const seen = {attemptId:'try-1',venue:'garage',machineId:'lift-1',actionId:'board_lift',
  revision:20,effect:'occupant_in_cabin',final:true,changed:true};

test('RM-04: a word does not choose between visible machines; chosen target must be present in the current venue', () => {
  const a = triageGodMachine({...input,candidates:[fixture,{...fixture,id:'lift-2'}]});
  assert.equal(a.status,'ambiguous');
  assert.equal(a.actionId,null);
  const b = triageGodMachine({...input,candidates:[fixture,{...fixture,id:'lift-2'}],selected:'lift-2'});
  assert.equal(b.machineId,'lift-2');
  assert.equal(b.actionId,'board_lift');
  assert.equal(diagnose({visible:false},{selected:'lift-1'}).status,'unknown_target');
  assert.equal(diagnose({venue:'hangar'},{selected:'lift-1'}).status,'unknown_target');
  assert.equal(triageGodMachine({...input,candidates:[fixture,{...fixture,authorized:false}]}).status,'ambiguous');
});

test('RM-05: absent, not authorized, occupied, and reserved never share a remedy or leak a control', () => {
  const scenarios = [
    [{bindings:[]},'absent','repair_binding',true],
    [{authorized:false,bindings:[]},'authorization','seek_permission',false],
    [{authorized:undefined},'authorization_unknown','check_permission',false],
    [{availability:'occupied'},'occupied','wait_for_release',false],
    [{availability:'reserved'},'reserved','wait_for_reservation',false],
    [{availability:'closed'},'closed','wait_for_opening',false],
    [{availability:'offline'},'offline','wait_for_service',false],
    [{availability:undefined},'availability_unknown','check_availability',false],
  ];
  for (const [patch,status,next,technical] of scenarios) assert.deepEqual(diagnose(patch), {
    status,next,technical,venue:'garage',machineId:'lift-1',actionId:null,target:'garage:lift-1:board',
  });
});

test('An uninspected or malformed binding cannot prove a defect; handbook names and guessed controls are ignored', () => {
  assert.equal(diagnose({inspected:false,bindings:[],manual:'E'}).status,'inspect');
  assert.equal(diagnose({bindings:[{}]}).status,'inspect');
  assert.equal(diagnose({bindings:[fixture.bindings[0],fixture.bindings[0]]}).status,'inspect');
  assert.equal(diagnose({bindings:[{intent:'sit',id:'seat_lift'}]}).status,'absent');
  assert.equal(triageGodMachine({...input,intent:'someone said board'}),null);
});
test('A matched final engine observation distinguishes success from no effect and keeps the same dossier identity', () => {
  assert.equal(diagnose({},{attempt:first}).status,'pending');
  const noEffect = diagnose({},{attempt:first,observation:{...seen,changed:false}});
  assert.equal(noEffect.status,'no_effect');
  assert.equal(noEffect.technical,true);
  const success = diagnose({},{attempt:first,observation:seen});
  assert.equal(success.status,'verified');
  assert.equal(noEffect.target,success.target);
  assert.equal(noEffect.target,diagnose({bindings:[]}).target);
});
test('An old, different, nonfinal, or unheard observation never verifies and never opens a false no-effect defect', () => {
  for (const alteration of [{venue:'hangar'},{machineId:'lift-2'},{attemptId:'try-2'},{revision:18},
      {actionId:'other'},{effect:'indicator_changed'},{final:false},{changed:'ok'}, {revision:null}]) {
    assert.equal(diagnose({},{attempt:first,observation:{...seen,...alteration}}).status,'pending');
  }
});

test('the workshop distinguishes dark and emissive vertices from the actual lamp model',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createInteriorRoom,buildInteriorCatalog}=await import('../interiors.mjs');
 const {characters}=await import('../characters.mjs');
 const {PLACES}=await import('../simulation.mjs');
 const {lampEmitterInMesh,observeWorkshopLamp}=await import('../public/god-machine-triage.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const emit=new Function('let vertices=[];'+game.slice(game.indexOf('const vert='),game.indexOf('const solid='))+'return {vertices,box,cylinder,sphere};');
 const buildings=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18)for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 const catalog=buildInteriorCatalog(buildings,characters,PLACES),building=catalog.buildings.find(x=>x.id===catalog.venueBuilding.atelier);
 const make=on=>{
  const geometry=emit(),room=createInteriorRoom(building,{type:'venue',venueId:'atelier'},characters,{objectStates:{repair_lamp:on}});
  room.draw(geometry);
  const anchor=room.hotspots.find(x=>x.objectId==='repair_lamp').emitter;
  return {room,anchor,vertices:geometry.vertices};
 };
 const dark=make(false),lit=make(true);
 assert.equal(lampEmitterInMesh(dark.vertices,dark.anchor),'dark');
 assert.equal(lampEmitterInMesh(lit.vertices,lit.anchor),'lit');
 assert.equal(lampEmitterInMesh([],lit.anchor),null);
 const before={id:'repair_lamp',venueId:'atelier',available:true,nextStep:{id:'test_lamp'}};
 const check=(sample,beforeStatus=before,result={ok:true,step:'test_lamp'})=>observeWorkshopLamp({before:beforeStatus,result,roomId:lit.room.id,sample,revision:1});
 assert.equal(check('dark').status,'no_effect');assert.equal(check(null).status,'pending');
 assert.equal(check('lit').status,'verified');
 assert.equal(check('lit',before,{ok:false,step:'test_lamp'}),null);
 assert.equal(check('lit',before,{ok:true,step:'skip_test'}),null);
 assert.equal(check('lit',{...before,completed:true},{ok:true,recheck:true}).target,check('dark').target);
});

test('real lamp witness pixels change between comparable frames, but an old or differently aimed frame proves nothing',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createInteriorRoom,buildInteriorCatalog}=await import('../interiors.mjs');
 const {characters}=await import('../characters.mjs');
 const {PLACES}=await import('../simulation.mjs');
 const {createWorkshopLampPixels}=await import('../public/god-machine-triage.js');
 const {surfaceMaterialModulation}=await import('../public/surface-materials.js');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const cut=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)));
 const actual=new Function('room','surfaceMaterialModulation','width','height',
   'let vertices=[];'+cut('const vert=','const solid=')+cut('function multiply(','let player=')+cut('function project(','function drawAtmosphere(')+`
   room.draw({box,cylinder,sphere});softwareRoomLight=1;
   const eye=[-2.5,1.68,-2.1],vp=matrix(eye,-Math.PI/2,-.285,width/height);
   const pixels=new Uint32Array(width*height),depth=new Float32Array(pixels.length);
   drawSoftwareMesh(vertices,vp,eye,true,pixels,depth,width,height);
   const lamp=room.hotspots.find(h=>h.objectId==='repair_lamp').witness;
   return [-.155,0,.155].map(d=>{
    const p=project(vp,lamp.x,lamp.y,lamp.z+d),i=Math.floor((.5-p.y*.5)*height)*width+Math.floor((p.x*.5+.5)*width);
    if(!(depth[i]>0))throw Error('no visible witness at '+i);
    const a=pixels[i];
    return .2126*(a&255)+.7152*((a>>>8)&255)+.0722*((a>>>16)&255);
   });`);
 const buildings=[];for(const side of [-1,1])for(let z=22;z>-110;z-=18)for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});
 const catalog=buildInteriorCatalog(buildings,characters,PLACES);
 const b=catalog.buildings.find(x=>x.id===catalog.venueBuilding.atelier);
 const room=on=>createInteriorRoom(b,{type:'venue',venueId:'atelier'},characters,{objectStates:{repair_lamp:on}});
 const result=alt=>actual(room(alt),surfaceMaterialModulation,768,440);
 const off=result(false),on=result(true),tester=createWorkshopLampPixels();
 const base={roomId:room(true).id,mode:'compatibility',time:20,view:'same',values:off};
 assert.equal(tester.observe(base),null);assert.equal(tester.arm(base.roomId,20.3),true);
 assert.equal(tester.observe({...base,time:20.6,view:'other',values:on},{repaired:true}),null);
 assert.deepEqual(tester.observe({...base,time:21,values:on},{repaired:true}),{roomId:base.roomId,mode:'compatibility',outcome:'visible'});
 assert.equal(tester.observe({...base,time:22,values:on},{repaired:true}),null);
 tester.observe({...base,time:50});tester.arm(base.roomId,51);
 for(const time of [51,51.3])assert.equal(tester.observe({...base,time},{repaired:true}),null);
 assert.equal(tester.observe({...base,time:51.6},{repaired:true}).outcome,'unchanged');
 tester.observe({...base,time:80});tester.clear();
 assert.equal(tester.arm(base.roomId,81),false);
});

test('workshop readback checks the real zoom and ignores obsolete room geometry before sampling pixels',async()=>{
 const {readFile}=await import('node:fs/promises'),{runInNewContext}=await import('node:vm');
 const {createWorkshopLampPixels}=await import('../public/god-machine-triage.js');
 const g=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const code=g.slice(g.indexOf('let lastLampViewportAt='),g.indexOf('function inspectWorkshopLamp('));
 const room={id:'building-3:venue:atelier',hotspots:[{objectId:'repair_lamp',x:0,z:0,witness:{x:0,y:0,z:0}}]};
 const canvas={width:64,height:48},geom=[],testFrame={geometry:geom,width:64,height:48,image:{data:new Uint8Array(64*48*4)}};
 const lampPixels=createWorkshopLampPixels(),records=[],verified=[];
 const env={explore:{current:{venueId:'atelier'},room,lampRepairRecorded:false},lampPixels,
  started:true,worldSession:{owned:true},life:{paused:false,minute:801},document:{hidden:false,elementFromPoint:()=>canvas},
  chatNpc:null,moving:false,drag:null,player:{x:1,z:0,yaw:0,pitch:0},renderNpcs:[],
  canvas,innerWidth:64,innerHeight:48,gl:null,activeGeometry:geom,softwareFrame:testFrame,project:(_v,_x,_y,z)=>({x:z,y:0,w:2}),
  godWorkshop:{list:()=>records,record:r=>records.push(r),verify:o=>verified.push(o)},saveLife(){},toast(){}};
 const fn=runInNewContext(code+';sampleWorkshopLampPixels',env);
 const draw=(time,shade,zoom=1)=>{for(let i=0;i<testFrame.image.data.length;i+=4)testFrame.image.data.set([shade,shade,shade,255],i);fn(time,[],[1,0,0],false,zoom);};
 draw(5,60);assert.ok(lampPixels.arm(room.id,5.1));env.explore.lampRepairRecorded=true;
 draw(5.5,180,1.5);assert.equal(verified.length,0);
 testFrame.geometry=[];draw(6,180);assert.equal(verified.length,0);
 testFrame.geometry=geom;draw(6.5,180);
 assert.equal(verified.length,1);assert.equal(verified[0].proof,'light_pixels');
});
