const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const base = ["../dist","../docs"].map(p=>path.join(__dirname,p)).find(p=>existsSync(path.join(p,"instrument-bars.js")));
const source = name=>readFileSync(path.join(base,name),"utf8");
const ctx = vm.createContext({});
vm.runInContext(["instruments.js","instrument-bars.js","instrument-chart.js"].map(source).join("\n"),ctx);
const {profiles,bars,hourly} = vm.runInContext("({profiles:instrumentProfiles,bars:instrumentBars,hourly:instrumentChart.hourly})",ctx);

test("every configured profile has a rationale and ordered, valid OHLCV bars",()=>{
  assert.equal(Object.keys(profiles).length,60);
  assert.deepEqual(Object.keys(profiles).sort(),Object.keys(bars).sort());
  for(const [ticker,series] of Object.entries(bars)){
    assert.ok(profiles[ticker].role && series.length>=48,ticker);
    series.forEach(([t,o,h,l,c,v],i)=>{
      assert.ok(i===0 || t>series[i-1][0]);
      assert.ok(l>0 && l<=Math.min(o,c) && h>=Math.max(o,c));
      assert.ok(Number.isInteger(v) && v>=0);
    });
  }
});

test("hourly candles are anchored to the open and preserve each session's closing half-hour",()=>{
  for(const rows of Object.values(bars)){
    const result = hourly(rows);
    assert.equal(rows.reduce((v,b)=>v+b[5],0),result.reduce((v,b)=>v+b[5],0));
    for(const [start,o,h,l,c,v] of result){
      const parts=rows.filter(b=>b[0]>=start && b[0]<start+3600);
      assert.deepEqual([o,h,l,c,v],[parts[0][1],Math.max(...parts.map(b=>b[2])),Math.min(...parts.map(b=>b[3])),parts.at(-1)[4],parts.reduce((sum,b)=>sum+b[5],0)]);
    }
    assert.equal(result[0][0],rows[0][0]);
    assert.equal(result.at(-1)[0]+900,rows.at(-1)[0]);
  }
});

