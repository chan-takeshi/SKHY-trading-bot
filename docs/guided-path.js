"use strict";

const guidedPath = (() => {
  const byId = id => document.getElementById(id);
  const page = byId("plan");
  const notice = byId("storage-notice");
  const planKey = "signal-desk.practice-plan.v1";
  const noticeKey = "signal-desk.storage-notice.v1";
  const get = key => {try {return localStorage.getItem(key);} catch {return null;}};
  const put = (key,value) => {try {localStorage.setItem(key,value);return true;} catch {return false;}};
  const questions = [
    {label:"Your focus", title:"What do you want to practise?", hint:"Choose the part of the desk you want to explore first.", choices:[
      ["research","Read a market","Charts and trading signals"],["risk","Understand risk","Drawdowns and position size"],
      ["portfolio","Run a portfolio","Buy-side decisions"],["dealer","Quote a client","Sell-side decisions"]]},
    {label:"Your experience",title:"How familiar is this desk?",hint:"This sets how much guidance your first activity includes.",choices:[
      ["new","First visit","Walk me through it"],["some","Some experience","Give me a starting point"],["confident","Comfortable","Let me work independently"]]},
    {label:"Your time",title:"How long have you got?",hint:"Your plan begins with one activity that fits the time available.",choices:[
      ["short","A quick look","About 2 minutes"],["medium","A focused session","About 10 minutes"],["long","Time to explore","About 30 minutes"]]}
  ];
  const baseTasks = {
    research:[["Inspect the SPY chart","Open the one-day chart and compare the price and volume of two candles.","watchlist/SPY"],["Trace a dip entry","Read the entry rules. Identify the trend and recovery checks a stock has to pass.","strategy"],["Compare a second instrument","Choose another symbol and compare its longer-term trend with SPY.","watchlist"]],
    risk:[["Read the deepest drawdown","Compare the largest peak-to-trough loss in the two memory settings.","backtests"],["Change the SPY allocation","On Overview, choose Drawdown and inspect how the historical loss varies by core weight.","overview"],["Replay a position","Finish a TraderLab session, select its largest drawdown and try a smaller fill.","simulator"]],
    portfolio:[["Take the portfolio desk","Open TraderLab, choose the buy side and preview how one order changes your available cash.","simulator"],["Track a market move","Advance the clock and compare the new portfolio value with the value before the trade.","simulator"],["Review the result","After the session, inspect the decision that contributed most to the drawdown.","simulator"]],
    dealer:[["Take the dealer desk","Open TraderLab, choose the sell side and inspect a client request beside its market chart.","simulator"],["Quote a client","Send a two-sided quote and check how a fill changes inventory and commission.","simulator"],["Review inventory risk","After the session, inspect the trade timeline and compare your result with a rival desk.","simulator"]]
  };
  const empty = () => ({answers:[null,null,null],step:0});
  function restore(raw) {
    let saved;try {saved=JSON.parse(raw);} catch {return empty();}
    if(!saved || !Array.isArray(saved.answers)) return empty();
    const answers=questions.map((q,i)=>q.choices.some(c=>c[0]===saved.answers[i])?saved.answers[i]:null);
    const missing=answers.indexOf(null), limit=missing<0?questions.length:missing;
    return {answers,step:Math.max(0,Math.min(Number.isInteger(saved.step)?saved.step:0,limit))};
  }
  let state=restore(get(planKey)), persistent=true, dismissed=get(noticeKey)==="1", opener=null;
  function save() {persistent=put(planKey,JSON.stringify(state));}
  function tasks() {
    const [goal,level,time]=state.answers, list=baseTasks[goal].map(t=>t.slice());
    if(level==="new"){
      if(goal==="portfolio" || goal==="dealer") list[0]=["Start the guided "+(goal==="dealer"?"dealer":"portfolio")+" practice","In TraderLab, choose the "+(goal==="dealer"?"dealer":"portfolio")+" walkthrough. It guides you through the first "+(goal==="dealer"?"client quote.":"order."),"simulator"];
      else list.unshift(["Get your bearings","Read how the bot makes a decision on Overview, then look at the capital allocation.","overview"]);
    } else if(level==="confident") list.push(list.shift());
    return list.slice(0,time==="short"?1:time==="medium"?2:3);
  }
  function progress() {
    return '<aside class="path-file"><p class="kicker">Signal Desk</p><h2>Your practice file</h2><ol>'+questions.map((q,i)=>{
      const choice=q.choices.find(c=>c[0]===state.answers[i]);
      return '<li'+(state.step===i?' aria-current="step"':'')+'><i>'+String(i+1).padStart(2,"0")+'</i><div><b>'+q.label+'</b><small>'+(choice?choice[1]:state.step===i?"In progress":"To come")+'</small></div></li>';
    }).join('')+'</ol><p class="file-note">'+(persistent?"Your answers are saved in this browser.":"Browser storage is unavailable. Your answers will last for this visit.")+'</p></aside>';
  }
  function renderPlan(focus=false) {
    const step=state.step, q=questions[step];
    let content;
    if(q) {
      content='<p class="kicker">Practice plan · '+(step+1)+' of 3</p><h1 tabindex="-1">'+q.title+'</h1><p class="path-intro">'+q.hint+'</p>'+
        '<fieldset class="path-options"><legend class="path-sr">'+q.title+'</legend>'+q.choices.map(([value,label,sub])=>'<label><input type="radio" name="path-choice" value="'+value+'" '+(state.answers[step]===value?'checked':'')+'><span><b>'+label+'</b><small>'+sub+'</small></span></label>').join('')+'</fieldset>'+
        '<div class="path-actions"><button type="button" data-back>Back</button><button type="button" class="path-primary" data-next '+(state.answers[step]?'':'disabled')+'>'+(step===2?"See my plan":"Continue")+'</button></div>';
    } else {
      const list=tasks();
      content='<p class="kicker">Your practice plan</p><h1 tabindex="-1">'+list[0][0]+'.</h1><p class="path-intro">'+list[0][1]+'</p><a class="path-primary" href="#'+list[0][2]+'">Start this activity</a>'+
        (list.length>1?'<ol class="path-later">'+list.slice(1).map(t=>'<li><a href="#'+t[2]+'">'+t[0]+'</a><p>'+t[1]+'</p></li>').join('')+'</ol>':'')+
        '<button type="button" class="path-edit" data-edit>Edit my answers</button>';
    }
    page.innerHTML='<div class="path-shell"><section class="path-question">'+content+'</section>'+progress()+'</div>';
    if(focus)page.querySelector("h1").focus({preventScroll:true});
  }
  page.addEventListener("change",e=>{
    if(e.target.name!=="path-choice")return;
    state.answers[state.step]=e.target.value;save();
    page.querySelector("[data-next]").disabled=false;
    page.querySelector(".path-file").outerHTML=progress();
  });
  page.addEventListener("click",e=>{
    if(e.target.closest("[data-next]") && state.answers[state.step])state.step++;
    else if(e.target.closest("[data-back]")){if(!state.step){location.hash="home";return;}state.step--;}
    else if(e.target.closest("[data-edit]"))state.step=0;
    else return;
    save();renderPlan(true);
  });

  const symbols=[["SPY","S&P 500"],["MSFT","Microsoft"],["GLD","Gold"],["BA","Boeing"],["QQQ","Nasdaq 100"],["KO","Coca-Cola"],["TLT","US Treasuries"],["AAPL","Apple"]];
  const ticker=byId("ribbon-track");
  const group=copy=>'<div class="ribbon-group"'+(copy?' aria-hidden="true"':'')+'>'+symbols.map(([s,label])=>'<a '+(copy?'tabindex="-1" ':'')+'href="#watchlist/'+s+'"><b>'+s+'</b><span>'+label+'</span></a>').join('')+'</div>';
  ticker.innerHTML=group(false)+group(true);
  const tickerButton=byId("ribbon-toggle");
  tickerButton.onclick=()=>{
    const paused=ticker.classList.toggle("ribbon-paused");
    tickerButton.textContent=paused?"Play":"Pause";
    tickerButton.setAttribute("aria-label",(paused?"Play":"Pause")+" watchlist ticker");
  };

  const tape=instrumentBars.SPY.slice(-26);
  const entry=tape[0][1], close=tape.at(-1)[4], qty=50;
  const dollars=n=>n.toLocaleString("en-US",{style:"currency",currency:"USD"});
  const steps=[
    ["Read the market","Start with the opening print.","Session open",dollars(entry)],
    ["Size the position","Preview a 50-share paper order.","Illustrative order",dollars(qty*entry)],
    ["Review the move","Compare the entry with the close.","Price-only P/L",(close>=entry?"+":"−")+dollars(Math.abs((close-entry)*qty))]
  ];
  const chooser=byId("tour-choices"), screen=byId("tour-screen"), play=byId("tour-play");
  chooser.innerHTML=steps.map((s,i)=>'<button type="button" data-tour-step="'+i+'"><i>0'+(i+1)+'</i><span><b>'+s[0]+'</b><small>'+s[1]+'</small></span></button>').join("");
  let slide=0,timer=0;
  function stopTour(){clearInterval(timer);timer=0;play.textContent="Play tour";}
  function drawTour(){
    chooser.querySelectorAll("button").forEach((button,i)=>button.setAttribute("aria-pressed",String(i===slide)));
    const bars=slide===2?tape:tape.slice(0,1);
    const low=Math.min(...tape.map(b=>b[3])), high=Math.max(...tape.map(b=>b[2])), y=n=>80-(n-low)/(high-low)*68;
    const values=bars.map((b,i)=>[10+i*9,slide===2?b[4]:entry]);
    const points=values.map(([x,n])=>x+','+y(n)).join(" ");
    const plot='<svg viewBox="0 0 250 96" role="img" aria-label="'+(slide===2?"SPY closing prices every 15 minutes":"SPY opening price reference")+'"><path d="M8 20h232M8 48h232M8 76h232" fill="none" stroke="#36443a"/><path d="M8 '+y(entry)+'H240" fill="none" stroke="#ff823d" stroke-dasharray="3 4"/><polyline points="'+points+'" fill="none" stroke="#c4f177" stroke-width="2.5"/><circle cx="'+values.at(-1)[0]+'" cy="'+y(values.at(-1)[1])+'" r="3.5" fill="#c4f177"/></svg>';
    screen.innerHTML='<small>7 Dec 2026 · Historical illustration</small><h3>'+steps[slide][2]+'</h3><strong>'+steps[slide][3]+'</strong>'+plot+'<p>'+[ "09:30 ET · First regular-session bar",qty+" shares × "+dollars(entry)+" at the open","Close "+dollars(close)+" · Before fees and slippage"][slide]+'</p>';
    byId("tour-next").textContent=slide===2?"Start over":"Next step";
  }
  chooser.onclick=e=>{const button=e.target.closest("[data-tour-step]");if(button){stopTour();slide=Number(button.dataset.tourStep);drawTour();}};
  byId("tour-next").onclick=()=>{stopTour();slide=(slide+1)%3;drawTour();};
  play.onclick=()=>{if(timer){stopTour();return;}if(slide===2)slide=0;drawTour();play.textContent="Pause tour";timer=setInterval(()=>{slide++;drawTour();if(slide===2)stopTour();},3600);};
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopTour();});
  drawTour();

  function closeNotice(){notice.hidden=true;dismissed=true;put(noticeKey,"1");if(opener?.isConnected)opener.focus();opener=null;}
  byId("storage-ok").onclick=byId("storage-close").onclick=closeNotice;
  document.querySelectorAll("[data-storage]").forEach(b=>b.onclick=()=>{opener=b;notice.hidden=false;notice.querySelector("details").open=true;byId("storage-close").focus();});
  notice.addEventListener("keydown",e=>{if(e.key==="Escape")closeNotice();});
  function route(base){
    stopTour();const planning=base==="plan";
    byId("landing").classList.toggle("planning",planning);
    page.hidden=!planning;
    if(planning)renderPlan();
    notice.hidden=dismissed || base===null || planning;
  }
  return {route,restore};
})();

