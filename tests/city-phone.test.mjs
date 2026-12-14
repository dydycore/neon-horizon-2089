import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityPhone,PLAYER_PHONE_NUMBER,validateCityPhone,personalDeviceQuestion,deniesPersonalDevice,contactHelpIntent,willingToRelay} from '../public/city-phone.js';

import {characters} from '../characters.mjs';

const verified=(npcId,minute=1)=>({npcId,minute,met:true,present:true,trust:46});
const tick=(minute,x={})=>({minute,open:true,...x});

test('consent and proximity gate exchange; no real or user-supplied numbers',()=>{
 const phone=createCityPhone();
 assert.match(PLAYER_PHONE_NUMBER,/^AU-/);
 for(const refusal of [{met:false},{present:false},{trust:24},{trust:101},{npcId:'+15145550123'}]){
  assert.equal(phone.exchange({...verified('hana'),...refusal,number:'5145550123'}).ok,false);
 }
 assert.equal(phone.exchange(verified('hana')).contact.number,'AU-HANA');
 assert.equal(phone.exchange(verified('hana',2)).contact.exchangedAt,1);
 assert.equal(phone.exchange(verified('Hana',2)).ok,false);
 assert.deepEqual(phone.contacts(),[{npcId:'hana',number:'AU-HANA',exchangedAt:1}]);
});

test('tailor notification awaits open, unpaused game and tailor availability; persists until settled',()=>{
 const phone=createCityPhone();
 assert.equal(phone.queueReady({npcId:'hana',orderId:'unused',minute:1}),false);
 phone.exchange(verified('hana'));
 const ready={npcId:'hana',orderId:'dress:001',minute:4};
 assert.equal(phone.queueReady(ready),true);
 assert.equal(phone.queueReady(ready),false);
 const rings=[],events=[];
 const restored=createCityPhone(phone.snapshot(),{onRing:r=>rings.push(r),onEvent:e=>events.push(e)});
 restored.advance(tick(8,{open:false}));
 restored.advance(tick(8,{paused:true}));
 restored.advance(tick(8,{availability:()=> 'busy'}));
 assert.equal(restored.incoming(),null);
 restored.advance(tick(9,{availability:()=> 'available'}));
 assert.equal(rings.length,1);
 assert.equal(restored.incoming().orderId,ready.orderId);
 assert.equal(restored.answer(tick(10,{open:false})).ok,false);
 assert.equal(restored.answer(tick(10)).call.status,'answered');
 assert.equal(restored.queueReady(ready),false);
 assert.equal(events.length,1);
 assert.equal(validateCityPhone(restored.snapshot(),n=>n==='hana'),true);
});

test('busy and sleeping NPCs do not answer, residents with ties can call each other',()=>{
 const phone=createCityPhone();
 phone.exchange(verified('hana'));
 assert.equal(phone.call({...tick(10),npcId:'tao'}).reason,'not-contact');
 assert.equal(phone.call({...tick(10),npcId:'hana',availability:()=> 'asleep'}).reason,'asleep');
 assert.equal(phone.call({...tick(11),npcId:'hana',availability:()=> 'busy'}).reason,'busy');
 assert.equal(phone.call({...tick(12),npcId:'hana'}).call.status,'answered');
 const residents=['hana','tao','kio'],relation=(a,b)=>[a,b].includes('kio')?5:65;
 phone.advance(tick(30,{residents,relation}));
 const e=phone.history().at(-1);
 assert.deepEqual(new Set([e.from,e.to]),new Set(['hana','tao']));
 assert.equal(e.kind,'social');
 assert.equal(validateCityPhone(phone.snapshot(),n=>residents.includes(n)),true);
});

test('ready rings can be declined or missed; invalid persisted data is rejected',()=>{
 const phone=createCityPhone();
 phone.exchange(verified('hana'));
 phone.queueReady({npcId:'hana',orderId:'a',minute:2});
 phone.advance(tick(2));
 assert.equal(phone.decline(tick(3)),true);
 phone.queueReady({npcId:'hana',orderId:'b',minute:4});
 phone.advance(tick(4));
 phone.advance(tick(12,{open:false}));
 assert.equal(phone.history().length,1);
 phone.advance(tick(12));
 assert.deepEqual(phone.history().map(e=>e.status),['declined','missed']);
 const bad=phone.snapshot();
 bad.contacts[0].number='+15145550123';
 assert.equal(validateCityPhone(bad),false);
 assert.deepEqual(createCityPhone(bad).contacts(),[]);
});

test('all fifty residents own a device in old saves without publishing private numbers',()=>{
 const ids=new Set(characters.map(n=>n.id));
 const first=createCityPhone(undefined,{known:id=>ids.has(id)});
 const restored=createCityPhone(first.snapshot(),{known:id=>ids.has(id)});
 assert.equal(ids.size,50);
 for(const id of ids)assert.deepEqual(restored.deviceFor(id),{ownerId:id,kind:'personal_communicator'});
 assert.deepEqual(restored.deviceFor('player'),{ownerId:'player',kind:'personal_communicator'});
 assert.equal(restored.deviceFor('unknown'),null);
 assert.deepEqual(restored.contacts(),[]);
 const received=[];
 const submit=row=>(received.push(row),{queued:true});
 assert.equal(restored.contactNeighbourhoodPost({npcId:'ines',minute:800,present:false,submit}),null);
 assert.ok(restored.contactNeighbourhoodPost({npcId:'ines',minute:800,present:true,submit,paused:true}).queued);
 assert.deepEqual(received,[{via:'ines',minute:800,confirmed:true,queueOnly:true}]);
});
test('device questions are grounded separately from sharing or calling a personal number',()=>{
 for(const line of ['IL TE FAUDRAIS UN TELEPHONE','TOU LE MONDE ICI A UN DISPISITIF COMME SA SES SUR','As-tu un cellulaire ?'])
  assert.equal(personalDeviceQuestion(line),true,line);
 for(const line of ['Peux-tu me donner ton numéro de téléphone ?', 'Appelle sur ton téléphone'])
  assert.equal(personalDeviceQuestion(line),false,line);
 assert.ok(deniesPersonalDevice('Je n’en ai pas de personnel, juste ce poste pour les connexions publiques.'));
 assert.ok(deniesPersonalDevice('Le terminal personnel, ce n’est pas automatique ni universel.'));
 assert.equal(deniesPersonalDevice('Je ne partage pas mon numéro de téléphone.'),false);
});

test('named requests and expressed need do not guess a contact or repeat a call from a question',()=>{
 const cast=[{id:'leon',name:'Léon'},{id:'zara',name:'Zara'}];
 assert.deepEqual(contactHelpIntent('Peut tu appler Léon pour m’aider ?',cast),{kind:'resident',target:'leon',necessary:true,initiative:false});
 assert.deepEqual(contactHelpIntent('Je dois parler à Zara',cast),{kind:'resident',target:'zara',necessary:true,initiative:true});
 assert.deepEqual(contactHelpIntent('Peux-tu appeler du monde pour moi ?',cast),{kind:'unknown'});
 assert.deepEqual(contactHelpIntent('Peux-tu appeler Léon et Zara ?',cast),{kind:'ambiguous'});
 for(const line of ['As-tu appelé Léon ?', 'Je ne veux pas appeler Léon', 'Je vais appeler Zara.', 'Peux-tu appeler le poste de police ?'])
  assert.equal(contactHelpIntent(line,cast),null,line);
 assert.equal(willingToRelay({trust:18,sociability:80,friendship:40,necessary:false}),true);
 assert.equal(willingToRelay({trust:17,sociability:80,friendship:40,necessary:false,initiative:true}),false);
 assert.equal(willingToRelay({trust:17,sociability:80,friendship:40,necessary:true,initiative:true}),true);
 assert.equal(willingToRelay({trust:100,sociability:80,friendship:24,necessary:true}),false);
});
test('relay is a real private in-game call attempt, saved without giving out a number',()=>{
 const allowed=new Set(['zara','leon']),known=id=>allowed.has(id);
 const events=[],p=createCityPhone(undefined,{known,onEvent:e=>events.push(e)});
 const base={via:'zara',npcId:'leon',minute:15,open:true,present:true,willing:true,availability:()=> 'busy'};
 for(const override of [{paused:true},{willing:false},{present:false},{via:'unlisted'},{npcId:'player'}, {npcId:'zara'}])
  assert.equal(p.callForPlayer({...base,...override}).call,undefined);
 const a=p.callForPlayer(base);assert.equal(a.ok,false);assert.equal(a.reason,'busy');
 assert.equal(a.call.kind,'bridge');
 const r=createCityPhone(p.snapshot(),{known,onEvent:e=>events.push(e)});
 assert.equal(r.callForPlayer({...base,minute:16,availability:()=> 'available'}).reused,true);
 const b=r.callForPlayer({...base,minute:19,availability:()=> 'available'});
 assert.equal(b.ok,true); assert.equal(b.call.status,'answered');
 assert.deepEqual(r.contacts(),[]);assert.equal(events.length,2);
 assert.ok(validateCityPhone(r.snapshot(),known));
 assert.equal(JSON.stringify(r.snapshot()).includes('AU-LEON'),false);
});

test('the game conversation handler reports only the saved result, and does not promise a visit',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const body=source.slice(source.indexOf('function handleContactHelp('),source.indexOf('function phoneIntent('));
 const npcs=[{id:'zara',name:'Zara',social:15},{id:'leon',name:'Léon'}];
 let state='busy',m=20,saves=0;
 const notes=[],cityPhone=createCityPhone(undefined,{known:id=>npcs.some(n=>n.id===id)});
 const env={contactHelpIntent,willingToRelay,phoneTemperament:()=>({tone:'plain',sociability:72}),npcs,npcName:id=>npcs.find(n=>n.id===id)?.name,citySocial:{relation:()=>({friendship:65})},
  getRelationship:()=>({trust:67}),relationships:{},cityPhone,phoneNow:()=>({open:true,minute:m,availability:()=>state}),
  residentWithinReach:()=>true,shopPhoneGesture:new Map(),saveLife:()=>saves++,recordResidentLine:(_n,_t,l)=>notes.push(l)};
 const handle=new Function(...Object.keys(env),body+'\nreturn handleContactHelp;')(...Object.values(env));
 assert.equal(handle(npcs[0],'Peux-tu appeler du monde pour moi ?'),true);
 assert.match(notes.at(-1),/Qui veux-tu/);assert.equal(cityPhone.history().length,0);
 assert.equal(handle(npcs[0],'Peux-tu appler Léon pour m’aider ?'),true);
 assert.match(notes.at(-1),/n’a pas abouti/);
 m=24;state='available';
 assert.equal(handle(npcs[0],'Je dois parler à Léon'),true);
 assert.match(notes.at(-1),/J’ai joint Léon et transmis/);
 assert.equal(cityPhone.history().length,2);assert.equal(saves,2);
 assert.ok(!notes.join(' ').includes('AU-LEON'));
});

test('a named request or unambiguous follow-up delivers a durable in-city message, not a read receipt',async()=>{
 const npcs=[{id:'zara',name:'Zara'},{id:'leon',name:'Léon'}];
 for(const text of ['Tu peux envoyer un message à Léon ?', 'Écris un courriel à Léon pour lui dire que je le cherche.'])
  assert.equal(contactHelpIntent(text,npcs)?.channel,'text',text);
 assert.equal(contactHelpIntent('Peux-tu lui laisser un message ?',npcs,[{role:'assistant',content:'Je connais bien Léon.'}]).target,'leon');
 assert.equal(contactHelpIntent('Demande à Léon de venir nous rejoindre.',npcs)?.channel,'invite');
 assert.equal(contactHelpIntent('Tu as envoyé un message à Léon ?',npcs),null);
 const opt={known:id=>npcs.some(n=>n.id===id)},p=createCityPhone(undefined,opt);
 const req={via:'zara',npcId:'leon',minute:25,open:true,willing:true,present:true};
 assert.equal(p.relayText({...req,willing:false}).ok,false);
 assert.equal(p.relayText({...req,paused:true}).ok,false);
 assert.equal(p.relayText(req).message.status,'delivered');
 assert.equal(p.relayText({...req,minute:26}).reused,true);
 assert.equal(p.history().length,1);
 assert.ok(validateCityPhone(p.snapshot(),opt.known));
 assert.deepEqual(createCityPhone(p.snapshot(),opt).history(),p.history());
 assert.equal(p.relayText({...req,minute:30,invite:true}).message.kind,'bridge_invite');
 assert.ok(p.contacts().length===0,'relaying does not grant someone else’s number');
});

test('temperament changes willingness to share a number and retains present consent',async()=>{
 const {residentPhoneTemperament}=await import('../public/city-phone.js');
 const open=residentPhoneTemperament({personality:'chaleureux et sociable',social:20});
 const discreet=residentPhoneTemperament({personality:'réservé',social:20},{emotion:'tristesse'});
 assert.ok(open.minTrust<discreet.minTrust);assert.ok(open.sociability>discreet.sociability);
 assert.ok(open.minEncounters<discreet.minEncounters);
 const p=createCityPhone(),base={trust:42,met:true,present:true,minute:20};
 assert.equal(p.exchange({npcId:'tao',...base,minimumTrust:open.minTrust}).ok,true);
 assert.equal(p.exchange({npcId:'nils',...base,minimumTrust:discreet.minTrust}).ok,false);
 assert.equal(p.exchange({npcId:'iris',...base,present:false}).ok,false);
});

test('a relayed invitation is not an arrival: only the available recipient and a validated public appointment get booked',async()=>{
 const {readFileSync}=await import('node:fs');
 const {createCityPlayerRequests}=await import('../public/city-player-requests.js');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const body=source.slice(source.indexOf('function handleContactHelp('),source.indexOf('function phoneIntent('));
 const npcs=[{id:'zara',name:'Zara'},{id:'leon',name:'Léon'}],life={get:id=>npcs.find(n=>n.id===id),minute:780};
 const notes=[],cityPhone=createCityPhone(undefined,{known:id=>!!life.get(id)});
 let availability='busy',bookings=0,atWork=false,seenHere=false,withinReach=true,paused=false,saves=0;
 const cityRequests=createCityPlayerRequests({residents:npcs,relation:()=>50,isOpen:()=>true,
  planAt:()=>({kind:atWork?'work':'leisure'}),onEvent:()=>bookings++});
 const env={life,explore:{current:{venueId:'cafe'}},PUBLIC_MEETING_VENUES:['cafe'],formatWorldTime:()=> '13 h 20',
  phoneAvailability:()=>availability,observedResidentHere:()=>seenHere?{here:true,place:'cafe'}:null,cityRequests,contactHelpIntent,willingToRelay,
  phoneTemperament:()=>({tone:'plain',sociability:72}),npcs,npcName:id=>life.get(id)?.name,
  citySocial:{relation:()=>({friendship:65})},getRelationship:()=>({trust:67}),relationships:{},cityPhone,
  phoneNow:()=>({open:true,paused,minute:life.minute,availability:()=>availability}),residentWithinReach:()=>withinReach,
  shopPhoneGesture:new Map(),saveLife:()=>saves++,recordResidentLine:(_n,_t,l)=>notes.push(l)};
 const handle=new Function(...Object.keys(env),body+'\nreturn handleContactHelp;')(...Object.values(env));
 const ask=()=>handle(npcs[0],'Demande à Léon de venir nous rejoindre.');
 seenHere=true;withinReach=false;
 assert.equal(ask(),true);assert.match(notes.at(-1),/Rapproche-toi/);
 withinReach=true;paused=true;
 assert.equal(ask(),true);assert.match(notes.at(-1),/pause/);
 paused=false;
 assert.equal(ask(),true);assert.match(notes.at(-1),/Léon est déjà ici/);
 assert.deepEqual(cityPhone.history(),[],'do not send an invitation to someone already beside the speaker');assert.equal(saves,0);
 assert.equal(bookings,0);
 seenHere=false;
 assert.equal(ask(),true);assert.match(notes.at(-1),/envoyé l’invitation.*ne sais pas/);assert.equal(bookings,0);
 life.minute=790;availability='available';atWork=true;
 assert.equal(ask(),true);assert.match(notes.at(-1),/ne sais pas/);assert.equal(bookings,0);
 life.minute=800;atWork=false;
 assert.equal(ask(),true);assert.match(notes.at(-1),/a accepté.*agenda.*pas encore sur place/);assert.equal(bookings,1);
 assert.equal(cityRequests.snapshot().meetings[0].status,'planned');
});

test('a resident walking or waiting on the way home is busy, not already asleep',async()=>{
 const {readFileSync}=await import('node:fs');
 const {createCityTexts}=await import('../public/city-texts.js');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const body=source.slice(source.indexOf('function phoneAvailability('),source.indexOf('function tailorRoute('));
 const resident={id:'hana',plan:{kind:'rest',place:'home'},walking:true,route:[{x:3,z:4}]};
 let where={kind:'street',walking:true};
 const availability=new Function('life','residentPresence',body+'\nreturn phoneAvailability;')(
  {get:id=>id==='hana'?resident:null},()=>where);
 const phone=createCityPhone();
 phone.exchange(verified('hana'));
 const call=minute=>phone.call({...tick(minute),npcId:'hana',availability});
 const sms=createCityTexts(null,{known:id=>id==='hana',hasContact:id=>id==='hana'});
 assert.equal(sms.send({npcId:'hana',text:'À demain !',minute:20}).ok,true);
 const messages=minute=>sms.tick({minute,open:true,availability,reply:()=>'À demain !'});
 assert.equal(call(21).reason,'busy');
 resident.walking=false;
 resident.route=[];
 where={kind:'street',waiting:true};
 assert.equal(call(32).reason,'busy');
 assert.equal(messages(32).length,0);
 where={kind:'transit'};
 assert.equal(call(43).reason,'busy');
 where={kind:'private',ownHome:true};
 assert.equal(call(54).reason,'asleep');
 assert.equal(messages(54).length,0);
 where={kind:'room',loc:{type:'apartment',residentId:'hana'}};
 assert.equal(call(65).reason,'asleep');
 resident.plan={kind:'hygiene',place:'home'};
 assert.equal(call(76).reason,'busy');
 resident.plan={kind:'leisure',place:'home'};
 // The simulation plan changed before the presentation finished the trip.
 where={kind:'transit'};
 assert.equal(call(87).reason,'busy');
 assert.equal(messages(87).length,0);
 where={kind:'street',walking:true,waiting:false};
 assert.equal(call(98).reason,'busy');
 assert.equal(messages(98).length,0);
 where={kind:'street',walking:false,waiting:true};
 assert.equal(call(109).reason,'busy');
 assert.equal(messages(109).length,0);
 where={kind:'private',ownHome:true};
 assert.equal(call(120).call.status,'answered');
 assert.equal(messages(120).length,1);
 assert.equal(messages(121).length,0);
 assert.equal(availability('echo'),'available');
});
