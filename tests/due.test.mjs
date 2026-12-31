// Tasks that the system timer starts while the app is not running.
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

  const plan=o=>fs.writeFileSync(P.join(T,'data/plan.json'),JSON.stringify(o)),wait=async(f,ms=15000)=>{for(const t=Date.now();Date.now()-t<ms;await zz(100))if(f())return true;return false};
  await zz(300);await cdp('Page.navigate',{url:'about:blank'});sv.kill();await wait(()=>sv.gone);
  console.log('While the app is not running');
  const due=(...a)=>spawn(process.execPath,[P.join(ROOT,'src/server.mjs'),...a],{env}),run=async(...a)=>{const p=due(...a);let o='';p.stdout.on('data',c=>o+=c);p.stderr.on('data',c=>o+='ERR '+c);p.on('exit',()=>p.gone=true);p.out=()=>o;return p};
  const n1=calls().length;plan([{id:'a',kind:'task',text:'gece işi',at:Date.now()-2000,rep:'day',sid:ID(3)},{id:'b',kind:'task',text:'çok eski',at:Date.now()-36e5,rep:'once',sid:ID(3)}]);let p=await run('--due');
  ok('the system timer starts a task without a window',await wait(()=>calls().length>n1)&&await wait(()=>fs.readFileSync(P.join(PR,ID(3)+'.jsonl'),'utf8').includes('echo: gece işi')),p.out());ok('one that is long overdue is asked about instead',calls().length===n1+1&&file('plan.json').find(x=>x.id==='b').missed>0&&file('plan.json').find(x=>x.id==='a').at>Date.now());
  ok('with a small window',await wait(()=>p.out().includes('/small?')));await cdp('Page.navigate',{url:p.out().trim().split('\n').at(-1)});ok('that names the task',await until(has('#box','çok eski')),await text('#box'));await btn('Atla');await wait(()=>!file('plan.json').some(x=>x.id==='b'));ok('Skip takes it off the list',!file('plan.json').some(x=>x.id==='b'));
  const q=spawnSync(process.execPath,[P.join(ROOT,'src/server.mjs'),'--quit'],{env});ok('the uninstaller can end it',q.status===0&&await wait(()=>p.gone)&&fs.readFileSync(P.join(T,'data/timer.txt'),'utf8')==='',p.out());
  sv=await boot();await go(sv.url);await btn('Ayarlar');await btn('Boş ekran');await zz(400);await cdp('Page.navigate',{url:'about:blank'});await go(sv.url);ok('a reload is not a new start',await js('return !!document.querySelector(".pane")'));await js('sessionStorage.clear()');await go(sv.url);ok('the app can open with an empty screen',await js('return !document.querySelector(".pane")'));
  ok('no errors in the page',!errs.filter(e=>!/403/.test(e)).length,errs);
});
