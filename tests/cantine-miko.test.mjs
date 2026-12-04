import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitySupply,validateCitySupply} from '../public/city-supply.js';
const actor=(id,place)=>({id,route:[],plan:{kind:'work',place}});
test('Miko must pick up and move between two real rooms before a staffed receipt survives resume',()=>{
 const alba=actor('alba','cantine'),miko=actor('miko','gare'),residents=[alba,miko];
 let physical='none',debits=0,received=0;
 const env={residents,capacityStatus:()=>({food:received,materials:90}),
  paySupply:()=>++debits===1,deliverSupply:(id,_,kind,q)=>id==='alba'&&kind==='food'&&(received+=q,true),
  cantineCourier:{at:(id,task)=>id==='miko'&&physical===task,moved:id=>id==='miko'&&physical==='street'}};
 const locate=n=>n.absent?null:{type:'venue',venueId:n.plan.place,buildingId:n.plan.place+'-venue'};
 let supply=createCitySupply(env);
 const run=(from,to)=>{for(let m=from;m<=to;m++)supply.advance({minute:m,elapsed:1,locate});};
 run(600,614);
 assert.equal(received,0,'an expired countdown does not supply the kitchen');
 assert.deepEqual(supply.duty('miko'),{id:'cantine-600',task:'collect',place:'gare'});
 assert.equal(supply.duty('alba'),null);
 physical='collect';run(615,615);
 assert.equal(supply.duty('miko')?.task,'deliver');
 assert.equal(supply.report('cantine').pending.carrier,'miko');
 const save=JSON.parse(JSON.stringify(supply.snapshot()));
 assert.equal(validateCitySupply(save,id=>residents.some(n=>n.id===id)),true);
 const bad=structuredClone(save);bad.orders[0].pickedAt=500;
 assert.equal(validateCitySupply(bad,id=>residents.some(n=>n.id===id)),false);
 supply=createCitySupply({...env,saved:save});
 physical='deliver';run(620,621);assert.equal(received,0,'teleporting does not count as a delivery');
 assert.equal(supply.duty('miko')?.task,'deliver');
 physical='street';run(622,622);
 physical='deliver';alba.absent=true;run(623,623);assert.equal(received,0);
 alba.absent=false;run(624,624);
 assert.equal(received,16);
 assert.equal(debits,1);
 assert.equal(supply.report('cantine').pending,null);
 assert.equal(supply.duty('miko'),null);
 assert.equal(supply.events()[0].actor,'alba');
});

test('Miko’s city route reaches the authored station, walks the street and delivers to the Cantine room',async()=>{
 const {createLifeSimulation,PLACES}=await import('../simulation.mjs');
 const {characters}=await import('../characters.mjs');
 const {buildInteriorCatalog,residentInterior,createInteriorRoom,layoutInteriorResidents}=await import('../interiors.mjs');
 const start=620;
 const sim=createLifeSimulation(characters.filter(n=>['miko','alba'].includes(n.id)),null,1000,{
  startMinute:start,minutesPerSecond:1,openAvenue:true,offlineCatchUp:false});
 const buildings=[];
 for(const x of [-18,18])for(let z=22;z>=-104;z-=18)buildings.push({x,z,w:15,d:13,h:32});
 const catalog=buildInteriorCatalog(buildings,sim.residents,PLACES);
 assert.notEqual(catalog.venueBuilding.gare,catalog.venueBuilding.cantine);
 const known=id=>!!sim.get(id);
 assert.equal(known('miko'),true);
 const roomFor=(place,task)=>{
  const n={id:'miko',profile:{index:1},plan:{place,kind:'work',foodDuty:task}};
  const b=catalog.buildings.find(x=>x.id===catalog.venueBuilding[place]);
  assert.ok(b,place);
  const room=createInteriorRoom(b,{type:'venue',venueId:place,floor:0},[n],{foodStations:true});
  const actor=layoutInteriorResidents([n],room)[0];
  assert.ok(room.activityStations.some(s=>s.id===actor?.activityStationId&&s.kinds.includes('food-'+task)&&s.approach.length>0));
 };
 roomFor('gare','collect');roomFor('cantine','deliver');
 let food=0,visits=0,previous='';
 const supply=createCitySupply({residents:sim.residents,saved:{version:1,events:[],visits:{},orders:[{site:'cantine',minute:start-2,reason:'Réserves vides.',remaining:0}],media:6,wear:0},
  capacityStatus:()=>({food,materials:90}),deliverSupply:(id,_,kind,q)=>id==='alba'&&kind==='food'&&(food+=q,true),
  cantineCourier:{
   at:(id,task,source)=>{const n=sim.get(id);return n.plan.foodDuty===task&&!n.walking&&!n.route.length&&residentInterior(n,catalog)?.venueId===(source||'cantine');},
   moved:id=>{const n=sim.get(id);const xy=n.x.toFixed(2)+':'+n.z.toFixed(2);
    if(n.walking&&n.route.length&&xy!==previous){visits++;previous=xy;}return visits>=2;}
  }});
 sim.installResidentDirections((n,b)=>{
  if(n.id==='alba')return {...b,kind:'work',place:'cantine',outdoor:false,serviceInterior:true,key:'staff:alba'};
  const d=supply.duty(n.id);
  return d&&{...b,foodDuty:d.task,place:d.place,kind:'work',outdoor:false,serviceInterior:true,key:'supplier:'+d.task+':'+d.id};
 });
 for(let i=0;i<220&&!food;i++){
  supply.advance({minute:sim.minute,elapsed:1,locate:n=>residentInterior(n,catalog)});
  sim.advance(1);
 }
 assert.equal(food,16);
 assert.ok(visits>=2);
 assert.equal(supply.events()[0].actor,'alba');
});
