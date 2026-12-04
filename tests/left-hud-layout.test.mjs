import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';

test('menu and quick controls remain separate and keyboard-accessible at different viewport sizes',t=>{
 const executable=process.env.NEON_CHROMIUM||'chromium';
 if(spawnSync(executable,['--version']).status!==0){t.skip('Chromium unavailable');return;}
 const temp=mkdtempSync(join(tmpdir(),'neon-hud-test-'));
 try{
  const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8').replace(/^@import[^\n]*/,'');
  const obj='<aside class="objective"><span class="eyebrow">VOTRE ENQUÊTE</span><strong>Comprendre ce monde</strong><p>0 / 50 rencontres</p>'+
   ['Carnet','Téléphone','Habitants','Plan du quartier','Histoires du quartier','Observatoire · Conversations','Centre de recrutement','Logements','Économie','God','Angels','Missions · Le seuil ↗','Repères & témoignages ↗'].map((name,i)=>`<button id="menu${i}">${name}</button>`).join('')+'</aside>';
  const markup=`<!doctype html><meta charset="utf-8"><style>${css}</style><body>
    <section id="hud">${obj}<aside class="inventory-wallet-hud"><span>CRÉDITS</span><strong class="inventory-wallet">105</strong></aside>
    <aside class="inventory-rail"><button id="inventoryQuick"><span>Inventaire</span><kbd>I</kbd></button><button id="inventoryCase" class="inventory-case"><span>Valise de départ</span><small>Sur toi</small></button><button id="inventoryJobs" class="inventory-jobs">Trouver du travail</button></aside>
    <div id="joystick" class="joystick"><div id="stick"></div></div>
    <div class="room-bar"><strong>Boutique</strong><button>Sortir dans la rue</button></div></section>
    <script>
    function inspect(){
      const q=s=>document.querySelector(s), rect=s=>q(s).getBoundingClientRect();
      const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
      const menu=q('.objective'), rail=rect('.inventory-rail'), initial=rect('.objective');
      const button=q('#menu11');button.focus();const focused=button.getBoundingClientRect();
      const out={width:innerWidth,height:innerHeight,overlap:overlaps(initial,rail),walletOverlap:overlaps(rect('.inventory-wallet-hud'),initial)||overlaps(rect('.inventory-wallet-hud'),rail),
       joystickOverlap:overlaps(rail,rect('#joystick')),docScroll:document.documentElement.scrollHeight,
       scrolls:document.activeElement===button&&focused.bottom<=initial.bottom+1&&focused.top>=initial.top,left:Math.abs(rail.left-initial.left)<=2,
       buttons:[...q('.inventory-rail').children].every(e=>e.getBoundingClientRect().height>=35&&e.scrollWidth<=e.clientWidth+2)};
      q('#inventoryCase').hidden=true;
      out.caseHidden=!overlaps(rect('.objective'),rect('.inventory-rail'));
      q('#inventoryCase').hidden=false;
      document.body.classList.add('indoors');
      out.roomOverlap=overlaps(rect('.room-bar'),rect('.inventory-rail'));
      document.body.dataset.result=JSON.stringify(out);
    }
    requestAnimationFrame(inspect);
    </script>`;
  const page=join(temp,'fixture.html');writeFileSync(page,markup);
  for(const viewport of ['497,912','1024,430','1280,580','390,625','600,340']){
   const [width,height]=viewport.split(',').map(Number);
   const browser=spawnSync(executable,['--headless','--no-sandbox','--disable-gpu','--no-first-run','--virtual-time-budget=350','--window-size='+viewport,'--user-data-dir='+join(temp,'profile'), '--dump-dom','file://'+page],{encoding:'utf8',timeout:15000,maxBuffer:2e6});
   assert.equal(browser.status,0,browser.stderr);
   const data=browser.stdout.match(/data-result="([^"]+)"/);
   assert.ok(data,browser.stderr);
   const r=JSON.parse(data[1].replaceAll('&quot;','"'));
   assert.ok(Math.abs(r.width-width)<=3||width<500&&r.width===500,JSON.stringify(r));assert.equal(r.height,height);
   const {overlap,walletOverlap,joystickOverlap,docScroll,buttons,caseHidden,roomOverlap}=r;
   assert.deepEqual({overlap,walletOverlap,joystickOverlap,buttons,caseHidden,roomOverlap,scrolls:r.scrolls,left:r.left},
    {overlap:false,walletOverlap:false,joystickOverlap:false,buttons:true,caseHidden:true,roomOverlap:false,scrolls:true,left:true},JSON.stringify(r));
   assert.ok(docScroll<=r.height,JSON.stringify(r));
  }
 }finally{rmSync(temp,{recursive:true,force:true});}
});

test('CSS bounds objective from the quick-control footprint without removing existing controls',()=>{
 const css=readFileSync(new URL('../public/style.css',import.meta.url),'utf8').split('/* HUD: give the investigation menu')[1]?.split('.player-dossier-overview')[0];
 assert.ok(css);
 assert.match(css,/#hud>\.objective\s*\{[^}]*max-height:[^}]*var\(--hud-menu-bottom\)[^}]*overflow:auto/s);
 assert.match(css,/\-\-hud-quick-height:calc\(3 \* var\(\-\-hud-quick-row\) \+ 2 \* var\(\-\-hud-quick-gap\)\)/);
 assert.match(css,/#hud:has\(>\.inventory-rail:not\(\[hidden\]\)>\.inventory-case\[hidden\]\)/);
 assert.match(css,/max-height:520px[^}]*\{[^}]*\-\-hud-menu-top:137px[^}]*\-\-hud-quick-height:0px/s);
 assert.match(css,/#hud>\.inventory-rail\s*\{[^}]*inset:auto auto var\(--hud-quick-bottom\) var\(--hud-left\)/);
 assert.doesNotMatch(css,/(?:display\s*:\s*none|visibility\s*:\s*hidden)/);
});
