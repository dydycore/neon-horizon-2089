import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {createLifeSimulation,LIFE_PROFILES} from '../simulation.mjs';
import {isPlayerGreetingSightClear} from '../public/player-greetings.js';
import {createResidentInitiatives} from '../public/resident-initiative.js';
import {createResidentBeliefs} from '../public/resident-beliefs.js';

const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('const goalStationRooms='),source.indexOf('\nresidentGoals=createResidentLifeGoals'));
const building={id:'b-atelier',floorCount:5,venueFloors:{atelier:0},w:18,d:16,units:[]};
const at={type:'venue',venueId:'atelier',buildingId:building.id};
const room=createInteriorRoom(building,at,characters),sim=createLifeSimulation(characters),nova=sim.get('nova');
nova.plan={kind:'work',place:'atelier',key:'shift'};
const [seated]=layoutInteriorResidents([nova],room);
const visible=(renderNpcs,selected=true,npcs=[])=>new Function('life','explore','renderNpcs','npcs','groundedSocialLocation','layoutInteriorResidents','createInteriorRoom','isPlayerGreetingSightClear',code+';return {witnessedGoalStation,witnessedNovaTrial};')(
 {minute:650},{current:selected?at:null,room,catalog:{buildings:[building]}},renderNpcs,npcs,()=>at,layoutInteriorResidents,createInteriorRoom,isPlayerGreetingSightClear);

test('Nova’s ordinary atelier shift uses a real sketch desk, and the inquiry refuses a doorway or an approaching pose',()=>{
 assert.equal(seated.activityPose,'sit-work');
 const inRoom={...seated,motionPhase:'active'};
 assert.ok(visible([inRoom]).witnessedGoalStation(nova,at,{sketch:true}));
 assert.equal(visible([{...inRoom,x:inRoom.x+1}]).witnessedGoalStation(nova,at,{sketch:true}),false);
 assert.equal(visible([{...inRoom,motionPhase:'arriving'}]).witnessedGoalStation(nova,at,{sketch:true}),false);
 assert.ok(visible([],false,[nova]).witnessedGoalStation(nova,at,{sketch:true}));
});
test('proximity and sight, not the building or an earlier conversation, prove a witness to Nova’s completed work',()=>{
 const a={...seated,motionPhase:'active'},b={id:'kael',x:a.x+1.1,z:a.z+.6,motionPhase:'active'};
 for(const mode of ['near','far','moving','occluded','absent']){
  const cast=[{id:'nova',outlook:'believer',energy:90,hunger:20,toilet:10,x:a.x,z:a.z,plan:{kind:'work',place:'atelier',key:'work'}},
   {id:'kael',outlook:'skeptic',energy:90,hunger:20,toilet:10,x:b.x,z:b.z,plan:{kind:'leisure',place:'atelier',key:'visit'}}];
  const actors=mode==='absent'?[a]:[a,{...b,...(mode==='far'?{x:a.x+7}:mode==='moving'?{walking:true}:{})}];
  const worldRoom=mode==='occluded'?{...room,colliders:[...room.colliders,{x:(a.x+b.x)/2,z:(a.z+b.z)/2,w:.15,d:.8,h:3}]}:room;
  const geo=new Function('goalRoomSample','witnessedGoalStation','isPlayerGreetingSightClear',code.slice(code.indexOf('function witnessedNovaTrial'))+';return witnessedNovaTrial;')(
   ()=>({actors:new Map(actors.map(x=>[x.id,x])),room:worldRoom}),visible(actors).witnessedGoalStation,isPlayerGreetingSightClear);
  const established=['goal','tested','blocked','advised','adapted'].map((stage,i)=>({actor:'nova',stage,minute:620+i*2,place:'atelier',partner:i>=3?'kael':null}));
  let result;
  const beliefs=createResidentBeliefs({residents:cast});
  const world=createResidentInitiatives({residents:cast,profiles:LIFE_PROFILES,saved:{version:1,rows:established},
   venueOpen:()=>true,canWitnessProject:geo,onVerified:e=>{if(e.actor==='nova'){result=e;beliefs.observeSharedProject(e);}}});
  for(let minute=640;minute<=653;minute++)world.advance({minute,locate:()=>at,locateWitness:()=>at});
  assert.ok(world.solved('nova'),mode);
  assert.equal(result.present,mode==='near',mode);
  assert.equal(beliefs.sharedGodView().length,mode==='near'?1:0,mode);
  if(mode==='near')assert.equal(createResidentBeliefs({residents:cast,saved:beliefs.snapshot()}).sharedGodView()[0].partner,'kael');
 }
});

test('seven simultaneous Atelier workers have distinct physical workstations, including Nova’s drafting seat',()=>{
 const ids=['nova','leon','amir','anouk','jade','emma','cora'];
 const group=ids.map(id=>({...sim.get(id),plan:{kind:'work',place:'atelier',key:'morning:'+id}}));
 const poses=layoutInteriorResidents(group,room),seats=poses.map(a=>a.activityStationId);
 assert.equal(poses.length,7);
 assert.ok(seats.every(Boolean));
 assert.equal(new Set(seats).size,7);
 const draft=room.activityStations.find(row=>row.atelierSketch);
 assert.ok(Number.isInteger(draft?.supportCollider)&&room.colliders[draft.supportCollider]);
 assert.ok(draft.approach.length>0);
 assert.equal(poses.find(a=>a.id==='nova').activityStationId,draft.id);
 assert.ok(!poses.some(a=>a.id!=='nova'&&a.activityStationId===draft.id));
});
