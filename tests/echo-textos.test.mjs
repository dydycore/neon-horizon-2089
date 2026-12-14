import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCityTexts,validateCityTexts} from '../public/city-texts.js';
import worker from '../server.mjs';
test('Écho is an independent local recipient with persisted chat and no phone number or character slot',()=>{
 const known=id=>id==='iris';
 const s=createCityTexts(null,{known});
 assert.equal(s.send({npcId:'echo',text:'Où boire de l’eau?',minute:600}).ok,true);
 assert.equal(s.send({npcId:'iris',text:'Salut',minute:600}).ok,false);
 assert.equal(s.leaveDoorbell({npcId:'echo',minute:600,text:'Salut',atBell:true}).ok,false);
 assert.equal(s.notify({npcId:'echo',text:'Salut',minute:601,key:'commande:1'}),false);
 assert.equal(s.tick({open:true,minute:601,availability:()=>true}).length,0);
 assert.equal(validateCityTexts(s.snapshot(),known),true);
 const restored=createCityTexts(s.snapshot(),{known});
 const r=restored.tick({open:true,minute:602,availability:id=>id==='echo',reply:({text})=>text.includes('eau')?'La citerne est vide. Le Refuge a de l’eau.':null});
 assert.equal(r[0].npcId,'echo');assert.match(r[0].text,/Refuge/);
 assert.equal(restored.threads()[0].number,null);assert.equal(restored.unread('echo'),1);
 assert.equal(restored.tick({open:true,minute:603,availability:()=>true}).length,0);
 assert.equal(restored.recordEchoDeep({text:'Quel compromis?',answer:'Je garderais une réserve de secours.',minute:603}),true);
 assert.equal(restored.recordEchoDeep({text:'Quel compromis?',answer:'password: fake-credential',minute:603}),false);
 assert.equal(validateCityTexts(restored.snapshot(),known),true);
});
test('explicit advanced lane uses its dedicated configured model in a mocked test, never a shared key',async()=>{
 const origin='https://echo.test',req=(question,extra={})=>new Request(origin+'/api/echo',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'echo-test',...extra},body:JSON.stringify({question})});
 const env={OPENAI_ECHO_API_KEY:'fake-echo',OPENAI_ECHO_MODEL:'gpt-6.2-astra',OPENAI_API_KEY:'fake-shared'};
 const old=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,init)=>{
  calls.push({url,key:init.headers.Authorization,data:JSON.parse(init.body)});
  return Response.json({model:'gpt-6.2-astra',status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Garde le Refuge indépendant du réseau.'}]}]});
 };
 try{
  assert.equal((await worker.fetch(req('Une suggestion?'),{OPENAI_API_KEY:'fake-shared'})).status,409);
  assert.equal((await worker.fetch(req('Une suggestion?',{origin:'https://other.test'}),env)).status,403);
  assert.equal((await worker.fetch(req('password: fake-credential'),env)).status,400);
  assert.equal(calls.length,0);
  const out=await worker.fetch(req('Comment aider pendant une pénurie?'),env);
  assert.equal(out.status,200);assert.equal((await out.json()).mode,'openai');
  assert.equal(calls.length,1);assert.equal(calls[0].key,'Bearer fake-echo');
  assert.equal(calls[0].data.model,'gpt-6.2-astra');assert.equal(calls[0].data.store,false);
  assert.equal(calls[0].data.input,'Comment aider pendant une pénurie?');assert.ok(!('tools' in calls[0].data));
 }finally{globalThis.fetch=old;}
});
test('the phone offers Écho in Textos and only an explicit extra button can call the model',()=>{
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(game,/new Set\(\['echo',\.\.\.contacts/);
 assert.match(game,/if\(npcId==='echo'\)return echoTextReply\(text\)/);
 assert.match(game,/Réponse approfondie avec OpenAI[\s\S]{0,1100}fetch\('\/api\/echo'/);
 assert.match(game,/Écrire à Écho dans Textos',\(\)=>openCityPhone\('texts','echo'\)/);
});

test('Écho may state her civic AI identity, but cannot reveal the game in Textos or after reload',()=>{
 const s=createCityTexts();
 assert.equal(s.recordEchoDeep({text:'Qui es-tu ?',answer:'Je suis une intelligence artificielle qui aide les services d’Aurora.',minute:606}),true);
 assert.equal(s.recordEchoDeep({text:'Où sommes-nous ?',answer:'Je vis dans un jeu vidéo.',minute:607}),false);
 assert.equal(s.recordEchoDeep({text:'Où sommes-nous ?',answer:'Aurora is a video game.',minute:608}),false);
 const restored=createCityTexts(s.snapshot());
 assert.match(restored.thread('echo').at(-1).text,/intelligence artificielle/);
 const resident=createCityTexts(null,{hasContact:()=>true});
 resident.send({npcId:'finn',text:'Qui es-tu ?',minute:606});
 const out=resident.tick({open:true,minute:608,availability:()=>true,reply:()=> 'Je suis une intelligence artificielle.'});
 assert.doesNotMatch(out[0].text,/intelligence artificielle/);
});
test('Écho’s configured model can answer as a civic AI but not name Aurora as a simulation',async t=>{
 const origin='https://echo.test';
 const request=()=>new Request(origin+'/api/echo',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'echo-identity'},body:JSON.stringify({question:'Qui es-tu ?'})});
 const env={OPENAI_ECHO_API_KEY:'TEST_ONLY',OPENAI_ECHO_MODEL:'gpt-6.2-astra'};
 let reply='Je suis une IA civique à Aurora.', instructions;
 t.mock.method(globalThis,'fetch',async (_url, options)=>{
  instructions=JSON.parse(options.body).instructions;
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:reply}]}]});
 });
 assert.equal((await(await worker.fetch(request(),env)).json()).answer,reply);
 assert.match(instructions,/Tu ignores qu’Aurora est un jeu/);
 reply='Aurora is a video game.';
 assert.equal((await worker.fetch(request(),env)).status,502);
});

test('the live Écho text reply observes deposits and checks the same opening as the payment terminal',async()=>{
 const {echoTopic,echoReply}=await import('../public/echo-interface.js');
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const source=game.slice(game.indexOf('function echoTextReply('),game.indexOf('function textReply('));
 let menu={ready:0,awaitingDeposit:true},checkoutOpen=true;
 const reply=new Function('ctx',`const {echoTopic,echoReply,getVenueServiceStatus,shopTerminalOpen,explore,life,cityWater,foodChain}=ctx;
  const cafeBeans=0,serviceCatalog={},npcs=[];`+source+'return echoTextReply;')({
  echoTopic,echoReply,life:{minute:710},cityWater:{view:()=>({})},
  explore:{residentLocations:()=>({})},getVenueServiceStatus:()=>({venueOpen:true}),
  shopTerminalOpen:(venue,minute)=>{assert.equal(venue,'cantine');assert.equal(minute,710);return checkoutOpen;},
  foodChain:{menu:()=>menu}
 });
 assert.match(reply('Il reste un repas à la Cantine ?'),/pas encore été déposé/);
 menu={ready:1};
 assert.match(reply('Et le repas maintenant ?'),/1 portion est prête au terminal/);
 checkoutOpen=false;
 assert.match(reply('Et le repas maintenant ?'),/Cantine est fermée/);
 assert.doesNotMatch(reply('Et le repas maintenant ?'),/prête au terminal/);

});
