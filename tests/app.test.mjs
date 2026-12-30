// Reading, chatting, renaming, deleting, settings and security.
// The deleted test sessions go to the real Recycle Bin or trash, because that is the part worth testing.
import fs from 'fs';import P from 'path';import {spawnSync} from 'child_process';
import {ROOT,T,C,W,PR,ID,zz,ok,mk,boot,errs,cdp,js,until,btn,text,has,pick,type,key,titles,shot,go,idle,send,main} from './harness.mjs';
mk(ID(1),'Işıklı ISTATISTIK',[['user','API anahtarı nerede?'],['assistant',[{type:'text',text:'| A | B |\n|---|---|\n| 1 | 2 |'},{type:'tool_use',name:'Read',input:{}}]]],[{type:'system',subtype:'local_command',content:'<local-command-stdout>\u001b[1mçıktı\u001b[0m</local-command-stdout>',timestamp:'2026-01-01T10:05:00Z'}]);
mk(ID(2),'Silinecek',[['user','sil beni']]);fs.mkdirSync(P.join(PR,ID(2)));fs.writeFileSync(P.join(PR,ID(2),'x.txt'),'x');fs.mkdirSync(P.join(C,'uploads',ID(2)),{recursive:true});fs.mkdirSync(P.join(C,'file-history',ID(1)),{recursive:true});
mk(ID(3),'Terminalde açık',[['user','açık oturum']]);fs.writeFileSync(P.join(C,'sessions','1.json'),JSON.stringify({pid:process.pid,sessionId:ID(3)}));
mk(ID(4),null,[]);mk(ID(5),'Uzun',Array.from({length:90},(_,i)=>[i%2?'assistant':'user',i%2?[{type:'text',text:'cevap '+i}]:'soru '+i]));

let sv=await boot();
await main(async()=>{
  console.log('List and home page');
  ok('opens without pressing anything',await go(sv.url));
  await btn('Ayarlar');await btn('Türkçe');await btn('Kapat');
  ok('five sessions, newest first',JSON.stringify(await titles())===JSON.stringify(['Adsız oturum','Uzun','Terminalde açık','Silinecek','Işıklı ISTATISTIK']),await titles());
  const h=await text('.act .msgs');ok('home page lists what only the terminal can do',h.includes('Yalnız terminalde yapılabilenler')&&h.includes('/config'));await shot('home');
  await type('#q','istatistik');ok('search ignores Turkish letters',await until('document.querySelectorAll(".it").length===1'),await titles());
  await type('#q','apı');await zz(250);ok('search finds text in messages',(await titles())[0]==='Işıklı ISTATISTIK');
  await pick('Işıklı');ok('search hits are highlighted',await js('return CSS.highlights.get("hit")?.size>0'));
  await type('#q','');await until('document.querySelectorAll(".it").length===5');
  await btn('Boş 1');ok('the Empty filter works',(await titles()).length===1);await btn('Tümü 5');

  console.log('Reading');
  await pick('Işıklı');ok('markdown table is drawn',await js('return !!document.querySelector(".act .msgs table")'));ok('command output has no colour codes',(await text('.act .msgs pre'))==='çıktı',await text('.act .msgs pre'));
  await pick('Uzun');ok('long conversation opens at its end',(await text('.act .msgs')).includes('cevap 89')&&!(await text('.act .msgs')).includes('soru 0\n'));await btn('Önceki 30 mesajı göster');ok('earlier messages load',/soru 0\b/.test(await text('.act .msgs')));
  await pick('Terminalde açık');ok('no writing to a session open in a terminal',await js('return document.querySelector(".act .box").hidden')&&(await btn('Sil','document.querySelector(".act .acts")'))==='disabled'&&(await btn('Yeniden adlandır'))==='disabled');

  console.log('Chat');
  await pick('Işıklı');await type('.act .txt','ilk satır');await key('Enter',8);ok('Shift+Enter does not send',await js('return !document.querySelector(".act .txt").disabled'));
  await send('Selam çğş');ok('the box locks while Claude replies',await until('!document.querySelector(".act .stop").hidden'));
  ok('the reply streams and is saved',await until(idle+'&&'+has('.act .msgs','echo: Selam çğş')),await text('.act .msgs'));
  ok('HTML in a reply cannot run',await js('return document.title')!=='XSS'&&await js('return !document.querySelector(".act .msgs img")'));
  ok('the message is in the file once',(fs.readFileSync(P.join(PR,ID(1)+'.jsonl'),'utf8').match(/"content":"Selam çğş"/g)||[]).length===1&&(await js('return [...document.querySelectorAll(".m.u")].filter(x=>x.innerText.includes("Selam")).length'))===1);
  await send('PERM 1');ok('a permission question appears',await until('document.querySelector(".ask")'));ok('it shows the file and its content as text',(await text('.ask pre')).includes('a.txt')&&(await text('.ask pre')).includes('<b>elma</b>'));await shot('permission');
  ok('nothing is written before the answer',!fs.existsSync(P.join(W,'a.txt')));await btn('Reddet');ok('Deny is passed on',await until(idle+'&&'+has('.act .msgs','REFUSED'))&&!fs.existsSync(P.join(W,'a.txt')));
  await send('PERM 2');await until('document.querySelector(".ask")');await pick('Uzun');await pick('Işıklı');ok('the question survives switching sessions',await js('return !!document.querySelector(".ask")'));
  await btn('İzin ver');ok('Allow is passed on',await until(idle+'&&'+has('.act .msgs','WROTE'))&&fs.readFileSync(P.join(W,'a.txt'),'utf8')==='<b>elma</b>');
  await send('ASK');await until('document.querySelector(".ask input[type=radio]")');await js('document.querySelectorAll(".ask input[type=radio]")[1].click()');await btn('Cevapla');ok('answers to Claude\'s questions are passed on',await until(idle+'&&'+has('.act .msgs','CHOSE Yeşil')));
  await send('LONG');await until('!document.querySelector(".act .stop").hidden&&'+has('.act .msgs','uzun cevap uzun'));
  ok('a session with a running reply cannot be deleted',(await js(`const t=new URLSearchParams(location.search).get('t');const r=await fetch('/rename',{method:'POST',headers:{'x-token':t},body:JSON.stringify({id:'${ID(1)}',proj:'C--Tüst',name:'x'})});return r.text()`))==='BUSY');
  await btn('Durdur');ok('Stop ends the reply',await until(idle)&&(await text('.err')).includes('durduruldu'));
  await send('CRASH');ok('an error of Claude Code is shown',await until(idle+'&&'+has('.err','fake failure')),await text('.err'));
  await js('const m=document.querySelector(".act select.mode");m.value="plan";m.dispatchEvent(new Event("change",{bubbles:true}))');await send('mod');await until(idle+'&&'+has('.act .msgs','echo: mod'));
  const calls=fs.readFileSync(P.join(C,'calls.log'),'utf8').trim().split('\n').map(l=>JSON.parse(l)),mode=c=>c.a[c.a.indexOf('--permission-mode')+1];ok('permission mode and folder reach Claude Code',mode(calls[0])==='auto'&&mode(calls.at(-1))==='plan'&&calls[0].cwd===W,calls.at(-1));
  ok('no process is left behind',fs.readdirSync(P.join(C,'sessions')).length===1,fs.readdirSync(P.join(C,'sessions')));

  console.log('Rename and delete');
  await btn('Yeniden adlandır');await type('#nm','Yeni "ad" şğİ');await key('Enter');ok('rename is saved',await until(has('.act h2','Yeni "ad" şğİ')));ok('rename writes one custom-title line',JSON.parse(fs.readFileSync(P.join(PR,ID(1)+'.jsonl'),'utf8').trim().split('\n').at(-1)).customTitle==='Yeni "ad" şğİ');
  await pick('Silinecek');await btn('Sil','document.querySelector(".act .acts")');ok('delete asks first',await js('return document.querySelector("#dlg").open')&&fs.existsSync(P.join(PR,ID(2)+'.jsonl')));await btn('Vazgeç');ok('Cancel deletes nothing',fs.existsSync(P.join(PR,ID(2)+'.jsonl')));
  await js(`for(const t of ['Silinecek','Adsız'])[...document.querySelectorAll('.it')].find(x=>x.innerText.includes(t)).querySelector('input').click()`);await btn('Sil','document.querySelector("#bulk")');
  fs.writeFileSync(P.join(C,'sessions','2.json'),JSON.stringify({pid:process.pid,sessionId:ID(4)})); // opened in a terminal after it was selected
  await btn((process.platform==='win32'?'Geri Dönüşüm':'Çöp')+' Kutusu\'na taşı');ok('delete finishes',await until('/taşındı/.test(document.querySelector("#toast").textContent)',20000),await text('#toast'));
  ok('the session and all its folders are gone',!fs.existsSync(P.join(PR,ID(2)+'.jsonl'))&&!fs.existsSync(P.join(PR,ID(2)))&&!fs.existsSync(P.join(C,'uploads',ID(2))));ok('a session opened meanwhile is kept',fs.existsSync(P.join(PR,ID(4)+'.jsonl'))&&(await text('#toast')).includes('Silinemeyen'));
  ok('other sessions are untouched',fs.existsSync(P.join(PR,ID(1)+'.jsonl'))&&fs.existsSync(P.join(C,'file-history',ID(1))));
  if(process.platform==='win32'){
    const sid=spawnSync('powershell',['-NoProfile','-Command',"[Security.Principal.WindowsIdentity]::GetCurrent().User.Value"]).stdout.toString().trim(),bin=P.join(T.slice(0,3),'$Recycle.Bin',sid),mine=()=>fs.readdirSync(bin).filter(f=>f.startsWith('$I')&&fs.readFileSync(P.join(bin,f),'utf16le').includes(P.basename(T)));
    ok('they are in the Recycle Bin',mine().length===3,mine().length);for(const f of mine()){fs.rmSync(P.join(bin,'$R'+f.slice(2)),{recursive:true,force:true});fs.rmSync(P.join(bin,f))}
  }else if(process.platform==='linux'){const t=P.join(T,'xdg/Trash');ok('they are in the trash',fs.readdirSync(P.join(t,'files')).length===3&&fs.readFileSync(P.join(t,'info',ID(2)+'.jsonl.trashinfo'),'utf8').includes('DeletionDate='),fs.readdirSync(t))}

  console.log('Settings');
  await btn('Ayarlar');await btn('Koyu');await js('document.querySelector("[aria-label=Mor]").click()');await zz(500);await shot('settings');ok('dark theme is applied',await js('return getComputedStyle(document.documentElement).colorScheme')==='dark');
  await btn('English');ok('language switches at once',(await text('#cfg'))==='Settings'&&(await text('#dlg h2'))==='Settings');await btn('Close');await zz(500);
  const contrast=await js(`const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),px=c=>{cv.clearRect(0,0,1,1);cv.fillStyle=c;cv.fillRect(0,0,1,1);return [...cv.getImageData(0,0,1,1).data].slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4)},lum=c=>{const [r,g,b]=px(c);return .2126*r+.7152*g+.0722*b},cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
    const e=document.createElement('i');document.body.append(e);const v=n=>{e.style.color='var(--'+n+')';return getComputedStyle(e).color},R=document.documentElement,o=[R.dataset.theme,R.style.getPropertyValue('--c')];let low=99,at='';
    for(const t of ['light','dark'])for(const c of ['#5f7688','#2f6fd6','#0f8a8a','#4b8b3b','#c98a12','#d2603a','#c2477f','#7a57c2','#ffff00','#000000','#ffffff']){R.dataset.theme=t;R.style.setProperty('--c',c);for(const [a,b] of [['ink','bg'],['ink','side'],['mut','side'],['mut','bg'],['mut','sel'],['red','side'],['red','sel'],['red','bg'],...['s-ask','s-run','s-live','s-wait'].flatMap(x=>['side','sel','bg'].map(y=>[x,y])),['btnt','btn'],['ink','me']]){const x=cr(v(a),v(b));if(x<low){low=x;at=[t,c,a,b].join(' ')}}}
    R.dataset.theme=o[0];R.style.setProperty('--c',o[1]);e.remove();return {low,at}`);ok('text stays readable (4.5:1) in every colour',contrast.low>=4.5,contrast);
  const old=sv;await cdp('Page.navigate',{url:'about:blank'});for(let i=0;i<120&&!old.gone;i++)await zz(100);ok('the server stops after its window closes',old.gone);
  sv=await boot();await go(sv.url);ok('theme, colour, language and setting are remembered',await js('const d=document.documentElement;return d.dataset.theme==="dark"&&d.style.getPropertyValue("--c")==="#7a57c2"&&d.lang==="en"&&JSON.parse(d.dataset.boot).set.start==="auto"'));
  await pick('Yeni');await shot('dark');ok('English page has no Turkish left',!/[ğş]|Oturum|mesaj/.test(await js('return document.querySelector("aside .top").innerText+document.querySelector(".act .comp").innerText+[...document.querySelectorAll(".act .acts button")].map(b=>b.textContent)')));
  await cdp('Emulation.setDeviceMetricsOverride',{width:380,height:800,deviceScaleFactor:1,mobile:false});await zz(200);await shot('narrow');ok('a narrow window does not overflow',await js('return document.documentElement.scrollWidth<=380'));

  console.log('Security');
  const u=new URL(sv.url),k=u.searchParams.get('t'),post=(op,h,b={})=>fetch(u.origin+'/'+op,{method:'POST',headers:h,body:JSON.stringify(b)}).then(async r=>r.status+' '+await r.text());
  ok('the page needs the key',(await fetch(u.origin)).status===403);ok('actions need the key',(await post('scan',{})).startsWith('403'));ok('other sites are refused',(await post('scan',{'x-token':k,origin:'http://evil.example'})).startsWith('403'));
  ok('paths outside the projects folder are refused',(await post('trash',{'x-token':k},{id:ID(1),proj:'..'}))==='400 BADID'&&(await post('trash',{'x-token':k},{id:'../x',proj:'C--Tüst'}))==='400 BADID');
  await post('chat',{'x-token':k},{id:ID(1),proj:'C--Tüst',cwd:W,text:'x',mode:'bypassPermissions'});await post('links',{'x-token':k},{do:'chat-set',sid:ID(1),mode:'bypassPermissions'});await post('settings',{'x-token':k},{start:'bypassPermissions'});ok('bypassPermissions never reaches Claude Code',!fs.readFileSync(P.join(C,'calls.log'),'utf8').includes('bypass'));
  ok('no errors in the page',!errs.length,errs);
});
