// One chat turn: runs the user's own Claude Code on an existing session and relays text, tool use and permission questions.
import fs from 'fs';import P from 'path';import {spawn} from 'child_process';import {randomUUID} from 'crypto';
import {claudeBin,childEnv,killTree,GROUP,supports} from './platform.mjs';import {slim,outcome} from './scan.mjs';
export const MODES=['auto','default','acceptEdits','plan'],MODELS=['fable','opus','sonnet','haiku'],EFFORTS=['low','medium','high','xhigh','max'],COMPACT=[1e5,2e5,3e5,4e5,6e5,8e5,1e6];
const chats=new Map(); // session id -> running turn
export const pids=()=>[...chats.values()].map(c=>c.p.pid);
export const busy=id=>chats.has(id);
export const running=()=>[...chats.values()];
export const stop=id=>chats.get(id)?.stop();
export const stopAll=()=>{for(const c of chats.values())c.stop()};
export const killAll=()=>{for(const c of chats.values())killTree(c.p)};

// Is this an edit of an ordinary file inside the project? Only these can be allowed for a whole job;
// hidden files and folders (.git, .claude, .env ...) and everything outside the project are always asked about.
export function plainEdit(cwd,tool,input){
  const f=input?.file_path||input?.notebook_path;if(!['Write','Edit','MultiEdit','NotebookEdit'].includes(tool)||typeof f!=='string')return false;
  try{
    let d=P.resolve(cwd,f),rest=[];while(!fs.existsSync(d)){rest.unshift(P.basename(d));const u=P.dirname(d);if(u===d)return false;d=u}
    const r=P.relative(fs.realpathSync.native(cwd),P.join(fs.realpathSync.native(d),...rest));
    return !!r&&!P.isAbsolute(r)&&!r.split(P.sep).some(x=>x.startsWith('.'));
  }catch{return false}
}
export function answer(id,rid,response){
  const c=chats.get(id),q=c?.asks.get(rid),input=q?.input;
  if(!q)throw new Error('GONE');
  c.asks.delete(rid);
  c.send({type:'control_response',response:{subtype:'success',request_id:rid,response:response.allow
    ?{behavior:'allow',updatedInput:response.answers?{...input,answers:response.answers}:input}
    :{behavior:'deny',message:response.message||'The user declined this action.'}}});
  c.emit({t:'unask',rid,allow:response.allow});
  return q;
}

// `tools` is a file for --mcp-config that gives a linked chat its messaging tools.
// Returns once Claude Code has started; `c.end` resolves with {text, err, stopped} when the turn is over.
export async function chat({id,cwd,text,images=[],mode,model,effort,compact,tools,dirs,meta,fresh,fork,took},emit){
  if(chats.has(id))throw new Error('BUSY');
  const bin=claudeBin();if(!bin)throw new Error('NOCLAUDE');
  const cmd=bin.endsWith('.cmd'),js=bin.endsWith('.mjs');
  if(compact&&!await supports('--autocompact'))compact=0;if(effort&&!await supports('--effort'))effort=null; // older versions
  const replay=await supports('--replay-user-messages'),more=dirs&&fs.existsSync(dirs)&&await supports('--add-dir');
  if(chats.has(id))throw new Error('BUSY');
  const args=['-p',...(fork?['--resume',fork,'--fork-session','--session-id',id]:[fresh?'--session-id':'--resume',id]),'--input-format','stream-json','--output-format','stream-json','--verbose','--include-partial-messages','--permission-prompt-tool','stdio','--permission-mode',mode,...(replay?['--replay-user-messages']:[]),...(more?['--add-dir',cmd?`"${dirs}"`:dirs]:[]),...(model?['--model',model]:[]),...(effort?['--effort',effort]:[]),...(compact?['--autocompact',String(compact)]:[]),
    // The built-in ListAgents and SendMessage see every open session of the user, not only the linked ones.
    ...(tools?['--mcp-config',cmd?`"${tools}"`:tools,'--allowedTools','mcp__chats__send_message,mcp__chats__post_status','--disallowedTools','ListAgents,SendMessage']:[])];
  // With a .cmd a shell is needed. Every argument is a fixed word, a checked UUID, a listed mode or our own file name, never the user's text.
  const p=spawn(js?process.execPath:cmd?`"${bin}"`:bin,js?[bin,...args]:args,{cwd,env:childEnv(),windowsHide:true,shell:cmd,detached:GROUP});
  let finish;const c={id,cwd,p,meta,asks:new Map(),log:[],calls:new Map(),end:new Promise(r=>finish=r),send:o=>p.stdin.writable&&p.stdin.write(JSON.stringify(o)+'\n')};
  c.emit=m=>{
    const l=c.log.at(-1);if((m.t==='d'||m.t==='hx')&&l?.t===m.t)l.x+=m.x;else c.log.push({...m}); // kept so that a reloaded page can catch up
    emit({sid:id,...m});
  };
  let b='',err='',streamed=false,done=null,timer,last='',idle,noauto=false;
  const pend=new Map(),back=new Map(); // messages on their way to a running turn: id -> item; requests to take one back
  const say=(text,pics,uuid)=>c.send({type:'user',uuid,message:{role:'user',content:pics?.length?[...(text?[{type:'text',text}]:[]),...pics.map(x=>({type:'image',source:{type:'base64',media_type:x.type,data:x.data}}))]:text}});
  // Claude Code reads the message when the step it is at is done. If it was about to finish, it answers in another round.
  c.tell=x=>{if(!replay||c.stopped||c.ending||!p.stdin.writable)return false;pend.set(x.qid,x);say(x.text,x.images,x.qid);return true};
  c.untell=qid=>new Promise(ok=>{if(!pend.has(qid)||!p.stdin.writable)return ok(false);const r=randomUUID(),t=setTimeout(()=>{back.delete(r);ok(false)},3000);back.set(r,y=>{clearTimeout(t);back.delete(r);if(y)pend.delete(qid);ok(y)});c.send({type:'control_request',request_id:r,request:{subtype:'cancel_async_message',message_uuid:qid}})});
  const finish1=()=>{clearTimeout(idle);if(c.ending)return;c.ending=true;if(c.stopped&&pend.size)setTimeout(()=>killTree(p),300);p.stdin.end();timer=timer||setTimeout(()=>killTree(p),10000)};
  c.stop=()=>{if(timer)return;c.stopped=true;for(const q of pend.keys())c.untell(q);c.send({type:'control_request',request_id:randomUUID(),request:{subtype:'interrupt'}});timer=setTimeout(()=>killTree(p),4000)};
  const on=m=>{
    if(idle){clearTimeout(idle);idle=pend.size?setTimeout(finish1,20000):0}
    if(m.type==='user'&&m.isReplay){const x=pend.get(m.uuid);if(x){pend.delete(m.uuid);took?.(x);c.emit({t:'took',text:x.text+(x.images?.length?'\n[image]':''),ts:Date.now()})}return}
    if(m.type==='control_response'){back.get(m.response?.request_id)?.(m.response?.response?.cancelled===true);return}
    // Claude Code falls back to asking when auto mode is not available to this account or model.
    if(m.type==='system'&&m.subtype==='init'&&mode==='auto'&&m.permissionMode&&m.permissionMode!=='auto'&&!noauto){noauto=true;c.emit({t:'noauto'})}
    if(m.type==='control_request'&&m.request?.subtype==='can_use_tool'){
      const {tool_name:tool,input}=m.request,rid=m.request_id,edit=plainEdit(cwd,tool,input);
      if(edit&&meta?.granted?.())return c.send({type:'control_response',response:{subtype:'success',request_id:rid,response:{behavior:'allow',updatedInput:input}}});
      c.asks.set(rid,{input,edit});return c.emit({t:'ask',rid,tool,input,edit});
    }
    if(m.parent_tool_use_id){if(m.type==='assistant')for(const x of m.message?.content||[])if(x.type==='tool_use')c.emit({t:'sub',id:m.parent_tool_use_id,name:x.name});return}
    const e=m.event;
    if(m.type==='stream_event'&&e.type==='message_start')streamed=false;
    else if(m.type==='stream_event'&&e.type==='content_block_start'&&e.content_block?.type==='text')c.emit({t:'p'});
    else if(m.type==='stream_event'&&e.type==='content_block_start'&&/thinking$/.test(e.content_block?.type))c.emit({t:'h'});
    else if(m.type==='stream_event'&&e.type==='content_block_delta'&&e.delta?.type==='thinking_delta'){if(e.delta.thinking)c.emit({t:'hx',x:e.delta.thinking})}
    else if(m.type==='stream_event'&&e.type==='content_block_delta'&&e.delta?.type==='text_delta'){streamed=true;c.emit({t:'d',x:e.delta.text})}
    else if(m.type==='assistant')for(const x of m.message?.content||[]){
      if(x.type==='tool_use'){c.calls.set(x.id,x.name);c.emit({t:'tool',id:x.id,name:x.name.replace(/^mcp__chats__/,''),input:slim(x.input)})}
      else if(x.type==='text'){last=x.text;if(!streamed){c.emit({t:'p'});c.emit({t:'d',x:x.text})}}
    }
    else if(m.type==='user'&&Array.isArray(m.message?.content)){for(const x of m.message.content)if(x.type==='tool_result')c.emit({t:'res',id:x.tool_use_id,...outcome(x,m.tool_use_result||m.toolUseResult,c.calls.get(x.tool_use_id))})}
    else if(m.type==='system'&&m.subtype==='compact_boundary'){const k=m.compact_metadata||{};c.emit({t:'compact',pre:k.pre_tokens||0,post:k.post_tokens||0,auto:k.trigger!=='manual'})}
    else if(m.type==='control_request')c.send({type:'control_response',response:{subtype:'error',request_id:m.request_id,error:'Not supported'}});
    else if(m.type==='control_cancel_request'){c.asks.delete(m.request_id);c.emit({t:'unask',rid:m.request_id})}
    else if(m.type==='result'){done={text:typeof m.result==='string'&&m.result?m.result:last,err:m.is_error&&!c.stopped?String(m.result||m.errors?.join('\n')||m.subtype).slice(0,600):''};if(pend.size&&!c.stopped)idle=setTimeout(finish1,20000);else finish1()}
  };
  p.stdout.setEncoding('utf8').on('data',x=>{b+=x;const L=b.split('\n');b=L.pop();for(const l of L)if(l.trim()){let m;try{m=JSON.parse(l)}catch{continue}on(m)}});
  p.stderr.setEncoding('utf8').on('data',x=>err=(err+x).slice(-600));
  p.stdin.on('error',()=>{});
  chats.set(id,c);
  try{await new Promise((ok,no)=>{p.on('spawn',ok);p.on('error',no)})}catch(e){chats.delete(id);throw e}
  p.on('error',()=>{});
  p.on('close',code=>{
    clearTimeout(timer);clearTimeout(idle);chats.delete(id);
    const r={text:'',err:c.stopped?'':mode==='auto'&&/permission-mode/.test(err)&&/invalid/i.test(err)?'NOAUTO':err.trim()||'exit '+code,...done,stopped:!!c.stopped,left:[...pend.keys()]};if(c.stopped)r.err='';
    emit({sid:id,t:'done',err:r.err,stopped:r.stopped});finish(r);
  });
  say(text,images,randomUUID());
  return c;
}
