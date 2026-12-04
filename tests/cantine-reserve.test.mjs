import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
import {createCitySupply} from '../public/city-supply.js';
const actor=(id,place)=>({id,name:id,credits:35,x:1,z:1,route:[],xp:2,plan:{kind:'work',place,key:'quart-'+id,label:'Fait son quart'}});
const alba=actor('alba','cantine'),miko=actor('miko','gare');
const residents=[alba,miko],known=id=>residents.some(n=>n.id===id);
const opts={residents,separateCantineStock:true};
const locate=n=>({type:'venue',venueId:n.plan.place,buildingId:n.plan.place+'-building'});

test('wages and a high city reserve do not create anything available for Cantine cooking',()=>{
 const d=createCityDirector(opts);
 const cityStock=d.overview().food;
 assert.equal(d.capacityStatus().cantineFood,0);
 assert.equal(d.takeCantineStaple(),false);
 assert.ok(d.wage(alba,600));
 assert.equal(d.capacityStatus().cantineFood,0);
 assert.equal(d.overview().food,cityStock);
 assert.equal(d.takeCantineStaple(),false);
 const previous=createCityDirector({residents}).snapshot();
 const migrated=createCityDirector({...opts,saved:previous});
 assert.equal(migrated.capacityStatus().cantineFood,0);
 assert.equal(migrated.overview().food,previous.stock.food);
});

test('the received batch fills only the kitchen reserve, and both value and provenance survive reload',()=>{
 let d=createCityDirector(opts),state='none';
 const cityStock=d.overview().food;
 const config={residents,capacityStatus:d.capacityStatus,paySupply:()=>true,deliverSupply:d.deliverSupply,
  cantineCourier:{at:(_,task)=>state===task,moved:()=>state==='street'}};
 const s=createCitySupply(config);
 for(let m=600;m<=612;m++)s.advance({minute:m,elapsed:1,locate});
 assert.equal(s.report('cantine').stock,0);
 state='collect';s.advance({minute:613,elapsed:1,locate});
 state='street';s.advance({minute:614,elapsed:1,locate});
 state='deliver';s.advance({minute:615,elapsed:1,locate});
 assert.equal(d.capacityStatus().cantineFood,16);
 assert.equal(d.overview().food,cityStock);
 assert.equal(d.takeCantineStaple(),true);
 const save=JSON.parse(JSON.stringify(d.snapshot()));
 assert.ok(validateDirectorSave(save,known));
 assert.equal(validateDirectorSave({...save,stock:{...save.stock,cantineFood:-1}},known),false);
 d=createCityDirector({...opts,saved:save});
 assert.equal(d.capacityStatus().cantineFood,15);
 assert.equal(d.overview().food,cityStock);
});

test('a delivered fruit waits for actual base ingredients before a paid menu portion becomes available',async()=>{
 const {createCityFoodChain}=await import('../public/city-food-chain.js');
 const iris=actor('iris','jardin');
 const d=createCityDirector({...opts,residents:[...residents,iris]});
 const fruit={id:'banane:10:0',recipe:'banane',actor:'iris',created:80};
 let pile=[fruit],step='collect',walked=false;
 const chain=createCityFoodChain({
  known:id=>id==='iris'||known(id),harvests:()=>pile,withdraw:()=>!!pile.shift(),findClerk:()=> 'alba',
  operations:{pickCourier:()=> 'iris',pickCook:()=> 'alba',at:(_,task)=>task===step,moved:()=>walked,
   hasStaple:()=>d.capacityStatus().cantineFood>0,takeStaple:d.takeCantineStaple}
 });
 chain.advance({minute:700});chain.advance({minute:701});
 step='deliver';walked=true;chain.advance({minute:702});
 step='cook';for(let m=703;m<715;m++)chain.advance({minute:m});
 assert.equal(chain.menu(714).shortage,'staple');
 assert.equal(chain.duty('alba')?.task,'stock');
 let billed=0;
 assert.equal(chain.purchase({id:fruit.id,minute:714,clerkId:'alba',settle:()=>{billed++;return true;}}),null);
 assert.equal(billed,0);
 assert.ok(d.deliverSupply('alba',715,'food',16,'Un vrai lot reçu.',null,'cantine'));
 for(let m=715;m<=723;m++)chain.advance({minute:m});
 assert.equal(d.capacityStatus().cantineFood,15);
 assert.equal(chain.purchase({id:fruit.id,minute:723,clerkId:'alba',settle:()=>{billed++;return true;}})?.id,fruit.id);
 assert.equal(billed,1);
 assert.equal(chain.menu(723).ready,0);
});
