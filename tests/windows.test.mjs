// Several chats side by side, permission levels, notifications, new chats, settings.
import fs from 'fs';import P from 'path';import http from 'http';
import {T,C,W,PR,ID,zz,ok,mk,env,boot,errs,cdp,js,until,btn,text,has,pick,type,shot,go,send,main} from './harness.mjs';
let reply=[404,''];const web=http.createServer((q,r)=>{r.writeHead(reply[0]);r.end(reply[1])});await new Promise(r=>web.listen(0,'127.0.0.1',r));env.OY_LATEST=`http://127.0.0.1:${web.address().port}/`;
const NAME=['','Bir','İki','Üç','Dört'];for(const i of[1,2,3,4])mk(ID(i),NAME[i],Array.from({length:30},(_,k)=>[k%2?'assistant':'user',k%2?[{type:'text',text:`cevap ${k} `.repeat(30)}]:`soru ${k} ${NAME[i]}`]));
const log=f=>{try{return fs.readFileSync(P.join(C,f),'utf8').trim().split('\n').map(l=>JSON.parse(l))}catch{return[]}},mode=()=>{const a=log('calls.log').at(-1).a;return a[a.indexOf('--permission-mode')+1]};
const shape=()=>js(`return [...document.querySelectorAll('.col')].map(c=>[...c.querySelectorAll('.pane')].map(p=>p.querySelector('h2').textContent).join('/')).join(' | ')`);
const pane=t=>`[...document.querySelectorAll('.pane')].find(p=>p.querySelector('h2').textContent===${JSON.stringify(t)})`;
const tool=(t,b)=>js(`${pane(t)}.querySelector('.ph [aria-label="${b}"]').click()`);
const beside=t=>js(`[...document.querySelectorAll('.it')].find(b=>b.innerText.includes(${JSON.stringify(t)})).querySelector('.ic').click()`);
const drag=(from,to,x,y)=>js(`const a=${from},b=${to},r=b.getBoundingClientRect(),d=new DataTransfer(),o={dataTransfer:d,bubbles:true,cancelable:true,clientX:r.left+r.width*${x},clientY:r.top+r.height*${y}};a.dispatchEvent(new DragEvent('dragstart',o));b.dispatchEvent(new DragEvent('dragover',o));b.dispatchEvent(new DragEvent('drop',o));a.dispatchEvent(new DragEvent('dragend',o))`);
const write=async(t,m)=>js(`const p=${pane(t)},e=p.querySelector('.txt');e.value=${JSON.stringify(m)};p.querySelector('.comp').requestSubmit()`);
const set=(sel,v)=>js(`const e=${sel};e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('change',{bubbles:true}))`);
const st=t=>js(`return [...document.querySelectorAll('.it')].find(b=>b.querySelector('b').textContent===${JSON.stringify(t)}).dataset.s`);
const none='!document.querySelector(".act .txt")?.disabled&&![...document.querySelectorAll(".it")].some(e=>/run|ask|wait/.test(e.dataset.s))';
const turn=async m=>{const n=log('calls.log').length;await send(m);for(let i=0;i<100&&log('calls.log').length===n;i++)await zz(50);await until(none)};
const pair=await Promise.all([boot(),boot()]);await zz(900);let sv=pair.find(p=>!p.gone);
await main(async()=>{
  await cdp('Emulation.setDeviceMetricsOverride',{width:1700,height:900,deviceScaleFactor:1,mobile:false});
  await go(sv.url);await btn('Ayarlar');await btn('Türkçe');await btn('Kapat');

  console.log('Windows');ok('two starts at the same moment give one server',pair[0].url===pair[1].url&&pair.filter(p=>p.gone).length===1,pair.map(p=>[p.url,p.gone]));
  await pick('Bir');ok('the text uses the whole width',await js('const m=document.querySelector(".act .m.a").getBoundingClientRect(),w=document.querySelector("#work").getBoundingClientRect();return m.width/w.width>.9'));
  await beside('İki');await beside('Üç');ok('chats open side by side',(await shape())==='Bir | İki | Üç',await shape());await shot('three');
  ok('each opens at its end',await js('return [...document.querySelectorAll(".msgs")].every(m=>m.scrollHeight-m.scrollTop-m.clientHeight<5)'));
  await js(`${pane('Bir')}.querySelector('[aria-label="Sohbetin işlemleri"]').click()`);await zz(200);ok('and stays there when its size changes',await js(`const m=${pane('Bir')}.querySelector('.msgs');return m.scrollHeight-m.scrollTop-m.clientHeight<5`));await js(`${pane('Bir')}.querySelector('[aria-label="Sohbetin işlemleri"]').click();document.querySelector('.act .ph').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));${pane('Üç')}.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`);
  await pick('Dört');ok('a plain click uses the active window',(await shape())==='Bir | İki | Dört',await shape());
  await drag(pane('Dört')+'.querySelector(".ph")',pane('Bir'),.5,.95);ok('a window can be dropped below another',(await shape())==='Bir/Dört | İki',await shape());
  await drag(pane('İki')+'.querySelector(".ph")',pane('Bir'),.02,.5);ok('or to its left',(await shape())==='İki | Bir/Dört',await shape());
  await drag(pane('İki')+'.querySelector(".ph")',pane('Dört'),.5,.5);ok('or change places with it',(await shape())==='Dört | Bir/İki',await shape());
  await drag('[...document.querySelectorAll(".it")].find(b=>b.innerText.includes("Üç"))',pane('Dört'),.5,.05);ok('a session can be dragged from the list to a place',(await shape())==='Üç/Dört | Bir/İki',await shape());
  const w0=await js(`return ${pane('Üç')}.offsetWidth`),box=await js('const r=document.querySelector("#work>.gut").getBoundingClientRect();return[r.left+3,r.top+200]');
  const mouse=(type,x,y)=>cdp('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1});await mouse('mousePressed',...box);await mouse('mouseMoved',box[0]+150,box[1]);await mouse('mouseReleased',box[0]+150,box[1]);
  const w1=await js(`return ${pane('Üç')}.offsetWidth`);ok('dragging a border resizes',Math.abs(w1-w0-150)<8,[w0,w1]);
  await tool('Bir','Küçült');ok('a window can be minimised',(await shape())==='Üç/Dört | İki'&&(await text('#dock')).includes('Bir'));
  await tool('İki','Tam boy yap');ok('one can fill the area',(await shape())==='İki');await tool('İki','Eski boyuna döndür');ok('and go back',(await shape())==='Üç/Dört | İki');
  await js(`document.querySelector('#dock button').click()`);ok('a minimised window comes back',(await shape()).includes('Bir')&&await js('return document.querySelector("#dock").hidden'),await shape());
  await js(`${pane('Bir')}.querySelector('.txt').value='yarım kalan'`);await tool('Bir','Pencereyi kapat');await tool('Dört','Pencereyi kapat');ok('windows close',(await shape())==='Üç | İki',await shape());
  await beside('Bir');ok('a half-written message is kept',await js(`return ${pane('Bir')}.querySelector('.txt').value`)==='yarım kalan');await js(`${pane('Bir')}.querySelector('.txt').value=''`);

  console.log('At the same time');
  await write('Üç','SLOW LONG');await write('İki','SLOW LONG');await write('Bir','SLOW LONG');ok('three chats run at once',await until('document.querySelectorAll(".pane[data-s=run]").length===3&&[...document.querySelectorAll(".pane")].every(p=>p.innerText.includes("uzun cevap uzun"))')); await shot('running');
  ok('the message is shown once in each',await js('return [...document.querySelectorAll(".pane")].every(p=>[...p.querySelectorAll(".m.u")].filter(m=>m.innerText.includes("SLOW LONG")).length===1)'));
  const shp=await shape();await zz(700);await go(sv.url);ok('a reload keeps the layout and the running replies',await until('document.querySelectorAll(".pane[data-s=run]").length===3')&&(await shape())===shp,[shp,await shape()]);
  ok('and still shows each message once',await js('return [...document.querySelectorAll(".pane")].every(p=>[...p.querySelectorAll(".m.u")].filter(m=>m.innerText.includes("SLOW LONG")).length===1)'));
  await js('for(const b of document.querySelectorAll(".stop"))b.click()');await until(none);
  await js('window.N=[];window.Notification=class{constructor(t,o){this.t=t;Object.assign(this,o);N.push(this)}close(){}static permission="granted"};const A=AudioContext.prototype.createOscillator;window.beeps=0;AudioContext.prototype.createOscillator=function(){beeps++;return A.call(this)}');

  console.log('Waiting for the user');
  await tool('Bir','Pencereyi kapat');await js('const u=new URL(location),t=u.searchParams.get("t");window.post=(op,b)=>fetch("/"+op,{method:"POST",headers:{"x-token":t},body:JSON.stringify(b)}).then(async r=>r.status+" "+await r.text())');
  const go2=(n,m)=>js(`return post('chat',{id:'${ID(n)}',proj:'C--Tüst',cwd:${JSON.stringify(W)},text:${JSON.stringify(m)}})`);
  await go2(1,'PERM');ok('a waiting chat moves to the top of the list',await until('document.querySelector(".need")?.nextElementSibling?.querySelector("b").textContent==="Bir"')&&(await text('#list')).startsWith('Senden izin bekleyenler 1')&&(await js('return [...document.querySelectorAll(".it b")].filter(b=>b.textContent==="Bir").length'))===1,await text('#list'));
  ok('the window title counts it',(await js('return document.title')).startsWith('(1) '));ok('a notification and a sound come',await js('return N.length===1&&N[0].t==="Bir"&&N[0].body.includes("izin")&&beeps===2'),await js('return [N,beeps]'));
  await tool('Üç','Pencereyi kapat');await shot('waiting');await js('document.querySelector("#fold").click()');ok('the closed list still shows the number',(await text('#strip .cnt'))==='1'&&await js('return document.querySelector("#side").hidden'));await js('document.querySelector("#unfold").click()');
  await js('N[0].onclick()');ok('clicking the notification opens the chat',(await shape()).includes('Bir'));
  await js(`[...${pane('Bir')}.querySelectorAll('button')].find(b=>b.textContent==='İzin ver').click()`);ok('after the answer it goes back to its place',await until('!document.querySelector(".need")')&&await until(none)&&!(await js('return document.title')).startsWith('('));
  await go2(4,'selam');ok('an unread answer is marked',await until('[...document.querySelectorAll(".it")].some(e=>e.dataset.s==="new"&&e.innerText.includes("Dört"))'));await until(none);await zz(300);await pick('Dört');ok('and no longer once read',(await st('Dört'))==='');
  fs.writeFileSync(P.join(C,'sessions/7.json'),JSON.stringify({pid:process.pid,sessionId:ID(3)}));ok('opening a session in a terminal shows by itself',await until('[...document.querySelectorAll(".it")].some(e=>e.dataset.s==="live"&&e.innerText.includes("Üç"))'));await shot('states');fs.rmSync(P.join(C,'sessions/7.json'));ok('and closing it too',await until('![...document.querySelectorAll(".it")].some(e=>e.dataset.s==="live")'));

  const low=await js(`const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),lum=c=>{cv.clearRect(0,0,1,1);cv.fillStyle=c;cv.fillRect(0,0,1,1);const [r,g,b]=[...cv.getImageData(0,0,1,1).data].slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b},cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
    const e=document.querySelector('.it').cloneNode(true),R=document.documentElement,o=[R.dataset.theme,R.style.getPropertyValue('--c')],em=document.createElement('em');em.className='badge';e.querySelector('.go').prepend(em);document.querySelector('#list').append(e);let low=[99];
    for(const t of ['light','dark'])for(const c of ['#5f7688','#2f6fd6','#0f8a8a','#4b8b3b','#c98a12','#d2603a','#c2477f','#7a57c2','#ffff00','#000000','#ffffff'])for(const on of ['it','it on','it shown'])for(const k of ['','ask','run','live','wait','new']){R.dataset.theme=t;R.style.setProperty('--c',c);e.className=on;e.dataset.s=k;const bg=getComputedStyle(e).backgroundColor;for(const x of [e.querySelector('b'),e.querySelector('.go>span'),...(k?[em]:[])]){const v=cr(getComputedStyle(x).color,bg==='rgba(0, 0, 0, 0)'?getComputedStyle(document.querySelector('#side')).backgroundColor:bg);if(v<low[0])low=[v,t,c,on,k,x.tagName]}}
    e.remove();R.dataset.theme=o[0];R.style.setProperty('--c',o[1]);return low`);ok('coloured rows stay readable (4.5:1) in every colour',low[0]>=4.5,low);

  console.log('Permissions');
  await go(sv.url);await pick('Bir');await turn('bir');ok('a chat starts in Auto',mode()==='auto');
  await btn('Yeni klasör');await type('#nm','İş');await set('document.querySelector("#dlg .mode")','default');await shot('newfolder');await btn('Kaydet');await until('document.querySelector(".fn")');ok('a new folder gets its permission',JSON.parse(await js('return await fetch("/events"+location.search).then(async r=>{const x=await r.body.getReader().read();return new TextDecoder().decode(x.value).slice(6)})')).state.folders[0].mode==='default');
  const fid=JSON.parse(await until('true')&&fs.readFileSync(P.join(T,'data/links.json'),'utf8')).folders[0].id;await js(`const t=new URLSearchParams(location.search).get('t');window.post=(op,b)=>fetch("/"+op,{method:"POST",headers:{"x-token":t},body:JSON.stringify(b)});await post('links',{do:'move',ids:['${ID(1)}','${ID(2)}'],folder:'${fid}'})`);
  ok('its chats follow it',await until('document.querySelector(".act select.mode").selectedOptions[0].textContent.startsWith("Klasörün ayarı: Her işlemde sor")'));await turn('iki');ok('and run with it',mode()==='default');
  await set('document.querySelector(".act select.mode")','plan');await zz(150);await turn('üç');ok('a chat\'s own choice comes first',mode()==='plan');await set('document.querySelector(".act select.mode")','');await zz(150);
  await send('PERM SEND<İki|PERM>');await until('document.querySelector(".act .ask")');await btn('Bu iş bitene kadar dosya düzenlemelerini sorma');ok('one press covers the other chats of the job',await until(has('.act .msgs','SUMMARY of İki'))&&fs.readFileSync(P.join(PR,ID(2)+'.jsonl'),'utf8').includes('WROTE'),await text('.act .msgs'));await until(none);
  await send('PERM');ok('and ends with the job',await until('document.querySelector(".act .ask")'));await btn('Reddet');await until(none);
  const {plainEdit:pe}=await import('../src/chat.mjs');ok('only ordinary files of the project are covered',pe(W,'Write',{file_path:'a/b.txt'})&&pe(W,'Edit',{file_path:P.join(W,'x.md')})&&![[W,'Write',{file_path:'../x'}],[W,'Write',{file_path:P.join(T,'x')}],[W,'Edit',{file_path:'.git/config'}],[W,'Write',{file_path:'a/.env'}],[W,'Bash',{command:'x'}],[W,'Write',{}]].some(a=>pe(...a)));

  console.log('New chat');
  fs.mkdirSync(P.join(W,'alt proje'));await btn('Yeni sohbet');ok('it offers the folders',await until('[...document.querySelectorAll(".dirs button")].some(b=>b.textContent==="alt proje")'));await type('#cw','Z:/yok/böyle');await btn('Sohbeti aç');ok('a wrong folder is refused',await until('document.querySelector("#dlg [role=alert]").textContent.includes("Böyle bir klasör yok")'));
  await type('#cw',W);await js('document.querySelector("#cw").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter"}))');await until('[...document.querySelectorAll(".dirs button")].some(b=>b.textContent==="alt proje")');await btn('alt proje');await until('document.querySelector("#cw").value.endsWith("alt proje")');await shot('newchat');await btn('Sohbeti aç');
  ok('an empty chat opens',await until(has('.act .msgs','İlk mesajını yaz')));await send('ilk mesaj');ok('its first message creates the session',await until(none+'&&'+has('.act .msgs','echo: ilk mesaj')));const c=log('calls.log').at(-1);ok('in the chosen folder',c.cwd===P.join(W,'alt proje')&&c.a.includes('--session-id')&&!c.a.includes('--resume'),c);
  await zz(300);await send('ikinci');await until(none+'&&'+has('.act .msgs','echo: ikinci'));ok('the next one continues it',log('calls.log').at(-1).a.includes('--resume')&&fs.readdirSync(PR).filter(f=>f.endsWith('.jsonl')).length===5);

  console.log('List and settings');
  ok('the bar for selected sessions is hidden',await js('return document.querySelector("#bulk").hidden'));await js('document.querySelectorAll(".it input")[1].click()');ok('and appears with a selection',(await text('#cnt')).startsWith('1 oturum seçildi'));await shot('selected');await btn('Vazgeç');ok('Cancel clears it',await js('return document.querySelector("#bulk").hidden&&!document.querySelector(".it input:checked")'));
  await js('const g=document.querySelector("#sgut");for(let i=0;i<5;i++)g.dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}))');const sw=await js('return document.querySelector("#side").offsetWidth');
  await btn('Ayarlar');await btn('Güncellemeyi denetle');ok('an unpublished app says so',await until(has('.up','henüz GitHub')),await text('.up'));
  reply=[200,'{"version":"9.0.0"}'];await btn('Güncellemeyi denetle');ok('a new version is found',await until(has('.up','9.0.0')));reply=[200,'{"version":"0.1.0"}'];await btn('Güncellemeyi denetle');ok('an old one is not',await until(has('.up','En güncel')));
  await js('document.querySelector(".about summary").click();document.querySelector(".about").scrollIntoView({block:"end"})');await zz(200);await shot('about');await js('[...document.querySelectorAll("#dlg .opt")].find(o=>o.innerText.includes("Ses")).querySelector("input").click()');await btn('Kapat');await zz(700);
  const l1=await shape();const same=await boot();ok('a second start uses the same server',same.url===sv.url&&await (async()=>{for(let i=0;i<30&&!same.gone;i++)await zz(100);return same.gone})(),[same.url,sv.url]);
  const port=new URL(sv.url).port;sv.kill();await zz(400);sv=await boot();ok('the address stays the same, the key does not',new URL(sv.url).port===port&&sv.url!==same.url);await go(sv.url);
  ok('windows, list width and settings are remembered',(await shape())===l1&&(await js('return document.querySelector("#side").offsetWidth'))===sw&&await js('return JSON.parse(document.documentElement.dataset.boot).set.sound===false'),[l1,await shape(),sw]);
  await cdp('Emulation.setDeviceMetricsOverride',{width:420,height:800,deviceScaleFactor:1,mobile:false});await zz(200);await pick('Bir');await zz(200);await shot('narrow2');ok('a narrow window shows one chat, at its end',await js('const m=document.querySelector(".act .msgs");return m.scrollHeight-m.scrollTop-m.clientHeight<5&&[...document.querySelectorAll(".pane")].filter(p=>p.offsetParent).length===1&&!document.querySelector("#side").offsetParent&&document.documentElement.scrollWidth<=420'));await btn('Listeye dön');ok('and leads back to the list',await js('return !!document.querySelector("#side").offsetParent'));
  // The page from before the restart is refused once with its old key.
  const E=errs.filter(e=>!/403/.test(e));ok('no errors in the page',!E.length&&errs.length-E.length<=2,errs);web.close();
});
