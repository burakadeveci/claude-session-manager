// Stands in for Claude Code in the tests: same stream-json protocol, no account, no cost.
import fs from 'fs';import P from 'path';import {createInterface} from 'readline';
const a=process.argv.slice(2),id=a[a.indexOf(a.includes('--resume')?'--resume':'--session-id')+1],C=process.env.CLAUDE_CONFIG_DIR,out=o=>process.stdout.write(JSON.stringify(o)+'\n');
const proj=fs.readdirSync(P.join(C,'projects')).find(p=>fs.existsSync(P.join(C,'projects',p,id+'.jsonl')))||'C--Tüst',file=P.join(C,'projects',proj,id+'.jsonl');
fs.appendFileSync(P.join(C,'calls.log'),JSON.stringify({a,cwd:process.cwd()})+'\n');
fs.mkdirSync(P.join(C,'sessions'),{recursive:true});const reg=P.join(C,'sessions',process.pid+'.json');fs.writeFileSync(reg,JSON.stringify({pid:process.pid,sessionId:id}));process.on('exit',()=>fs.rmSync(reg,{force:true}));
const log=(type,content)=>fs.appendFileSync(file,JSON.stringify({type,sessionId:id,timestamp:new Date().toISOString(),cwd:process.cwd(),message:{role:type,content}})+'\n');
const ev=event=>out({type:'stream_event',event}),wait=ms=>new Promise(r=>setTimeout(r,ms));
let answer,stop=false;
const say=async t=>{ev({type:'message_start'});ev({type:'content_block_start',content_block:{type:'text'}});for(const x of t.match(/.{1,6}/gs)){if(stop)break;ev({type:'content_block_delta',delta:{type:'text_delta',text:x}});await wait(15)}out({type:'assistant',message:{content:[{type:'text',text:t}]}});log('assistant',[{type:'text',text:t}])};
const ask=(tool_name,input)=>new Promise(r=>{answer=r;out({type:'control_request',request_id:'r-'+tool_name,request:{subtype:'can_use_tool',tool_name,input}})});
const end=(o={})=>out({type:'result',subtype:'success',is_error:false,...o});
const cfg=a.includes('--mcp-config')?JSON.parse(fs.readFileSync(a[a.indexOf('--mcp-config')+1],'utf8')).mcpServers.chats:null;
const mcp=async(method,params={})=>(await(await fetch(cfg.url,{method:'POST',headers:{...cfg.headers,'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})})).json()).result;
const tool=async(name,args)=>{out({type:'assistant',message:{content:[{type:'tool_use',name:'mcp__chats__'+name,input:args}]}});const r=await mcp('tools/call',{name,arguments:args});fs.appendFileSync(P.join(C,'tools.log'),JSON.stringify({id,name,args,r:r.content[0].text,err:r.isError,tools:(await mcp('tools/list')).tools})+'\n')};
createInterface({input:process.stdin}).on('line',async l=>{
  const m=JSON.parse(l);
  if(m.type==='control_response')return answer(m.response.response);
  if(m.type==='control_request'){stop=true;return}
  const t=m.message.content;log('user',t);
  // A message such as "NOTE<x>" or "SEND<name|text>" makes the stand-in use the messaging tools.
  const own=t.replace(/<linked-chats>[\s\S]*?<\/linked-chats>/g,''),asked=/kind="msg"/.test(own),answered=/kind="reply"/.test(own);
  if(!answered){for(const m of own.matchAll(/NOTE<([^>]*)>/g))await tool('post_status',{text:m[1]});for(const m of own.matchAll(/SEND<([^|>]*)\|([^>]*)>/g))await tool('send_message',{to:m[1],text:m[2]})}
  const rest=own.replace(/(NOTE|SEND)<[^>]*>/g,'');
  if(/SLOW/.test(rest))await wait(900);
  if(answered){await say('SUMMARY of '+[...own.matchAll(/name="([^"]*)" kind="reply"/g)].map(m=>m[1]).sort().join(' + '));return end()}
  if(rest.includes('PERM')){const input={file_path:'a.txt',content:'<b>elma</b>'};out({type:'assistant',message:{content:[{type:'tool_use',name:'Write',input}]}});const r=await ask('Write',input);if(r.behavior==='allow')fs.writeFileSync('a.txt',r.updatedInput.content);await say(r.behavior==='allow'?'WROTE':'REFUSED');return end()}
  if(rest.includes('ASK')){const r=await ask('AskUserQuestion',{questions:[{question:'Hangi renk?',header:'Renk',multiSelect:false,options:[{label:'Mavi',description:'Deniz'},{label:'Yeşil',description:'Orman'}]}]});await say('CHOSE '+r.updatedInput.answers['Hangi renk?']);return end()}
  if(rest.includes('LONG')){await say('uzun cevap '.repeat(800));return end({is_error:true,subtype:'error_during_execution'})}
  if(rest.includes('CRASH')){process.stderr.write('fake failure');process.exit(1)}
  await say('Merhaba **dünya** <img src=x onerror="document.title=\'XSS\'"> echo: '+rest.trim());end();
}).on('close',()=>process.exit());
