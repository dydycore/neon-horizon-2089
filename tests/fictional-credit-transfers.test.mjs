import test from 'node:test';
import assert from 'node:assert/strict';
import { createFictionalCreditTransfers, MAX_TRANSFER_CREDITS, MAX_TRANSFER_RECEIPTS } from '../public/fictional-credit-transfers.js';

const request = { npcId: 'hana', direction: 'give', amount: 12, minute: 150, reason: '  Merci !  ' };
function fixture(saved, overrides = {}) {
  let current = { player: 300, npc: 80 };
  let count = 0;
  let persisted;
  const deps = {
    known: (id) => id === 'hana',
    readBalances: () => current,
    settle(receipt, nextSave) {
      assert.deepEqual(current, receipt.before);
      current = { ...receipt.after };
      persisted = JSON.parse(JSON.stringify(nextSave));
      count++;
      return true;
    },
    ...overrides,
  };
  return {
    ledger: createFictionalCreditTransfers(saved, deps), deps,
    count: () => count, get: () => current, set: (v) => { current = v; },
    persisted: () => persisted,
  };
}
test('give and receive have immutable exact receipts, balance conservation and local reason/time', () => {
  const f = fixture(null);
  const first = f.ledger.prepare(request);
  assert.deepEqual(f.get(), { player: 300, npc: 80 });
  const result = f.ledger.commit(first.offer.id);
  assert.deepEqual(result.receipt, { id: 1, npcId: 'hana', direction: 'give', amount: 12, minute: 150,
    reason: 'Merci !', resource: 'credits', before: { player: 300, npc: 80 }, after: { player: 288, npc: 92 } });
  assert.throws(() => { result.receipt.after.player = 9; }, TypeError);
  const second = f.ledger.prepare({ ...request, direction: 'receive', amount: 92 });
  assert.equal(f.ledger.commit(second.offer.id).ok, true);
  assert.deepEqual(f.get(), { player: 380, npc: 0 });
  assert.deepEqual(f.ledger.snapshot(), f.persisted());
});
test('double click, nested callbacks, serialized receipt and new IDs', () => {
  const f = fixture(null, { authorize(r) {
    assert.equal(f.ledger.commit(r.id).code, 'transfer_busy');
    assert.equal(f.ledger.prepare(request).code, 'transfer_busy');
    return true;
  } });
  const { offer } = f.ledger.prepare(request);
  f.ledger.commit(offer.id);
  assert.equal(f.ledger.commit(offer.id).duplicate, true);
  const reopened = createFictionalCreditTransfers(f.persisted(), f.deps);
  assert.equal(reopened.commit(offer.id).duplicate, true);
  assert.equal(f.count(), 1);
  assert.equal(reopened.prepare(request).offer.id, offer.id + 1);
});
test('invalid inputs, insufficient funds on both sides, arithmetic overflow', () => {
  const { ledger, set } = fixture(null);
  for (const [patch, code] of [
    [{ npcId: 'stranger' }, 'unknown_resident'], [{ direction: 'forged' }, 'invalid_direction'],
    [{ amount: 0 }, 'invalid_amount'], [{ amount: -1 }, 'invalid_amount'], [{ amount: 0.1 }, 'invalid_amount'],
    [{ amount: '3' }, 'invalid_amount'], [{ amount: MAX_TRANSFER_CREDITS + 1 }, 'invalid_amount'],
    [{ minute: -1 }, 'invalid_minute'], [{ amount: 301 }, 'insufficient_credits'],
    [{ direction: 'receive', amount: 81 }, 'insufficient_credits'],
  ]) assert.equal(ledger.prepare({ ...request, ...patch }).code, code);
  set({ player: 300, npc: Number.MAX_SAFE_INTEGER });
  assert.equal(ledger.prepare(request).code, 'balance_limit');
});
test('decline, cancellation, replacement, reload, balance changes never settle a stale offer', () => {
  const f = fixture(null, { authorize: (r) => r.reason !== 'refus' });
  const prepare = (patch) => f.ledger.prepare({ ...request, ...patch }).offer.id;
  assert.equal(f.ledger.commit(prepare({ reason: 'refus' })).code, 'transfer_not_authorized');
  let id = prepare();
  assert.equal(f.ledger.cancel(id).ok, true);
  assert.equal(f.ledger.commit(id).code, 'offer_expired');
  id = prepare();
  prepare();
  assert.equal(f.ledger.commit(id).code, 'offer_expired');
  id = prepare();
  assert.equal(createFictionalCreditTransfers(f.ledger.snapshot(), f.deps).commit(id).code, 'offer_expired');
  f.set({ player: 302, npc: 80 });
  assert.equal(f.ledger.commit(id).code, 'balance_changed');
  assert.equal(f.count(), 0);
});
test('failed atomic settlement never records a success', () => {
  for (const settle of [() => false, () => { throw Error('no write'); }]) {
    const f = fixture(null, { settle });
    const { id } = f.ledger.prepare(request).offer;
    assert.equal(f.ledger.commit(id).ok, false);
    assert.equal(f.ledger.commit(id).code, 'offer_expired');
    assert.equal(f.ledger.snapshot().rows.length, 0);
    assert.deepEqual(f.get(), { player: 300, npc: 80 });
  }
});
test('bounded history cannot replay forgotten offers', () => {
  const f = fixture(null);
  for (let i = 0; i < MAX_TRANSFER_RECEIPTS + 3; i++) {
    const { offer } = f.ledger.prepare({ ...request, direction: i % 2 ? 'receive' : 'give' });
    assert.equal(f.ledger.commit(offer.id).ok, true);
  }
  assert.equal(f.ledger.snapshot().rows.length, MAX_TRANSFER_RECEIPTS);
  const reopened = createFictionalCreditTransfers(f.persisted(), f.deps);
  assert.equal(reopened.commit(1).code, 'offer_expired');
  assert.equal(reopened.prepare(request).offer.id, MAX_TRANSFER_RECEIPTS + 4);
  assert.equal(f.count(), MAX_TRANSFER_RECEIPTS + 3);
});

test('INV11: look up the same receipt after reload and reject a late cancellation without a compensating debit',()=>{
 const f=fixture(null);
 const {offer}=f.ledger.prepare(request);
 assert.deepEqual(f.ledger.lookup(offer.id),{state:'prepared'});
 const reserved=f.ledger.snapshot();
 const restarted=createFictionalCreditTransfers(reserved,f.deps);
 assert.deepEqual(restarted.lookup(offer.id),{state:'not_found'});
 assert.ok(restarted.prepare(request).offer.id>offer.id);
 assert.deepEqual(f.ledger.lookup('1'),{state:'unavailable'});
 assert.equal(f.ledger.commit(offer.id).ok,true);
 const shownAgain=createFictionalCreditTransfers(f.persisted(),f.deps);
 const recovered=shownAgain.lookup(offer.id);
 assert.equal(recovered.state,'committed');
 assert.equal(recovered.receipt.amount,12);
 assert.deepEqual(shownAgain.cancel(offer.id),{ok:false,code:'already_committed',receipt:recovered.receipt});
 assert.equal(shownAgain.commit(offer.id).duplicate,true);
 assert.equal(f.count(),1);
 assert.deepEqual(f.get(),{player:288,npc:92});
});

test('INV11: the wired UI reserves IDs and persists the receipt before attempting the optional dialogue',async()=>{
 const {readFile}=await import('node:fs/promises');
 const code=await readFile(new URL('../public/game.js',import.meta.url),'utf8');
 const start=code.indexOf('function creditReceiptText('),end=code.indexOf('const giftLine=',start);
 const nodes=[];
 function textEl(tag,txt=''){
  const self={tag,textContent:txt,children:[],value:'',setAttribute(){},addEventListener(){},append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=[...nodes];}};
  nodes.push(self);return self;
 }
 const actionButton=(name,click)=>Object.assign(textEl('button',name),{click});
 const document={createElement:tag=>textEl(tag)},n={id:'hana',name:'Hana'},f=fixture(null);
 const state={storage:true,last:null,saves:[],transcript:0};let ledger=f.ledger;
 const objectExchange={open:true,showModal(){this.open=true;}},body=textEl('div');
 const input={textEl,actionButton,document,life:{get:()=>n,minute:150},explore:{survivalView:{credits:300}},objectExchange,objectBody:body,objectClose:textEl('button'),
  objectTitle:textEl('h2'),worldDay:()=>1,formatWorldTime:()=>'',creditCodes:{already_committed:'Trop tard.'},giftCaps:{give:250},fictionalCreditTransfers:{
   prepare:req=>ledger.prepare(req),cancel:id=>ledger.cancel(id),commit:id=>ledger.commit(id),lookup:id=>ledger.lookup(id),snapshot:()=>ledger.snapshot()},
  saveLife(){state.saves.push({moment:state.transcript,next:ledger.snapshot().next,rows:ledger.snapshot().rows.length});if(state.storage)state.last=ledger.snapshot();return state.storage;},
  checkCreditOffer:()=> 'ready',objectExchangePossible:()=>true,renderObjectExchange(){},recordResidentLine(){state.transcript++;throw new Error('réplique interrompue');}
 };
 const hooked=new Function(...Object.keys(input),`let creditCurrentOffer=null,transferNotice='',objectExchangeMode='credits',objectExchangeGeneration=0;function clearCreditOffer(){};${code.slice(start,end)}return {renderCreditExchange,showCreditReceipts,invalidate:()=>++objectExchangeGeneration,notice:()=>transferNotice};`)(...Object.values(input));
 const stale=textEl('div');hooked.renderCreditExchange(stale,n);hooked.invalidate();
 stale.children.find(x=>x.textContent==='Offrir des crédits').click();
 assert.deepEqual(state.saves,[],'a dismissed credit panel cannot reserve a new ID');
 const top=textEl('div');hooked.renderCreditExchange(top,n);
 top.children.find(x=>x.textContent==='Offrir des crédits').click();
 assert.deepEqual(state.saves,[{moment:0,next:2,rows:0}]);
 const confirmation=textEl('div');hooked.renderCreditExchange(confirmation,n);
 assert.match(confirmation.children.find(x=>x.textContent.includes('Transfert nº')).textContent,/Transfert nº 1/);
 confirmation.children.find(x=>x.textContent.startsWith('Confirmer')).click();
 assert.deepEqual(state.saves[1],{moment:0,next:2,rows:1});
 assert.equal(state.transcript,1);assert.match(hooked.notice(),/reçu 1/i);
 confirmation.children.find(x=>x.textContent==='Annuler').click();
 assert.match(hooked.notice(),/Trop tard/);assert.equal(f.count(),1);
 ledger=createFictionalCreditTransfers(state.last,f.deps);
 hooked.showCreditReceipts();
 const view=body.children[0];view.children.find(x=>x.tag==='label').children[0].value='1';
 view.children.find(x=>x.textContent==='Vérifier ce numéro').click();
 assert.ok(view.children.some(x=>x.textContent.startsWith('Reçu 1 · Transfert effectué')));
 assert.equal(f.count(),1);
});
