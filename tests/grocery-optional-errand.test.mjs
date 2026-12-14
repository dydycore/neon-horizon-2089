import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector} from '../public/city-director.js';
import {visibleResidentThought} from '../public/visible-resident-activity.js';
const base={kind:'errand',place:'epicerie',key:'0:errand',label:'Fait les courses du foyer à l’épicerie',day:0};
const setup=({pantry=5,cargo=0,hunger=33,credits=9}={})=>{
 const n={id:'maya',name:'Maya',credits,x:0,z:0,walking:false,route:[],xp:0,hunger};
 const opts={residents:[n],resolveVenue:()=>null};
 const save=createCityDirector(opts).snapshot();
 save.people.maya.pantry=pantry;save.people.maya.logistics.cargo.pantry=cargo;
 return {n,opts,save,d:createCityDirector({...opts,saved:save})};
};
test('a deferred grocery errand does not charge money or add stock, even after reload',()=>{
 const {n,opts,d}=setup();
 const before=d.snapshot(),plan=d.route(n,base,952);
 assert.equal(plan.place,'home');assert.equal(plan.stage,'pantry-sufficient');
 assert.equal(plan.kind,'leisure');assert.equal(plan.homeTask,'personal');
 assert.equal(visibleResidentThought({...n,walking:true,plan},{pose:'walk'}),'Il me reste assez de provisions à la maison.');
 n.plan=plan;d.act(n,952);d.act(n,970);
 assert.equal(n.credits,9);
 const after=d.snapshot();
 assert.deepEqual(after.stock,before.stock);
 assert.equal(after.people.maya.pantry,5);assert.equal(after.people.maya.spent,0);
 assert.equal(after.people.maya.logistics.cargo.pantry,0);
 assert.ok(!d.journal().some(row=>row.npc==='maya'&&row.action==='pantry'));
 assert.deepEqual(createCityDirector({...opts,saved:d.snapshot()}).route(n,base,970),plan);
});
test('low pantry and hunger retain real shopping, while carried goods do not count as home stock',()=>{
 for(const state of [{pantry:1},{hunger:71}]){
  const {d,n}=setup(state);assert.equal(d.route(n,base,952).directorTag,'pantry');
 }
 const {d,n}=setup({pantry:4,cargo:3});assert.notEqual(d.route(n,base,952).stage,'pantry-sufficient');
});
test('other errands and concrete alternative activities are not cancelled',()=>{
 const {d,n,opts,save}=setup();
 assert.equal(d.route(n,{...base,label:'Récupère une commande précise'},952).place,'epicerie');
 const project={kind:'leisure',place:'archives',key:'project',label:'Consulte un ouvrage'};
 const active=createCityDirector({...opts,saved:save,residentGoalPlan:()=>project});
 assert.equal(active.route(n,base,952).place,'archives');
});

test('the optional ingredient outing is skipped only when home supplies suffice',()=>{
 const errand={...base,label:'Choisit les ingrédients du prochain repas'};
 const enough=setup(),low=setup({pantry:1});
 assert.equal(enough.d.route(enough.n,errand,952).stage,'pantry-sufficient');
 assert.equal(low.d.route(low.n,errand,952).directorTag,'pantry');
});

test('the default provisions run to Marché does not strand a resident when the fridge is full',()=>{
 const errand={...base,place:'marche',label:'Récupère les provisions du foyer'};
 for(const state of [{},{pantry:1},{hunger:71},{pantry:4,cargo:3}]){
  const {d,n}=setup(state),plan=d.route(n,errand,952);
  if(!Object.keys(state).length){
   assert.equal(plan.place,'home');assert.equal(plan.homeTask,'personal');
   assert.equal(plan.stage,'pantry-sufficient');
   n.plan=plan;d.act(n,955);
   assert.equal(n.credits,9);assert.equal(d.report(n.id).pantry,5);
  }else{
   assert.notEqual(plan.stage,'pantry-sufficient');
   assert.equal(plan.place,'marche');
   if(state.cargo===undefined)assert.equal(plan.directorTag,'pantry');
  }
 }
 const {d,n}=setup();
 assert.equal(d.route(n,{...errand,label:'Récupère la commande du voisin',meetingId:'neighbour'},952).place,'marche');
});
