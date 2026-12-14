import test from 'node:test';
import assert from 'node:assert/strict';
import {observeWorldScene,observedBeverage,validWorldEvidence} from '../world-observation.mjs';
import worker from '../server.mjs';

const receipt={place:'bar',units:1,clerkId:'oscar'};
const drink={npc:'tao',minute:793,action:'bar_drink',cost:4,note:'Boit un verre de ferment alcoolisé servi au Virage.',receipt};
test('read-only witness excludes destinations, private locations, obscured items and unrelated purchases',()=>{
 const actors=[{id:'tao',x:0,z:0},{id:'iris',x:1,z:0},{id:'noor',x:2,z:0}];
 const snapshot=observeWorldScene({minute:800,actors,portraits:id=>id==='tao'?'Cheveux courts.':'',
  presence:id=>id==='tao'?{kind:'room',loc:{type:'venue',venueId:'bar'},label:'Bar du Virage'}:
    id==='iris'?{kind:'private',ownHome:true}:{kind:'transit'},
  objects:[{x:1,z:0,label:'Table d’appoint'},{x:1,z:1,label:'Plateau derrière un mur'},{x:1,z:10,label:'Objet trop loin'}],
  transactions:[{...drink,npc:'iris'},drink],canSee:(_,o)=>!o.label.includes('mur')});
 assert.deepEqual(snapshot.map(x=>x.id),['tao']);
 assert.deepEqual(snapshot[0].visible,['Table d’appoint']);
 assert.equal(snapshot[0].drink.drink,'ferment');
 assert.equal(snapshot[0].appearance,'Cheveux courts.');
 assert.equal(observedBeverage([{...drink,receipt:undefined}], 'tao',800),null);
 assert.equal(observedBeverage([{...drink,note:'Sert un ferment à Cindy.'}], 'tao',800),null);
 assert.equal(observedBeverage([drink], 'tao',900),null);
 assert.ok(validWorldEvidence(snapshot,id=>id==='tao',800));
 assert.equal(validWorldEvidence([{...snapshot[0],number:'Privé'}],()=>true,800),false);
});

test('God and a resident’s private fictional thought both get evidence through configured OpenAI paths',async()=>{
 const origin='https://observation.test',previous=globalThis.fetch,calls=[];
 const world=[{id:'tao',place:'Bar du Virage',appearance:'Cheveux courts.',visible:['Table d’appoint'],drink:observedBeverage([drink],'tao',800)}];
 const post=(path,body)=>worker.fetch(new Request(origin+path,{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'observer'},body:JSON.stringify(body)}),{OPENAI_API_KEY:'substitute-key'});
 globalThis.fetch=async(_,opts)=>{
  assert.equal(opts.headers.Authorization,'Bearer substitute-key');
  const request=JSON.parse(opts.body);assert.equal(request.store,false);
  const context=JSON.parse(request.input);assert.deepEqual(context.world,world);calls.push(request);
  const value=context.scene==='pensee'?{lines:['Je vais chercher une place tranquille.'],thoughts:['']}:{advice:'Le verre a été servi au Virage.',change:'aucun'};
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(value)}]}]});
 };
 try{
  const path='/api/god';
  assert.equal((await post(path,{residents:50,minute:800,seatCases:0,paused:false,world})).status,200);
  const g={place:'bar',speakers:['tao'],generation:{minute:800,nonce:'0000000000000001',scene:'pensee',turns:['tao'],thoughts:true,
   actors:[{id:'tao',activity:'leisure',detail:'',hunger:30,energy:80,social:50,emotion:'joie'}],encounters:[],world,
   relationship:{count:0,affinity:0,friendship:0,love:0,professional:0,rivalry:0}}};
  const response=await post('/api/neighbours',g);
  assert.equal(response.status,200);assert.match((await response.json()).lines?.[0]||'',/place tranquille/);
  assert.equal(calls.length,2);
 } finally{globalThis.fetch=previous;}
});

test('ARCH-T29: an observer only sees its own dossier and cannot apply or approve changes',async()=>{
 const {createGodTeam}=await import('../public/god-team.js');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const origin='https://god-mission.test',old=globalThis.fetch;
 const workshop=createGodWorkshop(),target='building-3:venue:cafe';
 workshop.record({kind:'assise',target,venue:'cafe',reason:'blocked',minute:800});
 const scene=createGodTeam(null,{release:'trial',reads:workshop.list,active:()=>true});
 scene.observe(800);scene.observe(800);
 const id=scene.view().missions[0].id,ticket=scene.startAnalysis(id,800);
 assert.ok(ticket);
 const body={residents:50,minute:800,seatCases:1,paused:false,mission:ticket.mission};
 const post=(data,user='observer')=>worker.fetch(new Request(origin+'/api/god',{method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':user},body:JSON.stringify(data)}),{OPENAI_API_KEY:'fixture-key'});
 const advice='Observer le personnage à proximité de la chaise.';
 let calls=0,value;
 globalThis.fetch=async(_,opts)=>{
  calls++;assert.equal(opts.headers.Authorization,'Bearer fixture-key');
  const req=JSON.parse(opts.body);
  const {currentRules,documentReferences,...payload}=JSON.parse(req.input);
  assert.ok(documentReferences.length<=2&&documentReferences.every(r=>r.kind==='reference-documentaire'&&r.excerpt.length<=400));
  assert.deepEqual(payload,{minute:800,mission:ticket.mission});
  assert.ok(currentRules.length&&currentRules.length<=2);
  assert.equal(req.store,false);assert.equal(req.tools,undefined);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(value)}]}]});
 };
 try{
  for(const invalid of [
   {...body,paused:true},
   {...body,world:[]},
   {...body,mission:{...body.mission,command:'deploy'}},
   {...body,mission:{...body.mission,reason:'grant_write'}},
   {...body,mission:{...body.mission,target:'https://example.invalid/private'}},
   {...body,mission:{...body.mission,image:'data:image/png;base64,AA=='}},
   {...body,mission:{...body.mission,worker:'service'}},
   {...body,mission:{...body.mission,expected:'screen_frames'}}
  ])assert.equal((await post(invalid)).status,400);
  assert.equal(calls,0);
  for(const [i,rejected] of [
   {advice,next:'verifier_effet',verified:true,change:'deploy'},
   {advice:advice+' https://example.invalid',next:'verifier_effet'},
   {advice,next:'grant_write'}
  ].entries()){
   value=rejected;assert.equal((await post(body,'invalid-'+i)).status,502);
  }
  value={advice,next:'verifier_effet'};
  const r=await post(body);assert.equal(r.status,200);
  const data=await r.json();
  assert.deepEqual(data,{advice,next:'verifier_effet',mode:'openai'});
  assert.ok(scene.finishAnalysis(ticket,{note:data.advice,next:data.next,minute:800}));
  assert.equal(scene.view().missions[0].state,'awaiting');
  assert.equal(scene.view().missions[0].analysis.note,advice);
  assert.equal(workshop.list()[0].proof,null);
  assert.equal(workshop.list().length,1);
 } finally {globalThis.fetch=old;}
});

test('valid spoken exchanges survive missing or unusable private thoughts from OpenAI',async()=>{
 const origin='https://neighbour-spoken.test',old=globalThis.fetch;
 const spoken=['Tu passes à la cantine plus tard ?', 'Oui, j’ai de la place à ma table.'];
 globalThis.fetch=async()=>Response.json({output:[{type:'message',content:[{type:'output_text',
  text:JSON.stringify({lines:spoken,thoughts:['<span>invalide</span>']})}]}]});
 const ids=['tao','iris'];
 const scene={place:'bar',speakers:ids,generation:{minute:800,nonce:'0000000000000002',scene:'discussion',
  turns:ids,thoughts:true,world:[],encounters:[],
  actors:ids.map(id=>({id,activity:'leisure',detail:'',hunger:30,energy:75,social:50})),
  relationship:{count:1,affinity:1,friendship:30,love:0,professional:0,rivalry:0}}};
 try{
  const result=await worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',headers:{origin,
   'content-type':'application/json','oai-authenticated-user-id':'nearby-speech'},body:JSON.stringify(scene)}),{OPENAI_API_KEY:'fixture'});
  assert.deepEqual(await result.json(),{lines:spoken,thoughts:['',''],mode:'openai'});
 }finally{globalThis.fetch=old;}
});

test('different voices can mix two-letter replies, fuller lines and sparse thoughts without dropping the exchange',async()=>{
 const origin='https://example.test',old=globalThis.fetch,ids=['diego','sol'],turns=['diego','sol','diego','sol','diego','sol'];
 const spoken=['T’as vu le reflet sur le mur ?','Oui.','Je bouge la lampe ?','OK','Le coin du mur reste sombre.','Laisse-le comme ça une seconde. J’aime bien le contraste avec le reste de la fresque.'];
 const thoughts=['T’as vu le reflet sur le mur ?','Pas envie de lui dire que j’ai raté la première couche.','Je ne voudrais pas l’interrompre.','Je vais attendre.','Ça m’inquiète un peu.','Je vais essayer.'];
 globalThis.fetch=async(_,opt)=>{
  const body=JSON.parse(opt.body),context=JSON.parse(body.input);
  assert.match(body.instructions,/ne.*pas parler tout le monde en poète/i);
  assert.match(body.instructions,/tours courts et longs/i);
  assert.match(body.instructions,/chaîne vide pour la plupart des tours/i);
  assert.notEqual(context.cast[0].voix,context.cast[1].voix);
  assert.deepEqual(context.turns,turns);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({lines:spoken,thoughts})}]}]});
 };
 const scene={place:'galerie',speakers:ids,generation:{minute:845,nonce:'d000000000000005',scene:'discussion',turns,
  thoughts:true,world:[],encounters:[],actors:ids.map(id=>({id,activity:'work',detail:'',hunger:30,energy:75,social:50})),
  relationship:{count:1,affinity:1,friendship:30,love:0,professional:30,rivalry:0}}};
 try{
  const result=await worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',headers:{origin,
   'content-type':'application/json','oai-authenticated-user-id':'distinct-voice-scene'},body:JSON.stringify(scene)}),{OPENAI_API_KEY:'fixture'});
  assert.equal(result.status,200);
  assert.deepEqual(await result.json(),{lines:spoken,thoughts:['',thoughts[1],thoughts[2],'','',''],mode:'openai'});
 }finally{globalThis.fetch=old;}
});

test('Sora recalls the conversation she actually had, not a keyring she never found',async()=>{
 const {recentPublicObjectTalk,publicObjectQuestion}=await import('../world-observation.mjs');
 const place=id=>['place','cafe'].includes(id);
 const rows=[
  {people:['sora','lucas'],place:'place',minute:840,outcome:'complete',
   lines:[['sora','Pas trouvé aujourd’hui un seul objet abandonné, ça t’étonne pas ?'],['lucas','Non, ça me surprend.']]},
  {people:['sora'],place:'place',minute:841,outcome:'thought',lines:[],thoughts:[['sora','J’ai trouvé le porte-clés.']]},
  {people:['sora','ada'],place:'home',minute:842,outcome:'complete',lines:[['sora','Je lui ai parlé du porte-clés.'],['ada','Ah.']]}
 ];
 const text='tu na aps aprler a ton amis que tu avais trouver un porte cles';
 const topic=publicObjectQuestion(text);
 assert.equal(topic,'keyring');
 assert.equal(publicObjectQuestion('tu lui en as parlé ?', [{content:'Je cherche mon porte-clés.'}]),'keyring');
 assert.equal(publicObjectQuestion('tu fais quoi ici', [{content:'Je cherche mon porte-clés.'}]),null);
 const evidence=recentPublicObjectTalk(rows,{resident:'sora',topic,minute:845,publicPlace:place});
 assert.deepEqual(evidence,{topic:'keyring',match:'general',partner:'lucas',place:'place',minute:840});
 assert.equal(recentPublicObjectTalk(rows,{resident:'ada',topic,minute:845,publicPlace:place}),null);
 const origin='https://example.test',old=globalThis.fetch;
 const request=(npc,content,fields={},subject='coherent-object')=>worker.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{
  origin,'content-type':'application/json','oai-authenticated-user-id':subject},body:JSON.stringify({npc,messages:[{role:'user',content}],...fields})}),{OPENAI_API_KEY:'fixture'});
 try{
  const world=[{id:'sora',place:'Place des possibles',visible:['Table de la place']}];
  globalThis.fetch=async(_,opt)=>{
   const body=JSON.parse(opt.body);
   assert.match(body.instructions,/Place des possibles/);
   assert.match(body.instructions,/Table de la place/);
   assert.match(body.instructions,/objets perdus avec Lucas/);
   return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Je n’en ai parlé à personne : c’est juste une observation.'}]}]});
  };
  const rejected=await request('sora',text,{objectTalk:{...evidence,partner:'sora'},world});
  assert.equal(rejected.status,400);
  const reply=await (await request('sora',text,{objectTalk:evidence,world})).json();
  assert.equal(reply.coherence,'denied_public_exchange');assert.match(reply.reply,/avec Lucas.*pas confirmer/);
  globalThis.fetch=async()=>Response.json({output:[{type:'message',content:[{type:'output_text',text:'J’ai vu un porte-clés.'}]}]});
  const unsupported=await (await request('sora','as tu trouve mon porte cles')).json();
  assert.equal(unsupported.coherence,'unconfirmed_item');assert.match(unsupported.reply,/ne peux pas confirmer/);
 }finally{globalThis.fetch=old;}
});

test('neighbour dialogue may discuss a lost object but cannot turn it into a confirmed find',async()=>{
 const {ungroundedPublicObjectClaim}=await import('../world-observation.mjs');
 assert.equal(ungroundedPublicObjectClaim(['Tu as vu un porte-clés ?', 'Non, je n’ai rien trouvé.']),-1);
 assert.equal(ungroundedPublicObjectClaim(['Tu as vu un porte-clés ?', 'Oui, je l’ai ramassé.']),1);
 const old=globalThis.fetch,origin='https://example.test',ids=['sora','lucas'];
 let lines=['Tu as vu un porte-clés ?', 'Oui, je l’ai ramassé.'];
 globalThis.fetch=async()=>Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({lines,thoughts:[]})}]}]});
 const send=(nonce)=>worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',headers:{origin,
  'content-type':'application/json','oai-authenticated-user-id':'lost-item-neighbours'},body:JSON.stringify({place:'place',speakers:ids,
  generation:{minute:845,nonce,scene:'discussion',turns:ids,thoughts:true,world:[],encounters:[],
   actors:ids.map(id=>({id,activity:'meal',detail:'',hunger:30,energy:75,social:50})),
   relationship:{count:1,affinity:1,friendship:30,love:0,professional:30,rivalry:0}}})}),{OPENAI_API_KEY:'fixture'});
 try{
  assert.deepEqual(await (await send('a000000000000005')).json(),{lines:[],coherence:'scene_unconfirmed_item',resident:'lucas'});
  lines=['Tu as vu un porte-clés ?', 'Non, je n’ai rien trouvé.'];
  assert.deepEqual(await (await send('b000000000000005')).json(),{lines,thoughts:['',''],mode:'openai'});
 }finally{globalThis.fetch=old;}
});

test('a promised photo album cannot be passed off as the Mnémothèque reading station',async()=>{
 const {libraryPhotoQuestion,unsupportedLibraryPhotoReferral,LIBRARY_EVENT_PHOTO_REPLY}=await import('../world-observation.mjs');
 const falseDirection='Tu pourras aller à la médiathèque voir les photos de mes événements.';
 assert.equal(unsupportedLibraryPhotoReferral(falseDirection),true);
 assert.equal(unsupportedLibraryPhotoReferral('Les photos ne sont pas à la médiathèque.'),false);
 assert.equal(unsupportedLibraryPhotoReferral('Les photos que je t’ai envoyées sont dans ton téléphone.'),false);
 assert.equal(unsupportedLibraryPhotoReferral(LIBRARY_EVENT_PHOTO_REPLY),false);
 assert.equal(libraryPhotoQuestion('Je ne trouve rien',falseDirection),true);
 const origin='https://fixture.test',old=globalThis.fetch;
 globalThis.fetch=async(_,opt)=>{
  const body=JSON.parse(opt.body);assert.match(body.instructions,/Aucun album public de photos/);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:falseDirection}]}]});
 };
 try{
  const request=await worker.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{origin,
   'content-type':'application/json','oai-authenticated-user-id':'missing-event-photos'},
   body:JSON.stringify({npc:'alba',messages:[{role:'user',content:'Tu fais quoi comme événements ?'}]})}),{OPENAI_API_KEY:'fixture'});
  const reply=await request.json();assert.equal(reply.missingLibraryPhotos,true);assert.equal(reply.mode,'demo');
  assert.equal(reply.reply,LIBRARY_EVENT_PHOTO_REPLY);
 }finally{globalThis.fetch=old;}
});

test('a practical conversation asks for a grounded next step, not a general reflection',async()=>{
 const old=globalThis.fetch,origin='https://fixture.test';
 globalThis.fetch=async(_,opt)=>{
  const {instructions}=JSON.parse(opt.body);
  assert.match(instructions,/une phrase si ça suffit/);
  assert.match(instructions,/seulement si le lieu, le service ou la commande existe/);
  assert.match(instructions,/Une idée reste une idée/);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:'Je ne connais pas de borne ici.'}]}]});
 };
 try{
  const result=await worker.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{origin,
   'content-type':'application/json','oai-authenticated-user-id':'practical-brief'},
   body:JSON.stringify({npc:'alba',messages:[{role:'user',content:'C’est possible de réparer cette borne ?'}]})}),{OPENAI_API_KEY:'fixture'});
  assert.equal(result.status,200);
  assert.match((await result.json()).reply,/pas de borne/);
 }finally{globalThis.fetch=old;}
});

test('ambient gossip cannot send residents to nonexistent Mnémothèque event photos, but can suggest making an album',async()=>{
 const old=globalThis.fetch,origin='https://example.test',ids=['alba','lucas'];
 let lines=['J’ai parlé de la fête à Lucas.', 'Tu pourras voir les photos à la Mnémothèque.'];
 globalThis.fetch=async(_,opt)=>{
  assert.match(JSON.parse(opt.body).instructions,/Aucun album public de photos d’événements/);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({lines,thoughts:[]})}]}]});
 };
 const send=(nonce,solo=false)=>{
  const cast=solo?ids.slice(0,1):ids;
  return worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',headers:{origin,
   'content-type':'application/json','oai-authenticated-user-id':'missing-album-ambient'},body:JSON.stringify({place:'bibliotheque',speakers:cast,
   generation:{minute:845,nonce,scene:solo?'pensee':'discussion',turns:cast,thoughts:true,world:[],encounters:[],
    actors:cast.map(id=>({id,activity:'meal',detail:'',hunger:30,energy:75,social:50})),
    relationship:{count:1,affinity:1,friendship:30,love:0,professional:30,rivalry:0}}})}),{OPENAI_API_KEY:'fixture'});
 };
 try{
  assert.deepEqual(await (await send('7000000000000001')).json(),{lines:[],missingLibraryPhotos:true});
  lines=['Tu crois qu’on pourrait monter un album pour la prochaine fête ?', 'Oui, il faudra trouver quelqu’un pour prendre les photos.'];
  assert.deepEqual(await (await send('7000000000000002')).json(),{lines,thoughts:['',''],mode:'openai'});
  lines=['J’aimerais pouvoir voir les photos à la Mnémothèque un jour.'];
  assert.deepEqual(await (await send('7000000000000003',true)).json(),{lines,thoughts:[''],mode:'openai'});
 }finally{globalThis.fetch=old;}
});

test('the active game routes an ambient album contradiction to the same durable God dossier as direct chat',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const fn=game.slice(game.indexOf('function recordMissingLibraryPhotos(){'),game.indexOf('function openChat('));
 const branch=game.slice(game.indexOf('  if(valid()&&!ex.solo&&data.missingLibraryPhotos===true)'),game.indexOf("  if(valid()&&data.coherence==='scene_unconfirmed_item'"));
 const godWorkshop=createGodWorkshop(),life={minute:845.1},ex={solo:false},statuses=[];
 let writes=0,active=false;
 const evaluate=data=>runInNewContext(fn+'(function(){'+branch+'return "next";})()',{
  life,ex,data,godWorkshop,valid:()=>active,saveLife:()=>writes++,report:s=>statuses.push(s)
 });
 assert.equal(evaluate({missingLibraryPhotos:true}),'next');
 assert.equal(writes,0);
 active=true;
 assert.equal(evaluate({missingLibraryPhotos:true}),null);
 life.minute=850;
 assert.equal(evaluate({missingLibraryPhotos:true}),null);
 assert.equal(writes,1);
 assert.deepEqual(statuses,['inconsistent','inconsistent']);
 assert.deepEqual(godWorkshop.snapshot().rows,[{kind:'catalogue',target:'bibliotheque-event-photos',
  venue:'bibliotheque',reason:'event_album_missing',first:845,last:845,count:1,state:'diagnostic',proof:null}]);
 assert.equal(createGodWorkshop(godWorkshop.snapshot()).list()[0].state,'diagnostic');
 assert.equal(evaluate({missingLibraryPhotos:false}),'next');
});

test('public dates use the same game minute for player chat and OpenAI neighbour context',async()=>{
 const origin='https://example.test',old=globalThis.fetch;
 const minute=31*1440,ids=['diego','sol'],headers={origin,'content-type':'application/json','oai-authenticated-user-id':'calendar-check'};
 const ask=(path,data)=>worker.fetch(new Request(origin+path,{method:'POST',headers,body:JSON.stringify(data)}),{OPENAI_API_KEY:'fixture'});
 let calls=0,lines=['On est en février 2089.', 'Oui, déjà.'];
 globalThis.fetch=async(_,options)=>{
  calls++;const body=JSON.parse(options.body);
  assert.match(body.instructions,/1er février 2089/);
  const payload=typeof body.input==='string'?JSON.stringify({lines,thoughts:[]}):'Je connais le quartier.';
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:payload}]}]});
 };
 try{
  const res=await ask('/api/chat',{npc:'diego',life:{minute},messages:[{role:'user',content:'On est en quel mois ?'}]});
  const publicReply=await res.json();assert.equal(publicReply.mode,'game');assert.match(publicReply.reply,/février 2089/i);assert.equal(calls,0);
  const ambient=(nonce)=>ask('/api/neighbours',{place:'galerie',speakers:ids,generation:{nonce,minute,turns:ids,world:[],thoughts:true,scene:'discussion',
   actors:ids.map(id=>({id,activity:'work',detail:'',hunger:20,energy:80,social:50})),encounters:[],
   relationship:{count:1,affinity:1,friendship:20,love:0,professional:10,rivalry:0}}});
  assert.deepEqual((await (await ambient('2222222222222242')).json()).lines,lines);
  lines=['On est en mars 2089.','Tu crois ?'];
  assert.deepEqual(await (await ambient('2222222222222243')).json(),{lines:[],calendarMismatch:true});
  assert.equal(calls,2);
 }finally{globalThis.fetch=old;}
});

test('DG-10: a rejected ambient find creates only a saved unresolved diagnosis',async()=>{
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const {createGodWorkshop}=await import('../public/god-workshop.js'),workshop=createGodWorkshop();
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const source=game.slice(game.indexOf("  if(valid()&&data.coherence==='scene_unconfirmed_item'"),game.indexOf("  if(!valid()||data.mode!=='openai'"));
 let saves=0;const status=[];
 const result=runInNewContext('(function(){'+source+'return "accepted";})()',{
  valid:()=>true,data:{coherence:'scene_unconfirmed_item',resident:'nova'},
  payload:{speakers:['nova','jade']},ex:{place:'cafe'},life:{minute:1000},
  godWorkshop:workshop,saveLife:()=>saves++,report:s=>status.push(s)
 });
 assert.equal(result,null);assert.equal(saves,1);assert.deepEqual(status,['inconsistent']);
 const resumed=createGodWorkshop(workshop.snapshot());
 assert.equal(resumed.list()[0].state,'diagnostic');
 assert.equal(resumed.verify({kind:'coherence',target:'nova',proof:'coherent_reply',minute:1001}),null);
});

test('literal keys are not established by visible scenery, previous speech or an unsolicited response',async()=>{
 const {explicitPublicObjectClaim,publicObjectQuestion,objectTalkConflict,ungroundedPublicObjectClaim}=await import('../world-observation.mjs');
 const history=[{role:'user',content:'Je cherche mes clés.'}];
 assert.equal(publicObjectQuestion('tu les as ?',history),'keyring');
 assert.equal(publicObjectQuestion('tu as faim ?',history),null);
 assert.equal(publicObjectQuestion('as tu ramassé mes clés ?'),'keyring');
 for(const line of ['J’ai trouvé des clés.','Je les ai déposées. J’avais trouvé tes clés.','Je n’ai rien vu, mais j’ai ramassé deux clés.','Je vais te rendre tes clés.'])
  assert.equal(explicitPublicObjectClaim(line),true,line);
 for(const line of ['Je n’ai pas trouvé tes clés.','Si j’ai trouvé tes clés, je te le dirai.','J’ai trouvé la clé du mystère.','Je cherche des clés.'])
  assert.equal(explicitPublicObjectClaim(line),false,line);
 assert.equal(objectTalkConflict('Elles sont dans ma poche.',false),'unconfirmed_item');
 assert.equal(ungroundedPublicObjectClaim(['J’ai trouvé des clés.','Ah bon ?']),0);
 const origin='https://example.test',old=globalThis.fetch,world=[{id:'sora',place:'Place des possibles',visible:['Banc public']}];
 try{
  globalThis.fetch=async(_,opt)=>{
   const body=JSON.parse(opt.body);assert.match(body.instructions,/Banc public/);assert.match(body.instructions,/pas un événement/);
   return Response.json({output:[{type:'message',content:[{type:'output_text',text:'J’ai trouvé des clés.'}]}]});
  };
  const response=await worker.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{origin,
   'content-type':'application/json','oai-authenticated-user-id':'independent-literal-keys'},
   body:JSON.stringify({npc:'sora',messages:[{role:'user',content:'Comment ça va aujourd’hui ?'}],world})}),{OPENAI_API_KEY:'fixture'});
  assert.equal(response.status,200);
  const reply=await response.json();assert.equal(reply.coherence,'unconfirmed_item');
  assert.equal(reply.reply,'Je ne peux pas confirmer cette trouvaille.');
 }finally{globalThis.fetch=old;}
});

test('God on a resident mission receives one matching compact dossier, not chats or another resident',async()=>{
 const {createGodTeam}=await import('../public/god-team.js');
 const {createGodWorkshop}=await import('../public/god-workshop.js');
 const {createResidentDossiers}=await import('../public/resident-dossiers.js');
 const {characters}=await import('../characters.mjs');
 const now=870,origin='https://god-profile.test',old=globalThis.fetch,log=createGodWorkshop();
 log.record({kind:'activite',target:'diego',venue:'galerie',reason:'activity_unverified',minute:now});
 const team=createGodTeam(null,{release:'trial',reads:log.list,active:()=>true});team.observe(now);team.observe(now);
 const mission=team.startAnalysis(team.view().missions[0].id,now).mission;
 const service=createResidentDossiers({residents:characters,availableFor:()=>({kind:'private',venueId:'private-home',activity:'Do not transmit'}),
  intentFor:()=>({label:'Préparer une prise de vue'}),
  evidenceFor:()=>[{minute:860,label:'Image de la galerie enregistrée.'}]});
 const dossier=service.missionSummary('diego',now);
 const body={residents:50,minute:now,seatCases:0,paused:false,mission,dossier};
 const post=(data,id)=>worker.fetch(new Request(origin+'/api/god',{method:'POST',headers:{origin,
  'content-type':'application/json','oai-authenticated-user-id':id},body:JSON.stringify(data)}),{OPENAI_API_KEY:'fixture-key'});
 let calls=0;
 globalThis.fetch=async(_,req)=>{
  calls++;
  const wire=JSON.parse(JSON.parse(req.body).input);
  const {bibleResident,currentRules,documentReferences,...current}=wire;
  assert.ok(documentReferences.length<=2&&documentReferences.every(r=>r.scope!=='historique'&&r.excerpt.length<=400));
  assert.ok(currentRules.some(x=>x.title.includes('Horaires')));
  assert.deepEqual(current,{minute:now,mission,dossier});
  assert.equal(bibleResident.id,'diego');
  assert.equal(bibleResident.objectifsNonAcquis.moyen.length,2);
  assert.equal(wire.dossier.activity.venueId,null);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:'{"advice":"Vérifier une photo réellement publiée.","next":"verifier_effet"}'}]}]});
 };
 try{
  assert.equal((await post({...body,dossier:service.missionSummary('sora',now)},'wrong')).status,400);
  assert.equal((await post({...body,dossier:{...dossier,histories:['Ne pas transmettre']}},'raw')).status,400);
  assert.equal((await post({...body,mission:undefined},'no-mission')).status,400);
  assert.equal((await post(body,'matching')).status,200);
  assert.equal(calls,1);
 }finally{globalThis.fetch=old;}
});

test('DG-10: the unresolved coherence card asks for a new grounded reply, not a screen image',async()=>{
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const game=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const start=game.indexOf("card.append(textEl('p',lampPixelsReport?");
 const end=game.indexOf("\n  const detail=",start);
 assert.ok(start>0&&end>start);
 const entries=[];
 runInNewContext(game.slice(start,end),{
  card:{append:text=>entries.push(text)},textEl:(_,text)=>text,
  r:{kind:'coherence',state:'diagnostic',reason:'scene_unconfirmed_item',proof:null},
  lampPixelsReport:false,workshopLamp:false
 });
 assert.equal(entries.length,1);
 assert.match(entries[0],/même habitant.*même lieu/i);
 assert.match(entries[0],/aucune réparation.*confirmée/i);
 assert.doesNotMatch(entries[0],/image|écran/i);
});

test('social provider: the same line is accepted only when its speaker saw the cups',async()=>{
 const speakers=['tao','oscar'],origin='https://neon.test';
 const note={place:'cafe',minute:600,lines:[['tao','Un petit tour après ?'],['oscar','Peut-être après le café.']]};
 let actual=['Tu peux déplacer ces tasses ?', 'Je vais te faire de la place.'];
 const original=globalThis.fetch, seen=[];
 globalThis.fetch=async(_,options)=>{
  const input=JSON.parse(options.body);seen.push(JSON.parse(input.input));
  assert.match(input.instructions,/ce que l’autre voit n’est pas automatiquement visible/);
  return Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(actual)}]}]});
 };
 const ask=(who,user,history=[note])=>worker.fetch(new Request(origin+'/api/neighbours',{
  method:'POST',headers:{origin,'content-type':'application/json','oai-authenticated-user-id':user},
  body:JSON.stringify({place:'cafe',speakers,generation:{nonce:'qa-test-cups-0001',minute:602,scene:'pause_sociale',
   socialMove:'practical',bond:'couple',turns:speakers,encounters:[],socialHistory:history,
   actors:speakers.map(id=>({id,activity:'leisure',detail:'',hunger:20,social:50,energy:80})),
   relationship:{count:2,affinity:2,friendship:50,love:70,professional:0,rivalry:0},
   world:speakers.map(id=>({id,place:'Café des Aurores',visible:id===who?['Tasses sur le comptoir']:[]}))}})
 }),{OPENAI_API_KEY:'fixture-not-real-key'});
 try{
  assert.deepEqual((await (await ask('tao','proof-visible')).json()).lines,actual);
  assert.deepEqual(seen[0].socialHistory,[note]);
  assert.deepEqual((await (await ask('oscar','proof-only-other')).json()).lines,[]);
  assert.deepEqual((await (await ask(null,'proof-absent')).json()).lines,[]);
  actual=['Tu peux baisser la musique ?', 'Oui, désolé.'];
  assert.deepEqual((await (await ask(null,'proof-no-music')).json()).lines,[]);
  for(const [i,line] of ['La musique est trop forte ici.', 'On entend la radio depuis le couloir.', 'La chanson joue à fond.', 'Le volume est trop élevé.'].entries()){
   actual=[line,'Ah bon ?'];
   assert.deepEqual((await (await ask(null,'proof-no-sound-'+i)).json()).lines,[],line);
  }
  actual=['Excuse-moi, tu pourrais baisser un peu ?', 'Oui.'];
  assert.deepEqual((await (await ask(null,'proof-no-referent')).json()).lines,[]);
  actual=['J’aime la musique qui laisse de la place aux silences.', 'Moi aussi.'];
  assert.deepEqual((await (await ask(null,'proof-preference')).json()).lines,actual);
  assert.equal((await ask(null,'proof-bad-history',[{...note,lines:[['ines','Texte étranger.'],note.lines[1]]}])).status,400);
 }finally{globalThis.fetch=original;}
});

test('a social dialogue may mention a favourite smell but cannot invent a current scent in the scene',async()=>{
 const origin='https://scent-proof.test',before=globalThis.fetch,ids=['iris','oscar'];let lines=[];
 globalThis.fetch=async()=>Response.json({output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(lines)}]}]});
 let attempt=0;
 const ask=()=>worker.fetch(new Request(origin+'/api/neighbours',{method:'POST',
  headers:{origin,'content-type':'application/json','oai-authenticated-user-id':'cafe-scent-'+(attempt++)},
  body:JSON.stringify({place:'cafe',speakers:ids,generation:{minute:602,nonce:'scent-proof-0001',scene:'pause_sociale',turns:ids,bond:'familiar',
   actors:ids.map(id=>({id,activity:'leisure',detail:'',hunger:30,energy:80,social:50})),
   encounters:[],world:ids.map(id=>({id,place:'Café des Aurores',visible:['Machine à café']})),
   relationship:{count:1,affinity:3,friendship:25,love:0,professional:0,rivalry:0}}})}),{OPENAI_API_KEY:'test-only'});
 try{
  for(const line of ['Ça sent le café ici.', 'Tu sens l’odeur de pain grillé ?', 'Je sens une odeur de brûlé.', 'Il y a une odeur de soupe dans la salle.', 'Ça sent bon ici.']){
   lines=['T’es en pause ?',line];
   const response=await ask();assert.equal(response.status,200);
   assert.deepEqual((await response.json()).lines,[],line);
  }
  for(const line of ['J’aime l’odeur du pain chez moi.', 'Je sens que je vais rentrer tôt.', 'Est-ce que ça sentait le café hier ?']){
   lines=[line,'Ah oui ?'];
   const response=await ask();assert.equal(response.status,200);
   assert.deepEqual((await response.json()).lines,lines,line);
  }
 }finally{globalThis.fetch=before;}
});
