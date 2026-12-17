import { introductoryModels, introductionMarkup, bindLearningInteractions, referenceMarkup } from './intro.js';
import { companies, structures, colors, curveConfirmation, curveKeysFor, diagnosisFeedback, pointCounts, axisLabels, axesComplete, validateAxisLabel, alignGraph, validateGraph, inBounds, validateCurve, graphGeometry, validatePoint, validateShade, blankCase, parseProgress } from './economics.js';
const storageKey='learnhw-market-structures-v2';
let progress, storageFailed=false;
try { progress=parseProgress(localStorage.getItem(storageKey)); } catch { progress=parseProgress(null);storageFailed=true; }
let tool=curveKeysFor(companies.find(c=>c.id===progress.current)?.structure)[0],pending=[],feedback=null;
let cursor=[8,60],axisChoice=null;
const openReferences=new Set();
let showStart=!['#learn','#practice'].includes(window.location.hash);
let showIntroduction=window.location.hash==='#learn',introIndex=0,introLine='demand';
const drawingTools=()=>[
  {id:'demand',label:'D',name:'Demand',keys:kind()==='oligopoly'?['demandUpper','demandLower']:['demand']},
  {id:'mr',label:'MR',name:'Marginal revenue',keys:kind()==='oligopoly'?['mrUpper','mrLower']:['mr']},
  {id:'mc',label:'MC',name:'Marginal cost',keys:['mc']},
  {id:'atc',label:'ATC',name:'Average total cost',keys:['atc']}
];
const activeTool=()=>drawingTools().find(t=>t.keys.includes(tool));
const segmentName=key=>({demandUpper:'Left of kink',demandLower:'Right of kink',mrUpper:'Upper segment',mrLower:'Lower segment'})[key];
function chooseTool(key){tool=key;pending=[];feedback=null;cursor=[8,60];render();}

const app=document.querySelector('#app');
const company=()=>companies.find(c=>c.id===progress.current);
const state=()=>progress.cases[progress.current];
const kind=()=>company()?.structure??'oligopoly';
const keys=()=>curveKeysFor(kind());
const geometry=curves=>graphGeometry(curves,kind());
function save(){try{localStorage.setItem(storageKey,JSON.stringify(progress));}catch{storageFailed=true;}}
function say(message,good=false){feedback={message,good};render();}
function selectCompany(id){axisChoice=null;progress.current=id;progress.cases[id]||=blankCase();tool=keys().find(k=>!state().curves[k])||keys()[0];pending=[];feedback=null;save();render();}
function practiceAxes(s){
  return ['vertical','horizontal'].map(axis=>{
    const label=s.axes?.[axis],placed=label===(axis==='vertical'?'dollars':'quantity');
    const x=axis==='vertical'?62:350,y=axis==='vertical'?24:plotBottom()+27;
    const text=placed?axisLabels[label]:`${axis==='vertical'?'Vertical':'Horizontal'} axis · tap to label`;
    return placed?`<text class="axis-title placed-axis" data-axis="${axis}" x="${x}" y="${y}">${text}</text>`:`<g class="axis-drop-target" data-place-axis="${axis}" role="button" tabindex="0" aria-label="Label ${axis} axis"><rect x="${x-5}" y="${y-21}" width="${axis==='vertical'?330:245}" height="32"/><text class="axis-title" x="${x}" y="${y}">${text}</text></g>`;
  }).join('');
}
function axisControls(s){
  return `<section class="axis-labeling" aria-labelledby="axis-instruction"><p id="axis-instruction">Choose a label, then tap the axis it belongs to.</p><div class="axis-label-options" role="group" aria-label="Axis labels">${Object.entries(axisLabels).map(([id,label])=>`<button class="axis-label-option ${axisChoice===id?'is-selected':''}" data-axis-label="${id}" aria-pressed="${axisChoice===id}">${label}</button>`).join('')}</div><div class="axis-placement">${['vertical','horizontal'].map(axis=>`<button class="axis-place-button ${s.axes[axis]?'is-complete':''}" data-place-axis="${axis}" ${s.axes[axis]?'disabled':''}><span>${axis==='vertical'?'Vertical':'Horizontal'} axis</span><strong>${s.axes[axis]?`${axisLabels[s.axes[axis]]} ✓`:'Tap to place your label'}</strong></button>`).join('')}</div></section>`;
}
function placeAxisLabel(axis){
  if(!axisChoice)return say('Choose a label above, then tap the matching axis.');
  const error=validateAxisLabel(axis,axisChoice);if(error)return say(error);
  const s=state();s.axes[axis]=axisChoice;axisChoice=null;
  if(axesComplete(s.axes)&&keys().every(key=>s.curves[key]))s.stage=2;
  save();say(axesComplete(s.axes)?'Axes labeled. You can draw the curves now.':`${axis==='vertical'?'Vertical':'Horizontal'} axis labeled. Label the other axis next.`,true);
}
const X=x=>62+x*33,Y=y=>330-y*2.6;
const plotBottom=()=>kind()==='oligopoly'?590:408;
const minimumY=()=>kind()==='oligopoly'?-100:-30;
function graph(s){
  const g=geometry(s.curves);
  let svg=`<svg id="graph" viewBox="0 0 640 ${plotBottom()+37}" tabindex="0" role="group" aria-roledescription="drawing canvas" aria-labelledby="graph-title graph-desc"><title id="graph-title">Qualitative firm graph</title><desc id="graph-desc">Unnumbered axes: price, cost and revenue vertically; quantity horizontally. Choose a colored curve and tap to draw. Arrow keys move the cursor; Enter places a point; Escape clears pending points.</desc><defs><clipPath id="plot"><rect x="62" y="44" width="528" height="${plotBottom()-44}"/></clipPath></defs><path class="axis" d="M62 40V${plotBottom()}M62 330H598"/>${practiceAxes(s)}<g clip-path="url(#plot)">`;
  if(s.shade&&s.shade!==true){
    svg+=`<rect class="result-area" x="${X(0)}" y="${Y(Math.max(g.price,g.cost))}" width="${g.quantity*33}" height="${Math.abs(g.price-g.cost)*2.6}" fill="${g.outcome==='loss'?'#da0016':'#eda300'}" opacity=".22"/>`;
  }
  for(const key of Object.keys(s.curves)){
    let points;
    if(key==='atc')points=Array.from({length:161},(_,i)=>{const q=i/10;return [X(q),Y(g.atc.value(q))];});
    else{
      const line=g.lines[key],kink=g.quantity??line.right[0];
      const domain=key==='demandUpper'||key==='mrUpper'?[0,kink]:key==='demandLower'||key==='mrLower'?[g.quantity??line.left[0],16]:[0,16];
      points=domain.map(q=>[X(q),Y(line.value(q))]);
    }
    svg+=`<path class="student-curve" data-curve="${key}" d="${points.map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' ')}" fill="none" stroke="${colors[key]}" stroke-width="2.5" ${key.startsWith('mr')?'stroke-dasharray="8 4"':''}/>`;
  }
  if(s.stage===1&&axesComplete(s.axes)&&tool.startsWith('mr')){
    const dKey=tool==='mr'?'demand':tool==='mrUpper'?'demandUpper':'demandLower',d=g.lines[dKey];
    if(d){
      const slope=kind()==='pure-competition'?0:2*d.slope;
      const domain=tool==='mrUpper'?[0,d.right[0]]:tool==='mrLower'?[d.left[0],16]:[0,16];
      svg+=`<path class="snap-guide" data-snap-guide="mr" d="${domain.map((q,i)=>`${i?'L':'M'}${X(q)} ${Y(d.intercept+slope*q)}`).join(' ')}"/>`;
    }
  }
  if(g.gap){
    svg+=`<path d="M${X(g.quantity)} ${Y(g.gap[0])}V${Y(g.gap[1])}" stroke="#da0016" stroke-width="1.5" stroke-dasharray="2 5"/>`;
  }
  if(s.output)svg+=`<path d="M${X(g.quantity)} ${Y(g.price)}V${Y(0)}" class="projection"/><circle cx="${X(g.quantity)}" cy="${Y(g.output[1])}" r="5" fill="#5d711b"/>`;
  if(s.price)svg+=`<path d="M62 ${Y(g.price)}H${X(g.quantity)}" class="projection"/><circle cx="${X(g.quantity)}" cy="${Y(g.price)}" r="5" fill="#2572a5"/>`;
  if(s.shade)svg+=`<path d="M62 ${Y(g.cost)}H${X(g.quantity)}" class="projection"/>`;
  svg+='</g><g><circle id="snap-indicator" r="9" visibility="hidden" pointer-events="none"/><path id="drawing-preview" fill="none" stroke-dasharray="5 4" stroke-width="2" pointer-events="none"/>';
  pending.forEach(([x,y])=>svg+=`<circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="${colors[tool]||'#da0016'}"/>`);
  svg+='</g>';
  if(s.output)svg+=`<text class="tick symbolic-label" x="${X(g.quantity)+6}" y="${Y(0)+18}">Q*</text>`;
  if(s.price)svg+=`<text class="tick symbolic-label" x="43" y="${Y(g.price)+4}" text-anchor="end">P*</text>`;
  if(s.shade)svg+=`<text class="tick symbolic-label" x="43" y="${Y(g.cost)+4}" text-anchor="end">ATC*</text>`;
  // Label accepted curves directly, using positions taken from the student's drawing.
  for(const [key,label] of [[kind()==='oligopoly'?'demandLower':'demand',kind()==='pure-competition'?'D = MR':'D'],[kind()==='oligopoly'?'mrUpper':'mr','MR'],['mc','MC'],['atc','ATC']]){
    if(!s.curves[key]||(kind()==='pure-competition'&&key==='mr'))continue;
    const q=key==='atc'?g.atc.right[0]:key==='mrUpper'||key==='mr'?(g.quantity??g.lines[key].right[0])*.55:key==='mc'?13:Math.min(14,g.quantity+2);
    const y=key==='atc'?g.atc.value(q):g.lines[key].value(q);
    if(y>-25&&y<105)svg+=`<text class="curve-label" x="${X(q)+7}" y="${Y(y)-8}" fill="${colors[key]}">${label}</text>`;
  }
  return svg+'<circle id="keyboard-cursor" r="7" fill="none" stroke="#191919" stroke-width="1.5" visibility="hidden"/></svg>';
}
function modelNote(){return `<p class="model-caption">${company().modelNote}</p>`;}
function drawingToolbar(s){
  if(s.stage!==1||!axesComplete(s.axes))return '';
  const active=activeTool();
  return `<div class="drawing-toolbar"><div class="tool-palette" role="group" aria-label="Curve tools">${drawingTools().map(t=>{
    const done=t.keys.every(k=>s.curves[k]);
    return `<button class="curve-tool ${active.id===t.id?'is-active':''}" data-tool="${t.id}" aria-pressed="${active.id===t.id}" style="--curve-color:${colors[t.keys[0]]}" aria-label="${t.name}${done?', complete':''}"><span class="tool-swatch ${t.id==='atc'?'curved':''} ${t.id==='mr'?'dashed':''}" aria-hidden="true"></span><strong>${t.label}</strong><span class="tool-name">${t.name}</span>${done?'<span class="tool-check" aria-label="complete">✓</span>':''}</button>`;
  }).join('')}</div><div class="drawing-options">${active.keys.length>1?`<div class="segment-tools" role="group" aria-label="${active.name} segments">${active.keys.map(k=>`<button data-segment="${k}" aria-pressed="${tool===k}" class="segment-tool ${tool===k?'is-active':''}">${segmentName(k)}${s.curves[k]?' ✓':''}</button>`).join('')}</div>`:'<span></span>'}</div></div>`;
}
function controls(s){

  const g=geometry(s.curves);
  if(s.stage===1&&!axesComplete(s.axes))return axisControls(s);
  if(s.stage===4)return `<div class="result"><span class="status-label">✓ CASE SOLVED</span><h3>You connected the clues.</h3><p>MR follows demand, ${kind()==='oligopoly'?'MC passes through the MR gap':'MC intersects MR to select output'}, and MC crosses ATC at its minimum.</p><p>You marked Q* ${kind()==='oligopoly'?'at the demand kink':'where MR meets MC'} and P* on demand. ${g.outcome==='normal'?'Price equals ATC, so economic profit is zero.':g.outcome==='loss'?'ATC is above price, so your shaded area shows an economic loss.':'Price is above ATC, so your shaded area shows economic profit.'}</p><p class="muted">Your graph and progress are saved.</p><button class="btn" data-action="review">Back to companies →</button></div>`;
  if(s.stage===3&&g.outcome==='normal')return '<div class="drawing-status"><p id="drawing-instruction">Price equals ATC. Is there an area to shade?</p><button class="btn" data-action="no-area">No economic profit</button></div>';
  const count=s.stage===1?pointCounts[tool]: s.stage===2?1:2;
  const prompt=s.stage===1?`Tap ${count} points to draw ${activeTool().label}${segmentName(tool)?` · ${segmentName(tool).toLowerCase()}`:''}.`:s.stage===2?(s.output?'Tap the price on demand.':kind()==='oligopoly'?'Tap MC at the chosen output.':'Tap where MR meets MC.'):`Tap opposite corners of the ${g.outcome} area.`;
  const mrHint=s.stage===1&&tool.startsWith('mr')?(kind()==='pure-competition'?'Sketch MR along demand at the market price. Close drawings are tidied automatically.':kind()==='oligopoly'?'Sketch MR roughly twice as steep as its demand segment, starting at about the same height when extended. Close drawings are tidied automatically.':'Sketch MR roughly twice as steep as demand, starting near the same height on the vertical axis. Close drawings are tidied automatically.') : '';
  return `<div class="drawing-status"><div><p id="drawing-instruction">${prompt}</p><span class="point-progress" aria-label="${pending.length} of ${count} points placed">${Array.from({length:count},(_,i)=>`<i class="${i<pending.length?'placed':''}"></i>`).join('')}</span></div><div class="canvas-actions"><button class="text-button" data-action="undo" ${!pending.length?'disabled':''}>Undo point</button>${s.stage===1&&s.curves[tool]?'<button class="text-button" data-action="redraw">Redraw curve</button>':''}</div></div>${mrHint?`<p class="mr-precision-note">${mrHint} The faint dashed guide follows your demand. Points snap when you draw near it.</p>`:''}`;

}
function feedbackMarkup(){
  return `<div id="feedback" role="status" aria-live="polite">${feedback?`<div class="feedback ${feedback.good?'success':'error'}"><strong>${feedback.good?'✓':'↳'}</strong><span>${feedback.message}</span></div>`:''}</div>`;
}
function render(){
  const solved=companies.filter(c=>progress.cases[c.id]?.solved).length,c=company(),s=c?state():null;
  document.querySelector('#overall').innerHTML=`<div class="overall-label"><span>YOUR PROGRESS</span><strong>${solved} / ${companies.length} ${companies.length===1?'case':'cases'} solved</strong></div><div class="progress-track"><div style="width:${solved/companies.length*100}%"></div></div><small>${storageFailed?'Storage unavailable; progress lasts this session.':'Progress saved automatically on this browser'}</small>`;
  const viewPicker=`<nav class="learning-path" aria-label="Choose learning or practice"><button class="path-option practice-option ${!showStart&&!showIntroduction?'is-current':''}" data-view="practice" aria-label="Practice with companies" aria-pressed="${!showStart&&!showIntroduction}"><span><span class="path-kicker">PUT YOUR KNOWLEDGE TO WORK</span><strong>Practice</strong><small>Choose a company. Diagnose its market. Draw the graph.</small><span class="path-cta">Start practicing</span></span></button><button class="path-option ${!showStart&&showIntroduction?'is-current':''}" data-view="learn" aria-label="Learn the four models" aria-pressed="${!showStart&&showIntroduction}"><span><span class="path-kicker">NEED A REFRESHER?</span><strong>Review / Learn</strong><small>Explore the four models with animated examples and clickable graphs.</small><span class="path-cta">Explore the models</span></span></button></nav>`;
  if(showStart){app.innerHTML=`<section class="start-screen" aria-labelledby="start-heading"><p class="eyebrow">CHOOSE WHERE TO START</p><h2 id="start-heading">Do you want to review, learn, or practice?</h2><p>Practice is the main activity. Review the models whenever you need a refresher.</p>${viewPicker}</section>`;bindViewPicker();return;}

  if(showIntroduction){app.innerHTML=viewPicker+introductionMarkup(introIndex,introLine);bindViewPicker();bindIntroduction();return;}
  app.innerHTML=viewPicker+`<section class="company-section"><div class="section-label"><span class="section-number">01</span><h2>Choose a company</h2><span class="muted small">Eight companies. Four market structures.</span></div><div class="company-grid">${companies.map(x=>`<button class="company-card ${c?.id===x.id?'selected':''}" data-company="${x.id}" aria-pressed="${c?.id===x.id}"><span class="company-mark ${x.id}">${x.mark}</span><span class="company-copy"><strong>${x.name}</strong><small>${x.sector}</small></span><span class="company-state">${progress.cases[x.id]?.solved?'✓':c?.id===x.id?'●':'↗'}</span></button>`).join('')}</div></section>${!c?`<section class="welcome"><h2>What’s the story behind the market?</h2><p>Choose a company to open its case. Connect what you know with clues in the paragraph, decide on the market structure, and build its graph.</p><div class="welcome-steps"><span>01 Read the clues</span><span>02 Diagnose</span><span>03 Draw & label</span><span>04 Find & shade</span></div></section>`:`<div class="exercise-top"><div class="section-label"><span class="section-number">02</span><h2>The ${c.name} case</h2></div><button class="text-button" data-action="reset">Restart this case ↻</button></div><div class="steps" aria-label="Exercise progress">${['Diagnose','Draw curves','Find output & price','Shade area'].map((n,i)=>`<div class="step ${s.stage===i?'active':''} ${s.stage>i?'done':''}" ${s.stage===i?'aria-current="step"':''}><span>${s.stage>i?'✓':i+1}</span>${n}</div>`).join('')}</div><div class="workspace ${s.stage===0?'is-diagnosing':s.stage<4?'is-drawing':''}"><section class="case-panel"><p class="eyebrow">THE CASE FILE <span class="fictional">${c.sector}</span></p><h3>A familiar brand. <br>Look a little closer.</h3><p class="story">${c.story}</p><p class="fiction-note">${c.focus}</p><div class="divider"></div>${s.stage===0?`<h3 class="question">What’s your diagnosis?</h3><p class="muted small">Think about rivals, product differences, and how easy it is to enter this market.</p><div class="answers">${structures.map((x,i)=>`<button class="answer" data-choice="${x.id}"><span class="answer-number">${i+1}</span><span><strong>${x.title}</strong><small>${x.sub}</small></span><span class="radio-dot"></span></button>`).join('')}</div>${feedbackMarkup()}`:`<div class="diagnosis"><span class="status-label">✓ DIAGNOSIS CONFIRMED</span><h3>${structures.find(x=>x.id===c.structure).title}</h3><p class="diagnosis-explanation">${c.explanation}</p></div>${modelNote()}`}</section>${s.stage>0&&s.stage<4?referenceMarkup(kind(),openReferences.has(c.id)):''}${s.stage>0?`<section class="graph-panel"><div class="graph-heading"><div><p class="eyebrow">THE FIRM’S PRODUCT MARKET</p><h3>${s.stage===1&&!axesComplete(s.axes)?'Label your axes':['Make a diagnosis. Then make your mark.','Build the matching curves','Find output. Then read price.','Shade profit or loss','Your completed graph'][s.stage]}</h3></div><span class="graph-stage">${s.stage===4?'COMPLETE':`STEP ${s.stage+1} OF 4`}</span></div>${s.stage&&s.stage<4?`${drawingToolbar(s)}${controls(s)}${feedbackMarkup()}<div class="graph-canvas">${graph(s)}<span class="graph-readout" aria-hidden="true">Relationships matter, not exact positions</span></div>`:s.stage===4?`${graph(s)}<div class="legend">${[[kind()==='oligopoly'?'demandUpper':'demand','D: demand'],[kind()==='oligopoly'?'mrUpper':'mr','MR: marginal revenue'],['mc','MC: marginal cost'],['atc','ATC: average total cost']].filter(([k])=>s.curves[k]||k==='demandUpper'&&s.curves.demandLower||k==='mrUpper'&&s.curves.mrLower).map(([k,n])=>`<span><i style="background:${colors[k]}"></i>${n}</span>`).join('')}${s.shade&&s.shade!==true?`<span><i class="${geometry(s.curves).outcome==='loss'?'shade-loss':'shade-gold'}"></i>Economic ${geometry(s.curves).outcome}</span>`:''}</div>`:''}${s.stage===0||s.stage===4?controls(s):''}${s.stage===4?feedbackMarkup():''}</section>`:''}</div>`}`;
  bindViewPicker();bind();
}
function plot(point){
  const s=state();
  if(!inBounds(point))return say('Tap inside the graph.');
  if(s.stage===1){
    if(!axesComplete(s.axes))return say('Label both axes before drawing curves.');
    if(!pointCounts[tool])return;
    pending.push(point);
    if(pending.length<pointCounts[tool]){feedback=null;render();return;}
    const pts=pending;pending=[];const error=validateCurve(tool,pts,s.curves,kind());if(error)return say(error);
    const aligned=alignGraph({...s.curves,[tool]:pts},kind());
    const alignmentError=validateGraph(aligned,false,kind());if(alignmentError)return say(alignmentError);
    const confirmation=curveConfirmation(company(),tool);
    s.curves=aligned;
    if(keys().every(k=>s.curves[k])){s.stage=2;save();return say(`${confirmation} Curves complete—now mark output and price.`,true);}
    tool=keys().find(k=>!s.curves[k]);save();say(`${confirmation} Next curve selected.`,true);
  }else if(s.stage===2){
    const price=Boolean(s.output),g=geometry(s.curves);
    if(!validatePoint(price?g.pricePoint:g.output,point))return say(price?'Read price from demand at Q*, not from MC or MR.':kind()==='oligopoly'?'Try again: choose MC at the quantity of the demand kink.':kind()==='pure-competition'?'Try again: choose where MC reaches the shared demand and MR line.':'Try again: output is where MR intersects MC, not where demand meets MC.');
    if(price){s.price=point;s.stage=3;}else s.output=point;
    save();say(price?'Price marked. Compare price and ATC next.':'Output marked. Now tap price on demand.',true);
  }else if(s.stage===3){
    pending.push(point);if(pending.length<2){feedback=null;render();return;}
    const pts=pending;pending=[];
    if(!validateShade(pts,s.curves,kind()))return say('Shade between your price and ATC at Q*, from the vertical axis to Q*.');
    s.shade=pts;s.stage=4;s.solved=true;save();say('Case solved. Your diagnosis, progress, and graph are saved.',true);
  }
}
function resetDialog(){
  document.querySelector('#reset-dialog')?.remove();
  const d=document.createElement('dialog');d.id='reset-dialog';d.innerHTML=`<h2>Restart the ${company().name} case?</h2><p>This clears its diagnosis, curves, and progress.</p><div class="dialog-actions"><button class="btn secondary" id="cancel-reset">Keep my work</button><button class="btn" id="confirm-reset">Restart case</button></div>`;
  document.body.append(d);d.querySelector('#cancel-reset').onclick=()=>d.close();d.querySelector('#confirm-reset').onclick=()=>{progress.cases[progress.current]=blankCase();axisChoice=null;tool=keys()[0];pending=[];feedback=null;save();d.close();render();};d.showModal();
}
function bind(){
  const reference=app.querySelector('.practice-reference');
  const referenceCompany=company()?.id;
  if(reference)reference.ontoggle=()=>{
    if(!reference.isConnected)return;
    if(reference.open)openReferences.add(referenceCompany);else openReferences.delete(referenceCompany);
    reference.querySelector('[data-reference-label]').textContent=`${reference.open?'Hide':'Show'} reference graph`;
  };
  app.querySelectorAll('[data-company]').forEach(el=>el.onclick=()=>selectCompany(el.dataset.company));
  app.querySelectorAll('[data-choice]').forEach(el=>el.onclick=()=>{
    const chosen=structures.find(x=>x.id===el.dataset.choice);
    if(chosen.id!==company().structure)return say(diagnosisFeedback(company(),chosen.id));
    state().choice=chosen.id;state().stage=1;tool=keys()[0];save();say(`Correct: ${chosen.title.toLowerCase()}. Label both axes to begin your graph.`,true);
    if(window.matchMedia('(max-width: 760px)').matches)app.querySelector('.graph-panel').scrollIntoView({block:'start'});
  });
  app.querySelectorAll('[data-axis-label]').forEach(button=>button.onclick=()=>{axisChoice=button.dataset.axisLabel;feedback=null;render();});
  app.querySelectorAll('[data-place-axis]').forEach(target=>{
    target.onclick=event=>{event.stopPropagation();placeAxisLabel(target.dataset.placeAxis);};
    if(target.tagName.toLowerCase()==='g')target.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();event.stopPropagation();placeAxisLabel(target.dataset.placeAxis);}};
  });
  app.querySelectorAll('[data-tool]').forEach(el=>el.onclick=()=>{
    const group=drawingTools().find(t=>t.id===el.dataset.tool);
    chooseTool(group.keys.find(k=>!state().curves[k])||group.keys[0]);
  });
  app.querySelectorAll('[data-segment]').forEach(el=>el.onclick=()=>chooseTool(el.dataset.segment));
  const svg=app.querySelector('#graph');
  if(svg){
    const mappedPoint=e=>{
      const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
      const mapped=p.matrixTransform(svg.getScreenCTM().inverse());
      if(mapped.x<54||mapped.x>598||mapped.y<36||mapped.y>plotBottom()+8)return null;
      return [Math.max(0,Math.min(16,(mapped.x-62)/33)),Math.max(minimumY(),Math.min(110,(330-mapped.y)/2.6))];
    };
    let snapped=false;
    const snap=point=>{
      snapped=false;
      // Only snap to the student's own vertices and intersections; no template targets.
      const s=state(),g=geometry(s.curves);
      let candidates=s.stage===1?Object.values(s.curves).flat():s.stage===2?[g.output,g.pricePoint]:[[0,g.cost],[g.quantity,g.price],[0,g.price],[g.quantity,g.cost]];
      if(s.stage===1&&tool==='atc')candidates=pending.length===1&&g.lines.mc?[[point[0],g.lines.mc.value(point[0])]]:[];
      const matrix=svg.getScreenCTM();
      if(s.stage===1&&axesComplete(s.axes)){
        // Touch assistance follows the student's demand line, not a hidden reference graph.
        const dKey=tool==='mr'?'demand':tool==='mrUpper'?'demandUpper':tool==='mrLower'?'demandLower':null;
        if(dKey&&g.lines[dKey]){
          const d=g.lines[dKey],slope=kind()==='pure-competition'?0:2*d.slope;
          const intercept=d.intercept,screenSlope=-2.6*slope/33;
          const sx=X(point[0]),sy=Y(point[1]),startY=Y(intercept);
          const t=((sx-62)+screenSlope*(sy-startY))/(1+screenSlope*screenSlope);
          const foot=[t/33,(330-(startY+screenSlope*t))/2.6];
          const distance=Math.hypot((X(foot[0])-sx)*matrix.a,(Y(foot[1])-sy)*matrix.d);
          if(inBounds(foot)&&distance<12){snapped=true;return foot;}
        }
        if(kind()==='pure-competition'&&tool==='demand'&&pending.length===1&&Math.abs(Y(point[1])-Y(pending[0][1]))*matrix.d<12){snapped=true;return [point[0],pending[0][1]];}
      }
      const available=candidates.filter(p=>inBounds(p)&&!pending.some(q=>Math.hypot((p[0]-q[0])*33,(p[1]-q[1])*2.6)<5));
      const distance=p=>Math.hypot((X(p[0])-X(point[0]))*matrix.a,(Y(p[1])-Y(point[1]))*matrix.d);
      const nearest=available.sort((a,b)=>distance(a)-distance(b))[0];
      if(nearest&&distance(nearest)<12){snapped=true;return [...nearest];}
      return point;
    };
    const preview=point=>{
      cursor=point;
      const indicator=svg.querySelector('#snap-indicator');
      indicator.setAttribute('visibility',snapped?'visible':'hidden');
      indicator.setAttribute('cx',X(point[0]));indicator.setAttribute('cy',Y(point[1]));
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
      if(!axesComplete(state().axes))return say('Label both axes before drawing curves.');
      const point=mappedPoint(e);if(point)plot(snap(point));
    };
    svg.onpointermove=e=>{if(e.pointerType==='touch'||!axesComplete(state().axes)||![1,2,3].includes(state().stage))return;const point=mappedPoint(e);if(point)preview(snap(point));};
    svg.onpointerleave=()=>{svg.querySelector('#drawing-preview')?.setAttribute('d','');svg.querySelector('#snap-indicator')?.setAttribute('visibility','hidden');};
    svg.onkeydown=e=>{
      if(![1,2,3].includes(state().stage)||!axesComplete(state().axes))return;
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();
        const step=.25;
        cursor=[Math.max(0,Math.min(16,cursor[0]+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0))),Math.max(minimumY(),Math.min(110,cursor[1]+(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)))];
        snapped=false;preview(cursor);const dot=svg.querySelector('#keyboard-cursor');dot.setAttribute('cx',X(cursor[0]));dot.setAttribute('cy',Y(cursor[1]));dot.setAttribute('visibility','visible');
      }else if(e.key==='Enter'||e.key===' '){e.preventDefault();plot(snap(cursor));app.querySelector('#graph')?.focus({preventScroll:true});}
      else if(e.key==='Escape'){pending=[];feedback=null;render();app.querySelector('#graph')?.focus({preventScroll:true});}
    };
  }
  app.querySelectorAll('[data-action]').forEach(el=>el.onclick=()=>{
    if(el.dataset.action==='undo'){pending.pop();feedback=null;render();}
    if(el.dataset.action==='redraw'){
      const s=state();delete s.curves[tool];
      // Changing demand invalidates the MR derived from it, rather than trapping the student with stale dependencies.
      if(tool==='demandUpper'){delete s.curves.demandLower;delete s.curves.mrUpper;delete s.curves.mrLower;}
      if(tool==='demandLower')delete s.curves.mrLower;
      if(tool==='demand')delete s.curves.mr;
      if(tool==='mc')delete s.curves.atc;
      pending=[];feedback=null;save();render();
    }
    if(el.dataset.action==='no-area'){state().shade=true;state().stage=4;state().solved=true;save();say('Correct: no economic profit to shade.',true);}
    if(el.dataset.action==='reset')resetDialog();
    if(el.dataset.action==='review'){progress.current=null;pending=[];feedback=null;save();render();window.scrollTo({top:0,behavior:'smooth'});}
  });
}
render();

function changeView(view){
  showStart=false;
  showIntroduction=view==='learn';
  window.history.replaceState(null,'',showIntroduction?'#learn':'#practice');
  render();
  app.scrollIntoView({block:'start'});
}
function bindViewPicker(){
  app.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>changeView(button.dataset.view));
}
function bindIntroduction(){
  const focusCard=()=>{
    app.querySelector('#intro-card-title')?.focus({preventScroll:true});
    if(window.matchMedia('(max-width: 640px)').matches)app.querySelector('#intro-card')?.scrollIntoView({block:'start'});
  };
  app.querySelectorAll('[data-intro-index]').forEach(button=>button.onclick=()=>{introIndex=Number(button.dataset.introIndex);introLine='demand';render();focusCard();});
  app.querySelectorAll('[data-intro-action]').forEach(button=>button.onclick=()=>{
    const action=button.dataset.introAction;
    if(action==='practice'){changeView('practice');return;}
    if(action==='next')introIndex=Math.min(introductoryModels.length-1,introIndex+1);
    if(action==='previous')introIndex=Math.max(0,introIndex-1);
    introLine='demand';render();focusCard();
  });
  bindLearningInteractions(app,introIndex,introLine,line=>{introLine=line;});
}
