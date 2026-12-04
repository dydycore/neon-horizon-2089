import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityTraining,validateTrainingSave} from '../public/city-training.js';
import {createResidentSkills} from '../public/resident-skills.js';
import {TERMINAL_WORKBOOK,ADAPTED_WORKBOOK} from '../public/city-lesson-work.js';

const make=(id,kind='errand',module='access')=>({id,name:id,xp:0,energy:85,hunger:25,route:[],plan:{kind,place:'ecole',key:id+'|objectif',...(kind!=='work'?{trainingModule:module}:{})}});
const location=()=>({type:'venue',venueId:'ecole',buildingId:'real-school'});
const sample=(training,first,last)=>{for(let minute=first;minute<=last;minute+=1.5)training.advance({minute,locate:location});};

test('one available teacher cannot teach two pupils at once; feedback is preserved without another subject certificate',()=>{
 const jade=make('jade','work'),uma=make('uma','work'),amir=make('amir'),nova=make('nova');
 const residents=[jade,uma,amir,nova],training=createCityTraining({residents});
 sample(training,400,416.5);
 const [{npcId,mentorId}]=training.center().trainees;
 assert.equal(training.center().trainees.length,1);
 assert.equal(mentorId,'jade','the requested module cannot be replaced just because another teacher is present');
 sample(training,418,418);
 const [record]=training.events();
 assert.equal(record.npc,npcId);
 assert.equal(record.transcript.length,12);
 assert.equal(record.mentorLearning.fromId,npcId);
 assert.equal(record.mentorLearning.xp,0);
 assert.match(record.mentorLearning.nextTime,/virage|gabarit/i);
 assert.deepEqual(training.report('jade').skills,[]);
 const restored=createCityTraining({residents,saved:training.snapshot()});
 assert.equal(restored.report('jade').mentorLearning.length,1);
 assert.equal(restored.report('jade').mentorLearning[0].fromId,npcId);
 sample(restored,419.5,443.5);
 assert.equal(restored.events()[0].workbook,ADAPTED_WORKBOOK);
 assert.match(restored.events()[0].transcript[0].text,/où, exactement/);
 assert.notEqual(restored.events()[0].npc,npcId);
 assert.deepEqual(restored.events()[1].transcript,record.transcript,'the first transcript stays unchanged');
});

test('terminal requires an actual seated workstation, preserves elapsed work, learns only the requested topic',()=>{
 const pupil=make('rio','errand','repair'),residents=[pupil];
 const skills=createResidentSkills({residents});
 let seated=false;
 const opts={residents,canTeach:skills.teacher,terminalAt:(n,at)=>n===pupil&&at.buildingId==='real-school'&&seated,
  onGraduate:(n,e)=>{assert.equal(skills.certify(e),true);n.xp+=e.xp;}};
 let training=createCityTraining(opts);
 sample(training,400,410.5);
 assert.equal(training.report('rio').session,null);
 seated=true;sample(training,412,418);
 assert.equal(training.report('rio').session.mentorName,'Terminal de l’école');
 seated=false;sample(training,419.5,428.5);
 assert.equal(training.report('rio').checkpoint.elapsed,6);
 assert.equal(pupil.xp,0);
 training=createCityTraining({...opts,saved:training.snapshot()});
 seated=true;sample(training,440,453.5);
 const [record]=training.events();
 assert.equal(record.module,'repair');
 assert.equal(record.mode,'terminal');
 assert.equal(record.mentorId,null);
 assert.equal(record.mentorLearning,null);
 assert.equal(record.transcript.some(l=>l.role==='mentor'),false);
 assert.equal(record.transcript.filter(l=>l.role==='terminal').every(l=>l.speakerId===null),true);
 assert.equal(pupil.xp,1);
 assert.equal(skills.level('rio','repair'),1);
 assert.equal(skills.level('rio','teaching'),0);
 const snapshot=training.snapshot();
 assert.equal(snapshot.events[0].workbook,TERMINAL_WORKBOOK);
 assert.equal(validateTrainingSave(snapshot,id=>id==='rio'),true);
 assert.equal(validateTrainingSave({...snapshot,events:[{...snapshot.events[0],workbook:2}]},id=>id==='rio'),false);
});
