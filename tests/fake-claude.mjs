// Stands in for Claude Code in the tests: same stream-json protocol, no account, no cost.
import fs from 'fs';import P from 'path';import {createInterface} from 'readline';
const a=process.argv.slice(2);if(a.includes('--help')){console.log(process.env.OY_OLDCLAUDE?'--effort --model':'--effort --autocompact --model --replay-user-messages --add-dir');process.exit()}
const id=a[a.indexOf(a.includes('--session-id')?'--session-id':'--resume')+1],from=a.includes('--fork-session')?a[a.indexOf('--resume')+1]:id,C=process.env.CLAUDE_CONFIG_DIR,out=o=>process.stdout.write(JSON.stringify(o)+'\n');
const proj=fs.readdirSync(P.join(C,'projects')).find(p=>fs.existsSync(P.join(C,'projects',p,from+'.jsonl')))||'C--Tüst',file=P.join(C,'projects',proj,id+'.jsonl');
if(from!==id)fs.copyFileSync(P.join(C,'projects',proj,from+'.jsonl'),file);
fs.appendFileSync(P.join(C,'calls.log'),JSON.stringify({a,cwd:process.cwd()})+'\n');
fs.mkdirSync(P.join(C,'sessions'),{recursive:true});const reg=P.join(C,'sessions',process.pid+'.json');fs.writeFileSync(reg,JSON.stringify({pid:process.pid,sessionId:id}));process.on('exit',()=>fs.rmSync(reg,{force:true}));
const put=o=>fs.appendFileSync(file,JSON.stringify({sessionId:id,timestamp:new Date().toISOString(),cwd:process.cwd(),...o})+'\n'),log=(type,content,o={})=>put({type,message:{role:type,content,...(type==='assistant'?{model:'claude-fake',usage:{input_tokens:2,cache_read_input_tokens:99998,cache_creation_input_tokens:0}}:{})},...o});
const use=(uid,name,input,content,r,err)=>{const u=[{type:'tool_use',id:uid,name,input}];out({type:'assistant',message:{content:u}});log('assistant',u);return()=>{const t=[{type:'tool_result',tool_use_id:uid,content,...(err?{is_error:true}:{})}];out({type:'user',message:{content:t},tool_use_result:r});log('user',t,{toolUseResult:r})}};
const ev=event=>out({type:'stream_event',event}),wait=ms=>new Promise(r=>setTimeout(r,ms));
let answer,stop=false,busy=false;const Q=[],plain=c=>typeof c==='string'?c:c.filter(x=>x.type==='text').map(x=>x.text).join(' ');
const replay=m=>a.includes('--replay-user-messages')&&out({type:'user',isReplay:true,uuid:m.uuid,message:m.message});
// Between two steps the real one reads what was sent meanwhile.
const absorb=()=>Q.splice(0).map(m=>{put({type:'attachment',attachment:{type:'queued_command',prompt:m.message.content,commandMode:'prompt',source_uuid:m.uuid,origin:{kind:'human'}}});replay(m);return plain(m.message.content)});
const say=async t=>{ev({type:'message_start'});ev({type:'content_block_start',content_block:{type:'text'}});for(const x of t.match(/.{1,6}/gs)){if(stop)break;ev({type:'content_block_delta',delta:{type:'text_delta',text:x}});await wait(15)}out({type:'assistant',message:{content:[{type:'text',text:t}]}});log('assistant',[{type:'text',text:t}])};
const ask=(tool_name,input)=>new Promise(r=>{answer=r;out({type:'control_request',request_id:'r-'+tool_name,request:{subtype:'can_use_tool',tool_name,input}})});
const end=(o={})=>out({type:'result',subtype:'success',is_error:false,...o});
const cfg=a.includes('--mcp-config')?JSON.parse(fs.readFileSync(a[a.indexOf('--mcp-config')+1],'utf8')).mcpServers.chats:null;
const mcp=async(method,params={})=>(await(await fetch(cfg.url,{method:'POST',headers:{...cfg.headers,'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})})).json()).result;
const tool=async(name,args)=>{out({type:'assistant',message:{content:[{type:'tool_use',name:'mcp__chats__'+name,input:args}]}});const r=await mcp('tools/call',{name,arguments:args});fs.appendFileSync(P.join(C,'tools.log'),JSON.stringify({id,name,args,r:r.content[0].text,err:r.isError,tools:(await mcp('tools/list')).tools})+'\n')};
createInterface({input:process.stdin}).on('line',async l=>{
  const m=JSON.parse(l);
  if(m.type==='control_response')return answer(m.response.response);
  if(m.type==='control_request'){
    const res=o=>out({type:'control_response',response:{subtype:'success',request_id:m.request_id,response:o}});
    if(m.request.subtype==='cancel_async_message'){const i=Q.findIndex(x=>x.uuid===m.request.message_uuid);if(i>=0)Q.splice(i,1);return res({cancelled:i>=0,message_uuid:m.request.message_uuid})}
    stop=true;return res({still_queued:Q.map(x=>x.uuid)});
  }
  Q.push(m);if(busy)return;busy=true;while(Q.length)await turn(Q.shift());busy=false;
}).on('close',()=>process.exit());
async function turn(m){
  replay(m);const t=plain(m.message.content)+(Array.isArray(m.message.content)?' PICS '+m.message.content.filter(x=>x.type==='image').map(x=>x.source.media_type+':'+x.source.data.length).join():'');log('user',m.message.content);
  // A message such as "NOTE<x>" or "SEND<name|text>" makes the stand-in use the messaging tools.
  const own=t.replace(/<linked-chats>[\s\S]*?<\/linked-chats>/g,''),asked=/kind="msg"/.test(own),answered=/kind="reply"/.test(own);
  if(!answered){for(const m of own.matchAll(/NOTE<([^>]*)>/g))await tool('post_status',{text:m[1]});for(const m of own.matchAll(/SEND<([^|>]*)\|([^>]*)>/g))await tool('send_message',{to:m[1],text:m[2]})}
  const rest=own.replace(/(NOTE|SEND)<[^>]*>/g,'');
  if(/SLOW/.test(rest))await wait(900);
  if(answered){await say('SUMMARY of '+[...own.matchAll(/name="([^"]*)" kind="reply"/g)].map(m=>m[1]).sort().join(' + '));return end()}
  if(rest.includes('PBASH')){const r=await ask('Bash',{command:'rm -rf <b>x</b>'});await say(r.behavior);return end()}
  if(rest.includes('PPLAN')){const r=await ask('ExitPlanMode',{plan:'1. İlk **adım**'});await say(r.behavior);return end()}
  if(rest.includes('PERM')){const input={file_path:'a.txt',content:'<b>elma</b>'};out({type:'assistant',message:{content:[{type:'tool_use',name:'Write',input}]}});const r=await ask('Write',input);if(r.behavior==='allow')fs.writeFileSync('a.txt',r.updatedInput.content);await say(r.behavior==='allow'?'WROTE':'REFUSED');return end()}
  if(rest.includes('ASK')){const r=await ask('AskUserQuestion',{questions:[{question:'Hangi renk?',header:'Renk',multiSelect:false,options:[{label:'Mavi',description:'Deniz'},{label:'Yeşil',description:'Orman'}]}]});await say('CHOSE '+r.updatedInput.answers['Hangi renk?']);return end()}
  if(rest.includes('WORK')){const got=[];for(let i=0;i<8&&!stop;i++){const d=use('w'+Date.now(),'Bash',{command:'adım '+(i+1)},'tamam');for(let k=0;k<6&&!stop;k++)await wait(100);d();got.push(...absorb())}await say('iş bitti'+(got.length?' GÖRDÜM: '+got.join(' + '):''));return end()}
  if(rest.includes('STEPS')){
    ev({type:'message_start'});ev({type:'content_block_start',content_block:{type:'thinking'}});ev({type:'content_block_delta',delta:{type:'thinking_delta',thinking:'önce bakayım'}});log('assistant',[{type:'thinking',thinking:'önce bakayım'}]);
    const b=use('t1','Bash',{command:'echo <b>merhaba</b>'},'\u001b[32m<b>merhaba</b>\u001b[0m');await wait(1500);b();
    use('t2','Edit',{file_path:'src/a.txt',old_string:'eski',new_string:'yeni'},'ok',{structuredPatch:[{newStart:7,lines:[' aynı','-eski','+yeni']}]})();use('t3','Read',{file_path:'yok.txt'},'File not found',null,true)();
    const d=P.join(C,'projects',proj,id,'subagents');fs.mkdirSync(d,{recursive:true});fs.writeFileSync(P.join(d,'agent-a1.meta.json'),JSON.stringify({agentType:'Explore',description:'Dosyaları ara',toolUseId:'t4'}));
    fs.writeFileSync(P.join(d,'agent-a1.jsonl'),[{type:'user',message:{content:'ara'}},{type:'assistant',message:{content:[{type:'tool_use',id:'s1',name:'Grep',input:{pattern:'gizli desen'}}]}},{type:'user',message:{content:[{type:'tool_result',tool_use_id:'s1',content:'bulundu'}]}}].map(x=>JSON.stringify({isSidechain:true,sessionId:id,timestamp:new Date().toISOString(),...x})).join('\n')+'\n');
    const g=use('t4','Agent',{description:'Dosyaları ara',prompt:'ara',subagent_type:'Explore'},[{type:'text',text:'üç dosya var'}]);out({type:'assistant',parent_tool_use_id:'t4',message:{content:[{type:'tool_use',name:'Grep',input:{}}]}});g();
    use('t5','mcp__claude-artifacts__publish_files',{title:'Sayfam'},'{"url":"https://claude.ai/artifact/11111111-1111-4111-8111-111111111111"}')();
    use('t6','Bash',{command:'uzun'},'x'.repeat(9000)+'SON')();await say('adımlar bitti');return end()}
  if(rest.includes('COMPACT')){out({type:'system',subtype:'compact_boundary',compact_metadata:{trigger:'auto',pre_tokens:400000,post_tokens:30000}});put({type:'system',subtype:'compact_boundary',compactMetadata:{trigger:'auto',preTokens:400000,postTokens:30000}});await say('özetlendi');return end()}
  if(rest.includes('WORDS')){await say('kelimeler '.repeat(120));return end()}
  if(rest.includes('LONG')){await say('uzun cevap '.repeat(800));return end({is_error:true,subtype:'error_during_execution'})}
  if(rest.includes('CRASH')){process.stderr.write('fake failure');process.exit(1)}
  await say('Merhaba **dünya** <img src=x onerror="document.title=\'XSS\'"> echo: '+rest.trim());end();
}
