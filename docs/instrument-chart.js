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

  function mount(container, symbol) {
    const history = instrumentBars[symbol];
    const intervals = {15:history, 60:hourly(history)};
    container.innerHTML = '<div class="history-head"><div><h2>Price and volume</h2><p class="sub" data-caption></p></div>'+
      '<div class="history-controls"><fieldset><legend>Bar interval</legend><button type="button" data-interval="15">15 min</button><button type="button" data-interval="60">1 hour</button></fieldset>'+
      '<label>Bars shown<select><option>12</option><option selected>24</option><option>48</option></select></label></div></div>'+
      '<svg class="instrument-plot" role="img"></svg><label class="history-inspect">Inspect bar<input type="range" min="0" step="1"><output></output></label>'+
      '<dl class="history-values"></dl><div class="history-source"><span>New York time · Regular session · Historical snapshot</span>'+
      '<a class="inline-link" target="_blank" rel="noopener noreferrer" href="https://finance.yahoo.com/quote/'+symbol+'/history/">Yahoo Finance history</a></div>';
    const find = s => container.querySelector(s);
    const svg = find("svg"), slider = find("input"), count = find("select");
    const buttons = Array.from(container.querySelectorAll("[data-interval]"));
    let interval = 15, shown = [], centres = [];

    function inspect(index) {
      const [t,o,h,l,c,v] = shown[index];
      const label = day.format(at(t)) + " · " + time.format(at(t)) + " ET";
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
      const available = intervals[interval];
      Array.from(count.options).forEach(option => {option.disabled = Number(option.value)>available.length;});
      if (count.selectedOptions[0].disabled) count.value = "24";
      shown = available.slice(-Number(count.value));
      buttons.forEach(button => button.setAttribute("aria-pressed",String(Number(button.dataset.interval)===interval)));
      const first = shown[0], last = shown[shown.length-1];
      find("[data-caption]").textContent = symbol+" · USD · "+shortDay.format(at(first[0]))+" – "+day.format(at(last[0]))+
        (interval===60?" · Hourly from 09:30 ET. The closing bar spans 30 minutes.":" · Each candle covers 15 minutes.");
      const width = Math.max(280,Math.round(svg.getBoundingClientRect().width));
      const right = width-58, left = 5, top = 14, bottom = 148;
      const min = Math.min(...shown.map(b=>b[3])), max = Math.max(...shown.map(b=>b[2]));
      const pad = Math.max((max-min)*.08,.01), floor = min-pad, ceiling = max+pad;
      const y = value => bottom-(value-floor)/(ceiling-floor)*(bottom-top);
      const step = (right-left)/shown.length, body = Math.max(1,Math.min(14,step*.64));
      const peak = Math.max(1,...shown.map(b=>b[5]));
      centres = shown.map((_,i)=>left+(i+.5)*step);
      svg.setAttribute("viewBox","0 0 "+width+" 238");
      svg.setAttribute("aria-label",symbol+" "+interval+"-minute candlesticks and volume for "+shown.length+" bars. Inspect a bar below for exact values.");
      const grid = [0,.5,1].map(f => {
        const value = ceiling-f*(ceiling-floor), p=y(value);
        return '<path class="history-grid" d="M'+left+' '+p+'H'+right+'"/><text x="'+(right+5)+'" y="'+(p+4)+'">'+price.format(value)+'</text>';
      }).join("");
      const candles = shown.map(([t,o,h,l,c,v],i) => {
        const x=centres[i], colour=c>=o?"var(--lime)":"#ff823d", height=v/peak*34;
        return '<g fill="'+colour+'"><title>'+day.format(at(t))+' '+time.format(at(t))+' ET · Close $'+price.format(c)+'</title>'+
          '<path stroke="'+colour+'" d="M'+x+' '+y(h)+'V'+y(l)+'"/><rect x="'+(x-body/2)+'" y="'+Math.min(y(o),y(c))+'" width="'+body+'" height="'+Math.max(1,Math.abs(y(o)-y(c)))+'"/>'+
          '<rect opacity=".65" x="'+(x-body/2)+'" y="'+(208-height)+'" width="'+body+'" height="'+height+'"/></g>';
      }).join("");
      const ticks = [0,shown.length-1].map((i,k)=>'<text text-anchor="'+(k?"end":"start")+'" x="'+(k?right:left)+'" y="231">'+shortDay.format(at(shown[i][0]))+' '+time.format(at(shown[i][0]))+'</text>').join("");
      svg.innerHTML = grid+candles+'<text x="'+left+'" y="169">Volume · shares</text>'+ticks+'<line data-marker y1="12" y2="210" stroke="currentColor" stroke-dasharray="2 4" opacity=".65"/>';
      slider.max=shown.length-1;
      inspect(shown.length-1);
    }
    buttons.forEach(button=>{button.onclick=()=>{interval=Number(button.dataset.interval);draw();};});
    count.onchange=draw;
    slider.oninput=()=>inspect(Number(slider.value));
    svg.onpointerdown=event=>{
      const x=event.clientX-svg.getBoundingClientRect().left;
      const i=centres.reduce((nearest,c,index)=>Math.abs(c-x)<Math.abs(centres[nearest]-x)?index:nearest,0);
      inspect(i);
    };
    draw();
    let lastWidth = svg.clientWidth;
    const observer = new ResizeObserver(()=>{
      if (!container.isConnected) {observer.disconnect();return;}
      if (svg.clientWidth!==lastWidth) {lastWidth=svg.clientWidth;draw();}
    });
    observer.observe(svg);
    return ()=>observer.disconnect();
  }
  return {mount,hourly};
})();

