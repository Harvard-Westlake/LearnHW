import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {model,curveKeys} from '../src/economics.js';
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1050}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const point=async(x,y)=>{await page.locator('#x').fill(String(x));await page.locator('#y').fill(String(y));await page.getByRole('button',{name:'Plot point',exact:true}).click();};
 await page.goto('http://127.0.0.1:5173');
 await page.evaluate(()=>localStorage.clear());await page.reload();
 assert.equal(await page.locator('[data-company]').count(),1);
 assert.equal(await page.locator('[data-company="starbucks"]').count(),0);
 await page.getByRole('button',{name:'Field guide'}).click();assert.ok(await page.locator('#guide').isVisible());
 await page.getByRole('button',{name:'Close field guide'}).click();
 await page.locator('[data-company="coca-cola"]').click();
 assert.doesNotMatch(await page.locator('.story').innerText(),/oligopoly|monopoly|competition/i);
 for(const id of ['pure-competition','monopolistic-competition','monopoly']){
  await page.locator(`[data-choice="${id}"]`).click();assert.match(await page.locator('#feedback').innerText(),/isn’t the correct market structure/);
 }
 await page.screenshot({path:'/tmp/market-diagnosis-desktop.png',fullPage:true});
 await page.locator('[data-choice="oligopoly"]').click();
 await page.locator('#tool').selectOption('mrp');assert.match(await page.locator('#feedback').innerText(),/input such as labor/);
 await page.locator('#tool').selectOption('supply');assert.match(await page.locator('#feedback').innerText(),/individual oligopoly/);
 await page.locator('#tool').selectOption('demandUpper');
 await point(0,100);await point(4,60);assert.match(await page.locator('#feedback').innerText(),/aggressive/);
 await point(0,100);await point(4,96);assert.match(await page.locator('#feedback').innerText(),/gentle/);
 // Draw the first curve with clicks, rather than using the coordinate form.
 for(const [x,y] of [[2,94],[6,82]]){
  await page.locator('#graph').scrollIntoViewIfNeeded();
  const screen=await page.locator('#graph').evaluate((svg,[x,y])=>{const p=svg.createSVGPoint();p.x=62+x*33;p.y=374-y*3;const t=p.matrixTransform(svg.getScreenCTM());return{x:t.x,y:t.y};},[x,y]);
  await page.mouse.click(screen.x,screen.y);
 }
 assert.match(await page.locator('#feedback').innerText(),/upper demand segment is correct/);
 await page.reload();assert.match(await page.locator('#tool option[value="demandUpper"]').innerText(),/✓/);
 for(const key of curveKeys.filter(k=>k!=='demandUpper')){
  await page.locator('#tool').selectOption(key);
  for(const [x,y] of model.curves[key].samples)await point(x,y);
 }
 assert.match(await page.locator('#feedback').innerText(),/All curves/);
 await page.reload();assert.ok(await page.getByText('Find output. Then read price.').isVisible());
 await point(8,76);assert.match(await page.locator('#feedback').innerText(),/not the output-selection/);
 await point(8,36);await point(8,36);assert.match(await page.locator('#feedback').innerText(),/not the price point/);
 await point(8,76);await page.reload();assert.ok(await page.getByText('Make economic profit visible').isVisible());
 await point(0,0);await point(8,76);assert.match(await page.locator('#feedback').innerText(),/not economic profit/);
 await point(0,36);await point(8,76);
 assert.ok(await page.getByText('You connected the clues.').isVisible());
 assert.match(await page.locator('#overall').innerText(),/1 \/ 1/);
 assert.match(await page.locator('.result').innerText(),/320/);
 await page.reload();assert.ok(await page.getByText('You connected the clues.').isVisible());
 await page.screenshot({path:'/tmp/market-completed-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:'/tmp/market-completed-mobile.png',fullPage:true});
 await page.locator('[data-action="review"]').click();
 await page.locator('[data-company="coca-cola"]').click();assert.ok(await page.getByText('You connected the clues.').isVisible());
 await page.locator('[data-action="reset"]').click();await page.getByRole('button',{name:'Keep my work'}).click();assert.ok(await page.getByText('You connected the clues.').isVisible());
 await page.locator('[data-action="reset"]').click();await page.getByRole('button',{name:'Restart case',exact:true}).click();
 assert.ok(await page.getByText('What’s your diagnosis?').isVisible());
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:'/tmp/market-diagnosis-mobile.png',fullPage:true});
 await page.reload();assert.ok(await page.getByText('What’s your diagnosis?').isVisible());
 await page.evaluate(()=>localStorage.setItem('learnhw-market-structures-v2','broken'));await page.reload();
 assert.ok(await page.getByText('What’s the story behind the market?').isVisible());
 // A blocked storage API must leave the activity usable with an honest status message.
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}}));await page.reload();
 await page.locator('[data-company="coca-cola"]').click();assert.match(await page.locator('#overall').innerText(),/Storage unavailable/);
 assert.ok(await page.getByText('What’s your diagnosis?').isVisible());
 assert.deepEqual(errors,[]);
 console.log('PASS: Coca-Cola diagnosis, all wrong structures, wrong labels/slopes/points/areas, graph clicks, full solution, saved stages and curves, mobile layout, reset, field guide, corrupt and blocked storage.');
}finally{await browser.close();}
