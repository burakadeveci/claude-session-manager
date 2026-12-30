'use strict';
{
const $=i=>document.getElementById(i),R=document.documentElement,TOKEN=new URLSearchParams(location.search).get('t');
const set={theme:R.dataset.theme,lang:R.dataset.lang,mode:R.dataset.mode,color:R.style.getPropertyValue('--c').trim()};
// Only Windows calls it the Recycle Bin.
const bin=t=>/^Win/.test(navigator.platform)?t:t.replace('Geri Dönüşüm','Çöp').replace('Recycle Bin','Trash');
let tr=true,loc='tr';const L=(t,e)=>bin(tr?t:e);
const setLang=()=>{tr=set.lang==='auto'?navigator.language.startsWith('tr'):set.lang==='tr';loc=tr?'tr':'en-GB';R.lang=tr?'tr':'en'};setLang();

const S=new Map(),sel=new Set(),chats=new Map(),notes=new Map(),drafts=new Map();
let H={folders:[],chats:{},pairs:[],limit:10,feed:[],waiting:[],paused:[]},curF=null;const shut=new Set();
let cur=null,tab='all',live=new Set(),scanning=null,shown=60,only=true,list=[];

const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c.filter(x=>x!=null));return e};
const B=(t,f,p={})=>el('button',{type:'button',textContent:t,onclick:f,...p});
const press=(b,v)=>{b.setAttribute('aria-pressed',v);return b};
const fold=s=>s.replace(/[İIı]/g,'i').toLowerCase().replace(/[çğöşüâîû]/g,c=>'cgosuaiu'['çğöşüâîû'.indexOf(c)]);
const mb=b=>b<1e5?Math.max(1,Math.round(b/1024))+' KB':(b/1048576).toLocaleString(loc,{maximumFractionDigits:b<1e7?1:0})+' MB';
const day=t=>new Date(t).toLocaleString(loc,{day:'numeric',month:'short',year:new Date(t).getFullYear()===new Date().getFullYear()?undefined:'numeric',hour:'2-digit',minute:'2-digit'});
let tt;const toast=(m,ms=5000)=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,ms)};
const copy=(t,m)=>navigator.clipboard.writeText(t).then(()=>toast(m),()=>toast(L('Panoya kopyalanamadı.','Could not copy.')));

const ERR={LIVE:['Oturum şu an bir terminalde açık. Önce orada kapat.','This session is open in a terminal. Close it there first.'],BUSY:['Bu oturumda Claude şu an cevap yazıyor.','Claude is replying in this session right now.'],
CHANGED:['Oturum listelendikten sonra değişmiş. Liste yenilendi, kontrol edip tekrar dene.','The session changed after it was listed. The list is refreshed; check it and try again.'],NOFILE:['Oturum dosyası bulunamadı.','The session file was not found.'],BADID:['Oturum kimliği geçersiz.','The session id is not valid.'],
BINOFF:['Geri Dönüşüm Kutusu bu bilgisayarda kapalı. Kalıcı silmemek için durdum.','The Recycle Bin is turned off on this computer. Stopped, so that nothing is deleted for good.'],TRASH:['Geri Dönüşüm Kutusu\'na taşınamadı.','Could not move it to the Recycle Bin.'],
NOCLAUDE:['Claude Code bulunamadı. Kurulu olduğundan ve terminalde "claude" komutunun çalıştığından emin ol.','Claude Code was not found. Make sure it is installed and that "claude" works in a terminal.'],NOCWD:['Oturumun klasörü artık yok, bu yüzden devam edilemiyor.','The folder of this session no longer exists, so it cannot continue.'],
NOTERM:['Terminal programı bulunamadı.','No terminal program was found.'],BADNAME:['Bir ad yaz.','Enter a name.'],GONE:['Bu soru artık geçerli değil.','This question is no longer open.'],EMPTY:['Mesaj boş.','The message is empty.'],TOOBIG:['Mesaj çok uzun.','The message is too long.'],DENIED:['Erişim reddedildi. Pencereyi kapatıp uygulamayı yeniden aç.','Access denied. Close the window and start the app again.']};
const say=e=>{const m=e.message||String(e);if(ERR[m])return L(...ERR[m]);return /Failed to fetch|network/i.test(m)?L('Uygulamanın arka planı kapanmış. Pencereyi kapatıp yeniden aç.','The background part of the app has stopped. Close the window and start the app again.'):m};

async function api(op,body={},on){
  const r=await fetch('/'+op,{method:'POST',headers:{'x-token':TOKEN},body:JSON.stringify(body)});
  if(!r.ok)throw new Error(await r.text());
  const rd=r.body.pipeThrough(new TextDecoderStream()).getReader();let b='',x;
  while(!(x=await rd.read()).done){b+=x.value;const a=b.split('\n');b=a.pop();for(const l of a)if(l){const m=JSON.parse(l);if(m.t==='fail')throw new Error(m.m);on?.(m)}}
}
const ref=s=>({id:s.id,proj:s.proj,cwd:s.cwd,mtime:s.mtime});

// ---- list ----
function put(m){
  const o=m.o,f=o.msgs.find(x=>x.r==='u');
  S.set(m.key,{key:m.key,id:m.id,proj:m.proj,sig:m.sig,mtime:m.mtime,size:m.size,first:o.first,cwd:o.cwd,msgs:o.msgs,name:o.custom||o.ai||(f?f.t.slice(0,90):''),n:o.msgs.length,at:o.last||m.mtime,f:fold([o.custom,o.ai,...o.msgs.map(x=>x.t)].join('\n'))});
}
const title=s=>s.name||L('Adsız oturum','Untitled session');
const scan=()=>scanning||=(async()=>{
  $('ref').disabled=true;$('go').hidden=true;
  const seen=new Set();let n=0,bad=0;const step=()=>{$('sum').textContent=$('note').textContent=`${L('Okunuyor','Reading')}: ${seen.size} / ${n}`};
  try{
    await api('scan',{known:Object.fromEntries([...S].map(([k,s])=>[k,s.sig]))},m=>{
      if(m.t==='live')live=new Set(m.ids);else if(m.t==='n')n=m.n;else if(m.t==='bad')bad++;
      else if(m.key){seen.add(m.key);if(m.t==='s')put(m);step()}});
    for(const k of [...S.keys()])if(!seen.has(k)){S.delete(k);sel.delete(k)}
    for(const k of [...sel])if(locked(S.get(k)))sel.delete(k);
    $('start').hidden=true;$('app').hidden=false;
    if(bad)toast(L(`${bad} oturum dosyası okunamadı.`,`${bad} session files could not be read.`));
    if(cur&&!S.has(cur))cur=null;
    draw();read();
  }catch(e){
    const t=L('Oturumlar okunamadı: ','Could not read the sessions: ')+say(e);
    if($('app').hidden){$('note').textContent=t;$('go').hidden=false}else{sum();toast(t,9000)}
  }finally{scanning=null;$('ref').disabled=false}
})();
const TABS=[['all',['Tümü','All'],()=>1],['live',['Açık','Open'],s=>live.has(s.id)],['empty',['Boş','Empty'],s=>!s.n],['old',['30+ gün','30+ days'],s=>Date.now()-s.at>2592e6]];
const sum=()=>{const a=[...S.values()];$('sum').textContent=L(`${a.length} oturum, toplam `,`${a.length} sessions, `)+mb(a.reduce((x,s)=>x+s.size,0))+L('',' in total')};
const Q=()=>fold($('q').value.trim());
const locked=s=>live.has(s.id)||chats.has(s.id);
const byId=id=>{for(const s of S.values())if(s.id===id)return s};
const nameOf=id=>{const s=byId(id);return s?title(s):id.slice(0,8)};
const info=id=>H.chats[id]||{folder:null,role:'',report:'done'};
const folderOf=id=>H.folders.find(f=>f.id===info(id).folder);
const peersOf=id=>{const f=folderOf(id),r=new Set(H.pairs.flatMap(([a,b])=>a===id?[b]:b===id?[a]:[]));if(f?.talk)for(const [k,c] of Object.entries(H.chats))if(c.folder===f.id)r.add(k);r.delete(id);return[...r].filter(byId)};
const link=b=>api('links',b).catch(e=>{toast(say(e));throw e});
function draw(){
  sum();const a=[...S.values()],q=Q(),mx=Math.max(1,...a.map(s=>s.size)),so=$('sort').value;
  $('tabs').replaceChildren(...TABS.map(([k,l,f])=>press(B(L(...l)+' '+a.filter(f).length,()=>{tab=k;draw();$('tab-'+k).focus()},{id:'tab-'+k}),tab===k)));
  list=a.filter(TABS.find(t=>t[0]===tab)[2]).filter(s=>!q||s.f.includes(q)||s.id.startsWith(q)).sort((x,y)=>so==='last'?y.at-x.at:so==='old'?x.at-y.at:so==='title'?title(x).localeCompare(title(y),loc):y[so]-x[so]);
  const top=$('list').scrollTop,item=s=>{
    const c=el('input',{type:'checkbox',checked:sel.has(s.key),disabled:locked(s),onchange(){c.checked?sel.add(s.key):sel.delete(s.key);bulk()}});c.setAttribute('aria-label',L('Seç: ','Select: ')+title(s));
    const i=el('i');i.style.width=100*s.size/mx+'%';const ch=chats.get(s.id);
    const st=ch&&!ch.over?(ch.asks.size?L('İzin bekliyor · ','Needs permission · '):L('Yazıyor · ','Replying · ')):live.has(s.id)?L('Açık · ','Open · '):'';
    return el('div',{className:'it'+(s.key===cur?' on':''),draggable:true,ondragstart(e){e.dataTransfer.setData('text/x-session',s.id);e.dataTransfer.effectAllowed='move'}},el('label',{},c),el('button',{type:'button',onclick(){pick(s.key)}},el('b',{textContent:title(s)}),el('span',{},st?el('em',{textContent:st}):null,`${day(s.at)} · ${s.n} ${L('mesaj','messages')} · ${mb(s.size)}`),el('div',{className:'bar'},i)))};
  const drop=(e,f)=>{e.ondragover=x=>{if(x.dataTransfer.types.includes('text/x-session')){x.preventDefault();e.classList.add('over')}};e.ondragleave=()=>e.classList.remove('over');e.ondrop=x=>{x.preventDefault();e.classList.remove('over');const id=x.dataTransfer.getData('text/x-session');if(id)link({do:'move',ids:[id],folder:f})};return e};
  const out=[];
  for(const f of H.folders){
    const m=list.filter(s=>info(s.id).folder===f.id);if(!m.length&&(q||tab!=='all'))continue;
    const open=!!q||!shut.has(f.id),d=el('i',{className:'dot'});d.style.background=f.color;
    const t=B(open?'▾':'▸',()=>{open?shut.add(f.id):shut.delete(f.id);draw()},{className:'tw'});t.setAttribute('aria-expanded',open);t.setAttribute('aria-label',L('Aç veya kapat: ','Open or close: ')+f.name);
    out.push(drop(el('div',{className:'fo'+(curF===f.id?' on':'')},t,el('button',{type:'button',className:'fn',onclick(){openFolder(f.id)}},d,el('b',{textContent:f.name}),el('span',{textContent:m.length}))),f.id));
    if(open)out.push(...m.map(item));
  }
  const free=list.filter(s=>!folderOf(s.id));
  if(H.folders.length&&(free.length||!q))out.push(drop(el('div',{className:'fo none'},el('span',{textContent:L('Klasörsüz','No folder')+' '+free.length})),null));
  out.push(...free.map(item));
  if(!list.length)out.push(el('p',{className:'empty',textContent:q?L('Aramayla eşleşen oturum yok.','No session matches the search.'):L('Bu grupta oturum yok.','No sessions in this group.')}));
  $('list').replaceChildren(...out);
  $('list').scrollTop=top;bulk();
}
function bulk(){
  const free=list.filter(s=>!locked(s)),z=[...sel].reduce((a,k)=>a+(S.get(k)?.size||0),0);
  $('all').checked=free.length>0&&free.every(s=>sel.has(s.key));
  $('cnt').textContent=sel.size?`${sel.size} ${L('seçili','selected')}, ${mb(z)}`:L('Listedekilerin hepsini seç','Select all in the list');
  $('bdel').disabled=$('bmove').disabled=!sel.size;
}

// ---- reading ----
const md=t=>{const e=el('div',{className:'t'});e.innerHTML=DOMPurify.sanitize(marked.parse(t),{FORBID_TAGS:['style','img','form','button','textarea','select','svg','video','audio'],FORBID_ATTR:['style','class','id','color','bgcolor']});for(const a of e.querySelectorAll('a'))if(/^https?:/.test(a.href)&&!a.href.startsWith(location.origin)){a.target='_blank';a.rel='noreferrer'}else a.removeAttribute('href');return e};
const plain=t=>el('div',{className:'t',textContent:t});
const WHO=m=>({p:m?.from,u:L('Sen','You'),a:'Claude',s:L('Özet','Summary'),c:L('Komut çıktısı','Command output')});
const tools=k=>Object.entries(k).map(([n,c])=>n+(c>1?' ×'+c:'')).join(', ');
const head=(r,ts,x='')=>el('header',{},el('b',{textContent:WHO()[r]}),ts?' '+day(ts):'',x);
function mark(){
  CSS.highlights?.delete('hit');const q=Q();if(!q||!cur||!window.Highlight)return;
  const rs=[],w=document.createTreeWalker($('msgs'),4);let n;
  while(n=w.nextNode()){const t=fold(n.data);let i=-1;while((i=t.indexOf(q,i+1))>=0&&i+q.length<=n.length){const r=new Range;r.setStart(n,i);r.setEnd(n,i+q.length);rs.push(r)}}
  CSS.highlights.set('hit',new Highlight(...rs));
}
function pick(k){
  if(cur)drafts.set(cur,$('txt').value);
  cur=k;curF=null;shown=60;only=true;$('txt').value=drafts.get(k)||'';draw();read(true);
}
function home(){
  const li=a=>el('ul',{},...a.map(x=>el('li',{textContent:x})));
  return el('div',{className:'home'},
    el('h2',{textContent:L('Okumak veya devam etmek için soldan bir oturum seç','Pick a session on the left to read or continue it')}),
    el('p',{textContent:L('Konuşmalar bu bilgisayardaki Claude Code dosyalarından okunur. Uygulama onları hiçbir yere yüklemez; yalnız mesaj gönderdiğinde Claude Code her zamanki gibi Anthropic\'e bağlanır.','Conversations are read from the Claude Code files on this computer. The app uploads them nowhere; only when you send a message does Claude Code connect to Anthropic, as it always does.')}),
    el('h3',{textContent:L('Buradan yapabildiklerin','What you can do here')}),
    li([L('Oturumları bulmak, okumak, yeniden adlandırmak ve Geri Dönüşüm Kutusu\'na taşımak.','Find, read and rename sessions, and move them to the Recycle Bin.'),
      L('Bir oturumda sohbete devam etmek. Claude dosya değiştirmek ya da komut çalıştırmak isterse önce sana sorar. Ayarlarında önceden izin verdiğin işlemler sorulmaz.','Continue the chat in a session. If Claude wants to change a file or run a command, it asks you first. Actions you already allowed in your Claude Code settings are not asked about.'),
      L('Oturumları klasörlere ayırmak: listeden sürükle ya da seçip Klasöre taşı\'ya bas.','Sort sessions into folders: drag them in the list, or select them and press Move to folder.'),
      L('Sohbetleri birbiriyle konuşturmak. Aynı klasördekiler kendiliğinden bağlıdır; ayrı duran ikisini Eşleştir ile bağlarsın. Bir sohbet diğerinden iş isteyebilir ya da herkese kısa not bırakabilir. Otomatik mesajlar sınıra gelince durur ve sana sorulur.','Let chats talk to each other. Those in one folder are linked by themselves; link any other two with Link. A chat can ask another for work, or leave a short note for all. Automatic messages stop at a limit and you are asked.'),
      L('/compact gibi menü açmayan komutları ve kendi skill\'lerini mesaj kutusundan çalıştırmak.','Run commands that open no menu, such as /compact, and your own skills from the message box.')]),
    el('h3',{textContent:L('Yalnız terminalde yapılabilenler','What only the terminal can do')}),
    li([L('Menü açan komutlar: /config, /model, /resume, /mcp, /permissions, /agents, /login gibi. Buraya yazarsan menü açılmaz.','Commands that open a menu, such as /config, /model, /resume, /mcp, /permissions, /agents and /login. Typed here, they open no menu.'),
      L('Görsel yapıştırmak, @ ile dosya seçmek, Esc Esc ile önceki mesaja dönmek ve klavye kısayolları.','Pasting images, picking files with @, going back to an earlier message with Esc Esc, and keyboard shortcuts.'),
      L('Terminalde açık olan bir oturuma yazmak. İki taraf aynı konuşmayı karıştırmasın diye önce terminaldekini kapatman gerekir.','Writing to a session that is open in a terminal. Close it there first, so that the two do not mix up one conversation.'),
      L('Claude\'un arka planda bıraktığı işleri beklemek. Buradaki her mesaj cevabıyla birlikte biter.','Waiting for work that Claude leaves running in the background. Here, each message ends with its reply.')]),
    el('p',{className:'small',textContent:L('Bunlar için oturumu seçip "Terminalde devam et"e bas. Uzun oturumlarda her mesaj, terminalde olduğu gibi, kullanım hakkından daha çok harcar.','For these, pick the session and press "Continue in terminal". In long sessions each message uses more of your plan, as it does in the terminal.')}));
}
function read(open){
  const s=S.get(cur),box=$('msgs');document.body.classList.toggle('reading',!!s||!!curF);$('head').hidden=!s;composer();
  if(!s){const f=H.folders.find(x=>x.id===curF);if(!f)curF=null;box.replaceChildren(...(f?folderPage(f):[home()]));if(f)feed();box.scrollTop=0;return}
  const lk=locked(s),keep=box.scrollTop;
  const back=B(L('Listeye dön','Back to list'),()=>{cur=null;draw();read()},{id:'back'});
  $('head').replaceChildren(el('h2',{textContent:title(s)}),el('div',{className:'small',textContent:`${s.first?day(s.first)+' – ':''}${day(s.at)} · ${s.cwd||s.proj} · ${s.id.slice(0,8)}`}),
    ...(peersOf(s.id).length?[el('div',{className:'small',id:'linked',textContent:L('Bağlı sohbetler: ','Linked chats: ')+peersOf(s.id).map(nameOf).join(', ')})]:[]),
    el('div',{className:'row'},back,B(L('Terminalde devam et','Continue in terminal'),()=>api('resume',ref(s)).then(()=>toast(L('Terminal açılıyor.','Opening the terminal.')),e=>toast(say(e),8000)),{disabled:lk}),
      B(L('Yeniden adlandır','Rename'),()=>rename(s),{disabled:lk}),
      B(L('Klasör','Folder')+': '+(folderOf(s.id)?.name||L('yok','none')),()=>moveTo([s.id])),B(L('Eşleştir','Link'),()=>pairs(s)),
      B(L('Metni kopyala','Copy text'),()=>copy('# '+title(s)+'\n\n'+s.msgs.filter(m=>m.t).map(m=>`**${WHO(m)[m.r]}** (${day(m.ts)})\n\n${m.t}`).join('\n\n---\n\n'),L('Konuşma Markdown olarak kopyalandı.','Copied the conversation as Markdown.'))),
      B(L('Dosyayı göster','Show file'),()=>api('reveal',ref(s)).catch(e=>toast(say(e)))),B(L('Sil','Delete'),()=>ask([s]),{className:'del',disabled:lk})));
  const q=Q(),hits=q?s.msgs.filter(m=>fold(m.t).includes(q)):[],f=q&&only&&hits.length&&!chats.has(s.id),A=f?hits:s.msgs,from=Math.max(0,A.length-shown),out=[];
  if(hits.length)out.push(el('p',{className:'row small'},L(`${hits.length} mesaj eşleşiyor.`,`${hits.length} messages match.`),B(only?L('Tüm konuşmayı göster','Show the whole conversation'):L('Yalnız eşleşenleri göster','Show matches only'),()=>{only=!only;read()})));
  if(from)out.push(el('p',{},B(L(`Önceki ${Math.min(from,100)} mesajı göster`,`Show ${Math.min(from,100)} earlier messages`),()=>{const h=box.scrollHeight-box.scrollTop;shown+=100;read();box.scrollTop=box.scrollHeight-h})));
  for(const m of A.slice(from)){
    if(m.r==='s'||m.r==='c'){out.push(el('details',{className:'m',open:!!f||m.r==='c'},el('summary',{textContent:m.r==='s'?L('Bağlam özeti (otomatik)','Context summary (automatic)'):WHO().c}),m.r==='s'?md(m.t):el('pre',{textContent:m.t})));continue}
    if(m.r==='p'){out.push(fromPeer(m));continue}
    out.push(el('article',{className:'m '+m.r},head(m.r,m.ts,m.k&&tools(m.k)?' · '+tools(m.k):''),m.t?(m.r==='u'?plain(m.t):md(m.t)):null));
  }
  if(!s.msgs.length)out.push(el('p',{className:'empty',textContent:L('Bu oturumda hiç mesaj yok.','This session has no messages.')}));
  if(chats.has(s.id))out.push(chats.get(s.id).box);
  if(notes.has(s.id))out.push(el('p',{className:'err',textContent:notes.get(s.id)}));
  box.replaceChildren(...out);box.scrollTop=open?(f?0:box.scrollHeight):keep;mark();
}

// ---- chat ----
function composer(){
  const s=S.get(cur),busy=!!s&&chats.has(s.id);$('comp').hidden=!s;if(!s)return;
  const lv=live.has(s.id);$('box').hidden=lv;
  $('lock').textContent=lv?L('Bu oturum şu an bir terminalde açık. Buradan yazmak için orada kapat, sonra Yenile\'ye bas.','This session is open in a terminal. To write here, close it there and press Refresh.'):'';
  $('txt').disabled=busy||!!sending;$('send').disabled=!!sending;$('send').hidden=busy;$('stop').hidden=!busy;$('mode').disabled=busy;
}
const near=()=>{const b=$('msgs');return b.scrollHeight-b.scrollTop-b.clientHeight<120};
const fromPeer=m=>el('article',{className:'m p'},el('header',{},el('b',{textContent:m.from}),' '+(m.kind==='reply'?L('cevap verdi','answered'):L('bu sohbetten istedi','asked this chat'))+(m.ts?' · '+day(m.ts):'')),md(m.t));
let sending=null; // session id, from pressing Send until its turn starts
async function send(){
  const s=S.get(cur),text=$('txt').value.trim();if(!s||!text||sending||chats.has(s.id))return;
  const key=s.key;sending=s.id;composer();notes.delete(s.id);
  try{await api('chat',{...ref(s),text,mode:$('mode').value});drafts.delete(key);if(cur===key)$('txt').value='';only=false;setTimeout(()=>{if(sending===s.id){sending=null;composer()}},5000)}
  catch(e){sending=null;notes.set(s.id,say(e));if(/^(LIVE|NOFILE)$/.test(e.message))rescan()}
  if(cur===key&&!chats.has(s.id))read(true);
}
const rescan=async()=>{while(scanning)await scanning;await scan()};
const stick=(c,f)=>{const n=S.get(cur)?.id===c.sid&&near();f();if(n)$('msgs').scrollTop=$('msgs').scrollHeight};
const paint=c=>{c.raf=0;if(c.part)stick(c,()=>{const e=md(c.raw);c.part.replaceWith(e);c.part=e})};
// One event of a running turn. Turns that another chat started arrive the same way as the user's own.
function turn(m){
  const id=m.sid,here=S.get(cur)?.id===id;let c=chats.get(id);
  if(m.t==='start'){
    const body=el('div'),tl=el('div',{className:'tools',textContent:L('Claude düşünüyor…','Claude is thinking…')});
    c={sid:id,body,tl,raw:'',part:null,raf:0,used:{},asks:new Map(),auto:!!m.items};
    c.box=el('div',{},...(m.items?m.items.map(x=>fromPeer({from:x.from,kind:x.kind,t:x.text,ts:m.ts})):[el('article',{className:'m u'},head('u',m.ts),plain(m.text))]),el('article',{className:'m a'},head('a',m.ts),body,tl));
    chats.set(id,c);if(sending===id)sending=null;const s=byId(id);if(s)sel.delete(s.key);notes.delete(id);draw();flow();if(here)read(true);return;
  }
  if(!c)return;
  if(m.t==='p'){if(c.raf){cancelAnimationFrame(c.raf);paint(c)}c.raw='';c.part=el('div',{className:'t'});c.body.append(c.part)}
  else if(m.t==='d'){c.raw+=m.x;c.raf||=requestAnimationFrame(()=>paint(c))}
  else if(m.t==='tool'){c.used[m.name]=(c.used[m.name]||0)+1;stick(c,()=>c.tl.textContent=L('Çalışıyor: ','Working: ')+tools(c.used))}
  else if(m.t==='ask'){const e=question({id},m);e.tool=m.tool;c.asks.set(m.rid,e);stick(c,()=>c.box.append(e));draw();if(!here)toast(L('Claude izin bekliyor: ','Claude is waiting for your permission: ')+nameOf(id),15000);else e.querySelector('button.main')?.scrollIntoView({block:'nearest'})}
  else if(m.t==='unask'){const e=c.asks.get(m.rid);c.asks.delete(m.rid);if(m.allow===undefined)e?.remove();else e?.replaceChildren(el('div',{className:'small',textContent:(m.allow?L('İzin verildi: ','Allowed: '):L('Reddedildi: ','Denied: '))+(e.tool==='AskUserQuestion'?L('soru','question'):e.tool)}));draw()}
  else if(m.t==='done'){
    c.over=true;c.tl.textContent=tools(c.used);draw();flow();
    if(c.raf){cancelAnimationFrame(c.raf);paint(c)}
    const er=m.err?say(m.err):m.stopped?L('Cevap durduruldu.','The reply was stopped.'):'';if(er)notes.set(id,er);
    rescan().then(()=>{if(chats.get(id)!==c)return;const n=near();chats.delete(id);draw();flow();if(S.get(cur)?.id===id){read(n);if(!c.auto)$('txt').focus()}});
  }
}
let first=true;
function events(){
  const es=new EventSource('/events?t='+encodeURIComponent(TOKEN));
  es.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.t==='hello'){chats.clear();for(const r of m.runs)for(const x of r.log)turn({sid:r.sid,...x});hub(m.state);if(!first)rescan();first=false}
    else if(m.t==='hub')hub(m.state);else turn(m);
  };
}

// ---- folders and links ----
function hub(h){
  const was=JSON.stringify([H.folders,Object.entries(H.chats).map(([k,c])=>[k,c.folder]),H.pairs]);H=h;if($('app').hidden)return;
  flow();if(was!==JSON.stringify([H.folders,Object.entries(H.chats).map(([k,c])=>[k,c.folder]),H.pairs])){draw();if(!$('msgs').contains(document.activeElement)||document.activeElement===$('msgs'))read()}
  if(curF)feed();
}
const WHY={terminal:['terminalde açık, kapanınca iletilecek','open in a terminal, sent once it is closed'],busy:['sohbet meşgul, sırada','the chat is busy, in line'],folder:['aynı klasördeki işin bitmesini bekliyor','waits for work in the same project folder'],others:['diğer cevapları bekliyor','waits for the other answers'],limit:['sınır nedeniyle durdu','stopped at the limit'],gone:['sohbet bulunamadı','the chat was not found']};
function flow(){
  const w=H.waiting.filter(x=>x.why!=='limit'),n=[...chats.values()].filter(c=>c.auto&&!c.over).length,out=[];
  for(const p of H.paused)out.push(el('p',{textContent:L(`${p.n} otomatik mesajdan sonra durdu. ${p.left} mesaj bekliyor.`,`Stopped after ${p.n} automatic messages. ${p.left} waiting.`)}),el('div',{className:'row'},B(L(`${H.limit} mesaj daha`,`${H.limit} more`),()=>api('more',{id:p.id}),{className:'main'}),B(L('Bitir','End it'),()=>api('drop',{id:p.id}))));
  if(n||w.length)out.push(el('p',{textContent:[n?L(`${n} sohbet diğerleri için çalışıyor.`,`${n} working for other chats.`):'',...w.slice(0,3).map(x=>`${nameOf(x.from)} → ${nameOf(x.to)}${x.why?': '+L(...WHY[x.why]):''}`)].filter(Boolean).join('\n')}),el('div',{className:'row'},B(L('Hepsini durdur','Stop all'),()=>api('stopall').catch(e=>toast(say(e))),{className:'del'})));
  $('flow').hidden=!out.length;$('flow').replaceChildren(...out);
}
function openFolder(id){if(cur)drafts.set(cur,$('txt').value);cur=null;curF=id;draw();read()}
const tick=(t,v,f,d)=>{const c=el('input',{type:'checkbox',checked:v,onchange:()=>f(c.checked)});return el('label',{className:'opt'},c,el('span',{},t,d?el('div',{className:'small',textContent:d}):null))};
const REP=()=>[['done',L('İş bitince haber verir','Reports when work is done')],['asked',L('Yalnız sorulunca','Only when asked')],['never',L('Haber vermez','Does not report')]];
function member(s){
  const i=info(s.id),role=el('input',{className:'fld',value:i.role,maxLength:300,placeholder:L('Rolü (örnek: kaynakları tarar, özet çıkarır)','Its role (example: searches sources and sums them up)'),onchange:()=>link({do:'chat-set',sid:s.id,role:role.value})});role.setAttribute('aria-label',L('Rol: ','Role: ')+title(s));
  const rep=el('select',{className:'fld',onchange:()=>link({do:'chat-set',sid:s.id,report:rep.value})},...REP().map(([v,t])=>el('option',{value:v,textContent:t})));rep.value=i.report;rep.setAttribute('aria-label',L('Haber verme: ','Reporting: ')+title(s));
  return[role,rep];
}
function folderPage(f){
  const m=[...S.values()].filter(s=>info(s.id).folder===f.id).sort((a,b)=>b.at-a.at);
  const col=el('input',{type:'color',id:'fcol',value:f.color,onchange:()=>link({do:'folder-set',id:f.id,color:col.value})});col.setAttribute('aria-label',L('Klasör rengi','Folder colour'));
  const lim=el('input',{type:'number',id:'lim',min:1,max:100,value:H.limit,className:'fld',onchange:()=>link({do:'limit',n:lim.value})});
  return[el('div',{className:'folder'},el('div',{className:'row'},B(L('Listeye dön','Back to list'),()=>{curF=null;draw();read()},{id:'back'}),el('h2',{textContent:f.name})),
    el('div',{className:'row'},B(L('Adını değiştir','Rename'),()=>input(L('Klasörün adı','Folder name'),f.name,name=>link({do:'folder-set',id:f.id,name}))),col,
      B(L('Klasörü kaldır','Remove folder'),()=>dialog(L('Klasör kaldırılsın mı?','Remove this folder?'),[el('p',{textContent:L('Yalnız klasör kalkar. İçindeki oturumlar silinmez, "Klasörsüz" altına geçer.','Only the folder goes. Its sessions are not deleted; they move to "No folder".')})],[B(L('Klasörü kaldır','Remove folder'),()=>{$('dlg').close();link({do:'folder-del',id:f.id})},{className:'del'})]),{className:'del'})),
    tick(L('Bu klasördeki sohbetler birbiriyle konuşabilsin','Chats in this folder can talk to each other'),f.talk,v=>link({do:'folder-set',id:f.id,talk:v})),
    tick(L('Aynı proje klasöründe aynı anda çalışabilsinler','They may work in the same project folder at the same time'),f.parallel,v=>link({do:'folder-set',id:f.id,parallel:v}),L('Araştırma gibi dosya değiştirmeyen işler için uygundur. Kapalıyken sırayla çalışırlar, birbirinin dosyasını ezmezler.','Fine for work that changes no files, such as research. When off, they take turns and do not overwrite each other\'s files.')),
    el('label',{className:'opt lim'},el('span',{textContent:L('Bir işte en fazla otomatik mesaj (bütün klasörler için)','Most automatic messages in one job (for all folders)')}),lim),
    el('h3',{textContent:L('Sohbetler','Chats')}),
    ...(m.length?m.map(s=>el('div',{className:'mem'},B(title(s),()=>pick(s.key),{className:'lnk'}),...member(s))):[el('p',{className:'small',textContent:L('Klasör boş. Listeden bir oturumu klasörün üstüne sürükle ya da oturumları seçip Klasöre taşı\'ya bas.','The folder is empty. Drag a session onto it in the list, or select sessions and press Move to folder.')})]),
    el('h3',{textContent:L('Yazışma akışı','Messages')}),el('div',{id:'feed'}))];
}
function feed(){
  const box=$('feed');if(!box)return;const A=H.feed.filter(e=>[e.from,e.to].some(x=>x&&info(x).folder===curF)).slice(-80).reverse();
  box.replaceChildren(...(A.length?A.map(e=>el('details',{className:'fe'},el('summary',{},el('b',{textContent:nameOf(e.from)}),e.kind==='note'?L(' not bıraktı: ',' left a note: '):e.kind==='error'?L(' çalıştırılamadı: ',' could not run: '):' → '+nameOf(e.to)+(e.kind==='reply'?L(' (cevap): ',' (answer): '):': '),e.kind==='error'?say(e.text):e.text.slice(0,140)+(e.text.length>140?'…':''),el('span',{className:'small',textContent:' '+day(e.ts)})),md(e.text))):[el('p',{className:'small',textContent:L('Henüz yazışma yok. Klasördeki bir sohbete iş ver; gerekince diğerlerine buradan ulaşır.','No messages yet. Give one of the chats a job; it contacts the others when it needs them.')})]));
}
function input(h,v,f){
  const i=el('input',{id:'nm',value:v,maxLength:60});i.setAttribute('aria-label',h);const go=()=>{const x=i.value.trim();if(!x)return toast(L(...ERR.BADNAME));$('dlg').close();f(x)};
  i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};dialog(h,[i],[B(L('Kaydet','Save'),go,{className:'main'})]);i.select();
}
const newFolder=ids=>input(L('Yeni klasör','New folder'),'',name=>link({do:'folder-new',name,ids,color:COLORS[(H.folders.length+1)%COLORS.length][0]}).then(()=>{sel.clear();draw()}));
function moveTo(ids){
  const go=f=>{$('dlg').close();link({do:'move',ids,folder:f}).then(()=>{sel.clear();draw()})};
  dialog(L('Klasöre taşı','Move to folder'),[el('div',{className:'pick'},...H.folders.map(f=>B(f.name,()=>go(f.id))),B(L('Klasörden çıkar','Take out of the folder'),()=>go(null)))],[B(L('Yeni klasör','New folder'),()=>newFolder(ids),{className:'main'})]);
}
function pairs(s){
  const mine=H.pairs.filter(p=>p.includes(s.id)).map(p=>p.find(x=>x!==s.id)).filter(byId),rest=[...S.values()].filter(x=>x.id!==s.id&&!mine.includes(x.id)).sort((a,b)=>b.at-a.at);
  const pickr=el('select',{id:'pr',className:'fld'},...rest.map(x=>el('option',{value:x.id,textContent:title(x)+(folderOf(x.id)?` (${folderOf(x.id).name})`:'')})));pickr.setAttribute('aria-label',L('Eşleştirilecek sohbet','Chat to link'));
  const set=(b,on)=>link({do:'pair',a:s.id,b,on}).then(()=>setTimeout(()=>{if($('dlg').open)pairs(s)},80));
  dialog(L('Sohbetleri eşleştir','Link chats'),[el('p',{className:'small',textContent:L('Eşleşen iki sohbet, klasörleri farklı olsa da birbirine mesaj ve not gönderebilir.','Two linked chats can send each other messages and notes, even from different folders.')}),
    ...mine.map(id=>el('div',{className:'row'},el('span',{className:'grow',textContent:nameOf(id)}),B(L('Ayır','Unlink'),()=>set(id,false)))),
    el('div',{className:'row pr'},pickr,B(L('Eşleştir','Link'),()=>pickr.value&&set(pickr.value,true),{className:'main',disabled:!rest.length})),
    el('div',{className:'set'},el('b',{textContent:L('Bu sohbet','This chat')}),...member(s))],[],L('Kapat','Close'));
}
function question(s,m){
  const i=m.input||{},done=async p=>{for(const b of e.querySelectorAll('button,input'))b.disabled=true;try{await api('answer',{id:s.id,rid:m.rid,...p})}catch(x){toast(say(x))}};
  const e=el('div',{className:'ask'});e.setAttribute('role','group');
  if(m.tool==='AskUserQuestion'&&Array.isArray(i.questions)){
    const fs=i.questions.map((q,n)=>{
      const o=(q.options||[]).map(x=>el('label',{},el('input',{type:q.multiSelect?'checkbox':'radio',name:m.rid+n,value:x.label}),el('span',{},el('b',{textContent:x.label}),x.description?el('div',{className:'small',textContent:x.description}):null)));
      const other=el('input',{className:'fld',placeholder:L('Başka bir cevap yaz','Write another answer')});
      return{q:q.question,f:el('fieldset',{},el('legend',{textContent:q.question}),...o,other),get:()=>[...o.map(l=>l.querySelector('input')).filter(x=>x.checked).map(x=>x.value),other.value.trim()].filter(Boolean).join(', ')}});
    e.append(el('h3',{textContent:L('Claude soruyor','Claude asks')}),...fs.map(x=>x.f),el('div',{className:'row'},
      B(L('Cevapla','Answer'),()=>{const a=Object.fromEntries(fs.map(x=>[x.q,x.get()]));if(Object.values(a).some(v=>!v))return toast(L('Her soruya bir cevap ver.','Answer every question.'));done({allow:true,answers:a})},{className:'main'}),
      B(L('Cevaplamadan geç','Skip'),()=>done({allow:false,message:'The user skipped this question.'}))));
    return e;
  }
  const plan=m.tool==='ExitPlanMode',T={Bash:['bir komut çalıştırmak istiyor','wants to run a command'],PowerShell:['bir komut çalıştırmak istiyor','wants to run a command'],Write:['bir dosya yazmak istiyor','wants to write a file'],Edit:['bir dosyayı değiştirmek istiyor','wants to change a file'],WebFetch:['bir web sayfası açmak istiyor','wants to open a web page']}[m.tool];
  const d=plan?null:i.command!=null?i.command:m.tool==='Edit'?`${i.file_path}\n\n- ${String(i.old_string).split('\n').join('\n- ')}\n+ ${String(i.new_string).split('\n').join('\n+ ')}`:m.tool==='Write'?`${i.file_path}\n\n${i.content}`:JSON.stringify(i,null,2);
  const pre=el('pre',{tabIndex:0});pre.textContent=d;
  e.append(el('h3',{textContent:'Claude '+(plan?L('planını onayına sunuyor','asks you to approve its plan'):T?L(...T):L(`"${m.tool}" aracını kullanmak istiyor`,`wants to use the tool "${m.tool}"`))}),
    ...(i.description?[el('p',{className:'small',textContent:i.description})]:[]),plan?md(String(i.plan||'')):pre,
    el('div',{className:'row'},B(L('İzin ver','Allow'),()=>done({allow:true}),{className:'main'}),B(L('Reddet','Deny'),()=>done({allow:false}),{className:'del'})));
  return e;
}

// ---- dialogs ----
const dialog=(h,c,btns,no=L('Vazgeç','Cancel'))=>{const d=$('dlg');d.replaceChildren(el('h2',{textContent:h}),...c,el('div',{className:'row end'},B(no,()=>d.close()),...btns));if(!d.open)d.showModal()};
function rename(s){
  const i=el('input',{id:'nm',value:s.name,maxLength:120});i.setAttribute('aria-label',L('Yeni ad','New name'));
  const go=async()=>{const name=i.value.replace(/\s+/g,' ').trim();$('dlg').close();if(!name||name===s.name)return;
    try{await api('rename',{...ref(s),name});await scan();toast(L('Yeni ad kaydedildi.','New name saved.'))}catch(e){toast(say(e),8000)}};
  i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};
  dialog(L('Yeniden adlandır','Rename'),[i],[B(L('Kaydet','Save'),go,{className:'main'})]);i.select();
}
function ask(A){
  dialog(A.length>1?L(`${A.length} oturum silinsin mi?`,`Delete ${A.length} sessions?`):L('Bu oturum silinsin mi?','Delete this session?'),
    [el('ul',{},...A.map(s=>el('li',{textContent:`${title(s)} (${day(s.at)}, ${mb(s.size)})`}))),el('p',{className:'small',textContent:L('Konuşma dosyası, ona ait klasör, dosya geçmişi ve oturuma yüklenen dosyalar Geri Dönüşüm Kutusu\'na gider; oradan geri alabilirsin.','The conversation file, its folder, its file history and the files uploaded to it go to the Recycle Bin, where you can restore them.')})],
    [B(L('Geri Dönüşüm Kutusu\'na taşı','Move to the Recycle Bin'),()=>{$('dlg').close();trash(A)},{className:'del'})]);
}
async function trash(A){
  let ok=0;const er=[];
  for(const [i,s] of A.entries()){toast(`${L('Siliniyor','Deleting')}: ${i+1} / ${A.length}`,6e5);try{await api('trash',ref(s));ok++;sel.delete(s.key)}catch(e){er.push(`${title(s)}: ${say(e)}`)}}
  await scan();
  toast((ok?L(`${ok} oturum Geri Dönüşüm Kutusu'na taşındı. `,`Moved ${ok} ${ok>1?'sessions':'session'} to the Recycle Bin. `):'')+(er.length?L('Silinemeyen: ','Not deleted: ')+er.join('; '):''),er.length?12000:5000);
}
const COLORS=[['#5f7688','Çelik','Steel'],['#2f6fd6','Mavi','Blue'],['#0f8a8a','Turkuaz','Teal'],['#4b8b3b','Yeşil','Green'],['#c98a12','Hardal','Mustard'],['#d2603a','Kiremit','Brick'],['#c2477f','Gül','Rose'],['#7a57c2','Mor','Purple']];
let sv;const save=()=>{R.dataset.theme=set.theme;R.style.setProperty('--c',set.color);clearTimeout(sv);sv=setTimeout(()=>api('settings',set).catch(e=>toast(L('Ayar kaydedilemedi: ','Could not save the setting: ')+say(e))),200)};
function prefs(){
  const seg=(k,o)=>el('div',{className:'row seg'},...o.map(([v,t])=>press(B(t,()=>{set[k]=v;save();if(k==='lang'){setLang();texts();draw();read();flow()}prefs()},{id:k+'-'+v}),set[k]===v)));
  const cus=el('input',{type:'color',id:'cus',value:set.color,oninput(){set.color=cus.value;save();for(const b of document.querySelectorAll('.sw'))press(b,false)}});cus.setAttribute('aria-label',L('Başka renk seç','Pick another colour'));
  const f=document.activeElement?.id;
  dialog(L('Ayarlar','Settings'),[
    el('div',{className:'set'},el('b',{textContent:L('Tema','Theme')}),seg('theme',[['system',L('Sistem','System')],['light',L('Açık','Light')],['dark',L('Koyu','Dark')]])),
    el('div',{className:'set'},el('b',{textContent:L('Renk','Colour')}),el('div',{className:'row'},...COLORS.map(([v,t,e])=>{const b=press(B('',()=>{set.color=v;save();prefs()},{className:'sw',id:'c-'+v.slice(1),title:L(t,e)}),set.color===v);b.setAttribute('aria-label',L(t,e));b.style.background=v;return b}),cus)),
    el('div',{className:'set'},el('b',{textContent:L('Dil','Language')}),seg('lang',[['auto',L('Otomatik','Automatic')],['tr','Türkçe'],['en','English']]))],[],L('Kapat','Close'));
  if(f&&$(f))$(f).focus();
}

// ---- start ----
function texts(){
  document.title=$('st').textContent=L('Oturum Yöneticisi','Session Manager');
  $('home').textContent=L('Oturumlar','Sessions');$('home').title=L('Ana sayfa','Home');$('ref').textContent=L('Yenile','Refresh');$('cfg').textContent=L('Ayarlar','Settings');$('go').textContent=L('Tekrar dene','Try again');$('bdel').textContent=L('Sil','Delete');$('bmove').textContent=L('Klasöre taşı','Move to folder');$('newf').textContent=L('Yeni klasör','New folder');
  $('q').placeholder=L('Başlıkta ve konuşmalarda ara','Search titles and conversations');$('q').setAttribute('aria-label',$('q').placeholder);
  const opt=(id,o,v)=>{$(id).replaceChildren(...o.map(([k,t])=>el('option',{value:k,textContent:t})));$(id).value=v};
  opt('sort',[['last',L('Son kullanılan önce','Last used first')],['old',L('En eski önce','Oldest first')],['size',L('En çok yer kaplayan','Largest first')],['n',L('En uzun konuşma','Longest conversation')],['title',L('Ada göre','By name')]],$('sort').value||'last');$('sort').setAttribute('aria-label',L('Sıralama','Sort'));
  opt('mode',[['default',L('Her işlemde sor','Ask for every action')],['acceptEdits',L('Dosya düzenlemelerini sorma','Do not ask for file edits')],['plan',L('Yalnız plan yap','Plan only')]],set.mode);$('mode').setAttribute('aria-label',L('İzinler','Permissions'));
  $('txt').placeholder=L('Bu oturuma mesaj yaz','Write a message to this session');$('txt').setAttribute('aria-label',$('txt').placeholder);
  $('hint').textContent=L('Enter gönderir, Shift+Enter satır ekler','Enter sends, Shift+Enter adds a line');$('send').textContent=L('Gönder','Send');$('stop').textContent=L('Durdur','Stop');
}
texts();
$('go').onclick=$('ref').onclick=scan;$('cfg').onclick=prefs;
$('home').onclick=()=>{if(cur)drafts.set(cur,$('txt').value);cur=null;curF=null;draw();read()};
$('newf').onclick=()=>newFolder([]);$('bmove').onclick=()=>moveTo([...sel].map(k=>S.get(k)?.id).filter(Boolean));
let qt;$('q').oninput=()=>{clearTimeout(qt);qt=setTimeout(()=>{only=true;draw();if(cur)read()},150)};
$('sort').onchange=draw;
$('all').onchange=e=>{for(const s of list)if(!locked(s))e.target.checked?sel.add(s.key):sel.delete(s.key);draw()};
$('bdel').onclick=()=>ask([...sel].map(k=>S.get(k)).filter(Boolean));
$('mode').onchange=e=>{set.mode=e.target.value;save()};
$('comp').onsubmit=e=>{e.preventDefault();send()};
$('stop').onclick=()=>{const s=S.get(cur);if(s)api('stop',{id:s.id}).catch(e=>toast(say(e)))};
$('txt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}};
document.addEventListener('keydown',e=>{if(e.key==='f'&&(e.ctrlKey||e.metaKey)&&!$('app').hidden&&!$('dlg').open){e.preventDefault();$('q').focus();$('q').select()}});
events();
scan().then(()=>flow());
}
