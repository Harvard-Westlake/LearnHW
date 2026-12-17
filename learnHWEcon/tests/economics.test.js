import test from 'node:test';
import assert from 'node:assert/strict';
import {companies,curveConfirmation,structures,curveKeys,curveKeysFor,diagnosisFeedback,axisLabels,axesComplete,validateAxisLabel,alignGraph,fitLine,fitATC,validateCurve,validateGraph,graphGeometry,validatePoint,validateShade,blankCase,parseProgress} from '../src/economics.js';
const sketches=[
 {demandUpper:[[0,100],[8,76]],demandLower:[[8,76],[12,44]],mrUpper:[[0,100],[8,52]],mrLower:[[8,12],[10,-20]],mc:[[0,20],[12,44]],atc:[[4,47],[8,36],[12,40]]},
 {demandUpper:[[0,90],[6,72]],demandLower:[[6,72],[12,36]],mrUpper:[[0,90],[6,54]],mrLower:[[6,36],[10,-12]],mc:[[0,24],[10,54]],atc:[[2,50],[4,36],[9,48]]},
 {demandUpper:[[0,80],[10,60]],demandLower:[[10,60],[14,36]],mrUpper:[[0,80],[10,40]],mrLower:[[10,0],[12,-24]],mc:[[0,10],[12,34]],atc:[[6,48],[10,30],[14,35]]}
];
const clone=x=>structuredClone(x);
const correctAxes={vertical:'dollars',horizontal:'quantity'};
test('eight cases cover each of four market structures twice',()=>{
 assert.equal(companies.length,8);
 for(const structure of structures)assert.equal(companies.filter(c=>c.structure===structure.id).length,2);
 assert.equal(new Set(companies.map(c=>c.id)).size,8);assert.equal(companies[1].id,'usps');assert.equal(companies[1].structure,'monopoly');assert.equal(companies[0].structure,'oligopoly');assert.equal(structures.length,4);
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
 const c=clone(sketches[0]);c.mrUpper=[[0,80],[8,32]];assert.match(validateGraph(c),/closer/);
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
  const g=graphGeometry(curves),s={...blankCase(),axes:{...correctAxes},stage:4,choice:'oligopoly',curves,output:g.output,price:g.kink,shade:[[0,g.cost],[g.quantity,g.price]],solved:true};
  for(const version of [2,3,4]){
   const data={version,current:'coca-cola',cases:{'coca-cola':s}},restored=parseProgress(JSON.stringify(data));
   assert.deepEqual(restored,{...data,version:4});
  }
 }
});
test('corrupt state and inconsistent geometry cannot unlock completion',()=>{
 for(const raw of [null,'broken','null','{}','{"version":1}'])assert.deepEqual(parseProgress(raw),{version:4,current:null,cases:{}});
 const bad=clone(sketches[0]);bad.mc=[[0,90],[12,110]];
 const restored=parseProgress(JSON.stringify({version:3,current:'coca-cola',cases:{'coca-cola':{...blankCase(),stage:4,choice:'oligopoly',curves:bad,solved:true}}}));
 assert.equal(restored.cases['coca-cola'].stage,1);assert.equal(restored.cases['coca-cola'].solved,false);
});

const monopolies=[
 {demand:[[0,100],[12,28]],mr:[[0,100],[10,-20]],mc:[[0,16],[12,40]],atc:[[1,50],[4,24],[10,32]]},
 {demand:[[0,90],[12,42]],mr:[[0,90],[10,10]],mc:[[0,18],[12,42]],atc:[[2,45],[5,28],[12,36]]}
];
test('monopoly uses continuous demand and MR, with output at MR = MC',()=>{
 assert.deepEqual(curveKeysFor('monopoly'),['demand','mr','mc','atc']);
 for(const c of monopolies){
  assert.equal(validateGraph(c,true,'monopoly'),null);
  const g=graphGeometry(c,'monopoly');
  assert.equal(g.gap,null);assert.equal(g.kink,null);
  assert.ok(Math.abs(g.lines.mr.value(g.quantity)-g.lines.mc.value(g.quantity))<1e-8);
  assert.equal(g.price,g.lines.demand.value(g.quantity));
  assert.ok(g.price>g.output[1]);
  assert.ok(validateShade([[0,g.cost],g.pricePoint],c,'monopoly'));
 }
 assert.notEqual(graphGeometry(monopolies[0],'monopoly').quantity,graphGeometry(monopolies[1],'monopoly').quantity);
});
test('monopoly feedback checks MR slope, MC/ATC and an interior MR/MC intersection',()=>{
 const c=clone(monopolies[0]);c.mr=c.demand;assert.match(validateGraph(c,true,'monopoly'),/too flat/);
 const d=clone(monopolies[0]);d.atc=[[1,75],[4,50],[10,62]];assert.match(validateGraph(d,true,'monopoly'),/lowest point/);
 const outside=clone(monopolies[0]);outside.mc=[[0,105],[12,109]];delete outside.atc;assert.match(validateGraph(outside,false,'monopoly'),/intersects MR inside/);
 assert.match(validateGraph(sketches[0],true,'monopoly'),/this market structure/);
});
test('USPS clues and feedback stay scoped to ordinary letters',()=>{
 const usps=companies.find(c=>c.id==='usps');assert.match(usps.focus,/stamped-letter/);assert.doesNotMatch(usps.story,/monopoly/i);
 for(const choice of ['pure-competition','monopolistic-competition','oligopoly']){const feedback=diagnosisFeedback(usps,choice);assert.match(feedback,/correct market structure/);assert.doesNotMatch(feedback,/cola/i);}
});
test('each company keeps its own graph and stage across saves',()=>{
 const coke=sketches[0],postal=monopolies[0],cases={};
 for(const [id,c,kind] of [['coca-cola',coke,'oligopoly'],['usps',postal,'monopoly']]){const g=graphGeometry(c,kind);cases[id]={...blankCase(),axes:{...correctAxes},stage:4,choice:kind,curves:c,output:g.output,price:g.pricePoint,shade:[[0,g.cost],g.pricePoint],solved:true};}
 const saved={version:4,current:'usps',cases};assert.deepEqual(parseProgress(JSON.stringify(saved)),saved);
});

const competitive={demand:[[0,60],[14,60]],mr:[[2,60],[12,60]],mc:[[0,20],[12,68]],atc:[[3,58],[6,44],[12,50]]};
test('pure competition has horizontal coincident D = MR and output where MC reaches price',()=>{
 assert.equal(validateGraph(competitive,true,'pure-competition'),null);
 const g=graphGeometry(competitive,'pure-competition');assert.equal(g.gap,null);assert.equal(g.kink,null);
 assert.equal(g.quantity,10);assert.equal(g.output[1],g.price);assert.ok(g.price>g.cost);
 assert.ok(validateShade([[0,g.cost],g.pricePoint],competitive,'pure-competition'));
 const slope=clone(competitive);slope.demand=[[0,90],[14,40]];assert.match(validateGraph(slope,true,'pure-competition'),/horizontal/);
 const offset=clone(competitive);offset.mr=[[0,45],[12,45]];assert.match(validateGraph(offset,true,'pure-competition'),/same market price/);
});
test('monopolistic competition supports the standard short-run differentiated-firm graph',()=>{
 for(const c of monopolies){
  assert.equal(validateGraph(c,true,'monopolistic-competition'),null);
  const g=graphGeometry(c,'monopolistic-competition');assert.equal(g.gap,null);assert.equal(g.price,g.lines.demand.value(g.quantity));assert.ok(g.price>g.lines.mr.value(g.quantity));
 }
 assert.match(validateGraph(competitive,true,'monopolistic-competition'),/downward/);
});
test('every case has its own scoped clues and wrong-answer feedback',()=>{
 for(const c of companies){
  assert.ok(c.story.length>100);assert.ok(c.focus);assert.ok(c.modelNote);
  assert.doesNotMatch(c.story,/pure competition|monopolistic competition|oligopoly|monopoly/i);
  for(const choice of structures.filter(x=>x.id!==c.structure))assert.match(diagnosisFeedback(c,choice.id),/correct market structure/);
 }
 for(const c of companies.filter(x=>x.structure==='pure-competition'))assert.match(c.focus,/Stylized teaching scenario: an individual/);
});
test('all eight cases persist independently, including normal profit in pure competition',()=>{
 const cases={};for(const c of companies){
  const curves=c.structure==='oligopoly'?sketches[0]:c.structure==='pure-competition'?competitive:monopolies[0],g=graphGeometry(curves,c.structure);
  cases[c.id]={...blankCase(),axes:{...correctAxes},stage:4,choice:c.structure,curves,output:g.output,price:g.pricePoint,shade:[[0,g.cost],g.pricePoint],solved:true};
 }
 const data={version:4,current:'starbucks',cases};assert.deepEqual(parseProgress(JSON.stringify(data)),data);
 const normal=clone(competitive);normal.demand=[[0,44],[14,44]];normal.mr=[[2,44],[12,44]];const g=graphGeometry(normal,'pure-competition');
 assert.equal(validateGraph(normal,true,'pure-competition'),null);assert.equal(g.outcome,'normal');
});

test('approximate MR sketches pass, while clearly wrong relationships still fail',()=>{
 for(const points of [[[0,100],[10,-8]],[[0,100],[8,-5.6]],[[0,104],[10,-16]],[[0,101.4],[10,-22.6]],[[2,80],[9,3]]]){
  const c=clone(monopolies[0]);c.mr=points;
  assert.equal(validateGraph(c,false,'monopoly'),null);
  const aligned=alignGraph(c,'monopoly');
  assert.equal(fitLine(aligned.mr).intercept,fitLine(c.demand).intercept);
  assert.ok(Math.abs(fitLine(aligned.mr).slope-2*fitLine(c.demand).slope)<1e-9);
 }
 const c=clone(monopolies[0]);
 c.mr=[[0,100],[10,40]];assert.match(validateGraph(c,false,'monopoly'),/too flat/);
 c.mr=[[0,100],[10,-60]];assert.match(validateGraph(c,false,'monopoly'),/too steep/);
 c.mr=[[0,70],[10,-50]];assert.match(validateGraph(c,false,'monopoly'),/closer/);
 const oligopoly=clone(sketches[1]);oligopoly.mrLower=[[6,40],[10,-8]];
 assert.equal(validateGraph(oligopoly),null);
 oligopoly.mrLower=[[6,30],[10,-10]];
 assert.equal(validateGraph(oligopoly),null);
 const pure=clone(competitive);pure.mr=[[2,63],[12,61]];
 assert.equal(validateGraph(pure,false,'pure-competition'),null);
});
test('each accepted curve has a short explanation tied to its company',()=>{
 for(const company of companies)for(const key of curveKeysFor(company.structure)){
  const text=curveConfirmation(company,key);
  assert.match(text,/looks right/);
  assert.ok(text.includes(company.name),text);
  assert.ok(!text.includes('undefined'));
 }
});
test('close correct sketches are aligned to exact MR geometry without changing demand',()=>{
 const c=clone(monopolies[0]);c.mr=[[0,100.8],[10,-19.2]];
 assert.equal(validateGraph(c,false,'monopoly'),null);
 const aligned=alignGraph(c,'monopoly'),d=fitLine(aligned.demand),mr=fitLine(aligned.mr);
 assert.deepEqual(aligned.demand,c.demand);assert.equal(mr.intercept,d.intercept);assert.equal(mr.slope,2*d.slope);
 assert.ok(Math.abs(-mr.intercept/mr.slope-(-d.intercept/d.slope)/2)<1e-10);
 const oligo=alignGraph(sketches[1],'oligopoly');
 for(const [dKey,mKey] of [['demandUpper','mrUpper'],['demandLower','mrLower']])assert.equal(fitLine(oligo[mKey]).slope,2*fitLine(oligo[dKey]).slope);
 const pure=alignGraph(competitive,'pure-competition');assert.equal(fitLine(pure.demand).slope,0);assert.equal(fitLine(pure.mr).slope,0);assert.equal(pure.demand[0][1],pure.mr[0][1]);
});
test('axes require dollar values vertically and quantity horizontally',()=>{
 assert.match(axisLabels.dollars,/\$/);assert.match(axisLabels.quantity,/Q/);
 assert.equal(validateAxisLabel('vertical','dollars'),null);assert.equal(validateAxisLabel('horizontal','quantity'),null);
 assert.match(validateAxisLabel('vertical','quantity'),/vertical.*dollars/);
 assert.match(validateAxisLabel('horizontal','dollars'),/horizontal.*quantity/);
 assert.match(validateAxisLabel('vertical','time'),/not time/);
 assert.equal(axesComplete(blankCase().axes),false);assert.equal(axesComplete(correctAxes),true);
});
test('unlabeled current-version graphs cannot complete, and partial labels persist',()=>{
 const curves=monopolies[0],g=graphGeometry(curves,'monopoly');
 const s={...blankCase(),stage:4,choice:'monopoly',curves,output:g.output,price:g.pricePoint,shade:[[0,g.cost],g.pricePoint],solved:true};
 let restored=parseProgress(JSON.stringify({version:4,current:'usps',cases:{usps:s}})).cases.usps;
 assert.equal(restored.stage,1);assert.equal(restored.solved,false);assert.deepEqual(restored.axes,blankCase().axes);
 s.axes.vertical='dollars';restored=parseProgress(JSON.stringify({version:4,current:'usps',cases:{usps:s}})).cases.usps;
 assert.deepEqual(restored.axes,{vertical:'dollars',horizontal:null});assert.equal(restored.stage,1);
});
test('legacy work retains completion and current approximate MR is tidied safely',()=>{
 const curves=clone(monopolies[0]);curves.mr=[[0,100],[10,-8]];const g=graphGeometry(curves,'monopoly');
 const s={...blankCase(),stage:4,choice:'monopoly',curves,output:g.output,price:g.pricePoint,shade:[[0,g.cost],g.pricePoint],solved:true};
 const migrated=parseProgress(JSON.stringify({version:3,current:'usps',cases:{usps:s}})).cases.usps;
 assert.equal(migrated.solved,true);assert.deepEqual(migrated.axes,correctAxes);
 assert.equal(fitLine(migrated.curves.mr).slope,2*fitLine(migrated.curves.demand).slope);
 assert.deepEqual(migrated.output,graphGeometry(migrated.curves,'monopoly').output);
 const current=parseProgress(JSON.stringify({version:4,current:'usps',cases:{usps:{...s,axes:correctAxes}}})).cases.usps;
 assert.equal(current.solved,false);assert.equal(fitLine(current.curves.mr).slope,2*fitLine(current.curves.demand).slope);
});
