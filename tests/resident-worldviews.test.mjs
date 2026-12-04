import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {getDemoDialogue} from '../lore.mjs';

const line='Je viens de 2026';
const say=(npcId,message=line,extra={})=>getDemoDialogue({npcId,message,...extra});

test('the cast hears 2026 as a personal claim and does not react as one personality',()=>{
 const replies=characters.map(({id})=>say(id));
 assert.ok(replies.every(r=>r.topic==='origin_claim'&&!r.perception.originEstablished));
 assert.ok(new Set(replies.map(x=>x.reply)).size>=25);
 assert.match(say('ada').reply,/2026.*(?:confirme|examiner)/s);
 assert.match(say('orion').reply,/crois pas/);
 assert.match(say('zara').reply,/croire sur parole/);
 assert.match(say('rio').reply,/rouler/);
 assert.match(say('oscar').reply,/poser/);
});
test('knowing the era, hearing a claim, believing it and knowing it are distinct',()=>{
 assert.match(say('ada','As-tu entendu parler de 2020 ?').reply,/archives.*2020/);
 assert.match(say('leon','Connais-tu 2026 ?').reply,/mélanger/);
 assert.equal(say('ada','Connais-tu 2026 ?').perception.hasHeardPastClaim,false);
 const first=say('ada');assert.equal(first.perception.claimedOriginYear,2026);
 assert.equal(say('rio','Tu me crois ?', {npcMemory:first.perception.memory}).perception.hasHeardPastClaim,false);
 const retracted=say('ada','C’était une blague.',{npcMemory:first.perception.memory});
 assert.equal(retracted.perception.claimedOriginYear,null);
 assert.equal(retracted.perception.hasHeardPastClaim,false);
 assert.equal(say('ada','Si je venais de 2026 ?',{}).perception.hasHeardPastClaim,false);
});
test('warmth and mental-health answers vary without treating either as proof of character',()=>{
 assert.match(say('orion','Tu es gentil.').reply,/pas te rendre le compliment/);
 assert.notEqual(say('iris','Tu es gentil.').reply,say('orion','Tu es gentil.').reply);
 assert.match(say('iris','Comment ça va côté santé mentale ?').reply,/rumine/);
 assert.match(say('cora','Comment ça va côté santé mentale ?').reply,/seule/);
 assert.match(say('orion','Comment ça va côté santé mentale ?').reply,/changer de sujet/);
});
