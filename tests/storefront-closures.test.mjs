import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {storefrontClosureLines,drawStorefrontClosure} from '../public/storefront-closures.js';
import {buildServiceCatalog,getVenueServiceStatus} from '../services.mjs';
import {LIFE_PROFILES,PLACES,lifePlan} from '../simulation.mjs';

const catalog=buildServiceCatalog({profiles:LIFE_PROFILES,places:PLACES});
const status=(id,minute,extra)=>getVenueServiceStatus(id,{minute,catalog,...extra});

test('shop door shows the upcoming game time, including after midnight',()=>{
 const venue=catalog.epicerie,opening=venue.openingStarts[0];
 const digits=m=>String(m).padStart(2,'0');
 const hour=digits(Math.floor(opening/60))+' h '+digits(opening%60);
 assert.deepEqual(storefrontClosureLines(status('epicerie',opening-1),opening-1),['FERMÉ','Réouverture prévue',hour]);
 assert.deepEqual(storefrontClosureLines(status('epicerie',1439),1439),['FERMÉ','Réouverture prévue','Demain, '+hour]);
 for(const id of ['consigne','place','club_resonance','absent'])assert.equal(storefrontClosureLines(status(id,90),90),null,id);
});

test('15:45: closes for missing or still-travelling staff, opens on arrival even when busy',()=>{
 const minute=945,id='epicerie',npc='aisha',plan=lifePlan(npc,minute);
 const residentLocations={[npc]:{type:'venue',venueId:id}};
 const actor={id:npc,plan};
 const vacant=['FERMÉ','Personne en poste'];
 assert.deepEqual(storefrontClosureLines(status(id,minute),minute),vacant);
 assert.deepEqual(storefrontClosureLines(status(id,minute,{residents:[{...actor,walking:true}],residentLocations}),minute),['FERMÉ','Personnel en route']);
 for(const held of [true,false])assert.equal(storefrontClosureLines(status(id,minute,{residents:[{...actor,held}],residentLocations}),minute),null);
});

test('cached sign uses mesh triangles and in-world lettering, not screen overlay',()=>{
 const triangles=[],text=[];
 const mesh={tri:(...args)=>triangles.push(args)};
 const anchor={x:5,y:1.64,z:8,nx:1,nz:0,tx:0,tz:-1,width:1.1};
 drawStorefrontClosure(mesh,anchor,['FERMÉ','Réouverture prévue','Demain, 09 h 00'],(tri,lines)=>text.push(...lines));
 assert.equal(triangles.length,4);
 assert.equal(text[2].text,'Demain, 09 h 00');
 assert.ok(text.every(p=>p.x===5.008&&p.z===8&&p.nx===1&&p.y>1.38&&p.y<1.9));
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(source,/return;}appendStorefrontClosureBoards\(eye,wallTime\);drawCafeStreetDoor\(\);drawDirectorLots\(\)/);
 assert.match(source,/drawStorefrontClosure\(\{tri\},board,board.lines,applyFacadePaint\)/);
});

test('EXT-01: departing clerk, replacement in transit, and staffed reopening are separate states',()=>{
 const id='epicerie',minute=945,here={type:'venue',venueId:id};
 const local={...catalog,[id]:{...catalog[id],roster:catalog[id].roster.map(r=>
  r.npcId==='finn'?{...r,blocks:[{start:minute,duration:30}]}:r)}};
 const duty={kind:'work',place:id};
 const aisha={id:'aisha',plan:duty},finn={id:'finn',plan:duty};
 const sample=(m,...residents)=>status(id,m,{catalog:local,residents,
  residentLocations:{aisha:here,finn:here}});
 const open=sample(minute-1,aisha);
 assert.equal(open.venueOpen,true);assert.deepEqual(open.staffPresentIds,['aisha']);
 assert.equal(storefrontClosureLines(open,minute-1),null);
 const helping={...aisha,plan:{kind:'social',place:'street'}};
 for(const staff of [[],[{...finn,walking:true}]]){
  const vacant=sample(minute,helping,...staff);
  assert.equal(vacant.scheduledOpen,true);assert.equal(vacant.venueOpen,false);
  assert.equal(vacant.deskOpen,false);
  assert.deepEqual(storefrontClosureLines(vacant,minute),['FERMÉ',staff.length?'Personnel en route':'Personne en poste']);
  assert.match(vacant.label,staff.length?/personnel en route/i:/aucun membre du personnel/i);
 }
 const opened=sample(minute+1,helping,finn);
 assert.deepEqual(opened.staffPresentIds,['finn']);assert.equal(opened.deskOpen,true);
 assert.equal(storefrontClosureLines(opened,minute+1),null);
});
