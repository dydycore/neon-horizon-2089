import test from 'node:test';
import assert from 'node:assert/strict';
import {createGodInterventionAgent,createGodWorkshop,validateGodWorkshop} from '../public/god-workshop.js';
test('God is a separate evidence supervisor: frozen or paused cases cannot take over resident movement',()=>{
 let active=true,minute=900,saves=0;const retries=[],workshop=createGodWorkshop(undefined,{known:id=>id==='iris'});
 const god=createGodInterventionAgent({workshop,isActive:()=>active,minute:()=>minute,save:()=>saves++,retryRoute:(...args)=>retries.push(args)});
 const anchor={plan:'routine-du-midi',x:2,z:-5},signal={residentId:'iris',place:'cafe',heldSeconds:7,anchor,key:'movement:iris:1'};
 assert.equal(god.traffic({...signal,heldSeconds:3}),false);assert.equal(saves,0);
 assert.equal(god.traffic(signal),true);assert.deepEqual(retries,[['iris','cafe',undefined,anchor]]);
 assert.equal(god.traffic(signal),false);
 workshop.control({kind:'trajet',target:'iris',action:'pause',minute:++minute});
 minute++;assert.equal(god.traffic(signal),true);assert.equal(retries.length,1);
 assert.equal(god.trafficRecovered(signal),false);
 active=false;assert.equal(god.traffic(signal),false);assert.equal(retries.length,1);
 active=true;workshop.control({kind:'trajet',target:'iris',action:'resume',minute:++minute});
 assert.equal(god.trafficRecovered({...signal,place:'bar'}),false);
 assert.ok(god.trafficRecovered(signal));
 assert.equal(workshop.list()[0].proof,'moved_same_goal');
});
test('escort decisions and completed proofs belong to separate layers; God will not verify the wrong room',()=>{
 const workshop=createGodWorkshop(),g=createGodInterventionAgent({workshop,isActive:()=>true,minute:()=>14});
 const trip={id:'iris',kind:'lead',guideVenue:'police'};
 assert.equal(g.escortStarted(trip),true);assert.equal(workshop.list()[0].proof,null);
 g.escortFinished({...trip,reason:'arrived',scene:'building-8:venue:bar'});
 assert.equal(workshop.list()[0].proof,null);
 g.escortFinished({...trip,reason:'blocked',scene:'street'});
 assert.equal(workshop.list()[0].reason,'guide_blocked');
 assert.equal(g.escortFinished({...trip,reason:'arrived',scene:'building-9:venue:police'}),true);
 assert.equal(workshop.list()[0].proof,'guide_arrival');
 assert.equal(validateGodWorkshop(workshop.snapshot()),true);
});


test('GOD-T12: unscoped or older evidence cannot route or close a later incident at the same venue',()=>{
 let minute=900;const retries=[],workshop=createGodWorkshop();
 const god=createGodInterventionAgent({workshop,isActive:()=>true,minute:()=>minute,retryRoute:(...args)=>retries.push(args)});
 const plain={residentId:'iris',place:'cafe',heldSeconds:8};
 assert.ok(god.traffic(plain));assert.deepEqual(retries,[]);assert.equal(god.trafficRecovered(plain),false);
 const a={...plain,key:'movement:iris:1',anchor:{plan:'routine-1',x:3,z:7}};
 const b={...plain,key:'movement:iris:2',anchor:{plan:'routine-2',x:5,z:9}};
 minute++;assert.ok(god.traffic(a));
 minute++;assert.ok(god.traffic(b));
 assert.deepEqual(retries.map(args=>args[3]),[a.anchor,b.anchor]);
 assert.equal(god.trafficRecovered(a),false);
 assert.equal(workshop.receipt('trajet:iris').proofCode,null);
 assert.ok(god.trafficRecovered(b));assert.equal(workshop.receipt('trajet:iris').proofCode,'moved_same_goal');
 assert.equal(god.trafficRecovered(b),false);
});

test('God tracks a harvest guide separately, and neither a street arrival nor the door counts as reaching the planter',()=>{
 let time=20;
 const known=id=>id==='tao',w=createGodWorkshop(null,{known});
 const g=createGodInterventionAgent({workshop:w,isActive:()=>true,minute:()=>time});
 const trip={kind:'lead',id:'tao',guideVenue:'jardin',landmark:{object:'harvest_planter'}};
 const desk={kind:'lead',id:'tao',guideVenue:'police'};
 assert.ok(g.escortStarted(trip));assert.ok(g.escortStarted(desk));
 assert.ok(validateGodWorkshop(w.snapshot(),known));
 time++;g.escortFinished({...trip,reason:'arrived',scene:'street'});
 assert.equal(w.list().find(r=>r.venue==='jardin').proof,null);
 time++;assert.equal(g.escortFinished({...trip,landmark:{name:'Porte'},reason:'arrived',scene:'building-13:venue:jardin'}),false);
 time++;g.escortFinished({...trip,reason:'target_unavailable',scene:'building-13:venue:jardin'});
 assert.equal(w.list().find(r=>r.venue==='jardin').proof,null);
 time++;assert.ok(g.escortFinished({...trip,reason:'arrived',scene:'building-13:venue:jardin'}));
 assert.equal(w.list().find(r=>r.venue==='jardin').proof,'guide_arrival');
 assert.equal(w.list().find(r=>r.venue==='police').proof,null);
});
