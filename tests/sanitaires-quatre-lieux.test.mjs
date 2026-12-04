import assert from 'node:assert/strict';
import test from 'node:test';
import {createInteriorRoom} from '../interiors.mjs';
import {createIndoorSanitaryDoor,drawIndoorSanitaryCabin} from '../public/street-spaces.js';
import {roomPaths} from '../public/room-layout.js';
import {getSurvivalServices,applySurvivalAction,createSurvivalState} from '../public/survival.js';
import {characters} from '../characters.mjs';

for(const id of ['cantine','gare','sport','laverie','boulangerie','epicerie','ecole','cinema','marche','musique','jeux','electronique','consigne','fabrique','observatoire','police','jardin','belvedere','vetements','pawnshop'])test(id+' has a physical toilet, protected use, and its existing public routes',()=>{
 for(const managementTerminal of [false,true]){
  const r=createInteriorRoom({id:id+'-probe',venueIds:[id],floorCount:3},{type:'venue',venueId:id},characters,{managementTerminal});
  const c=r.privacyCabin,door=createIndoorSanitaryDoor(c),reach=roomPaths(r,[],.22);
  assert.ok(r.sanitaryFixtures.some(t=>t.kind==='cafe-rounded-orange'));
  assert.equal(r.hotspots.filter(h=>h.kind==='toilet').length,1);
  for(const h of [r.exit,...r.hotspots])assert.ok(reach(h),id+' '+h.id);
  const ctx={type:'venue',venueId:id,authorized:true},s=createSurvivalState();s.needs.toilet=12;
  assert.equal(getSurvivalServices({...ctx,privateWc:door.privateUse(c.outside)}).toilet,false);
  assert.equal(applySurvivalAction(s,{type:'toilet'},{...ctx,privateWc:false}).ok,false);
  const step=(p,n)=>{door.publishPresence([p]);for(let i=0;i<n;i++)door.step(.08);};
  step(c.outside,1);assert.ok(door.toggle(c.outside));step(c.outside,12);
  assert.equal(door.collider,null);
  for(let i=0;i<=32;i++){
   const t=i/32,p={x:c.outside.x+(c.use.x-c.outside.x)*t,z:c.outside.z+(c.use.z-c.outside.z)*t};
   for(const b of [...r.colliders,...(door.collider?[door.collider]:[])])assert.ok(Math.abs(p.x-b.x)>=b.w/2+.22||Math.abs(p.z-b.z)>=b.d/2+.22,JSON.stringify({p,b}));
   step(p,1);
  }
  step(c.use,12);
  assert.ok(door.privateUse(c.use)&&door.opaque);
  assert.equal(applySurvivalAction(s,{type:'toilet'},{...ctx,privateWc:door.privateUse(c.use)}).state.needs.toilet,100);
  const colors=[];drawIndoorSanitaryCabin({box:(...t)=>colors.push(t[7]),tri:(...t)=>colors.push(t[5])},c,door);
  assert.ok(colors.includes(42)&&colors.includes(1.8)&&!colors.includes(43));
  step(c.inside,1);assert.ok(door.toggle(c.inside));step(c.inside,12);assert.equal(door.collider,null);
 }
});
