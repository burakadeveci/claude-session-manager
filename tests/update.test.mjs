// Updating from inside the app, with the real installer, on a copy installed in the test's own folder.
import fs from 'fs';import P from 'path';import http from 'http';import zlib from 'zlib';
import {ROOT,T,W,ID,zz,ok,mk,env,boot,errs,cdp,js,until,btn,text,has,pick,type,go,idle,send,shot,main} from './harness.mjs';
const WIN=process.platform==='win32',MAC=process.platform==='darwin',home=P.join(T,'ev'),desk=P.join(T,'masa');for(const d of[home,desk])fs.mkdirSync(d);
Object.assign(env,WIN?{LOCALAPPDATA:home,OY_DESKTOP:desk}:{HOME:home});
const APP=WIN?P.join(home,'Programs/OturumYoneticisi'):MAC?P.join(home,'Library/Application Support/OturumYoneticisi/app'):P.join(env.XDG_DATA_HOME,'oturum-yoneticisi'),PARTS=['src','public','assets','package.json','LICENSE'];
const copy=(from,to,v,L=PARTS)=>{for(const f of L)fs.cpSync(P.join(from,f),P.join(to,f),{recursive:true});const p=P.join(to,'package.json');fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace(/"version": "[^"]*"/,`"version": "${v}"`))};
copy(ROOT,APP,'0.0.1');fs.writeFileSync(P.join(APP,'src/eski.txt'),'x');
// An archive like the ones GitHub makes: everything inside one folder.
const tar=(v,change=()=>{})=>{
  const d=fs.mkdtempSync(P.join(T,'paket-'));copy(ROOT,d,v,[...PARTS,'install.ps1','install.sh','install.cmd','README.md']);change(d);const out=[];
  const add=(name,b,kind='0')=>{const h=Buffer.alloc(512);h.write(name,0);h.write('0000644\0',100);h.write(b.length.toString(8).padStart(11,'0')+'\0',124);h.write('00000000000\0',136);h.write('        ',148);h.write(kind,156);h.write('ustar\0'+'00',257);h.write([...h].reduce((a,x)=>a+x,0).toString(8).padStart(6,'0')+'\0 ',148);out.push(h,b,Buffer.alloc((512-b.length%512)%512))};
  add('pax_global_header',Buffer.from('52 comment=abc\n'),'g');for(const e of fs.readdirSync(d,{recursive:true,withFileTypes:true}))if(e.isFile()){const f=P.join(e.parentPath??e.path,e.name);add('depo-main/'+P.relative(d,f).replaceAll('\\','/'),fs.readFileSync(f))}
  add('depo-main/../../kacak.txt',Buffer.from('x'));add('depo-main/src/../../kacak.txt',Buffer.from('x'));
  return zlib.gzipSync(Buffer.concat([...out,Buffer.alloc(1024)]));
};
let latest='9.0.0',file=Buffer.alloc(0),asked=0;const web=http.createServer((q,r)=>{if(q.url==='/v'){asked++;return r.end(JSON.stringify({version:latest}))}r.end(file)});await new Promise(r=>web.listen(0,'127.0.0.1',r));
env.OY_LATEST=`http://127.0.0.1:${web.address().port}/v`;env.OY_TARBALL=`http://127.0.0.1:${web.address().port}/t`;
mk(ID(1),'Bir',[['user','selam'],['assistant',[{type:'text',text:'merhaba'}]]]);mk(ID(2),'İki',[['user','iki']]);
const now=()=>JSON.parse(fs.readFileSync(P.join(APP,'package.json'),'utf8')).version,old=()=>now()==='0.0.1'&&fs.existsSync(P.join(APP,'src/eski.txt'))&&fs.existsSync(P.join(APP,'public/app.js')),note=t=>until(`!document.querySelector('#upn').hidden&&${has('#upn',t)}`,20000),shut=()=>js(`document.querySelector('#upn .ic')?.click()`);
const sv=await boot(APP);
await main(async()=>{
  await go(sv.url);await btn('Ayarlar');await btn('Türkçe');await btn('Kapat');
  console.log('Update');
  ok('a note tells of the new version',await note('Yeni sürüm var: 9.0.0'),await text('#upn'));ok('nothing is installed by itself',old());await shot('update');
  await shut();await zz(500);await go(sv.url);await zz(900);ok('the note can be hidden for this version',await js('return document.querySelector("#upn").hidden'));
  await btn('Ayarlar');await btn('Güncellemeyi denetle');ok('the settings still offer it',await until(has('.about .up','Şimdi güncelle')));
  const n=asked;await js('[...document.querySelectorAll(".about .opt")][0].querySelector("input").click()');await zz(500);await go(sv.url);await zz(900);ok('looking at the start can be turned off',asked===n,[n,asked]);
  await btn('Ayarlar');await js('[...document.querySelectorAll(".about .opt")][0].querySelector("input").click()');await btn('Kapat');ok('and on again',await note('9.0.0'));

  file=tar('9.0.0').subarray(0,60000);await btn('Şimdi güncelle');ok('a download that breaks off is refused',await note('eksik ya da bozuk')&&old(),await text('#upn'));
  file=tar('9.0.0',d=>fs.appendFileSync(P.join(d,'src/hub.mjs'),'\nthis is not code'));await btn('Tekrar dene');await until(has('#upn','indiriliyor'),1000);ok('so is one that does not start',await note('eksik ya da bozuk')&&old());
  file=tar('0.0.1');await btn('Tekrar dene');await until(has('#upn','indiriliyor'),1000);ok('and one that is not newer',await note('eksik ya da bozuk')&&old());
  file=tar('9.0.0',d=>{fs.writeFileSync(P.join(d,'install.ps1'),'param([switch]$NoPause)\nRemove-Item -Recurse -Force "$env:LOCALAPPDATA\\Programs\\OturumYoneticisi\\src"\nexit 1');fs.writeFileSync(P.join(d,'install.sh'),`rm -rf '${APP}/src'; exit 1`)});
  await btn('Tekrar dene');ok('after a failed installation the old version is back',await note('Eski sürüm geri kondu')&&old(),await text('#upn'));await pick('Bir');await send('çalışıyor mu');ok('and works',await until(idle+'&&'+has('.act .msgs','echo: çalışıyor mu')));

  file=tar('9.0.0',d=>fs.appendFileSync(P.join(d,'public/style.css'),'\n:root{--yeni:1}'));
  await send('PERM bekle');await until('document.querySelector(".act .ask")');await btn('Tekrar dene');ok('it waits for a working chat',await note('sohbetler bitince')&&old());await zz(900);ok('as long as that takes',old()&&await js('return !!document.querySelector(".act .ask")'));
  await btn('Vazgeç','document.querySelector("#upn")');ok('and can be called off',await until('![...document.querySelectorAll("#upn button")].some(b=>b.textContent==="Vazgeç")')&&old());
  await btn('Şimdi güncelle');await note('sohbetler bitince');
  await btn('Yeni sohbet');await type('#cw',W);await btn('Sohbeti aç');await until(has('.act .msgs','İlk mesajını yaz'));await type('.act .txt','yeni sohbetin yazısı');await pick('Bir');await btn('Reddet');
  // Typed, but not sent: in a saved chat and in one that has no file yet.
  await until(idle);await type('.act .txt','yarım kalan yazı');
  ok('then it installs and starts again by itself',await until('JSON.parse(document.documentElement.dataset.boot).version==="9.0.0"&&!document.querySelector("#app").hidden',40000),[now(),await text('#upn')]);
  ok('in the same window, at the same address',(await js('return location.href'))===sv.url&&await until('document.querySelector("#toast").innerText.includes("9.0.0")'));
  ok('with the new files and without the old ones',now()==='9.0.0'&&!fs.existsSync(P.join(APP,'src/eski.txt'))&&await until('getComputedStyle(document.documentElement).getPropertyValue("--yeni")==="1"'));
  ok('what was typed is still there',await until('[...document.querySelectorAll(".pane .txt")].some(t=>t.value==="yarım kalan yazı")'),await js('return document.querySelector(".act .txt")?.value'));ok('also in a new chat without a file',await until('[...document.querySelectorAll(".pane .txt")].some(t=>t.value==="yeni sohbetin yazısı")'));await shot('updated');await pick('Bir');
  ok('nothing outside the app was written',!fs.existsSync(P.join(T,'kacak.txt'))&&!fs.readdirSync(P.join(T,'data')).includes('update')&&!fs.existsSync(P.join(T,'data/kacak.txt'))&&!fs.existsSync(P.join(T,'data/update/kacak.txt')));
  ok('the icon starts the new version',WIN?fs.readdirSync(desk).some(f=>f.endsWith('.lnk')):MAC?fs.readdirSync(P.join(home,'Applications')).length===1:fs.existsSync(P.join(env.XDG_DATA_HOME,'applications/oturum-yoneticisi.desktop')));
  ok('the note is gone',await js('return document.querySelector("#upn").hidden'));await type('.act .txt','');await send('yeni sürümde');ok('chats go on',await until(idle+'&&'+has('.act .msgs','echo: yeni sürümde')));
  await zz(500);ok('the old one has ended',sv.gone===true);
  const a=await boot(APP);await zz(300);for(let i=0;i<30&&!a.gone;i++)await zz(100);ok('a second start finds it',a.gone&&a.url===sv.url,[a.url,sv.url]);
  ok('no errors in the page',!errs.length,errs);
  await js(`await fetch('/halt',{method:'POST',headers:{'x-token':new URLSearchParams(location.search).get('t')},body:'{}'})`);await zz(1000);web.close();web.closeAllConnections();
});
