import os from 'os';import P from 'path';import fs from 'fs';
export const CLAUDE=process.env.CLAUDE_CONFIG_DIR||P.join(os.homedir(),'.claude');
export const PROJECTS=P.join(CLAUDE,'projects');
export const DATA=process.env.OY_DATA||(process.platform==='win32'?P.join(process.env.LOCALAPPDATA||os.homedir(),'OturumYoneticisi'):process.platform==='darwin'?P.join(os.homedir(),'Library/Application Support/OturumYoneticisi'):P.join(process.env.XDG_CONFIG_HOME||P.join(os.homedir(),'.config'),'oturum-yoneticisi'));
export const UUID=/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const ls=d=>{try{return fs.readdirSync(d,{withFileTypes:true})}catch{return[]}};

// Claude Code writes one sessions/<pid>.json per running process. `ignore` holds our own chat processes.
export function liveIds(ignore=[]){
  return ls(P.join(CLAUDE,'sessions')).filter(e=>e.name.endsWith('.json')).flatMap(e=>{
    try{
      const j=JSON.parse(fs.readFileSync(P.join(CLAUDE,'sessions',e.name),'utf8'));
      if(ignore.includes(j.pid))return[];
      try{process.kill(j.pid,0)}catch(x){if(x.code!=='EPERM')return[]}
      return[j.sessionId];
    }catch{return[]}
  });
}
// Everything that belongs to one session, besides the transcript itself.
export const sideDirs=(proj,id)=>[P.join(PROJECTS,proj,id),...['file-history','session-env','uploads'].map(x=>P.join(CLAUDE,x,id))];
