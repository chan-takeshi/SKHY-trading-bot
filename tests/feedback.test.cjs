const {test} = require("node:test");
const assert = require("node:assert/strict");
const {readFileSync,existsSync} = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {webcrypto} = require("node:crypto");
const filename = [path.join(__dirname,"feedback.js"),path.join(__dirname,"../dist/feedback.js"),path.join(__dirname,"../docs/feedback.js"),path.join(__dirname,"../dist/traderlab/feedback.js"),path.join(__dirname,"../docs/traderlab/feedback.js")].find(existsSync);
const script = readFileSync(filename,"utf8");

function store() {
  const data=new Map();
  return {get length(){return data.size;},key:i=>[...data.keys()][i],getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
function client(address,localStorage,fetchFn,sim=false) {
  const listeners={},events={},nodes={},coach={dataset:{sdCoach:"buy"},matches:q=>q==="form[data-sd-coach]",querySelector:s=>nodes[s]??={}};
  let form,dl;
  const document={baseURI:address,
    addEventListener:(n,fn)=>listeners[n]=fn,
    querySelector:q=>q==='[data-sd-coach="buy"]'?coach:null,
    body:{append(){}},
    createElement() {
      const controls = {};
      form={hidden:false,values:{},querySelector:s=>controls[s]??={focus(){}},reset(){this.values={};},matches:q=>q==="form[data-sd-problem]"};
      const details={hidden:true,querySelector:s=>controls[s]??={}};
      dl={open:false,setAttribute(){},addEventListener(){},showModal(){this.open=true;},close(){this.open=false;},
        querySelector:q=>q==="[data-sd-problem]"?form:q==="[data-sd-saved]"?details:(controls[q]??={})};
      return dl;
    }
  };
  const instance=vm.createContext({crypto:webcrypto,URL,location:new URL(address),document,localStorage,window:{addEventListener:(n,fn)=>events[n]=fn},
    fetch:fetchFn,AbortController,setTimeout,clearTimeout,FormData:class {constructor(f){this.f=f;}get(k){return this.f.values[k];}}});
  if(sim) vm.runInContext("let s={stocks:{},t:91},uiPage='match',reviewDesk='sell',seedBase=1234",instance);
  vm.runInContext(script,instance);
  return {
    instance,events,coach,
    rate:async(rating,reason)=>{
      listeners.change({target:{closest:()=>coach,type:"radio",value:rating}});
      if(reason) listeners.change({target:{closest:()=>coach,name:"reason",value:reason}});
      await listeners.submit({preventDefault(){},target:coach});
    },
    report:async(withContext)=>{
      const button={matches:q=>q==="[data-report],[data-sd-outbox]"};
      listeners.click({preventDefault(){},target:{closest:()=>button}});
      form.values={category:"bug",message:"My chart stopped moving.",include:withContext?"on":null};
      await listeners.submit({preventDefault(){},target:form});
    }
  };
}
const received={ok:true,json:async()=>({ok:true})};
test("coaching submissions keep the chosen reason for partial ratings and queue on failed acknowledgement",async()=>{
  const queue=store(), seen=[];
  let delivered=false;
  const c=client("https://example.chatgpt.site/",queue,async(url,opts)=>{
    seen.push(JSON.parse(opts.body));
    return delivered?received:{ok:true,json:async()=>({ok:false})};
  });
  await c.rate("partly","missing-trade-detail");
  assert.equal(queue.length,1);
  assert.deepEqual([seen[0].kind,seen[0].rating,seen[0].reason],["coaching","partly","missing-trade-detail"]);
  assert.match(c.coach.outerHTML,/saved on this device/);
  delivered=true;
  c.events.online();
  await new Promise(resolve=>setTimeout(resolve,10));
  assert.equal(queue.length,0);
  assert.equal(seen[0].id,seen[1].id);
});
test("offline feedback stays on device and has a local export action",async()=>{
  let contacted=false;
  const queue=store(),c=client("file:///c:/reports/SPY-Signal-Desk.html",queue,async()=>{contacted=true;return received;});
  await c.rate("yes","other");
  assert.equal(contacted,false);
  const item=JSON.parse(queue.getItem(queue.key(0)));
  assert.equal(item.reason,undefined);
  assert.match(c.coach.outerHTML,/View saved feedback/);
});
test("problem reports send simulation context only after opt-in",async()=>{
  const sent=[];
  const c=client("https://example.chatgpt.site/traderlab/",store(),async(url,opts)=>{sent.push(JSON.parse(opts.body));return received;},true);
  await c.report(false);
  await c.report(true);
  assert.equal(sent[0].context,undefined);
  assert.deepEqual(sent[1].context,{screen:"match",desk:"sell",time:91,seed:1234});
  assert.equal(sent[1].category,"bug");
  assert.match(sent[1].message,/chart stopped/);
});

