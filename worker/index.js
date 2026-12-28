// HTTP adapter. The Java class creates both demonstrations and performs every check.
function report(){
  const demo=()=>({headers:new Headers(), results:[]});
  const baseline=demo(), improved=demo();
  runJava("compare",baseline,improved);
  return [baseline.results, improved.results];
}

function send(body,type,status=200){
  return new Response(body,{status,headers:{
    "Content-Type":type+"; charset=utf-8",
    "Cache-Control":"no-store",
    "Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'",
    "X-Content-Type-Options":"nosniff",
    "Referrer-Policy":"no-referrer",
    "X-Frame-Options":"DENY"
  }});
}

export default {
  async fetch(request){
    const path=new URL(request.url).pathname;
    if(request.method!=="GET" && request.method!=="HEAD") return send("Use GET","text/plain",405);
    switch(path){
      case "/": return send(FILES[path],"text/html");
      case "/app.js": return send(FILES[path],"text/javascript");
      case "/api/audit": return send(JSON.stringify({checkedAt:new Date().toISOString(),report:report()}),"application/json");
      case "/report.json": return send(JSON.stringify(report()),"application/json");
      default: return send("Not found","text/plain",404);
    }
  }
};
