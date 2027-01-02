// Settings of the app's own browser profile that a page cannot change itself: the languages of the spelling check
// and the permission for notifications. Written just before a window opens, and only while no browser uses the profile.
import fs from 'fs';import P from 'path';
const WIN=process.platform==='win32';
export function inUse(data){
  if(WIN){try{fs.closeSync(fs.openSync(P.join(data,'lockfile'),'r+'));return false}catch(e){return e.code!=='ENOENT'}}
  try{const pid=+fs.readlinkSync(P.join(data,'SingletonLock')).split('-').pop();try{process.kill(pid,0);return true}catch(e){return e.code==='EPERM'}}catch{return false}
}
const sys=()=>Intl.DateTimeFormat().resolvedOptions().locale||'en-US';
export const words=s=>({tr:['tr'],en:['en-US'],both:['tr','en-US']})[s.spell]||((s.lang==='auto'?sys():s.lang).startsWith('tr')?['tr']:['en-US']);
export function tune(data,set,origin){
  const f=P.join(data,'Default','Preferences'),tmp=f+'.oy.tmp';if(inUse(data))return false;
  let j={};if(fs.existsSync(f))try{j=JSON.parse(fs.readFileSync(f,'utf8'))}catch{return false}
  const was=JSON.stringify(j),W=words(set),sub=(o,...k)=>k.reduce((a,x)=>a[x]&&typeof a[x]==='object'?a[x]:a[x]={},o);
  // Edge's "Microsoft Editor" paints a red background behind a word; the plain check only underlines it.
  sub(j,'browser').enable_editor_proofing=false;
  if(set.spell!=='off'){
    j.browser.enable_spellchecking=true;Object.assign(sub(j,'spellcheck'),{dictionaries:W,dictionary:''});
    const l=sub(j,'intl'),have=(l.selected_languages||l.accept_languages||[sys(),sys().split('-')[0]].join()).split(',');l.selected_languages=[...new Set([...have,...W])].join();
  }
  if(set.perm==='on'){const e=sub(j,'profile','content_settings','exceptions','notifications'),k=origin+',*';if(e[k]?.setting!==1)e[k]={last_modified:String((Date.now()+11644473600000)*1000),setting:1}}
  if(JSON.stringify(j)===was)return true;
  fs.mkdirSync(P.dirname(f),{recursive:true});
  try{fs.writeFileSync(tmp,JSON.stringify(j),{mode:0o600});fs.renameSync(tmp,f)}finally{fs.rmSync(tmp,{force:true})}
  return true;
}
