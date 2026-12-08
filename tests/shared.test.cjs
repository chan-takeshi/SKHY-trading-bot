const {test}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),{DatabaseSync}=require("node:sqlite");
const root=path.resolve(__dirname,".."),web=fs.existsSync(path.join(root,"docs/index.html"))?"docs":"dist";
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const code=read(web+"/traderlab/weekly.js")+"\n"+read("worker/api.mjs");
const worker=import("data:text/javascript;base64,"+Buffer.from(code).toString("base64")).then(m=>m.default);
function database(){
  const sqlite=new DatabaseSync(":memory:");
  sqlite.exec(read("drizzle/0000_traderlab.sql"));
  return {prepare(sql){
    const statement=sqlite.prepare(sql);let args=[];
    return {bind(...items){args=items;return this;},async first(){return statement.get(...args);},async all(){return {results:statement.all(...args)};},
      async run(){return {meta:{changes:statement.run(...args).changes}};}};
  }};
}
function site(){
  const db=database();return async (url,body,user="first-player")=>{
    const headers={"Content-Type":"application/json"};if(user)headers["oai-authenticated-user-id"]=user;
    const req=new Request("https://example.com/api/"+url,{method:body===undefined?"GET":"POST",headers,body:body===undefined?undefined:JSON.stringify(body)});
    const result=await (await worker).fetch(req,{DB:db});return {status:result.status,...await result.json()};
  };
}
test("ranked progress is authenticated, atomic and cannot be replaced by a replay or client score",async()=>{
  const api=site();assert.equal((await api("weekly",undefined,"")).status,401);
  const first=await api("weekly/start",{}),second=await api("weekly/start",{},"other-player");
  assert.deepEqual(first.challenge,second.challenge);assert.equal(first.attempt.round,0);
  const action={symbol:"GOOGL",allocation:50},move={week:first.challenge.week,round:0,action,score:100};
  const copies=await Promise.all([api("weekly/turn",move),api("weekly/turn",move)]);
  assert.deepEqual(copies.map(r=>r.status).sort(),[200,409]);assert.equal((await api("weekly/start",{})).attempt.round,1);
  for(let round=1;round<12;round++) assert.equal((await api("weekly/turn",{...move,round})).status,200);
  const mine=await api("weekly");assert.equal(mine.attempt.done,true);assert.equal(mine.board.length,1);assert.equal(mine.board[0].mine,true);
  assert.equal((await api("weekly/start",{})).attempt.round,12);assert.equal((await api("weekly/turn",move)).status,409);
  const theirs=await api("weekly",undefined,"other-player");assert.equal(theirs.attempt.round,0);assert.equal(theirs.board[0].mine,false);
  assert.match(theirs.board[0].name,/^Desk /);assert.doesNotMatch(JSON.stringify(theirs.board),/first-player/);
});
test("journal ownership, report deduplication, and distinct-player usage counts survive retries",async()=>{
  const api=site(),run={id:"journal-run-a-buy",seed:26,desk:"buy",duration:30,goal:"Reduce peak exposure",version:1,difficulty:"normal",exposure:120,drawdown:8,pnl:-4,score:56,finishedAt:new Date().toISOString()};
  assert.equal((await api("journal",run)).ok,true);await api("journal",run);
  assert.deepEqual((await api("journal")).runs,[run]);assert.deepEqual((await api("journal",undefined,"other")).runs,[]);
  const report={id:"sample-message",kind:"coaching",rating:"partly",reason:"next-step",context:{desk:"sell",time:125,seed:1001,screen:"match"}};
  await api("feedback",report);await api("feedback",report);
  assert.equal((await api("feedback",{id:"new-report-id",kind:"problem",category:"bug",message:"Order ticket focus"})).ok,true);
  assert.equal((await api("feedback",{...report,rating:"invalid"})).status,400);
  await api("milestone",{event:"first-fill"});await api("milestone",{event:"first-fill"});
  const stats=await api("insights");assert.equal(stats.ratings[0].count,1);assert.equal(stats.milestones[0].count,1);assert.equal(stats.problems[0].count,1);
});
