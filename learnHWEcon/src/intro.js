import { graphGeometry } from './economics.js';
const person='<circle cx="0" cy="-13" r="6"/><path d="M0-5V11M-9 4L0-3 9 4" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path class="person-leg leg-left" d="M0 10L-6 25" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path class="person-leg leg-right" d="M0 10L6 25" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>';
const storeIcon='<path d="M-30 20h60v35h-60zM-36 20l10-22h52l10 22M-12 55V31H5v24M13 31h11v12H13z" fill="none" stroke="currentColor" stroke-width="2.5"/>';
const towerIcon='<path d="M-20 55L0 10 20 55M-11 35h22M-16 47h32M-20 0a28 28 0 0 0 0 36M20 0a28 28 0 0 1 0 36M-11 6a16 16 0 0 0 0 22M11 6a16 16 0 0 1 0 22" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cy="10" r="4" fill="currentColor"/>';
export const introductoryModels=[
  {
    id:'pure-competition',title:'Pure competition',
    scenario:'Many farms sell the same grade of wheat. A buyer can replace one farm’s shipment with another’s.',
    facts:[['Sellers','Many small sellers'],['Products','Interchangeable'],['Entry','Relatively easy']],
    takeaway:'The individual seller accepts the market price.',
  },
  {
    id:'monopolistic-competition',title:'Monopolistic competition',
    scenario:'A café sells coffee alongside many other cafés. Customers also choose a favorite taste, location, or place to sit.',
    facts:[['Sellers','Many competing sellers'],['Products','Similar, with differences buyers value'],['Entry','New cafés can open']],
    takeaway:'A seller can charge a little more, but may lose customers.',
  },
  {
    id:'oligopoly',title:'Oligopoly',
    scenario:'Imagine a region served by a few major mobile networks. Building another network would require costly towers and equipment.',
    facts:[['Sellers','A few large sellers'],['Products','Can be similar or differentiated'],['Entry','Large costs or other barriers']],
    takeaway:'Each firm considers how its rivals might respond.',
  },
  {
    id:'monopoly',title:'Monopoly',
    scenario:'Imagine a town where homes receive water through one supplier’s pipe network, with no close alternative for household water delivery.',
    facts:[['Sellers','One seller in this market'],['Products','No close substitute'],['Entry','Strong barriers protect the supplier']],
    takeaway:'Customers have no close competing supplier to turn to.',
  }
];

const graphSketches={
  'pure-competition':{demand:[[0,60],[14,60]],mr:[[2,60],[12,60]],mc:[[0,20],[12,68]],atc:[[3,58],[6,44],[12,50]]},
  'monopolistic-competition':{demand:[[0,90],[12,42]],mr:[[0,90],[10,10]],mc:[[0,18],[12,42]],atc:[[2,45],[5,28],[12,36]]},
  oligopoly:{demandUpper:[[0,90],[6,72]],demandLower:[[6,72],[12,36]],mrUpper:[[0,90],[6,54]],mrLower:[[6,36],[10,-12]],mc:[[0,24],[10,54]],atc:[[2,50],[4,36],[9,48]]},
  monopoly:{demand:[[0,100],[12,28]],mr:[[0,100],[10,-20]],mc:[[0,16],[12,40]],atc:[[1,50],[4,24],[10,32]]}
};
const lineColors={demand:'#2572a5',mr:'#da0016',mc:'#5d711b',atc:'#9a5b18'};
const lineNames={demand:'D · Demand',mr:'MR · Marginal revenue',mc:'MC · Marginal cost',atc:'ATC · Average total cost'};
const X=q=>62+33*q,Y=p=>330-2.6*p;
function explanation(model,line){
  if(line==='demand'){
    if(model==='pure-competition')return {title:'Why D and MR are the same horizontal line',text:'This farm accepts the market price. Each extra sale earns that same price, so demand and marginal revenue coincide.',steps:[['Same product','Buyers can switch farms'],['Fixed market price','One farm cannot change it'],['One extra sale','Same extra revenue']]};
    if(model==='oligopoly')return {title:'Why demand has a kink',text:'Rivals leave a price rise unmatched, so many buyers leave. If rivals match a price cut, the firm gains fewer extra buyers.',steps:[['Raise price alone','Many customers switch away'],['Cut price; rivals match','Fewer extra customers won']]};
    return {title:'Why demand slopes downward',text:model==='monopoly'?'Even a single supplier must lower its price to sell more. A higher price can make customers buy less.':'At a higher café price, some customers choose another café. A lower price can attract more buyers.',steps:[['Higher price','Less quantity demanded'],['Lower price','More quantity demanded']]};
  }
  if(line==='mr')return {title:model==='oligopoly'?'Why MR is below demand—and has a gap':'Why MR is below demand',text:'Selling more requires a price cut on earlier sales too. MR counts the extra sale minus that lost revenue.',revenue:true,extra:model==='oligopoly'?'The bend in demand creates a jump between the two MR segments at the same output.':'For straight, downward-sloping demand, MR shares the price intercept and is twice as steep.'};
  if(line==='mc')return {title:'Why MC rises and crosses ATC at its minimum',text:'MC is the cost of making one more unit. It rises here as extra production uses more costly resources.',steps:[['MC below ATC','Pulls the average down'],['MC equals ATC','ATC reaches its minimum'],['MC above ATC','Pulls the average up']],extra:model==='oligopoly'?'Here MC passes through the MR gap. A small cost change within that gap can leave output unchanged.':''};
  return {title:'Why ATC is U-shaped',text:'ATC is total cost divided by output. At first, producing more spreads fixed costs. Later, extra production becomes increasingly costly.',steps:[['More units share rent','Average cost falls'],['Overtime or crowding','Average cost rises']],extra:'MC crosses the bottom: it stops pulling the average down and starts pulling it up.'};
}
const curveDefinitions={
  demand:'Demand (D) shows how much customers will buy at each price.',
  mr:'Marginal revenue (MR) is the change in total revenue from selling one more unit. Total revenue is price × quantity sold.',
  mc:'Marginal cost (MC) is the extra cost of producing one more unit.',
  atc:'Average total cost (ATC) is the cost per unit: total cost divided by quantity produced.'
};
const modelContexts={
  'pure-competition':'The farm exercises model an individual member farm selling a standardized crop, rather than the entire cooperative.',
  'monopolistic-competition':'The café and restaurant exercises show the short run. Over time, new sellers can enter and compete away economic profit.',
  oligopoly:'This kinked-demand model assumes rivals match price cuts but not price rises. It illustrates stable prices; it does not explain every oligopoly.',
  monopoly:'The USPS and electricity-distribution exercises simplify regulated services into a single-price monopoly model.'
};
function explanationMarkup(model,line){
  const content=explanation(model,line);
  return `<p class="line-definition">${lineNames[line]}</p><p class="curve-definition">${curveDefinitions[line]}${model==='pure-competition'&&line==='demand'?' Marginal revenue (MR) is the change in total revenue from selling one more unit. Here each extra sale earns the market price.':''}</p><h4 id="curve-explanation-title">${content.title}</h4><p>${content.text}</p>${content.revenue?'<div class="revenue-comparison"><div><small>BEFORE</small><strong>2 sold × $4</strong><span>Total revenue: $8</span></div><div><small>AFTER THE PRICE CUT</small><strong>3 sold × $3</strong><span>Total revenue: $9</span></div></div><div class="marginal-breakdown"><span>New sale <strong>+$3</strong></span><span>Price cut on 2 earlier sales <strong>−$2</strong></span><span>Extra revenue (MR) <strong>+$1</strong></span></div>':''}${content.steps?`<div class="reason-steps">${content.steps.map(([cause,effect])=>`<div><strong>${cause}</strong><span aria-hidden="true">→</span><span>${effect}</span></div>`).join('')}</div>`:''}${content.extra?`<p class="curve-extra">${content.extra}</p>`:''}`;
}
function graphSvg(model,selected,reference=false){
  const prefix=reference?'reference':'lesson';
  const curves=graphSketches[model],g=graphGeometry(curves,model),pure=model==='pure-competition';
  const visibleLines=pure?['demand','mc','atc']:['demand','mr','mc','atc'];
  const pathFor=key=>{
    if(key==='atc')return Array.from({length:161},(_,i)=>{const q=i/10;return [X(q),Y(g.atc.value(q))];});
    const line=g.lines[key],kink=g.quantity;
    const domain=key==='demandUpper'||key==='mrUpper'?[0,kink]:key==='demandLower'||key==='mrLower'?[kink,16]:[0,16];
    return domain.map(q=>[X(q),Y(line.value(q))]);
  };
  let svg=`<svg id="${prefix}-graph" viewBox="0 0 640 445" role="${reference?'img':'group'}" aria-labelledby="${prefix}-graph-title"><title id="${prefix}-graph-title">${reference?'Example firm graph for '+introductoryModels.find(m=>m.id===model).title:'Clickable example firm graph. Select a curve to explain its shape.'}</title><defs><clipPath id="${prefix}-plot"><rect x="62" y="44" width="528" height="364"/></clipPath></defs><path class="axis" d="M62 40V408M62 330H598"/><text class="axis-title" x="62" y="24">Price / Cost / Revenue ($)</text><text class="axis-title" x="560" y="435">Quantity (Q)</text>`;
  for(const key of visibleLines){
    const parts=key==='demand'&&model==='oligopoly'?['demandUpper','demandLower']:key==='mr'&&model==='oligopoly'?['mrUpper','mrLower']:[key];
    const paths=parts.map(part=>pathFor(part).map(([x,y],i)=>`${i?'L':'M'}${x} ${y}`).join(' '));
    const q=key==='atc'?g.atc.right[0]:key==='mr'?g.quantity*.5:key==='mc'?12:Math.min(14,g.quantity+3);
    const y=key==='atc'?g.atc.value(q):g.lines[parts[parts.length-1]].value(q);
    const label=key==='demand'&&pure?'D = MR':({demand:'D',mr:'MR',mc:'MC',atc:'ATC'})[key];
    svg+=`<g class="lesson-line ${selected===key?'is-selected':''}" ${reference?'':`data-explain-line="${key}" role="button" tabindex="0" aria-label="Explain ${lineNames[key]}" aria-pressed="${selected===key}" aria-controls="curve-explanation"`} style="--line-color:${lineColors[key]}"><g clip-path="url(#${prefix}-plot)">${paths.map(d=>`<path class="lesson-curve" d="${d}" stroke="${lineColors[key]}" ${key==='mr'?'stroke-dasharray="8 4"':''}/><path class="curve-hit-area" d="${d}"/>`).join('')}${key==='mr'&&g.gap?`<path class="lesson-curve" d="M${X(g.quantity)} ${Y(g.gap[0])}V${Y(g.gap[1])}" stroke="${lineColors[key]}" stroke-dasharray="2 5"/>`:''}</g><text x="${X(q)+6}" y="${Y(y)-8}" fill="${lineColors[key]}" class="curve-label">${label}</text></g>`;
  }
  const [minQ,minCost]=g.atc.minimum;
  svg+=`<circle class="atc-minimum-marker ${selected==='mc'||selected==='atc'?'is-selected':''}" cx="${X(minQ)}" cy="${Y(minCost)}" r="6" fill="#5d711b"/><path class="projection" d="M${X(g.quantity)} ${Y(g.price)}V330M62 ${Y(g.price)}H${X(g.quantity)}"/><text class="tick" x="${X(g.quantity)+6}" y="349">Q*</text><text class="tick" x="43" y="${Y(g.price)+4}" text-anchor="end">P*</text></svg>`;
  return svg;
}
const graphConnections={
  'pure-competition':'The wheat buyers switch farms when your price rises. For an individual price-taking farm, D is horizontal at the market price, and MR lies on that same line.',
  'monopolistic-competition':'Some café regulars stay when the price rises, while others leave. This gives the café a downward-sloping D curve. MR lies below D because selling more requires lowering the price on earlier sales too.',
  oligopoly:'When a network raises its price alone, many customers leave. When rivals match its price cut, fewer extra customers arrive. These two responses create the bend in D and the gap in MR in this model.',
  monopoly:'Water customers cannot switch to a close rival, but they can use less when the price rises. D therefore slopes downward. MR lies below D because the supplier must lower its price to sell more.'
};
function graphIntroduction(model){
  return `<div class="graph-introduction"><h4>Graph basics</h4><p><strong>Across:</strong> quantity sold. <strong>Up:</strong> dollars per unit.</p><p class="graph-connection">${graphConnections[model]}</p><p><strong>D:</strong> what customers will buy. <strong>MR:</strong> money from one more sale. <strong>MC:</strong> cost of making one more unit. <strong>ATC:</strong> average cost per unit.</p></div>`;
}
export function referenceMarkup(model,open=false){
  return `<details class="practice-reference" ${open?'open':''}><summary><span data-reference-label>${open?'Hide':'Show'} reference graph</span></summary><h4 id="reference-heading">${introductoryModels.find(m=>m.id===model).title}</h4><p class="reference-note">Compare curve shapes and relationships. Your sketch can use different positions.</p>${graphSvg(model,null,true)}<div class="reference-legend">${(model==='pure-competition'?['demand','mc','atc']:['demand','mr','mc','atc']).map(key=>`<span><i style="background:${lineColors[key]}"></i>${key==='demand'&&model==='pure-competition'?'D = MR':lineNames[key]}</span>`).join('')}</div><p class="reference-note">${model==='oligopoly'?'MC passes through the MR gap at the kink’s quantity.':'Find Q* where MR = MC.'} Read P* on demand above Q*.</p></details>`;
}
function exampleGraph(model,selected){
  const pure=model==='pure-competition',visibleLines=pure?['demand','mc','atc']:['demand','mr','mc','atc'];
  const svg=graphSvg(model,selected);
  return `<section class="intro-graph-section" aria-labelledby="example-graph-heading"><div class="example-graph-heading"><p class="eyebrow">CONNECT THE EXAMPLE TO ITS GRAPH</p><h3 id="example-graph-heading">Tap a curve. Learn its meaning and shape.</h3><p>${model==='oligopoly'?'Kinked-demand example':pure?'Price-taking firm':model==='monopolistic-competition'?'Short-run differentiated firm':'Single-price monopoly'} · No numbered axes</p></div><div class="example-graph-layout"><div><div class="lesson-graph-wrap">${svg}</div><div class="lesson-line-buttons" role="group" aria-label="Choose a curve explanation">${visibleLines.map(key=>`<button class="line-explain-button ${selected===key?'is-selected':''}" data-explain-line="${key}" style="--line-color:${lineColors[key]}" aria-pressed="${selected===key}" aria-controls="curve-explanation"><i aria-hidden="true"></i>${key==='demand'&&pure?'D = MR':({demand:'D',mr:'MR',mc:'MC',atc:'ATC'})[key]}</button>`).join('')}</div></div><aside id="curve-explanation" class="curve-explanation" aria-labelledby="curve-explanation-title" aria-live="polite">${explanationMarkup(model,selected)}</aside></div>${graphIntroduction(model)}</section>`;
}
function demoConfig(model){
  return model==='pure-competition'?{base:10,unit:'per wheat bag',names:['Your farm','Farm B','Farm C']}:model==='monopolistic-competition'?{base:3,unit:'per coffee',names:['Your café','Café B','Café C']}:model==='oligopoly'?{base:20,unit:'per month',names:['Network A','Network B','Network C']}:{base:10,unit:'per water unit',names:['Town Water']};
}
export function customerPositions(model,level=0,matched=false){
  const own=[[65,182],[100,182],[135,182],[65,234],[100,234],[135,234]],other=[[270,182],[305,182],[340,182],[465,182],[500,182],[535,182]];
  if(model==='oligopoly'){
    const baseline=[[75,188],[115,188],[280,188],[320,188],[480,188],[520,188]];
    if(level<0&&!matched)return [[55,182],[100,182],[145,182],[65,234],[110,234],[520,188]].map((p,i)=>({x:p[0],y:p[1],seller:i===5?'seller-c':'seller-a'}));
    if(level>0)return [[260,234],[500,234],...baseline.slice(2)].map((p,i)=>({x:p[0],y:p[1],seller:i===0||i===2||i===3?'seller-b':'seller-c'}));
    return baseline.map((p,i)=>({x:p[0],y:p[1],seller:i<2?'seller-a':i<4?'seller-b':'seller-c'}));
  }
  return own.map((p,i)=>{
    const leaving=model==='pure-competition'?(level>0):model==='monopolistic-competition'?(level===1?i>=3:level>=2?i>=1:false):(level===1?i===5:level>=2?i>=4:false);
    const target=leaving?(model==='monopoly'?[430+(i%2)*45,205]:other[model==='monopolistic-competition'?i-1:i]):p;
    return {x:target[0],y:target[1],seller:leaving?(model==='monopoly'?'uses-less':target[0]<400?'seller-b':'seller-c'):'seller-a'};
  });
}
function marketIllustration(model){
  const config=demoConfig(model),positions=customerPositions(model);
  const sellerX=model==='monopoly'?[100]:[100,300,500];
  return `<div class="live-market"><svg class="market-scene" viewBox="0 0 600 285" role="img" aria-labelledby="market-scene-title"><title id="market-scene-title">${model==='monopoly'?'Households can reduce water use when price rises.':'Customers can move between sellers as prices change.'}</title><path d="M25 266H575" stroke="#d9d5ca"/>${config.names.map((name,i)=>`<g transform="translate(${sellerX[i]},16)" class="scene-seller ${i===0?'chosen-seller':''}" data-seller="${i}">${model==='oligopoly'?towerIcon:storeIcon}<text y="83" text-anchor="middle" class="scene-seller-name">${name}</text><text y="110" text-anchor="middle" class="scene-price" data-scene-price="${i}">$${config.base}</text></g>`).join('')}${model==='monopoly'?'<g transform="translate(455,45)" class="use-less-destination"><path d="M-14 0C-38 32-15 50 0 43C20 36 14 20-14 0Z" fill="#539adc55"/><text y="69" text-anchor="middle">Use less water</text><text y="91" text-anchor="middle" class="scene-detail">No close rival</text></g>':''}${positions.map((p,i)=>`<g class="walking-customer" data-person="${i}" data-destination="${p.seller}" style="transform:translate(${p.x}px,${p.y}px)" aria-hidden="true">${person}</g>`).join('')}</svg><div class="price-control-row"><div><span>Your price <small>(${config.unit})</small></span><strong id="demo-price">$${config.base}</strong></div><div class="price-arrows"><button data-price-change="-1" class="price-arrow" aria-label="Decrease price" ${model==='oligopoly'?'':'disabled'}>↓</button><button data-price-change="1" class="price-arrow" aria-label="Increase price">↑</button></div><button class="text-button demo-reset" data-reset-market>Reset</button></div>${model==='oligopoly'?'<button class="btn secondary rival-match" data-match-rivals disabled>Let rivals match the cut</button>':''}<p id="market-outcome" class="market-outcome" role="status" aria-live="polite">${model==='oligopoly'?'Change Network A’s price. Then decide whether rivals respond.':'Press ↑ to raise your price. Watch what the customers do.'}</p><p class="scene-note">Illustrative prices and customers${model==='monopoly'?' · Real water prices may be regulated.':'.'}</p></div>`;
}
export function introductionMarkup(index,selectedLine='demand'){
  const model=introductoryModels[index];
  return `<section class="model-introduction" aria-labelledby="models-title"><div class="models-heading"><div><p class="eyebrow">LEARN BEFORE YOU PRACTICE</p><h2 id="models-title" tabindex="-1">Learn the four market structures</h2><p>Change a price. Watch the customers. Explore the graph.</p></div><button class="btn secondary" data-intro-action="practice">Go to practice →</button></div><div class="model-tabs" role="group" aria-label="Choose an introductory card">${introductoryModels.map((m,i)=>`<button class="model-tab ${i===index?'is-active':''}" data-intro-index="${i}" aria-pressed="${i===index}" aria-controls="intro-card"><span>${i+1}</span>${m.title}</button>`).join('')}</div><article class="intro-card" id="intro-card" aria-labelledby="intro-card-title"><div class="intro-card-copy"><p class="eyebrow">MODEL ${index+1} OF ${introductoryModels.length}</p><h3 id="intro-card-title" tabindex="-1">${model.title}</h3><p class="intro-scenario">${model.scenario}</p><dl class="intro-facts">${model.facts.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl><p class="intro-takeaway">${model.takeaway}</p></div><div class="intro-example"><p class="example-label">CHANGE THE PRICE · WATCH PEOPLE MOVE</p>${marketIllustration(model.id)}</div>${exampleGraph(model.id,selectedLine)}<section class="reading-graph" aria-label="Read this model’s graph"><h3>Read the graph</h3><div class="reading-steps"><p><strong>1. Find quantity</strong><span>${model.id==='oligopoly'?'Here MC passes through the MR gap. Read Q* below the kink.':'Find where MR = MC. Read Q* below that crossing.'}</span></p><p><strong>2. Find price</strong><span>Go up from Q* to demand, then across to the price axis.</span></p><p><strong>3. Find profit</strong><span>At Q*, compare price with ATC. The gap × quantity is economic profit; price below ATC means a loss.</span></p></div><p class="model-context">${modelContexts[model.id]}</p><p class="model-context">A company’s market depends on the product and location. These graphs are teaching examples, not company financial data.</p></section></article><div class="intro-navigation"><button class="text-button" data-intro-action="previous" ${index===0?'disabled':''}>← Previous</button><span>${index+1} of ${introductoryModels.length}</span><button class="btn" data-intro-action="${index===introductoryModels.length-1?'practice':'next'}">${index===introductoryModels.length-1?'Choose a company →':'Next model →'}</button></div></section>`;
}
export function bindLearningInteractions(root,index,selectedLine='demand',onLineChange=()=>{}){
  const model=introductoryModels[index].id,config=demoConfig(model);
  let level=0,matched=false,positions=customerPositions(model);
  const selectLine=line=>{
    root.querySelectorAll('[data-explain-line]').forEach(node=>{const active=node.dataset.explainLine===line;node.classList.toggle('is-selected',active);node.setAttribute('aria-pressed',String(active));});
    root.querySelector('.atc-minimum-marker')?.classList.toggle('is-selected',line==='mc'||line==='atc');
    root.querySelector('#curve-explanation').innerHTML=explanationMarkup(model,line);
    onLineChange(line);
    if(window.matchMedia('(max-width: 760px)').matches)root.querySelector('#curve-explanation').scrollIntoView({block:'nearest'});
  };
  root.querySelectorAll('[data-explain-line]').forEach(node=>{
    node.onclick=()=>selectLine(node.dataset.explainLine);
    if(node.tagName.toLowerCase()==='g')node.onkeydown=event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();selectLine(node.dataset.explainLine);}};
  });
  const updateMarket=()=>{
    const step=model==='oligopoly'?2:1,price=config.base+level*step;
    root.querySelector('#demo-price').textContent=`$${price}`;
    root.querySelectorAll('[data-scene-price]').forEach(node=>node.textContent=`$${node.dataset.scenePrice==='0'||matched?price:config.base}`);
    root.querySelector('[data-price-change="-1"]').disabled=level<=(model==='oligopoly'?-2:0);
    root.querySelector('[data-price-change="1"]').disabled=level>=2;
    const matchButton=root.querySelector('[data-match-rivals]');if(matchButton){matchButton.disabled=level>=0||matched;matchButton.textContent=matched?'Rivals matched your price':'Let rivals match the cut';}
    const target=customerPositions(model,level,matched),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.querySelectorAll('[data-person]').forEach((node,i)=>{
      const old=positions[i],next=target[i],from=getComputedStyle(node).transform,to=`translate(${next.x}px,${next.y}px)`;
      node.getAnimations().forEach(animation=>animation.cancel());node.style.transform=to;node.dataset.destination=next.seller;
      node.classList.remove('is-walking');
      if(!reduced&&(old.x!==next.x||old.y!==next.y)){
        node.classList.add('is-walking');
        const move=node.animate([{transform:from},{transform:to}],{duration:900,delay:i*45,easing:'ease-in-out'});
        move.finished.then(()=>node.classList.remove('is-walking')).catch(()=>{});
      }
    });
    positions=target;
    const status=root.querySelector('#market-outcome');
    status.textContent=level===0?(model==='oligopoly'?'Prices are equal again. Customers are split across the networks.':'The price is back to its starting level. Customers return to their original choices.'):
      model==='pure-competition'?'All the illustrated buyers walk to other farms: the wheat is equivalent, and those farms still charge the market price.':
      model==='monopolistic-competition'?(level===1?'Some customers switch cafés. Regulars who value this café’s taste or location stay, even at the higher price.':'More customers switch as the price rises again. One regular stays: a preferred café can keep some customers, but cannot ignore alternatives.'):
      model==='monopoly'?'Some households reduce water use instead of switching suppliers. With no close rival, the supplier keeps customers, but higher prices can still reduce sales.':
      level>0?'Customers walk to cheaper networks. In this model, rivals do not copy Network A’s price rise.':matched?'Rivals match the price cut. Customers return to their usual networks, so Network A loses much of its temporary advantage.':'A lower price draws customers from other networks. Let rivals match the cut to see how their response changes the result.';
  };
  root.querySelectorAll('[data-price-change]').forEach(button=>button.onclick=()=>{level=Math.max(model==='oligopoly'?-2:0,Math.min(2,level+Number(button.dataset.priceChange)));matched=false;updateMarket();});
  root.querySelector('[data-reset-market]').onclick=()=>{level=0;matched=false;updateMarket();};
  const match=root.querySelector('[data-match-rivals]');if(match)match.onclick=()=>{matched=true;updateMarket();};
}
