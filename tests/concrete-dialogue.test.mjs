import test from 'node:test';
import assert from 'node:assert/strict';
import {concreteNeighbourTopics,shortNeighbourDeferral} from '../public/neighbour-topics.js';
import {getDemoDialogue} from '../lore.mjs';
const pick=a=>a[0];
const resident=place=>({plan:{place}});
test('ambient topics answer a concrete concern and vary by place and voice',()=>{
 const into=place=>concreteNeighbourTopics(resident(place),resident(place),{place,persona:'soft',choose:pick});
 assert.match(into('jardin').join(' '),/bac.*arrosoir/);
 assert.match(into('fabrique').join(' '),/vis.*plaque/);
 assert.match(into('cafe').join(' '),/tasses.*comptoir/);
 assert.match(into('gare').join(' '),/flèche.*quai/);
 const tease=concreteNeighbourTopics(resident('cafe'),resident('cafe'),{place:'cafe',persona:'play',choose:pick});
 assert.equal(tease[0],into('cafe')[0]);assert.notEqual(tease[1],into('cafe')[1]);
 assert.doesNotMatch(into('cafe').join(' '),/^Salut/);
 const st=concreteNeighbourTopics({...resident('jardin'),walking:true},resident('gare'),{place:'street',choose:pick});
 assert.match(st[0],/entendre quelqu’un rire/);assert.match(st[1],/attrape/);assert.equal(st.length,2);
 assert.match(shortNeighbourDeferral({plan:{place:'cafe'}},{place:'cafe'}).join(' '),/ardoise au comptoir/);
});
test('short conversational follow-ups inherit the relevant subject and point to actual things',()=>{
 const asks=(message,before)=>getDemoDialogue({npcId:'malik',message,history:before?[{role:'user',content:before},{role:'assistant',content:'Une réponse antérieure.'}]:[]});
 assert.match(asks('Je suis où ?').reply,/Passerelles.*plan/);
 assert.match(asks('Où exactement ?', 'On est où ?').reply,/Café des aurores.*plan/);
 assert.match(asks('C’est où ?', 'Quelle année est-ce ?').reply,/Archives des voix.*registre/);
 assert.match(asks('Qui ça ?', 'Comment je reviens chez moi ?').reply,/Lou.*gare/);
 assert.match(asks('Je commence par où ?', 'Pourquoi je suis ici ?').reply,/Café.*plan/);
 assert.equal(asks('Où exactement ?').clue,null);
});

test('a conversation makes room to say hello, actually answers, and knows when to stop',async()=>{
 const {stageNeighbourMeeting}=await import('../public/neighbour-topics.js');
 const a={name:'Tao'},b={name:'Oscar'};
 const matter=['Le café va fermer. Il reste du pain ?', 'Il en reste à côté de la soupe.', 'Merci, je prends mon pain et je file.'];
 const first=stageNeighbourMeeting(a,b,{lines:matter,choose:pick,place:'cafe'});
 const close=stageNeighbourMeeting(a,b,{lines:matter,choose:pick,place:'cafe',relation:{friendship:55}});
 assert.match(first[0],/Bonjour.*déranger/);
 assert.match(close[0],/te voilà, Oscar/);
 assert.match(first[1],/dis-moi/);
 assert.deepEqual(first.slice(2),matter);
 const passing=stageNeighbourMeeting({...a,walking:true},b,{lines:matter.slice(0,2),choose:pick,place:'street'});
 assert.equal(passing.length,3);assert.match(passing[2],/Merci/);
 const busy=stageNeighbourMeeting(a,b,{lines:matter,choose:pick,place:'cafe',inAHurry:true});
 assert.equal(busy.length,3);assert.match(busy[2],/finir/);
});

test('a meal invites a different subject than a counter visit, while replies keep their voice',()=>{
 const meal={plan:{place:'cafe',kind:'meal'}},errand={plan:{place:'cafe',kind:'errand'}};
 const last=rows=>rows.at(-1);
 const ask=(a,b,persona)=>concreteNeighbourTopics(a,b,{place:'cafe',persona,choose:last});
 assert.match(ask(meal,errand,'soft')[0],/un creux/);
 assert.doesNotMatch(ask(errand,errand,'soft')[0],/un creux/);
 assert.notEqual(ask(meal,errand,'play')[1],ask(meal,errand,'soft')[1]);
});

test('the street does not recycle a static notice about the ramp from the Place',()=>{
 const a=resident('place'),b=resident('place');let pool=[];
 concreteNeighbourTopics(a,b,{place:'street',persona:'soft',choose:rows=>{pool=rows;return rows[0];}});
 assert.equal(pool.some(row=>row[0].includes('L’annonce est lisible depuis la borne')),false);
 assert.ok(pool.length>=8);
});
