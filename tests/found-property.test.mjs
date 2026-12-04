import test from 'node:test';
import assert from 'node:assert/strict';
import {createFoundProperty,validateFoundProperty,PUBLIC_KEYRING} from '../public/found-property.js';

test('one actual keyring can go from reachable pavement to one finder and then the real desk',()=>{
 const key=PUBLIC_KEYRING;
 let clock=780,clear=false,clerk=true;
 const view={sora:{id:'sora',kind:'street',place:key.place,x:key.x+.6,z:key.z,walking:false}};
 const opts={presence:id=>view[id],canReach:()=>clear,deskReady:()=>clerk,now:()=>clock};
 let k=createFoundProperty(undefined,opts);
 assert.equal(k.ground,key);assert.equal(k.recall('sora'),null);
 assert.equal(k.find('sora'),false,'a nearby object behind an obstruction is not found');
 clear=true;view.sora.walking=true;
 assert.equal(k.find('sora'),false,'no collection while walking');
 view.sora.walking=false;assert.equal(k.find('sora'),true);
 assert.equal(k.ground,null);assert.equal(k.desk,null);assert.equal(k.carriedBy('sora')?.id,key.id);
 assert.equal(k.find('sora'),false);assert.equal(k.recall('ines'),null);
 k=createFoundProperty(JSON.parse(JSON.stringify(k.snapshot())),opts);
 assert.equal(k.carriedBy('sora').id,key.id);assert.equal(k.recall('sora').foundAt,780);
 assert.equal(k.deposit('sora'),false,'a plan is not actual presence at a counter');
 view.sora={...view.sora,kind:'room',venueId:'police'};
 clock=799;clerk=false;assert.equal(k.deposit('sora'),false,'the counter rejects an absent hand-off');
 clerk=true;assert.equal(k.deposit('sora'),true);assert.equal(k.deposit('sora'),false);
 assert.equal(k.carriedBy('sora'),null);assert.equal(k.desk.id,key.id);
 assert.deepEqual(k.recall('sora'),{id:key.id,label:key.label,foundAt:780,foundPlace:key.place,depositedAt:799,depositVenue:'police'});
 const restored=createFoundProperty(JSON.parse(JSON.stringify(k.snapshot())),opts);
 assert.equal(restored.desk.id,key.id);assert.equal(restored.ground,null);assert.equal(restored.carriedBy('sora'),null);
});
test('invented custody, times and receipt payloads fail closed',()=>{
 const empty=createFoundProperty().snapshot();
 for(const invalid of [{...empty,finder:'sora'},{...empty,finder:'ada',foundAt:1},{...empty,finder:'ines',foundAt:5,depositedAt:4},{...empty,claimedBy:'player'}]){
  assert.equal(validateFoundProperty(invalid),false);
  assert.deepEqual(createFoundProperty(invalid).snapshot(),empty);
 }
 assert.equal(validateFoundProperty(empty),true);
});

test('the real scene model only paints the canonical object when its custody is on the ground',async()=>{
 const {drawGroundKeyring}=await import('../public/found-property.js');
 const draws=[],api={box:(...args)=>draws.push(args),cylinder:(...args)=>draws.push(args)};
 assert.equal(drawGroundKeyring(null,api),false);
 assert.equal(drawGroundKeyring({...PUBLIC_KEYRING,x:99},api),false);assert.equal(draws.length,0);
 assert.equal(drawGroundKeyring(createFoundProperty().ground,api),true);
 assert.equal(draws.length,6);
 assert.ok(draws.every(d=>Math.hypot(d[0]-PUBLIC_KEYRING.x,d[2]-PUBLIC_KEYRING.z)<.3));
});

test('a real save export and update preserve custody and reject a lost or changed receipt',async()=>{
 const {prepareSaveExport,parseSaveImport,canResumeReleaseSave}=await import('../public/save-transfer.js');
 const foundProperty={version:1,id:PUBLIC_KEYRING.id,finder:'sora',foundAt:780,depositedAt:799};
 const save={version:1,minute:800,residents:[{id:'sora',credits:22}],foundProperty};
 assert.deepEqual(parseSaveImport(prepareSaveExport(save).text).save,save);
 assert.equal(canResumeReleaseSave(save,save),true);
 const {foundProperty:_,...lost}=save;
 assert.equal(canResumeReleaseSave(lost,save),false);
 assert.equal(canResumeReleaseSave({...save,foundProperty:{...foundProperty,depositedAt:798}},save),false);
 assert.throws(()=>prepareSaveExport({...save,foundProperty:{...foundProperty,finder:'cindy'}}),{code:'INVALID_SAVE'});
});

test('pickup holds the object on the ground until a full reachable gesture; cancel and reload cannot pick it up invisibly',async()=>{
 const {createFoundPickupSequence}=await import('../public/found-property.js');
 const at={...PUBLIC_KEYRING,x:PUBLIC_KEYRING.x+.7,id:'sora',kind:'street',walking:false};
 const ledger=createFoundProperty(undefined,{presence:()=>at,now:()=>780,canReach:()=>true});
 const seq=createFoundPickupSequence(ledger),step=(dt=.1,active=true)=>seq.step({id:'sora',dt,active});
 for(let i=0;i<6;i++){assert.equal(step().pose,'reach');assert.ok(ledger.ground);}
 assert.equal(step(.11,false),null);assert.ok(ledger.ground);
 for(let i=0;i<6;i++)step();at.walking=true;
 assert.equal(step(),null);assert.ok(ledger.ground);assert.equal(ledger.recall('sora'),null);
 at.walking=false;
 for(let i=0;i<6;i++)assert.equal(step().committed,false);
 const reloaded=createFoundPickupSequence(ledger);
 assert.equal(reloaded.step({id:'sora',dt:.1,active:true}).committed,false);
 const taken=step();assert.equal(taken.pose,'recover');assert.ok(taken.committed);
 assert.equal(ledger.ground,null);assert.ok(ledger.carriedBy('sora'));
 for(let i=0;i<9;i++)step();
 assert.equal(step(),null);assert.ok(ledger.carriedBy('sora'));
});

test('the renderable pickup gesture plants the feet and brings a hand down toward a reachable object',async()=>{
 const {residentActivityPose}=await import('../public/visuals.js');
 const {createExactMeshCache}=await import('../public/resident-pose-cache.js');
 const actor={id:'sora',profile:{index:4},walking:false,held:false,route:[],plan:{kind:'leisure'},streetTransitionPhase:'street'};
 const at=(pose,phase,extra={})=>residentActivityPose({...actor,foundPickup:{pose,phase},...extra},1);
 const ready=at('reach',0),down=at('reach',1),rising=at('recover',.65);
 assert.equal(down.kind,'pick-found');assert.equal(down.prop,null);
 assert.ok(down.hands[1][1]<.13&&down.hands[1][2]>.4);assert.ok(rising.hands[1][1]>down.hands[1][1]);
 assert.deepEqual(down.legs.map(n=>n.foot),ready.legs.map(n=>n.foot));
 assert.ok(down.labelHeight<ready.labelHeight);assert.ok(down.legs[1].hip[1]<ready.legs[1].hip[1]);
 assert.notEqual(at('reach',1,{walking:true}).kind,'pick-found');
 assert.notEqual(at('reach',1,{held:true}).kind,'pick-found');
 assert.notEqual(at('reach',1,{streetTransitionPhase:'entering'}).kind,'pick-found');
 const cache=createExactMeshCache(residentActivityPose);
 const high=cache.mesh({...actor,foundPickup:{pose:'reach',phase:0}},1);
 const low=cache.mesh({...actor,foundPickup:{pose:'reach',phase:1}},1);
 assert.notDeepEqual(low.hands,high.hands,'lower graphics tiers cannot freeze the pickup phases');
});

test('the real life simulation walks Sora to the public errand without skipping her work or inventing the find',async()=>{
 const {characters}=await import('../characters.mjs');
 const {createLifeSimulation,lifePlan}=await import('../simulation.mjs');
 const {createFoundPickupSequence}=await import('../public/found-property.js');
 const {residentActivityPose}=await import('../public/visuals.js');
 const opt={openAvenue:true,pocketVisits:true,foundPropertyRound:true,startMinute:1149,minutesPerSecond:1/60};
 const s=createLifeSimulation(characters,null,0,opt);let seconds=0,walking=false;
 const actor=()=>s.get('sora');
 const ledger=createFoundProperty(undefined,{now:()=>Math.floor(s.minute),canReach:()=>true,presence:id=>{
  const a=s.get(id);return a?.plan.outdoor?{...a,kind:'street',place:a.plan.place}:null;
 }});
 const actions=createFoundPickupSequence(ledger);
 assert.equal(actor().plan.kind,'work');
 assert.equal(lifePlan('sora',1156).stage,'errand','no global alteration of the generic planner');
 while(s.minute<1170){
  s.advance(.1);seconds+=.1;
  if(actor().plan.stage==='property-round'&&actor().walking)walking=true;
  if(actor().plan.stage==='property-round'&&!actor().walking)break;
 }
 assert.ok(walking);assert.ok(seconds>180);assert.ok(ledger.ground);assert.equal(ledger.recall('sora'),null);
 let last,pose;
 for(let i=0;i<7;i++){
  last=actions.step({id:'sora',dt:.1,active:true});
  assert.ok(last);pose=residentActivityPose({...actor(),foundPickup:last},seconds+i*.1);
  assert.equal(pose.kind,'pick-found');
 }
 assert.equal(pose.hands[1][1]<.15,true);assert.equal(last.committed,true);
 assert.ok(ledger.carriedBy('sora'));assert.equal(ledger.ground,null);
});

test('a committed pickup carries a visible turquoise ring in the right hand, without a duplicate on the pavement',async()=>{
 const {residentActivityPose,residentMesh}=await import('../public/visuals.js');
 const {createExactMeshCache}=await import('../public/resident-pose-cache.js');
 const actor={id:'sora',profile:{index:4},route:[],streetTransitionPhase:'street'};
 const recovered={...actor,foundPickup:{pose:'recover',phase:.64,committed:true}};
 const unconfirmed={...actor,foundPickup:{...recovered.foundPickup,committed:false}};
 const pose=residentActivityPose(recovered,1);
 assert.equal(pose.prop,'found-keyring');
 assert.equal(residentActivityPose(unconfirmed,1).prop,null);
 assert.equal(residentActivityPose({...recovered,walking:true},1).prop,null);
 const colors=[];const body=residentMesh(unconfirmed,1,0).limbs,real=residentMesh(recovered,1,0).limbs;
 const [hx,hy,hz]=pose.hands[1];
 for(let i=0;i<real.length;i+=10)if(Math.abs(real[i+6]-.15)<.0001&&Math.abs(real[i+7]-.67)<.0001&&Math.abs(real[i+8]-.68)<.0001)colors.push(real.slice(i,i+3));
 assert.ok(real.length>body.length&&colors.length>=24);
 assert.ok(colors.every(([x,y,z])=>Math.abs(x-hx)<.07&&Math.abs(y-hy)<.12&&Math.abs(z-hz)<.065));
 const cache=createExactMeshCache(residentActivityPose);assert.equal(cache.mesh(unconfirmed,1).prop,null);
 assert.equal(cache.mesh(recovered,1).prop,'found-keyring');
 const {readFile}=await import('node:fs/promises');
 const game=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 assert.equal((game.match(/drawGroundKeyring\(/g)||[]).length,1);
 assert.ok(game.indexOf('foundPickup.step(')<game.indexOf('drawGroundKeyring('),'ground is rendered from the post-contact custody state');
});
