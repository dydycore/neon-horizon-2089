import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityInfluence,validateCityInfluence,signalSequence} from '../public/city-influence.js';
const person=id=>({id,energy:80,hunger:20,plan:{kind:'work',place:'fabrique'}});
const located=n=>({type:'venue',venueId:n.plan.place,buildingId:'building-fabrique'});
function step(e,start,end,locate=located){for(let minute=start;minute<=end;minute++)e.advance({minute,locate});}

test('only supported creators may queue an existing game after verified groundwork, no replay or overwrite',()=>{
 const cast=['theo','enzo','amir'].map(person);
 const e=createCityInfluence({residents:cast});
 assert.equal(e.startAutonomousGame('theo',{minute:5}),false);
 assert.equal(e.startAutonomousGame('theo',{minute:5,ready:true,paused:true}),false);
 assert.equal(e.startAutonomousGame('theo',{minute:Infinity,ready:true}),false);
 assert.equal(e.startAutonomousGame('amir',{minute:5,ready:true}),false);
 assert.equal(e.startAutonomousGame('theo',{minute:5,ready:true}),true);
 assert.equal(e.startAutonomousGame('theo',{minute:6,ready:true}),false);
 assert.equal(e.gamePublication('theo'),null);
 assert.equal(e.journal().filter(r=>r.kind==='approved').length,1);
 e.interact('enzo','Tu pourrais créer un guide de réparation ?',6);
 assert.equal(e.startAutonomousGame('enzo',{minute:7,ready:true}),false);
 assert.equal(e.report('enzo',7).project.key,'repair');
});

test('only consecutive attended Fabrique work produces the playable result and the exact proof survives reload',()=>{
 const n=person('theo'),cast=[n],known=id=>id==='theo';
 let e=createCityInfluence({residents:cast});
 e.startAutonomousGame('theo',{minute:5,ready:true});
 n.plan.kind='leisure';step(e,5,25);
 assert.equal(e.report('theo',25).project.stage,0);
 n.plan.kind='work';step(e,26,45,()=>({type:'venue',venueId:'jeux'}));
 assert.equal(e.report('theo',45).project.stage,0);
 n.walking=true;step(e,46,50);n.walking=false;
 assert.equal(e.gamePublication('theo'),null);
 step(e,51,61);
 const s=e.snapshot();
 assert.equal(validateCityInfluence(s,known),true);
 e=createCityInfluence({residents:cast,saved:s});
 assert.equal(e.gamePublication('theo'),null);
 step(e,200,201);
 assert.deepEqual(e.gamePublication('theo'),{actor:'theo',minute:201,place:'fabrique',title:'Feux de passage',key:'game'});
 assert.deepEqual(signalSequence(e.gamePublication('theo').actor).map(r=>r.length),[3,4,5]);
 const proof=e.gamePublication('theo'); proof.minute=0;
 assert.equal(e.gamePublication('theo').minute,201);
 assert.deepEqual(createCityInfluence({residents:cast,saved:e.snapshot()}).gamePublication('theo'),e.gamePublication('theo'));
});
