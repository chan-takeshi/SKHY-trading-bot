
'use strict';
const STOCKS=[{id:'GOOGL',name:'Alphabet',sector:'Technology',start:140,vol:.0024,beta:1.25,liq:26000,color:'#29b6e5',desc:'AI-enabled advertising innovation, strong growth expectations and substantial R&D. Sensitive to rates and revisions in growth forecasts.'},{id:'NKE',name:'Nike',sector:'Consumer cyclical',start:110,vol:.003,beta:1.45,liq:14000,color:'#f7b955',desc:'Weak consumer demand in the US and China. New-market expansion is an opportunity, but cyclical demand and margins are vulnerable.'},{id:'KO',name:'Coca-Cola',sector:'Consumer defensive',start:61,vol:.0014,beta:.45,liq:27000,color:'#5de0a2',desc:'Defensive demand and strong distribution, with input-cost pressures offsetting organic sales growth.'},{id:'BA',name:'Boeing',sector:'Industrial',start:186,vol:.0037,beta:1.6,liq:12000,color:'#ba9afb',desc:'Large government and military order book, with production delays, workforce constraints and execution risks.'},{id:'PFE',name:'Pfizer',sector:'Healthcare',start:34,vol:.0021,beta:.75,liq:24000,color:'#f084a8',desc:'Healthcare less correlated with economic cycles; market is speculating about strategic acquisition activity.'}];
const CLIENTS=[{id:'alpha',name:'Northstar Growth AM',style:'growth',urgency:.53,priceSense:.66,preferred:['GOOGL','NKE']},{id:'ridge',name:'Ridgeway Macro Fund',style:'macro',urgency:.81,priceSense:.38,preferred:['BA','NKE','GOOGL']},{id:'harbor',name:'Harbour Pension Trust',style:'defensive',urgency:.28,priceSense:.92,preferred:['KO','PFE']},{id:'orion',name:'Orion Event Driven',style:'event',urgency:.72,priceSense:.5,preferred:['PFE','BA']},{id:'meridian',name:'Meridian Quant Partners',style:'quant',urgency:.52,priceSense:.75,preferred:['GOOGL','KO','PFE']}];
const NEWS=[
{t:50,ticker:'MACRO',headline:'Consumer confidence unexpectedly contracts; discretionary spending outlook weakens',shock:-.006,detail:'Growth-sensitive sectors face a negative demand shock.'},
{t:135,ticker:'GOOGL',headline:'Alphabet reports advertising momentum above consensus forecasts',shock:.021,detail:'Positive earnings revisions support technology valuations.'},
{t:255,ticker:'NKE',headline:'Nike warns of inventory pressure and deeper discounting in North America',shock:-.027,detail:'Margin compression and soft demand surprise the market.'},
{t:375,ticker:'MACRO',headline:'Core inflation surprises to the upside; bond yields rise sharply',shock:-.012,detail:'Higher discount rates weigh more on growth equities.'},
{t:490,ticker:'KO',headline:'Coca-Cola reports resilient volumes despite rising input costs',shock:.014,detail:'Defensive earnings reduce recession sensitivity.'},
{t:610,ticker:'BA',headline:'Boeing supplier disruption threatens delivery schedules',shock:-.038,detail:'Delivery delays raise cash-flow and working-capital concerns.'},
{t:735,ticker:'PFE',headline:'Pfizer reportedly evaluating a strategic acquisition; deal terms unclear',shock:.027,detail:'Rumour increases upside potential but event uncertainty persists.'},
{t:870,ticker:'MACRO',headline:'Federal Reserve signals greater flexibility on future rate cuts',shock:.011,detail:'Lower forward rates provide relief for long-duration equities.'},
{t:1010,ticker:'BA',headline:'Boeing announces a new defence contract and updated delivery targets',shock:.022,detail:'Contracts support backlog; investors debate execution capacity.'},
{t:1160,ticker:'GOOGL',headline:'Competition authority opens review of digital-ad market practices',shock:-.028,detail:'Regulatory risk increases the discount applied to future earnings.'},
{t:1320,ticker:'NKE',headline:'Nike shares rebound following better-than-feared Asia sales update',shock:.018,detail:'Improved demand outlook drives a relief rally.'},
{t:1470,ticker:'MACRO',headline:'US labour market softens more than expected; recession fears rise',shock:-.016,detail:'A risk-off shock hits cyclical and highly levered businesses.'},
{t:1650,ticker:'PFE',headline:'Pfizer acquisition talks stall; investors reassess deal probability',shock:-.022,detail:'Event-driven premium partially reverses.'}];
let s,uiPage='buy',selected='GOOGL',selectedRFQ=null,selectedSell='GOOGL',timer=null,lastReal=0,renderClock=0,seedBase=2026;
const $=id=>document.getElementById(id),n=(v,d=2)=>Number(v||0).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}),money=(v,d=0)=>'$'+n(v,d),signed=(v,d=2)=>(v>=0?'+':'−')+n(Math.abs(v),d),pct=(v)=>signed(v*100,2)+'%',cl=(v)=>v>=0?'positive':'negative',limit=(x,a,b)=>Math.max(a,Math.min(b,x));
function seeded(seed, savedState) {
  let state=Number.isInteger(savedState)?savedState>>>0:((seed>>>0)||1);
  function next(){
    state=(state+0x6D2B79F5)>>>0;
    let t=Math.imul(state^(state>>>15),1|state);
    t^=t+Math.imul(t^(t>>>7),61|t);
    return ((t^(t>>>14))>>>0)/4294967296;
  }
  next.state=()=>state;
  return next;
}
let random=seeded(2026);const rand=()=>random(),choice=a=>a[Math.floor(rand()*a.length)],gauss=()=>Math.sqrt(-2*Math.log(Math.max(1e-8,rand())))*Math.cos(2*Math.PI*rand());
function mkState(){const stocks=Object.fromEntries(STOCKS.map(x=>[x.id,{...x,price:x.start,history:[x.start],change:0,impact:0,volume:0,lastNews:0}]));return {t:0,run:false,done:false,stocks,buy:{cash:20000000,pos:Object.fromEntries(STOCKS.map(x=>[x.id,{qty:0,cost:0}])),fees:0,realized:0,trades:0,peak:20000000,maxDD:0,equity:[20000000],bench:[20000000],startBase:20000000,violations:0,thesis:{}},bank:{cash:0,pos:Object.fromEntries(STOCKS.map(x=>[x.id,{qty:0,cost:0}])),fees:0,comm:0,realized:0,trades:0,rfqTotal:0,quotes:0,fills:0,rejects:0,impactCost:0,peak:0,maxDD:0,nav:[0],hedgeJobs:[]},rfqs:[],activeQuote:null,quotes:[],messages:[],news:[],log:[],trades:[],relationships:Object.fromEntries(CLIENTS.map(x=>[x.id,55])),lastRfq:0,lastTick:0,failed:0};}
function log(msg,type='info'){s.log.unshift({t:s.t,msg,type});s.log=s.log.slice(0,150);}
function toast(msg){const el=$('toast');el.textContent=msg;el.style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display='none',3800);}
function reset(){clearInterval(timer);timer=null;seedBase=Number($('seed').value)||2026;random=seeded(seedBase);s=mkState();selected='GOOGL';selectedSell='GOOGL';selectedRFQ=null;s.scenarioVersion=1;if(typeof journalStart==="function")journalStart();s.decisionTape={buy:newTape(),sell:newTape()};s.news=[{t:0,ticker:'MACRO',headline:buildScenario(seedBase).opening,detail:'Fictional opening brief.'},{t:0,ticker:'MACRO',headline:'Five-stock market opens for trading',detail:'Scheduled headlines appear as the session progresses.'}];log('Simulation initialised. The market is paused. Press Start to begin.');log('Buy side funded with $20m. Sales desk starts flat with no inventory.');$('toggle').textContent='▶ Start';$('buyQuoteBox').classList.add('hidden');$('quoteResult').textContent='Choose an RFQ, quote competitive bid/ask prices, and manage the position you acquire.';populateSelectors();spawnRFQ();updateUI();}
function stock(id){return s.stocks[id]}
function mid(id){return stock(id).price}
function spreads(id){let st=stock(id),difficulty=$('difficulty').value||'normal',mult=difficulty==='hard'?1.4:difficulty==='easy'?.8:1;let bps=(id==='BA'?18:id==='NKE'?15:id==='GOOGL'?11:9)*mult;let spread=st.price*bps/10000;return {bid:st.price-spread/2,ask:st.price+spread/2,spread};}
function navBuy(){return s.buy.cash+STOCKS.reduce((a,k)=>a+s.buy.pos[k.id].qty*mid(k.id),0)}
function navBank(){return s.bank.cash+STOCKS.reduce((a,k)=>a+s.bank.pos[k.id].qty*mid(k.id),0)}
function grossBank(){return STOCKS.reduce((a,k)=>a+Math.abs(s.bank.pos[k.id].qty*mid(k.id)),0)}
function bench(){return 20000000*STOCKS.reduce((a,k)=>a+mid(k.id)/k.start,0)/STOCKS.length}
function mark(){const b=navBuy(),bank=navBank();s.buy.peak=Math.max(s.buy.peak,b);s.buy.maxDD=Math.max(s.buy.maxDD,(s.buy.peak-b)/s.buy.peak);s.bank.peak=Math.max(s.bank.peak,bank);s.bank.maxDD=Math.max(s.bank.maxDD,s.bank.peak-bank);s.buy.equity.push(b);s.buy.bench.push(bench());s.bank.nav.push(bank);}
function applyTrade(pos,side,qty,price){let old=pos.qty,delta=side==='buy'?qty:-qty,neu=old+delta,real=0;if(old===0||Math.sign(old)===Math.sign(delta)){pos.cost=(Math.abs(old)*pos.cost+qty*price)/Math.abs(neu);pos.qty=neu;}else {let closing=Math.min(Math.abs(old),qty);real=closing*(price-pos.cost)*Math.sign(old);pos.qty=neu;if(neu===0)pos.cost=0;else if(Math.sign(neu)!==Math.sign(old))pos.cost=price;}return real;}
function recordTrade(desk,side,id,qty,price,fee,source,commission=0){const fill={t:s.t,desk,side,id,qty,price,fee,source};recordDecision(desk,fill,fee-commission);s.trades.unshift(fill);s.trades=s.trades.slice(0,1500);log(`${desk==='buy'?'AM':'IB'} ${side.toUpperCase()} ${n(qty,0)} ${id} @ ${money(price,2)}${fee?' | cost '+money(fee,2):''} (${source})`,side==='buy'?'up':'down');}
function exchangePrice(id,side,qty){let st=stock(id),q=spreads(id),mult=$('difficulty').value==='hard'?1.7:$('difficulty').value==='easy'?.7:1,rate=qty/st.liq;let impact=st.price*(.0003*rate+.0008*Math.pow(rate,1.45))*mult;return {price:Math.max(.01,(side==='buy'?q.ask+impact:q.bid-impact)),impact:impact*qty,fee:Math.max(1,qty*.002)};}
function priceImpact(id,side,qty){let st=stock(id),co=.00015*(qty/st.liq);st.impact+=limit((side==='buy'?1:-1)*co,-.006,.006);st.volume+=qty;}
function buyTrade(side,id,qty,method='exchange',override=null){if(s.done)return;qty=Math.floor(qty);if(!Number.isFinite(qty)||qty<1)return toast('Enter a positive whole-share quantity.');let st=stock(id),ex=override||exchangePrice(id,side,qty),total=qty*ex.price+ex.fee,p=s.buy.pos[id];if(side==='buy'&&total>s.buy.cash+1e-8)return toast('Insufficient buy-side cash for this execution.');if(side==='sell'&&qty>p.qty)return toast('Long-only mandate: you cannot sell more than you own.');let old=p.qty,real=applyTrade(p,side,qty,ex.price);s.buy.realized+=real;s.buy.cash+=(side==='buy'?-qty*ex.price:qty*ex.price)-ex.fee;s.buy.fees+=ex.fee;s.buy.trades++;if(side==='sell'&&old>0&&real< -500000){s.buy.violations++;log('MANDATE WARNING: single closed position loss exceeds $500,000.','risk');}if(method==='exchange')priceImpact(id,side,qty);recordTrade('buy',side,id,qty,ex.price,ex.fee,method);toast(`${side.toUpperCase()} filled: ${n(qty,0)} ${id} at ${money(ex.price,2)}.`);updateUI();}
function bankTrade(side,id,qty,price,fee,source,impact=0,comm=false){if(s.done)return;let p=s.bank.pos[id],real=applyTrade(p,side,qty,price);s.bank.realized+=real;s.bank.cash+=(side==='buy'?-qty*price:qty*price)-(comm?0:fee);if(comm){s.bank.cash+=fee;s.bank.comm+=fee;}else{s.bank.fees+=fee;s.bank.impactCost+=impact;}s.bank.trades++;recordTrade('sell',side,id,qty,price,comm?0:fee,source,comm?fee:0);}
function tradeExchangeBank(side,id,qty){if(s.done)return;let ex=exchangePrice(id,side,qty);bankTrade(side,id,qty,ex.price,ex.fee,'exchange hedge',ex.impact);priceImpact(id,side,qty);return ex;}
function newsEvent(ev){if(!Number.isFinite(ev.shock)){s.news.unshift({...ev});return;}if(ev.ticker==='MACRO'){for(const k of STOCKS){let beta=k.beta;if(k.id==='KO'||k.id==='PFE')beta*=.65;stock(k.id).price=Math.max(1,stock(k.id).price*(1+ev.shock*beta));}}else {stock(ev.ticker).price=Math.max(1,stock(ev.ticker).price*(1+ev.shock));stock(ev.ticker).lastNews=s.t;}s.news.unshift({...ev});s.news=s.news.slice(0,50);log(`NEWS [${ev.ticker}]: ${ev.headline}`,'news');}
function stepSecond(){if(s.done)return;s.t++;let diff=$('difficulty').value||'normal',mult=diff==='hard'?1.7:diff==='easy'?.7:1,macro=gauss()*.00065*mult;for(const k of STOCKS){let st=stock(k.id),drift=.000009+(k.id==='KO'?.000005:0);let ret=drift+st.beta*macro+gauss()*st.vol*.35*mult+st.impact;st.price=Math.max(1,st.price*Math.exp(limit(ret,-.08,.08)));st.impact*=.65;st.change=st.price/st.start-1;st.history.push(st.price);if(st.history.length>1801)st.history.shift();}
for(const ev of (s.scenarioVersion===1?buildScenario(seedBase).events:NEWS)){if(ev.t===s.t)newsEvent(ev);}for(const k of STOCKS){const st=stock(k.id);st.history[st.history.length-1]=st.price;st.change=st.price/st.start-1;}if(s.t===1||s.t-s.lastRfq>22+Math.floor(rand()*19)){spawnRFQ();s.lastRfq=s.t;}
for(const rfq of s.rfqs){if(rfq.state==='open'&&rfq.expires<=s.t){rfq.state='expired';log(`RFQ expired: ${rfq.clientName}, ${rfq.idTicker}.`);}}
processBankHedges();if(s.t%5===0){simulateOtherFlow();}mark();}
function advance(count){for(let i=0;i<count&&!s.done;i++)stepSecond();updateUI();}
function simulateOtherFlow(){for(let i=0;i<2;i++){let k=choice(STOCKS),st=stock(k.id);st.impact+=gauss()*.00012;}}
function spawnRFQ(){if(s.rfqs.filter(x=>x.state==='open').length>=7)return;let c=choice(CLIENTS),id=choice(c.preferred),st=stock(id),side=rand()<.5?'buy':'sell',qty=choice([500,750,1000,1500,2500,5000,7500,10000,15000,25000]);let urgency=limit(c.urgency+gauss()*.12,.1,.99),rfq={id:'R'+String(1000+s.bank.rfqTotal+1),client:c.id,clientName:c.name,idTicker:id,side,qty,remaining:qty,urgency,reference:st.price,created:s.t,expires:s.t+choice([35,50,70,95]),state:'open',quoted:false};s.bank.rfqTotal++;s.rfqs.unshift(rfq);s.rfqs=s.rfqs.slice(0,65);if(!selectedRFQ)selectedRFQ=rfq.id;log(`RFQ ${rfq.id}: ${c.name} wants to ${side.toUpperCase()} ${n(qty,0)} ${id}`,'rfq');}
function processBankHedges(){for(const job of s.bank.hedgeJobs){if(job.remaining<=0)continue;if(s.t>=job.next){let chunk=Math.min(job.remaining,job.chunk);tradeExchangeBank(job.side,job.id,chunk);job.remaining-=chunk;job.next=s.t+job.interval;if(job.remaining===0)log(`TWAP order complete: ${job.id} ${job.side} ${n(job.total,0)}.`);}}s.bank.hedgeJobs=s.bank.hedgeJobs.filter(j=>j.remaining>0);}
function currentRFQ(){return s.rfqs.find(x=>x.id===selectedRFQ)}
function evaluateQuote(){if(s.done)return;let r=currentRFQ();if(!r||r.state!=='open')return toast('Select an active client request.');let bid=Number($('quoteBid').value),ask=Number($('quoteAsk').value),bidSize=Math.floor(Number($('quoteBidSize').value)),askSize=Math.floor(Number($('quoteAskSize').value)),feeBp=Number($('quoteFee').value),valid=Number($('quoteValidity').value),st=stock(r.idTicker),q=spreads(r.idTicker);if(!Number.isFinite(bid)||!Number.isFinite(ask)||bid<=0||ask<=0||bid>=ask)return toast('Quote valid positive bid and offer prices (bid < offer).');if(Math.abs(bid/st.price-1)>.15||Math.abs(ask/st.price-1)>.15)return toast('Quote prices must be within 15% of current market.');if(!Number.isFinite(feeBp)||feeBp<0||feeBp>100)return toast('Commission must be between 0 and 100 basis points.');if(!Number.isFinite(bidSize)||!Number.isFinite(askSize)||bidSize<0||askSize<0)return toast('Enter non-negative quote sizes.');let size=r.side==='buy'?askSize:bidSize;if(size===0)return toast('Provide nonzero executable size on the client side.');let exePrice=r.side==='buy'?ask:bid,midNow=st.price;let effective=Math.abs(exePrice-midNow)/midNow+feeBp/10000,marketCost=Math.abs((r.side==='buy'?q.ask:q.bid)-midNow)/midNow;let c=CLIENTS.find(x=>x.id===r.client);let {accept,fill,slip,goodness}=assessClientQuote(r,exePrice,feeBp,size,s.relationships[c.id]);if(accept){let fee=fill*exePrice*feeBp/10000;let bankSide=r.side==='buy'?'sell':'buy';bankTrade(bankSide,r.idTicker,fill,exePrice,fee,`client ${c.name}`,0,true);s.bank.fills++;s.relationships[c.id]=limit(s.relationships[c.id]+(slip<8?3:1),0,100);r.remaining-=fill;r.state=r.remaining===0?'filled':'partial';log(`${c.name} ACCEPTED ${r.side.toUpperCase()} ${n(fill,0)} ${r.idTicker}. Commission ${money(fee,2)}.`,'success');$('quoteResult').innerHTML=`<span class="positive"><strong>ACCEPTED · ${n(fill,0)} shares</strong></span><br>Client ${r.side}, bank ${bankSide}. Fill ${money(exePrice,2)}. Commission ${money(fee,2)}. Bank inventory ${signed(s.bank.pos[r.idTicker].qty,0)} shares.`;toast('Client accepted your quote. Check and hedge bank inventory.');}else{s.bank.rejects++;s.relationships[c.id]=limit(s.relationships[c.id]-2,0,100);r.state='rejected';log(`${c.name} rejected your ${r.idTicker} quote (price / fee uncompetitive).`,'risk');$('quoteResult').innerHTML='<span class="negative"><strong>REJECTED</strong></span> · The client preferred the outside market or another dealer. Try a tighter spread and reasonable fees.';toast('Client rejected the quote.');}r.quoted=true;s.bank.quotes++;s.quotes.unshift({t:s.t,rfq:r.id,accept,fill,goodness,slip});selectedRFQ=s.rfqs.find(x=>x.state==='open')?.id||null;updateUI();}
function urgencyScore(urgency){return urgency*2.4-1;}
function placeHedge(){if(s.done)return;let id=$('hedgeTicker').value,side=$('hedgeSide').value,qty=Math.floor(Number($('hedgeQty').value)),style=$('hedgeStyle').value;if(!Number.isFinite(qty)||qty<1||qty>2000000)return toast('Enter a hedge quantity between 1 and 2,000,000 shares.');if(style==='immediate'){let ex=tradeExchangeBank(side,id,qty);toast(`Exchange ${side}: ${n(qty,0)} ${id} @ ${money(ex.price,2)}.`);}else{let chunk=Math.max(100,Math.ceil(qty/8/100)*100);s.bank.hedgeJobs.push({id,side,remaining:qty,total:qty,chunk,next:s.t+1,interval:5});log(`TWAP hedge scheduled: ${side.toUpperCase()} ${n(qty,0)} ${id} in ≈${n(qty/chunk,0)} clips.`);toast('TWAP execution scheduled. Advance the market to fill clips.');}updateUI();}
function buyOrder(side){if(s.done)return;let id=selected,qty=Math.floor(Number($('buyQty').value)),route=$('buyRoute').value;if(!Number.isFinite(qty)||qty<1||qty>10000000)return toast('Enter a valid quantity from 1 to 10,000,000 shares.');if(route==='exchange'){buyTrade(side,id,qty);return;}let st=stock(id),q=spreads(id),clientPrice=(side==='buy'?q.ask:q.bid),fee=qty*clientPrice*.0002,quality=qty/st.liq,win=rand()>(quality>.6?.5:.1);let quoteBox=$('buyQuoteBox');quoteBox.classList.remove('hidden');if(!win){quoteBox.innerHTML='<span class="warn">Dealer declined this size / liquidity request.</span> Choose a smaller size or trade on the exchange.';return;}const quoteTime=s.t;let quoted=side==='buy'?clientPrice+st.price*.00011*quality:clientPrice-st.price*.00011*quality;quoteBox.innerHTML=`Dealer quote: <strong>${side.toUpperCase()} ${n(qty,0)} ${id} @ ${money(quoted,2)}</strong> · commission ${money(fee,2)}<br><button class="primary section" id="acceptDealer">Accept firm quote</button>`;$('acceptDealer').onclick=()=>{if(s.t-quoteTime>10 || s.done){quoteBox.classList.add('hidden');return toast('Quote expired. Request a fresh price.');}buyTrade(side,id,qty,'dealer RFQ',{price:quoted,fee});quoteBox.classList.add('hidden');};}
function chatSend(){if(s.done)return;let clientId=$('chatClient').value,msg=$('chatInput').value.trim();if(!msg)return;let c=CLIENTS.find(x=>x.id===clientId);s.messages.push({t:s.t,client:clientId,who:'You',text:msg});s.relationships[clientId]=limit(s.relationships[clientId]+1,0,100);$('chatInput').value='';let reply;if(/quote|price|market|bid|offer|spread/i.test(msg))reply=`Thanks. Please send competitive two-way levels when you have them. We're sensitive to spreads and execution quality.`;else if(/news|macro|fed|inflation/i.test(msg))reply=`We're reassessing exposure after the latest headlines. Liquidity and downside scenarios are front of mind.`;else if(/risk|hedge|position/i.test(msg))reply=`Understood. We value certainty of execution and responsible risk management.`;else reply=choice([`Thanks for checking in. I'll keep you in mind on the next order.`,`Appreciated. We may have more flow later in the session.`,`Good to hear. Please keep us updated on market liquidity.`]);s.messages.push({t:s.t,client:clientId,who:c.name,text:reply});log(`Sales message to ${c.name}; relationship +1.`);updateUI();}
function getCoach(){const nav=navBuy(),weights=STOCKS.map(k=>({id:k.id,w:s.buy.pos[k.id].qty*mid(k.id)/nav})),cash=s.buy.cash/nav,excess=(nav-bench())/20000000,largest=weights.reduce((a,b)=>a.w>b.w?a:b),totalInvested=1-cash;let lines=[];if(s.buy.trades===0)lines.push('Start by comparing the five sectors and the current macro regime. Record an investment thesis before placing a trade.');if(cash>.3)lines.push(`Cash is ${pct(cash)} of NAV. Your long-only mandate encourages broad deployment; compare this cash drag with the risk of overpaying.`);if(cash<.03)lines.push('Your cash buffer is thin. Consider liquidity needs if news causes a large adverse move.');if(largest.w>.3)lines.push(`${largest.id} is ${pct(largest.w)} of NAV, above your 30% single-stock target. Concentration raises drawdown risk.`);if(weights.some(x=>x.w>0&&x.w<.1))lines.push('At least one active holding is under 10% of NAV; check the minimum target weight.');if(totalInvested>.1)lines.push(`Relative performance: ${pct(excess)} versus the equal-weight reference basket. Evaluate whether gains reflect your stock selection or overall market direction.`);if(s.buy.maxDD>.04)lines.push(`Peak-to-trough portfolio drawdown reached ${pct(s.buy.maxDD)}. Consider what would cause you to rebalance rather than double down.`);if(lines.length===0)lines.push('Your portfolio is within the basic training limits. Focus next on thesis quality, diversification and execution costs.');return lines.slice(0,4);}
function stockOptions(value){return STOCKS.map(k=>`<option value="${k.id}" ${k.id===value?'selected':''}>${k.id} · ${k.name}</option>`).join('')}
function populateSelectors(){$('hedgeTicker').innerHTML=stockOptions(selectedSell);$('sellChartTicker').innerHTML=stockOptions(selectedSell);$('chatClient').innerHTML=CLIENTS.map(c=>`<option value="${c.id}">${c.name}</option>`).join('');}
function showPage(page){
  uiPage=page;
  document.querySelectorAll('.tabs button[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===page));
  document.querySelectorAll('.content').forEach(x=>x.hidden=x.id!=='view-'+page);
  if(typeof openWorkPage==="function") openWorkPage(page);
  updateUI();
}
function draw(canvasId,values,benchmark=null){const canvas=$(canvasId);if(!canvas||!values.length)return;const box=canvas.getBoundingClientRect();if(box.width===0)return;const ratio=window.devicePixelRatio||1,w=box.width,h=box.height;canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);let ctx=canvas.getContext('2d');ctx.scale(ratio,ratio);ctx.clearRect(0,0,w,h);const pad={l:53,r:12,t:12,b:20};let a=values.length>460?values.slice(-460):values,b=benchmark?(benchmark.length>460?benchmark.slice(-460):benchmark):null;let all=b?a.concat(b):a;let min=Math.min(...all),max=Math.max(...all);if(max===min){max+=1;min-=1;}let delta=max-min;min-=delta*.12;max+=delta*.12;ctx.strokeStyle='#254b61';ctx.lineWidth=1;ctx.fillStyle='#779caf';ctx.font='10px Segoe UI';for(let i=0;i<5;i++){let y=pad.t+(h-pad.t-pad.b)*i/4;ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();ctx.fillText((max-(max-min)*i/4).toFixed(benchmark?0:2),4,y+3);}function path(d,col){if(d.length<2)return;ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();d.forEach((val,i)=>{let x=pad.l+(w-pad.l-pad.r)*i/(d.length-1),y=pad.t+(h-pad.t-pad.b)*(max-val)/(max-min);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();}if(!b){ctx.setLineDash([4,5]);ctx.strokeStyle='#3b748d';let y=pad.t+(h-pad.t-pad.b)*(max-a[0])/(max-min);ctx.beginPath();ctx.moveTo(pad.l,y);ctx.lineTo(w-pad.r,y);ctx.stroke();ctx.setLineDash([]);}path(a,'#eac66a');if(b)path(b,'#47a9e0');ctx.fillStyle='#7495a6';ctx.fillText('start',pad.l,h-4);ctx.fillText('latest',w-43,h-4);}
function renderMetrics(){let b=navBuy(),bv=bench(),bank=navBank(),exp=grossBank(),ret=b/20000000-1;let metric=(label,value,klass='',sub='')=>`<div class="metric"><div class="lbl">${label}</div><div class="val ${klass}">${value}</div>${sub?`<div class="tiny muted">${sub}</div>`:''}</div>`;$('buyMetrics').innerHTML=metric('Portfolio value',money(b),cl(b-20000000))+metric('Total return',pct(ret),cl(ret))+metric('Benchmark return',pct(bv/20000000-1),cl(bv-20000000))+metric('Alpha vs benchmark',pct((b-bv)/20000000),cl(b-bv));$('sellMetrics').innerHTML=metric('Bank net P/L',money(bank,2),cl(bank))+metric('Client commissions',money(s.bank.comm,2),'positive')+metric('Gross inventory exposure',money(exp))+metric('Filled / quoted',s.bank.fills+' / '+s.bank.quotes);$('anaMetrics').innerHTML=metric('Buy-side NAV',money(b),cl(b-20000000))+metric('Relative performance',pct((b-bv)/20000000),cl(b-bv))+metric('Dealer net P/L',money(bank,2),cl(bank))+metric('Dealer commissions',money(s.bank.comm,2),'positive');}
function restorePickFocus(container, key) {
  if (!key) return;
  const button = [...container.querySelectorAll('button[data-pick]')].find(item => item.dataset.pick === key);
  button?.focus({preventScroll:true});
}
function renderWatch() {
  const watch = $('buyWatch');
  const focusKey = document.activeElement?.closest?.('#buyWatch button')?.dataset.pick;
  watch.innerHTML = STOCKS.map(k => {
    const st = stock(k.id);
    return `<tr data-id="${k.id}" class="selectable ${selected===k.id?'selected':''}"><td><button type="button" class="desk-pick" data-pick="${k.id}" aria-pressed="${selected===k.id}">${k.id}</button><div class="tiny muted">${k.sector}</div></td><td>${money(st.price,2)}</td><td class="${cl(st.change)}">${pct(st.change)}</td></tr>`;
  }).join('');
  for (const row of watch.querySelectorAll('tr')) {
    row.onclick = () => {
      selected = row.dataset.id;
      $('buyQuoteBox').classList.add('hidden');
      updateUI();
    };
  }
  restorePickFocus(watch, focusKey);
}
let thesisBook, thesisSymbol;
function refreshThesis() {
  if (thesisBook === s.buy && thesisSymbol === selected) return;
  thesisBook = s.buy;
  thesisSymbol = selected;
  $('thesis').value = s.buy.thesis[selected] || '';
}
function renderBuy(){renderWatch();const st=stock(selected),q=spreads(selected),qty=Math.max(0,Number($('buyQty').value)||0),exp=exchangePrice(selected,'buy',qty);$('buyTickerName').textContent=st.name.toUpperCase()+' · '+st.sector.toUpperCase();$('buyLast').innerHTML=`${money(st.price,2)} <small class="${cl(st.change)}" style="font-size:14px">${pct(st.change)}</small>`;$('buyBidAsk').innerHTML=`<span class="muted">BID</span> ${money(q.bid,2)}　 <span class="muted">ASK</span> ${money(q.ask,2)}`;draw('buyChart',st.history);$('buyEst').innerHTML=`Indicative exchange buy cost: <strong>${money(exp.price*qty+exp.fee,2)}</strong><br>Est. fill: ${money(exp.price,3)} | estimated impact: ${money(exp.impact,2)} | fee: ${money(exp.fee,2)}`;$('research').innerHTML=`<strong>${st.name} · ${st.sector}</strong><p class="muted">${st.desc}</p><div class="tiny">News sensitivity: ${st.beta.toFixed(2)}× market beta · Reference initial price: ${money(st.start,2)}</div>`;refreshThesis();let nav=navBuy(),cashPct=s.buy.cash/nav;let colors=STOCKS.map(k=>k.color);let items=STOCKS.map((k,i)=>({label:k.id,value:s.buy.pos[k.id].qty*mid(k.id)/nav,color:colors[i]}));items.push({label:'CASH',value:cashPct,color:'#6a8798'});$('allocation').innerHTML=items.filter(x=>x.value>.0001).map(x=>`<div title="${x.label} ${pct(x.value)}" style="width:${x.value*100}%;background:${x.color}"></div>`).join('');$('allocLegend').innerHTML=items.map(x=>`<span style="margin-right:12px"><span style="color:${x.color}">●</span> ${x.label} ${pct(x.value)}</span>`).join('');$('holdings').innerHTML=STOCKS.map(k=>{let p=s.buy.pos[k.id],v=p.qty*mid(k.id),pl=p.qty*(mid(k.id)-p.cost);return `<tr><td>${k.id}</td><td>${n(p.qty,0)}</td><td>${p.qty?money(p.cost,2):'—'}</td><td>${money(v)}</td><td class="${cl(pl)}">${money(pl,0)}</td><td>${pct(v/nav)}</td></tr>`}).join('')+`<tr><td><strong>CASH</strong></td><td colspan="3">${money(s.buy.cash,2)}</td><td>—</td><td>${pct(cashPct)}</td></tr>`;$('buyCoach').innerHTML=getCoach().map(x=>`<div class="rowgap">• ${x}</div>`).join('');renderDepth();}
function renderDepth(){let q=spreads(selected),st=stock(selected);$('depth').innerHTML=Array.from({length:5},(_,i)=>{let d=st.price*.00045*i;return `<div><span class="positive">${money(q.bid-d,2)} · ${n(Math.round(st.liq/(i+2)),0)}</span><span class="negative">${n(Math.round(st.liq/(i+2)*(0.8+rand()*.4)),0)} · ${money(q.ask+d,2)}</span></div>`}).join('')+'<div class="tiny muted">Bid size / ask size are synthetic estimates; not firm executable liquidity.</div>';}
function renderNews(){let html=s.news.map((v,i)=>`<div class="newsitem"><div class="stamp">T+${formatTime(v.t)} · <span class="eventtag">${v.ticker}</span></div><strong>${v.headline}</strong><div class="tiny muted" style="margin-top:5px">${v.detail||''}</div></div>`).join('');$('buyNews').innerHTML=html;$('sellNews').innerHTML=html;}
let chartRequest = null;
function followQuoteChart() {
  const request = currentRFQ();
  if (request && request !== chartRequest) {
    $('sellChartTicker').value = request.idTicker;
    chartRequest = request;
  }
}
function renderRFQs(){followQuoteChart();const focusKey=document.activeElement?.closest?.('#rfqQueue button')?.dataset.pick;const active=s.rfqs.filter(r=>r.state==='open');$('rfqCount').textContent=active.length+' ACTIVE';$('rfqQueue').innerHTML=s.rfqs.slice(0,28).map(r=>`<div class="queueitem ${r.id===selectedRFQ?'active':''} ${r.state!=='open'?'expired':''}" data-rfq="${r.id}"><div class="stickyline"><button type="button" class="client desk-pick" data-pick="${r.id}" aria-pressed="${r.id===selectedRFQ}" aria-label="Select ${r.clientName}, ${r.idTicker}, ${r.id}">${r.clientName}</button><span class="badge">${r.state.toUpperCase()}</span></div><div class="intent">${r.side==='buy'?'▲ CLIENT BUY':'▼ CLIENT SELL'} <strong>${n(r.remaining,0)} ${r.idTicker}</strong></div><div class="tiny muted">${r.id} · T+${formatTime(r.created)} · ${Math.max(0,r.expires-s.t)}s left · urgency ${Math.round(r.urgency*100)}%</div></div>`).join('')||'<div class="body muted">No requests yet.</div>';$('rfqQueue').querySelectorAll('[data-rfq]').forEach(el=>el.onclick=()=>{selectedRFQ=el.dataset.rfq;let r=currentRFQ();if(r){let q=spreads(r.idTicker);$('quoteBid').value=q.bid.toFixed(2);$('quoteAsk').value=q.ask.toFixed(2);$('quoteBidSize').value=r.remaining;$('quoteAskSize').value=r.remaining;}updateUI();});let r=currentRFQ();$('rfqDetail').innerHTML=r?`<strong>${r.clientName}</strong> · ${r.idTicker}<br><span class="${r.side==='buy'?'positive':'negative'}">CLIENT WANTS TO ${r.side.toUpperCase()}</span> ${n(r.remaining,0)} SHARES<br>Mid: ${money(mid(r.idTicker),2)} · Street ${money(spreads(r.idTicker).bid,2)} / ${money(spreads(r.idTicker).ask,2)} · ${r.state.toUpperCase()}<br><span class="muted tiny">Quote expires independently from original RFQ. Urgency: ${Math.round(r.urgency*100)}%.</span>`:'No RFQ selected. Wait for new clients.';$('useStreet').disabled=s.done||!r||r.state!=='open';$('sendQuote').disabled=!r||r.state!=='open';restorePickFocus($('rfqQueue'),focusKey);}
function drawDealerMarket(id) {
  const values = stock(id).history;
  const canvas = $('sellChart'), box = canvas.getBoundingClientRect();
  if (!box.width || !values.length) return;
  const width = box.width, height = box.height, ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  const left = 3, right = width - 51, top = 13, bottom = height - 25;
  const low = Math.min(...values), high = Math.max(...values);
  const pad = Math.max((high-low)*.08,mid(id)*.0001);
  const scaleY = value => bottom-(value-low+pad)/(high-low+2*pad)*(bottom-top);
  const step = Math.max(1, Math.ceil((values.length-1)/Math.max(1,right-left)));
  const scaleX = index => left+index/Math.max(1,values.length-1)*(right-left);
  ctx.font = '12px monospace'; ctx.fillStyle = '#bdc9b7';
  for (let i=0;i<3;i++) {
    const level = high+pad-(high-low+2*pad)*i/2, y = scaleY(level);
    ctx.strokeStyle='#374335'; ctx.beginPath(); ctx.moveTo(left,y); ctx.lineTo(right,y); ctx.stroke();
    ctx.fillText(level.toFixed(2),right+5,y+4);
  }
  ctx.strokeStyle='#c4f177'; ctx.lineWidth=2; ctx.beginPath();
  ctx.moveTo(left,scaleY(values[0]));
  for(let i=step;i<values.length;i+=step) ctx.lineTo(scaleX(i),scaleY(values[i]));
  const end = values.length-1, x = scaleX(end), y = scaleY(values[end]);
  ctx.lineTo(x,y); ctx.stroke(); ctx.fillStyle='#ff8545'; ctx.beginPath(); ctx.arc(x,y,3,0,2*Math.PI); ctx.fill();
  ctx.fillStyle='#bdc9b7';ctx.fillText(formatTime(Math.max(0,s.t-end)),left,height-4);
  if(end) { ctx.textAlign='right'; ctx.fillText(formatTime(s.t),right,height-4); }
  $('dealerChartNote').textContent = end ? 'Mid-price in USD · Simulation time' : 'Opening price. Start the clock or advance 10 seconds to see the next move.';
  canvas.setAttribute('aria-label',id+' simulated mid-price from '+money(values[0],2)+' to '+money(values[end],2)+'.');
}
function renderBank(){let net=navBank(),gross=grossBank();$('bankPositions').innerHTML=STOCKS.map(k=>{let p=s.bank.pos[k.id],pl=p.qty*(mid(k.id)-p.cost);return `<tr><td>${k.id}</td><td class="${cl(p.qty)}">${signed(p.qty,0)}</td><td>${money(p.qty*mid(k.id),0)}</td><td class="${cl(pl)}">${money(pl,0)}</td></tr>`}).join('');$('bankRisk').innerHTML=`<div class="summary tiny"><strong>Net exposure:</strong> ${money(STOCKS.reduce((a,k)=>a+s.bank.pos[k.id].qty*mid(k.id),0))}<br><strong>Gross exposure:</strong> ${money(gross)}<br><strong>Realised trading P/L:</strong> <span class="${cl(s.bank.realized)}">${money(s.bank.realized,2)}</span><br><strong>Commission received:</strong> ${money(s.bank.comm,2)}<br><strong>Exchange fees:</strong> ${money(s.bank.fees,2)}<br><strong>Estimated impact paid:</strong> ${money(s.bank.impactCost,2)}<br><strong>Pending hedge orders:</strong> ${s.bank.hedgeJobs.length}<br><strong>Mark-to-market bank net P/L:</strong> <span class="${cl(net)}">${money(net,2)}</span></div>${gross>2000000?'<div class="notice warn">Risk limit watch: gross exposure exceeds $2 million. Hedge or justify the risk.</div>':''}`;let id=$('hedgeTicker').value,qty=Number($('hedgeQty').value)||0,side=$('hedgeSide').value,ex=exchangePrice(id,side,qty);$('hedgeEstimate').innerHTML=`Indicative exchange price <strong>${money(ex.price,3)}</strong>; estimated impact <strong>${money(ex.impact,2)}</strong>; execution fee ${money(ex.fee,2)}. Large trades consume deeper liquidity.`;let id2=$('sellChartTicker').value;let q=spreads(id2);$('sellChartPrice').innerHTML=`<span class="bigprice">${id2} ${money(mid(id2),2)}</span><span class="muted">Bid ${money(q.bid,2)} / Offer ${money(q.ask,2)}</span>`;drawDealerMarket(id2);$('chatHistory').innerHTML=s.messages.filter(m=>m.client===$('chatClient').value).slice(-30).map(m=>`<div class="bubble ${m.who==='You'?'me':''}"><div class="who">${m.who} · T+${formatTime(m.t)}</div>${escapeHTML(m.text)}</div>`).join('')||'<span class="muted tiny">Send a message to start a client conversation.</span>';}
function escapeHTML(str){return str.replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));}
function formatTime(t){return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
function renderAnalytics(){draw('performanceChart',s.buy.equity,s.buy.bench);let nav=navBuy(),rel=(nav-bench())/20000000;const w=STOCKS.map(k=>s.buy.pos[k.id].qty*mid(k.id)/nav),cash=s.buy.cash/nav;$('buyScore').innerHTML=`<div class="three"><div class="summary"><div class="muted tiny">Net portfolio P&L</div><h2>${money(nav-CAPITAL)}</h2></div><div class="summary"><div class="muted tiny">Max drawdown</div><h2>${pct(s.buy.maxDD)}</h2>${reviewReplayLink("buy")}</div><div class="summary"><div class="muted tiny">Trades / fees</div><h2>${s.buy.trades} / ${money(s.buy.fees)}</h2></div></div><p class="muted tiny">Yellow line: portfolio NAV. Blue line: equal-weight buy-and-hold benchmark. See Competition for the scored breakdown.</p>`;let hit=s.bank.quotes?s.bank.fills/s.bank.quotes:0;let net=navBank(),gross=grossBank();$('sellScore').innerHTML=`<div class="three"><div class="summary"><div class="muted tiny">Dealer net P&L</div><h2>${money(net)}</h2>${reviewReplayLink("sell")}</div><div class="summary"><div class="muted tiny">Quote hit rate</div><h2>${pct(hit)}</h2></div><div class="summary"><div class="muted tiny">Client commission</div><h2>${money(s.bank.comm)}</h2></div></div><div class="section summary">Bank P/L = cash after client and exchange trades + current marked inventory value. Commission income is shown separately but included in net P/L.<br>Inventory risk: <strong>${money(gross)}</strong> gross; P/L / commission: <strong>${s.bank.comm? n(net/s.bank.comm,2)+'×':'N/A'}</strong>; exchange costs: <strong>${money(s.bank.fees+s.bank.impactCost)}</strong> (impact is already reflected in fill prices).</div><div class="section"><h3>Client relationships</h3>${CLIENTS.map(c=>`<div class="stickyline"><span>${c.name}</span><strong>${Math.round(s.relationships[c.id])}/100</strong></div>`).join('')}</div>`;$('tradeHistory').innerHTML=s.trades.slice(0,150).map(t=>`<tr><td>${formatTime(t.t)}</td><td>${t.desk==='buy'?'AM':'IB'}</td><td class="${t.side==='buy'?'positive':'negative'}">${t.side.toUpperCase()}</td><td>${t.id}</td><td>${n(t.qty,0)}</td><td>${money(t.price,2)}</td><td>${money(t.fee,2)}</td></tr>`).join('');let tips=[];if(s.buy.trades===0)tips.push('Buy side: no investments yet. Compare sectors against the research brief, then allocate capital according to conviction.');if(rel<0)tips.push('Buy side: lagging the benchmark. Identify whether stock selection, cash drag or execution costs account for underperformance.');if(w.some(x=>x>.3))tips.push('Buy side: concentration above the 30% training limit. Consider reducing single-name dependency.');if(cash>.3)tips.push('Buy side: cash remains above the 30% target. Check whether defensive positioning is deliberate.');if(s.bank.quotes<3)tips.push('Sell side: respond to more RFQs. Client flow and relationships drive recurring commission revenue.');if(gross>1000000)tips.push('Sell side: sizeable unhedged inventory. Small staged exchange hedges may lower impact but expose the bank to price moves.');if(net<0)tips.push('Sell side: negative marked P/L. Separate adverse selection, spread earned, commission and execution impact to diagnose why.');if(s.bank.quotes>2&&hit<.35)tips.push('Sell side: low quote acceptance. Check price competitiveness and commission before sending.');if(!tips.length)tips.push('Good start. Evaluate whether profitable outcomes came from strong decisions or random market moves.');$('debrief').innerHTML=tips.map(t=>`<p class="alert">${t}</p>`).join('')+'<div class="tiny muted">Scoring metrics are educational heuristics, not industry certification standards.</div>';}
function updateUI(){if(!s)return;$('clock').textContent=formatTime(s.t)+' / 30:00';$('status').textContent=s.done?'CLOSED':s.run?'● LIVE':'Ⅱ PAUSED';$('status').className='pill '+(s.run?'positive':'');renderMetrics();renderNews();if(uiPage==='buy')renderBuy();if(uiPage==='sell'){renderRFQs();renderBank();}if(uiPage==='analytics')renderAnalytics();$('scenarioStatus').innerHTML=`<strong>Market simulation:</strong> ${s.done?'SESSION CLOSED':s.run?'RUNNING':'PAUSED'} · ${formatTime(1800-s.t)} remaining<br><span class="muted tiny">${s.news.length-2} released event(s) · ${s.bank.rfqTotal} incoming client RFQs · ${s.trades.length} recorded fills · seed ${seedBase}</span>`;$('eventLog').innerHTML=s.log.slice(0,65).map(l=>`<div class="logline"><span class="muted">${formatTime(l.t)}</span> <span class="${l.type==='risk'?'negative':l.type==='success'?'positive':l.type==='news'?'warn':''}">${escapeHTML(l.msg)}</span></div>`).join('');}
function toggle(){if(s.done)return toast('Session ended. Reset to start another scenario.');s.run=!s.run;$('toggle').textContent=s.run?'Ⅱ Pause':'▶ Start';if(s.run){clearInterval(timer);timer=setInterval(()=>{const speed=Number($('speed').value)||1;advance(speed)},1000);}else{clearInterval(timer);timer=null;}updateUI();}
function download(name,content,mime){const a=document.createElement('a'),blob=new Blob([content],{type:mime});a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}
function exportJSON(){download('traderlab-session-'+seedBase+'.json',JSON.stringify({version:1,seed:seedBase,difficulty:$('difficulty').value,saved:new Date().toISOString(),data:s},null,2),'application/json');}
function exportCSV(){const fields=['t','desk','side','id','qty','price','fee','source'],rows=[fields.join(','),...s.trades.slice().reverse().map(x=>fields.map(k=>String(x[k]).replaceAll(',',' ')).join(','))];download('traderlab-trades.csv',rows.join('\r\n'),'text/csv');}
function save(){try{localStorage.setItem('traderlab-session-v1',JSON.stringify({seed:seedBase,difficulty:$('difficulty').value,data:s}));toast('Session saved in this browser.');}catch(e){toast('Could not save: browser storage unavailable. Export JSON instead.');}}
function load(){try{const raw=localStorage.getItem('traderlab-session-v1');if(!raw)return toast('No saved session found.');const saved=readSession(raw);if(!saved.data||!saved.data.stocks)return toast('Saved session is invalid.');clearInterval(timer);timer=null;seedBase=saved.seed;$('seed').value=seedBase;$('difficulty').value=saved.difficulty;s=saved.data;s.run=false;random=seeded(seedBase+s.t*7919+1);selectedRFQ=s.rfqs.find(x=>x.state==='open')?.id||null;$('toggle').textContent='▶ Start';populateSelectors();toast('Saved session loaded.');updateUI();}catch(e){toast('Could not load saved session.');}}
function events(){
  $('findPractice').onclick = () => {
    const button = $('practice-start').querySelector('button');
    button.focus({preventScroll:true});
    $('practice-start').scrollIntoView({block:'center',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  };
  $('useStreet').onclick = () => {
    const request=currentRFQ();
    if (!request || request.state !== 'open' || s.done) return;
    const market=spreads(request.idTicker);
    $('quoteBid').value=market.bid.toFixed(2);
    $('quoteAsk').value=market.ask.toFixed(2);
    updateUI();
  };
document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>showPage(b.dataset.page));$('toggle').onclick=toggle;$('step').onclick=()=>{if(s.run)return toast('Pause the market before stepping.');advance(10);};$('reset').onclick=()=>{if(confirm('Reset both desks and discard the current unsaved simulation?'))reset();};$('guideReset').onclick=()=>{if(confirm('Reset both desks?')){reset();showPage('buy');}};$('buyBtn').onclick=()=>buyOrder('buy');$('sellBtn').onclick=()=>buyOrder('sell');$('buyQty').oninput=()=>{if(uiPage==='buy')renderBuy();};$('buyRoute').onchange=()=>{$('buyQuoteBox').classList.add('hidden');};$('saveThesis').onclick=()=>{s.buy.thesis[selected]=$('thesis').value;toast('Investment thesis saved in current session.');};$('coachRefresh').onclick=()=>toast('Risk coach reviewed latest portfolio exposures.');$('sendQuote').onclick=()=>evaluateQuote();$('hedgeBtn').onclick=placeHedge;$('hedgeTicker').onchange=()=>{selectedSell=$('hedgeTicker').value;renderBank();};$('hedgeQty').oninput=()=>renderBank();$('hedgeSide').onchange=()=>renderBank();$('sellChartTicker').onchange=()=>renderBank();$('chatClient').onchange=()=>renderBank();$('chatSend').onclick=chatSend;$('chatInput').onkeydown=e=>{if(e.key==='Enter')chatSend();};$('exportBtn').onclick=exportJSON;$('guideExport').onclick=exportJSON;$('exportCsv').onclick=exportCSV;$('saveBtn').onclick=save;$('loadBtn').onclick=load;window.addEventListener('resize',()=>updateUI());document.addEventListener('visibilitychange',()=>{if(document.hidden&&s&&s.run){toggle();}});}
$('seed').value=freshSeed();events();reset();showPage('buy');
/* TRADERLAB 2.0 | self-contained functionality layer on top of the v1 market engine.
   No external services; all prices, agents and order books are simulated. */
const V2_VERSION = '2.0.0';
const v2 = {orders:[],nextOrder:1,alerts:[],risk:{bankLimit:2000000,perName:850000,buyMaxWeight:.30,stopLoss:500000},
  funds:[],realizations:[],clientProfiles:{},lastSignal:0,scenario:'baseline',ordersFilled:0,ordersCancelled:0,
  execution:[],fills:[],newsSurprise:[],portfolioNotes:[],lastDecision:null};
function v2Init(){
  v2.orders=[];v2.nextOrder=1;v2.alerts=[];v2.funds=[];v2.realizations=[];v2.clientProfiles={};
  v2.lastSignal=0;v2.ordersFilled=0;v2.ordersCancelled=0;v2.execution=[];v2.fills=[];
  v2.newsSurprise=[];v2.portfolioNotes=[];v2.lastDecision=null;
  for(const c of CLIENTS){v2.clientProfiles[c.id]={flow:0,won:0,rejected:0,loyalty:55,netFlow:0,lastOrder:-1,focus:c.preferred[0],outlook:'neutral'};}
  v2.pushNote('Welcome to v2. Compare execution venues, use patient limit orders, and review order outcomes.');
}
v2.pushNote=function(note){v2.alerts.unshift({t:s?.t??0,note});v2.alerts=v2.alerts.slice(0,60);};
function v2Spread(id){const st=stock(id),q=spreads(id),imb=v2Imbalance(id);return {bid:q.bid,ask:q.ask,depth:st.liq,imbalance:imb};}
function v2Imbalance(id){const st=stock(id);return limit(Math.sin((s.t+STOCKS.findIndex(k=>k.id===id)*37)/29 + seedBase*.01)*.23+st.impact*18,-.65,.65);}
function v2Depth(id){let st=stock(id),q=v2Spread(id),imb=q.imbalance;return Array.from({length:6},(_,i)=>{let offset=st.price*(.0003*i),base=st.liq/Math.pow(1.45+i*.6,.75),bidQty=Math.max(100,Math.round(base*(1+imb)/100)*100),askQty=Math.max(100,Math.round(base*(1-imb)/100)*100);return {bid:q.bid-offset,ask:q.ask+offset,bidQty,askQty};});}
function v2Walk(id,side,qty){const book=v2Depth(id),levels=book.map(x=>({price:x[side==='buy'?'ask':'bid'],size:x[side==='buy'?'askQty':'bidQty']}));let left=qty,notional=0;for(const level of levels){let fill=Math.min(left,level.size);notional+=fill*level.price;left-=fill;if(left<=0)break;}if(left>0){let st=stock(id),extra=st.price*(.001+.002*Math.pow(left/st.liq,1.2));notional+=left*(levels.at(-1).price+(side==='buy'?extra:-extra));}return {price:Math.max(.01,notional/qty),levels:levels.length,fee:Math.max(1,qty*.002),adv:Math.max(0,(notional/qty-mid(id))*(side==='buy'?1:-1))*qty};}
function v2Order( desk, id, side, qty, type, limitPrice, duration, clip, guard){if(s.done)return;
  qty=Math.floor(Number(qty));limitPrice=Number(limitPrice);duration=Math.floor(Number(duration));clip=Math.floor(Number(clip));
  if(s.done)return toast('Session closed. Reset to trade again.');
  if(!STOCKS.some(k=>k.id===id)||!['buy','sell'].includes(side)||!['buy','sell'].includes(desk))return toast('Invalid desk, instrument or side.');
  if(!Number.isSafeInteger(qty)||qty<1||qty>1000000)return toast('Order quantity must be between 1 and 1,000,000.');
  if(type==='limit'&&(!Number.isFinite(limitPrice)||limitPrice<=0||Math.abs(limitPrice/mid(id)-1)>.2))return toast('Limit price must be positive and within 20% of the market.');
  if(type==='twap'&&(!Number.isSafeInteger(duration)||duration<10||duration>900||clip<1))return toast('TWAP duration must be 10–900 seconds with positive clip size.');
  const currentActive=v2.orders.filter(o=>o.status==='working'&&o.desk===desk&&o.id===id&&o.side===side).reduce((a,o)=>a+o.remaining,0);
  if(desk==='buy'){
    if(side==='sell'&&s.buy.pos[id].qty-currentActive<qty)return toast('Insufficient unreserved long shares. Cancel an existing sell order first.');
    if(side==='buy'){
      const worst=(type==='limit'?limitPrice:mid(id)*1.18),reserved=v2.orders.filter(o=>o.status==='working'&&o.desk==='buy'&&o.side==='buy').reduce((a,o)=>a+o.remaining*(o.type==='limit'?o.limit:mid(o.id)*1.18),0);
      if(qty*worst+reserved>s.buy.cash)return toast('Insufficient unreserved buy-side cash. Reduce the quantity.');
    }
  }
  if(desk==='sell'&&v2ProjectedBankExposure(id,side,qty)>Math.max(v2.risk.bankLimit*1.35,grossBank()+.01))return toast('Order exceeds bank hard risk limit (135% of gross exposure limit).');
  const order={oid:'O'+String(v2.nextOrder++).padStart(4,'0'),desk,id,side,qty,remaining:qty,type,limit:limitPrice||0,
    duration:duration||0,clip:Math.max(1,clip||qty),created:s.t,expires:s.t+(type==='limit'?Math.max(10,duration||180):Math.max(10,duration||90)),
    next:s.t+1,status:'working',filled:0,notional:0,fees:0,arrival:mid(id),guard:guard||'',cancelReason:'',benchmark:mid(id),fills:[]};
  v2.orders.unshift(order);v2.pushNote(`Placed ${order.oid}: ${desk==='buy'?'AM':'BANK'} ${side.toUpperCase()} ${n(qty,0)} ${id} ${type.toUpperCase()}`);
  v2Render();updateUI();return order;
}
function v2ProjectedBankExposure(id,side,qty){return STOCKS.reduce((acc,k)=>{const p=s.bank.pos[k.id].qty+(k.id===id?(side==='buy'?qty:-qty):0);return acc+Math.abs(p*mid(k.id));},0);}
function v2Cancel(oid,reason='cancelled by trader'){
  const o=v2.orders.find(x=>x.oid===oid);if(!o||o.status!=='working')return;
  o.status='cancelled';o.cancelReason=reason;v2.ordersCancelled++;v2.pushNote(`Cancelled ${oid} (${reason})`);v2Render();updateUI();
}
function v2ExecutionAllowed(o,qty){if(o.desk==='buy'){if(o.side==='buy'){let cost=qty*(o.type==='limit'?Math.max(mid(o.id),o.limit):mid(o.id)*1.12);if(cost>s.buy.cash)return false;}else if(qty>s.buy.pos[o.id].qty)return false;}
  if(o.desk==='sell'&&v2ProjectedBankExposure(o.id,o.side,qty)>Math.max(v2.risk.bankLimit*1.35,grossBank()+.01))return false;return true;}
function v2Execute(o,qty){if(s.done)return;if(qty<=0||!v2ExecutionAllowed(o,qty))return false;const before=mid(o.id),trade=v2Walk(o.id,o.side,qty);
  if(o.type==='limit'){
    const crossing=(o.side==='buy'?spreads(o.id).ask<=o.limit:spreads(o.id).bid>=o.limit);
    if(!crossing)return false;
    trade.price=o.side==='buy'?Math.min(trade.price,o.limit):Math.max(trade.price,o.limit);
  }
  let px=trade.price,fee=trade.fee;
  if(o.desk==='buy'){
    if(o.side==='buy'&&qty*px+fee>s.buy.cash)return false;
    if(o.side==='sell'&&qty>s.buy.pos[o.id].qty)return false;
    buyTrade(o.side,o.id,qty,'exchange',{price:px,fee});priceImpact(o.id,o.side,qty);
  }else{bankTrade(o.side,o.id,qty,px,fee,'algorithm '+o.type,trade.adv,false);priceImpact(o.id,o.side,qty);}
  o.remaining-=qty;o.filled+=qty;o.notional+=px*qty;o.fees+=fee;o.fills.push({t:s.t,qty,price:px});
  const slip=(px-before)*(o.side==='buy'?1:-1)*qty;v2.execution.unshift({t:s.t,oid:o.oid,desk:o.desk,side:o.side,id:o.id,qty,px,arrival:o.arrival,slip,fee});
  v2.execution=v2.execution.slice(0,2000);
  if(o.remaining<=0){o.status='filled';v2.ordersFilled++;v2.pushNote(`${o.oid} fully filled at average ${money(o.notional/o.filled,3)}`);}return true;
}
function v2Tick(){
  for(const o of v2.orders){if(o.status!=='working')continue;
    if(s.t>=o.expires){o.status=o.filled?'partial-expired':'expired';o.cancelReason='time-in-force';continue;}
    if(s.t<o.next)continue;
    if(o.type==='limit'){
      const book=v2Depth(o.id),best=o.side==='buy'?book[0].ask:book[0].bid;
      const marketable=o.side==='buy'?best<=o.limit:best>=o.limit;
      if(!marketable){o.next=s.t+1;continue;}
      const volume=Math.floor((o.side==='buy'?book[0].askQty:book[0].bidQty)*(.16+.36*rand()));
      let qty=Math.min(o.remaining,Math.max(1,volume));v2Execute(o,qty);o.next=s.t+3;
    }else if(o.type==='twap'){
      const remainTime=Math.max(1,o.expires-s.t);
      const scheduled = Math.max(1, Math.ceil(o.remaining / Math.max(1, Math.ceil(remainTime / 5))));
      const qty=Math.min(o.remaining,o.clip,Math.max(scheduled,1));v2Execute(o,qty);
      o.next=s.t+Math.max(2,Math.floor(o.duration/Math.ceil(o.qty/o.clip)));
    }
    if(o.status==='working'&&!v2ExecutionAllowed(o,1)){o.status='risk-blocked';o.cancelReason='insufficient buying power or hard limit';v2.pushNote(`${o.oid} blocked by risk checks`);}
  }
  if(s.t%9===0)v2ClientPulse();
  if(s.t%30===0)v2RiskPulse();
}
function v2ClientPulse(){
  for(const c of CLIENTS){const p=v2.clientProfiles[c.id];p.outlook=p.netFlow>3000?'net buyer':p.netFlow< -3000?'net seller':'balanced';if(rand()<.16){p.focus=choice(c.preferred);}}
}
function v2RiskPulse(){const nav=navBuy(),weights=STOCKS.map(k=>({id:k.id,w:s.buy.pos[k.id].qty*mid(k.id)/nav,unreal:s.buy.pos[k.id].qty*(mid(k.id)-s.buy.pos[k.id].cost)}));
  const offenders=weights.filter(k=>k.w>.3+1e-7);for(const k of offenders)v2.pushNote(`BUY-SIDE RISK: ${k.id} concentration ${(k.w*100).toFixed(1)}% (target ≤30%)`);
  for(const k of weights.filter(k=>k.unreal< -v2.risk.stopLoss))v2.pushNote(`LOSS ALERT: ${k.id} open loss ${money(k.unreal)} exceeds $500k review threshold`);
  if(grossBank()>v2.risk.bankLimit)v2.pushNote(`SELL-SIDE RISK: gross exposure ${money(grossBank())} exceeds ${money(v2.risk.bankLimit)}`);
}
function v2SendAlgo(){if(s.done)return;const desk=$('v2Desk').value,id=$('v2Ticker').value,side=$('v2Side').value,type=$('v2Type').value,
 qty=$('v2Qty').value,px=$('v2Limit').value,duration=$('v2Duration').value,clip=$('v2Clip').value;
 v2Order(desk,id,side,qty,type,px,duration,clip);
}
function v2ImpactPreview(){const id=$('v2Ticker').value,side=$('v2Side').value,qty=Math.max(1,Math.floor(Number($('v2Qty').value)||1)),type=$('v2Type').value;
  const ex=v2Walk(id,side,qty),lit=exchangePrice(id,side,qty),book=v2Depth(id);
  $('v2Preview').innerHTML=`<strong>Arrival mid:</strong> ${money(mid(id),3)} · <strong>Best bid/ask:</strong> ${money(book[0].bid,3)} / ${money(book[0].ask,3)}<br><strong>Indicative ladder VWAP:</strong> ${money(ex.price,3)} · <strong>One-shot model:</strong> ${money(lit.price,3)}<br><strong>Estimated slippage:</strong> ${money(ex.adv,2)} · <strong>fee:</strong> ${money(ex.fee,2)}. ${type==='limit'?'Limit orders may not execute and may fill partially.':'Execution depends on available depth and future prices.'}`;
  $('v2LimitWrap').classList.toggle('hidden',type!=='limit');$('v2ClipWrap').classList.toggle('hidden',type!=='twap');
  $('v2Book').innerHTML=book.map((x,i)=>`<tr><td>${n(x.bidQty,0)}</td><td class="positive">${money(x.bid,3)}</td><td>${i+1}</td><td class="negative">${money(x.ask,3)}</td><td>${n(x.askQty,0)}</td></tr>`).join('');
}
function v2RenderOrders(){ $('v2Orders').innerHTML=v2.orders.slice(0,40).map(o=>`<tr><td>${o.oid}</td><td>${o.desk==='buy'?'AM':'BANK'}</td><td>${o.id}</td><td class="${o.side==='buy'?'positive':'negative'}">${o.side.toUpperCase()}</td><td>${o.type.toUpperCase()}</td><td>${n(o.filled,0)}/${n(o.qty,0)}</td><td>${o.filled?money(o.notional/o.filled,3):'—'}</td><td>${escapeHTML(o.status)}</td><td>${o.status==='working'?`<button class="slim" data-cancel="${o.oid}">Cancel</button>`:'—'}</td></tr>`).join('')||'<tr><td colspan="9" class="muted">No algorithmic orders submitted.</td></tr>';
  $('v2Orders').querySelectorAll('[data-cancel]').forEach(el=>el.onclick=()=>v2Cancel(el.dataset.cancel));
}
function v2RenderSignals(){const target=STOCKS.map(k=>({k,ret:stock(k.id).change,change5:stock(k.id).history.length>25?mid(k.id)/stock(k.id).history.at(-25)-1:0}));
  const biggest=[...target].sort((a,b)=>Math.abs(b.change5)-Math.abs(a.change5));
  $('v2Signals').innerHTML=biggest.map(x=>`<tr><td>${x.k.id}</td><td class="${cl(x.ret)}">${pct(x.ret)}</td><td class="${cl(x.change5)}">${pct(x.change5)}</td><td>${n(x.k.beta,2)}</td><td>${pct(v2Imbalance(x.k.id))}</td><td>${money(spreads(x.k.id).spread,3)}</td></tr>`).join('');
}
function v2RenderClients(){ $('v2Clients').innerHTML=CLIENTS.map(c=>{let p=v2.clientProfiles[c.id]||{};return `<tr><td>${escapeHTML(c.name)}</td><td>${escapeHTML(c.style)}</td><td>${p.flow||0}</td><td>${p.won||0}</td><td>${p.rejected||0}</td><td>${Math.round(s.relationships[c.id])}/100</td><td>${escapeHTML(p.outlook||'balanced')}</td></tr>`}).join('');
  const total=v2.execution.length,slip=v2.execution.reduce((a,e)=>a+e.slip,0),avg=total?slip/total:0;
  $('v2ExecStats').innerHTML=`<div class="metric"><div class="lbl">Completed algo orders</div><div class="val">${v2.ordersFilled}</div></div><div class="metric"><div class="lbl">Execution clips</div><div class="val">${total}</div></div><div class="metric"><div class="lbl">Average signed slippage / clip</div><div class="val ${cl(-avg)}">${money(avg,2)}</div></div><div class="metric"><div class="lbl">Risk / execution alerts</div><div class="val">${v2.alerts.length}</div></div>`;
  $('v2Alerts').innerHTML=v2.alerts.slice(0,12).map(x=>`<div class="logline"><span class="muted">${formatTime(x.t)}</span> ${escapeHTML(x.note)}</div>`).join('');
}
function v2RenderAttribution(){
  const base=20000000,nav=navBuy(),b=bench(),cash=s.buy.cash;
  const portfolio=STOCKS.map(k=>{const p=s.buy.pos[k.id],gross=p.qty*(mid(k.id)-p.cost);return {id:k.id,qty:p.qty,mark:p.qty*mid(k.id),unreal:gross,weight:p.qty*mid(k.id)/nav,delta:mid(k.id)/k.start-1};});
  $('v2Attribution').innerHTML=portfolio.map(x=>`<tr><td>${x.id}</td><td>${n(x.qty,0)}</td><td>${pct(x.weight)}</td><td class="${cl(x.unreal)}">${money(x.unreal,2)}</td><td class="${cl(x.delta)}">${pct(x.delta)}</td></tr>`).join('');
  const inventory=STOCKS.map(k=>({id:k.id,p:s.bank.pos[k.id],px:mid(k.id)}));
  $('v2Exposure').innerHTML=inventory.map(x=>`<tr><td>${x.id}</td><td>${signed(x.p.qty,0)}</td><td>${money(x.p.qty*x.px,0)}</td><td class="${cl(x.p.qty*(x.px-x.p.cost))}">${money(x.p.qty*(x.px-x.p.cost),2)}</td></tr>`).join('');
  const unreal=portfolio.reduce((a,x)=>a+x.unreal,0),real=s.buy.realized,ret=(nav/base-1)*100,benchRet=(b/base-1)*100;
  $('v2PnlBridge').innerHTML=`<strong>Asset management:</strong> realised trading P/L ${money(real,2)} · open P/L ${money(unreal,2)} · paid fees ${money(s.buy.fees,2)} · NAV ${money(nav,2)}<br><strong>Performance:</strong> ${ret.toFixed(2)}% vs equal-weight benchmark ${benchRet.toFixed(2)}% · excess ${(ret-benchRet).toFixed(2)} percentage points<br><strong>Dealer:</strong> mark-to-market net P/L ${money(navBank(),2)} · commissions ${money(s.bank.comm,2)} · paid hedge fees ${money(s.bank.fees,2)} · gross inventory ${money(grossBank(),2)}<br><span class="muted tiny">Dealer gross trading result is not commission: the bank also bears inventory movements and execution costs. Unrealised P/L is marked to current simulated mid.</span>`;
  $('v2TradeQuality').innerHTML=v2.execution.slice(0,30).map(e=>`<tr><td>${formatTime(e.t)}</td><td>${e.oid}</td><td>${e.id}</td><td>${n(e.qty,0)}</td><td>${money(e.px,3)}</td><td class="${cl(-e.slip)}">${money(e.slip,2)}</td></tr>`).join('')||'<tr><td colspan="6" class="muted">Submit an algorithmic order to see execution analysis.</td></tr>';
}
function v2Render(){if(!$('v2Desk')||!s)return;
  if(uiPage==='execution'){v2ImpactPreview();v2RenderOrders();v2RenderSignals();v2RenderClients();}
  if(uiPage==='analytics'){/* legacy scorecard remains available; extended review is under Risk & Client Intelligence */}
  if(uiPage==='risk'){v2RenderClients();v2RenderAttribution();}
}
// Fix the v1 order-book rendering side effect: repainting the UI no longer consumes the market RNG.
renderDepth=function(){const book=v2Depth(selected);$('depth').innerHTML=book.slice(0,5).map(x=>`<div><span class="positive">${money(x.bid,3)} · ${n(x.bidQty,0)}</span><span class="negative">${n(x.askQty,0)} · ${money(x.ask,3)}</span></div>`).join('')+'<div class="tiny muted">Deterministic synthetic liquidity ladder. Real exchanges have queue priority and fragmented liquidity.</div>';};
// Give client agents visible, persistent histories and event-sensitive preferences.
const __v2OriginalSpawn=spawnRFQ;
spawnRFQ=function(){const prior=s.bank.rfqTotal;__v2OriginalSpawn();if(s.bank.rfqTotal<=prior)return;
  const r=s.rfqs[0],c=CLIENTS.find(c=>c.id===r.client),p=v2.clientProfiles[r.client];if(!p)return;
  const momentum=stock(r.idTicker).change, recentNews=s.news.find(e=>e.ticker===r.idTicker&&s.t-e.t<100),signal=(recentNews?.shock||0)*30+momentum*.8;
  if(c.style==='growth'&&signal>.015)r.side='buy';
  if(c.style==='defensive'&&s.news.some(e=>e.ticker==='MACRO'&&e.shock<-.01&&s.t-e.t<130))r.side=r.idTicker==='KO'?'buy':r.side;
  if(c.style==='event'&&recentNews)r.side=recentNews.shock>0?'buy':'sell';
  if(c.style==='quant'&&Math.abs(signal)>.03)r.side=signal>0?'sell':'buy';
  p.flow++;p.lastOrder=s.t;p.focus=r.idTicker;
};
const __v2OriginalEvaluate=evaluateQuote;
evaluateQuote=function(){let r=currentRFQ(),before=r&&{id:r.id,client:r.client,side:r.side,qty:r.remaining,status:r.state};
  if(!before)return __v2OriginalEvaluate();const count=s.bank.quotes;__v2OriginalEvaluate();
  if(s.bank.quotes>count){let r2=s.rfqs.find(x=>x.id===before.id),p=v2.clientProfiles[before.client];
    if(p&&r2){let response=s.quotes[0];if(response.accept){p.won++;p.netFlow+=(before.side==='buy'?1:-1)*response.fill;}else p.rejected++;}}
};
const __v2OriginalStep=stepSecond;
stepSecond=function(){const old=s.t;__v2OriginalStep();if(s.t>old){v2Tick();if(s.t%15===0&&s.t<1800)v2GenerateClientInsight();}};
function v2GenerateClientInsight(){let m=CLIENTS[Math.floor(rand()*CLIENTS.length)],p=v2.clientProfiles[m.id],risk=s.news.find(n=>n.ticker===p.focus);
  const phrase=m.style==='growth'?'upside catalysts versus valuation':m.style==='macro'?'rates and macro-sensitive beta':m.style==='defensive'?'cash flow resilience':m.style==='event'?'deal probability and announcement risk':'liquidity and short-term reversion';
  s.messages.push({t:s.t,client:m.id,who:m.name,text:`Our desk is focusing on ${phrase}. ${p.focus} remains on the watchlist${risk?', particularly after recent headlines':''}. Please show executable liquidity if available.`});
  s.messages=s.messages.slice(-160);
}
const __v2OriginalReset=reset;
reset=function(){__v2OriginalReset();v2Init();v2Render();};
const __v2OriginalUpdate=updateUI;
updateUI=function(){__v2OriginalUpdate();v2Render();};
const __v2OriginalShowPage=showPage;
showPage=function(page){__v2OriginalShowPage(page);v2Render();};
function v2Save(){try{localStorage.setItem('traderlab-v2',JSON.stringify({version:2,seed:seedBase,rng:random.state(),difficulty:$('difficulty').value,data:s,extended:JSON.parse(JSON.stringify(v2,(key,value)=>typeof value==='function'?undefined:value))}));toast('Version 2 simulation saved in this browser.');}catch(e){toast('Save failed. Export your session instead.');}}
function v2Load(){try{const raw=localStorage.getItem('traderlab-v2');if(!raw)return toast('No Version 2 session is saved.');let file=readSession(raw);if(file.version!==2||!file.data?.stocks||!file.extended?.orders)return toast('Saved data is not a compatible v2 session.');
  clearInterval(timer);timer=null;seedBase=file.seed;$('seed').value=seedBase;$('difficulty').value=file.difficulty;s=file.data;s.run=false;random=seeded(seedBase+s.t*7919+1,file.rng);v2Init();Object.assign(v2,file.extended);selectedRFQ=s.rfqs.find(x=>x.state==='open')?.id||null;$('toggle').textContent='▶ Start';populateSelectors();showPage('buy');toast('Version 2 session loaded.');
  }catch(e){toast('Unable to load saved simulation.');}}
function v2Export(){download('traderlab-v2-session-'+seedBase+'.json',JSON.stringify({version:2,seed:seedBase,rng:random.state(),difficulty:$('difficulty').value,saved:new Date().toISOString(),data:s,extended:v2},null,2),'application/json');}
function v2ImportFile(file){if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const parsed=readSession(reader.result);if(parsed.version!==2||!parsed.data?.stocks||!parsed.extended?.orders)throw Error('Not a v2 export');
clearInterval(timer);timer=null;seedBase=parsed.seed;$('seed').value=seedBase;$('difficulty').value=parsed.difficulty;s=parsed.data;s.run=false;v2Init();Object.assign(v2,parsed.extended);random=seeded(seedBase+s.t*7919+1,parsed.rng);selectedRFQ=s.rfqs.find(x=>x.state==='open')?.id||null;populateSelectors();$('toggle').textContent='▶ Start';updateUI();toast('Version 2 file imported.');}catch(e){toast('Import failed: incompatible or invalid file.');}};reader.readAsText(file);}
function v2Bind(){['v2Desk','v2Ticker','v2Side','v2Qty','v2Type','v2Limit','v2Duration','v2Clip'].forEach(id=>$(id).addEventListener('input',v2ImpactPreview));
  $('v2Ticker').addEventListener('change',()=>{$('v2Limit').value=(spreads($('v2Ticker').value)[$('v2Side').value==='buy'?'ask':'bid']).toFixed(2);v2ImpactPreview();});
  $('v2Submit').onclick=v2SendAlgo;$('v2Save').onclick=v2Save;$('v2Load').onclick=v2Load;$('v2Export').onclick=v2Export;
  $('v2Import').onchange=e=>{v2ImportFile(e.target.files[0]);e.target.value='';};
  $('v2HedgeAll').onclick=()=>{for(const k of STOCKS){let qty=s.bank.pos[k.id].qty;if(qty){const side=qty>0?'sell':'buy';let remaining=Math.abs(qty);let chunks=0;while(remaining>0&&chunks++<50){let clip=Math.min(remaining,Math.max(500,Math.floor(k.liq/3)));v2Order('sell',k.id,side,clip,'twap',0,Math.max(20,Math.ceil(clip/500)*6),Math.max(100,Math.ceil(clip/4)),null);remaining-=clip;}}}toast('Inventory flattening algorithms submitted, subject to risk and liquidity.');};
  $('v2ExportExecution').onclick=()=>{const f=['t','oid','desk','side','id','qty','px','arrival','slip','fee'];download('traderlab-v2-execution.csv',[f.join(','),...v2.execution.map(e=>f.map(k=>e[k]).join(','))].join('\r\n'),'text/csv');};
  $('v2RiskLimit').value=v2.risk.bankLimit;
  $('v2RiskLimit').onchange=()=>{let v=Number($('v2RiskLimit').value);if(!Number.isFinite(v)||v<100000||v>20000000)return toast('Bank risk limit must be $100k to $20m');v2.risk.bankLimit=v;v2Render();toast('Bank gross risk limit updated.');};
}
// The first reset already happened in v1 bootstrap. Upgrade its state and install v2 bindings.
v2Init();v2Bind();updateUI();

