// Run only against the Worker built in the isolated rehearsal copy.
// Dispatch locally to the generated handler, never to a hosted URL.
import assert from 'node:assert/strict';
const origin='https://candidate.invalid';
let outbound=0;
globalThis.fetch=async()=>{outbound++;throw new Error('External call not permitted in the candidate rehearsal');};
const {default:worker}=await import('../dist/server/index.js');
const call=(path,init)=>worker.fetch(new Request(origin+path,init),Object.freeze({}));
const boot=await call('/');assert.equal(boot.status,200);
const html=await boot.text();
const stamp=await call('/game-release.json');assert.equal(stamp.status,200);
const {release}=await stamp.json();assert.match(release,/^[a-f0-9]{16}$/);
assert.ok(html.includes('name="game-release" content="'+release+'"'));
const status=await call('/api/status');assert.equal(status.status,200);
assert.deepEqual(await status.json(),{mode:'demo'});
const screen=await call('/cinema-surface.js');assert.equal(screen.status,200);
assert.match(screen.headers.get('content-type'),/javascript/);
const screenCode=await screen.text();
assert.match(screenCode,/export function createCinemaPatternCheck\(/);
const {EXTERNAL_PLAYER_RETRY_TRIAL,externalPlayerRetryAllowed}=await import('../public/cinema-surface.js');
assert.ok(screenCode.includes('EXTERNAL_PLAYER_RETRY_TRIAL = '+String(EXTERNAL_PLAYER_RETRY_TRIAL)));
const mounted={roomId:'building-1:venue:cinema'};
const scope={mounted,current:mounted,inCinema:true,roomId:mounted.roomId,owned:true,paused:false};
assert.equal(externalPlayerRetryAllowed(scope),EXTERNAL_PLAYER_RETRY_TRIAL);
for(const invalid of [{current:{}},{owned:false},{paused:true},{inCinema:false},{roomId:'ailleurs'}])
 assert.equal(externalPlayerRetryAllowed({...scope,...invalid}),false);
// The real packaged module and game agree about the explicit art QA gate.
const art=await call('/urban-art.js');assert.equal(art.status,200);
const artCode=await art.text();
const localArt=await import('../public/urban-art.js');
assert.ok(artCode.includes('AVENUE_ART_TRIAL = '+String(localArt.AVENUE_ART_TRIAL)));
const gameScript=await call('/game.js');assert.equal(gameScript.status,200);
assert.match(await gameScript.text(),/avenueArtTrial\(\{qa:qaMode,request:query.get\('artTrial'\)\}\)\)facadeLettering.push\(avenuePrismDecal\(\)\)/);
assert.equal(localArt.avenueArtTrial({qa:false,request:'1'}),false);
assert.equal(localArt.avenuePrismPreviewPose({qa:false,request:'1'}),null);
assert.deepEqual(localArt.avenuePrismPreviewPose({qa:true,request:'1'}),localArt.AVENUE_ART_TRIAL?localArt.AVENUE_PRISM_VIEW:null);
assert.equal(localArt.avenueArtTrial({qa:true,request:'0'}),false);
assert.equal(localArt.avenueArtTrial({qa:true,request:'1'}),localArt.AVENUE_ART_TRIAL);
let strokes=0;const artCtx={save(){},restore(){},scale(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){strokes++;},stroke(){strokes++;}};
const decal=localArt.avenuePrismDecal();localArt.paintWorkshopPrism(artCtx,220,135,true);
assert.equal(decal.art,'avenue-prism');assert.ok(strokes>=7);
// A representative deterministic reply in the actual generated Worker.
const date=await call('/api/chat',{method:'POST',headers:{origin,'Content-Type':'application/json'},
 body:JSON.stringify({npc:'diego',localOnly:true,life:{minute:31*1440},messages:[{role:'user',content:'On est en quel mois ?'}]})});
assert.equal(date.status,200);
const answer=await date.json();assert.equal(answer.mode,'game');assert.match(answer.reply,/février 2089/i);
assert.equal(outbound,0);

// The exact bundle must reject extra observation data before a paid call.
const advise=await worker.fetch(new Request(origin+'/api/god',{method:'POST',headers:{origin,'Content-Type':'application/json','oai-authenticated-user-id':'local-qa'},
 body:JSON.stringify({residents:50,minute:800,paused:false,seatCases:0,
  mission:{kind:'assise',worker:'scene',reason:'blocked',expected:'screen_frames',target:'building-3:venue:cafe'}})}),{OPENAI_API_KEY:'test-only'});
assert.equal(advise.status,400);assert.equal(outbound,0);

// Preflight for automatic save continuation, against modules present in the
// same verified build. These are synthetic bytes; no real profile or save.
const {readFile}=await import('node:fs/promises');
for(const path of ['release-checkpoint.js','cargo-prototype.js','city-equipment.js','save-transfer.js','game-bootstrap.js','storefront-closures.js','resident-emotions.js']){
 const loaded=await call('/'+path);
 assert.equal(loaded.status,200);
 assert.equal(await loaded.text(),await readFile(new URL('../public/'+path,import.meta.url),'utf8'));
}
const {createReleaseCheckpoint,readReleaseSave}=await import('../public/release-checkpoint.js');
const {canResumeReleaseSave}=await import('../public/save-transfer.js');
const {createSurvivalState}=await import('../public/survival.js');
const values=new Map(),key='synthetic-save';
const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>void values.set(k,v)};
const previous=release==='0000000000000000'?'1111111111111111':'0000000000000000';
const good={version:1,minute:900,residents:[{id:'iris',credits:11}],
 exploration:{version:1,survival:createSurvivalState({version:2,credits:16,inventory:{pain:2}})},
 conversations:{version:1,npcs:{iris:[{role:'assistant',content:'Le plateau est sur la table.'}]}},
 godWorkshop:{version:1,rows:[]}
};
const raw=JSON.stringify(good);
storage.setItem(key,raw);
const cp=createReleaseCheckpoint({storage,saveKey:key,now:()=>1000});
assert.equal(cp.prepare(previous,release,raw),true);
assert.deepEqual(readReleaseSave(raw,release,cp,canResumeReleaseSave),good);
const bad=JSON.stringify({...good,conversations:{version:99,npcs:{}}});
storage.setItem(key,bad);
assert.throws(()=>readReleaseSave(bad,release,cp,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
assert.equal(cp.mark(release,false),true);
assert.equal(cp.read().snapshot,raw);
assert.equal(storage.getItem(key),bad);
storage.setItem(key,raw);
assert.deepEqual(readReleaseSave(raw,release,cp,canResumeReleaseSave),good);
assert.equal(cp.mark(release,true),true);
assert.equal(storage.getItem(key),raw);
assert.equal(outbound,0);
