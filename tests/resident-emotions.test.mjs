import test from 'node:test';
import assert from 'node:assert/strict';
import {createResidentEmotions,validateResidentEmotions,EMOTIONS} from '../public/resident-emotions.js';
import {getCharacterLifeProfile,getCognitiveProfile} from '../lore.mjs';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import {prepareSaveExport,parseSaveImport} from '../public/save-transfer.js';
import {createNeighbourLife,socialScene} from '../public/neighbour-life.js';
const base={scores:Object.fromEntries(EMOTIONS.map(k=>[k,20])),dominant:'joie'};
const make=(opts={})=>createResidentEmotions({residents:characters,profileFor:getCharacterLifeProfile,mindFor:getCognitiveProfile,...opts});
const speak=(state,listenerId,text,minute=600,speakerId='cindy')=>state.hear({speakerId,listenerId,text,minute});
test('the same dream about gardens pleases Iris and leaves Pavel indifferent, based on the real character sheets',()=>{
 const m=make(),line='J’aimerais créer un jardin avec des graines rares.';
 assert.equal(speak(m,'iris',line),true);
 assert.equal(speak(m,'pavel',line),false);
 assert.ok(m.apply('iris',600,base).scores.joie>20);
 assert.deepEqual(m.apply('pavel',600,base).scores,base.scores);
 assert.equal(speak(m,'pavel','J’aimerais organiser un tournoi de jeux.',601),true);
});
test('clear heard reactions can raise all five emotions; calming news reverses fear and support eases sadness',()=>{
 const m=make();
 assert.ok(speak(m,'nova','On a perdu les plans de maisons.',600,'jade'));
 const sadness=m.apply('nova',600,base).scores.tristesse;
 assert.ok(sadness>20);
 assert.ok(m.apply('nova',600,base).scores.joie<20);
 assert.ok(speak(m,'nova','Merci pour les plans de maisons.',601,'jade'));
 assert.ok(m.apply('nova',601,base).scores.tristesse<sadness);
 assert.ok(speak(m,'orion','La passerelle pourrait céder, il y a un danger immédiat.',600,'axel'));
 const fear=m.apply('orion',600,base).scores.peur;
 assert.ok(fear>20);
 assert.ok(speak(m,'orion','Les trajets sont en sécurité maintenant.',601,'axel'));
 assert.ok(m.apply('orion',601,base).scores.peur<fear);
 assert.ok(speak(m,'oscar','Le repas avarié reste au comptoir.',600,'tao'));
 assert.ok(m.apply('oscar',600,base).scores.dégoût>20);
 assert.ok(speak(m,'ada','Tais-toi.',600,'lucas'));
 assert.ok(m.apply('ada',600,base).scores.colère>20);
});
test('casual facts, negated danger, hearsay and repeated lines do not grind gauges',()=>{
 const m=make();
 for(const text of ['Le gris fait partie des options.', 'Le jardin n’est pas dangereux.', 'Il a dit que le jardin est détruit.','« On a perdu les graines. »'])
  assert.equal(speak(m,'iris',text),false,text);
 const line='J’aimerais faire pousser des plantes.';
 assert.ok(speak(m,'iris',line,600,'hana'));
 assert.equal(speak(m,'iris',line+'!',601,'hana'),false);
 assert.equal(speak(m,'iris',line,599,'hana'),false);
 assert.deepEqual(m.apply('iris',780,base).scores,base.scores);
});
test('heard turns run once, and a scheduled reply after a resident leaves cannot affect either resident',()=>{
 const loc={type:'venue',venueId:'cafe',buildingId:'cafe'};
 const next={...loc,venueId:'galerie'};
 const a={id:'jade',name:'Jade',x:0,z:0,loc,energy:80,hunger:20,toilet:20,plan:{kind:'leisure',place:'cafe',key:'a'}};
 const b={...a,id:'nova',name:'Nova',x:1,plan:{...a.plan,key:'b'}};
 const m=make(),heard=[];
 const world=createNeighbourLife({residents:[a,b],groundedOnly:true,realTime:true,
   onHeardLine:e=>{heard.push(e);m.hear(e);},
   worldScene:()=>({place:'cafe',moment:'proof',subject:'Les maisons',lines:[
    {speakerId:'jade',listenerId:'nova',text:'J’aimerais dessiner de nouveaux logements.'},
    {speakerId:'nova',listenerId:'jade',text:'Tais-toi.'}
   ]})});
 for(let time=0;time<=1.3;time+=.65)world.advance({time,minute:600,locate:n=>n.loc,visibleRoom:socialScene(loc),visibleActors:[a,b]});
 assert.equal(heard.length,1);
 assert.ok(m.apply('nova',600,base).scores.joie>20);
 b.loc=next;
 for(let time=1.95;time<=11;time+=.65)world.advance({time,minute:601,locate:n=>n.loc,visibleRoom:socialScene(loc),visibleActors:[a]});
 assert.equal(heard.length,1);
 assert.deepEqual(m.apply('jade',601,base).scores,base.scores);
});
test('compact bounded effects survive official save export/import without copying dialogue text',()=>{
 const m=make();
 for(let i=0;i<20;i++)assert.equal(typeof speak(m,'iris','J’aimerais planter les graines de la serre '+i,600,'finn'),'boolean');
 const saved=m.snapshot(),known=id=>characters.some(n=>n.id===id);
 assert.ok(validateResidentEmotions(saved,known));
 const now=Date.UTC(2026,11,5),world=createLifeSimulation(characters,null,now).snapshot(now);
 const exported=prepareSaveExport({...world,residentEmotions:saved},{exportedAt:now});
 const back=parseSaveImport(exported.text).save.residentEmotions;
 assert.deepEqual(back,saved);
 assert.equal(JSON.stringify(back).includes('graines'),false);
 assert.deepEqual(make({saved:back}).apply('iris',640,base),m.apply('iris',640,base));
 assert.equal(m.apply('iris',600,{...base,scores:{...base.scores,joie:99}}).scores.joie,100);
 assert.equal(validateResidentEmotions({version:1,rows:[{...back.rows[0],offsets:[1000,0,0,0,0]}]},known),false);
});

test('hurtful words can change one voluntary outing without choosing for everyone or interrupting work',()=>{
 const mk=({sociability=28,minute=1130,saved,words='Tais-toi.'}={})=>{
  const resident=characters.find(n=>n.id==='ada');
  const feelings=make({saved});
  const life=createLifeSimulation([resident],null,1000,{startMinute:minute,offlineCatchUp:false,openAvenue:true,
   pocketVisits:true,autonomousLife:true,minutesPerSecond:1/60,
   socialRecovery:(id,m)=>feelings.wantsQuiet(id,m,()=>sociability)});
  if(!saved)speak(feelings,'ada',words,minute-4,'lucas');
  life.advance(.25);
  return {life,feelings,n:life.get('ada')};
 };
 for(const words of [
  'Je ne vais jamais te dire « tu es stupide ».',
  'En atelier on joue une scène. Est-ce que tu dirais à quelqu’un “tu es stupide” ?',
  'Elle écrit "tais-toi" pour son cours.',
  'Est-ce que tu crois qu’on a perdu les archives ?',
  'On a perdu les archives ?',
  'Peut-être qu’on a perdu les archives.',
  'Si on a perdu les archives, on pourra appeler demain.'
 ]){
  const caseRun=mk({words});
  assert.equal(caseRun.n.plan.kind,'social',words);
  assert.equal(caseRun.n.plan.stage==='social-cooldown',false,words);
  assert.deepEqual(caseRun.feelings.apply('ada',1130,base).scores,base.scores,words);
 }
 for(const words of ['Tu es stupide ou quoi ?', 'On a perdu les archives.']){
  assert.equal(mk({words}).n.plan.stage,'social-cooldown',words);
 }
 const offered=mk({words:'Je peux t’aider à revoir la scène « tais-toi » ?'});
 assert.ok(offered.feelings.apply('ada',1130,base).scores.joie>20);
 const quiet=mk();
 assert.equal(quiet.n.plan.stage,'social-cooldown');
 assert.equal(quiet.n.plan.place,'home');
 const until=quiet.n.plan.socialQuietUntil;
 const before=quiet.n.credits;
 quiet.life.advance(6);
 assert.equal(quiet.n.plan.socialQuietUntil,until,'temporary choice is not reset every frame');
 assert.equal(quiet.n.credits,before);
 assert.equal(mk({sociability:90}).n.plan.kind,'social');
 assert.equal(mk({words:'Merci pour le coup de main.'}).n.plan.kind,'social');
 assert.equal(mk({minute:700}).n.plan.kind,'work');
 const plan=quiet.feelings.snapshot();
 assert.equal(quiet.feelings.wantsQuiet('ada',1200,()=>28),false);
 assert.equal(mk({saved:plan}).n.plan.stage,'social-cooldown','existing feelings remain usable after reload');
});
