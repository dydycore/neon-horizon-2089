import test from 'node:test';
import assert from 'node:assert/strict';
import {createReleaseCheckpoint,readLocalSave} from '../public/release-checkpoint.js';
import {createGameReleaseWatcher} from '../public/game-release.js';

const from='aaaaaaaaaaaaaaaa',to='bbbbbbbbbbbbbbbb',other='cccccccccccccccc',key='save';
const fresh=JSON.stringify({version:1,minute:6,residents:[{id:'zara',credits:111}],exploration:{inventory:{thread:2}},pending:{order:'one'}});
const old=JSON.stringify({version:1,minute:2,residents:[{id:'zara',credits:102}]});
function fixture(){
 const data=new Map([[key,fresh]]);
 const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const checkpoint=createReleaseCheckpoint({saveKey:key,storage,now:()=>50});
 return {data,storage,checkpoint};
}
test('verifies exact fresh save and leaves new progress alone after the next release boots',()=>{
 const {data,checkpoint}=fixture();
 assert.equal(checkpoint.prepare(from,to,old),false);
 assert.equal(checkpoint.prepare(from,to,fresh),true);
 assert.deepEqual(checkpoint.read(),{from,to,at:50,status:'prepared',snapshot:fresh});
 data.set(key,JSON.stringify({...JSON.parse(fresh),minute:7}));
 assert.equal(checkpoint.mark(to,true),true);
 assert.equal(checkpoint.read().status,'loaded');
 assert.equal(checkpoint.read().snapshot,fresh);
 assert.equal(JSON.parse(data.get(key)).minute,7);
 assert.equal(checkpoint.mark(to,false),false);
});
test('failed boot is recorded independently without changing the active save, then can be retried',()=>{
 const {data,checkpoint}=fixture();
 assert.equal(checkpoint.prepare(from,to,fresh),true);
 assert.equal(checkpoint.mark(other,false),false);
 assert.equal(checkpoint.mark(to,false),true);
 assert.equal(checkpoint.read().status,'boot-failed');
 assert.equal(data.get(key),fresh);
 assert.equal(checkpoint.mark(to,true),true);
 assert.equal(checkpoint.read().status,'loaded');
});
test('a browser that refuses or silently drops the checkpoint cannot authorize a reload',async()=>{
 let minute=0,reloaded=false;
 const storage={getItem:k=>k===key?fresh:null,setItem(){}};
 const c=createReleaseCheckpoint({storage,saveKey:key});
 const watcher=createGameReleaseWatcher({current:from,readVersion:()=>to,safe:()=>true,
  now:()=>minute,pollMs:1,idleMs:1,save:target=>c.prepare(from,target,fresh),reload:()=>{reloaded=true;}});
 await watcher.tick();minute=2;await watcher.tick();minute=4;await watcher.tick();
 assert.equal(reloaded,false);
 assert.equal(c.read(),null);
});
test('bad or future-format local saves are errors, not new games',()=>{
 assert.equal(readLocalSave(null),null);
 for(const raw of ['', 'null', '{oops', '{"version":9,"minute":2,"residents":[]}', '{"version":1,"minute":2}'])assert.throws(()=>readLocalSave(raw));
 assert.equal(readLocalSave(fresh).residents[0].credits,111);
});
test('a malformed or wrong-target checkpoint cannot be used as a save',()=>{
 const {data,checkpoint}=fixture(),label=key+'-release-checkpoint-v1';
 data.set(label,JSON.stringify({from,to:from,at:50,status:'prepared',snapshot:fresh}));assert.equal(checkpoint.read(),null);
 data.set(label,JSON.stringify({from,to,at:50,status:'ok',snapshot:fresh}));assert.equal(checkpoint.read(),null);
 data.set(label,JSON.stringify({from,to,at:50,status:'prepared',snapshot:'{}'}));assert.equal(checkpoint.read(),null);
 assert.equal(data.get(key),fresh);
});

test('bootstrap-only failure panel can report a broken game and offer the local file',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {runInNewContext}=await import('node:vm');
 const {storage,data,checkpoint}=fixture();
 assert.equal(checkpoint.prepare(from,to,fresh),true);
 const button={disabled:false},status={hidden:true,children:[],append(...els){this.children.push(...els);}};
 const document={getElementById:id=>id==='start'?button:status,querySelector:()=>({content:to}),createElement:tag=>({tag})};
 const downloaded=[];
 const source=(await readFile(new URL('../public/game-bootstrap.js',import.meta.url),'utf8'))
  .replace(/^import .+$/gm,'').replace("await import('/game.js');","throw Error('broken entry point');");
 await runInNewContext('(async()=>{'+source+'\n})()',{
  document,URLSearchParams,location:{search:''},GAME_SAVE_KEY:key,
  localStorage:storage,createReleaseCheckpoint,downloadLocalCheckpoint:raw=>{downloaded.push(raw);return true;},console:{error(){}}
 });
 assert.equal(button.disabled,true);assert.equal(status.hidden,false);
 assert.match(status.textContent,/n’a pas remplacé ta sauvegarde/);
 assert.equal(checkpoint.read().status,'boot-failed');
 assert.equal(status.children.at(-1).tag,'button');status.children.at(-1).onclick();
 assert.deepEqual(downloaded,[fresh]);assert.equal(data.get(key),fresh);
});

test('an arriving release cannot start blank or overwrite a newer unrecognized case in the active save',async()=>{
 const {readReleaseSave}=await import('../public/release-checkpoint.js');
 const {canResumeReleaseSave}=await import('../public/save-transfer.js');
 const {checkpoint,data}=fixture();
 assert.ok(checkpoint.prepare(from,to,fresh));
 const later={version:1,minute:30,residents:[{id:'zara',credits:125}],godWorkshop:{version:1,rows:[]},cityPlayerRequests:{version:1,meetings:[],media:[]},exploration:{version:1}};
 const current=JSON.stringify(later);
 assert.deepEqual(readReleaseSave(current,to,checkpoint,canResumeReleaseSave),later);
 assert.throws(()=>readReleaseSave(null,to,checkpoint,canResumeReleaseSave),e=>e.code==='RELEASE_SAVE_UNSUPPORTED');
 const unknown=JSON.stringify({...later,cityPlayerRequests:{...later.cityPlayerRequests,version:2}});
 data.set(key,unknown);
 assert.throws(()=>readReleaseSave(data.get(key),to,checkpoint,canResumeReleaseSave),e=>e.code==='RELEASE_SAVE_UNSUPPORTED');
 assert.equal(checkpoint.mark(to,false),true);
 assert.equal(data.get(key),unknown);
 assert.equal(checkpoint.read().snapshot,fresh);
 assert.equal(readReleaseSave(unknown,other,checkpoint,canResumeReleaseSave).cityPlayerRequests.version,2);
});

test('GOD-T13: final checkpoint retains a paid purchase, moved tray and conversation made after the build baseline',async()=>{
 const {readReleaseSave}=await import('../public/release-checkpoint.js');
 const {canResumeReleaseSave}=await import('../public/save-transfer.js');
 const {createSurvival}=await import('../public/survival.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {createCityProps}=await import('../public/city-props.js');
 const {createConversationMemory}=await import('../public/conversation-memory.js');
 const residents=['iris','tao','zara'];
 const {checkpoint,data,storage}=fixture();
 const bag=createSurvival({version:2,credits:20,inventory:{}});
 const shop=createPlayerShopOrders({isClerkAtCounter:()=>true,balanceOfBuyer:()=>bag.view.credits,settlePurchase:b=>bag.buyRetailItem(b.item,b.quantity,b.total,()=>true)});
 const catalog={venueBuilding:{cafe:'building-1'}},room={type:'venue',venueId:'cafe',buildingId:'building-1'};
 const props=createCityProps({catalog}),chats=createConversationMemory(null,residents);
 const state=minute=>({version:1,minute,residents:residents.map(id=>({id})),
   cityProps:props.snapshot(),playerShop:shop.snapshot(),conversations:chats.snapshot(),
   exploration:{version:1,survival:bag.snapshot()}});
 const buildBaseline=JSON.stringify(state(800));
 storage.setItem(key,buildBaseline);
 let clock=0,minute=800,reloads=0;
 const watcher=createGameReleaseWatcher({current:from,readVersion:()=>to,now:()=>clock,idleMs:1,safe:()=>true,
  save(target){const live=state(minute);assert.ok(canResumeReleaseSave(live));const raw=JSON.stringify(live);
   storage.setItem(key,raw);return checkpoint.prepare(from,target,raw);},
  reload:()=>reloads++
 });
 await watcher.tick();
 const sale=shop.buy({venue:'boulangerie',item:'pain',clerk:'zara',quantity:2,minute:801});
 assert.equal(sale.ok,true);
 const a={id:'iris',x:4.2,z:5.03,interior:true,plan:{kind:'meal'}},b={...a,id:'tao',z:2.41};
 const proposal=props.scene(a,b,{current:room,minute:801});
 assert.ok(proposal);
 const move=props.interact([a,b].find(n=>n.id===proposal.move.actorId),{current:room,minute:803,move:proposal.move});
 assert.equal(move.propId,'cafe-tray');
 chats.histories.iris=[{role:'user',content:'On le laisse de ce côté?'},{role:'assistant',content:'Oui, le plateau est ici.'}];
 minute=805;clock=2;await watcher.tick();
 assert.equal(reloads,1);
 const pending=checkpoint.read();
 assert.notEqual(pending.snapshot,buildBaseline);assert.equal(pending.snapshot,data.get(key));
 assert.throws(()=>readReleaseSave(buildBaseline,to,checkpoint,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 const active=readReleaseSave(data.get(key),to,checkpoint,canResumeReleaseSave);
 const sales=createPlayerShopOrders({saved:active.playerShop}).snapshot().log.filter(e=>e.type==='sale');
 assert.equal(sales.length,1);assert.deepEqual(sales[0],shop.snapshot().log[0]);
 assert.deepEqual([sales[0].balanceBefore,sales[0].balanceAfter],[20,16]);
 const graft=structuredClone(active);
 graft.playerShop=JSON.parse(buildBaseline).playerShop;
 assert.throws(()=>readReleaseSave(JSON.stringify(graft),to,checkpoint,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 const receiptLost=structuredClone(active);
 delete receiptLost.playerShop.log[0].balanceBefore;delete receiptLost.playerShop.log[0].balanceAfter;
 assert.throws(()=>readReleaseSave(JSON.stringify(receiptLost),to,checkpoint,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 const restocked=structuredClone(active);restocked.playerShop.stock['boulangerie:pain']++;
 assert.throws(()=>readReleaseSave(JSON.stringify(restocked),to,checkpoint,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 assert.equal(createSurvival(active.exploration.survival).snapshot().credits,16);
 assert.equal(createSurvival(active.exploration.survival).inventoryCount('pain'),2);
 const laterBag=createSurvival(active.exploration.survival);
 const laterShop=createPlayerShopOrders({saved:active.playerShop,isClerkAtCounter:()=>true,balanceOfBuyer:()=>laterBag.view.credits,
  settlePurchase:b=>laterBag.buyRetailItem(b.item,b.quantity,b.total,()=>true)});
 assert.equal(laterShop.buy({venue:'boulangerie',item:'pain',clerk:'zara',minute:806}).ok,true);
 const newer={...active,minute:806,playerShop:laterShop.snapshot(),exploration:{...active.exploration,survival:laterBag.snapshot()}};
 assert.equal(readReleaseSave(JSON.stringify(newer),to,checkpoint,canResumeReleaseSave).playerShop.log.length,2);
 assert.deepEqual(createCityProps({catalog,saved:active.cityProps}).visible(room,810),props.visible(room,810));
 assert.deepEqual(createConversationMemory(active.conversations,residents).histories.iris,chats.histories.iris);
 for(const patched of [{cityProps:{...active.cityProps,version:9}},{conversations:{version:9,npcs:{}}},
   {exploration:{version:1}},{exploration:{...active.exploration,survival:{...active.exploration.survival,credits:-1}}}]){
  assert.throws(()=>readReleaseSave(JSON.stringify({...active,...patched}),to,checkpoint,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 }
 const missing={...active};delete missing.playerShop;
 assert.throws(()=>readReleaseSave(JSON.stringify(missing),to,checkpoint,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 assert.equal(checkpoint.mark(to,true),true);
 assert.equal(data.get(key),pending.snapshot);
});

test('another store write during checkpoint preparation does not authorize a reload',()=>{
 const {storage,data}=fixture();
 const baseSet=storage.setItem;
 storage.setItem=(k,v)=>{baseSet(k,v);if(k!==key)data.set(key,old);};
 const checkpoint=createReleaseCheckpoint({storage,saveKey:key,now:()=>50});
 assert.equal(checkpoint.prepare(from,to,fresh),false);
 assert.equal(data.get(key),old);
 assert.equal(checkpoint.read().snapshot,fresh);
});

test('conversation resume is one-time and never rewrites the save or exports the unsent draft',async()=>{
 const {checkpoint,data}=fixture(),chat={npcId:'zara',draft:'Est-ce que tu seras libre demain?',scroll:280};
 assert.equal(checkpoint.prepare(from,to,fresh,{...chat,scroll:-1}),false);
 assert.equal(checkpoint.prepare(from,to,fresh,chat),true);
 assert.deepEqual(checkpoint.read().chat,chat);
 assert.equal(data.get(key),fresh);
 assert.equal(checkpoint.read().snapshot.includes(chat.draft),false);
 assert.equal(checkpoint.mark(to,false),true);
 assert.deepEqual(checkpoint.read().chat,chat);
 assert.equal(checkpoint.mark(to,true),true);
 assert.equal(Object.hasOwn(checkpoint.read(),'chat'),false);
});
test('resume restores the read position and composer without posting or summoning an absent resident',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {runInNewContext}=await import('node:vm');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const af=game.indexOf('function restoreReleaseChat()'),b=game.indexOf('function visibleResidentWork',af);
 const script=game.slice(af,b)+';restoreReleaseChat()';
 const npc={id:'zara',name:'Zara'};
 for(const reachable of [false,true]){
  const chatDrafts=new Map(),chatReadPositions=new Map(),calls=[];
  const env={storageAvailable:false,pendingReleaseChat:{npcId:npc.id,scroll:130,draft:'Un brouillon'},started:true,document:{hidden:false},
   life:{get:()=>npc,paused:false,availability:()=>({canTalk:true})},chatDrafts,chatReadPositions,
   containsObviousSecret:()=>false,chatNpc:null,residentWithinReach:()=>reachable,
   openChat:(actor,opener,opts)=>calls.push([actor.id,opener,opts.resume]),toast:()=>calls.push('draft')
  };
  runInNewContext(script,env);
  assert.equal(env.pendingReleaseChat,null);
  assert.equal(chatDrafts.get(npc.id),'Un brouillon');
  assert.equal(chatReadPositions.get(npc.id),130);
  assert.deepEqual(calls,reachable?[[npc.id,null,true]]:['draft']);
  runInNewContext(script,env);assert.equal(calls.length,1);
 }
 assert.match(game,/if\(Number\.isFinite\(reading\)\)\$\('#messages'\)\.scrollTop=reading/);
 assert.match(game,/if\(!resume\)cityRequests\.witness/);
});

test('GOD-T20: forgetting one resident also cleans the resume draft and backup, without reverting world effects',async()=>{
 const {redactResidentCopy}=await import('../public/release-checkpoint.js');
 const {checkpoint,data}=fixture();
 const history={version:1,npcs:{zara:[{role:'user',content:'Ce passage reste privé.'}],remy:[{role:'assistant',content:'Du texte à garder.'}]}};
 const save={...JSON.parse(fresh),conversations:history,knowledge:{zara:{flags:['work'],notes:[{text:'Une confidence'}],memory:{npcId:'zara'}},remy:{notes:[{text:'Catalogue'}]}},
  walkRituals:{version:1,rows:[{id:'zara',times:2},{id:'remy',times:1}]},
  godWorkshop:{version:1,rows:[]},cityProps:{version:1,moves:[{id:'cafe-tray',side:1,minute:6}]}};
 const raw=JSON.stringify(save);data.set(key,raw);
 const chat={npcId:'zara',draft:'Ancien brouillon',scroll:280};
 assert.ok(checkpoint.prepare(from,to,raw,chat));
 assert.ok(checkpoint.forgetResident('zara'));assert.equal(checkpoint.read().chat,undefined);
 const filtered=JSON.parse(checkpoint.read().snapshot);
 assert.deepEqual(filtered.conversations.npcs,{remy:history.npcs.remy});
 assert.deepEqual(filtered.knowledge.zara,{flags:['work'],notes:[]});
 assert.deepEqual(filtered.knowledge.remy,save.knowledge.remy);
 assert.deepEqual(filtered.walkRituals.rows,[save.walkRituals.rows[1]]);
 assert.deepEqual(filtered.cityProps,save.cityProps);assert.deepEqual(filtered.godWorkshop,save.godWorkshop);
 assert.equal(data.get(key),raw,'backup redaction must not replace current progress');
 assert.equal(redactResidentCopy(checkpoint.read().snapshot,'zara'),checkpoint.read().snapshot);
});

test('release startup preserves the post-handoff valise and rejects a missing or inconsistent luggage tree',async()=>{
 const {readReleaseSave}=await import('../public/release-checkpoint.js');
 const {canResumeReleaseSave}=await import('../public/save-transfer.js');
 const {createPlayerLuggage}=await import('../public/player-luggage.js');
 const {isTransferableInventoryItem}=await import('../public/survival.js');
 const {checkpoint,data,storage}=fixture();
 const deps={getPosition:()=>({scene:'street',x:4,z:0}),isItem:isTransferableInventoryItem,count:()=>0,moveBag:()=>false,pay:()=>false,knownResident:id=>id==='kael'};
 const bag=createPlayerLuggage({version:1,bags:[
  {id:'valise_depart',model:'suitcase',owner:'cindy',items:{pain:2},location:{mode:'hand'}},
  {id:'petit',model:'satchel',owner:'cindy',items:{fruits:1},location:{mode:'nested',parent:'valise_depart'}}]},deps);
 assert.equal(bag.exchangeContainer('valise_depart','kael','give',{authorized:true}).ok,true);
 const state={version:1,minute:805,residents:[{id:'kael'}],exploration:{version:1,luggage:bag.snapshot()}};
 const raw=JSON.stringify(state);storage.setItem(key,raw);assert.ok(checkpoint.prepare(from,to,raw));
 const live=readReleaseSave(raw,to,checkpoint,canResumeReleaseSave);
 assert.deepEqual(live.exploration.luggage,bag.snapshot());
 const changed=structuredClone(live);
 changed.exploration.luggage.bags[1].owner='cindy';
 assert.throws(()=>readReleaseSave(JSON.stringify(changed),to,checkpoint,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 delete changed.exploration.luggage;
 assert.throws(()=>readReleaseSave(JSON.stringify(changed),to,checkpoint,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 assert.equal(data.get(key),raw);
 assert.equal(createPlayerLuggage(live.exploration.luggage,deps).exchangeContainer('valise_depart','kael','give',{authorized:true}).ok,false);
});

test('GOD-T15/T16: a broken new build offers both the old checkpoint and the unchanged latest bytes',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {runInNewContext}=await import('node:vm');
 const {readRecoverySave}=await import('../public/release-checkpoint.js');
 const {storage,data,checkpoint}=fixture();
 assert.equal(readRecoverySave(storage,key,fresh),null);
 assert.equal(readRecoverySave({getItem(){throw Error('locked');}},key),null);
 assert.equal(readRecoverySave({getItem:()=> 'x'.repeat(4*1024*1024+1)},key),null);
 assert.equal(checkpoint.prepare(from,to,fresh),true);
 const current=JSON.stringify({...JSON.parse(fresh),minute:47,newFeature:{version:2,object:'Prototype réalisé'}});
 data.set(key,current);
 const button={disabled:false};
 const status={hidden:true,children:[],append(...els){this.children.push(...els);}};
 const document={getElementById:id=>id==='start'?button:status,querySelector:()=>({content:to}),createElement:tag=>({tag})};
 const downloaded=[];
 const source=(await readFile(new URL('../public/game-bootstrap.js',import.meta.url),'utf8'))
  .replace(/^import .+$/gm,'').replace("await import('/game.js');","throw Error('broken entry point');");
 await runInNewContext('(async()=>{'+source+'\n})()',{
  document,URLSearchParams,URL,location:{search:''},GAME_SAVE_KEY:key,localStorage:storage,
  createReleaseCheckpoint,readRecoverySave,downloadLocalCheckpoint:(raw,d,u,kind)=>{downloaded.push({raw,kind});return true;},console:{error(){}}
 });
 assert.equal(button.disabled,true);
 assert.equal(checkpoint.read().status,'boot-failed');
 const controls=status.children.filter(e=>e.tag==='button');
 assert.deepEqual(controls.map(b=>b.textContent),['Télécharger la partie actuelle','Télécharger la copie avant mise à jour']);
 // Another tab can save after the panel opened. The current button reads again.
 const later=current.replace('"minute":47','"minute":48');
 data.set(key,later);
 for(const b of controls)b.onclick();
 assert.deepEqual(downloaded,[{raw:later,kind:'current'},{raw:fresh,kind:undefined}]);
 assert.equal(data.get(key),later);
 assert.equal(checkpoint.read().snapshot,fresh);
 assert.equal(readRecoverySave(storage,key),later);
 data.set(key,'{invalid but recoverable raw input');
 assert.equal(readRecoverySave(storage,key),data.get(key));
});

test('GOD-T13/T16: a completed credit gift stays booked once and its receipt cannot be dropped on resume',async()=>{
 const {readReleaseSave}=await import('../public/release-checkpoint.js');
 const {canResumeReleaseSave}=await import('../public/save-transfer.js');
 const {createSurvivalState}=await import('../public/survival.js');
 const {createFictionalCreditTransfers}=await import('../public/fictional-credit-transfers.js');
 const {checkpoint,storage}=fixture();
 let balances={player:50,npc:30},writes=0;
 const deps={known:id=>id==='hana',readBalances:()=>balances,settle(receipt){writes++;balances={...receipt.after};return true;}};
 const ledger=createFictionalCreditTransfers(null,deps);
 const save=(minute,log)=>({version:1,minute,residents:[{id:'hana',credits:balances.npc}],
  exploration:{version:1,survival:createSurvivalState({version:2,credits:balances.player})},fictionalCreditTransfers:log});
 const baseline=JSON.stringify(save(800,ledger.snapshot()));
 storage.setItem(key,baseline);
 const offer=ledger.prepare({npcId:'hana',direction:'give',amount:12,minute:803,reason:'cadeau de Cindy'}).offer;
 assert.ok(ledger.commit(offer.id).ok);
 const now=save(803,ledger.snapshot()),raw=JSON.stringify(now);
 storage.setItem(key,raw);assert.ok(checkpoint.prepare(from,to,raw));
 const resumed=readReleaseSave(raw,to,checkpoint,canResumeReleaseSave);
 const reopened=createFictionalCreditTransfers(resumed.fictionalCreditTransfers,deps);
 assert.deepEqual(reopened.snapshot(),ledger.snapshot());
 assert.equal(reopened.commit(offer.id).duplicate,true);
 assert.equal(writes,1);
 assert.deepEqual([resumed.exploration.survival.credits,resumed.residents[0].credits],[38,42]);
 const missing={...now};delete missing.fictionalCreditTransfers;
 for(const invalid of [missing,{...now,fictionalCreditTransfers:{...now.fictionalCreditTransfers,version:99}},
  {...now,fictionalCreditTransfers:{...now.fictionalCreditTransfers,rows:[]}},
  {...now,fictionalCreditTransfers:{...now.fictionalCreditTransfers,rows:[{...now.fictionalCreditTransfers.rows[0],amount:13}]}}])
  assert.throws(()=>readReleaseSave(JSON.stringify(invalid),to,checkpoint,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 assert.equal(canResumeReleaseSave(missing),true,'legacy saves without a transfer ledger remain usable');
 assert.equal(storage.getItem(key),raw);
});

test('credit journal compatibility permits the ordinary receipt limit and rejects a counter rollback',async()=>{
 const {canResumeReleaseSave}=await import('../public/save-transfer.js');
 const {createFictionalCreditTransfers,MAX_TRANSFER_RECEIPTS}=await import('../public/fictional-credit-transfers.js');
 let balances={player:50,npc:30};
 const ledger=createFictionalCreditTransfers(null,{known:id=>id==='hana',readBalances:()=>balances,
  settle(receipt){balances={...receipt.after};return true;}});
 for(let i=0;i<MAX_TRANSFER_RECEIPTS;i++){
  const direction=i%2?'receive':'give';
  assert.ok(ledger.commit(ledger.prepare({npcId:'hana',direction,amount:1,minute:i,reason:'coup de main'}).offer.id).ok);
 }
 const state=(minute)=>({version:1,minute,residents:[{id:'hana'}],fictionalCreditTransfers:ledger.snapshot()});
 const prior=state(128);
 const pending=ledger.prepare({npcId:'hana',direction:'give',amount:1,minute:128,reason:'cadeau de Cindy'});
 assert.ok(ledger.commit(pending.offer.id).ok);
 const active=state(129);
 assert.equal(active.fictionalCreditTransfers.rows[0].id,2);
 assert.equal(canResumeReleaseSave(active,prior),true);
 const laterOffer=ledger.prepare({npcId:'hana',direction:'receive',amount:1,minute:129,reason:'coup de main'});
 ledger.cancel(laterOffer.offer.id);
 assert.equal(canResumeReleaseSave(active,state(129)),false);
});

test('GOD-T15/T16: a release cannot silently drop, reassign or resurrect a ground object',async()=>{
 const {canResumeReleaseSave}=await import('../public/save-transfer.js');
 const {readReleaseSave}=await import('../public/release-checkpoint.js');
 const {checkpoint,storage}=fixture();
 const row={id:4,itemId:'canette',scene:'street',x:3,z:4};
 const save=ground=>({version:1,minute:785,residents:[{id:'hana'}],exploration:{version:1,
  ...(ground?{playerObjects:{version:1,held:null,next:5,...ground}}:{})}});
 const before=save({ground:[row]}),raw=JSON.stringify(before);
 storage.setItem(key,raw);assert.equal(checkpoint.prepare(from,to,raw),true);
 for(const invalid of [save(null),save({next:3,ground:[]}),save({ground:[{...row,x:7}]}),
   save({ground:[{...row,id:3}]}),save({next:6,ground:[row,{...row,id:4,x:6}]}),save({ground:[{...row,itemId:'never-existed'}]})]){
  assert.throws(()=>readReleaseSave(JSON.stringify(invalid),to,checkpoint,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 }
 assert.deepEqual(readReleaseSave(raw,to,checkpoint,canResumeReleaseSave),before);
 assert.ok(canResumeReleaseSave(save({ground:[]}),before),'ordinary pickup is allowed');
 assert.ok(canResumeReleaseSave(save({next:6,ground:[{...row,id:5,x:6}]}),before),'pickup and drop get a fresh identity');
 assert.ok(canResumeReleaseSave(save(null)),'legacy save without an object ledger stays usable');
 assert.equal(storage.getItem(key),raw);
});

test('release resume keeps the paid Cantine fruit on the same courier without altering the checkpoint rules',async()=>{
 const {readReleaseSave}=await import('../public/release-checkpoint.js');
 const {canResumeReleaseSave}=await import('../public/save-transfer.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {createCityFoodChain}=await import('../public/city-food-chain.js');
 const ids=['aisha','hana','alba'],known=id=>ids.includes(id);
 const {checkpoint,data}=fixture(),opts={known,isClerkAtCounter:()=>true,payRegional:()=>true};
 let shop=createPlayerShopOrders(opts),debit=0,arrival=false,walking=false;
 assert.ok(shop.requestKitchenStock('aisha',990));
 for(let m=990;m<1020;m++)shop.advance({minute:m,active:true,getClerks:()=>['aisha']});
 const unit=shop.kitchenOffer();assert.match(unit.id,/^banane-region:/);
 const ops={pickCourier:()=> 'hana',market:shop.kitchenOffer,
  takeMarket:(offer,id,m)=>shop.takeKitchen(offer.id,()=>{debit++;return true;},{clerk:'aisha',minute:m}),
  at:(_id,task)=>task==='collect'||arrival,moved:()=>walking};
 const cfg={known,findClerk:()=> 'alba',operations:ops};
 let chain=createCityFoodChain(cfg);
 const state=minute=>({version:1,minute,residents:ids.map(id=>({id})),playerShop:shop.snapshot(),cityFoodChain:chain.snapshot()});
 const prior=state(1019);const oldRaw=JSON.stringify(prior);
 data.set(key,oldRaw);assert.ok(checkpoint.prepare(from,to,oldRaw));
 chain.advance({minute:1020});chain.advance({minute:1021});
 assert.equal(chain.transport()?.carrier,'hana');assert.equal(debit,1);
 const inTransit=state(1021);
 assert.equal(inTransit.playerShop.stock['epicerie:banane'],4);
 const raw=JSON.stringify(inTransit);data.set(key,raw);
 assert.deepEqual(readReleaseSave(raw,to,checkpoint,canResumeReleaseSave),inTransit,'legitimate paid pickup must not be mistaken for an unexplained stock edit');
 assert.equal(shop.latestReceipt('epicerie'),null,'the Cantine purchase is not Cindy’s checkout receipt');
 const {checkpoint:next,data:fresh}=fixture();fresh.set(key,raw);assert.ok(next.prepare(from,to,raw));
 const lost=structuredClone(inTransit);lost.cityFoodChain.lots=[];
 assert.throws(()=>readReleaseSave(JSON.stringify(lost),to,next,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 const duplicate=structuredClone(inTransit);duplicate.playerShop.stock['epicerie:banane']++;
 assert.throws(()=>readReleaseSave(JSON.stringify(duplicate),to,next,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 const reassigned=structuredClone(inTransit);reassigned.cityFoodChain.lots[0].carrier='aisha';
 assert.throws(()=>readReleaseSave(JSON.stringify(reassigned),to,next,canResumeReleaseSave),{code:'RELEASE_SAVE_UNSUPPORTED'});
 const replay=structuredClone(inTransit);replay.playerShop.log.push({...replay.playerShop.log.at(-1),id:replay.playerShop.nextId++});
 assert.equal(canResumeReleaseSave(replay,prior),false);
 const rejected=structuredClone(inTransit);rejected.playerShop.log.at(-1).total=4;
 assert.equal(canResumeReleaseSave(rejected,prior),false);
 const reopened=readReleaseSave(raw,to,next,canResumeReleaseSave);
 shop=createPlayerShopOrders({...opts,saved:reopened.playerShop});
 chain=createCityFoodChain({...cfg,saved:reopened.cityFoodChain});
 chain.advance({minute:1022});assert.equal(chain.transport()?.carrier,'hana');
 walking=true;arrival=true;chain.advance({minute:1023});chain.advance({minute:1023});
 assert.equal(chain.status()[0].receivedBy,'alba');assert.equal(debit,1,'neither a reload nor a receipt charges again');
 assert.equal(shop.catalogue('epicerie','banane')[0].stock,4);
});

test('a new release accepts a reserved appointment whose resident stepped away, but never erases a completed meeting',async()=>{
 const {readReleaseSave}=await import('../public/release-checkpoint.js');
 const {canResumeReleaseSave}=await import('../public/save-transfer.js');
 const {createCityPlayerRequests}=await import('../public/city-player-requests.js');
 const person={id:'elio',energy:80,hunger:20,toilet:10};
 const agenda=createCityPlayerRequests({residents:[person],relation:()=>4,planAt:()=>({kind:'leisure'}),isOpen:()=>true});
 assert.ok(agenda.appointment('elio','cafe',600,550).ok);
 person.plan=agenda.plan(person,{kind:'leisure'},600);
 const step=(minute,venueId)=>agenda.advance({minute,active:true,locate:()=>({type:'venue',venueId})});
 const snap=minute=>({version:1,minute,residents:[{id:'elio',credits:20}],cityPlayerRequests:agenda.snapshot()});
 step(600,'cafe');
 const before=snap(600);assert.equal(before.cityPlayerRequests.meetings[0].status,'waiting');
 const {data,checkpoint}=fixture();
 data.set(key,JSON.stringify(before));
 assert.equal(checkpoint.prepare(from,to,JSON.stringify(before)),true);
 step(601,'place');
 const after=snap(601);assert.equal(after.cityPlayerRequests.meetings[0].status,'planned');
 assert.deepEqual(readReleaseSave(JSON.stringify(after),to,checkpoint,canResumeReleaseSave),after);
 const wrong=structuredClone(after);wrong.cityPlayerRequests.meetings[0].venue='bar';
 assert.equal(canResumeReleaseSave(wrong,before),false,'the same reservation cannot change identity');
 const finished=structuredClone(before);finished.cityPlayerRequests.meetings[0].status='met';
 assert.equal(canResumeReleaseSave(after,finished),false,'completed attendance cannot regress');
});
