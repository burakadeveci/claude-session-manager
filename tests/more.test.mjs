// Steps of a reply, context, looks of a chat, copies and moved folders.
import fs from 'fs';import P from 'path';import {spawnSync,spawn} from 'child_process';
import {ROOT,T,C,W,PR,ID,zz,ok,mk,env,boot,errs,cdp,js,until,btn,text,has,pick,ctx,type,key,shot,go,idle,send,main} from './harness.mjs';
mk(ID(1),'Bir',[['user','selam'],['assistant',[{type:'text',text:'merhaba'}]]]);mk(ID(2),'İki',[['user','iki']]);mk(ID(3),'Üç',[['user','üç']]);
const OLD=P.join(T,'eski yer'),NEW=P.join(T,'yeni yer');fs.mkdirSync(NEW);for(const i of[4,5]){mk(ID(i),['','','','','Taşınan','Öbür'][i],[['user','x']]);const f=P.join(PR,ID(i)+'.jsonl');fs.writeFileSync(f,fs.readFileSync(f,'utf8').replaceAll(JSON.stringify(W),JSON.stringify(OLD)))}
const calls=()=>{try{return fs.readFileSync(P.join(C,'calls.log'),'utf8').trim().split('\n').map(l=>JSON.parse(l))}catch{return[]}},arg=(k,c=calls().at(-1))=>c.a.includes(k)?c.a[c.a.indexOf(k)+1]:null;
const say=async t=>{const n=calls().length;await send(t);for(let i=0;i<120&&calls().length===n;i++)await zz(50);await until(idle+'&&!document.querySelector(".act[data-s=run]")')};
const file=n=>JSON.parse(fs.readFileSync(P.join(T,'data',n),'utf8')),row=t=>`[...document.querySelectorAll('.it')].find(e=>e.querySelector('b').textContent===${JSON.stringify(t)})`;
const open=(t,n=0)=>js(`const d=[...document.querySelectorAll('.act .msgs details.tl')].filter(d=>d.querySelector('summary').innerText.includes(${JSON.stringify(t)})).at(${n}-1<0?-1:${n});d.open=true;await new Promise(r=>setTimeout(r,120));return d.innerText`);
const post=(op,b)=>js(`const r=await fetch('/${op}',{method:'POST',headers:{'x-token':new URLSearchParams(location.search).get('t')},body:JSON.stringify(${JSON.stringify(b)})});return r.status+' '+await r.text()`);
let sv=await boot(),out='';const watch=p=>{out='';p.stdout.on('data',c=>out+=c)};watch(sv);
await main(async()=>{
  await go(sv.url);await btn('Ayarlar');await btn('Türkçe');await btn('Kapat');

  console.log('What Claude did');
  await pick('Bir');const n0=calls().length;await send('STEPS');ok('a running command shows as a line',await until('[...document.querySelectorAll(".act .tl summary")].some(s=>s.innerText.includes("Komut")&&s.innerText.includes("çalışıyor"))'));
  await until(idle+'&&'+has('.act .msgs','adımlar bitti'));await until('document.querySelector(".act .grp")');
  ok('a long run of steps folds into one line',(await text('.act .grp summary')).includes('7 işlem')&&(await text('.act .grp summary')).includes('1 hata'),await text('.act .grp summary'));await open('7 işlem');
  const bash=await open('merhaba');ok('command and output, without colour codes or HTML',bash.includes('echo <b>merhaba</b>')&&bash.split('<b>merhaba</b>').length===4&&!bash.includes('\u001b'),bash);
  await open('Değiştirdi');ok('changed lines are green and red',await js('const d=document.querySelector(".act .diff");return d.querySelector(".add").textContent==="+ yeni"&&d.querySelector(".rem").textContent==="- eski"&&d.querySelector(".at").textContent==="satır 7"')); await shot('steps');
  ok('a failed step says so',(await open('yok.txt')).includes('File not found'));ok('thinking can be read',(await open('Düşündü')).includes('önce bakayım'));
  await open('Alt ajan');await js('const a=document.querySelector(".act .ag");a.open=true');ok('the steps of a sub-agent open',await until(has('.act .ag','gizli desen')),await text('.act .ag'));
  await open('uzun');ok('a long output is shortened at first',!(await text('.act .msgs')).includes('SON'));await btn('Tamamını göster');ok('and shown in full on request',await until(has('.act .msgs','xSON')));
  ok('artifacts of the chat are listed',await js('return !!document.querySelector(\'.act [aria-label="Artifact\\\'lar: 1"]\')'));ok('only addresses of claude.ai are opened',(await post('artifact',{url:'https://evil.example/artifact/1'}))==='400 BADID');
  await go(sv.url);ok('all of it is there after a reload',await until(has('.act .grp','7 işlem')));

  console.log('Context, model and effort');
  ok('the list shows how full the context is',(await js(`return ${row('Bir')}.querySelector('.bar').dataset.tip`))==='Bağlam: 100 bin / 400 bin token'&&(await text('.act .ctx'))==='Bağlam %25',await js(`return ${row('Bir')}.querySelector('.bar').dataset.tip`));
  ok('chats are summed up at 400,000 tokens unless changed',arg('--autocompact')==='400000'&&!calls().at(-1).a.includes('--model'));
  await say('COMPACT');ok('the place of a summary is marked',await until(has('.act .cut','400 bin → 30 bin')),await text('.act .msgs'));
  await btn('Ayarlar');await js(`const s=(l,v)=>{const e=[...document.querySelectorAll('#dlg select')].find(e=>e.getAttribute('aria-label')===l);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};s('Bağlam kaç token olunca özetlensin?','1000000');s('Model','sonnet');s('Düşünme düzeyi','low');const r=document.querySelector('#size');r.value=20;r.dispatchEvent(new Event('input'))`);await zz(400);await btn('Kapat');
  await say('a');ok('general choices reach Claude Code',arg('--autocompact')==='1000000'&&arg('--model')==='sonnet'&&arg('--effort')==='low',calls().at(-1).a);
  ok('only the text of the chats grows',await js('return getComputedStyle(document.querySelector(".act .msgs")).fontSize==="20px"&&getComputedStyle(document.querySelector(".it b")).fontSize==="15px"&&document.documentElement.scrollWidth<=innerWidth'));
  await js(`document.querySelector('.act .mdl').click()`);await js(`const e=document.querySelector('#menu select');e.value='opus';e.dispatchEvent(new Event('change',{bubbles:true}))`);await zz(200);await js('document.querySelector("#menu").hidePopover()');await say('b');ok('a chat\'s own model comes first',arg('--model')==='opus'&&arg('--effort')==='low'&&(await text('.act .mdl'))==='Opus · Düşük',await text('.act .mdl'));
  await post('links',{do:'chat-set',sid:ID(1),model:'x --evil',effort:'"&calc'});await post('settings',{...await js('return JSON.parse(document.documentElement.dataset.boot).set'),compact:5,model:'zz',font:'a"b;c',size:900});ok('unknown values are not taken over',!/evil/.test(JSON.stringify(file('links.json')))&&!/calc/.test(JSON.stringify(file('links.json')))&&file('settings.json').compact===4e5&&file('settings.json').model===null&&file('settings.json').font===''&&file('settings.json').size===16,file('settings.json'));await go(sv.url);

  console.log('Looks and order');
  await ctx('İki');await shot('menu');await js('document.querySelector(\'#menu [aria-label="Renk: Yeşil"]\').click()');ok('a chat gets a colour in the list',await until(`${row('İki')}.classList.contains('col')`)&&(await js(`return ${row('İki')}.style.getPropertyValue('--cc')`))==='#4b8b3b');
  await ctx('İki','Emoji ekle');await shot('emoji');await btn('🚀');ok('and an emoji beside its name',await until(`${row('İki')}.querySelector('.emo')?.textContent==='🚀'`));await post('links',{do:'chat-set',sid:ID(2),emoji:'<img>'});await zz(150);ok('only emojis are taken',!file('links.json').chats[ID(2)].emoji);
  await post('links',{do:'chat-set',sid:ID(2),emoji:'❤️'});await ctx('Üç','Üste sabitle');ok('a pinned chat stands at the top',await until('document.querySelector(".it b").textContent==="Üç"&&document.querySelector("#list").innerText.startsWith("Sabitlenenler 1")'));await pick('İki');ok('colour and emoji are on its window too',await js('return document.querySelector(".act.col .ph .emo").textContent==="❤️"'));await shot('looks');
  await ctx('Bir','Ertele');await btn('1 saat sonra');ok('a snoozed chat leaves the list',await until('!document.querySelector("#list").innerText.includes("Bir")||document.querySelector("#list").innerText.includes("Ertelenenler 1")')&&!(await js(`return !!${row('Bir')}`)),await text('#list'));
  await btn('▸ Ertelenenler 1');ok('and waits at the bottom with its time',(await js(`return ${row('Bir')}.innerText`)).includes('Dönüş:'));await post('links',{do:'chat-set',sid:ID(1),until:Date.now()+1500});ok('it comes back by itself',await until('!document.querySelector("#list").innerText.includes("Ertelenenler")',9000));

  console.log('Copies and moved folders');
  await pick('Bir');const src=fs.readFileSync(P.join(PR,ID(1)+'.jsonl'),'utf8');await ctx('Bir','Çatalla (kopyasıyla devam et)');ok('a copy opens beside with the conversation',await until(has('.act h2','Bir (kopya)'))&&await until(has('.act .msgs','selam')));
  await say('kopyada devam');const f=calls().at(-1);ok('Claude Code makes the copy',f.a.includes('--fork-session')&&arg('--resume')===ID(1)&&arg('--session-id')!==ID(1),f.a);ok('the old one does not change',fs.readFileSync(P.join(PR,ID(1)+'.jsonl'),'utf8')===src);ok('the copy keeps its own name',await until(`!!${row('Bir (kopya)')}&&!document.querySelector(".act .send").disabled`)&&(await text('.act h2'))==='Bir (kopya)',await text('#list'));
  await say('bir daha');ok('and goes on as itself',arg('--resume')===arg('--session-id',f)&&!calls().at(-1).a.includes('--fork-session'));
  await pick('Taşınan');ok('a missing project folder is reported',(await text('.act .lock')).includes('yerinde yok')&&await js('return document.querySelector(".act .box").hidden'));await btn('Yeni yerini göster');await shot('moved');await type('#cw',NEW);await btn('Bu klasörü kullan');ok('after showing its new place one can write',await until('!document.querySelector(".act .box").hidden'));
  await say('yeni yerde');ok('and Claude works there',calls().at(-1).cwd===NEW,calls().at(-1).cwd);await pick('Öbür');ok('the other chat of the folder follows',await js('return !document.querySelector(".act .box").hidden'));

  console.log('Keyboard');
  const alt=async(code,k,shift)=>{for(const t of['rawKeyDown','keyUp'])await cdp('Input.dispatchKeyEvent',{type:t,code,key:k,windowsVirtualKeyCode:k.length===1?k.toUpperCase().charCodeAt(0):{ArrowLeft:37,ArrowRight:39,Enter:13}[k],modifiers:1+(shift?8:0)});await zz(260)},cnt='document.querySelectorAll(".pane:not(.off)").length',act='document.querySelector(".act").dataset.id';
  await js('for(let b;b=[...document.querySelectorAll(".ph [aria-label=\\"Pencereyi kapat\\"]")][0];)b.click()');await pick('Taşınan');await ctx('İki','Yanda aç');await zz(250);const a0=await js('return '+act);
  await alt('ArrowLeft','ArrowLeft');const a1=await js('return '+act);ok('Alt+arrow goes to the next window',a1!==a0&&a1==='c:'+ID(4),[a0,a1]);await alt('KeyS','s');ok('Alt+S splits',await js('return '+cnt)===3);await alt('KeyW','w');ok('Alt+W closes',await js('return '+cnt)===2);await alt('Enter','Enter');ok('Alt+Enter fills the area',await js('return '+cnt)===1);await alt('Enter','Enter');await alt('KeyK','k');ok('Alt+K lists the shortcuts',(await text('#dlg h2'))==='Klavye kısayolları');await shot('keys');await btn('Kapat');

  ok('no errors in the page',!errs.filter(e=>!/403/.test(e)).length,errs);
});
