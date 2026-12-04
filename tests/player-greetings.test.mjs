import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPlayerGreetings,createPlayerGreetingBubble,greetingTemperament,isPlayerGreetingSightClear,isPlayerGreetingStepClear,playerGreetingQuestion} from '../public/player-greetings.js';
const npc=(overrides={})=>({id:'nova',name:'Nova',x:3.13,z:0,personality:'curieuse',plan:{key:'d1-free',kind:'leisure',place:'jardin'},...overrides});
function fixture(options={},inputs={}){
 const controller=createPlayerGreetings({random:()=>0,warmup:0,poll:.25,globalCooldown:4,individualCooldown:18,linger:4,...options});
 const context={enabled:true,scene:'street',player:{x:0,z:0},actors:[npc()],isVisible:()=>true,canTalk:()=>true,obstacles:[],canStand:()=>true,...inputs};
 let time=0;
 return {controller,context,get time(){return time;},through(to,overrides){let last;
  for(;time<=to+1e-8;time+=.04)last=controller.tick({time,...context,...overrides});return last;
 }};
}
test('a nearby visible resident takes bounded small steps, asks a question, then recovers as Cindy leaves',()=>{
 const f=fixture(),[n]=f.context.actors;let old=n.x,walking=false;
 for(let t=0;t<=1.5;t+=.04){
  f.through(t);
  const shown=f.controller.present(n);
  assert.ok(Math.abs(shown.x-old)<=.05+1e-7);old=shown.x;walking||=shown.walking===true;
 }
 f.through(1.5);old=f.controller.present(n).x;
 const offer=f.controller.offer;
 assert.equal(offer.actorId,n.id);assert.match(offer.text,/\?$/);
 assert.ok(walking);assert.ok(n.x-old>=.55&&n.x-old<=.721);assert.equal(n.x,3.13);
 assert.equal(f.controller.present(n).conversationGesture,'talk');
 f.through(1.52,{player:{x:-1.6,z:0}});assert.equal(f.controller.offer,null);
 const immediately=f.controller.present(n).x;
 assert.ok(Math.abs(immediately-old)<.05);
 f.through(2.6,{player:{x:-1.6,z:0}});
 assert.equal(f.controller.present(n),n);
 assert.equal(f.controller.take(offer.id),null);
});
test('no initiative from work, sleep, private routines, occupied bodies, hidden residents or invalid scenes',()=>{
 const vetoes=[
  {actors:[npc({plan:{kind:'work',place:'atelier'}})]},{actors:[npc({plan:{kind:'rest',place:'home'}})]},
  {actors:[npc({plan:{kind:'meal',place:'home'}})]},{actors:[npc({plan:{kind:'leisure',serviceInterior:true}})]},
  {actors:[npc({walking:true})]},{actors:[npc({held:true})]},{actors:[npc({motionQueued:true})]},
  {actors:[npc({streetTransitionPhase:'entering'})]},{actors:[npc({motionPhase:'leaving'})]},{actors:[npc({energy:18})]},
  {blocked:new Set(['nova'])},{isVisible:()=>false},{isVisible:null},{canTalk:()=>false},{scene:null},{enabled:false},
  {actors:[npc({x:3.4})]},{actors:[npc({x:.5})]},{playerMoving:true}
 ];
 for(const input of vetoes){const f=fixture({},input);f.through(5);assert.equal(f.controller.offer,null,JSON.stringify(input));assert.equal(f.controller.presenting,false,JSON.stringify(input));}
});
test('appearance, reply, expiry, pause and scene change are optional and local',()=>{
 const f=fixture();let offer=f.through(1.5);assert.ok(offer);
 assert.equal(f.controller.take(offer.id,'iris'),null);assert.equal(f.controller.take(offer.id+1),null);
 assert.equal(f.controller.take(offer.id,'nova'),offer);
 assert.equal(f.controller.take(offer.id,'nova'),null);assert.equal(f.controller.offer,null);
 f.through(16);assert.equal(f.controller.offer,null);
 f.through(22);assert.ok(f.controller.offer);assert.notEqual(f.controller.offer.text,offer.text);
 f.through(22.06,{enabled:false});assert.equal(f.controller.offer,null);
 const other=fixture();offer=other.through(1.5);assert.ok(offer);
 other.through(1.6,{scene:'new-building'});assert.equal(other.controller.take(offer.id),null);assert.equal(other.controller.presenting,false);
 const exp=fixture({linger:1});assert.ok(exp.through(1.4));exp.through(2.3);assert.equal(exp.controller.offer,null);
});
test('ordinary director visit plans and genuine prior contact are compatible',()=>{
 const f=fixture({}, {actors:[npc({plan:{key:'d1-free|visit',kind:'leisure',place:'jardin',directorTag:'visit'}})],isMet:n=>n.id==='nova'});
 assert.match(f.through(1.5).text,/croisés|amène|quartier/);
 const other=fixture({}, {actors:[npc({plan:{key:'d1-free|property',kind:'leisure',place:'jardin',directorTag:'property'}})]});
 assert.equal(other.through(2),null);
});
test('avoids taking a step through furniture, a pedestrian, a wall, or too close to Cindy',()=>{
 const start={x:2.8,z:0},end={x:2.1,z:0},player={x:0,z:0};
 assert.equal(isPlayerGreetingStepClear(start,end,{player,actorId:'nova'}),true);
 assert.equal(isPlayerGreetingStepClear(start,end,{player,obstacles:[{x:2.43,z:0,w:.04,d:2,h:.5}]}),false);
 assert.equal(isPlayerGreetingStepClear(start,end,{player,actors:[{id:'iris',x:2.44,z:.48}]}),false);
 assert.equal(isPlayerGreetingStepClear(start,end,{player,canStand:()=>false}),false);
 assert.equal(isPlayerGreetingStepClear({x:1.1,z:0},{x:.72,z:0},{player}),false);
 assert.equal(isPlayerGreetingStepClear({x:.72,z:0},{x:1.1,z:0},{player}),true);
 assert.equal(isPlayerGreetingStepClear(start,{x:.1,z:0},{player}),false);
 const f=fixture({}, {obstacles:[{x:2.82,z:0,w:.04,d:2,h:.5}]});f.through(2);
 assert.equal(f.controller.offer,null);assert.equal(f.controller.present(f.context.actors[0]),f.context.actors[0]);
});
test('sight distinguished from walking clearance: low surfaces do not hide the head',()=>{
 const eye=[0,1.66,0],actor=npc();
 assert.equal(isPlayerGreetingSightClear(eye,actor,[{x:1.2,z:0,w:.2,d:1,h:1}]),true);
 assert.equal(isPlayerGreetingSightClear(eye,actor,[{x:1.2,z:0,w:.2,d:1,h:2}]),false);
 assert.equal(isPlayerGreetingSightClear(eye,actor,[{x:1.2,z:.8,w:.2,d:1,h:2}]),true);
 const f=fixture({}, {isVisible:n=>isPlayerGreetingSightClear(eye,n,[{x:1.2,z:0,w:.2,d:1,h:2}])});
 f.through(3);assert.equal(f.controller.offer,null);
});
test('seated resident can speak nearby without getting up; quick walk can be ignored',()=>{
 const n=npc({x:2.35,activityPose:'sit-chair',heading:1});
 const f=fixture({}, {actors:[n]});
 assert.ok(f.through(.9));const shown=f.controller.present(n);
 assert.equal(shown.x,n.x);assert.equal(shown.heading,n.heading);
 f.through(1,{player:{x:1.5,z:0}});assert.equal(f.controller.offer,null);
});
test('context is bounded to temperament, scene, time, activity and known prior encounter',()=>{
 const exact=npc({id:'leon',personality:'précis, sceptique'}),soft=npc({id:'iris',personality:'douce, patiente'});
 assert.equal(greetingTemperament(exact),'exact');assert.equal(greetingTemperament(soft),'soft');
 assert.notEqual(playerGreetingQuestion(exact),playerGreetingQuestion(soft));
 assert.match(playerGreetingQuestion(npc(),{scene:'b:atelier',venueId:'atelier'}),/répares|objet casse/);
 assert.match(playerGreetingQuestion(npc(),{scene:'b:archive',venueId:'bibli'}),/trace|récits/);
 assert.match(playerGreetingQuestion(npc(),{met:true}),/croisés|amène|quartier/);
 const first=playerGreetingQuestion(npc());assert.notEqual(playerGreetingQuestion(npc(),{previous:first}),first);
 assert.doesNotMatch(first,/2026|2089|voyageuse|simulation/);
 const shy=fixture({random:()=>.80},{actors:[soft]});shy.through(2);assert.equal(shy.controller.offer,null);
});
test('the single DOM bubble announces text safely and only sends an explicit click to the existing chat',()=>{
 class E{
  constructor(tag,ownerDocument){this.ownerDocument=ownerDocument;this.tag=tag;this.children=[];this.style={};this.attrs={};this.listeners={};}
  setAttribute(k,v){this.attrs[k]=v;}
  append(...nodes){this.children.push(...nodes);}
  addEventListener(k,fn){this.listeners[k]=fn;}
 }
 const doc={createElement:tag=>new E(tag,doc)},host=doc.createElement('div'),received=[];
 const bubble=createPlayerGreetingBubble(host,o=>received.push(o));
 const offer={id:1,actorId:'a',name:'<Nova>',text:'<b>Bonjour ?</b>'};
 bubble.button.listeners.click();assert.deepEqual(received,[]);
 assert.equal(bubble.update(offer,{sx:201.2,sy:249.6}),true);assert.equal(bubble.el.hidden,false);
 assert.equal(bubble.el.children[1].textContent,offer.text);
 assert.match(bubble.el.style.transform,/201px,250px/);assert.equal(host.children.length,1);
 bubble.button.listeners.click();assert.deepEqual(received,[offer]);
 bubble.update(offer,null);bubble.button.listeners.click();assert.deepEqual(received,[offer]);assert.equal(bubble.el.hidden,true);
});

test('a voluntary invitation has a signal only once, with separate accept and decline actions',()=>{
 const sample=fixture({}, {actors:[npc({energy:75,hunger:30})],isMet:()=>true,relationship:()=>({trust:86,canInvite:true})});
 sample.through(1.6);
 const offer=sample.controller.offer;assert.equal(offer.invitation,'apartment');
 sample.controller.dismiss();assert.equal(sample.controller.take(offer.id),null);
});

test('a live first-meet recruiting invitation outranks generic greetings and does not repeat after dismissal',()=>{
 const ines=npc({id:'ines',x:2.25,plan:{kind:'work',place:'atelier',serviceInterior:true,key:'shift'}});
 const bystander=npc({x:2.05});
 const outreachOffer=(n,{scene})=>n.id==='ines'&&scene==='street'?{kind:'recruitment',key:'shift-atelier',text:'Salut ! Je cherche quelqu’un pour l’atelier. Tu as une minute ?'}:null;
 const f=fixture({random:()=>1,individualCooldown:1},{actors:[bystander,ines],outreachOffer});
 const first=f.through(1.5);
 assert.equal(first.actorId,'ines');
 assert.deepEqual(first.outreach,{key:'shift-atelier',kind:'recruitment'});
 assert.equal(first.invitation,undefined);
 f.controller.dismiss();
 f.through(40);
 assert.equal(f.controller.offer,null);
});

test('recruitment does not override sight, busy, past meeting, or an offer that closes before the approach',()=>{
 const actor=npc({id:'ines',x:2.25,plan:{kind:'work',place:'atelier',key:'shift'}});
 const outreachOffer=()=>({kind:'recruitment',key:'shift-atelier',text:'Je cherche du renfort pour l’atelier.'});
 for(const patch of [{isMet:()=>true},{isVisible:()=>false},{blocked:new Set(['ines'])},{actors:[{...actor,busy:true}]}]){
  const f=fixture({},{actors:[actor],outreachOffer,...patch});
  assert.equal(f.through(2),null);
 }
 const f=fixture({},{actors:[actor],outreachOffer});
 f.through(.44);
 assert.ok(f.controller.presenting);
 assert.equal(f.through(2,{outreachOffer:()=>null}),null);
 const shown=fixture({},{actors:[actor],outreachOffer});
 const offer=shown.through(1.5);
 assert.ok(offer);
 assert.equal(shown.through(1.6,{outreachOffer:()=>null}),null);
 assert.equal(shown.controller.take(offer.id),null);
});

test('a real recruiting offer can reach the player passing by without forcing them to stop',()=>{
 const ines=npc({id:'ines',x:0,plan:{kind:'work',place:'place',key:'outreach'}});
 const f=fixture({}, {actors:[ines],playerMoving:true,player:{x:-2.5,z:0},
  outreachOffer:()=>({kind:'recruitment',key:'place-1',text:'Salut ! Je prépare une rencontre entre voisins.'})});
 for(let t=.04;t<=1.1;t+=.04)f.through(t,{player:{x:-2.5+t,z:0}});
 const offer=f.controller.offer;
 assert.equal(offer?.actorId,'ines');
 assert.equal(f.controller.present(ines).x,0);
 f.through(1.4,{player:{x:5,z:0}});
 assert.equal(f.controller.offer,null);
});

test('checking for live recruiting does not suppress ordinary first-contact initiative',()=>{
 const f=fixture({}, {outreachOffer:()=>null});
 assert.equal(f.through(1.8)?.actorId,'nova');
});

test('a late reply is offered only by its real speaker in the original scene and expires without a new turn',async()=>{
 const {createNearbyResidentReplies}=await import('../public/player-greetings.js');
 const r=createNearbyResidentReplies({linger:15});
 const reply={id:'tao',name:'Tao',text:'Je te réponds pour le bac partagé.',scene:'street',time:12};
 assert.ok(r.queue(reply));
 const visible=id=>id==='tao';
 assert.equal(r.view({time:12,scene:'building-1:venue:jardin',visible}),null);
 assert.equal(r.view({time:13,scene:'street',visible:()=>false}),null);
 const turn=r.view({time:14,scene:'street',visible});
 assert.equal(turn.text,reply.text);assert.equal(turn.actorId,'tao');
 assert.equal(r.take('tao',turn.id+1),false);assert.ok(r.take('tao',turn.id));
 assert.equal(r.view({time:16,scene:'street',visible}),null);
 assert.ok(r.queue({...reply,time:25}));assert.equal(r.view({time:41,scene:'street',visible}),null);
});

test('clicking the spoken text opens the same conversation once; dismiss remains separate',()=>{
 class E{
  constructor(){this.children=[];this.style={};this.listeners={};}
  setAttribute(){}
  append(...nodes){this.children.push(...nodes);}
  addEventListener(k,fn){this.listeners[k]=fn;}
 }
 const doc={createElement:()=>new E()},host=new E(),opened=[],dismissed=[];host.ownerDocument=doc;
 const ui=createPlayerGreetingBubble(host,r=>opened.push(r.actorId),{direct:true,onDismiss:r=>dismissed.push(r.actorId)});
 const offer={id:1,actorId:'tao',name:'Tao',text:'Voici ma réponse.'};
 ui.update(offer,{sx:200,sy:160});
 const [name,line,button,pass]=ui.el.children;
 assert.equal(ui.el.id,'residentReplyBubble');assert.match(button.textContent,/Reprendre/);
 ui.el.listeners.click({target:line});assert.deepEqual(opened,['tao']);
 ui.el.listeners.click({target:button});button.listeners.click();assert.deepEqual(opened,['tao','tao']);
 ui.el.listeners.click({target:pass});pass.listeners.click();assert.deepEqual(dismissed,['tao']);
 ui.update(null,null);ui.el.listeners.click({target:name});assert.deepEqual(opened,['tao','tao']);
});

test('first-contact curiosity is tied to the avatar outfit, and older diction to the words actually addressed',async()=>{
 const {periodSpeechClue,playerCuriosityLine}=await import('../public/player-greetings.js');
 const resident=npc({x:2.2,personality:'curieuse'});
 assert.equal(periodSpeechClue([{role:'assistant',content:'J’ai un cellulaire.'},{role:'user',content:'Ou ca se peux ?'}]),null);
 assert.equal(periodSpeechClue([{role:'user',content:'Tu as un lecteur DVD ?'}]),'lecteur DVD');
 assert.doesNotMatch(playerCuriosityLine(resident,{outfit:true}),/2026/);
 assert.notEqual(playerCuriosityLine(resident,{outfit:true}),playerCuriosityLine({...resident,personality:'taquine'},{outfit:true}));
 const first=fixture({curiousCity:true},{actors:[resident],relationship:()=>({noticeArrivalClothes:true,periodSpeech:'disquette'}),isMet:()=>false});
 const greeting=first.through(1.6);
 assert.match(greeting.text,/tenue|vêtement|coupe/);assert.doesNotMatch(greeting.text,/disquette/);
 const known=fixture({curiousCity:true},{actors:[resident],relationship:()=>({trust:42,periodSpeech:'disquette'}),isMet:()=>true});
 assert.match(known.through(1.6).text,/disquette/);
});

test('walking past a familiar resident can trigger dialogue without making either person stop',async()=>{
 const {createFamiliarPassers,familiarGreetingMemory}=await import('../public/player-greetings.js');
 const e=createFamiliarPassers({sameResidentDelay:10}),actor=npc({x:2.5,walking:true,route:[{x:8,z:0}]});
 const history=[{role:'user',content:'Salut !'},{role:'assistant',content:'Salut, moi c’est Nova.'},
  {role:'user',content:'Où je peux trouver le jardin ?'},{role:'assistant',content:'Essaie du côté de la place.'}];
 assert.deepEqual(familiarGreetingMemory(history),{answered:2,topic:'search'});
 assert.deepEqual(familiarGreetingMemory([history[2]]),{answered:0,topic:null});
 const start={scene:'street',actors:[actor],player:{x:0,z:0},memory:()=>familiarGreetingMemory(history),visible:()=>true};
 assert.equal(e.step({...start,time:1}),null,'standing does not use the passing lane');
 assert.equal(e.step({...start,time:2,moving:true,visible:()=>false}),null);
 assert.equal(e.step({...start,time:3,moving:true,memory:()=>({answered:0})}),null);
 const greeting=e.step({...start,time:4,moving:true});
 assert.equal(greeting.id,actor.id);assert.equal(greeting.passing,true);
 assert.match(greeting.text,/trouvé ce que tu cherchais/);
 assert.equal(actor.walking,true);assert.deepEqual(actor.route,[{x:8,z:0}]);
 assert.equal(e.step({...start,time:25,moving:true}),null,'lingering or pacing is not a new encounter');
 e.step({...start,time:26,moving:true,player:{x:-12,z:0}});
 const later=e.step({...start,time:27,moving:true});
 assert.ok(later);assert.notEqual(later.text,greeting.text,'do not ask the same follow-up again');
});

test('a simple former bonjour is enough to be recognized, but does not invent a shared story',async()=>{
 const {createFamiliarPassers,familiarGreetingMemory,createNearbyResidentReplies}=await import('../public/player-greetings.js');
 const mem=familiarGreetingMemory([{role:'user',content:'Salut'},{role:'assistant',content:'Salut !'}]);
 assert.deepEqual(mem,{answered:1,topic:null});
 const a=npc({x:2,name:'Nova'});
 const e=createFamiliarPassers(),r=createNearbyResidentReplies();
 const pass=e.step({scene:'street',time:10,player:{x:0,z:0},moving:true,actors:[a],memory:()=>mem,visible:()=>true});
 assert.match(pass.text,/salut|bonjour|recroise|revoir|journée/i);
 assert.ok(r.queue(pass));assert.equal(r.view({time:10,scene:'street',visible:()=>true}).passing,true);
 assert.ok(r.queue({...pass,time:11,passing:false,text:'Voici ma vraie réponse.'}));
 assert.equal(r.queue({...pass,time:12}),false);
 const shown=r.view({time:17,scene:'street',visible:()=>true});assert.equal(shown.passing,undefined);
 assert.equal(shown.text,'Voici ma vraie réponse.');
});

test('a stranger notices clothing from genuine interests, or offers help after sustained quiet',async()=>{
 const {strangerGreetingMotive}=await import('../public/player-greetings.js');
 const tailor=npc({role:'Couturière',x:2.2,personality:'taquine'});
 const neighbour=npc({role:'Jardinier',x:2.2,personality:'discrète'});
 assert.equal(strangerGreetingMotive(tailor,{noticeArrivalClothes:true,publicPlace:true}).kind,'clothes');
 assert.equal(strangerGreetingMotive(neighbour,{noticeArrivalClothes:true,publicPlace:true,aloneFor:39}),null);
 assert.equal(strangerGreetingMotive(neighbour,{noticeArrivalClothes:true,publicPlace:true,aloneFor:42}).kind,'help');
 assert.equal(strangerGreetingMotive(tailor,{met:true,noticeArrivalClothes:true}),null);
 const context={actors:[tailor],relationship:()=>({noticeArrivalClothes:true}),isMet:()=>false,playerMoving:true,publicPlace:true};
 const passing=fixture({groundedFirstContact:true,curiousCity:true},context);
 assert.match(passing.through(1.7).text,/rétro|tenue/);
 assert.equal(tailor.walking,undefined);
 const ignored=fixture({groundedFirstContact:true,curiousCity:true,random:()=>.99},context);
 assert.equal(ignored.through(5),null,'a real motive does not force every passerby to speak');
 const quiet=fixture({groundedFirstContact:true},{actors:[],relationship:()=>({}),publicPlace:true});
 quiet.through(42);
 assert.match(quiet.through(46,{actors:[neighbour]}).text,/cherches ton chemin/);
});

test('a brief stranger invitation does not move or schedule anyone',async()=>{
 const {strangerGreetingMotive}=await import('../public/player-greetings.js');
 const a=npc({plan:{key:'quiet',kind:'leisure',parkPause:true},personality:'curieuse'});
 const before=structuredClone(a);
 const r=strangerGreetingMotive(a,{publicPlace:true});
 assert.equal(r.kind,'pause');assert.match(r.text,/rester un moment/);
 assert.deepEqual(a,before);
});
