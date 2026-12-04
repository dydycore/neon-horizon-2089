import test from 'node:test';
import assert from 'node:assert/strict';
import {getEncounterOptions} from '../public/encounter-options.js';
test('first encounter has few optional ordinary words, no private invitation',()=>{
 const view=getEncounterOptions({npcId:'ada'});assert.equal(view.suggestions.length,3);assert.match(view.suggestions[0],/où/);assert.equal(view.canSuggestVisit,false);assert.equal(view.canSuggestPrivateVenues,false);assert.doesNotMatch(JSON.stringify(view),/2089|Aurora|appartement|métier|salon|serre/);
});
test('questions follow discovered place and year rather than repeat them forever',()=>{
 const place=getEncounterOptions({clues:['place_aurora']});assert.ok(place.suggestions.includes('Quelle année sommes-nous ?'));assert.ok(!place.suggestions.some(q=>q.includes('où sommes')));
 const both=getEncounterOptions({clues:['place_aurora','year_2089']});assert.ok(!both.suggestions.some(q=>/année|où sommes/.test(q)));
});
test('only this resident can receive a suggestion about the disclosed origin',()=>{
 const memory={npcId:'ada',hasHeardPastClaim:true},base={clues:['place_aurora','year_2089'],memory};
 assert.ok(getEncounterOptions({...base,npcId:'ada'}).suggestions.some(q=>q.includes('mon époque')));assert.ok(!getEncounterOptions({...base,npcId:'iris'}).suggestions.some(q=>q.includes('mon époque')));
});
test('recent asked suggestions disappear across a restored history and never mutate input',()=>{
 const before={npcId:'ada',history:[{role:'user',content:'Excuse-moi, où sommes-nous ?'}],flags:['work']};const copy=structuredClone(before);assert.ok(!getEncounterOptions(before).suggestions.some(q=>q.includes('où sommes')));assert.deepEqual(before,copy);assert.deepEqual(getEncounterOptions(before),getEncounterOptions(JSON.parse(JSON.stringify(before))));
});
test('visit suggestions respect familiarity, existing grants and discovered links',()=>{
 assert.equal(getEncounterOptions({friendship:{trust:80,interactionCount:0}}).canSuggestVisit,false);
 assert.equal(getEncounterOptions({friendship:{apartmentInvited:true}}).canSuggestVisit,true);
 assert.equal(getEncounterOptions({friendship:{trust:45,interactionCount:3}}).canSuggestVisit,true);
 assert.equal(getEncounterOptions({friendship:{trust:45,interactionCount:3}}).canSuggestPrivateVenues,false);
 assert.equal(getEncounterOptions({friendship:{interactionCount:3},flags:['social']}).canSuggestPrivateVenues,true);
});
