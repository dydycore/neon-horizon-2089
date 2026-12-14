import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceCampaign,createCampaignState,getCampaignView,SIDE_MISSIONS} from '../campaign.mjs';

const inspect=pointId=>({type:'inspect',pointId});
const choose=choiceId=>({type:'choose',choiceId});
const reload=state=>createCampaignState(JSON.parse(JSON.stringify(state)));
function apply(state,event,accepted=true){
 const result=advanceCampaign(state,event);
 assert.equal(result.lastEvent.accepted,accepted,JSON.stringify(event));
 return reload(result);
}
function atDecision(){
 let state=createCampaignState();
 for(let step=0;step<32;step++){
  const view=getCampaignView(state);
  if(view.mission.index===9)return state;
  const clue=view.objectives.find(o=>!o.done&&o.pointId);
  const choice=view.actions.find(a=>['trace_local','route_gentle','validate_return'].includes(a.id));
  state=apply(state,clue?inspect(clue.pointId):choose(choice.id));
 }
 throw Error('Decision not reached');
}

test('all six optional stories remain playable after staying without reopening the main quest',()=>{
 let state=apply(atDecision(),choose('stay_in_aurora'));
 assert.deepEqual(getCampaignView(state).inspectables.map(p=>p.id).sort(),SIDE_MISSIONS.map(s=>s.pointId).sort());
 state=apply(state,inspect('origin_viewer'),false);
 state=apply(state,choose('return_home'),false);
 for(const side of SIDE_MISSIONS){
  state=apply(state,choose(side.choices[0]),false);
  state=apply(state,inspect(side.pointId));
  state=apply(state,choose(side.choices[0]));
 }
 const view=getCampaignView(state);
 assert.equal(view.result.id,'stay_in_aurora');
 assert.equal(view.progress.completed,9);
 assert.equal(view.progress.sideCompleted,6);
 assert.ok(view.journal.some(x=>x.id==='choice:quiet_seat'));
});

test('returning closes interactions, but preserves already completed detours in the journal',()=>{
 let state=apply(atDecision(),choose('wait_before_choice'));
 assert.equal(getCampaignView(state).decisionDeferred,true);
 state=apply(state,inspect('shared_table'));
 state=apply(state,choose('quiet_seat'));
 state=apply(state,inspect('wild_plot'));
 state=apply(state,choose('return_home'));
 const view=getCampaignView(state);
 assert.equal(view.progress.sideCompleted,1);
 assert.ok(view.journal.some(x=>x.id==='choice:quiet_seat'));
 assert.deepEqual(view.inspectables,[]);
 assert.deepEqual(view.actions,[]);
 apply(state,inspect('blank_wall'),false);
 apply(state,choose('keep_wild'),false);
});
