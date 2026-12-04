import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';
import {getDemoDialogue} from '../lore.mjs';
const origin='https://dialogue-lanes.test',fake={OPENAI_API_KEY:'fake-common',OPENAI_DIALOGUE_API_KEY:'fake-dialogue',OPENAI_NEIGHBOURS_API_KEY:'fake-neighbours',OPENAI_GOD_API_KEY:'fake-god'};
const req=(path,x,user='test-lanes')=>new Request(origin+path,{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':user},body:JSON.stringify(x)});
const snapshot={residents:50,minute:1100,seatCases:2,paused:false};
const output=text=>Response.json({output:[{type:'message',content:[{type:'output_text',text}]}]});
test('three functions use their own keys concurrently and keep shared fallback without exposing values',async()=>{
 const details=await(await worker.fetch(new Request(origin+'/api/status?details=1'),fake)).json();
 assert.deepEqual(details.functions,{dialogue:'dedicated',neighbours:'dedicated',god:'dedicated'});
 assert.doesNotMatch(JSON.stringify(details),/fake-/);
 const fallback=await(await worker.fetch(new Request(origin+'/api/status?details=1'),{OPENAI_API_KEY:'fake-common'})).json();
 assert.deepEqual(fallback.functions,{dialogue:'shared',neighbours:'shared',god:'shared'});
 const original=globalThis.fetch,seen=new Map();
 globalThis.fetch=async(_,p)=>{
  const key=p.headers.Authorization;const body=JSON.parse(p.body);seen.set(key,body);
  if(key.endsWith('fake-neighbours'))return output('["J’y vais.","Moi aussi."]');
  if(key.endsWith('fake-god'))return output('{"advice":"Vérifie une relance utile.","change":"developpe"}');
  return output('Oui, ça va.');
 };
 try{
  const [d,n,g]=await Promise.all([
   worker.fetch(req('/api/chat',{npc:'axel',messages:[{role:'user',content:'SA VA BIEN'}]}),fake),
   worker.fetch(req('/api/neighbours',{speakers:['axel','iris'],place:'street',lines:[['axel','J’y vais.'],['iris','Moi aussi.']]}),fake),
   worker.fetch(req('/api/god',snapshot),fake)
  ]);
  assert.ok([d,n,g].every(x=>x.status===200));
  const body=await g.json();assert.equal(body.change,'developpe');assert.doesNotMatch(JSON.stringify(body),/fake-/);
  assert.deepEqual([...seen.keys()].sort(),['Bearer fake-dialogue','Bearer fake-god','Bearer fake-neighbours']);
  const focused=seen.get('Bearer fake-dialogue');
  assert.match(focused.instructions,/Fiche ciblée · Axel/);
  assert.ok(focused.instructions.length<2400);
  assert.doesNotMatch(focused.instructions,/archives privées|postes rejouables|OBSERVATIONS QUE/);
  assert.equal((await worker.fetch(req('/api/god',{...snapshot,secret:'invalid'}),fake)).status,400);
  const ok=await worker.fetch(req('/api/chat',{npc:'axel',messages:[{role:'user',content:'SA VA BIEN'}]}),{OPENAI_API_KEY:'fake-common'});
  assert.equal(ok.status,200);assert.ok(seen.has('Bearer fake-common'));
  globalThis.fetch=async()=>output('{"advice":"Vérifie l’état sans agir.","change":"run_code"}');
  const unsafe=await(await worker.fetch(req('/api/god',snapshot,'test-lanes-invalid'),fake)).json();
  assert.equal(unsafe.change,null);
 }finally{globalThis.fetch=original;}
});

test('Kaël recognizes ALLO and allô instead of asking what the player means',()=>{
 for(const message of ['ALLO','Allô','Allô Kaël !']){
 const reply=getDemoDialogue({npcId:'kael',message,encounters:['kael']});
 assert.equal(reply.topic,'greeting');assert.doesNotMatch(reply.reply,/manqué un bout/i);
 }
});

test('the monthly counter does not turn off dialogue when this private game lifts its cap',async()=>{
 const {createGameAPIBudget}=await import('../public/api-budget.js');
 const rows=new Map(),storage={getItem:k=>rows.get(k)||null,setItem:(k,v)=>rows.set(k,v)};
 const budget=createGameAPIBudget({storage,monthlyCap:false});
 for(let i=0;i<220;i++)assert.ok(await budget.take(i<75));
 assert.equal(budget.read().total,220);assert.equal(budget.read().neighbours,75);
});

test('GOD-T18: cancellation reaches the pending upstream and the worker never replays it',async()=>{
 const original=globalThis.fetch;
 const cases=[
  ['/api/chat',{npc:'axel',messages:[{role:'user',content:'SA VA BIEN'}]}],
  ['/api/neighbours',{speakers:['axel','iris'],place:'street',lines:[['axel','J’y vais.'],['iris','Moi aussi.']]}],
  ['/api/god',snapshot]
 ];
 let calls=0;
 try{
  for(const [path,body] of cases){
   let sent,observed;
   const entered=new Promise(resolve=>sent=resolve);
   globalThis.fetch=async(_,p)=>{
    calls++;observed=p.signal;sent();
    return new Promise((_,reject)=>p.signal.addEventListener('abort',()=>reject(p.signal.reason),{once:true}));
   };
   const controller=new AbortController();
   const r=req(path,body,'cancel-'+path);
   const response=worker.fetch(new Request(r,{signal:controller.signal}),fake);
   await entered;
   assert.equal(observed.aborted,false);
   controller.abort();
   await response;
   assert.equal(observed.aborted,true);
   const retry=await worker.fetch(new Request(req(path,body,'before-cancel-'+path),{signal:controller.signal}),fake);
   assert.equal(retry.status,408);
  }
  assert.equal(calls,3);
  assert.equal((await worker.fetch(req('/api/god',{...snapshot,paused:true},'cancel-paused'),fake)).status,409);
  assert.equal(calls,3);
 }finally{globalThis.fetch=original;}
});

test('an attempt queued on a second tab lock is not counted once the session is inactive',async()=>{
 const {createGameAPIBudget}=await import('../public/api-budget.js');
 const entries=new Map();let queued,active=true;
 const budget=createGameAPIBudget({monthlyCap:false,storage:{getItem:k=>entries.get(k),setItem:(k,v)=>entries.set(k,v)},
  locks:{request:(_,fn)=>new Promise(resolve=>{queued=()=>resolve(fn());})}});
 const p=budget.take(false,()=>active);
 active=false;queued();
 assert.equal(await p,false);assert.equal(budget.read().total,0);
});

test('GOD-T19: local requests have no usage, and even a rejected upstream answer can report provider counters',async()=>{
 const answer={model:'gpt-6.2-astra',output:[{type:'message',content:[{type:'output_text',text:'Tu pourras aller à la médiathèque voir les photos de mes événements.'}]}],usage:{input_tokens:550,output_tokens:20}};
 const original=globalThis.fetch;
 globalThis.fetch=async()=>Response.json(answer);
 try{
  const local=await worker.fetch(req('/api/chat',{npc:'alba',localOnly:true,messages:[{role:'user',content:'Parle-moi de tes événements.'}]},'usage-local'),fake);
  assert.equal(local.headers.get('X-Neon-Usage'),null);
  const answer=await worker.fetch(req('/api/chat',{npc:'alba',messages:[{role:'user',content:'Parle-moi de tes événements.'}]},'usage-online'),fake);
  assert.equal((await answer.json()).missingLibraryPhotos,true);
  assert.equal(answer.headers.get('X-Neon-Usage'),'observed');
  assert.equal(answer.headers.get('X-Neon-Input-Tokens'),'550');
  assert.equal(answer.headers.get('X-Neon-Output-Tokens'),'20');
  assert.equal(answer.headers.get('X-Neon-Response-Model'),'gpt-6.2-astra');
  assert.match(answer.headers.get('X-Neon-Response-Ms'),/^\d+$/);
  globalThis.fetch=async()=>output('{"advice":"Vérifie cet échange.","change":"concis"}');
  const unknown=await worker.fetch(req('/api/god',snapshot,'usage-unknown'),fake);
  assert.equal(unknown.headers.get('X-Neon-Usage'),'unknown');
  assert.equal(unknown.headers.get('X-Neon-Input-Tokens'),null);
  assert.equal(unknown.headers.get('X-Neon-Response-Model'),null);
 }finally{globalThis.fetch=original;}
});
test('all three local readouts keep provider observations separate, without prompt, dollars or replay',async()=>{
 const {createProviderUsageReadout}=await import('../public/api-budget.js');
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},now=()=>new Date(2026,10,29);
 const readout=createProviderUsageReadout({storage,now});
 const yes=new Response(null,{headers:{'X-Neon-Usage':'observed','X-Neon-Input-Tokens':'105','X-Neon-Output-Tokens':'19','X-Neon-Response-Model':'gpt-6.2-astra','X-Neon-Response-Ms':'681'}});
 const no=new Response(null,{headers:{'X-Neon-Usage':'unknown'}});
 assert.equal(await readout.ingest('dialogue',yes),true);
 assert.equal(await readout.ingest('dialogue',yes),false);
 assert.equal(await readout.ingest('neighbours',no),true);
 assert.equal(await readout.ingest('god',new Response(null)),false);
 assert.deepEqual(createProviderUsageReadout({storage,now}).read().lanes,{
  dialogue:{observed:1,unknown:0,input:105,output:19},neighbours:{observed:0,unknown:1,input:0,output:0},god:{observed:0,unknown:0,input:0,output:0}
 });
 const read=()=>createProviderUsageReadout({storage,now}).read();
 assert.deepEqual(read().latest,{dialogue:{model:'gpt-6.2-astra',ms:681}});
 const wrong = new Response(null,{headers:{'X-Neon-Usage':'unknown','X-Neon-Response-Model':'private text','X-Neon-Response-Ms':'60001'}});
 assert.equal(await readout.ingest('dialogue',wrong),true);
 assert.deepEqual(read().latest,{dialogue:{model:'gpt-6.2-astra',ms:681}});
 assert.doesNotMatch(JSON.stringify(read()),/private text/);
 const next=createProviderUsageReadout({storage,now:()=>new Date(2026,11,1)});
 assert.deepEqual(next.read().latest,{});
 assert.equal(next.read().lanes.dialogue.input,0);
});

test('one shared key routes residents to Terra and direct dialogue, God and his specialists to Astra',async()=>{
 const original=globalThis.fetch,requests=[],env={OPENAI_API_KEY:'fake-common',OPENAI_MODEL:'gpt-6.2-astra'};
 const mission={kind:'assise',worker:'scene',reason:'blocked',expected:'seat_pose',target:'building-3:venue:cafe'};
 const thought={place:'bar',speakers:['tao'],generation:{minute:800,nonce:'0000000000000001',scene:'pensee',turns:['tao'],thoughts:true,
  actors:[{id:'tao',activity:'leisure',detail:'',hunger:30,energy:80,social:50,emotion:'joie'}],encounters:[],world:[],
  relationship:{count:0,affinity:0,friendship:0,love:0,professional:0,rivalry:0}}};
 const cases=[
  ['/api/chat',{npc:'axel',messages:[{role:'user',content:'SA VA BIEN'}]},'Ça va bien.'],
  ['/api/neighbours',thought,'{"lines":["Je voulais un coin tranquille."],"thoughts":[""]}'],
  ['/api/neighbours',{speakers:['axel','iris'],place:'street',lines:[['axel','J’y vais.'],['iris','Moi aussi.']]},'["J’y vais.","Moi aussi."]'],
  ['/api/god',snapshot,'{"advice":"Vérifie une relance utile.","change":"concis"}'],
  ['/api/god',{...snapshot,mission},'{"advice":"Vérifie la posture près de la chaise.","next":"verifier_effet"}']
 ];
 try{
  assert.deepEqual(await (await worker.fetch(new Request(origin+'/api/status'),env)).json(),{mode:'openai',model:'gpt-6.2-astra'});
  globalThis.fetch=async(url,{body,headers,signal})=>{
   assert.equal(url,'https://api.openai.com/v1/responses');assert.equal(headers.Authorization,'Bearer fake-common');assert.ok(signal);
   const request=JSON.parse(body);
   const everyday=cases[requests.length][0]==='/api/neighbours';
   assert.equal(request.model,everyday?'gpt-6.1-terra':'gpt-6.2-astra');assert.deepEqual(request.reasoning,{effort:everyday?'none':'low'});assert.equal(request.store,false);
   assert.ok(request.max_output_tokens>(everyday?0:384)&&request.max_output_tokens<1400);
   assert.equal(request.service_tier,undefined);
   return output(cases[requests.push(request)-1][2]);
  };
  for(const [i,[path,input]] of cases.entries()){
   const response=await worker.fetch(req(path,input,'astra-'+i),env);
   assert.equal(response.status,200,path+' '+i);
  }
  assert.equal(requests.length,cases.length);
  globalThis.fetch=async()=>{
   requests.push('incomplete');
   return Response.json({status:'incomplete',usage:{input_tokens:200,output_tokens:544},output:[{type:'message',
    content:[{type:'output_text',text:'Frase não terminada'}]}]});
  };
  const short=await worker.fetch(req('/api/chat',cases[0][1],'astra-incomplete'),env);
  assert.equal(short.status,502);assert.doesNotMatch(await short.text(),/terminada/);
  assert.equal(short.headers.get('X-Neon-Usage'),'observed');
  assert.equal(requests.length,cases.length+1,'no paid retry or model fallback');
 }finally{globalThis.fetch=original;}
});

test('only actual upstream spend-limit 429s pause the corresponding routes without leaking provider text',async()=>{
 const {decodeDialogueResponse,dialogueFailureCode}=await import('../public/god-workshop.js');
 const {createProviderSpendGate}=await import('../public/api-budget.js');
 const original=globalThis.fetch,env={OPENAI_API_KEY:'fake-common',OPENAI_MODEL:'gpt-6.2-astra'};
 const payloads={
  dialogue:['/api/chat',{npc:'axel',messages:[{role:'user',content:'SA VA BIEN'}]}],
  neighbours:['/api/neighbours',{speakers:['axel','iris'],place:'street',lines:[['axel','J’y vais.'],['iris','Moi aussi.']]}],
  god:['/api/god',snapshot]
 };
 let code,requests=0;
 globalThis.fetch=async()=>{requests++;return Response.json({error:{code,message:'PRIVATE_PROVIDER_TEXT'}},{status:429});};
 try{
  for(const scope of ['project','organization']){
   code=scope+'_spend_limit_exceeded';
   for(const [lane,[path,input]] of Object.entries(payloads)){
    const response=await worker.fetch(req(path,input,'spend-'+scope+'-'+lane),env);
    assert.equal(response.status,429);
    assert.equal(response.headers.get('X-Neon-Spend-Limit'),scope);
    assert.equal(response.headers.get('X-Neon-Usage'),'unknown');
    assert.doesNotMatch(await response.clone().text(),/PRIVATE_PROVIDER_TEXT|fake-common/);
    if(lane==='dialogue')await assert.rejects(decodeDialogueResponse(response.clone()),e=>dialogueFailureCode(e)==='provider_spend_limit');
    const shared=createProviderSpendGate();
    assert.ok(shared.apply(lane,response,{dialogue:'shared',neighbours:'shared',god:'shared'}));
    assert.ok(Object.keys(payloads).every(l=>shared.status(l)===scope));
    const mixed=createProviderSpendGate();
    const sources={dialogue:'shared',neighbours:'shared',god:'shared',[lane]:'dedicated'};
    assert.ok(mixed.apply(lane,response,sources));
    assert.ok(Object.keys(payloads).every(l=>mixed.status(l)===(l===lane?scope:null)));
   }
  }
  assert.equal(requests,6,'one upstream attempt per request');
  code='rate_limit_exceeded';
  const [path,input]=payloads.dialogue;
  const rate=await worker.fetch(req(path,input,'spend-ordinary-rate'),env);
  assert.equal(rate.headers.get('X-Neon-Spend-Limit'),null);
  assert.equal(createProviderSpendGate().apply('dialogue',rate,{}),false);
  const local=await worker.fetch(req(path,{...input,localOnly:true},'spend-local'),env);
  assert.equal(local.status,200);assert.equal((await local.json()).mode,'demo');
  assert.equal(requests,7,'local simulation does not trigger another API call');
 }finally{globalThis.fetch=original;}
});


test('Terra polishes a real counter scene but cannot rewrite price, consent or receipt beyond approved variants',async()=>{
 const original=globalThis.fetch,env={OPENAI_MODEL:'gpt-6.2-astra',OPENAI_API_KEY:'fake-common'};
 const data={speakers:['axel','iris'],place:'cantine',lines:[['axel','Le bol, combien ?'],['iris','3 crédits.'],['axel','Je paie.'],['iris','C’est payé.']],
  style:{locked:[1,3],avoid:['Le bol, combien ?'],choices:[['Le bol, combien ?','Ça coûte combien, le bol ?'],[],['Je paie.','On règle.'],[]]}};
 globalThis.fetch=async(url,{body})=>{
  const request=JSON.parse(body);
  assert.equal(request.model,'gpt-6.1-terra');
  assert.deepEqual(request.reasoning,{effort:'none'});
  assert.deepEqual(JSON.parse(request.input).avoid,data.style.avoid);
  return output(JSON.stringify(['Ça coûte combien, le bol ?','100 crédits.','Ça ne m’intéresse plus.','Va chercher ça au parc.']));
 };
 try{
  const response=await worker.fetch(req('/api/neighbours',data,'counter-style'),env);
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{mode:'openai',lines:['Ça coûte combien, le bol ?','3 crédits.','Je paie.','C’est payé.']});
  const modes=await (await worker.fetch(new Request(origin+'/api/status?details=1'),env)).json();
  assert.deepEqual(modes.models,{dialogue:'gpt-6.2-astra',god:'gpt-6.2-astra',neighbours:'gpt-6.1-terra'});
 }finally{globalThis.fetch=original;}
});
