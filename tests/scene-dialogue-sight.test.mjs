import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {observeWorldScene} from '../world-observation.mjs';
import {isPlayerGreetingSightClear} from '../public/player-greetings.js';

const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const source=game.slice(game.indexOf('function sceneWorldEvidence('),game.indexOf('const sceneClock='));

test('dialogue uses the same live doors and fixtures as movement; a closed partition hides the far side',()=>{
 const loc={type:'venue',venueId:'atelier'},view={kind:'room',loc,label:'Atelier'};
 const partition={x:0,z:1.5,w:2,d:.2,h:2.1};
 const room={colliders:[],hotspots:[
  {id:'near',kind:'object',label:'Tasse',x:.4,z:.6},
  {kind:'object',label:'Lampe derrière la porte',x:0,z:3},
  {id:'cabinet',kind:'object',label:'Armoire',x:2,z:.7}]};
 const cabinet={id:'cabinet',x:2,z:.7,w:.6,d:.5,h:2};
 let closed=true;
 const person={id:'oscar',x:0,z:0};
 const explore={current:loc,room,sceneColliders:()=>closed?[partition,cabinet]:[cabinet]};
 const fn=runInNewContext(source+'sceneWorldEvidence',{
  life:{minute:700,get:()=>person},performance:{now:()=>1000},explore,
  cityProps:{visible:()=>[],colliders:()=>[]},renderNpcs:[person],residentPresence:()=>view,
  visiblePortraitDescription:()=>null,observeWorldScene,cityDirector:{journal:()=>[]},isPlayerGreetingSightClear
 });
 assert.deepEqual(fn(['oscar'])[0].visible,['Tasse','Armoire']);
 closed=false;
 assert.deepEqual(fn(['oscar'])[0].visible,['Tasse','Armoire','Lampe derrière la porte']);
});

test('two nearby residents cannot start or continue talking through a live interior partition',()=>{
 const read=game.slice(game.indexOf(' canNearbyTalk:'),game.indexOf(' scheduledFriendWitness:'));
 const first={id:'alba',x:0,z:0},second={id:'vega',x:0,z:2};
 const wall={x:0,z:1,w:2,d:.25,h:2.25};
 let closed=true;
 const fn=runInNewContext('({'+read+'}).canNearbyTalk',{
  isPlayerGreetingSightClear,explore:{room:{colliders:[]},sceneColliders:()=>closed?[wall]:[]},
  allStreetColliders:[],colliderLive:()=>true
 });
 assert.equal(fn(first,second,'cafe'),false);
 assert.equal(fn(first,second,'street'),true,'do not apply an indoor partition to street speech');
 closed=false;
 assert.equal(fn(first,second,'cafe'),true);
});

test('an offscreen generated exchange requires both people to actually face an unobstructed shared space',()=>{
 const view={kind:'room',floor:1,label:'Café des Aurores',loc:{venueId:'cafe',type:'venue',buildingId:'one'}};
 const wall={x:0,z:1,w:2,d:.25,h:2.25};
 const data={wall:false,second:true,secondFloor:1,secondZ:2};
 const first={id:'alba',name:'Alba',x:0,z:0};
 const env={life:{minute:700},performance:{now:()=>1000},cityDirector:{journal:()=>[]},cityProps:{visible:()=>[]},
  observeWorldScene,isPlayerGreetingSightClear,explore:{socialWitness:id=>({
   actor:id==='alba'?first:data.second?{id,name:'Véga',x:0,z:data.secondZ}:null,
   view:id==='alba'?view:{...view,floor:data.secondFloor},
   layout:{hotspots:[],colliders:data.wall?[wall]:[]}
  })}};
 const fn=runInNewContext(source+'socialWorldEvidence',env);
 const read=()=>fn(['alba','vega'],'cafe');
 assert.equal(read().length,2);
 data.wall=true;assert.equal(read().length,0,'same label and building do not permit speech through a door');
 data.wall=false;data.secondZ=9;assert.equal(read().length,0,'same venue does not imply conversation distance');
 data.secondZ=2;data.secondFloor=2;assert.equal(read().length,0,'same venue name on another floor is not together');
 data.secondFloor=1;data.second=false;assert.equal(read().length,0,'an itinerary is not a second body');
});

test('the actual agenda cannot mark an appointment met through a closed partition',()=>{
 const wiring=game.match(/withPlayer:(playerAppointmentWitness|\(id,place\)=>explore\.current\?\.venueId===place&&residentWithinReach\(id\))/)?.[1];
 assert.ok(wiring);
 let closed=true,atReach=true,current='cafe';
 const wall={x:0,z:1,w:2,d:.25,h:2.25};
 const fn=runInNewContext((wiring==='playerAppointmentWitness'?
  game.slice(game.indexOf('function playerAppointmentWitness('),game.indexOf('function tickCityCommunication(')):'')+'('+wiring+')',
  {explore:{get current(){return {venueId:current};},sceneColliders:()=>closed?[wall]:[]},isPlayerGreetingSightClear,
   player:{x:0,z:0},renderNpcs:[{id:'elio',x:0,z:2}],residentWithinReach:()=>atReach});
 assert.equal(fn('elio','cafe'),false);
 closed=false;assert.equal(fn('elio','cafe'),true);
 atReach=false;assert.equal(fn('elio','cafe'),false);
 atReach=true;current='bar';assert.equal(fn('elio','cafe'),false);
});
