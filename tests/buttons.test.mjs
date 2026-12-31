// The buttons that the other tests do not press, the tooltips, and where settings and tasks end up.
import fs from 'fs';import P from 'path';
import {T,C,PR,ID,zz,ok,mk,boot,errs,cdp,js,until,btn,text,has,pick,ctx,type,shot,go,idle,send,main} from './harness.mjs';
const URL1='https://claude.ai/artifact/11111111-1111-4111-8111-111111111111';
mk(ID(1),'Bir',[['user','selam'],['assistant',[{type:'tool_use',id:'p',name:'mcp__claude-artifacts__publish_files',input:{title:'Sayfam'}}]],['user',[{type:'tool_result',tool_use_id:'p',content:JSON.stringify({url:URL1})}]]]);mk(ID(2),'İki',[['user','iki']]);mk(ID(3),'Üç',[['user','üç']]);
const calls=()=>{try{return fs.readFileSync(P.join(C,'calls.log'),'utf8').trim().split('\n').map(l=>JSON.parse(l))}catch{return[]}},arg=(k,c=calls().at(-1))=>c.a.includes(k)?c.a[c.a.indexOf(k)+1]:null,file=n=>JSON.parse(fs.readFileSync(P.join(T,'data',n),'utf8'));
const post=(op,b)=>js(`const r=await fetch('/${op}',{method:'POST',headers:{'x-token':new URLSearchParams(location.search).get('t')},body:JSON.stringify(${JSON.stringify(b)})});return r.status+' '+await r.text()`);
const dlg='document.querySelector("#dlg")',menuBtn=t=>js(`const b=[...document.querySelectorAll('#menu button')].find(b=>b.querySelector('span')?.textContent===${JSON.stringify(t)});if(!b)throw new Error('no entry '+${JSON.stringify(t)});b.click();return 'ok'`),mouse=async s=>{const [x,y]=await js(`const r=document.querySelector(${JSON.stringify(s)}).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]`);await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});await zz(80)};
const tip=()=>js('const t=document.querySelector("#tip");return t.matches(":popover-open")?t.textContent:""'),press=async(code,k,vk,m=0)=>{for(const t of['rawKeyDown','keyUp'])await cdp('Input.dispatchKeyEvent',{type:t,code,key:k,windowsVirtualKeyCode:vk,modifiers:m});await zz(120)};
const wait=async(f,ms=9000)=>{for(const t=Date.now();Date.now()-t<ms;await zz(60))if(f())return true;return false},panes='document.querySelectorAll(".pane:not(.off)").length';
let out='';const sv=await boot();sv.stdout.on('data',c=>out+=c);
await main(async()=>{
  await go(sv.url);await btn('Ayarlar');await btn('Türkçe');await btn('Kapat');

  console.log('Tooltips');
  await mouse('#cfg');ok('a button without text shows its name under the mouse',(await tip())==='Ayarlar',await tip());await mouse('#list');ok('and only then',(await tip())==='');
  await js('document.querySelector("#newf")?.focus();document.querySelector("#ref").focus()');await press('Tab','Tab',9);ok('and when reached with the keyboard',(await tip())==='Hatırlatıcılar ve görevler',await tip());
  await btn('Ayarlar');await mouse('#c-2f6fd6');ok('also inside a dialog, above it',(await tip())==='Mavi'&&await js('const r=document.querySelector("#tip").getBoundingClientRect(),e=document.elementsFromPoint(r.left+5,r.top+5);return r.width>10&&r.top>=0&&r.bottom<=innerHeight'),await tip());await btn('Kapat');
  await pick('Bir');ok('every button without text has a name',(await js('return [...document.querySelectorAll("button")].filter(b=>!b.innerText.trim()&&!b.getAttribute("aria-label")).length'))===0);

  console.log('Links and contact');
  await until('document.querySelector(\'.act [aria-label="Artifact\\\'lar: 1"]\')');await btn("Artifact'lar: 1");await menuBtn('Sayfam');ok('an artifact opens from the chat',await wait(()=>out.includes('open '+URL1)),out);
  await btn('Ayarlar');await btn('E-posta yaz');ok('"Write an e-mail" opens the mail program',await wait(()=>out.includes('open mailto:burakadeveci@gmail.com')));await btn('Adresi kopyala');await btn('Kapat');

  console.log('Questions');
  await send('PBASH');ok('a command is shown before it runs',await until('document.querySelector(".act .ask pre")?.innerText.includes("rm -rf <b>x</b>")'),await text('.act .ask'));await btn('Reddet');await until(idle);
  await send('PPLAN');ok('a plan is shown as text',await until('document.querySelector(".act .ask strong")?.innerText==="adım"'),await text('.act .ask'));await shot('plan');await js('document.querySelector(".act .ask .main").click()');ok('and can be accepted',await until(idle));

  console.log('Reminders and tasks by hand');
  await ctx('İki','Hatırlat');await type('#dlg textarea','elle');await btn('Yarın 09:00');await js(`const s=[...document.querySelectorAll('#dlg select')].find(e=>e.getAttribute('aria-label')==='Tekrar');s.value='day'`);await btn('Kaydet');await until('!document.querySelector("#dlg").open');let x=file('plan.json')[0];ok('a reminder from the menu belongs to the chat',x.sid===ID(2)&&x.rep==='day'&&x.kind==='remind',x);
  await btn('Hatırlatıcılar ve görevler');await btn('Düzenle',dlg);await type('#dlg textarea','değişti');await btn('Kaydet');await zz(300);ok('it can be changed',file('plan.json').length===1&&file('plan.json')[0].text==='değişti'&&file('plan.json')[0].rep==='day');
  await btn('Hatırlatıcılar ve görevler');await btn('Sil',dlg);ok('and deleted',await until(`${dlg}.innerText.includes('Henüz yok')`)&&file('plan.json').length===0&&fs.readFileSync(P.join(T,'data/timer.txt'),'utf8')==='');await btn('Kapat');
  await post('plan',{do:'set',kind:'remind',text:'yinelenen',at:Date.now()+700,rep:'day'});await until(has('#flow','yinelenen'));x=file('plan.json')[0];ok('a repeating one rings and is set for the next day',x&&x.at>Date.now()+8e7&&x.at<Date.now()+9e7,x);await btn('Tamam');await post('plan',{do:'del',id:x.id});
  await ctx('Üç','Görev zamanla');await type('#dlg textarea','görev metni');await btn('Yarın 09:00');await btn('Kaydet');await until('!document.querySelector("#dlg").open');await btn('Hatırlatıcılar ve görevler');await shot('tasks');await btn('Şimdi çalıştır',dlg);ok('a task can be run at once',await wait(()=>calls().at(-1)?.a.includes(ID(3))));await btn('Kapat');
  await post('plan',{do:'set',kind:'task',text:'izinsiz',at:Date.now()+500,sid:ID(2),mode:'bypassPermissions'});ok('a task never skips permissions',await wait(()=>calls().at(-1)?.a.includes(ID(2)))&&arg('--permission-mode')==='auto'&&!fs.readFileSync(P.join(C,'calls.log'),'utf8').includes('bypassPermissions'),arg('--permission-mode'));await until('![...document.querySelectorAll(".it")].some(e=>e.dataset.s==="run")');

  console.log('Folder, snooze, layout');
  await post('links',{do:'folder-new',name:'Grup',ids:[ID(3)],model:'haiku',effort:'max'});await until('document.querySelector(".fo .fn")');await pick('Üç');await send('klasörden');await until(idle);ok('model and effort of a folder reach Claude Code',arg('--model')==='haiku'&&arg('--effort')==='max',calls().at(-1).a);
  await js('document.querySelector(".fo").dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true,clientX:60,clientY:300}))');await menuBtn('Klasör sayfasını aç');ok('a folder has a menu too',await until(has('.act h2','Grup')));
  await js('document.querySelector(".fo").dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true,clientX:60,clientY:300}))');await menuBtn('Bu klasörde yeni sohbet');ok('a new chat can start in it',await until(`${dlg}.open`)&&(await js('return document.querySelector("#dlg select[aria-label=\\"Uygulamadaki klasör\\"]").selectedOptions[0].textContent'))==='Grup');await btn('Vazgeç');
  await ctx('İki','Ertele');await js(`const i=document.querySelector('#dlg input[type=datetime-local]');i.value='2030-01-02T03:04'`);await btn('Ertele',dlg);await zz(300);ok('snoozing until a chosen time',file('links.json').chats[ID(2)].until===+new Date(2030,0,2,3,4));await js('[...document.querySelectorAll(".lt")].at(-1).click()');await ctx('İki','Ertelemeyi kaldır');await zz(300);ok('and ending it early',!file('links.json').chats[ID(2)].until);
  await ctx('İki','Yanda aç');await zz(250);await btn('Pencereyi böl','document.querySelector(".act")');await shot('split');await menuBtn('Düzeni sıfırla');await zz(300);ok('the layout can be reset with the mouse',await js(`const w=[...document.querySelectorAll('.pane:not(.off)')].map(p=>p.offsetWidth);return Math.max(...w)-Math.min(...w)<3`));
  await js(`window.p0=[];addEventListener('keydown',e=>p0.push(e.defaultPrevented))`);await press('ArrowLeft','ArrowLeft',37,1);await press('ArrowRight','ArrowRight',39,1);ok('Alt+arrow does not go back in the browser',await js('return p0.every(Boolean)&&!!document.querySelector(".pane")'),await js('return p0'));
  for(let i=0;i<9&&await js('return '+panes);i++){await btn('Küçült');await zz(230)}ok('minimising the last window leaves an empty screen',await js(`return ${panes}===0&&document.querySelectorAll('#dock .dk').length>0`));

  console.log('When the app opens');
  await btn('Ayarlar');await btn('Ana sayfa',dlg);await zz(400);await js('sessionStorage.clear()');await go(sv.url);ok('with the home page',await js(`return ${panes}===1&&document.querySelector('.act h2').textContent==='Ana sayfa'`));
  await btn('Ayarlar');await btn('Yeni sohbet',dlg);await zz(400);await js('sessionStorage.clear()');await go(sv.url);ok('with a new chat',await until(`${dlg}.open&&${dlg}.innerText.includes('Yeni sohbet')`));
  ok('no errors in the page',!errs.filter(e=>!/403/.test(e)).length,errs);
});
