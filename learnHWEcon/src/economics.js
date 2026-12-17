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
}, {
  id: 'boeing', name: 'Boeing', mark: 'B', sector: 'LARGE PASSENGER JETS', structure: 'oligopoly',
  focus: 'Focus on large commercial passenger jets, rather than every kind of aircraft.',
  explanation: 'Huge development costs and established rivals make strategic responses central to this market.',
  modelNote: 'Kinked-demand model · One possible model of strategic rivalry.',
  hint: 'Think about the costly entry process and the attention paid to a major rival’s offer.',
  story: 'An airline choosing a new fleet compares Boeing’s offer with a familiar European alternative. The decision includes years of maintenance, pilot training, and delivery commitments. Building another jet is not simply a matter of opening a workshop: development, certification, and a worldwide support network require enormous investment. A change in one manufacturer’s offer quickly becomes part of the other’s sales conversation.'
}, {
  id: 'sce', name: 'SoCal Edison', mark: 'E', sector: 'LOCAL ELECTRICITY DELIVERY', structure: 'monopoly',
  focus: 'Focus on poles-and-wires electricity delivery to an address in SCE’s service area.',
  explanation: 'The local distribution network and service territory create barriers to another provider duplicating this delivery service.',
  modelNote: 'Single-price monopoly model · Actual utility delivery rates are regulated.',
  hint: 'Distinguish who generates the electricity from the network that delivers it to the address.',
  story: 'A household in Southern California may see a different organization supplying the electricity listed on its bill, yet Edison’s crews still maintain the nearby poles, wires, and meter. Changing the source of the power does not bring a new set of wires down the street. A business hoping to duplicate that local delivery service would need far more than a storefront: it would have to build another network and secure the right to operate it.'
}, {
  id: 'starbucks', name: 'Starbucks', mark: 'S', sector: 'LOCAL COFFEE SHOPS', structure: 'monopolistic-competition',
  focus: 'Focus on a neighborhood café competing with other local coffee shops.',
  explanation: 'Many nearby sellers offer differentiated drinks and experiences, and new cafés can enter.',
  modelNote: 'Short-run differentiated-firm model · Profit or loss is possible before entry adjusts the market.',
  hint: 'Consider the combination of nearby alternatives, differences in the café experience, and new shop openings.',
  story: 'A Starbucks customer may pay a little extra for a familiar drink, a convenient corner, or a place to work. Down the street, independent cafés and other chains offer their own blends, seating, and rewards. A new shop can attract a following without inventing an entirely new beverage. The manager has some room to adjust prices, but the next neighborhood opening can change how many customers walk through the door.'
}, {
  id: 'mcdonalds', name: 'McDonald’s', mark: 'M', sector: 'LOCAL QUICK-SERVICE DINING', structure: 'monopolistic-competition',
  focus: 'Focus on a local restaurant competing for quick meals, rather than the market for franchise licenses.',
  explanation: 'Numerous local restaurants compete through menus, convenience, branding, and service; entry remains possible.',
  modelNote: 'Short-run differentiated-firm model · Long-run tangency is not required in this exercise.',
  hint: 'Look at both the number of alternative quick meals and the differences customers care about.',
  story: 'At lunchtime, a McDonald’s restaurant competes for customers who could also choose a sandwich shop, a taco counter, or another burger place. Familiar fries, a drive-through, and a convenient location help it keep some customers even when another meal costs less. New restaurants can open nearby with a different menu or experience. The manager can influence the price of a meal, but cannot ignore the choices around the next corner.'
}, {
  id: 'land-o-lakes', name: 'Land O’Lakes', mark: 'L', sector: 'MEMBER DAIRY FARM SCENARIO', structure: 'pure-competition',
  focus: 'Stylized teaching scenario: an individual member dairy farm selling standardized raw milk, not branded Land O’Lakes products.',
  explanation: 'This farm sells a standardized commodity at a price it cannot meaningfully influence.',
  modelNote: 'Short-run price-taking farm model · A benchmark scenario, not a classification of the entire cooperative.',
  hint: 'Focus on the individual farm: does its name change the price of a standard shipment?',
  story: 'Consider a small dairy farm that belongs to the Land O’Lakes cooperative. In this scenario, its raw milk is graded to common standards and pooled with milk from other farms. Buyers care about quality and quantity rather than the farm’s name. The farmer watches a broader market price before deciding how much to produce; asking extra for an otherwise equivalent shipment would send buyers elsewhere, while one farm’s additional output barely changes the market.'
}, {
  id: 'chs', name: 'CHS', mark: 'CH', sector: 'MEMBER WHEAT FARM SCENARIO', structure: 'pure-competition',
  focus: 'Stylized teaching scenario: an individual farmer-owner selling standard-grade wheat through CHS, not the cooperative’s trading business.',
  explanation: 'Equivalent grain from many farms and a market price outside this farmer’s control make price taking the benchmark.',
  modelNote: 'Short-run price-taking farm model · A benchmark scenario, not a classification of the entire cooperative.',
  hint: 'Think about whether a buyer would pay more solely because this particular farmer grew the wheat.',
  story: 'Consider a small wheat farm marketing its harvest through CHS. In this scenario, the elevator sorts wheat by the same grade and quality standards used for shipments from many farms. A mill can replace one equivalent load with another without changing its flour. The farmer checks the going grain price before choosing how much to sell. Harvesting another field changes that farm’s revenue, but does little to the price facing the wider market.'
}];
const caseCurveMessages={
  'coca-cola':{
    demandUpper:'If Coca-Cola raises its price alone, shoppers can switch to Pepsi. With only a few big rivals, this model assumes competitors leave that price rise unmatched.',
    demandLower:'If Coca-Cola cuts its price, this model assumes Pepsi matches it. Coke wins fewer extra shoppers, making this part of demand steeper.',
    mr:'For Coca-Cola, an extra sale adds less money when a lower price also applies to earlier sales. The change in rivals’ responses creates the MR gap here.',
    mc:'For Coca-Cola, making extra bottles gets more costly in this example as production needs more staff or equipment time.',
    atc:'For Coca-Cola, more bottles initially share factory costs. Later, busier production pushes the average cost per bottle up.'
  },
  boeing:{
    demandUpper:'If Boeing raises its price alone, airlines can consider Airbus. This model assumes its major rival leaves that price rise unmatched.',
    demandLower:'If Boeing cuts its price, this model assumes Airbus matches it. Boeing gains fewer extra orders, making this part of demand steeper.',
    mr:'For Boeing, a lower price brings extra orders but also less money on earlier sales. Different rival responses create the MR gap in this example.',
    mc:'For Boeing, building extra jets gets more costly in this example as production needs more staff or equipment time.',
    atc:'For Boeing, more jets share factory costs at first. Later, busier production pushes the average cost per jet up.'
  },
  starbucks:{
    demand:'At Starbucks, higher prices send some customers to nearby cafés, while others stay for their favorite drink. That is why demand slopes down.',
    mr:'For Starbucks, selling more coffees at a lower price also means collecting less on earlier coffees. MR counts the money gained after that tradeoff.',
    mc:'For Starbucks, making extra coffees gets more costly in this example as a busy café needs more staff time.',
    atc:'For Starbucks, more coffees share the rent at first. Later, a crowded café makes each coffee more costly on average.'
  },
  mcdonalds:{
    demand:'At McDonald’s, higher meal prices send some diners to other restaurants, while others stay for the fries or drive-through. Demand slopes down.',
    mr:'For McDonald’s, a lower meal price can bring more diners, but earlier meals earn less too. MR counts the extra money after that tradeoff.',
    mc:'For McDonald’s, making extra meals gets more costly in this example as a busy kitchen needs more staff time.',
    atc:'For McDonald’s, more meals share the restaurant’s rent at first. Later, a crowded kitchen pushes the average cost per meal up.'
  },
  usps:{
    demand:'Even without a close rival for ordinary letters, USPS customers can send fewer letters when stamps cost more. That is why demand slopes down here.',
    mr:'In this simplified USPS model, a lower stamp price encourages more letters but earns less on earlier letters too. MR counts the extra money after that tradeoff.',
    mc:'For USPS, handling extra letters gets more costly in this example as delivery needs more worker or vehicle time.',
    atc:'For USPS, more letters share network costs at first. Later, busier delivery pushes the average cost per letter up in this example.'
  },
  sce:{
    demand:'SoCal Edison households cannot switch the wires serving their home, but can use less electricity at higher prices. That is why demand slopes down here.',
    mr:'In this simplified SoCal Edison model, a lower price encourages more use but earns less on earlier units too. MR counts the extra money after that tradeoff.',
    mc:'For SoCal Edison, delivering extra electricity gets more costly in this example as the network needs more resources.',
    atc:'For SoCal Edison, more electricity delivered shares network costs at first. Later, heavier use pushes the average delivery cost up here.'
  },
  'land-o-lakes':{
    demand:'This Land O’Lakes member farm sells standard raw milk. Buyers can choose equivalent milk elsewhere, so the farm accepts the going price: demand is flat.',
    mr:'This Land O’Lakes member farm earns the same going price on each extra unit of milk. MR therefore sits on its flat demand line.',
    mc:'For this Land O’Lakes member farm, producing extra milk gets more costly in this example as it needs more labor or equipment time.',
    atc:'For this Land O’Lakes member farm, more milk shares barn costs at first. Later, busier production pushes average cost up.'
  },
  chs:{
    demand:'This CHS member farm sells standard-grade wheat. Mills can buy equivalent grain elsewhere, so the farm accepts the going price: demand is flat.',
    mr:'This CHS member farm earns the same going price on each extra load of wheat. MR therefore sits on its flat demand line.',
    mc:'For this CHS member farm, growing extra wheat gets more costly in this example as it needs more labor or equipment time.',
    atc:'For this CHS member farm, more wheat shares equipment costs at first. Later, busier production pushes average cost up.'
  }
};
export function curveConfirmation(company,key){
  const label=key.startsWith('demand')?'D':key.startsWith('mr')?'MR':key.toUpperCase();
  return `${label} looks right. ${caseCurveMessages[company.id][key.startsWith('mr')?'mr':key]}`;
}
export function diagnosisFeedback(company,choice){
  if(company.id==='coca-cola')return structures.find(s=>s.id===choice)?.feedback;
  if(company.hint)return `That isn’t the correct market structure. ${company.hint}`;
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
export const curveKeysFor=(structure='oligopoly')=>structure==='oligopoly'?curveKeys:['demand','mr','mc','atc'];
export const pointCounts=Object.fromEntries([...curveKeys,'demand','mr'].map(k=>[k,k==='atc'?3:2]));
const XT=.55, YT=5;
export const axisLabels={dollars:'Price / Cost / Revenue ($)',quantity:'Quantity (Q)',time:'Time (t)'};
export const axesComplete=axes=>axes?.vertical==='dollars'&&axes?.horizontal==='quantity';
export function validateAxisLabel(axis,label){
  if(!['vertical','horizontal'].includes(axis)||!Object.hasOwn(axisLabels,label))return 'Choose a label, then choose an axis.';
  if(label==='time')return 'This graph compares dollar values with output, not time.';
  if(axis==='vertical'&&label!=='dollars')return 'The vertical axis measures price, cost and revenue in dollars ($).';
  if(axis==='horizontal'&&label!=='quantity')return 'The horizontal axis measures output: quantity (Q).';
  return null;
}

export const inBounds=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=0&&p[0]<=16&&p[1]>=-100&&p[1]<=110;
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
function localError(key,points,structure='oligopoly'){
  if(!Object.hasOwn(pointCounts,key))return 'Choose D, MR, MC, or ATC for this firm’s graph.';
  if(!Array.isArray(points)||points.length!==pointCounts[key]||!points.every(inBounds))return 'Place the points inside the drawing area.';
  const pts=ordered(points);
  if(pts.some((p,i)=>i&&p[0]-pts[i-1][0]<.15))return 'Those points are too close together. Space them farther apart.';
  if(key==='atc'){
    if(pts[1][1]<=0||pts[0][1]-pts[1][1]<2||pts[2][1]-pts[1][1]<2)return 'ATC should be U-shaped: left side, minimum, then right side.';
  }else{
    const {slope}=fitLine(pts);
    if(key==='mc'&&slope<=0)return 'MC should slope upward.';
    if(structure==='pure-competition'&&(key==='demand'||key==='mr')){
      if(Math.abs(slope)>.3)return 'A price-taking firm’s demand and MR should be horizontal.';
      if(pts.some(p=>p[1]<=0))return 'Place the market-price line above the quantity axis.';
    }else if(key!=='mc'&&slope>=0)return 'Demand and MR should slope downward.';
    if(key==='demandUpper'&&(pts[1][0]<1||pts[1][0]>15||pts[1][1]<=0))return 'Leave room on both sides of the demand kink.';
  }
  return null;
}
export function validateGraph(curves,complete=false,structure='oligopoly'){
  const keys=curveKeysFor(structure);
  if(Object.keys(curves).some(k=>!keys.includes(k)))return 'Choose the curve tools for this market structure.';
  for(const key of keys){
    if(!curves[key]){if(complete)return 'Finish all four curve types first.';continue;}
    const error=localError(key,curves[key],structure);if(error)return error;
  }
  const du=curves.demandUpper&&fitLine(curves.demandUpper),dl=curves.demandLower&&fitLine(curves.demandLower);
  if(du&&dl){
    if(Math.abs(du.right[0]-dl.left[0])>XT||Math.abs(du.right[1]-dl.left[1])>YT)return 'Join the two demand segments at the same kink.';
    if(Math.abs(dl.slope)<Math.abs(du.slope)*1.2)return 'Demand should be steeper to the right of the kink.';
  }
  for(const [dKey,mKey] of structure==='pure-competition'?[]:structure==='oligopoly'?[['demandUpper','mrUpper'],['demandLower','mrLower']]:[['demand','mr']]){
    if(!curves[dKey]||!curves[mKey])continue;
    const d=fitLine(curves[dKey]),mr=fitLine(curves[mKey]);
    const ratio=Math.abs(mr.slope/d.slope);
    if(ratio<1.5)return 'MR is too flat. Aim for roughly twice demand’s steepness; we’ll tidy up a close sketch.';
    if(ratio>2.5)return 'MR is too steep. Aim for roughly twice demand’s steepness; we’ll tidy up a close sketch.';
    // Judge the visible sketch, not a small error magnified by extending a segment offscreen.
    if(curves[mKey].some(([q,value])=>Math.abs(value-(d.intercept+2*d.slope*q))>12))return 'Place MR a little closer to the matching revenue line: below demand, and roughly twice as steep. A rough sketch is fine.';
    const kink=du?.right[0]??dl?.left[0];
    if(kink!==undefined){
      if(mKey==='mrUpper'&&mr.right[0]>kink+XT)return 'Keep upper MR to the left of the demand kink.';
      if(mKey==='mrLower'&&mr.left[0]<kink-XT)return 'Keep lower MR to the right of the demand kink.';
      if(mr.value(kink)>=d.value(kink)-2)return 'MR belongs below demand at the kink.';
    }
  }
  if(structure==='pure-competition'&&curves.demand&&curves.mr){
    const d=fitLine(curves.demand),mr=fitLine(curves.mr);
    if([0,16].some(q=>Math.abs(d.value(q)-mr.value(q))>YT))return 'Demand and MR should overlap at the same market price.';
  }
  const mc=curves.mc&&fitLine(curves.mc);
  if(mc&&curves.atc){
    const atc=fitATC(curves.atc),[q,cost]=atc.minimum;
    if(Math.abs(mc.value(q)-cost)>YT)return 'MC should cross ATC at ATC’s lowest point.';
    if(mc.value(atc.left[0])>atc.left[1]+YT||mc.value(atc.right[0])<atc.right[1]-YT)return 'MC should be below falling ATC and above rising ATC.';
  }
  if(structure!=='oligopoly'&&curves.mr&&mc){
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
  return localError(key,points,structure)||validateGraph({...curves,[key]:points},false,structure);
}
// Tidy accepted approximate sketches to exact relationships derived from the student’s demand.
export function alignGraph(curves,structure='oligopoly'){
  const result=Object.fromEntries(Object.entries(curves).map(([key,points])=>[key,points.map(point=>[...point])]));
  if(structure==='pure-competition'){
    if(result.demand){const price=result.demand.reduce((sum,p)=>sum+p[1],0)/2;result.demand=result.demand.map(([q])=>[q,price]);}
    if(result.mr&&result.demand){const price=result.demand[0][1];result.mr=result.mr.map(([q])=>[q,price]);}
    return result;
  }
  const pairs=structure==='oligopoly'?[['demandUpper','mrUpper'],['demandLower','mrLower']]:[['demand','mr']];
  for(const [dKey,mKey] of pairs)if(result[dKey]&&result[mKey]){
    const d=fitLine(result[dKey]);result[mKey]=result[mKey].map(([q])=>[q,d.intercept+2*d.slope*q]);
  }
  return result;
}
export function graphGeometry(curves,structure='oligopoly'){
  const lines=Object.fromEntries(curveKeysFor(structure).filter(k=>k!=='atc'&&curves[k]).map(k=>[k,fitLine(curves[k])]));
  const atc=curves.atc?fitATC(curves.atc):null;
  const kink=structure!=='oligopoly'?null:lines.demandUpper?.right??lines.demandLower?.left;
  const quantity=structure!=='oligopoly'?(lines.mr&&lines.mc?(lines.mr.intercept-lines.mc.intercept)/(lines.mc.slope-lines.mr.slope):undefined):kink?.[0];
  const price=structure!=='oligopoly'?(quantity!==undefined&&lines.demand?lines.demand.value(quantity):undefined):kink?.[1];
  const cost=atc&&quantity!==undefined?atc.value(quantity):undefined;
  return {lines,atc,kink,pricePoint:quantity!==undefined&&price!==undefined?[quantity,price]:null,quantity,price,cost,
    output:quantity!==undefined&&lines.mc?[quantity,lines.mc.value(quantity)]:null,
    gap:structure==='oligopoly'&&quantity!==undefined&&lines.mrUpper&&lines.mrLower?[lines.mrLower.value(quantity),lines.mrUpper.value(quantity)]:null,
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
export function blankCase(){return {stage:0,choice:null,axes:{vertical:null,horizontal:null},curves:{},output:null,price:null,shade:null,solved:false};}
export function parseProgress(raw){
  const empty=()=>({version:4,current:null,cases:{}});
  try{
    const data=JSON.parse(raw);if(![2,3,4].includes(data?.version))return empty();
    const legacy=data.version<4,result=empty();if(companies.some(c=>c.id===data.current))result.current=data.current;
    for(const company of companies){
      const old=data.cases?.[company.id];if(!old||!Number.isInteger(old.stage)||old.stage<0||old.stage>4)continue;
      const next=blankCase(),structure=company.structure,keys=curveKeysFor(structure);
      if(old.choice===structure)next.choice=old.choice;
      if(legacy&&old.stage>0)next.axes={vertical:'dollars',horizontal:'quantity'};
      else for(const axis of ['vertical','horizontal'])if(!validateAxisLabel(axis,old.axes?.[axis]))next.axes[axis]=old.axes[axis];
      for(const key of keys){
        let points=old.curves?.[key];
        if(!Array.isArray(points)||points.length!==pointCounts[key]||!points.every(inBounds))continue;
        // Older versions used wider tolerances. Preserve work that met those rules, aligning its MR to demand.
        if(legacy){
          if(structure==='pure-competition'&&key==='demand'&&Math.abs(fitLine(points).slope)<=.3)points=alignGraph({demand:points},structure).demand;
          if(key==='mr'||key==='mrUpper'||key==='mrLower'){
            const demand=next.curves[key==='mrUpper'?'demandUpper':key==='mrLower'?'demandLower':'demand'];
            if(demand){
              const d=fitLine(demand),mr=fitLine(points);
              const compatible=structure==='pure-competition'?Math.abs(mr.slope)<=.3&&[0,16].every(q=>Math.abs(d.value(q)-mr.value(q))<=YT):Math.abs(mr.intercept-d.intercept)<=YT*1.5&&Math.abs(mr.slope/d.slope)>=1.55&&Math.abs(mr.slope/d.slope)<=2.45;
              if(compatible)points=alignGraph({...next.curves,[key]:points},structure)[key];
            }
          }
        }
        if(!validateCurve(key,points,next.curves,structure))next.curves=alignGraph({...next.curves,[key]:points},structure);
      }
      const g=graphGeometry(next.curves,structure);
      let oldGeometry=g,oldCurves=next.curves;
      if(legacy&&keys.every(key=>Array.isArray(old.curves?.[key])&&old.curves[key].length===pointCounts[key]&&old.curves[key].every(inBounds))){oldCurves=old.curves;oldGeometry=graphGeometry(oldCurves,structure);}
      if(validatePoint(oldGeometry.output,old.output)&&g.output)next.output=legacy?g.output:old.output;
      if(validatePoint(oldGeometry.pricePoint,old.price)&&g.pricePoint)next.price=legacy?g.pricePoint:old.price;
      if(old.shade===true&&g.outcome==='normal')next.shade=true;
      else if(validateShade(old.shade,oldCurves,structure))next.shade=legacy?(g.outcome==='normal'?true:[[0,g.cost],g.pricePoint]):old.shade;
      const max=!next.choice?0:!axesComplete(next.axes)||keys.some(k=>!next.curves[k])?1:!next.output||!next.price?2:!next.shade?3:4;
      next.stage=Math.min(old.stage,max);next.solved=next.stage===4;result.cases[company.id]=next;
    }
    return result;
  }catch{return empty();}
}
