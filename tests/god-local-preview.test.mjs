import test from 'node:test';
import assert from 'node:assert/strict';
import {rehearseGodCandidate} from '../scripts/god-candidate.mjs';
import {startGodLocalPreview} from '../scripts/god-local-preview.mjs';

test('God previews the exact tested art candidate on its own local origin, not the current game',async()=>{
 const base=await rehearseGodCandidate();
 const basis={schema:1,capability:'avenue-art-trial',scene:'avenue',cycle:'1',generation:2,baseRelease:base.candidateRelease};
 await assert.rejects(()=>startGodLocalPreview({...basis,source:'/not-allowed'}),/invalide/);
 const p=await startGodLocalPreview(basis);
 try{
  assert.match(p.origin,/^http:\/\/127\.0\.0\.1:\d+$/);
  assert.notEqual(p.baseRelease,p.candidateRelease);
  let res=await fetch(p.origin+'/',{redirect:'manual'});
  assert.equal(res.status,303);assert.equal(res.headers.get('location'),'/?qa=1&artTrial=1');
  res=await fetch(p.url);
  assert.equal(res.status,200);assert.match(res.headers.get('content-security-policy'),/connect-src 'self'/);
  assert.match(await res.text(),new RegExp(p.candidateRelease));
  const file=await (await fetch(p.origin+'/urban-art.js')).text();
  const module=await import('data:text/javascript;base64,'+Buffer.from(file).toString('base64'));
  assert.equal(module.avenueArtTrial({qa:true,request:'1'}),true);
  assert.equal(module.avenueArtTrial({qa:false,request:'1'}),false);
  assert.equal(module.avenuePrismDecal().art,'avenue-prism');
  assert.deepEqual(await (await fetch(p.origin+'/api/status')).json(),{mode:'demo'});
  assert.equal((await fetch(p.origin+'/api/god',{method:'POST'})).status,405);
  assert.equal((await fetch(p.origin+'/__god-workshop/status')).status,404);
 }finally{await p.close();}
 await assert.rejects(()=>fetch(p.url));
});
