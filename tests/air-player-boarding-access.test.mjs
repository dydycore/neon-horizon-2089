import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AIR_PADS,AIR_CAPACITY,createAirMobility} from '../public/air-mobility.js';

const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const boarding=src.slice(src.indexOf('function boardAirPlayer(){'),src.indexOf('function releaseNpcRide('));

function fixture(restored=false){
 const from=AIR_PADS.find(p=>p.id==='south');
 const destination={id:'balcony:building-12:iris',label:'Balcon connu',x:25,z:-45,yaw:0,height:18,kind:'roof',buildingId:'building-12',residentId:'iris'};
 const calls={debits:0,bagChecks:0,loads:0,saves:0,messages:[]};let listed=true;
 const options={balance:()=>80,charge:()=>{calls.debits++;return true;}};
 let airMobility=createAirMobility(options);
 assert.equal(airMobility.registerStop(destination),destination.id);
 const ride=airMobility.reserve({from:from.id,to:destination.id,requestId:'private-balcony'}).ride;
 for(let i=0;i<120&&airMobility.active()?.phase!=='waiting';i++)airMobility.advance({seconds:1});
 assert.equal(airMobility.active()?.phase,'waiting');
 if(restored)airMobility=createAirMobility({...options,saved:airMobility.snapshot()});
 const ctx={airMobility,canBoardHere:r=>r?.phase==='waiting',listAirDestinations:()=>listed?[{stop:destination}]:[],
  life:{paused:false},AIR_CAPACITY,explore:{checkLuggageLoad(){calls.bagChecks++;return {ok:true,ids:['onebag']};},loadLuggage(){calls.loads++;return {ok:true};}},
  toast:t=>calls.messages.push(t),airLabels:{closed:'Trajet indisponible. Aucun débit.'},cockpitDiagnostic:()=>null,
  closeChat:()=>{},phoneDialog:{open:false},airStop:(id,r)=>airMobility.stop(id,r),player:{},saveLife:()=>{calls.saves++;}};
 const board=new Function(...Object.keys(ctx),'let keys,joy,airRoof,airGroundResidence;'+boarding+'return boardAirPlayer;')(...Object.values(ctx));
 return {board,calls,airMobility,ride,removeAccess:()=>{listed=false;}};
}

for(const restored of [false,true])test('a player cannot board for a withdrawn balcony'+(restored?' after restoring the pending ride':''),()=>{
 const f=fixture(restored);
 f.removeAccess();
 assert.equal(f.board(),true);
 assert.equal(f.calls.debits,0);assert.equal(f.calls.bagChecks,0);assert.equal(f.calls.loads,0);
 assert.equal(f.airMobility.active(),null);
 assert.deepEqual(f.airMobility.events('player').map(e=>e.type).slice(-1),['cancel']);
 assert.match(f.calls.messages.at(-1),/sans débit/i);
});
test('a still-listed destination can be boarded and debited once',()=>{
 const f=fixture(true);
 assert.equal(f.board(),true);assert.equal(f.airMobility.active()?.phase,'aboard');
 assert.equal(f.calls.debits,1);assert.equal(f.calls.loads,1);
 assert.equal(f.board(),false);assert.equal(f.calls.debits,1);
});
