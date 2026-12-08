"use strict";

// Track interaction independently on each desk and discard it when the session is replaced.
const deskDebriefs = new WeakMap();
function debriefState(desk) {
  if (!deskDebriefs.has(s)) deskDebriefs.set(s, {});
  const desks = deskDebriefs.get(s);
  if (!desks[desk]) desks[desk] = {rival:0, event:null, fullReplay:false, size:50, final:null};
  return desks[desk];
}

// Mark old inventory at the start of the interval. Attribute subsequent price moves to
// the originating FIFO lot and signed execution costs to the fill that incurred them.
function debriefAttribution(tape, start, end) {
  const fills = tape.fills, [startTime, startCount] = tape.marks[start], [endTime, endCount] = tape.marks[end];
  const inventory = Object.fromEntries(STOCKS.map(k => [k.id,{lots:[], first:0}]));
  const impact = new Map();
  const add = (index,dollars) => impact.set(index,(impact.get(index)||0)+dollars);
  function process(index, inWindow) {
    const f=fills[index], book=inventory[f.id], side=f.side==="buy"?1:-1;
    let left=f.qty;
    if (inWindow) add(index,-f.cost);
    while (left && book.first<book.lots.length && book.lots[book.first].side!==side) {
      const lot=book.lots[book.first], matched=Math.min(lot.qty,left);
      if (inWindow) add(lot.index,lot.side*matched*(f.price-lot.basis));
      lot.qty-=matched;left-=matched;
      if (!lot.qty) book.first++;
    }
    if (left) book.lots.push({index,side,qty:left,basis:f.price});
  }
  for (let i=0;i<startCount;i++) process(i,false);
  for (const k of STOCKS) {
    const book=inventory[k.id], basis=s.stocks[k.id].history[startTime];
    for (let i=book.first;i<book.lots.length;i++) book.lots[i].basis=basis;
  }
  for (let i=startCount;i<endCount;i++) process(i,true);
  for (const k of STOCKS) {
    const book=inventory[k.id], close=s.stocks[k.id].history[endTime];
    for (let i=book.first;i<book.lots.length;i++) {
      const lot=book.lots[i];
      add(lot.index,lot.side*lot.qty*(close-lot.basis));
    }
  }
  return impact;
}

function debriefRecords(desk) {
  const tape=s.decisionTape?.[desk];
  if (!tape?.marks?.length) return null;
  const state=debriefState(desk);
  if (s.done && state.final) return state.final;
  const fall=worstFall(tape.marks), hasLoss=fall.loss>=.005;
  const interval=hasLoss?fall:{from:0,to:tape.marks.length-1,loss:0};
  const news=s.news.slice().reverse().filter(e=>e.t<=s.t);
  let leader=-1, amount=0;
  if (s.done && tape.fills.length) {
    const impacts=debriefAttribution(tape,interval.from,interval.to);
    for (const [i,value] of impacts) {
      if (leader<0 || (hasLoss ? value<amount : Math.abs(value)>Math.abs(amount))) {
        leader=i;amount=value;
      }
    }
  }
  const result={tape,fall,hasLoss,interval,news,leader,amount};
  if (s.done) state.final=result;
  return result;
}

function debriefFill(f) {
  return `${f.side==="buy"?"Buy":"Sell"} ${n(f.qty,0)} ${f.id} at ${money(f.price,2)}`;
}

function debriefFullReplay(desk,data) {
  const state=debriefState(desk), {tape,interval,leader}=data, fill=tape.fills[leader];
  const closing=tape.marks.at(-1)[2], alt=replayLedger(desk,tape,interval,leader,state.size);
  const options=[0,25,50,75,100].map(p=>`<option value="${p}" ${p===state.size?"selected":""}>${p}% · ${n(Math.floor(fill.qty*p/100),0)} shares</option>`).join("");
  return `<div class="section summary"><h3>Decision replay · fill #${leader+1}</h3><label>Size to replay<select id="debrief-size">${options}</select></label>
    <div class="replay-scroll"><table><thead><tr><th>Measure</th><th>Recorded</th><th>Replayed</th></tr></thead><tbody>
    <tr><th scope="row">Closing net P&amp;L</th><td>${money(closing,2)}</td><td>${money(alt.closing,2)}</td></tr><tr><th scope="row">Worst drawdown</th><td>${money(data.fall.loss,2)}</td><td>${money(alt.worst,2)}</td></tr></tbody></table></div>
    <p>Execution prices follow the recorded run. Fees and commissions scale with quantity. Later portfolio orders respect available cash and shares.</p>${feedbackPrompt(desk)}</div>`;
}

function debriefTakeaway(desk, rows, data) {
  if (!s.done) return "";
  const head='<article class="result-block debrief-takeaway"><p class="lab-kicker">Session takeaway</p>';
  if (!data || data.leader<0) {
    const tip=coaching(rows[0].book,rows[0].stats,desk,rows[0].grade)[0];
    return head+`<h2>${data?"No executed fill on this desk":"This run has no decision recording"}</h2><p>${escapeHTML(tip)}</p></article>`;
  }
  const {tape,hasLoss,interval,amount,leader}=data, fill=tape.fills[leader];
  const role=hasLoss?"Largest loss contribution":"Largest contribution by dollar magnitude";
  const range=`${formatTime(tape.marks[interval.from][0])}–${formatTime(tape.marks[interval.to][0])}`;
  const hint=hasLoss?`Test half the quantity and compare the drawdown with closing profit.`:`Try a smaller quantity to see how much of your closing result depended on this fill.`;
  const toggle=hasLoss?"Replay this fill":debriefState(desk).fullReplay?"Close fill replay":"Replay this fill";
  return head+`<h2>${debriefFill(fill)}</h2><p><strong>${role} · ${money(amount,2)}</strong> ${hasLoss?"during your deepest drawdown":"across the session"} (${range}). Price changes follow shares opened by each fill in first-in, first-out order. Fees and commissions belong to the executing fill.</p>
    <p>${hint}</p><button type="button" id="debrief-inspect" data-debrief-open> ${toggle}</button>
    ${!hasLoss && debriefState(desk).fullReplay?debriefFullReplay(desk,data):""}</article>`;
}

function debriefRival(desk, rows) {
  const rivals=rows.slice(1);
  if (!rivals.length) return "";
  const state=debriefState(desk), whom=rivals[state.rival] || rivals[0], player=rows[0];
  const scores=player.grade.parts.map((part,i)=>{
    const points=entry=>entry.value*entry.weight/100;
    const you=points(part), rival=points(whom.grade.parts[i]);
    return {label:part.label, you, rival, gap:you-rival};
  });
  const magnitude=Math.max(...scores.map(c=>Math.abs(c.gap)));
  const biggest=scores.filter(c=>Math.abs(Math.abs(c.gap)-magnitude)<.000001);
  const explanation=magnitude<.05?"The two desks are level across all score components to one decimal place.":
    `${biggest.length===1?"Largest difference":"Joint largest differences"} · ${biggest.map(c=>`${c.label}, ${Math.abs(c.gap).toFixed(1)} points in ${c.gap>0?"your favour":whom.name+"’s favour"}`).join(" and ")}.`;
  const options=rivals.map((r,i)=>`<option value="${i}" ${i===state.rival?"selected":""}>${escapeHTML(r.name)}</option>`).join("");
  return `<article class="result-block"><h2>How you compare</h2><label>Compare your score with<select id="debrief-rival">${options}</select></label>
    <p>${escapeHTML(explanation)}</p><div class="replay-scroll"><table><thead><tr><th>Component</th><th>You</th><th>${escapeHTML(whom.name)}</th></tr></thead><tbody>
    ${scores.map(c=>`<tr><th scope="row">${c.label}</th><td>${c.you.toFixed(1)}</td><td>${c.rival.toFixed(1)}</td></tr>`).join("")}
    </tbody></table></div></article>`;
}

function debriefEvents(data) {
  const {news,tape,hasLoss,fall}=data, events=[];
  // The news release precedes executions at its tick. Fill counts distinguish
  // different states at a shared timestamp (including a same-second drawdown).
  let count=0;
  for (const [i,release] of news.entries()) {
    while (count<tape.fills.length && tape.fills[count].t<release.t) count++;
    events.push({key:"news-"+i,kind:"News",time:release.t,count,order:0,label:release.headline,newsIndex:i});
  }
  tape.fills.forEach((f,i)=>events.push({key:"fill-"+i,kind:"Fill",time:f.t,count:i+1,order:1,label:debriefFill(f),fill:i}));
  if (hasLoss) for (const [key,label,index] of [["peak","Drawdown begins",fall.from],["trough","Drawdown trough",fall.to]]) {
    const [time,executed]=tape.marks[index];
    events.push({key,kind:"Risk",time,count:executed,order:2,label});
  }
  return events.sort((a,b)=>a.time-b.time||a.count-b.count||a.order-b.order);
}

function debriefAtEvent(desk, data, event) {
  const {tape,news}=data;
  const quantities=Object.fromEntries(STOCKS.map(k=>[k.id,0]));
  let cash=desk==="buy"?CAPITAL:0;
  for (let i=0;i<event.count;i++) {
    const f=tape.fills[i], signed=f.qty*(f.side==="buy"?1:-1);
    quantities[f.id]+=signed;cash-=signed*f.price+f.cost;
  }
  let pnl=cash-(desk==="buy"?CAPITAL:0), gross=0;
  for (const k of STOCKS) {
    const value=quantities[k.id]*s.stocks[k.id].history[event.time];
    gross+=Math.abs(value);pnl+=value;
  }
  let known="";
  if(event.kind==="News") known=news[event.newsIndex].detail||"";
  else {
    const released=news.filter(e=>e.t<=event.time).at(-1);
    if(released) known="Latest published headline · "+released.headline;
  }
  const f=event.fill==null?null:tape.fills[event.fill];
  const execution=f?`<p>${escapeHTML(f.source)} · ${f.cost<0?"commission earned":"fees paid"} ${money(Math.abs(f.cost),2)}. ${f.id} position after the fill · ${n(quantities[f.id],0)} shares.</p>`:"";
  return `<div class="section summary" aria-live="polite"><h3>${formatTime(event.time)} · ${escapeHTML(event.label)}</h3>
    <p>${escapeHTML(known)}</p>${execution}<p>Net P&amp;L ${money(pnl,2)} · Gross exposure ${money(gross,2)} · Cash balance ${money(cash,2)}</p></div>`;
}

function debriefTimeline(desk,data) {
  if (!data) return "";
  const {tape,hasLoss,fall}=data, state=debriefState(desk);
  const events=debriefEvents(data);
  if (!events.length) return "";
  const selected=events.find(e=>e.key===state.event)||events[0];
  let lower=0,upper=1;
  for(const m of tape.marks){lower=Math.min(lower,m[2]);upper=Math.max(upper,m[2]);}
  const x=t=>65+550*t/Math.max(1,s.t), y=p=>17+83*(upper-p)/(upper-lower);
  const path=tape.marks.map(m=>`${x(m[0]).toFixed(2)},${y(m[2]).toFixed(2)}`).join(" ");
  const highlight=hasLoss?`<rect x="${x(tape.marks[fall.from][0])}" y="13" width="${Math.max(2,x(tape.marks[fall.to][0])-x(tape.marks[fall.from][0]))}" height="94" fill="#804c28" opacity=".45"/>`:"";
  const markers=[], occupied=new Set();
  for(const e of events){
    const px=x(e.time), bin=e.kind+Math.round(px/7);
    if(occupied.has(bin) && e!==selected) continue;
    occupied.add(bin);
    const mark=e.kind==="News"?`<path fill="#86cbd7" d="M-5 5 L0 -4 L5 5 Z"/>`:e.kind==="Fill"?`<circle r="4" fill="#c4f177"/>`:`<rect x="-4" y="-4" width="8" height="8" fill="#e8a579"/>`;
    const ordinate=e.kind==="News"?119:e.kind==="Fill"?135:151;
    markers.push(`<g transform="translate(${px.toFixed(2)},${ordinate})" data-debrief-event="${e.key}" style="cursor:pointer"><title>${formatTime(e.time)} · ${escapeHTML(e.label)}</title><rect x="-6" y="-7" width="12" height="14" fill="transparent"/>${mark}</g>`);
  }
  const svg=`<svg class="match-chart" viewBox="0 0 650 178" role="img" aria-label="Net profit and loss over time. Use the event list below to inspect each release, fill and drawdown.">${highlight}
    <path d="M65 ${y(0)}H615" stroke="#4a5345"/><polyline points="${path}" fill="none" stroke="#e6e9df" stroke-width="2"/>
    <text x="58" y="20" text-anchor="end">${money(upper)}</text><text x="58" y="100" text-anchor="end">${money(lower)}</text>
    <path d="M${x(selected.time)} 12V155" stroke="#b2baab" stroke-dasharray="3 4"/>
    <text x="57" y="123" text-anchor="end">News</text><text x="57" y="139" text-anchor="end">Fills</text><text x="57" y="155" text-anchor="end">Risk</text>${markers.join("")}
    <text x="65" y="173">00:00</text><text x="615" y="173" text-anchor="end">${formatTime(s.t)}</text></svg>`;
  const options=events.map(e=>`<option value="${e.key}" ${e===selected?"selected":""}>${formatTime(e.time)} · ${e.kind} · ${escapeHTML(e.label)}</option>`).join("");
  return `<article class="result-block"><h2>Decision timeline</h2><p>${hasLoss?"The shaded interval marks the deepest dollar drawdown. ":""}Select a marker or choose an event to inspect your desk at that moment.</p>
    ${svg}<label>Session events<select id="debrief-event">${options}</select></label>${debriefAtEvent(desk,data,selected)}</article>`;
}

function debriefHTML(desk,rows,part="all") {
  const data=debriefRecords(desk);
  const first=part==="details"?"":debriefTakeaway(desk,rows,data);
  if(part==="takeaway") return first;
  return first+`<div class="match-grid">${debriefTimeline(desk,data)}${debriefRival(desk,rows)}</div>`;
}

function debriefEvent(event,desk) {
  const state=debriefState(desk);
  let focus="";
  if(event.type==="change") {
    const {id,value}=event.target;
    if(id==="debrief-rival" && ["0","1"].includes(value)) state.rival=Number(value);
    else if(id==="debrief-event") state.event=value;
    else if(id==="debrief-size" && ["0","25","50","75","100"].includes(value)) state.size=Number(value);
    else return false;
    focus=id;
  }else if(event.type==="click") {
    const marker=event.target.closest("[data-debrief-event]");
    if(marker){state.event=marker.dataset.debriefEvent;focus="debrief-event";}
    else if(event.target.closest("[data-debrief-open]")){
      const data=debriefRecords(desk);
      if(!data || data.leader<0) return false;
      labMilestone("opened-replay");
      if(data.hasLoss) {
        Object.assign(replayUI,{session:s,desk,open:true,order:data.leader,percent:50});
        focus="decision-order";
      }else {
        state.fullReplay=!state.fullReplay;
        focus=state.fullReplay?"debrief-size":"debrief-inspect";
      }
    }else return false;
  }else return false;
  renderMatch();
  $(focus)?.focus({preventScroll:focus!=="decision-order"});
  if(focus==="decision-order") $(focus)?.scrollIntoView?.({block:"center"});
  return true;
}

