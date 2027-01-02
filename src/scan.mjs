// Worker: reads the transcripts so that a long scan never blocks the server.
import fs from 'fs';import P from 'path';import {parentPort,workerData} from 'worker_threads';
import {CLAUDE,DATA,PROJECTS,UUID,ls,sideDirs} from './paths.mjs';

// Long texts are shortened for the page; the whole text of one tool call is read again on request.
const CUT=4000,cut=t=>t.length>CUT?t.slice(0,CUT):t,ansi=t=>t.replace(/\x1b\[[0-9;?]*[A-Za-z]/g,'');
export const slim=(v,d=0)=>typeof v==='string'?cut(v):Array.isArray(v)?d>5?[]:v.slice(0,60).map(x=>slim(x,d+1)):v&&typeof v==='object'?d>5?{}:Object.fromEntries(Object.entries(v).slice(0,60).map(([k,x])=>[k,slim(x,d+1)])):v;
const long=v=>typeof v==='string'?v.length>CUT:v&&typeof v==='object'?Object.values(v).some(long):false;
export const ARTIFACT=/^(Artifact|mcp__.*artifacts__(publish_\w+|edit_version|create_from_type))$/;
// What a tool gave back: its text, whether it failed, the changed lines of a file, the address of an artifact.
export function outcome(b,r,name,full){
  const c=b.content,t=ansi(typeof c==='string'?c:Array.isArray(c)?c.map(x=>x.type==='text'?x.text:x.type==='image'?'[image]':x.type==='tool_reference'?x.tool_name:'').filter(Boolean).join('\n'):'');
  const o={out:full?t.slice(0,2e6):cut(t)};if(t.length>CUT)o.cut=true;if(b.is_error)o.err=true;
  if(Array.isArray(r?.structuredPatch)&&r.structuredPatch.length){let n=full?20000:300;o.patch=[];for(const h of r.structuredPatch){if(n<=0){o.cut=true;break}const L=(h.lines||[]).slice(0,n);if(L.length<(h.lines||[]).length)o.cut=true;n-=L.length;o.patch.push({at:h.newStart,lines:L.map(x=>String(x).slice(0,full?1e5:1000))})}}
  if(ARTIFACT.test(name||'')){const m=t.match(/https:\/\/claude\.ai\/[^\s"'<>)\\]*artifacts?\/[\w-]+/);if(m)o.url=m[0]}
  return o;
}
// det: also thinking, tool calls and their results, as blocks `b` of each reply. side: the file of a sub-agent. only: one tool call in full.
export function makeParser({det=false,side=false,only=null}={}){
  const o={custom:'',ai:'',cwd:'',first:0,last:0,tok:0,model:'',msgs:[]},calls=new Map();
  o.line=l=>{
    if(!/"type":"(user|assistant|ai-title|custom-title|queued_command)"|"subtype":"(local_command|compact_boundary)"/.test(l))return;
    let d;try{d=JSON.parse(l)}catch{return}
    if(d.type==='ai-title'){o.ai=d.aiTitle||o.ai;return}
    if(d.type==='custom-title'){o.custom=d.customTitle||'';return}
    const ts=Date.parse(d.timestamp)||0;
    if(d.type==='system'&&d.subtype==='local_command'){
      const m=String(d.content).match(/<local-command-std(?:out|err)>([\s\S]*?)<\/local-command-std/);
      const t=m?m[1].replace(/\x1b\[[0-9;]*m/g,'').trim():'';
      if(t&&t!=='(no content)')o.msgs.push({r:'c',t,ts});
      return;
    }
    if(d.type==='system'&&d.subtype==='compact_boundary'){const k=d.compactMetadata||{};o.tok=k.postTokens||0;o.msgs.push({r:'k',t:'',ts,pre:k.preTokens||0,post:k.postTokens||0,auto:k.trigger!=='manual'});return}
    // What the user wrote while Claude was working is kept as an attachment, not as a message.
    if(d.type==='attachment'){
      const a=d.attachment;if(a?.type!=='queued_command'||a.commandMode!=='prompt'||a.isMeta||a.origin&&a.origin.kind!=='human'||d.isSidechain&&!side)return;
      const b=Array.isArray(a.prompt)?a.prompt:[{type:'text',text:String(a.prompt??'')}],t=(b.filter(x=>x.type==='text').map(x=>x.text).join('\n\n')+(b.some(x=>x.type==='image')?'\n[image]':'')).trim();
      if(t&&!/^<(task-notification|system-reminder|local-command)/.test(t)){if(ts)o.last=Math.max(o.last,ts);o.msgs.push({r:'u',t,ts})}return;
    }
    if((d.type!=='user'&&d.type!=='assistant')||(d.isSidechain&&!side)||d.isMeta||!d.message)return;
    if(ts){o.first=o.first||ts;o.last=Math.max(o.last,ts)}
    o.cwd=o.cwd||d.cwd||'';
    const c=d.message.content,b=typeof c==='string'?[{type:'text',text:c}]:Array.isArray(c)?c:[];
    let t=b.filter(x=>x.type==='text').map(x=>x.text).join('\n\n');
    if(d.type==='user'){
      if(det)for(const x of b)if(x.type==='tool_result'){const c=calls.get(x.tool_use_id);if(c)Object.assign(c,outcome(x,d.toolUseResult,c.name,only===c.id),c.cut?{cut:true}:{})}
      if(b.some(x=>x.type==='image'))t+='\n[image]';
      t=t.replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g,'').trim();
      // Written by this app (src/hub.mjs): context about linked chats, and messages that came from them.
      t=t.replace(/<linked-chats>[\s\S]*?<\/linked-chats>/g,'').trim();
      const peers=[...t.matchAll(/<message-from-chat name="([^"]*)" kind="(\w+)">\n?([\s\S]*?)\n?<\/message-from-chat>/g)];
      if(peers.length){for(const x of peers)o.msgs.push({r:'p',from:x[1],kind:x[2],t:x[3],ts});return}
      if(d.isCompactSummary){o.msgs.push({r:'s',t,ts});return}
      const m=t.match(/<command-name>([^<]*)<\/command-name>/);
      if(m){const a=t.match(/<command-args>([\s\S]*?)<\/command-args>/);t=(m[1]+' '+(a?a[1]:'')).trim()}
      if(!t||/^(<task-notification|<local-command|\[Request interrupted)/.test(t))return;
      o.msgs.push({r:'u',t,ts});return;
    }
    const us=d.message.usage;if(us&&d.message.model!=='<synthetic>'){const k=(us.input_tokens||0)+(us.cache_read_input_tokens||0)+(us.cache_creation_input_tokens||0);if(k){o.tok=k;o.model=d.message.model||''}}
    const n=b.filter(x=>x.type==='tool_use').map(x=>x.name);t=t.trim();
    if(!t&&!n.length&&!(det&&b.some(x=>x.type==='thinking'||x.type==='redacted_thinking')))return;
    let p=o.msgs[o.msgs.length-1];
    if(!p||p.r!=='a')o.msgs.push(p={r:'a',t:'',ts,k:{}});
    if(t)p.t+=(p.t?'\n\n':'')+t;
    for(const x of n)p.k[x]=(p.k[x]||0)+1;
    if(det)for(const x of b){
      p.b||=[];
      if(x.type==='text'&&x.text.trim())p.b.push({k:'t',t:x.text});
      else if(/thinking$/.test(x.type)){const t=String(x.thinking||'').trim();if(t||p.b.at(-1)?.k!=='h'||p.b.at(-1).t)p.b.push({k:'h',t:cut(t)})}
      else if(x.type==='tool_use'){const c={k:'u',id:x.id,name:x.name,input:only===x.id?x.input:slim(x.input)};if(long(x.input))c.cut=true;calls.set(x.id,c);p.b.push(c)}
    }
  };
  o.calls=calls;return o;
}
function readLines(file,on){
  const h=fs.openSync(file,'r'),b=Buffer.alloc(4194304);let rest=[],n;
  try{
    while((n=fs.readSync(h,b,0,b.length,null))>0){
      let i=0,j;
      while((j=b.indexOf(10,i))>=0&&j<n){rest.push(Buffer.from(b.subarray(i,j)));on(Buffer.concat(rest).toString('utf8'));rest=[];i=j+1}
      if(i<n)rest.push(Buffer.from(b.subarray(i,n)));
    }
  }finally{fs.closeSync(h)}
  if(rest.length)on(Buffer.concat(rest).toString('utf8'));
}
const size=d=>ls(d).reduce((s,e)=>{const p=P.join(d,e.name);try{return s+(e.isDirectory()?size(p):fs.statSync(p).size)}catch{return s}},0);

// Files that Claude's own Write tool made in one session and that are still there. Files that were there before are never listed.
function made({file,agents}){
  const WIN=process.platform==='win32',key=p=>{const n=P.normalize(p);return WIN?n.toLowerCase():n},real=p=>{try{return key(fs.realpathSync.native(p))}catch{return key(p)}};
  const logs=(f,d)=>[f,...ls(d).filter(e=>e.name.endsWith('.jsonl')).map(e=>P.join(d,e.name))],M=new Map();
  for(const f of logs(file,agents)){
    const calls=new Map();readLines(f,l=>{
      if(!l.includes('"tool_use"')&&!l.includes('"tool_result"'))return;let d;try{d=JSON.parse(l)}catch{return}
      const c=d.message?.content;if(!Array.isArray(c))return;
      for(const x of c){
        if(x.type==='tool_use'&&/^(Read|Write|Edit|MultiEdit|NotebookEdit)$/.test(x.name))calls.set(x.id,{name:x.name,path:x.input?.file_path||x.input?.notebook_path});
        if(x.type!=='tool_result'||x.is_error)continue;
        const u=calls.get(x.tool_use_id);if(!u||typeof u.path!=='string'||!P.isAbsolute(u.path))continue;
        const t=typeof x.content==='string'?x.content:Array.isArray(x.content)?x.content.map(y=>y.text||'').join(''):'',r=d.toolUseResult;
        const k=key(u.path),o=M.get(k),ts=Date.parse(d.timestamp)||0,neu=u.name==='Write'&&(r?.type?r.type==='create':/^File created successfully/.test(t));
        if(!o)M.set(k,{path:P.normalize(u.path),made:neu,first:ts,ts});else{if(ts<o.first){o.first=ts;o.made=neu}if(u.name!=='Read')o.ts=Math.max(o.ts,ts)}
      }
    });
  }
  // Claude's own folder (memories, skills, settings) and this app's are left alone.
  const own=[CLAUDE,DATA].map(real);let gone=0;const L=[];
  for(const [k,o] of M){
    if(!o.made)continue;let s;try{s=fs.lstatSync(o.path)}catch{gone++;continue}
    if(!s.isFile()||own.some(d=>real(o.path).startsWith(d+P.sep)))continue;
    L.push({k,path:o.path,size:s.size,mtime:s.mtimeMs,changed:s.mtimeMs>o.ts+10000});
  }
  if(L.length){
    const by=new Map(L.map(x=>[x.k,x])),skip=new Set(logs(file,agents));
    for(const p of ls(PROJECTS).filter(e=>e.isDirectory()))for(const e of ls(P.join(PROJECTS,p.name))){
      const d=P.join(PROJECTS,p.name,e.name),F=e.name.endsWith('.jsonl')?[d]:e.isDirectory()?logs('',P.join(d,'subagents')).slice(1):[];
      for(const f of F)if(!skip.has(f))try{readLines(f,l=>{for(const m of l.matchAll(/"(?:file_path|notebook_path|filePath)":("(?:[^"\\]|\\.)*")/g))try{const x=by.get(key(JSON.parse(m[1])));if(x)x.other=true}catch{}})}catch{}
    }
  }
  return{files:L.map(({k,...x})=>x).sort((a,b)=>a.path.localeCompare(b.path)),gone};
}

if(parentPort&&workerData.made)parentPort.postMessage(made(workerData.made));
else if(parentPort&&workerData.detail){
  const {file,agents,only,side}=workerData.detail,o=makeParser({det:true,side,only});readLines(file,o.line);
  if(only)parentPort.postMessage(o.calls.get(only)||null);
  else{
    // Sub-agents keep files of their own next to the conversation.
    const A=ls(agents||'').filter(e=>/^agent-[\w-]+\.meta\.json$/.test(e.name)).flatMap(e=>{try{const m=JSON.parse(fs.readFileSync(P.join(agents,e.name),'utf8'));return[{id:e.name.slice(6,-10),call:m.toolUseId,type:String(m.agentType||''),desc:String(m.description||'').slice(0,200)}]}catch{return[]}});
    for(const a of A){const c=o.calls.get(a.call);if(c)c.agent=a}
    const arts=new Map();for(const c of o.calls.values())if(c.url)arts.set(c.url,String(c.input?.title||arts.get(c.url)||''));
    parentPort.postMessage({msgs:o.msgs,arts:[...arts].map(([url,title])=>({url,title})),agents:A});
  }
}else if(parentPort){
  const {known}=workerData,out=o=>parentPort.postMessage(o);
  const L=ls(PROJECTS).filter(e=>e.isDirectory()).flatMap(p=>ls(P.join(PROJECTS,p.name)).filter(e=>e.name.endsWith('.jsonl')&&UUID.test(e.name.slice(0,-6))).map(e=>({proj:p.name,id:e.name.slice(0,-6)})));
  out({t:'n',n:L.length});
  for(const s of L)try{
    const f=P.join(PROJECTS,s.proj,s.id+'.jsonl'),st=fs.statSync(f),key=s.proj+'/'+s.id,sig=st.size+':'+st.mtimeMs;
    if(known[key]===sig){out({t:'same',key});continue}
    const o=makeParser();readLines(f,o.line);delete o.line;delete o.calls;
    out({t:'s',key,...s,sig,mtime:st.mtimeMs,size:st.size+sideDirs(s.proj,s.id).reduce((a,d)=>a+size(d),0),o});
  }catch(e){out({t:'bad',m:s.id+': '+e.message})}
  out({t:'end'});
}
