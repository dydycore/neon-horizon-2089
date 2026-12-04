import test from 'node:test';
import assert from 'node:assert/strict';
import {createCargoPrototype,validateCargoPrototype,CARGO_ASSEMBLY,CARGO_CHECK,CARGO_COST,CARGO_ID} from '../public/cargo-prototype.js';
import {createAirMobility,validateAirMobility,drawFlightPod} from '../public/air-mobility.js';
import {createCityDirector} from '../public/city-director.js';
import {createVenueBudgets} from '../public/venue-budgets.js';

test('Kian takes only funded parts, builds and inspects at two observed posts before a distinct work cargo enters the fleet',()=>{
 const kian={id:'kian',x:5,z:5,credits:7,walking:false,held:false,route:[],plan:{kind:'work',place:'fabrique',foodDuty:'cargo-build'}};
 const people=[kian,{id:'kael',credits:23},{id:'miko',credits:40},{id:'alba',credits:29}];
 const city=createCityDirector({residents:people});
 const budget=createVenueBudgets({venues:()=>[{id:'cantine',kind:'commerce',operatorId:'alba'},{id:'fabrique',kind:'cooperative',operatorId:'kael'}]});
 const credits=budget.get('cantine').balance,material=city.capacityStatus();let now=600,at='cargo-build',clear=false;
 let accepts=false;
 const scenario={live:true,at:(id,task)=>id==='kian'&&task===at,clearBay:()=>clear,
  commitParts:amount=>accepts&&budget.transfer({from:'cantine',to:'fabrique',manager:'alba',clerk:'kael',amount,minute:now,
   withdrawStock:()=>city.reserveCargoMaterials(kian)})};
 let p=createCargoPrototype();
 const air=createAirMobility({residents:people,balance:()=>100,cargoReady:()=>p.ready(),authorizeWork:({owner,vehicleId})=>owner==='miko'&&vehicleId===CARGO_ID});
 const to='venue:cantine';
 air.registerStop({id:to,label:'Cantine',kind:'street',x:2,z:-47,height:0,yaw:0});
 assert.equal(air.registerCargo(),false);assert.equal(air.snapshot().fleet.length,3);
 assert.equal(p.propose({owner:'miko',minute:now,scenarioOK:false}),false);
 assert.ok(p.propose({owner:'miko',minute:now,scenarioOK:true}));
 const tick=()=>p.advance({...scenario,minute:now++});
 tick();tick();assert.equal(p.view().phase,'waiting');assert.equal(budget.get('cantine').balance,credits);
 accepts=true;tick();assert.equal(p.view().phase,'assembly');
 assert.equal(budget.get('cantine').balance,credits-CARGO_COST);assert.equal(city.capacityStatus().materials,material.materials-4);
 for(const k of ['board','cell','housing'])assert.equal(city.capacityStatus().parts[k],material.parts[k]-1,k);
 for(let i=0;i<CARGO_ASSEMBLY-1;i++)tick();
 assert.equal(p.view().phase,'assembly');
 p=createCargoPrototype({saved:p.snapshot()});
 tick();tick();assert.equal(p.view().phase,'inspection');
 assert.equal(air.registerCargo(),false);
 at='cargo-test';kian.plan.foodDuty=at;
 tick();assert.equal(p.view().inspection,0);
 clear=true;for(let i=0;i<CARGO_CHECK;i++)tick();
 assert.equal(p.view().phase,'ready');assert.equal(p.duty('kian'),null);
 assert.equal(budget.get('cantine').balance,credits-CARGO_COST);
 assert.equal(kian.credits,7);assert.equal(city.capacityStatus().materials,material.materials-4);
 assert.ok(validateCargoPrototype(p.snapshot(),id=>people.some(n=>n.id===id)));
 assert.equal(air.registerCargo(),true);assert.equal(air.registerCargo(),false);
 assert.equal(air.snapshot().fleet.length,4);assert.ok(validateAirMobility(air.snapshot(),people));
 assert.equal(air.quote('miko','terminus',to,{work:true}).vehicleId,CARGO_ID);
 assert.notEqual(air.quote('miko','terminus',to).vehicleId,CARGO_ID);
 assert.notEqual(air.quote('alba','terminus',to,{work:true}).vehicleId,CARGO_ID);
 const ride=air.reserve({owner:'miko',from:'terminus',to,planKey:'food:miko:deliver',requestId:'cargo:mission1',work:true}).ride;
 assert.equal(ride.vehicleId,CARGO_ID);
 for(let i=0;i<100&&air.active('miko')?.phase!=='waiting';i++)air.advance({seconds:.5,minutes:.2});
 assert.equal(air.board('miko',ride.id,{near:true}).ride.payment,'included');
 let landed=null;
 for(let i=0;i<100&&air.active('miko');i++)air.advance({seconds:.5,minutes:.2,hooks:{onDrop:(r,p)=>{landed=p.id;return true;}}});
 assert.equal(landed,to);assert.ok(validateAirMobility(air.snapshot(),people));
});
test('the cargo has a rendered compartment and is not only a renamed air taxi',()=>{
 const faces=id=>{let n=0;assert.ok(drawFlightPod({tri:()=>n++},{id,x:0,y:2,z:0,yaw:0}));return n;};
 assert.notEqual(faces(CARGO_ID),faces('aero-1'));
});

test('rounded cargo body is bounded and its real dock state opens only the lid',()=>{
 function mesh(open,id=CARGO_ID){
  const tris=[];
  assert.ok(drawFlightPod({tri:(a,b,c,n,color,mat)=>tris.push([a,b,c,n,color,mat])},{id,x:0,y:0,z:0,yaw:0,phase:'pickup',dock:{open}}));return tris;
 }
 const rest=mesh(0),raised=mesh(1);
 assert.ok(rest.length>=500&&rest.length<=800);
 assert.equal(rest.length,raised.length);
 const coords=rest.flatMap(t=>t.slice(0,3));
 assert.ok(coords.every(([x,y,z])=>Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z)&&Math.abs(x)<=1.08&&Math.abs(z)<=1.67&&y>=-.45&&y<=.75));
 const changes=rest.filter((v,i)=>JSON.stringify(v)!==JSON.stringify(raised[i])).length;
 assert.ok(changes>60&&changes<rest.length/2,'only the cargo deck and its rails move');
 assert.ok(raised.flatMap(t=>t.slice(0,3)).some(v=>v[1]>.60&&v[2]>.8),'rear deck really lifts');
 const bad=mesh(1);assert.ok(bad.every(t=>t.slice(0,3).flat().every(Number.isFinite)));
});
