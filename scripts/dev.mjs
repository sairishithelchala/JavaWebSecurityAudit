import {createServer} from "node:http";
import app from "../dist/server/index.js";
const arg=(name,fallback)=>process.argv.includes(name)?process.argv[process.argv.indexOf(name)+1]:fallback;
const port=Number(arg("--port",process.env.PORT || 5173));
createServer(async (req,res)=>{
  const request=new Request("http://localhost"+req.url,{method:req.method});
  const response=await app.fetch(request);
  res.writeHead(response.status,Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(port,arg("--host","127.0.0.1"));
