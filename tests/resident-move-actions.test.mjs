import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createLifeSimulation,PLACES} from '../simulation.mjs';
import {buildInteriorCatalog,ensureSafeEntrances,residentInterior} from '../interiors.mjs';
import {createResidentDirections,readResidentMoveRequest,validateResidentDirections} from '../public/city-player-requests.js';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const geometry=game.slice(game.indexOf('let seed=7814'),game.indexOf('const vertexSrc'));
const buildings=new Function(geometry+';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
const cfg={openAvenue:true,pocketVisits:true,startMinute:780,minutesPerSecond:1/60};
const userInput={away:'je te demande de bouger ailleurs',home:'je veux que tu retourne chez toi amintenant sans poser de questrion'};

test('reports, requests and vague confirmations are not mixed up',()=>{
 assert.equal(readResidentMoveRequest(userInput.away),'away');
 assert.equal(readResidentMoveRequest(userInput.home),'home');
 assert.equal(readResidentMoveRequest('tu ne peut pas rester ici'),'away');
 assert.equal(readResidentMoveRequest('ok va y maintenant',{recent:true}),'repeat');
 for(const line of ['ok va y maintenant','quand est-ce que tu rentres chez toi','je veux pas que tu rentres chez toi','mets un film maintenant','où est le chemin pour retourner chez moi'])assert.equal(readResidentMoveRequest(line),null,line);
});

test('Hugo leaves the hold and physically walks home, keeps his trip on reload, and only counts an observed arrival',()=>{
 const city=createLifeSimulation(characters,null,3000,cfg),actor=city.get('hugo'),dirs=createResidentDirections({residents:city.residents});
 city.installResidentDirections(dirs.plan);
 city.meet('hugo');const x=actor.x,z=actor.z;
 const offered=dirs.ask(actor,'home',{view:{kind:'street',position:{x,z}},near:true,minute:city.minute});
 assert.ok(offered.ok);
 assert.equal(city.replanResident('hugo'),false,'a conversation hold still owns the body');
 city.release('hugo');assert.ok(city.replanResident('hugo'));
 assert.equal(actor.plan.key,dirs.key(offered.row));assert.equal(actor.plan.place,'home');assert.ok(actor.route.length);
 assert.deepEqual([actor.x,actor.z],[x,z],'a request never teleports');
 city.advance(4);
 assert.ok(Math.hypot(actor.x-x,actor.z-z)>.8);
 assert.equal(dirs.witness(actor,{kind:'private',ownHome:true},city.minute),null,'a phrase or route is not an arrival');
 const exported=prepareSaveExport({...city.snapshot(3000),residentDirections:dirs.snapshot()},{exportedAt:4000});
 const saved=parseSaveImport(exported.text).save;
 assert.ok(validateResidentDirections(saved.residentDirections,id=>id==='hugo'));
 const resumed=createLifeSimulation(characters,saved,4100,cfg),restored=createResidentDirections({residents:resumed.residents,saved:saved.residentDirections});
 resumed.installResidentDirections(restored.plan);assert.ok(resumed.replanResident('hugo'));
 const h=resumed.get('hugo');
 for(let i=0;i<400&&h.route.length;i++)resumed.advance(1);
 assert.equal(h.route.length,0);assert.equal(h.plan.place,'home');
 const catalog=ensureSafeEntrances(buildInteriorCatalog(buildings,resumed.residents,PLACES,{streetFrontages:true}));
 assert.equal(restored.witness(h,{kind:'street',position:{x:h.x,z:h.z}},resumed.minute),null);
 assert.ok(restored.witness(h,{kind:'room',loc:residentInterior(h,catalog)},resumed.minute)?.arrived!==null);
 assert.equal(restored.witness(h,{kind:'room',loc:residentInterior(h,catalog)},resumed.minute),null);
});

test('subsequent instructions target a different safe location and obligations cannot be waved away by dialogue',()=>{
 const residents=[{id:'hugo',plan:{key:'social',kind:'social',day:0}},{id:'rio',plan:{key:'shift',kind:'work',day:0,communityDuty:true}}],dirs=createResidentDirections({residents});
 const options={view:{kind:'street'},near:true,minute:780,safePoint:()=>({x:2.5,z:-40})};
 const first=dirs.ask(residents[0],'away',options);
 assert.ok(first.ok);assert.equal(first.row.venue,'street');
 assert.equal(dirs.ask(residents[0],'repeat',options).replay,true);
 const home=dirs.ask(residents[0],'home',options);
 assert.ok(home.ok);assert.notEqual(dirs.key(home.row),dirs.key(first.row));
 assert.equal(dirs.ask(residents[1],'home',options).reason,'duty');
 assert.equal(dirs.ask(residents[1],'away',options).reason,'duty');
 assert.equal(dirs.plan(residents[0],residents[1].plan,780),null,'a new required duty preempts a request');
});

test('asking again during a temporary interruption does not delete the valid accepted route',()=>{
 const actor={id:'hugo',name:'Hugo',plan:{key:'leisure',kind:'leisure',day:0},walking:false,route:[]};
 const dirs=createResidentDirections({residents:[actor]});
 const view={kind:'street',position:{x:0,z:0}},life={get:()=>actor,minute:780,paused:false};
 const original=dirs.ask(actor,'home',{minute:780,view,near:true});
 assert.ok(original.ok);
 const source=game.slice(game.indexOf('function concreteMoveRequest('),game.indexOf('let lastDirectionWitness='));
 const replies=[],arrivals=[];
 const call=new Function('life','residentDirections','readResidentMoveRequest','document','airRoofGuests','airRiders','escort','explore','residentWithinReach','recordResidentLine','airVenue','cityVenueOpenAt','serviceCatalog','recordDirectionArrival',source+';return concreteMoveRequest;')(
  life,dirs,readResidentMoveRequest,{hidden:false},new Set(),new Set(),{},{
   residentLocator:()=>view,current:null
  },()=>true,(_n,_q,t)=>replies.push(t),()=>true,()=>true,{},r=>arrivals.push(r));
 actor.plan={key:'urgent',kind:'hygiene',day:0};life.minute=781;
 assert.equal(call(actor,'ok vas y maintenant'),true);
 assert.deepEqual(dirs.get(actor.id),original.row);
 assert.match(replies.at(-1),/reprendre|pas terminé|pause/i);
 assert.equal(dirs.plan(actor,actor.plan,781),null);
 actor.plan={key:'recovered',kind:'leisure',day:0};
 assert.equal(dirs.plan(actor,actor.plan,782).key,dirs.key(original.row));
 actor.plan=dirs.plan(actor,actor.plan,782);
 view.kind='room';view.loc={type:'apartment',residentId:'hugo'};life.minute=782;
 assert.equal(call(actor,'ok vas y maintenant'),true);
 assert.equal(dirs.get(actor.id).arrived,782);
 assert.match(replies.at(-1),/déjà fini/i);
 assert.equal(call(actor,'ok vas y maintenant'),true);
 assert.equal(arrivals.length,1);
 life.minute=801;
 assert.equal(call(actor,'ok vas y maintenant'),false);
 life.minute=779;
 assert.equal(call(actor,'ok vas y maintenant'),false);
});
