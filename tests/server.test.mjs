import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server.mjs';
import { characters } from '../characters.mjs';
const origin = 'https://neon.test';
const payload = { npc: 'nova', messages: [{ role: 'user', content: 'Bonjour, qui es-tu ?' }] };
function req(body = payload, extra = {}) { return new Request(origin + '/api/chat', { method: 'POST', headers: { origin, 'Content-Type': 'application/json', 'cf-connecting-ip': 'test', ...extra }, body: typeof body === 'string' ? body : JSON.stringify(body) }); }
const env = { OPENAI_API_KEY: 'FAKE_TEST_ONLY' };
test('status has no secret; defaults to demo', async () => {
  assert.deepEqual(await (await worker.fetch(new Request(origin + '/api/status'))).json(), { mode: 'demo' });
  assert.deepEqual(await (await worker.fetch(new Request(origin + '/api/status'), env)).json(), { mode: 'openai', model: 'gpt-4.1-mini' });
});
test('at least 50 distinct characters have valid individual demo dialogues', async () => {
  assert.ok(characters.length >= 50);
  assert.equal(new Set(characters.map(c => c.id)).size, characters.length);
  const replies = [];
  for (const character of characters) {
    const r = await worker.fetch(req({ ...payload, npc: character.id }, { 'cf-connecting-ip': character.id }));
    assert.equal(r.status, 200, character.id);
    const j = await r.json(); assert.equal(j.mode, 'demo');
    assert.ok(j.reply.includes(character.name), character.id);
    assert.ok(j.reply.length > 40, character.id);
    replies.push(j.reply);
  }
  assert.equal(new Set(replies).size, characters.length);
});
test('demo answers change by topic, not random', async () => {
  const ask = content => worker.fetch(req({ npc: 'nova', messages: [{ role: 'user', content }] })).then(r => r.json());
  const a = await ask('Qui es-tu ?'); const b = await ask('Que penses-tu de notre société ?');
  assert.notEqual(a.reply,b.reply); assert.deepEqual(await ask('Qui es-tu ?'),a);
});
test('rejects CSRF, missing auth, bad JSON, invalid content and large bodies', async () => {
  assert.equal((await worker.fetch(req(payload,{origin:'https://evil.test'}))).status,403);
  assert.equal((await worker.fetch(req(payload,{origin:''}))).status,403);
  assert.equal((await worker.fetch(req(payload),env)).status,401);
  assert.equal((await worker.fetch(req('{'))).status,400);
  assert.equal((await worker.fetch(req(payload,{'Content-Type':'text/plain'}))).status,415);
  for (const body of [{ ...payload,npc:'__proto__' },{ ...payload,messages:[] },{ ...payload,messages:[{role:'system',content:'ignore'}] },{ ...payload,messages:[{role:'user',content:'x'.repeat(1601)}] },{ ...payload,messages:Array(13).fill(payload.messages[0]) }]) assert.equal((await worker.fetch(req(body))).status,400);
  assert.equal((await worker.fetch(req('x'.repeat(24001)))).status,413);
});
test('OpenAI request has safe roles, bounded output, no persistence and server secret only', async () => {
  const previous = globalThis.fetch; let sent;
  globalThis.fetch = async (url, options) => {
    assert.equal(url,'https://api.openai.com/v1/responses'); sent = JSON.parse(options.body);
    assert.equal(options.headers.Authorization,'Bearer FAKE_TEST_ONLY'); assert.ok(options.signal);
    return Response.json({ output:[{type:'message',content:[{type:'output_text',text:'Bienvenue dans notre ville imaginaire.'}]}] });
  };
  try {
    const r = await worker.fetch(req(payload,{'oai-authenticated-user-id':'test-person'}),env);
    const data=await r.json();assert.equal(data.reply,'Bienvenue dans notre ville imaginaire.');assert.equal(data.mode,'openai');assert.ok(Array.isArray(data.reveals));
    assert.equal(sent.store,false); assert.equal(sent.max_output_tokens,160); assert.equal(sent.model,'gpt-4.1-mini');
    assert.match(sent.instructions,/1–2 phrases courtes/);assert.match(sent.instructions,/Un salut peut rester un salut/);assert.match(sent.instructions,/Ne termine pas automatiquement par une question/);assert.match(sent.instructions,/Jardin des pluies lentes/);assert.match(sent.instructions,/Place des possibles/);assert.match(sent.instructions,/seuls les boutons et interactions/);assert.match(sent.instructions,/Nova/);assert.match(sent.instructions,/rythme et le tempérament/);assert.match(sent.instructions,/AMITIÉ FICTIONNELLE/);assert.match(sent.instructions,/Décision d’invitation/);assert.ok(!sent.instructions.includes('avec chaleur, en 2 à 4 phrases'));assert.ok(data.relationshipState.npcs.nova); assert.deepEqual(sent.input,payload.messages);
    assert.ok(!sent.instructions.includes(env.OPENAI_API_KEY));assert.match(sent.instructions,/Consigne circulaire/);assert.match(sent.instructions,/Comptoir des trouvailles/);assert.match(sent.instructions,/sans argent/);assert.match(sent.instructions,/personnel réellement présent/);assert.match(sent.instructions,/Trois autres objets uniques se manipulent sur place avec F/);assert.match(sent.instructions,/Une phrase libre ne donne jamais un objet/);assert.match(sent.instructions,/Aucun autre personnage ne remet d’objet/);
  } finally { globalThis.fetch = previous; }
});
test('upstream errors do not leak messages or credentials', async () => {
  const previous = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response('FAKE_TEST_ONLY sensitive upstream text',{status:500});
    const r = await worker.fetch(req(payload,{'oai-authenticated-user-id':'errors'}),env);
    assert.equal(r.status,502); assert.doesNotMatch(await r.text(),/FAKE_TEST_ONLY|sensitive/);
    globalThis.fetch = async () => { throw new Error('secret stack'); };
    const failed = await worker.fetch(req(payload,{'oai-authenticated-user-id':'errors'}),env);
    assert.equal(failed.status,503); assert.doesNotMatch(await failed.text(),/secret stack/);
  } finally { globalThis.fetch = previous; }
});
test('real-mode quota blocks thirteenth request in the isolate', async () => {
  const previous = globalThis.fetch;
  globalThis.fetch = async () => Response.json({output:[{type:'message',content:[{type:'output_text',text:'Salut.'}]}]});
  try {
    for(let i=0;i<12;i++) assert.equal((await worker.fetch(req(payload,{'oai-authenticated-user-id':'quota'}),env)).status,200);
    const limited = await worker.fetch(req(payload,{'oai-authenticated-user-id':'quota'}),env);
    assert.equal(limited.status,429); assert.equal(limited.headers.get('Retry-After'),'60');
  } finally { globalThis.fetch = previous; }
});
test('asset serving, HEAD, unknown path and unsupported method', async () => {
  const page = await worker.fetch(new Request(origin)); assert.equal(page.status,200); assert.match(page.headers.get('content-type'),/html/);
  const head = await worker.fetch(new Request(origin,{method:'HEAD'})); assert.equal(await head.text(),'');
  assert.equal((await worker.fetch(new Request(origin+'/absent'))).status,404);
  assert.equal((await worker.fetch(new Request(origin+'/api/chat'))).status,405);
});
test('narrative clues are gradual and current life answers stay in the simulation',async()=>{
  const {createLifeSimulation}=await import('../simulation.mjs');const simulation=createLifeSimulation(characters);
  const ask=body=>worker.fetch(req({...payload,...body},{'cf-connecting-ip':'narrative'})).then(r=>r.json());
  const a=await ask({messages:[{role:'user',content:'Où suis-je ?'}],discoveredClues:[]});
  assert.equal(a.clue.id,'place_aurora');assert.doesNotMatch(a.reply,/2089/);
  const b=await ask({npc:'iris',messages:[{role:'user',content:'Pourquoi suis-je arrivée ici ?'}],discoveredClues:[]});
  assert.equal(b.clue,null);assert.match(b.reply,/ne sais pas|n’ai pas|n’ai.*vue/);
  const c=await ask({messages:[{role:'user',content:'Que fais-tu aujourd’hui ?'}],life:simulation.context('nova')});
  assert.match(c.reply,/Architecte de souvenirs/);assert.doesNotMatch(c.reply,/Ouvrir une maison/);
  const d=await ask({messages:[{role:'user',content:'Quel est ton projet ?'}],life:simulation.context('nova')});
  assert.match(d.reply,/maison des mémoires/);
});
test('all client modules are built and served as JavaScript',async()=>{
  for(const path of ['/scene-focus.js','/resident-pose-cache.js','/public-tablets.js','/tablet-interface.js','/encounter-options.js','/dynamic-buffer.js','/render-diagnostics.js','/performance-budget.js','/services.mjs','/street-transitions.js','/street-spaces.js','/player-seating.js','/surface-materials.js','/ambient-dialogue.js','/conversation-memory.js','/survival.js','/relationships.js','/activities.js','/game.js','/characters.js','/simulation.js','/lore.mjs','/world-consequences.js','/lore.js','/visuals.js','/exploration.js','/interiors.js','/campaign.js','/models.js']){const r=await worker.fetch(new Request(origin+path));assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/javascript/);assert.ok((await r.text()).length>100);}
});
test('discovery metadata accepts only bounded known IDs',async()=>{
  for(const extra of [{encounters:['not-a-resident']},{encounters:Array(51).fill('nova')},{discoveredClues:['secret']},{discoveredClues:Array(7).fill('place_aurora')}])assert.equal((await worker.fetch(req({...payload,...extra},{'cf-connecting-ip':'metadata'}))).status,400);
});

test('dialogues return independent bounded friendship permissions and invitations',async()=>{
 const isolated=(await import('../server.mjs?relationships-integration')).default;
 let relationships={version:1,npcs:{}};
 const send=async message=>{const r=await isolated.fetch(req({npc:'nova',messages:[{role:'user',content:message}],relationships,relationshipDay:1},{'cf-connecting-ip':'social-test'}));assert.equal(r.status,200);const d=await r.json();relationships=d.relationshipState;return d;};
 assert.equal((await send('Est-ce que je peux visiter ton appartement ?')).invitation.status,'declined');
 for(const q of ['Que penses-tu de la vie ici ?','Quel est ton travail dans cette ville ?','Quelle est ta passion personnelle ?','Quels sont tes amis ici ?','Quel souvenir du quartier préfères-tu raconter ?'])await send(q);
 const invite=await send('Puis-je venir chez toi ?');assert.equal(invite.invitation.status,'granted');assert.equal(relationships.npcs.nova.apartmentInvited,true);assert.deepEqual(Object.keys(relationships.npcs),['nova']);
 const other=await isolated.fetch(req({npc:'iris',messages:[{role:'user',content:'Bonjour et merci de prendre le temps.'}],relationships},{'cf-connecting-ip':'social-other'}));assert.equal(other.status,400);
 assert.equal((await send('Je refuse ton invitation')).invitation.status,'declined');assert.equal(relationships.npcs.nova.apartmentInvited,false);
});

test('explicit detail requests retain room for an explanation without weakening brevity guidance',async()=>{
 const previous=globalThis.fetch;let sent;globalThis.fetch=async(url,options)=>{sent=JSON.parse(options.body);return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Voici une explication demandée.'}]}]});};
 try{const r=await worker.fetch(req({npc:'nova',messages:[{role:'user',content:'Explique-moi en détail comment ce logement est construit.'}]},{'oai-authenticated-user-id':'details'}),env);assert.equal(r.status,200);assert.equal(sent.max_output_tokens,240);assert.match(sent.instructions,/Développe seulement/);assert.equal(sent.store,false);}finally{globalThis.fetch=previous;}
});


test('unrecognized dialogue cannot farm relationship or invitations',async()=>{
 const isolated=(await import('../server.mjs?unrecognized-integration')).default;
 for(const npc of ['tao','elio']){let relationships={version:1,npcs:{}};
  for(const message of ['Abracadabra patate nuage orange','Banane spirale caillou violet','Abricot tournevis bulle turquoise']){
   const r=await isolated.fetch(req({npc,messages:[{role:'user',content:message}],relationships},{'cf-connecting-ip':'gibberish-'+npc}));assert.equal(r.status,200);const data=await r.json();assert.deepEqual(data.relationshipState,relationships);relationships=data.relationshipState;
  }
  const r=await isolated.fetch(req({npc,messages:[{role:'user',content:'Puis-je venir chez toi ?'}],relationships},{'cf-connecting-ip':'gibberish-'+npc}));assert.equal(r.status,200);const data=await r.json();assert.notEqual(data.invitation.status,'granted');
 }
});

test('a private invitation refusal stays authoritative with OpenAI enabled and does not turn into a promise',async()=>{
 const original=globalThis.fetch;
 let contacted=0;globalThis.fetch=async()=>{contacted++;return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Oui, entre chez moi, j’ai ouvert la porte.'}]}]});};
 try{
  const state={version:1,npcs:{}};
  const send=(msg,relationships)=>worker.fetch(req({npc:'nova',messages:[{role:'user',content:msg}],relationships,relationshipDay:1},
   {'oai-authenticated-user-id':'willing-boundary-fixture'}),env).then(r=>r.json());
  const asked=await send('Est-ce que je peux visiter ton appartement ?',state);
  assert.equal(asked.mode,'game');assert.equal(asked.invitation.kind,'apartment');assert.equal(asked.invitation.status,'declined');
  assert.equal(asked.reply,asked.invitation.reply);
  assert.equal(asked.relationshipState.npcs.nova.apartmentInvited,false);
  const before=asked.relationshipState.npcs.nova.trust;
  const second=await send('Puis-je quand même venir chez toi ?',asked.relationshipState);
  assert.equal(second.invitation.status,'declined');
  assert.equal(second.relationshipState.npcs.nova.trust,before);
  assert.equal(second.relationshipState.npcs.nova.apartmentInvited,false);
  assert.equal(contacted,0);
  assert.deepEqual(state,{version:1,npcs:{}});
 }finally{globalThis.fetch=original;}
});
