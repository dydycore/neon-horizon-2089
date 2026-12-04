import test from 'node:test';
import assert from 'node:assert/strict';
import {createNeighbourAICadence} from '../public/api-budget.js';

test('speech gets the first opportunity and lone thoughts cannot spend every shared request slot',()=>{
 const empty=createNeighbourAICadence({interval:35});
 assert.equal(empty.take(10,{thought:true}),false);
 assert.equal(empty.take(11),true);
 assert.equal(empty.take(35,{thought:true}),false);
 assert.equal(empty.take(80,{thought:true}),true);
 assert.equal(empty.take(115,{thought:true}),false);
 assert.equal(empty.take(116),true);
 assert.equal(empty.take(117),false);
 assert.equal(empty.take(150),false);
 assert.equal(empty.take(151),true);
 assert.equal(empty.take(185,{thought:true}),false);
 assert.equal(empty.take(186,{thought:true}),true);
});

test('if no neighbours are talking, the first solo thought may use the next slot, not an extra slot',()=>{
 const lane=createNeighbourAICadence();
 assert.equal(lane.take(0,{thought:true}),false);
 assert.equal(lane.take(23,{thought:true}),false);
 assert.equal(lane.take(24,{thought:true}),true);
 assert.equal(lane.take(47),false);
 assert.equal(lane.take(48),true);
 assert.equal(lane.preferThought(95),false);
 assert.equal(lane.preferThought(96),true);
 assert.equal(lane.take(96,{thought:true}),true);
 assert.equal(lane.preferThought(96),false);
});
