// Isolated activation/rollback rehearsal of two reviewed Workers built in
// the same temporary directory. Never accepts a downloaded package or URL.
import assert from 'node:assert/strict';
import {createGameReleaseWatcher,gameReleaseStatusLabel} from '../public/game-release.js';
import {externalPlayerRetryAllowed} from '../public/cinema-surface.js';
import {createReleaseCheckpoint,readReleaseSave,readRecoverySave} from '../public/release-checkpoint.js';
import {canResumeReleaseSave} from '../public/save-transfer.js';
import {createSurvival,isTransferableInventoryItem} from '../public/survival.js';
import {createFictionalCreditTransfers} from '../public/fictional-credit-transfers.js';
import {createPlayerHeldObject} from '../public/player-held-object.js';
import {createPlayerShopOrders} from '../public/player-shop-orders.js';
import {createCityPlayerRequests} from '../public/city-player-requests.js';

const mode=process.argv[2]??'external-player-retry';
assert.ok(['external-player-retry','avenue-prism-art'].includes(mode));
const art=mode==='avenue-prism-art';
let calls=0;
globalThis.fetch=async()=>{calls++;throw Error('Réseau désactivé dans la répétition');};
const {default:base}=await import('../dist/server/baseline.js');
const {default:candidate}=await import('../dist/server/index.js');
const serve=(worker,path)=>worker.fetch(new Request('https://candidate.invalid'+path),Object.freeze({}));
let active=base;
// Exercise the two emitted assets together, including the actual registered
// callback. The DOM is a local fixture; load events are not video evidence.
function exerciseRetry(game,engine,retryEnabled,qa){
 const a=game.indexOf('function stopExternalCinema()'),b=game.indexOf('function drawExternalCinema(',a);
 assert.ok(a>=0&&b>a);
 const mounts=[],external=[];
 const el=tag=>({tag,children:[],style:{},setAttribute(){},append(...x){this.children.push(...x);},
  addEventListener(name,fn){this[name]=fn;},remove(){this.removed=true;},set src(value){external.push(value);}});
 let blocked=false;
 const scope={...engine,qaMode:qa,cinemaRetryTrial:retryEnabled,externalCinema:null,nativeScreenCheck:null,activeCinemaFilm:null,
  life:{paused:false},worldSession:{owned:true},explore:{room:{id:'building-1:venue:cinema'}},
  atCinema:()=>true,canUseAuroraTv:()=>true,textEl:(tag,textContent)=>({...el(tag),textContent}),actionButton:(label,run)=>({label,run}),innerWidth:390,innerHeight:640,
  auroraTv:{close(){}},cinemaCue:{},document:{createElement:el,elementFromPoint:()=>blocked?null:mounts.at(-1)?.[0],
   body:{append(...nodes){mounts.push(nodes);}}}};
 const mount=new Function('scope','with(scope){'+game.slice(a,b)+';return mountExternalCinema;}')(scope);
 const video={embed:'https://fixture.invalid/reader',watch:'https://fixture.invalid/watch'};
 if(!retryEnabled){
  assert.equal(mount(engine.CINEMA_TRIAL_FIXTURE),false);
  assert.equal(mount(video),true);
  assert.equal(mounts[0][1].children.some(n=>n.label==='Réessayer ce lecteur'),false);
  assert.deepEqual(external,[video.embed]);
  return;
 }
 assert.equal(mount(engine.CINEMA_TRIAL_FIXTURE),true);
 const [frame,controls]=mounts[0],retry=controls.children.find(n=>n.label==='Réessayer ce lecteur');
 assert.ok(retry);assert.match(frame.srcdoc,/Aucune vidéo YouTube/);
 scope.externalCinema.matrix=engine.cinemaScreenTransform([{x:20,y:50},{x:370,y:50},{x:370,y:290},{x:20,y:290}],640,360);
 retry.run();assert.equal(mounts.length,1);
 frame.load();
 blocked=true;retry.run();assert.equal(mounts.length,1);blocked=false;
 scope.life.paused=true;retry.run();assert.equal(mounts.length,1);scope.life.paused=false;
 scope.explore.room.id='building-2:venue:cinema';retry.run();assert.equal(mounts.length,1);scope.explore.room.id='building-1:venue:cinema';
 retry.run();assert.equal(mounts.length,2);assert.equal(frame.removed,true);assert.notEqual(mounts[1][0],frame);
 assert.equal(scope.externalCinema.loaded,false);
 assert.match(scope.externalCinema.note.textContent,/Aucune image confirmée/);
 retry.run();assert.equal(mounts.length,2,'a stale button cannot remount the newer reader');
 assert.deepEqual(external,[],'the bounded synthetic reader never requests an external URL');
}

async function check(trial,worker=active){
 const response=await serve(worker,'/game-release.json');
 assert.equal(response.status,200);
 const {release}=await response.json();
 assert.match(release,/^[a-f0-9]{16}$/);
 const html=await serve(worker,'/');
 assert.ok((await html.text()).includes('name="game-release" content="'+release+'"'));
 const module=await serve(worker,art?'/urban-art.js':'/cinema-surface.js');
 assert.equal(module.status,200);
 const source=await module.text();
 if(art){
  const {avenueArtTrial,avenuePrismDecal,paintWorkshopPrism,avenuePrismPreviewPose,AVENUE_PRISM_VIEW}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  assert.equal(avenueArtTrial({qa:false,request:'1'}),false);
  assert.equal(avenueArtTrial({qa:true,request:null}),false);
  assert.equal(avenueArtTrial({qa:true,request:'1'}),trial);
  assert.equal(avenuePrismPreviewPose({qa:false,request:'1'}),null);
  assert.deepEqual(avenuePrismPreviewPose({qa:true,request:'1'}),trial?AVENUE_PRISM_VIEW:null);
  if(trial){
   const game=await (await serve(worker,'/game.js')).text();
   assert.ok(game.includes("if(avenueArtTrial({qa:qaMode,request:query.get('artTrial')}))facadeLettering.push(avenuePrismDecal());"));
   assert.equal(avenuePrismDecal().art,'avenue-prism');
   assert.match(game,/Voir la balise sur le mur/);
   assert.match(game,/Object\.assign\(player,artPreview\)/);
   const fills=new Set(),strokes=new Set();
   const canvas={save(){},restore(){},scale(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){fills.add(this.fillStyle);},stroke(){strokes.add(this.strokeStyle);}};
   paintWorkshopPrism(canvas,240,150);
   assert.equal(fills.size,4);
   assert.equal(strokes.size,3);
  }
 }else{
  assert.ok(source.includes('EXTERNAL_PLAYER_RETRY_TRIAL = '+trial));
  const game=await (await serve(worker,'/game.js')).text();
  const combined=game.match(/^const CINEMA_RETRY_GESTURE_TRIAL = .*?;\nconst CINEMA_RETRY_EXPECTED_CONTRACT = .*?;\nconst cinemaRetryRequest=.*?;\nconst cinemaRetryTrial=.*?;$/ms)?.[0];
  assert.ok(combined?.includes('CINEMA_RETRY_GESTURE_TRIAL = '+trial));
  assert.match(game,/if\(!panel&&cinemaRetryTrial\)controls.append/);
  const engine=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  for(const [qa,query,version,wanted] of [[false,null,1,false],[false,'1',1,false],[true,null,2,false],[true,null,1,trial],[true,'1',1,true]]){
   const evaluate=new Function('qaMode','query','EXTERNAL_PLAYER_RETRY_CONTRACT','externalPlayerRetryTrial',combined+';return cinemaRetryTrial');
   assert.equal(evaluate(qa,{get:()=>query},version,engine.externalPlayerRetryTrial),wanted);
   if(version===1&&query==='1')exerciseRetry(game,engine,wanted,qa);
  }
 }
 return release;
}
const key='gods-activation-test',entries=new Map();
let blockCheckpoint=false;
const storage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>{if(!blockCheckpoint||k===key)entries.set(k,v);}};
const checkpoint=createReleaseCheckpoint({storage,saveKey:key,now:()=>1000});
let npc=30,settlements=0,shopReceipts=0;
const survival=createSurvival({version:2,credits:50,inventory:{canette:1}});
const point={scene:'street',x:2,z:3};
const ground=createPlayerHeldObject({count:survival.inventoryCount,move:survival.moveBagItem,portable:isTransferableInventoryItem});
const deps={known:id=>id==='hana',readBalances:()=>({player:survival.view.credits,npc}),
 settle(row){return survival.settleCreditBalance(row.before.player,row.after.player,()=>{settlements++;npc=row.after.npc;return true;});}};
const ledger=createFictionalCreditTransfers(null,deps);
const relationships={version:1,npcs:{hana:{trust:24}}};
const appointment=createCityPlayerRequests({residents:[{id:'hana'}],relation:id=>relationships.npcs[id]?.trust,
 planAt:()=>({kind:'leisure'}),isOpen:()=>true});
const shopOptions={isClerkAtCounter:(_venue,id)=>id==='hana',balanceOfBuyer:()=>survival.view.credits,
 settlePurchase:({item,quantity,total})=>survival.buyRetailItem(item,quantity,total,()=>{shopReceipts++;return true;})};
const shop=createPlayerShopOrders(shopOptions);
const snapshot=n=>({version:1,minute:n,residents:[{id:'hana',credits:npc}],
 exploration:{version:1,survival:survival.snapshot(),playerObjects:ground.snapshot()},
 fictionalCreditTransfers:ledger.snapshot(),playerShop:shop.snapshot(),relationships,cityPlayerRequests:appointment.snapshot()});
// The rehearsal may reuse these controllers only because both exact
// builds are serving byte-identical save and ledger implementations.
for(const path of ['/game-release.js','/release-checkpoint.js','/save-transfer.js','/fictional-credit-transfers.js','/survival.js','/player-held-object.js','/player-shop-orders.js','/city-player-requests.js']){
 const first=await serve(base,path),second=await serve(candidate,path);
 assert.equal(first.status,200);assert.equal(second.status,200);
 assert.equal(await first.text(),await second.text());
}
const baseRelease=await check(false),before=JSON.stringify(snapshot(781));
const order={venue:'epicerie',item:'pain',clerk:'hana',minute:782,confirmation:shop.checkoutConfirmation()};
const purchase=shop.buy(order);
assert.equal(purchase.ok,true);
const meeting=appointment.appointment('hana','cafe',820,782);assert.ok(meeting.ok);
assert.ok(ground.hold('canette'));
const placed=ground.drop(point,()=>true);assert.ok(placed.ok);
const fresh=JSON.stringify(snapshot(782));
storage.setItem(key,fresh);
const migrated=JSON.parse(fresh),older=JSON.parse(before);
migrated.playerShop=older.playerShop;
assert.equal(canResumeReleaseSave(migrated,JSON.parse(fresh)),false);
for(const rejected of [
 {...JSON.parse(fresh),relationships:{version:1,npcs:{}}},
 {...JSON.parse(fresh),cityPlayerRequests:older.cityPlayerRequests}
])assert.equal(canResumeReleaseSave(rejected,JSON.parse(fresh)),false);
const candidateRelease=await check(true,candidate);
assert.notEqual(baseRelease,candidateRelease);
let published=base,talking=true,projection=true,migration=migrated,reloads=0,writes=0,clock=0;
const draft={npcId:'hana',draft:'Tu as retrouvé le reçu ?',scroll:144};
const watcher=createGameReleaseWatcher({current:baseRelease,now:()=>clock,pollMs:2,idleMs:2,
 async readVersion(){const response=await serve(published,'/game-release.json');return (await response.json()).release;},
 safe:interactive=>interactive?talking:!talking,
 save(target,interactive){
  writes++;
  if(projection)return 'cinema';
  if(!canResumeReleaseSave(migration,JSON.parse(fresh)))return 'save-format';
  return checkpoint.prepare(baseRelease,target,storage.getItem(key),interactive?draft:null);
 },
 reload(){assert.equal(checkpoint.read()?.to,candidateRelease);reloads++;active=published;}
});
await watcher.tick();assert.equal(watcher.pending,null);
published=candidate;clock=3;await watcher.tick();
assert.equal(watcher.pending,candidateRelease);
clock=9;await watcher.tick();
assert.equal(writes,0,'no checkpoint while reading a conversation');
assert.equal(await watcher.resumeChat(),false);
assert.equal(watcher.status.reason,'cinema');
projection=false;
assert.equal(await watcher.resumeChat(),false);
assert.equal(watcher.status.reason,'save-format');
assert.equal(await check(false),baseRelease,'no switch on invalid migration');
assert.equal(reloads,0);assert.equal(storage.getItem(key),fresh);assert.equal(checkpoint.read(),null);
migration=JSON.parse(fresh);
assert.equal(await watcher.resumeChat(),true);
assert.equal(await check(true),candidateRelease);
assert.equal(reloads,1);assert.equal(writes,3);
assert.equal(await watcher.resumeChat(),false);
assert.deepEqual(checkpoint.read().chat,draft);
assert.deepEqual(readReleaseSave(fresh,candidateRelease,checkpoint,canResumeReleaseSave),JSON.parse(fresh));
assert.notEqual(before,fresh);
const roomId='building-1:venue:cinema',mounted={roomId};
assert.equal(externalPlayerRetryAllowed({mounted,current:mounted,roomId,inCinema:true,owned:true,paused:false}),!art);
const {offer}=ledger.prepare({npcId:'hana',direction:'give',amount:12,minute:782,reason:'cadeau de Cindy'});
assert.ok(ledger.commit(offer.id).ok);
const secondOrder={...order,minute:783,confirmation:shop.checkoutConfirmation()};
const secondPurchase=shop.buy(secondOrder);assert.ok(secondPurchase.ok);
assert.ok(appointment.cancel(meeting.row.id,783));
const after=JSON.stringify(snapshot(784));
storage.setItem(key,after);
// The recovery path refuses a broken loader view but keeps the real latest
// bytes. The exact checkpoint and current file stay separately downloadable.
const fault=JSON.parse(after);delete fault.exploration.playerObjects;
assert.throws(()=>readReleaseSave(JSON.stringify(fault),candidateRelease,checkpoint,canResumeReleaseSave),
 {code:'RELEASE_SAVE_UNSUPPORTED'});
assert.equal(checkpoint.mark(candidateRelease,false),true);
assert.equal(checkpoint.read().status,'boot-failed');
assert.equal(checkpoint.read().snapshot,fresh);
assert.equal(readRecoverySave(storage,key,fresh),after);
assert.equal(storage.getItem(key),after);
const failureTicket=checkpoint.read();
let rollbackTime=0,returns=0,rollbackBytes=fresh;
const rollback=createGameReleaseWatcher({current:candidateRelease,now:()=>rollbackTime,pollMs:2,idleMs:2,
 async readVersion(){return (await (await serve(base,'/game-release.json')).json()).release;},
 safe:()=>true,
 save(target){
  if(!canResumeReleaseSave(JSON.parse(rollbackBytes),JSON.parse(after)))return 'save-format';
  return checkpoint.prepare(candidateRelease,target,rollbackBytes)||'checkpoint';
 },
 reload(){returns++;active=base;}
});
await rollback.tick();rollbackTime=3;await rollback.tick();
assert.equal(rollback.status.reason,'save-format');
assert.match(gameReleaseStatusLabel(rollback.status),/dossiers.*validés/);
const resurrected=JSON.parse(after);
resurrected.cityPlayerRequests.meetings[0].status='planned';
assert.equal(canResumeReleaseSave(resurrected,JSON.parse(after)),false);
rollbackBytes=after;blockCheckpoint=true;
rollbackTime=6;await rollback.tick();
assert.equal(rollback.status.reason,'checkpoint');
assert.match(gameReleaseStatusLabel(rollback.status),/copie.*confirmée/);
assert.deepEqual(checkpoint.read(),failureTicket);
assert.equal(storage.getItem(key),after);
assert.equal(returns,0);
assert.equal(await check(true),candidateRelease);
blockCheckpoint=false;rollbackTime=9;await rollback.tick();
assert.equal(returns,1);
assert.equal(await check(false),baseRelease);
const restored=readReleaseSave(storage.getItem(key),baseRelease,checkpoint,canResumeReleaseSave);
assert.deepEqual(restored,JSON.parse(after));
const restoredLedger=createFictionalCreditTransfers(restored.fictionalCreditTransfers,deps);
assert.ok(restoredLedger.commit(offer.id).duplicate);
assert.deepEqual([settlements,shopReceipts,restored.exploration.survival.credits,restored.residents[0].credits],[1,2,34,42]);
const restoredShop=createPlayerShopOrders({...shopOptions,saved:restored.playerShop});
assert.deepEqual(restoredShop.buy(order).receipt,purchase.receipt);
assert.deepEqual(restoredShop.buy(secondOrder).receipt,secondPurchase.receipt);
assert.equal(shopReceipts,2);
assert.deepEqual(restored.relationships,relationships);
assert.deepEqual(restored.cityPlayerRequests,appointment.snapshot());
assert.equal(restored.exploration.survival.inventory.pain,2);
assert.equal(restored.exploration.survival.inventory.canette,0);
assert.deepEqual(restored.exploration.playerObjects.ground,[placed.row]);
assert.equal(storage.getItem(key),after);
assert.equal(checkpoint.mark(baseRelease,true),true);
assert.equal(calls,0);
