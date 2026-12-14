import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {FRIEND_VISITS,LIFE_PROFILES,PLACES,lifePlan} from '../simulation.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {createCityDirector,validateDirectorSave} from '../public/city-director.js';
import {createCityOwnership} from '../public/city-ownership.js';

test('every canonical pair shares a stable public rendezvous with genuine opening time',()=>{
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 const residents=characters.map(x=>({id:x.id,name:x.name,credits:20,hunger:30,energy:80,route:[]}));
 const cast=new Map(residents.map(n=>[n.id,n]));
 const isOpen=(p,m)=>cityVenueOpenAt(catalog,p,m),ownership=createCityOwnership({residents,serviceCatalog:catalog});
 const model=createCityDirector({residents,resolveVenue:ownership.venue,venueOpenAt:isOpen});
 const locations=new Set(),results=[],occupancy=new Map();
 for (const v of FRIEND_VISITS){
  const arrival=[];
  for(let m=(v.phase+8)*1440+v.start;m<(v.phase+8)*1440+v.end;m++){
   const base=v.members.map(id=>lifePlan(id,m));
   if(!base.every(p=>p.meetingId===v.id))continue;
   const plans=base.map((p,i)=>model.route(cast.get(v.members[i]),p,m));
   const standing=plans.filter(p=>p.meetingId===v.id);
   assert.ok(standing.length===0||standing.length===2,v.id+' receives a shared decision');
   if(standing.length){
    assert.equal(standing[0].place,standing[1].place,v.id);
    assert.equal(isOpen(standing[0].place,m),true,v.id+' may not head for a closed or unknown room');
    assert.equal(catalog[standing[0].place].access,'public');
    const slots=standing[0].place+':'+m;
    assert.equal(occupancy.get(slots),undefined,v.id+' shares the only station pair with '+occupancy.get(slots));
    occupancy.set(slots,v.id);
    arrival.push([m,standing[0].place]);
   }
  }
  assert.ok(arrival.length>=40,v.id+' needs time to walk and talk');
  assert.equal(new Set(arrival.map(x=>x[1])).size,1,v.id+' does not change destination mid-plan');
  assert.equal(arrival.at(-1)[0]-arrival[0][0]+1,arrival.length,v.id+' uses a contiguous interval');
  locations.add(arrival[0][1]);results.push([v.id,arrival[0][1]]);
 }
 assert.ok(locations.size>=6,JSON.stringify(results));
});

test('a last-minute closure suspends the shared choice instead of moving one friend to a new venue',()=>{
 const visit=FRIEND_VISITS.find(row=>row.id==='finn:iris'),minute=visit.phase*1440+visit.start;
 const [finn,iris]=visit.members.map(id=>({id,name:id,credits:20,hunger:25,energy:80,route:[]}));
 const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
 let galleryClosed=false;
 const d=createCityDirector({residents:[finn,iris],venueOpenAt:(id,m)=>!(id==='galerie'&&galleryClosed)&&cityVenueOpenAt(catalog,id,m)});
 const order=(n,m)=>d.route(n,lifePlan(n.id,m),m);
 assert.equal(order(finn,minute).calendarVenue,'galerie');
 assert.equal(order(iris,minute).calendarVenue,'galerie');
 galleryClosed=true;
 for(const n of [finn,iris])assert.equal(order(n,minute+1).meetingId,undefined);
 galleryClosed=false;
 for(const n of [finn,iris])assert.equal(order(n,minute+2).calendarVenue,'galerie');
 const mustWork={...lifePlan(finn.id,minute),kind:'work',place:'jardin',key:'new-required-shift'};
 assert.equal(d.route(finn,mustWork,minute+2).kind,'work');
});

test('reloading during a temporary closure does not silently move an already agreed rendezvous',()=>{
 const visit=FRIEND_VISITS.find(row=>row.id==='finn:iris'),minute=visit.phase*1440+visit.start;
 const residents=visit.members.map(id=>({id,name:id,credits:20,hunger:25,energy:80,route:[]}));
 let galleryOpen=true;
 const venueOpenAt=id=>id==='sport'||id==='galerie'&&galleryOpen;
 const route=(director,n,m)=>director.route(n,{...lifePlan(n.id,m),place:'galerie'},m);
 const director=createCityDirector({residents,venueOpenAt});
 for(const n of residents)assert.equal(route(director,n,minute).place,'galerie');
 galleryOpen=false;
 const snapshot=JSON.parse(JSON.stringify(director.snapshot()));
 const known=id=>visit.members.includes(id);
 assert.ok(validateDirectorSave(snapshot,known));
 const older={...snapshot};delete older.calendarVisits;
 assert.ok(validateDirectorSave(older,known),'older saves still load');
 const bad=structuredClone(snapshot);bad.calendarVisits[0].selected.until++;
 assert.equal(validateDirectorSave(bad,known),false,'an altered visit outside its saved time window is invalid');
 const reopened=createCityDirector({residents,venueOpenAt,saved:snapshot});
 for(const n of [...residents].reverse()){
  const plan=route(reopened,n,minute+1);
  assert.equal(plan.meetingId,undefined,'do not promise a move to the sports venue');
  assert.equal(plan.stage,'friend-unavailable');
 }
 galleryOpen=true;
 for(const n of residents)assert.equal(route(reopened,n,minute+2).place,'galerie');
});
