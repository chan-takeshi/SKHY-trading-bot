"use strict";

// Each rival keeps two independent books. Shadow fills use the visible tape
// and existing execution costs without changing another competitor's prices.
const CAPITAL = 20_000_000;
const INVENTORY_GUIDE = 2_000_000;
const freshStats = () => ({ peak: 0, drawdown: 0, samples: 0, compliant: 0, maxExposure: 0, history: [[0, 0, 0]] });
let reviewDesk = "buy";
let chartMeasure = 1;

function readSession(raw) {
  if (typeof raw!=="string" || raw.length>12_000_000) throw Error("Invalid session size");
  const plainFields=new Set(["msg","text","headline","detail","desc","note","cancelReason","source","who","name","style","outlook"]);
  const tokenFields=new Set(["oid","id","idTicker","side","ticker","client","desk","state","status","type","focus","sector"]);
  const snapshot=JSON.parse(raw,(key,value)=>{
    if(["__proto__","prototype","constructor","pushNote"].includes(key)) throw Error("Invalid session key");
    if(typeof value==="number" && !Number.isFinite(value)) throw Error("Invalid number");
    if(typeof value==="string"){
      if(tokenFields.has(key) && !/^[\w .:/–−-]{1,95}$/u.test(value)) throw Error("Invalid session field");
      if(!plainFields.has(key) && /<\s*\/?[a-z!]/i.test(value)) throw Error("Invalid session markup");
      if(plainFields.has(key) && /[<>]/.test(value)) return value.replaceAll("<","‹").replaceAll(">","›");
    }
    return value;
  });
  const data=snapshot?.data;
  const requireShape=(item,example)=>{
    if(example===null) return;
    if(Array.isArray(example)){
      if(!Array.isArray(item)) throw Error("Missing session series");
      if(example.length) for(const entry of item) requireShape(entry,example[0]);
    }else if(typeof example==="object"){
      if(!item || typeof item!=="object" || Array.isArray(item)) throw Error("Invalid session book");
      for(const [key,child] of Object.entries(example)) if(typeof child!=="function") requireShape(item[key],child);
    }else if(typeof example!==typeof item) throw Error("Invalid session value");
  };
  requireShape(data,mkState());
  if(!Number.isInteger(data.t)||data.t<0||data.t>1800||!Number.isFinite(snapshot.seed)||!["normal","easy","hard"].includes(snapshot.difficulty)) throw Error("Invalid session settings");
  for(const {id} of STOCKS) if(data.stocks[id].price<=0||data.stocks[id].id!==id) throw Error("Invalid instrument");
  if(data.match){
    requireShape(data.match,newMatch());
    if(data.match.agents.length!==2) throw Error("Missing competitor");
    for(const stats of [data.match.user,...data.match.agents.map(a=>a.stats)]){
      for(const desk of ["buy","sell"]){
        if(!stats[desk].history.length || stats[desk].history.some(point=>point.length!==3)) throw Error("Invalid match history");
      }
    }
  }
  if(snapshot.version===2){
    const ext=snapshot.extended;
    if(!ext || Object.keys(ext).some(key=>!Object.hasOwn(v2,key))) throw Error("Invalid execution settings");
    for(const key of ["orders","execution","alerts","funds","realizations","fills","newsSurprise","portfolioNotes"]) if(!Array.isArray(ext[key])) throw Error("Missing execution history");
    if(!Number.isFinite(ext.risk?.bankLimit)||!CLIENTS.every(c=>typeof ext.clientProfiles?.[c.id]?.focus==="string")) throw Error("Invalid desk settings");
  }
  if(data.scenarioVersion!==undefined && data.scenarioVersion!==1) throw Error("Unsupported scenario");
  if(data.decisionTape){
    for(const k of STOCKS) if(data.stocks[k.id].history.length!==data.t+1) throw Error("Incomplete price history");
    for(const desk of ["buy","sell"]){
      const tape=data.decisionTape[desk];
      if(!Array.isArray(tape?.fills)||!Array.isArray(tape.marks)||!tape.marks.length) throw Error("Missing replay data");
      const tick=t=>Number.isInteger(t)&&t>=0&&t<=data.t;
      if(tape.fills.some((f,i)=>!f||!tick(f.t)||(i && f.t<tape.fills[i-1].t)||!STOCKS.some(k=>k.id===f.id)||
        !["buy","sell"].includes(f.side)||!Number.isSafeInteger(f.qty)||f.qty<1||!Number.isFinite(f.price)||f.price<=0||
        !Number.isFinite(f.cost)||typeof f.source!=="string")) throw Error("Invalid replay fill");
      if(tape.marks.some((p,i)=>!Array.isArray(p)||p.length!==3||!tick(p[0])||!Number.isInteger(p[1])||p[1]<0||
        p[1]>tape.fills.length||!Number.isFinite(p[2])||(i && (p[0]<tape.marks[i-1][0]||p[1]<tape.marks[i-1][1])))) throw Error("Invalid replay marks");
    }
  }
  return snapshot;
}

function newBook(cash) {
  return { cash, pos: Object.fromEntries(STOCKS.map(k => [k.id,{qty:0,cost:0}])), trades:0, fees:0,
    fills:0, quotes:0, comm:0, relationships:Object.fromEntries(CLIENTS.map(c => [c.id,55])) };
}
function newMatch() {
  return { start:s.t, lastRequest:0, user:{buy:freshStats(),sell:freshStats()},
    agents:Array.from({length:2},() => ({buy:newBook(CAPITAL),sell:newBook(0),stats:{buy:freshStats(),sell:freshStats()}})) };
}
function matchState() {
  if (!s.match) s.match = newMatch();
  return s.match;
}
function assessClientQuote(request, price, commission, size, relationship) {
  const id = request.idTicker, markPrice = mid(id), market = spreads(id);
  const side = request.side === "buy" ? 1 : -1;
  const outside = side > 0 ? market.ask : market.bid;
  const slip = Math.max(0, side*(price-outside)/markPrice*10000 + commission);
  const client = CLIENTS.find(c => c.id === request.client);
  const response = seeded((seedBase ^ (Number(request.id.slice(1))*2654435761)) >>> 0);
  const goodness = 2.8 + urgencyScore(request.urgency) - slip*(.11+.13*client.priceSense)
    + (relationship-50)/40 - Math.abs(markPrice/request.reference-1)*12 + (response()-.5)*2.2;
  const available = Math.min(request.qty,Math.max(0,Math.floor(size)));
  const accept = available > 0 && goodness > 0;
  const fraction = goodness < 1.2 && available > 500 ? .35+response()*.5 : 1;
  return { accept, fill:accept ? Math.max(1,Math.min(available,Math.round(available*fraction))) : 0, slip, goodness };
}
function bookValue(book) {
  return book.cash + STOCKS.reduce((sum,k) => sum+book.pos[k.id].qty*mid(k.id),0);
}
function shadowFill(book,id,side,qty,price,fee) {
  if (qty < 1) return;
  applyTrade(book.pos[id],side,qty,price);
  book.cash += (side === "buy" ? -1 : 1)*qty*price-fee;
  book.fees += Math.max(0,fee);
  book.comm += Math.max(0,-fee);
  book.trades++;
}
function exchangeFill(book,id,side,qty) {
  if (qty < 1) return;
  const ex = exchangePrice(id,side,qty);
  shadowFill(book,id,side,qty,ex.price,ex.fee);
}
function rebalanceAgent(book,profile) {
  const ordered = STOCKS.map(k => {
    const h=stock(k.id).history, before=h[Math.max(0,h.length-61)];
    const momentum=mid(k.id)/before-1;
    const changes=h.slice(-31).map((v,i,a) => i ? Math.abs(v/a[i-1]-1) : 0);
    const risk=changes.reduce((sum,v)=>sum+v,0)/changes.length;
    const news=s.news.find(e=>e.ticker===k.id && Number.isFinite(e.shock));
    const signals={trend:momentum,quiet:-(risk+k.vol*.3),reversal:-momentum,balanced:0,
      news:news?news.shock*Math.exp(-(s.t-news.t)/180):0,riskTrend:momentum/(risk+k.vol*.3)};
    return {id:k.id,signal:signals[profile.style]};
  }).sort((a,b)=>b.signal-a.signal);
  const weights=profile.weights;
  const equity=bookValue(book);
  const orders=ordered.map((k,i)=>({id:k.id,delta:Math.trunc(equity*weights[i]/mid(k.id))-book.pos[k.id].qty})).sort((a,b)=>a.delta-b.delta);
  for(const {id,delta} of orders){
    const qty=Math.abs(delta);
    if (!qty || qty*mid(id)<3000) continue;
    if (delta<0) exchangeFill(book,id,"sell",qty);
    else {
      const estimate=exchangePrice(id,"buy",qty);
      const affordable=Math.max(0,Math.floor((book.cash-estimate.fee)/estimate.price));
      exchangeFill(book,id,"buy",Math.min(qty,affordable));
    }
  }
}
function quoteAsAgent(book,profile,r) {
  const id=r.idTicker, px=mid(id), sign=r.side==="buy"?1:-1, q=spreads(id);
  const newsPremium=profile.style==="news" && s.news.some(e=>e.ticker===id&&s.t-e.t<60)?3:0;
  const reducesInventory=book.pos[id].qty*sign>0;
  const sizeFactor=profile.style==="reversal" && reducesInventory?1:profile.size;
  const price=(sign>0?q.ask:q.bid)+sign*px*(profile.edge+newsPremium)/10000;
  const commission=profile.fee;
  const size=Math.max(1,Math.floor(r.qty*sizeFactor));
  const outcome=assessClientQuote(r,price,commission,size,book.relationships[r.client]);
  book.quotes++;
  if(outcome.accept){
    const fee=price*outcome.fill*commission/10000;
    shadowFill(book,id,sign>0?"sell":"buy",outcome.fill,price,-fee);
    book.fills++;
  }
  book.relationships[r.client]=limit(book.relationships[r.client]+(outcome.accept?(outcome.slip<8?3:1):-2),0,100);
}
function moments(book,desk) {
  const values=STOCKS.map(k=>book.pos[k.id].qty*mid(k.id));
  const net=values.reduce((a,b)=>a+b,0), gross=values.reduce((a,b)=>a+Math.abs(b),0);
  const equity=book.cash+net, pnl=equity-(desk==="buy"?CAPITAL:0);
  return {net,gross,equity,pnl,largest:Math.max(...values)/Math.max(1,equity),cashWeight:book.cash/Math.max(1,equity)};
}
function observeBook(stats,book,desk,recordTime) {
  const now=moments(book,desk);
  if(book===(desk==="buy"?s.buy:s.bank)) recordDecisionMark(desk,now.pnl);
  stats.peak=Math.max(stats.peak,now.pnl);
  stats.drawdown=Math.max(stats.drawdown,stats.peak-now.pnl);
  stats.maxExposure=Math.max(stats.maxExposure,now.gross);
  if(recordTime){
    stats.samples++;
    if(desk==="buy" ? now.largest<=.30 && now.cashWeight<=.30 : now.gross<=INVENTORY_GUIDE) stats.compliant++;
  }
  if(s.t%10===0 || !recordTime){
    const point=[s.t,now.pnl,now.net];
    if(stats.history.at(-1)[0]===s.t) stats.history[stats.history.length-1]=point;
    else stats.history.push(point);
  }
}
function competitionTick() {
  const match=matchState();
  if(match.start>0) return; // A legacy save has no comparable rival history.
  const requests=s.rfqs.filter(r=>Number(r.id.slice(1))>match.lastRequest).reverse();
  const profiles=sessionRivals();
  for(const [i,agent] of match.agents.entries()){
    const profile=profiles[i];
    if(s.t===1 || s.t%profile.rebalance===0) rebalanceAgent(agent.buy,profile);
    for(const r of requests) quoteAsAgent(agent.sell,profile,r);
    if(s.t%profile.hedgeEvery===0){
      for(const k of STOCKS){
        const held=agent.sell.pos[k.id].qty;
        exchangeFill(agent.sell,k.id,held>0?"sell":"buy",Math.ceil(Math.abs(held)*profile.hedge));
      }
    }
  }
  if(requests.length) match.lastRequest=Math.max(...requests.map(r=>Number(r.id.slice(1))));
  for(const desk of ["buy","sell"]){
    const human=desk==="buy"?s.buy:s.bank;
    observeBook(match.user[desk],human,desk,true);
    for(const agent of match.agents) observeBook(agent.stats[desk],agent[desk],desk,true);
  }
}
function grade(book,stats,desk) {
  const m=moments(book,desk), active=desk==="buy"?book.trades>0:book.fills>0;
  const units=desk==="buy"?[
    ["Excess return",50,50+1000*(m.equity-bench())/CAPITAL],
    ["Drawdown control",30,100-100*stats.drawdown/(CAPITAL*.12)],
    ["Portfolio discipline",20,100*stats.compliant/Math.max(1,stats.samples)]
  ]:[
    ["Net P&L",45,50+50*m.pnl/50000],
    ["Client coverage",30,100*book.fills/Math.max(1,s.bank.rfqTotal*.5)],
    ["Inventory discipline",25,100*stats.compliant/Math.max(1,stats.samples)]
  ];
  const parts=units.map(([label,weight,raw])=>({label,weight,value:active?limit(raw,0,100):0}));
  return {m,active,parts,score:Math.round(parts.reduce((sum,p)=>sum+p.weight*p.value/100,0))};
}
function coaching(book,stats,desk,g) {
  if(!g.active) return desk==="buy" ? ["You recorded no portfolio fills. Start the next run with a small exchange order, then check its weight in Current holdings."] :
    ["You won no client requests. Open Dealer desk, select an active request and submit a two-sided quote close to the displayed market."];
  const tips=[];
  const adherence=Math.round(100*stats.compliant/Math.max(1,stats.samples));
  if(desk==="buy"){
    tips.push("Your portfolio finished "+money(Math.abs(g.m.equity-bench()))+(g.m.equity>=bench()?" ahead of":" behind")+" the equal-weight benchmark. Repeat the seed and change one allocation to test its contribution.");
    if(adherence<85) tips.push("You met the cash and concentration guidelines for "+adherence+"% of sampled time. Try keeping cash and each individual position at or below 30% for more of the next run.");
    else tips.push("Your largest peak-to-trough loss was "+money(stats.drawdown)+". Compare that figure after reducing the size of your most volatile holding.");
  }else{
    tips.push("You won "+book.fills+" of "+s.bank.rfqTotal+" client requests and submitted "+book.quotes+" quotes. "+(book.quotes<.5*s.bank.rfqTotal?"Try responding to the next open request before advancing the clock.":"Compare a tighter quote against your commission per fill on the next run."));
    tips.push("Peak gross inventory reached "+money(stats.maxExposure)+". "+(stats.maxExposure>INVENTORY_GUIDE?"Use a smaller quote size or hedge sooner after a fill.":"Test a staged hedge and compare its fees and peak exposure with this run."));
  }
  return tips;
}
function lineChart(rows,column) {
  const all=rows.flatMap(r=>r.stats.history.map(p=>p[column])), lo=Math.min(0,...all), hi=Math.max(1,...all);
  const x=t=>68+568*t/Math.max(1,s.t), y=v=>14+130*(hi-v)/(hi-lo);
  const axis=v=>Math.abs(v)>=1e6?(v/1e6).toFixed(1)+"m":Math.abs(v)>=1000?(v/1000).toFixed(1)+"k":Math.round(v);
  const grid=[hi,(hi+lo)/2,lo].map(v=>`<path d="M68 ${y(v)}H636" stroke="#3b4236"/><text x="61" y="${y(v)+4}" text-anchor="end">${axis(v)}</text>`).join("");
  const colors=["#c4f177","#86cbd7","#e8a579"];
  const series=rows.map((r,i)=>`<polyline fill="none" stroke="${colors[i]}" stroke-width="2.5" points="${r.stats.history.map(p=>x(p[0]).toFixed(1)+","+y(p[column]).toFixed(1)).join(" ")}"/>`).join("");
  return `<svg viewBox="0 0 650 175" class="match-chart" role="img" aria-label="${column===1?"Net profit and loss":"Net exposure"} in simulated dollars from the opening to ${formatTime(s.t)}">${grid}${series}<text x="68" y="166">00:00</text><text x="636" y="166" text-anchor="end">${formatTime(s.t)}</text></svg>`;
}
function renderMatch() {
  if(uiPage!=="match") return;
  const desk=reviewDesk,match=matchState(),fund=desk==="buy",human=fund?s.buy:s.bank;
  $("reviewBuy").setAttribute("aria-pressed",String(fund));$("reviewSell").setAttribute("aria-pressed",String(!fund));
  $("reviewState").textContent=(s.done?"Final results":"Live standings")+" · "+formatTime(s.t);
  if(match.start>0){$("matchBody").innerHTML="<p>This earlier save predates the rivals. Use Trade review for this session, or reset to start a ranked session.</p>";return;}
  const profiles=sessionRivals();
  const rows=[{name:"You",style:"Your desk",book:human,stats:match.user[desk]},...match.agents.map((a,i)=>({name:profiles[i].name,style:profiles[i][fund?"fund":"dealer"],book:a[desk],stats:a.stats[desk]}))];
  for(const row of rows) row.grade=grade(row.book,row.stats,desk);
  const sorted=[...rows].sort((a,b)=>b.grade.score-a.grade.score);
  const rank=1+rows.filter(r=>r.grade.score>rows[0].grade.score).length, g=rows[0].grade;
  const breakdown=g.parts.map(p=>`<div><span>${p.label}</span><b>${(p.value*p.weight/100).toFixed(1)} / ${p.weight}</b></div>`).join("");
  const table=sorted.map(r=>`<tr><td>${1+rows.filter(x=>x.grade.score>r.grade.score).length}</td><td><b>${r.name}</b><small>${r.style}</small></td><td>${money(r.grade.m.pnl)}</td><td>${r.grade.score}</td></tr>`).join("");
  const why=fund?"Excess return earns 25 of 50 points at the benchmark and moves five points per percentage point of excess return. Drawdown control falls from 30 to zero at a 12% loss from peak, measured against starting capital. Portfolio discipline rewards time with cash and each holding at or below 30%.":
    "Net P&L earns half credit at break-even and reaches its bounds at ±$50,000. Client coverage reaches full credit when half of incoming requests are filled. Inventory discipline rewards time with gross inventory at or below $2 million.";
  $("matchBody").innerHTML=`<div class="match-overview">${debriefHTML(desk,rows,"takeaway")}<div class="match-grid"><article class="result-block"><p class="lab-kicker">${fund?"Portfolio":"Dealer"} score</p><div class="score-number">${g.score}<small>/100</small></div><p>Rank ${rank} of 3 · ${fund?human.trades+" fills":human.fills+" client fills"}</p><div class="score-parts">${breakdown}</div></article><article class="result-block"><h2>Desk standings</h2><table class="ranks"><thead><tr><th>Rank</th><th>Competitor</th><th>Net P&L</th><th>Score</th></tr></thead><tbody>${table}</tbody></table><p>All three books use the same prices and cost model. Rival fills are recorded independently.</p></article></div>
  ${replayCard(desk)}</div>
  <div class="match-analysis"><div class="match-grid"><article class="result-block"><h2>Session history</h2><div class="desk-switch"><button data-chart="1" aria-pressed="${chartMeasure===1}">Net P&L</button><button data-chart="2" aria-pressed="${chartMeasure===2}">Net exposure</button></div>${lineChart(rows,chartMeasure)}<p class="chart-key"><span>You</span>${profiles.map(p=>"<span>"+p.name+"</span>").join("")}</p></article><article class="result-block"><h2>${s.done?"For your next session":"Desk feedback"}</h2>${coaching(human,rows[0].stats,desk,g).map(t=>"<p>"+t+"</p>").join("")}<p>Execution fees paid · ${money(human.fees)}${fund?"":" · Client commission earned · "+money(human.comm)}</p></article></div>
  ${debriefHTML(desk,rows,"details")}</div>
  <div class="match-journal">${journalHTML(desk) || '<article class="result-block"><h2>Practice journal</h2><p>Finish a full market to save this desk’s results. Replay the same scenario to compare your profit, exposure and drawdown.</p></article>'}</div>
  <details class="score-method match-overview"><summary>How the score works</summary><p>${why} Each component is bounded by its weight. A desk with no ${fund?"portfolio fills":"client fills"} scores zero. Equal scores share a rank. Open positions are valued at the final mid-price.</p></details>${s.done && s.scenarioVersion===1 ? '<div class="match-actions"><button data-repeat-current>Replay this market</button><button data-new-market>Draw a new market</button></div>' : ""}`;
}
function finishMatch() {
  if(s.done) return;
  clearInterval(timer);timer=null;s.run=false;
  const match=matchState();
  for(const desk of ["buy","sell"]){
    observeBook(match.user[desk],desk==="buy"?s.buy:s.bank,desk,false);
    for(const a of match.agents) observeBook(a.stats[desk],a[desk],desk,false);
  }
  s.done=true;
  journalFinish();labMilestone("session-finished");
  for(const o of v2.orders) if(o.status==="working"){o.status="expired";o.cancelReason="session end";}
  for(const r of s.rfqs) if(r.state==="open") r.state="expired";
  s.bank.hedgeJobs=[];
  $("buyQuoteBox").classList.add("hidden");
  $("toggle").textContent="Finished";showPage("match");toast("Session closed. Both desks have a final scorecard.");
}
const terminalStep=stepSecond;
stepSecond=function(){
  if(s.done) return;
  matchState();terminalStep();competitionTick();
  if(s.t>=1800) finishMatch();
};
const terminalUpdate=updateUI;
updateUI=function(){
  terminalUpdate();renderMatch();
  if(uiPage==="brief") journalRenderBrief();
  if(uiPage==="brief"){
    const lineup=$("lineup"), key=seedBase+"/"+(s.scenarioVersion||0);
    if(lineup.dataset.seed!==key){
      lineup.dataset.seed=key;
      lineup.innerHTML='<h2>Your opponents</h2><p>Two strategy bots share your market. Scenario '+seedBase+'</p><div class="rival-list">'+
        sessionRivals().map(p=>`<article><strong>${p.name}</strong><p>Portfolio · ${p.fund}</p><p>Dealer · ${p.dealer}</p></article>`).join("")+'</div>';
    }
  }
  for(const id of ["toggle","step","finishSession","buyBtn","sellBtn","hedgeBtn","v2Submit","v2HedgeAll","chatSend"])
    $(id).disabled=s.done || uiPage==="weekly";
  $("sendQuote").disabled = s.done || uiPage === "weekly" || currentRFQ()?.state !== "open";
  $("reset").disabled=uiPage==="weekly";
  $("difficulty").disabled=uiPage==="weekly" || (!s.done && (s.t>0||s.buy.trades>0||s.bank.trades>0));
  if(typeof practiceRender==="function") practiceRender();
  if(typeof mobileDeskRender==="function") mobileDeskRender();
};
const terminalShowPage=showPage;
showPage=function(page){
  if(page==="buy"||page==="sell") reviewDesk=page;
  if(page==="weekly" && s.run) toggle();
  terminalShowPage(page);
  if(page==="weekly") void weeklyOpen();
  document.querySelectorAll(".tabs button").forEach(b=>b.setAttribute("aria-current",b.dataset.page===page?"page":"false"));
};
$("difficulty").addEventListener("change",()=>{if(!s.t&&!s.buy.trades&&!s.bank.trades && s.journal) s.journal.difficulty=$("difficulty").value;});
$("weekly-brief").onclick=()=>showPage("weekly");
$("chooseBuy").onclick=()=>showPage("buy");$("chooseSell").onclick=()=>showPage("sell");
$("reviewBuy").onclick=()=>{reviewDesk="buy";renderMatch();};$("reviewSell").onclick=()=>{reviewDesk="sell";renderMatch();};
function startMarket(fresh){
  let seed=Number($("seed").value);
  if(!fresh && (!Number.isInteger(seed)||seed<1||seed>4294967295)) return toast("Enter a whole scenario seed from 1 to 4294967295.");
  if(!s.done && (s.t||s.buy.trades||s.bank.trades||s.bank.quotes||v2.orders.length) &&
    !confirm("Start a new session and discard unsaved progress on both desks?")) return;
  if(fresh) seed=freshSeed(s.scenarioVersion===1?buildScenario(seedBase):undefined);
  $("seed").value=seed;
  reviewDesk="buy";chartMeasure=1;reset();matchState();showPage("brief");
  window.scrollTo?.(0,0);
}
$("reset").onclick=()=>startMarket(true);
$("guideReset").onclick=()=>startMarket(true);
$("repeatSeed").onclick=()=>startMarket(false);
for(const [id,desk] of [["buyScore","buy"],["sellScore","sell"]]){
  $(id).addEventListener("click",event=>{
    if(!event.target.closest("[data-review-fall]")) return;
    reviewDesk=desk;
    Object.assign(replayUI,{session:s,desk,open:true,order:-1,percent:50});
    labMilestone("opened-replay");showPage("match");$("matchBody").querySelector("[data-fall]")?.focus();
  });
}
$("matchBody").addEventListener("click",event=>{
  if(debriefEvent(event,reviewDesk)) return;
  const button=event.target.closest("[data-chart]");
  if(button){chartMeasure=Number(button.dataset.chart);renderMatch();return;}
  if(event.target.closest("[data-fall]")){
    replayUI.open=!replayUI.open;if(replayUI.open) labMilestone("opened-replay");renderMatch();
    $("matchBody").querySelector("[data-fall]")?.focus({preventScroll:true});
  }else if(event.target.closest("[data-repeat-current]")){
    $("seed").value=seedBase;startMarket(false);
  }else if(event.target.closest("[data-new-market]")) startMarket(true);
});
$("matchBody").addEventListener("change",event=>{
  if(debriefEvent(event,reviewDesk)) return;
  const {id,value}=event.target;
  if(id==="decision-order") replayUI.order=Number(value);
  else if(id==="decision-size" && [0,25,50,75,100].includes(Number(value))) replayUI.percent=Number(value);
  else return;
  renderMatch();$(id)?.focus({preventScroll:true});
});
$("finishSession").onclick=()=>{if(confirm("Close both desks at the current prices and see your final scores?"))finishMatch();};
$("saveBtn").onclick=v2Save;$("loadBtn").onclick=v2Load;$("exportBtn").onclick=v2Export;$("guideExport").onclick=v2Export;
$("leaveLab").onclick=()=>{if(parent!==window)parent.postMessage("signal-desk:home","*");else location.href="../index.html#home";};
window.addEventListener("message",event=>{if(event.source===parent && event.data==="signal-desk:pause" && s.run)toggle();});
matchState();showPage("brief");
