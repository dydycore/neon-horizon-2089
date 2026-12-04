import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8');
const chat=html.match(/<section id="chat"[\s\S]*?<\/section>/)?.[0]||'';

test('resident shortcuts and example questions require an explicit, mutually exclusive disclosure',()=>{
 assert.match(chat,/<details id="chatMore" name="chat-tools"><summary>Plus<\/summary><div id="chatLife"\s/);
 assert.match(chat,/<details id="chatPrompts" name="chat-tools"><summary>Idées<\/summary><div id="suggestions"\s/);
 assert.match(chat,/<button type="button" id="chatObjects" class="chat-tool">Objets<\/button>/);
 assert.ok(!/<details[^>]*\bopen(?:\s|[=>])/.test(chat));
});

test('overflowing optional controls cannot displace the chat history or composer',()=>{
 assert.match(chat,/<\/details>\s*<\/div><div id="messages"[\s\S]+?<\/div><form id="chatForm"/);
 assert.match(css,/#chat \.chat-flyout\{[^}]*position:absolute;[^}]*max-height:min\([^}]*overflow:auto;/);
 assert.match(css,/#chat #messages\{[^}]*flex:1 1 0;min-height:0;overflow:auto;/);
 assert.match(css,/#chat #chatForm\{flex:0 0 auto;/);
});

test('the conversation deep links open the resident disclosure before scrolling to the requested controls',async()=>{
 const {runInNewContext}=await import('node:vm');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 assert.match(html,/<details id="mapInhabitants" class="map-inhabitants">/);
 assert.match(source,/memoryButton.onclick=\(\)=>openResidentMap\(n.id,'residentMemoryControls'\)/);
 assert.match(source,/sheet.onclick=\(\)=>openResidentMap\(n.id\)/);
 const impl=source.slice(source.indexOf('function openResidentMap('),source.indexOf('function renderChatLife('));
 const run=section=>{
  const pane={open:false},calls=[];
  const element={scrollIntoView({block}){assert.equal(pane.open,true);calls.push(block);}};
  const ctx={calls,section,$:selector=>{calls.push(selector);return selector==='#mapInhabitants'?pane:element;}};
  runInNewContext('let selectedResident;const openMap=()=>calls.push(selectedResident);'+impl+";openResidentMap('oscar',section);",ctx);
  return calls;
 };
 assert.deepEqual(run(undefined),['oscar','#mapInhabitants','#residentDetail','nearest']);
 assert.deepEqual(run('residentMemoryControls'),['oscar','#mapInhabitants','#residentMemoryControls','nearest']);
});
