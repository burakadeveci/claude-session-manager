// Oturum Yöneticisi / Session Manager for Claude Code.
// Listens on 127.0.0.1 only, with a new key on every start, and exits a few seconds after its window closes.
import http from 'http';import fs from 'fs';import P from 'path';import os from 'os';import {spawn} from 'child_process';import {Worker} from 'worker_threads';import {randomBytes,timingSafeEqual} from 'crypto';
import {PROJECTS,DATA,UUID,liveIds,sideDirs} from './paths.mjs';import * as chat from './chat.mjs';
const PUB=P.join(import.meta.dirname,'..','public'),SET=P.join(DATA,'settings.json'),TOK=randomBytes(24).toString('hex');
// Error codes; the page shows them in the user's language.
const fail=c=>{throw new Error(c)};
const file=b=>{
  if(!UUID.test(b.id)||typeof b.proj!=='string'||!b.proj||/[\\/:]|^\.+$/.test(b.proj))fail('BADID');
  const f=P.join(PROJECTS,b.proj,b.id+'.jsonl');return fs.existsSync(f)?f:fail('NOFILE');
};
const free=b=>{const f=file(b);if(chat.busy(b.id))fail('BUSY');if(liveIds(chat.pids()).includes(b.id))fail('LIVE');return f};
const dir=d=>typeof d==='string'&&P.isAbsolute(d)&&fs.existsSync(d)&&fs.statSync(d).isDirectory()?d:null;

const settings=()=>{let s={};try{s=JSON.parse(fs.readFileSync(SET,'utf8'))}catch{}return clean(s)};
const clean=s=>({theme:['light','dark'].includes(s.theme)?s.theme:'system',color:/^#[0-9a-f]{6}$/i.test(s.color)?s.color:'#5f7688',lang:['tr','en'].includes(s.lang)?s.lang:'auto',mode:chat.MODES.includes(s.mode)?s.mode:'default'});

const PS=`$ErrorActionPreference='Stop';$ProgressPreference='SilentlyContinue'
if(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\BitBucket\\Volume\\*' -EA 0|?{$_.NukeOnDelete -eq 1}){exit 3}
Add-Type -AssemblyName Microsoft.VisualBasic
$a=ConvertFrom-Json $env:OY_PATHS
foreach($p in $a){if(Test-Path -LiteralPath $p -PathType Container){[Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($p,'OnlyErrorDialogs','SendToRecycleBin')}else{[Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($p,'OnlyErrorDialogs','SendToRecycleBin')}}`;
const recycle=L=>new Promise((ok,no)=>{
  const p=spawn('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(PS,'utf16le').toString('base64')],{windowsHide:true,stdio:'ignore',env:{...process.env,OY_PATHS:JSON.stringify(L)}});
  p.on('error',no);p.on('close',c=>c===3?no(new Error('BINOFF')):c||L.some(x=>fs.existsSync(x))?no(new Error('TRASH')):ok());
});
const start=(cmd,args,o={})=>new Promise((ok,no)=>{const p=spawn(cmd,args,{detached:true,stdio:'ignore',...o});p.on('error',no);p.on('spawn',()=>{p.unref();ok()})});

const ops={
  async scan(b,w){
    w({t:'live',ids:liveIds(chat.pids())});
    await new Promise((ok,no)=>{const k=new Worker(new URL('./scan.mjs',import.meta.url),{workerData:{known:b.known||{}}});k.on('message',w);k.on('error',no);k.on('exit',ok)});
  },
  async rename(b){
    const f=free(b),name=String(b.name).replace(/\s+/g,' ').trim().slice(0,200)||fail('BADNAME');
    const st=fs.statSync(f),h=fs.openSync(f,'r'),x=Buffer.alloc(1);if(st.size)fs.readSync(h,x,0,1,st.size-1);fs.closeSync(h);
    // Same line that /rename writes. The file keeps its date, so the list order does not change.
    fs.appendFileSync(f,(st.size&&x[0]!==10?'\n':'')+JSON.stringify({type:'custom-title',customTitle:name,sessionId:b.id})+'\n');
    fs.utimesSync(f,st.atime,st.mtime);
  },
  async trash(b){
    const f=free(b);if(fs.statSync(f).mtimeMs!==b.mtime)fail('CHANGED');
    await recycle([f,...sideDirs(b.proj,b.id)].filter(x=>fs.existsSync(x)));
  },
  async resume(b){
    free(b);const d=dir(b.cwd)||os.homedir(),a=['claude','--resume',b.id];
    const wt=P.join(process.env.LOCALAPPDATA||'','Microsoft/WindowsApps/wt.exe');
    try{if(d.includes(';'))throw 0;await start(wt,['-d',d,...a])}catch{await start('cmd.exe',['/c','start','','cmd','/k',...a],{cwd:d,windowsHide:true})}
  },
  async reveal(b){await start('explorer.exe',[`/select,"${file(b)}"`],{windowsVerbatimArguments:true})},
  async settings(b){fs.mkdirSync(DATA,{recursive:true});fs.writeFileSync(SET,JSON.stringify(clean(b),null,1))},
  async chat(b,w,r){
    free(b);const text=String(b.text||'').trim()||fail('EMPTY'),cwd=dir(b.cwd)||fail('NOCWD');
    r.on('close',()=>chat.stop(b.id));
    await chat.chat({id:b.id,cwd,text,mode:chat.MODES.includes(b.mode)?b.mode:'default'},w);
  },
  async answer(b){chat.answer(b.id,b.rid,{allow:b.allow===true,answers:b.answers&&typeof b.answers==='object'?b.answers:null,message:typeof b.message==='string'?b.message.slice(0,2000):''})},
  async stop(b){chat.stop(b.id)}
};

const good=t=>typeof t==='string'&&t.length===TOK.length&&timingSafeEqual(Buffer.from(t),Buffer.from(TOK));
const TYPES={'.js':'text/javascript','.css':'text/css','.png':'image/png'},ASSETS=['/app.js','/style.css','/icon.png','/lib/marked.min.js','/lib/purify.min.js'];
const bye=()=>{chat.stopAll();setTimeout(()=>process.exit(),600)};
let open=0,timer=setTimeout(bye,60000);
const srv=http.createServer(async(q,r)=>{
  const host='127.0.0.1:'+srv.address().port,no=(c,m)=>{r.writeHead(c,{'content-type':'text/plain; charset=utf-8'});r.end(m)};
  let u;try{u=new URL(q.url,'http://x')}catch{return no(400,'')}
  if(q.headers.host!==host)return no(403,'DENIED');
  if(q.method==='GET'){
    if(ASSETS.includes(u.pathname)){r.writeHead(200,{'content-type':TYPES[P.extname(u.pathname)]+(u.pathname.endsWith('png')?'':'; charset=utf-8'),'cache-control':'no-store'});return r.end(fs.readFileSync(P.join(PUB,u.pathname)))}
    if(!good(u.searchParams.get('t')))return no(403,'DENIED');
    if(u.pathname==='/alive'){open++;clearTimeout(timer);r.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-store'});r.write(':\n\n');return q.on('close',()=>{if(!--open)timer=setTimeout(bye,8000)})}
    if(u.pathname!=='/')return no(404,'');
    const s=settings();
    r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer','x-frame-options':'DENY','x-content-type-options':'nosniff','content-security-policy':"default-src 'none';script-src 'self';style-src 'self' 'unsafe-inline';img-src 'self' data:;connect-src 'self';base-uri 'none';form-action 'none'"});
    return r.end(fs.readFileSync(P.join(PUB,'index.html'),'utf8').replace('<html',`<html data-theme="${s.theme}" data-lang="${s.lang}" data-mode="${s.mode}" style="--c:${s.color}"`));
  }
  const op=u.pathname.slice(1);
  if(q.method!=='POST'||!Object.hasOwn(ops,op)||!good(q.headers['x-token'])||(q.headers.origin&&q.headers.origin!=='http://'+host))return no(403,'DENIED');
  const w=o=>{if(!r.writableEnded&&!r.destroyed)r.write(JSON.stringify(o)+'\n')};
  try{
    let b='';for await(const c of q.setEncoding('utf8')){b+=c;if(b.length>2e6)fail('TOOBIG')}
    await ops[op](JSON.parse(b),w,r);r.end();
  }catch(e){if(r.headersSent){w({t:'fail',m:e.message});r.end()}else no(400,e.message)}
});
srv.listen(0,'127.0.0.1',()=>{
  const url=`http://127.0.0.1:${srv.address().port}/?t=${TOK}`;
  if(process.env.OY_TEST)return console.log(url);
  const roots=[process.env['ProgramFiles(x86)'],process.env.ProgramFiles,process.env.LOCALAPPDATA].filter(Boolean);
  const exe=['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe'].flatMap(x=>roots.map(r=>P.join(r,x))).find(x=>fs.existsSync(x));
  if(!exe){console.error('Microsoft Edge or Google Chrome is needed.');process.exit(1)}
  start(exe,['--app='+url,'--user-data-dir='+DATA,'--window-size=1280,820','--no-first-run','--no-default-browser-check','--disable-sync']).catch(e=>{console.error(e.message);process.exit(1)});
});
