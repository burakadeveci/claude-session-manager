// End-to-end test: real server, real (headless) Edge, made-up sessions, stand-in Claude. Your own sessions are not touched.
// The deleted test sessions go to the real Recycle Bin, because that is the part worth testing.
import fs from 'fs';import P from 'path';import os from 'os';import {spawn,spawnSync} from 'child_process';
const ROOT=P.join(import.meta.dirname,'..'),T=fs.mkdtempSync(P.join(os.tmpdir(),'oy-e2e-')),C=P.join(T,'claude'),W=P.join(T,'iş klasörü'),PR=P.join(C,'projects','C--Tüst'),SHOTS=process.env.OY_SHOTS;
const ID=n=>`${n}1111111-1111-4111-8111-111111111111`,zz=ms=>new Promise(r=>setTimeout(r,ms));
let bad=0,n=0;const ok=(name,v,info)=>{n++;if(!v)bad++;console.log((v?'  ok  ':'FAIL  ')+name+(v||info===undefined?'':'  -> '+JSON.stringify(info)))};
fs.mkdirSync(PR,{recursive:true});fs.mkdirSync(W);fs.mkdirSync(P.join(C,'sessions'));
const mk=(id,title,msgs,extra=[])=>fs.writeFileSync(P.join(PR,id+'.jsonl'),[...(title?[{type:'ai-title',aiTitle:title,sessionId:id}]:[]),...msgs.map(([type,content],i)=>({type,cwd:W,sessionId:id,timestamp:`2026-0${id[0]}-01T10:0${i%10}:00Z`,message:{content}})),...extra].map(x=>JSON.stringify(x)).join('\n')+'\n');
mk(ID(1),'Işıklı ISTATISTIK',[['user','API anahtarı nerede?'],['assistant',[{type:'text',text:'| A | B |\n|---|---|\n| 1 | 2 |'},{type:'tool_use',name:'Read',input:{}}]]],[{type:'system',subtype:'local_command',content:'<local-command-stdout>\u001b[1mçıktı\u001b[0m</local-command-stdout>',timestamp:'2026-01-01T10:05:00Z'}]);
mk(ID(2),'Silinecek',[['user','sil beni']]);fs.mkdirSync(P.join(PR,ID(2)));fs.writeFileSync(P.join(PR,ID(2),'x.txt'),'x');fs.mkdirSync(P.join(C,'uploads',ID(2)),{recursive:true});fs.mkdirSync(P.join(C,'file-history',ID(1)),{recursive:true});
mk(ID(3),'Terminalde açık',[['user','açık oturum']]);fs.writeFileSync(P.join(C,'sessions','1.json'),JSON.stringify({pid:process.pid,sessionId:ID(3)}));
mk(ID(4),null,[]);mk(ID(5),'Uzun',Array.from({length:90},(_,i)=>[i%2?'assistant':'user',i%2?[{type:'text',text:'cevap '+i}]:'soru '+i]));

const env={...process.env,CLAUDE_CONFIG_DIR:C,OY_DATA:P.join(T,'data'),OY_CLAUDE:P.join(ROOT,'tests/fake-claude.mjs'),OY_TEST:'1'};
const boot=()=>new Promise(r=>{const p=spawn(process.execPath,[P.join(ROOT,'src/server.mjs')],{env});p.stderr.on('data',c=>{console.log('server:',c+'');bad++});p.stdout.once('data',c=>{p.url=(c+'').trim();r(p)});p.on('exit',()=>p.gone=true)});
let sv=await boot();const edge=[process.env['ProgramFiles(x86)'],process.env.ProgramFiles].map(x=>P.join(x||'','Microsoft/Edge/Application/msedge.exe')).find(x=>fs.existsSync(x));
const ed=spawn(edge,['--headless=new','--remote-debugging-port=0','--user-data-dir='+P.join(T,'edge'),'--window-size=1280,860','--lang=tr','--no-first-run','about:blank'],{stdio:'ignore'});
let port;for(let i=0;i<80&&!port;i++){await zz(150);try{port=fs.readFileSync(P.join(T,'edge/DevToolsActivePort'),'utf8').split('\n')[0]}catch{}}
const tg=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page'),ws=new WebSocket(tg.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const wait={},errs=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)wait[m.id](m.result||{});if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Log.entryAdded'&&!/status of 400|ERR_/.test(m.params.entry.text))errs.push(m.params.entry.text)};
const cdp=(method,params={})=>new Promise(r=>{wait[++id]=r;ws.send(JSON.stringify({id,method,params}))});
const js=async x=>{const r=await cdp('Runtime.evaluate',{expression:`(async()=>{${x}})()`,awaitPromise:true,returnByValue:true,userGesture:true});return r.exceptionDetails?'!'+r.exceptionDetails.exception?.description:r.result?.value};
const until=async(x,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(await js('return !!('+x+')')===true)return true;await zz(60)}return false};
const btn=(t,w='document')=>js(`const b=[...${w}.querySelectorAll('button')].find(b=>b.textContent===${JSON.stringify(t)}&&b.offsetParent);if(!b)throw new Error('no button: '+${JSON.stringify(t)});if(b.disabled)return 'disabled';b.click();return 'ok'`);
const text=s=>js(`return document.querySelector(${JSON.stringify(s)})?.innerText??''`),has=(s,t)=>`document.querySelector(${JSON.stringify(s)})?.innerText.includes(${JSON.stringify(t)})`;
const pick=t=>js(`[...document.querySelectorAll('.it button')].find(b=>b.innerText.includes(${JSON.stringify(t)})).click()`);
const type=(s,v)=>js(`const e=document.querySelector('${s}');e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}))`);
const key=async(k,mod=0)=>{for(const t of['keyDown','keyUp'])await cdp('Input.dispatchKeyEvent',{type:t,key:k,code:k,windowsVirtualKeyCode:k==='Enter'?13:0,modifiers:mod,...(t==='keyDown'&&k==='Enter'?{text:'\r'}:{})})};
const titles=()=>js(`return [...document.querySelectorAll('.it b')].map(b=>b.textContent)`);
const shot=async f=>{if(SHOTS)fs.writeFileSync(P.join(SHOTS,f+'.png'),Buffer.from((await cdp('Page.captureScreenshot')).data,'base64'))};
const go=async u=>{await cdp('Page.navigate',{url:u});return until('document.querySelector("#app")&&!document.querySelector("#app").hidden')};
const idle='!document.querySelector("#send").hidden&&!document.querySelector("#txt").disabled';
const send=async t=>{await type('#txt',t);await key('Enter')};
for(const d of['Page','Runtime','Log'])await cdp(d+'.enable');

try{
  console.log('List and home page');
  ok('opens without pressing anything',await go(sv.url));
  await btn('Ayarlar');await btn('Türkçe');await btn('Kapat');
  ok('five sessions, newest first',JSON.stringify(await titles())===JSON.stringify(['Adsız oturum','Uzun','Terminalde açık','Silinecek','Işıklı ISTATISTIK']),await titles());
  const h=await text('#msgs');ok('home page lists what only the terminal can do',h.includes('Yalnız terminalde yapılabilenler')&&h.includes('/config'));await shot('home');
  await type('#q','istatistik');ok('search ignores Turkish letters',await until('document.querySelectorAll(".it").length===1'),await titles());
  await type('#q','apı');await zz(250);ok('search finds text in messages',(await titles())[0]==='Işıklı ISTATISTIK');
  await pick('Işıklı');ok('search hits are highlighted',await js('return CSS.highlights.get("hit")?.size>0'));
  await type('#q','');await until('document.querySelectorAll(".it").length===5');
  await btn('Boş 1');ok('the Empty filter works',(await titles()).length===1);await btn('Tümü 5');

  console.log('Reading');
  await pick('Işıklı');ok('markdown table is drawn',await js('return !!document.querySelector("#msgs table")'));ok('command output has no colour codes',(await text('#msgs pre'))==='çıktı',await text('#msgs pre'));
  await pick('Uzun');ok('long conversation opens at its end',(await text('#msgs')).includes('cevap 89')&&!(await text('#msgs')).includes('soru 0\n'));await btn('Önceki 30 mesajı göster');ok('earlier messages load',/soru 0\b/.test(await text('#msgs')));
  await pick('Terminalde açık');ok('no writing to a session open in a terminal',await js('return document.querySelector("#box").hidden')&&(await btn('Sil','document.querySelector("#head")'))==='disabled'&&(await btn('Yeniden adlandır'))==='disabled');

  console.log('Chat');
  await pick('Işıklı');await type('#txt','ilk satır');await key('Enter',8);ok('Shift+Enter does not send',await js('return !document.querySelector("#txt").disabled'));
  await send('Selam çğş');ok('the box locks while Claude replies',await until('!document.querySelector("#stop").hidden'));
  ok('the reply streams and is saved',await until(idle+'&&'+has('#msgs','echo: Selam çğş')),await text('#msgs'));
  ok('HTML in a reply cannot run',await js('return document.title')!=='XSS'&&await js('return !document.querySelector("#msgs img")'));
  ok('the message is in the file once',(fs.readFileSync(P.join(PR,ID(1)+'.jsonl'),'utf8').match(/"content":"Selam çğş"/g)||[]).length===1&&(await js('return [...document.querySelectorAll(".m.u")].filter(x=>x.innerText.includes("Selam")).length'))===1);
  await send('PERM 1');ok('a permission question appears',await until('document.querySelector(".ask")'));ok('it shows the file and its content as text',(await text('.ask pre')).includes('a.txt')&&(await text('.ask pre')).includes('<b>elma</b>'));await shot('permission');
  ok('nothing is written before the answer',!fs.existsSync(P.join(W,'a.txt')));await btn('Reddet');ok('Deny is passed on',await until(idle+'&&'+has('#msgs','REFUSED'))&&!fs.existsSync(P.join(W,'a.txt')));
  await send('PERM 2');await until('document.querySelector(".ask")');await pick('Uzun');await pick('Işıklı');ok('the question survives switching sessions',await js('return !!document.querySelector(".ask")'));
  await btn('İzin ver');ok('Allow is passed on',await until(idle+'&&'+has('#msgs','WROTE'))&&fs.readFileSync(P.join(W,'a.txt'),'utf8')==='<b>elma</b>');
  await send('ASK');await until('document.querySelector(".ask input[type=radio]")');await js('document.querySelectorAll(".ask input[type=radio]")[1].click()');await btn('Cevapla');ok('answers to Claude\'s questions are passed on',await until(idle+'&&'+has('#msgs','CHOSE Yeşil')));
  await send('LONG');await until('!document.querySelector("#stop").hidden&&'+has('#msgs','uzun cevap uzun'));
  ok('a session with a running reply cannot be deleted',(await js(`const t=new URLSearchParams(location.search).get('t');const r=await fetch('/rename',{method:'POST',headers:{'x-token':t},body:JSON.stringify({id:'${ID(1)}',proj:'C--Tüst',name:'x'})});return r.text()`))==='BUSY');
  await btn('Durdur');ok('Stop ends the reply',await until(idle)&&(await text('.err')).includes('durduruldu'));
  await send('CRASH');ok('an error of Claude Code is shown',await until(idle+'&&'+has('.err','fake failure')),await text('.err'));
  await js('const m=document.querySelector("#mode");m.value="plan";m.dispatchEvent(new Event("change",{bubbles:true}))');await send('mod');await until(idle+'&&'+has('#msgs','echo: mod'));
  const calls=fs.readFileSync(P.join(C,'calls.log'),'utf8').trim().split('\n').map(l=>JSON.parse(l)),mode=c=>c.a[c.a.indexOf('--permission-mode')+1];ok('permission mode and folder reach Claude Code',mode(calls[0])==='default'&&mode(calls.at(-1))==='plan'&&calls[0].cwd===W,calls.at(-1));
  ok('no process is left behind',fs.readdirSync(P.join(C,'sessions')).length===1,fs.readdirSync(P.join(C,'sessions')));

  console.log('Rename and delete');
  await btn('Yeniden adlandır');await type('#nm','Yeni "ad" şğİ');await key('Enter');ok('rename is saved',await until(has('#head h2','Yeni "ad" şğİ')));ok('rename writes one custom-title line',JSON.parse(fs.readFileSync(P.join(PR,ID(1)+'.jsonl'),'utf8').trim().split('\n').at(-1)).customTitle==='Yeni "ad" şğİ');
  await pick('Silinecek');await btn('Sil','document.querySelector("#head")');ok('delete asks first',await js('return document.querySelector("#dlg").open')&&fs.existsSync(P.join(PR,ID(2)+'.jsonl')));await btn('Vazgeç');ok('Cancel deletes nothing',fs.existsSync(P.join(PR,ID(2)+'.jsonl')));
  await js(`for(const t of ['Silinecek','Adsız'])[...document.querySelectorAll('.it')].find(x=>x.innerText.includes(t)).querySelector('input').click()`);await btn('Sil','document.querySelector("#bulk")');
  fs.writeFileSync(P.join(C,'sessions','2.json'),JSON.stringify({pid:process.pid,sessionId:ID(4)})); // opened in a terminal after it was selected
  await btn('Geri Dönüşüm Kutusu\'na taşı');ok('delete finishes',await until('/taşındı/.test(document.querySelector("#toast").textContent)',20000),await text('#toast'));
  ok('the session and all its folders are gone',!fs.existsSync(P.join(PR,ID(2)+'.jsonl'))&&!fs.existsSync(P.join(PR,ID(2)))&&!fs.existsSync(P.join(C,'uploads',ID(2))));ok('a session opened meanwhile is kept',fs.existsSync(P.join(PR,ID(4)+'.jsonl'))&&(await text('#toast')).includes('Silinemeyen'));
  ok('other sessions are untouched',fs.existsSync(P.join(PR,ID(1)+'.jsonl'))&&fs.existsSync(P.join(C,'file-history',ID(1))));
  const sid=spawnSync('powershell',['-NoProfile','-Command',"[Security.Principal.WindowsIdentity]::GetCurrent().User.Value"]).stdout.toString().trim(),bin=P.join(T.slice(0,3),'$Recycle.Bin',sid),mine=()=>fs.readdirSync(bin).filter(f=>f.startsWith('$I')&&fs.readFileSync(P.join(bin,f),'utf16le').includes(P.basename(T)));
  ok('they are in the Recycle Bin',mine().length===3,mine().length);for(const f of mine()){fs.rmSync(P.join(bin,'$R'+f.slice(2)),{recursive:true,force:true});fs.rmSync(P.join(bin,f))}

  console.log('Settings');
  await btn('Ayarlar');await btn('Koyu');await js('document.querySelector("[aria-label=Mor]").click()');await zz(500);await shot('settings');ok('dark theme is applied',await js('return getComputedStyle(document.documentElement).colorScheme')==='dark');
  await btn('English');ok('language switches at once',(await text('#cfg'))==='Settings'&&(await text('#dlg h2'))==='Settings');await btn('Close');await zz(500);
  const contrast=await js(`const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),px=c=>{cv.clearRect(0,0,1,1);cv.fillStyle=c;cv.fillRect(0,0,1,1);return [...cv.getImageData(0,0,1,1).data].slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4)},lum=c=>{const [r,g,b]=px(c);return .2126*r+.7152*g+.0722*b},cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
    const e=document.createElement('i');document.body.append(e);const v=n=>{e.style.color='var(--'+n+')';return getComputedStyle(e).color},R=document.documentElement,o=[R.dataset.theme,R.style.getPropertyValue('--c')];let low=99,at='';
    for(const t of ['light','dark'])for(const c of ['#5f7688','#2f6fd6','#0f8a8a','#4b8b3b','#c98a12','#d2603a','#c2477f','#7a57c2','#ffff00','#000000','#ffffff']){R.dataset.theme=t;R.style.setProperty('--c',c);for(const [a,b] of [['ink','bg'],['ink','side'],['mut','side'],['mut','bg'],['mut','sel'],['red','side'],['red','sel'],['red','bg'],['btnt','btn'],['ink','me']]){const x=cr(v(a),v(b));if(x<low){low=x;at=[t,c,a,b].join(' ')}}}
    R.dataset.theme=o[0];R.style.setProperty('--c',o[1]);e.remove();return {low,at}`);ok('text stays readable (4.5:1) in every colour',contrast.low>=4.5,contrast);
  const old=sv;await cdp('Page.navigate',{url:'about:blank'});for(let i=0;i<120&&!old.gone;i++)await zz(100);ok('the server stops after its window closes',old.gone);
  sv=await boot();await go(sv.url);ok('theme, colour, language and mode are remembered',await js('const d=document.documentElement;return d.dataset.theme==="dark"&&d.style.getPropertyValue("--c")==="#7a57c2"&&d.lang==="en"&&document.querySelector("#mode").value==="plan"'));
  await pick('Yeni');await shot('dark');ok('English page has no Turkish left',!/[ğş]|Oturum|mesaj/.test(await js('return document.querySelector("aside .top").innerText+document.querySelector("#comp").innerText+[...document.querySelectorAll("#head button")].map(b=>b.textContent)')));
  await cdp('Emulation.setDeviceMetricsOverride',{width:380,height:800,deviceScaleFactor:1,mobile:false});await zz(200);await shot('narrow');ok('a narrow window does not overflow',await js('return document.documentElement.scrollWidth<=380'));

  console.log('Security');
  const u=new URL(sv.url),k=u.searchParams.get('t'),post=(op,h,b={})=>fetch(u.origin+'/'+op,{method:'POST',headers:h,body:JSON.stringify(b)}).then(async r=>r.status+' '+await r.text());
  ok('the page needs the key',(await fetch(u.origin)).status===403);ok('actions need the key',(await post('scan',{})).startsWith('403'));ok('other sites are refused',(await post('scan',{'x-token':k,origin:'http://evil.example'})).startsWith('403'));
  ok('paths outside the projects folder are refused',(await post('trash',{'x-token':k},{id:ID(1),proj:'..'}))==='400 BADID'&&(await post('trash',{'x-token':k},{id:'../x',proj:'C--Tüst'}))==='400 BADID');
  await post('chat',{'x-token':k},{id:ID(1),proj:'C--Tüst',cwd:W,text:'x',mode:'bypassPermissions'});ok('bypassPermissions never reaches Claude Code',!fs.readFileSync(P.join(C,'calls.log'),'utf8').includes('bypass'));
  ok('no errors in the page',!errs.length,errs);
}catch(e){ok('test ran to its end',false,e.stack)}
finally{await Promise.race([cdp('Browser.close'),zz(1500)]);sv.kill();await Promise.race([new Promise(r=>ed.exitCode!==null?r():ed.on('exit',r)),zz(5000)]);await zz(700);try{fs.rmSync(T,{recursive:true,force:true,maxRetries:15,retryDelay:300})}catch{console.log('left behind:',T)}}
console.log(`\n${n-bad} of ${n} passed`);process.exit(bad?1:0);
