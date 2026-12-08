"use strict";

const instrumentChart = (() => {
  const zone = "America/New_York";
  const time = new Intl.DateTimeFormat("en-GB", {timeZone:zone, hour:"2-digit", minute:"2-digit"});
  const day = new Intl.DateTimeFormat("en-GB", {timeZone:zone, day:"numeric", month:"short", year:"numeric"});
  const shortDay = new Intl.DateTimeFormat("en-GB", {timeZone:zone, day:"numeric", month:"short"});
  const price = new Intl.NumberFormat("en-US", {minimumFractionDigits:2, maximumFractionDigits:2});
  const at = t => new Date(t * 1000);

  function hourly(bars) {
    const result = [];
    for (const bar of bars) {
      const [hour,minute] = time.format(at(bar[0])).split(":").map(Number);
      const start = bar[0] - ((hour*60 + minute - 570) % 60) * 60;
      const last = result[result.length-1];
      if (!last || last[0] !== start) {
        result.push([start,...bar.slice(1)]);
      } else {
        last[2] = Math.max(last[2],bar[2]);
        last[3] = Math.min(last[3],bar[3]);
        last[4] = bar[4];
        last[5] += bar[5];
      }
    }
    return result;
  }

  const definitions = {
    "1D": ["15m","1m","2m","5m","30m","1h"],
    "5D": ["15m","5m","30m","1h","1d"],
    "1M": ["1d","1wk"], "3M": ["1d","1wk"], "6M": ["1d","1wk","1mo"],
    YTD: ["1d","1wk","1mo"], "1Y": ["1d","1wk","1mo"],
    "2Y": ["1wk","1d","1mo"], "5Y": ["1wk","1mo"], "10Y": ["1mo","1wk"], Max: ["1mo"]
  };
  const names = {"1m":"1 minute","2m":"2 minutes","5m":"5 minutes","15m":"15 minutes","30m":"30 minutes","1h":"1 hour","1d":"1 day","1wk":"1 week","1mo":"1 month"};
  const intraday = id => id.endsWith("m") || id === "1h";
  const iso = t => at(t).toISOString().slice(0,10);

  function rangeStart(range,end) {
    const date = at(end);
    date.setUTCHours(0,0,0,0);
    if (range === "Max") return -Infinity;
    if (range === "YTD") return Date.UTC(date.getUTCFullYear(),0,1)/1000;
    const months = parseInt(range,10)*(range.endsWith("Y")?12:1);
    const dayOfMonth = date.getUTCDate();
    date.setUTCDate(1);
    date.setUTCMonth(date.getUTCMonth()-months);
    const lastDay = new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
    date.setUTCDate(Math.min(dayOfMonth,lastDay));
    return date.getTime()/1000;
  }

  function intradayGroups(rows,minutes) {
    if (minutes===60) return hourly(rows);
    const result=[];
    for(const row of rows){
      const start=Math.floor(row[0]/(minutes*60))*minutes*60;
      const last=result.at(-1);
      if(!last || last[0]!==start) result.push([start,...row.slice(1)]);
      else {
        last[2]=Math.max(last[2],row[2]); last[3]=Math.min(last[3],row[3]);
        last[4]=row[4]; last[5]+=row[5];
      }
    }
    return result;
  }

  function selectRange(data, range, interval, intradayBars) {
    let rows;
    if(interval==="15m") rows=intradayBars;
    else if(interval==="2m") rows=intradayGroups(data["1m"],2);
    else if(interval==="30m" || interval==="1h") rows=intradayGroups(intradayBars,interval==="30m"?30:60);
    else rows=data[interval];
    if(range==="1D" || range==="5D") {
      const sessions=[...new Set(intradayBars.map(row=>iso(row[0])))];
      const first=sessions.slice(range==="1D"?-1:-5)[0];
      return rows.filter(row=>iso(row[0])>=first);
    }
    const cutoff=rangeStart(range,intradayBars.at(-1)[0]);
    return rows.filter(row=>row[0]>=cutoff);
  }

  function mount(container, symbol) {
    const history = instrumentBars[symbol];
    const controller = new AbortController();
    let data={}, ready=false, range="1D", interval="15m";
    container.innerHTML = '<div class="history-head"><div><h2>Price and volume</h2><p class="sub" data-caption></p></div>'+
      '<div class="history-controls"><label>Candle interval<select aria-label="Candle interval"></select></label></div></div>'+
      '<div class="history-ranges" role="group" aria-label="Chart date range">'+Object.keys(definitions).map(r=>'<button type="button" data-range="'+r+'">'+r+'</button>').join("")+'</div>'+
      '<p class="history-status" role="status"></p>'+
      '<svg class="instrument-plot" role="img"></svg><label class="history-inspect">Inspect bar<input type="range" min="0" step="1"><output></output></label>'+
      '<dl class="history-values"></dl><div class="history-source"><span>New York time � Regular session � Historical snapshot</span>'+
      '<a class="inline-link" target="_blank" rel="noopener noreferrer" href="https://finance.yahoo.com/quote/'+symbol+'/history/">Yahoo Finance history</a></div>';
    const find = s => container.querySelector(s);
    const svg = find("svg"), slider = find("input"), count = find("select");
    const buttons = Array.from(container.querySelectorAll("[data-range]"));
    let shown = [], centres = [];
    const stamp = t => intraday(interval) ? day.format(at(t))+" � "+time.format(at(t))+" ET" : day.format(at(t));

    function inspect(index) {
      const [t,o,h,l,c,v] = shown[index];
      const label = stamp(t);
      slider.value = index;
      slider.setAttribute("aria-valuetext",label);
      find("output").textContent = label;
      find("dl").innerHTML = [["Open",o],["High",h],["Low",l],["Close",c],["Volume",v]].map(([name,value]) =>
        "<div><dt>"+name+"</dt><dd>"+(name==="Volume"?v.toLocaleString("en-US"):"$"+price.format(value))+"</dd></div>").join("");
      const mark = svg.querySelector("[data-marker]");
      mark.setAttribute("x1",centres[index]);
      mark.setAttribute("x2",centres[index]);
    }

    function draw() {
      shown = selectRange(data,range,interval,history);
      buttons.forEach(button=>{
        button.disabled=!ready && !["1D","5D"].includes(button.dataset.range);
        button.setAttribute("aria-pressed",String(button.dataset.range===range));
      });
      const options=ready?definitions[range]:["15m","30m","1h"];
      count.innerHTML=options.map(id=>'<option value="'+id+'">'+names[id]+'</option>').join("");
      count.value=interval;
      const first = shown[0], lastSession=history.at(-1)[0];
      const start=iso(first[0])===iso(lastSession)?"":day.format(at(first[0]))+" - ";
      const period=intraday(interval)?"":interval==="1d"?"": " � Dates mark the first trading session in each candle";
      find("[data-caption]").textContent=symbol+" � USD � "+start+day.format(at(lastSession))+" � "+shown.length+" candles"+period;
      const width = Math.max(280,Math.round(svg.getBoundingClientRect().width));
      const right = width-58, left = 5, top = 14, bottom = 148;
      const min = Math.min(...shown.map(b=>b[3])), max = Math.max(...shown.map(b=>b[2]));
      const pad = Math.max((max-min)*.08,.01), floor = min-pad, ceiling = max+pad;
      const y = value => bottom-(value-floor)/(ceiling-floor)*(bottom-top);
      const step = (right-left)/shown.length, body = Math.max(1,Math.min(14,step*.64));
      const peak = Math.max(1,...shown.map(b=>b[5]));
      centres = shown.map((_,i)=>left+(i+.5)*step);
      svg.setAttribute("viewBox","0 0 "+width+" 238");
      svg.setAttribute("aria-label",symbol+" "+names[interval]+" candlesticks and volume for "+shown.length+" bars. Inspect a bar below for exact values.");
      const grid = [0,.5,1].map(f => {
        const value = ceiling-f*(ceiling-floor), p=y(value);
        return '<path class="history-grid" d="M'+left+' '+p+'H'+right+'"/><text x="'+(right+5)+'" y="'+(p+4)+'">'+price.format(value)+'</text>';
      }).join("");
      const candles = shown.map(([t,o,h,l,c,v],i) => {
        const x=centres[i], colour=c>=o?"var(--lime)":"#ff823d", height=v/peak*34;
        return '<g fill="'+colour+'"><title>'+stamp(t)+' � Close $'+price.format(c)+'</title>'+
          '<path stroke="'+colour+'" d="M'+x+' '+y(h)+'V'+y(l)+'"/><rect x="'+(x-body/2)+'" y="'+Math.min(y(o),y(c))+'" width="'+body+'" height="'+Math.max(1,Math.abs(y(o)-y(c)))+'"/>'+
          '<rect opacity=".65" x="'+(x-body/2)+'" y="'+(208-height)+'" width="'+body+'" height="'+height+'"/></g>';
      }).join("");
      const tickCount=Math.min(shown.length,width>650?5:width>420?3:2);
      const ticks=Array.from({length:tickCount},(_,k)=>{
        const i=Math.round(k*(shown.length-1)/Math.max(1,tickCount-1)), date=at(shown[i][0]);
        const anchor=k===0?"start":k===tickCount-1?"end":"middle";
        const label=intraday(interval)?(range==="1D"?time.format(date):shortDay.format(date)+" "+time.format(date)):day.format(date);
        return '<text text-anchor="'+anchor+'" x="'+centres[i]+'" y="231">'+label+'</text>';
      }).join("");
      svg.innerHTML = grid+candles+'<text x="'+left+'" y="169">Volume � shares</text>'+ticks+'<line data-marker y1="12" y2="210" stroke="currentColor" stroke-dasharray="2 4" opacity=".65"/>';
      slider.max=shown.length-1;
      inspect(shown.length-1);
    }
    buttons.forEach(button=>{button.onclick=()=>{
      range=button.dataset.range;
      interval=ready?definitions[range][0]:"15m";
      draw();
    };});
    count.onchange=()=>{interval=count.value;draw();};
    slider.oninput=()=>inspect(Number(slider.value));
    function inspectPointer(event) {
      const x=event.clientX-svg.getBoundingClientRect().left;
      const step=centres[1]-centres[0];
      const index=step?Math.round((x-centres[0])/step):0;
      inspect(Math.max(0,Math.min(shown.length-1,index)));
    }
    svg.onpointerdown=inspectPointer;
    svg.onpointermove=event=>{if(event.pointerType==="mouse") inspectPointer(event);};
    draw();
    let lastWidth = svg.clientWidth;
    const observer = new ResizeObserver(()=>{
      if (!container.isConnected) {observer.disconnect();return;}
      if (svg.clientWidth!==lastWidth) {lastWidth=svg.clientWidth;draw();}
    });
    observer.observe(svg);
    const status=find(".history-status");
    async function loadHistory() {
      status.textContent="Loading additional price history.";
      try {
        if(typeof bundledHistory!=="undefined") data=bundledHistory[symbol];
        else {
          const response=await fetch("history/"+symbol+".json",{signal:controller.signal});
          if(!response.ok) throw new Error("Price history unavailable");
          data=await response.json();
        }
        if(controller.signal.aborted) return;
        if(!["1d","1wk","1mo","1m","5m"].every(key=>Array.isArray(data[key]) && data[key].length)) throw new Error("Incomplete price history");
        ready=true;
        status.textContent="";
        draw();
      } catch(error) {
        if(controller.signal.aborted) return;
        status.textContent="Longer history could not load. The five-session snapshot is available. ";
        const retry=document.createElement("button");
        retry.type="button"; retry.textContent="Retry"; retry.onclick=loadHistory; status.append(retry);
      }
    }
    loadHistory();
    return ()=>{controller.abort();observer.disconnect();};
  }
  return {mount,hourly,selectRange,definitions};
})();

