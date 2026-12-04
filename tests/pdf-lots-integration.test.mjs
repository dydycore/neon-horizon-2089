import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createNeighbourLife} from '../public/neighbour-life.js';
import {createAirMobility} from '../public/air-mobility.js';
import {createGodWorkshop} from '../public/god-workshop.js';
import {triageGodMachine} from '../public/god-machine-triage.js';

test('live conversation scheduler uses one witnessed same-pair callback',()=>{
 const loc={type:'venue',buildingId:'building-1',venueId:'cafe'};
 const residents=['nami','nils'].map((id,i)=>({id,x:i,z:0,energy:65,hunger:20,toilet:20,social:60,plan:{kind:'leisure',place:'cafe',key:id}}));
 const agreed={minute:500,place:'cafe',people:['nami','nils'],story:'',outcome:'complete',lines:[
  ['nami','Tu as un moment ?'],['nils','Oui, je t’écoute.'],['nami','Garde la deuxième, je prends la chaise du bout.'],['nils','D’accord, je la laisse au bord du comptoir.']]};
 const world=createNeighbourLife({residents,saved:{version:1,log:[agreed]},groundedOnly:true,realTime:true});
 for(let t=0;t<=140;t+=.65)world.advance({time:t,minute:515+Math.floor(t/60),locate:()=>loc});
 const resumed=world.archive().rows.filter(r=>r.lines.some(([,line])=>line.includes('si tu changes de place')));
 assert.equal(resumed.length,1);
 assert.equal(resumed[0].outcome,'complete');
 assert.deepEqual(resumed[0].lines.map(([id])=>id),['nils','nami','nils','nami']);
});

const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const diagnostic=source.slice(source.indexOf('function cockpitDiagnostic('),source.indexOf('function boardAirPlayer('));
test('actual game cockpit verifier records a false acknowledgment and closes it only on engine boarding',()=>{
 let available=100,debits=0;const life={minute:520},godWorkshop=createGodWorkshop();
 const airMobility=createAirMobility({balance:()=>available,charge(_id,n){debits++;available-=n;return true;}});
 const queued=airMobility.reserve({owner:'player',from:'terminus',to:'south',requestId:'test-roundtrip'});
 assert.equal(queued.ok,true);
 for(let n=0;n<640&&airMobility.active()?.phase!=='waiting';n++)airMobility.advance({seconds:.25,minutes:.25});
 const ride=airMobility.active();assert.equal(ride.phase,'waiting');
 const diagnose=new Function('airMobility','triageGodMachine','life','godWorkshop','saveLife','toast',diagnostic+';return cockpitDiagnostic;')(airMobility,triageGodMachine,life,godWorkshop,()=>{},()=>{});
 const version=airMobility.revision;
 const incorrect=diagnose(ride,{ok:true},version);assert.equal(incorrect.status,'no_effect');assert.equal(debits,0);
 assert.equal(godWorkshop.list()[0].state,'diagnostic');
 const board=airMobility.board('player',ride.id,{near:true,baggage:[]});
 assert.equal(board.ok,true);life.minute++;
 assert.equal(diagnose(ride,board,version).status,'verified');
 assert.equal(godWorkshop.list()[0].proof,'machine_effect');assert.equal(debits,1);
 assert.equal(diagnose(ride,{ok:true,replayed:true},version).status,'pending');
});
