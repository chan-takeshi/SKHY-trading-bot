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
      addEventListener(){},setAttribute(){},querySelectorAll(){return [];}});
    return fields.get(id);
  }
  const context=vm.createContext({console,document:{getElementById:element,querySelectorAll(){return [];},addEventListener(){}},
    window:{addEventListener(){}},localStorage:{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k)},confirm:()=>true,
    clearTimeout(){},setTimeout(){},clearInterval(){},setInterval(){return 1;}});
  for(const name of ["terminal.js","competition.js"]) vm.runInContext(fs.readFileSync(path.join(base,name),"utf8"),context,{filename:name});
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
