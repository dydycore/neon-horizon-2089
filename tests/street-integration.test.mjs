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
        pendingEntrySnapshot:locations=>engine.pendingEntrySnapshot(locations),reset:()=>engine.reset(),phase:id=>engine.phase?.(id),ownsStreet:id=>engine.ownsStreet?.(id),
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
function fixture(saved={},overrides={}) {
  const oldDocument=globalThis.document,document=domFixture();globalThis.document=document;
  const buildings=[];
  for(const side of [-1,1])for(let z=22;z>-110;z-=18){if(z===-32)continue;for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});}
  buildings.push({x:0,z:-115,w:16,d:13,h:64});
  const sim=createLifeSimulation(characters,null,1000);
  for(const n of sim.residents)Object.assign(n,{plan:{key:'home',kind:'rest',place:'home'},route:[],walking:false,held:false});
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
