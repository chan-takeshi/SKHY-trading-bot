// The build prepends the shared Weekly model and the immutable web assets.
const outcome=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const bounded=(s,n)=>typeof s==="string"&&s.length<=n;
const identifier=s=>typeof s==="string"&&/^[a-zA-Z0-9_-]{8,100}$/.test(s);
const number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const events=["first-fill","session-finished","opened-replay"];
async function alias(id){
  const sum=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(id)));
  return Array.from(sum.slice(0,6),i=>i.toString(16).padStart(2,"0")).join("");
}
async function weeklyState(db,c,user){
  const row=await db.prepare("SELECT round, actions FROM attempts WHERE week=? AND owner=?").bind(c.week,user).first();
  const scored="SELECT owner,alias,score,pnl,RANK() OVER(ORDER BY score DESC, pnl DESC) AS place FROM attempts WHERE week=? AND score IS NOT NULL";
  const board=await db.prepare("SELECT alias,score,pnl,place AS rank,(owner=?) AS mine FROM ("+scored+") ORDER BY rank,alias LIMIT 50").bind(user,c.week).all();
  return {challenge:c,attempt:row?{round:row.round,actions:JSON.parse(row.actions),done:row.round===c.rounds}:null,board:board.results.map(r=>({...r,name:r.alias,mine:!!r.mine}))};
}
async function api(req,env,url){
  const user=req.headers.get("oai-authenticated-user-id");
  if(!user) return outcome({error:"Sign in to use shared TraderLab features."},401);
  if(!env.DB) return outcome({error:"Shared storage is unavailable."},503);
  const db=env.DB.withSession?.("first-primary")??env.DB,route=url.pathname.slice(4);
  const now=new Date(),ts=now.toISOString();
  if(req.method==="GET"){
    if(route==="/weekly") return outcome(await weeklyState(db,Weekly.challenge(now),user));
    if(route==="/journal"){
      const {results}=await db.prepare("SELECT entry FROM journal WHERE owner=? ORDER BY finished_at DESC LIMIT 100").bind(user).all();
      return outcome({scope:await alias(user),runs:results.map(x=>JSON.parse(x.entry))});
    }
    if(route==="/insights"){
      const rows=await db.prepare("SELECT event,COUNT(*) AS count FROM milestones GROUP BY event").all();
      const ratings=await db.prepare("SELECT rating,COUNT(*) AS count FROM feedback WHERE kind='coaching' GROUP BY rating").all();
      const reasons=await db.prepare("SELECT reason,COUNT(*) AS count FROM feedback WHERE kind='coaching' AND reason IS NOT NULL GROUP BY reason").all();
      const problems=await db.prepare("SELECT category,COUNT(*) AS count FROM feedback WHERE kind='problem' GROUP BY category").all();
      return outcome({milestones:rows.results,ratings:ratings.results,reasons:reasons.results,problems:problems.results});
    }
    return outcome({error:"Unknown route"},404);
  }
  if(req.method!=="POST") return outcome({error:"Method unavailable"},405);
  if(req.headers.get("origin") && req.headers.get("origin")!==url.origin) return outcome({error:"Use the same site."},403);
  if(!(req.headers.get("content-type")||"").startsWith("application/json")) return outcome({error:"JSON required"},415);
  const raw=await req.text();if(raw.length>8192) fail(413,"Submission is too large.");
  let b;try{b=JSON.parse(raw);}catch{fail(400,"Invalid JSON.");}
  if(!b||typeof b!=="object"||Array.isArray(b)) fail(400,"Invalid submission.");
  if(route==="/feedback"){
    if(!identifier(b.id)||!["coaching","problem"].includes(b.kind)) fail(400,"Invalid feedback.");
    const coaching=b.kind==="coaching";
    if(coaching && (!["yes","partly","no"].includes(b.rating)||(b.reason&&!["unclear-calculation","missing-trade-detail","next-step","other"].includes(b.reason)))) fail(400,"Invalid response.");
    if(!coaching && (!["bug","wording","idea"].includes(b.category)||!bounded(b.message,1500)||!b.message.trim())) fail(400,"Add a message and category.");
    let context=null;
    if(b.context){
      const x=b.context;if(typeof x!=="object" || !bounded(x.screen,120)) fail(400,"Invalid report context.");
      context=JSON.stringify(Object.fromEntries(["screen","desk","seed","time","round"].filter(k=>Number.isFinite(x[k])||bounded(x[k],120)).map(k=>[k,x[k]])));
    }
    await db.prepare("INSERT OR IGNORE INTO feedback(owner,id,kind,rating,reason,category,message,context,created_at) VALUES(?,?,?,?,?,?,?,?,?)")
      .bind(user,b.id,b.kind,coaching?b.rating:null,coaching?b.reason||null:null,coaching?null:b.category,coaching?null:b.message.trim(),context,ts).run();
    return outcome({ok:true});
  }
  if(route==="/milestone"){
    if(!events.includes(b.event)) fail(400,"Unknown event.");
    await db.prepare("INSERT OR IGNORE INTO milestones(owner,event,created_at) VALUES(?,?,?)").bind(user,b.event,ts).run();
    return outcome({ok:true});
  }
  if(route==="/journal"){
    if(!identifier(b.id)||!Number.isSafeInteger(b.seed)||!number(b.seed,1,4294967295)||!["easy","normal","hard"].includes(b.difficulty)
      ||!number(b.version,0,100)||!["buy","sell"].includes(b.desk)||!bounded(b.goal,160)||!number(b.duration,0,1800)
      ||!number(b.pnl,-1e14,1e14)||!number(b.exposure,0,1e14)||!number(b.drawdown,0,1e14)||!number(b.score,0,100)
      ||!bounded(b.finishedAt,40)||!Number.isFinite(Date.parse(b.finishedAt))) fail(400,"Invalid journal entry.");
    const entry=Object.fromEntries(["id","seed","difficulty","version","desk","duration","goal","exposure","drawdown","pnl","score","finishedAt"].map(k=>[k,b[k]]));
    await db.prepare("INSERT INTO journal(owner,id,finished_at,entry) VALUES(?,?,?,?) ON CONFLICT(owner,id) DO UPDATE SET entry=excluded.entry,finished_at=excluded.finished_at")
      .bind(user,b.id,b.finishedAt,JSON.stringify(entry)).run();
    return outcome({ok:true});
  }
  if(route==="/weekly/start"||route==="/weekly/turn"){
    const c=Weekly.challenge(now);
    if(route.endsWith("/start")){
      const name="Desk "+(await alias(c.week+":"+user)).slice(0,8).toUpperCase();
      await db.prepare("INSERT OR IGNORE INTO attempts(week,owner,alias) VALUES(?,?,?)").bind(c.week,user,name).run();
    }else{
      if(b.week!==c.week) fail(409,"A new weekly market has opened.");
      if(!Weekly.validAction(b.action)||!Number.isInteger(b.round)||!number(b.round,0,11)) fail(400,"Invalid round or allocation.");
      const row=await db.prepare("SELECT round,actions FROM attempts WHERE week=? AND owner=?").bind(c.week,user).first();
      if(!row||row.round!==b.round) fail(409,"This round has already changed. Refresh the standings.");
      const actions=JSON.parse(row.actions).concat({symbol:b.action.symbol,allocation:b.action.allocation});
      const result=Weekly.view(c,actions);
      const write=await db.prepare("UPDATE attempts SET round=?,actions=?,score=?,pnl=? WHERE week=? AND owner=? AND round=?")
        .bind(actions.length,JSON.stringify(actions),result.done?result.score:null,result.done?Math.round(result.pnl*100)/100:null,c.week,user,b.round).run();
      if(!write.meta.changes) fail(409,"This round has already changed. Refresh the standings.");
    }
    return outcome(await weeklyState(db,c,user));
  }
  return outcome({error:"Unknown route"},404);
}
export default {async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname.startsWith("/api/")){
    try{return await api(req,env,url);}catch(e){return outcome({error:e.status?e.message:"Shared storage could not complete the request."},e.status||503);}
  }
  if(!["GET","HEAD"].includes(req.method)) return new Response(null,{status:405});
  let name=url.pathname;if(name==="/traderlab") name+="/";if(name.endsWith("/")) name+="index.html";
  if(!Object.hasOwn(assets,name)) return new Response("Page not found",{status:404});
  const [type,content]=assets[name];
  const binary=type==="image/webp"||type==="application/zip";
  const body=req.method==="HEAD"?null:binary?Uint8Array.from(atob(content),c=>c.charCodeAt(0)):content;
  return new Response(body,{headers:{"Content-Type":type+(type.startsWith("text/")?"; charset=utf-8":""),"Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"}});
}};
