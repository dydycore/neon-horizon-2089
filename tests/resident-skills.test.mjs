import {test} from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {createResidentSkills,validateResidentSkills} from '../public/resident-skills.js';
import {createCityTraining,validateTrainingSave} from '../public/city-training.js';
import {createResidentCareers} from '../public/resident-careers.js';
import {lessonCase} from '../public/city-lesson-work.js';
const inhabit=(id,place='ecole',kind='errand')=>({id,name:id,xp:50,credits:50,energy:82,hunger:25,route:[],place,plan:{kind,place,key:id+'-'+place}});
const locate=n=>({type:'venue',venueId:n.place,buildingId:n.place+'-building'});
const details=(s,id,k)=>s.report(id).find(x=>x.id===k);
const run=(t,start,end)=>{for(let m=start;m<=end;m+=1.5)t.advance({minute:m,locate});};
const known=id=>characters.some(c=>c.id===id);

test('all 50 show distinct competencies independently of legacy general XP',()=>{
 const s=createResidentSkills({residents:characters.map(n=>({...n,xp:9999}))});
 assert.ok(characters.every(n=>s.report(n.id).some(e=>e.baseline&&e.level===2)));
 assert.ok(characters.every(n=>s.report(n.id).some(e=>!e.baseline&&e.level===0)));
 assert.equal(details(s,'diego','photo').level,2);
 assert.equal(details(s,'tao','cuisine').level,2);
 assert.equal(details(s,'tao','photo').level,0);
 assert.equal(details(s,'pavel','teaching').level,2);
});

test('T48: completed guided training and a distinct independent case unlock the role after reload, not an arbitrary XP value',()=>{
 const lucas=inhabit('lucas'),uma=inhabit('uma','ecole','work'),enzo=inhabit('enzo','electronique','work');
 const people=[lucas,uma,enzo];
 let awards=[],s=createResidentSkills({residents:people,onAward:e=>awards.push(e)});
 const hiring=createResidentCareers({residents:people,skillLevel:(...args)=>s.level(...args),location:locate,venueOpen:()=>true,canAfford:()=>true});
 const candidate=()=>hiring.report('lucas',0).qualification;
 const train=saved=>createCityTraining({residents:people,saved,canTeach:s.teacher,chooseCase:s.needCase,onGraduate:(_,e)=>s.certify(e)});
 let t=train();
 assert.deepEqual(candidate(),{skill:'repair',minimum:2,level:0});
 assert.equal(s.teacher('enzo','repair','lucas'),false);
 run(t,500,512);
 assert.equal(details(s,'lucas','repair').xp,0);
 const savedTraining=t.snapshot();
 assert.equal(validateTrainingSave(savedTraining,id=>people.some(n=>n.id===id)),true);
 t=train(savedTraining);run(t,800,810);
 const first=t.events()[0];
 assert.equal(first.verified,true);
 assert.equal(details(s,'lucas','repair').xp,40);
 assert.equal(candidate().level,1);
 assert.equal(s.certify(first),false);
 const vals=s.snapshot();
 s=createResidentSkills({residents:people,saved:vals,onAward:e=>awards.push(e)});
 t=train(t.snapshot());
 run(t,1920,1945);
 const second=t.events()[0];
 assert.equal(second.verified,true);
 assert.notEqual(lessonCase('repair',second.seed,second.workbook),lessonCase('repair',first.seed,first.workbook));
 assert.equal(details(s,'lucas','repair').xp,120);
 assert.equal(candidate().level,2);
 lucas.place='electronique';lucas.plan.place='electronique';
 assert.ok(hiring.scene(lucas,enzo,{place:'electronique',minute:2000}));
 assert.equal(s.certify(second),false);
 assert.equal(awards.filter(x=>x.actor==='lucas').length,2);
 assert.equal(details(s,'lucas','photo').xp,0);
});

test('verified practice rejects a repeated mastery case, replayed ID, invalid evidence and malformed save',()=>{
 const s=createResidentSkills({residents:characters});
 const work={actor:'cora',id:'tailor:cora-1',mode:'work',skill:'textile',variant:'robe',minute:242};
 assert.equal(s.practice(work),true);
 assert.equal(details(s,'cora','textile').xp,175);
 assert.equal(s.practice({...work,id:'tailor:cora-2',minute:243}),false);
 assert.equal(s.practice({...work,variant:'veste'}),false);
 assert.equal(s.practice({...work,variant:'preuve-imaginaire'}),false);
 assert.equal(s.practice({...work,mode:'solo'}),false);
 const saved=s.snapshot();
 assert.equal(validateResidentSkills(saved,known),true);
 assert.equal(createResidentSkills({residents:characters,saved}).practice(work),false);
 saved.evidence.push({...work,variant:'veste'});
 assert.equal(validateResidentSkills(saved,known),false);
});

test('pre-existing contract still activates even with no proficiency record',()=>{
 const lucas=inhabit('lucas','electronique'),enzo=inhabit('enzo','electronique','work');
 const old=createResidentCareers({residents:[lucas,enzo],saved:{version:1,records:[{id:'audio',minute:100}]},skillLevel:()=>0});
 const shifted=old.route(lucas,lucas.plan,1440+1200,'signed');
 assert.equal(shifted?.career,true);
 assert.equal(old.report('lucas',2640).phase,'active');
});

test('cross-training is offered gradually beyond the original named pupils without replacing paid work',()=>{
 const solar=inhabit('diego'),jade=inhabit('jade','ecole','work'),s=createResidentSkills({residents:[solar,jade]});
 solar.x=-5.8;solar.z=2;
 const t=createCityTraining({residents:[solar,jade],canTeach:s.teacher,chooseCase:s.needCase});
 const open=Array.from({length:8},(_,day)=>day*1440+640).filter(m=>t.plan(solar,solar.plan,m,(id)=>id==='jade'?jade.plan:solar.plan));
 assert.equal(open.length,1);
 const work={...solar.plan,kind:'work'};
 assert.equal(t.plan(solar,work,open[0],()=>work),null);
 assert.equal(t.plan(solar,solar.plan,open[0],()=>({...jade.plan,place:'galerie'})),null);
});

test('legitimate repair qualifications can improve while a separate service handoff still blocks the career',()=>{
 const lucas=inhabit('lucas'),uma=inhabit('uma','ecole','work'),enzo=inhabit('enzo','electronique','work');
 const people=[lucas,uma,enzo];
 let s=createResidentSkills({residents:people});
 const courses=saved=>createCityTraining({residents:people,saved,canTeach:s.teacher,chooseCase:s.needCase,onGraduate:(_,proof)=>s.certify(proof)});
 const gap={place:'electronique',minute:860};
 const makeCareers=()=>createResidentCareers({residents:people,skillLevel:(...x)=>s.level(...x),handoffGap:id=>id==='lucas'?gap:null,location:locate,venueOpen:()=>true,canAfford:()=>true});
 const state=()=>{
  const c=makeCareers(),row=c.report('lucas',0),posting=c.listings(0).find(v=>v.id==='audio');
  assert.deepEqual(row.handoffGap,gap);
  assert.equal(posting.open,false);
  assert.equal(row.qualificationReady,posting.qualificationReady);
  return [row.qualification.level,row.qualificationReady,row.phase];
 };
 assert.deepEqual(state(),[0,false,'considering']);
 let t=courses();run(t,500,525);assert.deepEqual(state(),[1,false,'considering']);
 s=createResidentSkills({residents:people,saved:s.snapshot()});t=courses(t.snapshot());
 run(t,1920,1945);assert.deepEqual(state(),[2,true,'considering']);
 lucas.place='electronique';lucas.plan.place='electronique';
 assert.equal(makeCareers().scene(lucas,enzo,{place:'electronique',minute:2000}),null);
 assert.deepEqual(details(s,'lucas','repair').evidence.map(e=>e.xp).sort((a,b)=>a-b),[40,80]);
});
