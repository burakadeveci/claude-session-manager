// Takes the prompts of one session out of Claude Code's history.jsonl, which all sessions share.
// Other sessions may write to it at any moment, so this takes the same lock as Claude Code (a folder named history.jsonl.lock).
import fs from 'fs';import P from 'path';
import {CLAUDE,DATA,ls} from './paths.mjs';
const FILE=P.join(CLAUDE,'history.jsonl'),LOCK=FILE+'.lock',nap=ms=>new Promise(r=>setTimeout(r,ms));
async function locked(f){
  for(let i=0;;i++){
    try{fs.mkdirSync(LOCK);break}catch(e){if(e.code!=='EEXIST'&&e.code!=='EPERM')throw e;try{if(Date.now()-fs.statSync(LOCK).mtimeMs>15000){fs.rmdirSync(LOCK);continue}}catch{}}
    if(i>50)throw new Error('locked');await nap(100);
  }
  // The lock counts as left behind when it is not touched for ten seconds.
  const t=setInterval(()=>{try{fs.utimesSync(LOCK,new Date(),new Date())}catch{}},2000);
  try{return await f()}finally{clearInterval(t);try{fs.rmdirSync(LOCK)}catch{}}
}
// latin1 keeps every byte as it is; what is read here (ids) is plain ASCII.
function split(id){
  const mine=[],rest=[],text=fs.readFileSync(FILE,'latin1');
  for(const l of text.split('\n')){if(!l)continue;let d;try{d=JSON.parse(l)}catch{}(d?.sessionId===id?mine:rest).push(l)}
  return{mine,rest,size:text.length};
}
const pastes=L=>new Set(L.flatMap(l=>[...l.matchAll(/"contentHash":"([0-9a-f]{8,64})"/g)].map(m=>m[1])));
// `copy`: a file with what is taken out, to go to the Recycle Bin before `commit`. `pastes`: long pasted texts that nothing else uses, for after it.
export async function prepare(id){
  if(!fs.existsSync(FILE))return null;
  if(!fs.lstatSync(FILE).isFile())throw new Error('HISTORY');
  const {mine,rest}=split(id);if(!mine.length)return null;
  const copy=P.join(DATA,`claude-history-${id}.jsonl`),tmp=FILE+'.oy.tmp',used=pastes(rest),names=new Set(ls(P.join(CLAUDE,'paste-cache')).map(e=>e.name));
  fs.mkdirSync(DATA,{recursive:true});fs.writeFileSync(copy,mine.join('\n')+'\n',{encoding:'latin1',mode:0o600});
  return{copy,pastes:[...pastes(mine)].filter(h=>!used.has(h)&&names.has(h+'.txt')).map(h=>P.join(CLAUDE,'paste-cache',h+'.txt')),
    drop(){fs.rmSync(copy,{force:true})},
    async commit(){
      try{await locked(async()=>{
        for(let i=0;;i++){
          const s=split(id);fs.writeFileSync(tmp,s.rest.length?s.rest.join('\n')+'\n':'',{encoding:'latin1',mode:fs.statSync(FILE).mode});
          if(fs.statSync(FILE).size===s.size)try{fs.renameSync(tmp,FILE);return}catch(e){if(i>20)throw e}else if(i>20)throw new Error('changing');
          await nap(50);
        }
      })}catch{throw new Error('HISTORY')}finally{fs.rmSync(tmp,{force:true})}
    }};
}
