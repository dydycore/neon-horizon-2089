import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityProps,validateCityProps} from '../public/city-props.js';
import {buildInteriorCatalog,createInteriorRoom,layoutInteriorResidents} from '../interiors.mjs';
import {PLACES} from '../simulation.mjs';

const catalog=buildInteriorCatalog([
 {x:-18,z:22,w:15,d:13,h:32},{x:18,z:20,w:15,d:13,h:32},{x:18,z:-32,w:15,d:13,h:32}
],[],PLACES);
const loc=venueId=>({type:'venue',venueId,buildingId:catalog.venueBuilding[venueId]});
const npc=(id,x,z,over={})=>({id,x,z,interior:true,walking:false,held:false,plan:{kind:'meal'},...over});
const x=(p,current,t)=>p.visible(current,t)[0].x;
const duo=(a,b)=>[a,b];

test('café conversation moves a tangible tray only once, animates it in the same room, and survives reload',()=>{
 const actions=[],p=createCityProps({catalog,onAction:e=>actions.push(e)}),current=loc('cafe');
 const room=createInteriorRoom(catalog.buildings.find(b=>b.id===current.buildingId),current);
 const a=npc('client',4.2,5.03),b=npc('autre',4.2,2.41),minute=1100,before=x(p,current,minute);
 const proposal=p.scene(a,b,{current,minute,room});
 assert.ok(proposal);assert.equal(proposal.lines.length,3);
 const [ask,reply]=proposal.lines;assert.equal(ask.listenerId,reply.speakerId);assert.equal(reply.listenerId,ask.speakerId);
 assert.match(ask.text,/plateau bleu/);assert.match(reply.text,/glisser/);assert.equal(reply.speakerId,proposal.move.actorId);
 assert.equal(x(p,current,minute),before);assert.equal(actions.length,0,'saying the line is not yet a move');
 const mover=duo(a,b).find(n=>n.id===proposal.move.actorId);
 const noTable={...room,colliders:room.colliders.filter(c=>!(c.x===4.2&&c.z===3.72&&c.w===1.6))};
 assert.equal(p.interact(mover,{current,room:noTable,minute:minute+1,move:proposal.move}),null);
 assert.equal(actions.length,0,'the tray needs its real tabletop before it can move');
 const event=p.interact(mover,{current,room,minute:minute+2,move:proposal.move});
 assert.equal(event.npcId,mover.id);assert.deepEqual(actions,[event]);assert.equal(event.venueId,'cafe');
 assert.equal(x(p,current,minute+2),before);
 const middle=x(p,current,minute+2.7),end=x(p,current,minute+4);
 assert.ok(before<middle&&middle<end);assert.ok(end-before>.88);
 assert.equal(p.interact(mover,{current,minute:minute+3,move:proposal.move}),null);
 const saved=p.snapshot();assert.equal(validateCityProps(saved),true);
 const reloaded=createCityProps({catalog,saved});assert.equal(x(reloaded,current,minute+40),end);
 assert.equal(p.scene(a,b,{current,minute:minute+20}),null,'cooldown prevents constant relocation');
 assert.ok(p.scene(a,b,{current,minute:minute+165}));
});

test('a proposed move is rejected if the resident has left the venue, stands too far, is held, or the agreement is stale',()=>{
 const p=createCityProps({catalog}),current=loc('cantine'),a=npc('a',4.2,4.21),b=npc('b',6.63,4.1),minute=1200;
 const {move}=p.scene(a,b,{current,minute});
 const c={current,minute:minute+5,move};
 assert.equal(p.interact(a,{...c,current:loc('cafe')}),null);
 assert.equal(p.interact(a,{...c,current:{...current,buildingId:'faux'}}),null);
 assert.equal(p.interact({...a,x:0,z:0},c),null);
 assert.equal(p.interact({...a,interior:false},c),null);
 assert.equal(p.interact({...a,motionPhase:'arriving'},c),null);
 assert.equal(p.interact({...a,held:true},c),null);
 assert.equal(p.interact({...a,walking:true},c),null);
 assert.equal(p.interact(b,c),null);
 assert.equal(p.interact(a,{...c,minute:minute+100}),null);
 assert.equal(p.snapshot().moves.length,0);
 assert.equal(p.interact(a,c)?.propId,'cantine-tray');
});

test('both tray endpoints are within the existing tabletop and leave movement colliders exactly unchanged',()=>{
 for(const [v,center,top,expectedWidth,expectedDepth] of [
  ['cafe',{x:4.2,z:3.72},.91,1.6,1.6],['cantine',{x:5.3,z:3.5},.795,1.85,5]
 ]){
  const current=loc(v),building=catalog.buildings.find(b=>b.id===current.buildingId),room=createInteriorRoom(building,current);
  const fixture=room.colliders.find(c=>c.x===center.x&&c.z===center.z&&c.w===expectedWidth&&c.d===expectedDepth);
  assert.ok(fixture,v+' actual supporting table');
  const before=structuredClone(room.colliders),side=-1,positions=[];
  for(const activeSide of [side,-side]){
   const id=v+'-tray',saved={version:1,moves:[{id,minute:1000,side:activeSide}]},p=createCityProps({catalog,saved});
   assert.deepEqual(p.snapshot(),saved,'existing IDs, side and timestamps survive the geometry update');
   const [prop]=p.visible(current,1030);
   assert.equal(prop.y,top);
   assert.ok(Math.abs(prop.x-center.x)+prop.width/2<fixture.w/2);
   assert.ok(Math.abs(prop.z-center.z)+prop.depth/2<fixture.d/2);
   if(v==='cafe'){
    assert.ok(Math.hypot(Math.abs(prop.x-center.x)+prop.width/2,Math.abs(prop.z-center.z)+prop.depth/2)<.8);
    const table=room.fixtures.find(f=>f.kind==='cafe-table'&&f.x===center.x&&f.z===center.z);
    assert.ok(prop.y>=table.height&&prop.y-table.height<.01,'tray rests just above the actual .905 tabletop');
   }
   const drawn=[];p.draw(current,1030,{box:(...args)=>drawn.push(args),cylinder:(...args)=>drawn.push(args)});
   assert.equal(drawn.length,v==='cafe'?13:6);assert.equal(drawn[0][0],prop.x);
   positions.push(prop.x);
   if(v==='cafe'){
    const actors=[npc('near',4.2,5.03),npc('opposite',4.2,2.41)];
    const proposal=p.scene(...actors,{current,room,minute:1200});
    assert.equal(proposal?.move.propId,id);
    const mover=actors.find(n=>n.id===proposal.move.actorId);
    assert.equal(p.interact(mover,{current,room,minute:1200,move:proposal.move})?.propId,id);
    assert.equal(p.snapshot().moves[0].side,-activeSide,'each saved endpoint can slide to the other');
   }
  }
  assert.notEqual(positions[0],positions[1]);
  assert.deepEqual(room.colliders,before);
 }
});

test('at least one pair selected by the actual random-independent seating layout can move each tray',()=>{
 for(const venue of ['cafe','cantine']){
  const current=loc(venue),building=catalog.buildings.find(b=>b.id===current.buildingId),room=createInteriorRoom(building,current),p=createCityProps({catalog});
  const residents=Array.from({length:16},(_,i)=>({id:'agent'+i,profile:{index:i},plan:{kind:'meal'}})),occupants=layoutInteriorResidents(residents,room);
  assert.ok(occupants.some((a,i)=>occupants.slice(i+1).some(b=>p.scene(a,b,{current,minute:1100}))),venue);
 }
});

test('old or malformed saved states never create props in other rooms or invalid positions',()=>{
 assert.equal(validateCityProps({version:1,moves:[{id:'cafe-tray',minute:1020,side:0}]}),false);
 assert.equal(validateCityProps({version:1,moves:[{id:'cafe-tray',minute:1020,side:-1},{id:'cafe-tray',minute:1022,side:1}]}),false);
 const p=createCityProps({catalog,saved:{version:1,moves:[{id:'nowhere',minute:0,side:1}]}});
 assert.equal(p.snapshot().moves.length,0);
 assert.deepEqual(p.visible(loc('archives'),1100),[]);
 assert.deepEqual(p.visible({type:'apartment',venueId:'cafe',buildingId:loc('cafe').buildingId},1100),[]);
});

test('God permits the café table only after verifying the real floor and reserves its sweep during the visible move',()=>{
 const current=loc('cafe'),building=catalog.buildings.find(b=>b.id===current.buildingId),room=createInteriorRoom(building,current);
 const mover=npc('mover',2,2.38),requester=npc('requester',1.25,4.06),player={x:0,z:4};
 const decisions=[],actions=[],p=createCityProps({catalog,onDecision:e=>decisions.push(e),onAction:e=>actions.push(e)});
 const c={current,room,occupants:[mover,requester],player,minute:1100};
 const [{x:before}]=p.colliders(current,c.minute);
 const proposal=p.scene(mover,requester,c);
 assert.equal(proposal?.move.propId,'cafe-side-table');
 assert.match(proposal.lines[1].text,/avant de/);
 const move=proposal.move;
 const ack=p.interact(mover,{...c,minute:1102,move});
 assert.equal(ack?.type,'move-table');assert.deepEqual(actions,[ack]);assert.equal(decisions[0].status,'accepted');
 assert.equal(p.colliders(current,1102)[0].x,before);
 const middle=p.colliders(current,1103.5),end=p.colliders(current,1106);
 assert.ok(before<middle[0].x&&middle[0].x<end[0].x);
 assert.equal(middle.length,2);assert.equal(middle[1].id,'cafe-side-table-sweep');
 assert.ok(middle[1].w>middle[0].w);
 assert.equal(end.length,1);
 for(const t of [1102,1103,1104,1105,1106]){
  const shape=p.colliders(current,t)[0],furniture=p.visible(current,t).find(o=>o.kind==='table');
  assert.equal(shape.x,furniture.x);assert.equal(shape.w,furniture.width);
 }
 const restored=createCityProps({catalog,saved:p.snapshot()});
 assert.deepEqual(restored.colliders(current,1110),end);
 assert.deepEqual(p.colliders(loc('cantine'),1105),[]);
});

test('God reports rejected table moves with no visual or physical change when the path, target, or exit is blocked',()=>{
 const current=loc('cafe'),building=catalog.buildings.find(b=>b.id===current.buildingId),room=createInteriorRoom(building,current);
 const mover=npc('mover',2,2.38),requester=npc('requester',1.25,4.06);
 const c={current,room,occupants:[mover,requester],player:{x:0,z:4},minute:1100};
 const decisions=[],p=createCityProps({catalog,onDecision:e=>decisions.push(e)});
 const move=p.scene(mover,requester,c).move,old=p.colliders(current,1104),attempt={...c,minute:1104,move};
 assert.equal(p.interact(mover,{...attempt,player:{x:2.35,z:3.2}}),null);
 assert.match(decisions.at(-1).reason,/personne/);
 for(const x of [2.35,2.70]){
  assert.equal(p.interact(mover,{...attempt,room:{...room,colliders:[...room.colliders,{x,z:3.2,w:.18,d:.18}]}}),null);
  assert.match(decisions.at(-1).reason,/mur ou un meuble/);
 }
 assert.equal(p.interact(mover,{...attempt,room:{...room,spawn:{x:2.6,z:3.2},exit:{x:2.6,z:4.9}}}),null);
 assert.match(decisions.at(-1).reason,/passage principal/);
 assert.equal(p.interact(mover,{...attempt,occupants:[...attempt.occupants,{id:'new',x:2.70,z:3.2}]}),null);
 assert.match(decisions.at(-1).reason,/personne/);
 assert.equal(p.interact({...mover,x:0,z:4},attempt),null);
 assert.match(decisions.at(-1).reason,/atteindre/);
 assert.equal(p.interact(mover,{...attempt,occupants:undefined}),null);
 assert.match(decisions.at(-1).reason,/géométrie du lieu/);
 assert.ok(decisions.every(e=>e.type==='move-table'&&e.npcId===mover.id&&e.status==='refused'));
 assert.deepEqual(p.colliders(current,1104),old);
 assert.deepEqual(p.snapshot().moves,[]);
});

test('the café table can move with actual room-assigned people, and slide completion is in real seconds at one minute per minute',()=>{
 const current=loc('cafe'),building=catalog.buildings.find(b=>b.id===current.buildingId),room=createInteriorRoom(building,current);
 const occupants=layoutInteriorResidents(Array.from({length:25},(_,i)=>({id:'a'+i,profile:{index:i},plan:{kind:'meal'}})),room);
 const player={x:0,z:4},minute=1100,p=createCityProps({catalog});
 let acted=false;
 for(let i=0;i<occupants.length&&!acted;i++)for(let j=i+1;j<occupants.length&&!acted;j++){
  const options={current,room,occupants,player,minute},scene=p.scene(occupants[i],occupants[j],options);
  if(scene?.move.propId!=='cafe-side-table')continue;
  const mover=occupants.find(n=>n.id===scene.move.actorId);
  if(p.interact(mover,{...options,move:scene.move,time:52}))acted=true;
 }
 assert.equal(acted,true,'normal physical layout supplies a grip and nearby initiators');
 assert.equal(p.colliders(current,1100,52).length,2);
 assert.equal(p.colliders(current,1100,53).length,2);
 assert.equal(p.colliders(current,1100,54).length,1);
 const start=p.colliders(current,1100,52)[0].x,middle=p.colliders(current,1100,53)[0].x,end=p.colliders(current,1100,54)[0].x;
 assert.ok(start<middle&&middle<end);
});

test('the regulator refuses to move a table over a real service standing point even if the floor is empty',()=>{
 const current=loc('cafe'),building=catalog.buildings.find(b=>b.id===current.buildingId);
 const room=createInteriorRoom(building,current),mover=npc('mover',2,2.38),requester=npc('requester',1.25,4.06);
 const notices=[],p=createCityProps({catalog,onDecision:e=>notices.push(e)});
 const c={current,room,player:{x:0,z:4},occupants:[mover,requester],minute:1100},before=p.snapshot();
 const move=p.scene(mover,requester,c).move;
 const altered={...room,hotspots:[...room.hotspots,{id:'test-service',kind:'water',x:2.7,z:3.2}]};
 assert.equal(p.interact(mover,{...c,room:altered,minute:1101,move}),null);
 assert.match(notices.at(-1).reason,/service/);
 assert.deepEqual(p.snapshot(),before);
});

test('DG-05: the same reaction in two minds needs the confirmed shared move, not its proposal',async()=>{
 const {createNeighbourLife}=await import('../public/neighbour-life.js');
 const current=loc('cafe'),building=catalog.buildings.find(b=>b.id===current.buildingId),room=createInteriorRoom(building,current);
 const idea='Il faut regarder où les gens passent.';
 const options={current,room,player:{x:0,z:4}};
 for(const blocked of [true,false]){
  const actors=[npc('ada',2,2.38,{plan:{key:'a',kind:'social',place:'cafe'},energy:70,hunger:25}),
   npc('orion',1.25,4.06,{plan:{key:'b',kind:'social',place:'cafe'},energy:70,hunger:25})];
  const notes=[];const p=createCityProps({catalog,onDecision:d=>notes.push(d)});
  const world=createNeighbourLife({residents:actors,groundedOnly:true,
   thoughtFor:(_,__,{solo})=>solo?'':idea,
   propScene:(a,b,{minute})=>p.scene(a,b,{...options,minute,occupants:actors}),
   moveProp:(move,minute)=>p.interact(actors.find(a=>a.id===move.actorId),{...options,move,minute,occupants:actors,
    player:blocked?{x:2.55,z:3.2}:options.player,time:30})});
  for(let t=0;t<18;t+=.5)world.advance({time:t,minute:1100,locate:()=>current});
  const row=world.archive().rows.find(x=>x.lines.length===3);
  assert.ok(row);
  assert.equal(p.snapshot().moves.length,blocked?0:1,JSON.stringify({blocked,notes,row}));
  assert.equal(!!row.decision,!blocked);
  assert.equal(row.turnThoughts.filter(text=>text===idea).length,blocked?1:2);
  assert.equal(row.turnThoughts[2],'','the same person never repeats the thought');
  assert.equal(new Set(row.lines.slice(0,2).map(l=>l[0])).size,2);
  const saved=world.snapshot(),reloaded=createNeighbourLife({residents:actors,saved});
  assert.deepEqual(reloaded.archive().rows.find(x=>x.lines.length===3),saved.log.find(x=>x.lines.length===3));
 }
});
