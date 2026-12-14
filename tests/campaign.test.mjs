import test from 'node:test';import assert from 'node:assert/strict';import {createCampaignState,advanceCampaign,getCampaignView,getCampaignContext,LOCATIONS} from '../campaign.mjs';
test('all campaign branches reach either genuine ending and survive every reload',()=>{for(const trace of ['trace_local','trace_shared'])for(const route of ['route_gentle','route_collective'])for(const ending of ['return_home','stay_in_aurora']){let state=createCampaignState();for(let step=0;step<60&&!getCampaignView(state).completed;step++){const view=getCampaignView(state),goal=view.objectives.find(o=>!o.done);let event;if(goal?.pointId)event={type:'inspect',pointId:goal.pointId};else {const choice=view.actions.find(a=>[trace,route,'validate_return',ending].includes(a.id));assert.ok(choice,JSON.stringify(view));event={type:'choose',choiceId:choice.id};}state=advanceCampaign(state,event);assert.equal(state.lastEvent.accepted,true);const viewBefore=getCampaignView(state);state=createCampaignState(JSON.parse(JSON.stringify(state)));const after=getCampaignView(state);assert.equal(after.progress.completed,viewBefore.progress.completed);assert.deepEqual(after.journal,viewBefore.journal);}const view=getCampaignView(state);assert.equal(view.completed,true);assert.equal(view.result.id,ending);assert.equal(view.progress.completed,9);assert.equal(view.loreClues.length,6);assert.ok(view.result.body.length>80);}});
test('unearned actions and saved prose cannot leak the campaign solution',()=>{const initial=createCampaignState();assert.equal(getCampaignView(initial).loreClues.length,0);assert.equal(getCampaignView(initial).inspectables.length,2);assert.equal(advanceCampaign(initial,{type:'choose',choiceId:'return_home'}).lastEvent.accepted,false);assert.equal(advanceCampaign(initial,{type:'inspect',pointId:'split_record'}).lastEvent.accepted,false);const restored=createCampaignState({...initial,stage:9,journal:['arbitrary secret'],ending:'return_home'});assert.equal(getCampaignView(restored).completed,false);assert.doesNotMatch(getCampaignContext(restored,'nova'),/arbitrary secret/);assert.equal(new Set(LOCATIONS.map(p=>p.id)).size,25);});

test('reading the comparison table cannot reveal the cause before both original observations',()=>{
 let state=createCampaignState();
 for(let i=0;i<24&&getCampaignView(state).mission.index<6;i++){
  const v=getCampaignView(state),clue=v.objectives.find(o=>!o.done&&o.pointId);
  state=advanceCampaign(state,clue?{type:'inspect',pointId:clue.pointId}:{type:'choose',choiceId:'trace_local'});
 }
 assert.equal(getCampaignView(state).mission.index,6);
 assert.equal(getCampaignView(state).inspectables.some(p=>p.id==='case_review'),false);
 assert.equal(advanceCampaign(state,{type:'inspect',pointId:'case_review'}).lastEvent.accepted,false);
 for(const pointId of ['boot_log','split_record'])state=advanceCampaign(state,{type:'inspect',pointId});
 assert.equal(getCampaignView(state).inspectables.some(p=>p.id==='case_review'),true);
 assert.equal(advanceCampaign(state,{type:'inspect',pointId:'case_review'}).lastEvent.accepted,true);
});
