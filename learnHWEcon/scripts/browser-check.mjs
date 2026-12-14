import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {model,curveKeys} from '../src/economics.js';
const browser=await chromium.launch({channel:'chrome',headless:true});
const groups={demandUpper:'demand',demandLower:'demand',mrUpper:'mr',mrLower:'mr',mc:'mc',atc:'atc'};
try{
 for(const mobile of [false,true]){
  const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:1050},hasTouch:mobile,isMobile:mobile});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const tap=async(x,y,offset={x:0,y:0})=>{
   await page.locator('#graph').scrollIntoViewIfNeeded();
   const screen=await page.locator('#graph').evaluate((svg,[x,y])=>{const p=svg.createSVGPoint();p.x=62+x*33;p.y=374-y*3;const t=p.matrixTransform(svg.getScreenCTM());return{x:t.x,y:t.y};},[x,y]);
   if(mobile)await page.touchscreen.tap(screen.x+offset.x,screen.y+offset.y);
   else await page.mouse.click(screen.x+offset.x,screen.y+offset.y);
  };
  const choose=async key=>{
   await page.locator(`[data-tool="${groups[key]}"]`).click();
   if(['demandUpper','demandLower','mrUpper','mrLower'].includes(key))await page.locator(`[data-segment="${key}"]`).click();
  };
  await page.goto('http://127.0.0.1:5173');
  assert.equal(await page.locator('[data-company]').count(),1);
  await page.getByRole('button',{name:'Field guide'}).click();assert.ok(await page.locator('#guide').isVisible());await page.getByRole('button',{name:'Close field guide'}).click();
  await page.locator('[data-company="coca-cola"]').click();
  for(const id of ['pure-competition','monopolistic-competition','monopoly']){
   await page.locator(`[data-choice="${id}"]`).click();assert.match(await page.locator('#feedback').innerText(),/isn’t the correct market structure/);
  }
  await page.locator('[data-choice="oligopoly"]').click();
  assert.equal(await page.locator('input, select, #point-form').count(),0);
  assert.equal(await page.locator('[data-tool]').count(),4);
  assert.equal(await page.locator('.case-reference').getAttribute('open'),null);
  assert.match(await page.locator('#drawing-instruction').innerText(),/Tap 2 points/);
  // Switching tools discards unfinished points, and Undo removes one point at a time.
  await choose('mc');await tap(0,20);assert.equal(await page.locator('.point-progress .placed').count(),1);
  if(!mobile){
   await page.locator('#graph').hover();assert.ok((await page.locator('#drawing-preview').getAttribute('d')).length>0);
  }
  await page.getByRole('button',{name:'Undo point',exact:true}).click();assert.equal(await page.locator('.point-progress .placed').count(),0);
  await tap(0,20);await choose('demandUpper');assert.equal(await page.locator('.point-progress .placed').count(),0);
  await tap(0,100);await tap(4,60);assert.match(await page.locator('#feedback').innerText(),/aggressive/);
  await tap(0,100);await tap(4,96);assert.match(await page.locator('#feedback').innerText(),/gentle/);
  await page.getByRole('button',{name:'Show guide points'}).click();assert.equal(await page.locator('.guide-point').count(),2);
  await page.screenshot({path:`/tmp/market-drawing-${mobile?'mobile':'desktop'}.png`,fullPage:true});
  for(const key of curveKeys){
   await choose(key);
   if(key==='mrLower'){
    assert.notEqual(await page.locator('#graph').getAttribute('viewBox'),'0 0 640 445');
    await page.getByRole('button',{name:'Full graph',exact:true}).click();assert.equal(await page.locator('#graph').getAttribute('viewBox'),'0 0 640 445');
    await page.getByRole('button',{name:'Zoom lower MR'}).click();
   }
   for(const [x,y] of model.curves[key].samples)await tap(x,y,mobile?{x:3,y:2}:{x:0,y:0});
   if(key==='demandUpper'){
    await page.reload();assert.equal(await page.locator('[data-tool="demand"]').count(),1);
    const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('learnhw-market-structures-v2')));
    assert.ok(stored.cases['coca-cola'].curves.demandUpper);
    await page.getByRole('button',{name:'Show guide points'}).click();
   }
  }
  assert.match(await page.locator('#feedback').innerText(),/Curves complete/);
  await page.reload();assert.ok(await page.getByText('Find output. Then read price.').isVisible());
  await tap(8,76);assert.match(await page.locator('#feedback').innerText(),/Try again/);
  await tap(8,36);await tap(8,36);assert.match(await page.locator('#feedback').innerText(),/Read price/);
  await tap(8,76);await page.reload();assert.match(await page.locator('#drawing-instruction').innerText(),/opposite corners/);
  await tap(0,0);await tap(8,76);assert.match(await page.locator('#feedback').innerText(),/isn’t the profit area/);
  await tap(0,36);await tap(8,76);
  assert.ok(await page.getByText('You connected the clues.').isVisible());assert.match(await page.locator('.result').innerText(),/320/);
  await page.reload();assert.ok(await page.getByText('You connected the clues.').isVisible());
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`/tmp/market-completed-${mobile?'mobile':'desktop'}.png`,fullPage:true});
  await page.locator('[data-action="reset"]').click();await page.getByRole('button',{name:'Keep my work'}).click();assert.ok(await page.getByText('You connected the clues.').isVisible());
  await page.locator('[data-action="reset"]').click();await page.getByRole('button',{name:'Restart case',exact:true}).click();
  await page.locator('[data-choice="oligopoly"]').click();
  if(!mobile){
   await choose('mc');await page.locator('#graph').focus();
   for(let i=0;i<24;i++)await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
   assert.equal(await page.locator('.point-progress .placed').count(),1);
   for(let i=0;i<16;i++)await page.keyboard.press('ArrowLeft');for(let i=0;i<16;i++)await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
   assert.match(await page.locator('#feedback').innerText(),/MC looks right/);
   await choose('mc');await page.getByRole('button',{name:'Redraw curve'}).click();
   assert.equal(await page.locator('[data-tool="mc"] .tool-check').count(),0);
   await tap(0,20);await page.locator('#graph').focus();await page.keyboard.press('Escape');assert.equal(await page.locator('.point-progress .placed').count(),0);
  }
  await page.evaluate(()=>localStorage.setItem('learnhw-market-structures-v2','broken'));await page.reload();assert.ok(await page.getByText('What’s the story behind the market?').isVisible());
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));await page.reload();
  await page.locator('[data-company="coca-cola"]').click();assert.match(await page.locator('#overall').innerText(),/Storage unavailable/);
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS: desktop clicks and phone taps complete the case without typing; palettes, guides, snapping, zoom, preview, undo, redraw, keyboard drawing, feedback, saved graphs, reset, and storage recovery.');
}finally{await browser.close();}
