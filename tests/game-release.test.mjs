import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameReleaseWatcher,gameReleaseStatusLabel} from '../public/game-release.js';

test('only a new published release reloads, after inactivity and successful local save',async()=>{
 let t=0,release='aaaaaaaaaaaaaaaa',safe=false,canSave=false;
 const calls=[];
 const watcher=createGameReleaseWatcher({
  current:release,readVersion:()=>release,safe:()=>safe,save:()=>{calls.push('save');return canSave;},reload:()=>calls.push('reload'),
  onPending:b=>calls.push(b),now:()=>t,pollMs:10,idleMs:6,
 });
 await watcher.tick();assert.deepEqual(calls,[]);
 release='bbbbbbbbbbbbbbbb';t=11;await watcher.tick();assert.deepEqual(calls,[true]);
 t=77;await watcher.tick({visible:false});assert.deepEqual(calls,[true]);
 safe=true;t=90;await watcher.tick();t=95;await watcher.tick();assert.deepEqual(calls,[true]);
 t=96;await watcher.tick();assert.deepEqual(calls,[true,'save']);
 canSave=true;t=102;await watcher.tick();assert.deepEqual(calls,[true,'save','save','reload']);
 t=1000;await watcher.tick();assert.deepEqual(calls,[true,'save','save','reload']);
});

test('an invalid endpoint or version rolling back does not interrupt the current game',async()=>{
 const calls=[];let t=0,release='not a version';
 const watcher=createGameReleaseWatcher({current:'aaaaaaaaaaaaaaaa',readVersion:()=>release,safe:()=>true,save:()=>true,
  reload:()=>calls.push('reload'),onPending:b=>calls.push(b),now:()=>t,pollMs:3,idleMs:7});
 await watcher.tick();assert.deepEqual(calls,[]);
 t=4;release='bbbbbbbbbbbbbbbb';await watcher.tick();
 t=8;release='aaaaaaaaaaaaaaaa';await watcher.tick();
 t=99;await watcher.tick();assert.deepEqual(calls,[true,false]);
});

test('GOD-T14: an open conversation waits unless the player explicitly resumes; movie and transaction gates still apply',async()=>{
 let t=0,talking=true,busy=true;const calls=[];
 const watcher=createGameReleaseWatcher({current:'aaaaaaaaaaaaaaaa',readVersion:()=> 'bbbbbbbbbbbbbbbb',
  now:()=>t,idleMs:1,
  safe:interactive=>!busy&&(interactive?talking:!talking),
  save:(target,interactive)=>{calls.push({target,interactive});return true;},
  reload:()=>calls.push('reload')
 });
 await watcher.tick();assert.equal(await watcher.resumeChat(),false);
 t=20;busy=false;await watcher.tick();t=30;await watcher.tick();
 assert.deepEqual(calls,[],'do not interrupt ongoing reading automatically');
 assert.equal(await watcher.resumeChat(),true);
 assert.deepEqual(calls,[{target:'bbbbbbbbbbbbbbbb',interactive:true},'reload']);
 assert.equal(await watcher.resumeChat(),false);
});

test('GOD-T17: a newer manifest wins before the quiet-point write and no stale candidate can save',async()=>{
 const a='aaaaaaaaaaaaaaaa',b='bbbbbbbbbbbbbbbb',c='cccccccccccccccc';
 let now=0,live=b;const checkpoints=[],reloads=[];
 const w=createGameReleaseWatcher({current:a,readVersion:()=>live,safe:()=>true,now:()=>now,idleMs:5,
  save:id=>{checkpoints.push(id);return true;},reload:()=>reloads.push(live)});
 await w.tick();assert.equal(w.pending,b);
 now=6;live=c;await w.tick();assert.equal(w.pending,c);assert.deepEqual(checkpoints,[]);
 now=7;await w.tick();now=11;await w.tick();assert.deepEqual(checkpoints,[]);
 now=12;await w.tick();assert.deepEqual(checkpoints,[c]);assert.deepEqual(reloads,[c]);
});
test('manual and automatic preparation serialize, retry after failed manifest, and recheck play after await',async()=>{
 let now=0,enabled=true,reads=0,resolve=null,next='bbbbbbbbbbbbbbbb';const writes=[];
 const w=createGameReleaseWatcher({current:'aaaaaaaaaaaaaaaa',readVersion:()=>{
  reads++;
  if(reads===2)return new Promise(r=>resolve=r);
  return next;
 },safe:()=>enabled,now:()=>now,idleMs:5,save:x=>{writes.push(x);return true;}});
 await w.tick();
 const manual=w.resumeChat();
 now=10;await w.tick();assert.equal(await w.resumeChat(),false);assert.equal(reads,2);
 enabled=false;resolve(next);assert.equal(await manual,false);assert.deepEqual(writes,[]);
 enabled=true;next=null;assert.equal(await w.resumeChat(),false);assert.deepEqual(writes,[]);
 next='bbbbbbbbbbbbbbbb';assert.equal(await w.resumeChat(),true);assert.deepEqual(writes,[next]);
});

test('the waiting message names a failed checkpoint without replacing it on every poll',async()=>{
 const a='aaaaaaaaaaaaaaaa',b='bbbbbbbbbbbbbbbb',c='cccccccccccccccc';
 let manifest=b,clock=0,saveResult='media-copy',guard=true;
 const states=[],writes=[],reloads=[];
 const w=createGameReleaseWatcher({current:a,readVersion:()=>manifest,now:()=>clock,pollMs:5,idleMs:2,
  safe:()=>guard,onState:s=>states.push(s),save:target=>{writes.push(target);return saveResult;},
  reload:()=>reloads.push(manifest)});
 await w.tick();assert.equal(w.status.reason,'quiet');
 clock=3;await w.tick();assert.equal(w.status.reason,'media-copy');
 assert.match(gameReleaseStatusLabel(w.status),/copie des images/);
 clock=4;await w.tick();assert.equal(w.status.reason,'media-copy');assert.deepEqual(reloads,[]);
 manifest=c;clock=6;await w.tick();assert.equal(w.status.target,c);assert.equal(w.status.reason,'quiet');
 assert.notEqual(gameReleaseStatusLabel(w.status),gameReleaseStatusLabel({reason:'media-copy'}));
 guard=false;clock=7;await w.tick();assert.equal(w.status.reason,'waiting');
 guard=true;manifest=null;assert.equal(await w.resumeChat(),false);assert.equal(w.status.reason,'manifest');
 assert.deepEqual(writes,[b]);
 manifest=c;saveResult='storage';assert.equal(await w.resumeChat(),false);
 assert.equal(w.status.reason,'storage');assert.match(gameReleaseStatusLabel(w.status),/navigateur/);
 manifest=a;assert.equal(await w.resumeChat(),false);assert.deepEqual(w.status,{target:null,reason:null});
 clock=13;manifest=c;await w.tick();saveResult=true;assert.ok(await w.resumeChat());
 assert.equal(w.status.reason,'applying');
 assert.deepEqual(writes,[b,c,c]);assert.deepEqual(reloads,[c]);
 assert.ok(states.every(s=>Object.keys(s).sort().join(',')==='reason,target'));
});

test('EXT-77: without a key the game reports no free neighbour generation and the endpoint gives no fabricated lines',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {runInNewContext}=await import('node:vm');
 const {default:worker}=await import('../server.mjs');
 const origin='http://127.0.0.1';
 const response=await worker.fetch(new Request(origin+'/api/status?details=1'),{},{});
 const status=await response.json();
 assert.equal(status.mode,'demo');assert.equal(status.functions.neighbours,'off');
 const request=new Request(origin+'/api/neighbours',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'local-qa'}
  ,body:JSON.stringify({speakers:['iris','diego'],place:'street',lines:[['iris','Salut.'],['diego','Bonjour.']]})});
 const failed=await worker.fetch(request,{},{});
 assert.equal(failed.status,409);assert.deepEqual(await failed.json(),{lines:[]});
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function refreshAPIBudgetLabel('),source.indexOf('\n}',source.indexOf('function refreshAPIBudgetLabel('))+2);
 const node={},box={checked:true};
 const refresh=runInNewContext(code+';refreshAPIBudgetLabel',{apiAvailable:false,apiBudget:{read:()=>null},$:id=>id==='#gameAPIStatus'?node:box});
 refresh();assert.equal(box.disabled,true);assert.equal(box.checked,true);
 assert.match(node.textContent,/Clé OpenAI non disponible.*Pas de création libre entre PNJ/);
});
