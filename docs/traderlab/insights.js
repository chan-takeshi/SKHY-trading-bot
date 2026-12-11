"use strict";
const milestoneSent=new Set();
function labMilestone(event){
  if(milestoneSent.has(event) || typeof location==="undefined" || !/^https?:$/.test(location.protocol)) return;
  if(!location.hostname.endsWith(".chatgpt.site") && !["localhost","127.0.0.1"].includes(location.hostname)) return;
  milestoneSent.add(event);
  fetch("/api/milestone",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({event}),credentials:"same-origin"})
    .then(res=>{if(!res.ok)milestoneSent.delete(event);}).catch(()=>milestoneSent.delete(event));
}
$("usage-insights")?.addEventListener("toggle",async event=>{
  if(!event.target.open) return;
  const node=$("insights-body");node.textContent="Loading feedback totals…";
  try{
    const r=await fetch("/api/insights",{headers:{Accept:"application/json"}});
    if(!r.ok) throw Error();
    const v=await r.json(),count=(rows,key,value)=>rows.find(row=>row[key]===value)?.count||0;
    const items=[["Players who made a first fill",v.milestones,"event","first-fill"],["Players who finished a session",v.milestones,"event","session-finished"],
      ["Players who opened a decision replay",v.milestones,"event","opened-replay"],["Coaching helped",v.ratings,"rating","yes"],["Partly helped",v.ratings,"rating","partly"],
      ["Did not help",v.ratings,"rating","no"],["Unclear calculation",v.reasons,"reason","unclear-calculation"],["Missing trade detail",v.reasons,"reason","missing-trade-detail"],
      ["Unsure what to try next",v.reasons,"reason","next-step"],["Bug reports",v.problems,"category","bug"],["Confusing wording",v.problems,"category","wording"],["Feature ideas",v.problems,"category","idea"]];
    node.innerHTML=items.map(([label,rows,k,val])=>`<span class="insight-count">${label} <b>${Number(count(rows,k,val))}</b></span>`).join("");
  }catch{node.textContent="Shared feedback totals are available on the connected Signal Desk site.";}
});
