import test from 'node:test';
import assert from 'node:assert/strict';
import {characters} from '../characters.mjs';
import {RESIDENT_CIVIC_CONTRIBUTIONS as roles} from '../public/resident-civic-contributions.js';
test('every existing resident has a civic purpose, beneficiary and a concrete proof requirement',()=>{
 assert.equal(Object.keys(roles).length,50);
 const fields=['sector','label','recipient','proof'];
 for(const n of characters) for(const f of fields)assert.ok(roles[n.id]?.[f]?.length>=5,n.name+' '+f);
 assert.equal(new Set(Object.values(roles).map(r=>r.label)).size,50);
 assert.ok(new Set(Object.values(roles).map(r=>r.sector)).size>=8);
});
