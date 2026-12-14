import test from 'node:test';
import assert from 'node:assert/strict';
import {npcMetaFiction} from '../lore.mjs';

test('indirect game references are omitted from resident thoughts and not confused with a real game demo',async()=>{
 const {observerThoughtGroups}=await import('../public/conversation-memory.js');
 const bad=['En fait, toute la ville est un jeu vidéo.','Le joueur dirige chacun de mes pas.','Nous vivons dans une ville qui n’est qu’un jeu vidéo.'];
 const good=['Toute la ville essaie un jeu vidéo à la bibliothèque.','Le joueur dirige chacun de ses pas sur le terrain.'];
 for(const line of bad)assert.equal(npcMetaFiction(line,'iris'),true,line);
 for(const line of good)assert.equal(npcMetaFiction(line,'iris'),false,line);
 const histories={iris:[...bad,...good].map(thought=>({role:'assistant',content:'Je rentre.',thought}))};
 assert.deepEqual(observerThoughtGroups(histories,[{id:'iris',name:'Iris'}]),[{id:'iris',name:'Iris',thoughts:[...good].reverse()}]);
});

test('resident thoughts omit claims of outside player control, not ordinary play or stage work',async()=>{
 const {observerThoughtGroups}=await import('../public/conversation-memory.js');
 const bad=[
  'Quelqu’un contrôle chacun de mes gestes depuis son écran.',
  'Un joueur décide de tous mes mouvements.',
  'La personne qui joue dirige mes pas.',
  'Je sais qu’on joue à Aurora depuis un ordinateur.',
 ];
 const good=[
  'Je contrôle le personnage à l’écran.',
  'La personne à la régie contrôle les projecteurs depuis son écran.',
  'Une joueuse dirige les mouvements de son équipe sur le terrain.',
  'Les voisins jouent à Aurora au café.',
 ];
 for(const line of bad)assert.equal(npcMetaFiction(line,'iris'),true,line);
 for(const line of good)assert.equal(npcMetaFiction(line,'iris'),false,line);
 const histories={iris:[...bad,...good].map(thought=>({role:'assistant',content:'Je rentre.',thought}))};
 assert.deepEqual(observerThoughtGroups(histories,[{id:'iris',name:'Iris'}])[0].thoughts,good.slice().reverse());
});
