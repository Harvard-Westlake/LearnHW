const person='<svg viewBox="0 0 20 24" aria-hidden="true"><circle cx="10" cy="5" r="3"/><path d="M4 22v-7a6 6 0 0 1 12 0v7" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const storeIcon='<svg viewBox="0 0 64 50" aria-hidden="true"><path d="M8 21h48v25H8zM4 21l8-16h40l8 16M22 46V29h14v17M42 29h8v9h-8z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21h56" stroke="currentColor" stroke-width="3"/></svg>';
const towerIcon='<svg viewBox="0 0 64 50" aria-hidden="true"><path d="M20 46l12-29 12 29M26 32h12M22 41h20M18 8a20 20 0 0 0 0 25M46 8a20 20 0 0 1 0 25M24 12a12 12 0 0 0 0 16M40 12a12 12 0 0 1 0 16" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="32" cy="17" r="3" fill="currentColor"/></svg>';
export const introductoryModels=[
  {
    id:'pure-competition',title:'Pure competition',
    scenario:'Many farms sell the same grade of wheat. A buyer can replace one farm’s shipment with another’s.',
    facts:[['Sellers','Many small sellers'],['Products','Interchangeable'],['Entry','Relatively easy']],
    takeaway:'The individual seller accepts the market price.',
    explanation:'One farm cannot charge more for equivalent wheat when buyers can easily choose another farm.',
    action:'Try charging more',
    response:'Buyers switch to other farms. One farm’s small share of sales cannot change the price across the market.'
  },
  {
    id:'monopolistic-competition',title:'Monopolistic competition',
    scenario:'A café sells coffee alongside many other cafés. Customers also choose a favorite taste, location, or place to sit.',
    facts:[['Sellers','Many competing sellers'],['Products','Similar, with differences buyers value'],['Entry','New cafés can open']],
    takeaway:'A seller can charge a little more, but may lose customers.',
    explanation:'A regular might pay extra for a convenient café. Someone else may walk farther for a cheaper coffee.',
    action:'Try charging more',
    response:'Some regulars stay for the taste or location; others switch. The café has some pricing power, but alternatives limit it.'
  },
  {
    id:'oligopoly',title:'Oligopoly',
    scenario:'Imagine a region served by a few major mobile networks. Building another network would require costly towers and equipment.',
    facts:[['Sellers','A few large sellers'],['Products','Can be similar or differentiated'],['Entry','Large costs or other barriers']],
    takeaway:'Each firm considers how its rivals might respond.',
    explanation:'A price cut by one network can take customers from the others. Their next move matters to its success.',
    action:'Try a price cut',
    response:'Network A cuts its price. Its rivals consider cutting theirs too: keeping prices unchanged could cost them customers.'
  },
  {
    id:'monopoly',title:'Monopoly',
    scenario:'Imagine a town where homes receive water through one supplier’s pipe network, with no close alternative for household water delivery.',
    facts:[['Sellers','One seller in this market'],['Products','No close substitute'],['Entry','Strong barriers protect the supplier']],
    takeaway:'Customers have no close competing supplier to turn to.',
    explanation:'A competing supplier would need access to the homes. Building a second pipe network would be difficult and expensive.',
    action:'Try opening a rival',
    response:'The newcomer needs another pipe network. This entry barrier protects the existing supplier. Real water utilities often also face price regulation.'
  }
];
function marketIllustration(model,active){
  if(model.id==='monopoly')return `<div class="water-network ${active?'demo-active':''}"><div class="water-provider">${storeIcon}<strong>Town Water</strong><span>Existing pipe network</span></div><div class="pipe-branches" aria-hidden="true"></div><div class="water-homes"><span>Home</span><span>Home</span><span>Home</span></div><div class="new-provider ${active?'is-shown':''}" aria-hidden="${!active}"><strong>New supplier</strong><span>Needs another pipe network</span></div></div>`;
  const isFarm=model.id==='pure-competition',isCafe=model.id==='monopolistic-competition';
  const names=isFarm?['Your farm','Other farms','Other farms']:isCafe?['Corner Café','Market Café','Station Café']:['Network A','Network B','Network C'];
  return `<div class="mini-market ${active?'demo-active':''}">${names.map((name,i)=>`<div class="mini-seller ${i===0?'featured-seller':''}">${model.id==='oligopoly'?towerIcon:storeIcon}<strong>${name}</strong><span>${active?(i===0?(model.id==='oligopoly'?'Price goes down':'Price goes up'):(model.id==='oligopoly'?'Considers a price cut':'Another option')):isFarm?'Same grade of wheat':isCafe?'Its own café experience':'Mobile service'}</span></div>`).join('')}</div>${model.id==='oligopoly'?'':`<div class="customer-choices ${active?'demo-active':''}"><div class="customer-group">${person}${person}<span>${active?(isFarm?'Buyers leave':'Some regulars stay'):'Customers choosing'}</span></div><span class="choice-arrow" aria-hidden="true">${active?'→':'↔'}</span><div class="customer-group other-customers">${person}${person}<span>${active?(isFarm?'Buyers switch here':'Others switch'):'Other nearby options'}</span></div></div>`}`;
}
export function introductionMarkup(index,active){
  const model=introductoryModels[index];
  return `<section class="model-introduction" aria-labelledby="models-title"><div class="models-heading"><div><p class="eyebrow">START HERE</p><h2 id="models-title" tabindex="-1">Meet the four market structures</h2><p>Compare sellers, customer choices, and how easily a new business can enter.</p></div><button class="text-button" data-intro-action="practice">Go to practice →</button></div><div class="model-tabs" role="group" aria-label="Choose an introductory card">${introductoryModels.map((m,i)=>`<button class="model-tab ${i===index?'is-active':''}" data-intro-index="${i}" aria-pressed="${i===index}" aria-controls="intro-card"><span>${i+1}</span>${m.title}</button>`).join('')}</div><article class="intro-card" id="intro-card" aria-labelledby="intro-card-title"><div class="intro-card-copy"><p class="eyebrow">MODEL ${index+1} OF ${introductoryModels.length}</p><h3 id="intro-card-title" tabindex="-1">${model.title}</h3><p class="intro-scenario">${model.scenario}</p><dl class="intro-facts">${model.facts.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl><p class="intro-takeaway">${model.takeaway}</p></div><div class="intro-example"><p class="example-label">SEE WHAT HAPPENS</p>${marketIllustration(model,active)}<button class="btn intro-demo-button" data-intro-action="demo" aria-pressed="${active}">${active?'Reset example':model.action}</button><p class="intro-explanation" role="status" aria-live="polite">${active?model.response:model.explanation}</p></div></article><div class="intro-navigation"><button class="text-button" data-intro-action="previous" ${index===0?'disabled':''}>← Previous</button><span>${index+1} of ${introductoryModels.length}</span><button class="btn" data-intro-action="${index===introductoryModels.length-1?'practice':'next'}">${index===introductoryModels.length-1?'Choose a company →':'Next model →'}</button></div></section>`;
}
