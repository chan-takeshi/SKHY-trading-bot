const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {test}=require("node:test"),assert=require("node:assert/strict");
const candidates=[path.join(__dirname,"journal.js"),...["dist","docs"].map(dir=>path.join(__dirname,"..",dir,"traderlab","journal.js"))];
const code=fs.readFileSync(candidates.find(fs.existsSync),"utf8");
function example({disk=new Map(),network}={}) {
  const fields={journalBrief:{dataset:{},innerHTML:""}, difficulty:{value:"normal"}};
  let seq=0;
  const ctx=vm.createContext({
    Intl,Date,fetch:network,location:{protocol:network?"https:":"file:"},crypto:{randomUUID:()=>("example-run-"+ ++seq)},
    window:{addEventListener(){}},document:{addEventListener(){},querySelector(){return null;}},
    localStorage:{get length(){return disk.size},key:i=>[...disk.keys()][i],getItem:k=>disk.get(k)??null,setItem:(k,v)=>disk.set(k,v)},
    $:id=>fields[id], grade:(book,stats,desk)=>({score:book.score,m:{pnl:book.pnl}}),
    formatTime:t=>Math.floor(t/60)+":"+String(t%60).padStart(2,"0")
  });
  vm.runInContext(code,ctx);
  vm.runInContext(`var s,seedBase=28,uiPage='brief',reviewDesk='buy',v2={orders:[]};
    function newState(){
      s={scenarioVersion:1,t:0,done:false,buy:{trades:0,pnl:0,score:0},bank:{trades:0,quotes:0,pnl:0,score:0},
      match:{start:0,user:{buy:{maxExposure:0,drawdown:0},sell:{maxExposure:0,drawdown:0}}}};
      return journalStart();
    }
    function goal(g){tradeJournal.handle({target:{value:g,hasAttribute:k=>k==="data-journal-goal"}});}
    function finish(exposure,drawdown,pnl,t){Object.assign(s.buy,{trades:1,pnl,score:80});
      Object.assign(s.match.user.buy,{maxExposure:exposure,drawdown});
      s.t=t;s.done=true;journalFinish();}`,ctx);
  return {run:c=>vm.runInContext(c,ctx),disk};
}
test("goals persist, loaded sessions use stable IDs, and comparison separates scenarios, desks and difficulties",()=>{
  const app=example();
  app.run("newState();goal('Reduce peak exposure');finish(100,40,80,45);journalFinish()");
  assert.equal(app.run("s.journal.goal"),"Reduce peak exposure");
  const snapshot=app.run("JSON.stringify(s)");
  assert.equal([...app.disk.keys()].filter(k=>k.includes(".run.")).length,2);
  app.run("newState();finish(75,20,70,30)");
  const comparison=app.run("journalHTML('buy')");
  assert.match(comparison,/Peak exposure fell by \$25.00/);
  assert.match(comparison,/0:45/);assert.match(comparison,/different times/);assert.match(comparison,/\$40.00/);
  assert.doesNotMatch(app.run("journalHTML('sell')"),/\$40.00/);
  app.run("$('difficulty').value='hard';newState();finish(45,1,2,30)");
  assert.doesNotMatch(app.run("journalHTML('buy')"),/data-journal-compare/);
  app.run("seedBase=29;newState();finish(15,1,2,30)");
  assert.doesNotMatch(app.run("journalHTML('buy')"),/data-journal-compare/);
  const size=app.disk.size;
  app.run("newState();s.practice={desk:'buy'};finish(55,20,5,120)");
  assert.equal(app.disk.size,size);assert.equal(app.run("journalHTML('buy')"),"");
  const restored=example({disk:app.disk});
  restored.run("s=JSON.parse("+JSON.stringify(snapshot)+");journalFinish()");
  assert.equal(app.disk.size,size);
});
test("hosted runs use personal scope and send real values for both books",async()=>{
  const sent=[],network=async(url,options)=>{
    assert.equal(url,"/api/journal");
    if(options.method==="POST") sent.push(JSON.parse(options.body));
    return {ok:true,headers:{get:()=>"application/json"},json:async()=>({scope:"tester",runs:[]})};
  };
  const app=example({network});
  app.run("newState()");
  await app.run("tradeJournal.sync()");
  app.run("goal('Limit drawdown');finish(100,40,80,45)");
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(sent.length,2);assert.equal(sent.find(r=>r.desk==="buy").drawdown,40);
  assert.match(app.run("journalHTML('buy')"),/Saved to your journal/);
  assert.ok([...app.disk.keys()].some(k=>k.includes("account.tester.run.")));
});
