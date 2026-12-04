// Opt-in workshop for a development checkout, never in deployed Worker or ZIP.
import http from 'node:http';
import {execFile} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname,basename,join} from 'node:path';
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createGodLocalIntake} from './god-local-intake.mjs';
import {previewTestedGodPackage} from './god-local-preview.mjs';
const runner=fileURLToPath(new URL('./god-candidate.mjs',import.meta.url));
const directory=fileURLToPath(new URL('..',import.meta.url));
const idOK=/^[a-f0-9]{64}$/;
const host='127.0.0.1';
function buildLocally(basis,staging){
 return new Promise((resolve,reject)=>{
  const child=execFile(process.execPath,[runner,'--dispatch-bridge'],{cwd:directory,timeout:120000,maxBuffer:16384,
   env:{LANG:'C.UTF-8',TZ:'UTC',TMPDIR:staging,...(process.platform==='win32'?{SystemRoot:process.env.SystemRoot,USERPROFILE:process.env.USERPROFILE,TEMP:staging,TMP:staging}:{} )}},
   (err,stdout)=>{try{const r=JSON.parse(stdout);if(err&&!r.build)throw err;resolve(r);}catch{reject(new Error('Atelier local indisponible.'));}});
  child.stdin.on('error',()=>{});child.stdin.end(JSON.stringify(basis));
 });
}
export async function startLocalGodBridge({worker,port=5183,build,buildAllowed}={}){
 const base=await worker.fetch(new Request('http://127.0.0.1/game-release.json'),{},{});
 if(!base.ok)throw Error('Version du Worker non reconnue.');
 const {release:baseRelease}=await base.json();
 if(!/^[a-f0-9]{16}$/.test(baseRelease))throw Error('Version du Worker non reconnue.');
 const staging=await mkdtemp(join(tmpdir(),'neon-god-bridge-')),packages=new Map(),previews=new Map();
 let closing=false,drain=null,opening=null;
 const jobs=createGodLocalIntake({baseRelease,buildAllowed,build:async basis=>{
  const result=await (build?build(basis):buildLocally(basis,staging));
  if(!build&&result?.artifactPath){
   const parent=dirname(result.artifactPath);
   if(dirname(parent)!==staging||!/^neon-god-tested-[a-zA-Z0-9]+$/.test(basename(parent))||basename(result.artifactPath)!=='candidate.tar.gz')
    throw Error('Archive en dehors de l’atelier.');
   packages.set(createHash('sha256').update(JSON.stringify(basis)).digest('hex'),result);
  }
  return result;
 }}),key=randomBytes(24).toString('hex');
 const run=()=>drain??=(async()=>{while(!closing&&await jobs.runNext()){};})().finally(()=>{drain=null;});
 async function trim(){
  for(const [id,built] of packages)if(jobs.read(id)?.status!=='ready'&&jobs.read(id)?.status!=='running'){
   packages.delete(id);await rm(dirname(built.artifactPath),{recursive:true,force:true});
  }
  for(const [id,p] of previews)if(jobs.read(id)?.status!=='ready'){
   previews.delete(id);await p.close();
  }
 }
 const match=s=>typeof s==='string'&&s.length===key.length&&Buffer.byteLength(s)===key.length&&timingSafeEqual(Buffer.from(s),Buffer.from(key));
 const json=(res,status,body)=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'});res.end(JSON.stringify(body));};
 let origin;
 const server=http.createServer(async(req,res)=>{
  try{
   if(req.headers.host!==origin.slice(7)){json(res,421,{ok:false});return;}
   const from=req.headers.origin;
   if(from&&from!==origin){json(res,403,{ok:false});return;}
   const url=new URL(req.url,origin);
   if(url.origin!==origin){json(res,400,{ok:false});return;}
   if(url.pathname.startsWith('/__god-workshop/')){
    // Same-origin plus a session challenge from the opt-in instance. No CORS,
    // no HTML/form posting, no command or supplied path.
    if(url.pathname==='/__god-workshop/status'&&req.method==='GET'&&req.headers['sec-fetch-site']==='same-origin'){
     json(res,200,{ok:true,release:baseRelease,session:key});return;
    }
    if(!match(req.headers['x-god-local-session'])){json(res,403,{ok:false});return;}
    if(req.method==='POST'&&url.pathname==='/__god-workshop/mandates'){
     if(from!==origin||req.headers['content-type']?.split(';')[0]!=='application/json'){json(res,403,{ok:false});return;}
     const chunks=[];let size=0;
     for await(const part of req){
      size+=part.length;if(size>1024){json(res,413,{ok:false});return;}chunks.push(part);
     }
     let input;try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{json(res,400,{ok:false});return;}
     const result=jobs.submit(input);json(res,result.ok?202:409,result);
     if(result.ok&&!result.replayed)setImmediate(()=>{void trim().then(run).then(trim).catch(()=>{});});
     return;
    }
    const previewId=url.pathname.slice('/__god-workshop/previews/'.length);
    if(req.method==='DELETE'&&url.pathname.startsWith('/__god-workshop/previews/')){
     if(from!==origin||!idOK.test(previewId)||req.headers['transfer-encoding']||Number(req.headers['content-length']||0)!==0){json(res,403,{ok:false});return;}
     const preview=previews.get(previewId);
     if(!preview){json(res,404,{ok:false});return;}
     await preview.close();
     json(res,200,{ok:true});return;
    }
    if(req.method==='POST'&&url.pathname.startsWith('/__god-workshop/previews/')){
     if(from!==origin||!idOK.test(previewId)||req.headers['transfer-encoding']||Number(req.headers['content-length']||0)!==0){json(res,403,{ok:false});return;}
     const row=jobs.read(previewId),built=packages.get(previewId);
     if(closing||row?.status!=='ready'||!jobs.authorized(previewId)||!built||opening){json(res,409,{ok:false});return;}
     const previewResponse=p=>({ok:true,url:p.url,plan:p.plan,candidateRelease:p.candidateRelease,expiresAt:p.expiresAt});
     if(previews.has(previewId)){json(res,200,previewResponse(previews.get(previewId)));return;}
     if(previews.size){json(res,409,{ok:false});return;}
     try{
      opening=previewTestedGodPackage(row.basis,built,{onClose:()=>previews.delete(previewId),active:()=>!closing&&jobs.read(previewId)?.status==='ready'&&jobs.authorized(previewId)});
      const preview=await opening;
      if(closing||jobs.read(previewId)?.status!=='ready'||!jobs.authorized(previewId)){await preview.close();json(res,409,{ok:false});return;}
      previews.set(previewId,preview);json(res,200,previewResponse(preview));
     }finally{opening=null;}
     return;
    }
    const id=url.pathname.slice('/__god-workshop/mandates/'.length);
    if(req.method==='GET'&&url.pathname.startsWith('/__god-workshop/mandates/')&&idOK.test(id)){
     const job=jobs.read(id);json(res,job?200:404,job?{ok:true,job}:{ok:false});return;
    }
    json(res,404,{ok:false});return;
   }
   // Game assets only. No API credentials, private saves or deploy functions.
   if(req.method!=='GET'&&req.method!=='HEAD'){json(res,405,{ok:false});return;}
   const response=await worker.fetch(new Request(url,{method:req.method,headers:req.headers.range?{range:req.headers.range}:{}}),{},{});
   res.writeHead(response.status,Object.fromEntries(response.headers));
   if(req.method==='HEAD'){res.end();return;}
   res.end(Buffer.from(await response.arrayBuffer()));
  }catch{if(!res.headersSent)json(res,500,{ok:false});else res.end();}
 });
 try{await new Promise((resolve,reject)=>{
  server.once('error',reject);server.listen(port,host,()=>{server.removeListener('error',reject);origin='http://'+host+':'+server.address().port;resolve();});
 });}catch(e){await rm(staging,{recursive:true,force:true});throw e;}
 return {origin,close:async()=>{
  closing=true;
  const stopped=new Promise(resolve=>server.close(resolve));
  await Promise.allSettled([opening,drain]);
  await Promise.all([...previews.values()].map(p=>p.close()));
  await stopped;await rm(staging,{recursive:true,force:true});
 }};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {default:worker}=await import('../dist/server/index.js');
 const b=await startLocalGodBridge({worker});
 console.log('Atelier God (développement, sans publication) : '+b.origin);
 for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{void b.close();});
}
