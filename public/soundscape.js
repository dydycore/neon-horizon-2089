/**
 * Original, local Web Audio city ambience. No network, samples, microphone or
 * pre-gesture autoplay. Starting the game or clicking the sound control builds audio; the running clock sets cadence.
 * Five reusable oscillator voices and one continuous filtered air source.
 * Discrete foley uses at most two concurrent one-shots, cleaned on end/pause.
 */
const PROFILES = {
  street: { pitches:[98,146.83,196], levels:[.053,.027,.013], air:.29, filter:1680, motion:.075, notes:[196,246.94,293.66], interval:48, cues:['passage','city-glide','drizzle','city-glide'], spread:10, first:1.35 },
  transit: { pitches:[55,83.7,115], levels:[.076,.024,.004], air:.21, filter:740, motion:.31, notes:[], cues:['rail','gate','rail'], spread:13, first:3.3 },
  shop: { pitches:[83,123,179], levels:[.026,.010,.004], air:.13, filter:950, motion:.29, notes:[], cues:['scanner','counter','counter'], spread:13, first:4.4 },
  indoor: { pitches:[58,113,169], levels:[.024,.006,.003], air:.11, filter:410, motion:.23, notes:[], cues:['vent','vent'], spread:24, first:7.2 },
  garden: { pitches:[146.83,220,293.66], levels:[.021,.009,.004], air:.20, filter:2400, motion:.31, notes:[293.66,369.99,440], interval:31, cues:['water','leaves','water'], spread:12, first:3.8 },
  archive: { pitches:[174.61,261.63,349.23], levels:[.016,.007,.005], air:.058, filter:430, motion:.19, notes:[349.23,440,523.25], interval:27, cues:['reader','vent'], spread:29, first:13.2 },
  cafe: { pitches:[130.81,196,261.63], levels:[.032,.014,.006], air:.13, filter:930, motion:.39, notes:[261.63,329.63,392], interval:42, cues:['cup','steam','cup'], spread:12, first:4.6 },
  workshop: { pitches:[110,164.81,220], levels:[.033,.011,.006], air:.16, filter:725, motion:.23, notes:[], cues:['servo','bench','servo'], spread:15, first:3.8 },
  nightlife: { pitches:[49,73.42,98], levels:[.058,.017,.007], air:.12, filter:655, motion:.41, notes:[], cues:['bass','cup'], spread:16, first:5.2 }
};
const RECORDINGS=Object.freeze({
 pod:.53,'pod-flight':.51,'pod-arrival':.55,tram:.74,water:.69,cafe:.49,bar:.46,'step-street':.54,'step-interior':.54,'step-garden':.49
});
const RECORDED_ROOMS={garden:'water',cafe:'cafe',nightlife:'bar',shop:'cafe'};
const OBJECT_FOLEY={'object-pickup':'switch','object-hold':'switch','object-stow':'door-open','object-bottle':'cup','object-can':'bench','object-metal':'counter','object-case':'door-open','object-water':'water',
 'object-toilet':'water','object-wash':'water'};
const FOLEY_MAX_VOICES=2,FOLEY_RATE=16000,FOLEY_CACHE=12,FOLEY_SLICE=4096;
const CLIPS=Object.freeze({passage:2.7,drizzle:2.54,'city-glide':2.16,'city-entry':.49,rail:2.53,gate:.89,scanner:.83,counter:1.38,vent:2.48,water:1.79,leaves:2.32,reader:1.31,cup:.96,steam:1.52,servo:1.69,bench:1.2,bass:2.15,knock:.58,doorbell:1.04,'phone-ring':1.22,'phone-connect':.26,'chair-slide':.57,'step-street':.17,'step-interior':.18,'step-garden':.22,'door-open':.43,cash:.25,switch:.16,'echo-signature':2.4});
const clipLevels={passage:.175,drizzle:.135,'city-glide':.20,'city-entry':.24,rail:.195,gate:.11,scanner:.085,counter:.10,vent:.081,water:.155,leaves:.145,reader:.088,cup:.10,steam:.12,servo:.168,bench:.095,bass:.13,knock:.13,doorbell:.125,'phone-ring':.155,'phone-connect':.115,'chair-slide':.13,'step-street':.229,'step-interior':.181,'step-garden':.233,'door-open':.186,cash:.163,switch:.153,'echo-signature':.39};
const PHASE=Math.PI*2,sine=(hz,t)=>Math.sin(PHASE*hz*t),xClamp=(n)=>Math.max(0,Math.min(1,n));
const ease=x=>{x=xClamp(x);return x*x*(3-2*x);};
const burst=(t,at,attack,decay)=>{const d=t-at;return d<0?0:ease(d/attack)*Math.exp(-d/decay);};
const smoothGate=(t,from,until,edge=.09)=>ease((t-from)/edge)*ease((until-t)/edge);

/** No imported recordings. Each clip has its own wave/envelope/noise recipe.
 * Returns mono Float32 PCM, generation bounded at 43,200 samples per clip. */
function createFoleyRenderer(id,sampleRate=FOLEY_RATE){
  if(typeof id!=='string'||!Object.hasOwn(CLIPS,id)||!Number.isFinite(sampleRate))return null;
  const rate=Math.max(100,Math.min(FOLEY_RATE,Math.floor(sampleRate)));
  const duration=CLIPS[id],data=new Float32Array(Math.ceil(duration*rate));
  let seed=0x6a39d751,low=0,slower=0,phase=0,i=0;
  for(let i=0;i<id.length;i++)seed=Math.imul(seed^id.charCodeAt(i),1664525)>>>0;
  function advance(samples){
  const end=Math.min(data.length,i+samples);
  for(;i<end;i++){
    const t=i/rate,q=t/duration;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/4294967296*2-1;
    low+=.16*(noise-low);slower+=.035*(noise-slower);
    const hiss=(noise-low)*.31+low,body=low*1.8+slower*1.3;
    let y=0;
    switch(id){
      case 'echo-signature': {
        // D4–A4–C5–E5, soft glass partials, with a lower sustained fifth.
        const hz=[293.665,440,523.251,659.255],starts=[.07,.31,.55,.86];
        for(let n=0;n<hz.length;n++){
          const d=t-starts[n],f=hz[n],amp=burst(t,starts[n],.041,.34);
          y+=(.43-.033*n)*amp*(sine(f,d)+.21*sine(f*2.006,d)+.055*sine(f*3.012,d));
        }
        y+=smoothGate(t,.49,2.34,.34)*(.07*sine(146.8325,t)+.038*sine(220,t));
        y*=ease((2.4-t)/.21);break;
      }
      case 'passage':{
        phase+=(88-43*ease(q))*PHASE/rate;
        const swell=Math.sin(Math.PI*q)**2.2;
        y=swell*(.42*Math.sin(phase)+.145*Math.sin(phase*2.035)+.052*Math.sin(phase*3.06)+.27*body)*(1+.13*sine(3.7,t));
        break;
      }
      case 'drizzle':{
        const drop=burst(t,.12,.003,.051)+burst(t,.38,.004,.036)*.65+burst(t,.81,.003,.075)*.8+burst(t,1.07,.006,.058)*.9+burst(t,1.53,.004,.077)*.61+burst(t,1.95,.005,.068)+burst(t,2.24,.003,.041)*.72;
        y=(.22+.16*sine(.66,t))*hiss+.38*drop*(hiss+.34*sine(1320-280*q,t));
        break;
      }
      case 'city-glide':{
        phase+=(173-92*ease(q))*PHASE/rate;
        const tail=smoothGate(t,.07,2.13,.48);
        y=tail*(.19*Math.sin(phase)+.13*Math.sin(phase*2.011)+.065*Math.sin(phase*3.02)+.23*hiss)*(1+.23*sine(6.4,t));
        break;
      }
      case 'city-entry':
        y=.35*burst(t,.065,.045,.10)*sine(252+100*ease(q),t)+.26*burst(t,.195,.029,.077)*sine(433,t)+.26*smoothGate(t,.014,.43,.10)*hiss;
        break;
      case 'rail':{
        phase+=(54+9*sine(.64,t)-12*q)*PHASE/rate;
        const wheel=.58+.42*Math.abs(sine(3+1.25*q,t));
        y=Math.sin(Math.PI*q)**1.55*(wheel*(.37*Math.sin(phase)+.15*Math.sin(2.02*phase)+.25*body)+.09*smoothGate(t,1.18,2.40,.34)*sine(285+56*q,t));
        break;
      }
      case 'gate':
        y=.30*burst(t,.08,.013,.14)*sine(478-29*q,t)+.19*burst(t,.25,.019,.14)*sine(676-39*q,t)+.53*burst(t,.49,.006,.076)*body;break;
      case 'scanner':
        y=.43*burst(t,.11,.016,.10)*sine(517-43*q,t)+.28*burst(t,.32,.011,.093)*sine(798-85*q,t)+.24*burst(t,.59,.007,.071)*body;break;
      case 'counter':
        y=.52*hiss*(.65*smoothGate(t,.1,.49,.063)+.92*smoothGate(t,.57,1.24,.12))*(.77+.23*sine(5.5,t))+.27*burst(t,.45,.007,.084)*(body+.24*sine(168,t));break;
      case 'vent':
        y=(.27*body+.19*hiss+.105*sine(55,t)+.062*sine(110.4,t))*Math.sin(Math.PI*q)**1.45*(.75+.25*sine(.7,t));break;
      case 'water':{
        const t0=t-.16,t1=t-.58,t2=t-1.04;
        const drops=.44*burst(t,.16,.010,.115)*sine(410-130*xClamp(t0/.23),t0)+.37*burst(t,.58,.008,.076)*sine(554-195*xClamp(t1/.25),t1)+.39*burst(t,1.04,.009,.137)*sine(382-118*xClamp(t2/.29),t2);
        y=drops+.24*hiss*Math.sin(Math.PI*q);break;
      }
      case 'leaves':
        y=(.38*hiss+.22*low)*Math.sin(Math.PI*q)**1.1*(.58+.23*sine(2.4,t)+.15*sine(4.7,t))+.15*burst(t,1.31,.08,.34)*sine(1680+70*t,t);break;
      case 'reader':
        y=.32*burst(t,.12,.075,.33)*sine(301+22*q,t)+.19*burst(t,.48,.095,.22)*sine(458-27*q,t)+.14*burst(t,.20,.031,.19)*body;break;
      case 'cup':{
        const t0=t-.15;
        y=.39*burst(t,.15,.005,.092)*(sine(448,t0)+.47*sine(692,t0)+.27*sine(777,t0))+.44*burst(t,.44,.006,.082)*(body+.20*sine(238,t));break;
      }
      case 'steam':
        y=(.44*hiss+.21*noise+.15*low)*smoothGate(t,.06,1.45,.31)*(1+.18*sine(9,t));break;
      case 'servo':
        phase+=(118+134*ease(q)-98*ease((q-.5)*2))*PHASE/rate;
        y=Math.sin(Math.PI*q)**1.65*(.35*Math.sin(phase)+.12*Math.sin(phase*2)+.22*body)*(1+.16*sine(10.8,t))+.25*burst(t,1.18,.009,.14)*body;break;
      case 'bench':
        y=.30*(burst(t,.16,.008,.09)+.75*burst(t,.42,.006,.07)+.61*burst(t,.74,.008,.08))*(.53*sine(332,t)+.32*sine(484,t)+body);break;
      case 'bass':
        y=(.32*sine(57,t)+.14*sine(80.44,t)+.07*sine(112.5,t))*(burst(t,.2,.15,.48)+.68*burst(t,1.14,.13,.42));break;
      case 'knock':{
        const knocks=burst(t,.045,.014,.070)+.64*burst(t,.23,.011,.067);
        y=knocks*(.32*sine(156,t)+.22*sine(236,t)+.28*body);break;
      }
      case 'doorbell':
        y=.43*burst(t,.06,.022,.20)*sine(318,t)+.29*burst(t,.28,.037,.28)*sine(239,t);break;
      case 'phone-ring':
        y=.40*burst(t,.10,.030,.16)*(sine(740,t)+.19*sine(1109,t))+.32*burst(t,.39,.020,.19)*sine(988,t)+.22*burst(t,.74,.026,.20)*sine(831,t);break;
      case 'phone-connect':
        y=.33*burst(t,.035,.015,.09)*sine(587,t)+.25*burst(t,.12,.014,.085)*sine(784,t);break;
      case 'chair-slide':
        y=smoothGate(t,.04,.37,.09)*(.23*noise+.22*low+.15*sine(111+25*q,t))+.19*burst(t,.39,.014,.073)*body;break;
      case 'step-street':
        y=.41*burst(t,.018,.010,.039)*(body+.45*sine(88,t))+.42*burst(t,.062,.013,.023)*hiss;break;
      case 'step-interior':
        y=.58*burst(t,.016,.009,.036)*(.6*sine(76,t)+.29*sine(119,t)+.28*low)+.22*burst(t,.069,.010,.024)*hiss;break;
      case 'step-garden':
        y=.50*burst(t,.024,.018,.052)*hiss+.22*burst(t,.081,.018,.041)*(body+.18*sine(103,t))+.24*burst(t,.126,.013,.022)*hiss;break;
      case 'door-open':
        y=.54*burst(t,.041,.012,.057)*(body+.25*sine(148,t))+.44*smoothGate(t,.088,.398,.083)*(low+.21*sine(82+43*q,t))+.27*burst(t,.32,.007,.035)*body;break;
      case 'cash':
        y=.42*burst(t,.033,.012,.048)*(.55*sine(361,t)+.41*body)+.34*burst(t,.126,.013,.048)*(.46*sine(493,t)+.5*low);break;
      case 'switch':
        y=.56*burst(t,.026,.012,.040)*(body+.27*sine(154,t))+.18*burst(t,.083,.012,.025)*hiss;break;
    }
    const fade=ease(i/Math.max(1,rate*.02))*ease((data.length-1-i)/Math.max(1,rate*.055));
    data[i]=Math.max(-.78,Math.min(.78,y*fade));
  }
  return i>=data.length;
  }
  return {sampleRate:rate,samples:data,duration:data.length/rate,advance};
}
export function renderCityFoley(id,sampleRate=FOLEY_RATE){
  const job=createFoleyRenderer(id,sampleRate);if(!job)return null;
  job.advance(Infinity);const {samples,duration,sampleRate:rate}=job;
  return {sampleRate:rate,samples,duration};
}

const CUE_PITCHES = { signe: 392, tram: 146.83, eau: 440, terminal: 349.23, cartouche: 523.25, infusion: 261.63, atelier: 220, jardin: 293.66, contact: 196, knock: 145, doorbell: 330 };
const CUE_ALIASES = { sign: 'signe', water: 'eau', cartridge: 'cartouche', memory: 'cartouche', tea: 'infusion', workshop: 'atelier', garden: 'jardin' };
const normalize = value => (typeof value==='string'?value:'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const soundSceneKey=value=>normalize(value).replace(/[^a-z0-9]+/g,' ').trim().slice(0,96);
function roomColor(scene){
  let h=2166136261;for(let i=0;i<scene.length;i++)h=Math.imul(h^scene.charCodeAt(i),16777619);
  return {filter:.91+(h>>>0)%19*.01,air:.91+((h>>>9)%19)*.01,detail:.88+((h>>>17)%25)*.01};
}
export function selectSoundscapeProfile(scene) {
  const name=soundSceneKey(scene);
  if (/mnemo|bibliothe|archiv|cartouch|prism|library|observatoire/.test(name)) return 'archive';
  if (/cafe|cantine|canteen|infusion|salon.*the/.test(name)) return 'cafe';
  if (/atelier|workshop|fabrique|repair/.test(name)) return 'workshop';
  if (/jardin|garden|serre|fontaine|water|eau|semence|west mist|east resonance/.test(name)) return 'garden';
  if (/\b(?:gare|tram|rail|train|station|quai|navette|transit|metro)\b/.test(name)) return 'transit';
  if (/marche|epicerie|friperie|boulangerie|boutique|electronique|trouvaille|pawn|magasin|consigne|shop|market|grocery/.test(name)) return 'shop';
  if (/\b(?:bar|club|cinema|virage|hall de danse|nightlife)\b/.test(name)) return 'nightlife';
  if (name==='place'||/\b(?:indoor|interior|interieur|apartment|appartement|home|lobby|hall|landing|palier|ascenseur|elevator|hopital|ecole|clinique|refuge|logement)\b/.test(name)) return 'indoor';
  return 'street';
}
const STEP_CUES=new Set(['step-street','step-interior','step-garden']);
const ACTION_CUES={'city-entry':1,'phone-ring':1.3,'phone-connect':.25,'chair-slide':.35,'door-open':.32,cash:.3,switch:.22,'echo-signature':2.6};
const FOLEY_CUES={tram:'rail',eau:'water',atelier:'bench',knock:'knock',doorbell:'doorbell',terminal:'scanner',cartouche:'reader',infusion:'cup'};
const clampVolume = (value, fallback) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;

export function createSoundscape({ AudioContext: Context = globalThis.AudioContext || globalThis.webkitAudioContext, onStatus = () => {}, volume: initialVolume = .65, recorded=false, fetchAudio=globalThis.fetch } = {}) {
  let audio, enabled = false, status = 'off', disposed = false, blocked = false, timer, revision = 0;
  let volume = clampVolume(initialVolume, .65), activeProfile,activeScene='',color=roomColor('rue'),nextMotifAt = Infinity, nextFoleyAt = Infinity, motifStep = 0, foleyStep = 0, actionStep = 0, lastAppliedAt = -Infinity;
  const passCycles=new Map();
  const state = { scene: 'rue', time: 12, hidden: false, paused: false }, lastCues = new Map();

  function notify(next) {
    if (status !== next) { status = next; try { onStatus(next); } catch {} }
  }
  const profile=()=>selectSoundscapeProfile(state.scene);
  function hold(param, now) {
    if (typeof param.cancelAndHoldAtTime === 'function') { try { param.cancelAndHoldAtTime(now); return; } catch {} }
    param.cancelScheduledValues(now); param.setValueAtTime(param.value, now);
  }
  function target(param, value, speed = .8) {
    const now = audio.ctx.currentTime;
    hold(param, now); param.setTargetAtTime(value, now, speed);
  }
  function clearTimer() { clearTimeout(timer); timer = undefined; }
  function silenceNotes(immediate = false, onlyAmbient = false) {
    if (!audio) return;
    const now = audio.ctx.currentTime;
    for (const voice of audio.notes) {
      if (onlyAmbient && voice.kind !== 'ambient') continue;
      hold(voice.gain.gain, now);
      if (immediate) voice.gain.gain.setValueAtTime(0, now);
      else voice.gain.gain.setTargetAtTime(0, now, onlyAmbient ? .18 : .02);
      voice.busyUntil = immediate ? now : now + (onlyAmbient ? 1 : .15);
      voice.kind = null;
    }
  }
  function destroy(graph) {
    if (!graph) return;
    if (!graph.destroyed) {
      graph.destroyed = true;
      clearFoley(graph);graph.foleyBuffers.clear();graph.foleyJobs.clear();graph.recordings.clear();graph.recordingJobs.clear();
      for (const node of graph.nodes) {
        try { node.stop?.(); } catch {}
        try { node.disconnect(); } catch {}
      }
    }
    if (graph.ctx.state !== 'closed') { try { Promise.resolve(graph.ctx.close()).catch(() => {}); } catch {} }
  }
  function build() {
    const graph = { ctx: new Context(), nodes: [], beds: [], notes: [], foley: new Set(), foleyBuffers: new Map(), foleyJobs: new Map(), recordings:new Map(),recordingJobs:new Set(),failedRecordings:new Set(),resumePromise: null, destroyed: false };
    const ctx = graph.ctx, initial = PROFILES[profile()];
    const keep = node => { graph.nodes.push(node); return node; };
    try {
      graph.master = keep(ctx.createGain()); graph.master.gain.value = 0;
      if(typeof ctx.createAnalyser==='function'){
        graph.meter=keep(ctx.createAnalyser());graph.meter.fftSize=1024;graph.meterSamples=new Float32Array(graph.meter.fftSize);
        graph.master.connect(graph.meter);graph.meter.connect(ctx.destination);
      }else graph.master.connect(ctx.destination);
      for (let i = 0; i < 5; i++) {
        const osc = keep(ctx.createOscillator()), gain = keep(ctx.createGain());
        osc.type = i === 1 ? 'triangle' : 'sine';
        osc.frequency.value = i < 3 ? initial.pitches[i] : 220; gain.gain.value = 0;
        osc.connect(gain); gain.connect(graph.master); osc.start();
        (i < 3 ? graph.beds : graph.notes).push({ osc, gain, busyUntil: -Infinity, kind: null });
      }
      if(recorded)return graph; // No air hiss or drone in the live mix.
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 2), ctx.sampleRate), data = buffer.getChannelData(0);
      let seed = 7243, smooth = 0, soft = 0;
      for (let i = 0; i < data.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const white=seed/4294967296*2-1;
        smooth+=.075*(white-smooth);soft+=.018*(smooth-soft);
        // Join the loop at silence with a smooth edge, avoiding a periodic click.
        const edge = Math.min(i, data.length - 1 - i) / Math.max(1, ctx.sampleRate * .12);
        data[i] = (.47*smooth+.62*soft+.12*white) * (edge < 1 ? .5 - .5 * Math.cos(Math.PI * edge) : 1);
      }
      const noise = keep(ctx.createBufferSource());
      graph.filter = keep(ctx.createBiquadFilter()); graph.wind = keep(ctx.createGain());
      graph.wind.gain.value = 0; noise.buffer = buffer; noise.loop = true;
      graph.filter.type = 'lowpass'; graph.filter.frequency.value = initial.filter;
      noise.connect(graph.filter); graph.filter.connect(graph.wind); graph.wind.connect(graph.master); noise.start();
      return graph;
    } catch (error) { destroy(graph); throw error; }
  }
  function discardFoley(graph,voice,immediate=false) {
    if(!graph.foley.delete(voice))return;
    voice.src.onended=null;
    if(immediate)try{voice.src.stop();}catch{}
    for(const node of [voice.src,voice.gain,voice.pan])try{node?.disconnect();}catch{}
  }
  function clearFoley(graph) {
    for(const voice of graph.foley)discardFoley(graph,voice,true);
  }
  function sweepFoley(graph,now) {
    for(const voice of graph.foley)if(now>=voice.until)discardFoley(graph,voice,true);
  }
  function fadeFoley(graph,ambientOnly=false) {
    for(const voice of graph.foley){
      if(ambientOnly&&voice.kind!=='ambient')continue;
      const now=graph.ctx.currentTime;
      if(voice.until<=now+.15)continue;
      hold(voice.gain.gain,now);voice.gain.gain.setTargetAtTime(0,now,.022);voice.until=now+.11;
      try{voice.src.stop(voice.until);}catch{}
    }
  }
  function cacheFoley(graph,id,tone){
    const sample=graph.ctx.createBuffer(1,tone.samples.length,tone.sampleRate);
    sample.getChannelData(0).set(tone.samples);
    graph.foleyBuffers.set(id,sample);
    if(graph.foleyBuffers.size>FOLEY_CACHE)graph.foleyBuffers.delete(graph.foleyBuffers.keys().next().value);
    return sample;
  }
  function queueFoley(graph,id,priority=false){
    if(graph.foleyBuffers.has(id))return null;
    let job=graph.foleyJobs.get(id);
    if(!job)job=createFoleyRenderer(id,Math.min(graph.ctx.sampleRate||FOLEY_RATE,FOLEY_RATE));
    if(!job)return null;
    if(priority){
      graph.foleyJobs.delete(id);graph.foleyJobs=new Map([[id,job],...graph.foleyJobs]);
    }else graph.foleyJobs.set(id,job);
    if(graph.foleyJobs.size>3)graph.foleyJobs.delete([...graph.foleyJobs.keys()].at(-1));
    return job;
  }
  function pumpFoley(graph,id){
    queueFoley(graph,id,true);
    const item=graph.foleyJobs.entries().next().value;if(!item)return;
    const [key,job]=item;
    if(job.advance(FOLEY_SLICE)){
      graph.foleyJobs.delete(key);
      try{cacheFoley(graph,key,job);}catch{}
    }
  }
  function getFoleyBuffer(graph,id,quickLimit=null){
    const key=quickLimit&&CLIPS[id]>quickLimit?id+':short':id;
    const previous=graph.foleyBuffers.get(key);
    if(previous){graph.foleyBuffers.delete(key);graph.foleyBuffers.set(key,previous);return previous;}
    const job=queueFoley(graph,id);
    // A short interactive click/step can play instantly. Long samples are
    // prepared in bounded slices well before a scheduled ambient cue.
    if(!job||(!quickLimit&&job.samples.length>FOLEY_SLICE*1.8))return null;
    if(quickLimit&&job.duration>quickLimit){
      const short=Math.ceil(quickLimit*job.sampleRate);job.advance(short);
      const samples=job.samples.slice(0,short);
      for(let i=0;i<Math.min(500,samples.length);i++)samples[samples.length-1-i]*=i/500;
      graph.foleyJobs.delete(id);return cacheFoley(graph,id+':short',{samples,sampleRate:job.sampleRate});
    }
    job.advance(Infinity);graph.foleyJobs.delete(id);
    return cacheFoley(graph,id,job);
  }
  function requestRecording(graph,id){
    if(!Object.hasOwn(RECORDINGS,id)||!fetchAudio||!graph.ctx.decodeAudioData||graph.recordingJobs.has(id)||graph.failedRecordings.has(id))return null;
    const cached=graph.recordings.get(id);if(cached)return cached;
    graph.recordingJobs.add(id);
    Promise.resolve().then(()=>fetchAudio('/audio/'+id+'.mp3',{credentials:'same-origin'})).then(response=>{
      if(!response.ok)throw new Error('Audio sample unavailable');
      return response.arrayBuffer();
    }).then(bytes=>graph.ctx.decodeAudioData(bytes)).then(buffer=>{
      if(!graph.destroyed)graph.recordings.set(id,buffer);
    }).catch(()=>{if(!graph.destroyed)graph.failedRecordings.add(id);}).finally(()=>graph.recordingJobs.delete(id));
    return null;
  }
  function playFoley(id,kind='ambient',step=0,night=false,position=null,recording=null,limit=null) {
    const graph=audio,ctx=graph.ctx,now=ctx.currentTime;
    sweepFoley(graph,now);
    if(!recording&&!Object.hasOwn(CLIPS,id))return false;
    // Footfalls and concrete actions can replace a distant sound, never a
    // recent action. Ambient effects can't fill the slot reserved for action.
    if((kind==='ambient'||kind==='vehicle')&&[...graph.foley].some(v=>v.kind===kind))return false;
    if(graph.foley.size>=FOLEY_MAX_VOICES){
      const replace=kind==='action'&&[...graph.foley].find(v=>v.kind==='ambient'||v.kind==='vehicle');
      if(!replace)return false;
      discardFoley(graph,replace,true);
    }
    let src,gain,pan,voice;
    try{
      const buffer=recording||getFoleyBuffer(graph,id,id==='echo-signature'?CLIPS[id]:recorded&&kind==='action'?.47:null);if(!buffer)return false;
      src=ctx.createBufferSource();gain=ctx.createGain();src.buffer=buffer;src.loop=false;
      const stride=STEP_CUES.has(id),speed=stride?(step%2 ? .97 : 1.035):1;
      if(src.playbackRate)src.playbackRate.value=speed;
      const base=(recording?RECORDINGS[id]:clipLevels[id])*(kind==='ambient'?(night ? .72 : 1):stride?(step%2 ? .91 : .83):.78);
      const duration=Math.min(buffer.duration??CLIPS[id],limit??Infinity)/speed;
      gain.gain.value=base*(position?.strength??1);
      if(limit){gain.gain.setValueAtTime(gain.gain.value,now);gain.gain.setTargetAtTime(0,now+Math.max(.1,duration-.55),.13);}
      src.connect(gain);
      if(typeof ctx.createStereoPanner==='function'){
        try{pan=ctx.createStereoPanner();pan.pan.value=position?.pan??(kind==='ambient'?[-.34,.21,-.14,.33][step%4]:stride?(step%2?-.07:.07):0);
         if(id==='passage'||id==='rail')pan.pan.linearRampToValueAtTime(-pan.pan.value,now+CLIPS[id]);}
        catch{try{pan?.disconnect();}catch{}pan=null;}
      }
      if(pan){gain.connect(pan);pan.connect(graph.master);}else gain.connect(graph.master);
      voice={src,gain,pan,kind,id,base,vehicleId:position?.id,vehiclePass:position?.soundPass,until:now+duration+.025};
      graph.foley.add(voice);src.onended=()=>discardFoley(graph,voice);
      if(limit)src.start(0,0,duration*speed);else src.start();return true;
    }catch{
      if(voice)discardFoley(graph,voice,true);
      else for(const node of [src,gain,pan])try{node?.disconnect();}catch{}
      return false; // A refused one-shot never silences the entire ambience.
    }
  }
  function playNote(pitch, kind, delay = 0) {
    const now = audio.ctx.currentTime, voice = audio.notes.find(item => item.busyUntil <= now);
    if (!voice) return false;
    const start = now + delay, short=kind==='contact', duration = short?.38:kind === 'ambient' ? 3.2 : 2.4, peak = short?.045:kind === 'ambient' ? .022 : .035;
    // Voices are reused only after their complete envelope. No abrupt note-on,
    // high-pitched alert or oscillator allocation during navigation/interactions.
    voice.osc.frequency.cancelScheduledValues(now); voice.osc.frequency.setValueAtTime(pitch, start);
    voice.gain.gain.cancelScheduledValues(now); voice.gain.gain.setValueAtTime(0, now);
    voice.gain.gain.setValueAtTime(0, start);
    voice.gain.gain.linearRampToValueAtTime(peak, start + (short?.055:.55));
    voice.gain.gain.linearRampToValueAtTime(peak * .32, start + (short?.18:1.3));
    voice.gain.gain.linearRampToValueAtTime(0, start + duration);
    voice.busyUntil = start + duration + .05; voice.kind = kind;
    return true;
  }
  function apply(force = false) {
    if (!audio || !enabled || blocked || disposed || audio.ctx.state !== 'running') return;
    const name=profile(),p=PROFILES[name],now=audio.ctx.currentTime,scene=soundSceneKey(state.scene),
     changed=name!==activeProfile||scene!==activeScene;
    sweepFoley(audio,now);
    if (changed) {
      silenceNotes(false,true);fadeFoley(audio,true);audio.foleyJobs.clear();activeProfile=name;activeScene=scene;color=roomColor(scene);motifStep=0;foleyStep=0;
      nextMotifAt = now + 7;
      nextFoleyAt = now + p.first; // No announcement sound on a doorway.
    }
    if (!force && !changed && now - lastAppliedAt < .2) return;
    lastAppliedAt = now;
    if(recorded){
      target(audio.master.gain,.56*volume,.16);
      const id=RECORDED_ROOMS[name];
      if(volume>0&&id){
        const buffer=requestRecording(audio,id);
        if(!Number.isFinite(nextFoleyAt))nextFoleyAt=now+.55;
        if(changed)nextFoleyAt=now+.55;
        if(buffer&&now>=nextFoleyAt){
          if(playFoley(id,'ambient',foleyStep++,false,null,buffer)){
            nextFoleyAt=now+buffer.duration+7+(foleyStep*7%9);
          }else nextFoleyAt=now+1.3;
        }
      }
      return;
    }
    if(volume>0)pumpFoley(audio,p.cues[foleyStep%p.cues.length]);
    const night = /night|nuit/.test(normalize(state.time)) || (typeof state.time === 'number' && (state.time < 6 || state.time >= 21));
    target(audio.master.gain, (night ? .27 : .36) * volume, .24);
    // Transit breathes slowly; water, infusion and machines have gentler cycles.
    const pulse=(name==='transit'||name==='street') ? .53+.47*Math.sin(now*p.motion)**6:.76+.24*Math.sin(now*p.motion)**2;
    audio.beds.forEach((voice, i) => {
      if(changed||force)target(voice.osc.frequency,p.pitches[i],1.5);
      target(voice.gain.gain, p.levels[i]*(i===1?pulse:i===2?color.detail:1), .9);
    });
    target(audio.wind.gain, p.air*color.air*(.9+.1*pulse), .46);
    target(audio.filter.frequency,p.filter*color.filter,1.8);
    if(volume>0&&now>=nextFoleyAt){
      if(playFoley(p.cues[foleyStep%p.cues.length],'ambient',foleyStep,night)){
        foleyStep++;nextFoleyAt=now+p.spread+(foleyStep%4)*1.65+(night?4:0);
      }else nextFoleyAt=now+1.05;
    }
    if (volume > 0 && p.notes.length && now >= nextMotifAt) {
      // Skip missed motifs instead of catching up after a stalled render loop.
      // Reserve both slots together so ambient music cannot crowd an active cue.
      if (audio.notes.every(voice => voice.busyUntil <= now)) {
        playNote(p.notes[motifStep % p.notes.length], 'ambient');
        playNote(p.notes[(motifStep + 1) % p.notes.length], 'ambient', 1.15);
        motifStep++;
      }
      nextMotifAt = now + p.interval + (motifStep % 3) * 1.7;
    }
  }
  function suspend(immediate = false) {
    clearTimer(); silenceNotes(immediate); nextMotifAt = Infinity; nextFoleyAt = Infinity;
    const graph = audio;
    if (!graph || graph.ctx.state === 'closed') return;
    if(immediate)clearFoley(graph);else fadeFoley(graph);
    if (immediate) {
      hold(graph.master.gain, graph.ctx.currentTime); graph.master.gain.setValueAtTime(0, graph.ctx.currentTime);
    } else target(graph.master.gain, 0, .02);
    const run = () => {
      timer = undefined;
      if (graph === audio && (!enabled || blocked || disposed)) {
        try { Promise.resolve(graph.ctx.suspend()).catch(() => {}); } catch {}
      }
    };
    // Hidden pages stop immediately: background timers can be heavily throttled.
    if (immediate) run(); else timer = setTimeout(run, 100);
  }
  async function activate() {
    const graph = audio, attempt = revision;
    if (!graph) return false; // update() cannot build a graph, even after failure.
    clearTimer();
    try {
      if (graph.ctx.state !== 'running') {
        if (!graph.resumePromise) {
          const promise = Promise.resolve(graph.ctx.resume());
          graph.resumePromise = promise;
          promise.then(() => { if (graph.resumePromise === promise) graph.resumePromise = null; }, () => { if (graph.resumePromise === promise) graph.resumePromise = null; });
        }
        await graph.resumePromise;
      }
      if (disposed || graph !== audio) { destroy(graph); return false; }
      if (!enabled || blocked) { suspend(true); return false; }
      if (attempt !== revision) return false;
      if (graph.ctx.state !== 'running') throw new Error('Audio was not resumed');
      nextMotifAt = graph.ctx.currentTime + 7;nextFoleyAt=graph.ctx.currentTime+(recorded?.4:PROFILES[profile()].first);
      if(recorded)for(const id of [...STEP_CUES,'water'])requestRecording(graph,id);
      apply(true);notify('on');return true;
    } catch {
      if (disposed || graph !== audio) { destroy(graph); return false; }
      if (attempt !== revision || !enabled || blocked) return false;
      enabled = false; clearTimer(); destroy(graph); audio = undefined; activeProfile = undefined; lastCues.clear();
      notify('unavailable'); return false;
    }
  }
  async function start() {
    if (disposed) return false;
    if (enabled) return status === 'on' || activate();
    revision++;
    if (!Context) { notify('unavailable'); return false; }
    // A hidden/paused gesture never defers creation to the render loop.
    if (blocked) { notify('off'); return false; }
    try { if (!audio) audio = build(); }
    catch { notify('unavailable'); return false; }
    enabled = true; return activate();
  }
  async function toggle() {
    if(!enabled)return start();
    revision++;
    enabled=false;suspend();notify('off');return false;
  }
  function update(next = {}) {
    if (disposed || !next || typeof next !== 'object') return;
    for (const key of ['scene', 'time', 'hidden', 'paused']) if (Object.hasOwn(next, key)) state[key] = next[key];
    const previous = blocked; blocked = !!(state.hidden || state.paused);
    if (!enabled) return;
    if (blocked) {
      if (!previous) revision++;
      if (!previous || (state.hidden && audio?.ctx.state === 'running')) suspend(!!state.hidden);
      notify('paused'); return;
    }
    if (previous) { revision++; void activate(); return; }
    apply();
  }
  function vehicles(points,listener){
    if(!recorded||!enabled||blocked||!volume||audio?.ctx.state!=='running')return;
    const graph=audio,now=graph.ctx.currentTime, valid=[];
    sweepFoley(graph,now);
    for(const p of points){
      const dx=p.x-listener.x,dz=p.z-listener.z,dy=p.y-(listener.y??1.68);
      const d=Math.hypot(dx,dz,dy*1.35),radius=p.kind==='tram'?34:45;
      const horizontal=Math.hypot(dx,dz);
      const pan=horizontal<1?0:Math.max(-.86,Math.min(.86,.9*(dx*Math.cos(listener.yaw||0)+dz*Math.sin(listener.yaw||0))/horizontal));
      const down=p.kind==='pod'&&['pickup_descent','landing'].includes(p.phase);
      const clip=down?'pod-arrival':p.kind==='pod'&&p.phase==='flight'?'pod-flight':p.kind;
      const soundPass=p.period+':'+(down?p.phase:clip);
      if(d<radius)valid.push({...p,clip,soundPass,pan,strength:Math.min(.88,((radius-d)/(radius*.7))**1.55)});
    }
    const playing=[...graph.foley].find(v=>v.kind==='vehicle');
    if(playing){
      const src=valid.find(p=>p.id===playing.vehicleId);
      if(src&&src.soundPass!==playing.vehiclePass)requestRecording(graph,src.clip);
      if(!src||src.soundPass!==playing.vehiclePass){
        if(playing.until-now>.18){
          target(playing.gain.gain,0,.045);playing.until=now+.17;
          try{playing.src.stop(playing.until);}catch{}
        }
      }else{
        target(playing.gain.gain,playing.base*src.strength,.15);
        if(playing.pan)target(playing.pan.pan,src.pan,.13);
      }
      return;
    }
    const nearby=valid.filter(p=>p.strength>(p.kind==='pod'?.13:.20)&&passCycles.get(p.id)!==p.soundPass).sort((a,b)=>b.strength-a.strength)[0];
    if(!nearby)return;
    const buffer=requestRecording(graph,nearby.clip);
    if(buffer&&playFoley(nearby.clip,'vehicle',0,false,nearby,buffer))passCycles.set(nearby.id,nearby.soundPass);
  }
  function cue(id) {
    if (!enabled || blocked || disposed || !volume || audio?.ctx.state !== 'running') return false;
    if(typeof id!=='string')return false;
    id=Object.hasOwn(CUE_ALIASES,id)?CUE_ALIASES[id]:id;
    const now=audio.ctx.currentTime,step=STEP_CUES.has(id),action=Object.hasOwn(ACTION_CUES,id);
    if(recorded){
      const recordingId=step?id:id==='eau'||OBJECT_FOLEY[id]==='water'?'water':id==='tram'?'tram':null;
      if(recordingId){
        const buffer=requestRecording(audio,recordingId),key=step?'steps':id,cooldown=step?.14:.65;
        if(!buffer||now-(lastCues.get(key)??-Infinity)<cooldown||!playFoley(recordingId,'action',actionStep,false,null,buffer,step?null:2.4))return false;
        lastCues.set(key,now);actionStep++;return true;
      }
      if(Object.hasOwn(OBJECT_FOLEY,id)){
        if(now-(lastCues.get(id)??-Infinity)<.22||!playFoley(OBJECT_FOLEY[id],'action',actionStep))return false;
        lastCues.set(id,now);actionStep++;return true;
      }
    }
    if(step||action){
      const key=step?'steps':id,cooldown=step ? .14 : ACTION_CUES[id];
      if(now-(lastCues.get(key)??-Infinity)<cooldown||!playFoley(id,'action',actionStep))return false;
      lastCues.set(key,now);actionStep++;return true;
    }
    const pitch=Object.hasOwn(CUE_PITCHES,id)?CUE_PITCHES[id]:null;
    if (typeof pitch !== 'number' || now - (lastCues.get(id) ?? -Infinity) < 3) return false;
    if (id === 'jardin' && !audio.notes.every(voice => voice.busyUntil <= now)) return false;
    // Keep the existing two-tone garden puzzle. Physical knocks, the bell,
    // and other local interactions get their own softer materials.
    if((id==='knock'||id==='doorbell')&&playFoley(FOLEY_CUES[id],'cue')){
      lastCues.set(id,now);return true;
    }
    if (!playNote(pitch, ['contact','knock','doorbell'].includes(id)?'contact':'cue')) return false;
    if(Object.hasOwn(FOLEY_CUES,id)&&id!=='knock'&&id!=='doorbell')playFoley(FOLEY_CUES[id],'cue');
    if (id === 'jardin') playNote(369.99, 'cue', .8);
    if (id === 'doorbell') playNote(246.94, 'contact', .16);
    if (id === 'knock') playNote(115, 'contact', .09);
    lastCues.set(id, now); return true;
  }
  function setVolume(value) {
    if (disposed) return volume;
    const next = clampVolume(value, volume);
    if (next === volume) return volume;
    volume = next;
    if(!volume){silenceNotes();if(audio)clearFoley(audio);}
    if(audio){nextMotifAt=audio.ctx.currentTime+7;nextFoleyAt=audio.ctx.currentTime+PROFILES[profile()].first;}
    apply(true); return volume;
  }
  function outputLevel(){
    if(!enabled||blocked||!volume||audio?.ctx.state!=='running')return 0;
    if(!audio.meter?.getFloatTimeDomainData)return null;
    audio.meter.getFloatTimeDomainData(audio.meterSamples);
    let square=0;
    for(const sample of audio.meterSamples)square+=sample*sample;
    return Math.sqrt(square/audio.meterSamples.length);
  }
  function dispose() {
    if (disposed) return;
    disposed = true; enabled = false; revision++; clearTimer(); destroy(audio); audio = undefined; lastCues.clear(); notify('off');
  }
  return { start, toggle, update, cue, vehicles, setVolume, outputLevel, dispose, get enabled() { return enabled; }, get status() { return status; }, get volume() { return volume; }, get profile() { return profile(); } };
}
