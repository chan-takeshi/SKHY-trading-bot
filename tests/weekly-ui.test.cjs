const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readFileSync,existsSync}=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");
const dir=process.env.WEEKLY_MODEL_DIR||path.join(root,existsSync(path.join(root,"docs"))?"docs":"dist","traderlab");
const ui=existsSync(path.join(__dirname,"weekly-ui.js"))?__dirname:dir;
const settle=()=>new Promise(resolve=>setImmediate(resolve));

function fixture(protocol="https:",cache=new Map()){
  const events={},fields={"#weekly-symbol":{value:"NKE"},"#weekly-allocation":{value:"50"},"#weekly-preview":{},"#weekly-round":{focus(){}}};
  const el={innerHTML:"",addEventListener:(k,fn)=>events[k]=fn,querySelector:k=>fields[k]};
  const state={actions:null,turns:0,reads:0,failRead:false,conflict:false,lostReply:false};
  const json=data=>({ok:true,headers:{get:()=>"application/json"},json:async()=>data});
  const context=vm.createContext({Intl,setTimeout,clearTimeout,AbortController,location:{protocol},
    localStorage:{setItem:(k,v)=>cache.set(k,v),getItem:k=>cache.get(k)},
    document:{getElementById:()=>el},fetch:async(url,opt)=>{
      const challenge=vm.runInContext("Weekly.challenge()",context);
      if(url==="/api/weekly") {state.reads++;if(state.failRead) return {ok:true,headers:{get:()=>"text/html"}};}
      if(url==="/api/weekly/start") state.actions??=[];
      if(url==="/api/weekly/turn"){
        const {round,week,action}=JSON.parse(opt.body);assert.equal(challenge.week,week);
        state.turns++;
        if(state.conflict||round!==state.actions.length) return {ok:false};
        state.actions.push(action);
        if(state.lostReply){state.lostReply=false;throw Error("connection lost after commit");}
      }
      const actions=state.actions;
      return json({challenge,attempt:actions&&{round:actions.length,actions:actions.slice(),done:actions.length===12},board:[]});
    }});
  vm.runInContext(readFileSync(path.join(dir,"weekly.js"),"utf8"),context);
  vm.runInContext(readFileSync(path.join(ui,"weekly-ui.js"),"utf8"),context);
  return {el,fields,state,open:()=>vm.runInContext("weeklyOpen()",context),
    click:async cmd=>{events.click({target:{closest:()=>({dataset:{weekAction:cmd}})}});await settle();},
    submit:async()=>{events.submit({preventDefault(){},target:{id:"weekly-order"}});await settle();}};
}
test("ranked decisions use server state, reconcile a lost reply, and unlock practice after the first close",async()=>{
  const f=fixture();await f.open();assert.match(f.el.innerHTML,/Start ranked attempt/);
  await f.click("start");assert.match(f.el.innerHTML,/Round 1 of 12/);
  f.state.lostReply=true;await f.submit();
  assert.match(f.el.innerHTML,/Round 2 of 12/);assert.equal(f.state.actions.length,1);
  f.state.conflict=true;await f.submit();assert.equal(f.state.actions.length,1);
  assert.match(f.el.innerHTML,/latest saved round/);f.state.conflict=false;
  for(let i=1;i<12;i++) await f.submit();
  assert.match(f.el.innerHTML,/Final result/);assert.match(f.el.innerHTML,/Replay in practice/);
  const calls=f.state.turns;await f.click("practice");await f.submit();
  assert.equal(f.state.turns,calls);assert.match(f.el.innerHTML,/Round 2 of 12/);
  await f.click("ranked");assert.match(f.el.innerHTML,/Final result/);
});
test("unconnected and file users have real local practice and never receive a fabricated shared board",async()=>{
  const cache=new Map(),one=fixture("file:",cache);await one.open();
  assert.equal(one.state.reads,0);await one.click("practice");await one.submit();
  assert.match(one.el.innerHTML,/Round 2 of 12/);assert.match(one.el.innerHTML,/Shared standings are available/);
  const two=fixture("https:",cache);two.state.failRead=true;await two.open();
  assert.match(two.el.innerHTML,/Resume local practice/);await two.click("practice");
  assert.match(two.el.innerHTML,/Round 2 of 12/);assert.equal(two.state.turns,0);
});
