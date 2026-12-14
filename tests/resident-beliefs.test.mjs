import test from 'node:test';
import assert from 'node:assert/strict';
import {createResidentBeliefs,validateResidentBeliefs} from '../public/resident-beliefs.js';
const residents=[{id:'hana',outlook:'believer'},{id:'tao',outlook:'skeptic'},'lyra'];
const wish={residentId:'hana',minute:540,quiet:true,goal:{kind:'project',target:'public-oven'}};
const actual={residentId:'hana',minute:600,kind:'project',target:'public-oven',source:'project-verified',proofId:'projects:oven:1'};
test('only a quiet moment with a grounded type and target yields a bounded private reflection',()=>{
 const b=createResidentBeliefs({residents});
 assert.equal(b.consider({...wish,quiet:false}),null);
 assert.equal(b.consider({...wish,residentId:'absent'}),null);
 assert.equal(b.consider({...wish,goal:{kind:'magic',target:'money'}}),null);
 assert.equal(b.consider(wish).practice,'prière');
 assert.equal(b.consider({...wish,residentId:'tao'}).practice,'visualisation');
 assert.equal(b.privateView('lyra'),null);
 assert.equal(b.consider({...wish,minute:560}),null);
 assert.equal(b.privateView('hana').interpretation,null);
});
test('God records resource and permission constraints but cannot turn wishes into an accomplishment',()=>{
 const b=createResidentBeliefs({residents});
 const facts={availableCredits:10,requiredCredits:30,hasSkills:true,hasPermission:true,materialsReady:true};
 b.consider({...wish,facts});
 assert.equal(b.godView()[0].disposition,'blocked');
 assert.equal(b.godView()[0].blockedBy,'resources');
 assert.equal(b.observeCommit({...actual,source:'npc-chat'}),false);
 assert.equal(b.observeCommit({...actual,target:'other-oven'}),false);
 assert.equal(b.observeCommit({...actual,minute:500}),false);
 assert.equal(b.observeCommit({...actual,minute:9999}),false);
 assert.equal(b.godView()[0].proofId,null);
 assert.equal(b.snapshot().learning.project,0);
});
test('exact gameplay commits are recorded once and residents can interpret comparable outcomes differently',()=>{
 const b=createResidentBeliefs({residents});b.consider(wish);b.consider({...wish,residentId:'tao'});
 assert.equal(b.observeCommit(actual),true);
 assert.equal(b.observeCommit({...actual,residentId:'tao'}),false);
 assert.equal(b.observeCommit({...actual,residentId:'tao',proofId:'projects:oven:2'}),true);
 assert.equal(b.privateView('hana').interpretation,'prière entendue');
 assert.equal(b.privateView('tao').interpretation,'résultat des démarches');
 assert.equal(b.snapshot().learning.project,2);
 assert.equal(b.observeCommit(actual),false);
});
test('save retains the private ledger but a fresh world inherits only anonymous counts',()=>{
 const b=createResidentBeliefs({residents});b.consider(wish);b.observeCommit(actual);
 const saved=b.snapshot();assert.ok(validateResidentBeliefs(saved,residents));
 assert.equal(createResidentBeliefs({residents,saved}).privateView('hana').interpretation,'prière entendue');
 const reset=b.reset();assert.deepEqual(reset.rows,[]);assert.equal(reset.learning.project,1);
 const again=createResidentBeliefs({residents,saved:reset});
 assert.equal(again.privateView('hana'),null);
 assert.equal(again.observeCommit(actual),false);
 assert.equal(validateResidentBeliefs({...saved,rows:[{...saved.rows[0],unsafe:true}]},residents),false);
});

test('ARCH-T33: God may see a private object wish, but it cannot become a shopping action or a neighbour memory',async()=>{
 const {residentObjectWish}=await import('../public/resident-beliefs.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {parseSaveImport,prepareSaveExport}=await import('../public/save-transfer.js');
 const {default:worker}=await import('../server.mjs');
 let debit=0;
 const shop=createPlayerShopOrders({settlePurchase:()=>{debit++;return true;}});
 const before=shop.snapshot();
 const wishes=createResidentBeliefs({residents:[{id:'remy',outlook:'believer'}]});
 const product=residentObjectWish('remy',shop.catalogue);assert.equal(product.goal.target,'lampe');
 assert.equal(residentObjectWish('sora',shop.catalogue),null);
 assert.equal(wishes.consider({residentId:'remy',quiet:true,minute:951,goal:{kind:'item',target:'imaginaire'}}),null);
 assert.equal(wishes.consider({residentId:'remy',quiet:true,minute:951,goal:product.goal,facts:{...product,availableCredits:0}}).practice,'prière');
 assert.equal(wishes.godView()[0].blockedBy,'resources');
 assert.equal(wishes.observeCommit({residentId:'remy',minute:952,kind:'item',target:'lampe',source:'rendered',proofId:'fake'}),false);
 assert.deepEqual(shop.snapshot(),before);assert.equal(debit,0);
 const body={version:1,minute:952,residents:[{id:'remy'}],residentBeliefs:wishes.snapshot()};
 const round=parseSaveImport(prepareSaveExport(body,{exportedAt:1700000000000}).text).save;
 assert.deepEqual(round.residentBeliefs,wishes.snapshot());
 const origin='https://wish-test.invalid',oldFetch=globalThis.fetch;
 let calls=0;
 const generation={nonce:'0000000000000001',minute:952,scene:'discussion',turns:['remy','tao'],
  actors:['remy','tao'].map(id=>({id,activity:'leisure',detail:'',hunger:20,energy:80,social:60})),
  relationship:{count:0,affinity:0,friendship:0,love:0,professional:0,rivalry:0},encounters:[]};
 globalThis.fetch=(_url,{body})=>{
  calls++;assert.doesNotMatch(body,/residentBeliefs|blockedBy|lampe/);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:'{"lines":["On se recroise au parc ?","Oui, après la pause."]}'}]}]});
 };
 const ask=g=>worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'wish-test'},
  body:JSON.stringify({place:'street',speakers:['remy','tao'],generation:g})}),{OPENAI_API_KEY:'local-test-only'});
 try{
  assert.equal((await ask({...generation,residentBeliefs:wishes.godView()})).status,400);
  assert.equal(calls,0);
  assert.equal((await ask(generation)).status,200);assert.equal(calls,1);
 }finally{globalThis.fetch=oldFetch;}
});

test('ARCH-T35: the exact stock condition survives reloading until a separately authorized staffed delivery',async()=>{
 const {residentObjectWish}=await import('../public/resident-beliefs.js');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {parseSaveImport,prepareSaveExport}=await import('../public/save-transfer.js');
 const cast=[{id:'remy'}],shopInitial=createPlayerShopOrders().snapshot();
 shopInitial.stock['electronique:lampe']=0;
 let bills=0,sales=0,staffed=true;
 const shop=createPlayerShopOrders({saved:shopInitial,isClerkAtCounter:()=>staffed,authorizeSupplier:()=>{bills++;return true;},settlePurchase:()=>{sales++;return true;}});
 const initial=createResidentBeliefs({residents:cast}),m=780;
 const wish=residentObjectWish('remy',shop.catalogue);
 assert.equal(wish.materialsReady,false);
 const before=shop.snapshot();
 initial.consider({residentId:'remy',minute:m,goal:wish.goal,facts:{...wish,availableCredits:20},quiet:true});
 assert.equal(initial.godView()[0].stockSeenMinute,null);
 assert.deepEqual(shop.snapshot(),before);
 const snap=initial.snapshot();
 const copy=parseSaveImport(prepareSaveExport({version:1,minute:m,residents:cast,residentBeliefs:snap},{exportedAt:1700000000000}).text).save;
 const next=createResidentBeliefs({residents:cast,saved:copy.residentBeliefs});
 assert.equal(next.observeStock({minute:m+5000,catalogue:shop.catalogue,active:true}),0);
 assert.equal(next.consider({residentId:'remy',minute:m+5000,goal:{kind:'home',target:'remy'},quiet:true}),null);
 const order={venue:'electronique',item:'lampe',clerk:'lucas',minute:m+1};
 assert.equal(shop.request(order).ok,true);
 const advance=(minute,staff)=>{staffed=staff;shop.advance({minute,active:true,getClerks:()=>staff?['lucas']:[]});};
 advance(m+1,true);advance(m+2,true);
 for(let minute=m+3;minute<=m+50;minute++){
  advance(minute,false);
  assert.equal(next.observeStock({minute,catalogue:shop.catalogue,active:true}),0);
 }
 assert.equal(bills,1);
 assert.equal(wish.materialsReady,false);
 advance(m+51,true);
 assert.equal(residentObjectWish('remy',shop.catalogue).materialsReady,true);
 assert.equal(next.observeStock({minute:m+51,catalogue:shop.catalogue,active:false}),0);
 assert.equal(next.observeStock({minute:m+51,catalogue:shop.catalogue,active:true}),1);
 assert.equal(next.observeStock({minute:m+52,catalogue:shop.catalogue,active:true}),0);
 assert.equal(next.godView()[0].stockSeenMinute,m+51);
 assert.equal(next.godView()[0].proofId,null);assert.equal(next.privateView('remy').interpretation,null);assert.equal(sales,0);
 const saved=next.snapshot();
 assert.ok(validateResidentBeliefs(saved,cast));
 assert.equal(validateResidentBeliefs({...saved,rows:[{...saved.rows[0],stockSeenMinute:m-1}]},cast),false);
 assert.equal(createResidentBeliefs({residents:cast,saved}).godView()[0].stockSeenMinute,m+51);
});

test('ARCH-T37: a real private refusal is observed without any grant, work order or public meeting',async()=>{
 const {default:worker}=await import('../server.mjs');
 const {createRelationships,getRelationship,RELATIONSHIP_VENUES}=await import('../relationships.mjs');
 const {readFileSync}=await import('node:fs');
 const {parseSaveImport,prepareSaveExport}=await import('../public/save-transfer.js');
 const cast=[{id:'nova'},{id:'kael'}],beliefs=createResidentBeliefs({residents:cast});
 const origin='https://refusal-fixture.invalid';
 const ask=async(npc,content,relationships)=>{
  const response=await worker.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{
   origin,'content-type':'application/json','oai-authenticated-user-id':'refusal-fixture'
  },body:JSON.stringify({npc,messages:[{role:'user',content}],relationships,relationshipDay:1,localOnly:true})}),{});
  assert.equal(response.status,200);
  return response.json();
 };
 const decision=await ask('nova','Est-ce que je peux visiter ton appartement ?',createRelationships());
 const state=createRelationships(decision.relationshipState),before=structuredClone(state);
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function observePrivateVisitDecision('),source.indexOf('function offerPublicVisitAlternative('));
 const hook=new Function('getRelationship','relationships','worldSession','life','RELATIONSHIP_VENUES','residentBeliefs',code+';return observePrivateVisitDecision;');
 const life={minute:945,paused:false},session={owned:true};
 const observe=hook(getRelationship,state,session,life,RELATIONSHIP_VENUES,beliefs);
 assert.equal(decision.mode,'game');assert.equal(decision.invitation.status,'declined');
 life.paused=true;assert.equal(observe(cast[0],decision.invitation),false);life.paused=false;
 assert.equal(observe(cast[0],{...decision.invitation,kind:'withdrawal'}),false);
 assert.equal(observe(cast[0],{status:'declined',kind:'venue',venueId:'atelier_reversible'}),false,'Nova cannot refuse on an owner’s behalf');
 assert.equal(observe(cast[0],decision.invitation),true);
 assert.equal(observe(cast[0],decision.invitation),false);
 assert.deepEqual(state,before);assert.equal(getRelationship(state,'nova').apartmentInvited,false);
 const view=beliefs.refusalGodView();
 assert.deepEqual(view,[{kind:'apartment',minute:945,residentId:'nova',venueId:null,outcome:'sans intervention',reason:'choix du résident respecté'}]);
 assert.equal(beliefs.snapshot().rows.length,0);
 assert.ok(source.includes("if(data.mode==='game'&&data.relationshipState&&typeof observePrivateVisitDecision==='function')"));
 const snap={version:1,minute:945,residents:cast,residentBeliefs:beliefs.snapshot(),relationships:state};
 const copy=parseSaveImport(prepareSaveExport(snap,{exportedAt:1700000000000}).text).save;
 assert.deepEqual(createResidentBeliefs({residents:cast,saved:copy.residentBeliefs}).refusalGodView(),view);
 assert.equal(validateResidentBeliefs({...copy.residentBeliefs,refusals:[{...copy.residentBeliefs.refusals[0],unlock:true}]},cast),false);
 beliefs.reset();assert.deepEqual(beliefs.refusalGodView(),[]);
});

test('ARCH-T39: only lived quiet sessions age a recurring practice, differently for a believer and skeptic',async()=>{
 const {parseSaveImport,prepareSaveExport}=await import('../public/save-transfer.js');
 const beliefs=createResidentBeliefs({residents}),quiet=new Map([['hana','home:hana'],['tao','bench:10:-20']]);
 const frame=(minute,opts={})=>beliefs.observePracticeFrame({minute,active:true,quietSpots:quiet,...opts});
 assert.equal(frame(100),0);assert.equal(frame(100),0);
 assert.equal(frame(101,{active:false}),0);
 assert.equal(frame(102),0);assert.equal(frame(103),2);
 assert.equal(frame(104),0);
 assert.equal(frame(1539),0,'an elapsed-day jump is not a lived session');
 assert.equal(frame(1540),2);
 const before=Object.fromEntries(beliefs.practiceGodView().map(r=>[r.residentId,r]));
 assert.equal(before.hana.conviction,'foi présente');assert.equal(before.tao.conviction,'scepticisme préservé');
 assert.equal(before.tao.practice,'visualisation');
 for(const m of [2880,4320,5760]){
  assert.equal(frame(m),0);
  assert.equal(frame(m+1),2);assert.equal(frame(m+1),0);assert.equal(frame(m+2),0);
 }
 const all=beliefs.practiceGodView(),hana=all.find(r=>r.residentId==='hana'),tao=all.find(r=>r.residentId==='tao');
 assert.equal(hana.conviction,'foi plus ancrée');assert.equal(hana.again,'envie régulière');
 assert.equal(tao.conviction,before.tao.conviction);assert.notEqual(tao.again,before.tao.again);
 assert.equal(all.length,2);assert.equal(tao.count,5);
 assert.deepEqual(beliefs.snapshot().learning,{project:0,job:0,home:0});assert.deepEqual(beliefs.snapshot().rows,[]);
 const saved=beliefs.snapshot(),people=residents.map(r=>typeof r==='string'?{id:r}:{id:r.id});
 const save=parseSaveImport(prepareSaveExport({version:1,minute:5762,residents:people,residentBeliefs:saved},{exportedAt:1700000000000}).text).save;
 const restored=createResidentBeliefs({residents,saved:save.residentBeliefs});
 assert.deepEqual(restored.practiceGodView(),all);
 assert.equal(restored.observePracticeFrame({minute:5763,active:true,quietSpots:quiet}),0);
 assert.equal(validateResidentBeliefs({...saved,sessions:[{...saved.sessions[0],count:31}]},residents),false);
 assert.equal(validateResidentBeliefs({...saved,sessions:[{...saved.sessions[0],conversion:true}]},residents),false);
});

test('ARCH-T40: the real reflection hook cannot advance stock, override refusal or replace a normal work shift',async()=>{
 const {readFileSync}=await import('node:fs');
 const {lifePlan}=await import('../simulation.mjs');
 const {createPlayerShopOrders}=await import('../public/player-shop-orders.js');
 const {createGodLighting}=await import('../public/god-lighting.js');
 const {createRelationships,advanceRelationship}=await import('../relationships.mjs');
 const {residentObjectWish}=await import('../public/resident-beliefs.js');
 const {prepareSaveExport,parseSaveImport}=await import('../public/save-transfer.js');
 const authored=[{id:'remy',outlook:'believer',credits:25},{id:'nova',outlook:'skeptic',credits:12}],life={minute:1260,paused:false};
 const shopInitial=createPlayerShopOrders().snapshot();shopInitial.stock['electronique:lampe']=0;
 let mutations=0,saves=0;
 const shop=createPlayerShopOrders({saved:shopInitial,authorizeSupplier:()=>{mutations++;return true;},
   settlePurchase:()=>{mutations++;return true;},onEvent:()=>mutations++});
 const lighting=createGodLighting(),initialLighting=lighting.snapshot();
 const ask=advanceRelationship(createRelationships(),{npcId:'nova',message:'Est-ce que je peux visiter ton appartement ?',day:1});
 assert.equal(ask.invitation.status,'declined');
 const beforeRelation=structuredClone(ask.state);
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const extract=source.slice(source.indexOf('let lastReflectionMinute='),source.indexOf('\npersonalInitiatives=createResidentInitiatives('));
 const setup=new Function('residentBeliefs','npcs','life','document','worldSession','residentPresence','playerShop',
  'residentObjectWish','personalInitiatives','cityDirector','saveLife',extract+';return observeResidentReflections;');
 const mount=beliefs=>setup(beliefs,authored,life,{hidden:false},{owned:true},
  n=>({benchSeated:n.plan.kind==='leisure',position:{x:8,z:-16}}),
  shop,residentObjectWish,{report:()=>null},{overview:()=>({materials:0})},()=>saves++);
 let beliefs=createResidentBeliefs({residents:authored}),tick=mount(beliefs);
 assert.equal(beliefs.observeVisitRefusal({residentId:'nova',minute:1100,decision:ask.invitation,access:'resident-refused'}),true);
 const visit=beliefs.refusalGodView();
 const dwell=new Set();
 for(let day=0;day<7;day++){
  for(const minute of [600,780,1080,1200,1260,1261,1262,1320,1321]){
   life.minute=day*1440+minute;
   for(const n of authored)n.plan=lifePlan(n.id,life.minute);
   const before=structuredClone(authored);
   dwell.add(authored[0].plan.kind);tick();
   assert.deepEqual(authored,before,'practice does not mutate activity, needs or wallet');
  }
  if(day===2){
   const save=parseSaveImport(prepareSaveExport({version:1,minute:life.minute,residents:authored.map(n=>({id:n.id})),
    residentBeliefs:beliefs.snapshot()},{exportedAt:1700000000000}).text).save;
   beliefs=createResidentBeliefs({residents:authored,saved:save.residentBeliefs});tick=mount(beliefs);
  }
 }
 for(const activity of ['work','meal','social','leisure'])assert.ok(dwell.has(activity),activity);
 assert.ok(saves>=7);
 const remy=beliefs.practiceGodView().find(r=>r.residentId==='remy');
 assert.equal(remy.count,7);assert.equal(remy.conviction,'foi plus ancrée');
 const wait=beliefs.godView().find(r=>r.residentId==='remy');
 assert.equal(wait.stockSeenMinute,null);assert.equal(wait.blockedBy,'stock');assert.equal(wait.proofId,null);
 assert.deepEqual(beliefs.refusalGodView(),visit);assert.deepEqual(ask.state,beforeRelation);
 assert.deepEqual(shop.snapshot(),shopInitial);assert.equal(mutations,0);
 assert.deepEqual(lighting.snapshot(),initialLighting);
 assert.deepEqual(beliefs.snapshot().learning,{project:0,job:0,home:0});
 assert.match(source,/Souhait toujours différé, article en rupture/);
});

test('a quiet project reflection never starts while Nova cleans, does laundry, or is still moving',async()=>{
 const {readFileSync}=await import('node:fs');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const extract=source.slice(source.indexOf('let lastReflectionMinute='),source.indexOf('\npersonalInitiatives=createResidentInitiatives('));
 const n={id:'nova',plan:{kind:'leisure',place:'home',homeTask:'clean'},energy:70,hunger:23,toilet:25,credits:20};
 const life={minute:714,paused:false};let view={ownHome:true};
 const ledger=createResidentBeliefs({residents:[n]});
 const tick=new Function('life','document','worldSession','residentBeliefs','npcs','residentPresence','playerShop','residentObjectWish','personalInitiatives','cityDirector','saveLife',extract+';return observeResidentReflections;')(
 life,{hidden:false},{owned:true},ledger,[n],()=>view,{},()=>null,{report:()=>({goal:'Ouvrir une maison des mémoires'})},{},()=>{});
 tick();
 for(const task of ['laundry','repair','food-prep']){life.minute++;n.plan.homeTask=task;tick();}
 assert.equal(ledger.privateView('nova'),null);assert.deepEqual(ledger.practiceGodView(),[]);
 life.minute++;n.plan.homeTask='personal';view={ownHome:true,walking:true};tick();
 assert.equal(ledger.privateView('nova'),null);
 view={ownHome:true};life.minute++;tick();
 assert.equal(ledger.privateView('nova').minute,life.minute);
 assert.equal(n.credits,20);
});
