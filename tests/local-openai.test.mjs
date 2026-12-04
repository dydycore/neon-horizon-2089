import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {localDialogueEnv,localPreviewHeaders} from '../scripts/local-openai.mjs';

test('demo mode does not load credentials; only deliberate opt-in enables the dialogue lane',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'neon-demo-'));
 try{
  const file=join(dir,'.env.local');
  assert.deepEqual(await localDialogueEnv(false,file),{});
  await assert.rejects(()=>localDialogueEnv(true,file),/Create \.env\.local/);
  const fixture='sk-'+'fixtureValueOnly123456789';
  await writeFile(file,'OPENAI_API_KEY='+fixture+'\nOPENAI_MODEL=gpt-4.1-mini\nOTHER_SECRET=not-forwarded\n');
  assert.deepEqual(await localDialogueEnv(false,file),{});
  assert.deepEqual(await localDialogueEnv(true,file),{OPENAI_DIALOGUE_API_KEY:fixture,OPENAI_MODEL:'gpt-4.1-mini'});
  await writeFile(file,'OPENAI_API_KEY=\n');
  await assert.rejects(()=>localDialogueEnv(true,file),/Set OPENAI_API_KEY/);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('paid local preview accepts only a same-origin loopback dialogue and strips client identity',()=>{
 const port=5173,host='127.0.0.1:'+port,origin='http://'+host;
 const input={headers:{host,origin,'oai-authenticated-user-id':'client-supplied'},port,path:'/api/chat',method:'POST',enabled:true};
 assert.equal(localPreviewHeaders({...input,enabled:false}).has('oai-authenticated-user-id'),false);
 assert.equal(localPreviewHeaders(input).get('oai-authenticated-user-id'),'local-preview-player');
 assert.equal(localPreviewHeaders({...input,path:'/api/god'}).has('oai-authenticated-user-id'),false);
 assert.equal(localPreviewHeaders({...input,headers:{host:'not-loopback.example',origin}}),null);
 assert.equal(localPreviewHeaders({...input,headers:{host,origin:'https://example.com'}}),null);
 assert.equal(localPreviewHeaders({...input,headers:{host}}),null);
 assert.equal(localPreviewHeaders({...input,headers:{host,origin,'sec-fetch-site':'cross-site'}}),null);
});
