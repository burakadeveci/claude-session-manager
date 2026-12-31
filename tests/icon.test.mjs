// The icon of the app: drawings, colours and a picture of one's own, on real shortcuts in the test's own folder.
import fs from 'fs';import P from 'path';import zlib from 'zlib';import {execFileSync} from 'child_process';
import {ROOT,T,ID,zz,ok,mk,env,boot,errs,cdp,js,until,btn,text,go,shot,main} from './harness.mjs';
const WIN=process.platform==='win32',MAC=process.platform==='darwin',home=P.join(T,'ev'),desk=P.join(home,'Desktop');fs.mkdirSync(desk,{recursive:true});
Object.assign(env,{OY_DESKTOP:desk},WIN?{LOCALAPPDATA:home}:{HOME:home});
const D=P.join(T,'data'),APP=WIN?P.join(home,'Programs/OturumYoneticisi'):MAC?P.join(home,'Library/Application Support/OturumYoneticisi/app'):P.join(env.XDG_DATA_HOME,'oturum-yoneticisi');
const ps=(s,e={})=>{const v={...env,...e};for(const k of Object.keys(v))if(/^PSModulePath$/i.test(k))delete v[k];return execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command','[Console]::OutputEncoding=[Text.Encoding]::UTF8;'+s],{env:v,encoding:'utf8'}).trim()};
const install=()=>WIN?execFileSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',P.join(ROOT,'install.ps1'),'-NoPause'],{env:Object.fromEntries(Object.entries(env).filter(([k])=>!/^PSModulePath$/i.test(k)))}):execFileSync('/bin/sh',[P.join(ROOT,'install.sh')],{env});
// What each shortcut shows, as the system reads it.
const shown=()=>WIN?ps(`foreach($f in Get-ChildItem -LiteralPath $env:OY_DESKTOP -Filter *.lnk){$t="$env:TEMP\\oy-t-$PID.lnk";Copy-Item -LiteralPath $f.FullName $t;$s=(New-Object -ComObject WScript.Shell).CreateShortcut($t);$s.IconLocation+'|'+$s.TargetPath+'|'+$s.Arguments;Remove-Item $t}`).split(/\r?\n/)
  :MAC?fs.readdirSync(P.join(home,'Applications')).map(a=>fs.readFileSync(P.join(home,'Applications',a,'Contents/Resources/icon.icns')).toString('base64')):[fs.readFileSync(P.join(env.XDG_DATA_HOME,'applications/oturum-yoneticisi.desktop'),'utf8').match(/^Icon=(.*)$/m)[1]];
const mine=()=>fs.readdirSync(D).filter(f=>/^icon-/.test(f)),set=()=>JSON.parse(fs.readFileSync(P.join(D,'settings.json'),'utf8'));
const pixel=(x,y)=>js(`const i=new Image;i.src=document.querySelector('link[rel=icon]').href;await i.decode();const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.drawImage(i,0,0);return [...g.getImageData(${x},${y},1,1).data].join()`);
const open=async()=>{await btn('Ayarlar');await btn('Simgeyi değiştir')},apply=async()=>{await btn('Uygula');return until('!document.querySelector("#dlg").open',20000)};
mk(ID(1),'Bir',[['user','selam']]);install();const first=shown();
if(WIN){fs.renameSync(P.join(desk,fs.readdirSync(desk)[0]),P.join(desk,'Sohbetlerim şğı.lnk'));ps(`$s=(New-Object -ComObject WScript.Shell).CreateShortcut("$env:OY_DESKTOP\\other.lnk");$s.TargetPath="$env:SystemRoot\\notepad.exe";$s.IconLocation="$env:SystemRoot\\notepad.exe,0";$s.Save()`)}
const mineNow=()=>shown().filter(x=>!WIN||x.includes('server.mjs')),sv=await boot(APP);
await main(async()=>{
  await go(sv.url);await btn('Ayarlar');await btn('Türkçe');await btn('Kapat');console.log('Icon');
  await open();ok('nothing to apply before a choice',await btn('Uygula')==='disabled');await shot('icon');
  ok('the first drawing is the original icon',await js(`const i=new Image;i.src='/icon.png';await i.decode();const p=s=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.drawImage(s,0,0,256,256);return g.getImageData(0,0,256,256).data},a=p(i),j=new Image;j.src=document.querySelector('.icp img').src;await j.decode();const b=p(j);let d=0;for(let k=0;k<a.length;k++)if(Math.abs(a[k]-b[k])>60)d++;return d/a.length<.01`));
  await btn('Komut satırı');await btn('Mor');await shot('icon-2');ok('a drawing in a colour is applied',await apply(),await text('#dlg'));await zz(500);
  ok('it is kept in the settings',set().icon==='prompt'&&set().iconc==='#7a57c2'&&mine().length===(WIN?2:1),mine());ok('the window shows it',await pixel(128,20)==='122,87,194,255',await pixel(128,20));
  let s=mineNow();ok('and so does the shortcut, even when renamed',s.length===1&&(MAC?s[0]!==first[0]:s[0].startsWith(P.join(D,'icon-'))),s);
  if(WIN){ok('which still starts the app',s[0].split('|').slice(1).join()===first[0].split('|').slice(1).join(),[s,first]);ok('other shortcuts are left alone',shown().some(x=>/notepad\.exe,0\|/i.test(x)),shown());
    // PrivateExtractIcons is what the desktop itself uses.
    const read=ps(`Add-Type -AssemblyName System.Drawing;Add-Type -Namespace T -Name U -MemberDefinition '[DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern uint PrivateExtractIcons(string f,int i,int x,int y,IntPtr[] h,uint[] d,uint n,uint l);';$f=(Get-ChildItem -LiteralPath $env:OY_DATA -Filter icon-*.ico).FullName;(16,24,32,48,64,128,256|%{$h=New-Object IntPtr[] 1;$d=New-Object uint32[] 1;[void][T.U]::PrivateExtractIcons($f,0,$_,$_,$h,$d,1,0);$b=[Drawing.Icon]::FromHandle($h[0]).ToBitmap();"$($b.Width):$($b.GetPixel([int]($_/2),[int]($_*.12)).Name)"}) -join ','`);
    ok('Windows can read the icon in every size',read==='16,24,32,48,64,128,256'.split(',').map(n=>n+':ff7a57c2').join(),read)}
  const before=s[0];install();s=mineNow();ok('an update keeps it',s.length>=1&&s.every(x=>MAC?x===before:x.startsWith(P.join(D,'icon-'))),s);
  if(WIN){for(const f of fs.readdirSync(desk))if(/şğı/.test(f))fs.rmSync(P.join(desk,f))}
  await go(sv.url);ok('and so does a new start',await pixel(128,20)==='122,87,194,255');

  // A picture twice as wide as high: green, shown whole.
  const crc=b=>{let c=~0;for(const x of b){c^=x;for(let i=0;i<8;i++)c=c>>>1^(c&1?0xedb88320:0)}return ~c>>>0},ch=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),e=Buffer.alloc(4);l.writeUInt32BE(d.length);e.writeUInt32BE(crc(b));return Buffer.concat([l,b,e])},h=Buffer.alloc(13);h.writeUInt32BE(400,0);h.writeUInt32BE(200,4);h[8]=8;h[9]=2;
  const pic=P.join(T,'resmim ş.png');fs.writeFileSync(pic,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',h),ch('IDAT',zlib.deflateSync(Buffer.concat(Array.from({length:200},()=>Buffer.concat([Buffer.from([0]),Buffer.alloc(1200,Buffer.from([0,160,0]))]))))),ch('IEND',Buffer.alloc(0))]));
  const give=async f=>{const r=await cdp('Runtime.evaluate',{expression:'document.querySelector("#dlg input[type=file]")'});await cdp('DOM.setFileInputFiles',{files:[f],objectId:r.result.objectId})};
  await open();const txt=P.join(T,'not.png');fs.writeFileSync(txt,'x');await give(txt);ok('a file that is no picture is refused',await until('document.querySelector("#dlg").innerText.includes("resim olarak açılamadı")')&&await btn('Uygula')==='disabled');
  await give(pic);await until('[...document.querySelectorAll("#dlg button")].some(b=>b.textContent==="Uygula"&&!b.disabled)');await shot('icon-3');ok('a picture of one\'s own is applied',await apply(),await text('#dlg'));await zz(500);
  ok('whole, with nothing around it',await pixel(5,128)==='0,160,0,255'&&(await pixel(128,20)).endsWith(',0'),[await pixel(5,128),await pixel(128,20)]);ok('only one is kept',mine().length===(WIN?2:1)&&set().icon==='own',mine());
  ok('only our own pages get to see it',await js(`const a=await(await fetch('/icon.png')).blob(),b=await(await fetch(document.querySelector('link[rel=icon]').href)).blob();return a.size!==b.size`));
  ok('nothing but pictures is accepted',await js(`const p=async b=>(await fetch('/icon',{method:'POST',headers:{'x-token':new URLSearchParams(location.search).get('t')},body:JSON.stringify(b)})).text();return [await p({}),await p({pngs:{16:'eHh4'}})].join()`)==='ICON,ICON'&&mine().length===(WIN?2:1));

  await open();await btn('Varsayılan');ok('the original comes back',await apply());await zz(500);s=mineNow();ok('on the shortcut too',s.every(x=>MAC?x===first[0]:x.includes(P.join(APP,WIN?'assets':'public'))),s);ok('and nothing is left behind',mine().length===0&&set().icon==='lines'&&await pixel(128,20)==='11,12,13,255',[mine(),await pixel(128,20)]);
  await cdp('Emulation.setDeviceMetricsOverride',{width:420,height:600,deviceScaleFactor:1,mobile:false});await open();ok('it fits in a small window',await js('const d=document.querySelector("#dlg");return d.scrollWidth<=d.clientWidth'));
  ok('no errors in the page',!errs.filter(e=>!/40[03]/.test(e)).length,errs);
});
