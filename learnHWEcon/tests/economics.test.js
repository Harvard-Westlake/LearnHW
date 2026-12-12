import test from 'node:test';
import assert from 'node:assert/strict';
import {companies, structures, model, curveKeys, validateCurve, validatePoint, validateShade, blankCase, parseProgress} from '../src/economics.js';
test('only Coca-Cola is available, with four product-market choices and a subtle case paragraph',()=>{
  assert.equal(companies.length,1);assert.equal(companies[0].id,'coca-cola');
  assert.deepEqual(structures.map(s=>s.title),['Pure competition','Monopolistic competition','Monopoly','Oligopoly']);
  assert.equal(companies[0].structure,'oligopoly');
  assert.doesNotMatch(companies[0].story,/oligopoly|monopoly|competition|few major|only seller/i);
  for(const s of structures.filter(s=>s.id!=='oligopoly'))assert.ok(s.feedback);
});
test('kinked demand is continuous at Q*, with an MR discontinuity and MC inside it',()=>{
  const c=model.curves,q=model.quantity;
  assert.equal(c.demandUpper.value(q),model.price);assert.equal(c.demandLower.value(q),model.price);
  assert.equal(c.mrUpper.value(q),model.gap[1]);assert.equal(c.mrLower.value(q),model.gap[0]);
  assert.ok(c.mc.value(q)>model.gap[0]&&c.mc.value(q)<model.gap[1]);
  assert.equal(c.atc.value(q),model.cost);assert.equal((model.price-model.cost)*q,model.profit);
  assert.ok(c.atc.value(4)>c.atc.value(8)&&c.atc.value(12)>c.atc.value(8));
});
test('MR is derived from total revenue on each demand segment; MC and ATC share a total-cost function',()=>{
  const epsilon=.00001;
  for(const [d,m,q] of [['demandUpper','mrUpper',4],['demandLower','mrLower',10]]){
    const total=x=>x*model.curves[d].value(x);
    assert.ok(Math.abs((total(q+epsilon)-total(q-epsilon))/(2*epsilon)-model.curves[m].value(q))<.0001);
  }
  for(const q of [4,8,12]){
    const cost=x=>x*model.curves.atc.value(x);
    assert.ok(Math.abs((cost(q+epsilon)-cost(q-epsilon))/(2*epsilon)-model.curves.mc.value(q))<.0001);
  }
});
test('all curve anchors validate, including reverse order and three-point ATC',()=>{
  for(const key of curveKeys){assert.equal(validateCurve(key,model.curves[key].samples),null);assert.equal(validateCurve(key,[...model.curves[key].samples].reverse()),null);}
  assert.equal(validateCurve('mrLower',[[8,12],[8.5,4]]),null);
  assert.match(validateCurve('atc',[[4,40],[8,40],[12,40]]),/U-shaped/);
});
test('wrong labels, slopes, placements, and segment domains have specific feedback',()=>{
  assert.match(validateCurve('mrp',[]),/input such as labor/);
  assert.match(validateCurve('supply',[]),/individual oligopoly/);
  assert.match(validateCurve('demandUpper',[[0,100],[4,60]]),/aggressive/);
  assert.match(validateCurve('demandUpper',[[0,100],[4,96]]),/gentle/);
  assert.match(validateCurve('mc',[[0,36],[8,20]]),/wrong direction/);
  assert.match(validateCurve('demandUpper',[[0,90],[8,66]]),/wrong place/);
  assert.match(validateCurve('demandUpper',[[8,76],[12,44]]),/segment belongs/);
  assert.match(validateCurve('mc',[[8,36],[8,36]]),/too close/);
});
test('output, price, and profit rectangle are distinct',()=>{
  assert.ok(validatePoint([8,36],[8,36]));assert.equal(validatePoint([8,76],[8,36]),false);
  assert.ok(validateShade([[0,36],[8,76]]));assert.ok(validateShade([[8,76],[0,36]]));
  for(const bad of [[[0,0],[8,76]],[[0,12],[8,52]],[[1,36],[8,76]],null,[[0,NaN],[8,76]]]) assert.equal(validateShade(bad),false);
});
test('completed case, curves, and saved stage round-trip',()=>{
  const s=blankCase();Object.assign(s,{stage:4,choice:'oligopoly',output:[8,36],price:[8,76],shade:[[0,36],[8,76]],solved:true});
  for(const key of curveKeys)s.curves[key]=model.curves[key].samples;
  const data={version:2,current:'coca-cola',cases:{'coca-cola':s}};
  assert.deepEqual(parseProgress(JSON.stringify(data)),data);
});
test('corrupt, previous-version, and invalid saved answers cannot unlock a stage',()=>{
  for(const raw of [null,'broken','null','{}','{"version":1}'])assert.deepEqual(parseProgress(raw),{version:2,current:null,cases:{}});
  const next=parseProgress(JSON.stringify({version:2,current:'unknown',cases:{'coca-cola':{stage:4,choice:'monopoly',curves:{mc:[[null,20],[8,36]]},output:true,price:true,solved:true}}}));
  assert.equal(next.current,null);assert.equal(next.cases['coca-cola'].stage,0);assert.equal(next.cases['coca-cola'].solved,false);
});
