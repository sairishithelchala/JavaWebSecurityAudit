"use strict";
const checks = [
  ["Content-Security-Policy","The improved demo limits resources to its own origin and prevents other pages from embedding it."],
  ["X-Content-Type-Options","Both demos use nosniff to limit browser guessing of content types."],
  ["X-Frame-Options","The improved demo sets DENY to prevent framing."],
  ["Referrer-Policy","The improved demo uses no-referrer to omit the referrer from outgoing requests."],
  ["Cookie HttpOnly","Both demos use HttpOnly to restrict script access to the cookie."],
  ["Cookie SameSite","Both demos use Lax to limit when the browser sends the cookie across sites."],
  ["Cookie Secure","The improved demo marks the cookie for secure transport. This checks only for the attribute, without transmitting the cookie."]
];
const byId = id => document.getElementById(id);
const filters = [...document.querySelectorAll("nav button")];
const label = x => x ? "Present" : "Missing";
const badge = (v,side) => '<span aria-label="'+side+' '+label(v)+'" class="result '+(v?'':'no')+'"><span aria-hidden="true" class="mark">'+(v?'✓':'−')+'</span>'+label(v)+'</span>';
let data, filter = 0;
function render(){
  if(!data) return;
  const [a,b]=data.report;
  byId("results").innerHTML=checks.map(([name,info],i)=>{
    const changed=a[i]!==b[i];
    if((filter===1 && !changed)||(filter===2 && changed)) return "";
    return '<details><summary class="grid"><span>'+name+'</span>'+badge(a[i],"Baseline")+badge(b[i],"Improved")+'</summary><p>'+info+'</p></details>';
  }).join("") || '<div class="help">No matching settings.</div>';
}
filters.forEach((el,i)=>el.onclick=()=>{
  filter=i;
  filters.forEach((button,k)=>button.setAttribute("aria-pressed",k===i));
  render();
});
function showStatus(text,kind=""){
  byId("status").textContent=text;
  byId("status").className="status "+kind;
}
async function audit(){
  const run=byId("run"), message=byId("message");
  run.disabled=true;
  byId("download").disabled=true;
  message.className="";
  message.textContent="Checking both demos…";
  showStatus("Running audit");
  try {
    const res=await fetch("/api/audit",{cache:"no-store",signal:AbortSignal.timeout(12000)});
    if(!res.ok) throw Error("Request failed");
    const payload=await res.json();
    const valid=row=>Array.isArray(row) && row.length===7 && row.every(x=>typeof x==="boolean");
    if(!Array.isArray(payload.report)||payload.report.length!==2||!payload.report.every(valid)
       ||!Number.isFinite(Date.parse(payload.checkedAt))) throw Error("Invalid report");
    data=payload;
    byId("cards").innerHTML=data.report.map((list,i)=>{
      const n=list.filter(Boolean).length;
      return '<section class="card"><div class="ring" style="--pct:'+n/7*100+'%"><span>'+n+'/7</span></div><div><h2>'+(i?'Improved':'Baseline')+'</h2><p>'+n+' present · '+(7-n)+' missing</p></div></section>';
    }).join("");
    render();
    const when = new Date(data.checkedAt).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"medium"});
    message.textContent="Last checked "+when;
    showStatus("Live Java demo","ok");
  } catch {
    message.className="error";
    message.textContent=data ? "Refresh failed. Showing the previous results. Try Run audit again." : "Couldn’t reach the server. Select Run audit to retry.";
    showStatus("Audit unavailable","error");
    if(!data) byId("results").innerHTML='<div class="help">No results available.</div>';
  } finally {
    run.disabled=false;
    byId("download").disabled=!data;
  }
}
byId("download").onclick=()=>{
  const [a,b]=data.report;
  const csv=["Setting,Baseline,Improved,Checked at (UTC)",...checks.map(([name],i)=>[name,label(a[i]),label(b[i]),new Date(data.checkedAt).toISOString()].join(","))].join("\r\n");
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
  link.download="web-audit.csv";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
byId("run").onclick=audit;
audit();
