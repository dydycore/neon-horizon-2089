import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {SOCIAL_GRAPH} from '../lore.mjs';
import {createLifeSimulation, lifePlan, LIFE_PROFILES, PLACES, STREET_MEETUPS} from '../simulation.mjs';
import {buildInteriorCatalog, residentInterior} from '../interiors.mjs';
import {createAmbientDialogue, AMBIENT_DIALOGUE_LIMITS} from '../public/ambient-dialogue.js';

const spawn={x:0,z:27};
function city(){
  const life=createLifeSimulation(characters,null,1000),buildings=[];
  for(const side of [-1,1])for(let z=22;z>-110;z-=18)if(z!==-32)buildings.push({x:side*18,z,w:15,d:13,h:32});
  const catalog=buildInteriorCatalog(buildings,life.residents,PLACES);
  return {life,catalog,street:()=>life.residents.filter(n=>!residentInterior(n,catalog))};
}
function movingPair(){
  const life=createLifeSimulation(characters,null,1000),people=['kael','malik'].map(id=>life.get(id));
  for(const [i,n] of people.entries()){n.x=-5;n.z=16+i;n.route=[{x:-5,z:22},{...n.destination}];n.walking=true;}
  const controller=createAmbientDialogue({residents:life.residents,relationships:SOCIAL_GRAPH});
  const update=(time,extra={})=>controller.update({time,visibleResidents:people,observer:spawn,...extra});
  update(0);update(2);assert.equal(update(3).length,1);
  return {life,people,controller,update,states:()=>controller.participantStates()};
}
const positions=people=>people.map(n=>({id:n.id,x:n.x,z:n.z}));

test('the opening avenue has six nearby outdoor neighbours, distributed on both sides',()=>{
  const {life,street}=city(),visible=street(),near=visible.filter(n=>Math.hypot(n.x-spawn.x,n.z-spawn.z)<21);
  assert.equal(near.length,6);
  assert.deepEqual(near.map(n=>n.id).sort(),['freya','jade','kael','kian','malik','miko']);
  assert.equal(near.filter(n=>n.x<0).length,2);
  assert.ok(Math.max(...near.map(n=>n.z))-Math.min(...near.map(n=>n.z))>15);
  for(const n of near){assert.ok(n.plan.outdoor);assert.equal(n.held,false);assert.ok(Math.hypot(n.x,n.z-27)>5);}
  for(const a of near)for(const b of near)if(a.id!==b.id)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>1.5);
  assert.ok(life.residents.filter(n=>n.plan.kind==='work').length>=12);
  assert.equal(life.residents.filter(n=>n.plan.kind==='rest').length,3);
  assert.ok(life.residents.some(n=>n.z<-95),'the rest of the city stays inhabited');
});

test('a canonical exchange is available from arrival, and another further along the avenue',()=>{
  const {life,street}=city();
  for(const [observer,expected] of [[spawn,'kael:malik'],[{x:4,z:8},'kian:miko']]){
    const controller=createAmbientDialogue({residents:life.residents,relationships:SOCIAL_GRAPH});
    let line;
    for(const time of [0,2,3])line=controller.update({time,visibleResidents:street(),observer})[0];
    assert.equal(line?.edgeId,expected);
    assert.equal(controller.participantStates().length,2);
  }
});

test('street meetings recur, expire, and never override work, meals or private time',()=>{
  for(const meeting of STREET_MEETUPS)for(const [id]of meeting.members){
    for(const day of [0,4]){
      const inside=lifePlan(id,day*1440+1100);
      assert.equal(inside.outdoor,true);assert.equal(inside.kind,'social');assert.equal(inside.place,meeting.place);
      assert.equal(lifePlan(id,day*1440+meeting.end).outdoor,undefined);
    }
    const p=LIFE_PROFILES[id];
    for(let offset=0;offset<1440;offset++){
      const plan=lifePlan(id,p.shift+offset);
      if(offset<180||offset>=240&&offset<480)assert.equal(plan.kind,'work');
      if(offset>=180&&offset<240)assert.equal(plan.kind,'meal');
      if(offset>=840&&offset<1380)assert.equal(plan.outdoor,undefined);
    }
  }
});

test('v1 saved residents walk to new appointments without teleporting or losing earned history',()=>{
  const {life}=city(),saved=life.snapshot(1000);
  for(const [index,r]of saved.residents.entries())if(STREET_MEETUPS.some(m=>m.members.some(([id])=>r.id===id))){
    Object.assign(r,{x:index%2?5.5:-5.5,z:-60-index/5,xp:39,project:24,bond:70,credits:219,journal:[{minute:1000,text:'Un progrès conservé.'}]});
  }
  const before=structuredClone(saved),restored=createLifeSimulation(characters,saved,1000);
  assert.deepEqual(saved,before);
  for(const r of saved.residents){const n=restored.get(r.id);assert.equal(n.x,r.x);assert.equal(n.z,r.z);for(const key of ['xp','project','bond','credits','journal'])assert.deepEqual(n[key],r[key]);}
  const kael=restored.get('kael'),old={x:kael.x,z:kael.z};assert.equal(kael.walking,true);
  restored.advance(.1);assert.ok(Math.hypot(kael.x-old.x,kael.z-old.z)<.2);
});

test('participants face actual room-local positions and exchange speaker/listener roles without mutating input',()=>{
  const people=[{id:'kael',x:12,z:-2,plan:{kind:'social',key:'one'}},{id:'malik',x:10,z:-3,plan:{kind:'leisure',key:'two'}}],before=structuredClone(people);
  const controller=createAmbientDialogue({residents:people,relationships:SOCIAL_GRAPH});
  const update=time=>controller.update({time,visibleResidents:people,roomKey:'building:atelier:2'});
  update(0);update(2);const line=update(3)[0],states=controller.participantStates();
  assert.ok(Object.isFrozen(states));
  assert.ok(states.every(Object.isFrozen));
  for(const state of states){
    const a=people.find(n=>n.id===state.id),b=people.find(n=>n.id===state.partnerId);
    assert.equal(state.heading,Math.atan2(b.x-a.x,b.z-a.z));
    assert.equal(state.roomKey,'building:atelier:2');assert.equal(state.planKey,a.plan.key);
    assert.equal(state.speaking,state.id===line.speakerId);assert.equal(state.listening,!state.speaking);
    assert.ok(state.expiresAt-state.startedAt<=AMBIENT_DIALOGUE_LIMITS.maxHoldSeconds);
  }
  update(line.expiresAt+.01);
  assert.notEqual(controller.participantStates().find(n=>n.speaking).id,states.find(n=>n.speaking).id);
  assert.equal(controller.participantStates()[0].expiresAt,states[0].expiresAt);
  update(states[0].expiresAt+.01);assert.deepEqual(controller.participantStates(),[]);
  assert.deepEqual(people,before);
});

test('every scene interruption and even a non-work plan change releases both pose requests',()=>{
  for(const change of [{paused:true},{chatNpcId:'nova'},{roomKey:'other'},{visibleResidents:[]},{time:NaN},'new-plan','service','unavailable']){
    const f=movingPair();
    if(change==='new-plan')f.people[0].plan={...f.people[0].plan,key:'next-social'};
    if(change==='service')f.people[0].plan={...f.people[0].plan,serviceInterior:true};
    if(change==='unavailable')f.people[0].canTalk=false;
    f.update(3.1,typeof change==='string'?{}:change);
    assert.deepEqual(f.states(),[],String(change));
  }
});

test('a brief stop holds only the pair, preserves routes and needs, and never persists choreography',()=>{
  const f=movingPair(),before=positions(f.people),routes=f.people.map(n=>structuredClone(n.route)),snapshot=f.life.snapshot(1000),nova=f.life.get('nova'),novaBefore=positions([nova]);
  f.life.setAmbientParticipants(f.states(),{time:3});
  assert.deepEqual(f.life.snapshot(1000),snapshot,'setting a pose itself makes no saved-state changes');
  f.life.advance(.5);
  assert.deepEqual(positions(f.people),before);assert.notDeepEqual(positions([nova]),novaBefore);
  for(const [i,n]of f.people.entries()){assert.equal(n.held,false);assert.equal(n.walking,false);assert.deepEqual(n.route,routes[i]);assert.ok(n.hunger>snapshot.residents.find(r=>r.id===n.id).hunger);}
  const restored=createLifeSimulation(characters,f.life.snapshot(1000),1000);
  assert.ok(restored.get('kael').walking);assert.equal(restored.get('kael').held,false);
  f.life.setAmbientParticipants([],{time:4});f.life.advance(.5);
  assert.notDeepEqual(positions(f.people),before);assert.ok(f.people.every(n=>n.walking));
});

test('stale holds expire without a controller update and cannot be renewed with the same exchange',()=>{
  const f=movingPair(),states=f.states(),before=positions(f.people);
  f.life.setAmbientParticipants(states,{time:3});
  f.life.advance(AMBIENT_DIALOGUE_LIMITS.maxHoldSeconds+.1);
  assert.notDeepEqual(positions(f.people),before);
  const current=positions(f.people);
  f.life.setAmbientParticipants(states,{time:3.1});f.life.advance(.1);
  assert.notDeepEqual(positions(f.people),current,'retired exchange cannot freeze the route again');
});

test('pause, offline catch-up, player conversations and a scheduled transition never retain holds',()=>{
  for(const mode of ['pause','offline','chat','schedule']){
    const f=movingPair(),before=positions(f.people);
    f.life.setAmbientParticipants(f.states(),{time:3});
    if(mode==='pause'){f.life.paused=true;f.life.advance(.1);f.life.paused=false;}
    if(mode==='offline')f.life.advance(.1,{offline:true});
    if(mode==='chat'){f.life.meet('nova');assert.ok(f.life.get('nova').held);}
    if(mode==='schedule')f.life.minute=1199.9;
    f.life.advance(.5);
    assert.notDeepEqual(positions(f.people),before,mode);
    assert.ok(f.people.every(n=>!n.held),mode);
  }
});

test('malformed or unauthorized hold states fail closed',()=>{
  for(const edit of [s=>s.slice(0,1),s=>[s[0],s[0]],s=>s.map(n=>({...n,planKey:'stale'})),s=>s.map(n=>({...n,heading:NaN})),s=>s.map(n=>({...n,expiresAt:2})),s=>s.map(n=>({...n,partnerId:'nova'}))]){
    const f=movingPair(),before=positions(f.people);
    f.life.setAmbientParticipants(edit(f.states()),{time:3});f.life.advance(.1);
    assert.notDeepEqual(positions(f.people),before);
  }
});
