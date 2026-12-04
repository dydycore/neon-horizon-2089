import test from 'node:test';
import assert from 'node:assert/strict';
import {getDemoDialogue,getGreeting} from '../lore.mjs';
const sentences=text=>(text.match(/[^.!?]+(?:[.!?]+|$)/g)||[]).length;
function converse(npcId,message,count,{history=[],reload=true}={}){
  const replies=[],results=[];
  for(let i=0;i<count;i++){
    history.push({role:'user',content:message});
    const result=getDemoDialogue({npcId,message,history});
    replies.push(result.reply);results.push(result);
    history.push({role:'assistant',content:result.reply});
    if(reload)history=JSON.parse(JSON.stringify(history));
  }
  return {replies,results,history};
}

test('Kael arrival answer uses all three displayed variants across reload, then cycles least recently used',()=>{
  const {replies,results}=converse('kael','Pourquoi suis-je ici ?',9);
  assert.equal(new Set(replies.slice(0,3)).size,3);
  assert.deepEqual(replies.map(r=>replies.indexOf(r)),[0,1,2,0,1,2,0,1,2]);
  for(const r of results){assert.ok(sentences(r.reply)<=2);assert.equal(r.engagement,'recognized');assert.equal(r.clue,null);}
  assert.match(replies[0],/signal|pièce/);assert.doesNotMatch(replies[0],/pour t’aider|si tu veux qu’on en parle/);
});

test('the same no-information branch varies for other citizens without adding new prose or knowledge',()=>{
  for(const id of ['iris','leon','miko','nami']){const {replies,results}=converse(id,'Pourquoi suis-je ici ?',3);assert.equal(new Set(replies).size,3,id);for(const r of results){assert.equal(r.clue,null);assert.equal(r.perception.originEstablished,false);assert.equal(r.engagement,'recognized');}}
});

test('legacy full-length assistant history is compared using the current rendering',()=>{
  const authored='Je n’ai pas vu ton arrivée. Si tu repères une pièce ou un signal qui revient, prends-en note : on pourra le comparer ici. Un ancien détail au-delà de la limite affichée.';
  const first=getDemoDialogue({npcId:'kael',message:'Pourquoi suis-je ici ?'});
  const next=getDemoDialogue({npcId:'kael',message:'Pourquoi suis-je ici ?',history:[{role:'user',content:'Pourquoi suis-je ici ?'},{role:'assistant',content:authored}]});
  assert.notEqual(next.reply,first.reply);assert.match(next.reply,/Ton arrivée, je ne l’ai pas vue/);
});

test('transformed culture and work alternatives remain fresh, while detailed mode remains available',()=>{
  for(const message of ['Parle-moi de votre culture.','Parle-moi de ton travail.']){const {replies}=converse('nova',message,3);assert.equal(new Set(replies).size,3,message);for(const reply of replies)assert.ok(sentences(reply)<=2);}
  const {replies}=converse('kael','Explique en détail pourquoi je suis ici.',3);assert.equal(new Set(replies).size,3);assert.ok(replies.some(reply=>sentences(reply)>2));for(const reply of replies)assert.ok(sentences(reply)<=4);
});

test('appearance and repeated origin reactions use the same rendered comparison',()=>{
  const look=converse('nova','Que penses-tu de ma tenue ?',4);assert.equal(new Set(look.replies.slice(0,2)).size,2);assert.notEqual(look.replies[1],look.replies[2]);
  const origin=converse('nova','Je viens du passé.',4);assert.equal(new Set(origin.replies).size,4);for(const result of origin.results)assert.equal(result.engagement,'recognized');
});

test('unrecognized engagement labels only actual non-understanding paths, not uncertainty or short social turns',()=>{
  const unknown=converse('kael','Une phrase hors thèmes: zorb blim glap.',4);assert.equal(new Set(unknown.replies.slice(0,3)).size,3);for(const r of unknown.results){assert.equal(r.engagement,'unrecognized');assert.equal(r.clue,null);assert.deepEqual(r.reveals,[]);assert.deepEqual(r.discoveries,[]);}
  assert.equal(getDemoDialogue({npcId:'not-an-npc',message:'Bonjour.'}).engagement,'unrecognized');
  for(const message of ['Pourquoi suis-je ici ?','Bonjour.','Merci.','Au revoir.','Comment tu vas ?','Quelle année sommes-nous ?','Comment fonctionne le cadre prismatique ?'])assert.equal(getDemoDialogue({npcId:'kael',message}).engagement,'recognized',message);
});

test('selection is pure and history snapshots stay compatible with ordinary JSON saves',()=>{
  const history=[{role:'assistant',content:getGreeting('kael')}],before=JSON.stringify(history);
  const a=getDemoDialogue({npcId:'kael',message:'Pourquoi suis-je ici ?',history});
  const b=getDemoDialogue({npcId:'kael',message:'Pourquoi suis-je ici ?',history:JSON.parse(before)});
  assert.equal(a.reply,b.reply);assert.equal(JSON.stringify(history),before);
  assert.equal(typeof a.engagement,'string');assert.ok(!('variationState' in a));
});
