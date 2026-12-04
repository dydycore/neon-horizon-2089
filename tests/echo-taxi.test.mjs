import test from 'node:test';
import assert from 'node:assert/strict';
import {echoTaxiBoard} from '../public/echo-taxi.js';
import {readFileSync} from 'node:fs';
const ride={id:'vol-1',owner:'player',drop:'cafe',phase:'aboard',price:8,payment:'paid'};
const vehicle={rideId:'vol-1'},stop=id=>({label:{cafe:'Café des Aurores',place:'Place du quartier'}[id]}),status=x=>({aboard:'En vol',holding:'En attente',landed:'À l’arrêt'}[x]);
test('taxi computer reports only the active rider, fare receipt and actual drop',()=>{
 const source=structuredClone(ride);
 assert.deepEqual(echoTaxiBoard(ride,vehicle,stop,status),{destination:'Café des Aurores',state:'En vol',fare:'8 cr. · débités',help:'Je te montre où le taxi va te déposer.'});
 assert.deepEqual(ride,source);
 assert.match(echoTaxiBoard({...ride,payment:'included'},vehicle,stop,status).fare,/pass/);
 for(const r of [null,{...ride,owner:'iris'},{...ride,id:'vol-2'},{...ride,phase:'reserved'},{...ride,phase:'completed'}])
  assert.equal(echoTaxiBoard(r,vehicle,stop,status),null);
 assert.equal(echoTaxiBoard(ride,null,stop,status),null);
});
test('safe alternate landing and actual refund are reflected without inventing an estimated time',()=>{
 const change={...ride,drop:'place',phase:'holding',emergency:true};
 assert.match(echoTaxiBoard(change,vehicle,stop,status).help,/sûre/);
 const done=echoTaxiBoard({...change,phase:'landed',payment:'refunded'},vehicle,stop,status);
 assert.equal(done.destination,'Place du quartier');
 assert.match(done.fare,/remboursés/);
 assert.match(done.help,/signal de dépose/);
});
test('onboard hud reads live taxi state and mounts Écho only for this ride',()=>{
 const src=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(src,/echoTaxiBoard\(ride,airPlayer,airStop,phase=>AIR_RIDE_STATUS\[phase\]\)/);
 assert.match(src,/mountEchoMerkaba\(mark,\{enabled:\(\)=>airMobility.active\(\)\?\.id===ride.id,quiet:\(\)=>reducedMotion\|\|life.paused\|\|document.hidden\}\)/);
});
