// Takes the pictures of the READMEs: node tests/pictures.mjs en   (or tr). Everything in them is made up.
import fs from 'fs';import P from 'path';import os from 'os';
import {ROOT,T,W,PR,ID,zz,mk,env,boot,cdp,js,until,btn,pick,ctx,type,go,still,main} from './harness.mjs';
const EN=process.argv[2]!=='tr',L=(tr,en)=>EN?en:tr,OUT=P.join(ROOT,'docs',EN?'en':'tr'),now=Date.now(),H=36e5;fs.mkdirSync(OUT,{recursive:true});

// Stands in for Claude Code: asks to write a file, or answers slowly.
const N=L(['urun-metinleri.md','- **Masa lambası:** sıcak ışık, üç kademe\n- **Defter:** 120 yaprak, düz açılır\n- **Kupa:** çayı bir saat sıcak tutar'],['product-texts.md','- **Desk lamp:** warm light, three levels\n- **Notebook:** 120 pages, lies flat\n- **Mug:** keeps tea hot for an hour']);
const SLOW=L('Üç kaynağa baktım, şimdi karşılaştırıyorum. İlki hız, ikincisi fiyat, üçüncüsü de kurulum kolaylığı üzerinde duruyor. ','I have read three sources and am comparing them now. The first looks at speed, the second at price, the third at how easy it is to set up. ');
fs.writeFileSync(env.OY_CLAUDE=P.join(T,'demo.mjs'),`import {createInterface} from 'readline';import fs from 'fs';
const a=process.argv.slice(2);if(a.includes('--help')){console.log('--effort --autocompact --model');process.exit()}
const id=a[a.indexOf('--resume')+1],out=o=>process.stdout.write(JSON.stringify(o)+'\\n'),ev=event=>out({type:'stream_event',event});
createInterface({input:process.stdin}).on('line',async l=>{const m=JSON.parse(l);if(m.type!=='user')return;const t=m.message.content;
  fs.appendFileSync(${JSON.stringify(PR)}+'/'+id+'.jsonl',JSON.stringify({type:'user',sessionId:id,timestamp:new Date().toISOString(),cwd:process.cwd(),message:{role:'user',content:t}})+'\\n');
  if(id===${JSON.stringify(ID(2))}){const input={file_path:${JSON.stringify(N[0])},content:${JSON.stringify(N[1])}};out({type:'assistant',message:{content:[{type:'tool_use',name:'Write',input}]}});out({type:'control_request',request_id:'r',request:{subtype:'can_use_tool',tool_name:'Write',input}});return}
  ev({type:'message_start'});ev({type:'content_block_start',content_block:{type:'text'}});for(const x of ${JSON.stringify(SLOW)}.match(/.{1,6}/gs)){ev({type:'content_block_delta',delta:{type:'text_delta',text:x}});await new Promise(r=>setTimeout(r,10))}
}).on('close',()=>process.exit());`);

const add=(n,title,hours,tok,msgs)=>{mk(ID(n),title,msgs);const f=P.join(PR,ID(n)+'.jsonl'),t=now-hours*H,A=fs.readFileSync(f,'utf8').trim().split('\n').map(l=>JSON.parse(l));A.forEach((x,i)=>{x.timestamp=new Date(t+i*4e4).toISOString();if(x.type==='assistant')x.message.usage={input_tokens:tok}});fs.writeFileSync(f,A.map(x=>JSON.stringify(x)).join('\n')+'\n');fs.utimesSync(f,new Date(t),new Date(t))};
const tx=t=>['assistant',[{type:'text',text:t}]],use=(id,name,input)=>['assistant',[{type:'tool_use',id,name,input}]],res=(id,c)=>['user',[{type:'tool_result',tool_use_id:id,content:c}]];
const S=L(['Mağaza: ödeme sayfası','Mağaza: ürün metinleri','İzmir gezisi','Okuma listesi','Yedekleme betiği','Yönetici','Araştırmacı','Yazar'],['Shop: checkout page','Shop: product texts','Trip to Izmir','Reading list','Backup script','Coordinator','Researcher','Writer']);
add(1,S[0],1,182000,[['user',L('Kupon kullanılınca toplam yanlış çıkıyor. Düzeltir misin?','The total is wrong when a coupon is used. Can you fix it?')],use('a','Grep',{pattern:'coupon'}),res('a','src/cart.js:18'),
  use('b','Edit',{file_path:'src/cart.js',old_string:'  return sum - coupon;',new_string:'  const total = sum - coupon;\n  return Math.max(0, total);'}),res('b','ok'),use('c','Bash',{command:'npm test'}),res('c','cart\n  ok  adds up the items\n  ok  takes the coupon off\n  ok  never goes below zero\n24 passed'),
  tx(L('Düzelttim. Kupon toplamı **eksiye** düşürebiliyordu, artık sıfırda duruyor.\n\n| Durum | Önce | Sonra |\n|---|---|---|\n| 40 − 50 | −10 | 0 |\n| 40 − 5 | 35 | 35 |','Fixed. The coupon could make the total **negative**; now it stops at zero.\n\n| Case | Before | After |\n|---|---|---|\n| 40 − 50 | −10 | 0 |\n| 40 − 5 | 35 | 35 |'))]);
add(2,S[1],2,64000,[['user',L('Ürün metinlerini kısalt, lütfen.','Shorten the product texts, please.')],tx(L('Üçünü de tek satıra indirdim. Bir dosyaya kaydedeyim mi?','I cut all three down to one line. Shall I save them to a file?'))]);
add(3,S[2],5,331000,[['user',L('İzmir\'de iki gün için bir plan yap.','Plan two days in Izmir.')],tx(L('**1. gün:** Kemeraltı, Saat Kulesi, akşam Kordon.\n\n**2. gün:** Efes, dönüşte Şirince.\n\nEfes\'e sabah erken git, öğlen çok sıcak oluyor.','**Day 1:** Kemeraltı bazaar, the Clock Tower, Kordon in the evening.\n\n**Day 2:** Ephesus, then Şirince on the way back.\n\nGo to Ephesus early; it gets very hot at noon.'))]);
add(4,S[3],26,21000,[['user',L('Bu yıl okuduklarımı listele.','List what I read this year.')],tx(L('Şu ana kadar dokuz kitap var:\n\n- 4 roman\n- 3 tarih\n- 2 bilim','Nine books so far:\n\n- 4 novels\n- 3 history\n- 2 science'))]);
add(5,S[4],50,98000,[['user',L('Her gece yedek alan bir betik yaz.','Write a script that makes a backup every night.')],tx(L('Hazır. Son 7 yedeği tutar, eskisini siler:\n\n```sh\ntar czf "backup-$(date +%F).tgz" notes/\nls -t backup-*.tgz | tail -n +8 | xargs rm -f\n```','Done. It keeps the last 7 and removes older ones:\n\n```sh\ntar czf "backup-$(date +%F).tgz" notes/\nls -t backup-*.tgz | tail -n +8 | xargs rm -f\n```'))]);
add(6,S[5],3,120000,[['user',L('Karşılaştırma yazısını hazırlayın.','Get the comparison article ready.')],tx(L('Araştırmacıdan kaynakları, yazardan taslağı istedim. İkisi de hazır.','I asked the researcher for sources and the writer for a draft. Both are ready.'))]);
add(7,S[6],3.2,76000,[['user',L('Kaynakları tara.','Search the sources.')],tx(L('Üç güvenilir kaynak buldum.','I found three good sources.'))]);add(8,S[7],3.4,43000,[['user',L('Taslağı yaz.','Write the draft.')],tx(L('Taslak hazır.','The draft is ready.'))]);

const D=P.join(T,'data'),f=(k,from,to,text,min)=>({ts:now-3*H+min*6e4,kind:k,from:ID(from),...(to?{to:ID(to)}:{}),text});fs.mkdirSync(D,{recursive:true});
fs.writeFileSync(P.join(D,'feed.json'),JSON.stringify([f('msg',6,7,L('Üç güvenilir kaynak bul, her birini iki cümleyle özetle.','Find three good sources and sum each up in two sentences.'),1),f('reply',7,6,L('Üç kaynak hazır, özetleri kaynaklar.md içinde.','Three sources are ready, summed up in sources.md.'),6),f('note',7,0,L('İkinci kaynağın fiyatları geçen yıldan.','The prices in the second source are from last year.'),7),f('msg',6,8,L('kaynaklar.md ile bir sayfalık taslak yaz.','Write a one-page draft from sources.md.'),8),f('reply',8,6,L('Taslak hazır, bir sayfa.','The draft is ready, one page.'),15)]));
const sv=await boot(),post=(op,b)=>js(`const r=await fetch('/${op}',{method:'POST',headers:{'x-token':new URLSearchParams(location.search).get('t')},body:JSON.stringify(${JSON.stringify(b)})});if(!r.ok)throw new Error('${op} '+await r.text());return r.text()`);
const size=(width,height)=>cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1.5,mobile:false});
// No real path or user name may end up in a picture.
const take=async n=>{await js('document.activeElement?.blur()');await still();await zz(250);
  const left=await js(`const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let t;t=w.nextNode();)if(t.data.includes(${JSON.stringify(W)}))t.data=t.data.replaceAll(${JSON.stringify(W)},${JSON.stringify('C:\\dev\\shop')});document.querySelector('#toast').hidden=true;const p=document.querySelector('#tip');if(p.matches(':popover-open'))p.hidePopover();const s=document.body.innerText+[...document.querySelectorAll('input,textarea')].map(e=>e.value).join();return ${JSON.stringify([T,os.userInfo().username])}.filter(x=>s.includes(x))`);
  if(!Array.isArray(left)||left.length)throw new Error(n+': a real path or name is visible '+left);
  const r=await cdp('Page.captureScreenshot',{format:'webp',quality:88});fs.writeFileSync(P.join(OUT,n+'.webp'),Buffer.from(r.data,'base64'));console.log(n)};
const beside=async t=>{await ctx(t,L('Yanda aç','Open beside'));await zz(300)},pane=t=>`[...document.querySelectorAll('.pane:not(.off)')].find(p=>p.querySelector('h2').textContent.includes(${JSON.stringify(t)}))`;
const write=(t,m)=>js(`const p=${pane(t)},e=p.querySelector('.txt');e.value=${JSON.stringify(m)};p.querySelector('.comp').requestSubmit()`),theme=async t=>{const s=JSON.parse(await js('return document.documentElement.dataset.boot')).set;await post('settings',{...s,lang:L('tr','en'),tour:false,theme:t});await go(sv.url);await zz(300)};
const clear=()=>js(`for(let b;b=document.querySelector('.ph [aria-label="${L('Pencereyi kapat','Close window')}"]');)b.click()`),shut=()=>js('document.querySelector("#dlg").close()');
await main(async()=>{
  await size(1280,800);await go(sv.url);await theme('light');
  await post('links',{do:'folder-new',name:L('Karşılaştırma yazısı','Comparison article'),ids:[6,7,8].map(ID)});
  const set=(n,o)=>post('links',{do:'chat-set',sid:ID(n),...o});
  await set(1,{color:'#2f6fd6',emoji:'🛒'});await set(2,{color:'#4b8b3b',emoji:'📝'});await set(3,{pin:true,emoji:'✈️',color:'#d1603a'});await set(6,{role:L('İşi böler, sonuçları birleştirir','Splits the job and puts the results together')});await set(7,{role:L('Kaynakları tarar, özet çıkarır','Searches sources and sums them up')});await set(8,{role:L('Metni yazar','Writes the text')});await zz(400);

  // What Claude did: every step opened.
  await pick(S[0]);await zz(400);await js(`for(const d of document.querySelectorAll('.act .msgs details'))d.open=true;await new Promise(r=>setTimeout(r,300));document.querySelector('.act .msgs').scrollTop=0`);await take('steps');
  // A folder of chats that work together.
  await js(`[...document.querySelectorAll('.fn')][0].click()`);await zz(400);await size(1280,1180);await js(`for(const d of document.querySelectorAll('.folder details'))d.open=false`);await take('folder');await size(1280,800);
  // The menu of a chat.
  await clear();await pick(S[0]);await ctx(S[2]);await take('menu');await js('document.querySelector("#menu").hidePopover()');
  // Reminders and tasks.
  const at=(d,h)=>{const x=new Date(now+d*24*H);x.setHours(h,0,0,0);return+x};
  await post('plan',{do:'set',kind:'remind',text:L('Efes biletlerini al','Buy the tickets for Ephesus'),at:at(1,10),rep:'once',sid:ID(3)});await post('plan',{do:'set',kind:'task',text:L('Testleri çalıştır, kalanı kısaca yaz','Run the tests and sum up what fails'),at:at(1,9),rep:'work',sid:ID(1)});await post('plan',{do:'set',kind:'task',text:L('Haftanın okuma listesini güncelle','Update the reading list of the week'),at:at(3,18),rep:'week',sid:ID(4)});await zz(300);
  await btn(L('Hatırlatıcılar ve görevler','Reminders and tasks'));await zz(300);await take('tasks');await shut();
  // The icon, and the settings.
  await btn(L('Ayarlar','Settings'));await zz(300);await take('settings');await btn(L('Simgeyi değiştir','Change the icon'));await zz(300);await btn(L('Komut satırı','Command line'));await btn(L('Mor','Purple'));await take('icon');await shut();
  // Two side by side, one of them asking.
  await size(1440,860);await clear();await pick(S[0]);await beside(S[1]);await write(S[1],L('Evet, kaydet.','Yes, save them.'));if(!await until('document.querySelector(".ask")'))throw new Error('no question');await js(`${pane(S[0])}.querySelector('.msgs').scrollTop=0`);await take('main');
  // Four windows, dark.
  await theme('dark');await size(1500,940);await clear();await pick(S[2]);await btn(L('Pencereyi böl','Split the window'));await btn(L('Dörde böl (2 × 2)','Four windows (2 × 2)'),'document.querySelector("#menu")');await zz(300);
  for(const n of[4,6,3])await beside(S[n]);await write(S[6],L('Bir de hız testlerine bak.','Look at the speed tests too.'));await zz(900);await take('four');
});
