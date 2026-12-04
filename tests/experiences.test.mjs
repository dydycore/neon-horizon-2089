import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {characters} from '../characters.mjs';
import {createCampaignState,advanceCampaign,MISSIONS} from '../campaign.mjs';
import {EXPERIENCES_VERSION,EXPERIENCE_LIMITS as limits,createExperiences,recordExperience,getExperienceContext,getExperienceView} from '../experiences.mjs';

const venues={sort_parts:'atelier',repair_radio:'atelier',cook_meal:'cantine',grow_planter:'jardin'};
const action=(activityId='sort_parts',cycle=1,witnessIds=['kael'],extra={})=>({activityId,cycle,witnessIds,venueId:venues[activityId],day:1,...extra});
const perform=(state,activityId='sort_parts',cycle=1,witnessIds=['kael'],extra={})=>recordExperience(state,action(activityId,cycle,witnessIds,extra));
const plain=value=>JSON.parse(JSON.stringify(value));
const reload=state=>createExperiences(plain(state));
const inspect=(state,extra={})=>recordExperience(state,{type:'inspect',pointId:'maintenance_scan',venueId:'atelier',day:2,campaignStage:2,inspectedPointIds:['maintenance_scan'],witnessIds:['kael'],...extra});
const ready=()=>perform(perform(createExperiences()).state,'repair_radio').state;
const deepFreeze=value=>{if(value && typeof value==='object'){Object.values(value).forEach(deepFreeze);Object.freeze(value);}return value;};

test('legacy, missing and unsupported saves start with empty local experiences',()=>{
  for(const input of [undefined,null,0,'bad',[],{}, {version:0}, {version:2,npcs:{kael:{memories:['secret']}}}]){
    const state=createExperiences(input);
    assert.equal(state.version,EXPERIENCES_VERSION);assert.deepEqual(state.npcs,{});assert.deepEqual(state.journal,[]);
    assert.deepEqual(state.cycles,{sort_parts:0,repair_radio:0,cook_meal:0,grow_planter:0});assert.equal(getExperienceView(state).objective,null);
  }
});

test('only actual explicit witnesses remember an action, never absent hosts',()=>{
  const result=perform(createExperiences(),'sort_parts',1,['maya','iris','maya','unknown','__proto__']);
  assert.deepEqual(result.state.journal[0].witnessIds,['iris','maya']);
  assert.deepEqual(Object.keys(result.state.npcs),['iris','maya']);
  for(const id of ['iris','maya'])assert.equal(getExperienceView(result.state,id).memories.length,1);
  for(const id of ['kael','nova','unknown',null,'']){
    assert.deepEqual(getExperienceView(result.state,id).memories,[]);
    assert.equal(getExperienceContext(result.state,id),'');
  }
  assert.equal(result.events.filter(event=>event.type==='relationship').length,2);
  assert.ok(!JSON.stringify(result.state.npcs).includes('witnessIds'));
});

test('all 50 canonical IDs are supported individually',()=>{
  assert.equal(characters.length,50);
  for(const character of characters){
    const result=perform(createExperiences(),'cook_meal',1,[character.id]);
    assert.deepEqual(Object.keys(result.state.npcs),[character.id]);
    assert.equal(getExperienceView(result.state,character.id).memories[0].activityId,'cook_meal');
    assert.match(getExperienceContext(result.state,character.id),/repas à la cantine/);
  }
});

test('an empty room still records the player action without inventing company',()=>{
  const result=perform(createExperiences(),'repair_radio',1,[]);
  assert.deepEqual(result.state.npcs,{});assert.equal(result.state.journal.length,1);
  assert.deepEqual(result.events.map(event=>event.type),['experience']);
  assert.deepEqual(result.state.journal[0].witnessIds,[]);
});

test('wrong activity, place, cycle, day or event kind cannot create memories',()=>{
  const state=createExperiences();
  const invalid=[
    {activityId:'unknown'}, {activityId:'__proto__'}, {activityId:['sort_parts']}, {activityId:null},
    {venueId:'fabrique'}, {venueId:'atelier_reversible'}, {venueId:'apartment'}, {venueId:null},
    {cycle:0}, {cycle:-1}, {cycle:1.5}, {cycle:'1'}, {cycle:Infinity}, {cycle:1000000},
    {day:-1}, {day:1.5}, {day:'1'}, {day:NaN}, {day:1000001}, {type:'talk'}, {type:'inspect'}
  ];
  for(const patch of invalid){const result=recordExperience(state,{...action(),...patch});assert.deepEqual(result.state,state,JSON.stringify(patch));assert.deepEqual(result.events,[]);}
  for(const venueId of ['apartment','home',null,'atelier']){
    assert.deepEqual(perform(state,'cook_meal',1,['alba'],{venueId}).state,state);
  }
  for(const event of [null,[],true,'sort_parts'])assert.deepEqual(recordExperience(state,event).state,state);
});

test('each canonical successful activity emits one journal fact and a local signal',()=>{
  for(const activityId of Object.keys(venues)){
    const result=perform(createExperiences(),activityId);
    assert.equal(result.state.journal.length,1);assert.equal(result.state.cycles[activityId],1);
    assert.deepEqual(result.events.map(event=>event.type),['experience','relationship']);
    assert.equal(result.events[1].id,`shared:kael:${activityId}`);
    assert.equal(result.events[1].npcId,'kael');
    assert.ok(!('credits' in result.events[1]));assert.ok(!('delta' in result.events[1]));
    assert.ok(!('invitation' in result.events[1]));
  }
});

test('cycles are monotonic per activity across reload, day change and changed witnesses',()=>{
  let result=perform(createExperiences(),'sort_parts',10,['kael']);
  const initial=reload(result.state);
  for(const cycle of [1,9,10]){
    result=perform(initial,'sort_parts',cycle,['nova'],{day:999});
    assert.deepEqual(result.events,[]);assert.deepEqual(result.state,initial);
  }
  result=perform(initial,'sort_parts',11,['nova']);assert.equal(result.events.length,2);
  assert.equal(getExperienceView(result.state,'nova').memories.length,1);
  assert.equal(getExperienceView(result.state,'kael').memories.length,1);
  assert.equal(perform(result.state,'repair_radio',1,['kael']).events.length,2);
});

test('relationship signals occur once per NPC and activity, never by repeating valid cycles',()=>{
  let state=createExperiences();
  for(let cycle=1;cycle<=32;cycle++){
    const result=perform(reload(state),'grow_planter',cycle,['iris']);state=result.state;
    assert.equal(result.events.filter(event=>event.type==='relationship').length,cycle===1?1:0);
  }
  assert.equal(perform(state,'grow_planter',33,['hana']).events.filter(event=>event.type==='relationship').length,1);
  assert.deepEqual(state.npcs.iris.shared,['grow_planter']);
});

test('old successes cannot be replayed after both journal and personal-memory eviction',()=>{
  let state=perform(createExperiences(),'sort_parts',1,['kael']).state;
  for(let cycle=2;cycle<=40;cycle++)state=perform(state,'sort_parts',cycle,['kael']).state;
  assert.equal(state.journal.length,limits.journal);assert.equal(state.npcs.kael.memories.length,limits.memoriesPerNpc);
  assert.ok(!state.journal.some(record=>record.cycle===1));
  const result=perform(reload(state),'sort_parts',1,['maya']);assert.deepEqual(result.events,[]);assert.deepEqual(result.state,reload(state));
});

test('actions and views are pure detached values, including nested witness arrays',()=>{
  const state=deepFreeze(perform(createExperiences()).state),event=deepFreeze(action('repair_radio',1,['kael'])),before=plain(state);
  const result=recordExperience(state,event);assert.deepEqual(state,before);
  result.events[0].witnessIds.push('nova');assert.deepEqual(result.state.journal.at(-1).witnessIds,['kael']);
  const view=getExperienceView(result.state);view.memories[0].witnessIds.length=0;view.objective.done=true;
  const npc=getExperienceView(result.state,'kael');npc.memories[0].activityId='bad';npc.sharedActivityIds.length=0;
  assert.deepEqual(result.state.journal[0].witnessIds,['kael']);assert.equal(result.state.npcs.kael.memories[0].activityId,'sort_parts');
  assert.deepEqual(reload(result.state),result.state);
});

test('a one-NPC partial payload keeps only that NPC facts and derives safe cycle watermarks',()=>{
  let state=perform(createExperiences(),'sort_parts',4,['kael']).state;
  state=perform(state,'grow_planter',7,['iris']).state;
  const partial=createExperiences({version:1,npcs:{kael:state.npcs.kael}});
  assert.deepEqual(Object.keys(partial.npcs),['kael']);assert.deepEqual(partial.journal,[]);
  assert.equal(partial.cycles.sort_parts,4);assert.equal(partial.cycles.grow_planter,0);
  assert.equal(getExperienceContext(partial,'kael'),getExperienceContext(state,'kael'));
  assert.equal(getExperienceContext(partial,'iris'),'');
});

test('optional workshop trail requires a sort then a later successful repair',()=>{
  let state=perform(createExperiences(),'repair_radio',1,['kael']).state;
  assert.equal(getExperienceView(state).objective,null);
  state=perform(state,'sort_parts',1,['kael']).state;
  assert.equal(getExperienceView(state).objective.activityId,'repair_radio');
  assert.equal(getExperienceView(state).objective.optional,true);
  assert.equal(perform(state,'repair_radio',1,['kael']).events.length,0);
  state=perform(state,'repair_radio',2,['kael']).state;
  assert.equal(getExperienceView(state).objective.pointId,'maintenance_scan');
  assert.equal(getExperienceView(state).objective.done,false);
});

test('inspection needs actual unlocked campaign evidence and cannot reveal its contents',()=>{
  const state=ready();
  for(const extra of [{campaignStage:0},{campaignStage:1},{campaignStage:10},{campaignStage:'2'},{inspectedPointIds:[]},{inspectedPointIds:['boot_log']},{pointId:'phase_coupler'},{venueId:'jardin'}]){
    const result=inspect(state,extra);assert.deepEqual(result.events,[]);assert.deepEqual(result.state,state);
  }
  assert.deepEqual(inspect(createExperiences()).events,[]);
  assert.deepEqual(inspect(perform(createExperiences()).state).events,[]);
  const result=inspect(state);assert.equal(getExperienceView(result.state).objective.done,true);
  assert.equal(result.events.length,1);assert.equal(result.events[0].type,'experience');
  for(const phrase of ['perturbation','pavillon','CONTINUITÉ','prototype','retour','2089','origine']){
    assert.ok(!getExperienceContext(result.state,'kael').includes(phrase),phrase);
    assert.ok(!JSON.stringify(getExperienceView(result.state)).includes(phrase),phrase);
  }
  assert.deepEqual(inspect(reload(result.state)).events,[]);
});

test('a real nine-mission campaign remains untouched and retains its existing locks',()=>{
  const campaign=createCampaignState();const original=plain(campaign);
  const refused=advanceCampaign(campaign,{type:'inspect',pointId:'maintenance_scan'});
  assert.ok(!refused.inspected.includes('maintenance_scan'));
  assert.deepEqual(inspect(ready(),{campaignStage:refused.stage,inspectedPointIds:refused.inspected}).events,[]);
  assert.deepEqual(campaign,original);assert.equal(MISSIONS.length,9);
});

test('a resident never learns unwitnessed later progress or another resident facts',()=>{
  let state=perform(createExperiences(),'sort_parts',1,['kael']).state;
  state=perform(state,'repair_radio',1,['maya']).state;
  state=inspect(state,{witnessIds:['maya']}).state;
  state=perform(state,'grow_planter',1,['iris']).state;
  assert.equal(getExperienceView(state).objective.done,true);
  assert.equal(getExperienceView(state,'kael').objective.activityId,'repair_radio');
  assert.equal(getExperienceView(state,'maya').objective,null);
  assert.ok(!getExperienceContext(state,'kael').includes('relevé'));
  assert.ok(!getExperienceContext(state,'kael').includes('jardin'));
  assert.ok(!getExperienceContext(state,'iris').includes('atelier'));
  assert.equal(getExperienceContext(state,'nova'),'');
});

test('forged prose, credentials, biographies and permissions are discarded at every boundary',()=>{
  const marker='Never-save-this-free-conversation-or-secret';
  const event={...action(),message:marker,secret:marker,text:marker,npcId:'nova',hostId:'kael',biography:marker,invitedVenueIds:['atelier_reversible']};
  let state=recordExperience(createExperiences(),event).state;
  state.journal[0].text=marker;state.journal[0].message=marker;state.npcs.kael.memories[0].secret=marker;
  state.npcs.kael.conversations=[marker];state.npcs.kael.instructions=marker;state.npcs.kael.shared.push(marker);state.cycles[marker]=1;
  state.npcs[marker]={memories:[{...state.journal[0]}]};state.trail.biography=marker;
  state=createExperiences(state);
  assert.ok(!JSON.stringify(state).includes(marker));assert.ok(!getExperienceContext(state,'kael').includes(marker));
  assert.ok(!JSON.stringify(getExperienceView(state)).includes(marker));
  assert.deepEqual(Object.keys(state),['version','cycles','journal','npcs','trail']);
});

test('corrupt saved records cannot cross places, duplicate facts or create unbounded counters',()=>{
  const valid={type:'activity',...action()};
  const saved={version:1,cycles:{sort_parts:Infinity,repair_radio:-4,cook_meal:1e30,grow_planter:'2'},journal:[valid,valid,{...valid,venueId:'jardin'},{...valid,cycle:NaN}],npcs:{kael:{memories:[valid,valid,{type:'talk',text:'anything'}],shared:['unknown','sort_parts','sort_parts'],trail:{sortCycle:Infinity,repairCycle:999999,inspected:true}},unknown:{memories:[valid]},constructor:{memories:[valid]}},trail:{sortCycle:1,repairCycle:99999,inspected:true}};
  const state=createExperiences(saved);
  assert.deepEqual(state.cycles,{sort_parts:1,repair_radio:0,cook_meal:0,grow_planter:0});
  assert.equal(state.journal.length,1);assert.equal(state.npcs.kael.memories.length,1);
  assert.deepEqual(Object.keys(state.npcs),['kael']);assert.deepEqual(state.npcs.kael.shared,['sort_parts']);
  assert.equal(state.trail.repairCycle,0);assert.equal(state.trail.inspected,false);assert.equal(state.npcs.kael.trail.sortCycle,0);
  assert.deepEqual(reload(state),state);
});

test('memory, witnesses, global journal, event count and serialized size are bounded',()=>{
  let state=createExperiences();
  for(let i=0;i<characters.length;i++)for(let n=0;n<8;n++){
    const activityId=Object.keys(venues)[n%4],cycle=i*8+n+1;
    const result=perform(state,activityId,cycle,[characters[i].id]);state=result.state;
    assert.ok(result.events.length<=limits.witnesses+1);
  }
  assert.equal(Object.keys(state.npcs).length,50);
  assert.ok(state.journal.length<=limits.journal);
  for(const npc of Object.values(state.npcs)){assert.ok(npc.memories.length<=limits.memoriesPerNpc);assert.ok(npc.shared.length<=4);}
  assert.ok(JSON.stringify(state).length<64000,JSON.stringify(state).length);
  const many=perform(state,'cook_meal',999999,characters.map(character=>character.id));
  assert.equal(many.state.journal.at(-1).witnessIds.length,limits.witnesses);
  assert.ok(many.events.length<=limits.witnesses+1);
  assert.deepEqual(perform(many.state,'cook_meal',999999,characters.map(character=>character.id)).events,[]);
});

test('contexts are short, fixed facts with at most three memories and no conversation replay',()=>{
  let state=createExperiences();
  for(let cycle=1;cycle<=10;cycle++)state=perform(state,'cook_meal',cycle,['alba'],{day:cycle}).state;
  const context=getExperienceContext(state,'alba');
  assert.equal(context.split('\n').filter(line=>line.startsWith('Jour ')).length,limits.contextMemories);
  assert.ok(context.length<=limits.contextCharacters);assert.match(context,/en une phrase/);
  assert.ok(context.includes('Jour 10'));assert.ok(!context.includes('Jour 1 :'));
  for(const memory of getExperienceView(state,'alba').memories)assert.ok(memory.text.length<110);
});

test('module is standalone and performs no storage, external call or campaign mutation',()=>{
  const source=readFileSync(new URL('../experiences.mjs',import.meta.url),'utf8');
  assert.ok(!/^import\s/m.test(source));
  for(const pattern of [/\bfetch\s*\(/,/localStorage\./,/sessionStorage\./,/\bDate\./,/Math\.random/,/advanceCampaign\s*\(/,/OPENAI_API_KEY/])assert.ok(!pattern.test(source),String(pattern));
});
