import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createStreetSpaces} from '../public/street-spaces.js';
test('startup reads unnamed park fixture colliders and keeps them solid',()=>{
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const fixtures=source.slice(source.indexOf('let exactStreetRevision='),source.indexOf('let explore,publicTablets'));
 const street=createStreetSpaces({management:true,parkToilet:true});
 const unlabelled=street.colliders.find(x=>!x.id);
 assert.ok(unlabelled,'Park fixtures include intentionally unlabelled solid geometry');
 const allStreetColliders=[{id:'street-building-1',x:50,z:20,w:2,d:2},...street.colliders];
 const {streetExactObstacles,streetPositionSafe}=new Function('allStreetColliders','cityDirector','colliderLive',fixtures+'return {streetExactObstacles,streetPositionSafe};')(allStreetColliders,{expansion:{revision:1}},()=>true);
 assert.ok(streetExactObstacles().includes(unlabelled));
 assert.ok(!streetExactObstacles().includes(allStreetColliders[0]));
 assert.equal(streetPositionSafe(unlabelled.x,unlabelled.z),false);
 assert.equal(streetPositionSafe(50,20,.2,'street-building-1'),false);
});
