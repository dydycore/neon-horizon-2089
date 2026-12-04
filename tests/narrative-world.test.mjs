import test from 'node:test';
import assert from 'node:assert/strict';
import {NARRATIVE_POINTS,createNarrativeState,advanceNarrative,getNarrativeView,getNarrativeContext,validateNarrativeState} from '../narrative-world.mjs';
import {LOCATIONS} from '../campaign.mjs';
const context={campaign:{inspected:['arrival_map','civic_clock','sky_register','threshold_plate','maintenance_scan','welcome_record','boot_log','split_record','case_review','trace_ledger','withdrawn_voice']}};
const inspect=(s,id,c=context)=>advanceNarrative(s,{type:'inspect',pointId:id},c);
const choose=(s,id,c=context)=>advanceNarrative(s,{type:'choose',choiceId:id},c);
test('migration is bounded, sanitizes prose and removes choices missing prerequisites',()=>{
 const s=createNarrativeState({version:0,inspected:['nw_pause','nw_pause','bad'],comparisons:['secret'],corroborated:['nw_date'],choices:{recording:'local',guide:'iris'},journal:'invented childhood'});
 assert.deepEqual(s.inspected,['nw_pause']);assert.equal(s.choices.guide,null);assert.deepEqual(s.corroborated,[]);assert.doesNotMatch(JSON.stringify(s),/childhood|secret/);assert.ok(validateNarrativeState(s));assert.equal(validateNarrativeState({...s,secret:true}),false);
 assert.deepEqual(createNarrativeState(null),createNarrativeState([]));
});
test('seven initial observations have no year, origin or cause; no free solution',()=>{
 const v=getNarrativeView(createNarrativeState());assert.equal(v.inspectables.length,7);assert.deepEqual(v.journal,[]);assert.deepEqual(v.actions,[]);assert.equal(v.route,null);
 assert.equal(v.inspectables.find(p=>p.id==='nw_water').streetHotspotId,'mist-regulator');
 let s=createNarrativeState();for(const p of v.inspectables)s=inspect(s,p.id,{});
 assert.doesNotMatch(JSON.stringify(getNarrativeView(s)),/2089|réactivation|maintenance|Cindy/);
 assert.equal(inspect(s,'nw_date',{}).lastEvent.accepted,false);assert.equal(choose(s,'guide:orion').lastEvent.accepted,false);
 for(const p of NARRATIVE_POINTS)for(const id of p.requires)assert.ok(LOCATIONS.some(x=>x.id===id));
});
test('replay is deterministic, bounded and leaves input/campaign intact',()=>{
 let s=createNarrativeState();const original=structuredClone(context);s=inspect(s,'nw_pause');const before=structuredClone(s);let repeated=inspect(s,'nw_pause');assert.equal(repeated.lastEvent.changed,false);assert.deepEqual(s,before);
 s=inspect(s,'nw_shade');s=choose(s,'record:local');s=choose(s,'guide:iris');assert.ok(validateNarrativeState(s));
 assert.deepEqual(getNarrativeView(s,context),getNarrativeView({...createNarrativeState(JSON.parse(JSON.stringify(s))),lastEvent:s.lastEvent},context));assert.deepEqual(context,original);
});
test('compare does not create certainty, corroboration requires actual campaign inspections',()=>{
 let s=inspect(inspect(createNarrativeState(),'nw_date'),'nw_route');
 assert.equal(choose(s,'corroborate:nw_date').lastEvent.accepted,false);
 s=advanceNarrative(s,{type:'compare',hypothesisIds:['nw_date','nw_route']},context);
 assert.ok(getNarrativeView(s,context).journal.every(x=>x.certainty==='hypothèse'&&!x.conclusion));
 const missing={campaign:{inspected:['arrival_map','civic_clock']}};
 assert.equal(choose(s,'corroborate:nw_date',missing).lastEvent.accepted,false);
 s=choose(s,'corroborate:nw_date');assert.match(getNarrativeView(s,context).journal[0].conclusion,/2089/);
 assert.equal(getNarrativeView(s,missing).journal[0].certainty,'hypothèse');assert.equal(getNarrativeView(s,missing).journal[0].conclusion,null);
});
test('four recoupements use real pointIds, no blanket doubt about evidence',()=>{
 let s=createNarrativeState();for(const p of NARRATIVE_POINTS)s=inspect(s,p.id);
 const ids=NARRATIVE_POINTS.filter(p=>p.kind==='hypothesis').map(p=>p.id);
 for(let i=1;i<ids.length;i++)s=advanceNarrative(s,{type:'compare',hypothesisIds:[ids[0],ids[i]]},context);
 for(const row of getNarrativeView(s,{campaign:{inspected:['arrival_map']}}).journal)for(const id of row.missingEvidence)assert.ok(LOCATIONS.some(p=>p.id===id));
 for(const id of ids)s=choose(s,'corroborate:'+id);
 assert.equal(s.corroborated.length,4);assert.match(getNarrativeView(s,context).journal.find(x=>x.id==='nw_invitation').conclusion,/réactivation accidentelle/);
});
test('notes stay private; route request reaches only selected NPC and can be withdrawn',()=>{
 let s=inspect(inspect(createNarrativeState(),'nw_pause'),'nw_shade');s=choose(s,'record:local');
 assert.equal(getNarrativeContext(s,'iris'),'');assert.equal(getNarrativeView(s).route,null);
 s=choose(s,'guide:iris');assert.equal(getNarrativeView(s).route.venueId,'jardin');assert.match(getNarrativeContext(s,'iris'),/uniquement/);assert.equal(getNarrativeContext(s,'orion'),'');assert.equal(getNarrativeContext(s,'nova'),'');
 s=choose(s,'guide:orion');assert.equal(getNarrativeContext(s,'iris'),'');assert.equal(getNarrativeView(s).route.venueId,'observatoire');
 s=choose(s,'guide:private');assert.equal(getNarrativeContext(s,'orion'),'');assert.deepEqual(getNarrativeView(s).consequences.disclosedTo,[]);assert.equal(getNarrativeView(s).consequences.campaignBlocking,false);
});

test('each location has distinct observation lecterns without revealing their contents',()=>{const keys=NARRATIVE_POINTS.map(p=>[p.venueId,p.interiorAnchor.x,p.interiorAnchor.z].join(':'));assert.equal(new Set(keys).size,keys.length);});
