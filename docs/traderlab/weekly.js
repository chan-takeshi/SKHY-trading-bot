"use strict";
// This pure model also runs on the server, which prices and scores ranked turns.
var Weekly = (() => {
  const symbols=["GOOGL","NKE","KO","BA","PFE"];
  const starts=[140,105,58,190,31], risk=[.024,.028,.012,.032,.021];
  const capital=100000, rounds=12;
  const strategies=["Meridian","Harbour","Switchback","Relay","Crosswind","Keystone"];
  const news=[
    ["Cloud bookings beat the desk forecast","Cloud investment lifts near-term costs"],
    ["Footwear orders recover at wholesalers","Retailers cut footwear orders"],
    ["Bottlers secure cheaper packaging","Currency moves weigh on beverage sales"],
    ["Aircraft deliveries accelerate","Supplier delays slow aircraft deliveries"],
    ["A trial update lifts pipeline expectations","A trial readout moves to next quarter"]
  ];
  function random(seed){
    let x=seed>>>0;
    return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
  }
  function challenge(date=new Date()){
    const monday=new Date(date);
    monday.setUTCHours(0,0,0,0);monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
    const week=monday.toISOString().slice(0,10);
    const seed=Array.from(week).reduce((h,d)=>Math.imul(h^d.charCodeAt(0),16777619)>>>0,2166136261);
    const rng=random(seed),pool=strategies.slice();
    const first=pool.splice(Math.floor(rng()*pool.length),1)[0];
    return {week,seed,rounds,rivals:[first,pool[Math.floor(rng()*pool.length)]],difficulty:"Normal"};
  }
  function validAction(a){
    return !!a && symbols.includes(a.symbol) && [0,25,50,75,100].includes(a.allocation);
  }
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  function view(c,actions=[]){
    if(!Array.isArray(actions)||actions.length>rounds||!actions.every(validAction)) throw Error("Invalid weekly decisions");
    const rng=random(c.seed^0x83c325), prices=starts.slice(),last=starts.map(()=>0);
    const books=["You",...c.rivals].map(name=>({name,cash:capital,shares:symbols.map(()=>0),equity:capital,peak:capital,drawdown:0,invested:false}));
    const history=[{round:0,equity:capital}];let headline="",previous=null;
    function score(b){return b.invested?Math.round(clamp(30+(b.equity/capital-1)*300,0,60)+clamp(40*(1-b.drawdown/(capital*.10)),0,40)):0;}
    for(let t=0;t<=actions.length && t<rounds;t++){
      const k=Math.floor(rng()*5),positive=rng()>.5, macro=(rng()-.5)*.018;
      headline=symbols[k]+" · "+news[k][positive?0:1];
      if(t===actions.length) break;
      const next=prices.map((p,j)=>Math.round(Math.max(1,p*(1+macro+(rng()-.5)*risk[j]*2+(j===k?(positive?1:-1)*risk[j]*.60:0)))*100)/100);
      function rival(name){
        let j=k,allocation=50;
        const rank=fn=>symbols.map((_,i)=>i).sort((a,b)=>fn(b)-fn(a))[0];
        if(name==="Meridian"){j=rank(i=>last[i]);allocation=75;}
        if(name==="Harbour"){j=rank(i=>-risk[i]);allocation=50;}
        if(name==="Switchback"){j=rank(i=>-last[i]);allocation=75;}
        if(name==="Relay"){j=positive?k:(k+1)%5;allocation=positive?75:25;}
        if(name==="Crosswind"){j=rank(i=>last[i]/risk[i]);allocation=100;}
        if(name==="Keystone"){j=t%5;allocation=50;}
        return {symbol:symbols[j],allocation};
      }
      for(const [i,b] of books.entries()){
        const a=i?rival(b.name):actions[t],selection=symbols.indexOf(a.symbol),old=b.equity;
        const target=Math.floor(old*a.allocation/100/(prices[selection]*1.001));
        for(const [j,n] of b.shares.entries()){
          const sell=Math.max(0,n-(j===selection?target:0));b.cash+=sell*prices[j]*.999;b.shares[j]-=sell;
        }
        const buy=Math.min(Math.max(0,target-b.shares[selection]),Math.floor(b.cash/(prices[selection]*1.001)));
        b.cash-=buy*prices[selection]*1.001;b.shares[selection]+=buy;
        b.invested ||= b.shares[selection]>0;
        b.equity=b.cash+b.shares.reduce((total,n,j)=>total+n*next[j],0);
        b.peak=Math.max(b.peak,b.equity);b.drawdown=Math.max(b.drawdown,b.peak-b.equity);
        if(!i){previous={...a,change:b.equity-old};history.push({round:t+1,equity:b.equity});}
      }
      for(let j=0;j<prices.length;j++){last[j]=next[j]/prices[j]-1;prices[j]=next[j];}
    }
    const b=books[0],done=actions.length===rounds;
    return {round:actions.length,done,prices:Object.fromEntries(symbols.map((s,j)=>[s,prices[j]])),headline:done?"Market closed":headline,
      equity:b.equity,pnl:b.equity-capital,drawdown:b.drawdown,score:score(b),history,previous,
      standings:books.map(x=>({name:x.name,score:score(x),pnl:x.equity-capital})).sort((a,b)=>b.score-a.score||b.pnl-a.pnl)};
  }
  return {challenge,view,validAction};
})();
