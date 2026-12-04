import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityTexts,validateCityTexts} from '../public/city-texts.js';
import {readFileSync} from 'node:fs';
test('an on-site bell keeps one pending private note, without giving away a number or granting SMS permission',()=>{
 const known=id=>id==='iris',store=createCityTexts(null,{known});
 const note={npcId:'iris',text:'Merci pour le café!',minute:700};
 assert.equal(store.leaveDoorbell(note).ok,false);
 assert.equal(store.leaveDoorbell({...note,atBell:true}).ok,true);
 assert.equal(store.leaveDoorbell({...note,atBell:true}).reason,'already-waiting');
 assert.equal(store.threads()[0].number,null);
 assert.equal(store.send(note).ok,false);
 assert.equal(validateCityTexts(store.snapshot(),known),true);
 const restored=createCityTexts(store.snapshot(),{known});
 assert.deepEqual(restored.tick({minute:705,open:true,availability:()=>true,doorbellAvailable:()=>false}),[]);
 assert.equal(restored.tick({minute:706,open:true,paused:true,doorbellAvailable:()=>true}).length,0);
 const results=restored.tick({minute:707,open:true,doorbellAvailable:()=>true});
 assert.equal(results.length,1);assert.equal(results[0].kind,'doorbell');
 assert.equal(restored.tick({minute:708,open:true,doorbellAvailable:()=>true}).length,0);
});
test('the compose control rechecks the real door and only appears after no reply to ringing',()=>{
 const source=readFileSync(new URL('../public/exploration.js',import.meta.url),'utf8');
 assert.match(source,/result==='silent'\&\&ring==='doorbell'/);
 assert.match(source,/if\(!stillAtDoor\(\)\|\|host.echoServiceActive\?\.\(\)!==true\)return;/);
});
