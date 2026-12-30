// One chat turn: runs the user's own Claude Code on an existing session and relays text, tool use and permission questions.
import {spawn} from 'child_process';import fs from 'fs';import P from 'path';import os from 'os';import {randomUUID} from 'crypto';
export const MODES=['default','acceptEdits','plan'];
const chats=new Map(); // session id -> {p, asks, stop}

let found;
function claudeBin(){
  if(process.env.OY_CLAUDE)return process.env.OY_CLAUDE;
  if(found&&fs.existsSync(found))return found;
  const dirs=[...(process.env.PATH||'').split(P.delimiter),P.join(os.homedir(),'.local/bin')].filter(Boolean);
  for(const n of ['claude.exe','claude.cmd'])for(const d of dirs){const f=P.join(d,n);if(fs.existsSync(f))return found=f}
  throw new Error('NOCLAUDE');
}
export const pids=()=>[...chats.values()].map(c=>c.p.pid);
export const busy=id=>chats.has(id);
export const stopAll=()=>{for(const c of chats.values())kill(c.p)};
const kill=p=>{if(p.exitCode===null)spawn('taskkill',['/PID',String(p.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'}).on('error',()=>p.kill())};

export function answer(id,rid,response){
  const c=chats.get(id),input=c?.asks.get(rid);
  if(!input)throw new Error('GONE');
  c.asks.delete(rid);
  c.send({type:'control_response',response:{subtype:'success',request_id:rid,response:response.allow
    ?{behavior:'allow',updatedInput:response.answers?{...input,answers:response.answers}:input}
    :{behavior:'deny',message:response.message||'The user declined this action.'}}});
}
export function stop(id){chats.get(id)?.stop()}

export function chat({id,cwd,text,mode},emit){
  return new Promise((ok,no)=>{
    const bin=claudeBin(),args=['-p','--resume',id,'--input-format','stream-json','--output-format','stream-json','--verbose','--include-partial-messages','--permission-prompt-tool','stdio','--permission-mode',mode];
    const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>k!=='CLAUDECODE'&&k!=='CLAUDE_CODE_ENTRYPOINT'));
    const js=bin.endsWith('.mjs');
    // Every argument is a fixed word, a checked UUID or a listed mode, so the shell that a .cmd needs gets no free text.
    const p=spawn(js?process.execPath:bin.endsWith('.cmd')?`"${bin}"`:bin,js?[bin,...args]:args,{cwd,env,windowsHide:true,shell:bin.endsWith('.cmd')});
    const c={p,asks:new Map(),send:o=>p.stdin.writable&&p.stdin.write(JSON.stringify(o)+'\n')};
    let b='',err='',streamed=false,done=false,timer;
    c.stop=()=>{if(timer)return;c.stopped=true;c.send({type:'control_request',request_id:randomUUID(),request:{subtype:'interrupt'}});timer=setTimeout(()=>kill(p),4000)};
    chats.set(id,c);
    const on=m=>{
      if(m.parent_tool_use_id)return;
      const e=m.event;
      if(m.type==='stream_event'&&e.type==='message_start')streamed=false;
      else if(m.type==='stream_event'&&e.type==='content_block_start'&&e.content_block?.type==='text')emit({t:'p'});
      else if(m.type==='stream_event'&&e.type==='content_block_delta'&&e.delta?.type==='text_delta'){streamed=true;emit({t:'d',x:e.delta.text})}
      else if(m.type==='assistant')for(const x of m.message?.content||[]){
        if(x.type==='tool_use')emit({t:'tool',name:x.name,input:x.input});
        else if(x.type==='text'&&!streamed){emit({t:'p'});emit({t:'d',x:x.text})}
      }
      else if(m.type==='control_request'&&m.request?.subtype==='can_use_tool'){c.asks.set(m.request_id,m.request.input);emit({t:'ask',rid:m.request_id,tool:m.request.tool_name,input:m.request.input})}
      else if(m.type==='control_request')c.send({type:'control_response',response:{subtype:'error',request_id:m.request_id,error:'Not supported'}});
      else if(m.type==='control_cancel_request'){c.asks.delete(m.request_id);emit({t:'unask',rid:m.request_id})}
      else if(m.type==='result'){done=true;emit({t:'done',stopped:!!c.stopped,err:m.is_error&&!c.stopped?String(m.result||m.errors?.join('\n')||m.subtype).slice(0,600):''});p.stdin.end();timer=timer||setTimeout(()=>kill(p),10000)}
    };
    p.stdout.setEncoding('utf8').on('data',x=>{b+=x;const L=b.split('\n');b=L.pop();for(const l of L)if(l.trim()){let m;try{m=JSON.parse(l)}catch{continue}on(m)}});
    p.stderr.setEncoding('utf8').on('data',x=>err=(err+x).slice(-600));
    p.stdin.on('error',()=>{});
    p.on('error',e=>{clearTimeout(timer);chats.delete(id);no(e)});
    p.on('close',code=>{clearTimeout(timer);chats.delete(id);if(!done)emit({t:'done',stopped:!!c.stopped,err:c.stopped?'':err.trim()||'exit '+code});ok()});
    c.send({type:'user',message:{role:'user',content:text}});
  });
}
