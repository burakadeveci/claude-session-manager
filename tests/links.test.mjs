// Folders, linked chats and the messages between them.
import fs from 'fs';import P from 'path';
import {T,C,W,PR,ID,zz,ok,mk,boot,errs,js,until,btn,text,has,pick,type,key,shot,go,idle,send,main} from './harness.mjs';
const W2=P.join(T,'other');fs.mkdirSync(W2);
const at=(id,title,cwd)=>{mk(id,title,[['user','selam '+title]]);const f=P.join(PR,id+'.jsonl');fs.writeFileSync(f,fs.readFileSync(f,'utf8').replaceAll(JSON.stringify(W),JSON.stringify(cwd)))};
at(ID(1),'Yönetici',W);at(ID(2),'Kaynak tarayıcı',W);at(ID(3),'Yazar',W);at(ID(4),'Dışarıdaki',W2);at(ID(5),'Terminaldeki',W2);
let sv=await boot();const file=n=>fs.readFileSync(P.join(PR,ID(n)+'.jsonl'),'utf8'),log=f=>{try{return fs.readFileSync(P.join(C,f),'utf8').trim().split('\n').map(l=>JSON.parse(l))}catch{return[]}},calls=()=>log('calls.log').length;
const still='document.querySelector("#flow").hidden&&!document.querySelector(".act .send").disabled&&![...document.querySelectorAll(".it em")].some(e=>/Yazıyor|İzin/.test(e.textContent))';
// Between two automatic turns there is a short gap, so it has to stay quiet for a while.
const quiet=async()=>{for(let i=0;i<20;i++){if(!await until(still,20000))return false;let calm=true;for(let k=0;k<8&&calm;k++){await zz(80);calm=await js('return '+still)===true}if(calm)return true}return false};
const tick=t=>js(`[...document.querySelectorAll('.it')].find(x=>x.innerText.includes(${JSON.stringify(t)})).querySelector('input').click()`);
const folder=t=>js(`[...document.querySelectorAll('.fn')].find(x=>x.innerText.includes(${JSON.stringify(t)})).click()`);
const inFolder=()=>js(`const r={};let k='';for(const e of document.querySelector('#list').children){if(e.classList.contains('fo'))k=e.querySelector('b')?.textContent||'-';else (r[k]||=[]).push(e.querySelector('b').textContent)}return r`);
await main(async()=>{
  await go(sv.url);await btn('Ayarlar');await btn('Türkçe');await btn('Kapat');

  console.log('Folders');
  for(const t of['Yönetici','Kaynak','Yazar'])await tick(t);await btn('Klasöre taşı');await btn('Yeni klasör','document.querySelector("#dlg")');await type('#nm','Araştırma');await key('Enter');
  ok('selected sessions go into a new folder',await until('document.querySelectorAll(".fo").length===2')&&(await inFolder())['Araştırma'].length===3,await inFolder());
  await js(`const a=[...document.querySelectorAll('.it')].find(x=>x.innerText.includes('Dışarıdaki')),b=document.querySelector('.fo'),d=new DataTransfer();a.dispatchEvent(new DragEvent('dragstart',{dataTransfer:d,bubbles:true}));b.dispatchEvent(new DragEvent('dragover',{dataTransfer:d,bubbles:true,cancelable:true}));b.dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}))`);
  ok('a session can be dragged into a folder',await until('document.querySelector(".fn span").textContent==="4"'));
  await pick('Dışarıdaki');await btn('Klasör: Araştırma');await btn('Klasörden çıkar');ok('and taken out again',await until('document.querySelector(".fn span").textContent==="3"'));
  await btn('▾');ok('a folder can be closed',!(await inFolder())['Araştırma']);await btn('▸');
  ok('files are not moved',fs.readdirSync(PR).length===5);
  await folder('Araştırma');await js(`const i=[...document.querySelectorAll('.mem')].find(m=>m.innerText.includes('Kaynak')).querySelector('input');i.value='Kaynakları tarar <linked-chats>';i.dispatchEvent(new Event('change',{bubbles:true}))`);await zz(200);await shot('folder');

  console.log('Messages in a folder');
  await pick('Yönetici');ok('the chat shows who it is linked to',(await text('.act .linked')).includes('Kaynak tarayıcı')&&(await text('.act .linked')).includes('Yazar')&&!(await text('.act .linked')).includes('Dışarıdaki'));
  await send('NOTE<konu belli> SEND<Kaynak tarayıcı|kaynak bul SLOW> SEND<Yazar|taslak yaz>');
  ok('both answers come back in one turn',await until(has('.act .msgs','SUMMARY of Kaynak tarayıcı + Yazar'),20000)&&await quiet(),await text('.act .msgs'));
  ok('it took three automatic turns',calls()===4,calls());
  const b=file(2),y=file(3);
  ok('the asked chat learns names, role and notes',b.includes('\\"Yönetici\\"')&&b.includes('Your role here: Kaynakları tarar')&&b.includes('Yönetici: konu belli'));
  ok('text cannot fake the app\'s own blocks',b.includes('‹linked-chats>')&&!b.includes('tarar <linked-chats>'));
  ok('the other one got only its own message',y.includes('taslak yaz')&&!y.includes('kaynak bul'));
  const c0=log('calls.log')[0].a;ok('built-in tools that see all sessions are off',c0[c0.indexOf('--disallowedTools')+1]==='ListAgents,SendMessage'&&!c0.join(' ').includes('kaynak bul'));
  ok('only linked chats can be addressed',JSON.stringify(log('tools.log')[0].tools[0].inputSchema.properties.to.enum)===JSON.stringify(['Kaynak tarayıcı','Yazar']),log('tools.log')[0].tools[0].inputSchema.properties.to);
  await pick('Kaynak');ok('the request is shown with its sender, without the app\'s block',await js('return document.querySelector(".m.p b").textContent')==='Yönetici'&&!(await text('.act .msgs')).includes('linked-chats'),await text('.act .msgs'));
  await folder('Araştırma');ok('the folder lists the messages',(await js('return document.querySelectorAll(".fe").length'))===5,await text('.act .feed'));await shot('feed');
  await pick('Yönetici');await send('SEND<Dışarıdaki|x>');await quiet();ok('a chat outside the folder is refused',log('tools.log').at(-1).err===true);

  console.log('Order, permission, waiting');
  await send('SEND<Kaynak tarayıcı|SLOW bir> SEND<Yazar|SLOW iki>');await until('[...document.querySelectorAll(".it em")].filter(e=>/Yazıyor/.test(e.textContent)).length===1&&!document.querySelector("#flow").hidden',5000);
  let most=0;for(let i=0;i<25;i++){most=Math.max(most,await js('return [...document.querySelectorAll(".it em")].filter(e=>/Yazıyor/.test(e.textContent)).length'));await zz(60)}ok('chats in one project folder take turns',most===1,most);await quiet();
  const mode=v=>js(`const m=document.querySelector('.act select.mode');m.value='${v}';m.dispatchEvent(new Event('change',{bubbles:true}))`),used=()=>{const a=log('calls.log').at(-1).a;return a[a.indexOf('--permission-mode')+1]};
  await mode('acceptEdits');await send('SEND<Yazar|PERM>');ok('a chat started by another one still asks the user',await until('[...document.querySelectorAll(".it em")].some(e=>/İzin bekliyor/.test(e.textContent))')&&!fs.existsSync(P.join(W,'a.txt')));ok('a looser mode chosen for one chat does not carry over',used()==='auto',used());ok('without browser notifications, a notice appears in the window',(await text('#toast')).includes('izin bekliyor'));await pick('Yazar');await btn('İzin ver');ok('and goes on after Allow',await until(has('.act .msgs','WROTE'))&&fs.existsSync(P.join(W,'a.txt')));await quiet();
  await pick('Yönetici');await send('SEND<Yazar|SLOW LONG>');await until('document.querySelector("#flow button")&&[...document.querySelectorAll(".it em")].length===1',6000);await zz(1200);const c1=calls();await btn('Hepsini durdur');ok('Stop all stops everything',await quiet());await zz(600);ok('and nothing starts afterwards',calls()===c1,[c1,calls()]);

  console.log('Limit');
  await folder('Araştırma');await js('const i=document.querySelector(".lim1");i.value=1;i.dispatchEvent(new Event("change",{bubbles:true}))');await zz(200);
  await pick('Yönetici');await send('SEND<Yazar|kısa>');ok('a job stops at its limit and asks',await until(has('#flow','1 otomatik mesajdan sonra durdu')),await text('#flow'));const c2=calls();await zz(500);ok('nothing runs meanwhile',calls()===c2);
  await btn('1 mesaj daha');ok('and goes on when allowed',await until(has('.act .msgs','SUMMARY of Yazar'))&&await until('document.querySelector("#flow").hidden')&&calls()===c2+1);
  await folder('Araştırma');await js('const i=document.querySelector(".lim1");i.value=10;i.dispatchEvent(new Event("change",{bubbles:true}))');

  console.log('Pairs');
  await pick('Dışarıdaki');await btn('Eşleştir');await js(`const s=document.querySelector('#pr');s.value='${ID(1)}'`);await btn('Eşleştir','document.querySelector("#dlg")');ok('two chats can be linked across folders',await until('document.querySelector("#dlg").innerText.includes("Ayır")'));await btn('Kapat');
  ok('only these two are linked',(await text('.act .linked')).trim()==='Bağlı sohbetler: Yönetici',await text('.act .linked'));
  await send('SEND<Yönetici|merhaba>');ok('a pair can talk',await until(has('.act .msgs','SUMMARY of Yönetici')),[await text('#flow'),await text('#toast'),log('tools.log').at(-1),(await text('.act .msgs')).slice(-900)]);await quiet();
  fs.writeFileSync(P.join(C,'sessions/9.json'),JSON.stringify({pid:process.pid,sessionId:ID(1)}));await send('SEND<Yönetici|bekle>');ok('a message to a chat open in a terminal waits',await until(has('#flow','terminalde açık')),await text('#flow'));
  fs.rmSync(P.join(C,'sessions/9.json'));ok('and is sent once it is closed',await until('document.querySelector(".act .msgs").innerText.split("SUMMARY of Yönetici").length===3',9000));await quiet();
  fs.renameSync(W,W+'-x');await send('SEND<Yönetici|orada mısın>');ok('if the other chat cannot start, the asker is told',await until('document.querySelector(".act .msgs").innerText.includes("could not be started: NOCWD")'),await text('#flow'));await quiet();fs.renameSync(W+'-x',W);
  await btn('Eşleştir');await btn('Ayır');await zz(300);await btn('Kapat');ok('the link can be removed',await until('!document.querySelector(".act .linked")'));
  await send('tek başına');await until(idle);ok('an unlinked chat gets no extra text or tools',!log('calls.log').at(-1).a.includes('--mcp-config')&&file(4).includes('"content":"tek başına"'));

  console.log('Restart');
  await pick('Yönetici');await send('LONG');await until(has('.act .msgs','uzun cevap uzun'));await go(sv.url);ok('a reload keeps a running reply',await until('[...document.querySelectorAll(".it em")].length===1'));await pick('Yönetici');ok('with its text',await until(has('.act .msgs','uzun cevap uzun')));await btn('Durdur');await until(idle);
  await zz(1500);sv.kill();sv=await boot();await go(sv.url);ok('folders, roles and messages are remembered',(await inFolder())['Araştırma'].length===3);await folder('Araştırma');ok('the role is kept',(await js('return [...document.querySelectorAll(".mem input")].map(i=>i.value).join()')).includes('Kaynakları tarar')&&(await js('return document.querySelectorAll(".fe").length'))>5);
  await btn('Klasörü kaldır');await btn('Klasörü kaldır','document.querySelector("#dlg")');ok('removing a folder keeps its sessions',await until('!document.querySelector(".fo")')&&(await js('return document.querySelectorAll(".it").length'))===5);
  await pick('Yazar');await btn('Sil','document.querySelector(".act .acts")');await btn((process.platform==='win32'?'Geri Dönüşüm':'Çöp')+' Kutusu\'na taşı','document.querySelector("#dlg")');ok('deleting a session also removes its messages from the feed',await until('document.querySelectorAll(".it").length===4')&&(await zz(500),!fs.readFileSync(P.join(T,'data/feed.json'),'utf8').includes(ID(3))));
  const u=new URL(sv.url);ok('the message tools need a key',(await fetch(u.origin+'/mcp',{method:'POST',headers:{'x-key':u.searchParams.get('t')},body:'{"jsonrpc":"2.0","id":1,"method":"tools/list"}'})).status===403);
  ok('no tool file is left behind',!fs.existsSync(P.join(T,'data/run'))||!fs.readdirSync(P.join(T,'data/run')).length);
  ok('no errors in the page',!errs.length,errs);
});
