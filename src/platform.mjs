// Everything that differs between Windows, macOS and Linux.
import fs from 'fs';import P from 'path';import os from 'os';import {spawn} from 'child_process';
const WIN=process.platform==='win32',MAC=process.platform==='darwin',HOME=os.homedir();
// An app started from an icon gets a short PATH, so the usual install folders are added.
export const PATHS=[...new Set([...(process.env.PATH||'').split(P.delimiter),P.dirname(process.execPath),P.join(HOME,'.local/bin'),...(WIN?[]:[P.join(HOME,'.claude/local'),P.join(HOME,'.npm-global/bin'),'/opt/homebrew/bin','/usr/local/bin','/usr/bin','/bin','/snap/bin'])].filter(Boolean))];
export const childEnv=()=>({...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(CLAUDECODE|CLAUDE_CODE_(ENTRYPOINT|EXECPATH|\w*SESSION\w*)|PATH)$/i.test(k))),PATH:PATHS.join(P.delimiter)});
export const which=(...names)=>{for(const n of names)for(const d of PATHS){const f=P.join(d,n);try{fs.accessSync(f,fs.constants.X_OK);if(fs.statSync(f).isFile())return f}catch{}}return null};
export const start=(cmd,args,o={})=>new Promise((ok,no)=>{const p=spawn(cmd,args,{detached:true,stdio:'ignore',env:childEnv(),...o});p.on('error',no);p.on('spawn',()=>{p.unref();ok()})});
const run=(cmd,args,o={})=>new Promise((ok,no)=>{const p=spawn(cmd,args,{windowsHide:true,stdio:'ignore',env:childEnv(),...o});p.on('error',no);p.on('close',ok)});

// Where the installers put the app.
export const APP=WIN?P.join(process.env.LOCALAPPDATA||HOME,'Programs/OturumYoneticisi'):MAC?P.join(HOME,'Library/Application Support/OturumYoneticisi/app'):P.join(process.env.XDG_DATA_HOME||P.join(HOME,'.local/share'),'oturum-yoneticisi');
export const claudeBin=()=>process.env.OY_CLAUDE||(WIN?which('claude.exe','claude.cmd'):which('claude'));
// Does this version of Claude Code know an option? Unknown ones would stop every message.
let help;export const supports=o=>(help||=new Promise(ok=>{
  const b=claudeBin();if(!b)return ok('');const cmd=b.endsWith('.cmd'),js=b.endsWith('.mjs');let t='';
  const p=spawn(js?process.execPath:cmd?`"${b}"`:b,js?[b,'--help']:['--help'],{env:childEnv(),windowsHide:true,shell:cmd,stdio:['ignore','pipe','ignore']}),k=setTimeout(()=>p.kill(),15000);
  p.stdout.on('data',x=>t+=x);p.on('error',()=>ok(''));p.on('close',()=>{clearTimeout(k);ok(t)});
})).then(t=>!t||t.includes(o));
export function killTree(p){
  if(p.exitCode!==null||p.signalCode)return;
  if(WIN)spawn('taskkill',['/PID',String(p.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'}).on('error',()=>p.kill());
  else try{process.kill(-p.pid,'SIGKILL')}catch{p.kill('SIGKILL')}
}
export const GROUP=!WIN; // on macOS and Linux a chat runs in its own process group, so that killTree gets its children too

const PS=`$ErrorActionPreference='Stop';$ProgressPreference='SilentlyContinue'
if(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\BitBucket\\Volume\\*' -EA 0|?{$_.NukeOnDelete -eq 1}){exit 3}
Add-Type -AssemblyName Microsoft.VisualBasic
$a=ConvertFrom-Json $env:OY_PATHS
# Network drives and USB sticks have no Recycle Bin: Windows would delete for good.
foreach($p in $a){$r=[IO.Path]::GetPathRoot($p);if($r.StartsWith('\\\\') -or ([IO.DriveInfo]$r).DriveType -ne 'Fixed'){exit 4}}
foreach($p in $a){if(Test-Path -LiteralPath $p -PathType Container){[Microsoft.VisualBasic.FileIO.FileSystem]::DeleteDirectory($p,'OnlyErrorDialogs','SendToRecycleBin')}else{[Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($p,'OnlyErrorDialogs','SendToRecycleBin')}}`;
// The trash of the freedesktop.org standard, which every Linux desktop shows.
export const linuxTrash=()=>P.join(process.env.XDG_DATA_HOME||P.join(HOME,'.local/share'),'Trash');
function linuxRecycle(L){
  const T=linuxTrash();for(const d of['files','info'])fs.mkdirSync(P.join(T,d),{recursive:true,mode:0o700});
  const pad=n=>String(n).padStart(2,'0'),t=new Date(),when=`${t.getFullYear()}-${pad(t.getMonth()+1)}-${pad(t.getDate())}T${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}`;
  for(const f of L){
    const b=P.basename(f);let n=b,i=1,info;
    for(;;){info=P.join(T,'info',n+'.trashinfo');try{if(fs.existsSync(P.join(T,'files',n)))throw{code:'EEXIST'};fs.writeFileSync(info,`[Trash Info]\nPath=${f.split('/').map(encodeURIComponent).join('/')}\nDeletionDate=${when}\n`,{flag:'wx',mode:0o600});break}catch(e){if(e.code!=='EEXIST')throw e;n=`${b}.${++i}`}}
    try{fs.renameSync(f,P.join(T,'files',n))}catch(e){fs.rmSync(info,{force:true});throw e}
  }
}
export async function recycle(L){
  let code=0;
  if(WIN)code=await run('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(PS,'utf16le').toString('base64')],{env:{...process.env,OY_PATHS:JSON.stringify(L)}});
  else if(MAC)code=fs.existsSync('/usr/bin/trash')?await run('/usr/bin/trash',L):await run('/usr/bin/osascript',['-e','on run argv','-e','repeat with p in argv','-e','tell application "Finder" to delete (POSIX file p as alias)','-e','end repeat','-e','end run',...L]);
  else try{linuxRecycle(L)}catch{code=await run('gio',['trash','--',...L]).catch(()=>1)}
  if(WIN&&code===3)throw new Error('BINOFF');if(WIN&&code===4)throw new Error('NOBIN');
  if(code||L.some(x=>fs.existsSync(x)))throw new Error('TRASH');
}

const sh=s=>`'${s.replace(/'/g,`'\\''`)}'`;
export async function terminal(cwd,id,data){
  if(WIN){
    const a=['claude','--resume',id],wt=P.join(process.env.LOCALAPPDATA||'','Microsoft/WindowsApps/wt.exe');
    try{if(cwd.includes(';'))throw 0;return await start(wt,['-w','0','new-tab','-d',cwd,...a])}catch{return start('cmd.exe',['/c','start','','cmd','/k',...a],{cwd,windowsHide:true})}
  }
  const bin=claudeBin();if(!bin)throw new Error('NOCLAUDE');
  if(MAC){const f=P.join(data,'resume.command');fs.mkdirSync(data,{recursive:true});fs.writeFileSync(f,`#!/bin/sh\ncd ${sh(cwd)} && exec ${sh(bin)} --resume ${id}\n`,{mode:0o700});fs.chmodSync(f,0o700);return start('/usr/bin/open',[f])}
  const a=[bin,'--resume',id];
  for(const [n,x] of [['gnome-terminal',['--tab','--working-directory='+cwd,'--',...a]],['konsole',['--new-tab','--workdir',cwd,'-e',...a]],['xfce4-terminal',['--tab','--working-directory='+cwd,'-x',...a]],['kitty',['-d',cwd,...a]],['alacritty',['--working-directory',cwd,'-e',...a]],['x-terminal-emulator',['-e',...a]],['xterm',['-e',...a]]]){const f=which(n);if(f)return start(f,x,{cwd})}
  throw new Error('NOTERM');
}
export const reveal=f=>WIN?start('explorer.exe',[`/select,"${f}"`],{windowsVerbatimArguments:true}):MAC?start('/usr/bin/open',['-R',f]):start('xdg-open',[P.dirname(f)]);

export function browser(){
  if(process.env.OY_BROWSER)return process.env.OY_BROWSER;
  if(WIN){const r=[process.env['ProgramFiles(x86)'],process.env.ProgramFiles,process.env.LOCALAPPDATA].filter(Boolean);return['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe'].flatMap(x=>r.map(d=>P.join(d,x))).find(x=>fs.existsSync(x))}
  if(MAC)return['Google Chrome','Microsoft Edge','Brave Browser','Chromium'].flatMap(n=>['/Applications',P.join(HOME,'Applications')].map(d=>`${d}/${n}.app/Contents/MacOS/${n}`)).find(x=>fs.existsSync(x));
  return which('google-chrome','google-chrome-stable','microsoft-edge','microsoft-edge-stable','chromium','chromium-browser','brave-browser');
}
// An address in the user's own default browser.
export const openUrl=u=>process.env.OY_TEST?console.log('open '+u):WIN?start('rundll32.exe',['url.dll,FileProtocolHandler',u]):start(MAC?'/usr/bin/open':'xdg-open',[u]);
export async function openWindow(url,data,win){
  if(process.env.OY_TEST)return console.log(url);
  const b=browser();
  if(b)return start(b,['--app='+url,'--user-data-dir='+data,...(win&&!win.max?[`--window-size=${win.w},${win.h}`]:['--start-maximized']),'--autoplay-policy=no-user-gesture-required','--no-first-run','--no-default-browser-check','--disable-sync']);
  if(WIN)throw new Error('Microsoft Edge or Google Chrome is needed.');
  return start(MAC?'/usr/bin/open':'xdg-open',[url]); // Safari, Firefox: an ordinary tab
}
