import test from 'node:test';
import assert from 'node:assert/strict';
import {createEchoLiaison} from '../public/echo-liaison.js';
import {createGodTeam} from '../public/god-team.js';
import {createGodWorkshop} from '../public/god-workshop.js';
import {createCityWater} from '../public/city-water.js';
import {echoReply} from '../public/echo-interface.js';
import {readFileSync} from 'node:fs';

function scene(raw,potable){
 const water=createCityWater({version:1,raw,potable,drinks:[]});
 const workshop=createGodWorkshop(),s={owned:true,active:true,minute:650,release:'local',cycle:1};
 const team=createGodTeam(null,{release:s.release,active:()=>s.active&&s.owned,reads:workshop.list});
 const calls=[];
 const e=createEchoLiaison({context:()=>s,
  angel:t=>{calls.push(['angel',t.id]);return team.receiveEchoWater(t,water.view);},
  god:(t,f)=>{calls.push(['god',t.id]);return workshop.receiveEchoWater(t,f,water.view);}
 });
 return {water,workshop,team,s,calls,e};
}
test('Écho contacts both live roles independently and they send different receipts without writing stock or creating an incident',()=>{
 for(const [raw,potable,finding,verdict] of [[12,0,'traitement','refuge'],[0,0,'reserve_vide','refuge'],[0,2,'disponible','réseau']]){
  const {water,workshop,team,calls,e}=scene(raw,potable);
  const before=water.snapshot();
  assert.equal(e.consultWater(water.view()),verdict);
  assert.equal(e.consultWater(water.view()),verdict);
  const a=e.privateView('angel'),g=e.privateView('god');
  assert.deepEqual(calls,[['angel',a.id],['god',g.id]]);
  assert.equal(a.id,g.id);assert.equal(a.finding,finding);assert.equal(g.verdict,verdict);
  assert.ok(!('verdict' in a)&&!('finding' in g));
  assert.deepEqual(water.snapshot(),before);
  assert.deepEqual(workshop.list(),[]);assert.deepEqual(team.view().missions,[]);
  if(potable){
   assert.equal(water.draw('cafe',()=>true),true);
   assert.equal(e.consultWater(water.view()),'réseau');
   assert.notEqual(e.privateView('god').id,g.id);
  }
 }
});
test('untrusted or conflicting observations cannot produce a public claim that the network works',()=>{
 const {e,s,calls}=scene(9,0);
 assert.equal(e.consultWater({raw:9,potable:1,secret:'irrelevant'}),'à_recontrôler');
 const reply=echoReply('water',{water:{raw:9,potable:1},waterReview:'à_recontrôler',publicTap:{id:'cafe',name:'Café'}});
 assert.match(reply.message,/ne concordent pas/);
 assert.deepEqual(reply.actions.map(x=>x.id),['route:place']);
 assert.doesNotMatch(JSON.stringify(reply),/god|angel|echo-eau|secret|réparé/i);
 assert.equal(e.privateView('public'),null);
 assert.equal(e.consultWater({raw:0,potable:100}),null);
 s.active=false;assert.equal(e.consultWater({raw:9,potable:0}),null);
 assert.equal(calls.length,2);
 s.owned=false;assert.equal(e.privateView('god'),null);
});
test('proof is session-local and won’t outlive game time, cycle or release',()=>{
 const {e,s,water}=scene(2,0);e.consultWater(water.view());
 s.minute=656;assert.equal(e.privateView('god'),null);
 s.minute=649;assert.equal(e.privateView('angel'),null);
 s.minute=650;s.cycle=2;assert.equal(e.privateView('god'),null);
 s.cycle=1;s.release='next';assert.equal(e.privateView('angel'),null);
 assert.equal(scene(2,0).e.privateView('angel'),null);
});
test('game wiring keeps the receipts in two supervision panels, providing only an enum to public reply',()=>{
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(game,/angel:ticket=>godTeam\.receiveEchoWater[\s\S]{0,180}god:\(ticket,finding\)=>godWorkshop\.receiveEchoWater/);
 assert.match(game,/renderEchoPrivateReceipt\('angel',echoPrivate\);godTeamList\.append/);
 assert.match(game,/if\(godJournal\.open\)renderEchoPrivateReceipt\('god',godEchoPrivate\)/);
 assert.match(game,/echoReply\(topic,\{water,waterReview,coffee/);
});
