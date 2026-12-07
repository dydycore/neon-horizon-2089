import test from 'node:test';
import assert from 'node:assert/strict';
import * as texts from '../public/city-texts.js';
import {prepareSaveExport,parseSaveImport,projectCindyResetSave} from '../public/save-transfer.js';

const resident=id=>({id,plan:{kind:'leisure'},energy:72});
const at=(system,minute,active=true)=>system.tick({minute,active});
const make=(saved,opts={})=>{
 const a=resident('ada'),b=resident('lucas'),c=resident('kian');
 const system=texts.createResidentTexts(saved,{residents:[a,b,c],hasDevice:()=>true,relation:(x,y)=>[x,y].includes('kian')?{}:{friendship:52},...opts});
 return {a,b,c,system};
};

test('residents message a friend in free time and reply later, even when not in the same room',()=>{
 const {a,b,system}=make();
 a.place='galerie';b.place='cafe';
 assert.equal(at(system,605,false),false);
 assert.equal(at(system,605),true);
 assert.equal(at(system,605),false);
 const [first]=system.activity();
 assert.equal(first.kind,'sent');
 assert.ok(!('text' in first)&&!('topic' in first));
 assert.equal(system.thread(a.id).length,1);
 assert.equal(system.thread(b.id).length,1);
 assert.equal(system.thread('kian').length,0);
 const recipient=b.id===first.to?b:a;
 recipient.plan={kind:'work'};
 assert.equal(at(system,611),false);
 const saved=system.snapshot();
 const resumed=make(saved).system;
 assert.equal(at(resumed,613),true);
 assert.equal(resumed.thread(a.id).length,2);
 assert.deepEqual(resumed.activity(),[
  {from:first.to,to:first.from,minute:613,kind:'reply'},
  {from:first.from,to:first.to,minute:605,kind:'sent'}
 ]);
 assert.equal(at(resumed,613),false);
 assert.equal(at(resumed,617),false,'the same pair does not keep texting every slot');
 assert.ok(resumed.thread(a.id).every(m=>m.text.length>8));
 assert.equal(texts.createCityTexts(null).unread(),0);
});

test('several established pairs text each day without duplicate conversation topics or unsolicited messages',()=>{
 const cast=['ada','lucas','iris','finn','pavel','theo'].map(resident);
 const pairs=new Set(['ada:lucas','finn:iris','pavel:theo']);
 const system=texts.createResidentTexts(null,{residents:cast,hasDevice:()=>true,
  relation:(a,b)=>({friendship:pairs.has([a,b].sort().join(':'))?62:0})});
 for(let m=600;m<=1040;m++)at(system,m);
 const snapshot=system.snapshot();
 assert.ok(snapshot.rows.length>=6);
 assert.equal(new Set(snapshot.rows.map(x=>[x.from,x.to].sort().join(':'))).size,3);
 for(const id of pairs){
  const rows=snapshot.rows.filter(x=>[x.from,x.to].sort().join(':')===id);
  assert.ok(rows.every((x,i)=>!i||x.sent-rows[i-1].sent>=180));
  assert.equal(new Set(rows.map(x=>x.topic)).size,rows.length);
 }
 const shy=make(null,{relation:()=>({friendship:60,enmity:35})}).system;
 assert.equal(at(shy,605),false);
});

test('resident text records survive save transfer and a player-only reset; private words are not stored or exported as activity',()=>{
 const {system}=make();
 at(system,605);at(system,611);
 const userSave={version:1,minute:611,residents:['ada','lucas','kian'].map(id=>({id,credits:20})),residentTexts:system.snapshot()};
 const restored=parseSaveImport(prepareSaveExport(userSave,{exportedAt:1000}).text).save;
 assert.deepEqual(restored.residentTexts,userSave.residentTexts);
 assert.deepEqual(projectCindyResetSave(restored,{scope:'cindy'}).residentTexts,userSave.residentTexts);
 assert.equal(projectCindyResetSave(restored,{scope:'residents'}).residentTexts,undefined);
 const forged=structuredClone(restored);forged.residentTexts.rows[0].text='private';
 assert.throws(()=>prepareSaveExport(forged,{exportedAt:1000}),/residentTexts/);
});

test('an autonomous text waits for the real sender, and a reply is deferred during a street queue or transfer',()=>{
 const a=resident('ada'),b=resident('lucas');
 const positions=new Map([[a.id,{kind:'transit'}],[b.id,{kind:'street',waiting:true}]]);
 const launch=saved=>texts.createResidentTexts(saved,{residents:[a,b],hasDevice:()=>true,
  relation:()=>({friendship:55}),presence:id=>positions.get(id)});
 const system=launch(null);
 assert.equal(at(system,605),false,'no ready handset while a resident still moves through the city');
 assert.deepEqual(system.activity(),[]);
 positions.set(a.id,{kind:'private',ownHome:true});
 assert.equal(at(system,617),true);
 assert.deepEqual(system.activity(),[{from:a.id,to:b.id,minute:617,kind:'sent'}]);
 positions.set(b.id,{kind:'street',walking:true});
 assert.equal(at(system,621),false);
 const restored=launch(JSON.parse(JSON.stringify(system.snapshot())));
 positions.set(b.id,{kind:'transit'});
 assert.equal(at(restored,622),false);
 positions.set(b.id,{kind:'room'});
 assert.equal(at(restored,623),true);
 assert.equal(at(restored,623),false);
 assert.deepEqual(restored.activity(),[
  {from:b.id,to:a.id,minute:623,kind:'reply'},
  {from:a.id,to:b.id,minute:617,kind:'sent'},
 ]);
});
