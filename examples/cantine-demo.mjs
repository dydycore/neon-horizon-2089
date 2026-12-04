// Public example: drive the real food-chain module with synthetic inputs.
import assert from 'node:assert/strict';
import {createCityFoodChain, validateCityFoodChain} from '../public/city-food-chain.js';
import {createCityWater} from '../public/city-water.js';

const lotId = 'banane:600:0';
const people = new Set(['iris', 'miko', 'alba', 'tao']);
const known = id => people.has(id);
const garden = [{id: lotId, recipe: 'banane', actor: 'iris', created: 600}];
const water = createCityWater({version: 1, raw: 1, potable: 0, drinks: []});
const events = [];
let cereals = 1, credits = 12, charges = 0, portions = 0;
let minute = 600, position = 'garden', clerk = null;

const options = {
  known,
  harvests: () => garden,
  withdraw: quantity => quantity === 1 && Boolean(garden.shift()),
  findClerk: () => clerk,
  onEvent: event => events.push(event.kind),
  operations: {
    pickCourier: () => 'miko',
    pickCook: () => 'tao',
    hasStaple: () => cereals > 0,
    takeStaple: () => cereals > 0 && --cereals === 0,
    hasWater: () => water.view().potable > 0,
    withWater: commit => water.draw('cantine', commit),
    moved: id => id === 'miko' && position === 'street',
    at: (id, task, source) =>
      (id === 'miko' && task === 'collect' && source === 'jardin' && position === 'garden') ||
      (id === 'miko' && task === 'deliver' && position === 'counter') ||
      (id === 'tao' && task === 'cook' && position === 'counter'),
  },
};
let chain = createCityFoodChain(options);
const tick = at => { minute = at; chain.advance({minute}); };
const time = at => String(Math.floor(at / 60)).padStart(2, '0') + ':' + String(at % 60).padStart(2, '0');
const print = text => console.log(time(minute) + '  ' + text);
const buy = () => chain.purchase({
  id: lotId, minute, clerkId: 'alba',
  settle: () => {
    if (credits < 6) return false;
    credits -= 6; charges++; portions++;
    return true;
  },
});

console.log('NÉON HORIZON 2089 · One delivery, one meal\n');
tick(600);
assert.equal(chain.duty('miko')?.task, 'collect');
tick(601);
assert.equal(chain.transport()?.carrier, 'miko');
assert.equal(garden.length, 0);
print('Miko collects Iris’s fruit at the Garden.');

position = 'street';
tick(602);
const checkpoint = JSON.parse(JSON.stringify(chain.snapshot()));
assert.ok(validateCityFoodChain(checkpoint, known));
chain = createCityFoodChain({...options, saved: checkpoint});
assert.equal(chain.transport()?.carrier, 'miko');
print('Save and reload: the same courier still has the same lot.');

position = 'counter';
tick(603);
tick(604);
assert.equal(chain.menu(minute).shortage, 'intake');
assert.equal(chain.menu(minute).ready, 0);
print('The fruit arrives, but the counter has no receiver. Nothing is served.');

clerk = 'alba';
tick(605);
tick(606);
assert.equal(chain.menu(minute).shortage, 'water');
assert.equal(buy(), null);
assert.equal(credits, 12);
print('Alba receives the fruit. There is no potable water, so the kitchen cannot cook.');

water.advance(606, true);
water.advance(607, true);
for (let at = 607; at <= 625 && !chain.menu(minute).ready; at++) tick(at);
assert.equal(chain.menu(minute).ready, 1);
assert.equal(water.view().potable, 0);
assert.equal(cereals, 0);
print('Water is restored. Tao cooks one bowl using one water unit and one cereal unit.');

assert.ok(buy());
assert.equal(buy(), null);
assert.deepEqual(events, ['dispatch', 'receive', 'prepare', 'serve']);
assert.deepEqual({credits, charges, portions}, {credits: 6, charges: 1, portions: 1});
print('One bowl enters the player’s bag. A repeat purchase does not charge again.');
console.log('\nVerified: one lot, one meal, one charge. No API calls or private assets.');
