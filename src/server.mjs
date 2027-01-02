// Oturum Yöneticisi / Session Manager for Claude Code.
// Listens on 127.0.0.1 only, with a new key on every start. It exits a few seconds after its window closes,
// or, if chats are still working then, when they are done.
import http from 'http';import fs from 'fs';import P from 'path';import os from 'os';import {Worker} from 'worker_threads';import {randomBytes,randomUUID,timingSafeEqual} from 'crypto';
import {PROJECTS,DATA,UUID,ls,liveIds,sideDirs} from './paths.mjs';import * as chat from './chat.mjs';import * as hub from './hub.mjs';import * as plan from './plan.mjs';import * as up from './update.mjs';import * as icon from './icon.mjs';import * as history from './history.mjs';import * as files from './files.mjs';import {tune} from './profile.mjs';import {recycle,terminal,reveal,openWindow as browse,openUrl} from './platform.mjs';
const PUB=P.join(import.meta.dirname,'..','public'),SET=P.join(DATA,'settings.json'),VIEW=P.join(DATA,'view.json'),RUN=P.join(DATA,'instance.json');
const DUE=process.argv.includes('--due'); // started by the system's scheduler: no window unless there is something to say
const VERSION=JSON.parse(fs.readFileSync(P.join(import.meta.dirname,'..','package.json'),'utf8')).version;
if(process.argv.includes('--version')){console.log(VERSION);process.exit()}
const UPDATED=process.argv.includes('--updated'); // started by an update: the open window stays and keeps its address and key
const TOK=(k=>UPDATED&&/^[0-9a-f]{48}$/.test(k)?k:randomBytes(24).toString('hex'))((()=>{try{return JSON.parse(fs.readFileSync(RUN,'utf8')).key}catch{}})());
const HAD=fs.existsSync(SET)||fs.existsSync(VIEW); // used before: tell what is new
const MAIL='burakadeveci@gmail.com';
const REPO='burakadeveci/claude-session-manager',LATEST=process.env.OY_LATEST||`https://raw.githubusercontent.com/${REPO}/main/package.json`,TARBALL=process.env.OY_TARBALL||`https://codeload.github.com/${REPO}/tar.gz/refs/heads/main`;
// Error codes; the page shows them in the user's language.
const fail=c=>{throw new Error(c)};
const file=b=>{
  if(!UUID.test(b.id)||typeof b.proj!=='string'||!b.proj||/[\\/:]|^\.+$/.test(b.proj))fail('BADID');
  const f=P.join(PROJECTS,b.proj,b.id+'.jsonl');return fs.existsSync(f)?f:fail('NOFILE');
};
const free=b=>{const f=file(b);if(chat.busy(b.id))fail('BUSY');if(liveIds(chat.pids()).includes(b.id))fail('LIVE');return f};
const dir=d=>typeof d==='string'&&P.isAbsolute(d)&&fs.existsSync(d)&&fs.statSync(d).isDirectory()?d:null;

const settings=()=>{let s={};try{s=JSON.parse(fs.readFileSync(SET,'utf8'))}catch{}return clean(s)};
const clean=s=>({theme:['light','dark'].includes(s.theme)?s.theme:'system',color:/^#[0-9a-f]{6}$/i.test(s.color)?s.color:'#5f7688',lang:['tr','en'].includes(s.lang)?s.lang:'auto',start:chat.MODES.includes(s.start)?s.start:'auto',sound:s.sound!==false,notify:s.notify!==false,doneSound:s.doneSound!==false,doneNotify:s.doneNotify!==false,leave:s.leave!==false,upd:s.upd!==false,tour:s.tour!==false,icon:['lines','chat','panes','prompt','folder','star','own'].includes(s.icon)?s.icon:'lines',iconc:/^#[0-9a-f]{6}$/i.test(s.iconc)?s.iconc:'#0b0c0d',skip:up.VER.test(s.skip)?s.skip:'',seen:up.VER.test(s.seen)?s.seen:'',rows:[3,5,8,12].includes(s.rows)?s.rows:5,spell:['tr','en','both','off'].includes(s.spell)?s.spell:'auto',perm:['on','off'].includes(s.perm)?s.perm:'',
  open:['last','home','empty','new'].includes(s.open)?s.open:'last',compact:s.compact===0||chat.COMPACT.includes(s.compact)?s.compact:4e5,model:chat.MODELS.includes(s.model)?s.model:null,effort:chat.EFFORTS.includes(s.effort)?s.effort:null,
  size:Number.isInteger(s.size)&&s.size>=12&&s.size<=24?s.size:16,font:/^[\w .-]{1,40}$/.test(s.font||'')?s.font:''});
// The spelling languages and the permission for notifications are set in the browser's own settings, before it starts.
const openWindow=(url,data,win)=>{try{tune(DATA,settings(),new URL(url).origin)}catch(e){console.error(e.message)}return browse(url,data,win)};
const json=(f,d)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch{return d}};

const work=(d,what='detail')=>new Promise((ok,no)=>{const k=new Worker(new URL('./scan.mjs',import.meta.url),{workerData:{[what]:d}});k.on('message',ok);k.on('error',no);k.on('exit',()=>no(new Error('NOFILE')))});
const agents=b=>P.join(PROJECTS,b.proj,b.id,'subagents'),agentFile=b=>{const f=/^[\w-]{1,80}$/.test(b.agent)&&P.join(agents(b),`agent-${b.agent}.jsonl`);return f&&fs.existsSync(f)?f:fail('NOFILE')};
const ops={
  async scan(b,w){
    w({t:'live',ids:liveIds(chat.pids())});
    await new Promise((ok,no)=>{const k=new Worker(new URL('./scan.mjs',import.meta.url),{workerData:{known:b.known||{}}});k.on('message',m=>{if(m.t==='s')hub.known.set(m.id,{proj:m.proj,cwd:m.o.cwd,name:m.o.custom||m.o.ai||(m.o.msgs.find(x=>x.r==='u')?.t||'').slice(0,60)});w(m)});k.on('error',no);k.on('exit',ok)});
    // Project folders that no longer exist: moved, renamed, or on a drive that is not connected.
    w({t:'gone',dirs:[...new Set([...hub.known.keys()].map(hub.cwdOf))].filter(d=>d&&!fs.existsSync(d))});
  },
  // Everything a terminal would show for one conversation; `agent` reads a sub-agent, `only` one tool call in full.
  async detail(b,w){const f=file(b),only=typeof b.only==='string'?b.only.slice(0,100):null;w({t:'detail',d:await work(b.agent?{file:agentFile(b),side:true,only}:{file:f,agents:agents(b),only})})},
  async artifact(b){let u;try{u=new URL(b.url)}catch{fail('BADID')}if(u.protocol!=='https:'||u.hostname!=='claude.ai')fail('BADID');await openUrl(u.href)},
  async mail(){await openUrl(`mailto:${MAIL}?subject=Session%20Manager%20${VERSION}`)},
  async plan(b){if(b.do==='set')plan.set(b);else if(b.do==='del')plan.del(b.id);else if(b.do==='skip')plan.missed(b.id,0);else if(b.do==='run'){const x=plan.list().find(x=>x.id===b.id)||fail('GONE');await task(x);plan.missed(x.id,0)}else fail('BADID');send()},
  // From the small window that appears while the app itself is closed.
  async main(b){await openWindow(home()+(UUID.test(b.id)?'&open='+b.id:''),DATA,json(VIEW,{})?.win)},
  async seen(b){notices=b.id?notices.filter(n=>n.id!==b.id):[]},
  async halt(){setTimeout(bye,50)},
  async quit(){if(inUse())fail('BUSY');setTimeout(bye,50)},
  async rename(b){
    const f=free(b),name=String(b.name).replace(/\s+/g,' ').trim().slice(0,200)||fail('BADNAME');
    const st=fs.statSync(f),h=fs.openSync(f,'r'),x=Buffer.alloc(1);if(st.size)fs.readSync(h,x,0,1,st.size-1);fs.closeSync(h);
    // Same line that /rename writes. The file keeps its date, so the list order does not change.
    fs.appendFileSync(f,(st.size&&x[0]!==10?'\n':'')+JSON.stringify({type:'custom-title',customTitle:name,sessionId:b.id})+'\n');
    fs.utimesSync(f,st.atime,st.mtime);
  },
  // Files that Claude made in this session, for the user to choose from.
  async made(b,w){w({t:'made',...await work({file:file(b),agents:agents(b)},'made')})},
  // `files`: made by Claude in this session and chosen by the user. `msgs`: also the prompts in history.jsonl.
  // The conversation goes last, so that after a problem everything can be tried again.
  async trash(b){
    const f=free(b),same=()=>{if(fs.statSync(f).mtimeMs!==b.mtime)fail('CHANGED')};same();
    const own=(Array.isArray(b.files)?b.files:[]).map(x=>({path:x?.path,mtime:x?.mtime}));
    if(own.length){
      const may=new Map((await work({file:f,agents:agents(b)},'made')).files.map(x=>[x.path,x.mtime]));
      if(own.some(x=>!may.has(x.path)||may.get(x.path)!==x.mtime))fail('FILES');
    }
    const h=b.msgs===true?await history.prepare(b.id):null;
    try{
      if(own.length||h)await recycle([...own.map(x=>x.path),...(h?[h.copy]:[])]);
      free(b);same();await h?.commit();
    }finally{h?.drop()}
    await recycle([f,...sideDirs(b.proj,b.id),files.folder(b.id),...(h?.pastes||[])].filter(x=>fs.existsSync(x)));
    hub.forget(b.id);plan.forget(b.id);send();
  },
  async resume(b){free(b);await terminal(dir(hub.cwdOf(b.id)||b.cwd)||os.homedir(),b.id,DATA)},
  async reveal(b){await reveal(file(b))},
  async settings(b){fs.mkdirSync(DATA,{recursive:true});fs.writeFileSync(SET,JSON.stringify(clean(b),null,1))},
  // The icon of the app: pictures drawn by the page, or `reset` for the original one.
  async icon(b,w){if(installing)fail('UPDATING');const n=await icon.set(b);w({t:'icon',n});out(views,{t:'icon',v:icon.own()?.v||''})},
  // Starts a turn; what happens next arrives over /events.
  async chat(b){
    if(installing)fail('UPDATING');
    const text=String(b.text||'').trim(),images=files.pictures(b.images);if(!text&&!images.length)fail('EMPTY');const cwd=dir(hub.cwdOf(b.id)||b.cwd)||fail('NOCWD');
    if(!UUID.test(b.id))fail('BADID');
    if(hub.working(b.id))return hub.put({id:b.id,cwd,text,images,now:b.now===true});
    const fresh=!!b.fresh&&!ls(PROJECTS).some(p=>fs.existsSync(P.join(PROJECTS,p.name,b.id+'.jsonl')));
    if(!b.fresh)free(b);else if(fresh)hub.known.set(b.id,{proj:'',cwd,name:text.slice(0,60)||'…'});
    const fork=fresh&&b.fork?(file({id:b.fork,proj:b.proj}),chat.busy(b.fork)?fail('BUSY'):b.fork):null;
    const c=await hub.userTurn({id:b.id,cwd,text,images,fresh,fork});
    // A copy gets a name of its own, so that the two can be told apart.
    if(fork&&b.name)c.end.then(()=>ops.rename({id:b.id,proj:ls(PROJECTS).find(p=>fs.existsSync(P.join(PROJECTS,p.name,b.id+'.jsonl')))?.name,name:b.name})).catch(()=>{});
  },
  // Messages that wait for a working chat: hand over now, send, take back into the box, delete.
  async next(b,w){const x=await hub.nextDo(b);if(x)w({t:'item',...x})},
  // Where the files lie that the user dropped on a chat; null where that is not certain.
  async locate(b,w){
    const L=(Array.isArray(b.files)?b.files:[]).slice(0,100).map(f=>({name:String(f?.name||''),size:+f?.size,mtime:+f?.mtime,dir:f?.dir===true}));
    if(L.some(f=>!f.name||/[\\/]/.test(f.name)))fail('BADID');w({t:'paths',paths:await files.find(L,dir(hub.cwdOf(b.id)||b.cwd))});
  },
  async links(b){hub.edit(b)},
  async more(b){hub.more(b.id)},
  async drop(b){hub.drop(b.id)},
  async stopall(){hub.stopAll()},
  async answer(b){hub.answer(b.id,b.rid,{allow:b.allow===true,grant:b.grant===true,answers:b.answers&&typeof b.answers==='object'?b.answers:null,message:typeof b.message==='string'?b.message.slice(0,2000):''})},
  async stop(b){hub.stop(b.id)},
  // Window layout: which chats are shown where.
  async view(b){const s=JSON.stringify(b);if(s.length>50000)fail('TOOBIG');fs.mkdirSync(DATA,{recursive:true});fs.writeFileSync(VIEW,s)},
  // Folder names for the folder picker of a new chat.
  async dirs(b,w){
    const d=dir(b.path?String(b.path).trim():os.homedir())||fail('NODIR'),up=P.dirname(d);
    w({t:'dirs',path:P.resolve(d),up:up===d?null:up,dirs:ls(d).filter(e=>e.isDirectory()&&!/^[.$]/.test(e.name)).map(e=>({name:e.name,path:P.join(d,e.name)})).sort((x,y)=>x.name.localeCompare(y.name)).slice(0,500)});
  },
  // Reads one public file and sends nothing about the user. Runs at the start (can be turned off) and when the user presses the button.
  async update(b,w){const v=await up.latest(LATEST);w({t:'update',latest:v,newer:up.newer(v,VERSION),can:up.installed()})},
  // Installs only when the user asks for it.
  async upgrade(){if(!up.installed())fail('SOURCE');if(!['','fail'].includes(news.st))return;upgrade()},
  async upstop(){if(['get','wait'].includes(news.st))cancel=true},
  async github(){await openUrl('https://github.com/'+REPO)}
};

const good=t=>typeof t==='string'&&t.length===TOK.length&&timingSafeEqual(Buffer.from(t),Buffer.from(TOK));
const TYPES={'.js':'text/javascript','.css':'text/css','.png':'image/png'},ASSETS=['/app.js','/small.js','/style.css','/icon.png','/lib/marked.min.js','/lib/purify.min.js'];
const bye=()=>{chat.killAll();hub.flush();setTimeout(()=>process.exit(),600)};
const views=new Set(),smalls=new Set(),out=(V,m)=>{const l=`data: ${JSON.stringify(m)}\n\n`;for(const v of V)v.write(l)},send=()=>out(views,{t:'plan',items:plan.list()});
const home=()=>`http://127.0.0.1:${srv.address().port}/?t=${TOK}`,inUse=()=>chat.running().length>0||views.size>0;
const emit=m=>{out(views,m);if(m.t==='ask'&&!views.size&&settings().notify)notice({kind:'ask',sid:m.sid,q:m.tool==='AskUserQuestion'});if(m.t==='unask')notices=notices.filter(n=>!(n.kind==='ask'&&n.sid===m.sid))};

// ---- while the window is closed ----
// Then a small window of our own tells the user what a page would have shown: it looks the same on every system, and its buttons lead back to the chat.
let notices=[],opening=0,left=0;
const nameFor=id=>hub.nameOf(id)||(id?ls(PROJECTS).map(p=>P.join(PROJECTS,p.name,id+'.jsonl')).filter(f=>fs.existsSync(f)).map(f=>{let n='';for(const l of fs.readFileSync(f,'utf8').split('\n'))if(/"type":"(ai|custom)-title"/.test(l))try{const d=JSON.parse(l);n=d.customTitle||(n&&!d.aiTitle?n:d.aiTitle||n)}catch{}return n})[0]:'')||'';
const smallState=()=>({t:'notices',items:notices,running:chat.running().map(c=>({sid:c.id,name:nameFor(c.id),ask:c.asks.size>0}))});
function notice(n){
  if(n.sid)notices=notices.filter(x=>!(x.kind===n.kind&&x.sid===n.sid&&n.kind!=='remind'));
  notices.push({id:randomBytes(6).toString('hex'),ts:Date.now(),name:nameFor(n.sid),...n});if(notices.length>20)notices.shift();
  if(smalls.size)out(smalls,{...smallState(),ring:true});
  else if(Date.now()-opening>6000){opening=Date.now();openWindow(home().replace('/?','/small?'),DATA,{w:440,h:340,small:true}).catch(e=>console.error(e.message))}
}
const over=(sid,err)=>{out(views,{t:'over',sid,err});if(!views.size&&settings().doneNotify)notice({kind:'done',sid,err})};
async function task(x){
  const cwd=x.sid?hub.cwdOf(x.sid)||x.cwd:x.cwd;if(!dir(cwd))fail('NOCWD');
  if(x.sid&&(chat.busy(x.sid)||liveIds(chat.pids()).includes(x.sid)))fail('BUSY');
  const id=x.sid||randomUUID();if(!x.sid)hub.known.set(id,{proj:'',cwd,name:x.text.slice(0,60)});
  await hub.userTurn({id,cwd,text:x.text,fresh:!x.sid,mode:x.mode});
}
// ---- update ----
let news={st:''},installing=false,cancel=false;const tell=(st,e)=>out(views,{t:'upd',...news={st,e}}),nap=ms=>new Promise(r=>setTimeout(r,ms));
async function upgrade(){
  cancel=false;
  try{
    tell('get');const n=await up.download(TARBALL,VERSION);
    // Never in the middle of a reply. If the window is closed meanwhile, nothing is installed.
    for(let gone=0;!cancel&&hub.busy();){if(news.st!=='wait')tell('wait');await nap(300);gone=views.size?0:gone+1;if(gone>15)cancel=true}
    if(cancel)return tell('');
    installing=true;tell('put');await up.install(n);
  }catch(e){installing=false;const c=/^[A-Z]+$/.test(e.message);if(!c)console.error(e.message);return tell('fail',c?e.message:'INSTALL')}
  tell('new');hub.flush();await nap(600);clearInterval(beat);
  srv.close();srv.closeAllConnections();await nap(200);await up.relaunch().catch(()=>{});setTimeout(()=>process.exit(),200);
}
async function tick(){
  if(installing)return;
  const L=plan.due();if(L.length)send();
  for(const x of L){
    if(x.kind==='remind'){if(views.size)out(views,{t:'remind',item:x});else notice({kind:'remind',sid:x.sid,text:x.text,at:x.at});continue}
    let e=x.late?'LATE':'';
    // Started without the page: the project folder of the chat is not known yet.
    if(!e&&x.sid&&!hub.cwdOf(x.sid))await ops.scan({},()=>{});
    if(!e)try{await task(x)}catch(z){e=z.message;plan.again(x,e==='BUSY')}
    if(e){if(e!=='BUSY'){if(views.size)out(views,{t:'missed',item:x,e});else notice({kind:'missed',sid:x.sid,text:x.text,pid:x.id,e})}send()}
  }
}
let ticking=false,calm=Date.now()+(DUE?12000:60000);
const beat=setInterval(async()=>{
  if(ticking)return;ticking=true;try{await tick()}catch(e){console.error(e.message)}ticking=false;
  if(installing||views.size||smalls.size||hub.busy()||Date.now()-opening<15000)calm=Math.max(calm,Date.now()+(installing||views.size||hub.busy()?8000:3000));
  if(Date.now()>calm){clearInterval(beat);bye()}
},process.env.OY_TEST?300:1000);
const srv=http.createServer(async(q,r)=>{
  const host='127.0.0.1:'+srv.address().port,no=(c,m)=>{r.writeHead(c,{'content-type':'text/plain; charset=utf-8'});r.end(m)};
  let u;try{u=new URL(q.url,'http://x')}catch{return no(400,'')}
  if(q.headers.host!==host)return no(403,'DENIED');
  if(q.method==='GET'){
    // A picture of the user's own is only shown to our own pages.
    if(u.pathname==='/icon.png'&&good(u.searchParams.get('t'))){const i=icon.own();if(i){r.writeHead(200,{'content-type':'image/png','cache-control':'no-store'});return r.end(fs.readFileSync(i.file))}}
    if(ASSETS.includes(u.pathname)){r.writeHead(200,{'content-type':TYPES[P.extname(u.pathname)]+(u.pathname.endsWith('png')?'':'; charset=utf-8'),'cache-control':'no-store'});return r.end(fs.readFileSync(P.join(PUB,u.pathname)))}
    if(!good(u.searchParams.get('t')))return no(403,'DENIED');
    if(u.pathname==='/events'){
      r.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-store'});
      if(u.searchParams.get('small')){smalls.add(r);r.write(`data: ${JSON.stringify({...smallState(),ring:notices.some(n=>n.kind!=='leave')})}\n\n`);return q.on('close',()=>{smalls.delete(r);opening=0;if(!smalls.size)notices=[]})}
      left=0;calm=Date.now()+8000;notices=[];out(smalls,{t:'close'});r.write(`retry: 700\ndata: ${JSON.stringify({t:'hello',version:VERSION,upd:news,state:hub.state(),plan:plan.list(),runs:chat.running().map(c=>({sid:c.id,log:c.log}))})}\n\n`);views.add(r);
      return q.on('close',()=>{
        views.delete(r);if(views.size)return;const me=left=Date.now()+Math.random();
        // A reload closes and opens within a moment. After that the window is really gone: say what still runs.
        setTimeout(()=>{
          if(left!==me||views.size||!hub.busy())return;const w=chat.running().filter(c=>c.asks.size);
          if(w.length&&settings().notify)for(const c of w)notice({kind:'ask',sid:c.id});
          if(settings().leave)notice({kind:'leave'});
        },1500);
      });
    }
    const small=u.pathname==='/small';if(u.pathname!=='/'&&!small)return no(404,'');
    const s=settings(),boot=JSON.stringify(small?{set:s}:{set:s,view:json(VIEW,null),version:VERSION,mail:MAIL,had:HAD}).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
    r.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer','x-frame-options':'DENY','x-content-type-options':'nosniff','content-security-policy':"default-src 'none';script-src 'self';style-src 'self' 'unsafe-inline';img-src 'self' data:;connect-src 'self';base-uri 'none';form-action 'none'"});
    return r.end(fs.readFileSync(P.join(PUB,small?'small.html':'index.html'),'utf8').replace('/icon.png',()=>`/icon.png?t=${TOK}&v=${icon.own()?.v||''}`).replace('<html',()=>`<html data-theme="${s.theme}" data-boot="${boot}" style="--c:${s.color}"`));
  }
  if(u.pathname==='/mcp'){ // Claude Code calls this with a key that lives as long as one turn
    if(q.method!=='POST'||q.headers.origin)return no(405,'');
    let b='';for await(const c of q.setEncoding('utf8')){b+=c;if(b.length>2e6)return no(413,'')}
    let a;try{a=hub.mcp(String(q.headers['x-key']),JSON.parse(b))}catch{return no(400,'')}
    if(a===null)return no(403,'');if(a===undefined){r.writeHead(202);return r.end()}
    r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify(a));
  }
  const op=u.pathname.slice(1);
  if(q.method!=='POST'||!(Object.hasOwn(ops,op)||op==='upload')||!good(q.headers['x-token'])||(q.headers.origin&&q.headers.origin!=='http://'+host))return no(403,'DENIED');
  if(op==='upload'){ // the file itself is the body
    try{const f=await files.keep(u.searchParams.get('id'),u.searchParams.get('name')||'',q);r.writeHead(200,{'content-type':'application/json'});return r.end(JSON.stringify({path:f}))}catch(e){r.setHeader('connection','close');return no(400,/^[A-Z]+$/.test(e.message)?e.message:'COPY')}
  }
  const w=o=>{if(!r.writableEnded&&!r.destroyed)r.write(JSON.stringify(o)+'\n')};
  try{
    let b='';const max=op==='chat'?4e7:2e6;for await(const c of q.setEncoding('utf8')){b+=c;if(b.length>max)fail('TOOBIG')}
    await ops[op](JSON.parse(b),w);r.end();
  }catch(e){if(r.headersSent){w({t:'fail',m:e.message});r.end()}else no(400,e.message)}
});
// Tells the page when a session is opened or closed in a terminal.
let lastLive='';setInterval(()=>{if(!views.size)return;const ids=liveIds(chat.pids()).sort(),k=ids.join();if(k!==lastLive){lastLive=k;emit({t:'live',ids})}},2500).unref();

const show=url=>DUE||UPDATED?null:openWindow(url,DATA,json(VIEW,{})?.win).catch(e=>{console.error(e.message);process.exit(1)});
// One server for all windows, so that two of them never overwrite each other's folders.
// The lock covers two starts at the same moment, such as an impatient second double-click.
const LOCK=P.join(DATA,'start.lock'),address=o=>o&&Number.isInteger(o.port)&&/^[0-9a-f]{48}$/.test(o.key)?`http://127.0.0.1:${o.port}/?t=${o.key}`:null;
const ask=(o,op)=>fetch(`http://127.0.0.1:${o.port}/${op}`,{method:'POST',headers:{'x-token':o.key},body:'{}',signal:AbortSignal.timeout(2000)}).then(r=>r.ok,()=>false);
// An older version that is still working in the background gives way once it has nothing left to do.
const retire=async()=>{const o=json(RUN,null);if(!o||o.version===VERSION||DUE||!await ask(o,'quit'))return false;for(let i=0;i<30&&await alive();i++)await new Promise(r=>setTimeout(r,150));return true};
const alive=async()=>{const url=address(json(RUN,null));return url&&await fetch(url,{signal:AbortSignal.timeout(1500)}).then(r=>r.ok,()=>false)?url:null};
// For the uninstaller: ends the background part, whatever it does, and takes our entry out of the system's scheduler.
if(process.argv.includes('--quit')){const o=json(RUN,null);if(address(o)&&await alive()){await ask(o,'halt');for(let i=0;i<30&&await alive();i++)await new Promise(r=>setTimeout(r,150))}await plan.disarm();process.exit()}
fs.mkdirSync(DATA,{recursive:true});
for(;;){
  const url=await alive();if(url&&!await retire()){await show(url);process.exit()}
  try{fs.closeSync(fs.openSync(LOCK,'wx'));break}catch(e){if(e.code!=='EEXIST'&&e.code!=='EPERM')throw e}
  try{if(Date.now()-fs.statSync(LOCK).mtimeMs>8000)fs.rmSync(LOCK,{force:true})}catch{} // left by a start that failed
  await new Promise(r=>setTimeout(r,150));
}
{const url=await alive();if(url){fs.rmSync(LOCK,{force:true});await show(url);process.exit()}}
const old=json(RUN,null);
// The same port as last time if it is free: the browser remembers the permission for notifications per address.
const listen=()=>srv.listen(address(old)?old.port:0,'127.0.0.1');let tries=UPDATED?20:0;
const taken=()=>{if(tries-->0)return setTimeout(listen,250);srv.off('error',taken);srv.listen(0,'127.0.0.1')};srv.on('error',taken);
srv.on('listening',()=>{
  srv.off('error',taken);  const port=srv.address().port;hub.init({emit,settings,port,over});plan.arm();setTimeout(()=>{try{files.tidy()}catch{}},5000).unref();
  fs.writeFileSync(RUN,JSON.stringify({port,key:TOK,version:VERSION}),{mode:0o600});fs.rmSync(LOCK,{force:true});
  show(`http://127.0.0.1:${port}/?t=${TOK}`);
});
listen();
