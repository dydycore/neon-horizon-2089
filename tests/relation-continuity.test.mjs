import test from 'node:test';
import assert from 'node:assert/strict';
import {buildRelationContinuity} from '../public/relation-continuity.js';

const a={id:'nami',plan:{kind:'leisure'},energy:55,hunger:25,toilet:20};
const b={id:'nils',plan:{kind:'social'},energy:55,hunger:25,toilet:20};
const atCafe={place:'cafe'};
const agreed={minute:100,place:'cafe',people:[a.id,b.id],story:'',outcome:'complete',lines:[
 [b.id,'Salut. Assieds-toi si tu veux.'],[a.id,'Merci, je prends un café.'],
 [b.id,'L’ardoise du café indique encore deux tasses pour nous.'],
 [a.id,'Garde la deuxième, je prends la chaise du bout.'],
 [b.id,'D’accord, je la laisse au bord du comptoir.']
]};

test('an ordinary completed conversation adds a practical edge case for the same pair',()=>{
 const before=structuredClone(agreed);
 const choose=buildRelationContinuity([agreed],119),next=choose(a,b,atCafe);
 assert.equal(next.lines.length,4);
 assert.ok(next.lines[0].text.includes('si tu changes de place'));
 assert.deepEqual(next.lines.map(l=>l.speakerId),[b.id,a.id,b.id,a.id]);
 assert.deepEqual(next.lines.map(l=>l.listenerId),[a.id,b.id,a.id,b.id]);
 assert.deepEqual(choose(b,a,atCafe),next);
 assert.deepEqual(agreed,before);
 assert.ok(next.lines.every(l=>l.text.length<=165));
 assert.ok(!Object.keys(next).some(k=>['action','reward','move','memory','report'].includes(k)));
});

test('no follow-up from unsaid or mismatched claims, active/interrupted talk or private story',()=>{
 const justLast=structuredClone(agreed);
 justLast.lines[3][1]='Je dois y aller.';
 const wrongVoice=structuredClone(agreed);
 wrongVoice.lines[3][0]=b.id;
 for(const row of [
  {...agreed,lines:agreed.lines.slice(0,-1)},justLast,wrongVoice,
  ...['active','deferred','disagreement','interrupted'].map(outcome=>({...agreed,outcome})),
  {...agreed,story:'signal:2'},{...agreed,group:{}}
 ])assert.equal(buildRelationContinuity([row],119)(a,b,atCafe),null);
});

test('prefers the newest eligible decision, requires the same place and waits for idle participants',()=>{
 for(const minute of [95,111,1541])assert.equal(buildRelationContinuity([agreed],minute)(a,b,atCafe),null);
 const choose=buildRelationContinuity([agreed],125);
 assert.equal(choose(a,{...b,id:'iris'},atCafe),null);
 assert.equal(choose(a,b,{place:'bar'}),null);
 for(const state of [{walking:true},{route:[1]},{trafficWait:2},{held:true},{hunger:90},{plan:{kind:'work'}}])
  assert.equal(choose({...a,...state},b,atCafe),null);
 const old=structuredClone(agreed);
 old.minute=98;old.lines[3][1]='Un autre sujet.';
 assert.deepEqual(buildRelationContinuity([old,agreed],125)(a,b,atCafe),choose(a,b,atCafe));
});

test('the same callback is not pitched again once its opening was spoken, including after a save/load',()=>{
 const attempt=buildRelationContinuity([agreed],125)(a,b,atCafe);
 const opening=[attempt.lines[0].speakerId,attempt.lines[0].text];
 const other=[opening[0]===a.id?b.id:a.id,'Je te répondrai plus tard.'];
 for(const outcome of ['active','interrupted','complete']){
  const prior={...agreed,minute:125,outcome,lines:[opening,other]};
  const log=JSON.parse(JSON.stringify([agreed,prior]));
  assert.equal(buildRelationContinuity(log,140)(a,b,atCafe),null);
 }
});

test('recognizes the exact verified transcript of a retained spoken decision, not just its subject',()=>{
 const archive={...agreed,place:'archives',lines:[
  [b.id,'Je pensais à nos deux versions.'],[a.id,'Laquelle faut-il garder ?'],
  [b.id,'On ne sait pas laquelle doit remplacer l’autre. Si on garde les deux et leurs sources, on évite de perdre le désaccord.'],
  [a.id,'Je ne les fusionne pas. Deux versions séparées, chacune avec sa source.'],
  [b.id,'Ils décident de garder les versions séparées et de conserver leurs sources.']
 ]};
 const result=buildRelationContinuity([archive],130)(a,b,{place:'archives'});
 assert.ok(result.lines[0].text.includes('garder séparées'));
 assert.ok(result.lines[2].text.includes('sans toucher au texte'));
});

test('the same pair can discuss a verified completed action despite rephrased consent',async()=>{
 const {verifiedSharedMove,validSharedMove}=await import('../public/relation-continuity.js');
 const move={propId:'cafe-side-table',actorId:b.id};
 const event={type:'move-table',propId:move.propId,npcId:b.id,venueId:'cafe',minute:101};
 const ctx={place:'cafe',minute:101,lines:[
  {speakerId:a.id,listenerId:b.id,text:'On change cette petite table de place ?'},
  {speakerId:b.id,listenerId:a.id,text:'D’accord, je la pousse après avoir regardé.'}
 ]};
 const decision=verifiedSharedMove(move,event,ctx);
 assert.ok(decision);
 assert.equal(verifiedSharedMove(move,null,ctx),null);
 assert.equal(verifiedSharedMove(move,event,{...ctx,lines:[ctx.lines[0]]}),null);
 assert.equal(verifiedSharedMove(move,{...event,npcId:'iris'},ctx),null);
 const row={...agreed,decision,lines:[[a.id,ctx.lines[0].text],[b.id,ctx.lines[1].text],[a.id,'Parfait, merci.']]};
 assert.ok(validSharedMove(row));
 const reloaded=JSON.parse(JSON.stringify(row));
 const result=buildRelationContinuity([reloaded],125)(a,b,atCafe);
 assert.match(result.lines[0].text,/table d’appoint/);
 assert.equal(result.lines[0].speakerId,b.id);
 assert.equal(buildRelationContinuity([reloaded],125)(a,{...b,id:'iris'},atCafe),null);
 for(const altered of [{...row,outcome:'interrupted'},{...row,place:'bar'},
  {...row,lines:row.lines.slice(0,2)},{...row,decision:{...decision,actor:a.id}},
  {...row,decision:{...decision,at:170}},{...row,decision:undefined}])
  assert.equal(buildRelationContinuity([altered],125)(a,b,atCafe),null);
});

test('an explicitly private aside never supplies or consumes a public follow-up after reload',()=>{
 const privateDecision={...agreed,privateAside:true};
 const choose=log=>buildRelationContinuity(JSON.parse(JSON.stringify(log)),140)(a,b,atCafe);
 assert.equal(choose([privateDecision]),null);
 const publicFollowUp=choose([agreed]);
 assert.ok(publicFollowUp);
 const privateOpening={...agreed,privateAside:true,minute:125,lines:[
  [publicFollowUp.lines[0].speakerId,publicFollowUp.lines[0].text],
  [publicFollowUp.lines[1].speakerId,'Je te répondrai plus tard.']
 ]};
 assert.deepEqual(choose([agreed,privateOpening]),publicFollowUp);
});
