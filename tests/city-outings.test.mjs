import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityOutings,validateCityOutings} from '../public/city-outings.js';
const n=id=>({id,name:id[0].toUpperCase()+id.slice(1),age:30,energy:75,hunger:30,toilet:12,social:35,plan:{key:'free',kind:'leisure',place:'cafe'},route:[]});
const time=17*60;
const venue=n=>({type:'venue',venueId:n.plan.place});
const isFree=()=>({kind:'leisure',key:'free',place:'cafe'});

test('an extrovert asks a real friend, both get the same schedule, and arrival requires both bodies',()=>{
 const tao=n('tao'),alba=n('alba'),actions=[];
 tao.plan.directorTag=alba.plan.directorTag='visit';
 const model=createCityOutings({residents:[tao,alba],relation:()=>({friendship:64,familiarity:75}),
  planAt:isFree,places:{bar:{},cafe:{}},memory:()=> 'le quartier',
  onAction:e=>actions.push(e)});
 const proposal=model.scene(tao,alba,{place:'cafe',minute:time});
 assert.equal(proposal.lines.length,5);
 assert.equal(proposal.outing.status,'planned');
 assert.match(proposal.lines[0].text,/On avait parlé du quartier/);
 assert.match(proposal.lines[2].text,/au bar/);
 assert.deepEqual(model.report('tao'),[],'imagined dialogue alone does not register agreement');
 assert.equal(model.complete({...proposal.outing},{minute:time+1}),false,'a copied claim is not the offer made by the two actors');
 assert.equal(model.complete(proposal.outing,{minute:time+1}),true);
 assert.equal(model.complete(proposal.outing,{minute:time+1}),false);
 const t=proposal.outing.start;
 assert.equal(model.plan(tao,isFree(),t-1),null);
 assert.equal(model.plan(tao,{kind:'work',place:'cafe'},t),null);
 const p=model.plan(tao,isFree(),t),q=model.plan(alba,isFree(),t);
 assert.equal(p.place,'bar');assert.equal(p.key,q.key);assert.equal(p.companionId,'alba');
 tao.plan=p;alba.plan=q;
 alba.route=[{x:1,z:2}];model.advance({minute:t+4,locate:venue});
 assert.equal(model.report('tao')[0].status,'planned','an en-route actor has not arrived');
 alba.route=[];model.advance({minute:t+5,locate:who=>who===alba?{type:'venue',venueId:'cafe'}:venue(who)});
 assert.equal(model.report('tao')[0].status,'planned','being inside the wrong venue does not count');
 model.advance({minute:t+6,locate:venue,paused:true});assert.equal(model.report('tao')[0].status,'planned');
 model.advance({minute:t+7,locate:venue});
 assert.equal(model.report('tao')[0].status,'met');
 assert.equal(actions.length,2);assert.equal(validateCityOutings(model.snapshot(),id=>['tao','alba'].includes(id)),true);
 assert.deepEqual(createCityOutings({residents:[tao,alba],saved:model.snapshot()}).report('tao'),model.report('tao'));
});
test('a reserved acquaintance can say no and an existing work commitment cannot be displaced',()=>{
 const elio=n('elio'),ada=n('ada');
 const model=createCityOutings({residents:[elio,ada],relation:()=>({familiarity:40}),
  places:{bar:{},jardin:{}},planAt:isFree});
 const invitation=model.scene(elio,ada,{place:'cafe',minute:time});
 assert.equal(invitation.outing.from,'elio');
 assert.equal(invitation.outing.start,null);
 assert.match(invitation.lines[3].text,/moment tranquille/);
 assert.match(invitation.lines.at(-1).text,/Pas de souci/);
 assert.ok(model.complete(invitation.outing,{minute:time+1}));
 assert.equal(model.plan(ada,isFree(),time+20),null);
 const noTime=createCityOutings({residents:[elio,ada],relation:()=>({friendship:70}),
  places:{jardin:{}},planAt:id=>id==='ada'?{kind:'work'}:isFree()});
 const denied=noTime.scene(elio,ada,{place:'cafe',minute:time});
 assert.equal(denied.outing.status,'declined');assert.match(denied.outing.reason,/en commun/);
});
test('the bar is not booked for minors, an absent guest gives a missed rather than a met event',()=>{
 const elio=n('elio'),alba={...n('alba'),age:17};
 const model=createCityOutings({residents:[elio,alba],relation:()=>({friendship:70}),
  places:{bar:{},cafe:{}},planAt:isFree,minimumLead:60});
 const p=model.scene(elio,alba,{place:'cafe',minute:time});
 assert.equal(p.outing.venue,'cafe');assert.ok(p.outing.start>=time+60);
 assert.equal(model.complete(p.outing,{minute:time+49}),true);
 model.advance({minute:p.outing.start+29,locate:venue});
 assert.equal(model.report('alba')[0].status,'missed');
});

test('an indoor appointment is not confirmed by two people waiting outside at the outdoor anchor',()=>{
 const a=n('tao'),b=n('alba'),model=createCityOutings({residents:[a,b],relation:()=>({friendship:70}),places:{place:{}},planAt:isFree});
 const p=model.scene(a,b,{place:'cafe',minute:time}).outing;
 assert.ok(model.complete(p,{minute:time+1}));
 a.plan=model.plan(a,isFree(),p.start);b.plan=model.plan(b,isFree(),p.start);
 Object.assign(a,{x:5.8,z:-43});Object.assign(b,{x:6.6,z:-43});
 model.advance({minute:p.start,locate:()=>null});assert.equal(model.report('tao')[0].status,'planned');
 model.advance({minute:p.start+1,locate:()=>({type:'outdoor',venueId:'place'})});assert.equal(model.report('tao')[0].status,'planned');
 model.advance({minute:p.start+2,locate:()=>({type:'venue',venueId:'place'})});assert.equal(model.report('tao')[0].status,'met');
});

test('each resident can see consecutive work and confirmed appointments without changing the simulation',async()=>{
 const {residentAgenda,residentDrives}=await import('../public/city-outings.js');
 const make=(id,social)=>({id,social,energy:70,plan:{kind:'leisure'},profile:{goal:'Tester le montage'}});
 assert.ok(residentDrives(make('tao',15)).companionship>residentDrives(make('sora',90)).companionship);
 assert.ok(residentDrives(make('tao',15),{love:45}).affection>residentDrives(make('tao',15)).affection);
 for(const id of ['sora','tao']){
  const slots=residentAgenda(id,100,(who,m)=>{assert.equal(who,id);return m<105?{kind:'work',place:'cantine',key:'work'}:m<108?
   {kind:'social',place:'cafe',key:'meeting',meetingId:'m1'}:{kind:'rest',place:'home',key:'rest'};});
  assert.deepEqual(slots.slice(0,2).map(r=>[r.start,r.end,r.confirmed]),[[100,105,false],[105,108,true]]);
 }
});

test('a complete off-grid window is allowed only when the place stays open and both actors stay free',()=>{
 const a=n('alba'),b=n('vega');a.social=16;b.social=70;
 const start=1004,minute=980,shift={kind:'work',place:'cafe'};
 const planAt=(_id,m)=>m>=start&&m<start+28?isFree():shift;
 const build=(closed)=>createCityOutings({residents:[a,b],planAt,relation:()=>({friendship:85}),places:{place:{}},isOpen:(_id,m)=>m!==closed});
 const open=build();
 const reachable=open.scene(a,b,{place:'cafe',minute});
 assert.equal(reachable.outing.start,start);
 assert.equal(open.complete(reachable.outing,{minute:minute+1}),true);
 const interrupted=build(start+13).scene(a,b,{place:'cafe',minute});
 assert.equal(interrupted.outing.status,'declined');
 assert.equal(interrupted.outing.start,null);
});

test('a live outing cannot award attendance to two placeholders in the same building',()=>{
 const a=n('tao'),b=n('alba'),actions=[];
 let closeTogether=false;
 const model=createCityOutings({residents:[a,b],relation:()=>({friendship:70}),places:{place:{}},planAt:isFree,
  canMeet:(left,right,place)=>left!==right&&place==='place'&&closeTogether,onAction:r=>actions.push(r)});
 const offer=model.scene(a,b,{place:'cafe',minute:time}).outing;
 assert.ok(model.complete(offer,{minute:time+1}));
 a.plan=model.plan(a,isFree(),offer.start);b.plan=model.plan(b,isFree(),offer.start);
 model.advance({minute:offer.start,locate:venue});
 assert.equal(model.report('tao')[0].status,'planned','the same venue is not proof of a meeting');
 closeTogether=true;
 model.advance({minute:offer.start+1,locate:venue});
 model.advance({minute:offer.start+2,locate:venue});
 assert.deepEqual(actions.map(x=>x.status),['planned','met']);
});

test('the physical meeting witness refuses different floors, missing bodies and an obstructed sightline',async()=>{
 const {outingMeetingWitness}=await import('../public/city-outings.js');
 const {isPlayerGreetingSightClear}=await import('../public/player-greetings.js');
 const left=n('tao'),right=n('alba'),w=new Map();
 const wall={x:0,z:0,w:.3,d:4,h:3};
 const make=(a,x)=>({view:{loc:{type:'venue',venueId:'place',buildingId:'b1'},floor:1},
  actor:{...a,x,z:0,motionPhase:'active'},layout:{colliders:[wall]}});
 w.set(left.id,make(left,-.6));w.set(right.id,make(right,.6));
 const witnessed=()=>outingMeetingWitness(left,right,'place',id=>w.get(id),(a,b,walls)=>isPlayerGreetingSightClear({...a,y:1.54},b,walls,1.54));
 assert.equal(witnessed(),false);
 w.get(left.id).layout.colliders=[];
 assert.equal(witnessed(),true);
 w.get(right.id).view.floor=2;
 assert.equal(witnessed(),false);
 w.get(right.id).view.floor=1;
 delete w.get(right.id).actor;
 assert.equal(witnessed(),false);
});

test('an outing uses a past public subject as natural speech, never a quote from the resident memory label',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {createCityMemory}=await import('../public/city-memory.js');
 const a=n('tao'),b=n('alba'),citizenMemory=createCityMemory({residents:[a,b]});
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const line=source.match(/^ memory:(\(id,friend[^\n]+),$/m)?.[1];
 assert.ok(line,'find game outing recall wiring');
 const memory=new Function('citizenMemory','PLACES','RELATIONSHIP_VENUES','return '+line)(
  citizenMemory,{cafe:{},seuil:{},private_room:{}},[{id:'private_room'}]);
 for(const [minute,place,text] of [[time-8,'cafe','Il reste de la soupe pour deux.'],[time-5,'home','Il faut vérifier la valise demain.'],[time-3,'seuil','Le porte-clés est encore sur la table.'],[time-2,'private_room','On peut parler du bracelet tout de suite.'],[time+1,'cafe','Le portefeuille est encore sur la table.']]){
  assert.ok(citizenMemory.hear({listenerId:a.id,speakerId:b.id,text},{minute,place}));
  assert.ok(citizenMemory.hear({listenerId:b.id,speakerId:a.id,text},{minute,place}));
 }
 const model=createCityOutings({residents:[a,b],relation:()=>({friendship:70}),places:{bar:{},cafe:{}},planAt:isFree,memory});
 const invitation=model.scene(a,b,{place:'cafe',minute:time});
 assert.match(invitation.lines[0].text,/On avait parlé des provisions et du repas\./);
 assert.doesNotMatch(invitation.lines[0].text,/Sujet|«|soupe|valise|porte-clés|portefeuille|bracelet/);
});

test('an accepted-looking invitation cannot reserve time if someone has already resumed their route',()=>{
 const host=n('tao'),guest=n('alba');
 const model=createCityOutings({residents:[host,guest],relation:()=>({friendship:70}),places:{cafe:{}},planAt:isFree});
 const offer=model.scene(host,guest,{minute:time,place:'cafe'}).outing;
 assert.equal(offer.status,'planned');
 guest.route=[{x:3,z:1}];
 assert.equal(model.canComplete(offer,{minute:time+1}),false);
 assert.equal(model.complete(offer,{minute:time+1}),false);
 assert.equal(model.bookedSlot(host.id,offer.start),null);
 assert.deepEqual(model.report(guest.id),[]);
 guest.route=[];
 const fresh=model.scene(host,guest,{minute:time+2,place:'cafe'}).outing;
 assert.ok(model.complete(fresh,{minute:time+3}));
 assert.equal(model.bookedSlot(host.id,fresh.start).meetingId,model.bookedSlot(guest.id,fresh.start).meetingId);
});

test('a roster alone cannot award a reunion in a staffed venue with no one on duty inside',async()=>{
 const {cityVenueOpenAt,getVenueServiceStatus}=await import('../services.mjs');
 const a=n('tao'),b=n('alba'),clerk=n('oscar');
 const catalog={cafe:{automated:false,openingStarts:[900],windows:[{start:900,end:1200}],
  roster:[{npcId:'oscar',blocks:[{start:900,duration:300}]}],alwaysAvailable:[]}};
 const all=[a,b,clerk],actions=[];
 const cafe={type:'venue',venueId:'cafe'};
 let locations={tao:cafe,alba:cafe,oscar:{type:'street'}};
 clerk.plan={kind:'work',key:'coffee-shift',place:'cafe'};
 const model=createCityOutings({residents:all,places:{cafe:{}},relation:()=>({friendship:80}),planAt:isFree,
  isOpen:(id,m)=>cityVenueOpenAt(catalog,id,m),isOpenNow:(id,m)=>getVenueServiceStatus(id,{minute:m,catalog,residents:all,residentLocations:locations}).venueOpen,
  canMeet:()=>true,onAction:r=>actions.push(r.status)});
 const offer=model.scene(a,b,{place:'cafe',minute:1000}).outing;
 assert.equal(model.complete(offer,{minute:1001}),true,'forecast still allows future reservations');
 for(const resident of [a,b])resident.plan=model.plan(resident,isFree(),offer.start);
 assert.equal(cityVenueOpenAt(catalog,'cafe',offer.start),true);
 model.advance({minute:offer.start,locate:n=>locations[n.id]});
 assert.equal(model.report('tao')[0].status,'planned');
 locations={...locations,oscar:cafe};clerk.held=true;
 model.advance({minute:offer.start+1,locate:n=>locations[n.id]});
 model.advance({minute:offer.start+2,locate:n=>locations[n.id]});
 assert.deepEqual(actions,['planned','met'],'a busy clerk inside still opens the room, with one award');
});
