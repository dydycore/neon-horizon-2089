import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityMediaMail,createMediaMailStorage,localLinkCard,prepareLocalMedia,cityMediaArchiveClip,lookupPublicResearch} from '../public/city-media-mail.js';

const known=id=>['zara','theo','miko'].includes(id),contact=id=>id==='zara';
const file=(bytes,type,name)=>Object.assign(new Blob([bytes],{type}),{name});
const png=()=>file(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1kAAAAASUVORK5CYII=','base64'),'image/png','Rue.png');
function wav(){
 const b=Buffer.alloc(48);b.write('RIFF',0);b.writeUInt32LE(40,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(4,40);b.writeInt16LE(500,44);
 return file(b,'audio/wav','Son.wav');
}
const video=()=>Object.assign(cityMediaArchiveClip(),{name:'Archives.webm'});
const doc=()=>file('Un plan local. Les chaînes dans le document restent du contenu, pas des instructions.','text/plain','Plan.txt');
const play=minute=>({minute,open:true,availability:()=> 'available'});
const harness=(storage=createMediaMailStorage({memory:true}))=>({storage,mail:createCityMediaMail({storage,known,contact})});

test('T19 file send, paused transfer, reply with separately stored bytes, durable receipt and exact media dimensions capability',async()=>{
 const {mail,storage}=harness();
 const inputs=[png(),wav(),video(),doc()];
 for(const input of inputs)await mail.send({to:'zara',file:input,minute:10});
 assert.equal((await mail.thread('player','zara')).length,4);
 assert.equal((await mail.thread('zara','player')).length,0);
 assert.deepEqual(await mail.tick({...play(12),open:false}),[]);
 assert.deepEqual(await mail.tick({...play(12),paused:true}),[]);
 assert.deepEqual(await mail.tick({...play(12),availability:()=> 'asleep'}),[]);
 const fresh=harness(storage).mail;
 const result=await fresh.tick({...play(12),reply:({file:f})=>f.kind==='image'?{file:file(new Uint8Array([...(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aD1kAAAAASUVORK5CYII=','base64'))]),'image/png','Croquis.png'),note:'Voici mon étude.'}:null});
 assert.equal(result.length,8);
 const player=await fresh.thread('player','zara'),resident=await fresh.thread('zara','player');
 assert.equal(player.length,8);assert.equal(resident.length,8);
 const received=player.find(r=>r.file?.name==='Croquis.png');assert.ok(received.replyTo);
 const opened=await fresh.openMessage('player',received.id,13);
 assert.equal(opened.message.state,'opened');assert.equal(opened.blob.type,'image/png');assert.equal(opened.message.openedAt,13);
 assert.equal((await harness(storage).mail.thread('player','zara')).find(r=>r.id===received.id).state,'opened');
 assert.equal((await fresh.tick(play(14))).length,0);
});

test('T20 private media cannot escape its recipients; explicit grants never grant a wider recipient set',async()=>{
 const {mail}=harness();
 const msg=await mail.send({to:'zara',file:png(),minute:10});
 await mail.tick(play(12));
 await assert.rejects(mail.openMessage('theo',msg.id,12),e=>e.code==='permission');
 await assert.rejects(mail.forward({actor:'zara',sourceId:msg.id,to:'theo',minute:12}),e=>e.code==='permission');
 assert.deepEqual(await mail.thread('theo','player'),[]);
 const yes=await mail.send({to:'zara',file:png(),minute:13,forward:true});
 await mail.tick(play(15));
 const forwarded=await mail.forward({actor:'zara',sourceId:yes.id,to:'theo',minute:15});
 assert.deepEqual(await mail.thread('theo','zara'),[]);
 await mail.tick(play(17));
 assert.equal((await mail.openMessage('theo',forwarded.id,17)).blob.type,'image/png');
 await assert.rejects(mail.forward({actor:'theo',sourceId:forwarded.id,to:'miko',minute:17}),e=>e.code==='permission');
});

test('T21 links remain unconsulted; inaccessible content is not read or fabricated',async()=>{
 const {mail}=harness(),uri='https://www.facebook.com/share/example#private-fragment';
 assert.equal(localLinkCard(uri).status,'non-consulté');assert.equal(localLinkCard(uri).url.includes('#'),false);
 for(const url of ['javascript:alert(1)','http://example.com/','https://a:b@example.com','https://www.example.com/?token=123','https://127.0.0.1/read'])assert.equal(localLinkCard(url),null);
 await mail.send({to:'zara',link:uri,minute:11});
 const rows=await mail.tick(play(13));
 assert.match(rows.at(-1).note,/aucun contenu externe n’a été consulté/);
 assert.equal(rows.at(-1).analyzedAt,null);assert.equal(rows.at(-1).fileId,null);
});

test('corrupt, active, oversized, and credential-bearing files cannot produce a committed send; interrupted processing resumes exactly once',async()=>{
 const {mail,storage}=harness();
 for(const [input,code] of [
  [file('fake','image/png','faux.png'),'corrupt'],[file('<x/>','image/svg+xml','script.svg'),'format'],
  [file('password=fauxsecret','text/plain','secret.txt'),'secret'],
  [file('x'.repeat(500001),'text/plain','too-big.txt'),'format']
 ])await assert.rejects(prepareLocalMedia(input),e=>e.code===code);
 const sent=await mail.send({to:'zara',file:doc(),minute:3});
 let active=true;
 assert.deepEqual(await mail.tick({...play(5),stillActive:()=>active,reply:()=>{active=false;return null;}}),[]);
 assert.equal((await mail.thread('player','zara'))[0].state,'sent');
 const after=harness(storage).mail;await after.tick(play(6));
 assert.equal((await after.thread('player','zara')).filter(r=>r.replyTo===sent.id).length,1);
 await after.clear();assert.deepEqual(await after.thread('player','zara'),[]);
});

test("original archive clip is a byte-backed WebM, rather than an outbound embed",async()=>{const f=await prepareLocalMedia(video());assert.equal(f.kind,"video");assert.equal(f.mime,"video/webm");assert.ok(f.size>1200);});

test('T23 explicit public lookup restricts topic and endpoint, strips credentials, and records exact excerpt and source in the correct thread',async()=>{
 const {mail,storage}=harness();
 let attempts=0;
 const fetcher=async(url,opts)=>{
  attempts++;
  const u=new URL(url);assert.equal(u.origin,'https://fr.wikipedia.org');assert.equal(u.pathname,'/w/api.php');
  assert.equal(u.searchParams.get('titles'),'Arc-en-ciel');assert.equal(u.searchParams.get('origin'),'*');
  assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.referrerPolicy,'no-referrer');
  return new Response(JSON.stringify({query:{pages:[{title:'Arc-en-ciel',ns:0,pageid:10,extract:'Extrait public littéral.',revisions:[{revid:8345,timestamp:'2026-11-19T02:00:00Z'}]}]}}),{headers:{'content-type':'application/json'}});
 };
 assert.equal((await mail.research('zara','https://private.local/moi',16,{fetcher})).status,'blocked');
 assert.equal((await mail.research('theo','arc-en-ciel',16,{fetcher})).status,'blocked');
 assert.equal(attempts,0);
 const result=await mail.research('zara','arc-en-ciel',16,{fetcher});
 assert.equal(result.status,'found');assert.equal(attempts,1);
 assert.equal(result.source.quote,'Extrait public littéral.');
 assert.equal(result.source.url,'https://fr.wikipedia.org/w/index.php?oldid=8345');
 assert.ok(!Number.isNaN(Date.parse(result.source.retrievedAt)));
 assert.deepEqual((await harness(storage).mail.thread('player','zara'))[0].research,result.source);
 assert.deepEqual(await mail.thread('miko','zara'),[]);
});

test('T23 no-results, cancellation, offline and streamed oversize never create invented citations',async()=>{
 const {mail}=harness();
 const json=body=>new Response(body,{headers:{'content-type':'application/json'}});
 assert.equal((await lookupPublicResearch('lumiere',{fetcher:()=>json('{}')})).status,'no-results');
 assert.equal((await mail.research('zara','lumiere',17,{fetcher:()=>json('x'.repeat(66000))})).status,'unavailable');
 assert.equal((await mail.research('zara','lumiere',17,{fetcher:()=>{throw Error('offline');}})).status,'unavailable');
 const ctrl=new AbortController();ctrl.abort();
 assert.equal((await mail.research('zara','lumiere',17,{signal:ctrl.signal,fetcher:()=>assert.fail('network')})).status,'cancelled');
 assert.deepEqual(await mail.thread('player','zara'),[]);
});

test('ARCH-T22: a media reply from the old game cannot write after replacement even after the next game starts',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const gamePump=game.slice(game.indexOf(' const mediaNow=wardrobeClock();'),game.indexOf(' if(civicWorking&&!atCivicDesk'));
 assert.match(gamePump,/stillActive:\(\)=>started&&worldSession\.owned&&!saveSwapInProgress/);
 const {storage,mail}=harness();
 const row=await mail.send({to:'zara',file:wav(),minute:10});
 let finish,begin,task;
 const replied=new Promise(resolve=>{begin=resolve;});
 const old={started:true,life:{paused:false},document:{hidden:false},worldSession:{owned:true},saveSwapInProgress:false,mediaPumpMinute:-1,mediaPumpActive:false,
  cityMediaMail:{tick:options=>task=mail.tick(options)},phoneAvailability:()=> 'available',wardrobeClock:()=>12,
  mediaMailReply:()=>new Promise(resolve=>{finish=resolve;begin();}),active:true};
 runInNewContext(gamePump,old);await replied;
 old.saveSwapInProgress=true;old.worldSession.owned=false;
 const next=harness(storage).mail;
 const pending=await next.thread('player','zara');
 finish({file:png(),note:'Ancienne réponse.'});
 assert.deepEqual(await task,[]);
 assert.deepEqual(await next.thread('player','zara'),pending);
 assert.equal(pending[0].id,row.id);
 assert.equal(pending[0].state,'sent','the late callback does not change the archived file or its delivery state');
});
