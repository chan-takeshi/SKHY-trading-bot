"use strict";

const newTape = () => ({fills:[],marks:[[0,0,0]]});
function recordDecision(desk,fill,cost) {
  const tape=s.decisionTape?.[desk];
  if(!tape) return;
  if(tape.fills.length===0) labMilestone("first-fill");
  tape.fills.push({t:fill.t,id:fill.id,side:fill.side,qty:fill.qty,price:fill.price,cost,source:fill.source});
  // Inventory and cash have both settled when the execution is recorded.
  const book=desk==="buy"?s.buy:s.bank;
  observeBook(matchState().user[desk],book,desk,false);
}
function recordDecisionMark(desk,pnl) {
  const tape=s.decisionTape?.[desk];
  if(!tape) return;
  const prev=tape.marks.at(-1);
  if(prev[0]!==s.t || prev[1]!==tape.fills.length) tape.marks.push([s.t,tape.fills.length,pnl]);
  else prev[2]=pnl;
}
function worstFall(points) {
  let peak=0,from=0,to=0,loss=0;
  for(let i=1;i<points.length;i++){
    if(points[i][2]>=points[peak][2]) peak=i;
    const drop=points[peak][2]-points[i][2];
    if(drop>loss){loss=drop;from=peak;to=i;}
  }
  return {from,to,loss};
}
function replayLedger(desk,tape,fall,selected=-1,percent=100) {
  let cash=desk==="buy"?CAPITAL:0,cursor=0,clipped=0;
  const holdings=Object.fromEntries(STOCKS.map(k=>[k.id,{shares:0,cash:0}]));
  const points=[],at={};
  for(const [i,[time,count]] of tape.marks.entries()){
    while(cursor<count){
      const f=tape.fills[cursor],position=holdings[f.id];
      const original=cursor===selected?Math.floor(f.qty*percent/100):f.qty;
      let qty=original;
      const unitCost=f.cost/f.qty;
      if(desk==="buy" && selected>=0 && percent!==100){
        if(f.side==="sell") qty=Math.min(qty,position.shares);
        else qty=Math.min(qty,Math.max(0,Math.floor((cash+.000001)/(f.price+unitCost))));
      }
      if(qty<original) clipped++;
      const signedQty=f.side==="buy"?qty:-qty;
      const flow=-signedQty*f.price-qty*unitCost;
      position.shares+=signedQty;position.cash+=flow;cash+=flow;
      cursor++;
    }
    let value=cash;
    const snap={};
    for(const k of STOCKS){
      const mark=s.stocks[k.id].history[time],pos=holdings[k.id],stockValue=pos.shares*mark;
      value+=stockValue;
      if(i===fall.from || i===fall.to) snap[k.id]={shares:pos.shares,mark,pnl:pos.cash+stockValue};
    }
    if(i===fall.from || i===fall.to) at[i]=snap;
    points.push([time,count,value-(desk==="buy"?CAPITAL:0)]);
  }
  return {points,at,worst:worstFall(points).loss,closing:points.at(-1)[2],window:points[fall.to][2]-points[fall.from][2],clipped};
}
function replayChoices(tape,fall,base) {
  const peak=tape.marks[fall.from],low=tape.marks[fall.to];
  const symbolLoss=k=>base.at[fall.from][k].pnl-base.at[fall.to][k].pnl;
  const worst=STOCKS.map(k=>k.id).sort((a,b)=>symbolLoss(b)-symbolLoss(a))[0];
  // FIFO attribution identifies older fills still contributing to the position at the peak.
  const lots=new Map(STOCKS.map(k=>[k.id,[]]));
  for(let i=0;i<peak[1];i++){
    const f=tape.fills[i],open=lots.get(f.id);
    let qty=f.qty;
    while(qty && open.length && open[0].side!==f.side){
      const used=Math.min(open[0].qty,qty);qty-=used;open[0].qty-=used;
      if(!open[0].qty) open.shift();
    }
    if(qty) open.push({i,side:f.side,qty});
  }
  const indices=[...lots.values()].flat().map(l=>l.i);
  for(let i=peak[1];i<low[1];i++) indices.push(i);
  // Show the largest contributing symbol first; favour orders that added the losing exposure.
  const priority=i=>{
    const f=tape.fills[i],a=base.at[fall.from][f.id],b=base.at[fall.to][f.id];
    const entry=i<peak[1]?a.mark:f.price, sign=f.side==="buy"?1:-1;
    return sign*f.qty*(entry-b.mark)+(i>=peak[1]?f.cost:0);
  };
  indices.sort((a,b)=>Number(tape.fills[b].id===worst)-Number(tape.fills[a].id===worst)||priority(b)-priority(a)||b-a);
  return {indices,worst,symbolLoss};
}
const replayUI={desk:null,session:null,open:false,order:-1,percent:50};
function reviewReplayLink(desk){
  const tape=s.decisionTape?.[desk];
  if(!s.done || !tape || worstFall(tape.marks).loss<.005) return "";
  return '<button type="button" data-review-fall>Inspect largest dollar drawdown</button>';
}
function replayCard(desk) {
  const tape=s.decisionTape?.[desk];
  if(!s.done) return '<div class="lab-help"><h2>Decision replay</h2><p>Finish the session to inspect your largest drawdown and test a smaller order.</p></div>';
  if(!tape) return '<div class="lab-help"><h2>Decision replay</h2><p>This saved run predates decision recording. A new market will record both desks.</p></div>';
  if(replayUI.session!==s || replayUI.desk!==desk) Object.assign(replayUI,{session:s,desk,order:-1,open:false,percent:50});
  const fall=worstFall(tape.marks);
  if(fall.loss<.005) return '<div class="lab-help"><h2>Decision replay</h2><p>Your recorded equity had no peak-to-trough loss on this desk.</p></div>';
  const high=tape.marks[fall.from],low=tape.marks[fall.to];
  const head=`<section class="decision-review"><p class="lab-kicker">Decision replay</p><button type="button" class="fall-toggle" data-fall aria-controls="fall-detail" aria-expanded="${replayUI.open}"><span>Largest drawdown <b>${money(fall.loss,2)}</b></span><span>${formatTime(high[0])} – ${formatTime(low[0])} · ${replayUI.open?"Close replay":"Inspect loss"}</span></button>`;
  if(!replayUI.open) return head+'<div id="fall-detail" hidden></div></section>';
  const actual=replayLedger(desk,tape,fall),choices=replayChoices(tape,fall,actual);
  const rows=STOCKS.filter(k=>actual.at[fall.from][k.id].shares||actual.at[fall.to][k.id].shares||Math.abs(choices.symbolLoss(k.id))>.0001)
    .sort((a,b)=>choices.symbolLoss(b.id)-choices.symbolLoss(a.id)).map(k=>{
      const a=actual.at[fall.from][k.id],b=actual.at[fall.to][k.id];
      return `<tr><th scope="row">${k.id}</th><td>${n(a.shares,0)}</td><td>${n(b.shares,0)}</td><td>${money(b.pnl-a.pnl,2)}</td></tr>`;
    }).join("");
  const releases=s.news.filter(e=>Number.isFinite(e.shock) && e.t>high[0] && e.t<=low[0]).slice().reverse();
  const headlines=releases.length?'<h2>News during the drawdown</h2><ul>'+releases.map(e=>`<li>${formatTime(e.t)} · ${escapeHTML(e.headline)}</li>`).join("")+'</ul>':'';
  const pos=`<div id="fall-detail"><h2>Positions behind the fall</h2><div class="replay-scroll"><table><thead><tr><th>Stock</th><th>Peak shares</th><th>Trough shares</th><th>P&L in interval</th></tr></thead><tbody>${rows}</tbody></table></div>${headlines}`;
  if(!choices.indices.length) return head+pos+"</div></section>";
  if(!choices.indices.includes(replayUI.order)) replayUI.order=choices.indices[0];
  const order=replayUI.order,f=tape.fills[order],size=replayUI.percent;
  const alt=replayLedger(desk,tape,fall,order,size);
  const options=choices.indices.map(i=>{
    const item=tape.fills[i];
    return `<option value="${i}" ${i===order?"selected":""}>#${i+1} · ${formatTime(item.t)} · ${item.side} ${n(item.qty,0)} ${item.id} @ ${money(item.price,2)}</option>`;
  }).join("");
  const comparison=[["P&L from peak to trough",actual.window,alt.window],["Worst drawdown in full session",actual.worst,alt.worst],["Closing net P&L",actual.closing,alt.closing]].map(([label,a,b])=>`<tr><th scope="row">${label}</th><td>${money(a,2)}</td><td>${money(b,2)}</td></tr>`).join("");
  const dd=alt.worst-actual.worst,end=alt.closing-actual.closing;
  const reason=Math.abs(dd)<.005?"The worst drawdown was unchanged":`The worst drawdown ${dd<0?"fell":"rose"} by ${money(Math.abs(dd),2)}`;
  const outcome=Math.abs(end)<.005?"Closing P&L was unchanged.":`Closing P&L ${end>0?"rose":"fell"} by ${money(Math.abs(end),2)}.`;
  const tip=size===100?"Choose a smaller size to test how much risk this fill added.":dd<-.005?"On your next run, try splitting a similar order into smaller fills and compare the drawdown.":dd>.005?"This fill helped limit the worst loss. Test a different fill before reducing a similar position.":"Try another fill or review the stock with the largest negative contribution in the table.";
  return head+pos+`<h2>Resize one fill</h2><p>Choose a trade that was open at the peak or executed during the fall.</p><div class="replay-controls"><label>Executed fill<select id="decision-order">${options}</select></label><label>Size to replay<select id="decision-size">${[0,25,50,75,100].map(v=>`<option value="${v}" ${v===size?"selected":""}>${v}% · ${n(Math.floor(f.qty*v/100),0)} shares</option>`).join("")}</select></label></div>
  <p>Original execution · ${escapeHTML(f.source)} · ${f.cost<0?"commission earned":"fees paid"} ${money(Math.abs(f.cost),2)}</p><div class="replay-scroll"><table><thead><tr><th>Session comparison</th><th>Recorded</th><th>Replayed</th></tr></thead><tbody>${comparison}</tbody></table></div><p aria-live="polite"><b>${reason}.</b> ${outcome} ${tip}</p>
  <p class="replay-note">Prices, execution prices and other order requests follow the recorded run. Costs and commissions scale with filled shares. Later portfolio orders are capped by available cash and holdings. ${alt.clipped} later fill(s) resized.</p>${feedbackPrompt(desk)}</div></section>`;
}
