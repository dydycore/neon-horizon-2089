import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssistanceCases,isSeatingRequest,validateAssistanceCases} from '../public/assistance-cases.js';

test('detects actual seating intent, including Cindy’s two sample phrasings, without hijacking film and furniture',()=>{
 for(const line of ["J’aimerais m’asseoir sur la chaise, mais je ne peux pas","ajiemrais masure su la chaise mais je ne peut aps peu tu maider","jarrive pas a masoir il na pas de procecu pour sa","Est-ce que je peux m’asseoir là?","Cette chaise ne marche pas."])assert.equal(isSeatingRequest(line),true,line);
 for(const line of ["Je peux pas regarder le film.","Peux-tu tasser la chaise?","Je suis assis depuis une heure.","J’arrive pas à entrer au cinéma.","Je veux acheter une chaise."])assert.equal(isSeatingRequest(line),false,line);
});
test('same blocked room reopens without duplicate, ignores text, and proof must refer to the current room',()=>{
 const a=createAssistanceCases(),scene='building-27:venue:bar';
 const blocked={scene,venue:'bar',reportedBy:'hugo',reason:'blocked',minute:1450,rawText:'not retained'};
 assert.equal(a.report(blocked).changed,true);
 assert.equal(a.report({...blocked,minute:1451}).changed,false);
 assert.equal(a.verify({scene,seating:{scene:'street',seat:{id:'fake'}},minute:1452}),false);
 assert.equal(a.list()[0].reason,'blocked');
 assert.equal(a.report({...blocked,reason:'ready',seat:'player-bar:2',minute:1453}).changed,true);
 assert.equal(a.list()[0].at,1450);
 assert.equal(a.verify({scene,seating:{scene,seat:{id:'player-bar:2'}},minute:1454}),true);
 assert.equal(a.verify({scene,seating:{scene,seat:{id:'player-bar:2'}},minute:1454}),false);
 assert.equal(a.list()[0].reason,'verified');
 assert.equal(validateAssistanceCases(a.snapshot()),true);
 assert.equal(a.list()[0].rawText,undefined);
 assert.deepEqual(createAssistanceCases(a.snapshot()).snapshot(),a.snapshot());
 assert.equal(a.report({...blocked,minute:1457}).row.at,1457);
});
test('privacy-safe journal is bounded and invalid persisted fields cannot be passed off as proof',()=>{
 const a=createAssistanceCases();
 for(let i=0;i<30;i++)a.report({scene:'room:'+i,reason:'unsupported',minute:300+i});
 assert.equal(a.list().length,24);
 assert.equal(a.list().at(-1).scene,'room:6');
 const s=a.snapshot();
 assert.equal(validateAssistanceCases({...s,rows:[{...s.rows[0],reason:'verified'}]}),false);
 assert.equal(validateAssistanceCases({...s,rows:[{...s.rows[0],rawText:'extra'}]}),false);
 assert.equal(validateAssistanceCases({...s,rows:[s.rows[0],s.rows[0]]}),false);
});

test('CAS-07: sitting on another seat in the same room cannot close a named report or refresh an old offer',()=>{
 const scene='building-3:venue:bar',a=createAssistanceCases();
 const wrong={scene,seat:{id:'player-bar:4'}},right={scene,seat:{id:'player-bar:2'}};
 const offer=a.report({scene,venue:'bar',reportedBy:'noor',reason:'approach',seat:right.seat.id,minute:1452});
 assert.equal(a.sameOffer(offer.row),true);
 assert.equal(a.verify({scene,seating:wrong,minute:1453}),false);
 assert.deepEqual(a.list(),[offer.row]);
 const ready=a.report({scene,venue:'bar',reportedBy:'noor',reason:'ready',seat:right.seat.id,minute:1454});
 assert.equal(a.sameOffer(offer.row),false);
 assert.equal(a.sameOffer(ready.row),true);
 assert.equal(a.verify({scene,seating:right,minute:1453}),false);
 assert.equal(a.verify({scene,seating:right,minute:1454}),true);
 assert.equal(a.sameOffer(ready.row),false);
 const general=a.report({scene,venue:'bar',reportedBy:'noor',reason:'occupied',minute:1455});
 assert.equal(general.row.seat,null);
 assert.equal(a.verify({scene,seating:wrong,minute:1456}),true,'a room-level case can be answered by a real free seat');
});
