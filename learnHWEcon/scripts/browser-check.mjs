import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {curveKeys,curveKeysFor,graphGeometry,validateGraph} from '../src/economics.js';
const browser=await chromium.launch({channel:'chrome',headless:true});
const groups={demandUpper:'demand',demandLower:'demand',mrUpper:'mr',mrLower:'mr',mc:'mc',atc:'atc'};
const sketches=[
 {demandUpper:[[0,100],[8,76]],demandLower:[[8,76],[12,44]],mrUpper:[[0,100],[8,52]],mrLower:[[8,12],[10,-20]],mc:[[0,20],[12,44]],atc:[[4,47],[8,36],[12,40]]},
 {demandUpper:[[0,90],[6,72]],demandLower:[[6,72],[12,36]],mrUpper:[[0,90],[6,54]],mrLower:[[6,36],[10,-12]],mc:[[0,24],[10,54]],atc:[[2,50],[4,36],[9,48]]},
 {demandUpper:[[0,80],[10,60]],demandLower:[[10,60],[14,36]],mrUpper:[[0,80],[10,40]],mrLower:[[10,0],[12,-24]],mc:[[0,10],[12,34]],atc:[[6,48],[10,30],[14,35]]}
];
try{
 for(const [index,curves] of sketches.entries()){
  const mobile=index===2,context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:1050},hasTouch:mobile,isMobile:mobile});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const tap=async(x,y)=>{
   await page.locator('#graph').scrollIntoViewIfNeeded();
   const screen=await page.locator('#graph').evaluate((svg,[x,y])=>{const p=svg.createSVGPoint();p.x=62+x*33;p.y=330-y*2.6;const t=p.matrixTransform(svg.getScreenCTM());return{x:t.x,y:t.y};},[x,y]);
   if(mobile)await page.touchscreen.tap(screen.x,screen.y);else await page.mouse.click(screen.x,screen.y);
  };
  const choose=async key=>{await page.locator(`[data-tool="${groups[key]}"]`).click();if(key.startsWith('demand')||key.startsWith('mr'))await page.locator(`[data-segment="${key}"]`).click();};
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('learnhw-market-structures-v2')).cases['coca-cola']);
  const checkNoCoordinates=async()=>{
   assert.equal(await page.locator('input, select, table, .guide-point, .case-reference').count(),0);
   for(const text of await page.locator('#graph text').allTextContents())assert.doesNotMatch(text,/\d/);
   assert.doesNotMatch(await page.locator('.graph-readout').innerText(),/\d/);
  };
  await page.goto('http://127.0.0.1:5173');await page.locator('[data-company="coca-cola"]').click();
  assert.equal(await page.locator('.graph-panel').count(),0);
  await page.locator('[data-choice="monopoly"]').click();assert.match(await page.locator('#feedback').innerText(),/correct market structure/);
  await page.locator('[data-choice="oligopoly"]').click();await checkNoCoordinates();
  await choose('mc');await tap(...curves.mc[0]);assert.equal(await page.locator('.point-progress .placed').count(),1);
  if(!mobile){await page.locator('#graph').hover();assert.ok((await page.locator('#drawing-preview').getAttribute('d')).length>0);}
  await page.getByRole('button',{name:'Undo point',exact:true}).click();assert.equal(await page.locator('.point-progress .placed').count(),0);
  await choose('demandUpper');await tap(0,30);await tap(8,90);assert.match(await page.locator('#feedback').innerText(),/downward/);
  for(const key of curveKeys){
   await choose(key);
   if(key==='mrUpper'){
    for(const point of curves.demandUpper)await tap(...point);
    assert.match(await page.locator('#feedback').innerText(),/too flat/);
   }
   for(const point of curves[key])await tap(...point);
   assert.ok((await saved()).curves[key],`${key} should be accepted in sketch ${index}`);
   if(key==='demandUpper'){await page.reload();assert.ok((await saved()).curves.demandUpper);}
  }
  assert.match(await page.locator('#feedback').innerText(),/Curves complete/);
  const s=await saved(),g=graphGeometry(s.curves);assert.equal(validateGraph(s.curves,true),null);
  // The actual stored/rendered drawing follows the student's shape, rather than a hidden template.
  assert.ok(Math.abs(g.quantity-curves.demandUpper[1][0])<.1);
  await page.reload();await tap(...g.kink);assert.match(await page.locator('#feedback').innerText(),/Try again/);
  await tap(...g.output);await tap(...g.output);assert.match(await page.locator('#feedback').innerText(),/Read price/);
  await tap(...g.kink);await page.reload();
  await tap(0,0);await tap(...g.kink);assert.match(await page.locator('#feedback').innerText(),/your price and ATC/);
  await tap(0,g.cost);await tap(...g.kink);
  assert.ok(await page.getByText('You connected the clues.').isVisible());
  await page.reload();assert.ok(await page.getByText('You connected the clues.').isVisible());
  for(const text of await page.locator('#graph text').allTextContents())assert.doesNotMatch(text,/\d/);
  assert.doesNotMatch(await page.locator('.result').innerText(),/\d/);
  assert.equal(await page.locator('.result-area').count(),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`/tmp/qualitative-graph-${index}.png`,fullPage:true});
  await page.locator('[data-action="reset"]').click();await page.getByRole('button',{name:'Keep my work'}).click();assert.ok(await page.getByText('You connected the clues.').isVisible());
  await page.locator('[data-action="reset"]').click();await page.getByRole('button',{name:'Restart case',exact:true}).click();assert.equal(await page.locator('#graph').count(),0);
  if(index===0){
   // Earlier exact-point saves are migrated without losing the user's work.
   await page.evaluate(old=>localStorage.setItem('learnhw-market-structures-v2',JSON.stringify({version:2,current:'coca-cola',cases:{'coca-cola':old}})),{...s,stage:4,output:g.output,price:g.kink,shade:[[0,g.cost],g.kink],solved:true});
   await page.reload();assert.ok(await page.getByText('You connected the clues.').isVisible());
   // A qualitatively valid zero-profit sketch completes without a fake rectangle.
   const normal=structuredClone(sketches[0]);normal.atc=[[7,94],[12,44],[15,48]];
   const ng=graphGeometry(normal);
   await page.evaluate(c=>localStorage.setItem('learnhw-market-structures-v2',JSON.stringify(c)),{version:3,current:'coca-cola',cases:{'coca-cola':{stage:3,choice:'oligopoly',curves:normal,output:ng.output,price:ng.kink,shade:null,solved:false}}});
   await page.reload();await page.getByRole('button',{name:'No economic profit',exact:true}).click();assert.match(await page.locator('.result').innerText(),/profit is zero/);
  }
  await page.evaluate(()=>localStorage.setItem('learnhw-market-structures-v2','broken'));await page.reload();assert.ok(await page.getByText('What’s the story behind the market?').isVisible());
  assert.deepEqual(errors,[]);await context.close();
 }
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:1050},hasTouch:mobile,isMobile:mobile});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const tap=async(x,y)=>{
   await page.locator('#graph').scrollIntoViewIfNeeded();
   const screen=await page.locator('#graph').evaluate((svg,[x,y])=>{const p=svg.createSVGPoint();p.x=62+x*33;p.y=330-y*2.6;const t=p.matrixTransform(svg.getScreenCTM());return{x:t.x,y:t.y};},[x,y]);
   if(mobile)await page.touchscreen.tap(screen.x,screen.y);else await page.mouse.click(screen.x,screen.y);
  };
  await page.goto('http://127.0.0.1:5173');assert.equal(await page.locator('[data-company]').count(),2);
  // Leave an oligopoly graph in progress before opening the new case.
  await page.locator('[data-company="coca-cola"]').click();await page.locator('[data-choice="oligopoly"]').click();
  await tap(0,90);await tap(6,72);
  await page.locator('[data-company="usps"]').click();
  assert.equal(await page.locator('#graph').count(),0);assert.match(await page.locator('.story').innerText(),/USPS/);
  for(const choice of ['pure-competition','monopolistic-competition','oligopoly']){
   await page.locator(`[data-choice="${choice}"]`).click();assert.match(await page.locator('#feedback').innerText(),/correct market structure/);assert.doesNotMatch(await page.locator('#feedback').innerText(),/cola/i);
  }
  await page.locator('[data-choice="monopoly"]').click();
  assert.match(await page.locator('.diagnosis h3').innerText(),/Monopoly/);
  assert.equal(await page.locator('[data-segment]').count(),0);assert.equal(await page.locator('[data-tool]').count(),4);
  assert.match(await page.locator('.model-caption').innerText(),/actual regulated USPS pricing/);
  const curves={demand:[[0,100],[12,28]],mr:[[0,100],[10,-20]],mc:[[0,16],[12,40]],atc:[[1,50],[4,24],[10,32]]};
  for(const key of curveKeysFor('monopoly')){
   await page.locator(`[data-tool="${key}"]`).click();
   if(key==='mr'){
    for(const p of curves.demand)await tap(...p);assert.match(await page.locator('#feedback').innerText(),/too flat/);
   }
   for(const p of curves[key])await tap(...p);
   await page.reload();
  }
  assert.ok(await page.getByText('Find output. Then read price.').isVisible());
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('learnhw-market-structures-v2')).cases.usps);
  const g=graphGeometry(saved.curves,'monopoly');assert.equal(g.gap,null);assert.equal(validateGraph(saved.curves,true,'monopoly'),null);
  await tap(...g.pricePoint);assert.match(await page.locator('#feedback').innerText(),/MR intersects MC/);
  await tap(...g.output);await tap(...g.pricePoint);await tap(0,g.cost);await tap(...g.pricePoint);
  assert.ok(await page.getByText('You connected the clues.').isVisible());
  assert.doesNotMatch(await page.locator('.result').innerText(),/kink|MR gap/);
  for(const text of await page.locator('#graph text').allTextContents())assert.doesNotMatch(text,/\d/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`/tmp/usps-monopoly-${mobile?'mobile':'desktop'}.png`,fullPage:true});
  await page.locator('[data-company="coca-cola"]').click();assert.ok(await page.locator('[data-curve="demandUpper"]').isVisible());assert.ok(await page.locator('[data-segment]').count()>0);
  await page.locator('[data-company="usps"]').click();await page.reload();assert.ok(await page.getByText('You connected the clues.').isVisible());
  assert.match(await page.locator('#overall').innerText(),/1 \/ 2/);
  await page.locator('[data-action="reset"]').click();assert.match(await page.locator('#reset-dialog h2').innerText(),/USPS/);
  await page.getByRole('button',{name:'Restart case',exact:true}).click();assert.equal(await page.locator('#graph').count(),0);
  await page.locator('[data-company="coca-cola"]').click();assert.ok(await page.locator('[data-curve="demandUpper"]').isVisible());
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: Coca-Cola regression, qualitative monopoly drawing on desktop and phone, diagnosis feedback, MR/MC output, per-company saved graphs, switching, resets, and unnumbered axes.');
}finally{await browser.close();}
