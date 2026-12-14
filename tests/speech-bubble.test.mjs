import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {speechBubbleAnchor,nearbySpeechAnchor} from '../public/speech-bubble.js';

test('near faces and visible edges keep a readable anchored caption',()=>{
 assert.deepEqual(speechBubbleAnchor({x:0,y:0,w:3},{width:900,height:700}),{x:450,y:338,tail:0});
 const left=speechBubbleAnchor({x:-.94,y:.90,w:.8},{width:430,height:320});
 assert.ok(left&&left.x>100&&left.tail<0&&left.y>90);
 assert.equal(speechBubbleAnchor({x:0,y:0,w:-2},{width:900,height:700}),null);
 assert.equal(speechBubbleAnchor({x:1.3,y:0,w:2},{width:900,height:700}),null);
});

test('actual scene drawing switches its single bubble to the next speaker, never doubles or discloses a hidden speaker',async()=>{
 const source=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function drawAmbientDialogue('),source.indexOf('const walkingAudio='));
 const nodes=[];
 let view={ambientLines:[],renderNpcs:[{id:'tao',name:'Tao',x:-2,z:2},{id:'yuna',name:'Yuna',x:2,z:2}],
  walls:[],speechHeadHeights:new Map([['tao',2.0],['yuna',2.2]])};
 const bubble={hidden:true,style:{setProperty(k,v){this[k]=v;}},dataset:{},replaceChildren(row){nodes.splice(0,nodes.length,row);}};
 const document={createElement:()=>({append(...children){this.children=children;}}),createTextNode:x=>x};
 const run=new Function('view','neighbourBubble','document','nearbySpeechAnchor', `
  let lastNeighbourBubble='';const innerWidth=900,innerHeight=700;
  const explore={indoors:true,room:{get colliders(){return view.walls;}}};
  const cityStories={overhear(){}};const project=(_vp,x,y,z)=>({x:x/4,y:y/6,w:z});
  const isPlayerGreetingSightClear=(_e,actor,walls)=>!walls.includes(actor.id);
  return ()=>{const {ambientLines,renderNpcs,speechHeadHeights}=view; ${code};drawAmbientDialogue(null,[0,1.6,0],true);};`
 )(view,bubble,document,nearbySpeechAnchor);
 view.ambientLines=[{speakerId:'tao',key:'one',text:'Salut!'},{speakerId:'yuna',key:'three',text:'Autre échange.'}];
 run();assert.equal(bubble.hidden,false);assert.equal(bubble.dataset.speaker,'tao');
 assert.deepEqual(nodes[0].children.map(n=>n.textContent||n),['Tao : ','Salut!']);
 const left=bubble.style.transform;
 view.ambientLines=[{speakerId:'yuna',key:'two',text:'Salut, Tao.'}];
 run();assert.equal(nodes.length,1);assert.equal(bubble.dataset.speaker,'yuna');assert.notEqual(left,bubble.style.transform);
 view.walls=['yuna'];run();assert.equal(bubble.hidden,true);
 view.walls=[];view.speechHeadHeights.delete('yuna');run();assert.equal(bubble.hidden,true);
 view.ambientLines=[{speakerId:'tao',key:'four',text:'Pas encore.',approaching:true}];run();assert.equal(bubble.hidden,true);
});

test('a near front-side speaker remains readable, but no caption comes from behind or far away',()=>{
 const viewport={width:900,height:700};
 assert.deepEqual(nearbySpeechAnchor({x:1.25,y:.2,w:2},viewport,3),{x:450,y:539,tail:0,caption:true});
 assert.equal(nearbySpeechAnchor({x:1.25,y:.2,w:2},viewport,8),null);
 assert.equal(nearbySpeechAnchor({x:1.25,y:.2,w:-2},viewport,3),null);
});
