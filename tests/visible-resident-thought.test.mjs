import test from 'node:test';
import assert from 'node:assert/strict';
import {visibleResidentThought as thought} from '../public/visible-resident-activity.js';
const meal={plan:{kind:'meal'},hunger:70};
test('the focused resident shares grounded reasons, not overheard speech or generic work',()=>{
 assert.match(thought({...meal,walking:true,plan:{kind:'leisure',stage:'pantry-return'}},{pose:'walk'}),/provisions/);
 assert.match(thought({...meal,waitingForWorkstation:true},{pose:'idle'}),/poste se libère/);
 assert.match(thought({...meal,hunger:84},{pose:'sit-social'}),/besoin de manger/);
 assert.match(thought(meal,{pose:'sit-social'}),/me serve/);
 assert.equal(thought({...meal,hunger:84},{pose:'sit-eat'}),null);
 assert.equal(thought({...meal,held:true},{pose:'idle'}),null);
 assert.equal(thought({...meal,conversationGesture:'talk'},{pose:'idle'}),null);
 assert.equal(thought({plan:{kind:'rest'},energy:15},{pose:'idle'}),null);
 assert.equal(thought({plan:{kind:'work'},energy:80},{pose:'repair'}),null);
});

test('a real hydration detour gives a reason as the resident walks, not when idle or just at the water point',()=>{
 const n={walking:true,plan:{kind:'errand',place:'gare',stage:'boire',waterDuty:true,key:'eau:sacha:2820'}};
 assert.equal(thought(n,{pose:'walk'}),'Je vais boire au centre d’approvisionnement.');
 assert.equal(thought({...n,plan:{...n.plan,place:'home',stage:'pause-eau-maison'}},{pose:'walk'}),'Je vais boire à la maison.');
 assert.equal(thought({...n,plan:{...n.plan,kind:'work',place:'cafe',stage:'pause-eau-travail'}},{pose:'walk'}),'Je prends une pause pour boire de l’eau.');
 assert.equal(thought({...n,plan:{...n.plan,waterDuty:false}},{pose:'walk'}),null);
 assert.equal(thought({...n,plan:{...n.plan,place:'inconnu',waterDuty:'true'}},{pose:'walk'}),null);
 assert.equal(thought({...n,walking:false},{pose:'idle'}),null);
 assert.equal(thought({...n,streetWaiting:true},{pose:'walk'}),'Je laisse le passage se dégager avant d’avancer.');
});

test('a garden hobby gets a short thought only once it is actually visible on the ground',()=>{
 const base={plan:{kind:'leisure',stage:'garden-movement'},energy:75,hunger:20};
 const active={...base,observedLeisure:{pose:'dance',label:'Danse'}};
 assert.equal(thought(base,{pose:'dance',label:'Danse'}),null);
 assert.match(thought(active,active.observedLeisure),/recommencer/);
 assert.equal(thought({...active,conversationGesture:'listen'},active.observedLeisure),null);
 const quiet={pose:'dance',label:'Prend une pause dans l’aire d’activité'};
 assert.equal(thought({...base,observedLeisure:quiet},quiet),'Ça me fait du bien de prendre l’air.');
});
