// Worker: reads the transcripts so that a long scan never blocks the server.
import fs from 'fs';import P from 'path';import {parentPort,workerData} from 'worker_threads';
import {PROJECTS,UUID,ls,sideDirs} from './paths.mjs';

export function makeParser(){
  const o={custom:'',ai:'',cwd:'',first:0,last:0,msgs:[]};
  o.line=l=>{
    if(!/"type":"(user|assistant|ai-title|custom-title)"|"subtype":"local_command"/.test(l))return;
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
    if((d.type!=='user'&&d.type!=='assistant')||d.isSidechain||d.isMeta||!d.message)return;
    if(ts){o.first=o.first||ts;o.last=Math.max(o.last,ts)}
    o.cwd=o.cwd||d.cwd||'';
    const c=d.message.content,b=typeof c==='string'?[{type:'text',text:c}]:Array.isArray(c)?c:[];
    let t=b.filter(x=>x.type==='text').map(x=>x.text).join('\n\n');
    if(d.type==='user'){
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
    const n=b.filter(x=>x.type==='tool_use').map(x=>x.name);t=t.trim();
    if(!t&&!n.length)return;
    let p=o.msgs[o.msgs.length-1];
    if(!p||p.r!=='a')o.msgs.push(p={r:'a',t:'',ts,k:{}});
    if(t)p.t+=(p.t?'\n\n':'')+t;
    for(const x of n)p.k[x]=(p.k[x]||0)+1;
  };
  return o;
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

if(parentPort){
  const {known}=workerData,out=o=>parentPort.postMessage(o);
  const L=ls(PROJECTS).filter(e=>e.isDirectory()).flatMap(p=>ls(P.join(PROJECTS,p.name)).filter(e=>e.name.endsWith('.jsonl')&&UUID.test(e.name.slice(0,-6))).map(e=>({proj:p.name,id:e.name.slice(0,-6)})));
  out({t:'n',n:L.length});
  for(const s of L)try{
    const f=P.join(PROJECTS,s.proj,s.id+'.jsonl'),st=fs.statSync(f),key=s.proj+'/'+s.id,sig=st.size+':'+st.mtimeMs;
    if(known[key]===sig){out({t:'same',key});continue}
    const o=makeParser();readLines(f,o.line);delete o.line;
    out({t:'s',key,...s,sig,mtime:st.mtimeMs,size:st.size+sideDirs(s.proj,s.id).reduce((a,d)=>a+size(d),0),o});
  }catch(e){out({t:'bad',m:s.id+': '+e.message})}
  out({t:'end'});
}
