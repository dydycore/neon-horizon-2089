import test from 'node:test';
import assert from 'node:assert/strict';
import {createRelationships,advanceRelationship,getRelationship,hasRelationshipIntent,applyRelationshipExperience} from '../relationships.mjs';

const salads=[
  'Abracadabra patate nuage orange',
  'Banane spirale caillou violet',
  'Abricot tournevis bulle turquoise'
];
const ask=(state,npcId)=>advanceRelationship(state,{npcId,message:'Est-ce que je peux visiter ton appartement ?',day:1});
const exchange=(state,npcId,message,extra={})=>advanceRelationship(state,{npcId,message,day:1,...extra}).state;
const reload=state=>createRelationships(JSON.parse(JSON.stringify(state)));
const ordinary=[
  'Comment préparez-vous les repas ici ?',
  'Je préfère les moments calmes au bruit.',
  'Je ne suis pas d’accord avec cette idée.'
];
const familiar=npcId=>ordinary.reduce((state,message)=>exchange(state,npcId,message),createRelationships());

test('three explicitly unrecognized word salads never earn a Tao or Elio invitation',()=>{
  for(const npcId of ['tao','elio']){
    let state=createRelationships();const before=getRelationship(state,npcId);
    for(const message of salads){
      assert.equal(hasRelationshipIntent(npcId,message),false);
      state=exchange(state,npcId,message,{engagement:'unrecognized'});
      const current=getRelationship(state,npcId);
      assert.equal(current.trust,before.trust);
      assert.equal(current.respectfulCount,0);
      assert.equal(current.interactionCount,0);
      assert.equal(current.rewardedToday,0);
    }
    const result=ask(reload(state),npcId);
    assert.equal(result.invitation.status,'declined',npcId);
    assert.equal(getRelationship(result.state,npcId).apartmentInvited,false);
  }
});

test('unrecognized filler cannot evict a rewarded exchange and farm it again',()=>{
  const npcId='tao',message='Comment préparez-vous les repas ici ?';
  let state=exchange(createRelationships(),npcId,message);
  const before=reload(state);
  for(let i=0;i<40;i++)state=exchange(state,npcId,`${salads[i%salads.length]} ${i}`,{engagement:'unrecognized'});
  assert.deepEqual(state,before);
  state=exchange(state,npcId,message);
  assert.deepEqual(state,before);
});

test('an unrecognized turn never revokes existing access or mutates legacy-shaped records',()=>{
  const npcId='elio';
  let result=ask(familiar(npcId),npcId);assert.equal(result.invitation.status,'granted');
  result.state=exchange(result.state,npcId,'Que fais-tu aujourd’hui dans ce quartier ?');
  result=advanceRelationship(result.state,{npcId,message:'Je peux visiter le Salon des fréquences ?',day:1});
  assert.equal(result.invitation.status,'granted');
  const state=reload(result.state),before=JSON.stringify(state);
  const after=exchange(state,npcId,salads[0],{engagement:'unrecognized',day:99});
  assert.equal(JSON.stringify(state),before);
  assert.deepEqual(after,state);
  assert.deepEqual(reload(after),state);
  assert.equal(getRelationship(after,npcId).apartmentInvited,true);
  assert.deepEqual(getRelationship(after,npcId).invitedVenueIds,['club_resonance']);
  assert.equal('engagement' in after.npcs[npcId],false);
});

test('unrecognized turns neither repair hostility nor count as minimum exchanges',()=>{
  const npcId='tao';
  const hostile=advanceRelationship(familiar(npcId),{npcId,message:'Tu es un idiot',day:1}).state;
  assert.equal(getRelationship(hostile,npcId).repairNeeded,2);
  let state=hostile;
  for(const message of salads)state=exchange(state,npcId,message,{engagement:'unrecognized'});
  assert.deepEqual(state,hostile);
  assert.equal(ask(state,npcId).invitation.status,'declined');
});

test('ordinary exchanges and respectful disagreement still build familiarity without praise',()=>{
  for(const npcId of ['tao','elio']){
    const before=getRelationship(createRelationships(),npcId);
    const state=familiar(npcId),after=getRelationship(state,npcId);
    assert.equal(after.trust,before.trust+18);
    assert.equal(after.respectfulCount,3);
    assert.equal(after.interactionCount,3);
    assert.equal(after.hostileCount,0);
    assert.equal(ask(state,npcId).invitation.status,'granted');
  }
});

test('shared actions still progress once without giving an invitation or manufacturing an exchange',()=>{
  const npcId='tao',state=createRelationships(),before=getRelationship(state,npcId);
  const event={type:'relationship',id:'shared:tao:cook_meal',npcId,activityId:'cook_meal',venueId:'cantine',cycle:1,day:1};
  const result=applyRelationshipExperience(state,event);
  assert.equal(result.change.status,'applied');
  const after=getRelationship(result.state,npcId);
  assert.equal(after.trust,before.trust+4);
  assert.equal(after.interactionCount,0);
  assert.equal(after.respectfulCount,0);
  assert.equal(after.apartmentInvited,false);
  assert.deepEqual(applyRelationshipExperience(reload(result.state),event).state,result.state);
  assert.equal(ask(result.state,npcId).invitation.status,'declined');
});

test('the narrow intent helper preserves explicit relationship actions for the caller',()=>{
  for(const message of [
    'Est-ce que je peux visiter ton appartement ?',
    'ej peu venir che toi ?',
    'Je peux visiter le Salon des fréquences ?',
    'Annule ton invitation',
    'Je refuse ton invitation',
    'Tu es un idiot'
  ])assert.equal(hasRelationshipIntent('elio',message),true,message);
  for(const message of [
    ...salads,
    ...ordinary,
    'Je ne veux pas visiter ton appartement.',
    'Quelqu’un m’a dit que je suis un idiot.',
    'Pourquoi faut-il une invitation ?',
    ''
  ])assert.equal(hasRelationshipIntent('elio',message),false,message);
  assert.equal(hasRelationshipIntent('not-a-resident','Invite-moi'),false);
  assert.equal(hasRelationshipIntent('__proto__','Invite-moi'),false);
});

test('misclassified engagement cannot suppress invitations, withdrawals or directed hostility',()=>{
  const npcId='tao',state=familiar(npcId);
  const invitation={npcId,message:'Est-ce que je peux visiter ton appartement ?',day:1};
  const ordinaryInvitation=advanceRelationship(state,invitation);
  const flaggedInvitation=advanceRelationship(state,{...invitation,engagement:'unrecognized'});
  assert.equal(flaggedInvitation.invitation.status,'granted');
  assert.deepEqual(flaggedInvitation,ordinaryInvitation);
  for(const message of ['Annule ton invitation','Tu es un idiot']){
    const event={npcId,message,day:1};
    const normal=advanceRelationship(flaggedInvitation.state,event);
    const flagged=advanceRelationship(flaggedInvitation.state,{...event,engagement:'unrecognized'});
    assert.deepEqual(flagged,normal);
    assert.equal(flagged.invitation.status,'declined');
    assert.equal(getRelationship(flagged.state,npcId).apartmentInvited,false);
  }
});

test('omitting the optional signal preserves existing reducer behavior and save shape',()=>{
  const state=createRelationships();
  for(const message of ordinary){
    const implicit=exchange(state,'tao',message);
    const explicit=exchange(state,'tao',message,{engagement:'recognized'});
    assert.deepEqual(explicit,implicit);
    assert.deepEqual(reload(explicit),explicit);
  }
});
