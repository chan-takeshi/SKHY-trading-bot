"use strict";

const repository = "https://github.com/chan-takeshi/SKHY-trading-bot";
const study = [
  { weight: 0, annual: 9.8, drawdown: -13 },
  { weight: 25, annual: 11.4, drawdown: -17 },
  { weight: 50, annual: 12.8, drawdown: -22 },
  { weight: 75, annual: 14.1, drawdown: -28 },
  { weight: 100, annual: 15.2, drawdown: -34 }
];
const replays = {
  on: { annual: "13.6%", drawdown: "−26.6%", equity: "$156,999" },
  off: { annual: "12.9%", drawdown: "−27.8%", equity: "$148,697" }
};
const watchlist = {
  "US indices": "SPY QQQ IWM DIA MDY",
  "US sectors": "XLK XLF XLE XLV XLI XLY XLP XLU XLB XLRE XLC",
  "Industry and property": "SMH IBB VNQ",
  "International equities": "EFA EEM EWJ FXI",
  "Bonds": "TLT IEF HYG LQD",
  "Commodities": "GLD SLV USO",
  "Single stocks": "SKHY AAPL AXP BA CAT CSCO CVX DIS GE GS HD IBM INTC JNJ JPM KO MCD MMM MRK MSFT NKE PFE PG RTX TRV UNH V VZ WMT XOM"
};
const pages = {
  start: ["Get the bot", "Ready to start?", "Download the Python bot and run the Signal Desk strategy in your own Alpaca paper account."],
  overview: ["Overview", "Strategy overview", "Performance and allocation for the daily paper-trading system."],
  backtests: ["Backtests", "Backtest results", "Compare two historical replays of the same trading rules."],
  strategy: ["Strategy", "Strategy rules", "How the bot ranks candidates, sizes entries and exits positions."],
  watchlist: ["Watchlist", "Symbol watchlist", "Explore the 60 symbols configured for the daily ranking pass."]
};
const icons = {
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
  chart: '<path d="M3 4v16h18M6 15l4-5 4 3 6-8"/>',
  sliders: '<path d="M3 7h5m6 0h7M3 17h9m6 0h3"/><circle cx="11" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
  list: '<path d="M9 5h12M9 12h12M9 19h12"/><circle cx="4" cy="5" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="19" r="1"/>',
  terminal: '<path d="m5 7 5 5-5 5m8 1h6"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  github: '<path d="M9 20c-4 1-4-2-6-2m13 4v-3.6c0-1-.3-1.7-.8-2.2 2.7-.3 5.6-1.3 5.6-6.1a4.8 4.8 0 0 0-1.3-3.3c.2-.8.5-2.1-.1-3.5 0 0-1.1-.3-3.6 1.3a12.7 12.7 0 0 0-6.6 0C6.6 3 5.5 3.3 5.5 3.3c-.6 1.4-.3 2.7-.1 3.5a4.8 4.8 0 0 0-1.3 3.3c0 4.8 2.9 5.8 5.6 6.1-.5.5-.8 1.1-.8 2.2V22"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  wave: '<path d="M2 13h4l3-8 5 14 3-8h5"/>',
  rise: '<path d="m3 16 6-6 4 4 8-9m-6 0h6v6"/>',
  fall: '<path d="m3 8 6 6 4-4 8 9m-6 0h6v-6"/>',
  wallet: '<path d="M4 8V6l12-3v5"/><rect x="3" y="8" width="18" height="13" rx="2"/><path d="M21 12h-6v5h6"/><circle cx="17.5" cy="14.5" r=".5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
}
document.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = icon(el.dataset.icon); });
document.querySelectorAll("[data-route]").forEach(el => el.setAttribute("aria-label", pages[el.dataset.route][0]));
const main = document.getElementById("main-content");
let memory = "on";
let measure = "annual";
let allocation = 2;
let observer;
const pct = n => (n < 0 ? "−" : "") + Math.abs(n) + "%";

function header(route) {
  const period = route === "overview" || route === "backtests"
    ? '<span class="period"><i data-icon>' + icon("calendar") + '</i>Nov 2017 – Nov 2026</span>' : "";
  return '<section class="page-head"><div><h1>' + pages[route][1] + '</h1><p class="head-sub">' +
    pages[route][2] + '</p></div>' + period + '</section>';
}
function metrics() {
  const run = replays[memory];
  return '<div class="metric-grid">' + [
    ["Annualized return", "+" + run.annual, "Compounded per year", "rise"],
    ["Max drawdown", run.drawdown, "Largest peak-to-trough drop", "fall"],
    ["Final equity", run.equity, "From $50,000 starting capital", "wallet"]
  ].map(([label, value, detail, glyph]) => '<article class="metric"><div class="metric-top"><span>' +
    label + '</span><span class="glyph"><i>' + icon(glyph) + '</i></span></div><strong><span class="metric-accessible">' +
    value + '</span><span aria-hidden="true" data-total="' + value + '">' + value + '</span></strong><small>' + detail + '</small></article>').join("") + '</div>';
}

let metricFrame = 0;
function animateMetrics(sequential) {
  if (reduceMotion.matches) return;
  const entries = Array.from(main.querySelectorAll("[data-total]"), node => {
    const label = node.dataset.total;
    const dollars = label.startsWith("$");
    const value = Number(label.replace(/[^\d.]/g, ""));
    const format = new Intl.NumberFormat("en-US", {minimumFractionDigits: dollars ? 0 : 1, maximumFractionDigits: dollars ? 0 : 1});
    return {node, label, value, format, dollars};
  });
  const duration = sequential ? 550 : 900;
  const start = performance.now();
  function draw(now) {
    entries.forEach(({node, label, value, format, dollars}, index) => {
      const delay = sequential ? index * duration : 0;
      const t = Math.max(0, Math.min(1, (now - start - delay) / duration));
      const amount = format.format(value * (1 - (1 - t) ** 2));
      node.textContent = t === 1 || reduceMotion.matches ? label : dollars ? "$" + amount : (t ? label[0] : "") + amount + "%";
    });
    if (!reduceMotion.matches && now - start < duration * (sequential ? entries.length : 1)) {
      metricFrame = requestAnimationFrame(draw);
    }
  }
  draw(start);
}

function setupGuide() {
  return `<section class="card setup-guide" aria-labelledby="setup-title"><h2 id="setup-title">Set up your first paper run</h2>
    <p>Extract the ZIP and open a terminal in the folder containing <code>bot.py</code> and <code>config.toml</code>. The included README also has a Getting started section and a Usage reference.</p>
    <h3>1. Install the dependencies</h3><p>Choose your operating system. Run each line from the bot folder with Python 3.11 or newer installed.</p>
    <details open><summary>Windows · PowerShell</summary><pre><code>py -3 -m venv .venv
.\\.venv\\Scripts\\python.exe -m pip install -r requirements.txt
.\\.venv\\Scripts\\python.exe bot.py --dry-run</code></pre></details>
    <details><summary>macOS or Linux · Terminal</summary><pre><code>python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python bot.py --dry-run</code></pre></details>
    <h3>2. Read the dry run</h3><p>The last command above checks the latest daily bars and prints the bot’s decisions. You can try it before adding keys. A day with no qualifying entry is a valid result. If prices fail to load, check the connection and the symbols listed in the log.</p>
    <h3>3. Connect your paper account</h3><p>Get your paper API key and secret from your <a class="inline-link" href="https://app.alpaca.markets/" target="_blank" rel="noopener noreferrer">Alpaca dashboard</a>. Create a local file named <code>.env</code> beside <code>bot.py</code> and replace these placeholders on your computer.</p>
    <pre><code>ALPACA_API_KEY=your-paper-key
ALPACA_SECRET_KEY=your-paper-secret</code></pre>
    <p>Repeat the dry run. When you want to submit eligible paper orders, run the same command with <code>--dry-run</code> removed. Check the terminal output and your paper account’s Orders tab. The default daily mode completes one pass and exits.</p></section>`;
}
function dailyWorkflow() {
  return `<section class="card daily-workflow"><h2>How the bot makes a decision</h2><p class="sub">The default configuration uses daily closing prices. The shorter bars on the watchlist are for exploring price action.</p>
    <div class="workflow-columns"><div><h3>Keep a core holding</h3><p>SPY targets half the account. The bot rebalances the core when its weight drifts more than five percentage points. The other half funds active positions.</p></div>
    <div><h3>Rank, then wait for a dip</h3><p>The bot ranks eligible symbols by their 252-day return. Among the strongest half, it looks for a close back above the lower Bollinger Band after a dip below it, while price is above its 200-day average.</p></div>
    <div><h3>Size the trade and plan the exit</h3><p>A more volatile stock gets fewer shares for the same risk budget. The bot caps position size and available cash, sets a protective stop three average true ranges below entry, and checks for a weakening trend each day.</p></div></div>
    <details><summary>What does trade memory change?</summary><p>The local ledger records trade outcomes. With memory enabled, a recent loss can trigger a cooldown or repeated losses can block another entry in the same setup. Exits still run.</p></details>
    <div class="workflow-links"><a class="inline-link" href="#strategy">Read the exact rules</a><a class="inline-link" href="#backtests">Compare the historical replays</a><a class="inline-link" href="#start">Set up the bot</a></div></section>`;
}
function startPage() {
  return '<section class="bot-download card"><div class="download-action"><h2>Paper-trading bot</h2><p>Includes the strategy, default settings and setup guide.</p>' +
    '<a class="bot-start" href="downloads/signal-desk-bot.zip" download="signal-desk-bot.zip">Get started <span aria-hidden="true">↓</span></a><small>Python source · ZIP download</small></div>' +
    '<div class="download-guide"><h2>Your first run</h2><ol><li>Unzip the folder and open <code>README.md</code>.</li>' +
    '<li>Install the dependencies with Python 3.11 or newer.</li><li>Try a dry run, then connect your paper account using the guide below.</li></ol></div></section>' + setupGuide();
}
function overview() {
  return '<div class="overview-lead"><article class="hero"><div class="hero-art"><img src="relief.webp" alt="" width="1536" height="1024"></div><div class="hero-copy">' +
    '<div class="eyebrow"><i>' + icon("wave") + '</i>Daily strategy</div><h2><a href="#watchlist/SPY" aria-label="Open SPY instrument profile">SPY Core</a></h2>' +
    '<p>A long-term SPY holding paired with systematic dip entries in the strongest half of the watchlist.</p>' +
    '<div class="tags"><span>50% SPY target</span><span>Memory ' + memory + '</span><a class="profile-shortcut" href="#watchlist/SPY">SPY profile</a></div></div></article>' +
    metrics() + '</div><div class="overview-grid"><section class="card"><div class="card-head"><div><h2>Allocation study</h2>' +
    '<p class="sub">2016–2026 backtest by SPY weight</p></div><div class="seg" aria-label="Chart metric">' +
    '<button data-measure="annual">Return</button><button data-measure="drawdown">Drawdown</button></div></div>' +
    '<div class="study-reading" aria-live="polite"><b id="reading"></b><span id="reading-label"></span></div>' +
    '<svg class="plot" role="group" aria-label="Historical results by SPY allocation" id="plot"></svg>' +
    '<p class="chart-foot">SPY share of portfolio</p></section><section class="card"><h2>Capital allocation</h2>' +
    '<p class="sub" id="mix-caption"></p><div class="ring-row"><div class="ring" id="ring"><div><b id="ring-label"></b><small>SPY core</small></div></div></div>' +
    '<div class="legend-row"><span>SPY core</span><b id="core-weight"></b></div><div class="legend-row"><span>Active strategy</span><b id="active-weight"></b></div>' +
    '</section></div>' + dailyWorkflow();
}

function drawStudy() {
  const selected = study[allocation], isReturn = measure === "annual";
  document.querySelectorAll("[data-measure]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.measure === measure)));
  document.getElementById("reading").textContent = (isReturn ? "+" : "") + pct(selected[measure]);
  document.getElementById("reading-label").textContent = (isReturn ? "annualized return" : "max drawdown") + " at " + selected.weight + "% SPY";
  document.getElementById("mix-caption").textContent = allocation === 2 ? "Configured portfolio target" : "Selected historical test mix";
  for (const id of ["ring-label","core-weight"]) document.getElementById(id).textContent = selected.weight + "%";
  document.getElementById("active-weight").textContent = (100-selected.weight) + "%";
  const ring = document.getElementById("ring");
  const weight = selected.weight;
  ring.style.background = weight === 0 ? "#839f96" : weight === 100 ? "var(--lime)" :
    "conic-gradient(var(--lime) 0% "+(weight-.5)+"%,var(--panel) "+(weight-.5)+"% "+weight+"%,#839f96 "+weight+"% 99.5%,var(--panel) 99.5%)";
  const plot = document.getElementById("plot");
  const w = Math.max(200, plot.clientWidth), h = plot.clientHeight;
  const x0 = 39, x1 = w-22, y0 = 13, y1 = h-27;
  const min = isReturn ? 8 : -40, max = isReturn ? 16 : 0;
  const x = i => x0 + (x1-x0)*i/(study.length-1);
  const y = val => y1 - (val-min)*(y1-y0)/(max-min);
  const ticks = isReturn ? [8,10,12,14,16] : [-40,-30,-20,-10,0];
  const color = isReturn ? "#c3f879" : "#efb584";
  const path = study.map((v,i)=>(i ? "L" : "M")+x(i)+" "+y(v[measure])).join(" ");
  plot.setAttribute("viewBox","0 0 "+w+" "+h);
  const focusedPoint = plot.contains(document.activeElement) ? document.activeElement.dataset.point : undefined;
  plot.innerHTML = '<defs><linearGradient id="shade" x1="0%" y1="0%" x2="0%" y2="100%">' +
    '<stop offset="0%" stop-color="'+color+'" stop-opacity=".24"/><stop offset="100%" stop-color="'+color+'" stop-opacity=".02"/></linearGradient></defs>' +
    ticks.map(t=>'<line x1="'+x0+'" x2="'+x1+'" y1="'+y(t)+'" y2="'+y(t)+'" stroke="#353a31" stroke-dasharray="3 5"/><text x="'+(x0-8)+'" y="'+(y(t)+4)+'" text-anchor="end">'+pct(t)+'</text>').join("") +
    '<path d="'+path+' L'+x1+' '+y1+' L'+x0+' '+y1+' Z" fill="url(#shade)"/><path d="'+path+'" fill="none" stroke="'+color+'" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<line x1="'+x(allocation)+'" x2="'+x(allocation)+'" y1="'+y0+'" y2="'+y1+'" stroke="'+color+'" opacity=".55" stroke-dasharray="3 4"/>' +
    study.map((v,i)=>'<g class="hit" role="button" tabindex="0" data-point="'+i+'" aria-label="'+v.weight+'% SPY, '+pct(v[measure])+'" aria-pressed="'+(i===allocation)+'"><title>'+v.weight+'% SPY · '+pct(v[measure])+'</title>' +
      '<rect x="'+(x(i)-Math.min(23,(x1-x0)/9))+'" width="'+Math.min(46,(x1-x0)/4.5)+'" y="0" height="'+h+'" fill="transparent"/>' +
      (i===allocation ? '<circle cx="'+x(i)+'" cy="'+y(v[measure])+'" r="10" fill="'+color+'" opacity=".15"/>' : "") +
      '<circle class="outer-dot" cx="'+x(i)+'" cy="'+y(v[measure])+'" r="'+(i===allocation?4.8:3.2)+'" fill="'+(i===allocation?color:"#1c2519")+'" stroke="'+color+'" stroke-width="1.6"/>' +
      '<text x="'+x(i)+'" y="'+(h-5)+'" text-anchor="middle">'+v.weight+'%</text></g>').join("");
  if (focusedPoint !== undefined) plot.querySelector('[data-point="'+focusedPoint+'"]').focus({preventScroll:true});
}

function backtests() {
  return '<div class="card card-head" style="margin-bottom:14px"><div><h2>Trade memory</h2><p class="sub">Switch the filter used in the historical replay.</p></div>' +
    '<div class="seg" aria-label="Trade memory"><button data-memory="on" aria-pressed="'+(memory==="on")+'">Memory on</button><button data-memory="off" aria-pressed="'+(memory==="off")+'">Memory off</button></div></div>' +
    metrics() + '<div class="stack"><section class="card"><h2>Replay comparison</h2><p class="sub">50% SPY target · $50,000 initial capital · 0.05% slippage per fill</p>' +
    '<div class="table-wrap"><table><thead><tr><th scope="col">Run</th><th scope="col">Annualized return</th><th scope="col">Max drawdown</th><th scope="col">Final equity</th></tr></thead><tbody>' +
    Object.entries(replays).map(([mode,r])=>'<tr class="'+(mode===memory?"highlight":"inactive-replay")+'"><td>Memory '+mode+'</td><td>+'+r.annual+'</td><td>'+r.drawdown+'</td><td>'+r.equity+'</td></tr>').join("") +
    '</tbody></table></div></section><section class="card"><h2>Reading the results</h2>' +
    '<p class="note">Trade memory raised annualized return by 0.7 percentage points in this replay. The project describes that difference as within the noise of a single test period. The ETF universe was selected with hindsight, and actual fills, dividends and taxes can change outcomes.</p>' +
    '<p class="note">The <a class="inline-link" href="#overview">allocation study</a> covers 2016–2026. Its 50% SPY result comes from a different test window.</p>' +
    '<p class="note"><a class="inline-link" href="'+repository+'#backtest-results" target="_blank" rel="noopener">View the published backtest figures</a></p></section></div>';
}
const rules = [
  ["Core allocation","The bot targets 50% of account value in SPY. It rebalances when the allocation drifts more than five percentage points from target. The core holding has no trend exit or protective stop."],
  ["Candidate ranking","Each trading day, two minutes after the open, the bot ranks eligible symbols by their return over 252 trading days. Only the strongest 50% qualify for a new entry."],
  ["Entry signal","Price must close above the 200-day simple moving average. The previous close must have been below the lower 20-day Bollinger Band, followed by a close back above it."],
  ["Position sizing and stops","Each active trade risks 1% of strategy capital at its initial stop. Position size is limited to 20% of strategy capital and available cash. The initial stop is three times the 14-day average true range below entry."],
  ["Trend exit","The bot exits an active position when the 20-day EMA crosses below the 50-day EMA or the close falls below the 200-day simple moving average."],
  ["Trade memory","A losing trade starts a 20-day cooldown for that symbol. The bot can also skip an entry when the same setup has at least four losses, more losses than wins and a net loss. Exits are always allowed."]
];
function strategy() {
  return '<div class="stack"><div class="strategy-summary">'+[["50%","Core SPY target"],["252 days","Ranking lookback"],["1%","Risk per active trade"]].map(([n,l])=>'<div class="card"><b>'+n+'</b><span>'+l+'</span></div>').join("")+
    '</div><section class="card"><h2>Daily decision rules</h2>'+rules.map(([title,desc],i)=>'<details'+(i===0?" open":"")+'><summary>'+title+'</summary><p>'+desc+'</p></details>').join("")+
    '</section><p class="note"><a class="inline-link" href="'+repository+'/blob/main/config.toml" target="_blank" rel="noopener">View the strategy configuration</a></p></div>';
}
let watchQuery = "";
let returnTicker = "";
let returnScroll = 0;
function watch() {
  return '<section class="card"><div class="watch-controls"><h2>Configured symbols</h2><label class="search"><i>'+icon("search")+'</i><input id="search" type="search" placeholder="Find a ticker or name" aria-label="Search tickers, names or groups" autocomplete="off"></label></div><p class="sub" id="count" aria-live="polite"></p><div id="groups"></div></section>';
}
function filterWatchlist(query) {
  const needle = query.trim().toUpperCase();
  let total=0;
  const html = Object.entries(watchlist).map(([group,list])=>{
    const symbols = list.split(" ").filter(s=>s.includes(needle)||instrumentProfiles[s].name.toUpperCase().includes(needle)||instrumentProfiles[s].focus.toUpperCase().includes(needle)||group.toUpperCase().includes(needle));
    total+=symbols.length;
    if (!symbols.length) return "";
    return '<section class="watch-group"><h3>'+group+'</h3><div class="instrument-list">'+symbols.map(s=>'<a class="ticker-link" data-ticker="'+s+'" href="#watchlist/'+s+'"><b>'+s+'</b><span>'+instrumentProfiles[s].name+'</span></a>').join("")+'</div></section>';
  }).join("");
  document.getElementById("groups").innerHTML=html || '<p class="empty">No matching symbols. Try a ticker or group name.</p>';
  document.getElementById("count").textContent=total+" of 60 symbols";
}
function instrumentView(symbol) {
  const p = instrumentProfiles[symbol];
  const newsUrl = "https://finance.yahoo.com/quote/" + symbol + "/news/";
  return '<a class="back-link" href="#watchlist">Back to watchlist</a><section class="profile-intro"><div class="symbol-id">'+symbol+'</div><div><p class="eyebrow">'+p.kind+'</p><h1>'+p.name+'</h1><p class="head-sub">'+p.focus+'</p></div></section>'+
    '<div class="instrument-columns"><section class="card profile-copy"><h2>'+((p.kind==="Stock"||p.kind==="Depositary receipt")?"About the company":"What it holds")+'</h2><p>'+p.about+'</p><h3>Why it’s on the watchlist</h3><p>'+p.role+'</p><h3>What to watch</h3><p>'+p.drivers+'</p><a class="inline-link" target="_blank" rel="noopener noreferrer" href="'+p.reference+'">Full instrument profile</a></section>'+
    '<section class="card instrument-news" aria-labelledby="news-title"><div class="card-head"><h2 id="news-title">Recent news</h2><button type="button" class="refresh-btn" id="news-refresh">Refresh</button></div><p class="news-status" role="status" id="news-status"></p><ul class="news-list" id="news-list"></ul><a class="inline-link" target="_blank" rel="noopener noreferrer" href="'+newsUrl+'">More '+symbol+' headlines on Yahoo Finance</a></section></div><section class="card instrument-history" id="instrument-chart" aria-label="Historical market chart"></section>';
}
const landing = document.getElementById("landing");
const labHost = document.getElementById("lab-host");
const labFrame = document.getElementById("lab-frame");
window.addEventListener("message",event=>{
  if(event.source===labFrame.contentWindow && event.data==="signal-desk:home") location.hash="home";
});
const homeMain = document.getElementById("home-main");
const skipLink = document.querySelector(".skip");
const homeRoutes = new Set(["", "home", "method", "replays", "charts", "plan", "faq", "tour"]);
const scene = document.querySelector(".zoom-scene");
const mast = document.querySelector(".site-mast");
const stage = document.querySelector(".scene-stage");
const allocationImage = document.querySelector(".method-image");
const replayFigure = document.querySelector(".replay-figure");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let frame = 0;

function drawLandingMotion() {
  frame = 0;
  if (landing.hidden || reduceMotion.matches) return;
  const box = scene.getBoundingClientRect();
  // The hero scrolls with the document. Its distance past the mast controls the image.
  const progress = Math.max(0, Math.min(1, (mast.offsetHeight - box.top) / Math.max(1, stage.offsetHeight * .85)));
  const equityBox = replayFigure.getBoundingClientRect();
  // Start when the top enters the screen. Finish when both centres align.
  const fillDistance = (innerHeight + equityBox.height) / 2;
  const fill = Math.min(1, Math.max(0, (innerHeight - equityBox.top) / Math.max(1, fillDistance)));
  replayFigure.style.setProperty("--replay-fill", fill.toFixed(4));
  stage.style.setProperty("--terrain-scale", (1 + progress * (innerWidth < 760 ? .85 : 1.25)).toFixed(4));
  stage.style.setProperty("--terrain-x", (-5 * progress).toFixed(2) + "%");
  stage.style.setProperty("--terrain-y", (8 * progress).toFixed(2) + "%");
  stage.style.setProperty("--track-offset", (progress * 65).toFixed(1) + "%");
  const splitBox = allocationImage.getBoundingClientRect();
  const reveal = Math.min(1, Math.max(0, (innerHeight - splitBox.top) / (innerHeight + splitBox.height)));
  allocationImage.style.setProperty("--method-travel", (-5 * reveal).toFixed(2) + "%");
  allocationImage.style.setProperty("--split-scale", (1 + .58 * reveal).toFixed(4));
}
function queueLandingMotion() {
  if (!landing.hidden && !reduceMotion.matches && !frame) frame = requestAnimationFrame(drawLandingMotion);
}
window.addEventListener("scroll", queueLandingMotion, { passive: true });
window.addEventListener("resize", queueLandingMotion);
reduceMotion.addEventListener("change", queueLandingMotion);

function showReplayBars() {
  const container = document.getElementById("replay-bars");
  if (container.childElementCount) return;
  const numericEquity = run => Number(run.equity.replace(/[^0-9.]/g, ""));
  const largest = Math.max(...Object.values(replays).map(numericEquity));
  container.innerHTML = Object.entries(replays).map(([mode, run]) =>
    '<div class="replay-row"><p><span>Memory ' + mode + '</span><b>' + run.equity +
    '</b></p><div class="replay-track" aria-hidden="true"><i style="width:' +
    (numericEquity(run) / largest * 100) + '%"></i></div></div>'
  ).join("");
}
let releaseInstrumentChart;
function render(entering = true) {
  releaseInstrumentChart?.();
  releaseInstrumentChart = undefined;
  cancelAnimationFrame(metricFrame);
  observer?.disconnect();
  instrumentNews.stop();
  const [hash, rawSymbol] = location.hash.slice(1).split("/");
  const base = hash.toLowerCase();
  const isHome = homeRoutes.has(base);
  const isLab = base === "simulator";
  if(!labHost.hidden && !isLab) labFrame.contentWindow?.postMessage("signal-desk:pause","*");
  labHost.hidden = !isLab;
  skipLink.hidden = isLab;
  landing.hidden = !isHome;
  document.querySelector(".sidebar").hidden = isHome || isLab;
  document.querySelector(".shell").hidden = isHome || isLab;
  guidedPath.route(isHome ? base : null);
  if(isLab){
    if(!labFrame.hasAttribute("src") && !labFrame.hasAttribute("srcdoc")){
      const bundled=document.getElementById("lab-document");
      if(bundled) labFrame.srcdoc=bundled.content.textContent;
      else labFrame.src=labFrame.dataset.src;
    }
    document.title="TraderLab · Signal Desk";
    return;
  }
  skipLink.href = isHome ? "#home-main" : "#main-content";
  if (isHome) {
    document.title = base==="plan" ? "Your practice plan · Signal Desk" : "Signal Desk | SPY strategy research";
    showReplayBars();
    queueLandingMotion();
    return;
  }
  const route=Object.hasOwn(pages,base)?base:"overview";
  const candidate = (rawSymbol || "").toUpperCase();
  const symbol = route==="watchlist" && Object.hasOwn(instrumentProfiles,candidate) ? candidate : "";
  document.title=(symbol || pages[route][0])+" · Signal Desk";
  document.getElementById("crumb").textContent=symbol ? "Watchlist / "+symbol : pages[route][0];
  document.querySelectorAll("[data-route]").forEach(a=>{
    if(a.dataset.route===route) a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
  if(symbol){
    main.innerHTML=instrumentView(symbol);
    document.getElementById("news-refresh").onclick=()=>instrumentNews.load(symbol,true);
    releaseInstrumentChart = instrumentChart.mount(document.getElementById("instrument-chart"),symbol);
    instrumentNews.load(symbol);
    return;
  }
  main.innerHTML=header(route)+({overview,backtests,strategy,watchlist:watch,start:startPage}[route])();
  if (entering && (route === "overview" || route === "backtests")) animateMetrics(route === "backtests");
  if(route==="overview"){
    drawStudy();
    observer=new ResizeObserver(drawStudy);
    observer.observe(document.getElementById("plot"));
  }
  if(route==="watchlist"){
    document.getElementById("search").value=watchQuery;
    filterWatchlist(watchQuery);
  }
}
main.addEventListener("click",event=>{
  const ticker = event.target.closest("[data-ticker]");
  if(ticker){returnTicker=ticker.dataset.ticker;returnScroll=window.scrollY;}
  const button=event.target.closest("[data-memory],[data-measure],[data-point]");
  if (!button) return;
  if(button.dataset.memory){memory=button.dataset.memory;render(false);main.querySelector('[data-memory="'+memory+'"]').focus({preventScroll:true});}
  if(button.dataset.measure){measure=button.dataset.measure;drawStudy();}
  if(button.dataset.point!==undefined){
    allocation=Number(button.dataset.point);
    drawStudy();
    main.querySelector('[data-point="'+allocation+'"]').focus({preventScroll:true});
  }
});
main.addEventListener("keydown",event=>{
  const point=event.target.closest("[data-point]");
  if(!point || !["Enter"," ","ArrowLeft","ArrowRight"].includes(event.key)) return;
  event.preventDefault();
  const shift=event.key==="ArrowLeft"?-1:event.key==="ArrowRight"?1:0;
  allocation=Math.max(0,Math.min(study.length-1,Number(point.dataset.point)+shift));
  drawStudy();main.querySelector('[data-point="'+allocation+'"]').focus();
});
main.addEventListener("input",event=>{if(event.target.id==="search"){watchQuery=event.target.value;filterWatchlist(watchQuery);}});
skipLink.addEventListener("click",event=>{event.preventDefault();(landing.hidden ? main : homeMain).focus();});
window.addEventListener("hashchange",()=>{
  render();
  if(!labHost.hidden){labFrame.focus();window.scrollTo(0,0);return;}
  if (!landing.hidden) {
    const section = document.getElementById(location.hash.slice(1));
    if (section && section.matches(".method-section,.results-section,.market-section,.desk-faq,.desk-tour")) {
      section.focus({preventScroll:true});
      section.scrollIntoView();
    } else {
      homeMain.focus({preventScroll:true});
      window.scrollTo(0,0);
    }
    return;
  }
  if(location.hash==="#watchlist" && returnTicker){
    const link=main.querySelector('[data-ticker="'+returnTicker+'"]');
    returnTicker="";
    if(link){link.focus({preventScroll:true});window.scrollTo(0,returnScroll);return;}
  }
  main.focus({preventScroll:true});window.scrollTo(0,0);
});
render();
