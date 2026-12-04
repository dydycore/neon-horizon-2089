import test from 'node:test';
import assert from 'node:assert/strict';
import { createSoundscape, renderCityFoley, selectSoundscapeProfile } from '../public/soundscape.js';

class Param {
  value = 0; events = [];
  cancelScheduledValues(time) { this.events.push({ type: 'cancel', time }); }
  cancelAndHoldAtTime(time) { this.events.push({ type: 'hold', time }); }
  setTargetAtTime(value, time, speed) { this.value = value; this.events.push({ type: 'target', value, time, speed }); }
  setValueAtTime(value, time) { this.value = value; this.events.push({ type: 'set', value, time }); }
  linearRampToValueAtTime(value, time) { this.value = value; this.events.push({ type: 'ramp', value, time }); }
}
class Node {
  gain = new Param(); frequency = new Param(); disconnected = false; connectedTo = []; stops = 0;
  connect(node) { this.connectedTo.push(node); }
  disconnect() { this.disconnected = true; }
  start() { this.started = true; }
  stop() { this.stops++; }
}
class Context {
  static instances = [];
  state = 'suspended'; currentTime = 10; sampleRate = 100; destination = {}; nodes = []; resumes = 0; suspends = 0; closes = 0;
  constructor() { Context.instances.push(this); }
  node(kind) { const node = new Node(); node.kind = kind; this.nodes.push(node); return node; }
  createGain() { return this.node('gain'); }
  createOscillator() { return this.node('osc'); }
  createBufferSource() { return this.node('noise'); }
  createBiquadFilter() { return this.node('filter'); }
  buffers = [];
  createBuffer(_, size, sampleRate) {
    const data=new Float32Array(size),buffer={sampleRate,getChannelData:()=>data};
    this.buffers.push(buffer);this.buffer??=data;return buffer;
  }
  async resume() { this.resumes++; this.state = 'running'; }
  async suspend() { this.suspends++; this.state = 'suspended'; }
  async close() { this.closes++; this.state = 'closed'; }
}
const activeFoley=ctx=>ctx.nodes.filter(n=>n.kind==='noise'&&n.loop===false&&!n.disconnected);
const activeNodes=ctx=>ctx.nodes.filter(n=>!n.disconnected);
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
const getContext = () => Context.instances.at(-1);
const oscillators = ctx => ctx.nodes.filter(node => node.kind === 'osc');
const noteGains = ctx => oscillators(ctx).slice(3).map(osc => osc.connectedTo[0].gain);
const peakCount = ctx => noteGains(ctx).flatMap(gain => gain.events).filter(event => event.type === 'ramp' && event.value >= .02).length;

// These are structural Web Audio tests, not a listening or browser-audio test.
test('no context or notes before explicit toggle, including volume and hidden/paused gestures', async () => {
  const count = Context.instances.length, s = createSoundscape({ AudioContext: Context });
  s.update({ scene: 'café' }); s.setVolume(.4); assert.equal(s.cue('tram'), false);
  s.update({ hidden: true }); assert.equal(await s.toggle(), false);
  s.update({ hidden: false, paused: true }); assert.equal(await s.toggle(), false);
  s.update({ paused: false }); assert.equal(Context.instances.length, count); assert.equal(s.status, 'off');
  s.dispose(); assert.equal(await s.toggle(), false); assert.equal(Context.instances.length, count);
  const unsupported = createSoundscape({ AudioContext: null });
  assert.equal(await unsupported.toggle(), false); assert.equal(unsupported.status, 'unavailable'); unsupported.dispose();
});

test('scene profiles reuse the same five oscillators with gradual transitions', async () => {
  const s = createSoundscape({ AudioContext: Context }); assert.equal(await s.toggle(), true);
  const ctx = getContext(), osc = oscillators(ctx), nodes = ctx.nodes.slice();
  assert.equal(osc.length, 5); assert.equal(ctx.nodes.length, 14);
  const scenes = [
    ['rue', 'street', 98], ['gare', 'transit', 55], ['tram', 'transit', 55], ['marché', 'shop', 83], ['lobby', 'indoor', 58], ['bar', 'nightlife', 49], ['Jardins suspendus', 'garden', 146.83], ['serre_semences', 'garden', 146.83],
    ['west-mist', 'garden', 146.83], ['east-resonance', 'garden', 146.83],
    ['Mnémothèque des voix', 'archive', 174.61], ['bibliotheque', 'archive', 174.61], ['cartouches', 'archive', 174.61],
    ['café', 'cafe', 130.81], ['salon des infusions', 'cafe', 130.81], ['cantine', 'cafe', 130.81],
    ['atelier_reversible', 'workshop', 110], ['fabrique', 'workshop', 110], ['unknown', 'street', 98]
  ];
  for (const [scene, name, pitch] of scenes) {
    ctx.currentTime+=.3; s.update({ scene });
    assert.equal(s.profile, name); assert.equal(osc[0].frequency.value, pitch);
  }
  assert.deepEqual(ctx.nodes, nodes); assert.ok(osc.every(node => ['sine', 'triangle'].includes(node.type)));
  for (const node of osc.slice(0, 3)) assert.ok(node.frequency.events.filter(event => event.type === 'target').every(event => event.speed >= 1.5));
  const filter = ctx.nodes.find(node => node.kind === 'filter'); assert.equal(filter.type, 'lowpass');
  s.dispose(); assert.equal(ctx.state, 'closed'); assert.ok(ctx.nodes.every(node => node.disconnected));
  assert.ok(osc.every(node => node.stops === 1));
});

test('volume clamps to 0..1, ignores non-finite input and stays quiet at night', async () => {
  const s = createSoundscape({ AudioContext: Context, volume: .5 });
  assert.equal(s.volume, .5); assert.equal(s.setVolume(-1), 0); assert.equal(s.setVolume(2), 1);
  assert.equal(s.setVolume(NaN), 1); assert.equal(s.setVolume(Infinity), 1); assert.equal(s.setVolume('1'), 1);
  await s.toggle(); const ctx = getContext(), master = ctx.nodes[0].gain;
  assert.equal(master.value, .36); s.update({ time: 23 }); ctx.currentTime++; s.update(); assert.equal(master.value, .27);
  assert.equal(s.setVolume(.5), .5); assert.equal(master.value, .135);
  s.setVolume(0); assert.equal(master.value, 0); assert.equal(s.cue('eau'), false);
  const count = ctx.nodes.length; ctx.currentTime += 100; s.update(); assert.equal(peakCount(ctx), 0); assert.equal(ctx.nodes.length, count);
  s.dispose(); assert.equal(s.setVolume(1), 0);
  const invalid = createSoundscape({ AudioContext: null, volume: NaN }); assert.equal(invalid.volume, .65); invalid.dispose();
});

test('interaction cues use two pooled voices, bounded envelopes and shared alias cooldowns', async () => {
  const s = createSoundscape({ AudioContext: Context }); await s.toggle(); const ctx = getContext(), count = ctx.nodes.length;
  assert.equal(s.cue('signe'), true); assert.equal(s.cue('sign'), false);
  assert.equal(s.cue('eau'), true); assert.equal(s.cue('terminal'), false);
  assert.equal(s.cue('unknown'), false); assert.equal(s.cue('__proto__'), false); assert.equal(s.cue('constructor'), false);
  assert.equal(peakCount(ctx),2);assert.equal(activeNodes(ctx).length,count+2);assert.equal(activeFoley(ctx).length,1);
  ctx.currentTime += 2.5; assert.equal(s.cue('signe'), false); assert.equal(s.cue('terminal'), true);
  ctx.currentTime += 3; assert.equal(s.cue('sign'), true);
  const ramps = noteGains(ctx).flatMap(gain => gain.events).filter(event => event.type === 'ramp');
  assert.ok(ramps.every(event => event.value >= 0 && event.value <= .035));
  assert.ok(oscillators(ctx).slice(3).every(node => node.type === 'sine'));
  s.dispose(); assert.ok(ctx.nodes.every(node => node.disconnected));
});

test('garden interaction plays a soft two-note motif and cannot overflow occupied voices', async () => {
  const s = createSoundscape({ AudioContext: Context }); await s.toggle(); const ctx = getContext();
  assert.equal(s.cue('garden'), true); assert.equal(peakCount(ctx), 2); assert.equal(s.cue('jardin'), false); assert.equal(s.cue('tram'), false);
  assert.deepEqual(oscillators(ctx).slice(3).map(osc => osc.frequency.value), [293.66, 369.99]);
  ctx.currentTime += 4; assert.equal(s.cue('infusion'), true); assert.equal(s.cue('garden'), false);
  ctx.currentTime += 3; assert.equal(s.cue('garden'), true); assert.equal(oscillators(ctx).length, 5); s.dispose();
});

test('ambient motifs are delayed, sparse, bounded and skip missed periods without catch-up', async () => {
  const s = createSoundscape({ AudioContext: Context }); s.update({ scene: 'bibliotheque' }); await s.toggle(); const ctx = getContext();
  assert.equal(peakCount(ctx), 0); ctx.currentTime += 6; s.update(); assert.equal(peakCount(ctx), 0);
  ctx.currentTime++; s.update(); assert.equal(peakCount(ctx), 2);
  assert.ok(noteGains(ctx).flatMap(gain => gain.events).filter(event => event.type === 'ramp').every(event => event.value <= .022));
  ctx.currentTime += 10; s.update(); assert.equal(peakCount(ctx), 2);
  ctx.currentTime += 1000; s.update(); assert.equal(peakCount(ctx), 4);
  for (let i = 0; i < 100; i++) s.update(); assert.equal(peakCount(ctx), 4);
  assert.equal(oscillators(ctx).length, 5); assert.equal(ctx.nodes.filter(node=>node.kind==='noise'&&node.loop===true).length,1);
  assert.equal(ctx.buffer.length, ctx.sampleRate * 2); assert.ok(ctx.buffer.every(value => Number.isFinite(value) && Math.abs(value) <= 1));
  assert.equal(Math.abs(ctx.buffer[0]), 0); assert.equal(Math.abs(ctx.buffer.at(-1)), 0); s.dispose();
});

test('hundreds of rapid scene/cue changes cannot retain unbounded nodes or accumulate motifs', async () => {
  const s = createSoundscape({ AudioContext: Context }); await s.toggle(); const ctx = getContext(), count = ctx.nodes.length;
  const scenes = ['rue', 'jardin', 'Mnémothèque', 'café', 'atelier'];
  for (let i = 0; i < 500; i++) {
    ctx.currentTime += .05;s.update({ scene:scenes[i % 5] });s.cue('terminal');
    assert.ok(activeNodes(ctx).length<=count+4);assert.ok(activeFoley(ctx).length<=2);
  } assert.equal(oscillators(ctx).length, 5);
  assert.ok(ctx.nodes[0].gain.value <= .36);
  const ambientPeaks = noteGains(ctx).flatMap(gain => gain.events).filter(event => event.type === 'ramp' && event.value === .022);
  assert.equal(ambientPeaks.length, 0); s.dispose();
});

test('hidden audio suspends immediately; pause cancels notes and resumes only while enabled', async () => {
  const events = [], s = createSoundscape({ AudioContext: Context, onStatus: value => events.push(value) });
  await s.toggle(); const ctx = getContext(); s.cue('garden');
  s.update({ hidden: true }); assert.equal(ctx.state, 'suspended'); assert.equal(s.status, 'paused'); assert.equal(s.cue('tram'), false);
  assert.equal(ctx.nodes[0].gain.value, 0); assert.ok(noteGains(ctx).every(gain => gain.value === 0));
  s.update({ hidden: false }); await tick(); assert.equal(ctx.state, 'running'); assert.equal(s.status, 'on');
  const before = peakCount(ctx); s.update(); assert.equal(peakCount(ctx), before);
  s.update({ paused: true }); await new Promise(resolve => setTimeout(resolve, 120)); assert.equal(ctx.state, 'suspended');
  await s.toggle(); s.update({ paused: false }); await tick(); assert.equal(ctx.state, 'suspended'); assert.equal(s.enabled, false); assert.equal(s.status, 'off');
  assert.deepEqual(events, ['on', 'paused', 'on', 'paused', 'off']); s.dispose();
});

test('rapid pause/unpause clears stale suspension without constructing another context', async () => {
  const s = createSoundscape({ AudioContext: Context }); await s.toggle(); const ctx = getContext(), count = Context.instances.length;
  for (let i = 0; i < 20; i++) { s.update({ paused: true }); s.update({ paused: false }); }
  await tick(); await new Promise(resolve => setTimeout(resolve, 120));
  assert.equal(s.status, 'on'); assert.equal(ctx.state, 'running'); assert.equal(Context.instances.length, count); s.dispose();
});

test('constructor, partial build, resume refusal and a non-running resume clean up safely', async () => {
  class Refuse { constructor() { throw Error('permission'); } }
  const a = createSoundscape({ AudioContext: Refuse }); assert.equal(await a.toggle(), false); assert.equal(a.status, 'unavailable'); a.dispose();
  class BuildRefuse extends Context { createBufferSource() { throw Error('allocation'); } }
  const b = createSoundscape({ AudioContext: BuildRefuse }); assert.equal(await b.toggle(), false);
  const partial = getContext(); assert.equal(partial.state, 'closed'); assert.ok(partial.nodes.every(node => node.disconnected)); b.dispose();
  for (const Refusal of [class extends Context { async resume() { throw Error('gesture'); } }, class extends Context { async resume() {} }]) {
    const s = createSoundscape({ AudioContext: Refusal }); assert.equal(await s.toggle(), false);
    const ctx = getContext(), count = Context.instances.length;
    assert.equal(s.enabled, false); assert.equal(s.status, 'unavailable'); assert.equal(ctx.state, 'closed'); assert.ok(ctx.nodes.every(node => node.disconnected));
    s.update({ hidden: true }); s.update({ hidden: false }); assert.equal(Context.instances.length, count); s.dispose();
  }
});

test('a fresh explicit gesture can retry failed audio; updates and volume never retry it', async () => {
  let tries = 0;
  class Retry extends Context { async resume() { if (!tries++) throw Error('gesture'); this.state = 'running'; } }
  const s = createSoundscape({ AudioContext: Retry }); assert.equal(await s.toggle(), false); const count = Context.instances.length;
  s.update({ scene: 'jardin' }); s.setVolume(.8); assert.equal(Context.instances.length, count);
  assert.equal(await s.toggle(), true); assert.equal(Context.instances.length, count + 1); assert.equal(s.profile, 'garden'); s.dispose();
});

test('pending resume cannot reactivate muted or disposed audio', async () => {
  let resolve;
  class Delayed extends Context { resume() { return new Promise(done => { resolve = () => { this.state = 'running'; done(); }; }); } }
  const s = createSoundscape({ AudioContext: Delayed }), promise = s.toggle();
  await s.toggle(); resolve(); assert.equal(await promise, false); assert.equal(s.enabled, false); assert.equal(getContext().state, 'suspended');
  s.dispose(); s.dispose(); assert.equal(await s.toggle(), false);
  const d = createSoundscape({ AudioContext: Delayed }), pending = d.toggle(), ctx = getContext();
  d.dispose(); resolve(); assert.equal(await pending, false); assert.equal(ctx.state, 'closed'); assert.equal(d.status, 'off');
  assert.ok(ctx.nodes.every(node => node.disconnected));
});

test('overlapping activation requests share one resume and respect the newest intent', async () => {
  let resolve;
  class Delayed extends Context {
    resume() { this.resumes++; return new Promise(done => { resolve = () => { this.state = 'running'; done(); }; }); }
  }
  const s = createSoundscape({ AudioContext: Delayed }), first = s.toggle(), ctx = getContext();
  s.update({ hidden: true }); s.update({ hidden: false });
  await s.toggle(); const newest = s.toggle();
  assert.equal(ctx.resumes, 1); resolve(); assert.equal(await first, false); assert.equal(await newest, true);
  await tick(); assert.equal(s.status, 'on'); assert.equal(ctx.state, 'running'); assert.equal(ctx.nodes.length, 14); s.dispose();
});

test('AudioParam cancellation fallback and throwing status callbacks do not break audio', async () => {
  class LegacyContext extends Context {
    node(kind) { const node = super.node(kind); node.gain.cancelAndHoldAtTime = undefined; node.frequency.cancelAndHoldAtTime = undefined; return node; }
  }
  const s = createSoundscape({ AudioContext: LegacyContext, onStatus() { throw Error('UI failed'); } });
  assert.equal(await s.toggle(), true); s.update({ scene: 'atelier' }); s.update({ hidden: true });
  assert.equal(s.status, 'paused'); assert.equal(getContext().state, 'suspended'); s.dispose(); assert.equal(s.status, 'off');
});

test('repeated mute/unmute reuses one graph and disposal clears every pending fade', async () => {
  const s = createSoundscape({ AudioContext: Context }); await s.toggle(); const ctx = getContext(), count = Context.instances.length;
  for (let i = 0; i < 50; i++) { assert.equal(await s.toggle(), false); assert.equal(await s.toggle(), true); }
  assert.equal(Context.instances.length, count); assert.equal(ctx.nodes.length, 14);
  s.update({ paused: true }); s.dispose(); await new Promise(resolve => setTimeout(resolve, 120));
  assert.equal(ctx.state, 'closed'); assert.equal(ctx.suspends, 0); assert.equal(ctx.closes, 1);
  assert.equal(s.status, 'off'); assert.ok(ctx.nodes.every(node => node.disconnected));
});

test('an audio failure resets cue cooldowns before a fresh context is created', async () => {
  class LaterRefusal extends Context {
    async resume() { this.resumes++; if (this.resumes > 1) throw Error('browser interrupted'); this.state = 'running'; }
  }
  const s = createSoundscape({ AudioContext: LaterRefusal }); await s.toggle(); const old = getContext();
  old.currentTime = 1000; assert.equal(s.cue('eau'), true);
  s.update({ hidden: true }); s.update({ hidden: false }); await tick(); assert.equal(s.status, 'unavailable');
  assert.equal(await s.toggle(), true); assert.notEqual(getContext(), old); assert.equal(s.cue('eau'), true); s.dispose();
});

test('every required location schedules its own audible foley, and stale clips stop in a new room', async () => {
 const cases=[['rue','street','passage'],['gare','transit','rail'],['epicerie','shop','scanner'],['west-mist','garden','water'],
  ['apartment','indoor','vent'],['bibliotheque','archive','reader'],['cafe','cafe','cup'],['atelier','workshop','servo'],['bar','nightlife','bass']];
 for(const [scene,profile,clip] of cases){
  const s=createSoundscape({AudioContext:Context});
  s.update({scene});await s.toggle();const ctx=getContext();assert.equal(s.profile,profile);
  assert.equal(activeFoley(ctx).length,0,'No doorway announcement');
  ctx.currentTime+=15;s.update();
  const sample=activeFoley(ctx)[0];
  assert.ok(sample,scene);assert.deepEqual(sample.buffer.getChannelData(0),renderCityFoley(clip,ctx.sampleRate).samples);
  s.update({scene:profile==='shop'?'hall':'epicerie'});
  assert.equal(sample.connectedTo[0].gain.value,0);
  ctx.currentTime+=.15;s.update();assert.ok(sample.disconnected);
  s.dispose();assert.ok(ctx.nodes.every(n=>n.disconnected));
 }
 assert.equal(selectSoundscapeProfile('Halte du métro aérien'),'transit');
 assert.equal(selectSoundscapeProfile('Vêtements du marché'),'shop');
 assert.equal(selectSoundscapeProfile('Pavillon médical inconnu'),'street');
 assert.equal(selectSoundscapeProfile('Ascenseur'),'indoor');
});

test('surface steps and action foley are quick material sounds, not musical notes', async () => {
 class WithPan extends Context { createStereoPanner(){const n=this.node('pan');n.pan=new Param();return n;} }
 const s=createSoundscape({AudioContext:WithPan});
 assert.equal(s.cue('step-street'),false);await s.toggle();const ctx=getContext();
 assert.equal(s.cue('step-street'),true);assert.equal(s.cue('step-interior'),false,'surface changes do not duplicate the same footfall');
 ctx.currentTime+=.31;assert.equal(s.cue('step-interior'),true);
 ctx.currentTime+=.31;assert.equal(s.cue('step-garden'),true);
 for(const id of ['door-open','cash','switch']){
  ctx.currentTime+=.5;assert.equal(s.cue(id),true);assert.equal(s.cue(id),false);
  const sample=activeFoley(ctx).at(-1);assert.equal(sample.buffer.getChannelData(0).length,renderCityFoley(id,ctx.sampleRate).samples.length);
 }
 assert.equal(peakCount(ctx),0);
 assert.ok(activeFoley(ctx).length<=2);assert.ok(ctx.nodes.some(n=>n.kind==='pan'));
 s.update({hidden:true});assert.equal(activeFoley(ctx).length,0);assert.equal(s.cue('step-street'),false);
 s.dispose();assert.ok(ctx.nodes.every(n=>n.disconnected));
});

test('bounded, repeatable PCM has scene and material-specific waveform, silence at edges, and no clipping', () => {
 const clips=['passage','drizzle','city-glide','city-entry','rail','gate','scanner','counter','vent','water','leaves','reader','cup','steam','servo','bench','bass','knock','doorbell',
  'step-street','step-interior','step-garden','door-open','cash','switch'];
 const footprints=[];
 for(const id of clips){
  const a=renderCityFoley(id,48000);
  assert.equal(a.sampleRate,16000);assert.ok(a.samples.length<=43200);assert.ok(a.duration<=2.70);
  assert.equal(Math.abs(a.samples[0]),0);assert.equal(Math.abs(a.samples.at(-1)),0);
  let rms=0,difference=0;
  for(let i=0;i<a.samples.length;i++){
   const x=a.samples[i];assert.ok(Number.isFinite(x)&&Math.abs(x)<.8,id);
   rms+=x*x;if(i>0)difference+=(x-a.samples[i-1])**2;
  }
  const power=Math.sqrt(rms/a.samples.length);assert.ok(power>.025&&power<.30,id);
  footprints.push([a.samples.length,power.toFixed(4),Math.sqrt(difference/a.samples.length).toFixed(4)].join(':'));
 }
 assert.equal(new Set(footprints).size,clips.length);
 assert.deepEqual(renderCityFoley('step-garden').samples,renderCityFoley('step-garden').samples);
 assert.equal(renderCityFoley('constructor'),null);assert.equal(renderCityFoley('steam',Infinity),null);
});

test('real-scale ambient waveforms are prepared incrementally, then sustain after one initial scene delay', async () => {
 class RealRate extends Context { sampleRate=44100; }
 const s=createSoundscape({AudioContext:RealRate});s.update({scene:'gare'});await s.toggle();
 const ctx=getContext();assert.equal(ctx.buffers.length,1);
 ctx.currentTime+=4;s.update();assert.equal(ctx.buffers.length,1,'A render jump should not generate a full audio clip synchronously');
 for(let i=0;i<16;i++){ctx.currentTime+=.28;s.update();}
 assert.ok(activeFoley(ctx).length>0);assert.ok(ctx.buffers.length>=2);
 s.setVolume(0);assert.equal(activeFoley(ctx).length,0);assert.equal(s.cue('cash'),false);
 s.dispose();
});

test('shops of the same family have subtly different air/room colour, stable across returns', async () => {
 const s=createSoundscape({AudioContext:Context});
 s.update({scene:'epicerie'});await s.toggle();const ctx=getContext(),filter=ctx.nodes.find(n=>n.kind==='filter');
 const grocery=filter.frequency.value;assert.equal(s.profile,'shop');
 ctx.currentTime++;s.update({scene:'marche'});const market=filter.frequency.value;assert.equal(s.profile,'shop');
 assert.notEqual(grocery,market);assert.ok(Math.abs(grocery-market)<.22*950);
 ctx.currentTime++;s.update({scene:'épicerie'});assert.equal(filter.frequency.value,grocery);
 s.dispose();
});

test('Play can start audible audio from a single gesture and does not toggle an active mix off', async () => {
 const s=createSoundscape({AudioContext:Context,volume:.65});
 s.update({paused:true});
 assert.equal(await s.start(),false);
 s.update({scene:'rue',time:22,paused:false});
 const promise=s.start(),ctx=getContext();
 assert.equal(ctx.resumes,1,'resume happens synchronously in the click');
 assert.equal(await promise,true);
 assert.ok(ctx.nodes[0].gain.value>=.17,'default night mix is not nearly muted');
 assert.equal(await s.start(),true);
 assert.equal(ctx.resumes,1);assert.equal(s.cue('city-entry'),true);
 assert.ok(activeFoley(ctx).length>=1);
 await s.toggle(); assert.equal(s.status,'off'); s.dispose();
});

test('signal meter follows the post-volume master and reports silence while paused or muted', async () => {
 class MeterContext extends Context {
  createAnalyser(){const node=this.node('meter');node.getFloatTimeDomainData=a=>a.fill(.04);return node;}
 }
 const s=createSoundscape({AudioContext:MeterContext});assert.equal(s.outputLevel(),0);
 await s.start();
 const ctx=getContext(),meter=ctx.nodes.find(n=>n.kind==='meter');
 assert.equal(ctx.nodes[0].connectedTo[0],meter);
 assert.equal(meter.connectedTo[0],ctx.destination);
 assert.ok(Math.abs(s.outputLevel()-.04)<1e-6);
 s.setVolume(0);assert.equal(s.outputLevel(),0);
 s.setVolume(.6);s.update({paused:true});assert.equal(s.outputLevel(),0);
 s.dispose();
});

test('live mix starts silent without looping noise and plays a recorded vehicle only within earshot', async () => {
 class RecordedContext extends Context {
  async decodeAudioData(){return {duration:4.9};}
  createStereoPanner(){const n=this.node('pan');n.pan=new Param();return n;}
 }
 const requests=[];
 const s=createSoundscape({AudioContext:RecordedContext,recorded:true,fetchAudio:async path=>{
  requests.push(path);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(32)};
 }});
 s.update({scene:'rue'});const observer={x:0,z:0,yaw:0};
 const pod={id:1,period:1,kind:'pod',x:4,y:7,z:0};
 s.vehicles([pod],observer);assert.deepEqual(requests,[]);
 await s.start();const ctx=getContext();await tick();
 assert.equal(ctx.nodes.filter(n=>n.kind==='noise').length,0,'no constant hiss buffer');
 assert.ok(oscillators(ctx).every(n=>n.connectedTo[0].gain.value===0),'no continuous drone');
 assert.equal(activeFoley(ctx).length,0);
 s.vehicles([{...pod,z:90}],observer);await tick();assert.ok(!requests.includes('/audio/pod.mp3'));
 s.vehicles([pod],observer);await tick();s.vehicles([pod],observer);
 assert.ok(requests.includes('/audio/pod.mp3'));assert.equal(activeFoley(ctx).length,1);
 const voice=activeFoley(ctx)[0];assert.equal(voice.buffer.duration,4.9);assert.ok(voice.connectedTo[0].connectedTo[0].pan.value>0);
 ctx.currentTime+=.2;s.vehicles([{...pod,x:-4}],observer);
 assert.ok(voice.connectedTo[0].connectedTo[0].pan.value<0);
 s.vehicles([],observer);assert.equal(voice.connectedTo[0].gain.value,0);
 ctx.currentTime+=.25;s.vehicles([pod],observer);assert.equal(activeFoley(ctx).length,0,'same passage cannot repeat');
 s.vehicles([{...pod,period:2}],observer);assert.equal(activeFoley(ctx).length,1,'a new real passage can play');
 assert.equal(s.cue('step-street'),true);s.update({hidden:true});assert.equal(activeFoley(ctx).length,0);s.dispose();
});

test('recorded room plays one excerpt and leaves a gap instead of looping', async () => {
 class RecordedContext extends Context {async decodeAudioData(){return {duration:9};}}
 const s=createSoundscape({AudioContext:RecordedContext,recorded:true,fetchAudio:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(32)})});
 s.update({scene:'Jardin des pluies lentes'});await s.start();await tick();const ctx=getContext();
 ctx.currentTime+=1;s.update({});assert.equal(activeFoley(ctx).length,1);assert.equal(activeFoley(ctx)[0].loop,false);
 ctx.currentTime+=9.5;s.update({});assert.equal(activeFoley(ctx).length,0);
 ctx.currentTime+=15;s.update({});assert.equal(activeFoley(ctx).length,1);
 s.dispose();
});

test('a flying taxi changes from cruise to arrival gently, without overlapping vehicle voices', async()=>{
 class RecordedContext extends Context {
  async decodeAudioData(bytes){return {duration:bytes.byteLength};}
  createStereoPanner(){const n=this.node('pan');n.pan=new Param();return n;}
 }
 const fetched=[];
 const s=createSoundscape({AudioContext:RecordedContext,recorded:true,fetchAudio:async path=>{
  fetched.push(path);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(path.includes('arrival')?3:11)};
 }});
 const pod={id:'one',period:'ride-1',kind:'pod',phase:'flight',x:4,y:7,z:0},observer={x:0,z:0,yaw:0};
 await s.start();const ctx=getContext();
 s.vehicles([pod],observer);await tick();s.vehicles([pod],observer);
 assert.equal(activeFoley(ctx).length,1);assert.equal(activeFoley(ctx)[0].buffer.duration,11);
 ctx.currentTime+=.4;
 const arrival={...pod,phase:'landing'};
 s.vehicles([arrival],observer);await tick();assert.equal(activeFoley(ctx).length,1);
 ctx.currentTime+=.22;s.vehicles([arrival],observer);
 assert.equal(activeFoley(ctx).length,1);assert.equal(activeFoley(ctx)[0].buffer.duration,3);
 assert.deepEqual(fetched.filter(p=>p.includes('pod-')),['/audio/pod-flight.mp3','/audio/pod-arrival.mp3']);
 s.update({hidden:true});assert.equal(activeFoley(ctx).length,0);s.dispose();
});

test('Écho’s four-note signature is a full one-shot with cooldown and respects mute',async()=>{
 const clip=renderCityFoley('echo-signature');
 assert.equal(clip.duration,2.4);
 assert.equal(clip.samples[0],0);assert.ok(Math.abs(clip.samples.at(-1))<.001);
 const s=createSoundscape({AudioContext:Context,recorded:true,fetchAudio:null});
 await s.toggle();
 const ctx=getContext();
 assert.equal(s.cue('echo-signature'),true);
 const [track]=activeFoley(ctx);
 assert.equal(track.loop,false);
 assert.equal(track.buffer.getChannelData(0).length/track.buffer.sampleRate,2.4);
 assert.equal(s.cue('echo-signature'),false);
 ctx.currentTime+=3;s.setVolume(0);assert.equal(s.cue('echo-signature'),false);
 s.dispose();
});
