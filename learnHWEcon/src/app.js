import { companies, structures, lineNames, colors, model, curveKeys, inBounds, validateCurve, validatePoint, validateShade, blankCase, parseProgress } from './economics.js';
const storageKey='learnhw-market-structures-v2';
let progress, storageFailed=false;
try { progress=parseProgress(localStorage.getItem(storageKey)); } catch { progress=parseProgress(null);storageFailed=true; }
let tool=curveKeys[0],pending=[],feedback=null;
const app=document.querySelector('#app');
const company=()=>companies.find(c=>c.id===progress.current);
const state=()=>progress.cases[progress.current];
const fmt=n=>Number(n.toFixed(2));
function save(){try{localStorage.setItem(storageKey,JSON.stringify(progress));}catch{storageFailed=true;}}
function say(message,good=false){feedback={message,good};render();}
function selectCompany(id){progress.current=id;progress.cases[id]||=blankCase();tool=curveKeys.find(k=>!state().curves[k])||curveKeys[0];pending=[];feedback=null;save();render();}
const X=x=>62+x*33,Y=y=>374-y*3;
function graph(s){
  let svg=`<svg id="graph" viewBox="0 0 640 445" role="img" aria-labelledby="graph-title graph-desc"><title id="graph-title">Coca-Cola teaching graph: kinked demand, revenue, and cost</title><desc id="graph-desc">Quantity of cola output from 0 to 16 on the horizontal axis; price, cost and revenue per unit from 0 to 110 dollars vertically. Use the coordinate form below or click the graph to plot points.</desc><defs><clipPath id="plot"><rect x="62" y="44" width="528" height="330"/></clipPath></defs>`;
  for(let y=0;y<=100;y+=20)svg+=`<line class="gridline" x1="62" y1="${Y(y)}" x2="590" y2="${Y(y)}"/><text class="tick" x="49" y="${Y(y)+4}" text-anchor="end">${y}</text>`;
  for(let x=0;x<=16;x+=2)svg+=`<line class="gridline" x1="${X(x)}" y1="44" x2="${X(x)}" y2="374"/><text class="tick" x="${X(x)}" y="397" text-anchor="middle">${x}</text>`;
  svg+='<path class="axis" d="M62 40V374H598"/><text class="axis-title" x="62" y="24">Price, cost & revenue per unit ($)</text><text class="axis-title" x="330" y="428" text-anchor="middle">Quantity of cola output (illustrative units)</text><g clip-path="url(#plot)">';
  if(s.shade)svg+=`<rect x="${X(0)}" y="${Y(model.price)}" width="${model.quantity*33}" height="${(model.price-model.cost)*3}" fill="#eda300" opacity=".25"/>`;
  for(const key of Object.keys(s.curves)){
    const c=model.curves[key];
    const points=key==='atc'?Array.from({length:151},(_,i)=>{const q=1+i/10;return[X(q),Y(c.value(q))];}):[[X(c.domain[0]),Y(c.value(c.domain[0]))],[X(c.domain[1]),Y(c.value(c.domain[1]))]];
    svg+=`<path d="${points.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' ')}" fill="none" stroke="${colors[key]}" stroke-width="2.5" ${key.startsWith('mr')?'stroke-dasharray="8 4"':''}/>`;
  }
  if(s.curves.mrUpper&&s.curves.mrLower)svg+=`<path d="M${X(8)} ${Y(12)}V${Y(52)}" stroke="#da0016" stroke-width="1.5" stroke-dasharray="2 5"/><text x="${X(8)+9}" y="${Y(20)}" class="tick">MR gap</text>`;
  if(s.output)svg+=`<path d="M${X(8)} ${Y(76)}V374" class="projection"/><circle cx="${X(8)}" cy="${Y(36)}" r="5" fill="#5d711b"/>`;
  if(s.price)svg+=`<path d="M62 ${Y(76)}H${X(8)}" class="projection"/><circle cx="${X(8)}" cy="${Y(76)}" r="5" fill="#2572a5"/>`;
  pending.forEach(([x,y])=>svg+=`<circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="#191919"/><circle cx="${X(x)}" cy="${Y(y)}" r="10" fill="none" stroke="#191919"/>`);
  svg+='</g>';
  if(s.output)svg+=`<text class="tick" x="${X(8)+7}" y="369">Q* = 8</text>`;
  if(s.price)svg+=`<text class="tick" x="${X(8)+9}" y="${Y(76)-9}">P* = $76</text>`;
  return svg+'</svg>';
}
function schedule(){return `<div class="model-note"><strong>Graph model: kinked demand</strong><p>For this exercise, assume rivals match price cuts but do not match price increases. This is one model of oligopoly, not a claim about Coca-Cola’s actual pricing.</p></div><details open><summary>Graphing schedule</summary><p class="small muted">Choose a curve label and plot these anchors. Demand bends at Q = 8. MR has two separate segments; do not connect them with a solid line.</p><table><caption class="sr-only">Coordinate anchors for each curve</caption><thead><tr><th>Curve</th><th>Anchors (Q, $)</th></tr></thead><tbody>${curveKeys.map(k=>`<tr><th>${lineNames[k]}</th><td>${model.curves[k].samples.map(p=>`(${fmt(p[0])}, ${fmt(p[1])})`).join('<br>')}</td></tr>`).join('')}</tbody></table><p class="small muted">ATC needs three anchors to draw its U shape. All values are invented teaching units.</p></details>`;}
function controls(s){
  if(s.stage===0)return '<p class="muted">Read the clues and make your diagnosis to unlock the graph.</p><div class="graph-placeholder"><span aria-hidden="true">↗</span><p>Every curve tells a story.</p><small>Your graph will take shape here.</small></div>';
  if(s.stage===4)return `<div class="result"><span class="status-label">✓ CASE SOLVED</span><h3>You connected the clues.</h3><p>Coca-Cola is classified as an <strong>oligopoly</strong> in the cola market: major branded rivals influence one another, and distribution and brand recognition make entry difficult.</p><p>In this teaching model, <strong>Q* = 8</strong> and <strong>P* = $76</strong>. MC passes through the MR gap. ATC at Q* is $36, so economic profit is <strong>($76 − $36) × 8 = $320</strong>.</p><p class="muted">Your diagnosis and graph are saved on this browser.</p><button class="btn" data-action="review">Back to companies →</button></div>`;
  let prompt,choices='';
  if(s.stage===1){
    prompt='Choose the curve label, then plot its two anchors. ATC needs three points. You can click the graph or enter coordinates.';
    choices=`<label for="tool">Curve label</label><select id="tool">${Object.entries(lineNames).map(([k,n])=>`<option value="${k}" ${tool===k?'selected':''}>${n}${s.curves[k]?' ✓':''}</option>`).join('')}</select>`;
  }else if(s.stage===2){
    prompt=s.output?'Now read the price on demand at Q*. Mark that point on the demand kink.':'Find the output selected by marginal cost in the MR gap: mark MC at that quantity. The dotted gap is a discontinuity, not an ordinary MR curve.';
    choices=`<div class="tool-title">${s.output?'02 / Mark price on demand':'01 / Mark MC in the MR gap'}</div>`;
  }else{
    prompt='Shade economic profit by plotting two opposite corners of its rectangle. Span output from 0 to Q*, and dollars from ATC at Q* up to P*. This is profit, not the MR gap.';
    choices='<div class="tool-title">Shade the economic-profit area</div>';
  }
  return `<p class="instruction">${prompt}</p><div class="plot-controls">${choices}<p class="muted small">${pending.length?`${pending.length} point${pending.length>1?'s':''} placed. ${s.stage===1&&tool==='atc'?'Three needed.':'Choose the next point.'}`:s.stage===2?'Click once, or enter one point below.':'Plot each point using the graph or the form.'}</p><form id="point-form"><div><label for="x">Quantity (x)</label><input id="x" type="number" min="0" max="16" step="any" required placeholder="0–16"></div><div><label for="y">Dollars (y)</label><input id="y" type="number" min="0" max="110" step="any" required placeholder="0–110"></div><button class="btn" type="submit">Plot point</button></form><button class="text-button small" data-action="clear">Clear pending points</button></div>`;
}
function feedbackMarkup(){
  return `<div id="feedback" role="status" aria-live="polite">${feedback?`<div class="feedback ${feedback.good?'success':'error'}"><strong>${feedback.good?'✓':'↳'}</strong><span>${feedback.message}</span></div>`:''}</div>`;
}
function render(){
  const solved=companies.filter(c=>progress.cases[c.id]?.solved).length,c=company(),s=c?state():null;
  document.querySelector('#overall').innerHTML=`<div class="overall-label"><span>YOUR PROGRESS</span><strong>${solved} / ${companies.length} case solved</strong></div><div class="progress-track"><div style="width:${solved/companies.length*100}%"></div></div><small>${storageFailed?'Storage unavailable; progress lasts this session.':'Progress saved automatically on this browser'}</small>`;
  app.innerHTML=`<section class="company-section"><div class="section-label"><span class="section-number">01</span><h2>Choose a company</h2><span class="muted small">Start with Coca-Cola. More companies will come later.</span></div><div class="company-grid">${companies.map(x=>`<button class="company-card ${c?.id===x.id?'selected':''}" data-company="${x.id}" aria-pressed="${c?.id===x.id}"><span class="company-mark coca-cola">${x.mark}</span><span class="company-copy"><strong>${x.name}</strong><small>${x.sector}</small></span><span class="company-state">${progress.cases[x.id]?.solved?'✓':c?.id===x.id?'●':'↗'}</span></button>`).join('')}</div></section>${!c?`<section class="welcome"><p class="eyebrow">A LITTLE DETECTIVE WORK. A LOT OF ECONOMICS.</p><h2>What’s the story behind the market?</h2><p>Choose Coca-Cola to open the case. Connect what you know with clues in the paragraph, decide on the market structure, and build its graph.</p><div class="welcome-steps"><span>01 Read the clues</span><span>02 Diagnose</span><span>03 Draw & label</span><span>04 Find & shade</span></div></section>`:`<div class="exercise-top"><div class="section-label"><span class="section-number">02</span><h2>The ${c.name} case</h2></div><button class="text-button" data-action="reset">Restart this case ↻</button></div><div class="steps" aria-label="Exercise progress">${['Diagnose','Draw curves','Find output & price','Shade profit'].map((n,i)=>`<div class="step ${s.stage===i?'active':''} ${s.stage>i?'done':''}" ${s.stage===i?'aria-current="step"':''}><span>${s.stage>i?'✓':i+1}</span>${n}</div>`).join('')}</div><div class="workspace"><section class="case-panel"><p class="eyebrow">THE CASE FILE <span class="fictional">COLA MARKET</span></p><h3>A familiar brand. <br>Look a little closer.</h3><p class="story">${c.story}</p><p class="fiction-note">Focus on the cola soft-drink market. The classification depends on which market you are studying.</p><div class="divider"></div>${s.stage===0?`<h3 class="question">What’s your diagnosis?</h3><p class="muted small">Think about rivals, product differences, and how easy it is to enter this market.</p><div class="answers">${structures.map((x,i)=>`<button class="answer" data-choice="${x.id}"><span class="answer-number">${i+1}</span><span><strong>${x.title}</strong><small>${x.sub}</small></span><span class="radio-dot"></span></button>`).join('')}</div>${feedbackMarkup()}`:`<div class="diagnosis"><span class="status-label">✓ DIAGNOSIS CONFIRMED</span><h3>Oligopoly</h3><p class="diagnosis-explanation">The clues point to differentiated brands, entry barriers, and decisions shaped by major rivals.</p></div>${schedule()}`}</section><section class="graph-panel"><div class="graph-heading"><div><p class="eyebrow">THE FIRM’S PRODUCT MARKET</p><h3>${['Make a diagnosis. Then make your mark.','Build the matching curves','Find output. Then read price.','Make economic profit visible','Your completed graph'][s.stage]}</h3></div><span class="graph-stage">${s.stage===4?'COMPLETE':`STEP ${s.stage+1} OF 4`}</span></div>${s.stage?`${graph(s)}<div class="legend">${[['demandUpper','D: demand'],['mrUpper','MR: marginal revenue'],['mc','MC: marginal cost'],['atc','ATC: average total cost']].filter(([k])=>s.curves[k]||k==='demandUpper'&&s.curves.demandLower||k==='mrUpper'&&s.curves.mrLower).map(([k,n])=>`<span><i style="background:${colors[k]}"></i>${n}</span>`).join('')}${s.shade?'<span><i class="shade-gold"></i>Economic profit</span>':''}</div>`:''}${controls(s)}${s.stage?feedbackMarkup():''}</section></div>`}`;
  bind();
}
function plot(point){
  const s=state();
  if(!inBounds(point))return say('Choose a point inside the graph: quantity 0–16, dollars 0–110.');
  if(s.stage===1){
    if(!model.curves[tool])return say(validateCurve(tool,[]));
    pending.push(point);
    if(pending.length<model.curves[tool].samples.length){feedback=null;render();return;}
    const pts=pending;pending=[];const error=validateCurve(tool,pts);if(error)return say(error);
    s.curves[tool]=pts;
    if(curveKeys.every(k=>s.curves[k])){s.stage=2;save();return say('All curves are correctly drawn and labeled. Now find output and price.',true);}
    const name=lineNames[tool];tool=curveKeys.find(k=>!s.curves[k]);save();say(`${name} is correct. Choose the next curve.`,true);
  }else if(s.stage===2){
    const price=Boolean(s.output);
    if(!validatePoint([model.quantity,price?model.price:model.cost],point))return say(price?'That is not the price point. Move up from Q* to demand, rather than reading price from MC or MR.':'That is not the output-selection point. Find where MC passes through the discontinuity between the two MR segments, at the kink’s quantity.');
    if(price){s.price=point;s.stage=3;}else s.output=point;
    save();say(price?'Correct price. Now shade economic profit.':'Correct output. Now move up to demand to find the price.',true);
  }else if(s.stage===3){
    pending.push(point);if(pending.length<2){feedback=null;render();return;}
    const pts=pending;pending=[];
    if(!validateShade(pts))return say('That area is not economic profit. The rectangle runs from 0 to Q*, and from ATC at Q* up to price on demand. Do not shade the MR discontinuity or the whole revenue area.');
    s.shade=pts;s.stage=4;s.solved=true;save();say('Case solved. Your diagnosis, progress, and graph are saved.',true);
  }
}
function resetDialog(){
  document.querySelector('#reset-dialog')?.remove();
  const d=document.createElement('dialog');d.id='reset-dialog';d.innerHTML='<h2>Restart the Coca-Cola case?</h2><p>This clears its diagnosis, curves, and progress.</p><div class="dialog-actions"><button class="btn secondary" id="cancel-reset">Keep my work</button><button class="btn" id="confirm-reset">Restart case</button></div>';
  document.body.append(d);d.querySelector('#cancel-reset').onclick=()=>d.close();d.querySelector('#confirm-reset').onclick=()=>{progress.cases[progress.current]=blankCase();tool=curveKeys[0];pending=[];feedback=null;save();d.close();render();};d.showModal();
}
function bind(){
  app.querySelectorAll('[data-company]').forEach(el=>el.onclick=()=>selectCompany(el.dataset.company));
  app.querySelectorAll('[data-choice]').forEach(el=>el.onclick=()=>{
    const chosen=structures.find(x=>x.id===el.dataset.choice);
    if(chosen.id!==company().structure)return say(chosen.feedback);
    state().choice=chosen.id;state().stage=1;tool=curveKeys[0];save();say('Correct: oligopoly. The graph uses the kinked-demand assumptions shown in the model note.',true);
  });
  const select=app.querySelector('#tool');if(select)select.onchange=()=>{tool=select.value;pending=[];if(!model.curves[tool])say(validateCurve(tool,[]));else{feedback=null;render();}};
  const form=app.querySelector('#point-form');if(form)form.onsubmit=e=>{e.preventDefault();plot([Number(form.querySelector('#x').value),Number(form.querySelector('#y').value)]);};
  const svg=app.querySelector('#graph');if(svg)svg.onclick=e=>{
    if(![1,2,3].includes(state().stage))return;
    const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const mapped=p.matrixTransform(svg.getScreenCTM().inverse());
    if(mapped.x<62||mapped.x>590||mapped.y<44||mapped.y>374)return;
    plot([Math.round((mapped.x-62)/33*2)/2,Math.round((374-mapped.y)/3)]);
  };
  app.querySelectorAll('[data-action]').forEach(el=>el.onclick=()=>{
    if(el.dataset.action==='clear'){pending=[];feedback=null;render();}
    if(el.dataset.action==='reset')resetDialog();
    if(el.dataset.action==='review'){progress.current=null;pending=[];feedback=null;save();render();window.scrollTo({top:0,behavior:'smooth'});}
  });
}
document.querySelector('#guide-open').onclick=()=>document.querySelector('#guide').showModal();
document.querySelector('#guide-close').onclick=()=>document.querySelector('#guide').close();
render();
