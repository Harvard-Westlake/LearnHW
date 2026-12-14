// Canvas positions are internal drawing units, never target answers or company data.
export const companies = [{
  id: 'coca-cola', name: 'Coca-Cola', mark: 'C', sector: 'COLA SOFT DRINKS', structure: 'oligopoly',
  focus: 'Focus on the cola soft-drink market.',
  explanation: 'The clues point to differentiated brands, entry barriers, and decisions shaped by major rivals.',
  modelNote: 'Kinked-demand model · Draw the relationships, not exact positions.',
  story: 'At a supermarket, Coca-Cola’s red labels share the cola aisle with a familiar blue rival. Shoppers have favorites, but a promotion on the next shelf can change what goes into their carts. A new soda maker can mix a drink more easily than it can win the same shelf space, advertising reach, and bottling network. Before changing a price or launching a campaign, Coca-Cola’s team pays close attention to how its closest rivals might respond.'
}, {
  id: 'usps', name: 'USPS', mark: 'US', sector: 'U.S. STAMPED LETTERS', structure: 'monopoly',
  focus: 'Focus on ordinary stamped-letter delivery in the United States.',
  explanation: 'The clues point to legal entry barriers protecting a single postal network for ordinary stamped letters.',
  modelNote: 'Single-price monopoly model · A simplified exercise, not actual regulated USPS pricing.',
  story: 'A birthday card with a familiar stamp travels from a blue collection box to a mailbox across the country. USPS connects these everyday letters to a network built to reach every address. A new business hoping to offer the same service cannot simply buy vans and copy the route: long-standing federal rules govern who can carry this kind of mail and use those mailboxes. Even on a street visited by several delivery trucks, households sending an ordinary stamped letter generally turn to the same postal network.'
}];
export function diagnosisFeedback(company,choice){
  if(company.structure==='oligopoly')return structures.find(s=>s.id===choice)?.feedback;
  const hints={
    'pure-competition':'Think about whether a new business can freely enter ordinary stamped-letter delivery.',
    'monopolistic-competition':'Look beyond branding: federal entry restrictions matter more than product differentiation here.',
    'oligopoly':'Several delivery trucks do not necessarily mean several providers in this particular letter market. Revisit the federal rules clue.'
  };
  return `That isn’t the correct market structure. ${hints[choice]||'Consider entry barriers and the defined market.'}`;
}
export const structures = [
  { id: 'pure-competition', title: 'Pure competition', sub: 'Many sellers · Standardized products', feedback: 'That isn’t the correct market structure. Think about whether shoppers treat every cola as identical, and why a familiar rival’s promotions matter.' },
  { id: 'monopolistic-competition', title: 'Monopolistic competition', sub: 'Many sellers · Differentiated products', feedback: 'That isn’t the correct market structure. Branding fits, but also consider the difficulty of matching established bottling networks and shelf space, and the attention paid to a few major rivals.' },
  { id: 'monopoly', title: 'Monopoly', sub: 'One seller · No close substitutes', feedback: 'That isn’t the correct market structure. The paragraph mentions another cola shoppers can buy. Does Coca-Cola face no close rivals?' },
  { id: 'oligopoly', title: 'Oligopoly', sub: 'A few major sellers · Strategic rivalry' }
];
export const lineNames = {
  demandUpper: 'D: upper demand segment', demandLower: 'D: lower demand segment',
  mrUpper: 'MR: upper marginal-revenue segment', mrLower: 'MR: lower marginal-revenue segment',
  demand: 'D: demand', mr: 'MR: marginal revenue',
  mc: 'MC: marginal cost', atc: 'ATC: average total cost', mrp: 'MRP: marginal revenue product', supply: 'S: market supply'
};
export const colors = { demand:'#2572a5', mr:'#da0016', demandUpper: '#2572a5', demandLower: '#2572a5', mrUpper: '#da0016', mrLower: '#da0016', mc: '#5d711b', atc: '#9a5b18' };
export const curveKeys=['demandUpper','demandLower','mrUpper','mrLower','mc','atc'];
export const curveKeysFor=structure=>structure==='monopoly'?['demand','mr','mc','atc']:curveKeys;
export const pointCounts=Object.fromEntries([...curveKeys,'demand','mr'].map(k=>[k,k==='atc'?3:2]));
const XT=.55, YT=5;
export const inBounds=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=16&&p[1]>=-30&&p[1]<=110;
const ordered=points=>[...points].sort((a,b)=>a[0]-b[0]);
export function fitLine(points){
  const [left,right]=ordered(points),slope=(right[1]-left[1])/(right[0]-left[0]);
  return {left,right,slope,intercept:left[1]-slope*left[0],value:q=>left[1]+slope*(q-left[0])};
}
export function fitATC(points){
  const [left,minimum,right]=ordered(points);
  return {left,minimum,right,value:q=>{
    const side=q<minimum[0]?left:right;
    const t=(q-minimum[0])/(side[0]-minimum[0]);
    // The rising arm flattens instead of overtaking MC again when extended.
    const shape=q<minimum[0]?t*t:2*t*t/(1+t*t);
    return minimum[1]+(side[1]-minimum[1])*shape;
  }};
}
function localError(key,points){
  if(!Object.hasOwn(pointCounts,key))return 'Choose D, MR, MC, or ATC for this firm’s graph.';
  if(!Array.isArray(points)||points.length!==pointCounts[key]||!points.every(inBounds))return 'Place the points inside the drawing area.';
  const pts=ordered(points);
  if(pts.some((p,i)=>i&&p[0]-pts[i-1][0]<.15))return 'Those points are too close together. Space them farther apart.';
  if(key==='atc'){
    if(pts[1][1]<=0||pts[0][1]-pts[1][1]<2||pts[2][1]-pts[1][1]<2)return 'ATC should be U-shaped: left side, minimum, then right side.';
  }else{
    const {slope}=fitLine(pts);
    if(key==='mc'&&slope<=0)return 'MC should slope upward.';
    if(key!=='mc'&&slope>=0)return 'Demand and MR should slope downward.';
    if(key==='demandUpper'&&(pts[1][0]<1||pts[1][0]>15||pts[1][1]<=0))return 'Leave room on both sides of the demand kink.';
  }
  return null;
}
export function validateGraph(curves,complete=false,structure='oligopoly'){
  const keys=curveKeysFor(structure);
  if(Object.keys(curves).some(k=>!keys.includes(k)))return 'Choose the curve tools for this market structure.';
  for(const key of keys){
    if(!curves[key]){if(complete)return 'Finish all four curve types first.';continue;}
    const error=localError(key,curves[key]);if(error)return error;
  }
  const du=curves.demandUpper&&fitLine(curves.demandUpper),dl=curves.demandLower&&fitLine(curves.demandLower);
  if(du&&dl){
    if(Math.abs(du.right[0]-dl.left[0])>XT||Math.abs(du.right[1]-dl.left[1])>YT)return 'Join the two demand segments at the same kink.';
    if(Math.abs(dl.slope)<Math.abs(du.slope)*1.2)return 'Demand should be steeper to the right of the kink.';
  }
  for(const [dKey,mKey] of structure==='monopoly'?[['demand','mr']]:[['demandUpper','mrUpper'],['demandLower','mrLower']]){
    if(!curves[dKey]||!curves[mKey])continue;
    const d=fitLine(curves[dKey]),mr=fitLine(curves[mKey]);
    if(Math.abs(mr.intercept-d.intercept)>YT*1.5)return 'MR should share the corresponding demand segment’s price-axis intercept when extended.';
    const ratio=Math.abs(mr.slope/d.slope);
    if(ratio<1.55)return 'MR is too flat relative to demand. Make it about twice as steep.';
    if(ratio>2.45)return 'MR is too steep relative to demand. Aim for about twice demand’s slope.';
    const kink=du?.right[0]??dl?.left[0];
    if(kink!==undefined){
      if(mKey==='mrUpper'&&mr.right[0]>kink+XT)return 'Keep upper MR to the left of the demand kink.';
      if(mKey==='mrLower'&&mr.left[0]<kink-XT)return 'Keep lower MR to the right of the demand kink.';
      if(mr.value(kink)>=d.value(kink)-2)return 'MR belongs below demand at the kink.';
    }
  }
  const mc=curves.mc&&fitLine(curves.mc);
  if(mc&&curves.atc){
    const atc=fitATC(curves.atc),[q,cost]=atc.minimum;
    if(Math.abs(mc.value(q)-cost)>YT)return 'MC should cross ATC at ATC’s lowest point.';
    if(mc.value(atc.left[0])>atc.left[1]+YT||mc.value(atc.right[0])<atc.right[1]-YT)return 'MC should be below falling ATC and above rising ATC.';
  }
  if(structure==='monopoly'&&curves.mr&&mc){
    const mr=fitLine(curves.mr),q=(mr.intercept-mc.intercept)/(mc.slope-mr.slope);
    if(q<=XT||q>=16-XT||mc.value(q)<0)return 'Place MC so it intersects MR inside the graph, above the quantity axis.';
  }
  if(du&&mc&&curves.mrUpper&&curves.mrLower){
    const q=du.right[0],upper=fitLine(curves.mrUpper).value(q),lower=fitLine(curves.mrLower).value(q),cost=mc.value(q);
    if(upper-lower<3)return 'Leave a downward gap between the two MR segments at the kink.';
    if(cost<=lower+1||cost>=upper-1)return 'MC should pass through the MR gap at the kink’s quantity.';
  }
  return null;
}
export function validateCurve(key,points,curves={},structure='oligopoly'){
  return localError(key,points)||validateGraph({...curves,[key]:points},false,structure);
}
export function graphGeometry(curves,structure='oligopoly'){
  const lines=Object.fromEntries(curveKeysFor(structure).filter(k=>k!=='atc'&&curves[k]).map(k=>[k,fitLine(curves[k])]));
  const atc=curves.atc?fitATC(curves.atc):null;
  const kink=structure==='monopoly'?null:lines.demandUpper?.right??lines.demandLower?.left;
  const quantity=structure==='monopoly'?(lines.mr&&lines.mc?(lines.mr.intercept-lines.mc.intercept)/(lines.mc.slope-lines.mr.slope):undefined):kink?.[0];
  const price=structure==='monopoly'?(quantity!==undefined&&lines.demand?lines.demand.value(quantity):undefined):kink?.[1];
  const cost=atc&&quantity!==undefined?atc.value(quantity):undefined;
  return {lines,atc,kink,pricePoint:quantity!==undefined&&price!==undefined?[quantity,price]:null,quantity,price,cost,
    output:quantity!==undefined&&lines.mc?[quantity,lines.mc.value(quantity)]:null,
    gap:structure!=='monopoly'&&quantity!==undefined&&lines.mrUpper&&lines.mrLower?[lines.mrLower.value(quantity),lines.mrUpper.value(quantity)]:null,
    outcome:cost===undefined||price===undefined?'profit':Math.abs(price-cost)<YT?'normal':price>cost?'profit':'loss'};
}
export const validatePoint=(expected,point)=>inBounds(point)&&Array.isArray(expected)&&Math.abs(expected[0]-point[0])<=XT&&Math.abs(expected[1]-point[1])<=YT;
export function validateShade(points,curves,structure='oligopoly'){
  if(!Array.isArray(points)||points.length!==2||!points.every(inBounds))return false;
  const g=graphGeometry(curves,structure);
  if(g.cost===undefined||g.quantity===undefined)return false;
  const xs=points.map(p=>p[0]).sort((a,b)=>a-b),ys=points.map(p=>p[1]).sort((a,b)=>a-b);
  return Math.abs(xs[0])<=XT&&Math.abs(xs[1]-g.quantity)<=XT&&Math.abs(ys[0]-Math.min(g.cost,g.price))<=YT&&Math.abs(ys[1]-Math.max(g.cost,g.price))<=YT;
}
export function blankCase(){return {stage:0,choice:null,curves:{},output:null,price:null,shade:null,solved:false};}
export function parseProgress(raw){
  const empty=()=>({version:3,current:null,cases:{}});
  try{
    const data=JSON.parse(raw);if(![2,3].includes(data?.version))return empty();
    const result=empty();if(companies.some(c=>c.id===data.current))result.current=data.current;
    for(const company of companies){
      const old=data.cases?.[company.id];if(!old||!Number.isInteger(old.stage)||old.stage<0||old.stage>4)continue;
      const next=blankCase();if(old.choice===company.structure)next.choice=old.choice;
      for(const key of curveKeysFor(company.structure))if(old.curves?.[key]&&!validateCurve(key,old.curves[key],next.curves,company.structure))next.curves[key]=old.curves[key];
      const g=graphGeometry(next.curves,company.structure);
      if(validatePoint(g.output,old.output))next.output=old.output;
      if(validatePoint(g.pricePoint,old.price))next.price=old.price;
      if(old.shade===true&&g.outcome==='normal')next.shade=true;
      else if(validateShade(old.shade,next.curves,company.structure))next.shade=old.shade;
      const max=!next.choice?0:curveKeysFor(company.structure).some(k=>!next.curves[k])?1:!next.output||!next.price?2:!next.shade?3:4;
      next.stage=Math.min(old.stage,max);next.solved=next.stage===4;result.cases[company.id]=next;
    }
    return result;
  }catch{return empty();}
}
