// Updating from inside the app: download, check, install, and put the old version back if anything goes wrong.
import fs from 'fs';import P from 'path';import zlib from 'zlib';import {spawn} from 'child_process';import {DATA} from './paths.mjs';import {APP,childEnv,start} from './platform.mjs';
const WIN=process.platform==='win32',HERE=P.join(import.meta.dirname,'..'),DIR=P.join(DATA,'update'),PARTS=['src','public','assets','package.json','LICENSE'];
const fail=c=>{throw new Error(c)},real=d=>{try{return fs.realpathSync.native(d)}catch{return''}},versionOf=d=>{try{return JSON.parse(fs.readFileSync(P.join(d,'package.json'),'utf8')).version}catch{return''}};
export const VER=/^\d{1,4}\.\d{1,4}\.\d{1,4}$/,newer=(a,b)=>{const n=x=>x.split('.').reduce((s,y)=>s*10000+ +y,0);return n(a)>n(b)};
// A copy that runs from its source folder is not touched.
export const installed=()=>!!real(APP)&&real(APP)===real(HERE);
export async function latest(url){
  let r;try{r=await fetch(url,{signal:AbortSignal.timeout(10000),cache:'no-store'})}catch{fail('OFFLINE')}
  if(r.status===404)fail('NOTYET');if(!r.ok)fail('OFFLINE');
  const v=String((await r.json().catch(()=>({}))).version||'');return VER.test(v)?v:fail('OFFLINE');
}
// Unpacks only the files the app is made of; any other name in the archive is left out.
const OWN=/^(?:(?:src|public|assets)(?:\/[\w-][\w.-]*)+|package\.json|LICENSE|install\.(?:ps1|sh|cmd))$/;
export function unpack(gz,dir){
  const b=zlib.gunzipSync(gz,{maxOutputLength:1e8}),str=(o,n)=>{const s=b.subarray(o,o+n),z=s.indexOf(0);return s.subarray(0,z<0?n:z).toString('utf8')};
  for(let o=0;o+512<=b.length&&b[o];){
    const size=parseInt(str(o+124,12).trim()||'0',8),pre=str(o+345,155),name=((pre?pre+'/':'')+str(o,100)).split('/').slice(1).join('/'),kind=b[o+156];o+=512;
    if(!(size>=0)||o+size>b.length)fail('BADFILE');
    if((kind===48||kind===0)&&OWN.test(name)){const f=P.join(dir,name);fs.mkdirSync(P.dirname(f),{recursive:true});fs.writeFileSync(f,b.subarray(o,o+size))}
    o+=Math.ceil(size/512)*512;
  }
}
const run=(cmd,args,o={})=>new Promise(ok=>{let t='';const env=childEnv();for(const k of Object.keys(env))if(/^PSModulePath$/i.test(k))delete env[k]; // a path of PowerShell 7 confuses Windows PowerShell
  const p=spawn(cmd,args,{windowsHide:true,stdio:['ignore','pipe','pipe'],env,...o}),k=setTimeout(()=>p.kill(),o.ms||300000);for(const s of[p.stdout,p.stderr])s.on('data',x=>t+=x);p.on('error',e=>{clearTimeout(k);ok({code:1,t:e.message})});p.on('close',code=>{clearTimeout(k);ok({code,t})})});
const wipe=d=>fs.rmSync(d,{recursive:true,force:true,maxRetries:10,retryDelay:200});
// Returns the folder of the new version once it is complete and has been seen to start.
export async function download(url,now){
  wipe(DIR);const dir=P.join(DIR,'new');fs.mkdirSync(dir,{recursive:true});
  let r,b;try{r=await fetch(url,{signal:AbortSignal.timeout(120000)});b=Buffer.from(await r.arrayBuffer())}catch{fail('OFFLINE')}
  if(!r.ok)fail('OFFLINE');if(b.length>3e7)fail('BADFILE');
  try{unpack(b,dir)}catch{fail('BADFILE')}
  const v=versionOf(dir);if(!VER.test(v)||!newer(v,now)||[...PARTS,WIN?'install.ps1':'install.sh'].some(f=>!fs.existsSync(P.join(dir,f))))fail('BADFILE');
  const t=await run(process.execPath,[P.join(dir,'src/server.mjs'),'--version'],{ms:20000});if(t.code||t.t.trim()!==v)fail('BADFILE');
  return{dir,v};
}
export async function install({dir,v}){
  const old=P.join(DIR,'old');for(const f of PARTS)if(fs.existsSync(P.join(APP,f)))fs.cpSync(P.join(APP,f),P.join(old,f),{recursive:true});
  const r=WIN?await run(P.join(process.env.SystemRoot||'C:\\Windows','System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',P.join(dir,'install.ps1'),'-NoPause']):await run('/bin/sh',[P.join(dir,'install.sh')]);
  try{fs.writeFileSync(P.join(DATA,'update.log'),`${new Date().toISOString()} ${v} exit ${r.code}\n${r.t}`)}catch{}
  const t=r.code?null:await run(process.execPath,[P.join(APP,'src/server.mjs'),'--version'],{ms:20000});
  if(t&&!t.code&&t.t.trim()===v){try{wipe(DIR)}catch{}return}
  for(const f of PARTS){wipe(P.join(APP,f));if(fs.existsSync(P.join(old,f)))fs.cpSync(P.join(old,f),P.join(APP,f),{recursive:true})}
  fail('INSTALL');
}
// Without a console window, and without opening a second window of the app. (conhost --headless, as in the shortcut, starts nothing when its output is ignored.)
export const relaunch=()=>start(process.execPath,[P.join(APP,'src/server.mjs'),'--updated'],{windowsHide:true});
