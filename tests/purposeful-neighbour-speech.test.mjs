import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourLife,socialScene} from '../public/neighbour-life.js';
import {createCityDirector} from '../public/city-director.js';

const resident=(id,x,kind='social')=>({id,name:id,x,z:0,credits:20,energy:70,hunger:77,route:[],plan:{kind,key:id+'-visit',place:'cantine'}});
const hall={type:'venue',buildingId:'counter',venueId:'cantine'};
const where=socialScene(hall);
const lines=(a,b,texts)=>texts.map((text,i)=>({text,speakerId:i%2?b.id:a.id,listenerId:i%2?a.id:b.id}));
function tick(w,cast,time,locate=()=>hall){
 w.advance({time,minute:100+time/60,locate,visibleRoom:socialScene(locate()),visibleActors:cast});
}
function shop(){
 const a=resident('nova',0,'meal'),b=resident('jade',1,'work');let open=true;
 const d=createCityDirector({residents:[a,b],resolveVenue:()=>({ownerId:b.id,operatorId:b.id}),venueOpenAt:()=>open,spokenMealCheckout:true});
 const w=createNeighbourLife({residents:[a,b],realTime:true,groundedOnly:true,purposefulSpeech:true,marketScene:d.marketScene,serveBar:d.serveCounter});
 return {a,b,d,w,close:()=>{open=false;}};
}
test('walking past or meeting without a motive does not spend API calls or invent an exchange; useful private reflection is separate',()=>{
 const a=resident('nova',0),b=resident('jade',1),c=resident('lina',2);
 let requests=0;
 const w=createNeighbourLife({residents:[a,b,c],purposefulSpeech:true,groundedOnly:true,busierPublicLife:true,
  generateScene:()=>{requests++;return Promise.resolve({lines:['Sans raison.']});},
  thoughtFor:(n,_,ctx)=>ctx.solo&&n===a?'Je dois manger avant de reprendre le travail.':'',
  worldScene:()=>({cue:'public_square',topic:'pause',moment:'pause',delta:1,lines:lines(a,b,['Tu veux faire une pause ?', 'D’accord.'])})});
 for(let t=0;t<26;t++)tick(w,[a,b,c],t,()=>null);
 assert.equal(requests,0);
 assert.equal(w.snapshot().log.filter(x=>x.lines.length).length,0);
 assert.equal(w.snapshot().log.filter(x=>x.outcome==='thought').length,1);
});
test('counter: price first, debit once on agreement, and no simulation rewind or invented repeat',()=>{
 const {a,b,d,w}=shop();assert.equal(d.consumeMeal(a,100),false);
 const before=d.overview().food;
 tick(w,[a,b],0);
 assert.match(w.view({time:0,room:where,visible:[a,b],observer:a})[0].text,/combien/i);
 for(let t=1;t<=4;t++)tick(w,[a,b],t);
 assert.equal(a.credits,20);assert.equal(d.overview().food,before);
 for(let t=5;t<=20;t++)tick(w,[a,b],t);
 assert.equal(a.credits,17);assert.equal(b.credits,23);assert.equal(d.journal()[0].receipt.clerkId,b.id);assert.equal(d.overview().food,before-1);
 assert.equal(w.snapshot().log[0].outcome,'complete');
 assert.equal(w.snapshot().log[0].lines.at(-1)[1],'C’est payé. Voilà ton repas.');
 assert.equal(d.consumeMeal(a,101),true);assert.equal(a.credits,17);
 assert.equal(d.marketScene(a,b,{place:'cantine',minute:101,groundedOnly:true}),null);
});
test('counter: venue closing before payment declines without touching the wallets or stock',()=>{
 const {a,b,d,w,close}=shop();const before=d.overview().food;
 for(let t=0;t<=3;t++)tick(w,[a,b],t);
 close();
 for(let t=4;t<=20;t++)tick(w,[a,b],t);
 assert.equal(a.credits,20);assert.equal(b.credits,20);assert.equal(d.overview().food,before);
 assert.match(w.snapshot().log[0].lines.at(-1)[1],/ne te charge rien/);
});
test('without the spoken event the meal still progresses; a real lesson or relationship decision still plays',()=>{
 const {a,d}=shop();assert.equal(d.consumeMeal(a,100),false);assert.equal(d.consumeMeal(a,100.35),true);
 const coach=resident('tao',.5),student=resident('finn',1);const cast=[coach,student];
 for(const kind of ['lesson','relation']){
  let reward='';
  const w=createNeighbourLife({residents:cast,purposefulSpeech:true,groundedOnly:true,
   worldScene:(a,b)=>kind==='lesson'?{lesson:true,documented:true,delta:0,moment:'lecon',lines:lines(a,b,['Essaie ce réglage.','Je vais tester le résultat.'])}:null,
   social:{priority:()=>0,started:()=>{},scene:()=>kind==='relation'?{reward:'repair',lines:['Pardon pour hier.','Excuses acceptées.']}:null,completed:(_a,_b,meta)=>{reward=meta.reward;}}});
  for(let t=0;t<=15;t++)tick(w,cast,t);
  assert.equal(w.snapshot().log[0].lines.length,2);
  if(kind==='relation')assert.equal(reward,'repair');
 }
});

test('cheap rephrasing can vary a real order before the first bubble without changing its payment',async()=>{
 const {a,b,d}=shop();
 const w=createNeighbourLife({residents:[a,b],realTime:true,groundedOnly:true,purposefulSpeech:true,marketScene:d.marketScene,serveBar:d.serveCounter,
  polishScene:({revision})=>{
   assert.deepEqual(revision.locked,[1,3]);
   return Promise.resolve({lines:['Quel est le prix pour un bol ?','999 crédits.','Non, je ne paie pas.','Je te donne autre chose.']});
  }});
 d.consumeMeal(a,100);tick(w,[a,b],0);
 assert.equal(a.credits,20);await Promise.resolve();
 for(let t=1;t<=18;t++)tick(w,[a,b],t);
 const speech=w.snapshot().log[0].lines.map(r=>r[1]);
 assert.equal(speech[0],'Quel est le prix pour un bol ?');
 assert.equal(speech[1],'3 crédits.');assert.equal(speech[2],'D’accord, je paie.');
 assert.equal(speech[3],'C’est payé. Voilà ton repas.');assert.equal(a.credits,17);
});

test('a slow style response does not stall an actual counter transaction',()=>{
 const {a,b,d}=shop();
 const w=createNeighbourLife({residents:[a,b],realTime:true,groundedOnly:true,purposefulSpeech:true,marketScene:d.marketScene,serveBar:d.serveCounter,
  polishScene:()=>new Promise(()=>{})});
 d.consumeMeal(a,100);
 for(let t=0;t<=20;t++)tick(w,[a,b],t);
 assert.equal(a.credits,17);assert.equal(w.snapshot().log[0].lines.at(-1)[1],'C’est payé. Voilà ton repas.');
});

test('park curiosity starts from a real interest, refuses forced talk and need not mention flowers',async()=>{
 const {parkInterestScene}=await import('../public/public-resident-leisure.js');
 const a={...resident('nova',0),toilet:25},b={...resident('jade',2),toilet:25};
 const ctx={minute:780,space:true,curiosity:id=>id==='nova'?78:23};
 assert.equal(parkInterestScene(a,b,ctx),null);
 assert.equal(parkInterestScene(a,b,{...ctx,curiosity:()=>25,leisureFor:()=>({pose:'dance'})}),null);
 const scene=parkInterestScene(a,b,{...ctx,leisureFor:()=>({pose:'dance'})});
 assert.equal(scene.lines[0].speakerId,'nova');assert.match(scene.lines[0].text,/tes pas/);
 assert.equal(parkInterestScene(a,b,{...ctx,leisureFor:()=>({pose:'dance'}),recent:[scene.topic]}),null);
 assert.equal(parkInterestScene({...a,walking:true},b,{...ctx,leisureFor:()=>({pose:'dance'})}),null);
 assert.match(parkInterestScene(a,b,{...ctx,projectFor:()=>({goal:'Réparer la borne du quartier',status:{}})}).lines[1].text,/réparer la borne/);
});

test('a goal contact is credited only after a dedicated two-way exchange, not its opening or interrupted promise',()=>{
 const cast=[resident('nova',0),resident('jade',1)], [a,b]=cast;
 let events=[],api=0;
 const tokens={actor:a.id,partner:b.id,track:'short-b',step:1};
 const setup=()=>createNeighbourLife({residents:cast,purposefulSpeech:true,groundedOnly:true,
  worldScene:()=>({documented:true,moment:'projet-0',topic:'Préparer une lecture publique',delta:1,goalContact:tokens,
   lines:lines(a,b,['Je peux te parler du parcours de lecture ?', 'Oui, mais pas d’engagement pour l’instant.', 'On commence par le plan.'])}),
  onGoalContact:e=>events.push(e),polishScene:()=>{api++;}});
 let w=setup();tick(w,cast,0);assert.deepEqual(events,[]);
 b.walking=true;tick(w,cast,3);assert.deepEqual(events,[]);b.walking=false;
 w=setup();
 for(let t=0;t<=21;t++)tick(w,cast,t);
 assert.deepEqual(events,[{...tokens,minute:100,place:'cantine',completed:true}]);
 assert.equal(api,0);
 assert.equal(w.snapshot().log[0].subject,'Préparer une lecture publique');
});
