import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {companies,structures,curveKeysFor,graphGeometry,validateGraph} from '../src/economics.js';
const browser=await chromium.launch({channel:'chrome',headless:true});
const sketches={
 oligopoly:{demandUpper:[[0,90],[6,72]],demandLower:[[6,72],[12,36]],mrUpper:[[0,90],[6,54]],mrLower:[[6,36],[16,-84]],mc:[[0,24],[10,54]],atc:[[2,50],[4,36],[9,48]]},
 monopoly:{demand:[[0,100],[12,28]],mr:[[0,100],[10,-20]],mc:[[0,16],[12,40]],atc:[[1,50],[4,24],[10,32]]},
 'monopolistic-competition':{demand:[[0,90],[12,42]],mr:[[0,90],[10,10]],mc:[[0,18],[12,42]],atc:[[2,45],[5,28],[12,36]]},
 'pure-competition':{demand:[[0,60],[14,60]],mr:[[2,60],[12,60]],mc:[[0,20],[12,68]],atc:[[3,58],[6,44],[12,50]]}
};
const normal={demand:[[0,44],[14,44]],mr:[[2,44],[12,44]],mc:[[0,20],[12,68]],atc:[[3,58],[6,44],[12,50]]};
try{
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:1050},hasTouch:mobile,isMobile:mobile});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const tap=async(x,y)=>{
   await page.locator('#graph').scrollIntoViewIfNeeded();
   const screen=await page.locator('#graph').evaluate((svg,[x,y])=>{const p=svg.createSVGPoint();p.x=62+x*33;p.y=330-y*2.6;const t=p.matrixTransform(svg.getScreenCTM());return{x:t.x,y:t.y};},[x,y]);
   if(mobile)await page.touchscreen.tap(screen.x,screen.y);else await page.mouse.click(screen.x,screen.y);
  };
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('learnhw-market-structures-v2')));
  const choose=async key=>{
   const group=key.startsWith('demand')?'demand':key.startsWith('mr')?'mr':key;
   await page.locator(`[data-tool="${group}"]`).click();
   if(['demandUpper','demandLower','mrUpper','mrLower'].includes(key))await page.locator(`[data-segment="${key}"]`).click();
  };
  await page.goto('http://127.0.0.1:5173');
  assert.ok(await page.getByRole('heading',{name:'Do you want to review, learn, or practice?'}).isVisible());
  assert.equal(await page.locator('.model-introduction').count(),0);
  assert.equal(await page.locator('.start-screen [data-view]').first().getAttribute('data-view'),'practice');
  const startCard=await page.locator('.start-screen [data-view="practice"]').boundingBox();assert.ok(startCard.height>=190);
  await page.screenshot({path:`/tmp/market-start-${mobile?'phone':'desktop'}.png`,fullPage:true});
  await page.getByRole('button',{name:'Practice with companies',exact:true}).click();
  assert.ok(await page.getByRole('heading',{name:'Choose a company',exact:true}).isVisible());
  assert.equal(await page.locator('.start-screen').count(),0);
  await page.getByRole('button',{name:'Learn the four models',exact:true}).click();
  assert.ok(await page.getByText('Learn the four market structures',{exact:true}).isVisible());
  assert.equal(await page.locator('.learning-path [data-view]').count(),2);
  assert.equal(await page.locator('.intro-card').count(),1);
  assert.equal(await page.locator('.model-tab').count(),4);
  assert.equal(await page.evaluate(()=>localStorage.getItem('learnhw-market-structures-v2')),null);
  for(let i=0;i<4;i++){
   await page.locator('.model-tabs').evaluate(node=>node.scrollIntoView({block:'center'}));
   await page.locator(`[data-intro-index="${i}"]`).click();
   assert.equal(await page.locator('.intro-facts > div').count(),3);
   assert.equal(await page.locator('.walking-customer').count(),6);
   assert.equal(await page.locator('#lesson-graph').count(),1);
   assert.ok(await page.locator('.intro-graph-section').evaluate(el=>Boolean(el.querySelector('.example-graph-layout').compareDocumentPosition(el.querySelector('.graph-introduction'))&Node.DOCUMENT_POSITION_FOLLOWING)));
   assert.ok((await page.locator('.graph-introduction').innerText()).split(/\s+/).length<130);
   for(const text of await page.locator('#lesson-graph text').allTextContents())assert.doesNotMatch(text,/\d/);
   const initial=await page.locator('#demo-price').innerText();
   await page.getByRole('button',{name:'Increase price',exact:true}).click();
   assert.notEqual(await page.locator('#demo-price').innerText(),initial);
   assert.ok(await page.locator('.is-walking').count()>0);
   assert.ok(await page.locator('.walking-customer').evaluateAll(nodes=>nodes.some(node=>node.getAnimations().some(a=>a.playState!=='finished'))));
   if(i===0)assert.equal(await page.locator('[data-person][data-destination="seller-a"]').count(),0);
   if(i===1){assert.equal(await page.locator('[data-person][data-destination="seller-a"]').count(),3);assert.match(await page.locator('#market-outcome').innerText(),/Regulars/);}
   if(i===3){assert.equal(await page.locator('[data-destination="uses-less"]').count(),1);assert.equal(await page.locator('[data-person][data-destination="seller-a"]').count(),5);}
   await page.getByRole('button',{name:'Reset',exact:true}).click();
   assert.equal(await page.locator('#demo-price').innerText(),initial);
   if(i===2){
    await page.getByRole('button',{name:'Decrease price',exact:true}).click();assert.equal(await page.locator('[data-person][data-destination="seller-a"]').count(),5);
    await page.getByRole('button',{name:'Let rivals match the cut',exact:true}).click();assert.equal(await page.locator('[data-person][data-destination="seller-a"]').count(),2);
    assert.match(await page.locator('#market-outcome').innerText(),/match the price cut/);
   }
   for(const key of i===0?['demand','mc','atc']:['demand','mr','mc','atc']){
    await page.locator(`.line-explain-button[data-explain-line="${key}"]`).click();
    assert.equal(await page.locator(`.lesson-line[data-explain-line="${key}"]`).getAttribute('aria-pressed'),'true');
    assert.ok((await page.locator('#curve-explanation').innerText()).length>100);
    assert.ok((await page.locator('.curve-definition').innerText()).length>40);
    if(key==='mr'){assert.match(await page.locator('.curve-definition').innerText(),/change in total revenue.*one more unit/);assert.match(await page.locator('.marginal-breakdown').innerText(),/\+\$3/);assert.match(await page.locator('.marginal-breakdown').innerText(),/−\$2/);assert.match(await page.locator('.marginal-breakdown').innerText(),/\+\$1/);}
   }
   // SVG curves themselves support keyboard selection; buttons are not the only way in.
   const curve=page.locator('.lesson-line[data-explain-line="mc"]');await curve.focus();await page.keyboard.press('Enter');
   assert.match(await page.locator('#curve-explanation-title').innerText(),/MC rises/);
   if(i!==0){
    await page.locator('#lesson-graph').evaluate(svg=>svg.scrollIntoView({block:'center'}));
    const hit=await page.locator('.lesson-line[data-explain-line="mr"] .curve-hit-area').first().evaluate(path=>{
     const point=path.getPointAtLength(path.getTotalLength()*.2),screen=point.matrixTransform(path.getScreenCTM());return{x:screen.x,y:screen.y};
    });
    if(mobile)await page.touchscreen.tap(hit.x,hit.y);else await page.mouse.click(hit.x,hit.y);
    assert.match(await page.locator('#curve-explanation-title').innerText(),/MR is below demand/);
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.waitForFunction(()=>document.querySelectorAll('.is-walking').length===0);
   await page.screenshot({path:`/tmp/learning-model-${i}-${mobile?'mobile':'desktop'}.png`,fullPage:true});
  }
  await page.locator('[data-intro-action="previous"]').click();assert.match(await page.locator('#intro-card-title').innerText(),/Oligopoly/);
  await page.locator('[data-intro-action="next"]').click();assert.match(await page.locator('#intro-card-title').innerText(),/Monopoly/);
  await page.getByRole('button',{name:'Choose a company',exact:false}).click();
  await page.reload();assert.equal(await page.locator('.model-introduction').count(),0);
  assert.equal(await page.locator('[data-company]').count(),8);
  assert.ok(await page.getByRole('button',{name:'Learn the four models',exact:true}).isVisible());
  assert.doesNotMatch(await page.locator('body').innerText(),/A LITTLE DETECTIVE WORK|Read between the lines\. Find the market power\. Build the graph\./);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`/tmp/eight-companies-${mobile?'mobile':'desktop'}.png`,fullPage:true});
  assert.equal(await page.locator('#guide, #guide-open').count(),0);
  for(const [index,c] of companies.entries()){
   await page.locator(`[data-company="${c.id}"]`).click();assert.equal(await page.locator('.graph-panel').count(),0);
   assert.equal(await page.locator('[data-choice]').count(),4);assert.match(await page.locator('.story').innerText(),new RegExp(c.id==='land-o-lakes'?'Land O’Lakes':c.id==='sce'?'Edison':c.name));
   const panel=await page.locator('.case-panel').boundingBox(),workspace=await page.locator('.workspace').boundingBox();assert.ok(Math.abs(panel.width-workspace.width)<1);
   for(const choice of structures.filter(x=>x.id!==c.structure)){
    await page.locator(`[data-choice="${choice.id}"]`).click();assert.match(await page.locator('#feedback').innerText(),/correct market structure/);
   }
   await page.locator(`[data-choice="${c.structure}"]`).click();
   assert.equal(await page.locator('#reference-graph').isVisible(),false);
   await page.locator('.practice-reference summary').click();
   assert.equal(await page.locator('#reference-graph').isVisible(),true);
   await page.locator('.practice-reference summary').click();
   assert.equal(await page.locator('#reference-graph').isVisible(),false);
   assert.equal(await page.locator('[data-tool]').count(),0);
   assert.ok(await page.getByText('Label your axes',{exact:true}).isVisible());
   if(index===0){
    await tap(8,40);assert.match(await page.locator('#feedback').innerText(),/Label both axes/);
    await page.locator('[data-axis-label="quantity"]').click();await page.locator('.axis-place-button[data-place-axis="vertical"]').click();assert.match(await page.locator('#feedback').innerText(),/vertical.*dollars/);
    await page.locator('[data-axis-label="dollars"]').click();await page.locator('.axis-place-button[data-place-axis="horizontal"]').click();assert.match(await page.locator('#feedback').innerText(),/horizontal.*quantity/);
    await page.locator('[data-axis-label="time"]').click();await page.locator('.axis-place-button[data-place-axis="vertical"]').click();assert.match(await page.locator('#feedback').innerText(),/not time/);
   }
   await page.locator('[data-axis-label="dollars"]').click();
   if(index===0&&!mobile){const axis=page.locator('.axis-drop-target[data-place-axis="vertical"]');await axis.focus();await page.keyboard.press('Enter');}
   else await page.locator('.axis-place-button[data-place-axis="vertical"]').click();
   await page.reload();assert.equal((await saved()).cases[c.id].axes.vertical,'dollars');assert.equal(await page.locator('[data-tool]').count(),0);
   await page.locator('[data-axis-label="quantity"]').click();await page.locator('.axis-place-button[data-place-axis="horizontal"]').click();
   assert.equal((await saved()).cases[c.id].axes.horizontal,'quantity');
   assert.match(await page.locator('#graph .placed-axis[data-axis="vertical"]').textContent(),/\$/);
   assert.match(await page.locator('#graph .placed-axis[data-axis="horizontal"]').textContent(),/Q/);
   assert.equal(await page.locator('input, select, table').count(),0);assert.equal(await page.locator('[data-tool]').count(),4);
   assert.equal(await page.locator('[data-segment]').count(),c.structure==='oligopoly'?2:0);
   const curves=c.id==='chs'?normal:sketches[c.structure],keys=curveKeysFor(c.structure);
   if(index===0){
    await choose('mc');await tap(0,24);assert.equal(await page.locator('.point-progress .placed').count(),1);
    if(!mobile){await page.locator('#graph').hover();assert.ok((await page.locator('#drawing-preview').getAttribute('d')).length>0);}
    await page.getByRole('button',{name:'Learn the four models',exact:true}).click();
    assert.ok(await page.locator('.model-introduction').isVisible());
    await page.getByRole('button',{name:'Go to practice',exact:false}).click();
    assert.equal(await page.locator('.point-progress .placed').count(),1);
    await page.getByRole('button',{name:'Undo point',exact:true}).click();assert.equal(await page.locator('.point-progress .placed').count(),0);
   }
   for(const key of keys){
    await choose(key);
    if(key.startsWith('mr')){
     assert.equal(await page.locator('[data-snap-guide="mr"]').count(),1);
     if(!mobile){
      await page.locator('#graph').scrollIntoViewIfNeeded();
      const near=await page.locator('[data-snap-guide="mr"]').evaluate(path=>{
       const point=path.getPointAtLength(path.getTotalLength()*.15).matrixTransform(path.getScreenCTM());return{x:point.x,y:point.y+4};
      });
      await page.mouse.move(near.x,near.y);
      assert.equal(await page.locator('#snap-indicator').getAttribute('visibility'),'visible');
      await page.locator('.graph-heading').hover();
      assert.equal(await page.locator('#snap-indicator').getAttribute('visibility'),'hidden');
     }
    }
    if(key==='demand'&&c.structure==='pure-competition'){
     await tap(0,70);await tap(12,20);assert.match(await page.locator('#feedback').innerText(),/horizontal/);
    }
    if(key==='mr'&&c.structure==='pure-competition'){
     await tap(0,15);await tap(12,15);assert.match(await page.locator('#feedback').innerText(),/same market price/);
    }
    if((key==='mr'&&c.structure!=='pure-competition')||key==='mrUpper'){
     for(const point of key==='mrUpper'?curves.demandUpper:curves.demand)await tap(...point);
     assert.match(await page.locator('#feedback').innerText(),/too flat/);
    }
    for(const point of curves[key])await tap(...point);
    assert.ok((await page.locator('#feedback').innerText()).includes(c.name));
    assert.match(await page.locator('#feedback').innerText(),/looks right/);
    assert.equal(await page.locator('#reference-graph').isVisible(),false);
    assert.ok((await saved()).cases[c.id].curves[key],`${c.name}: ${key} must validate`);
    if(key==='mrLower'){
     const lower=(await saved()).cases[c.id].curves.mrLower;assert.ok(lower.some(point=>point[1]<-80),'Lower MR must be drawable well below the quantity axis');
     const bottom=await page.locator('#plot rect').getAttribute('height');assert.ok(Number(bottom)>500);
    }
    if(key===keys[0]){await page.reload();assert.ok((await saved()).cases[c.id].curves[key]);}
   }
   const s=(await saved()).cases[c.id],g=graphGeometry(s.curves,c.structure);assert.equal(validateGraph(s.curves,true,c.structure),null);
   if(c.structure!=='pure-competition'){
    for(const [dKey,mKey] of c.structure==='oligopoly'?[['demandUpper','mrUpper'],['demandLower','mrLower']]:[['demand','mr']]){
     const line=points=>{const [a,b]=[...points].sort((p,q)=>p[0]-q[0]);const slope=(b[1]-a[1])/(b[0]-a[0]);return{a:a[1]-slope*a[0],b:slope};};
     const d=line(s.curves[dKey]),mr=line(s.curves[mKey]);assert.ok(Math.abs(mr.a-d.a)<1e-8);assert.ok(Math.abs(mr.b-2*d.b)<1e-8);
     assert.ok(Math.abs(-mr.a/mr.b-(-d.a/d.b)/2)<1e-8);
    }
   }

   assert.match(await page.locator('#feedback').innerText(),/Curves complete/);
   await page.reload();await tap(0,0);assert.match(await page.locator('#feedback').innerText(),/Try again/);
   await tap(...g.output);await tap(...g.pricePoint);
   if(g.outcome==='normal')await page.getByRole('button',{name:'No economic profit',exact:true}).click();
   else{
    await tap(0,0);await tap(...g.pricePoint);assert.match(await page.locator('#feedback').innerText(),/your price and ATC/);
    await tap(0,g.cost);await tap(...g.pricePoint);
   }
   assert.ok(await page.getByText('You connected the clues.').isVisible());
   for(const text of await page.locator('#graph text').allTextContents())assert.doesNotMatch(text,/\d/);
   assert.doesNotMatch(await page.locator('.result').innerText(),/\d/);
   if(c.structure==='pure-competition')assert.ok(await page.locator('#graph').getByText('D = MR',{exact:true}).isVisible());
   if(c.structure!=='oligopoly')assert.doesNotMatch(await page.locator('.result').innerText(),/kink|MR gap/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.reload();assert.ok(await page.getByText('You connected the clues.').isVisible());
   assert.match(await page.locator('#overall').innerText(),new RegExp(`${index+1} / 8`));
   if(['starbucks','land-o-lakes'].includes(c.id))await page.screenshot({path:`/tmp/${c.id}-${mobile?'mobile':'desktop'}.png`,fullPage:true});
  }
  for(const c of companies){await page.locator(`[data-company="${c.id}"]`).click();assert.ok(await page.getByText('You connected the clues.').isVisible());}
  assert.equal(Object.values((await saved()).cases).filter(c=>c.solved).length,8);
  await page.locator('[data-action="reset"]').click();await page.getByRole('button',{name:'Keep my work'}).click();assert.ok(await page.getByText('You connected the clues.').isVisible());
  await page.locator('[data-action="reset"]').click();await page.getByRole('button',{name:'Restart case',exact:true}).click();assert.equal(await page.locator('#graph').count(),0);
  assert.equal(Object.values((await saved()).cases).filter(c=>c.solved).length,7);
  await page.evaluate(()=>localStorage.setItem('learnhw-market-structures-v2','broken'));await page.reload();assert.ok(await page.getByText('What’s the story behind the market?').isVisible());
  assert.deepEqual(errors,[]);await context.close();
  console.log(`PASS: all eight cases on ${mobile?'phone':'desktop'}; prominent learning entry, animated price changes, clickable graph explanations, learning/practice navigation, preserved drawing, required axis labels, exact MR midpoint alignment, diagnosis, correct graph model, wrong answers, persistence, unnumbered axes, removed slogans, and isolated reset.`);
 }
 const reduced=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
 const reducedPage=await reduced.newPage();
 await reducedPage.addInitScript(()=>localStorage.setItem('learnhw-market-intro-seen-v1','true'));
 await reducedPage.goto('http://127.0.0.1:5173');
 assert.ok(await reducedPage.locator('.start-screen').isVisible());
 await reducedPage.getByRole('button',{name:'Learn the four models',exact:true}).click();
 assert.ok(await reducedPage.locator('.model-introduction').isVisible());
 await reducedPage.getByRole('button',{name:'Increase price',exact:true}).click();
 assert.equal(await reducedPage.locator('.is-walking').count(),0);
 assert.equal(await reducedPage.locator('[data-person][data-destination="seller-a"]').count(),0);
 await reduced.close();
 console.log('PASS: reduced-motion customer changes and an old intro-seen preference cannot hide learning.');
}finally{await browser.close();}
