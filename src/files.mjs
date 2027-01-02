// Files that the user drops on a chat. A browser never tells a page where a file lies, so the file is looked up
// by its name, size and date; where that is not certain, the app keeps a copy that Claude can read.
import fs from 'fs';import P from 'path';import os from 'os';import {spawn} from 'child_process';import {randomBytes} from 'crypto';
import {DATA,PROJECTS,UUID,ls} from './paths.mjs';
const WIN=process.platform==='win32',KEEP=P.join(DATA,'files'),MAX=300e6,HOME=os.homedir();
export const folder=id=>P.join(KEEP,id);
// The open Explorer windows: a file is dragged out of one of them, and is selected there.
const PS=`[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false);$sel=@();$open=@();$pl=@('Desktop','MyDocuments','MyPictures'|%{[Environment]::GetFolderPath($_)})
try{$s=New-Object -ComObject Shell.Application;$pl+=$s.Namespace('shell:Downloads').Self.Path
foreach($w in $s.Windows()){try{$open+=$w.Document.Folder.Self.Path;$n=0;foreach($i in $w.Document.SelectedItems()){if($n++ -lt 300){$sel+=$i.Path}}}catch{}}}catch{}
ConvertTo-Json -Compress @{sel=@($sel);open=@($open);places=@($pl)}`;
function explorer(){
  const plain={sel:[],open:[],places:['Desktop','Downloads','Documents','Pictures'].map(d=>P.join(HOME,d))};
  if(process.env.OY_PLACES)return{...plain,...JSON.parse(process.env.OY_PLACES)};if(process.env.OY_TEST)return{...plain,places:[]};
  if(!WIN)return plain;
  return new Promise(ok=>{
    let t='';const p=spawn('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(PS,'utf16le').toString('base64')],{windowsHide:true,stdio:['ignore','pipe','ignore']}),k=setTimeout(()=>p.kill(),8000);
    p.stdout.setEncoding('utf8').on('data',x=>t+=x);p.on('error',()=>ok(plain));p.on('close',()=>{clearTimeout(k);try{const j=JSON.parse(t);ok(Object.fromEntries(Object.entries(j).map(([n,v])=>[n,v.filter(x=>typeof x==='string'&&P.isAbsolute(x))])))}catch{ok(plain)}});
  });
}
const same=(a,b)=>a.normalize('NFC')===b.normalize('NFC');
// One path for each file, or null where none or more than one fits.
export async function find(list,cwd){
  const e=await explorer(),key=p=>WIN?P.normalize(p).toLowerCase():P.normalize(p);
  const fits=(p,f)=>{try{const s=fs.statSync(p);return f.dir?s.isDirectory():s.isFile()&&s.size===f.size&&Math.abs(s.mtimeMs-f.mtime)<2}catch{return false}};
  const one=L=>{const m=new Map(L.map(p=>[key(p),p]));return m.size===1?[...m.values()][0]:m.size?'':null}; // '' : not certain
  let tree;const walk=()=>{ // names -> paths, a few levels deep, with limits on number and time
    if(tree)return tree;tree=new Map();const end=Date.now()+2500;let n=0,Q=[...new Set([cwd,...e.places].filter(Boolean))].map(d=>[d,0]);const seen=new Set();
    while(Q.length&&n<40000&&Date.now()<end){const [d,lv]=Q.shift();if(seen.has(key(d)))continue;seen.add(key(d));for(const x of ls(d)){n++;const p=P.join(d,x.name),k=x.name.normalize('NFC');if(x.isDirectory()){if(lv<3&&!/^(\.|node_modules$)/.test(x.name))Q.push([p,lv+1])}else tree.has(k)?tree.get(k).push(p):tree.set(k,[p])}}
    return tree;
  };
  return list.map(f=>{
    let r=one(e.sel.filter(p=>same(P.basename(p),f.name)&&fits(p,f)));
    if(r===null)r=one([...e.open,...e.places].map(d=>P.join(d,f.name)).filter(p=>fits(p,f)));
    if(r===null&&!f.dir)r=one((walk().get(f.name.normalize('NFC'))||[]).filter(p=>fits(p,f)));
    return r||null;
  });
}
const clean=n=>{const x=P.basename(String(n).replace(/[\\/]/g,'_')).replace(/[<>:"|?*\x00-\x1f]/g,'_').replace(/[. ]+$/,'').slice(-120);return !x||/^\.+$/.test(x)?'dosya':/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(x)?'_'+x:x};
export async function keep(id,name,stream){
  if(!UUID.test(id))throw new Error('BADID');
  const d=P.join(folder(id),randomBytes(3).toString('hex')),f=P.join(d,clean(name));fs.mkdirSync(d,{recursive:true,mode:0o700});let n=0,h;
  try{h=await fs.promises.open(f,'wx',0o600);for await(const c of stream){n+=c.length;if(n>MAX)throw new Error('BIGFILE');await h.writeFile(c)}await h.close();return f}
  catch(e){await h?.close().catch(()=>{});fs.rmSync(d,{recursive:true,force:true});throw e}
}
// Copies for chats that were never started.
export function tidy(){
  const have=new Set(ls(PROJECTS).flatMap(p=>ls(P.join(PROJECTS,p.name)).map(e=>e.name)));if(!have.size)return;
  for(const e of ls(KEEP))if(UUID.test(e.name)&&!have.has(e.name+'.jsonl'))try{if(Date.now()-fs.statSync(folder(e.name)).mtimeMs>30*864e5)fs.rmSync(folder(e.name),{recursive:true,force:true})}catch{}
}
// Pictures that go with a message, already made small enough by the page.
export function pictures(L){
  if(!Array.isArray(L))return[];if(L.length>20)throw new Error('TOOBIG');
  return L.map(x=>{if(!/^image\/(png|jpeg|gif|webp)$/.test(x?.type)||typeof x.data!=='string'||x.data.length>5e6||!/^[A-Za-z0-9+/]+=*$/.test(x.data))throw new Error('BADPIC');return{type:x.type,data:x.data}});
}
