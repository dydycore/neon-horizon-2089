import test from 'node:test';
import assert from 'node:assert/strict';
import {startLocalGodBridge} from '../scripts/god-local-bridge.mjs';
const release='0123456789abcdef';
const dossier={schema:1,baseRelease:release,generation:2,cycle:'2',capability:'avenue-art-trial',scene:'avenue'};
function receipt(basis){return {basis,capability:basis.capability,build:'passed',bundle:'passed',tests:'passed',
 artifactDigest:'a'.repeat(64),workerDigest:'b'.repeat(64),candidateRelease:'abcdef0123456789',plan:'avenue-prism-art',
 rehearsedSwitch:'isolated-round-trip',softwareCheck:'wall-render-compared',activation:'not-requested',sceneProof:'not-run',artifactPath:'/private/file'};}
test('the local HTTP bridge accepts only its own page and scope and exposes the isolated test result',async()=>{
 let count=0, permitted=false;
 const worker={fetch:()=>Response.json({release})};
 const b=await startLocalGodBridge({worker,port:0,buildAllowed:()=>permitted,build:async job=>{count++;return receipt(job);}});
 try{
  const endpoint=b.origin+'/__god-workshop/';
  assert.equal((await fetch(endpoint+'status')).status,403);
  assert.equal((await fetch(endpoint+'status',{headers:{origin:'https://not-local.invalid','sec-fetch-site':'same-origin'}})).status,403);
  const status=await fetch(endpoint+'status',{headers:{'sec-fetch-site':'same-origin'}});
  assert.equal(status.status,200);const {session}=await status.json();
  const headers={'x-god-local-session':session,origin:b.origin,'content-type':'application/json'};
  const post=(value,override={})=>fetch(endpoint+'mandates',{method:'POST',headers:{...headers,...override},body:JSON.stringify(value)});
  assert.equal((await post(dossier,{'x-god-local-session':'x'})).status,403);
  assert.equal((await post({...dossier,command:'wrong'})).status,409);
  assert.equal((await post({...dossier,baseRelease:'1111111111111111'})).status,409);
  assert.equal((await post({overflow:'a'.repeat(2000)})).status,413);
  assert.equal((await fetch(b.origin+'/api/god',{method:'POST'})).status,405);
  const refusal=await post(dossier);assert.equal(refusal.status,409);assert.equal((await refusal.json()).reason,'role-permission');
  permitted=true;
  const accepted=await post(dossier);assert.equal(accepted.status,202);
  const {job}=await accepted.json();
  assert.equal(job.role.tool,'bounded-local-rehearsal');
  let checked;
  for(let i=0;i<30;i++){
   const reply=await fetch(endpoint+'mandates/'+job.id,{headers:{'x-god-local-session':session}});
   checked=(await reply.json()).job;if(checked.status==='ready')break;
   await new Promise(r=>setTimeout(r,10));
  }
  assert.equal(checked.status,'ready');assert.equal(checked.report.artifactPath,undefined);
  assert.equal(checked.report.activation,'not-requested');assert.equal(checked.report.sceneProof,'not-run');
  assert.equal((await (await post(dossier)).json()).replayed,true);assert.equal(count,1);
 }finally{await b.close();}
});

test('the real God card can dispatch only from QA on the opt-in local port, never from the hosted game',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function addLocalGodWorkshopButton('),source.indexOf('function refreshGodJournal('));
 const calls=[],children=[];let now=1000000;
 class LocalClock extends Date{static now(){return now;}}
 let previewUrl='http://127.0.0.1:54321/?qa=1&cinemaTrial=1';
 const common={qaMode:true,URL,Date:LocalClock,location:{protocol:'https:',hostname:'site.invalid',port:''},
  actionButton:(title,onclick)=>({title,onclick}),textEl:(_tag,label)=>({label,setAttribute(){},replaceChildren(...nodes){this.children=nodes;this.firstElementChild=nodes[0];}}),
  card:{isConnected:true,append(...nodes){children.push(...nodes);}},
  exportGodCapabilityTask:()=>dossier,godCapabilityWork:{},fetch:async (url,options)=>{
   calls.push(url);
   if(url.includes('/previews/')){if(options.method==='DELETE')return {ok:true};assert.equal(options.method,'POST');return {ok:true,json:async()=>({url:previewUrl,plan:'avenue-prism-art',candidateRelease:'abcdef0123456789',expiresAt:now+300000})};}
   return {ok:true,json:async()=>url.endsWith('status')?{release,session:'a'.repeat(48)}:url.endsWith('mandates')?{job:{id:'b'.repeat(64)}}:{job:{status:'ready',report:{tests:'passed',activation:'not-requested',plan:'avenue-prism-art',candidateRelease:'abcdef0123456789',softwareCheck:'wall-render-compared'}}}};
  }};
 runInNewContext(code+';addLocalGodWorkshopButton(card,"x");',common);
 assert.equal(children.length,0);
 common.location={protocol:'http:',hostname:'127.0.0.1',port:'5183'};
 runInNewContext(code+';addLocalGodWorkshopButton(card,"x");',common);
 await children[0].onclick();
 assert.equal(calls.length,3);
 assert.match(children[1].textContent,/rendu logiciel.*Rien n’a été activé/);
 await children[2].firstElementChild.onclick();
 assert.equal(children[2].firstElementChild.href,undefined);
 assert.match(children[1].textContent,/Aperçu indisponible/);
 previewUrl='http://127.0.0.1:54321/?qa=1&artTrial=1';
 await children[2].firstElementChild.onclick();
 assert.equal(children[2].firstElementChild.href,'http://127.0.0.1:54321/?qa=1&artTrial=1');
 assert.equal(children[2].firstElementChild.rel,'noopener noreferrer');
 const compare=children[2].children[2];assert.equal(compare.href,'http://127.0.0.1:54321/?qa=1&artTrial=0');assert.equal(compare.rel,'noopener noreferrer');
 const stop=children[2].children[1];assert.equal(stop.title,'Arrêter cet aperçu local');
 await stop.onclick();
 assert.match(children[1].textContent,/lien d’essai est fermé.*partie d’origine n’a pas changé/);
 assert.match(children[2].firstElementChild.title,/Préparer/);assert.equal(children[2].firstElementChild.disabled,false);
 await children[2].firstElementChild.onclick();
 const expiredLink=children[2].firstElementChild,ref=children[2].children[2],callsBefore=calls.length;
 assert.ok(expiredLink.href);
 now+=300000;
 let prevented=false;ref.onclick({preventDefault(){prevented=true;}});
 assert.equal(prevented,true);
 assert.equal(calls.length,callsBefore,'clicking an expired link must not send another request');
 assert.match(children[1].textContent,/même essai testé sans le reconstruire/);
 assert.match(children[2].firstElementChild.title,/Préparer/);
 await children[2].firstElementChild.onclick();
 assert.equal(children[2].firstElementChild.href,expiredLink.href);
 assert.equal(calls.at(-1),calls.at(-2),'reuse the same exact ticket endpoint');
 assert.equal(calls.filter(url=>url.endsWith('/mandates')).length,1);

});

test('the bridge opens the exact candidate once, defends its scope, and closes its preview on shutdown',{timeout:90000},async()=>{
 const {rehearseGodCandidate}=await import('../scripts/god-candidate.mjs');
 const base=await rehearseGodCandidate();
 const actual={...dossier,baseRelease:base.candidateRelease};
 const worker={fetch:()=>Response.json({release:actual.baseRelease})};
 let allowed=true;
 const b=await startLocalGodBridge({worker,port:0,buildAllowed:()=>allowed});
 let viewURL;
 try{
  const root=b.origin+'/__god-workshop/';
  const {session}=await(await fetch(root+'status',{headers:{'sec-fetch-site':'same-origin'}})).json();
  const headers={'x-god-local-session':session,origin:b.origin};
  const accepted=await fetch(root+'mandates',{method:'POST',headers:{...headers,'content-type':'application/json'},body:JSON.stringify(actual)});
  assert.equal(accepted.status,202);
  const {job:{id}}=await accepted.json(),open=(extra={})=>fetch(root+'previews/'+id,{method:'POST',headers,...extra});
  assert.equal((await open({headers:{...headers,origin:'https://example.invalid'}})).status,403);
  assert.equal((await open({body:JSON.stringify({archive:'not-permitted'})})).status,403);
  let report;
  for(let cursor=0;cursor<200;cursor++){
   const {job}=await(await fetch(root+'mandates/'+id,{headers})).json();
   if(job?.status==='ready'){report=job.report;break;}
   assert.notEqual(job?.status,'failed');
   await new Promise(r=>setTimeout(r,150));
  }
  assert.ok(report);
  const response=await open();
  assert.equal(response.status,200);
  const view=await response.json();viewURL=view.url;
  assert.equal(view.plan,report.plan);assert.equal(view.candidateRelease,report.candidateRelease);
  assert.ok(view.expiresAt>Date.now()&&view.expiresAt<=Date.now()+600000);
  assert.match(viewURL,/^http:\/\/127\.0\.0\.1:\d+\/\?qa=1&artTrial=1$/);
  assert.equal((await(await open()).json()).url,viewURL);
  const preview=new URL(viewURL);
  const manifest=await(await fetch(preview.origin+'/game-release.json')).json();
  assert.equal(manifest.release,report.candidateRelease);
  assert.equal((await(await fetch(b.origin+'/game-release.json')).json()).release,actual.baseRelease);
  const before=new URL('/?qa=1&artTrial=0',preview.origin);
  const [candidatePage,referencePage]=await Promise.all([fetch(preview,{redirect:'manual'}),fetch(before,{redirect:'manual'})]);
  assert.equal(candidatePage.status,200);assert.equal(referencePage.status,200);
  assert.equal(await candidatePage.text(),await referencePage.text());
  const redirect=await fetch(preview.origin+'/?qa=1&artTrial=0&minute=900',{redirect:'manual'});
  assert.equal(redirect.status,303);assert.equal(redirect.headers.get('location'),preview.pathname+preview.search);
  const asset=await(await fetch(preview.origin+'/urban-art.js')).text();
  assert.match(asset,/export const AVENUE_ART_TRIAL = true;/);
  const {avenuePrismPreviewPose,avenueArtTrial}=await import('data:text/javascript;base64,'+Buffer.from(asset).toString('base64'));
  const inputs=url=>({qa:url.searchParams.get('qa')==='1',request:url.searchParams.get('artTrial')});
  assert.ok(avenuePrismPreviewPose(inputs(preview)));
  assert.deepEqual(avenuePrismPreviewPose(inputs(preview)),avenuePrismPreviewPose(inputs(before)));
  assert.equal(avenueArtTrial(inputs(preview)),true);assert.equal(avenueArtTrial(inputs(before)),false);
  assert.equal((await fetch(preview.origin+'/api/god',{method:'POST'})).status,405);
  const stop=(extra={})=>open({method:'DELETE',...extra});
  assert.equal((await stop({headers:{...headers,origin:'https://example.invalid'}})).status,403);
  assert.equal((await stop({body:'invalid body'})).status,403);
  assert.equal((await stop()).status,200);
  await assert.rejects(()=>fetch(preview.origin+'/game-release.json'));
  assert.equal((await stop()).status,404);
  assert.equal((await(await fetch(b.origin+'/game-release.json')).json()).release,actual.baseRelease);
  const reopened=await(await open()).json();
  assert.equal(reopened.candidateRelease,view.candidateRelease);
  const reopenedOrigin=new URL(reopened.url).origin;
  allowed=false;
  assert.equal((await open()).status,409);
  assert.equal((await fetch(reopenedOrigin+'/game-release.json')).status,410);
 }finally{await b.close();}
 await assert.rejects(()=>fetch(viewURL));
});

test('GOD-T13: the workshop card explains a changed cycle or version before accepting a delayed build report',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const {createGodWorkshop,queueAvenueArtTrial,exportGodCapabilityTask}=await import('../public/god-workshop.js');
 const source=readFileSync(new URL('../public/game.js',import.meta.url),'utf8');
 const code=source.slice(source.indexOf('function addLocalGodWorkshopButton('),source.indexOf('function refreshGodJournal('));
 for(const updatedScope of [{cycle:'3',version:release},{cycle:'2',version:'1111111111111111'}]){
  let scope={cycle:'2',version:release};
  const workshop=createGodWorkshop();
  const godCapabilityWork=workshop.capabilitySupervisor({authority:()=>true,active:()=>true,scope:()=>scope,minute:()=>913,builderAvailable:()=>false});
  const task=queueAvenueArtTrial(godCapabilityWork,{active:true});
  const captured=exportGodCapabilityTask(godCapabilityWork,task.target);assert.ok(captured);
  const saveBefore=workshop.snapshot(),nodes=[],calls=[];
  let releaseResponse,notifyPolling;
  const pollStarted=new Promise(resolve=>{notifyPolling=resolve;});
  runInNewContext(code+';addLocalGodWorkshopButton(card,target);',{
   target:task.target,qaMode:true,URL,location:{protocol:'http:',hostname:'127.0.0.1',port:'5183'},godCapabilityWork,exportGodCapabilityTask,
   actionButton:(title,onclick)=>({title,onclick}),textEl:()=>({setAttribute(){},replaceChildren(...children){this.children=children;}}),
   card:{isConnected:true,append(...items){nodes.push(...items);}},
   fetch:async(url,options)=>{
    calls.push(url);
    if(url.endsWith('/status'))return {ok:true,json:async()=>({release,session:'a'.repeat(48)})};
    if(url.endsWith('/mandates')){assert.deepEqual(JSON.parse(options.body),captured);return {ok:true,json:async()=>({job:{id:'b'.repeat(64)}})};}
    return {ok:true,json:()=>new Promise(resolve=>{releaseResponse=resolve;notifyPolling();})};
   }
  });
  const pending=nodes[0].onclick();await pollStarted;
  assert.match(nodes[1].textContent,/construit et teste/);
  scope=updatedScope;
  releaseResponse({job:{status:'ready',report:{tests:'passed',activation:'not-requested',plan:'avenue-prism-art',candidateRelease:'abcdef0123456789',softwareCheck:'wall-render-compared'}}});
  await pending;
  assert.equal(calls.length,3);
  assert.equal(nodes[0].disabled,false);
  assert.deepEqual(nodes[2].children,[]);
  assert.deepEqual(workshop.snapshot(),saveBefore);
  assert.equal(exportGodCapabilityTask(godCapabilityWork,task.target),null);
  assert.match(nodes[1].textContent,/mandat ne correspond plus à cette partie.*Rien n’a été activé/);
 }
});
