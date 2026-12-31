// Reminders and scheduled tasks. A reminder only tells the user something; a task sends a message to Claude.
// The system's own scheduler starts the app when the next one is due, so that they also work while it is closed.
// Nothing but the app's own path is handed to that scheduler: texts stay in plan.json.
import fs from 'fs';import P from 'path';import os from 'os';import {spawn} from 'child_process';import {randomBytes} from 'crypto';
import {DATA,UUID} from './paths.mjs';import {MODES} from './chat.mjs';
const FILE=P.join(DATA,'plan.json'),SERVER=P.join(import.meta.dirname,'server.mjs'),LATE=6e5; // older than ten minutes counts as missed
export const REPEAT=['once','day','work','week'];
let items=[];try{items=JSON.parse(fs.readFileSync(FILE,'utf8')).filter(x=>x&&Number.isFinite(x.at))}catch{}
export const list=()=>items;

// The next time after `now`, at the same time of day (also across a change to summer time).
export function next(at,rep,now=Date.now()){
  if(rep==='once')return 0;const d=new Date(at),step=rep==='week'?7:1;
  if(now-at>8*864e5){const n=new Date(now),k=Math.floor((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()))/864e5);d.setDate(d.getDate()+Math.floor((k-1)/step)*step)}
  do d.setDate(d.getDate()+step);while(d<=now||(rep==='work'&&[0,6].includes(d.getDay())));
  return+d;
}
function save(){fs.mkdirSync(DATA,{recursive:true});fs.writeFileSync(FILE+'.tmp',JSON.stringify(items,null,1));try{fs.renameSync(FILE+'.tmp',FILE)}catch{fs.copyFileSync(FILE+'.tmp',FILE)}arm()}
export function set(b){
  const text=String(b.text||'').trim().slice(0,b.kind==='task'?20000:500),at=Math.round(+b.at);
  if(!text)throw new Error('EMPTY');if(!Number.isFinite(at)||at<Date.now()-6e4||at>Date.now()+4e11)throw new Error('BADTIME');
  const kind=b.kind==='task'?'task':'remind',sid=UUID.test(b.sid)?b.sid:null,cwd=kind==='task'&&!sid&&typeof b.cwd==='string'?b.cwd:null;
  if(kind==='task'&&!sid&&!(cwd&&P.isAbsolute(cwd)&&fs.existsSync(cwd)))throw new Error('NODIR');
  const old=items.find(x=>x.id===b.id),o={id:old?.id||randomBytes(6).toString('hex'),kind,text,at,rep:REPEAT.includes(b.rep)?b.rep:'once',sid,cwd,mode:MODES.includes(b.mode)?b.mode:null,off:false};
  if(old)Object.assign(old,o,{missed:0});else{if(items.length>=200)throw new Error('TOOBIG');items.push(o)}save();return o;
}
export function del(id){items=items.filter(x=>x.id!==id);save()}
export function forget(sid){if(items.some(x=>x.sid===sid)){items=items.filter(x=>!(x.sid===sid&&x.kind==='task'));for(const x of items)if(x.sid===sid)x.sid=null;save()}}
export const missed=(id,v)=>{const x=items.find(x=>x.id===id);if(x){x.missed=v;if(!v&&!x.at)items=items.filter(y=>y!==x);save()}return x};
// A task whose chat was busy is tried again a little later; one that could not start stays on the list as missed.
export function again(x,busy){
  let y=items.find(i=>i.id===x.id);const {late,...o}=x;if(!y)items.push(y={...o,at:0});
  if(busy){const t=Date.now()+3e5;if(!y.at||t<y.at){y.base=x.base||x.at;y.at=t}}else y.missed=x.at;
  save();
}
// Takes what is due off the list and gives it back; `late` marks a task that should have run long ago.
export function due(now=Date.now()){
  const L=items.filter(x=>x.at&&x.at<=now);if(!L.length)return[];
  const out=L.map(x=>({...x,late:now-x.at>LATE}));
  for(const x of L){const late=now-x.at>LATE&&x.kind==='task';if(late)x.missed=x.at;x.at=next(x.base||x.at,x.rep,now);delete x.base;if(!x.at&&!late)items=items.filter(y=>y!==x)}
  save();return out;
}

// ---- the system's scheduler: one entry, for the next time ----
const NAME=process.env.OY_TASK||'Oturum Yoneticisi',MAC='local.oturum-yoneticisi.due',HOME=os.homedir();
const quiet=(c,a)=>new Promise(ok=>{const p=spawn(c,a,{windowsHide:true,stdio:'ignore'});p.on('error',()=>ok(-1));p.on('close',ok)});
const xml=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),pad=n=>String(n).padStart(2,'0');
const stamp=t=>{const d=new Date(t);return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`};
export const winTask=t=>`<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task"><RegistrationInfo><Description>Reminders and scheduled tasks of the Session Manager app</Description></RegistrationInfo>
<Triggers><TimeTrigger><StartBoundary>${stamp(t)}</StartBoundary><Enabled>true</Enabled></TimeTrigger></Triggers>
<Settings><MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy><DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries><StopIfGoingOnBatteries>false</StopIfGoingOnBatteries><StartWhenAvailable>true</StartWhenAvailable><ExecutionTimeLimit>PT0S</ExecutionTimeLimit></Settings>
<Actions><Exec><Command>${xml(P.join(process.env.SystemRoot||'C:\\Windows','System32','conhost.exe'))}</Command><Arguments>${xml(`--headless "${process.execPath}" "${SERVER}" --due`)}</Arguments></Exec></Actions></Task>`;
export const macTask=t=>{const d=new Date(t);return`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict><key>Label</key><string>${MAC}</string><key>ProgramArguments</key><array><string>${xml(process.execPath)}</string><string>${xml(SERVER)}</string><string>--due</string></array><key>RunAtLoad</key><true/><key>StartCalendarInterval</key><dict><key>Month</key><integer>${d.getMonth()+1}</integer><key>Day</key><integer>${d.getDate()}</integer><key>Hour</key><integer>${d.getHours()}</integer><key>Minute</key><integer>${d.getMinutes()}</integer></dict></dict></plist>\n`};
const unit=s=>s.replace(/[\\"]/g,'\\$&').replace(/%/g,'%%').replace(/\$/g,'$$$$');
async function register(t){
  if(process.env.OY_TEST&&!process.env.OY_TASK){fs.writeFileSync(P.join(DATA,'timer.txt'),t?stamp(t):'');return}
  if(process.platform==='win32'){
    const run=P.join(process.env.SystemRoot||'C:\\Windows','System32','schtasks.exe');
    if(!t)return void await quiet(run,['/Delete','/TN',NAME,'/F']);
    const f=P.join(DATA,'timer.xml');fs.writeFileSync(f,'\ufeff'+winTask(t),'utf16le');const c=await quiet(run,['/Create','/TN',NAME,'/XML',f,'/F']);fs.rmSync(f,{force:true});if(c)console.error('Could not set the system timer: '+c);
  }else if(process.platform==='darwin'){
    const f=P.join(HOME,'Library/LaunchAgents',MAC+'.plist'),dom='gui/'+process.getuid();await quiet('launchctl',['bootout',dom+'/'+MAC]);
    if(!t)return fs.rmSync(f,{force:true});fs.mkdirSync(P.dirname(f),{recursive:true});fs.writeFileSync(f,macTask(t));await quiet('launchctl',['bootstrap',dom,f]);
  }else{
    const d=P.join(process.env.XDG_CONFIG_HOME||P.join(HOME,'.config'),'systemd/user'),n='oturum-yoneticisi-due';
    if(!t){await quiet('systemctl',['--user','disable','--now',n+'.timer']);for(const x of['.timer','.service'])fs.rmSync(P.join(d,n+x),{force:true});return void await quiet('systemctl',['--user','daemon-reload'])}
    fs.mkdirSync(d,{recursive:true});fs.writeFileSync(P.join(d,n+'.service'),`[Unit]\nDescription=Session Manager reminders\n[Service]\nExecStart="${unit(process.execPath)}" "${unit(SERVER)}" --due\n`);
    fs.writeFileSync(P.join(d,n+'.timer'),`[Unit]\nDescription=Session Manager reminders\n[Timer]\nOnCalendar=${stamp(t).replace('T',' ')}\nPersistent=true\n[Install]\nWantedBy=timers.target\n`);
    await quiet('systemctl',['--user','daemon-reload']);await quiet('systemctl',['--user','enable',n+'.timer']);await quiet('systemctl',['--user','restart',n+'.timer']);
  }
}
let armed=items.length?-1:0,chain=Promise.resolve();
export function arm(){const t=items.reduce((a,x)=>x.at&&(!a||x.at<a)?x.at:a,0);if(t===armed)return chain;armed=t;return chain=chain.then(()=>register(t)).catch(e=>console.error(e.message))}
export const disarm=()=>chain=chain.then(()=>register(0)).catch(()=>{});
