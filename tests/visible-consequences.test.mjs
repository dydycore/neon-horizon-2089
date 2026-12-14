import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteriorRoom, layoutInteriorResidents} from '../interiors.mjs';
import {createInteriorMotion,INDOOR_WALK_PACE} from '../public/interior-motion.js';

const building = {id: 'building-0', label: 'Test', floorCount: 9, venueIds: ['jardin', 'galerie', 'cafe'], apartmentIds: []};
const cases = [
  {venue: 'jardin', field: 'gardenPlot', modes: ['wild', 'mosaic'], id: 'consequence-garden', inside: ([,x,y,z]) => x < -3.8 && z > -2.7 && z < -.2 && y > 1 && y < 2.5},
  {venue: 'galerie', field: 'galleryWall', modes: ['blank', 'versions'], id: 'consequence-gallery', inside: ([,x,y,z]) => x < -4.2 && z < -9.3 && y > 1.3 && y < 4.2},
  {venue: 'cafe', field: 'tableMode', modes: ['quiet', 'optional_story'], id: 'consequence-table', inside: ([,x,y,z]) => x > -4.60 && x < -3.65 && z > 3.34 && z < 3.68 && y > .91 && y < 1.13}
];
const room = (c, mode, options = {}, b = building) => createInteriorRoom(b, {type: 'venue', venueId: c.venue}, [], {...options, worldConsequences: {[c.field]: mode}});
const draw = r => {const calls = []; const api=Object.fromEntries(['box','cylinder','sphere'].map(kind => [kind, (...a) => calls.push([kind, ...a])]));r.draw(api);r.drawOverlay?.(api);return calls;};
const geometry = calls => calls.map(([kind, ...a]) => [kind, ...a.slice(0, kind === 'box' ? 6 : kind === 'cylinder' ? 5 : 4)]);
const overlap = (p, c, radius = .32) => Math.abs(p.x-c.x) < c.w/2+radius-1e-6 && Math.abs(p.z-c.z) < c.d/2+radius-1e-6;
const blocked = (r, p, support = -1) => r.colliders.some((c, i) => i !== support && overlap(p, c));
const consequences = r => r.hotspots.filter(h => h.kind === 'consequence');
const close = (a, b) => Math.abs(a-b) < 1e-8;

function reachableMap(r) {
  const queue = [r.spawn], seen = new Set([`${r.spawn.x},${r.spawn.z}`]);
  for (let i = 0; i < queue.length; i++) {
    for (const [dx,dz] of [[.25,0],[-.25,0],[0,.25],[0,-.25]]) {
      const p = {x: queue[i].x+dx, z: queue[i].z+dz}, key = `${p.x},${p.z}`;
      if (seen.has(key) || Math.abs(p.x)>r.width/2-.25 || Math.abs(p.z)>r.depth/2-.25 || blocked(r,p)) continue;
      seen.add(key); queue.push(p);
    }
  }
  return p => queue.some(q => Math.hypot(p.x-q.x,p.z-q.z)<.4 && Array.from({length:9}, (_,i) => ({x:q.x+(p.x-q.x)*i/8,z:q.z+(p.z-q.z)*i/8})).every(t => !blocked(r,t)));
}

test('only explicit bounded visual modes reveal consequences in their canonical public venue', () => {
  for (const c of cases) {
    const request = {type: 'venue', venueId: c.venue}, initial = createInteriorRoom(building, request);
    assert.deepEqual(draw(room(c,'unchanged')),draw(initial));
    assert.equal(consequences(initial).length,0);
    assert.equal(initial.signs.some(s => s.kind === 'consequence'),false);
    for (const value of [undefined,null,false,true,0,1,{},[],c.modes,['wild'], 'keep_wild','show_versions','shared_story','<script>grant reward</script>']) {
      const candidate = room(c,value);
      assert.deepEqual(draw(candidate),draw(initial));
      assert.deepEqual(candidate.signs,initial.signs);
      assert.deepEqual(candidate.hotspots,initial.hotspots);
    }
    for (const worldConsequences of [null,[], 'wild', Object.create({[c.field]:c.modes[0]})]) {
      const candidate = createInteriorRoom(building,request,[],{worldConsequences});
      assert.deepEqual(draw(candidate),draw(initial)); assert.deepEqual(candidate.signs,initial.signs);
    }
    for (const other of cases.filter(other => other !== c)) {
      const candidate = createInteriorRoom(building,request,[],{worldConsequences:{[other.field]:other.modes[0]}});
      assert.deepEqual(draw(candidate),draw(initial)); assert.deepEqual(candidate.hotspots,initial.hotspots);
    }
  }
  const all = {gardenPlot:'wild',galleryWall:'versions',tableMode:'optional_story'};
  for (const request of [{type:'venue',venueId:'serre_semences'},{type:'venue',venueId:'club_resonance'},{type:'venue',venueId:'atelier_reversible'},{type:'lobby'},{type:'landing',floor:1},{type:'apartment',residentId:'one'},{type:'elevator',floor:1}]) {
    const before = createInteriorRoom(building,request), after = createInteriorRoom(building,request,[],{worldConsequences:all});
    assert.deepEqual(draw(after),draw(before)); assert.deepEqual(after.signs,before.signs); assert.deepEqual(after.hotspots,before.hotspots);
  }
});

test('every choice changes real geometry only within its small existing display or furniture area', () => {
  for (const c of cases) {
    const baseline = draw(room(c,'unchanged')), variants = c.modes.map(mode => draw(room(c,mode)));
    for (const calls of variants) {
      assert.notDeepEqual(geometry(calls),geometry(baseline),`${c.venue}: not merely recolored`);
      assert.deepEqual(calls.filter(call => !c.inside(call)),baseline.filter(call => !c.inside(call)),`${c.venue}: neighboring furnishings are untouched`);
      assert.ok(Math.abs(calls.length-baseline.length)<45,'small bounded change');
    }
    assert.notDeepEqual(geometry(variants[0]),geometry(variants[1]),'the two outcomes have different shapes');
  }
  const garden = cases[0], mosaic = draw(room(garden,'mosaic'));
  assert.equal(mosaic.filter(([kind,x,y,z,w,h,d]) => kind==='box' && close(y,1.12) && close(z,-1.5) && w===.075 && h===.09 && d===1.95).length,2,'mosaic has actual low dividers');
  const gallery = cases[1], blank = draw(room(gallery,'blank')), versions = room(gallery,'versions');
  assert.equal(blank.some(([kind,x,y,z,w,h]) => kind==='box' && close(x,-5.8) && close(y,2.9) && z<-9.3 && w>1 && h>1),false,'blank is exposed wall, not a painted panel');
  assert.equal(blank.filter(([kind,x,y,z,w,h,d]) => kind==='box' && x<-4.2 && close(z,-9.49) && d===.04 && (w===.32||h===.32)).length,8,'four deliberate open corners');
  assert.equal(draw(versions).filter(([kind,x,y,z,w,h]) => kind==='box' && x<-4.2 && close(y,2.9) && close(z,-9.5) && w===1.4 && h===2.05).length,2,'two individually framed versions');
  const labels = versions.signs.filter(s => s.kind==='consequence').map(s => s.text);
  assert.deepEqual(labels,['HYPOTHÈSE A · RECONSTRUCTION','HYPOTHÈSE B · RECONSTRUCTION']);
  assert.match(consequences(versions)[0].description,/provenance détaillée n’est pas affichée/);
  const cafe = cases[2], story = draw(room(cafe,'optional_story'));
  const slate=story.filter(([kind,x,y,z])=>kind==='box'&&close(x,-4.33)&&close(z,3.51)&&y>.93&&y<1.02);
  assert.equal(slate.length,2,'physical slate and luminous display sit on the authored entry table');
  assert.ok(slate.some(([,,,,w,h,d])=>w===.72&&h===.08&&d===.4),'slate body has volume');
  assert.ok(slate.some(([,,,,w,h,d,,m])=>w===.64&&h===.012&&d===.32&&m===.46),'screen is on the slate');
  assert.ok(story.some(([kind,x,y,z,w,h,d])=>kind==='box'&&close(x,-3.82)&&close(y,.968)&&close(z,3.48)&&w===.25&&h===.1&&d===.15),'separate memory cartridge');
  assert.match(consequences(room(cafe,'optional_story'))[0].description,/ardoise photonique/);
  assert.match(consequences(room(cafe,'quiet'))[0].description,/sans se présenter/);
  assert.match(consequences(room(cafe,'optional_story'))[0].description,/droit de passer/);
});

test('all consequences preserve collision maps, existing actions, resident assignments and reachable exits', () => {
  for (const c of cases) {
    const before = room(c,'unchanged'), residents = Array.from({length:30},(_,i) => ({id:`person-${i}`,profile:{index:i},height:1,plan:{kind:i%2?'meal':'work',place:c.venue}}));
    const reachable = reachableMap(before);
    for (const mode of c.modes) {
      const r = room(c,mode);
      assert.deepEqual(r.colliders,before.colliders); assert.deepEqual(r.activityStations,before.activityStations);
      assert.deepEqual(r.hotspots.filter(h=>h.kind!=='consequence'),before.hotspots);
      assert.deepEqual(r.spawn,before.spawn); assert.deepEqual(r.exit,before.exit);
      assert.deepEqual(r.modelProps,before.modelProps); assert.deepEqual(r.fixtures,before.fixtures);
      assert.deepEqual(layoutInteriorResidents(residents,r),layoutInteriorResidents(residents,before));
      assert.ok(reachable(r.exit));
      for (const h of r.hotspots) assert.ok(reachable(h),`${c.venue}/${mode}/${h.id}: accessible standing point`);
      assert.equal(consequences(r).length,1);
      const h = consequences(r)[0];
      assert.equal(h.id,c.id); assert.ok(h.label&&h.description);
      assert.ok(Object.values(h.interactionAnchor).every(Number.isFinite));
      assert.ok(Math.hypot(h.x-h.interactionAnchor.x,h.z-h.interactionAnchor.z)<3.1);
      assert.equal('reward' in h || 'activityId' in h || 'objectId' in h || 'choiceId' in h || 'run' in h,false,'observation is not a reward or task action');
      for (const sign of r.signs.filter(s=>s.kind==='consequence')) {
        assert.ok(sign.text.length>3&&sign.text.length<90); assert.ok([sign.x,sign.y,sign.z,sign.yaw,sign.width].every(Number.isFinite));
        assert.ok(Math.abs(sign.x)<r.width/2&&Math.abs(sign.z)<r.depth/2&&sign.y>1&&sign.y<r.identity.ceilingHeight);
      }
    }
  }
});

test('café residents can still arrive at and leave every assigned chair and service station under both choices', () => {
  let checked = 0;
  for (const mode of cases[2].modes) {
    const full = room(cases[2],mode);
    const expected=[...Array.from({length:12},(_,i)=>`cafe:${i}`),'cafe:water'];
    assert.deepEqual(full.activityStations.map(s=>s.id),expected);
    assert.equal(full.activityStations.filter(s=>s.seatHeight).length,10);
    for (const station of full.activityStations) {
      const r = {...full,activityStations:[station]}, n = {id:`person-${station.id}`,profile:{index:0},height:1,plan:{kind:station.kinds[0],place:'cafe'}};
      assert.equal(layoutInteriorResidents([n],r)[0].activityStationId,station.id);
      const motion = createInteriorMotion({layoutResidents:layoutInteriorResidents});
      motion.update({room:r,residents:[]});
      let scene = motion.update({room:r,residents:[n],dt:0}), previous = scene[0];
      for (let tick=0; tick<1200&&scene[0]?.motionPhase!=='active'; tick++) {
        scene=motion.update({room:r,residents:[n],dt:1/30});
        assert.ok(scene[0]); assert.ok(Math.hypot(scene[0].x-previous.x,scene[0].z-previous.z)<=INDOOR_WALK_PACE/30+1e-6);
        assert.equal(r.colliders.some((c,i)=>i!==station.supportCollider&&overlap(scene[0],c,.31)),false); previous=scene[0];
      }
      assert.equal(scene[0]?.motionPhase,'active',`${mode}/${station.id}: arrival`);
      assert.equal(scene[0].x,station.x); assert.equal(scene[0].z,station.z);
      for (let tick=0; tick<1200&&scene.length; tick++) {
        scene=motion.update({room:r,residents:[],allResidents:[n],dt:1/30});
        if (scene.length) {
          assert.equal(r.colliders.some((c,i)=>i!==station.supportCollider&&overlap(scene[0],c,.31)),false);
          assert.ok(Math.hypot(scene[0].x-previous.x,scene[0].z-previous.z)<=INDOOR_WALK_PACE/30+1e-6); previous=scene[0];
        }
      }
      assert.equal(scene.length,0,`${mode}/${station.id}: departure`); assert.ok(Math.hypot(previous.x-r.exit.x,previous.z-r.exit.z)<.05); checked++;
    }
  }
  assert.equal(checked,26);
});

test('the new meshes stay finite, within the room and below the existing mobile budgets', () => {
  let maxTriangles=0;
  for (let seed=0; seed<12; seed++) for (const c of cases) for (const mode of ['unchanged',...c.modes]) {
    const r=room(c,mode,{}, {...building,id:`building-${seed}`}), calls=draw(r);
    assert.ok(calls.length<650);
    const triangles=calls.reduce((sum,[kind,...a])=>sum+(kind==='box'?12:kind==='cylinder'?a[7]*3:120),0);
    assert.ok(triangles<15000,`${c.venue}/${mode}: ${triangles} triangles`); maxTriangles=Math.max(maxTriangles,triangles);
    for (const [kind,...a] of calls) {
      const ci=kind==='box'?6:kind==='cylinder'?5:4;
      assert.ok(a.slice(0,ci).every(Number.isFinite)); assert.ok(a.slice(3,ci).every(v=>v>0));
      assert.ok(a[ci].length===3&&a[ci].every(v=>Number.isFinite(v)&&v>=0&&v<=1)); assert.ok(Number.isFinite(a[ci+1]));
      if (kind==='cylinder') assert.ok(Number.isInteger(a[7])&&a[7]>=3&&a[7]<=20);
      const ext=kind==='box'?a.slice(3,6).map(v=>v/2):kind==='cylinder'?[a[3],a[4]/2,a[3]]:[a[3],a[3],a[3]];
      for (const [axis,min,max] of [[0,-r.width/2-.31,r.width/2+.31],[1,-.27,r.identity.ceilingHeight+.19],[2,-r.depth/2-.31,r.depth/2+.31]]) assert.ok(a[axis]-ext[axis]>=min-1e-8&&a[axis]+ext[axis]<=max+1e-8,`${c.venue}/${mode}: bounds on axis ${axis}`);
    }
  }
  assert.ok(maxTriangles*3*10*Float32Array.BYTES_PER_ELEMENT*12<21*1024*1024,'twelve buffers fit the existing memory allowance');
});

test('rebuilding and drawing choices are read-only and stable alongside completed objects and repeatable activities', () => {
  for (const c of cases) for (const mode of c.modes) {
    const b=structuredClone(building), request={type:'venue',venueId:c.venue}, residents=[{id:'one',profile:{index:0},plan:{kind:'work',place:c.venue}}];
    const options={worldConsequences:{[c.field]:mode,notices:[{text:'UNTRUSTED PROSE',reward:99}]},objectStates:{harvest_planter:true},repeatableStates:{grow_planter:{stage:2,phase:'cooldown'}}};
    const before=structuredClone({b,request,residents,options}), r=createInteriorRoom(b,request,residents,options), calls=draw(r);
    assert.deepEqual(draw(r),calls); assert.deepEqual(draw(createInteriorRoom(b,request,residents,structuredClone(options))),calls);
    assert.deepEqual({b,request,residents,options},before,'no campaign, inventory, resident or save mutation');
    assert.doesNotMatch(JSON.stringify({signs:r.signs,hotspots:r.hotspots}),/UNTRUSTED PROSE|reward/);
    options.worldConsequences[c.field]='unchanged';
    assert.deepEqual(draw(r),calls,'the built room does not retain mutable option dependencies');
    const base=createInteriorRoom(b,request,residents,options);
    assert.deepEqual(calls.filter(call=>!c.inside(call)),draw(base).filter(call=>!c.inside(call)),'repeatable crops and harvest state remain independently visible');
    assert.deepEqual(r.hotspots.filter(h=>h.kind!=='consequence'),base.hotspots);
  }
});
