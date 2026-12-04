import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom} from '../interiors.mjs';

const building={id:'test-fabrique',label:'Fabrique',floorCount:4,venueIds:['fabrique','atelier_reversible','galerie'],apartmentIds:[]};
const getRoom=(venueId,options)=>createInteriorRoom(building,{type:'venue',venueId},[],options);
const boxes=room=>{const out=[];room.draw({box:(...args)=>out.push(args),sphere(){},cylinder(){}});return out;};
const wallSlabs=out=>out.filter(([, ,z,, ,d])=>z===-10.15&&d===.3);
const fills=([x,y,,w,h],px,py)=>Math.abs(px-x)<w/2&&Math.abs(py-y)<h/2;

test('the paid Fabrique bay opens a real aperture in the opaque wall while preserving the entire collision footprint',()=>{
 const before=getRoom('fabrique'), after=getRoom('fabrique',{cityRenovationWindow:true});
 assert.deepEqual(after.colliders,before.colliders);
 assert.ok(after.colliders.some(c=>c.x===0&&c.z===-10.15&&c.w===16&&c.d===.3));
 assert.deepEqual(after.hotspots,before.hotspots);
 const existing=boxes(before),original=wallSlabs(existing),renovated=boxes(after),wall=wallSlabs(renovated);
 assert.equal(original.length,1);
 assert.ok(original.some(s=>fills(s,0,3)));
 assert.equal(wall.length,4);
 assert.equal(wall.some(s=>fills(s,0,3)),false);
 for(const [x,y] of [[0,1],[0,4.55],[-4,3],[4,3]])assert.ok(wall.some(s=>fills(s,x,y)));
 assert.ok(renovated.some(([x,y,z,w,h,d,color,material])=>x===0&&y>2&&z<-10&&w>3.5&&h>0&&d<.1&&material===.18));
 const existingKeys=new Set(existing.map(b=>JSON.stringify(b)));
 const additions=renovated.filter(g=>!existingKeys.has(JSON.stringify(g)));
 assert.ok(additions.every(([x,y,z,w,h,d])=>Math.abs(x)+w/2<=8.01&&y-h/2>=-1e-8&&y+h/2<=4.8+1e-8&&z-d/2>=-10.3-1e-8&&z+d/2<-9.7));
 const backFixtures=after.colliders.filter(c=>c.z>-10&&c.z<-8);
 assert.ok(backFixtures.length>=2&&backFixtures.every(c=>Math.abs(c.x)-c.w/2>2));
});

test('only a literal paid flag on the canonical Fabrique changes the room',()=>{
 for(const flag of [false,null,'true',1,undefined])assert.deepEqual(boxes(getRoom('fabrique',{cityRenovationWindow:flag})),boxes(getRoom('fabrique')));
 for(const id of ['atelier_reversible','galerie'])assert.deepEqual(boxes(getRoom(id,{cityRenovationWindow:true})),boxes(getRoom(id)));
});
