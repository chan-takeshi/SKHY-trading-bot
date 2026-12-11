"use strict";

const SignalFeedback = (function setupFeedback() {
  const prefix = "signal-desk.feedback.v1.";
  const volatileQueue = new Map();
  const sending = new Map();
  const coachingStates = new WeakMap();
  const fallbackSession = {};
  const reasons = [
    ["unclear-calculation", "Unclear calculation"],
    ["missing-trade-detail", "Missing trade detail"],
    ["next-step", "Unsure what to try next"],
    ["other", "Something else"]
  ];
  const uncertainty = "Delivery is unconfirmed. A copy is saved on this device.";
  const memoryOnly = "Delivery is unconfirmed and browser storage is unavailable. Export a copy before closing this page.";
  let dialog;
  let openedFrom;
  let capturedContext;
  let reportRequest;

  function identifier() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, n => n.toString(16).padStart(2, "0")).join("");
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join("-");
  }

  function context() {
    if (typeof s !== "undefined" && s?.stocks && typeof uiPage !== "undefined") {
      if (uiPage==="weekly" && typeof weeklyReportContext==="function") return weeklyReportContext();
      const desk = uiPage==="execution" ? document.getElementById("v2Desk")?.value :
        ["buy","sell"].includes(uiPage) ? uiPage : (typeof reviewDesk !== "undefined" ? reviewDesk : null);
      const info = {screen:uiPage, seed:seedBase, time:s.t};
      if (desk) info.desk = desk;
      return info;
    }
    const route = location.hash.slice(1).split(/[/?]/)[0];
    return {screen:["overview","strategy","watchlist","backtests","simulator","method","replays","charts"].includes(route) ? route : "home"};
  }

  function contextSummary(info) {
    if (info.screen==="weekly") return info.round ? "Weekly challenge · Round "+info.round+" · Scenario "+info.seed : "Weekly challenge lobby";
    if (!info.desk) return "Screen · " + info.screen;
    const clock = Math.floor(info.time/60) + ":" + String(info.time%60).padStart(2,"0");
    return `Screen · ${info.screen} · ${info.desk === "buy" ? "Portfolio" : "Dealer"} desk · Scenario ${info.seed} · ${clock}`;
  }

  function storeReport(item) {
    try {
      localStorage.setItem(prefix + item.id, JSON.stringify(item));
      return true;
    } catch {
      volatileQueue.set(item.id,item);
      return false;
    }
  }

  function pending() {
    const items = new Map(volatileQueue);
    try {
      for (let i=0; i<localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key?.startsWith(prefix)) continue;
        try {
          const item = JSON.parse(localStorage.getItem(key));
          if (item && key === prefix + item.id && ["problem","coaching"].includes(item.kind)) items.set(item.id,item);
        } catch {}
      }
    } catch {}
    return [...items.values()];
  }

  function forget(id) {
    try { localStorage.removeItem(prefix+id); } catch {}
    volatileQueue.delete(id);
  }

  function canDeliver() {
    if (typeof location === "undefined" || typeof fetch !== "function") return false;
    const base=document.baseURI || location.href;
    if (!base) return false;
    const url=new URL(base);
    return ["https:", "http:"].includes(url.protocol) && (
      url.hostname.endsWith(".chatgpt.site") || ["localhost","127.0.0.1","[::1]"].includes(url.hostname) ||
      (!url.hostname.endsWith(".github.io") && document.querySelector('meta[name="signal-desk-api"][content="enabled"]'))
    );
  }

  function deliver(item) {
    if (sending.has(item.id)) return sending.get(item.id);
    if (!canDeliver()) return Promise.resolve(false);
    const attempt = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(),8000);
      try {
        const res = await fetch("/api/feedback", {
          method:"POST", headers:{"Content-Type":"application/json",Accept:"application/json"},
          credentials:"same-origin",redirect:"error",body:JSON.stringify(item),signal:controller.signal
        });
        if (!res.ok || (await res.json())?.ok !== true) return false;
        forget(item.id);
        return true;
      } catch {
        return false;
      } finally {
        clearTimeout(timeout);
      }
    })();
    sending.set(item.id,attempt);
    return attempt.finally(() => sending.delete(item.id));
  }

  async function submit(item) {
    const durable = storeReport(item);
    const sent = await deliver(item);
    refreshQueue();
    if (sent) return "Feedback received. Thank you.";
    if (!durable) return memoryOnly;
    return canDeliver() ? uncertainty : "Saved on this device. Export the feedback to share it with the site owner.";
  }

  function coachingState(desk) {
    const session = typeof s !== "undefined" && s ? s : fallbackSession;
    if (!coachingStates.has(session)) coachingStates.set(session,{});
    const byDesk = coachingStates.get(session);
    return byDesk[desk] ??= {rating:"",reason:"",include:false,busy:false,status:"",done:false};
  }

  function prompt(desk) {
    if (!["buy","sell"].includes(desk)) return "";
    const state = coachingState(desk), weak = ["partly","no"].includes(state.rating);
    if (state.done) return `<div class="sd-coach" data-sd-coach="${desk}"><p role="status">${state.status}</p>${pending().length?'<button type="button" data-sd-outbox>View saved feedback</button>':''}</div>`;
    const radios = [["yes","Yes"],["partly","Partly"],["no","No"]].map(([value,label])=>
      `<label><input type="radio" name="sd-rating-${desk}" value="${value}" ${state.rating===value?"checked":""}> ${label}</label>`).join("");
    const options = reasons.map(([value,label])=>`<option value="${value}" ${state.reason===value?"selected":""}>${label}</option>`).join("");
    return `<form class="sd-coach" data-sd-coach="${desk}"><fieldset ${state.busy?"disabled":""}><legend>Did this explain why your result changed?</legend>
      <div class="sd-ratings">${radios}</div><label class="sd-control" data-sd-reason ${weak?"":"hidden"}>What could be clearer? (optional)
      <select name="reason"><option value="">Choose a reason</option>${options}</select></label>
      <label class="sd-opt"><input name="include" type="checkbox" ${state.include?"checked":""}> Include screen, desk, scenario and simulation time</label>
      <button type="submit" ${state.rating?"":"disabled"}>Send feedback</button></fieldset><p role="status">${state.status}</p></form>`;
  }

  function refreshQueue() {
    if (!dialog) return;
    const n = pending().length, panel=dialog.querySelector("[data-sd-saved]");
    panel.hidden = !n;
    if (!n) return;
    panel.querySelector("summary").textContent = `Saved on this device (${n})`;
    panel.querySelector("[data-sd-retry]").disabled = !canDeliver();
  }

  function makeDialog() {
    dialog = document.createElement("dialog");
    dialog.className = "sd-report-dialog";
    dialog.setAttribute("aria-labelledby","sd-report-title");
    dialog.innerHTML = `<div class="sd-report-title"><h2 id="sd-report-title">Report a problem</h2><button type="button" data-sd-close aria-label="Close report">Close</button></div>
      <form data-sd-problem><label class="sd-control">Category<select name="category" required>
      <option value="bug">Bug</option><option value="wording">Confusing wording</option><option value="idea">Feature idea</option></select></label>
      <label class="sd-control">What happened, or what would you change?<textarea name="message" rows="4" maxlength="1500" required></textarea></label>
      <label class="sd-opt"><input type="checkbox" name="include"> Include the details shown below</label><p class="sd-detail" data-sd-context></p>
      <button type="submit">Submit report</button></form><p data-sd-status role="status"></p>
      <details data-sd-saved hidden><summary></summary><p>These submissions are waiting for delivery. Export saves a JSON copy.</p>
      <button type="button" data-sd-retry>Retry delivery</button> <button type="button" data-sd-export>Export saved feedback</button></details>`;
    document.body.append(dialog);
    dialog.addEventListener("close",()=>openedFrom?.isConnected && openedFrom.focus({preventScroll:true}));
  }

  function openDialog(opener,outbox) {
    if (!dialog) makeDialog();
    openedFrom = opener;
    capturedContext = context();
    const form = dialog.querySelector("[data-sd-problem]");
    if (!reportRequest) {
      form.reset();
      form.hidden = false;
      form.querySelector("[type=submit]").disabled = false;
      dialog.querySelector("[data-sd-status]").textContent = "";
    }
    dialog.querySelector("[data-sd-context]").textContent = contextSummary(capturedContext);
    refreshQueue();
    const saved = dialog.querySelector("[data-sd-saved]");
    saved.open = !!outbox;
    dialog.showModal();
    (outbox && !saved.hidden ? saved.querySelector("summary") : form.querySelector("select")).focus();
  }

  function exportReports() {
    const blob = new Blob([JSON.stringify(pending(),null,2)],{type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href=url; a.download="signal-desk-feedback.json";
    document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  function refreshCoach(desk) {
    const mounted = document.querySelector(`[data-sd-coach="${desk}"]`);
    if (mounted) mounted.outerHTML = prompt(desk);
  }

  async function retry() {
    for (const item of pending()) await deliver(item);
    refreshQueue();
    if (dialog?.open) dialog.querySelector("[data-sd-status]").textContent = pending().length
      ? "Some feedback is still waiting for delivery." : "Saved feedback delivered.";
  }

  document.addEventListener("click",event=>{
    const el = event.target.closest?.("button, a");
    if (!el) return;
    if (el.matches("[data-report],[data-sd-outbox]")) {
      event.preventDefault();openDialog(el,el.matches("[data-sd-outbox]"));
    } else if (el.matches("[data-sd-close]")) dialog.close();
    else if (el.matches("[data-sd-retry]")) {
      el.disabled=true;void retry();
    } else if (el.matches("[data-sd-export]")) exportReports();
  });

  document.addEventListener("change",event=>{
    const form=event.target.closest?.("form[data-sd-coach]");
    if (!form) return;
    const state=coachingState(form.dataset.sdCoach);
    if (event.target.type==="radio") {
      state.rating = event.target.value;
      form.querySelector("[data-sd-reason]").hidden=state.rating==="yes";
      form.querySelector("[type=submit]").disabled=false;
    } else if (event.target.name==="reason") state.reason=event.target.value;
    else if (event.target.name==="include") state.include=event.target.checked;
  });

  document.addEventListener("submit",async event=>{
    const form = event.target;
    if (form.matches("form[data-sd-coach]")) {
      event.preventDefault();
      const desk=form.dataset.sdCoach, state=coachingState(desk);
      if (state.busy || state.done || !state.rating) return;
      state.busy=true;
      form.querySelector("fieldset").disabled=true;
      form.querySelector("[role=status]").textContent="Sending feedback…";
      const item={id:identifier(),kind:"coaching",rating:state.rating};
      if (state.rating!=="yes" && state.reason) item.reason=state.reason;
      if (state.include) item.context={...context(),desk};
      state.status=await submit(item);state.done=true;state.busy=false;
      if (coachingState(desk)===state) refreshCoach(desk);
    } else if (form.matches("form[data-sd-problem]")) {
      event.preventDefault();
      if (reportRequest) return;
      const data = new FormData(form), message=String(data.get("message")||"").trim();
      if (!message) {form.elements.message.setCustomValidity("Describe the problem or idea.");form.elements.message.reportValidity();return;}
      const item={id:identifier(),kind:"problem",category:data.get("category"),message};
      if (data.get("include")) item.context={...capturedContext};
      form.querySelector("[type=submit]").disabled=true;
      dialog.querySelector("[data-sd-status]").textContent="Sending report…";
      reportRequest=submit(item);
      try {
        dialog.querySelector("[data-sd-status]").textContent=await reportRequest;
        form.hidden=true;
      } finally {reportRequest=null;}
    }
  });

  document.addEventListener("input",event=>{
    if (dialog?.contains(event.target) && event.target.name==="message") event.target.setCustomValidity("");
  });
  window.addEventListener("online",()=>{if (canDeliver() && pending().length) void retry();});
  if (canDeliver() && pending().length) void retry();

  return {prompt};
})();

function feedbackPrompt(desk) { return SignalFeedback.prompt(desk); }

