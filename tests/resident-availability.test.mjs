import test from 'node:test';
import assert from 'node:assert/strict';
import {homeRingState,nextConversationWindow,quickConversationReply} from '../public/resident-availability.js';
const resident={id:'nova',energy:80,plan:{kind:'leisure',place:'home'}};
test('shift check skips closed, private or too-short windows and has precise but non-promised time and place',()=>{
 const planAt=(id,m)=>m<110?{kind:'work',place:'atelier',key:'work'}:m<135?{kind:'leisure',place:'cafe',key:'cafe'}:m<140?{kind:'leisure',place:'home',key:'home'}:{kind:'social',place:'place',key:'out'};
 const args={resident,minute:100,planAt,canMeet:id=>id!=='cafe',placeName:()=> 'Place des possibles'};
 const w=nextConversationWindow({...args,id:resident.id});
 assert.equal(w.start,140);assert.equal(w.place,'place');
 assert.match(quickConversationReply({...args,question:'Quand es-tu libre ?'}),/02:20.*Place des possibles.*peut bouger/);
 assert.match(quickConversationReply({...args,question:'Où je peux te retrouver ?'}),/Place des possibles.*02:20.*pas un rendez-vous garanti/);
 assert.equal(nextConversationWindow({...args,id:resident.id,canMeet:()=>false}),null);
});
test('ringing cannot grant access when a resident is away, asleep, busy or does not know Cindy well',()=>{
 assert.equal(homeRingState(resident,{present:false,invitable:true}),'silent');
 assert.equal(homeRingState({...resident,walking:true},{present:true,invitable:true}),'silent');
 assert.equal(homeRingState({...resident,plan:{kind:'rest',place:'home'}},{present:true,invitable:true}),'silent');
 assert.equal(homeRingState({...resident,plan:{kind:'hygiene',place:'home'}},{present:true,invitable:true}),'busy');
 assert.equal(homeRingState(resident,{present:true}),'private');
 assert.equal(homeRingState(resident,{present:true,invitable:true}),'welcome');
});

test('the same busy specialist may pause for a concrete order but not for small talk or an urgent duty',async()=>{
 const {acceptsQuickRequest}=await import('../public/resident-availability.js');
 const carpenter={...resident,plan:{kind:'work',place:'vetements',key:'shift'},hunger:42};
 assert.equal(acceptsQuickRequest(carpenter,{question:'Peut-on discuter de ma journée ?'}),false);
 const opts={question:'Je veux commander une veste, quel prix ?',tailor:true};
 assert.equal(acceptsQuickRequest(carpenter,opts),true);
 assert.equal(acceptsQuickRequest({...carpenter,busy:true},opts),false);
 assert.equal(acceptsQuickRequest(carpenter,{...opts,already:true}),false);
});

test('a door has distinct voices and the knock alone cannot create a remembered visit',async()=>{
 const {homeDoorReply,doorVisitMemoryReply}=await import('../public/resident-availability.js');
 const options={result:'private',ring:'knock',minute:600};
 assert.notEqual(homeDoorReply({personality:'réservée'},options),homeDoorReply({profile:{personality:'drôle et sociable'}},options));
 assert.equal(homeRingState({...resident,sleeping:true},{present:true,invitable:true}),'silent');
 assert.equal(homeRingState({...resident,hunger:92},{present:true,invited:true}),'busy');
 const question='Tu te souviens quand je suis passée chez toi ?';
 assert.match(doorVisitMemoryReply({question,minute:600,lookup:()=>null}),/ne me rappelle pas/);
 assert.match(doorVisitMemoryReply({question,minute:600,lookup:()=>({minute:540})}),/aujourd’hui/);
 assert.match(doorVisitMemoryReply({question,minute:1500,lookup:()=>({minute:540})}),/hier/);
 assert.equal(doorVisitMemoryReply({question:'Je peux venir chez toi ?',minute:600,lookup:()=>({minute:540})}),'');
});
