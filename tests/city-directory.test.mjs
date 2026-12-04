import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityDirectory} from '../public/city-directory.js';
import {buildInteriorCatalog} from '../interiors.mjs';
import {STREET_SPACES} from '../public/street-spaces.js';
import {PLACES} from '../simulation.mjs';
import {SERVICE_PLACES} from '../services.mjs';

const people=[{id:'noor',name:'Noor'},{id:'eloi',name:'Éloi'},{id:'maya',name:'Maya'}];
const places={...PLACES,...SERVICE_PLACES};
const catalog=buildInteriorCatalog([
 {x:-16,z:7,w:8,h:36},{x:16,z:-16,w:8,h:38},{x:16,z:21,w:8,h:27},
 {x:-16,z:-75,w:8,h:25},{x:0,z:-114,w:12,h:45}
],people,places);

test('catalogue exhaustif des bâtiments, pièces et appartements, sans écraser le plein air homonyme',()=>{
 const d=createCityDirectory({catalog,residents:people,streetSpaces:STREET_SPACES,places});
 const counts=Object.fromEntries(['building','venue','apartment','outdoor'].map(kind=>[kind,d.search('',{kind}).length]));
 assert.deepEqual(counts,{building:catalog.buildings.length,venue:Object.keys(catalog.venueBuilding).length,apartment:people.length,outdoor:STREET_SPACES.length+3});
 assert.equal(new Set(d.entries.map(e=>e.id)).size,d.entries.length);
 const plaza=d.search('place des possibles');
 assert.deepEqual(plaza.map(r=>r.id).sort(),['outdoor:place','venue:place']);
 const home=d.search('appartement eloi')[0],building=catalog.buildings.find(b=>b.id===catalog.homeBuilding.eloi);
 assert.ok(home.label.includes('Éloi'));
 assert.equal(home.buildingId,building.id);
 assert.deepEqual(home.selection,{type:'apartment',residentId:'eloi',floor:building.roomFloors.apartments.eloi});
});

test('même « jardin » sans accents ou « Jardin des Possibles » donne des destinations réelles avec extérieur et serre distingués',()=>{
 const d=createCityDirectory({catalog,residents:people,streetSpaces:STREET_SPACES,places});
 const result=d.search('  JÀRDIN ');
 for(const space of STREET_SPACES){
  const row=result.find(r=>r.id==='outdoor:'+space.id);
  assert.equal(row.label,space.title);
  assert.deepEqual({x:row.point.x,z:row.point.z},space.entrance);
  assert.equal(row.selection,null);
 }
 assert.ok(result.some(row=>row.id==='outdoor:jardin'));
 assert.ok(result.some(row=>row.id==='venue:jardin'));
 assert.ok(result.some(row=>row.id==='venue:serre_semences'));
 assert.ok(d.search('jardin des Passibles').length===0);
 assert.ok(d.search('jardin des Possibles').some(row=>row.id==='outdoor:place'));
 assert.ok(d.search('epicerie saisons',{kind:'venue'}).some(row=>row.selection.venueId==='epicerie'));
 assert.ok(d.search('hopital',{kind:'venue'}).some(row=>row.selection.venueId==='hopital'));
 assert.equal(d.search('inexistant').length,0);
});

test('l’état reflète l’invitation et l’ouverture à chaque recherche, sans contourner le contrôleur des pièces',()=>{
 let invited=false,open=false;const calls=[];
 const d=createCityDirectory({catalog,residents:people,places,accessIssue:(b,s)=>{
   calls.push([b.id,s.type]);
   if(s.type==='apartment'&&!invited)return 'Invitation requise.';
   if(s.venueId==='cafe'&&!open)return 'Fermé jusqu’à 9 h.';
   return null;
 }});
 assert.equal(d.search('appartement Maya')[0].issue,'Invitation requise.');
 assert.equal(d.search('cafe aurores',{kind:'venue'})[0].issue,'Fermé jusqu’à 9 h.');
 invited=open=true;
 assert.equal(d.search('appartement Maya')[0].issue,null);
 assert.equal(d.search('cafe aurores',{kind:'venue'})[0].issue,null);
 assert.equal(calls.length,4);
 assert.equal(createCityDirectory({catalog,residents:people,places}).search('appartement maya')[0].issue,'Invitation à vérifier.');
});

test('les extensions réelles peuvent être fournies comme destinations extérieures, sans modifier le catalogue source',()=>{
 const point={x:-7.2,z:-65.6,yaw:-Math.PI/2};
 const d=createCityDirectory({catalog,places,outdoorDestinations:[{id:'verriere',label:'La Verrière des saisons',point,aliases:['comptoir fruits']},{id:'fake',name:'Fake'}]});
 const row=d.search('fruits verriere')[0];
 assert.deepEqual(row.point,point);
 row.point.x=99;
 assert.equal(d.search('fruits verriere')[0].point.x,-7.2);
 assert.equal(d.search('Fake').length,0);
});
