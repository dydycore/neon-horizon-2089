import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom} from '../interiors.mjs';
import {applySurvivalAction,createSurvivalState} from '../public/survival.js';
import {selectEchoProjection} from '../public/echo-merkaba.js';
import {readFileSync} from 'node:fs';
test('at 2 AM the dispenser serves for free without staff and changes hunger only',()=>{
 const zero={...createSurvivalState(),credits:0,needs:{food:0,water:0,energy:10,toilet:11,hygiene:12},inventory:{}};
 const place={type:'venue',venueId:'place',authorized:true,refugeDispenser:true,serviceState:{venueOpen:true,deskOpen:false}};
 const serve=(s,p)=>applySurvivalAction(s,{type:'refuge-meal'},p);
 const r=serve(zero,place);
 assert.equal(r.ok,true);assert.equal(r.state.credits,0);
 assert.deepEqual(r.state.needs,{...zero.needs,food:55});
 assert.match(r.message,/Écho/);assert.equal(r.state.inventory.pain,0);
 assert.equal(serve(r.state,place).ok,false);
 for(const x of [{venueId:'cantine'},{authorized:false},{refugeDispenser:false},{type:'street'}])
  assert.equal(serve(zero,{...place,...x}).ok,false);
});
test('the refuge dispenser and the freight desk are genuine fixtures with anchored projections',()=>{
 for(const [venue,id] of [['place','refuge-meal'],['gare','echo-gare-depot']]){
  const room=createInteriorRoom({id:'echo-'+venue,venueIds:[venue],floorCount:4},{type:'venue',venueId:venue},[],{foodStations:true});
  const point=room.hotspots.find(h=>h.id===id);
  assert.ok(point);
  const projection=selectEchoProjection({player:point,room});
  assert.equal(projection.id,id);
  assert.ok(projection.y>point.interactionAnchor.y);
 }
 const source=readFileSync(new URL('../public/exploration.js',import.meta.url),'utf8');
 assert.match(source,/echoFixtureInReach\('refuge-meal','place'\)/);
 assert.match(source,/actSurvival\(\{type:'refuge-meal'\},false,survivalContext\(\),true\)/);
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const handler=game.slice(game.indexOf('function echoWholesaleRead'),game.indexOf('function renderEchoConsole'));
 assert.match(handler,/supply\.report\('cantine'\)/);
 assert.match(handler,/réceptionner/);
 assert.match(handler,/supply.proposeEchoCantine/);
 assert.doesNotMatch(handler,/\.reserve\(|\.draw\(|\.save\(|\.order\(/);
});
