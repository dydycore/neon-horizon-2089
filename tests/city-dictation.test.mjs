import test from 'node:test';
import assert from 'node:assert/strict';
import {localDictation,attachDictation,DICTATION_LIMIT} from '../public/city-dictation.js';

function setup({availability='available'}={}){
 const calls=[],status=[],words=[];let rec,visible=true;
 class Recognition {
  get processLocally(){return this.local??false;}
  set processLocally(v){this.local=v;}
  static async available(o){calls.push(['available',o]);return typeof availability==='function'?availability(o):availability;}
  static async install(o){calls.push(['install',o]);return true;}
  constructor(){rec=this;}
  start(){calls.push(['start',this.processLocally,this.lang]);this.onstart();}
  stop(){calls.push(['stop']);}
  abort(){calls.push(['abort']);}
 }
 const scope={isSecureContext:true,SpeechRecognition:Recognition};
 const engine=localDictation({scope,visible:()=>visible,onState:v=>status.push(v),onText:v=>words.push(v)});
 return {engine,calls,words,status,scope,get rec(){return rec;},hide(){visible=false;engine.cancel();}};
}
const result=(text,isFinal=true)=>Object.assign([{transcript:text}],{isFinal});
test('T38 starts only local, keeps final fragments once, finishes without sending; falls back only to another local French model',async()=>{
 const h=setup({availability:o=>o.langs[0]==='fr-CA'?'unavailable':'available'});
 assert.equal(DICTATION_LIMIT,30);assert.equal(h.calls.length,0);
 await h.engine.start();
 assert.deepEqual(h.calls.slice(0,3),[['available',{langs:['fr-CA'],processLocally:true,quality:'dictation'}],['available',{langs:['fr-FR'],processLocally:true,quality:'dictation'}],['start',true,'fr-FR']]);
 h.rec.onresult({results:[result('première',false)],resultIndex:0});
 assert.deepEqual(h.words,[]);
 h.rec.onresult({results:[result('bonjour')],resultIndex:0});
 h.rec.onresult({results:[result('bonjour')],resultIndex:0});
 h.engine.stop();
 h.rec.onresult({results:[result('bonjour'),result('Cindy')],resultIndex:0});
 h.rec.onend();
 assert.deepEqual(h.words,['bonjour','Cindy']);assert.equal(h.engine.active,false);
 assert.match(h.status.at(-1).text,/Relis ton brouillon/);
});
test('T38 denies fallback to remote or insecure browser, leaves keyboard and keeps partial draft after permission rejection',async()=>{
 let started=false;
 class Remote {start(){started=true;}}
 const unsupported=localDictation({scope:{isSecureContext:true,webkitSpeechRecognition:Remote}});
 await unsupported.start();assert.equal(unsupported.supported,false);assert.equal(started,false);
 const h=setup();await h.engine.start();
 h.rec.onresult({results:[result('brouillon')],resultIndex:0});
 h.rec.onerror({error:'not-allowed'});
 h.rec.onresult({results:[result('brouillon'),result('jamais')],resultIndex:1});
 assert.deepEqual(h.words,['brouillon']);assert.match(h.status.at(-1).text,/refusé.*clavier/);
 assert.ok(h.calls.some(x=>x[0]==='abort'));
});
test('T38 hiding aborts pending checks and live capture; no late results and no auto restart after installing French',async()=>{
 let ready;
 const h=setup({availability:()=>new Promise(r=>ready=r)});
 const started=h.engine.start();h.hide();ready('available');await started;
 assert.equal(h.rec,undefined);
 const live=setup();await live.engine.start();live.hide();
 live.rec.onresult({results:[result('privé')],resultIndex:0});
 assert.deepEqual(live.words,[]);assert.ok(live.calls.some(x=>x[0]==='abort'));
 const pack=setup({availability:'downloadable'});await pack.engine.start();
 assert.equal(pack.rec,undefined);assert.equal(pack.status.at(-1).canInstall,true);
 assert.equal(pack.calls.some(x=>x[0]==='install'),false);
 await pack.engine.install();assert.ok(pack.calls.some(x=>x[0]==='install'));
 assert.equal(pack.rec,undefined);
});
class Element extends EventTarget {
 constructor(doc,tag){super();this.ownerDocument=doc;this.tag=tag;this.children=[];this.attrs={};}
 after(n){this.next=n;}
 append(...xs){this.children.push(...xs);}
 setAttribute(k,v){this.attrs[k]=v;}
 remove(){this.removed=true;}
}
test('T38 normal compose control appends text, remains editable, and sends only once by regular submit',async()=>{
 const h=setup(),doc=new EventTarget();
 doc.defaultView=Object.assign(new EventTarget(),h.scope);
 doc.createElement=tag=>new Element(doc,tag);
 const form=doc.createElement('form'),input={value:'Allô',maxLength:100},draft=[],sent=[];
 form.addEventListener('submit',()=>sent.push(input.value));
 const ui=attachDictation(input,form,{visible:()=>!doc.hidden,signalInput:s=>draft.push(s)});
 const [button]=form.next.children;
 assert.equal(button.type,'button');await button.onclick();
 await Promise.resolve();
 h.rec.onresult({results:[result('la personne')],resultIndex:0});
 button.onclick();h.rec.onend();
 assert.equal(input.value,'Allô la personne');assert.deepEqual(draft,['Allô la personne']);
 assert.deepEqual(sent,[]);
 input.value='Allô Cindy';
 form.dispatchEvent(new Event('submit'));assert.deepEqual(sent,['Allô Cindy']);
 await button.onclick();await Promise.resolve();doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
 h.rec.onresult({results:[result('ne pas ajouter')],resultIndex:0});
 assert.equal(input.value,'Allô Cindy');assert.equal(h.calls.at(-1)[0],'abort');
 ui.destroy();assert.equal(form.next.removed,true);
});
