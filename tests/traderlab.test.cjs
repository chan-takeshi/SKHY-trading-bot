// Run with node --test tests/traderlab.test.cjs. Exercise the shipped scripts
// and actual desk handlers, with DOM output captured in memory.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname,"..");
const base = path.join(root,fs.existsSync(path.join(root,"docs"))?"docs":"dist","traderlab");

function terminal() {
  const fields=new Map(),saved=new Map();
  const values={seed:"2026",difficulty:"normal",buyQty:"1000",buyRoute:"exchange",speed:"1",hedgeQty:"100",hedgeTicker:"GOOGL",sellChartTicker:"GOOGL",hedgeSide:"buy",v2Ticker:"GOOGL",v2Side:"buy",v2Type:"limit",v2Qty:"1000",chatClient:"alpha"};
  function element(id) {
    if(!fields.has(id)) fields.set(id,{value:values[id]||"",textContent:"",innerHTML:"",style:{},dataset:{},
      classList:{toggle(){},add(){},remove(){}},getBoundingClientRect(){return {width:0,height:0};},
      handlers:{},addEventListener(type,fn){this.handlers[type]=fn;},setAttribute(){},focus(){},querySelector(){return null;},querySelectorAll(){return [];}});
    return fields.get(id);
  }
  const context=vm.createContext({console,crypto:{getRandomValues(a){a[0]=2026;return a;}},document:{getElementById:element,querySelectorAll(){return [];},addEventListener(){}},
    window:{addEventListener(){}},localStorage:{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k)},confirm:()=>true,
    clearTimeout(){},setTimeout(){},clearInterval(){},setInterval(){return 1;}});
  for(const name of ["scenario.js","replay.js","terminal.js","../feedback.js","journal.js","debrief.js","weekly.js","weekly-ui.js","../mobile.js","insights.js","competition.js","practice.js"]) vm.runInContext(fs.readFileSync(path.join(base,name),"utf8"),context,{filename:name});
  return {run:code=>vm.runInContext(code,context),element,saved};
}
test("a full market closes with finite P&L, distinct competitive books and immutable results",()=>{
  const {run,element}=terminal();
  assert.equal(run("uiPage"),"brief");
  element("chooseBuy").onclick();element("buyBtn").onclick();
  assert.equal(run("s.buy.pos.GOOGL.qty"),1000);
  run("advance(1800)");
  assert.equal(run("s.done"),true);assert.equal(run("uiPage"),"match");
  assert.equal(run("STOCKS.every(k=>Number.isFinite(mid(k.id)))"),true);
  assert.equal(run("s.match.agents.every(a=>a.buy.trades>0 && a.sell.fills>0)"),true);
  assert.notEqual(run("bookValue(s.match.agents[0].buy)"),run("bookValue(s.match.agents[1].buy)"));
  assert.equal(run("s.match.user.buy.history.at(-1)[0]"),1800);
  assert.equal(run("const completed=s.decisionTape.buy;const full=replayLedger('buy',completed,worstFall(completed.marks));completed.marks.every((p,i)=>Math.abs(p[2]-full.points[i][2])<.000001)"),true);
  assert.match(element("matchBody").innerHTML,/For your next session/);
  assert.doesNotMatch(element("matchBody").innerHTML,/NaN|Infinity/);
  const snapshot=run("JSON.stringify(s)");
  run("advance(10); buyTrade('buy','KO',10); buyOrder('buy'); finishMatch()");
  assert.equal(run("JSON.stringify(s)"),snapshot);
  run("showPage('analytics')");
  assert.match(element("buyScore").innerHTML,/Net portfolio/);
});
test("dealer fills, manual close, untouched-desk score and rankings",()=>{
  const {run,element}=terminal();
  element("chooseSell").onclick();
  run("const q=spreads(currentRFQ().idTicker);$('quoteBid').value=q.bid;$('quoteAsk').value=q.ask;$('quoteBidSize').value=10000;$('quoteAskSize').value=10000;$('quoteFee').value=0;$('sendQuote').onclick();advance(65);");
  assert.equal(run("s.bank.fills"),1);
  element("finishSession").onclick();
  assert.equal(run("s.done && s.t===65"),true);
  assert.match(element("matchBody").innerHTML,/Client coverage/);
  element("reviewBuy").onclick();
  assert.match(element("matchBody").innerHTML,/no portfolio fills/);
  assert.equal(run("grade(s.buy,s.match.user.buy,'buy').score"),0);
});
test("saving and loading restores the market RNG and rival books",()=>{
  const {run,saved}=terminal();
  run("advance(105);v2Save()");
  assert.ok(saved.has("traderlab-v2"));
  run("advance(90)");
  const continued=run("JSON.stringify([s.stocks,s.match,s.rfqs])");
  run("v2Load()");
  assert.equal(run("s.t"),105);run("advance(90)");
  assert.equal(run("JSON.stringify([s.stocks,s.match,s.rfqs])"),continued);
});
test("earlier v2 saves retain their trading history and are identified as unranked",()=>{
  const {run,saved,element}=terminal();
  run("advance(40);v2Save()");
  const snapshot=JSON.parse(saved.get("traderlab-v2"));
  delete snapshot.data.match;delete snapshot.rng;
  saved.set("traderlab-v2",JSON.stringify(snapshot));
  run("v2Load();showPage('match')");
  assert.match(element("matchBody").innerHTML,/predates the rivals/);
  run("reset();advance(10);showPage('match')");
  assert.match(element("matchBody").innerHTML,/Desk standings/);
});

test("new market changes the opening, first release and pair; repeating a seed restores the scenario",()=>{
  const {run,element}=terminal();
  const original=run("seedBase"), scenario=run("JSON.stringify(buildScenario(seedBase))");
  const first=JSON.parse(scenario);
  element("reset").onclick();
  const next=JSON.parse(run("JSON.stringify(buildScenario(seedBase))"));
  assert.notEqual(next.seed,original);
  assert.notEqual(first.opening,next.opening);
  assert.notEqual(first.events[0].headline,next.events[0].headline);
  const names=s=>s.rivals.map(p=>p.name).sort();
  assert.notDeepEqual(names(first),names(next));
  assert.equal(new Set(next.events.map(e=>e.headline)).size,13);
  assert.equal(new Set(next.events.map(e=>e.ticker)).size,6);
  for(const name of names(next)) assert.ok(element("lineup").innerHTML.includes(name));
  element("seed").value=original;element("repeatSeed").onclick();
  assert.equal(run("JSON.stringify(buildScenario(seedBase))"),scenario);
  run("const release=buildScenario(seedBase).events[0];advance(release.t-1)");
  assert.equal(run("s.news.some(e=>e.headline===release.headline)"),false);
  run("advance(1)");
  assert.equal(run("s.news[0].headline"),first.events[0].headline);
  assert.equal(run("stock('GOOGL').history.at(-1)===mid('GOOGL')"),true);
  assert.equal(run("new Set(Array.from({length:48},(_,i)=>buildScenario(i+1).rivals.map(p=>p.style)).flat()).size"),6);
});

test("a pre-scenario competition save keeps the original rivals and news timetable",()=>{
  const {run,saved}=terminal();run("advance(10);v2Save()");
  const old=JSON.parse(saved.get("traderlab-v2"));
  delete old.data.scenarioVersion;delete old.data.decisionTape;
  saved.set("traderlab-v2",JSON.stringify(old));run("v2Load();advance(40)");
  assert.equal(run("sessionRivals().map(p=>p.name).join('/')"),"Meridian/Harbour");
  assert.equal(run("s.news[0].headline===NEWS[0].headline"),true);
  run("finishMatch()");
  assert.match(run("replayCard('buy')"),/predates decision recording/);
});

function recordedDrop() {
  const sim=terminal();
  sim.run(`stock("GOOGL").price=100;stock("GOOGL").history[0]=100;
    function tickAt(price){
      s.t++;stock("GOOGL").price=price;
      for(const k of STOCKS) stock(k.id).history.push(mid(k.id));
      for(const desk of ["buy","sell"]) observeBook(matchState().user[desk],desk==="buy"?s.buy:s.bank,desk,true);
    }
    buyTrade("buy","GOOGL",100,"broker",{price:100,fee:10});
    bankTrade("sell","GOOGL",100,100,10,"client RFQ",0,true);
    tickAt(110);tickAt(90);tickAt(120);
    const tape=s.decisionTape.buy,fall=worstFall(tape.marks);`);
  return sim;
}
test("drawdown replay explains holdings and reproduces the actual portfolio and dealer books",()=>{
  const {run,element}=recordedDrop();
  element("finishSession").onclick();
  const before=run("JSON.stringify(s)");
  assert.equal(run("fall.loss"),2000);
  assert.equal(run("tape.marks[fall.from][0]"),1);
  assert.equal(run("tape.marks[fall.to][0]"),2);
  assert.equal(run("s.decisionTape.sell.fills[0].cost"),-10);
  for(const desk of ["buy","sell"]){
    assert.equal(run(`s.decisionTape.${desk}.marks.every((m,i)=>Math.abs(m[2]-replayLedger('${desk}',s.decisionTape.${desk},worstFall(s.decisionTape.${desk}.marks),0,100).points[i][2])<.000001)`),true);
  }
  assert.equal(run("const actual=replayLedger('buy',tape,fall); actual.at[fall.to].GOOGL.pnl-actual.at[fall.from].GOOGL.pnl"),-2000);
  assert.equal(run("const trial=replayLedger('buy',tape,fall,0,50); trial.worst"),1000);
  assert.equal(run("trial.closing"),995);
  assert.equal(run("actual.closing"),1990);
  const click=selector=>({target:{closest:s=>s===selector?{}:null}});
  element("matchBody").handlers.click(click("[data-fall]"));
  assert.match(element("matchBody").innerHTML,/Positions behind the fall/);
  element("matchBody").handlers.change({target:{id:"decision-size",value:"25"}});
  assert.match(element("matchBody").innerHTML,/25 shares/);
  assert.match(element("matchBody").innerHTML,/Closing P&L fell/);
  assert.equal(run("JSON.stringify(s)"),before);
  run("showPage('analytics')");
  element("sellScore").handlers.click(click("[data-review-fall]"));
  assert.match(element("matchBody").innerHTML,/commission earned/);
  assert.match(element("matchBody").innerHTML,/Positions behind the fall/);
});

test("smaller prior buys constrain later exits, and no-trade sessions give an honest empty replay",()=>{
  const {run,element}=recordedDrop();
  run("buyTrade('sell','GOOGL',80,'broker',{price:120,fee:8});finishMatch()");
  const result=run("replayLedger('buy',tape,worstFall(tape.marks),0,25)");
  assert.equal(result.clipped,1);
  assert.equal(result.closing,495);
  element("reset").onclick();element("finishSession").onclick();
  assert.match(element("matchBody").innerHTML,/no peak-to-trough loss/);
});

test("guided portfolio practice projects the real fill and stops at two minutes",()=>{
  const {run,element}=terminal();
  run("beginPractice('buy');practiceRender()");
  assert.equal(run("s.practice.desk"),"buy");
  assert.match(element("preview-buy").innerHTML,/Weight/);
  run("const ex=quickOrderEstimate(selected,'buy',100,'exchange'), projected=tradeProjection('buy',selected,'buy',100,ex.price,ex.fee);");
  element("buyBtn").onclick();
  assert.equal(run("s.buy.cash===projected.cash && s.buy.pos.GOOGL.qty===projected.after"),true);
  run("advance(200);practiceRender()");
  assert.equal(run("s.t===120 && s.done && uiPage==='match'"),true);
  assert.match(element("practice-result").innerHTML,/original fill contributes/);
  run("startMarket(true)");
  assert.equal(run("Boolean(s.practice)"),false);
});

test("dealer practice fills the quoted request and previews never consume market randomness",()=>{
  const {run,element}=terminal();
  run("beginPractice('sell');practiceRender()");
  assert.match(element("preview-quote").innerHTML,/Gross inventory/);
  run("const rngBefore=random.state(), request=currentRFQ(), stockId=request.idTicker, offered=request.side==='buy' ? Number($('quoteAsk').value) : Number($('quoteBid').value), qty=Math.min(100,request.remaining), side=request.side==='buy'?'sell':'buy';");
  run("previewDealerQuote();quickOrderEstimate(stockId,'buy',qty,'rfq');previewHedge()");
  assert.equal(run("rngBefore===random.state()"),true);
  const cash=run("tradeProjection('sell',stockId,side,qty,offered,0).cash");
  element("sendQuote").onclick();
  assert.equal(run("s.bank.fills"),1);
  assert.equal(run("s.bank.cash"),cash);
  run("advance(120);practiceRender()");
  assert.match(element("practice-result").innerHTML,/dealer inventory/);
});

test("cancelling a practice switch preserves an active run and its RNG",()=>{
  const {run}=terminal();
  run("advance(30);const before=JSON.stringify(s), rngBefore=random.state();confirm=()=>false;beginPractice('sell')");
  assert.equal(run("JSON.stringify(s)===before && random.state()===rngBefore"),true);
});

test("market updates preserve a draft thesis and changing the stock loads its saved note", () => {
  const {run, element} = terminal();
  element("chooseBuy").onclick();
  element("thesis").value = "Review exposure before adding shares";
  run("advance(10)");
  assert.equal(element("thesis").value, "Review exposure before adding shares");
  element("saveThesis").onclick();
  run("selected='KO';renderBuy()");
  assert.equal(element("thesis").value, "");
  run("selected='GOOGL';renderBuy()");
  assert.equal(element("thesis").value, "Review exposure before adding shares");
});

test("dealer quote submission requires an open client request", () => {
  const {run, element} = terminal();
  element("chooseSell").onclick();
  assert.equal(element("sendQuote").disabled, false);
  run("s.rfqs.length=0;updateUI()");
  assert.equal(element("sendQuote").disabled, true);
});
