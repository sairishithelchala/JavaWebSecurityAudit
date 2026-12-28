// Link only the compiled AuditCore class. No Java input comes from the network.
import {readFileSync,writeFileSync} from "node:fs";
const data = readFileSync(".build/AuditCore.class");
let at=0;
function take(n){const start=at; at+=n; return data.subarray(start,at);}
const u1=()=>take(1)[0], u2=()=>take(2).readUInt16BE(), u4=()=>take(4).readUInt32BE();
if(u4()!==0xcafebabe) throw Error("Expected a Java class");
take(4);
const cp = Array(u2());
for(let i=1;i<cp.length;i++){
  const tag=u1();
  switch(tag){
    case 1: cp[i]=take(u2()).toString("utf8"); break;
    case 7: case 8: cp[i]={tag,ref:u2()}; break;
    case 10: case 11: case 12: cp[i]={tag,a:u2(),b:u2()}; break;
    default: throw Error("Unsupported constant "+tag);
  }
}
const constants={};
for(let i=1;i<cp.length;i++){
  const entry=cp[i];
  if(entry.tag===8) constants[i]=cp[entry.ref];
  if(entry.tag===10 || entry.tag===11){
    const type=cp[entry.b], descriptor=cp[type.b];
    const params=descriptor.slice(1,descriptor.indexOf(")"));
    constants[i]={
      owner:cp[cp[entry.a].ref], name:cp[type.a],
      count:(params.match(/L[^;]+;|[IZ]/g)||[]).length,
      returns:!descriptor.endsWith("V")
    };
  }
}
take(6);
take(2*u2());
if(u2()!==0) throw Error("AuditCore must have no fields");
const methods={};
const count=u2();
for(let i=0;i<count;i++){
  const access=u2(), name=cp[u2()]; u2();
  const attrs=u2();
  for(let j=0;j<attrs;j++){
    const type=cp[u2()], attr=take(u4());
    if(type==="Code" && (access & 8)){
      if(methods[name]) throw Error("Overloads unsupported");
      const n=attr.readUInt32BE(4);
      if(attr.readUInt16BE(n+8)!==0) throw Error("Exception handlers unsupported");
      methods[name]=Array.from(attr.subarray(8,8+n));
    }
  }
}
if(!methods.compare) throw Error("Missing entry point");
const read=p=>readFileSync(p,"utf8");
const assets={ "/" : read("web/index.html"), "/app.js": read("web/app.js") };
writeFileSync("dist/server/index.js",
  "const PROGRAM = "+JSON.stringify({constants,methods})+";\n"+
  "const FILES = "+JSON.stringify(assets)+";\n"+
  read("worker/bytecode.js")+"\n"+read("worker/index.js"));
