// Oturum Yöneticisi / Session Manager for Claude Code.
// Listens on 127.0.0.1 only, with a new key on every start, and exits a few seconds after its window closes.
import http from 'http';import fs from 'fs';import P from 'path';import os from 'os';import {Worker} from 'worker_threads';import {randomBytes,timingSafeEqual} from 'crypto';
import {PROJECTS,DATA,UUID,liveIds,sideDirs} from './paths.mjs';import * as chat from './chat.mjs';import * as hub from './hub.mjs';import {recycle,terminal,reveal,openWindow} from './platform.mjs';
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

const ops={
  async scan(b,w){
    w({t:'live',ids:liveIds(chat.pids())});
    await new Promise((ok,no)=>{const k=new Worker(new URL('./scan.mjs',import.meta.url),{workerData:{known:b.known||{}}});k.on('message',m=>{if(m.t==='s')hub.known.set(m.id,{proj:m.proj,cwd:m.o.cwd,name:m.o.custom||m.o.ai||(m.o.msgs.find(x=>x.r==='u')?.t||'').slice(0,60)});w(m)});k.on('error',no);k.on('exit',ok)});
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
    hub.forget(b.id);
  },
  async resume(b){free(b);await terminal(dir(b.cwd)||os.homedir(),b.id,DATA)},
  async reveal(b){await reveal(file(b))},
  async settings(b){fs.mkdirSync(DATA,{recursive:true});fs.writeFileSync(SET,JSON.stringify(clean(b),null,1))},
  // Starts a turn; what happens next arrives over /events.
  async chat(b){
    free(b);const text=String(b.text||'').trim()||fail('EMPTY'),cwd=dir(b.cwd)||fail('NOCWD');
    await hub.userTurn({id:b.id,cwd,text,mode:chat.MODES.includes(b.mode)?b.mode:'default'});
  },
  async links(b){hub.edit(b)},
  async more(b){hub.more(b.id)},
  async drop(b){hub.drop(b.id)},
  async stopall(){hub.stopAll()},
  async answer(b){chat.answer(b.id,b.rid,{allow:b.allow===true,answers:b.answers&&typeof b.answers==='object'?b.answers:null,message:typeof b.message==='string'?b.message.slice(0,2000):''})},
  async stop(b){hub.stop(b.id)}
};

const good=t=>typeof t==='string'&&t.length===TOK.length&&timingSafeEqual(Buffer.from(t),Buffer.from(TOK));
const TYPES={'.js':'text/javascript','.css':'text/css','.png':'image/png'},ASSETS=['/app.js','/style.css','/icon.png','/lib/marked.min.js','/lib/purify.min.js'];
const bye=()=>{chat.killAll();hub.flush();setTimeout(()=>process.exit(),600)};
const views=new Set(),emit=m=>{const l=`data: ${JSON.stringify(m)}\n\n`;for(const v of views)v.write(l)};
let timer=setTimeout(bye,60000);
const srv=http.createServer(async(q,r)=>{
  const host='127.0.0.1:'+srv.address().port,no=(c,m)=>{r.writeHead(c,{'content-type':'text/plain; charset=utf-8'});r.end(m)};
  let u;try{u=new URL(q.url,'http://x')}catch{return no(400,'')}
  if(q.headers.host!==host)return no(403,'DENIED');
  if(q.method==='GET'){
    if(ASSETS.includes(u.pathname)){r.writeHead(200,{'content-type':TYPES[P.extname(u.pathname)]+(u.pathname.endsWith('png')?'':'; charset=utf-8'),'cache-control':'no-store'});return r.end(fs.readFileSync(P.join(PUB,u.pathname)))}
    if(!good(u.searchParams.get('t')))return no(403,'DENIED');
    if(u.pathname==='/events'){
      clearTimeout(timer);r.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-store'});
      r.write(`data: ${JSON.stringify({t:'hello',state:hub.state(),runs:chat.running().map(c=>({sid:c.id,log:c.log}))})}\n\n`);views.add(r);
      return q.on('close',()=>{views.delete(r);if(!views.size)timer=setTimeout(bye,8000)});
    }
    if(u.pathname!=='/')return no(404,'');
    const s=settings();
    r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer','x-frame-options':'DENY','x-content-type-options':'nosniff','content-security-policy':"default-src 'none';script-src 'self';style-src 'self' 'unsafe-inline';img-src 'self' data:;connect-src 'self';base-uri 'none';form-action 'none'"});
    return r.end(fs.readFileSync(P.join(PUB,'index.html'),'utf8').replace('<html',`<html data-theme="${s.theme}" data-lang="${s.lang}" data-mode="${s.mode}" style="--c:${s.color}"`));
  }
  if(u.pathname==='/mcp'){ // Claude Code calls this with a key that lives as long as one turn
    if(q.method!=='POST'||q.headers.origin)return no(405,'');
    let b='';for await(const c of q.setEncoding('utf8')){b+=c;if(b.length>2e6)return no(413,'')}
    let a;try{a=hub.mcp(String(q.headers['x-key']),JSON.parse(b))}catch{return no(400,'')}
    if(a===null)return no(403,'');if(a===undefined){r.writeHead(202);return r.end()}
    r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify(a));
  }
  const op=u.pathname.slice(1);
  if(q.method!=='POST'||!Object.hasOwn(ops,op)||!good(q.headers['x-token'])||(q.headers.origin&&q.headers.origin!=='http://'+host))return no(403,'DENIED');
  const w=o=>{if(!r.writableEnded&&!r.destroyed)r.write(JSON.stringify(o)+'\n')};
  try{
    let b='';for await(const c of q.setEncoding('utf8')){b+=c;if(b.length>2e6)fail('TOOBIG')}
    await ops[op](JSON.parse(b),w);r.end();
  }catch(e){if(r.headersSent){w({t:'fail',m:e.message});r.end()}else no(400,e.message)}
});
srv.listen(0,'127.0.0.1',()=>{
  hub.init({emit,settings,port:srv.address().port});
  const url=`http://127.0.0.1:${srv.address().port}/?t=${TOK}`;
  if(process.env.OY_TEST)return console.log(url);
  openWindow(url,DATA).catch(e=>{console.error(e.message);process.exit(1)});
});
