import test from 'node:test';
import assert from 'node:assert/strict';
import {cantineLockerLayout,cantinePickupWindow,createCitySupply,depotRouteWindow,validateCitySupply} from '../public/city-supply.js';
import {createCityDirector} from '../public/city-director.js';
import {createVenueBudgets} from '../public/venue-budgets.js';
const locate=n=>({type:'venue',venueId:'cantine',buildingId:'food-hall'});
const actor=id=>({id,name:id,credits:0,route:[],plan:{kind:'work',place:'cantine',key:'shift-'+id}});
const venues=()=>[{id:'cantine',kind:'commerce',operatorId:'alba'}];

test('Cantine staples are paid from its venue budget and remain scheduled once after reload',()=>{
 const alba=actor('alba'),tao=actor('tao'),residents=[alba,tao];
 const prev=createCityDirector({residents}).snapshot();prev.stock.food=0;
 const d=createCityDirector({residents,saved:prev});
 const budget=createVenueBudgets({venues});d.installVenueBudgets(budget);
 const before=budget.get('cantine').balance,treasury=d.overview().treasury;
 const options={residents,capacityStatus:d.capacityStatus,paySupply:d.paySupply,deliverSupply:d.deliverSupply};
 let supply=createCitySupply(options);
 supply.advance({minute:600,locate});
 assert.equal(budget.get('cantine').balance,before-9);
 assert.equal(d.overview().treasury,treasury+9);
 assert.equal(alba.credits,0);
 assert.equal(d.overview().food,0);
 assert.equal(supply.report('cantine').pending.quantity,16);
 supply=createCitySupply({...options,saved:JSON.parse(JSON.stringify(supply.snapshot()))});
 for(let minute=610;minute<=622;minute++)supply.advance({minute,elapsed:1,locate});
 assert.equal(budget.get('cantine').balance,before-9);
 assert.equal(d.overview().food,16);
});

test('a Cantine account that cannot pay never raids the manager wallet',()=>{
 const alba=actor('alba');alba.credits=100;
 const d=createCityDirector({residents:[alba]});
 const budget=createVenueBudgets({venues});d.installVenueBudgets(budget);
 assert.equal(d.paySupply('tao',600,9,'Commande','cantine'),false);
 assert.ok(budget.spend({place:'cantine',manager:'alba',kind:'payroll',amount:budget.get('cantine').balance,minute:599}));
 assert.equal(d.paySupply('alba',600,9,'Commande','cantine'),false);
 assert.equal(alba.credits,100);
 assert.equal(budget.get('cantine').shortage.need,9);
});


test('le mandat matinal de Tao engage une seule caisse réelle sur le budget d’Alba',()=>{
 const alba={...actor('alba'),credits:100,plan:{kind:'rest',place:'home'}},tao={...actor('tao'),credits:50};
 const miko=actor('miko'),residents=[alba,tao,miko];
 const d=createCityDirector({residents,separateCantineStock:true});
 const budget=createVenueBudgets({venues});d.installVenueBudgets(budget);
 const before=budget.get('cantine').balance;
 let taoAtDesk=false,auth=true;
 const observe=n=>n===tao&&taoAtDesk?locate(n):null;
 const opts={residents,capacityStatus:d.capacityStatus,paySupply:d.paySupply,deliverSupply:d.deliverSupply,
  cantineCourier:{},morningCantineDelegate:(id)=>auth&&id==='tao'};
 let supply=createCitySupply(opts);
 supply.advance({minute:601,locate:observe});
 assert.equal(supply.report('cantine').pending,null,'pas de commande à distance');
 taoAtDesk=true;auth=false;supply.advance({minute:602,locate:observe});
 assert.equal(supply.report('cantine').pending,null,'sans délégation il ne peut pas dépenser');
 auth=true;supply.advance({minute:603,locate:observe});
 assert.equal(supply.report('cantine').pending.quantity,16);
 assert.match(supply.report('cantine').pending.reason,/Tao.*Alba/);
 assert.equal(supply.events()[0].confirmedBy,'tao');
 assert.equal(supply.events()[0].actor,'alba');
 assert.equal(supply.report('cantine').stock,0);assert.equal(supply.report('cantine').supplier.available,48);
 assert.equal(budget.get('cantine').balance,before-9);
 assert.equal(tao.credits,50);assert.equal(alba.credits,100);
 supply=createCitySupply({...opts,saved:JSON.parse(JSON.stringify(supply.snapshot()))});
 supply.advance({minute:604,locate:observe});assert.equal(budget.get('cantine').balance,before-9);
 assert.equal(supply.events()[0].confirmedBy,'tao','le responsable du geste reste indiqué après rechargement');
 const afterCutoff=createCitySupply(opts);
 afterCutoff.advance({minute:648,locate:observe});
 assert.equal(afterCutoff.report('cantine').pending,null,'pas de nouveau mandat après le créneau de retrait');
});

test('Miko peut partir chercher une caisse payée, mais pas la prendre avant sa disponibilité',()=>{
 const alba=actor('alba'),miko=actor('miko'),residents=[alba,miko];
 let validShift=true,paid=false,stock=0,payments=0,claimChecks=0,physical=true,moved=false,atHandOff=false;
 const progress=[];
 const opts={residents,anticipateDepotPickup:true,capacityStatus:()=>({cantineFood:stock}),
  paySupply:()=>{if(!paid)return false;payments++;return true;},
  deliverSupply:(_,m,kind,n)=>{assert.equal(kind,'food');stock+=n;return true;},
  cantineCourier:{
   available:(id,m,d)=>cantinePickupWindow({kind:'work',place:validShift?'gare':'hopital'},d,m,()=>true),
   at:(id,task)=>{assert.equal(id,'miko');if(task==='deliver')return atHandOff;claimChecks++;return physical;},
   moved:()=>moved,
   onProgress:(...args)=>progress.push(args.slice(0,3))
  }};
 let s=createCitySupply(opts);
 const step=(m)=>s.advance({minute:m,elapsed:1,locate});
 step(600);step(601);
 assert.equal(s.transport(),null,'an unpaid order does not send anyone');
 paid=true;
 for(let m=602;m<=632&&!s.report('cantine').pending;m++)step(m);
 const placed=s.report('cantine').pending.minute;
 step(placed+1);
 assert.deepEqual(s.transport(),{id:'cantine-'+placed,source:'gare',carrier:'miko',status:'approaching'});
 assert.equal(s.duty('miko').task,'collect');
 assert.equal(s.cantineCargo('miko'),null);assert.equal(claimChecks,0);
 validShift=false;step(placed+2);
 assert.equal(s.duty('miko'),null,'hospital work cancels the unladen trip');
 validShift=true;
 const saved=JSON.parse(JSON.stringify(s.snapshot()));
 assert.ok(validateCitySupply(saved,id=>residents.some(n=>n.id===id)));
 s=createCitySupply({...opts,saved});
 step(placed+2);
 for(let m=placed+3;m<placed+12;m++)step(m);
 assert.equal(payments,1);assert.deepEqual(progress,[]);assert.equal(stock,0);
 assert.equal(claimChecks,0,'physical presence does not bypass the remaining ETA');
 physical=false;step(placed+12);
 assert.equal(s.cantineCargo('miko'),null,'time alone does not authorize a pickup');
 physical=true;step(placed+13);
 assert.equal(s.cantineCargo('miko').quantity,16);assert.equal(stock,0);
 step(placed+14);assert.equal(stock,0);
 moved=true;step(placed+15);assert.equal(stock,0);
 atHandOff=true;step(placed+16);step(placed+17);
 assert.equal(stock,16);assert.equal(s.cantineCargo('miko'),null);
 assert.deepEqual(progress,[['pickup',placed+13,'gare'],['travel',placed+15,'cantine']]);
});

test('une caisse en préparation ne motive pas un départ si le dépôt ferme avant son arrivée',()=>{
 const work={kind:'work',place:'gare'},duty={task:'collect',place:'gare',eta:621};
 assert.equal(cantinePickupWindow(work,duty,610,(place,m)=>place==='cantine'||m<620),false);
 assert.equal(cantinePickupWindow(work,duty,610,(place,m)=>place==='gare'||m<670),false);
 assert.equal(cantinePickupWindow(work,duty,610,()=>true),true);
});

test('le retrait près de l’entrée laisse Lou en poste et dégage le passage',async()=>{
 const {createInteriorRoom,layoutInteriorResidents,stationClear}=await import('../interiors.mjs');
 const {createInteriorMotion}=await import('../public/interior-motion.js');
 const room=createInteriorRoom({id:'gare-caisse-proche',name:'Gare'},{type:'venue',venueId:'gare'},[],{foodStations:true});
 const desk=room.activityStations.find(s=>s.kinds.includes('food-collect'));
 const lou=actor('lou','gare'),miko=actor('miko','gare');
 lou.plan.place='gare';miko.plan.place='gare';miko.plan.foodDuty='collect';
 assert.ok(stationClear(room,desk));
 assert.ok(Math.hypot(room.exit.x-desk.x,room.exit.z-desk.z)<5);
 assert.ok(Math.abs(room.exit.x-desk.x)>2.5,'la caisse ne se trouve pas dans l’axe des portes');
 const model=createInteriorMotion({layoutResidents:layoutInteriorResidents});
 const init=model.update({room,residents:[lou]})[0];
 let visual;
 for(let i=0;i<88;i++){
  const frame=model.update({room,residents:[lou,miko],arrivingIds:['miko'],dt:.125});
  const clerk=frame.find(n=>n.id==='lou');
  assert.equal(clerk.activityStationId,init.activityStationId);
  visual=frame.find(n=>n.id==='miko');
 }
 assert.equal(visual.activityStationId,desk.id);
 assert.equal(visual.motionPhase,'active');
});

test('la relève du dépôt ne remplace pas un rendez-vous ou une permanence',()=>{
 const plans=t=>t<660?{kind:'meal',place:'epicerie'}:{kind:'work',place:'hopital'};
 assert.equal(depotRouteWindow(610,plans),false);
 assert.equal(depotRouteWindow(610,t=>({kind:'leisure',place:'cinema',meetingId:t===675?'rdv':undefined})),false);
 assert.equal(depotRouteWindow(610,()=>({kind:'leisure',place:'cinema'})),true);
 assert.equal(depotRouteWindow(610,()=>null),false);
});

test('Hugo prend réellement la caisse en relève et reste son porteur après rechargement',()=>{
 const residents=['alba','miko','hugo','lou','nami'].map(actor),known=id=>residents.some(n=>n.id===id);
 let stage='walk',stock=0,paid=0;
 const progress=[];
 const opts={residents,anticipateDepotPickup:true,depotRelief:true,capacityStatus:()=>({cantineFood:stock}),
  paySupply:()=>{paid++;return true;},deliverSupply:(_,minute,kind,n)=>{stock+=n;return true;},
  cantineCourier:{
   available:(id,m,d)=>id==='hugo'&&d.depotRelief===true&&d.place==='gare',
   at:(id,task)=>id==='hugo'&&task===stage,moved:id=>id==='hugo'&&stage==='street',
   onProgress:(phase,m,place,lot,id)=>progress.push({phase,m,place,id})
  }};
 let s=createCitySupply(opts);
 const step=m=>s.advance({minute:m,elapsed:1,locate:n=>n.id==='alba'?locate(n):null});
 step(600);step(601);
 assert.equal(s.duty('miko'),null);assert.equal(s.duty('lou'),null);assert.equal(s.duty('hugo')?.depotRelief,true);
 stage='collect';
 for(let m=602;m<612;m++)step(m);
 assert.equal(s.cantineCargo('hugo'),null);
 step(612);assert.equal(s.cantineCargo('hugo')?.quantity,16);assert.equal(stock,0);
 let save=JSON.parse(JSON.stringify(s.snapshot()));
 assert.ok(validateCitySupply(save,known));
 const invalid=structuredClone(save);invalid.orders[0].carrier='lou';
 assert.equal(validateCitySupply(invalid,known),false);
 s=createCitySupply({...opts,saved:save});
 assert.equal(s.cantineCargo('miko'),null);assert.equal(s.cantineCargo('hugo')?.quantity,16);
 stage='deliver';step(613);step(614);assert.equal(stock,0);
 stage='street';step(615);
 stage='deliver';step(616);assert.equal(stock,16);assert.equal(paid,1);
 assert.deepEqual(progress.map(e=>e.id),['hugo','hugo']);
});

test('la caisse déposée est conservée au casier et seul le guichet réel complète le stock',()=>{
 const residents=['alba','miko','hugo','lou'].map(actor),known=id=>residents.some(n=>n.id===id);
 let moved=false,atLocker=false,staffed=false,free=0,charges=0,receipts=0;
 const saved={version:1,media:6,wear:0,visits:{},events:[],
  orders:[{site:'cantine',minute:600,remaining:0,reason:'Commande payée.',pickedAt:617,carrier:'hugo',moved:false}]};
 const opts={residents,cantineCourier:{moved:id=>id==='hugo'&&moved},
  capacityStatus:()=>({cantineFood:free}),paySupply:()=>{charges++;return false;},
  deliverSupply:()=>{free+=16;receipts++;return true;},
  cantineLocker:{at:id=>id==='hugo'&&atLocker,receiver:(id,minute,porter)=>staffed&&id==='alba'&&porter==='hugo'}};
 let s=createCitySupply({...opts,saved});
 const step=m=>s.advance({minute:m,elapsed:1,locate:n=>n.id==='alba'?locate(n):null});
 step(619);atLocker=true;step(620);
 assert.equal(s.transport().status,'carrying','aucun dépôt sans trajet réel');
 moved=true;step(621);assert.equal(s.transport().status,'locker');assert.equal(free,0);
 assert.equal(s.duty('hugo'),null,'le porteur est libéré');assert.equal(s.cantineCargo('hugo'),null);
 atLocker=false;step(622);assert.equal(free,0,'la caisse ne devient pas du stock à la réouverture seule');
 const queued=JSON.parse(JSON.stringify(s.snapshot()));
 assert.ok(validateCitySupply(queued,known));
 const invalid=structuredClone(queued);invalid.orders[0].depositedAt=616;assert.equal(validateCitySupply(invalid,known),false);
 s=createCitySupply({...opts,saved:queued});
 assert.equal(s.transport().status,'locker');
 step(623);staffed=true;step(624);step(625);
 assert.equal(free,16);assert.equal(receipts,1);assert.equal(charges,1,'seule la tentative de nouvelle commande a été refusée');
 assert.equal(s.transport(),null);
});

test('le casier extérieur est hors de l’axe et le guichet intérieur est atteignable',async()=>{
 const door={x:0,z:0,yaw:0};
 const layout=cantineLockerLayout(door,(x,z)=>x<0&&z>1);
 assert.ok(layout);assert.ok(Math.abs(layout.approach.x)>2.5);
 assert.equal(cantineLockerLayout(door,()=>false),null);
 const guarded=[{door:{x:2.55,z:0},width:2.44},{door:{x:-2.55,z:0},width:2.44}];
 assert.ok(Math.abs(cantineLockerLayout(door,()=>true,guarded).face.x)>=4.45,'le casier ne masque pas une deuxième porte');

 const {createInteriorRoom,stationClear}=await import('../interiors.mjs');
 const room=createInteriorRoom({id:'casier-test',name:'Cantine'},{type:'venue',venueId:'cantine'},[],{foodStations:true,cantineLocker:true});
 const frame=room.activityStations.find(a=>a.kinds.includes('food-locker'));
 assert.ok(frame&&stationClear(room,frame));
 assert.ok(Math.hypot(frame.x-room.exit.x,frame.z-room.exit.z)<4);
});
