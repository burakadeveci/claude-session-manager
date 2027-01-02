// Deleting more than the conversation: the prompts in history.jsonl and files that Claude made.
import fs from 'fs';import P from 'path';import {spawnSync} from 'child_process';
import {T,C,W,PR,ID,zz,ok,mk,boot,errs,js,until,btn,text,pick,tick,shot,go,still,main} from './harness.mjs';
const WIN=process.platform==='win32',now=Date.now(),H=P.join(C,'history.jsonl'),f=n=>P.join(W,n),iso=t=>new Date(t).toISOString();
// One finished tool call, as Claude Code writes it. `r` null: as in a sub-agent's file, without details.
let k=0;const call=(name,path,r,t=now-6e4,err)=>{const id='t'+k++;return[{type:'assistant',timestamp:iso(t),message:{content:[{type:'tool_use',id,name,input:{file_path:path}}]}},{type:'user',timestamp:iso(t),message:{content:[{type:'tool_result',tool_use_id:id,content:r===null?'File created successfully at: '+path:'ok',...(err?{is_error:true}:{})}]},...(r?{toolUseResult:{type:r,filePath:path,content:'x'}}:{})}]};
const put=(p,age=6e4)=>{fs.mkdirSync(P.dirname(p),{recursive:true});fs.writeFileSync(p,'x');fs.utimesSync(p,new Date(now-age),new Date(now-age))},mem=P.join(C,'projects','C--Tüst','memory','not.md');
for(const n of['yeni şğ.txt','sonra değişti.txt','ortak.txt','eskiden vardı.txt','okunmuştu.txt','alt ajan.txt','hatalı.txt'])put(f(n));put(f('sonra değişti.txt'),1000);put(mem);put(f('ilgisiz.txt'));
mk(ID(1),'Bir',[['user','merhaba']],[...call('Write',f('yeni şğ.txt'),'create'),...call('Edit',f('yeni şğ.txt'),'update'),...call('Write',f('sonra değişti.txt'),'create'),...call('Write',f('ortak.txt'),'create'),...call('Write',f('eskiden vardı.txt'),'update'),...call('Read',f('okunmuştu.txt'),'text',now-9e4),...call('Write',f('okunmuştu.txt'),'create'),...call('Write',mem,'create'),...call('Write',f('silinmiş.txt'),'create'),...call('Write',f('hatalı.txt'),'create',now-6e4,true)]);
fs.mkdirSync(P.join(PR,ID(1),'subagents'),{recursive:true});fs.writeFileSync(P.join(PR,ID(1),'subagents','agent-a.jsonl'),call('Write',f('alt ajan.txt'),null).map(x=>JSON.stringify(x)).join('\n'));
mk(ID(2),'İki',[['user','ikinci']],call('Read',f('ortak.txt'),'text'));mk(ID(3),'Üç',[['user','üçüncü']]);mk(ID(4),'Dört',[['user','dört']]);mk(ID(5),'Beş',[['user','beş']]);
const h=(n,t,p={})=>JSON.stringify({display:t,pastedContents:p,timestamp:now,project:W,sessionId:ID(n)}),A='a'.repeat(16),B='b'.repeat(16),paste=x=>({1:{id:1,type:'text',contentHash:x}});
const keep=[h(2,'ikinci ğüşİ 🙂'),'bozuk satır {',h(2,'ortak yapıştırma',paste(B)),h(3,'üç')];
fs.writeFileSync(H,[h(1,'gizli bir'),keep[0],keep[1],h(1,'yapıştırdım',paste(A)),h(1,'onu da',paste(B)),keep[2],keep[3],h(4,'dört'),h(5,'beş')].join('\n')+'\n');fs.mkdirSync(P.join(C,'paste-cache'));for(const x of[A,B])fs.writeFileSync(P.join(C,'paste-cache',x+'.txt'),x);
const hist=()=>fs.readFileSync(H,'utf8'),there=n=>fs.existsSync(f(n)),gone='/taşındı/.test(document.querySelector("#toast").textContent)',bin=(WIN?'Geri Dönüşüm':'Çöp')+' Kutusu\'na taşı';
const post=(op,b)=>js(`const r=await fetch('/${op}',{method:'POST',headers:{'x-token':new URLSearchParams(location.search).get('t')},body:JSON.stringify(${JSON.stringify(b)})});return r.status+' '+await r.text()`),ref=n=>({id:ID(n),proj:'C--Tüst',mtime:fs.statSync(P.join(PR,ID(n)+'.jsonl')).mtimeMs});
const open=async t=>{await pick(t);await btn('Sil','document.querySelector(".act .acts")')},box=n=>`[...document.querySelectorAll('.mf')].find(x=>x.querySelector('b').textContent===${JSON.stringify(n)})`;
const sv=await boot();
await main(async()=>{
  await go(sv.url);await btn('Ayarlar');await btn('Türkçe');await btn('Kapat');
  console.log('Choosing');
  await open('Bir');ok('messages and files stay unless chosen',await js('return !document.querySelector("#dmsg").checked&&!document.querySelector(".mf")'));
  await btn('Claude\'un bu sohbette oluşturduğu dosyaları göster');ok('the files appear',await until('document.querySelector(".mf")'));await still();await shot('delete');
  const L=await js('return [...document.querySelectorAll(".mf b")].map(b=>b.textContent).sort()');ok('only files that Claude made and that are still there',JSON.stringify(L)===JSON.stringify(['alt ajan.txt','ortak.txt','sonra değişti.txt','yeni şğ.txt']),L);
  ok('none is ticked',await js('return ![...document.querySelectorAll(".mf input")].some(i=>i.checked)'));
  ok('a later change is pointed out',(await js(`return ${box('sonra değişti.txt')}.innerText`)).includes('sonradan değişmiş'));ok('and use in another chat',(await js(`return ${box('ortak.txt')}.innerText`)).includes('başka sohbette'));ok('the others have no warning',!await js(`return !!${box('yeni şğ.txt')}.querySelector('.warn')||!!${box('alt ajan.txt')}.querySelector('.warn')`));
  await js(`${box('yeni şğ.txt')}.querySelector('input').click();${box('alt ajan.txt')}.querySelector('input').click();document.querySelector('#dmsg').click()`);ok('the button says how many',await js(`return [...document.querySelectorAll('#dlg button')].some(b=>b.textContent===${JSON.stringify(bin+' (+2 dosya)')})`));await shot('delete-2');

  console.log('Refusing');
  for(const [t,p] of[['a file of no session','ilgisiz.txt'],['a file that was there before','eskiden vardı.txt']])ok(t+' is refused',(await post('trash',{...ref(1),msgs:true,files:[{path:f(p),mtime:fs.statSync(f(p)).mtimeMs}]}))==='400 FILES'&&there(p));
  ok('so is Claude\'s memory',(await post('trash',{...ref(1),files:[{path:mem,mtime:fs.statSync(mem).mtimeMs}]}))==='400 FILES'&&fs.existsSync(mem));
  ok('and a file that changed after it was listed',(await post('trash',{...ref(1),files:[{path:f('ortak.txt'),mtime:1}]}))==='400 FILES'&&there('ortak.txt'));ok('then nothing at all is deleted',fs.existsSync(P.join(PR,ID(1)+'.jsonl'))&&hist().includes('gizli bir'));

  console.log('Deleting');
  await btn(bin+' (+2 dosya)');ok('it finishes',await until(gone,20000)&&(await text('#toast')).includes('2 dosya'),await text('#toast'));
  ok('the chosen files and the chat are gone',!there('yeni şğ.txt')&&!there('alt ajan.txt')&&!fs.existsSync(P.join(PR,ID(1)+'.jsonl')));ok('all other files stay',['ortak.txt','sonra değişti.txt','eskiden vardı.txt','okunmuştu.txt','hatalı.txt','ilgisiz.txt'].every(there)&&fs.existsSync(mem));
  ok('only this chat\'s messages left the history',hist()===[...keep,h(4,'dört'),h(5,'beş')].join('\n')+'\n',hist());ok('a pasted text goes unless another chat uses it',!fs.existsSync(P.join(C,'paste-cache',A+'.txt'))&&fs.existsSync(P.join(C,'paste-cache',B+'.txt')));
  ok('no helper file is left',!fs.readdirSync(C).some(x=>/lock|tmp/.test(x))&&!fs.readdirSync(P.join(T,'data')).some(x=>/history/.test(x)));

  // A terminal is writing just now: it holds the lock, adds a line and lets go.
  fs.mkdirSync(H+'.lock');setTimeout(()=>{fs.appendFileSync(H,h(2,'araya giren')+'\n');fs.rmdirSync(H+'.lock')},1500);
  await js('document.querySelector("#toast").textContent=""');await tick('Dört');await tick('Beş');await btn('Sil','document.querySelector("#bulk")');ok('several chats: no list of files',await js('return !!document.querySelector("#dmsg")&&![...document.querySelectorAll("#dlg button")].some(b=>b.textContent.includes("oluşturduğu"))'));
  await js('document.querySelector("#dmsg").click()');await btn(bin);await until(gone,30000);ok('a line written meanwhile is kept',hist()===[...keep,h(2,'araya giren')].join('\n')+'\n',hist());
  await js('document.querySelector("#toast").textContent=""');await open('Üç');await btn(bin);await until(gone,20000);ok('without the tick the history stays',hist().includes('"üç"')&&!fs.existsSync(P.join(PR,ID(3)+'.jsonl')));
  if(WIN){const sid=spawnSync('powershell',['-NoProfile','-Command','[Security.Principal.WindowsIdentity]::GetCurrent().User.Value']).stdout.toString().trim(),b=P.join(T.slice(0,3),'$Recycle.Bin',sid),mine=fs.readdirSync(b).filter(x=>x.startsWith('$I')&&fs.readFileSync(P.join(b,x),'utf16le').includes(P.basename(T))),copy=mine.find(x=>fs.readFileSync(P.join(b,x),'utf16le').includes('claude-history-'+ID(1)));
    ok('the messages can be restored from the Recycle Bin',!!copy&&fs.readFileSync(P.join(b,'$R'+copy.slice(2)),'utf8').split('\n').length===4);ok('and so can the files',mine.some(x=>fs.readFileSync(P.join(b,x),'utf16le').includes('yeni şğ.txt')));for(const x of mine){fs.rmSync(P.join(b,'$R'+x.slice(2)),{recursive:true,force:true});fs.rmSync(P.join(b,x))}}
  ok('no errors in the page',!errs.length,errs);
});
