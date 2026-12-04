import test from 'node:test';
import assert from 'node:assert/strict';
import {createRelationships,advanceRelationship,acceptResidentInvitation,residentMayInvite,getRelationship} from '../relationships.mjs';
test('the independent invitation needs actually earned trust and accept grants only the host’s apartment',()=>{
 const fresh=createRelationships();
 assert.equal(residentMayInvite(fresh,'nova'),false);
 assert.equal(acceptResidentInvitation(fresh,'nova').accepted,false);
 const saved=createRelationships({version:1,npcs:{tao:{trust:84,interactionCount:8,respectfulCount:6}}});
 assert.ok(residentMayInvite(saved,'tao'));
 const next=acceptResidentInvitation(saved,'tao');assert.ok(next.accepted);
 assert.equal(getRelationship(next.state,'tao').trust,84);
 assert.equal(getRelationship(next.state,'tao').apartmentInvited,true);
 assert.equal(getRelationship(next.state,'tao').invitedVenueIds.length,0);
 assert.equal(getRelationship(next.state,'nova').apartmentInvited,false);
 assert.equal(getRelationship(saved,'tao').apartmentInvited,false);
 const hostile=advanceRelationship(saved,{npcId:'tao',message:'Ta gueule'});assert.equal(acceptResidentInvitation(hostile.state,'tao').accepted,false);
});
