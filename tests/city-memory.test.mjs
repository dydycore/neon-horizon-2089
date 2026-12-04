import test from 'node:test';
import assert from 'node:assert/strict';
import {createCityMemory,validateCityMemory} from '../public/city-memory.js';
const a={id:'nova',energy:80,hunger:10,plan:{kind:'leisure'}},b={id:'jade',energy:80,hunger:20,plan:{kind:'leisure'}},third={id:'sora'};
const claim={speakerId:b.id,listenerId:a.id,text:'Le relevé du quai signale une deuxième heure.'};
test('heard claims stay with their actual listener, carry their source and can guide a later conversation',()=>{
 const model=createCityMemory({residents:[a,b,third]});
 assert.equal(model.hear(claim,{place:'gare',minute:20}),true);
 assert.equal(model.hear(claim,{place:'gare',minute:21}),false);
 assert.equal(model.hear({...claim,text:'Il est où ce relevé ?'},{place:'gare',minute:21}),false);
 assert.equal(model.report(third.id).entries.length,0);
 assert.equal(model.report(a.id).entries[0].source,'jade');
 assert.match(model.report(a.id).want,/Recouper/i);
 assert.equal(model.scene(a,b,{place:'cafe',minute:90}),null);
 const cue=model.scene(a,b,{place:'gare',minute:90,relationship:{friendship:49}});
 assert.equal(cue.lines.length,5);assert.match(cue.lines[0].text,/repensais au relevé/);
 model.complete(cue.memory,93);
 assert.equal(model.scene(a,b,{place:'gare',minute:94}),null);
 const save=model.snapshot();assert.ok(validateCityMemory(save,id=>[a,b,third].some(n=>n.id===id)));
 assert.deepEqual(createCityMemory({residents:[a,b,third],saved:save}).snapshot(),save);
});

test('Hana and Tao name the actual tray and close on a decision without inventing a repair',()=>{
 const hana={id:'hana',energy:80,hunger:20,plan:{kind:'meal'}};
 const tao={id:'tao',energy:80,hunger:20,plan:{kind:'meal'}};
 const world=createCityMemory({residents:[hana,tao]});
 const actual='Le plateau penche quand tu le poses à gauche.';
 world.hear({speakerId:'tao',listenerId:'hana',text:actual},{place:'cantine',minute:55});
 const cue=world.scene(hana,tao,{place:'cantine',minute:95});
 assert.ok(cue.lines.some(l=>l.text.includes('plateau qui penche')));
 assert.ok(cue.lines.every(l=>!l.text.includes(actual)));
 assert.match(cue.lines[2].text,/Déplace|déplace|table.*tasses/);
 assert.match(cue.lines.at(-1).text,/tasses vont au milieu/);
 assert.doesNotMatch(cue.lines.map(l=>l.text).join(' '),/l’objet dont on a parlé|dis-moi si tu trouves|j’aimerais vérifier/i);
 assert.equal(new Set(cue.thoughts).size,cue.thoughts.length);
 assert.equal(world.report('hana').entries[0].resolution,undefined);
 world.complete({...cue.memory,text:'Une autre phrase.'},98);
 assert.equal(world.report('hana').entries[0].recalled,null);
 world.complete(cue.memory,98);
 assert.match(world.report('hana').entries[0].resolution,/bord gauche libre/);
 assert.equal(world.scene(hana,tao,{place:'cantine',minute:100}),null);
 const saved=world.snapshot();
 assert.ok(validateCityMemory(saved,id=>['hana','tao'].includes(id)));
 assert.deepEqual(createCityMemory({residents:[hana,tao],saved}).snapshot(),saved);
});

test('vague memories stay readable but never generate an empty follow-up',()=>{
 const model=createCityMemory({residents:[a,b]});
 assert.equal(model.hear({...claim,text:'J’aurais aimé vérifier cette réparation une autre fois.'},{place:'atelier',minute:20}),true);
 assert.equal(model.report(a.id).entries.length,1);
 assert.equal(model.report(a.id).want,null);
 assert.equal(model.scene(a,b,{place:'atelier',minute:90}),null);
});

test('two claims by the same source in the same minute resolve independently',()=>{
 const model=createCityMemory({residents:[a,b]});
 const sources=['Le plateau bleu est à côté des tasses.','Le plateau penche quand tu le poses à gauche.'];
 for(const text of sources)assert.ok(model.hear({...claim,text},{place:'cafe',minute:20}));
 const first=model.scene(a,b,{place:'cafe',minute:90});
 assert.equal(first.memory.text,'Sujet : plateau qui penche');
 model.complete(first.memory,94);
 const second=model.scene(a,b,{place:'cafe',minute:95});
 assert.equal(second.memory.text,'Sujet : plateau bleu');
});

test('the named Hana–Tao issue remains pending through an interruption and resolves once after reload',async()=>{
 const {createNeighbourLife}=await import('../public/neighbour-life.js');
 const hana={id:'hana',name:'Hana',energy:80,hunger:15,toilet:8,x:2,z:1,plan:{key:'pause',kind:'meal',place:'cantine'}};
 const tao={id:'tao',name:'Tao',energy:80,hunger:10,toilet:9,x:3,z:1,plan:{key:'pause',kind:'meal',place:'cantine'}};
 const residents=[hana,tao],locate=()=>({type:'venue',buildingId:'cantine',venueId:'cantine'});
 const world=createCityMemory({residents});world.hear({speakerId:'tao',listenerId:'hana',text:'Le plateau penche quand tu le poses à gauche.'},{place:'cantine',minute:55});
 let em=createNeighbourLife({residents,memory:world,saved:{version:1,ties:[['hana:tao',1,2,55]],log:[]}});
 for(let t=0;t<9;t+=.25)em.advance({time:t,minute:90+t/60,locate});
 tao.held=true;em.advance({time:9.5,minute:90.2,locate});tao.held=false;
 assert.ok(em.archive().rows.some(r=>r.outcome==='interrupted'&&r.lines.some(l=>l[1].includes('plateau'))));
 assert.equal(world.report('hana').entries[0].recalled,null);
 const restored=createCityMemory({residents,saved:world.snapshot()});
 em=createNeighbourLife({residents,memory:restored,saved:em.snapshot()});
 // Memory callbacks run during alternating time windows; next eligible one.
 for(let t=0;t<32;t+=.25)em.advance({time:t,minute:180+t/60,locate});
 assert.match(restored.report('hana').entries[0].resolution,/bord gauche libre/);
 assert.equal(createCityMemory({residents,saved:restored.snapshot()}).scene(hana,tao,{place:'cantine',minute:185}),null);
});

test('legacy quotes migrate to a remembered subject without changing its source or follow-up',()=>{
 const saved={version:1,memories:{nova:[{minute:20,place:'gare',recalled:null,source:'jade',text:claim.text,topic:'releve'}]}};
 const restored=createCityMemory({residents:[a,b,third],saved});
 assert.match(restored.report(a.id).entries[0].text,/Sujet : relevé du quai/);
 assert.doesNotMatch(JSON.stringify(restored.snapshot()),/signale une deuxième heure/);
 assert.match(restored.scene(a,b,{minute:90,place:'gare'}).lines[0].text,/relevé du quai/);
 assert.equal(restored.subjects(third.id,{minute:90,publicPlace:()=>true}).length,0);
});

test('the topic is shared with the real partner, a recollection is not a pickup, and private topics stay out of public context',()=>{
 const world=createCityMemory({residents:[a,b,third]});
 const line={speakerId:a.id,listenerId:b.id,text:'As-tu parlé de mon porte-clés au comptoir ?'};
 assert.ok(world.hear(line,{place:'gare',minute:22}));assert.ok(world.said(line,{place:'gare',minute:22}));
 assert.ok(world.said({...line,text:'Je voulais te parler du portefeuille.'},{place:'home',minute:23}));
 const reopened=createCityMemory({residents:[a,b,third],saved:world.snapshot()}),publicPlace=id=>id==='gare';
 const obj=reopened.objectRecall(a.id,'keyring',23,publicPlace);
 assert.deepEqual(obj,{topic:'keyring',match:'exact',partner:'jade',place:'gare',minute:22});
 assert.equal(reopened.objectRecall(a.id,'wallet',23,publicPlace),null);
 assert.equal(reopened.objectRecall(third.id,'keyring',23,publicPlace),null);
 assert.deepEqual(reopened.subjects(b.id,{minute:23,publicPlace}),[{partner:'nova',place:'gare',minute:22,subject:'le porte-clés'}]);
 assert.doesNotMatch(JSON.stringify(world.snapshot()),/As-tu|voulais|comptoir/);
});

test('DG-08: a confidence removes only the related public-derived memory and cannot feed a different listener after reload',async()=>{
 const {recentPublicObjectTalk}=await import('../world-observation.mjs');
 const cast=[a,b,third],world=createCityMemory({residents:cast}),place='gare';
 const bag={speakerId:a.id,listenerId:b.id,text:'Je t’ai parlé de la valise que j’ai aperçue au comptoir.'};
 const hidden={...bag,text:'Je te le dis en confidence : le porte-clés est là.'};
 assert.ok(world.said(bag,{place,minute:30}));assert.ok(world.said({...bag,listenerId:third.id},{place,minute:15}));
 assert.equal(world.said(hidden,{place,minute:31}),false);
 world.forgetAside({people:[a.id,b.id],place,since:30});
 const reopened=createCityMemory({residents:cast,saved:world.snapshot()}), publicPlace=id=>id===place;
 assert.deepEqual(reopened.subjects(a.id,{minute:32,publicPlace,partner:b.id}),[]);
 assert.equal(reopened.subjects(b.id,{minute:32,publicPlace}).length,0);
 assert.equal(reopened.subjects(a.id,{minute:32,publicPlace,partner:third.id}).length,1);
 assert.equal(recentPublicObjectTalk([{people:[a.id,b.id],place,minute:30,outcome:'finished',lines:[
  [a.id,bag.text],[b.id,'Ça reste entre nous.'],[a.id,'J’ai vu le porte-clés dehors.']
 ]}],{resident:a.id,topic:'keyring',minute:32,publicPlace}),null);
});
