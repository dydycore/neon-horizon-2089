// Export a fresh fictional baseline only. This script never reads a player save.
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {getLoreProfile} from '../lore.mjs';
import {buildServiceCatalog,cityVenueOpenAt} from '../services.mjs';
import {createLifeSimulation,lifePlan,LIFE_PROFILES,PLACES,pocketParkStop} from '../simulation.mjs';
import {buildInteriorCatalog,ensureSafeEntrances} from '../interiors.mjs';
import {RELATIONSHIP_VENUES} from '../relationships.mjs';
import {createCityOwnership} from '../public/city-ownership.js';
import {createCityDirector} from '../public/city-director.js';
import {createCityHousing,HOUSING_OBJECTS} from '../public/city-housing.js';
import {residentNumberLabel} from '../public/city-phone.js';
import {createCityStyling} from '../public/city-style.js';
import {createResidentSkills} from '../public/resident-skills.js';
import {SESSION_START_MINUTE} from '../public/real-game-clock.js';
const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const geometry=game.slice(game.indexOf('let seed=7814'),game.indexOf('const vertexSrc'));
const buildings=new Function(geometry+';return [...colliders,{x:0,z:-115,w:16,d:13,h:64}];')();
const serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
let housing;
const world=createLifeSimulation(characters.map(n=>({...n,friendId:getLoreProfile(n.id)?.friendId})),null,0,{offlineCatchUp:false,openAvenue:true,pocketVisits:true,foundPropertyRound:true,startMinute:SESSION_START_MINUTE,
 directorFactory(sim){
  const listing=createCityOwnership({residents:sim.residents,serviceCatalog});
  return createCityDirector({residents:sim.residents,fresh:true,enableExpansion:true,minute:sim.minute,
   publicParkStop:pocketParkStop,resolveVenue:listing.venue,spokenMealCheckout:true,diningReputation:true,venueOpenAt:(id,m)=>cityVenueOpenAt(serviceCatalog,id,m),
   businessFor:id=>listing.resident(id)?.manages.filter(v=>v.kind==='commerce'&&v.ownerId===id),housingFor:()=>housing});
 }});
const residents=world.residents, director=world.director;
const places={...PLACES,...Object.fromEntries(RELATIONSHIP_VENUES.map(v=>[v.id,{name:v.label,...v.position}]))};
const catalog=ensureSafeEntrances(buildInteriorCatalog(buildings,residents,places,{streetFrontages:true,avenueHousing:true}));
const budgets=new Map(residents.map((n,i)=>[n.id,8+(i*17)%39+(['nova','jade','amir','emma','malik','anouk'].includes(n.id)?14:0)]));
const styling=createCityStyling({residents,getOwnedIds:id=>housing?.objectIds(id)||[],getStartingCredits:id=>budgets.get(id)});
housing=createCityHousing({residents,catalog,fresh:true,housesFor:id=>director.houses().filter(h=>h.npc===id),propertyMarket:director.propertyMarket,transferProperty:director.transferProperty,purchaseOrderFor:id=>styling.preferred(id)});
for(const n of residents)housing.seedStarterObjects(n.id,styling.starters(n.id),{material:director.report(n.id)?.material||0});
housing.seedCanonicalSkate({material:director.report('rio')?.storedMaterials||0});
const skills=createResidentSkills({residents}),ownership=createCityOwnership({residents,serviceCatalog,interiorCatalog:catalog,expansion:director.expansion});
function dayPlan(id,day){
 const rows=[],offset=day*1440;let prior='';
 for(let from=0;from<1440;from++){
  const p=lifePlan(id,offset+from,{parkPlans:true,pocketVisits:true,greenhouseWork:true,foundPropertyRound:true});
  const key=JSON.stringify([p.kind,p.place,p.label]);
  if(prior===key){rows.at(-1).end=from+1;continue;}
  rows.push({from,end:from+1,kind:p.kind,place:places[p.place]?.name||((p.place==='home'||p.place===id)?'À domicile':null),label:p.label});prior=key;
 }
 return rows;
}
const out=residents.map(n=>{
 const id=n.id,r=director.report(id);
 const h=housing.report(id,{food:r.pantry,material:r.material,carriedFood:r.cargo?.pantry,carriedMaterial:r.cargo?.material,carriedItemIds:r.cargo?.objects,credits:r.credits,minute:world.minute});
 const addressOf=b=>b?{address:b.address?.label??null,building:b.label}:null;
 const workId=LIFE_PROFILES[id].work, workBuilding=catalog.buildings.find(b=>b.id===catalog.venueBuilding[workId]);
 const homeBuilding=catalog.buildings.find(b=>b.id===catalog.homeBuilding[id]);
 const fullAddress={...addressOf(homeBuilding),door:homeBuilding?.doorNumbers?.apartments[id]??null};
 const workAddress={...addressOf(workBuilding),venue:PLACES[workId]?.name??null};
 const {credits,paid,spent,pantry,material,storedMaterials,cargo}=r;
 const style=styling.forActor(n);
 return {id,phone:residentNumberLabel(id),taste:{color:style.favorite.label,clothes:style.taste.summary,objects:style.taste.details,wants:style.purchaseOrder.filter(key=>!housing.objectIds(id).includes(key)).slice(0,3).map(key=>HOUSING_OBJECTS[key]?.name||key)},needs:{faim:n.hunger,energie:n.energy,toilettes:n.toilet,social:n.social},credits,paid,spent,pantry,material,storedMaterials,cargo,
  home:h,fullAddress,workAddress,services:ownership.resident(id)?.manages.map(v=>({label:v.label,kind:v.kind,id:v.id})),skills:skills.report(id),
  days:Array.from({length:30},(_,i)=>dayPlan(id,i))};
});
console.log(JSON.stringify({minute:world.minute,residents:out},null,2));
