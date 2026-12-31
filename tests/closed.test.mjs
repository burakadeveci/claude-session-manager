// Reminders, tasks, and working on after the window is closed.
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

  console.log('Reminders and tasks');
  const {next}=await import('../src/plan.mjs'),d=(...a)=>+new Date(...a);
  ok('repeats keep their time of day',next(d(2027,0,1,9),'day',d(2027,0,1,9,5))===d(2027,0,2,9)&&next(d(2027,0,1,9),'work',d(2027,0,1,10))===d(2027,0,4,9)&&next(d(2027,0,1,9),'week',d(2027,2,3))===d(2027,2,5,9)&&next(d(2026,0,1,9),'day',d(2027,5,1,8))===d(2027,5,1,9)&&next(1,'once')===0,[new Date(next(d(2027,0,1,9),'week',d(2027,2,3)))+'',new Date(next(d(2026,0,1,9),'day',d(2027,5,1,8)))+'']);
  await btn('Hatırlatıcılar ve görevler');await btn('Yeni hatırlatıcı');await type('#dlg textarea','Raporu gönder');await shot('reminder');await btn('Yarın 09:00');await btn('Kaydet');await zz(300);ok('a reminder is saved and the system timer is set',file('plan.json')[0].text==='Raporu gönder'&&/T09:00:00$/.test(fs.readFileSync(P.join(T,'data/timer.txt'),'utf8')));
  await post('plan',{do:'set',kind:'remind',text:'Su iç',at:Date.now()+900,sid:ID(2)});ok('it speaks up when due',await until(has('#flow','Su iç')));await shot('due');await btn('Tamam');ok('and goes away',await js('return document.querySelector("#flow").hidden'));
  await post('plan',{do:'set',kind:'task',text:'zamanı geldi',at:Date.now()+700,sid:ID(2),mode:'plan'});for(let i=0;i<80&&!calls().at(-1)?.a.includes(ID(2));i++)await zz(100);ok('a task sends its message with its own permission',arg('--resume')===ID(2)&&arg('--permission-mode')==='plan'&&await until(`${row('İki')}.dataset.s!=='run'`)&&fs.readFileSync(P.join(PR,ID(2)+'.jsonl'),'utf8').includes('zamanı geldi'));
  ok('wrong times and folders are refused',(await post('plan',{do:'set',kind:'remind',text:'x',at:1}))==='400 BADTIME'&&(await post('plan',{do:'set',kind:'task',text:'x',at:Date.now()+1e6,cwd:'Z:/yok'}))==='400 NODIR');

  console.log('After the window is closed');
  const wait=async(f,ms=15000)=>{for(const t=Date.now();Date.now()-t<ms;await zz(100))if(f())return true;return false};
  await pick('Bir');out='';await send('PERM');await until('document.querySelector(".act .ask")');await cdp('Page.navigate',{url:'about:blank'});ok('a small window opens',await wait(()=>out.includes('/small?')),out);
  await cdp('Page.navigate',{url:out.trim().split('\n').at(-1)});ok('it tells what still works and what waits',await until(has('#box','hâlâ çalışıyor'))&&(await text('#box')).includes('Claude senden izin bekliyor'),await text('#box'));await shot('small');
  await zz(9000);ok('the chat waits for the answer meanwhile',!sv.gone);out='';await btn('Uygulamaya dön');ok('the app opens again',await wait(()=>/\/\?t=/.test(out)));await go(sv.url);await until('document.querySelector(".act .ask")');await btn('İzin ver');ok('and the question is still there to answer',await until(idle+'&&'+has('.act .msgs','WROTE')),[await text('#work'),await text('#flow'),await js('return document.querySelector("#panes").dataset.tree+document.querySelector(".act")?.dataset.id')]);
  out='';await send('SLOW SLOW');await cdp('Page.navigate',{url:'about:blank'});ok('a reply is finished in the background and reported',await wait(()=>out.includes('/small?'))&&await wait(()=>fs.readFileSync(P.join(PR,ID(1)+'.jsonl'),'utf8').includes('echo: SLOW SLOW')));ok('then the background part ends by itself',await wait(()=>sv.gone,40000));

  ok('no errors in the page',!errs.filter(e=>!/403/.test(e)).length,errs);
});
