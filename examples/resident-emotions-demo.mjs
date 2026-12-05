// No API, account, private save, or production assets are used.
import assert from 'node:assert/strict';
import {createResidentEmotions} from '../public/resident-emotions.js';
const residents=[{id:'iris'},{id:'pavel'}];
const profiles={iris:{passion:'Jardins, plantes et graines'},pavel:{passion:'Jeux et échecs'}};
const base={scores:{joie:20,tristesse:10,peur:8,colère:5,dégoût:3},dominant:'joie'};
const system=createResidentEmotions({residents,profileFor:id=>profiles[id]});
const statement='J’aimerais créer un jardin avec des graines rares.';
function hear(listenerId){return system.hear({listenerId,speakerId:'visitor',text:statement,minute:600});}
assert.equal(hear('iris'),true);
assert.equal(hear('pavel'),false);
assert.equal(hear('iris'),false,'an immediate repeat cannot farm emotion');
const iris=system.apply('iris',600,base),pavel=system.apply('pavel',600,base);
assert.ok(iris.scores.joie>base.scores.joie);
assert.deepEqual(pavel.scores,base.scores);
assert.deepEqual(system.apply('iris',780,base).scores,base.scores);
console.log('Iris:',iris.scores,'\nPavel:',pavel.scores);
console.log('Same words, different personalities. No lasting effect once the reaction fades.');
