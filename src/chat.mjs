// One chat turn: runs the user's own Claude Code on an existing session and relays text, tool use and permission questions.
import {spawn} from 'child_process';import {randomUUID} from 'crypto';
import {claudeBin,childEnv,killTree,GROUP} from './platform.mjs';
export const MODES=['default','acceptEdits','plan'];
const chats=new Map(); // session id -> running turn
export const pids=()=>[...chats.values()].map(c=>c.p.pid);
export const busy=id=>chats.has(id);
export const running=()=>[...chats.values()];
export const stop=id=>chats.get(id)?.stop();
export const stopAll=()=>{for(const c of chats.values())c.stop()};
export const killAll=()=>{for(const c of chats.values())killTree(c.p)};

export function answer(id,rid,response){
  const c=chats.get(id),input=c?.asks.get(rid);
  if(!input)throw new Error('GONE');
  c.asks.delete(rid);
  c.send({type:'control_response',response:{subtype:'success',request_id:rid,response:response.allow
    ?{behavior:'allow',updatedInput:response.answers?{...input,answers:response.answers}:input}
    :{behavior:'deny',message:response.message||'The user declined this action.'}}});
  c.emit({t:'unask',rid,allow:response.allow});
}

// `tools` is a file for --mcp-config that gives a linked chat its messaging tools.
// Returns once Claude Code has started; `c.end` resolves with {text, err, stopped} when the turn is over.
export async function chat({id,cwd,text,mode,tools,meta},emit){
  if(chats.has(id))throw new Error('BUSY');
  const bin=claudeBin();if(!bin)throw new Error('NOCLAUDE');
  const cmd=bin.endsWith('.cmd'),js=bin.endsWith('.mjs');
  const args=['-p','--resume',id,'--input-format','stream-json','--output-format','stream-json','--verbose','--include-partial-messages','--permission-prompt-tool','stdio','--permission-mode',mode,
    // The built-in ListAgents and SendMessage see every open session of the user, not only the linked ones.
    ...(tools?['--mcp-config',cmd?`"${tools}"`:tools,'--allowedTools','mcp__chats__send_message,mcp__chats__post_status','--disallowedTools','ListAgents,SendMessage']:[])];
  // With a .cmd a shell is needed. Every argument is a fixed word, a checked UUID, a listed mode or our own file name, never the user's text.
  const p=spawn(js?process.execPath:cmd?`"${bin}"`:bin,js?[bin,...args]:args,{cwd,env:childEnv(),windowsHide:true,shell:cmd,detached:GROUP});
  let finish;const c={id,cwd,p,meta,asks:new Map(),log:[],end:new Promise(r=>finish=r),send:o=>p.stdin.writable&&p.stdin.write(JSON.stringify(o)+'\n')};
  c.emit=m=>{
    const l=c.log.at(-1);if(m.t==='d'&&l?.t==='d')l.x+=m.x;else c.log.push({...m}); // kept so that a reloaded page can catch up
    emit({sid:id,...m});
  };
  let b='',err='',streamed=false,done=null,timer,last='';
  c.stop=()=>{if(timer)return;c.stopped=true;c.send({type:'control_request',request_id:randomUUID(),request:{subtype:'interrupt'}});timer=setTimeout(()=>killTree(p),4000)};
  const on=m=>{
    if(m.parent_tool_use_id)return;
    const e=m.event;
    if(m.type==='stream_event'&&e.type==='message_start')streamed=false;
    else if(m.type==='stream_event'&&e.type==='content_block_start'&&e.content_block?.type==='text')c.emit({t:'p'});
    else if(m.type==='stream_event'&&e.type==='content_block_delta'&&e.delta?.type==='text_delta'){streamed=true;c.emit({t:'d',x:e.delta.text})}
    else if(m.type==='assistant')for(const x of m.message?.content||[]){
      if(x.type==='tool_use')c.emit({t:'tool',name:x.name.replace(/^mcp__chats__/,'')});
      else if(x.type==='text'){last=x.text;if(!streamed){c.emit({t:'p'});c.emit({t:'d',x:x.text})}}
    }
    else if(m.type==='control_request'&&m.request?.subtype==='can_use_tool'){c.asks.set(m.request_id,m.request.input);c.emit({t:'ask',rid:m.request_id,tool:m.request.tool_name,input:m.request.input})}
    else if(m.type==='control_request')c.send({type:'control_response',response:{subtype:'error',request_id:m.request_id,error:'Not supported'}});
    else if(m.type==='control_cancel_request'){c.asks.delete(m.request_id);c.emit({t:'unask',rid:m.request_id})}
    else if(m.type==='result'){done={text:typeof m.result==='string'&&m.result?m.result:last,err:m.is_error&&!c.stopped?String(m.result||m.errors?.join('\n')||m.subtype).slice(0,600):''};p.stdin.end();timer=timer||setTimeout(()=>killTree(p),10000)}
  };
  p.stdout.setEncoding('utf8').on('data',x=>{b+=x;const L=b.split('\n');b=L.pop();for(const l of L)if(l.trim()){let m;try{m=JSON.parse(l)}catch{continue}on(m)}});
  p.stderr.setEncoding('utf8').on('data',x=>err=(err+x).slice(-600));
  p.stdin.on('error',()=>{});
  chats.set(id,c);
  try{await new Promise((ok,no)=>{p.on('spawn',ok);p.on('error',no)})}catch(e){chats.delete(id);throw e}
  p.on('error',()=>{});
  p.on('close',code=>{
    clearTimeout(timer);chats.delete(id);
    const r={text:'',err:c.stopped?'':err.trim()||'exit '+code,...done,stopped:!!c.stopped};if(c.stopped)r.err='';
    emit({sid:id,t:'done',err:r.err,stopped:r.stopped});finish(r);
  });
  c.send({type:'user',message:{role:'user',content:text}});
  return c;
}
