// The icon that the user chose. The page draws it in every size; here it is kept in the data folder, which updates leave alone,
// and given to the shortcuts. Each choice gets a file name of its own, because the systems remember pictures by their path.
import fs from 'fs';import P from 'path';import os from 'os';import {spawn} from 'child_process';import {createHash} from 'crypto';
import {DATA} from './paths.mjs';import {APP,childEnv,which} from './platform.mjs';
const WIN=process.platform==='win32',MAC=process.platform==='darwin',TEST=process.env.OY_TEST,DESK=process.env.OY_DESKTOP,NAME=/^icon-([0-9a-f]{10})\.(png|ico)$/;
export const SIZES=[16,24,32,48,64,128,256];
const fail=c=>{throw new Error(c)},mine=()=>{try{return fs.readdirSync(DATA).filter(f=>NAME.test(f))}catch{return[]}};
export const own=()=>{const f=mine().find(f=>f.endsWith('.png'));return f?{file:P.join(DATA,f),v:NAME.exec(f)[1]}:null};
const png=(s,n)=>{const b=Buffer.from(typeof s==='string'?s:'','base64');return b.length>57&&b.length<6e5&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.toString('latin1',12,16)==='IHDR'&&b.readUInt32BE(16)===n&&b.readUInt32BE(20)===n?b:fail('ICON')};
// Windows icons may hold PNG pictures as they are.
function ico(L){
  const h=Buffer.alloc(6+16*L.length);h.writeUInt16LE(1,2);h.writeUInt16LE(L.length,4);let o=h.length;
  L.forEach((b,i)=>{const e=6+16*i;h[e]=h[e+1]=SIZES[i]%256;h.writeUInt16LE(1,e+4);h.writeUInt16LE(32,e+6);h.writeUInt32LE(b.length,e+8);h.writeUInt32LE(o,e+12);o+=b.length});
  return Buffer.concat([h,...L]);
}
const run=(cmd,args,env={})=>new Promise(ok=>{let t='';const e={...childEnv(),...env};for(const k of Object.keys(e))if(/^PSModulePath$/i.test(k))delete e[k];
  const p=spawn(cmd,args,{windowsHide:true,stdio:['ignore','pipe','ignore'],env:e}),k=setTimeout(()=>p.kill(),30000);p.stdout.on('data',x=>t+=x);p.on('error',()=>{clearTimeout(k);ok({code:1,t})});p.on('close',code=>{clearTimeout(k);ok({code,t:t.trim()})})});
// Our shortcuts on the desktop, in the Start menu and on the taskbar, whatever their names are now. WScript.Shell cannot open every non-English path, so it works on a copy.
const PS=`$ErrorActionPreference='Stop';$ProgressPreference='SilentlyContinue'
$sh=New-Object -ComObject WScript.Shell;$n=0;$tmp=Join-Path $env:TEMP "oy-icon-$PID.lnk"
$dirs=if($env:OY_DESKTOP){,$env:OY_DESKTOP}else{[Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Programs'),"$env:APPDATA\\Microsoft\\Internet Explorer\\Quick Launch\\User Pinned\\TaskBar"}
Add-Type -Namespace OY -Name Shell -MemberDefinition '[DllImport("shell32.dll",CharSet=CharSet.Unicode)] public static extern void SHChangeNotify(int e,uint f,string a,IntPtr b);'
try{foreach($d in $dirs){if(-not $d -or -not (Test-Path -LiteralPath $d)){continue}
foreach($f in Get-ChildItem -LiteralPath $d -Filter *.lnk -File){
Copy-Item -LiteralPath $f.FullName -Destination $tmp -Force;$s=$sh.CreateShortcut($tmp)
if($s.Arguments -notlike '*\\OturumYoneticisi\\src\\server.mjs*'){continue}
$s.IconLocation="$env:OY_ICON,0";$s.Save();Copy-Item -LiteralPath $tmp -Destination $f.FullName -Force;[OY.Shell]::SHChangeNotify(0x2000,0x1005,$f.FullName,[IntPtr]::Zero);$n++}}
}finally{Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue}
"$n"`;
// Returns how many shortcuts now show it.
async function show(pic,icon){
  if(TEST&&!DESK)return 0;
  if(WIN){const r=await run(P.join(process.env.SystemRoot||'C:\\Windows','System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(PS,'utf16le').toString('base64')],{OY_ICON:icon});return r.code?fail('ICON'):+r.t||0}
  const H=os.homedir();let n=0;
  if(MAC){
    for(const t of['Oturum Yöneticisi','Session Manager']){
      const b=P.join(H,'Applications',t+'.app');let i='';try{i=fs.readFileSync(P.join(b,'Contents/Info.plist'),'utf8')}catch{}if(!i.includes('local.oturum-yoneticisi'))continue;
      if((await run('/usr/bin/sips',['-s','format','icns',pic,'--out',P.join(b,'Contents/Resources/icon.icns')])).code)fail('ICON');const d=new Date();fs.utimesSync(b,d,d);n++;
    }
    return n;
  }
  const x=which('xdg-user-dir'),desk=DESK||x&&(await run(x,['DESKTOP'])).t||P.join(H,'Desktop');
  for(const d of[P.join(process.env.XDG_DATA_HOME||P.join(H,'.local/share'),'applications'),desk]){const f=P.join(d,'oturum-yoneticisi.desktop');if(fs.existsSync(f)){fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/^Icon=.*$/m,()=>'Icon='+pic));n++}}
  return n;
}
const wipe=L=>{for(const f of L)try{fs.rmSync(P.join(DATA,f),{force:true})}catch{}};
export async function set(b){
  const had=mine();if(b.reset){const n=await show(P.join(APP,'public/icon.png'),P.join(APP,'assets/icon.ico'));wipe(had);return n}
  const L=SIZES.map(n=>png(b.pngs?.[n],n)),v=createHash('sha256').update(Buffer.concat(L)).digest('hex').slice(0,10),N=[`icon-${v}.png`,...(WIN?[`icon-${v}.ico`]:[])];
  fs.mkdirSync(DATA,{recursive:true});fs.writeFileSync(P.join(DATA,N[0]),L.at(-1));if(WIN)fs.writeFileSync(P.join(DATA,N[1]),ico(L));
  let n;try{n=await show(P.join(DATA,N[0]),P.join(DATA,N.at(-1)))}catch(e){wipe(N.filter(f=>!had.includes(f)));throw e}
  wipe(had.filter(f=>!N.includes(f)));return n;
}
