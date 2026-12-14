import test from 'node:test';
import assert from 'node:assert/strict';
import {cantineIngredientProgress} from '../public/city-equipment.js';
const start={actor:'alba',ingredient:'fruit-toit',at:20,decided:null,lot:null,phase:'requested'};
const correct={...start,phase:'received',decided:25,lot:'fruit-toit:35:1'};
const lot={id:correct.lot,receivedAt:35,preparedAt:null,servedAt:null};
test('le suivi montre la vraie provenance sans prendre un accord pour une remise',()=>{
 assert.equal(cantineIngredientProgress(null),null);
 assert.equal(cantineIngredientProgress({...start,actor:'nami'}),null);
 assert.deepEqual(cantineIngredientProgress(start),{requester:'alba',kind:'roof',stage:'source'});
 assert.deepEqual(cantineIngredientProgress({...start,phase:'allowed',decided:25}),{requester:'alba',kind:'roof',stage:'handoff'});
 assert.equal(cantineIngredientProgress({...start,ingredient:'aliment-inconnu'}).kind,'unknown');
});
test('le suivi relie uniquement le bon lot et ne déduit pas une vente d’une remise',()=>{
 assert.equal(cantineIngredientProgress(correct,[{...lot,id:'fruit-toit:36:1',preparedAt:50,servedAt:51}]).stage,'history');
 assert.equal(cantineIngredientProgress(correct,[lot]).stage,'kitchen');
 assert.equal(cantineIngredientProgress(correct,[{...lot,preparedAt:48}]).stage,'ready');
 assert.deepEqual(cantineIngredientProgress(correct,[{...lot,preparedAt:48,servedAt:65}]),{requester:'alba',kind:'roof',stage:'served'});
 assert.equal(cantineIngredientProgress(correct,[{...lot,servedAt:65}]).stage,'kitchen');
});
