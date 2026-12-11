"use strict";

(() => {
  const board = document.getElementById("stock-board");
  if (!board) return;
  const plot = document.getElementById("stock-plot");
  const slider = document.getElementById("stock-week");
  const dateOutput = document.getElementById("stock-date");
  const selectors = board.querySelector(".market-instruments");
  const amounts = board.querySelectorAll("[data-value]");
  const readingDate = document.getElementById("reading-date");
  const readingPrice = document.getElementById("reading-price");
  const readingVolume = document.getElementById("reading-volume");
  const profileLink = document.getElementById("reading-profile");
  const names = {BA:"Boeing", KO:"Coca-Cola", MSFT:"Microsoft"};
  const money = new Intl.NumberFormat("en-US", {style:"currency", currency:"USD"});
  const shares = new Intl.NumberFormat("en-US");
  const millions = new Intl.NumberFormat("en-GB", {maximumFractionDigits:1});
  const percentage = new Intl.NumberFormat("en-GB", {style:"percent", maximumFractionDigits:1});
  const calendar = new Intl.DateTimeFormat("en-GB", {timeZone:"UTC", day:"numeric", month:"short", year:"numeric"});
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const rowsFor = symbol => marketChartData.series[symbol];
  let ticker = "BA", view = "candles", selected = rowsFor(ticker).length - 1;
  let coordinates;

  function sparkline(rows) {
    const closes = rows.map(row => row[4]);
    const low = Math.min(...closes), span = Math.max(...closes) - low || 1;
    const points = closes.map((value,i) => (2 + i*74/(rows.length-1)).toFixed(1)+","+(24-(value-low)*21/span).toFixed(1));
    return '<svg viewBox="0 0 78 27" aria-hidden="true"><polyline points="'+points.join(" ")+'"/></svg>';
  }
  for (const [symbol,name] of Object.entries(names)) {
    const button = document.createElement("button");
    const rows = rowsFor(symbol);
    button.type = "button";
    button.dataset.symbol = symbol;
    button.className = rows.at(-1)[4] >= rows[0][4] ? "rising" : "falling";
    button.innerHTML = '<span><b>'+symbol+'</b><small>'+name+'</small></span>'+sparkline(rows);
    selectors.append(button);
  }

  function readWeek(index) {
    const rows = rowsFor(ticker);
    selected = Math.min(rows.length-1, Math.max(0,index));
    const [day,open,high,low,close,volume] = rows[selected];
    board.dataset.direction = close>=open ? "up" : "down";
    const label = calendar.format(new Date(day+"T00:00:00Z"));
    slider.value = String(selected);
    slider.setAttribute("aria-valuetext", label+" · close "+money.format(close)+", "+shares.format(volume)+" shares");
    dateOutput.textContent = label;
    readingDate.textContent = "Week ending "+label;
    const previous = rows[selected-1];
    const volumeText = millions.format(volume/1e6)+" million shares traded";
    if (previous) {
      const priorClose = previous[4], priorVolume = previous[5];
      const priceChange = percentage.format(Math.abs(close-priorClose)/priorClose);
      const volumeChange = percentage.format(Math.abs(volume-priorVolume)/priorVolume);
      const priceMove = close === priorClose ? "level with" : (close > priorClose ? "up " : "down ")+priceChange+" from";
      const volumeMove = volume === priorVolume ? "the same as the week before" : volumeChange+(volume > priorVolume ? " more" : " fewer")+" than the week before";
      readingPrice.textContent = names[ticker]+" closed at "+money.format(close)+", "+priceMove+" the previous week’s "+money.format(priorClose)+".";
      readingVolume.textContent = volumeText+", "+volumeMove+".";
    } else {
      readingPrice.textContent = names[ticker]+" opened the first week at "+money.format(open)+" and closed at "+money.format(close)+".";
      readingVolume.textContent = volumeText+". Select the following week to compare.";
    }
    const values = {open:money.format(open),high:money.format(high),low:money.format(low),close:money.format(close),volume:shares.format(volume)};
    for (const cell of amounts) cell.textContent = values[cell.dataset.value];
    if (!coordinates) return;
    const x = coordinates.x(selected), y = coordinates.y(close);
    const cross = plot.querySelector(".plot-cross"), point = plot.querySelector(".plot-point");
    cross.setAttribute("x1", x); cross.setAttribute("x2", x);
    point.setAttribute("cx", x); point.setAttribute("cy", y);
  }

  function draw() {
    const width = Math.floor(plot.getBoundingClientRect().width);
    if (width < 1) return;
    const rows = rowsFor(ticker);
    const left = 9, right = width < 430 ? 54 : 66, end = width-right;
    const top = 27, bottom = width < 500 ? 165 : 203, volTop = bottom+39, volBottom = volTop+48, height = volBottom+29;
    const low = Math.min(...rows.map(r=>r[3])), high = Math.max(...rows.map(r=>r[2]));
    const rough = (high-low)/4 || 1, magnitude = 10**Math.floor(Math.log10(rough));
    const step = magnitude*([1,2,2.5,5,10].find(n=>n>=rough/magnitude) || 10);
    const floor = Math.floor(low/step)*step, ceil = Math.ceil(high/step)*step;
    const stride = (end-left)/rows.length;
    const x = i => left+(i+.5)*stride, y = price => bottom-(price-floor)*(bottom-top)/(ceil-floor);
    coordinates = {x,y,left,stride,width};
    const maxVol = Math.max(...rows.map(row=>row[5]));
    const tickWidth = Math.max(2, Math.min(16,stride*.53));
    const label = (x,y,text,anchor="start") => '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+text+'</text>';
    const rule = pos => '<line class="plot-grid" x1="'+left+'" y1="'+pos+'" x2="'+end+'" y2="'+pos+'"/>';
    const shapes = [label(left,13,"PRICE · USD")];
    for (let tick=floor; tick<=ceil+step/100; tick+=step) {
      shapes.push(rule(y(tick)),label(end+9,y(tick)+4,Number(tick.toFixed(2))));
    }
    shapes.push(label(left,volTop-8,"VOLUME · SHARES"), rule(volBottom),label(end+9,volTop+5,(maxVol/1e6).toFixed(1)+"M"), label(end+9,volBottom,"0"));
    let previousMonth = "";
    for (const [i,[day,open,barHigh,barLow,close,volume]] of rows.entries()) {
      const center = x(i), colour = close>=open ? "up" : "down";
      if (day.slice(0,7)!==previousMonth) {
        previousMonth=day.slice(0,7);
        shapes.push(label(center, height-7, months[Number(day.slice(5,7))-1], i===0?"start":"middle"));
      }
      if (view==="candles") {
        const candleY=Math.min(y(open),y(close)), candleHeight=Math.max(1.4,Math.abs(y(open)-y(close)));
        shapes.push('<g class="candle '+colour+'"><line x1="'+center+'" x2="'+center+'" y1="'+y(barHigh)+'" y2="'+y(barLow)+'"/><rect x="'+(center-tickWidth/2)+'" y="'+candleY+'" width="'+tickWidth+'" height="'+candleHeight+'"/></g>');
      }
      const barHeight=volume/maxVol*(volBottom-volTop);
      shapes.push('<rect class="vol '+colour+'" x="'+(center-tickWidth/2)+'" y="'+(volBottom-barHeight)+'" width="'+tickWidth+'" height="'+barHeight+'"/>');
    }
    if (view==="line") shapes.push('<polyline class="close-line" points="'+rows.map((row,i)=>x(i)+","+y(row[4])).join(" ")+'"/>');
    shapes.push('<line class="plot-cross" y1="'+top+'" y2="'+volBottom+'"/><circle class="plot-point" r="3.8"/>');
    plot.innerHTML='<svg viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+names[ticker]+' weekly '+(view==="line"?"closing prices":"candlesticks")+' and trading volume. Use Inspect week below for exact values.">'+shapes.join("")+'</svg>';
    readWeek(selected);
  }
  function selectChart() {
    for (const button of selectors.querySelectorAll("button")) button.setAttribute("aria-pressed",String(button.dataset.symbol===ticker));
    for (const button of board.querySelectorAll("[data-view]")) button.setAttribute("aria-pressed",String(button.dataset.view===view));
    document.getElementById("stock-name").textContent = names[ticker]+" ("+ticker+")";
    profileLink.href = "#watchlist/"+ticker;
    profileLink.textContent = "Explore "+names[ticker]+" in the watchlist";
    slider.max = String(rowsFor(ticker).length-1);
    draw();
  }
  board.addEventListener("click",event=>{
    const button=event.target.closest("button");
    if (!button) return;
    if (button.dataset.symbol) ticker=button.dataset.symbol;
    else if (button.dataset.view) view=button.dataset.view;
    else return;
    selectChart();
  });
  function inspectPointer(event) {
    if (!coordinates) return;
    const bounds = plot.getBoundingClientRect();
    const px = (event.clientX-bounds.left)*coordinates.width/bounds.width;
    readWeek(Math.floor((px-coordinates.left)/coordinates.stride));
  }
  plot.addEventListener("pointermove",event=>{if (event.pointerType==="mouse") inspectPointer(event);});
  plot.addEventListener("pointerdown",inspectPointer);
  slider.addEventListener("input",()=>readWeek(Number(slider.value)));
  const sizeObserver = new ResizeObserver(draw);
  sizeObserver.observe(plot);
  selectChart();
})();
