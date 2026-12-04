import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCitySupply,validateCitySupply} from '../public/city-supply.js';
const saved={version:1,media:6,wear:0,events:[],orders:[],visits:{},cantineDepot:16};
function rig({budget=true,local=false}={}){
 const alba={id:'alba',name:'Alba',walking:true,plan:{kind:'work',place:'cantine'},route:[]};
 const miko={id:'miko',name:'Miko',plan:{kind:'work',place:'gare'}};
 const residents=[alba,miko],known=id=>residents.some(a=>a.id===id);
 let food=70,debits=0,paid=0,reserves=0,phase='none';
 const lot={id:'cereales-serre:0:0',quantity:16};
 const settings={saved,residents,
  capacityStatus:()=>({cantineFood:food}),paySupply:(actor,m,cost)=>{assert.equal(actor,'alba');if(!budget)return false;debits++;paid=cost;return true;},
  deliverSupply:(actor,m,kind,count)=>{assert.equal(actor,'alba');food+=count;return true;},
  localStaples:local?{offer:()=>lot,reserve:(o,m,cost)=>{assert.equal(o.id,lot.id);assert.equal(cost,7);reserves++;return true;}}:undefined,
  cantineCourier:{at:(id,p)=>id==='miko'&&phase===p,moved:id=>id==='miko'&&phase==='street'}
 };
 const locate=n=>({type:'venue',venueId:n.plan.place,buildingId:'fixture-'+n.plan.place});
 let city=createCitySupply(settings);
 return {alba,known,get city(){return city;},get food(){return food;},get paid(){return paid;},get debits(){return debits;},get reserves(){return reserves;},
  setFood:n=>{food=n;},reload(){city=createCitySupply({...settings,saved:JSON.parse(JSON.stringify(city.snapshot()))});},
  tick(minute,next='none',paused=false){phase=next;city.advance({minute,elapsed:1,locate,paused});}};
}
test('Écho proposes, Alba authorizes at work, and only a physically transported lot reaches stock',()=>{
 const r=rig();assert.equal(r.city.proposeEchoCantine(600).ok,true);
 assert.equal(r.city.proposeEchoCantine(600).reason,'déjà-proposé');
 r.tick(600);r.tick(601);
 assert.equal(r.debits,0);assert.equal(r.city.report('cantine').supplier.available,16);
 r.alba.walking=false;r.tick(602);
 assert.equal(r.debits,1);assert.equal(r.paid,9);assert.equal(r.food,70);
 const order=r.city.report('cantine').pending;assert.equal(order.status,'En livraison');
 assert.equal(r.city.proposeEchoCantine(603).reason,'en-cours');
 assert.ok(validateCitySupply(r.city.snapshot(),r.known));r.reload();
 for(let m=602;m<=615;m++)r.tick(m,'deliver');
 assert.equal(r.food,70);assert.equal(r.city.duty('miko').place,'gare');
 r.tick(616,'collect');assert.equal(r.city.cantineCargo('miko').quantity,16);
 r.tick(617,'deliver');assert.equal(r.food,70,'no teleport');
 r.tick(618,'street');r.tick(619,'deliver');
 assert.equal(r.food,86);assert.equal(r.debits,1);assert.equal(r.city.report('cantine').pending,null);
});
test('a stocked counter, insufficient budget, or a local harvest prevent unnecessary imports',()=>{
 const a=rig();a.setFood(110);assert.equal(a.city.proposeEchoCantine(1450).reason,'stock-suffisant');
 const b=rig({budget:false});b.alba.walking=false;b.city.proposeEchoCantine(1450);b.tick(1450);
 assert.equal(b.city.report('cantine').echoRefusal.reason,'budget');
 assert.equal(b.city.report('cantine').supplier.available,16);assert.equal(b.debits,0);
 const c=rig({local:true});c.alba.walking=false;c.city.proposeEchoCantine(1450);c.tick(1450,true);
 assert.equal(c.reserves,1);assert.equal(c.debits,0);
 assert.equal(c.city.report('cantine').supplier.available,16);
 assert.match(c.city.report('cantine').pending.lot,/cereales-serre/);
});
test('the real depot panel rechecks location and running session before preparing a proposal',()=>{
 const source=readFileSync(new URL('../public/exploration.js',import.meta.url),'utf8');
 assert.match(source,/const still=\(\)=>panel.open&&version===interactionVersion&&echoFixtureInReach\('echo-gare-depot','gare'\)/);
 assert.match(source,/Proposer un lot à la Cantine[\s\S]{0,155}if\(!still\(\)\)return/);
});
