import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {costumeAssetEntries,wardrobeAssetEntries} from '../scripts/costume-assets.mjs';
const assetContext={costumeAssetEntries,wardrobeAssetEntries};

const root=new URL('../',import.meta.url),read=path=>readFileSync(new URL(path,root),'utf8');
const dev=read('scripts/dev.mjs'),build=read('scripts/build.mjs');
const devMap=runInNewContext(dev.slice(dev.indexOf('const files='),dev.indexOf('http.createServer'))+';files',{...assetContext});
const buildMap=new Map(runInNewContext(build.slice(build.indexOf('const files='),build.indexOf('const assets='))+';files',{...assetContext}).map(([url,file,type])=>[url,[file,type]]));
test('every module reachable from the game startup is served with the same working file in preview and deployment',()=>{
 const entry=read('public/index.html').match(/<script type="module" src="([^"]+)"/)?.[1];assert.ok(entry);
 const seen=new Set();
 function visit(url){
  if(seen.has(url))return;seen.add(url);
  const a=devMap[url],b=buildMap.get(url);
  assert.ok(a,'missing preview route '+url);
  assert.ok(b,'missing build route '+url);
  assert.equal(a[0],b[0]);
  assert.equal(a[1],b[1]);assert.ok(b[1].startsWith('text/javascript'));
  assert.ok(existsSync(new URL(a[0],root)),'source file missing: '+a[0]);
  for(const m of read(a[0]).matchAll(/^\s*(?:import(?:\s*\(|[^'"\n]*?\s+from)?|export[^'"\n]*?\s+from)\s*(['"])([^'"\n]+)\1/gm)){
   assert.match(m[2],/^(?:\/(?!\/)|\.\.?\/)/,'external module in startup');
   const resolved=new URL(m[2],'https://neon.test'+url);
   assert.equal(resolved.origin,'https://neon.test','external module in startup');
   visit(resolved.pathname);
  }
  if(url===entry)visit('/game.js'); // dynamic startup import is deliberately inside try/catch
 }
 visit(entry);assert.ok(seen.size>80);
});

test('all costume chunks are explicitly reachable in both variants of the server',()=>{
 const reg=read('public/resident-costumes.js');
 const refs=Array.from(reg.matchAll(/import\('\.\/(costume-[a-z]+-data\.js)'\)/g),match=>'/'+match[1]);
 assert.deepEqual(refs.sort(),costumeAssetEntries.map(([url])=>url));
 for(const url of refs){
  assert.equal(devMap[url]?.[0],buildMap.get(url)?.[0]);
  assert.equal(devMap[url]?.[1],'text/javascript; charset=utf-8');
 }
});

test('only the 24 verified modular source assets are routed from the fitting manifest',async()=>{
 const {PILOT_BODIES}=await import('../public/wardrobe-pilot-catalog.js');
 const source=Object.values(PILOT_BODIES).flatMap(x=>Object.values(x.parts).map(row=>'/wardrobe-'+row.id+'-data.js')).sort();
 assert.equal(source.length,24);
 assert.deepEqual(source,wardrobeAssetEntries.map(([url])=>url));
 for(const url of source)assert.deepEqual([...devMap[url]],[...buildMap.get(url)]);
});
