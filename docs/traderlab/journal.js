"use strict";

// Session snapshots travel with the normal Save / Load flow. A record ID includes
// its desk so resuming a saved run cannot create a second journal entry.
const tradeJournal = (() => {
  const goals = ["Reduce peak exposure", "Limit drawdown", "Improve closing profit"];
  const choices = ["", ...goals];
  const prefix = "traderlab.journal.v1.";
  const archive = new Map();
  const pending = new Set();
  const sending = new Set();
  const held = new Map();
  const selections = new Map();
  const currency = new Intl.NumberFormat("en-US", {style:"currency", currency:"USD", maximumFractionDigits:2});
  let scope = "device", connected = false, loading = null, initialised = false, writable = true;
  let nextGoal = "";
  const hosted = typeof location !== "undefined" && ["http:", "https:"].includes(location.protocol) && typeof fetch === "function";

  function read(key) {
    try { return localStorage.getItem(prefix + key); } catch { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(prefix + key, value); } catch { writable = false; }
  }
  function valid(run) {
    return run && typeof run.id === "string" && /^[A-Za-z0-9_-]{8,100}$/.test(run.id) &&
      Number.isInteger(run.seed) && run.seed > 0 && run.seed <= 4294967295 &&
      ["normal","easy","hard"].includes(run.difficulty) && Number.isInteger(run.version) && ["buy","sell"].includes(run.desk) &&
      Number.isInteger(run.duration) && run.duration >= 0 && run.duration <= 1800 &&
      choices.includes(run.goal) && Number.isFinite(run.exposure) && run.exposure >= 0 &&
      Number.isFinite(run.drawdown) && run.drawdown >= 0 && Number.isFinite(run.pnl) &&
      Number.isInteger(run.score) && run.score >= 0 && run.score <= 100 &&
      typeof run.finishedAt === "string" && Number.isFinite(Date.parse(run.finishedAt));
  }
  function storeRecord(run, queued) {
    if (!valid(run)) return;
    archive.set(run.id, run);
    if (queued) pending.add(run.id); else pending.delete(run.id);
    write(scope + ".run." + run.id, JSON.stringify({run, queued}));
  }
  function restoreScope(key) {
    scope = key; archive.clear(); pending.clear(); selections.clear();
    const goal = read(scope + ".goal");
    nextGoal = goals.includes(goal) ? goal : "";
    const start = prefix + scope + ".run.";
    try {
      for (let i=0; i<localStorage.length; i++) {
        const k=localStorage.key(i);
        if (!k || !k.startsWith(start)) continue;
        try {
          const saved=JSON.parse(localStorage.getItem(k));
          if (valid(saved.run)) {
            archive.set(saved.run.id,saved.run);
            if (saved.queued) pending.add(saved.run.id);
          }
        } catch { /* Ignore one damaged record and keep the others. */ }
      }
    } catch { writable = false; }
  }
  function refreshPanel() {
    if (typeof uiPage === "undefined") return;
    if (uiPage === "brief") renderBrief();
    if (uiPage === "match" && s.done) {
      const panel=document.querySelector?.("[data-journal-results]");
      if (panel && !panel.contains(document.activeElement)) panel.outerHTML=html(reviewDesk);
    }
  }
  async function sendPending() {
    if (!connected) return;
    const owner=scope;
    for (const id of [...pending]) {
      const token=owner+"/"+id;
      if (sending.has(token) || scope!==owner) continue;
      const run=archive.get(id);
      sending.add(token);
      try {
        const response=await fetch("/api/journal",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(run),credentials:"same-origin"});
        if (!response.ok || !(response.headers.get("Content-Type")||"").includes("application/json")) throw Error();
        if (scope===owner && archive.get(id)===run) storeRecord(run,false);
      } catch { /* Retain the entry and retry on the next visit or online event. */ }
      finally { sending.delete(token); }
    }
    refreshPanel();
  }
  function sync() {
    if (!hosted || loading) return loading;
    loading=(async()=>{
      try {
        const res=await fetch("/api/journal",{headers:{Accept:"application/json"},credentials:"same-origin",cache:"no-store"});
        if (!res.ok || !(res.headers.get("Content-Type")||"").includes("application/json")) throw Error();
        const payload=await res.json();
        if (!Array.isArray(payload.runs)) throw Error();
        const key=typeof payload.scope==="string" && /^[\w-]{1,128}$/.test(payload.scope) ? "account."+payload.scope : "account";
        if (scope!==key) {
          const stagedGoal=goalChangedHere ? nextGoal : "";
          restoreScope(key);
          if (goalChangedHere) { nextGoal=stagedGoal;write(scope+".goal",nextGoal); }
        }
        const remoteRuns=payload.runs.filter(valid);
        for (const run of remoteRuns) if (!pending.has(run.id)) storeRecord(run,false);
        if (!goalChangedHere && read(scope+".goal")===null && remoteRuns.length) {
          nextGoal=remoteRuns.reduce((a,b)=>Date.parse(a.finishedAt)>Date.parse(b.finishedAt)?a:b).goal;
          write(scope+".goal",nextGoal);
        }
        if (typeof s!=="undefined" && s?.journal && unopened() && !s.journal.goal) s.journal.goal=nextGoal;
        for (const run of held.values()) storeRecord(run,true);
        held.clear();connected=true;
        await sendPending();
      } catch { connected=false; }
      finally { loading=null;refreshPanel(); }
    })();
    return loading;
  }
  let goalChangedHere=false;
  function init() {
    if (initialised) return;
    initialised=true; restoreScope("device");
    if (hosted) { void sync();window.addEventListener("online",sync); }
  }
  function id() {
    if (typeof crypto!=="undefined" && typeof crypto.randomUUID==="function") return crypto.randomUUID();
    return Date.now().toString(36)+"-"+Array.from({length:3},()=>Math.random().toString(36).slice(2,11)).join("-");
  }
  function unopened() {
    return !s.done && s.t===0 && !s.buy.trades && !s.bank.trades && !s.bank.quotes &&
      !(typeof v2!=="undefined" && v2.orders.length);
  }
  function start() {
    init();
    const item=s.journal;
    if (item && typeof item.id==="string" && /^[A-Za-z0-9_-]{8,90}$/.test(item.id) &&
      choices.includes(item.goal) && ["normal","easy","hard"].includes(item.difficulty)) return item;
    return s.journal={id:id(),goal:nextGoal,difficulty:$("difficulty").value||"normal"};
  }
  function briefHTML() {
    const state=start();
    return '<article class="result-block"><h2>Practice goal</h2><label>Choose what to practise<select data-journal-goal>'+
      choices.map(g=>'<option value="'+g+'"'+(g===nextGoal?' selected':'')+'>'+(g||"Choose a goal")+'</option>').join("")+
      '</select></label><p>'+(unopened()?"Your selection applies to this market and future runs.":
      "This run’s goal: "+(state.goal||"none selected")+". Your selection applies to the next market.")+'</p></article>';
  }
  function renderBrief() {
    const box=$("journalBrief");
    if (!box) return;
    const content=briefHTML();
    if (box.dataset.rendered!==content) {box.dataset.rendered=content;box.innerHTML=content;}
  }
  function record(desk) {
    const state=start(), stats=s.match.user[desk], book=desk==="buy"?s.buy:s.bank;
    const g=grade(book,stats,desk);
    return {id:state.id+"-"+desk,seed:seedBase,difficulty:state.difficulty,version:s.scenarioVersion||0,
      desk,duration:s.t,goal:state.goal,exposure:stats.maxExposure,drawdown:stats.drawdown,pnl:g.m.pnl,
      score:g.score,finishedAt:state.finishedAt};
  }
  function finish() {
    if (!s.done || s.practice || !s.match || s.match.start>0) return;
    const state=start();
    if (!Number.isFinite(Date.parse(state.finishedAt))) state.finishedAt=new Date().toISOString();
    for (const desk of ["buy","sell"]) {
      const run=record(desk);
      if (!valid(run)) continue;
      const previous=archive.get(run.id);
      if (previous && JSON.stringify(previous)===JSON.stringify(run)) continue;
      storeRecord(run,true);
      if (hosted && scope==="device") held.set(run.id,run);
    }
    void sendPending();
  }
  function goalProgress(current, previous) {
    const target={
      [goals[0]]:["exposure","Peak exposure",true],
      [goals[1]]:["drawdown","Worst drawdown",true],
      [goals[2]]:["pnl","Closing profit",false]
    }[current.goal];
    if (!target) return "";
    const [key,name,lower]=target,diff=current[key]-previous[key];
    if (Math.abs(diff)<.005) return "<p>"+name+" was unchanged.</p>";
    return "<p>"+name+" "+(diff>0?"rose":"fell")+" by "+currency.format(Math.abs(diff))+". "+
      ((diff<0)===lower?"This moved towards your goal.":"This moved away from your goal.")+"</p>";
  }
  function savedLabel() {
    if (!writable && !connected) return "Available for this visit only.";
    if (!writable && pending.size) return "Waiting to sync. Keep this tab open.";
    if (connected && !pending.size) return "Saved to your journal.";
    if (connected || scope!=="device") return "Saved on this device. Waiting to sync.";
    return "Saved on this device.";
  }
  function html(desk) {
    if (!s.done || s.practice || !s.match || s.match.start>0) return "";
    const state=start();
    if (!Number.isFinite(Date.parse(state.finishedAt))) return '<article class="result-block"><h2>Practice journal</h2><p>Complete a new market to compare results in your journal.</p></article>';
    const current=record(desk);
    const previous=[...archive.values()].filter(r=>r.id!==current.id && r.seed===current.seed && r.difficulty===current.difficulty &&
      r.version===current.version && r.desk===desk && Date.parse(r.finishedAt)<=Date.parse(current.finishedAt))
      .sort((a,b)=>Date.parse(b.finishedAt)-Date.parse(a.finishedAt)||a.id.localeCompare(b.id));
    const heading='<article class="result-block" data-journal-results><h2>Practice journal</h2><p>Goal · '+(current.goal||"None selected")+
      '</p><p>Scenario '+current.seed+' · '+current.difficulty+' difficulty · '+formatTime(current.duration)+' elapsed.</p>';
    const status='<p class="replay-note">'+savedLabel()+'</p></article>';
    if (!previous.length) return heading+'<p>Replay this market on the same desk and difficulty to compare both attempts.</p>'+status;
    const prior=previous.find(r=>r.id===selections.get(current.id))||previous[0];
    const name=r=>new Date(r.finishedAt).toLocaleString(undefined,{year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"});
    const pick='<label>Compare with an earlier attempt<select data-journal-compare>'+
      previous.map((r,i)=>'<option value="'+r.id+'"'+(r===prior?' selected':'')+'>Attempt '+(previous.length-i)+' · '+name(r)+' · '+formatTime(r.duration)+'</option>').join("")+'</select></label>';
    const measures=[["Peak gross exposure","exposure"],["Worst drawdown","drawdown"],["Closing net P&L","pnl"]];
    const rows=measures.map(([label,key])=>{
      const delta=current[key]-prior[key];
      return '<tr><th scope="row">'+label+'</th><td>'+currency.format(prior[key])+'</td><td>'+currency.format(current[key])+
        '</td><td>'+(Math.abs(delta)<.005?currency.format(0):(delta>0?"+":"−")+currency.format(Math.abs(delta)))+'</td></tr>';
    }).join("");
    const compare='<div class="replay-scroll"><table><caption>Earlier '+formatTime(prior.duration)+' · This run '+formatTime(current.duration)+
      '</caption><thead><tr><th>Measure</th><th>Earlier</th><th>This run</th><th>Change</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
    const duration=prior.duration===current.duration?"":"<p>The desks closed at different times. The longer run includes more market moves.</p>";
    return heading+pick+compare+duration+goalProgress(current,prior)+status;
  }
  function handle(event) {
    const field=event.target;
    if (!field?.hasAttribute) return;
    if (field.hasAttribute("data-journal-goal") && choices.includes(field.value)) {
      const state=start();nextGoal=field.value;goalChangedHere=true;write(scope+".goal", nextGoal);
      if (unopened()) state.goal=nextGoal;
      renderBrief();document.querySelector?.("[data-journal-goal]")?.focus({preventScroll:true});
    } else if (field.hasAttribute("data-journal-compare") && s.done) {
      selections.set(start().id+"-"+reviewDesk,field.value);
      const box=field.closest("[data-journal-results]");
      if (box) box.outerHTML=html(reviewDesk);
      document.querySelector?.("[data-journal-compare]")?.focus({preventScroll:true});
    }
  }
  return {start,renderBrief,briefHTML,html,finish,handle,sync};
})();
function journalStart(){return tradeJournal.start();}
function journalRenderBrief(){tradeJournal.renderBrief();}
function journalBriefHTML(){return tradeJournal.briefHTML();}
function journalHTML(desk){return tradeJournal.html(desk);}
function journalFinish(){tradeJournal.finish();}
document.addEventListener("change",tradeJournal.handle);
