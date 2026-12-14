import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
import {createInteriorMotion,INDOOR_WALK_PACE} from '../public/interior-motion.js';
import {createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
const errand={key:'0:errand',kind:'errand',place:'marche',day:0};
const setup=(credits=50)=>{
 const n={id:'nova',name:'Nova',credits,hunger:25,x:0,z:0,walking:false,route:[]};
 const options={residents:[n],resolveVenue:id=>({name:id}),venueOpenAt:()=>true};
 return {n,options,d:createCityDirector(options)};
};
test('a successful Fabrique purchase sends Nova home with the piece without a second debit, including after reload',()=>{
 let {n,d,options}=setup();
 n.plan=d.route(n,errand,607);
 assert.equal(n.plan.place,'fabrique');
 assert.equal(d.act(n,610),false);
 assert.equal(d.route(n,errand,619).place,'fabrique');
 assert.equal(d.act(n,621),true);
 assert.equal(n.credits,43);
 assert.equal(d.snapshot().people.nova.logistics.cargo.material,1);
 n.plan=d.route(n,errand,622);
 assert.equal(n.plan.place,'home');
 const saved=d.snapshot();
 assert.equal(validateDirectorSave(saved,id=>id==='nova'),true);
 d=createCityDirector({...options,saved});
 assert.equal(d.route(n,errand,623).key,n.plan.key);
 n.walking=true;
 assert.equal(d.act(n,624),false);
 assert.equal(d.snapshot().people.nova.logistics.cargo.material,1);
 n.walking=false;d.act(n,627);
 assert.equal(d.snapshot().people.nova.logistics.cargo.material,0);
 assert.equal(d.route(n,errand,628).key,n.plan.key);
 assert.equal(d.journal().filter(x=>x.action==='materials').length,1);
 assert.equal(n.credits,43);
 assert.equal(d.route(n,{key:'0:work',kind:'work',place:'archives'},629).place,'archives');
});
test('without a sale, the director does not claim a pickup or send Nova home with a part',()=>{
 const {n,d}=setup();
 n.plan=d.route(n,errand,607);
 n.credits=0;d.act(n,610);assert.equal(d.act(n,621),false);
 assert.equal(d.route(n,errand,622).place,'fabrique');
 assert.equal(d.snapshot().people.nova.logistics.cargo.material,0);
});

test('the purchased part makes Nova walk through the actual Fabrique door, not vanish or stay waiting',()=>{
 const {n,d}=setup();
 n.plan=d.route(n,errand,607);
 const room=createInteriorRoom({id:'qa-fabrique',venueIds:['fabrique'],floorCount:2},{type:'venue',venueId:'fabrique'});
 const motion=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 let [shown]=motion.update({room,residents:[n]}),walked=0;
 d.act(n,610);assert.equal(d.act(n,621),true);
 n.plan=d.route(n,errand,622);
 for(let t=0;shown&&t<900;t++){
  const [next]=motion.update({room,residents:n.plan.place==='fabrique'?[n]:[],allResidents:[n],dt:.05});
  if(!next){
   assert.ok(Math.hypot(shown.x-room.exit.x,shown.z-room.exit.z)<.10);
   shown=undefined;break;
  }
  assert.ok(Math.hypot(next.x-shown.x,next.z-shown.z)<=INDOOR_WALK_PACE*.05+1e-5);
  if(next.walking)walked++;
  shown=next;
 }
 assert.ok(walked>=10);
 assert.equal(shown,undefined);
});
test('Nova’s actual calendar runs the purchase, city walk, deposit and then her household routine',()=>{
 const sim=createLifeSimulation(characters.filter(n=>n.id==='nova'),null,1000,{startMinute:1080,
  openAvenue:true,autonomousLife:true,offlineCatchUp:false,minutesPerSecond:.2,
  directorFactory:s=>createCityDirector({residents:s.residents,resolveVenue:id=>({name:id}),venueOpenAt:()=>true})});
 const nova=sim.get('nova');
 nova.credits=50;nova.hunger=25;sim.replanResident(nova.id);
 let inTransit=false,atHome=false;
 for(let s=0;s<350;s++){
  sim.advance(1);
  if(nova.plan.stage==='material-return'&&nova.walking){
   assert.equal(sim.director.snapshot().people.nova.logistics.cargo.material,1);
   inTransit=true;
  }
  if(inTransit&&nova.plan.homeTask&&!nova.walking){atHome=true;break;}
 }
 assert.ok(inTransit&&atHome);
 const journal=sim.director.journal();
 assert.equal(journal.filter(e=>e.action==='materials').length,1);
 assert.equal(journal.filter(e=>e.action==='delivery'&&e.note.includes('chez soi')).length,1);
 assert.equal(sim.director.snapshot().people.nova.logistics.cargo.material,0);
 assert.equal(nova.credits,43);
});
