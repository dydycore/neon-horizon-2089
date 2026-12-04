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
  planAt:isFree,places:{bar:{},cafe:{}},memory:()=> 'Je voudrais sortir du quartier.',
  onAction:e=>actions.push(e)});
 const proposal=model.scene(tao,alba,{place:'cafe',minute:time});
 assert.equal(proposal.lines.length,5);
 assert.equal(proposal.outing.status,'planned');
 assert.match(proposal.lines[0].text,/Je voudrais sortir du quartier/);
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
