// Interpreter for the instructions in the bundled javac output only.
// No dynamic class loading, reflection, eval or user-defined instructions.
function runJava(entry, ...params) {
  let budget = 20000;
  function call(name, locals) {
    const code=PROGRAM.methods[name], stack=[];
    let pc=0;
    const next=()=>code[pc++];
    const word=()=>next()*256+next();
    const push=value=>stack.push(value);
    const pop=()=>stack.pop();
    while(--budget>0){
      const start=pc;
      const branch=test=>{
        const offset=(word()<<16)>>16;
        if(test) pc=start+offset;
      };
      const op=next();
      if(op>=0x1a && op<=0x1d) {push(locals[op-0x1a]); continue;}
      if(op>=0x2a && op<=0x2d) {push(locals[op-0x2a]); continue;}
      if(op>=0x3b && op<=0x3e) {locals[op-0x3b]=pop(); continue;}
      if(op>=0x4b && op<=0x4e) {locals[op-0x4b]=pop(); continue;}
      switch(op){
        case 0x03: case 0x04: push(op-3); break; // iconst_0, iconst_1
        case 0x12: push(PROGRAM.constants[next()]); break; // ldc
        case 0x15: case 0x19: push(locals[next()]); break;
        case 0x36: case 0x3a: locals[next()]=pop(); break;
        case 0x32: {const i=pop(); push(pop()[i]); break;} // aaload
        case 0x84: {const i=next(); locals[i]+=(next()<<24)>>24; break;}
        case 0x99: branch(pop()===0); break;
        case 0x9a: branch(pop()!==0); break;
        case 0x9b: branch(pop()<0); break;
        case 0xa2: {const rhs=pop(); branch(pop()>=rhs); break;}
        case 0xa7: branch(true); break;
        case 0xac: return pop();
        case 0xb1: return;
        case 0xbe: push(pop().length); break;
        case 0xc6: branch(pop()===null); break;
        case 0xc7: branch(pop()!==null); break;
        case 0xb6: case 0xb8: case 0xb9: {
          const ref=PROGRAM.constants[word()];
          if(op===0xb9) pc+=2;
          const args=stack.splice(stack.length-ref.count,ref.count);
          let result;
          if(op===0xb8 && ref.owner==="AuditCore") result=call(ref.name,args);
          else result=nativeCall(ref.owner,ref.name,pop(),args);
          if(ref.returns) push(result);
          break;
        }
        default: throw Error("Unexpected Java opcode in "+name+" at "+start);
      }
    }
    throw Error("Audit step limit exceeded");
  }
  return call(entry,params);
}

// Only the String operations used with these fixed ASCII demo values are needed.
function nativeCall(owner, name, receiver, args) {
  if(owner==="java/lang/String"){
    switch(name){
      case "isBlank": return Number(receiver.trim().length===0);
      case "trim": return receiver.trim();
      case "equalsIgnoreCase": return Number(receiver.toLowerCase()===args[0].toLowerCase());
      case "indexOf": return receiver.indexOf(args[0]);
      case "substring": return receiver.substring(args[0],args[1]);
      case "split": {
        if(args[0]!==";") throw Error("Unexpected delimiter");
        const parts=receiver.split(";");
        while(parts.length>1 && parts.at(-1)==="") parts.pop();
        return parts;
      }
    }
  }
  if(owner==="AuditCore$Exchange"){
    switch(name){
      case "set": receiver.headers.set(args[0],args[1]); return;
      case "get": return receiver.headers.get(args[0]);
      case "record": receiver.results.push(Boolean(args[0])); return;
    }
  }
  throw Error("Unsupported Java method "+owner+"."+name);
}
