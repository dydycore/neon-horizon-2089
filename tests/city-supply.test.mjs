import test from 'node:test';
import assert from 'node:assert/strict';
import {createCitySupply,validateCitySupply} from '../public/city-supply.js';
import {createCityDirector} from '../public/city-director.js';

const actor=(id,place,kind='work')=>({id,name:id,credits:30,walking:false,route:[],plan:{place,kind,key:id+'-shift',label:'Sur place'}});
const locate=n=>n.absent?null:{type:'venue',venueId:n.plan.place,buildingId:n.crossed?'wrong-building':n.plan.place+'-building'};
const minutes=(proc,first,last)=>{for(let minute=first;minute<=last;minute++)proc.advance({minute,elapsed:1,locate});};
function setup(residents,{food=75,materials=9,media,save}={}){
 const prev=createCityDirector({residents}).snapshot();prev.stock.food=food;prev.stock.materials=materials;
 const d=createCityDirector({residents,saved:prev});
 const supplies=createCitySupply({residents,saved:save,capacityStatus:d.capacityStatus,paySupply:d.paySupply,deliverSupply:d.deliverSupply});
 return {d,supplies};
}

test('a real electronics manager pays once; goods are pending until active delivery time and a clerk can receive',()=>{
 const enzo=actor('enzo','electronique'),lucas=actor('lucas','electronique'),residents=[enzo,lucas];
 const {d,supplies}=setup(residents);
 const initialTreasury=d.overview().treasury;
 supplies.advance({minute:300,locate});assert.equal(enzo.credits,18);assert.equal(d.overview().treasury,initialTreasury+12);
 assert.equal(d.overview().materials,9);assert.equal(supplies.report('enzo').pending.quantity,6);
 assert.match(supplies.publicReply('enzo','Il te manque des écrans ou des ordinateurs?',{minute:301,locate}),/en chemin/);
 assert.equal(supplies.events().length,1);
 minutes(supplies,301,307);
 supplies.advance({minute:800,locate});
 assert.equal(supplies.report('enzo').pending.remaining,11);
 assert.equal(validateCitySupply(supplies.snapshot(),id=>residents.some(n=>n.id===id)),true);
 const loaded=createCitySupply({residents,saved:supplies.snapshot(),capacityStatus:d.capacityStatus,paySupply:d.paySupply,deliverSupply:d.deliverSupply});
 lucas.absent=true;enzo.absent=true;
 minutes(loaded,800,820);assert.equal(loaded.report('enzo').pending.remaining,0);assert.match(loaded.report('enzo').pending.status,/réceptionner/);
 assert.equal(d.overview().materials,9);
 lucas.absent=false;minutes(loaded,821,822);
 assert.equal(loaded.report('enzo').pending,null);assert.equal(d.overview().materials,15);
 assert.equal(enzo.credits,18);assert.equal(loaded.events()[0].actor,'lucas');assert.equal(d.journal()[0].action,'shop_supply');
 minutes(loaded,823,855);assert.equal(loaded.events().length,2);assert.equal(d.overview().materials,15);
 assert.equal(residents.reduce((a,b)=>a+b.credits,0)+d.overview().treasury,60+initialTreasury);
});

test('an explicit counter request distinguishes restocking, informational queries, pause, absence, and funds',()=>{
 const alba=actor('alba','cantine'),{d,supplies}=setup([alba],{food:80,materials:30});
 assert.equal(supplies.publicReply('alba','Bonjour, tu as faim ?',{minute:100,locate}),null);
 assert.match(supplies.publicReply('alba','Il reste des portions en stock ?',{minute:100,locate}),/reste en stock/);
 assert.match(supplies.publicReply('alba','Pas besoin de commander des portions.',{minute:100,locate}),/ne passe pas/);
 assert.match(supplies.publicReply('alba','Tu as besoin de légumes ?', {minute:100,locate}),/reste en stock/);
 assert.equal(alba.credits,30);
 assert.match(supplies.publicReply('alba','Peux-tu commander des légumes ?', {minute:101,locate,paused:true}),/pause/);
 alba.absent=true;assert.match(supplies.publicReply('alba','Il me manque des provisions.',{minute:102,locate}),/comptoir/);
 alba.absent=false;alba.credits=13;assert.match(supplies.publicReply('alba','Il faut réapprovisionner les portions.',{minute:103,locate}),/pas assez de crédits/);
 alba.credits=40;assert.match(supplies.publicReply('alba','Il me manque des provisions.',{minute:104,locate}),/passer la commande/);
 assert.equal(d.overview().food,80);assert.equal(alba.credits,31);
 minutes(supplies,104,117);
 assert.equal(d.overview().food,96);assert.equal(supplies.events().length,2);
});

test('cartouches wear only through actual distinct visits, not a remote reader or pause',()=>{
 const ada=actor('ada','bibliotheque'),p=actor('theo','bibliotheque','leisure');
 const {d,supplies}=setup([ada,p],{food:150,materials:30});
 p.crossed=true;minutes(supplies,100,112);
 assert.equal(supplies.report('ada').stock,6);
 p.crossed=false;
 for(let m=113;m<=125;m++){p.plan.key='consultation-'+m;supplies.advance({minute:m,locate,elapsed:1});}
 assert.equal(supplies.report('ada').stock,2);assert.equal(supplies.report('ada').retired,4);
 assert.match(supplies.publicReply('ada','Tu peux commander des livres ?',{minute:125,locate}),/en chemin/);assert.equal(supplies.report('ada').pending.quantity,5);
 assert.equal(ada.credits,22);
 supplies.advance({minute:350,locate,paused:true});
 minutes(supplies,351,353);assert.equal(supplies.report('ada').pending.remaining>0,true);
 p.absent=true;minutes(supplies,354,371);
 assert.equal(supplies.report('ada').stock,7);assert.equal(d.overview().food,150);assert.equal(d.overview().materials,30);
 assert.equal(supplies.events().length,2);
});

test('an actual screen shortage triggers a screen order without replenishing the other bins',()=>{
 const seller={id:'enzo',name:'Enzo',credits:90,x:5.8,z:-63,plan:{key:'e:w',place:'electronique',kind:'work'}};
 const d=createCityDirector({residents:[seller]});
 const s=createCitySupply({residents:[seller],capacityStatus:d.capacityStatus,paySupply:d.paySupply,deliverSupply:d.deliverSupply});
 const locate=()=>({type:'venue',venueId:'electronique',buildingId:'shop'});
 assert.equal(d.capacityStatus().parts.screen,2);
 assert.match(s.publicReply('enzo','Peux-tu commander des écrans ?', {minute:300,locate}),/commande/);
 assert.equal(s.report('electronique').pending.component,'screen');
 assert.ok(validateCitySupply(s.snapshot(),id=>id==='enzo'));
 assert.equal(d.capacityStatus().parts.screen,2);
 for(let i=0;i<=76;i++)s.advance({minute:300+i*.25,elapsed:.25,locate});
 const bins=d.capacityStatus().parts;
 assert.equal(bins.screen,8);assert.equal(bins.board,3);
 assert.equal(seller.credits,78);
});

test('a courier already carrying a Cantine crate completes delivery across a shift change',async()=>{
 const {cantineDutyAllowed}=await import('../public/city-supply.js');
 const hospital={kind:'work',place:'hopital'},gare={kind:'work',place:'gare'};
 const deliver={task:'deliver',place:'cantine'},collect={task:'collect',place:'gare'};
 const cargo={id:'cantine-633',source:'gare',quantity:16};
 assert.ok(cantineDutyAllowed(gare,collect,{venueOpen:true}));
 assert.equal(cantineDutyAllowed(hospital,collect,{venueOpen:true}),false);
 assert.equal(cantineDutyAllowed(hospital,deliver,{venueOpen:true}),false);
 assert.ok(cantineDutyAllowed(hospital,deliver,{venueOpen:true,cargo}));
 assert.equal(cantineDutyAllowed(hospital,deliver,{venueOpen:false,cargo}),false);
 assert.equal(cantineDutyAllowed({...hospital,meetingId:'match'},deliver,{venueOpen:true,cargo}),false);
});

test('Garden backup waits for an open dispatch then retains unique custody across save and reload',()=>{
 const cast=['miko','alba','nami','tao'].map(id=>({id,name:id==='nami'?'Nami':id,plan:{kind:'work',place:id==='tao'?'cantine':'jardin'},walking:false,route:[]}));
 const known=id=>cast.some(n=>n.id===id);
 const seed={version:1,media:6,wear:0,cantineDepot:0,orders:[{site:'cantine',minute:2360,remaining:0,lot:'cereales-serre:900:0',reason:'Commande au Jardin.'}],events:[],visits:{}};
 let available=false,at=null,walked=false,stock=0,charges=0,events=[];
 const options={residents:cast,capacityStatus:()=>({cantineFood:stock}),paySupply:()=>{charges++;return false;},
  deliverSupply:(_id,_m,_kind,num)=>{stock+=num;return true;},
  cantineCourier:{available:id=>available&&id==='nami',at:(id,task,site)=>id==='nami'&&at===task&&(!site||site==='jardin'),
   moved:id=>id==='nami'&&walked,onProgress:(phase,_,place,lot,id)=>events.push([phase,id,place,lot])}};
 const close=()=>cast.find(n=>n.id==='tao').walking=true;
 const open=()=>cast.find(n=>n.id==='tao').walking=false;close();
 const advance=(s,m)=>s.advance({minute:m,elapsed:1,locate:n=>({type:'venue',venueId:n.plan.place,buildingId:'actual-'+n.plan.place})});
 let s=createCitySupply({...options,saved:seed});
 advance(s,2361);assert.equal(s.duty('nami'),null);
 available=true;advance(s,2370);assert.equal(s.duty('nami'),null);
 advance(s,2389);advance(s,2390);assert.equal(s.duty('nami')?.relief,true);assert.equal(s.duty('miko'),null);assert.equal(stock,0);
 at='collect';advance(s,2391);assert.equal(s.cantineCargo('nami')?.id,seed.orders[0].lot);
 assert.equal(s.cantineCargo('miko'),null);assert.equal(s.report('cantine').pending.status,'Transporté par Nami');assert.equal(stock,0);
 const checkpoint=s.snapshot();assert.equal(validateCitySupply(checkpoint,known),true);
 const bad=structuredClone(checkpoint);bad.orders[0].carrier='tao';assert.equal(validateCitySupply(bad,known),false);
 s=createCitySupply({...options,saved:checkpoint});
 at='deliver';available=false;advance(s,2391);advance(s,2392);assert.equal(stock,0);
 walked=true;advance(s,2393);assert.equal(stock,0);assert.equal(s.cantineCargo('nami')?.id,seed.orders[0].lot);
 open();advance(s,2394);advance(s,2394);assert.equal(stock,16);assert.equal(charges,0);
 assert.equal(s.events().filter(e=>e.site==='cantine'&&e.type==='shop_supply').length,1);
 assert.equal(s.report('cantine').pending,null);assert.deepEqual(events.map(e=>e.slice(0,2)),[['pickup','nami'],['travel','nami']]);
});

test('a paid wholesale crate waits when the depot is closed; no phantom pickup reserves Miko',()=>{
 const miko=actor('miko','gare'),alba=actor('alba','cantine'),t=1000;
 const residents=[miko,alba],known=id=>residents.some(n=>n.id===id);
 let depotOpen=false, atDock=false, onStreet=false, charges=0, units=0;
 const cfg={residents,capacityStatus:()=>({cantineFood:units}),
  paySupply:()=>{charges++;return true;},deliverSupply:(_id,_minute,_kind,quantity)=>{units+=quantity;return true;},
  cantineCourier:{available:(id,_m,d)=>id==='miko'&&d.place==='gare'&&depotOpen,
   at:(_id,task)=>task==='collect'?atDock:onStreet,moved:()=>onStreet}};
 let supply=createCitySupply(cfg);
 const advance=m=>supply.advance({minute:m,elapsed:1,locate});
 for(let m=t;m<=t+14;m++)advance(m);
 assert.equal(charges,1);
 assert.equal(supply.report('cantine').supplier.available,48);
 assert.equal(supply.transport().status,'waiting');
 assert.equal(supply.transport().carrier,null);
 assert.equal(supply.duty('miko'),null);
 atDock=true;advance(t+15);assert.equal(supply.cantineCargo('miko'),null);
 assert.ok(validateCitySupply(supply.snapshot(),known));
 supply=createCitySupply({...cfg,saved:supply.snapshot()});
 assert.equal(supply.duty('miko'),null);
 const beforeAssignment=supply.revision;
 depotOpen=true;atDock=false;advance(t+17);advance(t+18);
 assert.ok(supply.revision>beforeAssignment,'the management screen can refresh when a pickup is assigned');
 assert.equal(supply.duty('miko')?.place,'gare');assert.equal(supply.transport().status,'assigned');
 atDock=true;advance(t+19);assert.equal(supply.cantineCargo('miko')?.quantity,16);assert.equal(units,0);
 depotOpen=false;onStreet=true;advance(t+20);
 assert.equal(supply.cantineCargo('miko'),null);assert.equal(units,16);assert.equal(charges,1);
 assert.equal(supply.events().filter(e=>e.type==='shop_supply').length,1);
});

test('le suivi du fret sépare le vol, la fermeture, la remise et le vrai reçu',async()=>{
 const {describeCantineFreight}=await import('../public/city-supply.js');
 const job=Object.freeze({id:'cantine-1027',source:'gare',status:'carrying',carrier:'miko'});
 const key='food:miko:deliver:cantine-1027',flight={work:true,owner:'miko',to:'venue:cantine',planKey:key};
 const show=(phase,ctx={})=>describeCantineFreight(job,{planKey:key,name:'Miko',venueOpen:true,ride:{...flight,phase},...ctx});
 assert.equal(show('en_route').stage,'boarding');
 assert.equal(show('aboard').stage,'in-flight');
 assert.equal(show('holding').stage,'flight-hold');
 assert.match(show('landed').detail,/doit encore être remise/);
 assert.equal(show('completed',{venueOpen:false}).stage,'closed');
 assert.equal(show('completed',{inside:true,atPost:true}).stage,'awaiting-receiver');
 assert.match(show('completed',{inside:true,atPost:true,receiverReady:true}).detail,/reste à confirmer/);
 assert.equal(show('completed',{inside:true}).nearCounter,true);
 assert.equal(show('aboard',{ride:{...flight,phase:'aboard',work:false}}).stage,'in-transit');
 assert.equal(show('aboard',{ride:{...flight,phase:'aboard',planKey:'ancienne-livraison'}}).stage,'in-transit');
 assert.equal(describeCantineFreight(null),null);assert.equal(job.stage,undefined);
});

test('the electronics counter does not promise another component while a named bin is being resupplied',()=>{
 const enzo=actor('enzo','electronique'),stock={materials:30,parts:{screen:0,cell:0}};
 let payments=0;
 const supply=createCitySupply({residents:[enzo],capacityStatus:()=>stock,paySupply:()=>{payments++;return true;}});
 assert.match(supply.publicReply('enzo','Peux-tu commander des écrans ?', {minute:300,locate}),/commande/);
 assert.equal(supply.report('enzo').pending.component,'screen');
 assert.match(supply.publicReply('enzo','Il te reste des cellules en stock ?', {minute:301,locate}),/n’en reste plus.*pas dans le lot/i);
 assert.match(supply.publicReply('enzo','Peux-tu commander des cellules ?', {minute:301,locate}),/commande est déjà en cours/);
 assert.equal(payments,1);
 assert.equal(supply.report('enzo').pending.component,'screen');
});

test('no second order is made and a crate waiting for collection is not described as already on the road',()=>{
 const miko=actor('miko','gare'),alba=actor('alba','cantine');
 let spent=0;
 const supply=createCitySupply({residents:[miko,alba],capacityStatus:()=>({cantineFood:0}),
  paySupply:()=>{spent++;return true;},cantineCourier:{available:()=>false}});
 minutes(supply,1010,1025);
 assert.equal(supply.transport().status,'waiting');
 const reply=supply.publicReply('alba','Pas besoin de commander des portions.',{minute:1025,locate});
 assert.match(reply,/ne passe pas une autre commande.*attend.*centre d’approvisionnement/i);
 assert.doesNotMatch(reply,/déjà en route|en chemin/);
 assert.equal(spent,1);
});

test('a paid Mnémothèque delivery waits for a free worker and credits only her or his actual receipt',async()=>{
 const {createResidentSkills}=await import('../public/resident-skills.js');
 const {createInteriorRoom,layoutInteriorResidents}=await import('../interiors.mjs');
 const {readFile}=await import('node:fs/promises');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const from=game.indexOf(' onAction:e=>{\n  if(e.type===\'shop_supply\'&&e.lot');
 const code=game.slice(from,game.indexOf('}});',from)+1).replace('onAction:','');
 for(const bothBusy of [false,true]){
  const ada={...actor('ada','bibliotheque'),busy:true,profile:{index:3}},remy={...actor('remy','bibliotheque'),busy:bothBusy,profile:{index:4}};
  const residents=[ada,remy],skills=createResidentSkills({residents}),practice=[];
  const d=createCityDirector({residents});
  const location={type:'venue',venueId:'bibliotheque',buildingId:'mnemo-qa'};
  const room=createInteriorRoom({id:location.buildingId,venueIds:['bibliotheque'],h:10},location,residents);
  const staged=layoutInteriorResidents(residents,room);
  assert.equal(staged.length,2);
  const inside=n=>staged.some(x=>x.id===n.id)?location:null;
  const onAction=new Function('lastPhysicalAction','creditPractice','return '+code)(new Map(),(a,s,v,id,m)=>{
   practice.push([a,v]);return skills.practice({actor:a,skill:s,mode:'work',variant:v,id,minute:m});
  });
  const seed={version:1,media:1,wear:0,orders:[{site:'bibliotheque',minute:630,remaining:0,reason:'Cartouches déjà payées.'}],visits:{},events:[]};
  const options={residents,capacityStatus:d.capacityStatus,paySupply:d.paySupply,deliverSupply:d.deliverSupply,onAction};
  let s=createCitySupply({...options,saved:seed});
  const tick=m=>s.advance({minute:m,elapsed:1,locate:inside});
  tick(640);
  if(bothBusy){
   assert.equal(s.report('bibliotheque').stock,1);assert.equal(s.report('bibliotheque').pending.remaining,0);
   assert.equal(d.journal().filter(x=>x.action==='shop_supply').length,0);assert.deepEqual(practice,[]);
   s=createCitySupply({...options,saved:s.snapshot()});remy.busy=false;tick(641);tick(642);
  }
  assert.equal(s.report('bibliotheque').stock,6);assert.equal(s.report('bibliotheque').pending,null);
  assert.deepEqual(s.events().filter(x=>x.type==='shop_supply').map(x=>x.actor),['remy']);
  assert.deepEqual(d.journal().filter(x=>x.action==='shop_supply').map(x=>x.npc),['remy']);
  assert.deepEqual(practice,[['remy','reception-mnemo']]);
  assert.deepEqual(residents.map(x=>x.credits),[30,30]);
 }
});

test('a manager already speaking at the counter can still explicitly confirm a supply request',()=>{
 const ada={...actor('ada','bibliotheque'),busy:true,held:true};
 const save={version:1,media:1,wear:0,orders:[],visits:{},events:[]};
 const {supplies}=setup([ada],{save});
 supplies.advance({minute:630,elapsed:1,locate});assert.equal(supplies.report('bibliotheque').pending,null);
 assert.match(supplies.publicReply('ada','Peux-tu commander des cartouches ?', {minute:631,locate}),/commande/);
 assert.equal(supplies.report('bibliotheque').pending.quantity,5);
 assert.equal(ada.credits,22);
});
