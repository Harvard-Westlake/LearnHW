import test from 'node:test';
import assert from 'node:assert/strict';
import {companies,structures,curveKeys,fitLine,fitATC,validateCurve,validateGraph,graphGeometry,validatePoint,validateShade,blankCase,parseProgress} from '../src/economics.js';
const sketches=[
 {demandUpper:[[0,100],[8,76]],demandLower:[[8,76],[12,44]],mrUpper:[[0,100],[8,52]],mrLower:[[8,12],[10,-20]],mc:[[0,20],[12,44]],atc:[[4,47],[8,36],[12,40]]},
 {demandUpper:[[0,90],[6,72]],demandLower:[[6,72],[12,36]],mrUpper:[[0,90],[6,54]],mrLower:[[6,36],[10,-12]],mc:[[0,24],[10,54]],atc:[[2,50],[4,36],[9,48]]},
 {demandUpper:[[0,80],[10,60]],demandLower:[[10,60],[14,36]],mrUpper:[[0,80],[10,40]],mrLower:[[10,0],[12,-24]],mc:[[0,10],[12,34]],atc:[[6,48],[10,30],[14,35]]}
];
const clone=x=>structuredClone(x);
test('Coca-Cola and four diagnoses remain available',()=>{
 assert.equal(companies.length,1);assert.equal(companies[0].structure,'oligopoly');assert.equal(structures.length,4);
 assert.doesNotMatch(companies[0].story,/oligopoly|monopoly|competition/i);
});
test('different correct graph positions, scales and minima all pass',()=>{
 for(const curves of sketches){
  assert.equal(validateGraph(curves,true),null);
  for(const key of curveKeys)assert.equal(validateCurve(key,curves[key],curves),null);
  const g=graphGeometry(curves);assert.ok(g.output[1]>g.gap[0]&&g.output[1]<g.gap[1]);
  assert.ok(validatePoint(g.kink,g.kink));assert.ok(validateShade([[0,g.cost],[g.quantity,g.price]],curves));
 }
 const rescaled=Object.fromEntries(Object.entries(sketches[0]).map(([key,points])=>[key,points.map(([x,y])=>[x*.8,y*.7+7])]));
 assert.equal(validateGraph(rescaled,true),null);
 assert.notEqual(graphGeometry(sketches[0]).quantity,graphGeometry(sketches[1]).quantity);
 assert.notEqual(graphGeometry(sketches[1]).atc.minimum[0],graphGeometry(sketches[1]).quantity);
});
test('continuous demand joins at the actual kink, with a steeper lower arm',()=>{
 const c=clone(sketches[0]);c.demandLower=[[10,76],[14,44]];assert.match(validateGraph(c),/same kink/);
 c.demandLower=[[8,76],[12,72]];assert.match(validateGraph(c),/steeper/);
});
test('MR must match its own demand intercept and twice its slope',()=>{
 const c=clone(sketches[0]);c.mrUpper=[[0,80],[8,32]];assert.match(validateGraph(c),/intercept/);
 c.mrUpper=[[0,100],[8,76]];assert.match(validateGraph(c),/too flat/);
 c.mrUpper=[[0,100],[8,20]];assert.match(validateGraph(c),/too steep/);
 for(const curves of sketches){const d=fitLine(curves.demandUpper),mr=fitLine(curves.mrUpper);assert.ok(Math.abs(-mr.intercept/mr.slope-(-d.intercept/d.slope)/2)<1e-8);}
});
test('MC must cross the ATC minimum and pass through the MR gap',()=>{
 const c=clone(sketches[0]);c.atc=[[4,70],[8,60],[12,72]];assert.match(validateGraph(c),/lowest point/);
 delete c.atc;c.mc=[[0,80],[12,104]];assert.match(validateGraph(c),/MR gap/);
 const bad=clone(sketches[0]);bad.atc=[[4,47],[8,36],[12,90]];assert.match(validateGraph(bad),/rising ATC/);
});
test('local shape validation and arbitrary drawing order',()=>{
 assert.match(validateCurve('mc',[[0,40],[8,20]]),/upward/);
 assert.match(validateCurve('atc',[[2,20],[8,40],[14,20]]),/U-shaped/);
 assert.match(validateCurve('mrUpper',[[4,40],[4,20]]),/too close/);
 const c=sketches[1];let drawing={};for(const key of [...curveKeys].reverse()){assert.equal(validateCurve(key,c[key],drawing),null);drawing[key]=c[key];}
});
test('user geometry drives points and shading; revenue and MR-gap rectangles are rejected',()=>{
 for(const c of sketches){const g=graphGeometry(c);
  assert.equal(validatePoint(g.output,g.kink),false);
  assert.ok(validateShade([[g.quantity,g.price],[0,g.cost]],c));
  assert.equal(validateShade([[0,0],[g.quantity,g.price]],c),false);
  assert.equal(validateShade([[0,g.gap[0]],[g.quantity,g.gap[1]]],c),false);
 }
 assert.equal(validateShade(null,{}),false);
});
test('profit, loss and normal profit follow the drawn cost curve',()=>{
 const loss=clone(sketches[0]);loss.atc=[[7,110],[12,44],[15,48]];assert.equal(validateGraph(loss,true),null);assert.equal(graphGeometry(loss).outcome,'loss');
 const normal=clone(sketches[0]);normal.atc=[[7,94],[12,44],[15,48]];assert.equal(validateGraph(normal,true),null);assert.equal(graphGeometry(normal).outcome,'normal');
 assert.equal(graphGeometry(sketches[0]).outcome,'profit');
});
test('the rendered ATC has its minimum at the student’s middle point',()=>{
 const atc=fitATC([[2,50],[4,36],[9,48]]);assert.equal(atc.value(4),36);assert.ok(atc.value(3)>36&&atc.value(5)>36);
 for(const curves of sketches){const g=graphGeometry(curves),minimum=g.atc.minimum[0];for(let q=.5;q<=16;q+=.25){if(q<minimum)assert.ok(g.lines.mc.value(q)<g.atc.value(q));else if(q>minimum)assert.ok(g.lines.mc.value(q)>g.atc.value(q));}}
});
test('saved user graphs and earlier saved graphs retain validated progress',()=>{
 for(const curves of sketches){
  const g=graphGeometry(curves),s={...blankCase(),stage:4,choice:'oligopoly',curves,output:g.output,price:g.kink,shade:[[0,g.cost],[g.quantity,g.price]],solved:true};
  for(const version of [2,3]){
   const data={version,current:'coca-cola',cases:{'coca-cola':s}},restored=parseProgress(JSON.stringify(data));
   assert.deepEqual(restored,{...data,version:3});
  }
 }
});
test('corrupt state and inconsistent geometry cannot unlock completion',()=>{
 for(const raw of [null,'broken','null','{}','{"version":1}'])assert.deepEqual(parseProgress(raw),{version:3,current:null,cases:{}});
 const bad=clone(sketches[0]);bad.mc=[[0,90],[12,110]];
 const restored=parseProgress(JSON.stringify({version:3,current:'coca-cola',cases:{'coca-cola':{...blankCase(),stage:4,choice:'oligopoly',curves:bad,solved:true}}}));
 assert.equal(restored.cases['coca-cola'].stage,1);assert.equal(restored.cases['coca-cola'].solved,false);
});
