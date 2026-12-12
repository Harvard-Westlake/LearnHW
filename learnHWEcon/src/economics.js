// Values illustrate a kinked-demand firm; they are not Coca-Cola financial data.
export const companies = [{
  id: 'coca-cola', name: 'Coca-Cola', mark: 'C', sector: 'COLA SOFT DRINKS', structure: 'oligopoly',
  story: 'At a supermarket, Coca-Cola’s red labels share the cola aisle with a familiar blue rival. Shoppers have favorites, but a promotion on the next shelf can change what goes into their carts. A new soda maker can mix a drink more easily than it can win the same shelf space, advertising reach, and bottling network. Before changing a price or launching a campaign, Coca-Cola’s team pays close attention to how its closest rivals might respond.'
}];
export const structures = [
  { id: 'pure-competition', title: 'Pure competition', sub: 'Many sellers · Standardized products', feedback: 'That isn’t the correct market structure. Think about whether shoppers treat every cola as identical, and why a familiar rival’s promotions matter.' },
  { id: 'monopolistic-competition', title: 'Monopolistic competition', sub: 'Many sellers · Differentiated products', feedback: 'That isn’t the correct market structure. Branding fits, but also consider the difficulty of matching established bottling networks and shelf space, and the attention paid to a few major rivals.' },
  { id: 'monopoly', title: 'Monopoly', sub: 'One seller · No close substitutes', feedback: 'That isn’t the correct market structure. The paragraph mentions another cola shoppers can buy. Does Coca-Cola face no close rivals?' },
  { id: 'oligopoly', title: 'Oligopoly', sub: 'A few major sellers · Strategic rivalry' }
];
export const lineNames = {
  demandUpper: 'D: upper demand segment', demandLower: 'D: lower demand segment',
  mrUpper: 'MR: upper marginal-revenue segment', mrLower: 'MR: lower marginal-revenue segment',
  mc: 'MC: marginal cost', atc: 'ATC: average total cost', mrp: 'MRP: marginal revenue product', supply: 'S: market supply'
};
export const colors = { demandUpper: '#2572a5', demandLower: '#2572a5', mrUpper: '#da0016', mrLower: '#da0016', mc: '#5d711b', atc: '#9a5b18' };
export const model = {
  quantity: 8, price: 76, cost: 36, profit: 320, gap: [12, 52],
  curves: {
    demandUpper: { domain: [0, 8], formula: [100, -3], samples: [[0,100], [8,76]], value: q => 100 - 3*q },
    demandLower: { domain: [8, 16], formula: [140, -8], samples: [[8,76], [12,44]], value: q => 140 - 8*q },
    mrUpper: { domain: [0, 8], formula: [100, -6], samples: [[0,100], [8,52]], value: q => 100 - 6*q },
    mrLower: { domain: [8, 16], formula: [140, -16], samples: [[8,12], [8.5,4]], value: q => 140 - 16*q },
    mc: { domain: [0, 16], formula: [20, 2], samples: [[0,20], [8,36]], value: q => 20 + 2*q },
    // Derived from TC = 64 + 20Q + Q², consistent with MC and ATC's minimum.
    atc: { domain: [1, 16], samples: [[4,40], [8,36], [12, 20+12+64/12]], value: q => 20 + q + 64/q }
  }
};
export const curveKeys = Object.keys(model.curves);
export const inBounds = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) && p[0]>=0 && p[0]<=16 && p[1]>=0 && p[1]<=110;
export function validateCurve(key, points) {
  const c = model.curves[key];
  if (!c) return key === 'mrp' ? 'MRP describes the extra revenue from another unit of an input such as labor. This is a product-market graph: choose MR for revenue from additional output.' : 'A market supply curve is not part of this individual oligopoly firm’s graph. Choose a demand, revenue, or cost curve.';
  if (!Array.isArray(points) || points.length !== c.samples.length || !points.every(inBounds)) return 'Choose valid points inside the graph.';
  if (points.some(([x]) => x < c.domain[0]-.05 || x > c.domain[1]+.05)) return `That segment belongs between Q = ${c.domain[0]} and Q = ${c.domain[1]}. The demand kink and MR break occur at Q = 8.`;
  const ordered = [...points].sort((a,b)=>a[0]-b[0]);
  if (key === 'atc') {
    if (ordered.some((p,i)=>Math.abs(p[0]-c.samples[i][0])>.35 || Math.abs(p[1]-c.samples[i][1])>1.5)) return 'ATC must form a U-shaped curve. Plot its three anchors at Q = 4, 8, and 12 using the schedule.';
    return null;
  }
  const [[x1,y1],[x2,y2]] = ordered;
  if (x2-x1 < (key === 'mrLower' ? .4 : 2)) return 'Those points are too close together to establish the slope. Use the two anchors in the schedule.';
  const slope = (y2-y1)/(x2-x1), expected = c.formula[1];
  if (Math.sign(slope)!==Math.sign(expected)) return `That line has the wrong direction: it should slope ${expected>0?'upward':'downward'}.`;
  if (Math.abs(slope-expected)>Math.max(.7,Math.abs(expected)*.12)) return Math.abs(slope)>Math.abs(expected) ? 'That slope is too aggressive. Try a flatter line using the schedule.' : 'That slope is too gentle. Try a steeper line using the schedule.';
  if (points.some(([x,y])=>Math.abs(y-c.value(x))>1.5)) return 'The slope is close, but the line is in the wrong place. Check the dollar values in the schedule.';
  return null;
}
export const validatePoint = (expected, point) => inBounds(point) && Math.abs(expected[0]-point[0])<=.35 && Math.abs(expected[1]-point[1])<=1.5;
export function validateShade(points) {
  if (!Array.isArray(points) || points.length!==2 || !points.every(inBounds)) return false;
  const xs=points.map(p=>p[0]).sort((a,b)=>a-b),ys=points.map(p=>p[1]).sort((a,b)=>a-b);
  return Math.abs(xs[0])<=.35 && Math.abs(xs[1]-model.quantity)<=.35 && Math.abs(ys[0]-model.cost)<=1.5 && Math.abs(ys[1]-model.price)<=1.5;
}
export function blankCase() { return { stage:0, choice:null, curves:{}, output:null, price:null, shade:null, solved:false }; }
export function parseProgress(raw) {
  const empty=()=>({version:2,current:null,cases:{}});
  try {
    const data=JSON.parse(raw);
    if(data?.version!==2)return empty();
    const result=empty();
    if(companies.some(c=>c.id===data.current))result.current=data.current;
    for(const company of companies){
      const old=data.cases?.[company.id];
      if(!old || !Number.isInteger(old.stage) || old.stage<0 || old.stage>4)continue;
      const next=blankCase();
      if(old.choice===company.structure) next.choice=old.choice;
      for(const key of curveKeys) if(old.curves?.[key] && !validateCurve(key,old.curves[key])) next.curves[key]=old.curves[key];
      if(validatePoint([model.quantity,model.curves.mc.value(model.quantity)],old.output)) next.output=old.output;
      if(validatePoint([model.quantity,model.price],old.price)) next.price=old.price;
      if(validateShade(old.shade)) next.shade=old.shade;
      const max=!next.choice?0:!curveKeys.every(k=>next.curves[k])?1:!next.output||!next.price?2:!next.shade?3:4;
      next.stage=Math.min(old.stage,max);next.solved=next.stage===4;
      result.cases[company.id]=next;
    }
    return result;
  }catch{return empty();}
}
