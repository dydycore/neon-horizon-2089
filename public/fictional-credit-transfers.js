export const MAX_TRANSFER_CREDITS = 100_000;
export const MAX_TRANSFER_RECEIPTS = 128;
const MAX = Number.MAX_SAFE_INTEGER;
const int = (n, min, max = MAX) => Number.isSafeInteger(n) && n >= min && n <= max;
const npc = (id) => typeof id === 'string' && id.length > 0 && id.length <= 100;
const balance = (value) => value && int(value.player, 0) && int(value.npc, 0);
const direction = (value) => value === 'give' || value === 'receive';
const refusal = (code) => ({ ok: false, code });
const note = (value) => typeof value === 'string' ? value.trim().slice(0, 200) : '';
const pair = (p) => Object.freeze({ player: p.player, npc: p.npc });
const same = (a, b) => a.player === b.player && a.npc === b.npc;

function quote(before, way, amount) {
  const delta = way === 'give' ? amount : -amount;
  const player = before.player - delta;
  const npc = before.npc + delta;
  if (player < 0 || npc < 0) return refusal('insufficient_credits');
  if (!int(player, 0) || !int(npc, 0)) return refusal('balance_limit');
  return { ok: true, after: pair({ player, npc }) };
}

function record(value) {
  if (!value || !int(value.id, 1, MAX - 1) || !npc(value.npcId) ||
      !direction(value.direction) || !int(value.amount, 1, MAX_TRANSFER_CREDITS) ||
      !int(value.minute, 0) || !balance(value.before) || !balance(value.after)) return null;
  const change = quote(value.before, value.direction, value.amount);
  if (!change.ok || !same(change.after, value.after)) return null;
  return Object.freeze({
    id: value.id, npcId: value.npcId, direction: value.direction, amount: value.amount,
    minute: value.minute, reason: note(value.reason), resource: 'credits',
    before: pair(value.before), after: change.after,
  });
}

/**
 * Local game credits only. Integration contract:
 * known(npcId) => boolean; readBalances(npcId) => { player, npc }.
 * authorize(proposedReceipt) optionally returns true to proceed; check NPC consent and world rules.
 * settle(receipt, nextLedgerSave) must synchronously and atomically compare before, set both balances
 * to after, and return true. A false or throw must imply no changes. Save nextLedgerSave with the
 * SAME balance snapshot; the core cannot roll back writes in external callbacks. Treat callbacks
 * as trusted game code, not model or dialogue text. Never settle by issuing two separate payments.
 * Only the latest prepared offer can commit. Offers are intentionally not restored. Saved IDs never
 * recycle, even after the oldest receipt is pruned; persist snapshot alongside the game.
 */
export function createFictionalCreditTransfers(saved, { known, readBalances, settle, authorize } = {}) {
  let invalid = false;
  let next = 1;
  let rows = [];
  if (saved != null) {
    invalid = saved?.version !== 1 || !int(saved.next, 1) || !Array.isArray(saved.rows);
    if (!invalid) {
      next = saved.next;
      rows = saved.rows.slice(-MAX_TRANSFER_RECEIPTS).map(record);
      invalid = rows.some((row, i) => !row || row.id >= next ||
        (i > 0 && (!rows[i - 1] || rows[i - 1].id >= row.id)));
      if (invalid) rows = [];
    }
  }
  let pending = null;
  let executing = false;
  const makeSnapshot = (history = rows) => ({ version: 1, next, rows: history.slice() });
  const guarded = (work) => {
    if (executing) return refusal('transfer_busy');
    if (invalid) return refusal('invalid_ledger');
    executing = true;
    try { return work(); } catch { return refusal('transfer_failed'); }
    finally { executing = false; }
  };

  return Object.freeze({
    prepare(request = {}) {
      return guarded(() => {
        pending = null;
        const { npcId, direction: way, amount, minute = 0, reason } = request;
        if (!npc(npcId) || known?.(npcId) !== true) return refusal('unknown_resident');
        if (!direction(way)) return refusal('invalid_direction');
        if (!int(amount, 1, MAX_TRANSFER_CREDITS)) return refusal('invalid_amount');
        if (!int(minute, 0)) return refusal('invalid_minute');
        if (next >= MAX) return refusal('receipt_limit');
        const current = readBalances?.(npcId);
        if (!balance(current)) return refusal('invalid_balance');
        const before = pair(current);
        const change = quote(before, way, amount);
        if (!change.ok) return change;
        pending = record({ id: next++, npcId, direction: way, amount, minute, reason, before, after: change.after });
        return { ok: true, offer: pending };
      });
    },
    cancel(id) {
      return guarded(() => {
        const receipt = rows.find(row => row.id === id);
        if (receipt) return { ok: false, code: 'already_committed', receipt };
        if (!pending || pending.id !== id) return refusal('offer_unavailable');
        pending = null;
        return { ok: true };
      });
    },
    commit(id) {
      return guarded(() => {
        if (!int(id, 1)) return refusal('offer_unavailable');
        const duplicate = rows.find((row) => row.id === id);
        if (duplicate) return { ok: true, receipt: duplicate, duplicate: true };
        if (!pending || pending.id !== id) return refusal(id < next ? 'offer_expired' : 'offer_unavailable');
        const receipt = pending;
        pending = null;
        if (known?.(receipt.npcId) !== true) return refusal('unknown_resident');
        if (authorize && authorize(receipt) !== true) return refusal('transfer_not_authorized');
        const current = readBalances?.(receipt.npcId);
        if (!balance(current)) return refusal('invalid_balance');
        if (!same(current, receipt.before)) return refusal('balance_changed');
        const history = [...rows, receipt].slice(-MAX_TRANSFER_RECEIPTS);
        if (settle?.(receipt, makeSnapshot(history)) !== true) return refusal('settlement_refused');
        rows = history;
        return { ok: true, receipt, duplicate: false };
      });
    },
    lookup(id) {
      if (invalid || !int(id, 1, MAX - 1)) return { state: 'unavailable' };
      const receipt = rows.find(row => row.id === id);
      if (receipt) return { state: 'committed', receipt };
      if (pending?.id === id) return { state: 'prepared' };
      // A missing receipt can be an unconfirmed offer, a different save, or
      // older than the bounded history. Its balance must never be guessed.
      return { state: 'not_found' };
    },
    snapshot() { return invalid ? saved : makeSnapshot(); },
  });
}

export function validateFictionalCreditTransfers(saved, known = () => true) {
  return saved?.version === 1 && Object.keys(saved).sort().join(',') === 'next,rows,version' &&
    int(saved.next,1) && Array.isArray(saved.rows) && saved.rows.length <= MAX_TRANSFER_RECEIPTS &&
    saved.rows.every((row,i) => Object.keys(row??{}).sort().join(',') === 'after,amount,before,direction,id,minute,npcId,reason,resource' &&
      row.resource === 'credits' && typeof row.reason === 'string' && ['cadeau de Cindy','coup de main'].includes(row.reason) &&
      record(row) && known(row.npcId) && row.id < saved.next && (i===0 || saved.rows[i-1].id < row.id) &&
      Object.keys(row.before).sort().join(',')==='npc,player' && Object.keys(row.after).sort().join(',')==='npc,player' &&
      row.before.player<=9999 && row.after.player<=9999 && row.before.npc<=1e7 && row.after.npc<=1e7);
}
