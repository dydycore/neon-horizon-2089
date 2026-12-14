import test from 'node:test';
import assert from 'node:assert/strict';
import { CLUES, LORE_PROFILES, getDemoDialogue, getNPCPerception, getOpenAIContext } from '../lore.mjs';
const user=content=>({role:'user',content});
const all=CLUES.map(c=>c.id);
const sentences=s=>(s.match(/[^.!?]+(?:[.!?]+|$)/g)||[]).length;

test('all fifty start as strangers with distinct short reactions, not knowledge of the arrival',()=>{
  const replies=LORE_PROFILES.map(({id:npcId})=>getDemoDialogue({npcId,message:'Je viens du passé.'}));
  assert.equal(new Set(replies.map(r=>r.reply)).size,50);
  for(const r of replies){assert.ok(sentences(r.reply)<=2);assert.equal(r.perception.originEstablished,false);assert.equal(r.perception.memory.version,1);}
  for(const p of LORE_PROFILES){
    const unseen=getNPCPerception({npcId:p.id,discoveredClues:all,encounters:LORE_PROFILES.map(p=>p.id)});
    assert.equal(unseen.hasHeardPastClaim,false);assert.deepEqual(unseen.sharedClueIds,[]);
  }
  assert.match(getDemoDialogue({npcId:'oscar',message:'Je viens du passé.'}).reply,/pas capable de vérifier/);
  assert.match(getDemoDialogue({npcId:'enzo',message:'Je viens du passé.'}).reply,/costume/);
  assert.match(getDemoDialogue({npcId:'nova',message:'Je viens du passé.'}).reply,/tenue d’archive/);
});

test('reformulations, hypotheticals, negations and third-person quotations stay distinct',()=>{
  for(const message of ['Je viens d’un autre temps.','Mon époque est 2026.','À mon époque on était en 2026.','Quand je suis partie c’était 2026.']){
    assert.equal(getNPCPerception({npcId:'nova',message}).hasHeardPastClaim,true,message);
  }
  for(const message of ['Et si je venais du passé ?','Je ne viens pas du passé.','Elle affirme : je viens du passé.','Est-ce que tu crois que je viens du passé ?','Ma tenue est rétro.']){
    assert.equal(getNPCPerception({npcId:'nova',message}).hasHeardPastClaim,false,message);
  }
});

test('120 turns preserve one local confidence, retraction and later reassertion across bounded windows',()=>{
  let npcMemory,history=[];
  const turn=message=>{
    const result=getDemoDialogue({npcId:'nova',message,npcMemory,history});
    npcMemory=structuredClone(result.perception.memory);
    history.push(user(message),{role:'assistant',content:result.reply});history=history.slice(-12);
    return result;
  };
  const first=turn('Je viens du passé, de 2026.');
  for(let i=0;i<60;i++){const r=turn('Quels sont tes loisirs ?');assert.equal(r.perception.claimedOriginYear,2026);assert.notEqual(r.reply,first.reply);}
  assert.notEqual(turn('Je viens d’un autre temps.').reply,first.reply);
  assert.equal(turn('Je ne viens pas du passé.').perception.wasRetracted,true);
  for(let i=0;i<60;i++){assert.equal(turn('Bonjour').perception.hasHeardPastClaim,false);}
  const again=turn('Je viens vraiment du passé.');assert.equal(again.perception.reasserted,true);
  assert.match(again.reply,/retiré/);
  assert.equal(getNPCPerception({npcId:'iris',npcMemory}).hasHeardPastClaim,false);
});

test('a persisted withdrawal cannot be resurrected by stale history or a greeting',()=>{
  const npcMemory=getNPCPerception({npcId:'nova',history:[user('Je viens du passé.')],message:'Je ne viens pas du passé.'}).memory;
  for(const message of ['Bonjour',undefined]){
    const p=getNPCPerception({npcId:'nova',npcMemory,history:[user('Je viens du passé.')],message});
    assert.equal(p.wasRetracted,true);assert.equal(p.claimedOriginYear,null);
  }
});

test('presenting one named clue never exposes an entire journal or propagates to friends',()=>{
  const one=getNPCPerception({npcId:'nova',message:'Je te montre le relevé du vieux seuil.',discoveredClues:all});
  assert.deepEqual(one.sharedClueIds,['threshold_trace']);
  const later=getNPCPerception({npcId:'nova',message:'Bonjour',npcMemory:one.memory,discoveredClues:all});
  assert.deepEqual(later.sharedClueIds,['threshold_trace']);
  assert.deepEqual(getNPCPerception({npcId:'jade',npcMemory:one.memory,discoveredClues:all}).sharedClueIds,[]);
  for(const message of ['Voici mon journal.','Je ne te montre pas le relevé du vieux seuil.','Je vais te montrer le relevé du vieux seuil.','Je pourrais te montrer le relevé du vieux seuil.']){
    assert.deepEqual(getNPCPerception({npcId:'nova',message,discoveredClues:all}).sharedClueIds,[],message);
  }
  assert.deepEqual(getNPCPerception({npcId:'nova',message:'Voici le relevé du vieux seuil.'}).sharedClueIds,[]);
  const context=getOpenAIContext({npcId:'nova',message:'Bonjour',discoveredClues:all});
  const journal=context.split('JOURNAL PRIVÉ DÉCOUVERT PAR LE JOUEUR')[1].split('RÉPONSE ATTENDUE')[0];
  assert.match(journal,/\[\]/);assert.doesNotMatch(journal,/two_clocks|protected_gap/);
});

test('private fragments are not smuggled into a first reaction before their gate',()=>{
  const closed=getDemoDialogue({npcId:'lou',message:'Je viens du passé.'});
  assert.doesNotMatch(closed.reply,/relevé ancien/);
  const open=getDemoDialogue({npcId:'lou',message:'Je viens du passé.',discoveredClues:['place_aurora']});
  assert.match(open.reply,/relevé ancien/);
});

test('archaic expressions are heard locally without invented accent or temporal certainty',()=>{
  const a=getDemoDialogue({npcId:'ada',message:'Diantre !'}),b=getDemoDialogue({npcId:'oscar',message:'Diantre !'});
  assert.equal(a.topic,'archaic_language');assert.notEqual(a.reply,b.reply);
  assert.match(a.reply,/diantre/);assert.match(b.reply,/diantre/);
  assert.equal(a.perception.hasHeardPastClaim,false);assert.ok(sentences(a.reply)<=2);
});

test('context treats trust and attested experiences as local, not debt or omniscience',()=>{
  const context=getOpenAIContext({npcId:'cora',message:'Merci',life:{kind:'work',energy:20}});
  assert.match(context,/ACTIONS ATTESTÉES ET CONFIANCE/);
  assert.match(context,/jamais une dette/);assert.match(context,/une action sans témoin/);
  assert.match(context,/pas davantage de certitude/);assert.match(context,/"state":"tired"/);
  assert.match(context,/1 à 2 phrases/);
});

test('only a currently visible arrival outfit gets spontaneous comments, and repeated contacts vary',async()=>{
 const {arrivalWardrobeRemark}=await import('../lore.mjs');
 const state={playerLook:'arrival'};
 const first=arrivalWardrobeRemark('zara',state),tease=arrivalWardrobeRemark('enzo',state);
 assert.ok(first);assert.ok(tease);assert.notEqual(first,tease);
 assert.equal(arrivalWardrobeRemark('oscar',state),'');
 assert.equal(arrivalWardrobeRemark('zara',{playerLook:'aurora'}),'');
 assert.equal(arrivalWardrobeRemark('zara',{}),'');
 const important='nova',line=arrivalWardrobeRemark(important,state);
 const history=[{role:'assistant',content:line}];
 assert.equal(arrivalWardrobeRemark(important,{...state,history}),'');
 history.push(user('Je cherche le Café.'),user('Où est la rue?'),user('Merci.'));
 const follow=arrivalWardrobeRemark(important,{...state,history});
 assert.ok(follow);assert.notEqual(follow,line);
 history.push({role:'assistant',content:follow});
 assert.equal(arrivalWardrobeRemark(important,{...state,history}),'');
 const reply=getDemoDialogue({npcId:'zara',message:'Qu’est-ce que tu penses de ma tenue?',playerLook:'aurora'}).reply;
 assert.match(reply,/passe bien dans le quartier/);
 const context=getOpenAIContext({npcId:'zara',message:'Salut',playerLook:'aurora'});
 assert.match(context,/actuellement une tenue locale/);
 assert.doesNotMatch(context,/porte une tenue de son époque/);
 const later=getDemoDialogue({npcId:'sora',message:'Je viens du passé.',playerLook:'aurora'});
 assert.doesNotMatch(later.reply,/tes vêtements|ta tenue/);
});

test('old job wording gets specific reactions without erasing Axel’s actual job',()=>{
 const message='Je cherche un mécanicien automobile.';
 const talk=(npcId)=>getDemoDialogue({npcId,message,playerLook:'aurora'});
 assert.equal(talk('axel').topic,'archaic_language');
 assert.match(talk('axel').reply,/rails suspendus/);
 assert.notEqual(talk('enzo').reply,talk('oscar').reply);
 assert.equal(talk('oscar').perception.hasHeardPastClaim,false);
});
