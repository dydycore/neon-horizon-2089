// Rebuilds only a reviewed recipe. Never loads an uploaded archive, runs
// supplied code, shifts the running game's origin, or publishes anything.
import http from 'node:http';
import {readFile,writeFile,rm,mkdtemp} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {dispatchGodCandidate,readGodCapabilityHandoff} from './god-candidate.mjs';
import {readVerifiedGodWorker} from '../public/god-workshop.js';
const loopback='127.0.0.1';
const flags=Object.freeze({'avenue-prism-art':'artTrial','external-player-retry':'cinemaTrial'});
export async function startGodLocalPreview(input,{ttl=10*60*1000}={}){
 const basis=readGodCapabilityHandoff(input);
 if(!basis||basis.baseRelease==='local')throw Error('Mandat local invalide.');
 const built=await dispatchGodCandidate(basis);
 if(!built.artifactPath)throw Error('Aperçu bloqué : candidat non testé.');
 try{return await previewTestedGodPackage(basis,built,{ttl});}
 finally{await rm(dirname(built.artifactPath),{recursive:true,force:true});}
}
// Only called with a package produced by the trusted local builder. HTTP
// clients may select a ready ticket, never a file or an import destination.
export async function previewTestedGodPackage(basis,built,{ttl=10*60*1000,onClose,active=()=>true}={}){
 const temporary=await mkdtemp(join(tmpdir(),'neon-god-preview-'));
 try{
  if(built.build!=='passed'||built.bundle!=='passed'||built.tests!=='passed'||
    built.candidateRelease===basis.baseRelease||!Object.hasOwn(flags,built.plan)||built.activation!=='not-requested'||built.sceneProof!=='not-run')
   throw Error('Aperçu bloqué : contrôles non confirmés.');
  const bytes=await readFile(built.artifactPath);
  const workerBytes=await readVerifiedGodWorker(built,{size:bytes.length,arrayBuffer:async()=>bytes});
  if(!workerBytes)throw Error('Aperçu bloqué : archive non reconnue.');
  const modulePath=join(temporary,'worker-preview.mjs');
  await writeFile(modulePath,workerBytes,{flag:'wx',mode:0o600});
  const {default:worker}=await import(pathToFileURL(modulePath).href);
  const get=(url,method='GET',headers={})=>worker.fetch(new Request(url,{method,headers}),Object.freeze({}),{});
  const current=await get('http://127.0.0.1/game-release.json');
  if(!current.ok||(await current.json()).release!==built.candidateRelease)throw Error('Aperçu bloqué : version inattendue.');
  const query='?qa=1&'+flags[built.plan]+'=1';
  const compare=built.plan==='avenue-prism-art'?'?qa=1&artTrial=0':null;
  let origin;
  const server=http.createServer(async(req,res)=>{
   try{
    if(!active()){res.writeHead(410,{'cache-control':'no-store'}).end();return;}
    if(req.headers.host!==origin.slice(7)){res.writeHead(421).end();return;}
    if(req.headers.origin&&req.headers.origin!==origin){res.writeHead(403).end();return;}
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
    const url=new URL(req.url,origin);
    if(url.origin!==origin){res.writeHead(400).end();return;}
    if(url.pathname==='/'&&url.search!==query&&url.search!==compare){res.writeHead(303,{location:'/'+query,'cache-control':'no-store'}).end();return;}
    if(url.pathname.startsWith('/__')||url.pathname.startsWith('/api/')&&url.pathname!=='/api/status'){
     res.writeHead(404).end();return;
    }
    const response=await get(url,req.method,req.headers.range?{range:req.headers.range}:{});
    res.writeHead(response.status,{...Object.fromEntries(response.headers),'cache-control':'no-store',
     'content-security-policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'"});
    res.end(req.method==='HEAD'?undefined:Buffer.from(await response.arrayBuffer()));
   }catch{if(!res.headersSent)res.writeHead(500);res.end();}
  });
  await new Promise((ok,bad)=>{server.once('error',bad);server.listen(0,loopback,()=>{server.removeListener('error',bad);origin='http://'+loopback+':'+server.address().port;ok();});});
  let closing;
  const close=()=>closing??=new Promise(ok=>server.close(ok)).then(()=>rm(temporary,{recursive:true,force:true}));
  const duration=Math.max(1000,Math.min(30*60*1000,ttl)),expiresAt=Date.now()+duration;
  const expires=setTimeout(()=>{void close();},duration);
  server.once('close',()=>{clearTimeout(expires);onClose?.();});expires.unref();
  return {origin,url:origin+'/'+query,baseRelease:basis.baseRelease,candidateRelease:built.candidateRelease,plan:built.plan,expiresAt,close};
 }catch(e){await rm(temporary,{recursive:true,force:true});throw e;}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const chunks=[];let size=0;
 for await(const part of process.stdin){size+=part.length;if(size>1024)throw Error('Mandat trop volumineux.');chunks.push(part);}
 const p=await startGodLocalPreview(JSON.parse(Buffer.concat(chunks).toString('utf8')));
 console.log('Aperçu local de '+p.candidateRelease+' : '+p.url);
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{void p.close();});
}
