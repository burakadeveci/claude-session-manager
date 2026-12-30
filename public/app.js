'use strict';
{
const $=i=>document.getElementById(i),R=document.documentElement,TOKEN=new URLSearchParams(location.search).get('t');
const set={theme:R.dataset.theme,lang:R.dataset.lang,mode:R.dataset.mode,color:R.style.getPropertyValue('--c').trim()};
let tr=true,loc='tr';const L=(t,e)=>tr?t:e;
const setLang=()=>{tr=set.lang==='auto'?navigator.language.startsWith('tr'):set.lang==='tr';loc=tr?'tr':'en-GB';R.lang=tr?'tr':'en'};setLang();

const S=new Map(),sel=new Set(),chats=new Map(),notes=new Map(),drafts=new Map();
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
GONE:['Bu soru artık geçerli değil.','This question is no longer open.'],EMPTY:['Mesaj boş.','The message is empty.'],TOOBIG:['Mesaj çok uzun.','The message is too long.'],DENIED:['Erişim reddedildi. Pencereyi kapatıp uygulamayı yeniden aç.','Access denied. Close the window and start the app again.']};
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
const locked=s=>live.has(s.id)||chats.has(s.key);
function draw(){
  sum();const a=[...S.values()],q=Q(),mx=Math.max(1,...a.map(s=>s.size)),so=$('sort').value;
  $('tabs').replaceChildren(...TABS.map(([k,l,f])=>press(B(L(...l)+' '+a.filter(f).length,()=>{tab=k;draw();$('tab-'+k).focus()},{id:'tab-'+k}),tab===k)));
  list=a.filter(TABS.find(t=>t[0]===tab)[2]).filter(s=>!q||s.f.includes(q)||s.id.startsWith(q)).sort((x,y)=>so==='last'?y.at-x.at:so==='old'?x.at-y.at:so==='title'?title(x).localeCompare(title(y),loc):y[so]-x[so]);
  const top=$('list').scrollTop;
  $('list').replaceChildren(...list.map(s=>{
    const c=el('input',{type:'checkbox',checked:sel.has(s.key),disabled:locked(s),onchange(){c.checked?sel.add(s.key):sel.delete(s.key);bulk()}});c.setAttribute('aria-label',L('Seç: ','Select: ')+title(s));
    const i=el('i');i.style.width=100*s.size/mx+'%';
    const st=chats.has(s.key)?L('Yazıyor · ','Replying · '):live.has(s.id)?L('Açık · ','Open · '):'';
    return el('div',{className:'it'+(s.key===cur?' on':'')},el('label',{},c),el('button',{type:'button',onclick(){pick(s.key)}},el('b',{textContent:title(s)}),el('span',{},st?el('em',{textContent:st}):null,`${day(s.at)} · ${s.n} ${L('mesaj','messages')} · ${mb(s.size)}`),el('div',{className:'bar'},i)))}),
    ...(list.length?[]:[el('p',{className:'empty',textContent:q?L('Aramayla eşleşen oturum yok.','No session matches the search.'):L('Bu grupta oturum yok.','No sessions in this group.')})]));
  $('list').scrollTop=top;bulk();
}
function bulk(){
  const free=list.filter(s=>!locked(s)),z=[...sel].reduce((a,k)=>a+(S.get(k)?.size||0),0);
  $('all').checked=free.length>0&&free.every(s=>sel.has(s.key));
  $('cnt').textContent=sel.size?`${sel.size} ${L('seçili','selected')}, ${mb(z)}`:L('Listedekilerin hepsini seç','Select all in the list');
  $('bdel').disabled=!sel.size;
}

// ---- reading ----
const md=t=>{const e=el('div',{className:'t'});e.innerHTML=DOMPurify.sanitize(marked.parse(t),{FORBID_TAGS:['style','img','form','button','textarea','select','svg','video','audio'],FORBID_ATTR:['style','class','id','color','bgcolor']});for(const a of e.querySelectorAll('a'))if(/^https?:/.test(a.href)&&!a.href.startsWith(location.origin)){a.target='_blank';a.rel='noreferrer'}else a.removeAttribute('href');return e};
const plain=t=>el('div',{className:'t',textContent:t});
const WHO=()=>({u:L('Sen','You'),a:'Claude',s:L('Özet','Summary'),c:L('Komut çıktısı','Command output')});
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
  cur=k;shown=60;only=true;$('txt').value=drafts.get(k)||'';draw();read(true);
}
function home(){
  const li=a=>el('ul',{},...a.map(x=>el('li',{textContent:x})));
  return el('div',{className:'home'},
    el('h2',{textContent:L('Okumak veya devam etmek için soldan bir oturum seç','Pick a session on the left to read or continue it')}),
    el('p',{textContent:L('Konuşmalar bu bilgisayardaki Claude Code dosyalarından okunur. Uygulama onları hiçbir yere yüklemez; yalnız mesaj gönderdiğinde Claude Code her zamanki gibi Anthropic\'e bağlanır.','Conversations are read from the Claude Code files on this computer. The app uploads them nowhere; only when you send a message does Claude Code connect to Anthropic, as it always does.')}),
    el('h3',{textContent:L('Buradan yapabildiklerin','What you can do here')}),
    li([L('Oturumları bulmak, okumak, yeniden adlandırmak ve Geri Dönüşüm Kutusu\'na taşımak.','Find, read and rename sessions, and move them to the Recycle Bin.'),
      L('Bir oturumda sohbete devam etmek. Claude dosya değiştirmek ya da komut çalıştırmak isterse önce sana sorar. Ayarlarında önceden izin verdiğin işlemler sorulmaz.','Continue the chat in a session. If Claude wants to change a file or run a command, it asks you first. Actions you already allowed in your Claude Code settings are not asked about.'),
      L('/compact gibi menü açmayan komutları ve kendi skill\'lerini mesaj kutusundan çalıştırmak.','Run commands that open no menu, such as /compact, and your own skills from the message box.')]),
    el('h3',{textContent:L('Yalnız terminalde yapılabilenler','What only the terminal can do')}),
    li([L('Menü açan komutlar: /config, /model, /resume, /mcp, /permissions, /agents, /login gibi. Buraya yazarsan menü açılmaz.','Commands that open a menu, such as /config, /model, /resume, /mcp, /permissions, /agents and /login. Typed here, they open no menu.'),
      L('Görsel yapıştırmak, @ ile dosya seçmek, Esc Esc ile önceki mesaja dönmek ve klavye kısayolları.','Pasting images, picking files with @, going back to an earlier message with Esc Esc, and keyboard shortcuts.'),
      L('Terminalde açık olan bir oturuma yazmak. İki taraf aynı konuşmayı karıştırmasın diye önce terminaldekini kapatman gerekir.','Writing to a session that is open in a terminal. Close it there first, so that the two do not mix up one conversation.'),
      L('Claude\'un arka planda bıraktığı işleri beklemek. Buradaki her mesaj cevabıyla birlikte biter.','Waiting for work that Claude leaves running in the background. Here, each message ends with its reply.')]),
    el('p',{className:'small',textContent:L('Bunlar için oturumu seçip "Terminalde devam et"e bas. Uzun oturumlarda her mesaj, terminalde olduğu gibi, kullanım hakkından daha çok harcar.','For these, pick the session and press "Continue in terminal". In long sessions each message uses more of your plan, as it does in the terminal.')}));
}
function read(open){
  const s=S.get(cur),box=$('msgs');document.body.classList.toggle('reading',!!s);$('head').hidden=!s;composer();
  if(!s){box.replaceChildren(home());box.scrollTop=0;return}
  const lk=locked(s),keep=box.scrollTop;
  const back=B(L('Listeye dön','Back to list'),()=>{cur=null;draw();read()},{id:'back'});
  $('head').replaceChildren(el('h2',{textContent:title(s)}),el('div',{className:'small',textContent:`${s.first?day(s.first)+' – ':''}${day(s.at)} · ${s.cwd||s.proj} · ${s.id.slice(0,8)}`}),
    el('div',{className:'row'},back,B(L('Terminalde devam et','Continue in terminal'),()=>api('resume',ref(s)).then(()=>toast(L('Terminal açılıyor.','Opening the terminal.')),e=>toast(say(e),8000)),{disabled:lk}),
      B(L('Yeniden adlandır','Rename'),()=>rename(s),{disabled:lk}),
      B(L('Metni kopyala','Copy text'),()=>copy('# '+title(s)+'\n\n'+s.msgs.filter(m=>m.t).map(m=>`**${WHO()[m.r]}** (${day(m.ts)})\n\n${m.t}`).join('\n\n---\n\n'),L('Konuşma Markdown olarak kopyalandı.','Copied the conversation as Markdown.'))),
      B(L('Klasörde göster','Show in folder'),()=>api('reveal',ref(s)).catch(e=>toast(say(e)))),B(L('Sil','Delete'),()=>ask([s]),{className:'del',disabled:lk})));
  const q=Q(),hits=q?s.msgs.filter(m=>fold(m.t).includes(q)):[],f=q&&only&&hits.length&&!chats.has(cur),A=f?hits:s.msgs,from=Math.max(0,A.length-shown),out=[];
  if(hits.length)out.push(el('p',{className:'row small'},L(`${hits.length} mesaj eşleşiyor.`,`${hits.length} messages match.`),B(only?L('Tüm konuşmayı göster','Show the whole conversation'):L('Yalnız eşleşenleri göster','Show matches only'),()=>{only=!only;read()})));
  if(from)out.push(el('p',{},B(L(`Önceki ${Math.min(from,100)} mesajı göster`,`Show ${Math.min(from,100)} earlier messages`),()=>{const h=box.scrollHeight-box.scrollTop;shown+=100;read();box.scrollTop=box.scrollHeight-h})));
  for(const m of A.slice(from)){
    if(m.r==='s'||m.r==='c'){out.push(el('details',{className:'m',open:!!f||m.r==='c'},el('summary',{textContent:m.r==='s'?L('Bağlam özeti (otomatik)','Context summary (automatic)'):WHO().c}),m.r==='s'?md(m.t):el('pre',{textContent:m.t})));continue}
    out.push(el('article',{className:'m '+m.r},head(m.r,m.ts,m.k&&tools(m.k)?' · '+tools(m.k):''),m.t?(m.r==='u'?plain(m.t):md(m.t)):null));
  }
  if(!s.msgs.length)out.push(el('p',{className:'empty',textContent:L('Bu oturumda hiç mesaj yok.','This session has no messages.')}));
  if(chats.has(cur))out.push(chats.get(cur).box);
  if(notes.has(cur))out.push(el('p',{className:'err',textContent:notes.get(cur)}));
  box.replaceChildren(...out);box.scrollTop=open?(f?0:box.scrollHeight):keep;mark();
}

// ---- chat ----
function composer(){
  const s=S.get(cur),busy=chats.has(cur);$('comp').hidden=!s;if(!s)return;
  const lv=live.has(s.id);$('box').hidden=lv;
  $('lock').textContent=lv?L('Bu oturum şu an bir terminalde açık. Buradan yazmak için orada kapat, sonra Yenile\'ye bas.','This session is open in a terminal. To write here, close it there and press Refresh.'):'';
  $('txt').disabled=busy;$('send').hidden=busy;$('stop').hidden=!busy;$('mode').disabled=busy;
}
const near=()=>{const b=$('msgs');return b.scrollHeight-b.scrollTop-b.clientHeight<120};
async function send(){
  const s=S.get(cur),text=$('txt').value.trim();if(!s||!text||chats.has(s.key))return;
  const key=s.key,body=el('div'),tl=el('div',{className:'tools',textContent:L('Claude düşünüyor…','Claude is thinking…')});
  const box=el('div',{},el('article',{className:'m u'},head('u',Date.now()),plain(text)),el('article',{className:'m a'},head('a',Date.now()),body,tl)),c={box,asks:new Map()};
  chats.set(key,c);notes.delete(key);$('txt').value='';drafts.delete(key);only=false;sel.delete(key);draw();read(true);
  let raw='',part=null,raf=0,used={},error='',accepted=false;
  const stick=f=>{const n=cur===key&&near();f();if(n)$('msgs').scrollTop=$('msgs').scrollHeight};
  const paint=()=>{raf=0;if(part)stick(()=>{const e=md(raw);part.replaceWith(e);part=e})};
  try{
    await api('chat',{...ref(s),text,mode:$('mode').value},m=>{
      accepted=true;
      if(m.t==='p'){if(raf){cancelAnimationFrame(raf);paint()}raw='';part=el('div',{className:'t'});body.append(part)}
      else if(m.t==='d'){raw+=m.x;raf||=requestAnimationFrame(paint)}
      else if(m.t==='tool'){used[m.name]=(used[m.name]||0)+1;stick(()=>tl.textContent=L('Çalışıyor: ','Working: ')+tools(used))}
      else if(m.t==='ask'){const e=question(s,m);c.asks.set(m.rid,e);stick(()=>box.append(e));if(cur!==key)toast(L('Claude izin bekliyor: ','Claude is waiting for your permission: ')+title(s),15000);else e.querySelector('button.main')?.scrollIntoView({block:'nearest'})}
      else if(m.t==='unask'){c.asks.get(m.rid)?.remove()}
      else if(m.t==='done'){error=m.err||(m.stopped?L('Cevap durduruldu.','The reply was stopped.'):'')}
    });
  }catch(e){error=say(e);if(!accepted){if(cur===key)$('txt').value=text;else drafts.set(key,text)}}
  if(raf){cancelAnimationFrame(raf);paint()}
  if(error)notes.set(key,error);
  await scanning;await scan();chats.delete(key);draw();if(cur===key){read(true);$('txt').focus()}
}
function question(s,m){
  const i=m.input||{},done=async(p,t)=>{for(const b of e.querySelectorAll('button,input'))b.disabled=true;try{await api('answer',{id:s.id,rid:m.rid,...p});e.replaceChildren(el('div',{className:'small',textContent:t}))}catch(x){toast(say(x))}};
  const e=el('div',{className:'ask'});e.setAttribute('role','group');
  if(m.tool==='AskUserQuestion'&&Array.isArray(i.questions)){
    const fs=i.questions.map((q,n)=>{
      const o=(q.options||[]).map(x=>el('label',{},el('input',{type:q.multiSelect?'checkbox':'radio',name:m.rid+n,value:x.label}),el('span',{},el('b',{textContent:x.label}),x.description?el('div',{className:'small',textContent:x.description}):null)));
      const other=el('input',{className:'fld',placeholder:L('Başka bir cevap yaz','Write another answer')});
      return{q:q.question,f:el('fieldset',{},el('legend',{textContent:q.question}),...o,other),get:()=>[...o.map(l=>l.querySelector('input')).filter(x=>x.checked).map(x=>x.value),other.value.trim()].filter(Boolean).join(', ')}});
    e.append(el('h3',{textContent:L('Claude soruyor','Claude asks')}),...fs.map(x=>x.f),el('div',{className:'row'},
      B(L('Cevapla','Answer'),()=>{const a=Object.fromEntries(fs.map(x=>[x.q,x.get()]));if(Object.values(a).some(v=>!v))return toast(L('Her soruya bir cevap ver.','Answer every question.'));done({allow:true,answers:a},Object.values(a).join(' · '))},{className:'main'}),
      B(L('Cevaplamadan geç','Skip'),()=>done({allow:false,message:'The user skipped this question.'},L('Soru geçildi.','Question skipped.')))));
    return e;
  }
  const plan=m.tool==='ExitPlanMode',T={Bash:['bir komut çalıştırmak istiyor','wants to run a command'],PowerShell:['bir komut çalıştırmak istiyor','wants to run a command'],Write:['bir dosya yazmak istiyor','wants to write a file'],Edit:['bir dosyayı değiştirmek istiyor','wants to change a file'],WebFetch:['bir web sayfası açmak istiyor','wants to open a web page']}[m.tool];
  const d=plan?null:i.command!=null?i.command:m.tool==='Edit'?`${i.file_path}\n\n- ${String(i.old_string).split('\n').join('\n- ')}\n+ ${String(i.new_string).split('\n').join('\n+ ')}`:m.tool==='Write'?`${i.file_path}\n\n${i.content}`:JSON.stringify(i,null,2);
  const pre=el('pre',{tabIndex:0});pre.textContent=d;
  e.append(el('h3',{textContent:'Claude '+(plan?L('planını onayına sunuyor','asks you to approve its plan'):T?L(...T):L(`"${m.tool}" aracını kullanmak istiyor`,`wants to use the tool "${m.tool}"`))}),
    ...(i.description?[el('p',{className:'small',textContent:i.description})]:[]),plan?md(String(i.plan||'')):pre,
    el('div',{className:'row'},B(L('İzin ver','Allow'),()=>done({allow:true},L('İzin verildi: ','Allowed: ')+m.tool),{className:'main'}),B(L('Reddet','Deny'),()=>done({allow:false},L('Reddedildi: ','Denied: ')+m.tool),{className:'del'})));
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
  const seg=(k,o)=>el('div',{className:'row seg'},...o.map(([v,t])=>press(B(t,()=>{set[k]=v;save();if(k==='lang'){setLang();texts();draw();read()}prefs()},{id:k+'-'+v}),set[k]===v)));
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
  $('home').textContent=L('Oturumlar','Sessions');$('home').title=L('Ana sayfa','Home');$('ref').textContent=L('Yenile','Refresh');$('cfg').textContent=L('Ayarlar','Settings');$('go').textContent=L('Tekrar dene','Try again');$('bdel').textContent=L('Sil','Delete');
  $('q').placeholder=L('Başlıkta ve konuşmalarda ara','Search titles and conversations');$('q').setAttribute('aria-label',$('q').placeholder);
  const opt=(id,o,v)=>{$(id).replaceChildren(...o.map(([k,t])=>el('option',{value:k,textContent:t})));$(id).value=v};
  opt('sort',[['last',L('Son kullanılan önce','Last used first')],['old',L('En eski önce','Oldest first')],['size',L('En çok yer kaplayan','Largest first')],['n',L('En uzun konuşma','Longest conversation')],['title',L('Ada göre','By name')]],$('sort').value||'last');$('sort').setAttribute('aria-label',L('Sıralama','Sort'));
  opt('mode',[['default',L('Her işlemde sor','Ask for every action')],['acceptEdits',L('Dosya düzenlemelerini sorma','Do not ask for file edits')],['plan',L('Yalnız plan yap','Plan only')]],set.mode);$('mode').setAttribute('aria-label',L('İzinler','Permissions'));
  $('txt').placeholder=L('Bu oturuma mesaj yaz','Write a message to this session');$('txt').setAttribute('aria-label',$('txt').placeholder);
  $('hint').textContent=L('Enter gönderir, Shift+Enter satır ekler','Enter sends, Shift+Enter adds a line');$('send').textContent=L('Gönder','Send');$('stop').textContent=L('Durdur','Stop');
}
texts();
$('go').onclick=$('ref').onclick=scan;$('cfg').onclick=prefs;
$('home').onclick=()=>{if(cur)drafts.set(cur,$('txt').value);cur=null;draw();read()};
let qt;$('q').oninput=()=>{clearTimeout(qt);qt=setTimeout(()=>{only=true;draw();if(cur)read()},150)};
$('sort').onchange=draw;
$('all').onchange=e=>{for(const s of list)if(!locked(s))e.target.checked?sel.add(s.key):sel.delete(s.key);draw()};
$('bdel').onclick=()=>ask([...sel].map(k=>S.get(k)).filter(Boolean));
$('mode').onchange=e=>{set.mode=e.target.value;save()};
$('comp').onsubmit=e=>{e.preventDefault();send()};
$('stop').onclick=()=>{const s=S.get(cur);if(s)api('stop',{id:s.id}).catch(e=>toast(say(e)))};
$('txt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}};
document.addEventListener('keydown',e=>{if(e.key==='f'&&(e.ctrlKey||e.metaKey)&&!$('app').hidden&&!$('dlg').open){e.preventDefault();$('q').focus();$('q').select()}});
new EventSource('/alive?t='+encodeURIComponent(TOKEN));
scan();
}
