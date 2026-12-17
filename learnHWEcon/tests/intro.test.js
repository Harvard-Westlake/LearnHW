import test from 'node:test';
import assert from 'node:assert/strict';
import {customerPositions,introductoryModels} from '../src/intro.js';
const atSeller=(positions,seller)=>positions.filter(p=>p.seller===seller).length;
test('equivalent wheat buyers leave a farm that charges above the market price',()=>{
 assert.equal(atSeller(customerPositions('pure-competition'),'seller-a'),6);
 const higher=customerPositions('pure-competition',1);
 assert.equal(atSeller(higher,'seller-a'),0);assert.equal(atSeller(higher,'seller-b'),3);assert.equal(atSeller(higher,'seller-c'),3);
});
test('café price increases retain some regulars and send others to competing cafés',()=>{
 const raised=customerPositions('monopolistic-competition',1),higher=customerPositions('monopolistic-competition',2);
 assert.equal(atSeller(raised,'seller-a'),3);assert.equal(atSeller(higher,'seller-a'),1);
 assert.ok(atSeller(raised,'seller-b')>0&&atSeller(raised,'seller-c')>0);
});
test('an oligopolist’s price-cut advantage shrinks when rivals match',()=>{
 const baseline=customerPositions('oligopoly'),cut=customerPositions('oligopoly',-1),matched=customerPositions('oligopoly',-1,true);
 assert.ok(atSeller(cut,'seller-a')>atSeller(baseline,'seller-a'));assert.deepEqual(matched,baseline);
 assert.equal(atSeller(customerPositions('oligopoly',1),'seller-a'),0);
});
test('monopoly price increases reduce use without inventing a close rival',()=>{
 const higher=customerPositions('monopoly',1);assert.equal(atSeller(higher,'uses-less'),1);assert.equal(atSeller(higher,'seller-a'),5);
 assert.equal(atSeller(higher,'seller-b')+atSeller(higher,'seller-c'),0);
});
test('every demonstration preserves its illustrated customers and resets to its baseline',()=>{
 for(const model of introductoryModels){for(const level of [0,1,2]){
  const positions=customerPositions(model.id,level);assert.equal(positions.length,6);assert.ok(positions.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
 }
 assert.deepEqual(customerPositions(model.id,0),customerPositions(model.id));}
});
