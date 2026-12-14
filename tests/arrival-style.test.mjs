import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {characters} from '../characters.mjs';
import {createLifeSimulation} from '../simulation.mjs';
import {ARRIVAL_STYLE_OPTIONS,DEFAULT_ARRIVAL_STYLE,arrivalStyleSummary,buildArrivalStylePicker,validPlayerArrivalStyle,needsArrivalOpening} from '../public/arrival-opening.js';
import {canResumeReleaseSave,prepareSaveExport,parseSaveImport,projectCindyResetSave} from '../public/save-transfer.js';

test('the optional starter picker works with named normal-day palettes, and updates the preview and saved selection independently',()=>{
 const options=[];
 const selectors=Object.fromEntries(Object.keys(ARRIVAL_STYLE_OPTIONS).map(k=>[k,{
  ownerDocument:{createElement:()=>({})},append:o=>options.push([k,o]),value:null
 }]));
 const summary={},colors=new Map();
 const preview={dataset:{},style:{setProperty:(k,v)=>colors.set(k,v)}};
 const root={querySelector:q=>q==='[data-style-preview]'?preview:q==='[data-style-summary]'?summary:selectors[q.match(/"([^"]+)"/)[1]]};
 let selection;
 const ui=buildArrivalStylePicker(root,{onChange:next=>{selection=next}});
 assert.deepEqual(ui.snapshot(),DEFAULT_ARRIVAL_STYLE);
 assert.match(summary.textContent,/Femme · Jean : indigo · Chemise : blanc cassé/);
 assert.equal(preview.dataset.body,'femme');
 assert.deepEqual(options.filter(([k])=>k==='body').map(([,o])=>o.textContent),['Femme','Homme']);
 for(const [field,value] of [['body','homme'],['jeans','bleu'],['shirt','bordeaux']]){
  selectors[field].value=value;selectors[field].onchange();
 }
 assert.deepEqual(selection,{body:'homme',jeans:'bleu',shirt:'bordeaux'});
 assert.equal(preview.dataset.body,'homme');
 assert.equal(colors.get('--arrival-denim'),ARRIVAL_STYLE_OPTIONS.jeans.bleu.color);
 assert.equal(colors.get('--arrival-shirt'),ARRIVAL_STYLE_OPTIONS.shirt.bordeaux.color);
 selectors.shirt.value='not-in-palette';selectors.shirt.onchange();
 assert.equal(selectors.shirt.value,'bordeaux');
 assert.equal(summary.textContent,arrivalStyleSummary(selection));
 selection.body='wrong';assert.equal(ui.snapshot().body,'homme');
});

test('the bounded appearance survives export and release resume; restart returns to the optional original prologue choice',()=>{
 const style={body:'homme',jeans:'gris',shirt:'olive'};
 const base=createLifeSimulation(characters).snapshot(),save={...base,playerArrivalStyle:style};
 assert.deepEqual(parseSaveImport(prepareSaveExport(save).text).save.playerArrivalStyle,style);
 assert.equal(canResumeReleaseSave(save,save),true);
 assert.equal(canResumeReleaseSave(base,save),false);
 assert.equal(canResumeReleaseSave({...save,playerArrivalStyle:{...style,body:'femme'}},save),false);
 for(const value of [{...style,shirt:'white'}, {...style,extra:'private'}, {body:'person'}, ['homme','gris','olive']]){
  assert.equal(validPlayerArrivalStyle(value),false);
  assert.throws(()=>prepareSaveExport({...base,playerArrivalStyle:value}),/playerArrivalStyle/);
 }
 for(const scope of ['cindy','residents']){
  const reset=projectCindyResetSave(save,{scope});
  assert.equal(reset.playerArrivalStyle,undefined);
  assert.equal(needsArrivalOpening(reset),true);
 }
 assert.equal(base.playerArrivalStyle,undefined);
});

test('appearance is optional beside the original start, not an input gate or a new arrival route',async()=>{
 const html=await readFile(new URL('../public/index.html',import.meta.url),'utf8');
 const js=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const welcome=html.slice(html.indexOf('<main id="welcome"'),html.indexOf('</main>'));
 assert.match(welcome,/<details id="arrivalStylePicker"[^>]+hidden/);
 assert.match(welcome,/<button id="start"[^>]*>Ouvrir les yeux/);
 const handler=js.slice(js.indexOf("$('#start').onclick=()=>"),js.indexOf("addEventListener('keydown'"));
 assert.match(handler,/openArrivalRoom\(\);/);
 assert.doesNotMatch(handler,/playerArrivalStyle|arrivalStylePicker/);
 assert.match(js,/showArrival&&!openInSeuil&&!cafeTrial/);
});
