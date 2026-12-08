"use strict";

const weeklyDesk = (() => {
  const instruments={GOOGL:"Alphabet",NKE:"Nike",KO:"Coca-Cola",BA:"Boeing",PFE:"Pfizer"};
  const sizes=[0,25,50,75,100];
  const usd=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2});
  const storageKey="traderlab-weekly-practice-v1";
  let root,challenge,attempt=null,board=[],practice=null,mode="lobby";
  let online=false,busy=false,status="",symbol="GOOGL",allocation=50;

  const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const amount=v=>usd.format(v);
  const plus=v=>v>0?"+"+amount(v):amount(v);
  const validAction=a=>a && Object.hasOwn(instruments,a.symbol) && sizes.includes(a.allocation);
  const isEmbeddedFile=()=>typeof location!=="undefined" && !["http:","https:"].includes(location.protocol);
  const storage=()=>{try{return localStorage;}catch{return null;}};

  function loadPractice(week){
    try{
      const saved=JSON.parse(storage()?.getItem(storageKey)||"null");
      return saved?.week===week && Array.isArray(saved.actions) && saved.actions.length<=challenge.rounds
        && saved.actions.every(validAction) ? saved : null;
    }catch{return null;}
  }
  function savePractice(){
    try{storage()?.setItem(storageKey,JSON.stringify(practice));}catch{
      status="Practice can continue in this tab. This browser could not save the replay.";
    }
  }
  function selectChallenge(next){
    if(challenge?.week===next.week){challenge=next;return;}
    challenge=next;practice=loadPractice(next.week);
    attempt=null;board=[];mode="lobby";symbol="GOOGL";allocation=50;
  }
  async function request(path,body){
    const options={credentials:"same-origin",cache:"no-store",headers:{"Accept":"application/json"}};
    if(body!==undefined){
      options.method="POST";options.headers["Content-Type"]="application/json";options.body=JSON.stringify(body);
    }
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),9000);
    try{
      const response=await fetch("/api/weekly"+path,{...options,signal:controller.signal});
      if(!response.ok || !(response.headers.get("content-type")||"").includes("application/json")) throw Error("Weekly service unavailable");
      const data=await response.json();
      if(typeof data?.challenge?.week!=="string" || data.challenge.rounds!==12 ||
        !Array.isArray(data.challenge.rivals) || !Array.isArray(data.board)) throw Error("Incomplete weekly response");
      if(data.attempt && (!Array.isArray(data.attempt.actions)||data.attempt.actions.length>12||!data.attempt.actions.every(validAction))) throw Error("Incomplete attempt");
      selectChallenge(data.challenge);attempt=data.attempt;board=data.board;online=true;
      if(attempt && !attempt.done) mode="ranked";
      if(mode==="ranked" && !attempt) mode="lobby";
      if(mode==="lobby" && attempt?.done) mode="ranked";
      return data;
    }finally{clearTimeout(timeout);}
  }
  const button=(cmd,label,primary=false)=>`<button type="button" data-week-action="${cmd}" ${busy?"disabled":""} class="${primary?"primary":"ghost"}">${label}</button>`;

  function scoreRules(){
    return '<details class="score-method"><summary>How the weekly score works</summary><p>Return is worth up to 60 points. Breaking even earns 30, and each percentage point of return adds or subtracts three. Drawdown control is worth up to 40 points and falls to zero at a 10% drawdown. Staying entirely in cash scores zero. Each simulated buy or sale costs 0.10% of its traded value. Drawdown is the largest fall from a portfolio peak, measured in dollars against the $100,000 opening balance.</p></details>';
  }
  function leaderboard(){
    let contents;
    if(!online) contents='<p>Shared standings are available on the connected site.</p>';
    else if(!board.length) contents='<p>No one has finished a ranked attempt this week.</p>';
    else contents=`<div class="replay-scroll"><table class="ranks"><thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">Score</th><th scope="col">Net P&amp;L</th></tr></thead><tbody>${board.map(row=>`<tr><td>${esc(row.rank)}</td><th scope="row">${esc(row.name)}${row.mine?' (you)':''}</th><td>${esc(row.score)}</td><td>${amount(row.pnl)}</td></tr>`).join("")}</tbody></table></div>`;
    const refresh=isEmbeddedFile()?'':button("refresh",online?"Refresh standings":"Reconnect");
    return `<details class="score-method weekly-board"${root.querySelector(".weekly-board")?.open?" open":""}><summary>Weekly leaderboard</summary>${contents}${refresh}</details>`;
  }
  function opponents(view){
    const rows=view.standings.map(p=>`<tr><th scope="row">${esc(p.name)}</th><td>${esc(p.score)}</td><td>${plus(p.pnl)}</td></tr>`);
    return `<article class="result-block"><h2>Desk standings</h2><div class="replay-scroll"><table class="ranks"><thead><tr><th scope="col">Desk</th><th scope="col">Score</th><th scope="col">Net P&amp;L</th></tr></thead><tbody>${rows.join("")}</tbody></table></div></article>`;
  }
  function lobby(){
    const ranked=online?button("start","Start ranked attempt",true):"";
    const local=online?"":button("practice",practice && practice.actions.length<challenge.rounds?"Resume local practice":"Start local practice",true);
    return `<article class="result-block"><h2>Choose your exposure</h2><p>Start with $100,000. Each round you choose a stock and invest part of your portfolio in it. The rest stays in cash. Everyone faces the same headlines, prices and two rival desks.</p><p><strong>Your rivals</strong> · ${challenge.rivals.map(esc).join(" and ")}</p><p>${online?"Your first attempt counts for the leaderboard. You can leave and resume between rounds. Finishing unlocks unlimited practice.":"Practice uses this week's scenario on this device. Only a connected ranked attempt can enter the shared leaderboard."}</p><div class="match-actions">${ranked}${local}</div></article>`;
  }
  function orderForm(view){
    const options=Object.keys(instruments).map(id=>`<option value="${id}" ${id===symbol?"selected":""}>${instruments[id]} · ${id} · ${amount(view.prices[id])}</option>`).join("");
    const weights=sizes.map(p=>`<option value="${p}" ${p===allocation?"selected":""}>${p===0?"0% · hold cash":p+"%"}</option>`).join("");
    return `<p class="weekly-headline">${esc(view.headline)}</p><div class="weekly-prices" aria-label="Current stock prices">${Object.keys(instruments).map(id=>`<span><b>${id}</b> ${amount(view.prices[id])}</span>`).join("")}</div><form id="weekly-order">
      <div class="replay-controls"><label>Stock<select id="weekly-symbol" name="symbol" ${busy?"disabled":""}>${options}</select></label><label>Portfolio allocation<select id="weekly-allocation" name="allocation" ${busy?"disabled":""}>${weights}</select></label></div>
      <p id="weekly-preview" class="weekly-preview">${projection(view)}</p><button class="primary" type="submit" ${busy?"disabled":""}>Commit allocation and advance</button></form>`;
  }
  function projection(view){
    if(!allocation) return "Target 100% cash for the next round. Selling an existing holding incurs trading costs.";
    return `Target ${amount(view.equity*allocation/100)} in ${symbol} and ${100-allocation}% cash before trading costs.`;
  }
  function runPanel(){
    const actions=mode==="practice"?practice.actions:attempt.actions;
    const view=Weekly.view(challenge,actions);
    const n=actions.length;
    const last=view.previous;
    let previous="";
    if(last){
      const position=last.allocation===0?"Cash":last.allocation+"% in "+esc(last.symbol);
      previous=`<p>Round ${n} · ${position} · Net change ${plus(last.change)}</p>`;
    }
    const modeLabel=mode==="practice"?"Practice":"Ranked attempt";
    const roundLabel=view.done?"Final result":`Round ${n+1} of ${challenge.rounds}`;
    const resumeLocal=mode==="ranked" && practice && practice.actions.length<challenge.rounds;
    const end=view.done?`<p>${mode==="practice"?"This practice result stays on this device.":"Your ranked score is final. Repeat the week to test a different allocation."}</p>${button("practice",resumeLocal?"Resume practice":"Replay in practice",true)}`:"";
    let controls="";
    if(mode==="practice" && online && attempt?.done) controls+=button("ranked","View ranked result");
    return `<div class="match-grid"><article class="result-block"><p class="lab-kicker">${modeLabel}</p><h2 id="weekly-round" tabindex="-1">${roundLabel}</h2>${previous}
      <div class="weekly-metrics"><div><small>Portfolio</small><strong>${amount(view.equity)}</strong></div><div><small>Net P&amp;L</small><strong>${plus(view.pnl)}</strong></div><div><small>Largest drawdown</small><strong>${amount(view.drawdown)}</strong></div><div><small>Score</small><strong>${esc(view.score)} / 100</strong></div></div>
      ${view.done?end:orderForm(view)}${controls}</article>${opponents(view)}</div>`;
  }
  function render(focusRound=false){
    if(!root||!challenge) return;
    const canDisplayAttempt=mode==="ranked" && attempt;
    const canDisplayPractice=mode==="practice" && practice;
    root.innerHTML=`<header class="review-header"><div><p class="lab-kicker">Week of ${esc(challenge.week)} UTC · ${esc(challenge.difficulty)}</p><h1>Weekly challenge</h1></div></header>
      <p class="weekly-status" role="status">${esc(status)}</p>
      ${canDisplayAttempt||canDisplayPractice?runPanel():lobby()}${scoreRules()}${leaderboard()}`;
    if(focusRound) root.querySelector("#weekly-round")?.focus({preventScroll:true});
  }
  async function sync(){
    if(busy) return;
    if(isEmbeddedFile()){
      online=false;status="Offline practice";render();return;
    }
    const wasRanked=mode==="ranked";
    busy=true;status="Checking this week's ranked attempt…";render();
    try{
      await request("");status=attempt?.done?"Ranked result saved.":attempt?"Ranked progress restored.":"";
    }catch{
      online=false;mode=wasRanked?"lobby":mode;
      status=wasRanked?"Reconnect to resume your saved ranked attempt.":"Ranked play is unavailable here. You can practise locally.";
    }finally{busy=false;render();}
  }
  async function rankedMutation(path,body){
    busy=true;status=path==="/start"?"Opening your ranked attempt…":"Saving this round…";render();
    try{
      await request(path,body);
      mode=attempt?"ranked":"lobby";
      status=attempt?.done?"Ranked result saved.":"";
    }catch{
      try{
        await request("");
        status=attempt?.done?"Ranked result saved.":attempt?"Showing your latest saved round.":"Your ranked attempt has not started.";
      }catch{
        online=false;mode="lobby";
        status="Connection interrupted. Reconnect to check whether your last ranked action was saved.";
      }
    }finally{busy=false;render(true);}
  }
  function startPractice(){
    if(online && !attempt?.done) return;
    if(!practice||practice.actions.length>=challenge.rounds){
      practice={week:challenge.week,actions:[]};
      savePractice();
    }
    mode="practice";status="";render(true);
  }
  function click(event){
    const buttonEl=event.target.closest("[data-week-action]");
    if(!buttonEl || busy) return;
    const cmd=buttonEl.dataset.weekAction;
    if(cmd==="refresh") return void sync();
    if(cmd==="practice") return startPractice();
    if(cmd==="ranked" && online && attempt){mode="ranked";status="";render(true);return;}
    if(cmd==="start" && online && !attempt) return void rankedMutation("/start",{});
  }
  function change(event){
    if(!["weekly-symbol","weekly-allocation"].includes(event.target.id) || busy) return;
    symbol=root.querySelector("#weekly-symbol").value;allocation=Number(root.querySelector("#weekly-allocation").value);
    const actions=mode==="practice"?practice.actions:attempt?.actions;
    if(actions && validAction({symbol,allocation})) root.querySelector("#weekly-preview").textContent=projection(Weekly.view(challenge,actions));
  }
  function submit(event){
    if(event.target.id!=="weekly-order") return;
    event.preventDefault();if(busy) return;
    const action={symbol:root.querySelector("#weekly-symbol").value,allocation:Number(root.querySelector("#weekly-allocation").value)};
    if(!validAction(action)) return;
    symbol=action.symbol;allocation=action.allocation;
    if(mode==="practice" && practice.actions.length<challenge.rounds){
      practice.actions.push(action);savePractice();render(true);
    }else if(mode==="ranked" && online && attempt && !attempt.done){
      void rankedMutation("/turn",{week:challenge.week,round:attempt.round,action});
    }
  }
  return {
    context(){
      const completed=mode==="practice"?practice?.actions.length:attempt?.round;
      return {screen:"weekly",desk:"weekly",seed:challenge?.seed,round:completed==null?0:Math.min(completed+1,challenge.rounds)};
    },
    async open(){
      if(!root){
        root=document.getElementById("weeklyBody");
        if(!root) return;
        root.addEventListener("click",click);root.addEventListener("change",change);root.addEventListener("submit",submit);
      }
      selectChallenge(Weekly.challenge());
      await sync();
    }
  };
})();

function weeklyOpen(){return weeklyDesk.open();}
function weeklyReportContext(){return weeklyDesk.context();}
