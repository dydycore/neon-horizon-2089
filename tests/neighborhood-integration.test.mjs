import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {characters} from '../characters.mjs';
import {createLifeSimulation,PLACES,LIFE_PROFILES} from '../simulation.mjs';
import {getLoreProfile,SOCIAL_GRAPH} from '../lore.mjs';
import {buildInteriorCatalog,ensureSafeEntrances,residentInterior,createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {createAmbientDialogue} from '../public/ambient-dialogue.js';

function fixture(){
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8'),context={};vm.createContext(context);
 vm.runInContext(source.slice(source.indexOf('let seed=7814'),source.indexOf('const vertexSrc'))+'\nglobalThis.city=colliders;',context);
 const life=createLifeSimulation(characters.map(n=>({...n,friendId:getLoreProfile(n.id).friendId})),null,1000);
 const catalog=ensureSafeEntrances(buildInteriorCatalog([...context.city,{x:0,z:-115,w:16,d:13,h:64}],life.residents,PLACES));
 return {life,catalog};
}

test('a new arrival sees distributed residents and a complete nearby exchange, not a crowd',()=>{
 const {life,catalog}=fixture(),observer={x:0,z:27};
 const street=()=>life.residents.filter(n=>!residentInterior(n,catalog));
 const visible=street().filter(n=>Math.hypot(n.x-observer.x,n.z-observer.z)<30&&n.z<observer.z);
 assert.ok(visible.length>=4,'at least four actual street residents within the first vista');
 assert.ok(visible.every(n=>Math.hypot(n.x-observer.x,n.z-observer.z)>5));
 assert.ok(new Set(visible.map(n=>Math.floor(n.z/8))).size>=2,'not a single tight gathering');
 const ambient=createAmbientDialogue({residents:life.residents,relationships:SOCIAL_GRAPH}),turns=new Map();
 for(let frame=0;frame<60*30;frame++){
  const time=frame/60;if(frame)life.advance(1/60);
  const lines=ambient.update({time,visibleResidents:street(),observer,roomKey:'street'});
  life.setAmbientParticipants(ambient.participantStates(),{time,paused:false});
  for(const line of lines){if(!turns.has(line.exchangeId))turns.set(line.exchangeId,new Set());turns.get(line.exchangeId).add(line.turn);}
 }
 assert.ok([...turns.values()].some(turns=>turns.size>=2),'a nearby pair finishes both sides of an exchange');
});

test('every open staffed venue renders its actual staff across one full day',()=>{
 const {life,catalog}=fixture(),serviceCatalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES}),rooms=new Map(),observed=new Set();
 for(let step=0;step<720;step+=2){
  if(step)life.advance(2);
  const locations=Object.fromEntries(life.residents.map(n=>[n.id,residentInterior(n,catalog)]));
  for(const venueId of Object.keys(catalog.venueBuilding)){
   const status=getVenueServiceStatus(venueId,{minute:life.minute,catalog:serviceCatalog,residents:life.residents,residentLocations:locations});
   if(!status.deskOpen)continue;
   const building=catalog.buildings.find(b=>b.id===catalog.venueBuilding[venueId]);
   if(!rooms.has(venueId))rooms.set(venueId,createInteriorRoom(building,{type:'venue',venueId},life.residents));
   const people=life.residents.filter(n=>locations[n.id]?.venueId===venueId),visible=layoutInteriorResidents(people,rooms.get(venueId));
   assert.ok(status.staffPresentIds.some(id=>visible.some(n=>n.id===id)),venueId+' must show a real attendant');
   for(const n of visible)assert.ok(Number.isFinite(n.x)&&Number.isFinite(n.z)&&Number.isFinite(n.heading));
   observed.add(venueId);
  }
 }
 assert.ok(observed.size>=20,'coverage includes day and night services');
});
