"use strict";

// Stable IDs keep saved seeds reproducible. Each rival uses only the visible tape.
const rivalProfiles = [
  {name:"Meridian",fund:"Follows recent price leadership",dealer:"Quotes tightly and hedges quickly",style:"trend",weights:[.29,.25,.17,.12,.08],rebalance:60,edge:.5,fee:1,size:.9,hedgeEvery:10,hedge:.85},
  {name:"Harbour",fund:"Overweights quieter stocks",dealer:"Quotes smaller size and carries inventory",style:"quiet",weights:[.26,.24,.19,.13,.10],rebalance:120,edge:4.5,fee:3,size:.55,hedgeEvery:35,hedge:.45},
  {name:"Switchback",fund:"Buys recent losers on a rebound thesis",dealer:"Offers more size when a client reduces its inventory",style:"reversal",weights:[.29,.26,.16,.12,.09],rebalance:45,edge:2,fee:1.5,size:.60,hedgeEvery:22,hedge:.55},
  {name:"Relay",fund:"Rotates towards stocks with favourable released news",dealer:"Charges a wider spread around company announcements",style:"news",weights:[.30,.23,.17,.11,.10],rebalance:35,edge:1.3,fee:1,size:.75,hedgeEvery:15,hedge:.70},
  {name:"Crosswind",fund:"Ranks momentum per unit of recent volatility",dealer:"Runs larger quotes with frequent partial hedges",style:"riskTrend",weights:[.27,.24,.19,.14,.09],rebalance:80,edge:1,fee:2,size:1,hedgeEvery:7,hedge:.42},
  {name:"Keystone",fund:"Rebalances towards equal stock weights",dealer:"Quotes modest size and flattens inventory in stages",style:"balanced",weights:[.19,.19,.19,.19,.19],rebalance:150,edge:2.6,fee:1,size:.48,hedgeEvery:19,hedge:.65}
];
const extraStories = [
  ["MACRO","Retail spending rebounds as households bring purchases forward",.009,"Cyclical stocks react to stronger demand."],
  ["MACRO","Credit survey points to tighter lending for US companies",-.010,"Higher funding costs weigh on the simulated equity basket."],
  ["MACRO","Cooling inflation reading lifts rate-sensitive shares",.012,"The market discounts a lower path for rates."],
  ["GOOGL","Cloud customers expand computing commitments",.018,"A larger order book lifts revenue expectations."],
  ["GOOGL","Infrastructure spending guidance rises as new capacity comes online",-.015,"Traders mark down near-term free cash flow."],
  ["NKE","Full-price footwear sales gain ground as promotions fade",.023,"A richer sales mix supports margins."],
  ["NKE","Distributor trims its holiday footwear order",-.018,"Lower wholesale volumes weaken the demand outlook."],
  ["KO","Bottlers report lower packaging costs",.012,"A decline in input costs improves the margin outlook."],
  ["KO","Currency headwinds weigh on international beverage revenues",-.014,"Overseas sales translate into fewer dollars."],
  ["BA","Supplier clears a backlog of components for deliveries",.029,"Earlier aircraft handovers improve expected cash receipts."],
  ["BA","Production rework delays a batch of deliveries",-.025,"The delay moves expected customer payments later."],
  ["PFE","Trial update meets its primary endpoint",.031,"The simulated market raises its estimate of pipeline value."],
  ["PFE","Trial enrolment slows and pushes a readout into next quarter",-.022,"The delay extends uncertainty around a pipeline project."]
].map(([ticker,headline,shock,detail])=>({ticker,headline,shock,detail}));
const openingBriefs = [
  "Investors weigh pressure on consumer margins ahead of company updates.",
  "Trading opens with interest-rate expectations in focus.",
  "Dealers report caution around corporate spending and cash flow.",
  "Investors weigh defensive demand against cyclical growth.",
  "Supply-chain commentary takes centre stage at the open.",
  "Markets open with attention on pricing power and earnings expectations."
];
function shuffled(items,rng) {
  const copy=items.slice();
  for(let i=copy.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
  return copy;
}
let cachedScenario;
function buildScenario(seed) {
  if(cachedScenario?.seed===seed) return cachedScenario;
  const rng=seeded((seed^0x5df08ab1)>>>0);
  const pool=shuffled([...NEWS,...extraStories],rng);
  const selected=["MACRO",...STOCKS.map(k=>k.id)].map(id=>pool.find(e=>e.ticker===id));
  selected.push(...pool.filter(e=>!selected.includes(e)).slice(0,7));
  const events=shuffled(selected,rng).map((e,i)=>({...e,t:28+132*i+Math.floor(rng()*83),shock:e.shock*(.75+rng()*.50)}));
  const rivals=shuffled(rivalProfiles,rng).slice(0,2);
  cachedScenario={seed,events,rivals,opening:openingBriefs[Math.floor(rng()*openingBriefs.length)]};
  return cachedScenario;
}
function sessionRivals() {
  return s.scenarioVersion===1 ? buildScenario(seedBase).rivals : rivalProfiles.slice(0,2);
}
function freshSeed(previous) {
  let seed=globalThis.crypto?.getRandomValues(new Uint32Array(1))[0] ?? Math.floor(Math.random()*4294967296);
  const lineup=sc=>sc.rivals.map(p=>p.name).sort().join("/");
  for(;;){
    seed=seed>>>0 || 1;
    if(!previous) return seed;
    const next=buildScenario(seed);
    if(seed!==previous.seed && next.opening!==previous.opening && lineup(next)!==lineup(previous)
      && next.events[0].headline!==previous.events[0].headline) return seed;
    seed++;
  }
}
