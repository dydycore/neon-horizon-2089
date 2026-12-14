import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {characters} from '../characters.mjs';
import {PLACES, createLifeSimulation} from '../simulation.mjs';
import {createCityDaybook} from '../public/city-daybook.js';
import {actualResidentWhereabouts} from '../public/resident-referrals.js';
import {createResidentEscort} from '../public/resident-escort.js';
import {residentInterior} from '../interiors.mjs';
import {INDOOR_WALK_PACE} from '../public/interior-motion.js';
import {PLAYER_HOME_UNITS,createPlayerHousing,playerStorageFor} from '../public/player-housing.js';

// Wrap only to observe the real engines. The exploration fixture still imports
// and executes the production street and room implementations unchanged.
const dataURL = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64');
function engineWrapper(path, name) {
  return dataURL(`import {${name} as create} from ${JSON.stringify(new URL(path, import.meta.url).href)};
    export const records=[];
    export function ${name}(options){
      const engine=create(options),record={engine,calls:0,last:[],input:null};records.push(record);
      return {update(input){record.calls++;record.input=input;return record.last=engine.update(input);},
        previewWalk:(...args)=>engine.previewWalk(...args),pendingEntrySnapshot:locations=>engine.pendingEntrySnapshot(locations),pendingDepartureSnapshot:locations=>engine.pendingDepartureSnapshot(locations),reset:()=>engine.reset(),phase:id=>engine.phase?.(id),ownsStreet:id=>engine.ownsStreet?.(id),
        isInTransit:id=>engine.isInTransit?.(id),get stats(){return engine.stats;}};
    }`);
}
const streetURL = engineWrapper('../public/street-transitions.js', 'createStreetTransitions');
const roomURL = engineWrapper('../public/interior-motion.js', 'createInteriorMotion');
const streetRecords = (await import(streetURL)).records, roomRecords = (await import(roomURL)).records;
let source = await readFile(new URL('../public/exploration.js', import.meta.url), 'utf8');
for (const [name, path] of Object.entries({'city-directory':'public/city-directory.js','resident-availability':'public/resident-availability.js','scene-focus':'public/scene-focus.js','street-spaces':'public/street-spaces.js','player-held-object':'public/player-held-object.js','player-luggage':'public/player-luggage.js','player-seating':'public/player-seating.js',interiors:'interiors.mjs',campaign:'campaign.mjs',models:'public/models.js',activities:'public/activities.js',relationships:'relationships.mjs',survival:'public/survival.js',experiences:'experiences.mjs','narrative-world':'narrative-world.mjs','world-consequences':'world-consequences.mjs','player-dossier':'public/player-dossier.js'})) {
  source = source.replaceAll("'/" + name + ".js'", JSON.stringify(new URL('../' + path, import.meta.url).href));
}
source = source.replaceAll("'/street-transitions.js'", JSON.stringify(streetURL)).replaceAll("'/interior-motion.js'", JSON.stringify(roomURL));
const {createExploration} = await import(dataURL(source));

class NodeStub {
  constructor(tag) { this.tagName=tag.toUpperCase();this.children=[];this.attrs={};this.dataset={};this.style={};this.open=false;this.hidden=false;this._text='';this.events={};this.classList={add(){},remove(){},toggle(){}}; }
  set textContent(s) { this._text=String(s);this.children=[]; }
  get textContent() { return this._text+this.children.map(n=>n.textContent||'').join(''); }
  append(...nodes) { for(const n of nodes){n.parent=this;this.children.push(n);} }
  replaceChildren(...nodes) { this._text='';this.children=[];this.append(...nodes); }
  after(n) { this.parent?.append(n); }
  setAttribute(k,v) { this.attrs[k]=String(v); }
  addEventListener(k,fn) { this.events[k]=fn; }
  showModal() { this.open=true; }
  focus() {}
  close() { this.open=false;this.events.close?.(); }
}
const descendants = node => [node, ...node.children.flatMap(descendants)];
function domFixture() {
  const body=new NodeStub('body'),map=new Map();
  for(const [selector,tag] of [['#hud','section'],['.objective','aside'],['.district','div'],['#mapCanvas','canvas'],['#help','dialog'],['#coords','small'],['#map','dialog']]) {
    const node=new NodeStub(tag);body.append(node);map.set(selector,node);
  }
  return {body,hidden:false,createElement:tag=>new NodeStub(tag),querySelector(sel){return map.get(sel)||this.querySelectorAll(sel)[0]||null;},querySelectorAll(sel){const nodes=descendants(body);return sel==='dialog[open]'?nodes.filter(n=>n.tagName==='DIALOG'&&n.open):sel.startsWith('#')?nodes.filter(n=>n.id===sel.slice(1)):[];}};
}
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const positions = rows => rows.map(n=>({id:n.id,x:n.x,z:n.z,heading:n.heading,motionTime:n.motionTime,motionPhase:n.motionPhase}));
function fixture(saved={},overrides={},simulationSaved=null) {
  const oldDocument=globalThis.document,document=domFixture();globalThis.document=document;
  const buildings=[];
  for(const side of [-1,1])for(let z=22;z>-110;z-=18){if(z===-32)continue;for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});}
  buildings.push({x:0,z:-115,w:16,d:13,h:64});
  const sim=createLifeSimulation(overrides.simulationCast?characters.filter(n=>overrides.simulationCast.includes(n.id)):characters,simulationSaved,1000,overrides.simulationOptions);
  if(!simulationSaved)for(const n of sim.residents)Object.assign(n,{plan:{key:'home',kind:'rest',place:'home'},route:[],walking:false,held:false});
  const clock={minute:600,speed:1,paused:false},state={frame:0,delta:0,conversation:null,saves:0},toasts=[];
  let explore,serviceReads=0;
  const host={buildings,residents:sim.residents,places:PLACES,player:{x:0,z:20,yaw:0,pitch:0},toast:text=>toasts.push(text),save:()=>state.saves++,closeChat(){state.conversation=null;},clearInput(){},getRelationship:()=>({apartmentInvited:false}),canVisitVenue:()=>false,buildGeometry:()=>[],setGeometry(){},getLifeClock:()=>clock,getPresentationFrame:()=>state.frame,getPresentationDelta:()=>state.delta,getConversationNpcId:()=>state.conversation,
    isStreetPositionSafe:(x,z)=>Number.isFinite(x)&&Number.isFinite(z)&&x>=-65&&x<=65&&z>=-105&&z<=32&&!buildings.some(b=>Math.abs(x-b.x)<b.w/2+.22&&Math.abs(z-b.z)<b.d/2+.22),
    // Match the production callback's recursive-looking lookup, without any
    // artificial shortcut that could conceal a presentation/service recursion.
    getServiceState(venueId){serviceReads++;assert.ok(serviceReads<50000,'service lookup cannot recurse');const locations=explore?.residentLocations()||{};const staff=locations.tao?.venueId===venueId?['tao']:[];return {venueId,status:staff.length?'open':'delayed',deskOpen:!!staff.length,label:staff.length?'Accueil ouvert.':'Accueil momentanément indisponible.',staffPresentIds:staff,staffBusyIds:[],alwaysAvailable:[]};}};
  Object.assign(host,overrides);
 explore=createExploration(host,saved);
  const street=streetRecords.at(-1),interior=roomRecords.at(-1),npc=id=>sim.residents.find(n=>n.id===id);
  const door=venueId=>explore.catalog.buildings.find(b=>b.id===explore.catalog.venueBuilding[venueId]).door;
  function outside(id='tao',venueId='cafe',offset=8) {
    const n=npc(id),d=door(venueId);Object.assign(n,{x:d.x-Math.sin(d.yaw)*offset,z:d.z+Math.cos(d.yaw)*offset,walking:true,route:[{x:0,z:0}],plan:{key:'work-'+venueId,kind:'work',place:venueId},held:false});return n;
  }
  function inside(id='tao',venueId='cafe') { const n=npc(id);Object.assign(n,{walking:false,route:[],plan:{key:'work-'+venueId,kind:'work',place:venueId},held:false});return n; }
  function step(delta=.05) { state.frame++;state.delta=delta;return explore.visibleResidents(); }
  function until(predicate,limit=2000) { for(let i=0;i<limit;i++){if(predicate())return i;step();}assert.ok(predicate(),'presentation reaches requested state within '+limit+' frames'); }
  return {explore,host,sim,npc,door,outside,inside,clock,state,street,interior,document,toasts,step,until,
    enter(venueId='cafe'){assert.equal(explore.enter(explore.catalog.venueBuilding[venueId],{type:'venue',venueId}),true);},
    get serviceReads(){return serviceReads;},get panel(){return document.querySelector('#exploration');},dispose(){globalThis.document=oldDocument;}};
}
function assertOwner(f,id,{offscreen=false}={}) {
  const outside=f.street.last.filter(n=>n.id===id),inside=f.explore.current?f.interior.last.filter(n=>n.id===id):[];
  assert.ok(outside.length+inside.length<=1,'one visible owner, never duplicate inside/outside bodies');
  if(!offscreen)assert.equal(outside.length+inside.length,1,'a visible owner exists');
}

test('real exploration walks street to the authored door, room station, room exit and back to canonical street',()=>{
  const f=fixture();try{
    const n=f.outside();
    f.explore.visibleResidents();f.enter();f.inside();
    const before=structuredClone(f.sim.residents),saved=structuredClone(f.explore.snapshot()),clock={...f.clock},saves=f.state.saves;
    f.until(()=>f.interior.last.some(n=>n.id==='tao'&&n.motionPhase==='active'));
    assert.equal(f.explore.residentLocations().tao.venueId,'cafe');
    assert.deepEqual(f.sim.residents,before);assert.ok(saved.pendingStreetArrivals.some(r=>r.id==='tao'));
    delete saved.pendingStreetArrivals;assert.deepEqual(f.explore.snapshot(),saved);assert.deepEqual(f.clock,clock);assert.equal(f.state.saves,saves);
    assert.ok(f.interior.last.find(n=>n.id==='tao').activityStationId);
    f.outside();
    let sawLeaving=false,previous=f.interior.last.find(n=>n.id==='tao');
    for(let frame=0;frame<1600;frame++){
      f.step();const roomActor=f.interior.last.find(n=>n.id==='tao'),streetActor=f.street.last.find(n=>n.id==='tao');
      assertOwner(f,'tao',{offscreen:!roomActor&&!streetActor});
      if(roomActor){assert.equal(streetActor,undefined);assert.equal(roomActor.motionPhase,'leaving');assert.ok(distance(roomActor,previous)<=INDOOR_WALK_PACE*.05+1e-6);previous=roomActor;sawLeaving=true;}
      if(streetActor){assert.ok(distance(previous,f.explore.room.exit)<=INDOOR_WALK_PACE*.05+1e-6);assert.ok(distance(streetActor,f.door('cafe'))<=2.1*.05+1e-6);break;}
      assert.equal(f.explore.residentLocations().tao,null);
    }
    assert.ok(sawLeaving);assert.ok(f.street.last.some(n=>n.id==='tao'));
    let previousStreet=f.street.last.find(n=>n.id==='tao');
    f.until(()=>{const actual=f.street.last.find(n=>n.id==='tao');assert.ok(distance(actual,previousStreet)<=2.1*.05+1e-6);previousStreet=actual;return f.street.engine.phase('tao')==='street';});
    assert.equal(distance(previousStreet,n),0);
  }finally{f.dispose();}
});

test('arrival never claims a room or desk early and every observed segment is bounded',()=>{
  const f=fixture();try{
    f.outside();f.explore.visibleResidents();f.enter();f.inside();
    const door=f.door('cafe');let previousStreet=f.street.last.find(n=>n.id==='tao'),previousRoom=null,sawRoomEntry=false,streetSteps=0,roomSteps=0;
    for(let frame=0;frame<1600;frame++){
      f.step();const outside=f.street.last.find(n=>n.id==='tao'),inside=f.interior.last.find(n=>n.id==='tao');assertOwner(f,'tao');
      const locations=f.explore.residentLocations();f.explore.openShop();
      if(outside){assert.equal(inside,undefined);assert.equal(locations.tao,null);assert.ok(!f.panel.textContent.includes('Présence à l’accueil : Tao'));assert.ok(distance(outside,previousStreet)<=1.55*.05+1e-6);previousStreet=outside;streetSteps++;}
      if(inside){
        if(!sawRoomEntry){assert.ok(distance(previousStreet,door)<=1.55*.05+1e-6);assert.ok(distance(inside,f.explore.room.exit)<=INDOOR_WALK_PACE*.05+1e-6);sawRoomEntry=true;}
        if(previousRoom)assert.ok(distance(inside,previousRoom)<=INDOOR_WALK_PACE*.05+1e-6);previousRoom=inside;roomSteps++;
        if(inside.motionPhase==='active'){assert.equal(locations.tao.venueId,'cafe');assert.match(f.panel.textContent,/Présence à l’accueil : Tao/);break;}
        assert.equal(locations.tao,null);assert.ok(!f.panel.textContent.includes('Présence à l’accueil : Tao'));
      }
    }
    assert.ok(streetSteps>60);assert.ok(roomSteps>10);assert.equal(previousRoom.motionPhase,'active');
  }finally{f.dispose();}
});

test('pause, hidden tabs and conversation holds freeze street and interior handoffs',()=>{
  const f=fixture();try{
    f.outside();f.explore.visibleResidents();f.enter();f.inside();f.step();
    for(const mode of ['paused','hidden','conversation']){
      const before=positions(f.street.last);if(mode==='paused')f.clock.paused=true;else if(mode==='hidden')f.document.hidden=true;else f.state.conversation='tao';
      for(let i=0;i<20;i++){f.step(.25);assert.deepEqual(positions(f.street.last),before);assert.equal(f.street.last.find(n=>n.id==='tao').walking,false);assertOwner(f,'tao');}
      f.clock.paused=false;f.document.hidden=false;f.state.conversation=null;
    }
    f.until(()=>f.interior.last.some(n=>n.id==='tao'&&n.motionPhase==='active'));f.outside();f.state.conversation='tao';
    const before=positions(f.interior.last);
    for(let i=0;i<20;i++){f.step(.25);assert.deepEqual(positions(f.interior.last),before);assert.equal(f.street.last.some(n=>n.id==='tao'),false);assert.equal(f.interior.last.find(n=>n.id==='tao').walking,false);}
    f.state.conversation=null;f.step();assert.equal(f.interior.last.find(n=>n.id==='tao').motionPhase,'leaving');
    for(const mode of ['paused','hidden']){
      const before=positions(f.interior.last);f.clock.paused=mode==='paused';f.document.hidden=mode==='hidden';
      for(let i=0;i<20;i++){f.step(.25);assert.deepEqual(positions(f.interior.last),before);assert.equal(f.interior.last.find(n=>n.id==='tao').walking,false);assert.equal(f.interior.last.find(n=>n.id==='tao').activityPose,'idle');}
      f.clock.paused=false;f.document.hidden=false;
    }
  }finally{f.dispose();}
});

test('same-frame getters, service callbacks and scene changes never double-advance either engine',()=>{
  const f=fixture();try{
    f.outside();f.explore.visibleResidents();f.inside();f.step(.2);
    const before=positions(f.street.last),calls=f.street.calls;
    for(let i=0;i<100;i++){f.explore.visibleResidents();f.explore.residentLocations();f.host.getServiceState('cafe');}
    assert.deepEqual(positions(f.street.last),before);assert.equal(f.street.calls,calls);
    f.enter();assert.equal(f.street.calls,calls);assert.deepEqual(positions(f.street.last),before);const roomCalls=f.interior.calls;
    for(let i=0;i<100;i++){f.explore.visibleResidents();f.explore.openShop();f.explore.residentLocations();}
    assert.equal(f.street.calls,calls);assert.equal(f.interior.calls,roomCalls);assert.ok(f.serviceReads<1000);
    f.explore.exit();f.explore.visibleResidents();assert.equal(f.street.calls,calls);assert.deepEqual(positions(f.street.last),before);
  }finally{f.dispose();}
});

test('changing rooms releases a departing ghost without resetting the exterior route or granting private access',()=>{
  const f=fixture();try{
    f.inside();f.enter();f.explore.visibleResidents();f.outside();f.step();
    assert.equal(f.street.engine.phase('tao'),'deferred');assert.ok(f.interior.last.some(n=>n.id==='tao'&&n.motionPhase==='leaving'));
    const catalog=f.explore.catalog,home=catalog.homeBuilding.tao;
    assert.equal(f.explore.enter(home,{type:'apartment',residentId:'tao'}),false);assert.equal(f.explore.current.venueId,'cafe');
    f.enter('bibliotheque');f.step();assert.equal(f.street.engine.ownsStreet('tao'),true);assert.ok(!f.explore.visibleResidents().some(n=>n.id==='tao'));
    const previous=f.street.last.find(n=>n.id==='tao');f.explore.exit();f.step();const next=f.explore.visibleResidents().find(n=>n.id==='tao');assert.ok(distance(previous,next)<=2.1*.05+1e-6);
    assert.ok(distance(next,f.npc('tao'))>1,'street handoff continues from door rather than reset to canonical position');
  }finally{f.dispose();}
});

test('speed 4 and very long frames stay bounded through exterior and interior movement',()=>{
  const f=fixture();try{
    f.outside();f.explore.visibleResidents();f.inside();const before=f.street.last.find(n=>n.id==='tao');f.clock.speed=4;f.step(1000);const after=f.street.last.find(n=>n.id==='tao');
    assert.ok(distance(before,after)<=1.55+1e-6);
    assert.ok(distance(before,after)>1.15&&distance(before,after)<1.55,'the one-second gait ramp still advances, but no longer jumps straight to full speed');f.enter();
    f.until(()=>f.interior.last.some(n=>n.id==='tao'));let previous=f.interior.last.find(n=>n.id==='tao');
    for(let i=0;i<20;i++){f.step(1000);const next=f.interior.last.find(n=>n.id==='tao');assert.ok(distance(previous,next)<=INDOOR_WALK_PACE+1e-6);previous=next;}
    assert.equal(previous.motionPhase,'active');
  }finally{f.dispose();}
});

test('an occupied exterior doorway keeps a completed room departure in the unseen corridor until safe',()=>{
  const f=fixture();try{
    f.inside();const blocker=f.outside('nova','cafe',0);f.state.conversation='nova';f.explore.visibleResidents();f.enter();f.state.conversation='nova';f.outside();
    f.until(()=>f.street.engine.phase('tao')==='queued-exit');
    for(let i=0;i<60;i++){
      f.step();assert.equal(f.street.engine.phase('tao'),'queued-exit');assert.equal(f.street.last.some(n=>n.id==='tao'),false);assert.equal(f.interior.last.some(n=>n.id==='tao'),false);
      assert.equal(f.explore.residentLocations().tao,null);assert.equal(f.street.last.find(n=>n.id==='nova').walking,false);
    }
    f.state.conversation=null;const d=f.door('cafe');blocker.x=d.x-Math.sin(d.yaw)*6;blocker.z=d.z+Math.cos(d.yaw)*6;
    f.until(()=>f.street.engine.ownsStreet('tao'));
    for(let i=0;i<80;i++){
      f.step();assertOwner(f,'tao');const rows=f.street.last;
      for(let j=0;j<rows.length;j++)for(const other of rows.slice(j+1))assert.ok(distance(rows[j],other)>=.645-1e-6);
    }
  }finally{f.dispose();}
});

test('opening the destination on the exact door-arrival frame starts at its room entrance',()=>{
  const f=fixture();try{
    f.outside();f.explore.visibleResidents();f.inside();f.until(()=>f.street.engine.phase('tao')==='inside');
    const calls=f.street.calls;f.enter();const actor=f.explore.visibleResidents().find(n=>n.id==='tao');
    assert.equal(f.street.calls,calls);assert.equal(actor.motionPhase,'arriving');assert.equal(distance(actor,f.explore.room.exit),0);assert.equal(f.explore.residentLocations().tao,null);
    f.until(()=>f.interior.last.find(n=>n.id==='tao')?.motionPhase==='active');
  }finally{f.dispose();}
});

test('same-frame canonical rerouting cannot materialize a resident in the new room or open its desk',()=>{
  const f=fixture();try{
    f.inside();f.explore.visibleResidents();f.inside('tao','epicerie');
    assert.equal(f.explore.residentLocations().tao,null);f.enter('epicerie');
    assert.equal(f.explore.visibleResidents().some(n=>n.id==='tao'),false);assert.equal(f.explore.residentLocations().tao,null);
    f.step();assert.equal(f.interior.last.some(n=>n.id==='tao'),false);assert.equal(f.street.engine.ownsStreet('tao'),true);
    assert.ok(distance(f.street.last.find(n=>n.id==='tao'),f.door('cafe'))<=2.1*.05+1e-6);
  }finally{f.dispose();}
});

test('old saves and fresh saves retain their schema and canonical state during presentation',()=>{
  const saved={version:1,campaign:{},visited:[],daily:{meal:2,toilet:1,rest:3,leisure:4},activities:{version:1,completed:{panier:3}}};
  for(const input of [{},saved]){
    const copy=structuredClone(input),f=fixture(input);try{
      f.outside();f.explore.visibleResidents();f.inside();const before=structuredClone(f.sim.snapshot(1000)),snapshot=structuredClone(f.explore.snapshot()),saves=f.state.saves;
      assert.ok(snapshot.pendingStreetArrivals.some(r=>r.id==='tao'));delete snapshot.pendingStreetArrivals;
      for(let i=0;i<500;i++)f.step();assert.deepEqual(f.sim.snapshot(1000),before);assert.deepEqual(f.explore.snapshot(),snapshot);assert.deepEqual(input,copy);assert.equal(f.state.saves,saves);
      assert.equal('street' in f.explore.snapshot(),false);assert.equal('motion' in f.explore.snapshot(),false);assert.equal(residentInterior(f.npc('tao'),f.explore.catalog).venueId,'cafe');
    }finally{f.dispose();}
  }
});

test('the actual fifty-resident city keeps bounded render work while routines advance at speed 4',t=>{
  const f=fixture();try{
    const live=createLifeSimulation(characters,null,1000);live.speed=4;live.advance(.01);f.host.residents=live.residents;
    Object.assign(f.clock,{minute:live.minute,speed:4});f.explore.visibleResidents();
    const pairKey=(a,b)=>[a,b].sort().join(':'),initialGaps=new Map(),remaining=new Map(),resolved=new Set();
    for(const [a,b] of f.street.engine.stats.initialOverlaps){
      const gap=distance(f.street.last.find(n=>n.id===a),f.street.last.find(n=>n.id===b));assert.ok(gap<.645);initialGaps.set(pairKey(a,b),gap);remaining.set(pairKey(a,b),gap);
    }
    const durations=[];let maxStreet=0,maxSearches=0,minGap=Infinity,observedTransitions=0,recoveryFrames=0,previous=new Map(f.street.last.map(n=>[n.id,n]));
    for(let frame=0;frame<2000;frame++){
      live.advance(.05);f.clock.minute=live.minute;const canonical=JSON.stringify(live.snapshot(1000)),start=performance.now();f.step();durations.push(performance.now()-start);
      assert.equal(JSON.stringify(live.snapshot(1000)),canonical,'presentation cannot write back into advancing canonical life');
      const rows=f.street.last,stats=f.street.engine.stats;maxStreet=Math.max(maxStreet,rows.length);maxSearches=Math.max(maxSearches,stats.lastSearches);
      assert.ok(stats.actors<=50);assert.ok(stats.lastSearches<=2);assert.ok(stats.dynamicNodes<=512);assert.equal(new Set(rows.map(n=>n.id)).size,rows.length);
      for(const n of rows){assert.ok(f.host.isStreetPositionSafe(n.x,n.z),'street copies stay outside facades');if(previous.has(n.id))assert.ok(distance(n,previous.get(n.id))<=2.1*.05*4+1e-6,'all motion, including initial separation, respects the frame speed budget');}
      previous=new Map(rows.map(n=>[n.id,n]));
      observedTransitions+=rows.filter(n=>['entering','leaving'].includes(n.streetTransitionPhase)).length;
      for(let i=0;i<rows.length;i++)for(const other of rows.slice(i+1)){
        const gap=distance(rows[i],other),key=pairKey(rows[i].id,other.id);minGap=Math.min(minGap,gap);
        if(remaining.has(key)){
          // A saved canonical overlap cannot be removed by a teleport. Only
          // the documented initial pairs may separate from that starting gap.
          assert.ok(gap>=remaining.get(key)-1e-6,'initial overlap only separates, never deepens');remaining.set(key,gap);
          if(gap>=.645-1e-6){remaining.delete(key);resolved.add(key);recoveryFrames=Math.max(recoveryFrames,frame+1);}
        }else assert.ok(gap>=.645-1e-6,'no new or recurring body overlap');
      }
      if(frame===60)assert.equal(remaining.size,0,'initial canonical overlaps resolve rather than trapping residents indefinitely');
      if(frame===900)f.enter('cafe');if(frame===1200)f.explore.exit();
    }
    durations.sort((a,b)=>a-b);assert.ok(observedTransitions>100);assert.equal(resolved.size,initialGaps.size);
    t.diagnostic(JSON.stringify({residents:50,frames:durations.length,cityMinutes:Math.round(live.minute-1100),maxStreet,maxSearches,minGap,initialOverlaps:initialGaps.size,recoveryFrames,meanMs:durations.reduce((a,b)=>a+b,0)/durations.length,p95Ms:durations[Math.floor(durations.length*.95)],maxMs:durations.at(-1)}));
  }finally{f.dispose();}
});

test('public street interactions are local, unavailable indoors, and respect existing modal blocking',()=>{
 const f=fixture();try{
  let uses=0,distanceToTablet=1;f.host.getStreetAction=()=>({label:'Consulter · Tablette test',distance:distanceToTablet,run:()=>uses++});
  Object.assign(f.host.player,{x:0,z:13});f.explore.tick(1,true);assert.match(f.document.querySelector('#sceneAction').textContent,/Consulter · Tablette test/);f.explore.interact();assert.equal(uses,1);
  distanceToTablet=3;f.explore.tick(2,true);f.explore.interact();assert.equal(uses,1,'out of range does not run');
  f.enter('cafe');distanceToTablet=1;f.explore.tick(3,true);f.explore.interact();assert.equal(uses,1,'indoor scene cannot run street tablet');
 }finally{f.dispose();}
});

test('tablet directions point to exact public venue floor without teleporting or granting private access',()=>{
 const f=fixture();try{
  const before={...f.host.player},save=structuredClone(f.explore.snapshot());
  assert.equal(f.explore.routeToVenue('hopital'),true);assert.equal(f.host.player.x,before.x);assert.equal(f.host.player.z,before.z);assert.deepEqual(f.explore.snapshot(),{...save,location:{...save.location,yaw:f.host.player.yaw}});
  f.explore.tick(1,true);const building=f.explore.catalog.buildings.find(b=>b.id===f.explore.catalog.venueBuilding.hopital);
  assert.match(f.document.querySelector('#coords').textContent,new RegExp('NIVEAU '+building.roomFloors.venues.hopital));assert.match(f.toasts.at(-1),/Hôpital/);
  assert.equal(f.explore.routeToVenue('missing-place'),false);assert.equal(f.explore.routeToVenue('club_resonance'),false);assert.equal(f.explore.current,null);
 }finally{f.dispose();}
});

test('a hallway door rings only for the actual resident and entering needs a current response plus invitation',()=>{
 const f=fixture();try{
  const n=f.npc('tao'),id=n.id,bid=f.explore.catalog.homeBuilding[id],building=f.explore.catalog.buildings.find(b=>b.id===bid),floor=building.roomFloors.apartments[id];
  let invited=false,grants=0;const rings=[],boundary=[];
  f.host.onPrivateVisitBoundary=id=>boundary.push(id);
  f.host.getRelationship=id=>({apartmentInvited:id===n.id&&invited});
  f.host.canInviteAtDoor=id=>id===n.id;
  f.host.grantDoorInvitation=id=>{assert.equal(id,n.id);grants++;invited=true;return true;};
  f.host.onObservationCue=id=>rings.push(id);
  assert.equal(f.explore.enter(bid,{type:'landing',floor}),true);
  const marker=f.explore.room.hotspots.find(p=>p.selection?.residentId===id);
  assert.ok(marker);
  Object.assign(f.host.player,{x:marker.x,z:marker.z+.94,yaw:0,pitch:0});
  f.explore.tick(3,true);f.explore.interact();
  const has=t=>descendants(f.panel).find(x=>x.tagName==='BUTTON'&&x.textContent.includes(t));
  has('Frapper').onclick();assert.match(f.panel.textContent,/Personne ne répond/);assert.equal(grants,0);
  n.plan={kind:'hygiene',place:'home'};has('Sonner').onclick();assert.match(f.panel.textContent,/ne peux pas te recevoir/);assert.equal(grants,0);
  n.plan={kind:'leisure',place:'home'};has('Frapper').onclick();assert.match(f.panel.textContent,/j’ai un moment/);
  assert.equal(grants,0);
  has('Accepter et entrer').onclick();
  assert.equal(grants,1);assert.equal(f.explore.current.residentId,id);assert.equal(f.explore.current.type,'apartment');
  assert.deepEqual(rings,['knock','doorbell','knock']);
  assert.deepEqual(boundary,[],'silence and busy are not refusals');
 }finally{f.dispose();}
});

test('the address goes to the landing, and a declined or stale offer never opens the apartment',()=>{
 const f=fixture({}, {streetFrontages:true}),oldPerformance=globalThis.performance;
 try{
  let now=5000;globalThis.performance={...oldPerformance,now:()=>now};
  const n=f.npc('ada'),id=n.id,bid=f.explore.catalog.homeBuilding[id],building=f.explore.catalog.buildings.find(b=>b.id===bid),floor=building.roomFloors.apartments[id];
  let invited=false,lookedAt=0,canInvite=false;
  const audit=createCityDaybook({residents:f.sim.residents});
  f.host.onPrivateVisitBoundary=who=>audit.recordPrivateVisitBoundary(who,f.clock.minute);
  f.host.getRelationship=who=>({apartmentInvited:who===id&&invited});
  f.host.canInviteAtDoor=who=>who===id&&canInvite;
  f.host.grantDoorInvitation=who=>{assert.equal(who,id);invited=true;return true;};
  f.host.onDoorVisit=who=>{assert.equal(who,id);assert.equal(f.explore.current.type,'apartment');lookedAt++;};
  assert.equal(f.explore.jumpToPlace('apartment:'+id),true);
  assert.equal(f.explore.current.type,'elevator');
  now+=4000;f.explore.tick(9,true);
  assert.equal(f.explore.current.type,'landing');assert.equal(f.explore.current.floor,floor);
  const marker=f.explore.room.hotspots.find(p=>p.selection?.residentId===id);
  assert.match(f.toasts.at(-1),new RegExp(String(marker.selection.doorNumber)));
  assert.equal(f.explore.enter(bid,{type:'apartment',residentId:id}),false);
  Object.assign(n,{plan:{kind:'leisure',place:'home'},energy:75,hunger:35});
  Object.assign(f.host.player,{x:marker.x,z:marker.z+.94,yaw:0,pitch:0});
  const has=t=>descendants(f.panel).find(x=>x.tagName==='BUTTON'&&x.textContent.includes(t));
  const open=at=>{f.explore.tick(at,true);f.explore.interact();};
  assert.ok(f.panel.open&&has('Frapper')&&has('Sonner'),'direct access to the door controls on arrival');
  has('Frapper').onclick();assert.equal(has('Accepter et entrer'),undefined);assert.equal(invited,false);
  const before=structuredClone(n);
  has('Sonner').onclick();assert.equal(has('Accepter et entrer'),undefined);
  assert.equal(audit.timeline({minute:f.clock.minute}).filter(r=>r.actor===id).length,1);
  assert.equal(audit.lastDoorVisit(id,f.clock.minute),null);
  assert.deepEqual(n,before,'a refusal leaves personality, schedule, money and access untouched');
  has('Voir les lieux publics').onclick();
  assert.equal(f.explore.current.type,'landing');assert.equal(invited,false);
  const publicFilter=descendants(f.panel).find(x=>x.tagName==='SELECT');
  assert.equal(publicFilter.value,'outdoor');
  assert.doesNotMatch(f.panel.textContent,/Aller au palier · Cogner/);
  f.panel.close();open(11);canInvite=true;has('Sonner').onclick();
  const obsolete=has('Accepter et entrer');has('Une autre fois').onclick();obsolete.onclick();
  assert.equal(invited,false);assert.equal(lookedAt,0);
  open(12);has('Frapper').onclick();
  n.walking=true;has('Accepter et entrer').onclick();assert.match(f.panel.textContent,/Personne ne répond/);
  assert.equal(invited,false);assert.equal(lookedAt,0);
  n.walking=false;has('Frapper').onclick();has('Accepter et entrer').onclick();
  assert.equal(invited,true);assert.equal(lookedAt,1);assert.equal(f.explore.current.residentId,id);
 }finally{globalThis.performance=oldPerformance;f.dispose();}
});

test('physical public storefront crosses both ways with one escort and no forged service',()=>{
  const escort=createResidentEscort();let f,last;
  f=fixture({},{
   streetFrontages:true,
   getEscortGoal:scene=>escort.active?.scene===scene?escort.goal:null,
   getEscortPresentation:()=>escort.active&&Object.hasOwn(escort.active,'presentationLocation')?{id:escort.active.id,location:escort.active.presentationLocation}:null,
   crossEscortDoor:({from,to,door,location})=>{
    const person=f.host.player,actor=last.find(n=>n.id==='iris');
    assert.equal(escort.cross({from,to,door,location,actor,person}),true);
   }
  });try{
    const b=f.explore.catalog.buildings.find(b=>b.storefronts?.some(v=>v.venueId==='cafe'));
    assert.ok(b);
    const {door}=b.storefronts.find(v=>v.venueId==='cafe');
    const at=d=>({x:door.x-Math.sin(door.yaw)*d,z:door.z+Math.cos(door.yaw)*d});
    const person=f.host.player;
    const n=f.npc('iris');Object.assign(n,at(2.85),{energy:70,toilet:10,hunger:20,plan:{kind:'leisure',place:'jardin'},walking:true});
    Object.assign(person,at(2.05),{yaw:door.yaw});
    last=f.step();
    assert.equal(escort.start({actor:last.find(r=>r.id==='iris'),person,kind:'follow',scene:'street'}),true);
    const session=escort.active;
    f.explore.tick(1,true);f.explore.interact();
    assert.equal(f.explore.current?.venueId,'cafe');assert.ok(session.crossing);
    assert.ok(!f.interior.last.some(r=>r.id==='iris'),'no body materializes in the destination ahead of crossing');
    let sawArrival=false;
    const next=()=>{
      last=f.step();const actor=last.find(r=>r.id==='iris');
      if(actor?.motionPhase==='arriving')sawArrival=true;
      assertOwner(f,'iris',{offscreen:true});
      assert.equal(escort.tick({actor,person,scene:f.explore.escortScene(),dt:.05}),null);
      assert.equal(escort.active,session);
      assert.equal(f.explore.residentLocations().iris,null,'the walk does not change service presence');
    };
    for(let i=0;i<300&&session.crossing;i++)next();
    assert.ok(sawArrival);assert.equal(session.crossing,null);
    const exit=f.explore.room.exit;
    Object.assign(person,{x:exit.x,z:exit.z-1.5,yaw:Math.PI});
    for(let i=0;i<120;i++)next();
    f.explore.tick(2,true);f.explore.interact();
    assert.equal(f.explore.current,null);assert.ok(session.crossing);
    for(let i=0;i<300&&session.crossing;i++)next();
    assert.equal(session.crossing,null);assert.equal(escort.active.scene,'street');
    assert.equal(escort.stop().reason,'cancelled');
    assert.equal(n.plan.kind,'leisure');
  }finally {f.dispose();}
});

test('guide actually walks to the selected café and the physical F doorway preserves the walk',()=>{
 const escort=createResidentEscort();let f,last,tries=0;
 f=fixture({},{
  streetFrontages:true,
  getEscortGoal:scene=>escort.active?.scene===scene?escort.goal:null,
  getEscortPresentation:()=>escort.active&&Object.hasOwn(escort.active,'presentationLocation')?{id:escort.active.id,location:escort.active.presentationLocation}:null,
  holdEscortDoor:()=>{tries++;return !escort.active.atDoor;},
  crossEscortDoor:link=>{
   assert.equal(escort.cross({...link,actor:last.find(n=>n.id==='iris'),person:f.host.player}),true);
  }
 });try{
  const p=f.host.player,b=f.explore.catalog.buildings.find(row=>row.storefronts?.some(v=>v.venueId==='cafe'));
  const {door}=b.storefronts.find(v=>v.venueId==='cafe');
  const pointAt=d=>({x:door.x-Math.sin(door.yaw)*d,z:door.z+Math.cos(door.yaw)*d});
  const n=f.npc('iris');Object.assign(n,pointAt(4.3),{plan:{kind:'leisure',place:'jardin'},energy:70,toilet:10,hunger:20,walking:true});
  Object.assign(p,pointAt(2.95),{yaw:door.yaw});
  last=f.step();
  const landmark=f.explore.escortStorefronts(n).find(d=>d.doorTarget.venueId==='cafe');
  assert.equal(landmark.issue,null);
  assert.ok(escort.start({actor:last.find(r=>r.id==='iris'),person:p,scene:'street',kind:'lead',landmark}));
  const session=escort.active;
  f.explore.tick(1,true);f.explore.interact();
  assert.equal(f.explore.current,null);assert.equal(tries,1);
  const run=()=>{last=f.step();assertOwner(f,'iris',{offscreen:true});
   return escort.tick({actor:last.find(n=>n.id==='iris'),person:p,scene:f.explore.escortScene(),dt:.05});};
  for(let i=0;i<120&&!session.atDoor;i++)assert.equal(run(),null);
  assert.ok(session.atDoor);
  f.explore.tick(2,true);f.explore.interact();
  assert.equal(f.explore.current?.venueId,'cafe');assert.equal(escort.active,session);
  let result=null,arrival=false;
  for(let i=0;i<400&&!result;i++){
   result=run();if(last.some(n=>n.id==='iris'&&n.motionPhase==='arriving'))arrival=true;
   assert.equal(f.explore.residentLocations().iris,null);
  }
  assert.ok(arrival);assert.equal(result?.reason,'arrived');assert.equal(escort.active,null);
 }finally{f.dispose();}
});

test('Léon’s locator distinguishes destination, actual public room, and private or airborne travel',()=>{
 let airborne=false;
 const f=fixture({}, {isResidentAirborne:id=>id==='leon'&&airborne});
 try{
  f.outside('leon','atelier');
  f.step();
  const onWay=f.explore.residentLocator('leon');
  assert.equal(onWay.kind,'street');
  assert.equal(onWay.loc,undefined,'the workshop is not claimed while he is on the way');
  assert.deepEqual(onWay.position,((({x,z})=>({x,z}))(f.street.last.find(n=>n.id==='leon'))));
  f.inside('leon','atelier');
  f.step();
  assert.notEqual(f.explore.residentLocator('leon').kind,'room','the door animation has to reach the workshop');
  f.until(()=>f.explore.residentLocator('leon').kind==='room');
  const present=f.explore.residentLocator('leon');
  assert.equal(present.loc.venueId,'atelier');
  assert.ok(present.address);
  assert.equal(f.explore.jumpToResident('leon').ok,true);
  assert.equal(f.explore.current.venueId,'atelier');
  assert.ok(f.explore.visibleResidents().some(n=>n.id==='leon'));
  airborne=true;
  assert.deepEqual(f.explore.residentLocator('leon'),{kind:'transit'});
  assert.equal(f.explore.jumpToResident('leon').ok,false);
  airborne=false;
  Object.assign(f.npc('leon'),{plan:{key:'home',kind:'rest',place:'home'},walking:false,route:[]});
  f.step();
  assert.notEqual(f.explore.residentLocator('leon').loc?.venueId,'atelier');
  f.explore.exit();
  f.until(()=>f.explore.residentLocator('leon').kind==='private');
  assert.deepEqual(f.explore.residentLocator('leon'),{kind:'private',ownHome:true});
  assert.equal(f.explore.jumpToResident('leon').ok,false);
 }finally{f.dispose();}
});

test('Léon’s directory, current journal and last sighting agree across a departure, arrival and log reload',()=>{
 const f=fixture();
 try{
  const leon=f.inside('leon','atelier'),speaker=f.inside('nova','atelier');
  f.step();
  let minute=590,day=createCityDaybook({residents:f.sim.residents});
  const presence=n=>f.explore.residentLocator(n.id,{sync:false,access:false});
  const sample=()=>day.observe({minute,residents:f.sim.residents,presence});
  const current=()=>day.report('leon',{minute,presence}).current;
  const input=()=>actualResidentWhereabouts({input:'Tu as vu Léon ?',speaker,roster:f.sim.residents,minute,
   witness:day.witnessedOther,placeName:id=>PLACES[id]?.name,canShare:id=>['atelier','boulangerie'].includes(id)});
  sample();
  assert.equal(current().place,'atelier');
  assert.equal(day.recordConversation({minute,place:'atelier',people:['nova','leon'],outcome:'complete',
   lines:[['nova','Tu testes cette horloge ?'],['leon','Oui, je vérifie le mécanisme.']]}),true);
  f.outside('leon','boulangerie');f.step();minute=591;sample();
  assert.notEqual(current().place,'boulangerie');
  assert.equal(current().destination,'boulangerie');
  assert.match(input().text,/Lucioles.*ne sais pas si cette personne y est encore/);
  f.inside('leon','boulangerie');
  f.until(()=>f.explore.residentLocator('leon').kind==='room'&&f.explore.residentLocator('leon').loc.venueId==='boulangerie');
  minute=592;sample();
  assert.equal(current().place,'boulangerie');
  assert.match(current().where,/Boulangerie/);
  assert.ok(day.report('leon',{minute,presence}).events.some(r=>r.kind==='arrive'&&r.place==='boulangerie'));
  day=createCityDaybook({residents:f.sim.residents,saved:JSON.parse(JSON.stringify(day.snapshot()))});
  assert.equal(current().place,'boulangerie');
  assert.equal(input().confidence,'seen');
  assert.match(input().text,/Lucioles.*ne sais pas si cette personne y est encore/);
  assert.deepEqual(f.explore.residentLocator(leon.id).loc.venueId,current().place);
 }finally{f.dispose();}
});

test('named garden presence is driven by the visible street position, never by an unvisited garden plan',()=>{
 const f=fixture();try{
  const n=f.outside('leon','atelier');f.step();
  n.plan={key:'east-park-visit',kind:'leisure',place:'jardin',parkPause:true,pocketPark:'east-resonance',outdoor:true};
  n.destination={x:20,z:-32};
  const view=()=>f.explore.residentLocator(n.id,{access:false});
  assert.equal(view().publicArea,undefined,'the plan alone does not put Léon in the garden');
  Object.assign(n,{x:20,z:-32,walking:false,route:[]});
  f.until(()=>view().publicArea?.id==='east-resonance');
  const day=createCityDaybook({residents:f.sim.residents});
  assert.equal(view().publicArea.label,'Jardin des résonances');
  const current=day.report('leon',{minute:601,presence:()=>view()}).current;
  assert.equal(current.where,'Jardin des résonances');
  assert.equal(current.place,'east-resonance');
 }finally{f.dispose();}
});

test('reopened exploration does not advertise Tao at the counter until he actually enters',()=>{
  const first=fixture();
  let snapshot,pose;
  try {
    first.outside();
    first.step();
    first.inside();
    first.step();
    assert.equal(first.explore.residentLocations().tao,null);
    snapshot=JSON.parse(JSON.stringify(first.explore.snapshot()));
    pose={x:first.npc('tao').x,z:first.npc('tao').z};
    assert.ok(snapshot.pendingStreetArrivals.some(r=>r.id==='tao'));
  } finally { first.dispose(); }
  const next=fixture(snapshot);
  try {
    Object.assign(next.inside(),pose);
    assert.ok(next.step().some(n=>n.id==='tao'));
    assert.equal(next.explore.residentLocations().tao,null);
    next.enter();
    assert.equal(next.explore.confirmedWorkPresence('tao','cafe'),false);
    next.until(()=>next.explore.confirmedWorkPresence('tao','cafe'));
    assert.equal(next.explore.residentLocations().tao?.venueId,'cafe');
    assert.equal(next.explore.snapshot().pendingStreetArrivals?.some(r=>r.id==='tao')||false,false);
  } finally { next.dispose(); }
});

test('rental showing takes the real elevator to a 3D apartment and does not open private homes',()=>{
 const home={id:'chez-cindy-studio',label:'Studio des Lucioles',buildingId:'building-0',floor:2,rent:6,price:48,fridge:5,cabinet:5,wardrobe:3,layoutScale:.83};
 let key=false,arrivals=0,now=5000,airborne=false;
 const f=fixture({}, {streetFrontages:true,playerHomeUnits:[home],playerHomeEnter:()=>false,
  isAirborne:()=>airborne,playerHomeStatus:id=>id===home.id?'available':null,
  playerHomeProspect:id=>id===home.id&&key,onCivicHomeEntered:id=>{assert.equal(id,home.id);arrivals++;}});
 const oldPerformance=globalThis.performance;
 try{
  globalThis.performance={...oldPerformance,now:()=>now};
  assert.equal(f.explore.visitRentalApartment(home.id),false);
  assert.equal(f.explore.indoors,false);
  key=true;
  assert.equal(f.explore.visitRentalApartment('yuna'),false);
  airborne=true;assert.equal(f.explore.visitRentalApartment(home.id),false);airborne=false;
  assert.equal(f.explore.visitRentalApartment(home.id),true);
  assert.equal(f.explore.current.type,'elevator');assert.equal(arrivals,0);
  now+=4000;f.explore.tick(9,true);
  assert.equal(f.explore.current.residentId,home.id);assert.equal(f.explore.current.floor,home.floor);assert.equal(arrivals,1);
  const lookout=f.explore.room.hotspots.find(p=>p.id==='home-loggia');
  assert.ok(lookout);assert.ok(f.explore.canMove(lookout.x,lookout.z));
  assert.ok(!f.explore.canMove(0,-f.explore.room.depth/2));
  key=false;f.explore.tick(10,true);assert.equal(f.explore.current.type,'landing');
 }finally{globalThis.performance=oldPerformance;f.dispose();}
});

test('INV02: home storage, a carried item and stale buttons stay separated after reload',()=>{
 const unit=PLAYER_HOME_UNITS[0];
 let scene;
 const bind=saved=>createPlayerHousing({saved,pay:()=>true,moveBag:(...args)=>scene.explore.moveBagItem(...args)});
 let housing=bind();
 assert.ok(housing.acquire(unit.id,'rent',600).ok);
 const controls={streetFrontages:true,playerHomeUnits:[unit],
  playerHomeEnter:id=>housing.canEnter(id,scene.clock.minute),playerHomeStatus:id=>housing.status(id,scene.clock.minute),
  playerHomeRecord:id=>housing.view(scene.clock.minute).find(u=>u.id===id),playerStorageFor,movePlayerStorage:op=>housing.move(op)};
 const choose=(f,re)=>descendants(f.panel).find(n=>n.tagName==='BUTTON'&&re.test(n.textContent));
 const placeFridge=(f,time)=>{
  f.panel.close();
  const point=f.explore.room.hotspots.find(x=>x.storageId==='fridge');
  Object.assign(f.host.player,{x:point.x*.73,z:point.z,yaw:Math.sign(point.x)*Math.PI/2,pitch:0});
  f.explore.tick(time,true);f.explore.interact();
  assert.match(f.panel.textContent,/Frigo/);
 };
 let snapshot;
 scene=fixture({survival:{version:2,credits:50,needs:{energy:65,food:35,water:65,hygiene:65,bladder:65},inventory:{banane:2,manteau:1,radio:1}}},controls);
 try{
  assert.equal(scene.explore.enter(unit.buildingId,{type:'apartment',residentId:unit.id}),true);
  scene.explore.openInventory();
  assert.match(scene.panel.textContent,/Rangements sur place/);
  assert.ok(choose(scene,/^Repérer · Frigo/));assert.ok(choose(scene,/^Repérer · Penderie/));
  choose(scene,/^Prendre en main · Banane/i).onclick();
  assert.equal(scene.explore.heldObject.id,'banane');assert.equal(scene.explore.survivalView.inventory.banane,2);
  placeFridge(scene,1);
  const put=choose(scene,/^Ranger · Banane/i);assert.ok(put,scene.panel.textContent);
  put.onclick();put.onclick();assert.equal(housing.view(600)[0].bins.fridge.banane,1);
  assert.equal(scene.explore.survivalView.inventory.banane,1);
  choose(scene,/^Ranger · Banane/i).onclick();
  const take=choose(scene,/^Reprendre · Banane/i);assert.ok(take,scene.panel.textContent);
  scene.panel.close();take.onclick();assert.equal(housing.view(600)[0].bins.fridge.banane,2);
  assert.equal(scene.explore.survivalView.inventory.banane,0);
  assert.equal(scene.explore.heldObject,null);
  scene.explore.exit();scene.explore.openInventory();take.onclick();
  assert.doesNotMatch(scene.panel.textContent,/Rangements sur place/);
  assert.equal(choose(scene,/^Manger.*Banane/i),undefined);
  snapshot={housing:housing.snapshot(),world:scene.explore.snapshot()};
 }finally{scene.dispose();}
 housing=bind(snapshot.housing);scene=fixture(snapshot.world,controls);
 try{
  assert.equal(scene.explore.survivalView.inventory.banane,0);
  assert.equal(housing.view(600)[0].bins.fridge.banane,2);
  assert.equal(scene.explore.enter(unit.buildingId,{type:'apartment',residentId:unit.id}),true);
  placeFridge(scene,1);choose(scene,/^Reprendre · Banane/i).onclick();
  assert.equal(scene.explore.survivalView.inventory.banane,1);
  assert.equal(housing.view(600)[0].bins.fridge.banane,1);
 }finally{scene.dispose();}
});

test('an old rear apartment restore keeps its scene and permission, while real hall stairs go up one level at a time',()=>{
 const config={streetFrontages:true,avenueHousing:true,groundAccess:()=>true,getRelationship:()=>({apartmentInvited:true})};
 let id,origin,moved,level;
 const f=fixture({},config);
 try{
  [id,origin]=Object.entries(f.explore.catalog.homeRelocations)[0];moved=f.explore.catalog.homeBuilding[id];
  const host=f.explore.catalog.buildings.find(b=>b.id===moved);level=host.roomFloors.apartments[id];
  assert.equal(f.explore.enter(origin,{type:'lobby'}),false,'rear blocks are not entrances');
  assert.equal(f.explore.enter(moved,{type:'lobby'}),true);
  for(let k=0;k<level;k++){
   const stair=f.explore.room.hotspots.find(h=>h.id==='avenue-stairs-1');
   assert.ok(stair);assert.ok(f.explore.canMove(stair.x,stair.z));
   Object.assign(f.host.player,{x:stair.x,z:stair.z+.56,yaw:0,pitch:0});
   f.explore.tick(5+k,true);f.explore.interact();
   assert.equal(f.explore.current.floor,k+1);
  }
  assert.ok(f.explore.room.hotspots.some(p=>p.selection?.residentId===id));
 }finally{f.dispose();}
 const old={location:{type:'apartment',residentId:id,buildingId:origin,floor:level,x:0,z:6,yaw:0,pitch:0}};
 const next=fixture(old,config);
 try{
  assert.equal(next.explore.restoreLocation(),true);
  assert.equal(next.explore.current.buildingId,moved);
  assert.equal(next.explore.room.id,origin+':apartment:'+id);
 }finally{next.dispose();}
 const locked=fixture(old,{...config,getRelationship:()=>({apartmentInvited:false})});
 try{
  assert.equal(locked.explore.restoreLocation(),false);
  assert.notEqual(locked.explore.current?.type,'apartment');
 }finally{locked.dispose();}
});

test('all six available apartments render at a unique accessible address with their own dimensions',()=>{
 const f=fixture({}, {streetFrontages:true,avenueHousing:true,playerHomeUnits:PLAYER_HOME_UNITS,
  playerHomeEnter:()=>false,playerHomeProspect:()=>false});
 try{
  const doors=new Set(),scales=new Set();
  for(const u of PLAYER_HOME_UNITS){
   const b=f.explore.catalog.buildings.find(b=>b.playerHomes?.[u.id]);
   assert.ok(b?.avenueStairs&&b.address.street==='avenue des Aurores');
   assert.ok(b.roomFloors.apartments[u.id]>0);
   doors.add(b.id+':'+b.doorNumbers.apartments[u.id]);
   scales.add(b.playerHomes[u.id].layoutScale);
   assert.equal(f.explore.enter(b.id,{type:'apartment',residentId:u.id}),false,'listing is not a key');
  }
  assert.equal(doors.size,6);assert.equal(scales.size,6);
 }finally{f.dispose();}
});

test('an offscreen Café shift must physically reach a work station before service or shift credit',()=>{
 const f=fixture({}, {cantinePreparedOnly:true});
 try {
  const worker=f.outside('tao','cafe');
  f.step();f.inside('tao','cafe');
  f.until(()=>f.street.engine.phase('tao')==='inside');
  assert.equal(f.explore.indoors,false);
  assert.equal(f.explore.confirmedWorkPresence('tao','cafe'),false,'crossing the doorway is not already working');
  assert.equal(f.explore.residentLocations().tao?.serviceMoving,true,'the offscreen service cannot advertise an available cashier early');
  const frames=f.until(()=>f.explore.confirmedWorkPresence('tao','cafe'));
  assert.ok(frames>3,'walk to the real station in the background');
  assert.equal(f.explore.residentLocations().tao?.serviceMoving,undefined);
  f.enter();
  const view=f.step().find(n=>n.id==='tao');
  assert.equal(view.motionPhase,'active');
  const station=f.explore.room.activityStations.find(s=>s.id===view.activityStationId);
  assert.ok(station?.kinds.includes('work'));
  assert.ok(distance(view,station)<.02);
  assert.equal(f.explore.confirmedWorkPresence('tao','cafe'),true,'entering with the camera does not reroute the worker');
  worker.plan={key:'end-shift',kind:'leisure',place:'cafe'};
  f.step();
  assert.equal(f.explore.confirmedWorkPresence('tao','cafe'),false);
 }finally{f.dispose();}
});

test('an offscreen Cantine receiver must reach the actual work post before accepting a delivery',()=>{
 const f=fixture({}, {cantinePreparedOnly:true,cantineLocker:true});
 try {
  f.outside('alba','cantine',7);
  f.step();f.inside('alba','cantine');
  f.until(()=>f.street.engine.phase('alba')==='inside');
  assert.equal(f.explore.indoors,false);
  assert.equal(f.explore.confirmedWorkPresence('alba','cantine'),false,'being in the doorway does not make the intake staffed');
  assert.equal(f.explore.confirmedCantineCounter('alba'),false);
  assert.ok(f.until(()=>f.explore.confirmedCantineCounter('alba'))>3);
  f.enter('cantine');
  const actor=f.step().find(n=>n.id==='alba');
  const station=f.explore.room.activityStations.find(s=>s.id===actor?.activityStationId);
  assert.equal(actor?.motionPhase,'active');
  assert.equal(station?.bowlCashier,true,'the regular receiver actually stands at the till');
  assert.ok(distance(actor,station)<.02);
 }finally{f.dispose();}
});

for(const drought of [false,true])test(drought
 ?'the same delivered Jardin fruit waits through a water outage before being cooked and actually eaten'
 :'the same grown Jardin fruit goes through Miko, the real Cantine cashier and stove, then one paid bowl',async()=>{
 const {createCityFoodChain,validateCityFoodChain}=await import('../public/city-food-chain.js');
 const {createCityInventions}=await import('../public/city-inventions.js');
 const {createCityDirector}=await import('../public/city-director.js');
 const {createCityWater}=await import('../public/city-water.js');
 const {resolveVisibleResidentActivity}=await import('../public/visible-resident-activity.js');
 const cast=['miko','iris','tao','alba','romy'],set=new Set(cast);
 const f=fixture({}, {cantinePreparedOnly:true,cantineLocker:true,simulationCast:cast,simulationOptions:{startMinute:2940,minutesPerSecond:.5,openAvenue:true,physicalCantineMeals:true,offlineCatchUp:false}});
 try{
  f.host.residents=f.sim.residents.filter(n=>set.has(n.id));
  const at=(id,venue)=>f.explore.residentLocator(id,{sync:false,access:false})?.loc?.venueId===venue;
  const garden=createCityInventions({residents:f.host.residents,saved:{version:1,projects:[{actor:'iris',recipe:'banane',minute:10,finishedAt:2890}],dreams:[]}});
  const initial=garden.objectsAt('jardin').filter(x=>x.recipe==='banane'),lot=initial[0].id;
  let chain,restored=false,steps=0,same='',activeBuyer=false,preparedSeen=false;const events=[];
  let drySince=null,rainMinute=null;
  const water=createCityWater({version:1,potable:drought?0:2,raw:0,drinks:[]},
   {rainAt:m=>m===rainMinute?0.6:0});
  const director=createCityDirector({residents:f.host.residents,separateCantineStock:true,resolveVenue:()=>({ownerId:'alba',operatorId:'alba'}),
   venueOpenAt:()=>true,requireCantineArrival:true,mealFallbackPresence:at,preparedCantine:m=>chain.menu(m).ready,settlePreparedCantine:e=>chain.paidMeal(e)});
  const cookedFrom={...director.snapshot(),stock:{...director.snapshot().stock,cantineFood:1}};
  const d=createCityDirector({residents:f.host.residents,saved:cookedFrom,separateCantineStock:true,resolveVenue:()=>({ownerId:'alba',operatorId:'alba'}),
   venueOpenAt:()=>true,requireCantineArrival:true,mealFallbackPresence:at,preparedCantine:m=>chain.menu(m).ready,settlePreparedCantine:e=>chain.paidMeal(e)});
  const start=saved=>createCityFoodChain({saved,known:id=>set.has(id),
   harvests:()=>garden.objectsAt('jardin').filter(x=>x.id===lot),withdraw:(n,id)=>garden.takeProduce('banane',n,id),
   findClerk:(id='alba')=>id==='alba'&&f.explore.confirmedCantineCounter(id)?id:null,
   onEvent:e=>events.push(e),
   operations:{pickCourier:()=> 'miko',pickCook:()=> 'tao',
    at:(id,task,source)=>!!f.explore.foodStationVisit(id,task==='collect'?source:'cantine',task),
    moved:()=>steps>=3,hasStaple:()=>d.capacityStatus().cantineFood>0,takeStaple:d.takeCantineStaple,
    hasWater:()=>water.view().potable>0,withWater:commit=>water.draw('cantine',commit)}});
  chain=start();
  const plan=(key,place,kind='work',foodDuty)=>({key,place,kind,foodDuty,advancesCraft:false,label:key,serviceInterior:true,outdoor:false});
  f.sim.installResidentDirections((n,b)=>{
   if(n.id==='alba')return plan('front-desk','cantine');
   if(n.id==='romy')return activeBuyer?plan('bowl-romy','cantine','meal'):plan('before-lunch','home','leisure');
   const duty=chain.duty(n.id);
   if(duty)return plan(duty.id+'|'+duty.task,duty.place,'work',duty.task);
   return plan('wait-'+n.id,'home','leisure');
  });
  f.sim.installDirector(d);
  const romy=f.npc('romy');romy.credits=24;romy.hunger=64;const initialHunger=romy.hunger;
  f.enter('cantine');
  let seat=null;
  for(let frame=0;frame<2000;frame++){
   f.sim.advance(.25);
   const shown=f.step(.25),m=f.sim.minute;
   const courier=f.street.last.find(n=>n.id==='miko');
   if(chain.status().some(x=>x.carrier==='miko'&&x.receivedAt===null)&&courier?.walking){
    const xy=courier.x.toFixed(2)+'|'+courier.z.toFixed(2);if(xy!==same){steps++;same=xy;}
   }
   water.advance(Math.floor(m),true);
   chain.advance({minute:m});
   const state=chain.status().find(x=>x.id===lot);
   if(state?.carrier==='miko'&&!restored){assert.equal(state.receivedAt,null);const saved=JSON.parse(JSON.stringify(chain.snapshot()));assert.ok(validateCityFoodChain(saved,id=>set.has(id)));chain=start(saved);restored=true;}
   if(drought&&chain.menu(m).shortage==='water'){
    drySince??=Math.floor(m);
    assert.equal(state.preparedAt,null);assert.equal(chain.menu(m).ready,0);
    assert.equal(d.capacityStatus().cantineFood,1);assert.equal(romy.credits,24);
    if(rainMinute===null&&m-drySince>=8)rainMinute=Math.floor(m)+1;
   }
   if(chain.menu(m).ready){preparedSeen=true;activeBuyer=true;}
   const eater=shown.find(n=>n.id==='romy');
   const activity=eater&&resolveVisibleResidentActivity(eater,{indoors:true,venueId:'cantine',stations:f.explore.room.activityStations});
   if(state?.buyerId==='romy'&&activity?.pose==='sit-eat'){seat=f.explore.room.activityStations.find(s=>s.id===eater.activityStationId);break;}
  }
  assert.ok(restored&&steps>=3&&preparedSeen,JSON.stringify({restored,steps,preparedSeen,events:events.map(e=>e.kind),job:chain.duty('miko'),menu:chain.menu(f.sim.minute),miko:f.npc('miko').plan,door:f.street.engine.phase('miko'),pos:[f.npc('miko').x,f.npc('miko').z],loc:f.explore.residentLocator('miko',{sync:false,access:false})}));
  assert.deepEqual(events.map(e=>[e.kind,e.id]),['dispatch','receive','prepare','serve'].map(k=>[k,lot]));
  assert.equal(events[1].receivedBy,'alba');assert.equal(events[2].preparedBy,'tao');assert.equal(events[3].buyerId,'romy');
  assert.ok(seat?.seatHeight);assert.ok(Number.isInteger(seat.supportCollider));
  assert.equal(garden.objectsAt('jardin').length,initial.length-1);
  assert.equal(d.capacityStatus().cantineFood,0);assert.equal(water.view().potable,1);
  if(drought){assert.ok(rainMinute>=drySince+9);assert.ok(events[2].minute>rainMinute);assert.equal(water.view().raw,0);}
  assert.ok(romy.hunger<initialHunger,'consumption lowered hunger, not just indicated by the pose');
  assert.equal(romy.credits,18);assert.equal(d.journal().filter(e=>e.npc==='romy'&&e.action==='meal').length,1);
 }finally{f.dispose();}
});

test('Iris leaves a real open empty grocery and walks home to eat what she already owns',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['iris','finn'],
  simulationOptions:{startMinute:660,minutesPerSecond:.5,openAvenue:true,physicalGrocerMeals:true,offlineCatchUp:false}});
 try{
  const actors=f.sim.residents,iris=f.npc('iris'),at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const shelf=createPlayerShopOrders({}).snapshot();
  for(const p of ['pain','soupe','fruits'])shelf.stock['epicerie:'+p]=0;
  const shop=createPlayerShopOrders({saved:shelf});
  const engine=createCityDirector({residents:actors,resolveVenue:id=>({name:id,ownerId:'finn',operatorId:'finn'}),
   venueOpenAt:()=>true,supperPlan:n=>n.id==='iris'?{kind:'meal',place:'epicerie',key:'iris-lunch',day:0}:null,
   mealFallbackPresence:(id,place)=>place==='home'?at(id)?.ownHome===true:at(id)?.kind==='room'&&at(id)?.loc?.venueId===place,
   grocerMeal:shop.groceryMeal,settleGrocerMeal:e=>shop.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute})});
  iris.credits=20;iris.hunger=69;
  f.sim.installDirector(engine);
  let inShop=false,leaving=false;
  for(let frame=0;frame<2200;frame++){
   f.sim.advance(.25);f.step(.25);
   inShop||=at('iris')?.loc?.venueId==='epicerie';
   leaving||=inShop&&iris.plan.place==='home'&&f.street.last.some(n=>n.id==='iris'&&n.walking);
   if(engine.journal().some(e=>e.npc==='iris'&&e.action==='home_meal'))break;
  }
  assert.ok(inShop&&leaving,JSON.stringify({inShop,leaving,plan:iris.plan,here:at('iris')}));
  assert.equal(at('iris').ownHome,true);
  assert.equal(engine.journal().filter(e=>e.npc==='iris'&&e.action==='home_meal').length,1);
  assert.equal(engine.snapshot().people.iris.pantry,2);
  assert.equal(iris.credits,20);
 }finally{f.dispose();}
});

for(const mode of ['usual','noBol','petit'])test(mode==='petit'
 ?'Ilan with five credits buys two portions and eats one at home'
 :mode==='noBol'?'Ilan cooks from the real basket he brought home when the open Cantine runs out'
 :'Ilan walks his paid grocery basket home and unloads only beyond the residential door',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:['ilan','finn'],
  simulationOptions:{startMinute:660,minutesPerSecond:.5,openAvenue:true,autonomousLife:true,physicalGrocerMeals:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,ilan=f.npc('ilan'),at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const shop=createPlayerShopOrders({known:id=>cast.some(n=>n.id===id),isClerkAtCounter:(venue,id)=>
    venue==='epicerie'&&id==='finn'&&f.explore.groceryCounterWitness(id)});
  const petit=mode==='petit',count=petit?2:3,creditsAfter=petit?1:9;
  let lunch=false,ready=0;
  const initial=createCityDirector({residents:cast}).snapshot();initial.people.ilan.pantry=0;
  const model=createCityDirector({residents:cast,saved:initial,resolveVenue:id=>({name:id,ownerId:'finn',operatorId:'finn'}),
   venueOpenAt:()=>true,requireCantineArrival:true,preparedCantine:()=>ready,
   supperPlan:n=>n.id!=='ilan'?null:lunch?{kind:'meal',key:'ilan-lunch',place:'cantine',day:0}:{kind:'errand',key:'ilan-courses',place:'epicerie',day:0},
   mealFallbackPresence:(id,place)=>place==='home'?at(id)?.ownHome===true:at(id)?.kind==='room'&&at(id)?.loc?.venueId===place,
   mealFallbackStaff:place=>place==='epicerie'&&f.explore.groceryCounterWitness('finn')?'finn':null,
   grocerBasket:shop.groceryBasket,settleGrocerBasket:e=>shop.takeGroceryBasket(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute,maximum:e.maximum})});
  ilan.credits=petit?5:18;ilan.hunger=45;
  f.sim.installResidentDirections(n=>n.id==='finn'?{kind:'work',key:'finn-poste',place:'epicerie',label:'Tient la caisse',advancesCraft:false,day:0}:null);
  f.sim.installDirector(model);
  f.enter('epicerie');
  let paid=false,carried=false;
  for(let frame=0;frame<2600;frame++){
   f.sim.advance(.25);f.step(.25);
   const measures=model.snapshot().people.ilan;
   paid||=measures.logistics.cargo.pantry===count;
   carried||=paid&&ilan.plan.stage==='pantry-return'&&measures.logistics.cargo.pantry===count&&
    f.street.last.some(n=>n.id==='ilan'&&n.walking);
   if(model.journal().some(e=>e.npc==='ilan'&&e.action==='delivery'))break;
  }
  assert.ok(paid&&carried,JSON.stringify({paid,carried,plan:ilan.plan,journal:model.journal().slice(0,5),finn:at('finn'),here:at('ilan')}));
  assert.equal(at('ilan').ownHome,true);
  assert.equal(model.snapshot().people.ilan.logistics.cargo.pantry,0);
  const rows=model.journal().filter(e=>e.npc==='ilan');
  assert.equal(rows.filter(e=>e.action==='pantry').length,1);
  assert.equal(rows.find(e=>e.action==='pantry')?.receipt.units,count);
  assert.equal(rows.filter(e=>e.action==='delivery').length,1);
  assert.equal(ilan.credits,creditsAfter);
  assert.equal(model.report('ilan').fridgeFood,count);
  if(mode==='usual')return;
  lunch=true;ilan.hunger=65;
  f.sim.replanResident('ilan');
  assert.equal(ilan.plan.place,'home','an empty counter should not send a resident with food to the Refuge');
  ready=1;f.sim.replanResident('ilan');
  assert.equal(ilan.plan.place,'home','one stable fallback if the counter recovers during the trip');
  for(let frame=0;frame<700;frame++){
   f.sim.advance(.25);f.step(.25);
   if(ilan.hunger<=27)break;
  }
  assert.equal(model.report('ilan').fridgeFood,count-1);
  assert.equal(model.journal().filter(e=>e.npc==='ilan'&&e.action==='home_meal').length,1);
  assert.equal(model.journal().filter(e=>e.npc==='ilan'&&e.action==='refuge').length,0);
  assert.equal(ilan.credits,creditsAfter);
  assert.ok(ilan.hunger<65);

 }finally{f.dispose();}
});

for(const [inView,expires] of [[true,false],[false,false],[true,true]])test('retail seats: '+(expires?'an expired wait costs nothing':inView?'payment and hunger wait on screen':'payment and hunger wait offscreen'),async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {resolveVisibleResidentActivity}=await import('../public/visible-resident-activity.js');
 const ids=['theo','lou','maya','sol'];
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>false,simulationCast:[...ids,'finn'],
  simulationOptions:{startMinute:790,minutesPerSecond:.3,openAvenue:true,autonomousLife:true,physicalGrocerMeals:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const shelf=createPlayerShopOrders({}).snapshot();
  for(const key of ['pain','fruits'])shelf.stock['epicerie:'+key]=0;
  shelf.stock['epicerie:soupe']=4;
  let clerkAllowed=false,leaver=null,overflow=null;
  const clerk=()=>clerkAllowed&&f.explore.groceryCounterWitness('finn');
  const shop=createPlayerShopOrders({saved:shelf,known:id=>cast.some(n=>n.id===id),isClerkAtCounter:(venue,id)=>venue==='epicerie'&&id==='finn'&&clerk()});
  const engine=createCityDirector({residents:cast,resolveVenue:id=>({name:id,ownerId:'finn',operatorId:'finn'}),
   venueOpenAt:()=>true,supperPlan:(n,b,m)=>!ids.includes(n.id)?null:
    (expires?n.id===overflow&&m>=806:n.id===leaver&&m>=810)?{kind:'rest',key:n.id+'-out',place:'home',day:0}:
    {kind:'meal',key:n.id+'-soup',place:'epicerie',day:0},
   mealFallbackPresence:(id,place)=>place==='home'?at(id)?.ownHome===true:at(id)?.kind==='room'&&at(id)?.loc?.venueId===place,
   mealFallbackStaff:place=>place==='epicerie'&&clerk()?'finn':null,
   grocerMeal:shop.groceryMeal,settleGrocerMeal:e=>shop.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute})});
  for(const id of ids){f.npc(id).credits=20;f.npc(id).hunger=76;}
  f.sim.installResidentDirections(n=>n.id==='finn'?{kind:'work',key:'finn-poste',place:'epicerie',label:'Tient la caisse',advancesCraft:false,day:0}:null);
  f.sim.installDirector(engine);
  f.sim.installPaidRetailMealSeat(f.explore.paidRetailMealSeatWitness);
  if(inView)f.enter('epicerie');
  const receipts=()=>engine.journal().filter(e=>ids.includes(e.npc)&&e.action==='meal');
  let waiting=false,servedAfterDeparture=false,leftUnserved=false,waitingHunger=null,startedEatingHunger=null,confirmedEatingAfter=false;
  for(let frame=0;frame<2400;frame++){
   f.sim.advance(.25);
   const shown=f.step(.25);
   const engineFrame=inView?null:roomRecords.findLast(r=>r.input?.room?.venueId==='epicerie');
   const rows=(inView?shown:engineFrame?.last||[]).filter(a=>ids.includes(a.id));
   const stations=(inView?f.explore.room:engineFrame?.input?.room)?.activityStations||[];
   const activities=rows.map(n=>({n,a:resolveVisibleResidentActivity(n,{indoors:true,venueId:'epicerie',stations})}));
   const eating=activities.filter(o=>o.a?.pose==='sit-eat');
   for(const {n} of eating)assert.ok(receipts().some(e=>e.npc===n.id));
   assert.equal(new Set(eating.map(o=>o.n.activityStationId)).size,eating.length);
   assert.ok(eating.length<=3);
   if(!clerkAllowed&&activities.some(o=>o.a?.label==='Attend sa portion, assis au comptoir')){
    assert.equal(receipts().length,0);waiting=true;clerkAllowed=true;
   }
   if(eating.length===3&&!overflow){
    overflow=activities.find(o=>o.n.motionPhase==='active'&&!o.n.activityStationId)?.n.id??null;
    if(overflow){leaver=eating[0].n.id;waitingHunger=f.npc(overflow).hunger;}
   }
   if(overflow&&activities.some(o=>o.n.id===overflow&&o.n.motionPhase==='active'&&!o.n.activityStationId)){
    assert.equal(f.explore.paidRetailMealSeatWitness(overflow,f.npc(overflow).plan.key,'epicerie'),false);
    assert.ok(f.npc(overflow).hunger>=waitingHunger-1e-7,'standing cannot satisfy hunger');
    assert.ok(!receipts().some(e=>e.npc===overflow),'the fourth person is not charged while standing');
    assert.equal(shop.snapshot().stock['epicerie:soupe'],1);
   }
   if(expires&&overflow&&at(overflow)?.ownHome){leftUnserved=true;break;}
   if(overflow&&eating.some(o=>o.n.id===overflow)){
    assert.equal(f.explore.paidRetailMealSeatWitness(overflow,'expired-key','epicerie'),false);
    assert.equal(f.explore.paidRetailMealSeatWitness(overflow,f.npc(overflow).plan.key,'epicerie'),true);
    startedEatingHunger??=f.npc(overflow).hunger;
    confirmedEatingAfter||=f.npc(overflow).hunger<startedEatingHunger-1;
    if(confirmedEatingAfter&&at(leaver)?.ownHome){servedAfterDeparture=true;break;}
   }
  }
  assert.ok(waiting&&overflow&&(expires?leftUnserved:servedAfterDeparture),JSON.stringify({waiting,overflow,leaver,servedAfterDeparture,receipts:receipts(),at:ids.map(id=>[id,at(id)?.loc,f.npc(id).plan?.place])}));
  assert.equal(shop.snapshot().stock['epicerie:soupe'],expires?1:0);
  assert.equal(receipts().length,expires?3:4);
  for(const id of ids){const sold=!(expires&&id===overflow);assert.equal(f.npc(id).credits,sold?16:20);assert.equal(receipts().filter(e=>e.npc===id&&e.cost===4).length,sold?1:0);}
 }finally{f.dispose();}
});

for(const {inView,terminal} of [{inView:true},{inView:false},{inView:false,terminal:true}])test('Zara eats her paid bread at normal speed '+(terminal?'offscreen through Écho while Léon is occupied':inView?'on screen':'offscreen'),async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {buildServiceCatalog,cityVenueOpenAt,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const {createCityOwnership}=await import('../public/city-ownership.js');
 const {resolveVisibleResidentActivity}=await import('../public/visible-resident-activity.js');
 const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const place='boulangerie';
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['zara','leon'],
  simulationOptions:{startMinute:958,minutesPerSecond:1/60,openAvenue:true,physicalBakeryMeals:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,zara=f.npc('zara'),at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const owner=createCityOwnership({residents:cast,serviceCatalog});
  const service=m=>getVenueServiceStatus(place,{minute:m,catalog:serviceCatalog,residents:cast,residentLocations:f.explore.residentLocations()});
  const staff=m=>terminal?null:service(m).staffPresentIds.find(id=>f.explore.confirmedWorkPresence(id,place));
  const terminalOpen=(v,m)=>v===place&&service(m).venueOpen===true;
  const shop=createPlayerShopOrders({known:id=>cast.some(n=>n.id===id),isClerkAtCounter:(v,id,m)=>v===place&&staff(m)===id,
   residentMealTerminalOpen:terminalOpen});
  const bread=shop.bakeryBread();
  assert.ok(bread.stock>0);
  const model=createCityDirector({residents:cast,resolveVenue:owner.venue,venueOpenAt:(v,m)=>cityVenueOpenAt(serviceCatalog,v,m),
   preparedShelfMealTerminal:terminal===true,retailTerminalOpen:terminalOpen,
   bakeryBread:shop.bakeryBread,settleBakeryBread:e=>shop.takeBakeryBread(e.settle,{clerk:e.clerkId,minute:e.minute}),
   mealFallbackPresence:(id,v)=>v==='home'?at(id)?.ownHome===true:at(id)?.kind==='room'&&at(id)?.loc?.venueId===v,
   mealFallbackStaff:(v,m)=>v===place?staff(m):null});
  if(terminal){
   const {createVenueBudgets}=await import('../public/venue-budgets.js');
   model.installVenueBudgets(createVenueBudgets({administrator:'echo',venues:owner.venues}));
  }
  const credits=zara.credits;
  f.sim.installDirector(model);f.sim.installPaidRetailMealSeat(f.explore.paidRetailMealSeatWitness);if(inView)f.enter(place);
  let paid=false,ate=false,lastView=null,readHunger=null;
  const receipts=()=>model.journal().filter(e=>e.npc==='zara'&&e.action==='meal');
  for(let frame=0;frame<2700;frame++){
   f.sim.advance(.25);
   const shown=f.step(.25),hiddenFrame=inView?null:roomRecords.findLast(r=>r.input?.room?.venueId===place);
   const n=(inView?shown:hiddenFrame?.last||[]).find(n=>n.id==='zara');
   if(receipts().length){paid=true;readHunger??=zara.hunger;}
   if(n){lastView=resolveVisibleResidentActivity(n,{indoors:true,venueId:place,stations:(inView?f.explore.room:hiddenFrame?.input?.room)?.activityStations||[]});
    if(lastView?.pose==='sit-eat'){assert.ok(paid);assert.equal(f.explore.paidRetailMealSeatWitness(n.id,n.plan.key,place),true);ate=true;}
   }
   if(ate&&zara.hunger<readHunger-.5)break;
  }
  assert.ok(paid,JSON.stringify({plan:zara.plan,here:at('zara'),staff:staff(f.sim.minute),receipts:receipts()}));
  assert.ok(ate,JSON.stringify({receipt:receipts(),lastView,paidKey:zara.lastMealKey,hunger:zara.hunger}));
  assert.equal(receipts().length,1);
  if(terminal)assert.equal(receipts()[0].receipt.clerkId,'echo');
  assert.equal(zara.credits,credits-bread.price);
  assert.equal(shop.bakeryBread().stock,bread.stock-1);
  assert.ok(zara.hunger<readHunger-.5);
 }finally{f.dispose();}
});

test('Zara walks home from the open bakery when no clerk arrives, without a phantom sale',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {buildServiceCatalog,cityVenueOpenAt,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const {createCityOwnership}=await import('../public/city-ownership.js');
 const {visibleResidentThought}=await import('../public/visible-resident-activity.js');
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}),place='boulangerie';
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['zara','leon'],
  simulationOptions:{startMinute:958,minutesPerSecond:1/60,openAvenue:true,physicalBakeryMeals:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,zara=f.npc('zara'),at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const owner=createCityOwnership({residents:cast,serviceCatalog:catalog});
  const staff=m=>getVenueServiceStatus(place,{minute:m,catalog,residents:cast,residentLocations:f.explore.residentLocations()}).staffPresentIds[0]||null;
  const shop=createPlayerShopOrders({known:id=>cast.some(n=>n.id===id),isClerkAtCounter:(v,id,m)=>v===place&&staff(m)===id});
  const bread=shop.bakeryBread(),credits=zara.credits;
  assert.ok(bread.stock>0&&cityVenueOpenAt(catalog,place,958));
  const model=createCityDirector({residents:cast,resolveVenue:owner.venue,venueOpenAt:(v,m)=>cityVenueOpenAt(catalog,v,m),
   bakeryBread:shop.bakeryBread,settleBakeryBread:e=>shop.takeBakeryBread(e.settle,{clerk:e.clerkId,minute:e.minute}),
   mealFallbackPresence:(id,v)=>v==='home'?at(id)?.ownHome===true:at(id)?.kind==='room'&&at(id)?.loc?.venueId===v,
   mealFallbackStaff:(v,m)=>v===place?staff(m):null});
  const originalPantry=model.snapshot().people.zara.pantry;
  f.sim.installResidentDirections(n=>n.id==='leon'?{kind:'rest',key:'clerk-absent',place:'home',day:0}:null);
  f.sim.installDirector(model);f.sim.installPaidRetailMealSeat(f.explore.paidRetailMealSeatWitness);f.enter(place);
  let firstInside=null,replanned=null,walkedHome=false,homeMeal=false;
  for(let frame=0;frame<3300;frame++){
   f.sim.advance(.25);f.step(.25);
   if(at('zara')?.loc?.venueId===place&&zara.plan.place===place)firstInside??=f.sim.minute;
   if(zara.plan.mealStaffUnavailable&&zara.plan.place==='home')replanned??=f.sim.minute;
   if(replanned&&f.street.last.find(n=>n.id==='zara'&&n.walking)){
    assert.match(visibleResidentThought({...zara,walking:true},{pose:'walk'}),/Personne ne peut me servir/);
    walkedHome=true;
   }
   homeMeal=model.journal().some(e=>e.npc==='zara'&&e.action==='home_meal');
   if(homeMeal)break;
  }
  assert.ok(firstInside!==null&&replanned-firstInside>=3.96&&walkedHome&&homeMeal,JSON.stringify({firstInside,replanned,walkedHome,homeMeal,plan:zara.plan}));
  assert.ok(at('zara').ownHome);
  assert.equal(zara.credits,credits);
  assert.equal(shop.bakeryBread().stock,bread.stock);
  assert.equal(model.snapshot().people.zara.pantry,originalPantry-1);
  assert.equal(model.journal().filter(e=>e.npc==='zara'&&e.action==='meal').length,0);
 }finally{f.dispose();}
});

test('Orion and Axel speak at their actual reciprocal grocery rendezvous',async()=>{
 const {createNeighbourLife,socialScene}=await import('../public/neighbour-life.js');
 const {createCityOutings}=await import('../public/city-outings.js');
 const {createCitySocial}=await import('../public/city-social.js');
 const {lifePlan,LIFE_PROFILES}=await import('../simulation.mjs');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const {createCityDirector}=await import('../public/city-director.js');
 const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['axel','orion'],
  simulationOptions:{startMinute:3928,minutesPerSecond:1/60,openAvenue:true,autonomousLife:true,offlineCatchUp:false}});
 try{
  const residents=f.sim.residents,at=n=>f.explore.residentLocator(n.id,{sync:false,access:false}).loc;
  const director=createCityDirector({residents,venueOpenAt:(v,m)=>cityVenueOpenAt(serviceCatalog,v,m)});
  f.sim.installDirector(director);
  const social=createCitySocial({residents,extended:true,initialNeighbours:true,groundedOnly:true,serviceCatalog});
  const outings=createCityOutings({residents,relation:social.relation,planAt:lifePlan,places:PLACES,
   motivated:true,isOpen:(v,m)=>cityVenueOpenAt(serviceCatalog,v,m)});
  const options={residents,groundedOnly:true,purposefulSpeech:true,realTime:true,allowDistantSpeech:true,
   busierPublicLife:true,social,outings,canInteract:director.canInteract,
   canNearbyTalk:(a,b)=>isPlayerGreetingSightClear({...a,y:1.54},b,f.explore.room.colliders,1.54)};
  const engine=createNeighbourLife(options);
  f.enter('epicerie');
  const room=socialScene(f.explore.current);
  const speakers=new Set();let sample=[];
  for(let i=0;i<=960;i++){
   f.sim.advance(.25);
   const time=i*.25,minute=f.sim.minute,visible=f.step(.25);
   const observer={x:0,z:3};
   if(visible.length===2)sample=visible.map(n=>({id:n.id,x:n.x,z:n.z,phase:n.motionPhase,key:n.plan.key}));
   const seen=i<40?visible.filter(n=>n.id!=='orion'):visible;
   engine.advance({time,minute,locate:at,visibleRoom:room,visibleActors:seen,observer});
   for(const l of engine.view({time,room,visible:seen,observer}))if(!l.approaching&&l.text&&l.listenerId)speakers.add(l.speakerId);
   if(i<40)assert.equal(engine.archive().rows.length,0,'two visible bodies are required');
  }
  const exchanges=archive=>archive.rows.filter(row=>row.outcome==='complete'&&row.people.includes('axel')&&row.people.includes('orion'));
  const archive=engine.archive(),[exchange]=exchanges(archive);
  assert.ok(exchange&&speakers.size===2,JSON.stringify({sample,speakers:[...speakers],archive}));
  assert.equal(exchanges(archive).length,1);
  assert.deepEqual(exchange.lines.map(([id])=>id),['axel','orion','axel','orion']);
  assert.match(exchange.lines[1][1],/balisage/);
  const restored=createNeighbourLife({...options,saved:engine.snapshot()});
  for(let i=0;i<600;i++){
   f.sim.advance(.25);
   const time=i*.25,minute=f.sim.minute,visible=f.step(.25),observer={x:0,z:3};
   restored.advance({time,minute,locate:at,visibleRoom:room,visibleActors:visible,observer});
   assert.equal(restored.view({time,room,visible,observer}).filter(l=>l.listenerId).length,0);
  }
  assert.equal(exchanges(restored.archive()).length,1);
  // The same pair can have a new topic at its next canonical calendar visit.
  const later=createNeighbourLife({...options,saved:restored.snapshot()});
  f.sim.alignClock(9690);
  for(let i=0;i<960;i++){
   f.sim.advance(.25);
   const time=i*.25,minute=f.sim.minute,visible=f.step(.25),observer={x:0,z:3};
   later.advance({time,minute,locate:at,visibleRoom:room,visibleActors:visible,observer});
   later.view({time,room,visible,observer});
  }
  const next=exchanges(later.archive());assert.equal(next.length,2);
  assert.equal(next[1].lines[0][0],'orion');
  assert.match(next[1].lines[0][1],/rouvrir une liaison/);
  assert.equal(next[1].lines.length,6);

 }finally{f.dispose();}
});

for(const [ids,place,minute,opener,theme,turns=6] of [
 [['jade','nova'],'cafe',2580,'nova',/maison des mémoires/],
 [['oscar','tao'],'place',2440,'tao',/tu rentres tout de suite/,3],
 [['ada','freya'],'bibliotheque',2580,'ada',/ancienne gare/]
])test('personal calendar exchange: '+ids.join(' and '),async()=>{
 const {createNeighbourLife,socialScene}=await import('../public/neighbour-life.js');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:ids,
  simulationOptions:{startMinute:minute,minutesPerSecond:1/60,openAvenue:true,autonomousLife:true,offlineCatchUp:false}});
 try{
  const residents=f.sim.residents,at=n=>f.explore.residentLocator(n.id,{sync:false,access:false}).loc;
  const engine=createNeighbourLife({residents,groundedOnly:true,purposefulSpeech:true,realTime:true,allowDistantSpeech:true,
   canNearbyTalk:(a,b)=>isPlayerGreetingSightClear({...a,y:1.54},b,f.explore.room.colliders,1.54)});
  f.enter(place);const room=socialScene(f.explore.current);
  let seen=[];
  for(let i=0;i<800;i++){
   f.sim.advance(.25);const time=i*.25,visible=f.step(.25),observer={x:0,z:2};seen=visible;
   engine.advance({time,minute:f.sim.minute,locate:at,visibleRoom:room,visibleActors:visible,observer});
   engine.view({time,room,visible,observer});
  }
  const rows=engine.archive().rows.filter(r=>r.outcome==='complete');
  assert.equal(rows.length,1,JSON.stringify(seen.map(n=>[n.id,n.x,n.z,n.motionPhase,n.plan.key])));
  assert.equal(rows[0].lines.length,turns);
  assert.equal(rows[0].lines[0][0],opener);
  assert.match(rows[0].lines[0][1],theme);
  assert.deepEqual(new Set(rows[0].lines.map(([id])=>id)),new Set(ids));
 }finally{f.dispose();}
});

for(const [place,worker] of [['epicerie','aisha'],['boulangerie','leon'],['gare','tao'],['jardin','hana']])test('only an occupied, grounded workstation counts as hidden work at '+place,()=>{
 const f=fixture({}, {cantinePreparedOnly:true});
 try{
  const n=f.outside(worker,place,7);
  const greenhouse=()=>{if(place==='jardin')Object.assign(n.plan,{serviceInterior:true,gardenWorkStation:'middle-left'});};
  greenhouse();f.step();f.inside(worker,place);greenhouse();
  f.until(()=>f.street.engine.phase(worker)==='inside');
  assert.equal(f.explore.current,null);
  assert.equal(f.explore.confirmedWorkPresence(worker,place),false,'entering is not working');
  const frames=f.until(()=>f.explore.confirmedWorkPresence(worker,place));
  assert.ok(frames>3,'approaches the station outside the camera view');
  f.enter(place);
  const actor=f.step().find(a=>a.id===worker);
  const station=f.explore.room.activityStations.find(s=>s.id===actor?.activityStationId);
  assert.equal(actor?.motionPhase,'active');assert.ok(station);
  assert.ok(distance(actor,station)<.02);
  n.plan={key:'end-shift',kind:'leisure',place};f.step();
  assert.equal(f.explore.confirmedWorkPresence(worker,place),false,'no stale attendance after a plan change');
 }finally{f.dispose();}
});

test('two scheduled days with an overnight rest, home project and real grocery carry stay coherent with a closed Cantine',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const start=660;
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:['ilan','finn'],
  simulationOptions:{startMinute:start,minutesPerSecond:.5,openAvenue:true,autonomousLife:true,physicalGrocerMeals:true,physicalCantineMeals:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,ilan=f.npc('ilan'),finn=f.npc('finn'),at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const pos=(id,place)=>place==='home'?at(id)?.ownHome===true:at(id)?.kind==='room'&&at(id)?.loc?.venueId===place;
  const shop=createPlayerShopOrders({known:id=>cast.some(n=>n.id===id),
   isClerkAtCounter:(venue,id)=>venue==='epicerie'&&id==='finn'&&f.explore.groceryCounterWitness(id)});
  const seed=createCityDirector({residents:cast}).snapshot();seed.people.ilan.pantry=0;
  const calendar=(n,_base,m)=>{
   const day=Math.floor(m/1440),clock=m%1440;
   if(n.id==='finn')return clock>=620&&clock<890?{day,key:'finn-shift-'+day,kind:'work',place:'epicerie',label:'Tient la caisse',serviceInterior:true}:
    {day,key:'finn-home-'+day,kind:'rest',place:'home',label:'Se repose'};
   if(clock<570||clock>=1250)return {day,key:'sleep-'+day,kind:'rest',place:'home',label:'Dort chez soi'};
   if(day===0&&clock<900)return {day,key:'grocer-'+day,kind:'errand',place:'epicerie',label:'Fait les courses du foyer à l’épicerie'};
   if(clock>=900&&clock<1050||day===1&&clock>=590&&clock<710)return {day,key:'meal-'+day+'-'+(clock<900?'matin':'midi'),kind:'meal',place:'cantine'};
   return {day,key:'personal-'+day,kind:'leisure',place:'home',stage:'personal-home',homeTask:'personal',label:'Note une question ordinaire sur la ville'};
  };
  const model=createCityDirector({residents:cast,saved:seed,resolveVenue:id=>id==='epicerie'?{operatorId:'finn',ownerId:'finn'}:null,
   requireCantineArrival:true,preparedCantine:()=>0,venueOpenAt:(id,m)=>id!=='cantine'||m<1440,supperPlan:calendar,
   mealFallbackPresence:pos,mealFallbackStaff:place=>place==='epicerie'&&f.explore.groceryCounterWitness('finn')?'finn':null,
   grocerBasket:shop.groceryBasket,settleGrocerBasket:e=>shop.takeGroceryBasket(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute,maximum:e.maximum})});
  ilan.credits=5;ilan.hunger=45;
  f.sim.installDirector(model);
  f.sim.setWorkPresence((id,p)=>id===finn.id&&p==='epicerie'&&f.explore.groceryCounterWitness(finn.id));
  f.enter('epicerie');
  let carried=false,slept=false,homeProject=false;const seen=[];
  for(let frame=0;frame<7800&&f.sim.minute<2400;frame++){
   f.sim.advance(.5);f.clock.minute=Math.floor(f.sim.minute);f.step(.5);
   carried ||= model.report('ilan').cargo.pantry===2&&ilan.walking&&ilan.plan.stage==='pantry-return';
   if(ilan.plan.kind==='rest'&&pos('ilan','home')&&f.sim.minute>=1280&&f.sim.minute<1440)
    slept ||= ilan.energy>=90;
   if(ilan.homeRoutine?.last?.task==='project'&&ilan.homeRoutine.last.minute>=start)
    homeProject ||= pos('ilan','home');
   if(frame%240===0)seen.push([Math.floor(f.sim.minute),ilan.plan.key,Math.round(ilan.energy),Math.round(ilan.hunger),model.report('ilan').fridgeFood,ilan.plan.homeTask,ilan.homeRoutine?.last?.task]);
  }
  const receipts=model.journal(),ours=receipts.filter(e=>e.npc==='ilan');
  assert.ok(carried&&slept&&homeProject,JSON.stringify({carried,slept,homeProject,seen,ours}));
  assert.ok(receipts.some(e=>e.npc==='finn'&&e.action==='wage'&&e.minute<1440));
  assert.deepEqual(ours.filter(e=>e.action==='home_meal').map(e=>Math.floor(e.minute/1440)).reverse(),[0,1]);
  assert.equal(ours.filter(e=>e.action==='refuge').length,1,'only the unsupplied third meal goes to emergency aid');
  assert.ok(ours.find(e=>e.action==='refuge').minute>=1440+900);
  assert.equal(ours.filter(e=>e.action==='pantry').length,1);
  assert.equal(ilan.credits,1);
  assert.equal(model.report('ilan').fridgeFood,0);
 }finally{f.dispose();}
});

test('Café arrival names the actual Piste button and distinguishes optional observations',()=>{
 const f=fixture();
 try{
  f.enter('cafe');
  const text=f.toasts.at(-1);
  assert.match(text,/bouton « Piste »/);
  assert.match(text,/Observer.*facultat/);
  assert.match(text,/Oscar/);
  assert.doesNotMatch(text,/bornes vertes/);
  f.explore.openMissions();
  assert.match(f.panel.textContent,/« Examiner ».*servent à l’enquête/);
  assert.match(f.panel.textContent,/« Observer ».*sont facultatives/);
 }finally{f.dispose();}
});

for(const mode of ['stocked','stocked-reload','empty','low-budget'])test('Iris checks a real grocery fallback after the market closes: '+mode,async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:['iris','finn'],
  simulationOptions:{startMinute:550,minutesPerSecond:1/60,openAvenue:true,autonomousLife:true,physicalGrocerMeals:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,iris=f.npc('iris'),at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const shelf=createPlayerShopOrders({}).snapshot(),units=mode==='empty'?0:2,credits=mode==='low-budget'?1:25;
  shelf.stock['epicerie:pain']=0;shelf.stock['epicerie:fruits']=0;shelf.stock['epicerie:soupe']=units;
  const makeShop=saved=>createPlayerShopOrders({saved,known:id=>cast.some(n=>n.id===id),isClerkAtCounter:(p,id)=>p==='epicerie'&&id==='finn'&&f.explore.groceryCounterWitness(id)});
  let shop=makeShop(shelf);
  const initial=createCityDirector({residents:cast}).snapshot();initial.people.iris.pantry=0;
  let hungry=false,marketOpen=false;
  const makeDirector=saved=>createCityDirector({residents:cast,saved,resolveVenue:id=>({name:id,ownerId:'finn',operatorId:'finn'}),
   venueOpenAt:place=>['place','epicerie'].includes(place)||place==='marche'&&marketOpen,supperPlan:n=>n.id!=='iris'?null:hungry?{kind:'meal',key:'market-repas',place:'marche',day:0}:{kind:'leisure',key:'before-market-slot',place:'home',day:0},
   mealFallbackPresence:(id,place)=>at(id)?.kind==='room'&&at(id)?.loc?.venueId===place,
   mealFallbackStaff:place=>place==='epicerie'&&f.explore.groceryCounterWitness('finn')?'finn':null,
   grocerMeal:shop.groceryMeal,settleGrocerMeal:e=>shop.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute})});
  let model=makeDirector(initial);
  iris.hunger=79;iris.credits=credits;
  f.sim.installResidentDirections(n=>n.id==='finn'?{kind:'work',key:'finn-poste',place:'epicerie',label:'Tient la caisse',advancesCraft:false,day:0}:null);
  f.sim.installDirector(model);f.sim.installPaidRetailMealSeat(f.explore.paidRetailMealSeatWitness);f.enter('epicerie');
  for(let i=0;i<1200&&!f.explore.groceryCounterWitness('finn');i++){f.sim.advance(.25);f.step(.25);}
  assert.ok(f.explore.groceryCounterWitness('finn'));
  hungry=true;
  const rx=()=>model.journal().filter(e=>e.npc==='iris'&&e.action==='meal');
  let targets=null,boughtAtSeat=false,hungerAtPayment=null,reloaded=false;
  for(let i=0;i<2400;i++){
   f.sim.advance(.25);f.step(.25);
   targets??=(iris.plan.mealOrigin||iris.plan.directorTag==="refuge")&&iris.plan.place||null;
   if(rx().length){
    boughtAtSeat||=f.explore.paidRetailMealSeatWitness('iris',iris.plan.key,'epicerie')===true;
    hungerAtPayment??=iris.hunger;
    if(mode==='stocked-reload'&&!reloaded){
     marketOpen=true;
     const saved=JSON.parse(JSON.stringify(model.snapshot()));
     shop=makeShop(JSON.parse(JSON.stringify(shop.snapshot())));
     model=makeDirector(saved);iris.plan=null;
     f.sim.installDirector(model);reloaded=true;
     assert.equal(iris.plan.place,'epicerie','reopening the original store does not move a purchased meal');
    }
    if(iris.hunger<hungerAtPayment-1)break;
   }
   if(!mode.startsWith('stocked')&&targets)break;
  }
  assert.equal(targets,mode.startsWith('stocked')?'epicerie':'place');
  if(mode.startsWith('stocked')){
   if(mode==='stocked-reload')assert.equal(reloaded,true);
   assert.equal(rx().length,1);assert.equal(rx()[0].cost,4);
   assert.equal(boughtAtSeat,true);assert.ok(iris.hunger<hungerAtPayment-1);
   assert.equal(iris.credits,21);assert.equal(shop.snapshot().stock['epicerie:soupe'],1);
   assert.equal(model.journal().filter(e=>e.npc==='iris'&&e.action==='refuge').length,0);
  }else{
   assert.equal(rx().length,0);assert.equal(iris.credits,credits);
   assert.equal(shop.snapshot().stock['epicerie:soupe'],units);
  }
 }finally{f.dispose();}
});

test('Iris can get a real Refuge breakfast before work with an empty pantry at normal speed',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['iris'],simulationOptions:{
  startMinute:309,minutesPerSecond:1/60,openAvenue:true,autonomousLife:true,offlineCatchUp:false}});
 try {
  const iris=f.npc('iris'), people=f.sim.residents, at=()=>f.explore.residentLocator(iris.id,{sync:false,access:false});
  const saved=createCityDirector({residents:people}).snapshot();saved.people.iris.pantry=0;
  const d=createCityDirector({residents:people,saved,resolveVenue:id=>({name:id}),venueOpenAt:p=>p==='place',
   mealFallbackPresence:(id,p)=>at()?.kind==='room'&&at()?.loc?.venueId===p});
  iris.hunger=74;iris.credits=25;f.sim.installDirector(d);
  let leg=false,gotFood=false,inside=false,trace=[],hungryAfterArrival=null;
  for(let i=0;i<3600;i++){
   f.sim.advance(.25);f.step(.25);const a=at();
   leg||=iris.plan.directorTag==='refuge'&&iris.walking;
   inside||=a?.kind==='room'&&a?.loc?.venueId==='place';
   const last=[iris.plan.key,a?.kind,a?.loc?.venueId];if(trace.at(-1)?.key!==JSON.stringify(last))trace.push({key:JSON.stringify(last),minute:f.sim.minute});
   if(d.journal().some(e=>e.npc==='iris'&&e.action==='refuge')){
    gotFood=true;hungryAfterArrival??=iris.hunger;
    if(iris.hunger<hungryAfterArrival-1)break;
   }
  }
  assert.ok(leg&&inside&&gotFood,JSON.stringify({leg,inside,gotFood,trace,plan:iris.plan,at:at(),journal:d.journal(),food:iris.hunger}));
  assert.equal(iris.credits,25);
  assert.ok(f.sim.minute<370,'ate before her 06:10 shift');
  assert.ok(iris.hunger<hungryAfterArrival-1,'received a real portion, not merely a destination');
  assert.equal(d.journal().filter(e=>e.npc==='iris'&&e.action==='refuge').length,1);
 }finally{f.dispose();}
});

for(const [name,venue,start] of [['alba','place',735],['lila','bibliotheque',1085]])test('Normal-clock primary shift pays after real work: '+name,async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:[name],
  simulationOptions:{startMinute:start,minutesPerSecond:1/60,openAvenue:true,pocketVisits:true,autonomousLife:true,offlineCatchUp:false}});
 try{
  const n=f.npc(name),g=createCityDirector({residents:f.sim.residents,resolveVenue:id=>({name:id}),venueOpenAt:()=>true});
  n.credits=20;
  f.sim.installDirector(g);
  let confirmed=false;
  f.sim.setWorkPresence((id,place)=>id===name&&place===venue&&confirmed);
  f.enter(venue);f.clock.minute=start;
  const wages=()=>g.journal().filter(r=>r.npc===name&&r.action==='wage');
  let first=null,last=null;
  for(let i=0;i<12144;i++){
   f.sim.advance(.25);
   f.clock.minute=f.sim.minute;
   const a=f.step(.25).find(x=>x.id===name),station=f.explore.room.activityStations.find(s=>s.id===a?.activityStationId);
   confirmed=!!(a?.motionPhase==='active'&&!a.walking&&!a.held&&station?.kinds.includes('work')&&distance(a,station)<.28);
   if(confirmed){first??=f.sim.minute;last=station;}
   if(wages().length)break;
  }
  assert.ok(last&&wages().length===1,JSON.stringify({first,last,plan:n.plan,minute:f.sim.minute,progress:n.workProgress,wages:wages()}));
  if(name==='alba')assert.equal(last.communityWorkstation,'party-prep');
  assert.ok(wages()[0].minute-first>=44);
  assert.equal(n.credits,20+wages()[0].cost);
 }finally{f.dispose();}
});

test('A 15 percent walking pilot shortens Iris’s grocery trip at the same clock and stock',async t=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {REAL_GAME_MINUTES_PER_SECOND}=await import('../public/real-game-clock.js');
 const run=walkPaceScale=>{
  const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:['iris','finn'],
   getResidentWalkPaceScale:()=>walkPaceScale,simulationOptions:{startMinute:550,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,
    openAvenue:true,autonomousLife:true,physicalGrocerMeals:true,offlineCatchUp:false,walkPaceScale}});
  try{
   const cast=f.sim.residents,iris=f.npc('iris'),at=id=>f.explore.residentLocator(id,{sync:false,access:false});
   const shop=createPlayerShopOrders({known:id=>cast.some(n=>n.id===id),isClerkAtCounter:(p,id)=>p==='epicerie'&&id==='finn'&&f.explore.groceryCounterWitness(id)});
   const initial=createCityDirector({residents:cast}).snapshot();initial.people.iris.pantry=0;
   let order=false;
   const d=createCityDirector({residents:cast,saved:initial,resolveVenue:id=>({name:id,ownerId:'finn',operatorId:'finn'}),
    venueOpenAt:()=>true,supperPlan:n=>n.id!=='iris'?null:order?{kind:'meal',key:'pace-grocery',place:'epicerie',day:0}:{kind:'leisure',key:'before-pace-trip',place:'home',day:0},
    mealFallbackPresence:(id,place)=>at(id)?.kind==='room'&&at(id)?.loc?.venueId===place,
    mealFallbackStaff:p=>p==='epicerie'&&f.explore.groceryCounterWitness('finn')?'finn':null,
    grocerMeal:shop.groceryMeal,settleGrocerMeal:e=>shop.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute})});
   iris.hunger=75;iris.credits=25;
   f.sim.installResidentDirections(n=>n.id==='finn'?{kind:'work',key:'finn-poste-pace',place:'epicerie',label:'Tient la caisse',advancesCraft:false,day:0}:null);
   f.sim.installDirector(d);f.sim.installPaidRetailMealSeat(f.explore.paidRetailMealSeatWitness);f.enter('epicerie');
   for(let i=0;i<480;i++){f.sim.advance(.25);f.step(.25);}
   assert.ok(f.explore.groceryCounterWitness('finn'));
   const start=f.sim.minute;
   let travel=null,gait=null,firstWalk=null,eating=null,prevWalk=null,matchedFootsteps=0;
   order=true;
   for(let i=1;i<=3200;i++){
    f.sim.advance(.25);
    const shown=f.step(.25),a=shown.find(x=>x.id==='iris');
    const street=f.street.last.find(x=>x.id==='iris');
    assert.ok(!(a&&street),'no duplicate through the doorway');
    if(a?.walking){
     firstWalk??=i;gait??=a.gaitDistance;
     if(prevWalk){
      const traversed=distance(a,prevWalk),reported=a.gaitDistance-prevWalk.gaitDistance;
      assert.ok(traversed<.48,'no indoor jumping between footfalls');
      assert.ok(reported+.0001>=traversed&&reported-traversed<.14,'gait paced by the actual distance walked');
      matchedFootsteps++;
     }
    }
    prevWalk=a?.walking?a:null;
    if(at('iris')?.kind==='room'&&at('iris')?.loc?.venueId==='epicerie')travel??=i*.25;
    if(d.journal().some(e=>e.npc==='iris'&&e.action==='meal')){
     assert.ok(f.explore.paidRetailMealSeatWitness('iris',iris.plan.key,'epicerie'));
     assert.equal(iris.credits,21);
     assert.equal(shop.snapshot().stock['epicerie:soupe'],5);
     eating=i*.25;
     assert.ok(Math.abs(f.sim.minute-start-i*.25*REAL_GAME_MINUTES_PER_SECOND)<1e-6);
     break;
    }
   }
   assert.ok(matchedFootsteps>6&&gait>0);
   const result={travel,eating,firstWalk,gait,matchedFootsteps};
   assert.ok(Number.isFinite(travel)&&Number.isFinite(eating)&&Number.isFinite(firstWalk),JSON.stringify({result,plan:iris.plan}));
   assert.equal(d.journal().filter(e=>e.npc==='iris'&&e.action==='meal').length,1);
   return result;
  }finally{f.dispose();}
 };
 const normal=run(1),quicker=run(1.15);
 t.diagnostic(JSON.stringify({normal,quicker}));
 assert.ok(quicker.travel<normal.travel&&quicker.eating<normal.eating);
});

for(const [id,venue,start,inView] of [
 ['finn','epicerie',623,true],['sora','police',913,false],['lila','hopital',1323,true]
])test('Only actual essential counter work adds a funded service salary: '+id,async t=>{
 const {createCityDirector,validateDirectorSave}=await import('../public/city-director.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:[id],
  simulationOptions:{startMinute:start,minutesPerSecond:1/60,openAvenue:true,pocketVisits:true,autonomousLife:true,offlineCatchUp:false}});
 try{
  const n=f.npc(id),operators=[{id:venue,name:venue,kind:venue==='epicerie'?'commerce':'public',operatorId:id,staff:[{npcId:id}]}];
  const resolveVenue=place=>operators.find(x=>x.id===place);
  const make=(saved)=>createCityDirector({residents:f.sim.residents,saved,resolveVenue,venueOpenAt:()=>true});
  let model=make(),book=createVenueBudgets({venues:()=>operators,now:()=>f.sim.minute});
  model.installVenueBudgets(book);n.credits=20;const xp=n.xp,project=n.project,opening=book.get(venue).balance,initial=model.snapshot().stock;
  f.sim.installDirector(model);
  f.sim.setWorkPresence((name,where)=>name===id&&where===venue&&f.explore.confirmedWorkPresence(id,venue));
  if(inView)f.enter(venue);
  const receipts=()=>model.journal().filter(r=>r.npc===id&&r.action==='wage');
  let observed=0,restored=false;
  for(let i=0;i<22200;i++){
   f.sim.advance(.25);f.clock.minute=f.sim.minute;f.step(.25);
   if(f.explore.confirmedWorkPresence(id,venue))observed+=.25/60;
   if(observed<45-.01)assert.equal(receipts().length,0);
   if(receipts().length===1&&!restored){
    const state=JSON.parse(JSON.stringify(model.snapshot()));
    assert.ok(validateDirectorSave(state,resident=>resident===id));
    assert.equal(n.workProgress,0);
    const previousMoney=n.credits,previousWork=n.workProgress;
    book=createVenueBudgets({venues:()=>operators,saved:JSON.parse(JSON.stringify(book.snapshot())),now:()=>f.sim.minute});
    model=make(state);model.installVenueBudgets(book);
    // A stale repeated settlement cannot debit again, even across reload.
    n.workProgress=45;
    assert.equal(model.wage(n,f.sim.minute,{service:true}),false);
    assert.equal(n.credits,previousMoney);
    n.workProgress=previousWork;f.sim.installDirector(model);restored=true;
   }
   if(receipts().length>=2||id==='lila'&&observed>=50)break;
  }
  t.diagnostic(JSON.stringify({id,venue,inView,observed,receipts:receipts().map(r=>[r.minute,r.cost]),treasury:initial.treasury,funded:opening-book.get(venue).balance}));
  assert.ok(observed>=45);assert.equal(n.xp,xp);assert.equal(n.project,project);
  assert.equal(model.snapshot().stock.food,initial.food);
  assert.equal(model.snapshot().stock.materials,initial.materials);
  assert.equal(model.snapshot().stock.treasury,initial.treasury);
  if(id==='lila'){
   assert.equal(n.plan.servicePayroll,undefined);
   assert.equal(receipts().length,0);assert.equal(book.get(venue).balance,opening);assert.equal(n.credits,20);
  }else{
   assert.equal(restored,true);assert.equal(receipts().length,2);assert.ok(Math.abs(receipts()[1].minute-receipts()[0].minute)>=45);
   const total=receipts().reduce((sum,r)=>sum+r.cost,0);
   assert.equal(opening-book.get(venue).balance,total);assert.equal(n.credits,20+total);
  }
 }finally{f.dispose();}
});

for(const [id,venue,start,inView] of [['finn','epicerie',620,true],['sora','police',910,false]])test('A full normal-clock counter shift preserves earned minutes after an interruption and save: '+id,async t=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const operators=[{id:venue,name:venue,kind:venue==='epicerie'?'commerce':'public',operatorId:id,staff:[{npcId:id}]}];
 const resolveVenue=place=>operators.find(x=>x.id===place);
 const clone=x=>JSON.parse(JSON.stringify(x));
 function open(saved=null,finance=null,budget=null){
  const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:[id],
   simulationOptions:{startMinute:start,minutesPerSecond:1/60,openAvenue:true,pocketVisits:true,autonomousLife:true,offlineCatchUp:false,
    directorFactory:sim=>createCityDirector({residents:sim.residents,saved:finance,resolveVenue,venueOpenAt:()=>true})}},saved);
  const model=f.sim.director,book=createVenueBudgets({venues:()=>operators,saved:budget,now:()=>f.sim.minute});
  model.installVenueBudgets(book);
  f.sim.setWorkPresence((name,where)=>name===id&&where===venue&&f.explore.confirmedWorkPresence(id,venue));
  if(inView)f.enter(venue);
  return {f,model,book};
 }
 let run=open();
 try{
  const {balance:opening}=run.book.get(venue);
  run.f.npc(id).credits=20;
  const dt=.5,pauseFrom=start+95,pauseTo=start+120,reloadAt=start+146;
  let didReload=false,pendingAtReload=null,heldSeconds=0,pausedProgress=null,pausedCredits=null;
  let working=0;
  for(let i=0;i<29200;i++){
   const {f,model,book}=run,n=f.npc(id),m=f.sim.minute;
   if(m>=start+240+.01)break;
   const hold=m>=pauseFrom&&m<pauseTo;
   if(hold){
    pausedProgress??=n.workProgress;pausedCredits??=n.credits;heldSeconds+=dt;
   }
   n.held=hold;
   if(!hold&&f.explore.confirmedWorkPresence(id,venue))working+=dt/60;
   f.sim.advance(dt);f.clock.minute=f.sim.minute;f.step(dt);
   if(hold){assert.equal(n.workProgress,pausedProgress);assert.equal(n.credits,pausedCredits);}
   if(!didReload&&m>=reloadAt){
    pendingAtReload=n.workProgress;
    assert.ok(pendingAtReload>12&&pendingAtReload<40);
    const state=clone(f.sim.snapshot(1000)),finance=clone(model.snapshot()),budget=clone(book.snapshot());
    f.dispose();run=open(state,finance,budget);didReload=true;
    assert.ok(Math.abs(run.f.npc(id).workProgress-pendingAtReload)<1e-8,'restarting the simulation must retain partial earned time');
   }
  }
  const {f,model,book}=run,receipt=model.journal().filter(e=>e.npc===id&&e.action==='wage');
  const amount=receipt.reduce((sum,e)=>sum+e.cost,0);
  t.diagnostic(JSON.stringify({id,inView,clock:[start,f.sim.minute],paid:receipt.map(e=>e.minute).sort((a,b)=>a-b),amount,working,heldSeconds,pendingAtReload}));
  assert.ok(didReload&&heldSeconds>=1499&&working>=210&&working<225);
  assert.equal(receipt.length,4);
  assert.equal(amount,12);assert.equal(opening-book.get(venue).balance,12);
  assert.equal(f.npc(id).credits,32);
 }finally{run.f.dispose();}
});

test('At normal clock a funded grocery shift lets Finn buy and eat from his own salary',async t=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {REAL_GAME_MINUTES_PER_SECOND}=await import('../public/real-game-clock.js');
 const {createAirMobility,chooseAirTravel}=await import('../public/air-mobility.js');
 const start=620,endShift=860,venue='epicerie';
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:['finn','aisha'],
  simulationOptions:{startMinute:start,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,openAvenue:true,pocketVisits:true,autonomousLife:true,
   physicalGrocerMeals:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,finn=f.npc('finn'),aisha=f.npc('aisha');
  const at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const provenClerk=()=>f.explore.groceryCounterWitness('aisha');
  const shop=createPlayerShopOrders({known:id=>cast.some(n=>n.id===id),isClerkAtCounter:(place,id)=>place===venue&&id==='aisha'&&provenClerk()});
  const initial=createCityDirector({residents:cast}).snapshot();initial.people.finn.pantry=0;
  const layout={id:venue,name:'Épicerie des saisons',kind:'commerce',operatorId:'aisha',staff:[{npcId:'aisha'},{npcId:'finn'}]};
  const book=createVenueBudgets({venues:()=>[layout],now:()=>f.sim.minute});
  const home=f.explore.catalog.homeBuilding.finn;
  assert.ok(home,'the sample agreement belongs to an existing primary home');
  const lease={residentId:'finn',id:'finn-primary-agreement',weekly:6,firstDue:endShift,reserve:8};
  const model=createCityDirector({residents:cast,saved:initial,resolveVenue:p=>p===venue?layout:null,venueOpenAt:()=>true,
   residentLeaseFor:id=>id==='finn'&&f.explore.catalog.homeBuilding[id]===home?lease:null,
   supperPlan:(n,b,m)=>n.id==='finn'&&m>=endShift&&m<endShift+60?{kind:'meal',place:venue,key:'post-counter-real-meal',day:0}:null,
   mealFallbackPresence:(id,p)=>at(id)?.kind==='room'&&at(id)?.loc?.venueId===p,
   mealFallbackStaff:p=>p===venue&&provenClerk()?'aisha':null,grocerMeal:shop.groceryMeal,
   settleGrocerMeal:e=>shop.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute})});
  model.installVenueBudgets(book);const opening=book.get(venue).balance;
  const early=(n,b,m)=>n.id!==aisha.id?null:m<endShift?{kind:'rest',place:'home',key:'before-cashier',day:0}:
    {kind:'work',place:venue,key:'cashier-for-finn',label:'Tient la caisse',advancesCraft:false,day:0};
  f.sim.installResidentDirections(early);
  finn.credits=0;finn.hunger=58;
  f.sim.installDirector(model);f.sim.installPaidRetailMealSeat(f.explore.paidRetailMealSeatWitness);
  f.sim.setWorkPresence((id,p)=>f.explore.confirmedWorkPresence(id,p));
  f.enter(venue);f.clock.minute=start;
  const wages=()=>model.journal().filter(e=>e.npc==='finn'&&e.action==='wage');
  const meals=()=>model.journal().filter(e=>e.npc==='finn'&&e.action==='meal');
  let reachedSeat=false,cashierSeen=false,hungerAtPayment=null,lastPayMinute=null,beforeFood=null;
  for(let i=0;i<36000;i++){
   f.sim.advance(.5);f.clock.minute=f.sim.minute;f.step(.5);
   if(f.sim.minute<start+44.99)assert.equal(finn.credits,0);
   if(f.sim.minute<endShift){assert.equal(meals().length,0);beforeFood=finn.credits;assert.equal(opening-book.get(venue).balance,beforeFood);}
   else{
    cashierSeen||=provenClerk();
    reachedSeat||=f.explore.paidRetailMealSeatWitness('finn',finn.plan.key,venue);
    if(meals().length){
     lastPayMinute??=meals()[0].minute;hungerAtPayment??=finn.hunger;
     if(finn.hunger<hungerAtPayment-1)break;
    }
   }
  }
  const salary=wages().reduce((sum,e)=>sum+e.cost,0),expense=meals()[0]?.cost;
  const out={salary,expense,remaining:finn.credits,reachedSeat,cashierSeen,lastPayMinute,hungerAtPayment,hunger:finn.hunger,n:wages().length};
  t.diagnostic(JSON.stringify(out));
  assert.ok(reachedSeat&&cashierSeen&&hungerAtPayment!==null&&finn.hunger<hungerAtPayment-1,JSON.stringify(out));
  assert.equal(salary,15);assert.equal(beforeFood,salary);
  assert.equal(expense,4);assert.equal(finn.credits,11);assert.equal(meals().length,1);
  assert.equal(shop.snapshot().stock['epicerie:soupe'],5);
  assert.equal(opening-book.get(venue).balance,salary-expense,'the real sale partly replenishes the workplace budget');
  const taxi=createAirMobility({residents:cast,balance:id=>f.sim.get(id)?.credits||0});
  const quote=taxi.quote('finn','market','garden');
  const route=chooseAirTravel({distance:44,credits:finn.credits,quote:quote.price,commute:true});
  assert.deepEqual(route,{mode:'walk',reason:'save'});
  assert.equal(taxi.active('finn'),null);assert.equal(finn.credits,11);
  const priorTreasury=model.snapshot().stock.treasury;
  assert.deepEqual(model.settleResidentRent('finn',0,f.sim.minute),{ok:false,reason:'funds'});
  assert.equal(finn.credits,11);
  assert.equal(model.snapshot().stock.treasury,priorTreasury);
  assert.equal(model.journal().filter(e=>e.npc==='finn'&&e.action==='resident_rent').length,0);
  assert.equal(f.explore.catalog.homeBuilding.finn,home);

  assert.equal(model.journal().filter(e=>e.npc==='finn'&&e.action==='refuge').length,0);
 }finally{f.dispose();}
});

test('A resident can take a free seated break at Le Virage without spending the rent reserve',async t=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {resolveVisibleResidentActivity}=await import('../public/visible-resident-activity.js');
 const start=900+7*1440,venue='bar';
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['sora','noor'],
  simulationOptions:{startMinute:start,minutesPerSecond:1/60,openAvenue:true,pocketVisits:true,autonomousLife:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,sora=f.npc('sora'),noor=f.npc('noor');
  const lease={residentId:'sora',id:'sora-home-weekly',weekly:6,firstDue:900,reserve:8};
  sora.credits=28;
  const init={residents:cast,residentLeaseFor:id=>id==='sora'?lease:null,
   resolveVenue:p=>p===venue?{ownerId:'noor',operatorId:'noor'}:null,venueOpenAt:()=>true};
  const earlier=createCityDirector(init);
  assert.equal(earlier.settleResidentRent('sora',0,900).ok,true);
  const model=createCityDirector({...init,saved:JSON.parse(JSON.stringify(earlier.snapshot()))});
  sora.credits=14;
  assert.equal(model.settleResidentRent('sora',1,start).ok,true);
  assert.equal(sora.credits,8);
  f.sim.installResidentDirections(n=>n.id==='sora'
    ? {kind:'social',place:venue,stage:'bar-break-pilot',key:'free-bar-break',label:'Prend une pause au Virage',day:7}
    : {kind:'work',place:venue,stage:'bar-service-pilot',key:'noor-bar-break',label:'Tient le comptoir',advancesCraft:false,day:7});
  f.sim.installDirector(model);
  f.enter(venue);
  const parentAt=id=>f.explore.residentLocator(id,{sync:false,access:false});
  let seen=null,movedIn=false;
  for(let i=0;i<1400;i++){
   f.sim.advance(.25);f.clock.minute=f.sim.minute;
   const rows=f.step(.25),n=rows.find(m=>m.id==='sora');
   movedIn||=parentAt('sora')?.loc?.venueId===venue;
   if(!n||n.motionPhase!=='active'||!f.explore.confirmedWorkPresence('noor',venue))continue;
   const status=resolveVisibleResidentActivity(n,{indoors:true,venueId:venue,stations:f.explore.room.activityStations});
   if(status?.pose==='sit-social'){seen={status,station:n.activityStationId};break;}
  }
  assert.ok(movedIn&&seen?.station,JSON.stringify({seen,movedIn,here:parentAt('sora'),plan:sora.plan}));
  assert.equal(model.marketScene(sora,noor,{place:venue,minute:f.sim.minute}),null);
  assert.equal(model.journal().filter(e=>e.npc==='sora'&&e.action==='bar_drink').length,0);
  assert.equal(model.journal().filter(e=>e.npc==='sora'&&e.action==='resident_rent').length,2);
  assert.equal(sora.credits,8);
  t.diagnostic(JSON.stringify({minute:f.sim.minute,station:seen.station,reserve:sora.credits,activity:seen.status.label}));
 }finally{f.dispose();}
});

test('Sora funds meal, rent and a seated leisure visit from a single normal-clock ledger',async t=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createLocalRentPilot}=await import('../public/city-housing.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {REAL_GAME_MINUTES_PER_SECOND}=await import('../public/real-game-clock.js');
 const {createAirMobility,chooseAirTravel,nearestAirPad}=await import('../public/air-mobility.js');
 const start=668,store='epicerie',bar='bar';
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:['sora','aisha','noor'],
  simulationOptions:{startMinute:start,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,openAvenue:true,pocketVisits:true,autonomousLife:true,
   physicalGrocerMeals:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,sora=f.npc('sora'),noor=f.npc('noor');
  sora.credits=0;sora.hunger=57;
  const at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const home=f.explore.catalog.homeBuilding.sora;assert.ok(home);
  const clerk=()=>f.explore.groceryCounterWitness('aisha');
  const shop=createPlayerShopOrders({known:id=>cast.some(n=>n.id===id),isClerkAtCounter:(place,id)=>place===store&&id==='aisha'&&clerk()});
  const venue=(id,operatorId,kind)=>({id,operatorId,name:id,kind,staff:[{npcId:operatorId}]});
  const venues=[venue('archives','sora','public'),venue('police','sora','public'),venue(store,'aisha','commerce'),venue(bar,'noor','commerce')];
  const resolveVenue=id=>venues.find(row=>row.id===id);
  const budget=createVenueBudgets({venues:()=>venues,now:()=>f.sim.minute});
  const opening=Object.fromEntries(venues.map(v=>[v.id,budget.get(v.id).balance]));
  const cash=()=>sora.credits,active={playing:true,visible:true,ownsWorld:true};
  const journal=[];let model,firstRefusal=null,rentReceipt=null,commute=null,hungerAtPayment=null,ate=false,barSeat=null,walkObserved=false;
  const makePilot=()=>createLocalRentPilot({isolated:true,request:'1',hostname:'127.0.0.1',primaryHome:id=>id==='sora'&&!!home,
   walletCredits:id=>id==='sora'?cash():null,invoice:(id,m)=>model.nextResidentRent(id,m),settle:(id,p,m)=>model.settleResidentRent(id,p,m)});
  let pilot=makePilot();
  const opts={residents:cast,resolveVenue,venueOpenAt:()=>true,residentLeaseFor:id=>pilot.lease(id),
   supperPlan:(n,b,m)=>n.id==='sora'&&m>=850&&m<910?{kind:'meal',place:store,key:'sora-budget-meal',day:0}:null,
   mealFallbackPresence:(id,p)=>at(id)?.kind==='room'&&at(id)?.loc?.venueId===p,
   mealFallbackStaff:p=>p===store&&clerk()?'aisha':null,grocerMeal:shop.groceryMeal,
   settleGrocerMeal:e=>shop.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute})};
  model=createCityDirector(opts);
  model.installVenueBudgets(budget);
  f.sim.installDirector(model);f.sim.setWorkPresence((id,p)=>f.explore.confirmedWorkPresence(id,p));
  f.sim.installPaidRetailMealSeat(f.explore.paidRetailMealSeatWitness);
  // Arrange a staffed meal and optional evening visit, without replacing the
  // authored Archives or police shift, moving a resident, or seeding money.
  f.sim.installResidentDirections((n,b,m)=>n.id==='aisha'?{kind:'work',place:store,key:'sora-budget-cashier',advancesCraft:false,day:0}:
   n.id==='noor'?{kind:'work',place:bar,key:'sora-budget-bartender',advancesCraft:false,day:0}:
   n.id==='sora'&&m>=1150?{kind:'social',place:bar,key:'sora-budget-rest',label:'Prend une pause au Virage',day:0}:null);
  const taxi=createAirMobility({residents:cast,balance:id=>f.sim.get(id)?.credits||0});
  const relevant=()=>model.journal().filter(r=>r.npc==='sora'&&['wage','meal','resident_rent','bar_drink'].includes(r.action));
  f.clock.minute=start;
  f.enter(store);
  let barOpened=false;
  for(let frame=0;frame<64000;frame++){
   const dt=.5,mBefore=f.sim.minute;
   if(!commute&&mBefore>=1149.97){
    const from=f.door('police'),to=f.door(bar),a=nearestAirPad(from),b=nearestAirPad(to),q=a?.id===b?.id?null:taxi.quote('sora',a.id,b.id);
    commute={...chooseAirTravel({distance:Math.hypot(from.x-to.x,from.z-to.z),credits:cash(),quote:q?.price??0,commute:false,energy:sora.energy}),quote:q?.price??null,credits:cash()};
   }
   if(!barOpened&&mBefore>=1150){f.enter(bar);barOpened=true;}
   f.sim.advance(dt);f.clock.minute=f.sim.minute;const rows=f.step(dt);
   const minute=f.sim.minute,result=pilot.tick(minute,active);
   if(result?.reason==='funds'&&firstRefusal===null)firstRefusal={minute:Math.floor(minute),balance:cash()};
   if(result?.ok){rentReceipt={minute:Math.floor(minute),balance:cash(),...result};}
   const meal=relevant().find(r=>r.action==='meal');
   if(meal){hungerAtPayment??=sora.hunger;ate||=sora.hunger<hungerAtPayment-1;}
   if(barOpened){
    walkObserved||=f.street.last.some(row=>row.id==='sora'&&row.walking===true);
    const actor=rows.find(row=>row.id==='sora'&&row.motionPhase==='active'&&row.activityStationId);
    if(actor&&at('sora')?.loc?.venueId===bar&&f.explore.confirmedWorkPresence('noor',bar)){
     barSeat=actor.activityStationId;
     const order=model.marketScene(sora,noor,{place:bar,minute})?.service;
     if(order&&model.serveCounter(order,minute)){assert.equal(model.serveCounter(order,minute),false);break;}
     if(!order&&minute>=1158)break;
    }
   }
  }
  const receipts=relevant().slice().reverse();
  for(const r of receipts)journal.push([r.minute,r.action,r.cost]);
  const salary=receipts.filter(r=>r.action==='wage').reduce((sum,r)=>sum+r.cost,0),costs=receipts.filter(r=>r.action!=='wage').reduce((sum,r)=>sum+r.cost,0);
  const out={openingWallet:0,journal,salary,costs,credits:cash(),firstRefusal,rentReceipt,commute,ate,barSeat,walkObserved,minute:f.sim.minute};
  t.diagnostic(JSON.stringify(out));
  assert.ok(ate&&barSeat&&commute?.mode==='walk'&&walkObserved,JSON.stringify(out));
  assert.equal(shop.snapshot().stock['epicerie:soupe'],5);
  assert.equal(cash(),salary-costs,'all visible cash is explained by the ledger');
  assert.ok(firstRefusal&&rentReceipt,'an early insufficient balance must not block a later same-day payment earned at work');
  assert.equal(receipts.filter(r=>r.action==='resident_rent').length,1);
  assert.equal(receipts.filter(r=>r.action==='bar_drink').length,1);
  assert.equal(salary,24);assert.equal(costs,12);assert.equal(cash(),12);
  assert.equal(opening.archives-budget.get('archives').balance,9);
  assert.equal(opening.police-budget.get('police').balance,15);
  assert.equal(budget.get(store).balance-opening[store],4);
  assert.equal(budget.get(bar).balance-opening[bar],2);
  assert.equal(rentReceipt.balance,8);
  assert.deepEqual(commute,{mode:'walk',reason:'save',quote:6,credits:14});
  const previous=cash();
  const saved=JSON.parse(JSON.stringify(model.snapshot()));pilot=makePilot();
  model=createCityDirector({...opts,saved});model.installVenueBudgets(budget);
  assert.equal(pilot.tick(f.sim.minute+.3,active),null);assert.equal(cash(),previous);assert.equal(model.nextResidentRent('sora',f.sim.minute).period,1);
 }finally{f.dispose();}
});

// This longer economy proof runs with NEON_FULL_WEEK=1. It keeps 1:1 game
// time but replays frames without wall-clock delays or a live player save.
if(process.env.NEON_FULL_WEEK==='1') test('Sora keeps one dated ledger across eight normal-clock simulation days',async t=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createLocalRentPilot}=await import('../public/city-housing.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {REAL_GAME_MINUTES_PER_SECOND}=await import('../public/real-game-clock.js');
 const {createAirMobility,chooseAirTravel,nearestAirPad}=await import('../public/air-mobility.js');
 const {cityVenueOpenAt,buildServiceCatalog}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const start=668,store='epicerie',bar='bar';
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:['sora','aisha','noor'],
  simulationOptions:{startMinute:start,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,openAvenue:true,pocketVisits:true,autonomousLife:true,
   physicalGrocerMeals:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,sora=f.npc('sora'),noor=f.npc('noor');
  sora.credits=0;sora.hunger=57;
  const at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const home=f.explore.catalog.homeBuilding.sora;assert.ok(home);
  const clerk=()=>f.explore.groceryCounterWitness('aisha');
  const shop=createPlayerShopOrders({known:id=>cast.some(n=>n.id===id),isClerkAtCounter:(place,id)=>place===store&&id==='aisha'&&clerk()});
  const venue=(id,operatorId,kind)=>({id,operatorId,name:id,kind,staff:[{npcId:operatorId}]});
  const venues=[venue('archives','sora','public'),venue('police','sora','public'),venue(store,'aisha','commerce'),venue(bar,'noor','commerce')];
  const resolveVenue=id=>venues.find(row=>row.id===id);
  const budget=createVenueBudgets({venues:()=>venues,now:()=>f.sim.minute});
  const cash=()=>sora.credits,active={playing:true,visible:true,ownsWorld:true};
  let model;
  const makePilot=()=>createLocalRentPilot({isolated:true,request:'1',hostname:'127.0.0.1',primaryHome:id=>id==='sora'&&!!home,
   walletCredits:id=>id==='sora'?cash():null,invoice:(id,m)=>model.nextResidentRent(id,m),settle:(id,p,m)=>model.settleResidentRent(id,p,m)});
  let pilot=makePilot();
  const opts={residents:cast,resolveVenue,venueOpenAt:(place,m)=>!catalog[place]||cityVenueOpenAt(catalog,place,m),residentLeaseFor:id=>pilot.lease(id),
   supperPlan:(n,b,m)=>n.id==='sora'&&m%1440>=850&&m%1440<910?{kind:'meal',place:store,key:'sora-week-meal-'+Math.floor(m/1440),day:Math.floor(m/1440)}:null,
   mealFallbackPresence:(id,p)=>at(id)?.kind==='room'&&at(id)?.loc?.venueId===p,
   mealFallbackStaff:p=>p===store&&clerk()?'aisha':null,grocerMeal:shop.groceryMeal,
   settleGrocerMeal:e=>shop.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute})};
  model=createCityDirector(opts);
  model.installVenueBudgets(budget);
  f.sim.installDirector(model);f.sim.setWorkPresence((id,p)=>f.explore.confirmedWorkPresence(id,p));
  f.sim.installPaidRetailMealSeat(f.explore.paidRetailMealSeatWitness);
  // Arrange a staffed meal and optional evening visit, without replacing the
  // authored Archives or police shift, moving a resident, or seeding money.
  const isBarDay=day=>day%2===0;
  f.sim.installResidentDirections((n,b,m)=>{
   const day=Math.floor(m/1440),time=m%1440;
   if(n.id==='aisha'&&time>=840&&time<920)return {kind:'work',place:store,key:'sora-week-cashier-'+day,advancesCraft:false,day};
   if(n.id==='noor'&&isBarDay(day)&&time>=1135&&time<1190)return {kind:'work',place:bar,key:'sora-week-bartender-'+day,advancesCraft:false,day};
   if(n.id==='sora'&&time>=1150&&time<1190&&isBarDay(day))return {kind:'social',place:bar,key:'sora-week-rest-'+day,label:'Prend une pause au Virage',day};
   return null;
  });
  f.clock.minute=start;
  f.enter(store);

  const map=new Map(),checks=[],stats=Array.from({length:8},(_,day)=>({day:day+1,maxHunger:0,minEnergy:100,restAtHomeMinutes:0,barWalk:false,barSeat:null}));
  const until=7*1440+1200;
  let view=store,revision=-1,lastSlot=-1,lastRestMinute=-1;
  function capture(){
   if(revision===model.revision)return;
   revision=model.revision;
   for(const r of model.journal()){
    if(r.npc!=='sora')continue;
    const key=[r.minute,r.action,r.cost,r.note].join('|');
    if(!map.has(key))map.set(key,{minute:r.minute,action:r.action,cost:r.cost,note:r.note,receipt:r.receipt??null});
   }
  }
  for(let frame=0;frame<Math.ceil((until-start)*120)+5;frame++){
   const m=f.sim.minute, day=Math.floor(m/1440),slot=Math.floor(m)%1440;
   if(m>=until)break;
   const nextView=slot>=1147&&slot<1190&&isBarDay(day)?bar:store;
   if(nextView!==view){f.enter(nextView);view=nextView;}
   f.sim.advance(.5);f.clock.minute=f.sim.minute;
   const rows=f.step(.5),minute=f.sim.minute,result=pilot.tick(minute,active);
   const stat=stats[day];
   stat.maxHunger=Math.max(stat.maxHunger,sora.hunger);
   stat.minEnergy=Math.min(stat.minEnergy,sora.energy);
   const playedMinute=Math.floor(minute);
   if(playedMinute!==lastRestMinute){
    lastRestMinute=playedMinute;
    if(sora.plan.kind==='rest'&&sora.plan.stage==='rest'&&at('sora')?.ownHome===true)stat.restAtHomeMinutes++;
   }
   if(result?.ok)checks.push({minute:Math.floor(minute),type:'rent',balance:cash(),result});
   if(view===bar){
    stat.barWalk||=f.street.last.some(r=>r.id==='sora'&&r.walking===true);
    const reached=rows.find(r=>r.id==='sora'&&r.motionPhase==='active'&&r.activityStationId);
    if(reached&&at('sora')?.loc?.venueId===bar&&f.explore.confirmedWorkPresence('noor',bar)){
     stat.barSeat=reached.activityStationId;
     const order=model.marketScene(sora,noor,{place:bar,minute})?.service;
     if(order)model.serveCounter(order,minute);
    }
   }
   capture();
   const abs=Math.floor(minute);
   if(abs!==lastSlot&&(abs%1440===1230||abs===until)){
    lastSlot=abs;
    checks.push({type:'evening',minute:abs,credits:cash(),pantry:model.snapshot().people.sora.pantry,foodStock:shop.snapshot().stock['epicerie:soupe']});
   }
  }
  capture();
  const by=stats.map((s,i)=>{
   const events=[...map.values()].filter(v=>Math.floor(v.minute/1440)===i);
   const sum=type=>events.filter(v=>v.action===type).reduce((n,v)=>n+v.cost,0);
   const count=type=>events.filter(v=>v.action===type).length;
   return {...s,maxHunger:+s.maxHunger.toFixed(1),minEnergy:+s.minEnergy.toFixed(1),wages:sum('wage'),meal:sum('meal'),rent:sum('resident_rent'),drink:sum('bar_drink'),pantry:sum('pantry'),homeMeal:count('home_meal'),refuge:count('refuge'),other:events.filter(r=>r.cost>0&&!['wage','meal','resident_rent','bar_drink','pantry'].includes(r.action)).map(r=>[r.action,r.cost])};
  });
  const output={clock:[start,f.sim.minute],checks,days:by,wallet:cash(),storeStock:shop.snapshot().stock,house:home,nextBill:model.nextResidentRent('sora',f.sim.minute),lastEvents:[...map.values()].filter(r=>['meal','resident_rent','refuge'].includes(r.action))};
  t.diagnostic(JSON.stringify(output));
  assert.ok(f.sim.minute>=until);
  const bills=checks.filter(c=>c.type==='rent');
  assert.deepEqual(bills.map(r=>[r.result.period,r.result.amount]),[[0,6],[1,6]]);
  assert.ok(by.slice(1).every(row=>row.restAtHomeMinutes>=480),JSON.stringify(by));
  assert.equal(by.reduce((sum,row)=>sum+row.wages,0),192);
  assert.deepEqual(by.map(r=>r.meal),[4,4,4,4,4,4,2,2]);
  assert.equal(by.reduce((sum,r)=>sum+r.homeMeal,0),3);
  assert.equal(by.reduce((sum,r)=>sum+r.refuge,0),3);
  assert.ok(by.filter(r=>r.drink>0).every(r=>r.barWalk&&r.barSeat));
  const debits=by.reduce((sum,r)=>sum+r.meal+r.rent+r.drink+r.pantry,0);
  assert.ok(by.every(r=>r.other.length===0));
  assert.equal(cash(),192-debits);
  assert.equal(cash(),144);
  assert.equal(model.nextResidentRent('sora',f.sim.minute).period,2);
  assert.equal(shop.snapshot().stock['epicerie:soupe'],0);
 }finally{f.dispose();}
});

for(const terminal of [false,true])test('Sora buys a basket after eating during an open break, carries it home, and eats from it later'+(terminal?' through Écho':' with a clerk'),async t=>{
 const {createCityDirector,validateDirectorSave}=await import('../public/city-director.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const {cityVenueOpenAt,buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const {REAL_GAME_MINUTES_PER_SECOND}=await import('../public/real-game-clock.js');
 const place='epicerie',day=6,offset=day*1440,start=offset+842,endLunch=offset+910,breakfast=offset+1440+610;
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:terminal?['sora','aisha','finn']:['sora','aisha'],
  simulationOptions:{startMinute:start,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,openAvenue:true,pocketVisits:true,
   autonomousLife:true,physicalGrocerMeals:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,s=f.npc('sora'),a=f.npc('aisha');
  const locate=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const present=(id,p)=>p==='home'?locate(id)?.ownHome===true:locate(id)?.kind==='room'&&locate(id)?.loc?.venueId===p;
  const clerk=()=>!terminal&&f.explore.groceryCounterWitness('aisha');
  const terminalOpen=(v,m)=>v===place&&getVenueServiceStatus(v,{minute:m,catalog,residents:cast,residentLocations:f.explore.residentLocations()}).venueOpen===true;
  const shelf=createPlayerShopOrders({known:id=>cast.some(n=>n.id===id),isClerkAtCounter:(p,id)=>p===place&&id==='aisha'&&clerk(),residentMealTerminalOpen:terminalOpen,residentBasketTerminalOpen:terminalOpen});
  const initial=createCityDirector({residents:cast}).snapshot();initial.people.sora.pantry=0;
  // Opening balance copied from the preceding trial's day-6 evening.
  // The test does not replace the balance after recording this opening state.
  s.credits=108;s.hunger=59;
  const open=(v,m)=>!catalog[v]||cityVenueOpenAt(catalog,v,m);
  const store={id:place,name:'Épicerie',kind:'commerce',operatorId:'aisha',staff:[{npcId:'aisha'}]};
  const police={id:'police',name:'Poste',kind:'public',operatorId:'sora',staff:[{npcId:'sora'}]};
  const model=createCityDirector({residents:cast,saved:initial,
   preparedShelfMealTerminal:terminal,preparedBasketTerminal:terminal,retailTerminalOpen:terminalOpen,
   resolveVenue:v=>v===place?store:v==='police'?police:null,venueOpenAt:open,mealFallbackPresence:present,
   mealFallbackStaff:v=>v===place&&clerk()?'aisha':null,
   grocerMeal:shelf.groceryMeal,settleGrocerMeal:e=>shelf.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute}),
   grocerBasket:shelf.groceryBasket,settleGrocerBasket:e=>shelf.takeGroceryBasket(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute,maximum:e.maximum}),
   mealPantryWindow:(n,base,m)=>n.id==='sora'&&m<endLunch?endLunch:null,
   supperPlan:(n,b,m)=>n.id!=='sora'?null:m>=offset+850&&m<endLunch?{kind:'meal',place,key:'sora-break-grocer',day}:
    m>=breakfast&&m<breakfast+45?{kind:'meal',place:'home',key:'sora-next-home-breakfast',day:day+1}:null});
  const budget=createVenueBudgets({venues:()=>[store,police],now:()=>f.sim.minute,administrator:terminal?'echo':null});model.installVenueBudgets(budget);
  const openingCash=budget.get(place).balance;
  f.sim.installDirector(model);f.sim.setWorkPresence((id,p)=>f.explore.confirmedWorkPresence(id,p));f.sim.installPaidRetailMealSeat(f.explore.paidRetailMealSeatWitness);
  f.sim.installResidentDirections((n,b,m)=>n.id==='aisha'&&m>=start&&m<endLunch?{kind:'work',place,key:'sora-pantry-cashier',advancesCraft:false,day}:null);
  f.clock.minute=start;f.enter(place);
  let carried=false,returnedToShift=false,arrival=null,hungerBeforeBreakfast=null,hungerAfterBreakfast=null,bought=null,lunch=null,breakfastReceipt=null;
  for(let i=0;i<170000&&f.sim.minute<breakfast+20;i++){
   f.sim.advance(.5);f.clock.minute=f.sim.minute;f.step(.5);
   if(f.sim.minute>=endLunch&&f.sim.minute<endLunch+15&&f.explore.confirmedWorkPresence('sora','police'))returnedToShift=true;
   const journal=model.journal().filter(e=>e.npc==='sora');
   lunch??=journal.find(e=>e.action==='meal');
   bought??=journal.find(e=>e.action==='pantry'&&e.receipt?.place===place);
   if(bought&&!arrival){
    const report=model.report('sora');
    if(report.cargo.pantry===3&&s.walking&&!present('sora','home')){
     if(terminal&&!carried){
      const snap=JSON.parse(JSON.stringify(model.snapshot()));
      assert.equal(validateDirectorSave(snap,id=>cast.some(n=>n.id===id)),true);
      const restored=createCityDirector({residents:cast,saved:snap});
      assert.equal(restored.report('sora').cargo.pantry,3);
      assert.equal(restored.report('sora').fridgeFood,0);
      assert.equal(restored.journal().filter(e=>e.npc==='sora'&&e.action==='pantry').length,1);
     }
     carried=true;assert.equal(report.fridgeFood,0);
    }
    if(present('sora','home')&&report.fridgeFood>=3)arrival={minute:Math.floor(f.sim.minute),cargo:report.cargo.pantry,food:report.fridgeFood};
   }
   if(f.sim.minute>=endLunch+30&&!arrival)break;
   breakfastReceipt??=journal.find(e=>e.action==='home_meal'&&e.minute>=breakfast);
   if(breakfastReceipt){
    hungerBeforeBreakfast??=s.hunger;hungerAfterBreakfast=s.hunger;
    if(hungerAfterBreakfast<hungerBeforeBreakfast-1)break;
   }
  }
  t.diagnostic(JSON.stringify({...(terminal&&!lunch?{evidence:model.journal().filter(e=>e.npc==='sora').slice(-8)}:{}),lunch,bought,carried,arrival,returnedToShift,breakfastReceipt,hungerBeforeBreakfast,hungerAfterBreakfast,shop:budget.get(place).balance-openingCash,fridge:model.report('sora').fridgeFood,clock:f.sim.minute}));
  assert.ok(lunch&&bought&&lunch.minute<bought.minute&&bought.minute<endLunch);
  assert.equal(bought.receipt.clerkId,terminal?'echo':'aisha');assert.equal(bought.receipt.units,3);
  assert.equal(model.journal().filter(e=>e.npc==='sora'&&e.action==='pantry'&&e.receipt?.place===place).length,1);
  assert.ok(carried&&arrival&&arrival.minute>=bought.minute&&arrival.minute<endLunch);
  assert.equal(arrival.cargo,0);assert.equal(arrival.food,3);
  assert.equal(returnedToShift,true);
  assert.ok(breakfastReceipt&&hungerAfterBreakfast<hungerBeforeBreakfast-1);
  assert.equal(model.report('sora').fridgeFood,2);
  assert.equal(budget.get(place).balance-openingCash,lunch.cost+bought.cost);
  assert.equal(model.journal().filter(e=>e.npc==='sora'&&e.action==='refuge'&&e.minute>=breakfast).length,0);
 }finally{f.dispose();}
});

test('a funded soup crate is carried from the depot, received, and only then feeds a paying resident',async t=>{
 const {lifePlan,LIFE_PROFILES}=await import('../simulation.mjs');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const {createCityDirector}=await import('../public/city-director.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const {createPlayerShopOrders,validatePlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {REAL_GAME_MINUTES_PER_SECOND}=await import('../public/real-game-clock.js');
 const start=680,place='epicerie',breakStart=850,finish=885;
 const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:['sora','finn','aisha','miko','hugo'],
  simulationOptions:{startMinute:start,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,openAvenue:true,pocketVisits:true,
   autonomousLife:true,physicalGrocerMeals:true,offlineCatchUp:false}});
 try{
  const position=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const to=id=>f.sim.get(id),roster=f.sim.residents,sora=to('sora');
  sora.credits=14;sora.hunger=65;
  const store={id:place,name:'Épicerie',kind:'commerce',operatorId:'finn',staff:[{npcId:'finn'},{npcId:'aisha'}]};
  const budgets=createVenueBudgets({venues:()=>[store],now:()=>f.sim.minute});
  const opening=budgets.get(place).balance;
  const clerk=()=>['finn','aisha'].find(id=>f.explore.groceryCounterWitness(id));
  const open=(p,m)=>!serviceCatalog[p]||cityVenueOpenAt(serviceCatalog,p,m);
  const received=[],progress=[];let shop;
  const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
  const routing=source.slice(source.indexOf('function canGroceryCourier('),source.indexOf('function bakeryCourierPlan('));
  const env={life:f.sim,residentPresence:n=>position(n.id),airMobility:{active:()=>null},serviceCatalog,cityVenueOpenAt,
   availablePlan:lifePlan,get playerShop(){return shop;},supply:{duty:()=>null},foodChain:{duty:()=>null},
   gardenTrolley:{owns:()=>false},bakeryOven:{view:()=>({freight:null})},
   explore:f.explore,onShiftAt:(n,v)=>n?.plan?.kind==='work'&&n.plan.place===v&&!n.held&&!n.busy&&!n.walking&&
    !n.route?.length&&position(n.id)?.loc?.venueId===v};
  const [courierPlan,courierAt]=new Function('env','with(env){'+routing+';return [groceryCourierPlan,groceryCourierAt];}')(env);
  const director=createCityDirector({residents:roster,resolveVenue:v=>v===place?store:null,venueOpenAt:open,
   supperPlan:(n,b,m)=>n.id==='sora'&&m>=breakStart&&m<finish?{kind:'meal',place,key:'sora-delivered-lunch',day:0}:null,
   mealFallbackPresence:(id,p)=>p==='home'?position(id)?.ownHome===true:position(id)?.loc?.venueId===p,
   mealFallbackStaff:p=>p===place?clerk():null,grocerMeal:credits=>shop.groceryMeal(credits),
   settleGrocerMeal:e=>shop.takeGroceryMeal(e.credits,e.settle,{clerk:e.clerkId,minute:e.minute})});
  director.installVenueBudgets(budgets);
  f.sim.installDirector(director);
  f.sim.setWorkPresence((id,v)=>f.explore.confirmedWorkPresence(id,v));
  f.sim.installPaidRetailMealSeat(f.explore.paidRetailMealSeatWitness);
  f.sim.installResidentDirections(courierPlan);
  const seed=createPlayerShopOrders().snapshot();
  for(const id of ['pain','fruits','soupe'])seed.stock[place+':'+id]=0;
  const config={known:id=>!!to(id),isClerkAtCounter:(p,id,m)=>p===place&&open(p,m)&&f.explore.groceryCounterWitness(id),
   canAuditSoup:(m,cost)=>open(place,m)&&budgets.get(place).balance>=cost&&f.explore.groceryCounterWitness('finn')?'finn':null,
   authorizeSupplier:r=>director.paySupply('finn',r.minute,r.total,'Caisse de soupes pour le rayon',place),
   soupCourier:{atDepot:order=>['miko','hugo'].find(id=>courierAt(id,order,'gare','collect')),
    atGrocer:(id,order)=>courierAt(id,order,place,'soup'),
    moving:(id,order)=>to(id)?.plan?.key==='soupe:'+order+':soup'&&position(id)?.kind==='street'&&position(id)?.walking===true,
    canReceive:(id,_,carrier)=>id!==carrier&&f.explore.groceryCounterWitness(id),
    onProgress:e=>progress.push(e)},onEvent:e=>received.push(e)};
  shop=createPlayerShopOrders({...config,saved:seed});
  const stock=()=>shop.snapshot().stock['epicerie:soupe'];
  let reloaded=false,physicallyMoved=false,delivery=null,meal=null,initialHunger=null,tillAtMeal=null;
  f.clock.minute=start;f.enter(place);
  for(let i=0;i<24500&&f.sim.minute<finish;i++){
   f.sim.advance(.5);f.clock.minute=f.sim.minute;f.step(.5);
   const m=Math.floor(f.sim.minute),cargo=shop.soupDelivery();
   if(cargo?.carrier&&position(cargo.carrier)?.kind==='street'&&position(cargo.carrier)?.walking)physicallyMoved=true;
   shop.advance({minute:m,active:true,getClerks:v=>v===place?['finn','aisha'].filter(id=>f.explore.groceryCounterWitness(id)):[]});
   delivery??=shop.journal().find(e=>e.type==='delivered');
   meal??=director.journal().find(e=>e.npc==='sora'&&e.action==='meal');
   if(!delivery){
    assert.equal(stock(),0);assert.equal(shop.groceryMeal(100),null);
    assert.equal(meal,undefined);
   }
   if(!reloaded&&shop.soupDelivery()?.pickedAt!=null){
    assert.equal(shop.takeGroceryMeal(100,()=>{throw Error('unreceived food must not reach checkout');},{clerk:'finn',minute:m}),null);
    const saved=JSON.parse(JSON.stringify(shop.snapshot()));
    assert.ok(validatePlayerShopOrders(saved,config.known));
    shop=createPlayerShopOrders({...config,saved});assert.equal(stock(),0);reloaded=true;
   }
   if(meal){
    initialHunger??=sora.hunger;tillAtMeal??=clerk();
    if(sora.hunger<initialHunger-1)break;
   }
  }
  const baseEvents=shop.journal().map(e=>[e.type,e.minute,e.clerk,e.quantity,e.total]);
  const out={clock:f.sim.minute,baseEvents,progress,physicallyMoved,delivery,meal,tillAtMeal,balance:sora.credits,
   shopBefore:opening,shopAfter:budgets.get(place).balance,stock:stock(),hunger:sora.hunger,initialHunger,
   actors:roster.map(n=>[n.id,n.plan.place,n.plan.stage,n.walking,position(n.id)?.kind])};
  t.diagnostic(JSON.stringify(out));
  assert.ok(delivery&&meal&&meal.minute>=delivery.minute&&reloaded&&physicallyMoved);
  assert.deepEqual(baseEvents.map(r=>r[0]),['stock_check','ordered','delivered']);
  assert.deepEqual(progress.map(e=>e.phase),['pickup','transport']);
  assert.equal(progress[0].carrier,progress[1].carrier);
  assert.equal(delivery.clerk,'finn');assert.equal(delivery.quantity,4);
  assert.equal(shop.wholesaleSoupStock(),20);
  assert.equal(stock(),3);assert.equal(meal.receipt.place,place);assert.equal(meal.cost,4);
  const salary=director.journal().filter(e=>e.action==='wage'&&e.npc==='sora').reduce((sum,e)=>sum+e.cost,0);
  assert.equal(salary,9);assert.equal(sora.credits,14+salary-4);assert.equal(tillAtMeal,meal.receipt.clerkId);
  assert.ok(sora.hunger<initialHunger-1);
  assert.equal(director.journal().filter(e=>e.action==='shop_order').length,1);
  assert.equal(director.journal().filter(e=>e.npc==='sora'&&e.action==='meal').length,1);
  const wages=director.journal().filter(e=>e.action==='wage'&&e.npc==='finn').reduce((sum,e)=>sum+e.cost,0);
  assert.equal(budgets.get(place).balance,opening-8-wages+4);
 }finally{f.dispose();}
});

test('Rémy leaves a real park pause for his supper, and reaches home if the Cantine closed',async t=>{
 const {supperPlan,lifePlan,LIFE_PROFILES}=await import('../simulation.mjs');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const {createCityDirector}=await import('../public/city-director.js');
 const {REAL_GAME_MINUTES_PER_SECOND}=await import('../public/real-game-clock.js');
 const start=1207,change=1210;
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const before=lifePlan('remy',change,{parkPlans:true,pocketVisits:true});
 assert.equal(before.pocketPark,'east-resonance');
 assert.equal(cityVenueOpenAt(catalog,'cantine',change),false);
 const dinner=supperPlan('remy',before,change);
 assert.equal(dinner.place,'cantine');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['remy'],
  simulationOptions:{startMinute:start,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,openAvenue:true,parkPlans:true,pocketVisits:true,
   autonomousLife:true,physicalCantineMeals:true,offlineCatchUp:false}});
 try {
  const cast=f.sim.residents,r=f.npc('remy');
  const at=()=>f.explore.residentLocator('remy',{sync:false,access:false});
  const seed=createCityDirector({residents:cast}).snapshot();seed.people.remy.pantry=2;
  r.credits=22;r.hunger=55;
  const director=createCityDirector({residents:cast,saved:seed,requireCantineArrival:true,preparedCantine:()=>2,
   supperPlan:(n,b,m)=>supperPlan(n.id,b,m),mealFallbackStaff:()=>null,venueOpenAt:(v,m)=>!catalog[v]||cityVenueOpenAt(catalog,v,m),
   mealFallbackPresence:(id,p)=>id==='remy'&&(p==='home'?at()?.ownHome===true:at()?.loc?.venueId===p)});
  f.sim.installDirector(director);f.clock.minute=start;
  let garden=false,walk=false,destination=null,meal=null,hungerBefore=null,checkedRetainedFields=false,finished=false;
  for(let i=0;i<4300;i++){
   f.sim.advance(.5);f.clock.minute=f.sim.minute;f.step(.5);
   const m=f.sim.minute,here=at();
   if(m<change)garden||=r.plan.pocketPark==='east-resonance'&&here?.kind==='street'&&here.position?.x>15;
   if(m>=change&&r.plan.kind==='meal'){
    checkedRetainedFields=true;assert.equal(r.plan.pocketPark,undefined);assert.equal(r.plan.streetPoint,undefined);
    destination??=r.plan.place;
    walk||=here.kind==='street'&&here.walking;
   }
   const receipt=director.journal().find(e=>e.npc==='remy'&&e.action==='home_meal');
   if(receipt){
    meal=receipt;hungerBefore??=r.hunger;
    if(r.plan.kind==='meal')assert.equal(here.ownHome,true);
    else{finished=true;break;}
   }
   else assert.equal(director.report('remy').fridgeFood,2);
  }
  t.diagnostic(JSON.stringify({garden,walk,destination,meal,clock:f.sim.minute,hungerBefore,hunger:r.hunger,finished,done:at()?.ownHome}));
  assert.ok(garden&&walk&&checkedRetainedFields);
  assert.equal(destination,'home');assert.ok(meal&&meal.minute>=change&&r.hunger<hungerBefore-15,'le reçu ne doit pas couper le souper');
  assert.equal(finished,true,'la pause normale reprend après le repas');
  assert.equal(director.journal().filter(e=>e.npc==='remy'&&e.action==='home_meal').length,1);
  assert.equal(director.report('remy').fridgeFood,1);assert.equal(r.credits,22);
  assert.ok(!director.journal().some(e=>e.npc==='remy'&&['meal','refuge'].includes(e.action)));
 }finally{f.dispose();}
});

test('normal-clock café drinking needs physical stations for both staff and customer',async t=>{
 const {createCityWater,createResidentWaterRounds}=await import('../public/city-water.js');
 const {REAL_GAME_MINUTES_PER_SECOND}=await import('../public/real-game-clock.js');
 const venue='cafe',start=629.5,worker='oscar',guest='nami',ids=[worker,guest];
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:ids,
  simulationOptions:{startMinute:start,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,openAvenue:true,autonomousLife:true,offlineCatchUp:false}});
 try{
  const network=createCityWater(null,{residents:ids});
  const witness=id=>f.explore.foodStationVisit(id,venue,'water');
  const receipts=[],seen=new Map();
  const rounds=createResidentWaterRounds(network,{pilot:ids,outletFor:()=>venue,allowPublicWait:true,
   workplaceFor:(n,b)=>b.place===venue&&(n.plan.waterDuty||f.explore.confirmedWorkPresence(n.id,venue))?venue:null,
   outletOpen:()=>true,onDrink:(id,minute,place)=>receipts.push({id,minute,place,at:witness(id)?.stationId})});
  f.clock.minute=start;
  for(const id of ids)f.npc(id).hunger=35;
  f.sim.installResidentDirections((n,_,m)=>{
   const base=n.id===worker?{kind:'work',place:venue,key:'water-work-test',day:0,label:'Prépare le comptoir',advancesCraft:false}:
    {kind:'leisure',place:'home',key:'water-guest-test',day:0,homeTask:'personal'};
   return rounds.plan(n,base,m,true)||base;
  });
  f.enter(venue);
  let guestWalked=false;
  for(let i=0;i<4200;i++){
   f.sim.advance(.25);f.clock.minute=f.sim.minute;f.step(.25);
   if(f.npc(guest).plan.waterDuty&&f.explore.residentLocator(guest,{sync:false,access:false})?.kind==='street')guestWalked=true;
   for(const id of ids){const row=witness(id);if(row)seen.set(id,row.stationId);}
   rounds.advance(f.sim.minute,.25,{active:true,at:(id,key)=>f.npc(id).plan.key===key&&!!witness(id)});
   if(receipts.length===2&&f.npc(worker).plan.key==='water-work-test')break;
  }
  assert.ok(guestWalked,'the visitor crosses the street before being served');
  assert.equal(seen.get(worker),'cafe:10');assert.equal(seen.get(guest),'cafe:water');
  assert.deepEqual(receipts.map(r=>r.id).sort(),ids.slice().sort());
  assert.equal(receipts.find(r=>r.id===worker).at,'cafe:10');assert.equal(receipts.find(r=>r.id===guest).at,'cafe:water');
  assert.ok(ids.every(id=>network.hydration(id,631).drank===1));
  assert.equal(network.view().potable,18);
  assert.equal(f.npc(worker).plan.key,'water-work-test');
  t.diagnostic(JSON.stringify({receipts,guestWalked,endingReserve:network.view()}));
 }finally{f.dispose();}
});

test('Romy finishes enough of her authored late breakfast before drinking at her real own kitchen tap',async t=>{
 const {lifePlan}=await import('../simulation.mjs');
 const {createCityDirector}=await import('../public/city-director.js');
 const {createCityWater,createResidentWaterRounds}=await import('../public/city-water.js');
 const {REAL_GAME_MINUTES_PER_SECOND}=await import('../public/real-game-clock.js');
 const id='romy',start=909.5,outlet='home:'+id;
 assert.equal(lifePlan(id,911).stage,'breakfast');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:[id],simulationOptions:{
  startMinute:start,minutesPerSecond:REAL_GAME_MINUTES_PER_SECOND,openAvenue:true,autonomousLife:true,offlineCatchUp:false}});
 try {
  const cast=f.sim.residents,n=f.npc(id);n.hunger=59;
  const atHome=()=>f.explore.residentLocator(id,{sync:false,access:false})?.ownHome===true;
  const seed=createCityDirector({residents:cast}).snapshot();seed.people[id].pantry=2;
  const model=createCityDirector({residents:cast,saved:seed,mealFallbackPresence:(who,where)=>who===id&&where==='home'&&atHome()});
  const net=createCityWater(null,{residents:[id]});const receipts=[];
  const water=createResidentWaterRounds(net,{pilot:[id],homeOutletFor:()=>f.explore.homeWaterAvailable(id)?outlet:null,
   outletFor:()=>[],outletOpen:p=>p===outlet&&f.explore.homeWaterAvailable(id),
   onDrink:(id,minute,place)=>receipts.push({id,minute,place,station:f.explore.foodStationVisit(id,place,'water')?.stationId,
    before:n.hunger,hadMeal:model.journal().some(e=>e.npc===id&&e.action==='home_meal')})});
  f.sim.installDirector(model);f.sim.installResidentDirections((n,b,m)=>water.plan(n,b,m,true));f.clock.minute=start;
  let resumed=false;
  for(let i=0;i<12000;i++){
   f.sim.advance(.25);f.clock.minute=f.sim.minute;f.step(.25);
   water.advance(f.sim.minute,.25,{active:true,at:(who,key,p)=>n.plan.key===key&&!!f.explore.foodStationVisit(who,p,'water')});
   if(receipts.length&&n.plan.kind==='meal'&&n.plan.place==='home'){resumed=true;break;}
  }
  const scope={minute:f.sim.minute,hunger:n.hunger,stage:n.plan.stage,outletOpen:f.explore.homeWaterAvailable(id),receipts,resumed};
  assert.ok(resumed,JSON.stringify(scope));
  assert.deepEqual(receipts.map(r=>[r.id,r.place,r.station,r.hadMeal]),[[id,outlet,'home:kitchen-water',true]]);
  assert.ok(receipts[0].before<=45);
  assert.equal(net.hydration(id,950).drank,1);assert.equal(net.view().potable,19);
  assert.equal(model.report(id).fridgeFood,1);
  assert.equal(model.journal().filter(e=>e.npc===id&&e.action==='home_meal').length,1);
  t.diagnostic(JSON.stringify(scope));
 }finally{f.dispose();}
});

test('Romy can drink during her authored night visit to the Gare without changing when she sleeps',async t=>{
 const {lifePlan,residentEarlyHydration,LIFE_PROFILES}=await import('../simulation.mjs');
 const {resolveVisibleResidentActivity}=await import('../public/visible-resident-activity.js');
 const {REAL_GAME_MINUTES_PER_SECOND:rate}=await import('../public/real-game-clock.js');
 const {createCityWater,createResidentWaterRounds}=await import('../public/city-water.js');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const id='romy',venue='gare',start=179.5;
 const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 assert.equal(lifePlan(id,181).place,venue);assert.equal(cityVenueOpenAt(service,venue,181),true);
 assert.equal(lifePlan(id,445).kind,'rest');assert.equal(lifePlan(id,895).stage,'hygiene-morning');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:[id,'axel'],simulationOptions:{
  startMinute:start,minutesPerSecond:rate,openAvenue:true,autonomousLife:true,offlineCatchUp:false}});
 try{
  const net=createCityWater(null,{residents:[id]});
  const n=f.npc(id),receipts=[];n.hunger=35;
  const here=()=>f.explore.residentLocator(id,{sync:false,access:false});
  const seen=()=>f.explore.foodStationVisit(id,venue,'water');
  const rounds=createResidentWaterRounds(net,{pilot:[id],earlyHydration:residentEarlyHydration,
   outletFor:()=>here()?.loc?.venueId===venue?venue:[],outletOpen:(p,m)=>p===venue&&cityVenueOpenAt(service,p,m),
   onDrink:(who,minute,place)=>receipts.push({who,minute,place,station:seen()?.stationId})});
  f.sim.installFoodWorkApproach(f.explore.workApproach);
  f.sim.installResidentDirections((n,b,m)=>rounds.plan(n,b,m,true));
  f.clock.minute=start;f.enter(venue);
  let sawWalk=false,regularSeat=false,visibleSip=false;
  for(let i=0;i<2400;i++){
   f.sim.advance(.25);f.clock.minute=f.sim.minute;const rows=f.step(.25);
   sawWalk||=here()?.kind==='street'&&here()?.walking===true;
   const a=rows.find(x=>x.id===id);
   if(seen()&&a)visibleSip||=resolveVisibleResidentActivity(a,{indoors:true,venueId:venue,stations:f.explore.room.activityStations})?.pose==='drink-water';
   rounds.advance(f.sim.minute,.25,{active:true,at:(id,key,place)=>place===venue&&n.plan.key===key&&!!seen()});
   if(receipts.length&&n.plan.kind==='leisure'&&rows.some(a=>a.id===id&&a.activityStationId&&a.activityStationId!=='gare:water'&&a.motionPhase==='active')){regularSeat=true;break;}
  }
  const observed={minute:f.sim.minute,receipts,sawWalk,regularSeat,visibleSip,plan:n.plan.stage,actual:here()?.loc?.venueId};
  assert.ok(sawWalk&&regularSeat&&visibleSip,JSON.stringify(observed));
  assert.deepEqual(receipts.map(r=>[r.who,r.place,r.station]),[[id,venue,'gare:water']]);
  assert.ok(receipts[0].minute>=180&&receipts[0].minute<190);
  assert.equal(net.view().potable,19);assert.equal(net.hydration(id,189).drank,1);
  t.diagnostic(JSON.stringify(observed));
 }finally{f.dispose();}
});

test('Romy pays once at the Cantine, drinks at its fountain, and resumes the same meal without stepping outside',async t=>{
 const {lifePlan,LIFE_PROFILES}=await import('../simulation.mjs');
 const {REAL_GAME_MINUTES_PER_SECOND:rate}=await import('../public/real-game-clock.js');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const {createCityDirector}=await import('../public/city-director.js');
 const {createCityWater,createResidentWaterRounds}=await import('../public/city-water.js');
 const id='romy',staff='alba',place='cantine',start=1149.5;
 const service=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 assert.equal(lifePlan(id,1151).place,place);
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:[id,staff],
  simulationOptions:{startMinute:start,minutesPerSecond:rate,openAvenue:true,autonomousLife:true,physicalCantineMeals:true,offlineCatchUp:false}});
 try{
  const at=who=>f.explore.residentLocator(who,{sync:false,access:false}),n=f.npc(id),cast=f.sim.residents;
  const tap=()=>f.explore.foodStationVisit(id,place,'water'),onSite=who=>at(who)?.loc?.venueId===place;
  let stock=2;const net=createCityWater(null,{residents:[id]}),sips=[];
  const open=(p,m)=>cityVenueOpenAt(service,p,m);
  const water=createResidentWaterRounds(net,{pilot:[id],outletFor:()=>[],mealOutletFor:()=>onSite(id)?place:null,
   outletOpen:(p,m)=>p===place&&open(p,m)&&f.explore.confirmedCantineCounter(staff),
   onDrink:(id,minute,venue)=>sips.push({id,minute,venue,station:tap()?.stationId})});
  const model=createCityDirector({residents:cast,resolveVenue:p=>p===place?{name:place,ownerId:staff,operatorId:staff,roster:[{npcId:staff}]}:null,
   requireCantineArrival:true,venueOpenAt:open,mealFallbackPresence:(who,p)=>p===place&&onSite(who),
   preparedCantine:()=>stock,settlePreparedCantine:e=>{
    if(!stock||e.clerkId!==staff||!f.explore.confirmedCantineCounter(staff)||!e.settle())return false;
    stock--;return {id:'bol_cantine'};
   }});
  f.sim.installDirector(model);f.sim.installFoodWorkApproach(f.explore.workApproach);
  n.credits=22;n.hunger=53;
  f.sim.installResidentDirections((n,b,m)=>n.id===staff?
   {kind:'work',place,key:'alba-water-test-at-counter',label:'Sert au comptoir',day:0,advancesCraft:false}:water.plan(n,b,m,true));
  f.clock.minute=start;f.enter(place);
  let receipt=null,started=false,leftRoom=false,resumed=false;
  for(let i=0;i<24000;i++){
   f.sim.advance(.25);f.clock.minute=f.sim.minute;
   const list=f.step(.25);
   receipt??=model.journal().find(e=>e.npc===id&&e.action==='meal');
   if(n.plan.waterDuty&&n.plan.place===place)started=true;
   if(started&&at(id)?.kind==='street')leftRoom=true;
   water.advance(f.sim.minute,.25,{active:true,at:(who,key,p)=>who===id&&key===n.plan.key&&p===place&&!!tap()});
   if(sips.length&&n.plan.kind==='meal'&&list.some(a=>a.id===id&&a.motionPhase==='active'&&a.activityPose==='sit-eat')){resumed=true;break;}
  }
  const state={receipt,stock,sips,started,leftRoom,resumed,minute:f.sim.minute,plan:n.plan,here:at(id)?.loc?.venueId};
  assert.ok(receipt&&receipt.cost===6&&started&&!leftRoom&&resumed,JSON.stringify(state));
  assert.equal(stock,1);assert.equal(n.credits,16);assert.equal(net.view().potable,19);
  assert.equal(model.journal().filter(e=>e.npc===id&&e.action==='meal').length,1);
  assert.deepEqual(sips.map(s=>[s.id,s.venue,s.station]),[[id,place,'cantine:water']]);
  t.diagnostic(JSON.stringify(state));
 }finally{f.dispose();}
});

test('an active mission street guide keeps directions visible without moving or saving the player',()=>{
 const f=fixture({}, {isStreetPositionSafe:()=>true,getServiceState:id=>({venueId:id,venueOpen:true})});
 try{
  const guide=f.document.querySelector('#missionStreetGuide');
  assert.equal(guide.hidden,true);
  const original={...f.host.player},snap=structuredClone(f.explore.snapshot()),saves=f.state.saves;
  assert.equal(f.explore.routeToVenue('archives',true),true);
  f.explore.tick(1,true);
  assert.equal(guide.hidden,false);
  assert.match(guide.textContent,/Archives des voix/i);
  assert.match(guide.textContent,/Niveau \d/);
  assert.match(guide.textContent,/Devant toi · \d+ m/);
  assert.equal(f.host.player.x,original.x);assert.equal(f.host.player.z,original.z);
  assert.deepEqual(f.explore.snapshot().campaign,snap.campaign);assert.equal(f.state.saves,saves);
  f.host.player.yaw+=Math.PI;
  f.explore.tick(9,true);
  assert.match(guide.textContent,/Derrière toi/);
  f.enter('archives');f.explore.tick(10,true);
  assert.equal(guide.hidden,true);
 }finally{f.dispose();}
});

test('the grocery friend rendezvous is witnessed and journalled even when the player stays outside',async()=>{
 const {lifePlan}=await import('../simulation.mjs');
 const {createNeighbourLife,groceryFriendMeetingWitness}=await import('../public/neighbour-life.js');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>false,simulationCast:['axel','orion']});
 try{
  const minute=3945,people=f.sim.residents;
  for(const n of people)Object.assign(n,{plan:lifePlan(n.id,minute),energy:85,hunger:22,toilet:10});
  const witness=id=>f.explore.socialWitness(id),locate=n=>f.explore.residentLocator(n.id,{sync:false,access:false}).loc;
  const confirmed=(a,b,place)=>groceryFriendMeetingWitness(a,b,place,witness,
   (x,y,c)=>isPlayerGreetingSightClear({...x,y:1.54},y,c,1.54));
  const model=createNeighbourLife({residents:people,allowDistantSpeech:true,groundedOnly:true,purposefulSpeech:true,realTime:true,scheduledFriendWitness:confirmed});
  for(let step=0;step<400;step++){
   f.step(.25);
   model.advance({time:step*.25,minute:minute+step/240,locate,visibleRoom:'street',visibleActors:[]});
  }
  assert.equal(f.explore.current,null);
  assert.equal(confirmed(...people,'epicerie'),true);
  assert.ok(model.archive().rows.some(r=>r.place==='epicerie'&&r.outcome==='complete'&&r.people.includes('axel')&&r.people.includes('orion')));
 }finally{f.dispose();}
});

test('mission guide asks for F only at the selected storefront, not the hall of the same building',()=>{
 const f=fixture({}, {streetFrontages:true,getServiceState:id=>({venueId:id,venueOpen:true})});
 try{
  const id='cafe',building=f.explore.catalog.buildings.find(b=>b.id===f.explore.catalog.venueBuilding[id]);
  const shop=building.storefronts.find(x=>x.venueId===id);
  assert.ok(shop);
  assert.equal(f.explore.routeToVenue(id,true),true);
  const face=door=>Object.assign(f.host.player,{x:door.x-Math.sin(door.yaw),z:door.z+Math.cos(door.yaw),yaw:door.yaw});
  const guide=f.document.querySelector('#missionStreetGuide');
  face(building.door);const before={...f.host.player};f.explore.tick(1,true);
  assert.doesNotMatch(guide.textContent,/F · Ouvrir l’entrée/,'the hall would open a different entrance');
  assert.deepEqual(f.host.player,before);
  face(shop.door);f.explore.tick(2,true);
  assert.match(guide.textContent,/F · Ouvrir l’entrée/);
 }finally{f.dispose();}
});

for(const place of ['place','bar','cafe','jardin','marche'])test('an offscreen outing needs two witnessed actors at '+place,async()=>{
 const {createCityOutings,outingMeetingWitness}=await import('../public/city-outings.js');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const f=fixture({}, {cantinePreparedOnly:true, simulationCast:['alba','vega']});
 try{
  const people=f.sim.residents,minute=1020,b=f.explore.catalog.buildings.find(x=>x.id===f.explore.catalog.venueBuilding[place]);
  const venue={type:'venue',venueId:place,buildingId:b.id};
  const canMeet=(a,c,p)=>outingMeetingWitness(a,c,p,id=>f.explore.socialWitness(id),(x,y,colliders)=>isPlayerGreetingSightClear({...x,y:1.54},y,colliders,1.54));
  const free={day:0,key:'free',kind:'leisure',place:'place'};
  const events=[];
  const model=createCityOutings({residents:people,places:{[place]:{}},relation:()=>({friendship:70}),planAt:()=>free,canMeet,onAction:r=>events.push(r)});
  for(const [i,n] of people.entries())Object.assign(n,{plan:{...free},energy:85,hunger:22,toilet:10,social:i?50:16});
  const offer=model.scene(...people,{place,minute}).outing;
  assert.equal(model.complete(offer,{minute:minute+1}),true);
  for(const [i,n] of people.entries()){
   const door=b.storefronts?.find(s=>s.venueId===place)?.door||b.door,outward=2.7+i*1.2;
   Object.assign(n,{x:door.x-Math.sin(door.yaw)*outward,z:door.z+Math.cos(door.yaw)*outward,
    plan:{...free,outdoor:true},route:[],walking:false});
  }
  f.step(.25);
  for(const n of people)n.plan=model.plan(n,free,offer.start);
  // Same scheduled venue is not the location witness; wait for the real doors and interior path.
  model.advance({minute:offer.start,locate:()=>venue});
  assert.equal(events.length,1);
  for(let i=0;i<400&&events.length===1;i++){
   f.step(.25);
   model.advance({minute:offer.start+i/240,locate:n=>f.explore.residentLocator(n.id,{sync:false,access:false}).loc});
  }
  assert.equal(f.explore.current,null);
  assert.equal(events.at(-1).status,'met');
  const actors=people.map(n=>f.explore.socialWitness(n.id).actor);
  assert.ok(actors.every(a=>a.activityStationId?.includes('outing-chat')));
  assert.equal(new Set(actors.map(a=>a.activityStationId)).size,2);
  assert.ok(distance(...actors)<=2.55);
 }finally{f.dispose();}
});

for(const playerOnSite of [true,false])test('a newly blocked Café post stops counting without waiting for another render, '+(playerOnSite?'onscreen':'offscreen'),()=>{
 let obstruction=null;
 const f=fixture({}, {cantinePreparedOnly:true,getRoomPropColliders:loc=>loc?.venueId==='cafe'&&obstruction?[obstruction]:[]});
 try{
  f.outside('tao','cafe');
  f.step();f.inside('tao','cafe');
  f.until(()=>f.explore.confirmedWorkPresence('tao','cafe'));
  if(playerOnSite){f.enter();f.step();}
  const witness=f.explore.socialWitness('tao');
  const station=witness.layout?.activityStations.find(s=>s.id===witness.actor?.activityStationId);
  assert.ok(station&&f.explore.confirmedWorkPresence('tao','cafe'));
  const frame=f.state.frame;
  obstruction={x:station.x,z:station.z,w:.6,d:.6};
  assert.equal(f.explore.confirmedWorkPresence('tao','cafe'),false,'the old pose is not work at a physically blocked station');
  assert.equal(f.state.frame,frame,'a read cannot advance the scene');
  obstruction=null;
  assert.equal(f.explore.confirmedWorkPresence('tao','cafe'),true,'removing the obstruction restores the genuine witness');
 }finally{f.dispose();}
});

test('a closed Café save resumes outside its own street door, not at the neighboring hall',()=>{
 const settings={streetFrontages:true},live=fixture({},settings);
 let saved;
 try{
  live.enter('cafe');saved=live.explore.snapshot();
  assert.equal(saved.location.venueId,'cafe');
 }finally{live.dispose();}
 const closedMessage='Le Café est fermé pour cette permanence.';
 const f=fixture(saved,{...settings,getServiceState:venueId=>({
  venueId,venueOpen:venueId!=='cafe',deskOpen:false,staffPresentIds:[],staffBusyIds:[],alwaysAvailable:[],label:closedMessage
 })});
 try{
  const building=f.explore.catalog.buildings.find(b=>b.id===saved.location.buildingId);
  const shop=building.storefronts.find(x=>x.venueId==='cafe');
  assert.ok(shop&&distance(shop.door,building.door)>3.15);
  assert.equal(f.explore.restoreLocation(),false,'do not restore as if still inside');
  assert.equal(f.explore.current,null);
  assert.ok(distance(f.host.player,shop.door)<distance(f.host.player,building.door),'the Café frontage is the exit used');
  assert.equal(f.host.player.yaw,shop.door.yaw);
  assert.match(f.explore.locationResumeNotice,/Le Café est fermé/);
  assert.doesNotMatch(f.toasts.at(-1),/F pour entrer/);
  assert.equal(f.state.saves,0,'fallback cannot write before the world restores');
 }finally{f.dispose();}
});

test('the Observatory labels a corroborated street route obstruction, not a door queue or a lingering report',async()=>{
 const {createObserverMobility}=await import('../public/observer-mobility.js');
 const f=fixture();
 try{
  const n=f.outside('leon','atelier');
  f.step();
  const view=()=>f.explore.residentLocator(n.id,{sync:false,access:false});
  const mobility=createObserverMobility();
  const observe=time=>{mobility.sample(time,600,[n],view);return mobility.rows();};
  assert.equal(view().kind,'street');
  assert.deepEqual(observe(0),[]);
  n.trafficWait=2;
  assert.equal(view().waitReason,null,'not a door queue');
  assert.equal(view().walking,false,'the stopped walking animation does not cancel the underlying route');
  assert.equal(view().routeObstructed,true);
  assert.match(observe(.5)[0]?.label??'',/Trajet ralenti par un obstacle/);
  const x=n.x;n.x+=2;
  assert.deepEqual(observe(1),[],'the visible actor must agree with the source position');
  n.x=x;
  assert.match(observe(1.5)[0]?.label??'',/obstacle/);
  n.trafficWait=0;
  assert.deepEqual(observe(2),[]);
 }finally{f.dispose();}
});

test('ordinary leisure visitors at the Virage get physical background witnesses without a booking',()=>{
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['ines','vega'],getServiceState:id=>({venueId:id,venueOpen:true})});
 try{
  for(const [i,n] of f.sim.residents.entries())f.outside(n.id,'bar',3+i);
  f.step(.25);
  for(const n of f.sim.residents){
   f.inside(n.id,'bar');n.plan={key:n.id+':pause',kind:'leisure',place:'bar',serviceInterior:true};
  }
  f.until(()=>f.sim.residents.every(n=>f.explore.socialWitness(n.id)?.actor),700);
  assert.equal(f.explore.current,null);
  for(const n of f.sim.residents){
   const w=f.explore.socialWitness(n.id);
   assert.equal(w.view.loc.venueId,'bar');
   assert.equal(w.actor.plan.key,n.plan.key);
   assert.equal(w.actor.motionPhase,'active');
  }
 }finally{f.dispose();}
});

test('Lyra and Sélène meet and talk at the Observatory even when the player stays outside',async()=>{
 const {lifePlan}=await import('../simulation.mjs');
 const {createNeighbourLife,scheduledFriendMeetingWitness}=await import('../public/neighbour-life.js');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['lyra','selene']});
 try{
  const minute=6065,people=f.sim.residents;
  for(const n of people){
   assert.equal(lifePlan(n.id,minute).meetingId,'lyra:selene');
   Object.assign(n,{plan:lifePlan(n.id,minute),energy:85,hunger:22,toilet:10});
  }
  const witness=id=>f.explore.socialWitness(id),locate=n=>f.explore.residentLocator(n.id,{sync:false,access:false}).loc;
  const confirmed=(a,b,place)=>scheduledFriendMeetingWitness(a,b,place,witness,
   (x,y,c)=>isPlayerGreetingSightClear({...x,y:1.54},y,c,1.54));
  const model=createNeighbourLife({residents:people,allowDistantSpeech:true,groundedOnly:true,purposefulSpeech:true,realTime:true,scheduledFriendWitness:confirmed});
  for(let step=0;step<400;step++){
   f.step(.25);
   model.advance({time:step*.25,minute:minute+step/240,locate,visibleRoom:'street',visibleActors:[]});
  }
  assert.equal(f.explore.current,null);
  assert.ok(people.every(n=>witness(n.id)?.actor?.activityStationId?.startsWith('observatoire:friend-chat')));
  assert.equal(confirmed(...people,'observatoire'),true);
  assert.ok(model.archive().rows.some(r=>r.place==='observatoire'&&r.outcome==='complete'&&r.people.includes('lyra')&&r.people.includes('selene')));
  people[1].plan={place:'home',kind:'rest',key:'home'};
  f.step(.25);
  assert.equal(confirmed(...people,'observatoire'),false);
 }finally{f.dispose();}
});

test('an offscreen resident actually reaches an unobstructed home station before a chore counts',async()=>{
 const {createInteriorRoom}=await import('../interiors.mjs');
 let obstacle=null;
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['kael'],getRoomPropColliders:loc=>loc?.residentId==='kael'&&obstacle?[obstacle]:[]});
 try{
  const n=f.npc('kael'),key='h0:evening:0';
  n.plan={kind:'leisure',place:'home',homeTask:'clean',key};
  const verify=()=>f.explore.confirmedHouseholdPresence('kael',key,'clean');
  assert.equal(verify(),false);
  f.step(.25);assert.equal(verify(),false,'room assignment does not prove arrival at the station');
  f.until(verify,700);
  assert.equal(f.explore.current,null);
  assert.equal(f.explore.confirmedHouseholdPresence('kael','previous','clean'),false);
  const b=f.explore.catalog.buildings.find(b=>b.id===f.explore.catalog.homeBuilding.kael);
  const natural=createInteriorRoom(b,{type:'apartment',residentId:n.id},[n]);
  const station=natural.activityStations.find(s=>s.kinds.includes('clean'));
  obstacle={x:station.x,z:station.z,w:1,d:1};
  assert.equal(verify(),false,'a physical obstruction invalidates the last observed pose immediately');
  obstacle=null;assert.equal(verify(),true);
  n.plan={...n.plan,kind:'hygiene'};assert.equal(verify(),false);
 }finally{f.dispose();}
});

test('Oscar and Tao use an open public room at 16:10 without opening the Café after hours',async()=>{
 const {lifePlan,LIFE_PROFILES}=await import('../simulation.mjs');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const {createNeighbourLife,scheduledFriendMeetingWitness}=await import('../public/neighbour-life.js');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['oscar','tao']});
 try{
  const minute=2410,people=f.sim.residents,services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
  assert.equal(cityVenueOpenAt(services,'cafe',minute),false);
  for(const n of people){
   const p=lifePlan(n.id,minute);
   assert.equal(p.meetingId,'oscar:tao');
   assert.equal(p.place,'place');
   assert.equal(cityVenueOpenAt(services,p.place,minute),true);
   assert.equal(p.serviceInterior,true);
   Object.assign(n,{plan:p,energy:85,hunger:22,toilet:10});
  }
  const witness=id=>f.explore.socialWitness(id),locate=n=>f.explore.residentLocator(n.id,{sync:false,access:false}).loc;
  const confirmed=(a,b,place)=>scheduledFriendMeetingWitness(a,b,place,witness,
   (x,y,c)=>isPlayerGreetingSightClear({...x,y:1.54},y,c,1.54));
  const model=createNeighbourLife({residents:people,allowDistantSpeech:true,groundedOnly:true,purposefulSpeech:true,realTime:true,scheduledFriendWitness:confirmed});
  for(let step=0;step<400;step++){
   f.step(.25);
   model.advance({time:step*.25,minute:minute+step/240,locate,visibleRoom:'street',visibleActors:[]});
  }
  assert.equal(f.explore.current,null);
  assert.equal(confirmed(...people,'place'),true);
  assert.ok(model.archive().rows.some(r=>r.place==='place'&&r.outcome==='complete'&&r.people.includes('oscar')&&r.people.includes('tao')));
  assert.equal(model.archive().rows.some(r=>r.place==='cafe'),false);
 }finally{f.dispose();}
});

test('Finn and Iris walk to the same open backup and talk offscreen after the garden closes',async()=>{
 const {lifePlan,LIFE_PROFILES,FRIEND_VISITS}=await import('../simulation.mjs');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const {createCityDirector}=await import('../public/city-director.js');
 const {createNeighbourLife,scheduledFriendMeetingWitness}=await import('../public/neighbour-life.js');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const visit=FRIEND_VISITS.find(r=>r.id==='finn:iris'),minute=visit.phase*1440+visit.start;
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:visit.members});
 try{
  const people=f.sim.residents,services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
  const director=createCityDirector({residents:people,venueOpenAt:(id,m)=>cityVenueOpenAt(services,id,m)});
  assert.equal(cityVenueOpenAt(services,'jardin',minute),false);
  for(const n of people){
   const p=director.route(n,lifePlan(n.id,minute),minute);
   assert.equal(p.calendarVenue,'galerie');
   Object.assign(n,{plan:p,energy:85,hunger:22,toilet:10});
  }
  const witness=id=>f.explore.socialWitness(id),locate=n=>f.explore.residentLocator(n.id,{sync:false,access:false}).loc;
  const confirmed=(a,b,place)=>scheduledFriendMeetingWitness(a,b,place,witness,
   (x,y,c)=>isPlayerGreetingSightClear({...x,y:1.54},y,c,1.54));
  assert.equal(confirmed(...people,'galerie'),false);
  const model=createNeighbourLife({residents:people,allowDistantSpeech:true,groundedOnly:true,purposefulSpeech:true,realTime:true,scheduledFriendWitness:confirmed});
  for(let step=0;step<500;step++){
   f.step(.25);model.advance({time:step*.25,minute:minute+step/240,locate,visibleRoom:'street',visibleActors:[]});
  }
  assert.equal(f.explore.current,null);
  assert.equal(confirmed(...people,'galerie'),true);
  assert.equal(model.archive().rows.filter(r=>r.place==='galerie'&&r.outcome==='complete'&&r.people.includes('finn')&&r.people.includes('iris')).length,1);
 }finally{f.dispose();}
});

test('all newly redirected calendar pairs have two usable physical stations in their shared public room',async()=>{
 const {lifePlan,LIFE_PROFILES,FRIEND_VISITS}=await import('../simulation.mjs');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const {createCityDirector}=await import('../public/city-director.js');
 const {scheduledFriendMeetingWitness}=await import('../public/neighbour-life.js');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 let redirected=0;
 for(const visit of FRIEND_VISITS){
  const f=fixture({}, {cantinePreparedOnly:true,simulationCast:visit.members});
  try{
   const people=f.sim.residents,director=createCityDirector({residents:people,venueOpenAt:(id,m)=>cityVenueOpenAt(services,id,m)});
   const from=visit.phase*1440+visit.start,until=visit.phase*1440+visit.end;
   const m=Array.from({length:until-from},(_,i)=>from+i).find(at=>people.every(n=>director.route(n,lifePlan(n.id,at),at).calendarVenue));
   if(m===undefined)continue;
   redirected++;
   for(const n of people)Object.assign(n,{plan:director.route(n,lifePlan(n.id,m),m),energy:85,hunger:22,toilet:10});
   const place=people[0].plan.calendarVenue,witness=id=>f.explore.socialWitness(id);
   const confirmed=(...pair)=>scheduledFriendMeetingWitness(...pair,place,witness,
    (x,y,c)=>isPlayerGreetingSightClear({...x,y:1.54},y,c,1.54));
   for(let step=0;step<450&&!confirmed(...people);step++)f.step(.25);
   assert.equal(confirmed(...people),true,visit.id+' at '+place);
  }finally{f.dispose();}
 }
 assert.equal(redirected,15);
});

test('a calendar visit waits outside an unstaffed Gallery and resumes after actual staff entry',async()=>{
 const {lifePlan,LIFE_PROFILES,FRIEND_VISITS}=await import('../simulation.mjs');
 const {buildServiceCatalog,cityVenueOpenAt,getVenueServiceStatus}=await import('../services.mjs');
 const {createCityDirector}=await import('../public/city-director.js');
 const {createNeighbourLife,scheduledFriendMeetingWitness}=await import('../public/neighbour-life.js');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const visit=FRIEND_VISITS.find(r=>r.id==='finn:iris'),minute=visit.phase*1440+visit.start;
 const services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const service=(venue,at,locations)=>getVenueServiceStatus(venue,{minute:at,catalog:services,residents:f.sim.residents,residentLocations:locations});
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:[...visit.members,'noor'],
  getCalendarVisitServiceState:service,
  getServiceState:venue=>service(venue,f.clock.minute,f.explore.residentLocations())});
 try{
  f.clock.minute=minute;
  const people=visit.members.map(f.npc),noor=f.npc('noor');
  const director=createCityDirector({residents:f.sim.residents,venueOpenAt:(id,m)=>cityVenueOpenAt(services,id,m)});
  const plans=people.map(n=>director.route(n,lifePlan(n.id,minute),minute));
  assert.ok(plans.every(p=>p.calendarVenue==='galerie'));
  assert.equal(lifePlan('noor',minute).place,'galerie');
  assert.equal(cityVenueOpenAt(services,'galerie',minute),true);
  for(const [i,n] of people.entries()){
   f.outside(n.id,'galerie',3+i);
   Object.assign(n,{plan:plans[i],energy:85,hunger:22,toilet:10});
  }
  f.outside('noor','galerie',5);
  f.step(.25);
  for(const n of people)Object.assign(n,{walking:false,route:[]});
  const witness=id=>f.explore.socialWitness(id),locate=n=>f.explore.residentLocator(n.id,{sync:false,access:false}).loc;
  const confirmed=(a,b,place)=>scheduledFriendMeetingWitness(a,b,place,witness,
   (x,y,c)=>isPlayerGreetingSightClear({...x,y:1.54},y,c,1.54));
  const model=createNeighbourLife({residents:people,allowDistantSpeech:true,groundedOnly:true,purposefulSpeech:true,realTime:true,scheduledFriendWitness:confirmed});
  const step=i=>{f.clock.minute=minute+i/240;f.step(.25);model.advance({time:i*.25,minute:f.clock.minute,locate,visibleRoom:'street',visibleActors:[]});};
  const galleryRows=()=>model.archive().rows.filter(r=>r.place==='galerie'&&r.outcome==='complete');
  for(let i=0;i<360;i++)step(i);
  assert.equal(service('galerie',f.clock.minute,f.explore.residentLocations()).venueOpen,false);
  assert.ok(people.every(n=>f.explore.residentLocator(n.id,{sync:false,access:false}).kind==='street'));
  assert.equal(confirmed(...people,'galerie'),false);
  assert.equal(galleryRows().length,0);
  Object.assign(noor,{plan:lifePlan('noor',minute),walking:false,route:[]});
  for(let i=360;i<900;i++)step(i);
  assert.equal(service('galerie',f.clock.minute,f.explore.residentLocations()).venueOpen,true);
  assert.equal(confirmed(...people,'galerie'),true);
  assert.equal(galleryRows().length,1);
  assert.equal(f.explore.current,null);
 }finally{f.dispose();}
});

test('Finn recovers his last earned grocery counter block only once after leaving the shift',async()=>{
 const {createCityDirector,validateDirectorSave}=await import('../public/city-director.js');
 const venue='epicerie',id='finn';
 const f=fixture({}, {cantinePreparedOnly:true,observeGroceryCounter:()=>true,simulationCast:[id],
  simulationOptions:{startMinute:807,minutesPerSecond:1/60,openAvenue:true,pocketVisits:true,autonomousLife:true,offlineCatchUp:false}});
 try{
  const n=f.npc(id),operators=[{id:venue,name:venue,kind:'commerce',operatorId:id,staff:[{npcId:id}]}];
  const make=saved=>createCityDirector({residents:[n],saved,resolveVenue:place=>operators.find(x=>x.id===place),venueOpenAt:()=>true});
  const seed=make().snapshot();seed.stock.treasury=0;
  let director=make(seed),funds=0;
  const bind=()=>{
   director.installVenueBudgets({get:place=>place===venue?{manager:id}:null,spend:({place,kind,amount})=>{
    if(place!==venue||kind!=='payroll'||funds<amount)return false;
    funds-=amount;return true;
   }});
   f.sim.installDirector(director);
  };
  n.credits=20;const xp=n.xp,project=n.project;
  bind();
  f.sim.setWorkPresence((person,where)=>person===id&&where===venue&&f.explore.confirmedWorkPresence(id,venue));
  const step=()=>{f.sim.advance(.5);f.clock.minute=f.sim.minute;f.step(.5);};
  let seen=0;
  while(f.sim.minute<861){
   step();
   if(f.explore.confirmedWorkPresence(id,venue))seen+=.5/60;
   if(seen<44.99)assert.equal(director.snapshot().earnedWages,undefined);
  }
  assert.equal(n.plan.stage==='service-b',false);
  assert.ok(seen>=45);
  assert.equal(n.credits,20);
  const state=JSON.parse(JSON.stringify(director.snapshot()));
  assert.ok(validateDirectorSave(state,person=>person===id));
  assert.equal(state.earnedWages?.length,1);
  assert.equal(state.earnedWages[0].place,venue);
  assert.equal(director.journal().filter(r=>r.action==='wage').length,0);
  director=make(state);funds=3;bind();
  while(f.sim.minute<863)step();
  assert.equal(n.credits,23);assert.equal(funds,0);
  assert.equal(director.snapshot().earnedWages,undefined);
  assert.equal(director.journal().filter(r=>r.action==='wage').length,1);
  assert.equal(director.snapshot().stock.food,seed.stock.food);
  assert.equal(n.xp,xp);assert.equal(n.project,project);
 }finally{f.dispose();}
});

for(const opens of [false,true])test('a confirmed bar outing needs a staffed doorway before it can count as met: '+opens,async()=>{
 const {createCityOutings,outingMeetingWitness}=await import('../public/city-outings.js');
 const {lifePlan,LIFE_PROFILES}=await import('../simulation.mjs');
 const {buildServiceCatalog,cityVenueOpenAt,getVenueServiceStatus}=await import('../services.mjs');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const {createObserverMobility}=await import('../public/observer-mobility.js');
 const services=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}),place='bar';
 const service=(venue,at,locations)=>getVenueServiceStatus(venue,{minute:at,catalog:services,residents:f.sim.residents,residentLocations:locations});
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['alba','vega','nova'],
  getCalendarVisitServiceState:service});
 try{
  const guests=['alba','vega'].map(f.npc),staff=f.npc('nova');
  const free={day:0,key:'free',kind:'leisure',place:'place'},events=[];
  const model=createCityOutings({residents:guests,places:{bar:PLACES.bar},relation:()=>({friendship:70}),planAt:()=>free,
   isOpen:(venue,m)=>cityVenueOpenAt(services,venue,m),onAction:r=>events.push(r),
   canMeet:(a,b,p)=>outingMeetingWitness(a,b,p,f.explore.socialWitness,
    (x,y,c)=>isPlayerGreetingSightClear({...x,y:1.54},y,c,1.54))});
  for(const [i,n] of guests.entries())Object.assign(n,{plan:{...free},energy:85,hunger:22,toilet:10,social:i?50:16});
  const offer=model.scene(...guests,{place:'street',minute:1020})?.outing;
  assert.equal(offer?.venue,place);
  assert.equal(model.complete(offer,{minute:1021}),true);
  f.clock.minute=offer.start;
  assert.equal(lifePlan(staff.id,offer.start).place,place);
  f.outside(staff.id,place,6);
  for(const [i,n] of guests.entries()){
   f.outside(n.id,place,3+i*1.25);
   n.plan=model.plan(n,free,offer.start);
  }
  f.step(.25);
  guests.forEach(n=>Object.assign(n,{route:[],walking:false}));
  const locate=n=>f.explore.residentLocator(n.id,{sync:false,access:false}).loc;
  const step=i=>{f.clock.minute=offer.start+i/240;f.step(.25);model.advance({minute:f.clock.minute,locate});};
  for(let i=0;i<400;i++)step(i);
  assert.equal(service(place,f.clock.minute,f.explore.residentLocations()).venueOpen,false);
  assert.ok(guests.every(n=>!locate(n)));
  assert.deepEqual(events.map(r=>r.status),['planned']);
  const watch=createObserverMobility(),observe=()=>watch.sample((f.clock.minute-offer.start)*60,f.clock.minute,guests,
    n=>f.explore.residentLocator(n.id,{sync:false,access:false}));
  observe();
  assert.ok(watch.rows().some(r=>r.id==='alba'&&r.place===PLACES.bar.name&&/fermé/.test(r.label)));
  assert.ok(watch.rows().every(r=>!/obstruée|passage/.test(r.label)));
  if(opens){
   Object.assign(staff,{plan:lifePlan(staff.id,offer.start),route:[],walking:false});
   for(let i=400;i<1000;i++)step(i);
   assert.equal(service(place,f.clock.minute,f.explore.residentLocations()).venueOpen,true);
   assert.deepEqual(events.map(r=>r.status),['planned','met']);
   observe();assert.deepEqual(watch.rows(),[],'the closed-door signal clears once admitted');
   assert.ok(f.explore.socialWitness('alba')?.actor?.activityStationId.includes('outing-chat'));
  }else{
   model.advance({minute:offer.start+28,locate});
   assert.deepEqual(events.map(r=>r.status),['planned','missed']);
   assert.equal(events.at(-1).metAt,null);
  }
 }finally{f.dispose();}
});

for(const [id,startMinute] of [['tao',1160],['kael',1330],['cora',1400]])test(id+' can listen then note an idea offscreen only after reaching both real home stations',async()=>{
 const {createResidentAudiobooks}=await import('../public/resident-audiobooks.js');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:[id],
   simulationOptions:{startMinute,minutesPerSecond:1/60,openAvenue:true,offlineCatchUp:false}});
 try{
  const n=f.npc(id),log=[];
  const audio=createResidentAudiobooks({baseAt:f.sim.calendarPlan,onEvent:e=>log.push(e)});
  f.sim.installResidentDirections(audio.plan);
  f.sim.replanResident(n.id);
  const reached=()=>f.explore.confirmedHouseholdPresence(n.id,n.plan.key,n.plan.homeTask);
  assert.equal(n.plan.audiobookStep,'listen');
  assert.equal(reached(),false);
  const evidence=new Set();
  for(let i=0;i<600;i++){
   f.step(.25); f.sim.advance(.25);
   if(reached())evidence.add(n.plan.audiobookStep);
   audio.advance({residents:[n],minute:f.sim.minute,seconds:.25,active:true,at:f.explore.confirmedHouseholdPresence});
   if(log.length===2)break;
  }
  assert.deepEqual([...evidence],['listen','note'],JSON.stringify({log,plan:n.plan,minute:f.sim.minute,hunger:n.hunger,energy:n.energy,toilet:n.toilet,where:f.explore.residentLocator(n.id,{sync:false,access:false})}));
  assert.deepEqual(log.map(e=>e.step),['listen','note']);
  assert.equal(f.explore.current,null);
  assert.equal(f.explore.residentLocator(n.id,{sync:false,access:false})?.ownHome,true);
 }finally{f.dispose();}
});

for(const absent of [false,true])test('Marché late-morning service uses a physically witnessed counter; absent='+absent,async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createCityOwnership}=await import('../public/city-ownership.js');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['nami','aisha'],
  simulationOptions:{startMinute:650,minutesPerSecond:1/60,openAvenue:true,offlineCatchUp:false}});
 try{
  const people=f.sim.residents,n=f.npc('nami'),at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
  const ownership=createCityOwnership({residents:people,serviceCatalog:catalog});
  const a=f.npc('aisha');
  f.sim.installResidentDirections((actor,b)=>actor===a&&absent?{...b,kind:'leisure',place:'home',key:'aisha-away',homeTask:'personal'}:null);
  const director=createCityDirector({residents:people,resolveVenue:ownership.venue,venueOpenAt:(p,m)=>cityVenueOpenAt(catalog,p,m),
   mealFallbackPresence:(id,p)=>p==='home'?at(id)?.ownHome===true:at(id)?.loc?.venueId===p,
   mealFallbackStaff:p=>p==='marche'&&f.explore.confirmedWorkPresence('aisha','marche')?'aisha':null});
  n.credits=31;n.hunger=68;
  f.sim.installDirector(director);
  let entered=false,realStaff=false;
  for(let i=0;i<3600;i++){
   f.clock.minute=f.sim.minute;f.step(.25);f.sim.advance(.25);
   entered||=at(n.id)?.loc?.venueId==='marche';
   realStaff||=f.explore.confirmedWorkPresence('aisha','marche');
   const got=director.journal().find(e=>e.npc==='nami'&&e.action===(absent?'home_meal':'meal'));
   if(got)break;
  }
  const rows=director.journal().filter(e=>e.npc==='nami');
  assert.equal(entered,true);
  assert.equal(realStaff,!absent);
  if(absent){
   assert.equal(rows.some(e=>e.action==='meal'),false);
   assert.equal(rows.filter(e=>e.action==='home_meal').length,1);
   assert.equal(n.credits,31);
   assert.equal(at(n.id)?.ownHome,true);
  }else{
   assert.equal(rows.filter(e=>e.action==='meal').length,1);
   assert.equal(rows.find(e=>e.action==='meal').receipt.clerkId,'aisha');
   assert.equal(n.credits,28);
  }
 }finally{f.dispose();}
});

for(const absent of [false,true])test('Marché weekly provisions require a real cashier and leave once; absent='+absent,async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createCityOwnership}=await import('../public/city-ownership.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const {buildServiceCatalog,cityVenueOpenAt}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['hugo','aisha'],
  simulationOptions:{startMinute:2144,minutesPerSecond:1/60,openAvenue:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,n=f.npc('hugo'),at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
  const ownership=createCityOwnership({residents:cast,serviceCatalog:catalog,administrator:'echo'});
  const a=f.npc('aisha');
  f.sim.installResidentDirections((actor,b)=>actor===a&&absent?{...b,kind:'leisure',place:'home',key:'aisha-away',homeTask:'personal'}:null);
  const initial=createCityDirector({residents:cast}).snapshot();initial.people.hugo.pantry=1;
  const director=createCityDirector({residents:cast,saved:initial,resolveVenue:ownership.venue,venueOpenAt:(p,m)=>cityVenueOpenAt(catalog,p,m),
   mealFallbackPresence:(id,p)=>p==='home'?at(id)?.ownHome===true:at(id)?.loc?.venueId===p,
   mealFallbackStaff:p=>p==='marche'&&f.explore.confirmedWorkPresence('aisha','marche')?'aisha':null});
  n.credits=40;n.hunger=48;
  const budgets=createVenueBudgets({venues:ownership.venues,administrator:'echo',now:()=>f.sim.minute});budgets.list();
  director.installVenueBudgets(budgets);
  f.sim.installDirector(director);
  let entered=false,ready=false;
  const original=budgets.get('marche').balance;
  for(let i=0;i<6000;i++){
   f.clock.minute=f.sim.minute;f.step(.25);f.sim.advance(.25);
   entered||=at(n.id)?.loc?.venueId==='marche';
   ready||=f.explore.confirmedWorkPresence('aisha','marche');
   const completed=absent?n.plan.stage==='market-course-ended':director.journal().some(e=>e.npc===n.id&&e.action==='delivery');
   if(completed&&at(n.id)?.ownHome)break;
  }
  const rows=director.journal().filter(e=>e.npc===n.id),receipts=rows.filter(e=>e.action==='pantry');
  assert.equal(entered,true,JSON.stringify({plan:n.plan,clock:f.sim.minute}));
  assert.equal(ready,!absent);
  assert.equal(at(n.id)?.ownHome,true);
  assert.equal(receipts.length,absent?0:1);
  assert.equal(n.credits,40-(receipts[0]?.cost??0));
  assert.equal(budgets.get('marche').balance,original+(receipts[0]?.cost??0));
  assert.equal(director.report(n.id).cargo.pantry,0);
  if(absent)assert.equal(rows.filter(e=>e.action==='blocked'&&e.note.includes('Personne')).length,1);
  else{
   assert.equal(receipts[0].receipt.clerkId,'aisha');
   assert.equal(rows.filter(e=>e.action==='delivery').length,1);
  }
 }finally{f.dispose();}
});

test('Écho handles Hugo’s real Market purchase while Aïsha is on site but not available at the checkout',async()=>{
 const {createCityDirector}=await import('../public/city-director.js');
 const {createCityOwnership}=await import('../public/city-ownership.js');
 const {createVenueBudgets}=await import('../public/venue-budgets.js');
 const {buildServiceCatalog,getVenueServiceStatus,cityVenueOpenAt}=await import('../services.mjs');
 const {LIFE_PROFILES}=await import('../simulation.mjs');
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['hugo','aisha'],
  simulationOptions:{startMinute:2144,minutesPerSecond:1/60,openAvenue:true,offlineCatchUp:false}});
 try{
  const cast=f.sim.residents,n=f.npc('hugo'),a=f.npc('aisha'),at=id=>f.explore.residentLocator(id,{sync:false,access:false});
  const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
  const ownership=createCityOwnership({residents:cast,serviceCatalog:catalog,administrator:'echo'});
  const seed=createCityDirector({residents:cast}).snapshot();seed.people.hugo.pantry=1;
  const terminal=(p,minute)=>getVenueServiceStatus(p,{minute,catalog,residents:cast,residentLocations:f.explore.residentLocations()}).venueOpen;
  const d=createCityDirector({residents:cast,saved:seed,resolveVenue:ownership.venue,venueOpenAt:(p,m)=>cityVenueOpenAt(catalog,p,m),
   retailTerminalOpen:terminal,mealFallbackStaff:()=>null,
   mealFallbackPresence:(id,p)=>p==='home'?at(id)?.ownHome===true:at(id)?.loc?.venueId===p});
  const books=createVenueBudgets({venues:ownership.venues,administrator:'echo',now:()=>f.sim.minute});books.list();
  d.installVenueBudgets(books);
  n.credits=40;n.hunger=48;
  const before=books.get('marche').balance;
  f.sim.installDirector(d);
  let busy=false;
  for(let i=0;i<6200;i++){
   f.clock.minute=f.sim.minute;f.step(.25);f.sim.advance(.25);
   if(!busy&&f.explore.confirmedWorkPresence(a.id,'marche')){busy=true;a.heldInterior=f.explore.residentLocations()[a.id];a.held=true;}
   if(d.journal().some(e=>e.npc===n.id&&e.action==='delivery'))break;
  }
  assert.ok(busy);assert.ok(a.held);assert.ok(at(n.id)?.ownHome);
  const sale=d.journal().filter(e=>e.npc===n.id&&e.action==='pantry');
  assert.equal(sale.length,1,JSON.stringify({journal:d.journal().filter(e=>e.npc===n.id),location:f.explore.residentLocations().aisha,terminal:terminal('marche',f.sim.minute),aisha:a.plan,minute:f.sim.minute,nami:n.plan}));assert.equal(sale[0].receipt.clerkId,null);
  assert.equal(n.credits,34);assert.equal(books.get('marche').balance,before+6);
  assert.match(sale[0].note,/terminal d’Écho/);
 }finally{f.dispose();}
});

test('an ordinary Gallery visit cannot enter before opening staff actually arrive',async()=>{
 const {lifePlan,LIFE_PROFILES}=await import('../simulation.mjs');
 const {buildServiceCatalog,getVenueServiceStatus}=await import('../services.mjs');
 const {createObserverMobility}=await import('../public/observer-mobility.js');
 const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}),venue='galerie';
 const minute=serviceCatalog[venue].roster.find(r=>r.npcId==='noor').blocks[0].start+10;
 const service=(id,at,residentLocations)=>getVenueServiceStatus(id,{minute:at,catalog:serviceCatalog,residents:f.sim.residents,residentLocations});
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['iris','noor'],
  getCalendarVisitServiceState:service});
 try{
  f.clock.minute=minute;
  const iris=f.outside('iris',venue,3),noor=f.outside('noor',venue,6);
  iris.plan={day:0,key:'visit-gallery-alone',kind:'leisure',place:venue,serviceInterior:true,outdoor:false};
  assert.equal(lifePlan('noor',minute).place,venue);
  f.step(.25);Object.assign(iris,{walking:false,route:[]});
  for(let i=0;i<360;i++)f.step(.25);
  const locate=id=>f.explore.residentLocator(id,{sync:false,access:false});
  assert.equal(service(venue,f.clock.minute,f.explore.residentLocations()).venueOpen,false);
  assert.equal(locate(iris.id).kind,'street');
  assert.equal(locate(iris.id).waitReason,'venue-closed');
  const obs=createObserverMobility();obs.sample(91,minute,[iris],n=>locate(n.id));
  assert.match(obs.rows()[0].label,/fermé/);
  Object.assign(noor,{plan:lifePlan('noor',minute),walking:false,route:[]});
  for(let i=0;i<460;i++)f.step(.25);
  assert.equal(service(venue,f.clock.minute,f.explore.residentLocations()).venueOpen,true);
  assert.equal(locate(iris.id).loc?.venueId,venue);
  obs.sample(92,minute,[iris],n=>locate(n.id));
  assert.equal(obs.rows().some(r=>r.id===iris.id),false);
  assert.equal(f.explore.current,null);
 }finally{f.dispose();}
});

test('a player appointment at the Virage sends no arrival notice until its real public door opens',async()=>{
 const {createCityPlayerRequests}=await import('../public/city-player-requests.js');
 const {lifePlan,LIFE_PROFILES}=await import('../simulation.mjs');
 const {buildServiceCatalog,cityVenueOpenAt,getVenueServiceStatus}=await import('../services.mjs');
 const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}),place='bar',minute=1035;
 const service=(venue,at,residentLocations)=>getVenueServiceStatus(venue,{minute:at,catalog:serviceCatalog,residents:f.sim.residents,residentLocations});
 const f=fixture({}, {cantinePreparedOnly:true,simulationCast:['alba','nova'],getCalendarVisitServiceState:service});
 const free={day:0,key:'pause',kind:'leisure',place:'place'};
 try{
  const guest=f.outside('alba',place,3),staff=f.outside('nova',place,6),notices=[];
  Object.assign(guest,{energy:85,hunger:20,toilet:10});
  const model=createCityPlayerRequests({residents:[guest],relation:()=>5,planAt:()=>free,
   isOpen:(venue,m)=>cityVenueOpenAt(serviceCatalog,venue,m),onNotice:r=>notices.push(r)});
  assert.ok(model.appointment(guest.id,place,minute,minute-30).ok);
  guest.plan=model.plan(guest,free,minute);
  f.clock.minute=minute;f.step(.25);
  Object.assign(guest,{walking:false,route:[]});
  const locate=n=>f.explore.residentLocator(n.id,{sync:false,access:false}).loc;
  const step=i=>{f.clock.minute=minute+i/240;f.step(.25);model.advance({minute:f.clock.minute,locate,active:true,withPlayer:()=>false});};
  for(let i=0;i<360;i++)step(i);
  assert.equal(service(place,f.clock.minute,f.explore.residentLocations()).venueOpen,false);
  assert.equal(locate(guest),undefined);
  assert.equal(model.meetings()[0].status,'planned');
  assert.deepEqual(notices,[]);
  assert.equal(lifePlan(staff.id,minute).place,place);
  Object.assign(staff,{plan:lifePlan(staff.id,minute),walking:false,route:[]});
  for(let i=360;i<920;i++)step(i);
  assert.equal(locate(guest)?.venueId,place);
  assert.equal(model.meetings()[0].status,'waiting');
  assert.equal(notices.filter(r=>r.type==='waiting').length,1);
 }finally{f.dispose();}
});

test('offscreen coffee witnesses follow a worker and a seated customer without moving the camera',()=>{
 const f=fixture({}, {cantinePreparedOnly:true});
 try{
  const worker=f.outside('tao','cafe'),guest=f.outside('iris','cafe',1.5);
  f.step();f.inside('tao','cafe');f.inside('iris','cafe');
  guest.plan={key:'cafe-pause',kind:'leisure',place:'cafe',serviceInterior:true};
  const scene=()=>f.explore.cafeCoffeeScene();
  const atStation=(id,valid)=>scene().actors.some(a=>a.id===id&&a.motionPhase==='active'&&
    scene().stations.some(s=>s.id===a.activityStationId&&valid(s)));
  const machine=()=>atStation(worker.id,s=>s.id==='cafe:11');
  const seat=()=>atStation(guest.id,s=>s.seatHeight>0);
  assert.equal(machine(),false);assert.equal(seat(),false);
  f.until(()=>machine()&&seat());
  assert.equal(f.explore.indoors,false);
  f.enter();f.step();
  assert.equal(machine(),true);assert.equal(seat(),true);
  guest.plan={...guest.plan,key:'gone',kind:'work',place:'studio'};
  assert.equal(seat(),false,'a stale pose cannot count after a plan change');
 }finally{f.dispose();}
});

test('reopening mid-departure preserves the visible street position instead of jumping to the route walker',()=>{
 const first=fixture();let snapshot,canonical,visible;
 try{
  first.inside();first.step();
  const n=first.outside('tao','cafe',8);
  first.until(()=>first.street.last.some(r=>r.id==='tao'&&r.streetTransitionPhase==='leaving'));
  first.step(.12);
  visible=first.street.last.find(r=>r.id==='tao');
  canonical={x:n.x,z:n.z};
  assert.ok(distance(visible,canonical)>2);
  snapshot=JSON.parse(JSON.stringify(first.explore.snapshot()));
 }finally{first.dispose();}
 const next=fixture(snapshot);
 try{
  Object.assign(next.outside('tao','cafe',8),canonical);
  const resumed=next.step(0).find(r=>r.id==='tao');
  assert.ok(resumed);
  assert.ok(distance(visible,resumed)<.005, 'saved exterior position must not snap to route walker');
  assert.equal(next.explore.residentLocations().tao,null);
 }finally{next.dispose();}
});
