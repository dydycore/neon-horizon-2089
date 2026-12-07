import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityTexts,cityTextNumber,validateCityTexts} from '../public/city-texts.js';

const actors=new Set(['miko','alma-2']);
const contacts=new Set(['miko']);
const known=id=>actors.has(id),hasContact=id=>contacts.has(id);
const at=(minute,options={})=>({minute,open:true,availability:()=> 'available',...options});

test('SMS requires an exchanged contact; IDs are fictional and incoming transactional messages do not authorize ordinary texts',()=>{
 const sms=createCityTexts(null,{known,hasContact});
 assert.equal(cityTextNumber('alma-2'),'AU-ALMA-2');assert.equal(cityTextNumber('player'),null);
 assert.equal(cityTextNumber('514-000-0000'),null);
 assert.equal(sms.send({npcId:'alma-2',text:'Salut!',minute:10}).reason,'not-contact');
 assert.equal(sms.notify({npcId:'alma-2',text:'Commande arrivée au comptoir.',minute:10,kind:'order',key:'order:42'}),true);
 assert.equal(sms.notify({npcId:'alma-2',text:'Commande arrivée au comptoir.',minute:11,kind:'order',key:'order:42'}),false);
 assert.equal(sms.tick(at(10,{availability:()=> 'busy'})).length,1);
 assert.equal(sms.send({npcId:'alma-2',text:'Salut!',minute:12}).reason,'not-contact');
 assert.equal(sms.threads()[0].number,'AU-ALMA-2');
 assert.equal(sms.unread(),1);assert.equal(sms.markRead('alma-2'),1);assert.equal(sms.unread(),0);
});

test('texts wait for an available NPC in an active game; restored queue is delivered once',()=>{
 const events=[],sms=createCityTexts(null,{known,hasContact,onEvent:row=>events.push(row)});
 assert.equal(sms.send({npcId:'miko',text:'On se voit  demain?',minute:30}).message.text,'On se voit demain?');
 assert.equal(sms.tick(at(31)).length,0);
 for(const [m,conditions] of [[32,{open:false}],[33,{paused:true}],[34,{availability:()=> 'busy'}],[35,{availability:()=> 'asleep'}]])assert.equal(sms.tick(at(m,conditions)).length,0);
 const saved=sms.snapshot();assert.equal(validateCityTexts(saved,known),true);
 const restored=createCityTexts(saved,{known,hasContact,onEvent:row=>events.push(row)});
 assert.equal(restored.tick(at(40,{reply:({npcId,text})=>npcId==='miko'&&text==='On se voit demain?'?'Oui, ouvre mon agenda.':null}))[0].text,'Oui, ouvre mon agenda.');
 assert.equal(restored.tick(at(42)).length,0);assert.equal(restored.thread('miko').length,2);
 assert.equal(events.filter(e=>e.from==='npc').length,1);
 assert.equal(restored.unread('miko'),1);
 assert.equal(validateCityTexts(restored.snapshot(),known),true);
});

test('rejects credential-bearing messages, unsafe save copies and unsafe reply callbacks',()=>{
 const sms=createCityTexts(null,{known,hasContact}),secret='password=fake-private-value';
 assert.equal(sms.send({npcId:'miko',text:secret,minute:10}).ok,false);
 assert.equal(sms.notify({npcId:'miko',text:secret,minute:10,key:'rdv:1',kind:'appointment'}),false);
 sms.send({npcId:'miko',text:'Avez-vous des bananes?',minute:10});
 const state=sms.snapshot(),dirty=structuredClone(state);
 dirty.history[0].text=secret;assert.equal(validateCityTexts(dirty,known),false);
 const result=sms.tick(at(12,{reply:()=>secret}));
 assert.equal(result[0].text.includes(secret),false);
 assert.match(result[0].text,/stock|comptoir/);
 const invalid=structuredClone(state);
 invalid.queue[0].replyTo=999;
 assert.equal(validateCityTexts(invalid,known),false);
});

test('thread state is isolated, and repeated render ticks do not send two replies in the same minute',()=>{
 const sms=createCityTexts(null,{known,hasContact});
 sms.send({npcId:'miko',text:'Salut',minute:10});
 sms.send({npcId:'miko',text:'Un autre message',minute:10});
 assert.equal(sms.tick(at(12)).length,1);
 assert.equal(sms.tick(at(12)).length,0);
 assert.equal(sms.tick(at(13)).length,1);
 sms.thread('miko')[0].text='Mutated';
 assert.notEqual(sms.thread('miko')[0].text,'Mutated');
 assert.equal(validateCityTexts(sms.snapshot(),known),true);
});

test('reloading in the same minute does not let a resident reply twice or hold other deliveries',()=>{
 const options={known:id=>['iris','leon'].includes(id),hasContact:()=>true};
 const sms=createCityTexts(null,options);
 for(const text of ['Salut, as-tu un moment?', 'Je voulais aussi prendre de tes nouvelles.'])
  assert.ok(sms.send({npcId:'iris',text,minute:600}).ok);
 assert.ok(sms.send({npcId:'leon',text:'Un bonjour en passant.',minute:600}).ok);
 const reply=()=> 'Merci de penser à moi.';
 assert.deepEqual(sms.tick(at(602,{availability:id=>id==='iris',reply})).map(r=>r.npcId),['iris']);
 const saved=JSON.parse(JSON.stringify(sms.snapshot()));
 assert.equal(validateCityTexts(saved,options.known),true);
 const loaded=createCityTexts(saved,options);
 assert.ok(loaded.notify({npcId:'iris',text:'La commande est arrivée.',minute:602,key:'order:1'}));
 assert.deepEqual(loaded.tick(at(602,{reply})).map(r=>[r.npcId,r.kind]),[['leon','chat'],['iris','order']]);
 const final=loaded.tick(at(603,{reply}));
 assert.deepEqual(final.map(r=>[r.npcId,r.kind,r.minute]),[['iris','chat',603]]);
 assert.deepEqual(loaded.tick(at(604,{reply})),[]);
});
