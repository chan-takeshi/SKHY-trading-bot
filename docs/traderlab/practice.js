"use strict";

function previewNumber(id) {
  const text = String($(id).value ?? "").trim();
  return text.length ? Number(text) : NaN;
}

function previewShares(id, maximum) {
  const value = Math.floor(previewNumber(id));
  return Number.isSafeInteger(value) && value >= 1 && value <= maximum ? value : 0;
}

function tradeProjection(desk, id, side, qty, price, cost) {
  const fund = desk === "buy", book = fund ? s.buy : s.bank;
  const before = book.pos[id].qty, signed = side === "buy" ? qty : -qty, after = before + signed;
  const mark = mid(id), cash = book.cash - signed * price - cost;
  const nav = fund ? navBuy() : navBank();
  const afterNav = nav + signed * (mark - price) - cost;
  return {
    before, after, cash, afterNav,
    oldWeight: fund && nav > 0 ? before * mark / nav : 0,
    weight: fund && afterNav > 0 ? after * mark / afterNav : 0,
    gross: fund ? 0 : grossBank() + (Math.abs(after) - Math.abs(before)) * mark
  };
}

function projectionSummary(desk, id, side, qty, price, cost, commission = false) {
  const p = tradeProjection(desk, id, side, qty, price, cost);
  if (desk === "buy" && p.cash < -.000001) return "Insufficient cash for this size.";
  if (desk === "buy" && p.after < 0) return "You can sell up to " + n(p.before,0) + " shares.";
  const position = n(p.before,0) + " → " + n(p.after,0) + " shares";
  const risk = desk === "buy" ? "Weight " + pct(p.oldWeight) + " → " + pct(p.weight)
    + (p.weight > .30 ? " (above the 30% guideline)" : "") : "Gross inventory " + money(p.gross);
  return position + " · " + risk + " · Cash " + money(p.cash,2) + " · "
    + (commission ? "Commission earned " : "Fee ") + money(Math.abs(cost),2);
}

function quickOrderEstimate(id, side, qty, route) {
  if (route === "exchange") return exchangePrice(id,side,qty);
  const q = spreads(id), touch = side === "buy" ? q.ask : q.bid;
  const adjustment = mid(id) * .00011 * qty / stock(id).liq;
  return {price: touch + (side === "buy" ? adjustment : -adjustment), fee: qty * touch * .0002};
}

function previewPortfolio() {
  const qty = previewShares("buyQty",10000000), route = $("buyRoute").value;
  if (!qty) return "Enter a quantity from 1 to 10,000,000 shares.";
  const rows = ["buy","sell"].map(side => {
    const ex = quickOrderEstimate(selected,side,qty,route);
    return "<p><strong>" + (side === "buy" ? "Buy" : "Sell") + " " + selected + " at " + money(ex.price,2) + "</strong> · "
      + projectionSummary("buy",selected,side,qty,ex.price,ex.fee) + "</p>";
  });
  return "<h3>Order preview</h3>" + rows.join("") + (route === "exchange" ? "" : "<small>Indicative until the dealer offers a firm quote.</small>");
}

function previewDealerQuote() {
  const r = currentRFQ();
  if (!r || r.state !== "open") return "Select an open request to preview the inventory change.";
  const bid = previewNumber("quoteBid"), ask = previewNumber("quoteAsk"), bp = previewNumber("quoteFee");
  const bidSize = Math.floor(previewNumber("quoteBidSize")), askSize = Math.floor(previewNumber("quoteAskSize"));
  const mark = mid(r.idTicker);
  if (![bid,ask,bp,bidSize,askSize].every(Number.isFinite) || bid <= 0 || ask <= bid ||
      Math.abs(bid/mark-1)>.15 || Math.abs(ask/mark-1)>.15 ||
      bp < 0 || bp > 100 || bidSize < 0 || askSize < 0) return "Enter valid prices, sizes and commission to preview your quote.";
  const bankSide = r.side === "buy" ? "sell" : "buy";
  const amount = Math.min(r.remaining,r.side === "buy" ? askSize : bidSize);
  if (!amount) return "Enter a positive size on the side the client requested.";
  const px = r.side === "buy" ? ask : bid, fee = amount * px * bp / 10000;
  return "<h3>If the client fills the quoted size</h3><p>Your desk would " + bankSide + " " + n(amount,0)
    + " " + r.idTicker + ". " + projectionSummary("sell",r.idTicker,bankSide,amount,px,-fee,true)
    + ".</p><small>The client can decline or accept fewer shares.</small>";
}

function previewHedge() {
  const qty = previewShares("hedgeQty",2000000), id = $("hedgeTicker").value, side = $("hedgeSide").value;
  if (!qty || !STOCKS.some(k=>k.id===id)) return "Enter a valid hedge size to preview inventory.";
  const staged = $("hedgeStyle").value !== "immediate";
  const chunk = staged ? Math.max(100,Math.ceil(qty/8/100)*100) : qty;
  let value=0, fee=0;
  for (let left=qty; left>0; left-=chunk) {
    const shares=Math.min(left,chunk), quote=exchangePrice(id,side,shares);
    value+=shares*quote.price;fee+=quote.fee;
  }
  return "<h3>Hedge preview</h3><p>"+projectionSummary("sell",id,side,qty,value/qty,fee)+"</p>"
    +(staged ? "<small>All clips estimated at the current market. Future execution prices can change.</small>" : "");
}

function previewAlgorithm() {
  const qty=previewShares("v2Qty",1000000),desk=$("v2Desk").value,id=$("v2Ticker").value,side=$("v2Side").value;
  if (!qty || !STOCKS.some(k=>k.id===id) || !["buy","sell"].includes(desk)) return "Enter a valid order to preview your book.";
  const type=$("v2Type").value,limitPrice=previewNumber("v2Limit");
  if(type==="limit" && (!(limitPrice>0)||Math.abs(limitPrice/mid(id)-1)>.20)) return "Enter a limit price within 20% of the current market.";
  const estimate=v2Walk(id,side,qty);
  const px=type==="limit" ? (side==="buy"?Math.min(estimate.price,limitPrice):Math.max(estimate.price,limitPrice)):estimate.price;
  return "<h3>Projected book if fully filled</h3><p>"+projectionSummary(desk,id,side,qty,px,estimate.fee)
    +"</p><small>Uses the current ladder and a single fill. Timing, partial fills and per-fill minimum fees can change the result.</small>";
}

function practiceMode() {
  return s.practice && ["buy","sell"].includes(s.practice.desk) ? s.practice.desk : null;
}

function preparePracticeQuote() {
  let request=currentRFQ();
  if(!request || request.state!=="open") request=s.rfqs.find(r=>r.state==="open");
  if (!request) return false;
  selectedRFQ=request.id;
  const q=spreads(request.idTicker);
  $("quoteBid").value=q.bid.toFixed(2);$("quoteAsk").value=q.ask.toFixed(2);
  $("quoteBidSize").value=Math.min(request.remaining,100);$("quoteAskSize").value=Math.min(request.remaining,100);
  $("quoteFee").value=0;
  return true;
}

function beginPractice(desk) {
  if (!["buy","sell"].includes(desk)) return;
  const underway=s.run||s.t||s.weekly||s.practice||s.buy.trades||s.bank.quotes||s.bank.trades||v2.orders.length;
  if (!s.done && underway && !confirm("Leave the active session and start a two-minute practice? Save your current session first if you want to resume it.")) return;
  $("seed").value=2026;$("difficulty").value="normal";
  reset();
  s.practice={desk};
  matchState();
  if (desk==="buy") {
    selected="GOOGL";$("buyQty").value=100;$("buyRoute").value="exchange";
  } else preparePracticeQuote();
  showPage(desk);window.scrollTo?.(0,0);
}

function practiceFill(desk) {
  return s.decisionTape?.[desk]?.fills.find(f => desk==="buy" ? f.side==="buy" : String(f.source).startsWith("client "));
}

function practiceNote(desk, fill) {
  const amount=fill.side==="buy"?fill.qty:-fill.qty, openingMark=stock(fill.id).history[fill.t], current=mid(fill.id);
  const move=amount*(current-openingMark), entry=amount*(openingMark-fill.price);
  const exposure=desk==="sell" ? (amount<0?"short":"long")+" dealer inventory" : "long portfolio position";
  return "Your fill created a "+n(fill.qty,0)+"-share "+exposure+" in "+fill.id+
    ". The market mid moved from "+money(openingMark,2)+" to "+money(current,2)+
    ". The move contributed "+money(move,2)+" on the original size. Execution versus the opening mid contributed "+
    money(entry,2)+". "+(fill.cost<0?"Commission earned ":"Execution fee ")+money(Math.abs(fill.cost),2)+
    ". Valued at the current mid, the original fill contributes "+money(move+entry-fill.cost,2)+".";
}

function practicePanel(desk) {
  const fill=practiceFill(desk);
  let phrase,action,label;
  if (!fill) {
    phrase=desk==="buy"?"A 100-share Alphabet order is ready. Read the projected cash and weight, then use Buy to place the order.":
      "A two-sided quote is ready at the market bid and offer. Check the client’s side, then submit your quote and see which inventory you take.";
    action="prepare";label=desk==="buy"?"Go to order entry":"Prepare client quote";
  } else if (s.t===fill.t) {
    phrase="Your first fill is recorded. Advance ten seconds to see what the next price move means for your position.";
    action="step";label="Advance ten seconds";
  } else {
    phrase=practiceNote(desk,fill);action="close";label="Advance to 02:00 and review";
  }
  return '<section class="practice-box"><p class="lab-kicker">Two-minute practice</p><p>'+phrase+
    '</p><button type="button" data-practice="'+action+'">'+label+"</button></section>";
}

function setPracticePanel(id,html) {
  const node=$(id);
  if (!node) return;
  if (node._practiceHTML!==html) {node.innerHTML=html;node._practiceHTML=html;}
}

function practiceRender() {
  const desk=practiceMode();
  if (desk) {
    $("clock").textContent=formatTime(s.t)+" / 02:00 · Practice";
    $("scenarioStatus").innerHTML="<strong>Guided practice</strong> · "+formatTime(Math.max(0,120-s.t))+" remaining";
  }
  if (uiPage==="brief") setPracticePanel("practice-start",
    '<section class="practice-box"><h2>Try a two-minute practice</h2><p>Place one trade, see its effect and open a short debrief. Choose a desk to begin.</p>'+
    '<div class="desk-switch"><button type="button" data-practice="buy">Practise portfolio trading</button><button type="button" data-practice="sell">Practise dealer quoting</button></div></section>');
  if (uiPage==="buy") {
    setPracticePanel("practice-buy",desk==="buy"&&!s.done?practicePanel(desk):"");
    setPracticePanel("preview-buy",s.done?"":previewPortfolio());
  } else if (uiPage==="sell") {
    setPracticePanel("practice-sell",desk==="sell"&&!s.done?practicePanel(desk):"");
    setPracticePanel("preview-quote",s.done?"":previewDealerQuote());
    setPracticePanel("preview-hedge",s.done?"":previewHedge());
  } else if (uiPage==="execution") {
    setPracticePanel("preview-algo",s.done?"":previewAlgorithm());
  }
  if (uiPage==="match") {
    const fill=desk&&practiceFill(desk);
    setPracticePanel("practice-result",desk&&s.done?'<section class="practice-box"><h2>Practice debrief</h2><p>'+
      (fill?practiceNote(desk,fill):"You closed practice before completing your first trade.")+
      '</p><button type="button" data-practice="market">Start a full market</button></section>':"");
  }
}

function handlePracticeAction(event) {
  const control=event.target.closest("[data-practice]");
  if(!control) return;
  const action=control.dataset.practice,desk=practiceMode();
  if(action==="buy"||action==="sell") return beginPractice(action);
  if(!desk) return;
  if(action==="market"&&s.done) return startMarket(true);
  if(s.done) return;
  if(s.run) toggle();
  if(action==="prepare") {
    if(desk==="buy") {selected="GOOGL";$("buyQty").value=100;$("buyRoute").value="exchange";}
    else {
      while(!s.done && !preparePracticeQuote() && s.t<120) advance(1);
      if(s.done) return;
    }
    updateUI();
    const target=$(desk==="buy"?"buyBtn":"sendQuote");
    target.scrollIntoView?.({block:"center"});target.focus?.({preventScroll:true});
  }
  if(action==="step"||action==="close") advance(Math.min(120-s.t,action==="step"?10:120));
}

for(const id of ["practice-start","practice-buy","practice-sell","practice-result"]) $(id)?.addEventListener("click",handlePracticeAction);
for(const id of ["buyQty","buyRoute","hedgeTicker","hedgeSide","hedgeQty","hedgeStyle","quoteBid","quoteAsk","quoteBidSize","quoteAskSize","quoteFee","v2Desk","v2Side","v2Ticker","v2Qty","v2Limit","v2Type","v2Duration","v2Clip"]){
  $(id)?.addEventListener("input",practiceRender);
  $(id)?.addEventListener("change",practiceRender);
}
const stepWithCompetition=stepSecond;
stepSecond=function(){
  if(practiceMode() && s.t>=120) {if(!s.done) {reviewDesk=practiceMode();finishMatch();}return;}
  stepWithCompetition();
  if(practiceMode() && !s.done && s.t>=120) {reviewDesk=practiceMode();finishMatch();}
};
practiceRender();
