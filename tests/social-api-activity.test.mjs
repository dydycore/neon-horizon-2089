import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createCitySocial,validateSocialSave} from '../public/city-social.js';
import {createGameAPIBudget,API_DIALOGUE_LIMITS} from '../public/api-budget.js';
import {createLifeSimulation} from '../simulation.mjs';
import {createCityDirector} from '../public/city-director.js';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
const at=(id)=>({...characters.find(n=>n.id===id),social:30,hunger:20,energy:70,toilet:15,plan:{kind:'leisure',place:'cafe'}});
test('authored couples exist and willing adults build affection over several distinct days',()=>{
 const all=characters.map(n=>at(n.id)),a=all.find(n=>n.id==='kael'),b=all.find(n=>n.id==='maya'),model=createCitySocial({residents:all});
 assert.ok(model.report('tao').links.some(x=>x.name==='Oscar'&&x.status==='En couple'));
 assert.match(model.report('ada').vision,/pause tranquille|à son rythme/);
 for(const d of [0,1,2,3])model.completed(a,b,{minute:d*1440+450});
 let scene=model.scene(a,b,{place:'cafe',minute:4*1440});
 assert.equal(scene.reward,'rendez-vous');
 b.hunger=99;model.completed(a,b,{minute:4*1440,reward:scene.reward});
 assert.equal(model.report('kael').links.find(x=>x.name==='Maya').status,'Amitié');
 b.hunger=20;scene=model.scene(a,b,{place:'cafe',minute:5*1440});
 model.completed(a,b,{minute:5*1440,reward:scene.reward});
 assert.equal(model.report('kael').links.find(x=>x.name==='Maya').status,'Se fréquentent');
 assert.equal(model.scene(a,b,{place:'cafe',minute:7*1440}).reward,'couple');
 model.completed(a,b,{minute:7*1440,reward:'couple'});
 assert.equal(model.report('maya').links.find(x=>x.name==='Kaël').status,'En couple');
 assert.equal(validateSocialSave(model.snapshot(),id=>characters.some(n=>n.id===id)),true);
 const again=createCitySocial({residents:all,saved:model.snapshot()});
 assert.deepEqual(again.report('maya').links,model.report('maya').links);
});
test('an actual paid meal earns a restaurant scene only when the other person is present and the purchase is fresh',()=>{
 const a={id:'iris',name:'Iris',credits:20,plan:{kind:'meal',key:'0:breakfast',place:'cafe'}};
 const b={id:'tao',name:'Tao',credits:20,plan:{kind:'work',key:'0:work',place:'cafe'}};
 const director=createCityDirector({residents:[a,b]});
 assert.equal(director.marketScene(a,b,{place:'cafe',minute:60}),null);
 assert.equal(director.consumeMeal(a,60),true);
 const reply=director.marketScene(a,b,{place:'cafe',minute:61});
 assert.equal(reply.reward,'transaction');assert.equal(reply.lines[1].speakerId,'tao');assert.match(reply.lines[1].text,/reçu/);
 b.walking=true;assert.equal(director.marketScene(a,b,{place:'cafe',minute:62}),null);
 b.walking=false;assert.equal(director.marketScene(a,b,{place:'cafe',minute:90}),null);
 assert.equal(a.credits,17,'words do not spend a second time');
});
test('the same browser quota survives reload, expires monthly and fails closed on write failure',async()=>{
 const memory=new Map();const storage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)};
 let date=new Date(2026,10,28);
 let budget=createGameAPIBudget({storage,now:()=>date});
 for(let i=0;i<API_DIALOGUE_LIMITS.neighbours;i++)assert.equal(await budget.take(true),true);
 budget=createGameAPIBudget({storage,now:()=>date});
 assert.equal(await budget.take(true),false);
 for(let i=0;i<API_DIALOGUE_LIMITS.total-API_DIALOGUE_LIMITS.neighbours;i++)assert.equal(await budget.take(false),true);
 assert.equal(await budget.take(false),false);
 date=new Date(2026,11,1);assert.equal(await budget.take(false),true);assert.equal(budget.read().total,1);
 assert.equal(await createGameAPIBudget({storage:{getItem:()=>null,setItem(){throw Error();}}}).take(true),false);
});
test('game production disables catch-up after close and does not send ambient API in hidden/QA state',()=>{
 const before=createLifeSimulation(characters,null,1000).snapshot(1000);
 const after=createLifeSimulation(characters,before,600_000,{offlineCatchUp:false});
 assert.equal(after.minute,before.minute);assert.equal(after.offlineMinutes,0);
 assert.match(game,/offlineCatchUp:false/);
 assert.doesNotMatch(game,/life\.advance\([^)]*offline:true/);
 assert.match(game,/if\(qaMode\|\|!started\|\|!worldSession\.owned\|\|!apiAvailable.*document\.hidden/);
 assert.match(game,/if\(document.hidden\)\{stopSessionAI\(\);if\(started\)saveLife\(\)/);
});

test('server enriches an authorized scene without storing it, and priced calls are skipped in local mode',async()=>{
 const {default:worker}=await import('../server.mjs'),old=globalThis.fetch,calls=[];
 const env={OPENAI_API_KEY:'fictional-test-key-at-rest'};
 const origin='https://game.social.test',send=(path,message,identity=true)=>worker.fetch(new Request(origin+path,{method:'POST',headers:{origin,'Content-Type':'application/json',...(identity?{'oai-authenticated-user-id':'social-test-actor'}:{})},body:JSON.stringify(message)}),env);
 const scene={speakers:['tao','oscar'],lines:[['tao','Je garde le pain.'],['oscar','Je prends la dernière part.']],place:'cantine'};
 globalThis.fetch=async(url,opts)=>{calls.push(JSON.parse(opts.body));return new Response(JSON.stringify({output:[{type:'message',content:[{type:'output_text',text:'["Je garde le pain.","Je prends la dernière part."]'}]}]}),{status:200});};
 try{
  assert.equal((await send('/api/neighbours',scene,false)).status,401);
  assert.equal((await send('/api/neighbours',{...scene,place:'private'})).status,400);
  assert.equal(calls.length,0);
  const r=await send('/api/neighbours',scene);
  assert.equal(r.status,200);assert.deepEqual((await r.json()).lines,['Je garde le pain.','Je prends la dernière part.']);
  assert.equal(calls.length,1);assert.equal(calls[0].store,false);assert.equal(calls[0].max_output_tokens,180);
  const cast=JSON.parse(calls[0].input).cast;assert.ok(cast.every(p=>p.voix));assert.notEqual(cast[0].voix,cast[1].voix);
  assert.doesNotMatch(JSON.stringify(calls[0]),/fictional-test-key|private player history/);
  const manual=await send('/api/chat',{npc:'tao',messages:[{role:'user',content:'Je suis où ?'}],localOnly:true});
  assert.equal((await manual.json()).mode,'demo');assert.equal(calls.length,1);
 }finally{globalThis.fetch=old;}
});

test('ordinary NPC exchange can style more than three spoken turns in a single bounded request',async()=>{
 const {default:worker}=await import('../server.mjs'),old=globalThis.fetch,origin='https://game.social-long.test';
 const lines=Array.from({length:8},(_,i)=>[i%2?'oscar':'tao','La phrase du tour '+String(i+1)+'.']);
 const send=xs=>worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',headers:{origin,
 'content-type':'application/json','oai-authenticated-user-id':'social-long-test'},body:JSON.stringify({speakers:['tao','oscar'],lines:xs,place:'cantine'})}),{OPENAI_API_KEY:'fictional-long-test-key'});
 let calls=0;
 globalThis.fetch=async(_,options)=>{
  const p=JSON.parse(options.body);calls++;
  assert.equal(p.store,false);assert.match(p.instructions,/Garde exactement le même sens/);
  assert.equal(JSON.parse(p.input).lines.length,8);assert.ok(p.max_output_tokens<=520);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(lines.map(l=>l[1]))}]}]});
 };
 try{
  assert.equal((await send([...lines,...lines])).status,400);
  const r=await send(lines);assert.equal(r.status,200);assert.equal((await r.json()).lines.length,8);assert.equal(calls,1);
 }finally{globalThis.fetch=old;}
});

test('an original scene uses the neighbours key with context, not scripted dialogue, and a fresh scene can vary',async()=>{
 const {default:worker}=await import('../server.mjs'),old=globalThis.fetch,origin='https://game.fresh-scene.test',calls=[];
 const speakers=['tao','oscar','iris'],turns=['tao','oscar','iris','tao'];
 const payload={place:'cantine',speakers,generation:{nonce:'a123456789012345',minute:800,scene:'groupe',turns,
  actors:speakers.map(id=>({id,activity:'meal',detail:'',hunger:33,energy:42,social:60,emotion:'joie'})),
  relationship:{count:2,affinity:3,friendship:35,love:0,professional:14,rivalry:3},encounters:[{place:'cantine',minute:770}]}};
 const post=(body,user='fresh-scene')=>worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':user},body:JSON.stringify(body)}),{OPENAI_NEIGHBOURS_API_KEY:'synthetic-special'});
 globalThis.fetch=async(_,o)=>{
  assert.equal(o.headers.Authorization,'Bearer synthetic-special');
  const b=JSON.parse(o.body),input=JSON.parse(b.input);calls.push(input);
  assert.equal(b.store,false);assert.match(b.instructions,/Crée des paroles nouvelles/);
  assert.equal(Object.hasOwn(input,'lines'),false);assert.ok(input.cast.every(p=>p.voix&&p.but));
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify([input.nonce.startsWith('a')?'On mange près de la fenêtre ?':'Tu entends la pluie sur la vitre ?', 'Je vais finir mon bol ici.', 'La chaleur fait du bien.', 'Je reste une minute aussi.'])}]}]});
 };
 try {
  assert.equal((await post({...payload,lines:[]})).status,400);
  const first=await (await post(payload)).json();
  const second=await (await post({...payload,generation:{...payload.generation,nonce:'b123456789012345'}})).json();
  assert.equal(first.mode,'openai');assert.equal(second.mode,'openai');assert.notEqual(first.lines[0],second.lines[0]);
  assert.deepEqual(calls.map(c=>c.turns),[turns,turns]);
 } finally {globalThis.fetch=old;}
});
