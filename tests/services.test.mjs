import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {LIFE_PROFILES,PLACES,LIFE_VERSION,createLifeSimulation,lifePlan,residentSleepMinutes,lifeContextText,demoLifeReply} from '../simulation.mjs';
import {COMMUNITY_DUTIES,SERVICE_PLACES,getCommunityDuty,getServicePlan,buildServiceCatalog,getVenueServiceStatus,getServiceActionAvailability,getServiceDialogue} from '../services.mjs';
import {buildInteriorCatalog,residentInterior} from '../interiors.mjs';
import {LOCATIONS,createCampaignState,getCampaignView} from '../campaign.mjs';
import {createRelationships,getRelationship} from '../relationships.mjs';

function fixture(minute=0,options){
 const sim=createLifeSimulation(characters,{version:LIFE_VERSION,minute,paused:false,residents:[]},0,options);
 const buildings=[];
 for(const side of [-1,1])for(let z=22;z>-110;z-=18){if(z===-32)continue;for(const [x,w,d,h]of [[18,15,13,32],[38,18,14,60],[60,20,17,80]])buildings.push({x:side*x,z,w,d,h});}
 buildings.push({x:0,z:-115,w:16,d:13,h:64});
 const interiors=buildInteriorCatalog(buildings,sim.residents,{...PLACES,...SERVICE_PLACES});
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const context=()=>({minute:sim.minute,catalog,residents:sim.residents,residentLocations:Object.fromEntries(sim.residents.map(n=>[n.id,residentInterior(n,interiors)]))});
 return {sim,interiors,catalog,context};
}
function settledWorker(f,id,minute){
 f.sim.minute=minute;const n=f.sim.get(id);n.plan=lifePlan(id,minute);n.walking=false;n.route=[];n.held=false;return n;
}

test('all 32 venues have authored human shifts or an explicit autonomous deposit machine',()=>{
 const before=structuredClone({characters,profiles:LIFE_PROFILES,places:PLACES});
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 assert.equal(Object.keys(catalog).length,32);assert.equal(Object.keys(LIFE_PROFILES).length,50);assert.equal(Object.keys(PLACES).length,28);
 assert.equal(new Set(COMMUNITY_DUTIES.map(d=>d.npcId)).size,COMMUNITY_DUTIES.length,'at most one secondary duty per person');
 for(const venue of Object.values(catalog)){
  if(venue.automated){assert.equal(venue.id,'consigne');assert.equal(venue.roster.length,0);assert.match(venue.hours,/24 h\/24/);continue;}
  assert.ok(venue.roster.length,`${venue.id}: no decorative unstaffed counter`);assert.ok(venue.windows.length);assert.ok(venue.hours);
  for(const r of venue.roster){assert.ok(characters.some(n=>n.id===r.npcId));for(const block of r.blocks){assert.ok([180,240].includes(block.duration));assert.ok(block.start>=0&&block.start<1440);}}
 }
 assert.deepEqual({characters,profiles:LIFE_PROFILES,places:PLACES},before);
});

test('secondary duties preserve all main professions, projects, private breaks and a full original work block',()=>{
 for(const [id,p]of Object.entries(LIFE_PROFILES)){
  const duty=COMMUNITY_DUTIES.find(d=>d.npcId===id),plans=Array.from({length:1440},(_,m)=>lifePlan(id,p.shift+m));
  assert.equal(plans.filter(p=>p.kind==='work').length,420,id);
  assert.equal(plans.filter(p=>p.kind==='hygiene').length,30,id);
  assert.equal(plans.filter(p=>p.kind==='rest').length,residentSleepMinutes(id),id);
  assert.ok(plans.some(plan=>plan.kind==='work'&&!plan.communityDuty&&plan.place===p.work),`${id}: primary profession remains`);
  if(duty){const plan=lifePlan(id,p.shift+(duty.block==='a'?0:240));assert.equal(plan.place,duty.venueId);assert.equal(plan.serviceInterior,true);assert.equal(plan.label,duty.label);assert.equal(getCommunityDuty(id,duty.block).id,duty.id);}
 }
 assert.deepEqual(COMMUNITY_DUTIES.filter(d=>d.venueId==='hopital').map(d=>d.npcId),['miko','lila']);
 for(const d of COMMUNITY_DUTIES.filter(d=>d.venueId==='hopital'))assert.match(d.label,/sans fournir de soins/);
 assert.equal(characters.find(n=>n.id==='miko').role,'Coursière des passerelles');
});

test('public square and garden community reception resolves indoors only for explicit duties',()=>{
 const f=fixture();
 for(const [id,place]of [['nami','jardin'],['vega','place']]){
  const n=settledWorker(f,id,LIFE_PROFILES[id].shift+260);
  assert.equal(n.plan.place,place);assert.equal(residentInterior(n,f.interiors)?.venueId,place);
  assert.ok(getVenueServiceStatus(place,f.context()).staffPresentIds.includes(id));
  n.plan={kind:'leisure',place};assert.equal(residentInterior(n,f.interiors),null);
  n.plan=lifePlan(id,LIFE_PROFILES[id].shift+10);assert.equal(residentInterior(n,f.interiors),null,'original outdoor work remains outdoors');
 }
});

test('a counter opens only with scheduled, arrived, unoccupied staff in its actual room',()=>{
 const f=fixture(),minute=LIFE_PROFILES.yuna.shift+260,n=settledWorker(f,'yuna',minute);
 let status=getVenueServiceStatus('musique',f.context());assert.equal(status.deskOpen,true);assert.deepEqual(status.staffPresentIds,['yuna']);
 const original=f.sim.snapshot(0);assert.deepEqual(getVenueServiceStatus('musique',f.context()),status);assert.deepEqual(f.sim.snapshot(0),original);
 n.route=[{x:0,z:0}];status=getVenueServiceStatus('musique',f.context());assert.equal(status.deskOpen,false);assert.equal(status.status,'delayed');assert.deepEqual(status.staffArrivingIds,['yuna']);
 n.route=[];n.held=true;n.heldInterior={buildingId:f.interiors.venueBuilding.musique,type:'venue',venueId:'musique'};
 status=getVenueServiceStatus('musique',f.context());assert.equal(status.deskOpen,false);assert.equal(status.status,'busy');assert.deepEqual(status.staffBusyIds,['yuna']);
 n.held=false;n.plan={...n.plan,waterDuty:true};
 status=getVenueServiceStatus('musique',f.context());assert.equal(status.venueOpen,true);assert.equal(status.deskOpen,false);assert.deepEqual(status.staffBusyIds,['yuna']);
 n.plan={...n.plan,waterDuty:false};const wrongRoom={...f.context(),residentLocations:{yuna:{type:'venue',venueId:'cafe'}}};assert.equal(getVenueServiceStatus('musique',wrongRoom).deskOpen,false);
 n.plan={kind:'leisure',place:'musique'};assert.equal(getVenueServiceStatus('musique',f.context()).deskOpen,false,'visitor is not staff');
 n.plan=lifePlan('yuna',minute);f.sim.minute=LIFE_PROFILES.yuna.shift+480;assert.equal(getVenueServiceStatus('musique',f.context()).deskOpen,false,'the old room and open menu cannot extend the shift');
});

test('shift boundaries, midnight, next opening and invalid clocks are explicit',()=>{
 const f=fixture();const first=LIFE_PROFILES.yuna.shift+240,last=LIFE_PROFILES.yuna.shift+480;
 for(const [minute,expected]of [[first-.01,false],[first,true],[last-.01,true],[last,false]]){
  f.sim.minute=minute;const status=getVenueServiceStatus('musique',f.context());assert.equal(status.staffExpectedIds.includes('yuna'),expected);
 }
 f.sim.minute=last;let status=getVenueServiceStatus('musique',f.context());assert.equal(status.nextOpeningMinute,first+1440);assert.match(status.label,/demain/);
 f.sim.minute=1439;status=getVenueServiceStatus('club_resonance',f.context());assert.equal(status.nextOpeningMinute,2520,'midnight is not a new opening in an overnight shift');
 for(const minute of [NaN,Infinity,undefined])assert.equal(getVenueServiceStatus('cafe',{...f.context(),minute}).deskOpen,false);
 assert.equal(getVenueServiceStatus('unknown',f.context()).status,'unknown');assert.equal(getServicePlan('nova',NaN,LIFE_PROFILES.nova),null);
});

test('autonomous services need open premises but not available reception staff',()=>{
 const f=fixture(),relationships=createRelationships(),campaign=createCampaignState(),before=JSON.stringify({relationships,campaign});
 for(let minute=0;minute<1440;minute+=30){const context={minute,catalog:f.catalog,residents:[],residentLocations:{}};
  for(const action of ['aid','refill','toilet','wash','rest','sleep'])assert.equal(getServiceActionAvailability(getVenueServiceStatus('place',context),action).ok,true);
  for(const action of ['activity','toilet'])assert.equal(getServiceActionAvailability(getVenueServiceStatus('hopital',context),action).ok,getVenueServiceStatus('hopital',context).venueOpen);
  for(const venue of new Set(LOCATIONS.map(p=>p.venue)))assert.equal(getServiceActionAvailability(getVenueServiceStatus(venue,context),'inspect').ok,getVenueServiceStatus(venue,context).venueOpen,venue);
  assert.equal(getServiceActionAvailability(getVenueServiceStatus('epicerie',context),'buy').ok,false);
  for(const id of ['club_resonance','atelier_reversible','serre_semences']){const status=getVenueServiceStatus(id,context);assert.equal(status.access,'invitation');assert.equal(getServiceActionAvailability(status,'activity').ok,status.venueOpen,'autonomous use still needs opening hours and a separate invitation');}
 }
 assert.equal(getRelationship(relationships,'elio').apartmentInvited,false);assert.equal(getCampaignView(campaign).progress.completed,0);assert.equal(JSON.stringify({relationships,campaign}),before);
 assert.equal(getServiceActionAvailability(null,'buy').ok,false);
});

test('community conversation context uses authored duty labels, not invented qualifications',()=>{
 const minute=LIFE_PROFILES.miko.shift+280,plan=lifePlan('miko',minute),context={...plan,minute,walking:false};
 assert.match(getServiceDialogue('miko',context,LIFE_PROFILES),/fournitures/);
 assert.match(lifeContextText('miko',context),/sans fournir de soins/);
 assert.match(demoLifeReply('miko',context,'que fais tu','Coursière des passerelles'),/Coursière des passerelles/);
 assert.match(demoLifeReply('miko',context,'que fais tu','Coursière des passerelles'),/orientation/);
 assert.equal(getServiceDialogue('miko',{...context,place:'police'},LIFE_PROFILES),'');
 for(const id of ['elio','kael','iris','lyra']){const p=LIFE_PROFILES[id],minute=p.shift+270,plan=lifePlan(id,minute);assert.ok(lifeContextText(id,{...plan,minute}));}
});

test('generic community service does not fabricate main-project experience',()=>{
 const f=fixture(),n=settledWorker(f,'anouk',LIFE_PROFILES.anouk.shift+300);n.workProgress=0;const before={xp:n.xp,project:n.project};
 f.sim.advance(25);assert.deepEqual({xp:n.xp,project:n.project},before);
});

test('three natural days provide visible human service at every venue, with real evening relays',()=>{
 const f=fixture(),daily=Array.from({length:3},()=>Object.fromEntries(Object.keys(f.catalog).map(id=>[id,0]))),workers=Object.fromEntries(Object.keys(f.catalog).map(id=>[id,new Set()]));
 let delayed=0,overlap=0,cinemaSingle=new Set();
 // One warm-up day, then three complete days. Every route and break runs normally.
 while(f.sim.minute<5760){f.sim.advance(.5);const minute=f.sim.minute;if(minute<1440||minute>=5760)continue;const day=Math.floor(minute/1440)-1,context=f.context();
  for(const id of Object.keys(f.catalog)){const status=getVenueServiceStatus(id,context);if(status.status==='delayed')delayed++;
   if(status.deskOpen){daily[day][id]++;assert.ok(status.staffPresentIds.length);for(const npcId of status.staffPresentIds){const n=f.sim.get(npcId),loc=residentInterior(n,f.interiors);assert.equal(loc?.venueId,id);assert.equal(n.walking,false);assert.equal(n.held,false);assert.equal(n.plan.kind,'work');workers[id].add(npcId);}}
   if(id==='cinema'){if(status.staffPresentIds.length>1)overlap++;if(status.staffPresentIds.length===1)cinemaSingle.add(status.staffPresentIds[0]);}
  }
 }
 for(const [day,venues]of daily.entries())for(const [id,minutes]of Object.entries(venues).filter(([id])=>!f.catalog[id].automated))assert.ok(minutes>=60,`day ${day+1}, ${id}: ${minutes} genuinely staffed minutes`);
 assert.ok(delayed>0,'commutes cause honest temporary closure, not teleportation');
 assert.ok(overlap>60,'overlapping cinema shifts allow a real handover');assert.ok(cinemaSingle.has('diego')&&cinemaSingle.has('selene'),'different people handle the early and late cinema sessions');
 assert.ok(daily.every(d=>d.cinema>=500),'cinema offers over eight genuinely staffed hours a day');
 for(const n of f.sim.residents){assert.ok(n.xp>0,`${n.id}: primary skill continues`);assert.ok(n.project>0);assert.ok(Number.isFinite(n.energy)&&n.energy>=0&&n.energy<=100);}
});


test('standalone deposit stays open around the clock; indoor deposit follows venue hours',()=>{
 const f=fixture();assert.equal(f.catalog.place.name,PLACES.place.name);
 assert.deepEqual(PLACES.consigne,{name:'Consigne circulaire',x:-5.8,z:-85});assert.deepEqual(PLACES.pawnshop,{name:'Comptoir des trouvailles',x:5.8,z:-20});
 for(let minute=0;minute<1440;minute+=15){const context={minute,catalog:f.catalog,residents:[],residentLocations:{}};
  for(const id of ['consigne','epicerie','gare','marche']){const state=getVenueServiceStatus(id,context);assert.equal(state.deskOpen,false);assert.equal(getServiceActionAvailability(state,'deposit').ok,state.venueOpen,id);}
  const machine=getVenueServiceStatus('consigne',context);assert.equal(machine.automated,true);assert.equal(machine.status,'automated');assert.equal(machine.nextOpeningMinute,null);assert.deepEqual(machine.staffPresentIds,[]);assert.deepEqual(machine.staffExpectedIds,[]);assert.match(machine.label,/automatique.*24 h/);
  assert.equal(getServiceActionAvailability(getVenueServiceStatus('pawnshop',context),'sell').ok,false,'selling requires the actual counter worker');
 }
});

test('pawn-shop resale is a secondary community duty and rechecks actual staff at every sale',()=>{
 const f=fixture();assert.deepEqual(f.catalog.pawnshop.roster.map(r=>r.npcId).sort(),['amir','sol']);
 for(const id of ['amir','sol']){const p=LIFE_PROFILES[id],n=settledWorker(f,id,p.shift+300),status=getVenueServiceStatus('pawnshop',f.context());assert.ok(status.staffPresentIds.includes(id));assert.equal(getServiceActionAvailability(status,'sell').ok,true);assert.equal(n.plan.advancesCraft,false);assert.equal(lifePlan(id,p.shift+30).place,p.work);assert.equal(characters.find(c=>c.id===id).role,id==='amir'?'Ébéniste augmenté':'Peintre de lumière');}
 const n=f.sim.get('sol');n.held=true;n.heldInterior={buildingId:f.interiors.venueBuilding.pawnshop,type:'venue',venueId:'pawnshop'};
 assert.equal(getServiceActionAvailability(getVenueServiceStatus('pawnshop',f.context()),'sell').ok,false,'a held last counter worker cannot transact');
});

 test('planned shifts follow half-open boundaries; physical doors also need staff',()=>{
 const f=fixture();
 for(const v of Object.values(f.catalog))for(const w of v.windows){for(const minute of [w.start-1,w.start,w.end-1,w.end,1440+w.start]){const state=getVenueServiceStatus(v.id,{minute,catalog:f.catalog});const day=((minute%1440)+1440)%1440;assert.equal(state.scheduledOpen,v.automated||v.id==='place'||v.windows.some(x=>day>=x.start&&day<x.end),v.id+' '+minute);}}
 });

test('EXT-114: the Observatory has a real afternoon shift, not an unlocked door',()=>{
 const minute=13*60+20,f=fixture(minute),status=()=>getVenueServiceStatus('observatoire',f.context());
 const n=settledWorker(f,'nils',minute);
 assert.equal(n.plan.place,'observatoire');assert.equal(n.plan.kind,'work');
 assert.deepEqual(status().staffPresentIds,['nils']);assert.equal(status().venueOpen,true);
 assert.equal(getServiceActionAvailability(status(),'inspect').ok,true);
 n.walking=true;
 assert.equal(status().scheduledOpen,true);assert.equal(status().venueOpen,false);
 assert.deepEqual(status().staffArrivingIds,['nils']);
 assert.equal(getServiceActionAvailability(status(),'inspect').ok,false);
 n.walking=false;
 assert.equal(status().venueOpen,true);
});

test('EXT-115: Lou reaches the afternoon instrument room before it opens to inspection',()=>{
 const f=fixture(13*60+34,{minutesPerSecond:1/60,openAvenue:true,pocketVisits:true}),status=()=>getVenueServiceStatus('seuil',f.context());
 const {windows}=f.catalog.seuil;
 assert.deepEqual(windows,[{start:0,end:240},{start:815,end:1055}]);
 assert.equal(status().venueOpen,false);assert.equal(status().nextOpeningMinute,815);
 let delayed=false,arrived=false;
 for(let i=0;i<1440&&f.sim.minute<826;i++){
  f.sim.advance(.5);
  const s=status();if(s.staffArrivingIds.includes('lou')){
   delayed=true;assert.equal(s.venueOpen,false);
   assert.equal(getServiceActionAvailability(s,'inspect').ok,false);
  }
  if(s.venueOpen){assert.deepEqual(s.staffPresentIds,['lou']);assert.equal(residentInterior(f.sim.get('lou'),f.interiors)?.venueId,'seuil');assert.equal(getServiceActionAvailability(s,'inspect').ok,true);arrived=true;break;}
 }
 assert.ok(delayed&&arrived,'Lou physically walks from his break to this duty');
});

test('EXT-116: Zara works on site late at the atelier and can still serve the vestiaire after her break',()=>{
 const f=fixture(915),status=id=>getVenueServiceStatus(id,f.context());
 const z=settledWorker(f,'zara',915);
 assert.equal(z.plan.place,'atelier');assert.equal(z.plan.kind,'work');
 assert.ok(status('atelier').staffPresentIds.includes('zara'));
 z.walking=true;assert.equal(status('atelier').venueOpen,false);
 assert.equal(settledWorker(f,'zara',965).plan.kind,'meal');
 assert.equal(settledWorker(f,'zara',1020).plan.place,'vetements');
 assert.ok(status('vetements').staffPresentIds.includes('zara'));
 assert.equal(f.catalog.atelier.hours,'07:20–15:50');
 assert.equal(f.catalog.vetements.hours,'13:20–20:50');
});

test('la Cantine distingue cuisinier sur place, comptoir prêt et lieu réellement fermé',async()=>{
 const {cantineCounterStatus}=await import('../services.mjs');
 const open={venueId:'cantine',venueOpen:true,scheduledOpen:true,status:'open',
  staffPresentIds:['tao','alba'],staffBusyIds:[],deskOpen:true};
 const busy=cantineCounterStatus(open,()=>false);
 assert.equal(busy.status,'busy');assert.equal(busy.venueOpen,true);
 assert.equal(busy.deskOpen,false);assert.deepEqual(busy.staffPresentIds,[]);assert.deepEqual(busy.staffBusyIds,['tao','alba']);
 const ready=cantineCounterStatus(open,id=>id==='alba');
 assert.equal(ready.deskOpen,true);assert.deepEqual(ready.staffPresentIds,['alba']);assert.deepEqual(ready.staffBusyIds,['tao']);
 const closed={...open,venueOpen:false,scheduledOpen:false,status:'closed',deskOpen:false,staffPresentIds:[]};
 assert.equal(cantineCounterStatus(closed,()=>true),closed);
 const empty=cantineCounterStatus({...open,staffPresentIds:[],staffBusyIds:[]},()=>true);
 assert.equal(empty.venueOpen,false);assert.equal(empty.deskOpen,false);
 const held=cantineCounterStatus({...open,staffPresentIds:[],staffBusyIds:['tao']},()=>true);
 assert.equal(held.status,'busy');assert.equal(held.deskOpen,false);assert.equal(held.venueOpen,true);
});
