import { companies, structures, lineNames, colors, model, curveKeys, inBounds, validateCurve, validatePoint, validateShade, blankCase, parseProgress } from './economics.js';
const storageKey='learnhw-market-structures-v2';
let progress, storageFailed=false;
try { progress=parseProgress(localStorage.getItem(storageKey)); } catch { progress=parseProgress(null);storageFailed=true; }
let tool=curveKeys[0],pending=[],feedback=null;
let guides=false, detail=true, cursor=[8,60];
const drawingTools=[
  {id:'demand',label:'D',name:'Demand',keys:['demandUpper','demandLower']},
  {id:'mr',label:'MR',name:'Marginal revenue',keys:['mrUpper','mrLower']},
  {id:'mc',label:'MC',name:'Marginal cost',keys:['mc']},
  {id:'atc',label:'ATC',name:'Average total cost',keys:['atc']}
];
const activeTool=()=>drawingTools.find(t=>t.keys.includes(tool));
const segmentName=key=>({demandUpper:'Left of kink',demandLower:'Right of kink',mrUpper:'Upper segment',mrLower:'Lower segment'})[key];
const isDetail=()=>state()?.stage===1&&tool==='mrLower'&&detail;
function chooseTool(key){tool=key;pending=[];feedback=null;detail=true;cursor=key==='mrLower'?[8,12]:[8,60];render();}

const app=document.querySelector('#app');
const company=()=>companies.find(c=>c.id===progress.current);
const state=()=>progress.cases[progress.current];
const fmt=n=>Number(n.toFixed(2));
function save(){try{localStorage.setItem(storageKey,JSON.stringify(progress));}catch{storageFailed=true;}}
function say(message,good=false){feedback={message,good};render();}
function selectCompany(id){progress.current=id;progress.cases[id]||=blankCase();tool=curveKeys.find(k=>!state().curves[k])||curveKeys[0];pending=[];feedback=null;save();render();}
const X=x=>62+x*33,Y=y=>374-y*3;
function graph(s){
  let svg=`<svg id="graph" viewBox="${isDetail()?'272 294 150 104':'0 0 640 445'}" tabindex="0" role="group" aria-roledescription="drawing canvas" aria-labelledby="graph-title graph-desc"><title id="graph-title">Coca-Cola teaching graph: kinked demand, revenue, and cost</title><desc id="graph-desc">Quantity of cola output from 0 to 16 on the horizontal axis; price, cost and revenue per unit from 0 to 110 dollars vertically. Choose a colored curve tool, then tap the graph. Keyboard: arrow keys move, Enter places a point, Escape clears pending points.</desc><defs><clipPath id="plot"><rect x="62" y="44" width="528" height="330"/></clipPath></defs>`;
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
  svg+='</g><g>';
  if(s.stage===1&&guides){
    model.curves[tool].samples.forEach(([x,y],i)=>{
      if(pending.some(p=>Math.abs(p[0]-x)<.1&&Math.abs(p[1]-y)<.1))return;
      svg+=`<g class="guide-point"><circle cx="${X(x)}" cy="${Y(y)}" r="10" fill="white" stroke="${colors[tool]}" stroke-dasharray="3 3"/><text x="${X(x)}" y="${Y(y)+3}" text-anchor="middle" fill="${colors[tool]}" font-size="9">${i+1}</text></g>`;
    });
  }
  svg+='<path id="drawing-preview" fill="none" stroke-dasharray="5 4" stroke-width="2" pointer-events="none"/>';
  pending.forEach(([x,y],i)=>svg+=`<circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="${colors[tool]||'#da0016'}"/><text x="${X(x)+11}" y="${Y(y)-9}" class="tick">${i+1}</text>`);
  svg+='</g>';
  if(s.output)svg+=`<text class="tick" x="${X(8)+7}" y="369">Q* = 8</text>`;
  if(s.price)svg+=`<text class="tick" x="${X(8)+9}" y="${Y(76)-9}">P* = $76</text>`;
  return svg+'<circle id="keyboard-cursor" r="7" fill="none" stroke="#191919" stroke-width="1.5" visibility="hidden"/></svg>';
}
function schedule(){return `<details class="case-reference"><summary>Case reference</summary><p class="small muted">Kinked demand · Illustrative values</p><p class="small">Rivals match price cuts, not increases.</p><table><caption class="sr-only">Curve reference points</caption><thead><tr><th>Curve</th><th>Q</th><th>$</th></tr></thead><tbody>${curveKeys.map(k=>model.curves[k].samples.map(([x,y],i)=>`<tr><th>${i?'':lineNames[k]}</th><td>${fmt(x)}</td><td>${fmt(y)}</td></tr>`).join('')).join('')}</tbody></table></details>`;}
function drawingToolbar(s){
  if(s.stage!==1)return '';
  const active=activeTool();
  return `<div class="drawing-toolbar"><div class="tool-palette" role="group" aria-label="Curve tools">${drawingTools.map(t=>{
    const done=t.keys.every(k=>s.curves[k]);
    return `<button class="curve-tool ${active.id===t.id?'is-active':''}" data-tool="${t.id}" aria-pressed="${active.id===t.id}" style="--curve-color:${colors[t.keys[0]]}" aria-label="${t.name}${done?', complete':''}"><span class="tool-swatch ${t.id==='atc'?'curved':''} ${t.id==='mr'?'dashed':''}" aria-hidden="true"></span><strong>${t.label}</strong><span class="tool-name">${t.name}</span>${done?'<span class="tool-check" aria-label="complete">✓</span>':''}</button>`;
  }).join('')}</div><div class="drawing-options">${active.keys.length>1?`<div class="segment-tools" role="group" aria-label="${active.name} segments">${active.keys.map(k=>`<button data-segment="${k}" aria-pressed="${tool===k}" class="segment-tool ${tool===k?'is-active':''}">${segmentName(k)}${s.curves[k]?' ✓':''}</button>`).join('')}</div>`:'<span></span>'}<button class="text-button guide-toggle" data-action="guides" aria-pressed="${guides}">${guides?'Hide':'Show'} guide points</button></div></div>`;
}
function controls(s){
  if(s.stage===0)return '<p class="muted">Read the clues and make your diagnosis to unlock the graph.</p><div class="graph-placeholder"><span aria-hidden="true">↗</span><p>Every curve tells a story.</p><small>Your graph will take shape here.</small></div>';
  if(s.stage===4)return `<div class="result"><span class="status-label">✓ CASE SOLVED</span><h3>You connected the clues.</h3><p>Coca-Cola is classified as an <strong>oligopoly</strong> in the cola market: major branded rivals influence one another, and distribution and brand recognition make entry difficult.</p><p>In this teaching model, <strong>Q* = 8</strong> and <strong>P* = $76</strong>. MC passes through the MR gap. ATC at Q* is $36, so economic profit is <strong>($76 − $36) × 8 = $320</strong>.</p><p class="muted">Your diagnosis and graph are saved on this browser.</p><button class="btn" data-action="review">Back to companies →</button></div>`;
  const count=s.stage===1?model.curves[tool].samples.length: s.stage===2?1:2;
  const prompt=s.stage===1?`Tap ${count} points to draw ${activeTool().label}${segmentName(tool)?` · ${segmentName(tool).toLowerCase()}`:''}.`:s.stage===2?(s.output?'Tap the price on demand.':'Tap MC at the chosen output.'):'Tap two opposite corners of the profit area.';
  return `<div class="drawing-status"><div><p id="drawing-instruction">${prompt}</p><span class="point-progress" aria-label="${pending.length} of ${count} points placed">${Array.from({length:count},(_,i)=>`<i class="${i<pending.length?'placed':''}"></i>`).join('')}</span></div><div class="canvas-actions"><button class="text-button" data-action="undo" ${!pending.length?'disabled':''}>Undo point</button>${s.stage===1&&s.curves[tool]?'<button class="text-button" data-action="redraw">Redraw curve</button>':''}${s.stage===1&&tool==='mrLower'?`<button class="text-button" data-action="zoom">${isDetail()?'Full graph':'Zoom lower MR'}</button>`:''}</div></div>`;

}
function feedbackMarkup(){
  return `<div id="feedback" role="status" aria-live="polite">${feedback?`<div class="feedback ${feedback.good?'success':'error'}"><strong>${feedback.good?'✓':'↳'}</strong><span>${feedback.message}</span></div>`:''}</div>`;
}
function render(){
  const solved=companies.filter(c=>progress.cases[c.id]?.solved).length,c=company(),s=c?state():null;
  document.querySelector('#overall').innerHTML=`<div class="overall-label"><span>YOUR PROGRESS</span><strong>${solved} / ${companies.length} case solved</strong></div><div class="progress-track"><div style="width:${solved/companies.length*100}%"></div></div><small>${storageFailed?'Storage unavailable; progress lasts this session.':'Progress saved automatically on this browser'}</small>`;
  app.innerHTML=`<section class="company-section"><div class="section-label"><span class="section-number">01</span><h2>Choose a company</h2><span class="muted small">Start with Coca-Cola. More companies will come later.</span></div><div class="company-grid">${companies.map(x=>`<button class="company-card ${c?.id===x.id?'selected':''}" data-company="${x.id}" aria-pressed="${c?.id===x.id}"><span class="company-mark coca-cola">${x.mark}</span><span class="company-copy"><strong>${x.name}</strong><small>${x.sector}</small></span><span class="company-state">${progress.cases[x.id]?.solved?'✓':c?.id===x.id?'●':'↗'}</span></button>`).join('')}</div></section>${!c?`<section class="welcome"><p class="eyebrow">A LITTLE DETECTIVE WORK. A LOT OF ECONOMICS.</p><h2>What’s the story behind the market?</h2><p>Choose Coca-Cola to open the case. Connect what you know with clues in the paragraph, decide on the market structure, and build its graph.</p><div class="welcome-steps"><span>01 Read the clues</span><span>02 Diagnose</span><span>03 Draw & label</span><span>04 Find & shade</span></div></section>`:`<div class="exercise-top"><div class="section-label"><span class="section-number">02</span><h2>The ${c.name} case</h2></div><button class="text-button" data-action="reset">Restart this case ↻</button></div><div class="steps" aria-label="Exercise progress">${['Diagnose','Draw curves','Find output & price','Shade profit'].map((n,i)=>`<div class="step ${s.stage===i?'active':''} ${s.stage>i?'done':''}" ${s.stage===i?'aria-current="step"':''}><span>${s.stage>i?'✓':i+1}</span>${n}</div>`).join('')}</div><div class="workspace ${s.stage>0&&s.stage<4?'is-drawing':''}"><section class="case-panel"><p class="eyebrow">THE CASE FILE <span class="fictional">COLA MARKET</span></p><h3>A familiar brand. <br>Look a little closer.</h3><p class="story">${c.story}</p><p class="fiction-note">Focus on the cola soft-drink market. The classification depends on which market you are studying.</p><div class="divider"></div>${s.stage===0?`<h3 class="question">What’s your diagnosis?</h3><p class="muted small">Think about rivals, product differences, and how easy it is to enter this market.</p><div class="answers">${structures.map((x,i)=>`<button class="answer" data-choice="${x.id}"><span class="answer-number">${i+1}</span><span><strong>${x.title}</strong><small>${x.sub}</small></span><span class="radio-dot"></span></button>`).join('')}</div>${feedbackMarkup()}`:`<div class="diagnosis"><span class="status-label">✓ DIAGNOSIS CONFIRMED</span><h3>Oligopoly</h3><p class="diagnosis-explanation">The clues point to differentiated brands, entry barriers, and decisions shaped by major rivals.</p></div>${schedule()}`}</section><section class="graph-panel"><div class="graph-heading"><div><p class="eyebrow">THE FIRM’S PRODUCT MARKET</p><h3>${['Make a diagnosis. Then make your mark.','Build the matching curves','Find output. Then read price.','Make economic profit visible','Your completed graph'][s.stage]}</h3></div><span class="graph-stage">${s.stage===4?'COMPLETE':`STEP ${s.stage+1} OF 4`}</span></div>${s.stage&&s.stage<4?`${drawingToolbar(s)}${controls(s)}${feedbackMarkup()}<div class="graph-canvas">${graph(s)}<span class="graph-readout" aria-hidden="true">${isDetail()?'Lower MR · zoomed view':'Tap to draw'}</span></div>`:s.stage===4?`${graph(s)}<div class="legend">${[['demandUpper','D: demand'],['mrUpper','MR: marginal revenue'],['mc','MC: marginal cost'],['atc','ATC: average total cost']].filter(([k])=>s.curves[k]||k==='demandUpper'&&s.curves.demandLower||k==='mrUpper'&&s.curves.mrLower).map(([k,n])=>`<span><i style="background:${colors[k]}"></i>${n}</span>`).join('')}${s.shade?'<span><i class="shade-gold"></i>Economic profit</span>':''}</div>`:''}${s.stage===0||s.stage===4?controls(s):''}${s.stage===4?feedbackMarkup():''}</section></div>`}`;
  bind();
}
function plot(point){
  const s=state();
  if(!inBounds(point))return say('Tap inside the graph.');
  if(s.stage===1){
    if(!model.curves[tool])return say(validateCurve(tool,[]));
    pending.push(point);
    if(pending.length<model.curves[tool].samples.length){feedback=null;render();return;}
    const pts=pending;pending=[];const error=validateCurve(tool,pts);if(error)return say(error);
    s.curves[tool]=pts;
    if(curveKeys.every(k=>s.curves[k])){s.stage=2;save();return say('Curves complete. Now mark output and price.',true);}
    const name=activeTool().label;tool=curveKeys.find(k=>!s.curves[k]);detail=true;save();say(`${name} looks right. Next curve selected.`,true);
  }else if(s.stage===2){
    const price=Boolean(s.output);
    if(!validatePoint([model.quantity,price?model.price:model.cost],point))return say(price?'Read price from demand at Q*, not from MC or MR.':'Try again: choose MC at the quantity of the demand kink.');
    if(price){s.price=point;s.stage=3;}else s.output=point;
    save();say(price?'Price marked. Shade profit next.':'Output marked. Now tap price on demand.',true);
  }else if(s.stage===3){
    pending.push(point);if(pending.length<2){feedback=null;render();return;}
    const pts=pending;pending=[];
    if(!validateShade(pts))return say('That isn’t the profit area. Shade between price and ATC, from 0 to Q*.');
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
    state().choice=chosen.id;state().stage=1;tool=curveKeys[0];save();say('Correct: oligopoly. Choose a color and start drawing.',true);
    if(window.matchMedia('(max-width: 760px)').matches)app.querySelector('.graph-panel').scrollIntoView({block:'start'});
  });
  app.querySelectorAll('[data-tool]').forEach(el=>el.onclick=()=>{
    const group=drawingTools.find(t=>t.id===el.dataset.tool);
    chooseTool(group.keys.find(k=>!state().curves[k])||group.keys[0]);
  });
  app.querySelectorAll('[data-segment]').forEach(el=>el.onclick=()=>chooseTool(el.dataset.segment));
  const svg=app.querySelector('#graph');
  if(svg){
    const mappedPoint=e=>{
      const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
      const mapped=p.matrixTransform(svg.getScreenCTM().inverse());
      if(mapped.x<54||mapped.x>598||mapped.y<36||mapped.y>382)return null;
      return [Math.max(0,Math.min(16,(mapped.x-62)/33)),Math.max(0,Math.min(110,(374-mapped.y)/3))];
    };
    const snap=point=>{
      // Snap within a small screen-space radius, so a near miss on a phone isn't graded as an economics error.
      const candidates=state().stage===1?model.curves[tool].samples:state().stage===2?[[8,36],[8,76]]:[[0,36],[8,76],[0,76],[8,36]];
      const matrix=svg.getScreenCTM();
      const available=candidates.filter(p=>!pending.some(q=>Math.abs(p[0]-q[0])<.1&&Math.abs(p[1]-q[1])<.1));
      const distance=p=>Math.hypot((X(p[0])-X(point[0]))*matrix.a,(Y(p[1])-Y(point[1]))*matrix.d);
      const nearest=available.sort((a,b)=>distance(a)-distance(b))[0];
      return nearest&&distance(nearest)<18?[...nearest]:[Math.round(point[0]*2)/2,Math.round(point[1])];
    };
    const preview=point=>{
      cursor=point;
      const readout=app.querySelector('.graph-readout');if(readout)readout.textContent=`Q ${fmt(point[0])} · $${fmt(point[1])}`;
      const path=svg.querySelector('#drawing-preview');
      if(!path||!pending.length)return;
      const [first]=pending;
      path.setAttribute('stroke',state().stage===3?'#eda300':colors[tool]);
      if(state().stage===3){
        path.setAttribute('d',`M${X(first[0])} ${Y(first[1])}H${X(point[0])}V${Y(point[1])}H${X(first[0])}Z`);
        path.setAttribute('fill','#eda30022');
      }else path.setAttribute('d',[...pending,point].map(([x,y],i)=>`${i?'L':'M'}${X(x)} ${Y(y)}`).join(' '));
    };
    svg.onclick=e=>{
      if(![1,2,3].includes(state().stage))return;
      const point=mappedPoint(e);if(point)plot(snap(point));
    };
    svg.onpointermove=e=>{if(e.pointerType==='touch')return;const point=mappedPoint(e);if(point)preview(snap(point));};
    svg.onpointerleave=()=>{svg.querySelector('#drawing-preview')?.setAttribute('d','');};
    svg.onkeydown=e=>{
      if(![1,2,3].includes(state().stage))return;
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();
        const step=isDetail()?.1:.5;
        cursor=[Math.max(0,Math.min(16,cursor[0]+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0))),Math.max(0,Math.min(110,cursor[1]+(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)))];
        preview(cursor);const dot=svg.querySelector('#keyboard-cursor');dot.setAttribute('cx',X(cursor[0]));dot.setAttribute('cy',Y(cursor[1]));dot.setAttribute('visibility','visible');
      }else if(e.key==='Enter'||e.key===' '){e.preventDefault();plot(snap(cursor));app.querySelector('#graph')?.focus({preventScroll:true});}
      else if(e.key==='Escape'){pending=[];feedback=null;render();app.querySelector('#graph')?.focus({preventScroll:true});}
    };
  }
  app.querySelectorAll('[data-action]').forEach(el=>el.onclick=()=>{
    if(el.dataset.action==='undo'){pending.pop();feedback=null;render();}
    if(el.dataset.action==='guides'){guides=!guides;render();}
    if(el.dataset.action==='zoom'){detail=!detail;render();}
    if(el.dataset.action==='redraw'){delete state().curves[tool];pending=[];feedback=null;save();render();}
    if(el.dataset.action==='reset')resetDialog();
    if(el.dataset.action==='review'){progress.current=null;pending=[];feedback=null;save();render();window.scrollTo({top:0,behavior:'smooth'});}
  });
}
document.querySelector('#guide-open').onclick=()=>document.querySelector('#guide').showModal();
document.querySelector('#guide-close').onclick=()=>document.querySelector('#guide').close();
render();
