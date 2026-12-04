import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';
import {characters} from '../characters.mjs';
import {getDemoDialogue,isLocalSocialTurn} from '../lore.mjs';

const example=['POURQUOI','TU EST MIGNION ET GENTIL TU EST UN BONMNE PERSONNE','TU COMPEND PAS','TU EST UN  BONNE PERSONNE','QUE CE QUE TU NE COMPREND PAS'];
const expected=['clarification','compliment','clarification','compliment','clarification'];
const old='Là, je ne te suis pas.';
const msg=(role,content)=>({role,content});
const generic=/dire autrement|pas bien compris|ne te suis pas/i;
test('reported five-turn exchange responds immediately and exits the old loop',()=>{
 const history=[msg('assistant',old)],replies=[];
 for(const [i,message] of example.entries()){
  const r=getDemoDialogue({npcId:'iris',message,history});
  assert.equal(r.topic,expected[i]);assert.doesNotMatch(r.reply,generic);
  assert.equal(r.clue,null);assert.deepEqual(r.discoveries,[]);
  assert.ok(isLocalSocialTurn({npcId:'iris',message,history}));
  history.push(msg('user',message),msg('assistant',r.reply));replies.push(r.reply);
 }
 assert.equal(new Set(replies).size,example.length);
 assert.match(replies[1],/merci/i);
 assert.match(replies[2],/compliment/i);
});
test('all 50 named residents understand the same typo-rich compliment in their own voice',()=>{
 const replies=characters.map(({id})=>getDemoDialogue({npcId:id,message:example[1]}));
 assert.equal(replies.length,50);assert.equal(new Set(replies.map(r=>r.reply)).size,50);
 assert.ok(replies.every(r=>r.topic==='compliment'&&/merci/i.test(r.reply)));
 assert.equal(getDemoDialogue({npcId:'iris',message:'T’es vraiment mignionne et gentile.'}).topic,'compliment');
 assert.equal(getDemoDialogue({npcId:'iris',message:'Tu es mignonne et où sommes-nous ?'}).topic,'place');
 for(const message of ['Tu n’es pas gentil','Est-ce que tu es gentil ?','Mon voisin est gentil','Tu es gentil ? Et qu’est-ce que tu penses des robots ?']){
  assert.equal(isLocalSocialTurn({npcId:'iris',message}),false);
 }
});
test('repair recognizes a missed compliment in an old transcript but never borrows a different resident’s line',()=>{
 const history=[msg('user',example[1]),msg('assistant','Tu peux le dire autrement ?')];
 assert.match(getDemoDialogue({npcId:'iris',message:example[4],history}).reply,/J’avais mal compris.*compliment/);
 const other=history.map(row=>({...row,npcId:'ada'}));
 assert.doesNotMatch(getDemoDialogue({npcId:'iris',message:example[4],history:other}).reply,/compliment/);
 assert.equal(isLocalSocialTurn({npcId:'iris',message:'pourquoi',history:other}),false);
});
test('the chat uses the configured key for compliments and clarifications only when opted in',async()=>{
 const savedFetch=globalThis.fetch;let outbound=0;
 globalThis.fetch=async(_,request)=>{
  outbound++;
  const params=JSON.parse(request.body);
  assert.match(params.instructions,/Sens repéré par le jeu/);
  assert.equal(params.store,false);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Merci, ça me fait vraiment plaisir.'}]}]});
 };
 const origin='https://social-clarity.test';
 const send=(messages,localOnly)=>worker.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{
  origin,'content-type':'application/json','oai-authenticated-user-id':'social-clarity-integration','cf-connecting-ip':'social-clarity-integration'
 },body:JSON.stringify({npc:'iris',messages,localOnly})}),{OPENAI_API_KEY:'FAKE_TEST_ONLY'});
 try{
  for(const line of [example[1],'T’es belle.']){
   const local=await send([msg('user',line)],true);assert.equal(local.status,200);
   assert.equal((await local.json()).mode,'demo');assert.equal(outbound,line===example[1]?0:1);
   const ai=await send([msg('user',line)],false);assert.equal(ai.status,200);
   const got=await ai.json();assert.equal(got.mode,'openai');assert.equal(got.invitation.status,'none');assert.equal(got.clue,null);
  }
  const repair=await send([msg('user',example[1]),msg('assistant',old),msg('user','POURQUOI')],false);
  assert.equal((await repair.json()).mode,'openai');assert.equal(outbound,3);
  globalThis.fetch=async()=>Response.json({example:'unavailable'},{status:503});
  const fallback=await(await send([msg('user','T’es belle.')],false)).json();
  assert.equal(fallback.mode,'demo');assert.equal(fallback.fallback,'openai_unavailable');assert.match(fallback.reply,/merci/i);
 }finally{globalThis.fetch=savedFetch;}
});

test('appearance compliments work without forcing romance or sending a model request',()=>{
 for(const message of ['T’es belle.','Tu est belle','Je te trouve jolie !','Je trouve que t’es belle.']){
  const data=getDemoDialogue({npcId:'iris',message});
  assert.equal(data.topic,'compliment');assert.match(data.reply,/merci/i);assert.deepEqual(data.reveals,[]);
 }
 assert.equal(isLocalSocialTurn({npcId:'iris',message:'T’es belle, mais où est la gare ?'}),false);
});

test('the actual game status keeps OpenAI connected after a local reply and still honors the toggle',async()=>{
 const fs=await import('node:fs/promises'),src=await fs.readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const implementation=src.slice(src.indexOf('function updateMode('),src.indexOf("fetch('/api/status?details=1')"));
 const fields=new Map(),$=k=>{if(!fields.has(k))fields.set(k,{});return fields.get(k);};
 const env=new Function('$','let apiAvailable=true,mode;'+implementation+';return {updateMode,setAvailable:value=>apiAvailable=value};')($);
 $('#gameUseOpenAI').checked=true;
 env.updateMode('demo');
 assert.match($('#mode').innerHTML,/OPENAI CONNECTÉ/);
 assert.match($('#chatMode').textContent,/LOCALE/);
 env.updateMode('openai');
 assert.match($('#chatMode').textContent,/DERNIÈRE RÉPONSE · OPENAI/);
 $('#gameUseOpenAI').checked=false;
 env.updateMode();
 assert.match($('#mode').innerHTML,/OPENAI DÉSACTIVÉ/);
 env.setAvailable(false);
 env.updateMode();
 assert.match($('#mode').innerHTML,/OPENAI NON DISPONIBLE/);
});
