'use strict';
{
const $=i=>document.getElementById(i),R=document.documentElement,TOKEN=new URLSearchParams(location.search).get('t');
const BOOT=JSON.parse(R.dataset.boot),set=BOOT.set;
// Only Windows calls it the Recycle Bin.
const bin=t=>/^Win/.test(navigator.platform)?t:t.replace('Geri Dönüşüm','Çöp').replace('Recycle Bin','Trash');
let tr=true,loc='tr';const L=(t,e)=>bin(tr?t:e);
const setLang=()=>{tr=set.lang==='auto'?navigator.language.startsWith('tr'):set.lang==='tr';loc=tr?'tr':'en-GB';R.lang=tr?'tr':'en'};setLang();

const S=new Map(),sel=new Set(),chats=new Map(),notes=new Map(),drafts=new Map(),unread=new Set();
let H={folders:[],chats:{},pairs:[],limit:10,feed:[],waiting:[],paused:[],next:[]};const shut=new Set(BOOT.view?.shut);
let tab='all',plans=[],picking=false,later=false,missing=new Set(),live=new Set(),scanning=null,list=[];

const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c.filter(x=>x!=null));return e};
const B=(t,f,p={})=>el('button',{type:'button',textContent:t,onclick:f,...p});
const ICON={side:'M3 4h18v16H3zM12 4v16',fold:'M3 4h18v16H3zM9 4v16M16 9l-3 3 3 3',unfold:'M3 4h18v16H3zM9 4v16M13 9l3 3-3 3',min:'M5 18h14',max:'M5 5h14v14H5z',unmax:'M8 8h11v11H8zM5 16V5h11',close:'M6 6l12 12M18 6L6 18',more:'M5 12h.01M12 12h.01M19 12h.01',add:'M12 5v14M5 12h14',grid:'M4 4h16v16H4zM12 4v16M4 12h16',
term:'M3 5h18v14H3zM7 9l3 3-3 3M12.500 15H17',pen:'M4 20l1-4L16.500 4.500l3 3L8 19zM14 7l3 3',folder:'M3 6h6l2 2.500h10V19H3z',link:'M4 8.500h14l-3.500-3.500M20 15.500H6L9.500 19',copy:'M9 9h11v11H9zM15 9V4H4v11h5',out:'M12 4H5v16h14v-7M12 12l8-8M15 4h5v5',trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5.500M14 11v5.500',refresh:'M19.500 12a7.500 7.500 0 1 1-2.200-5.300L20 9.400M20 4.500v5h-5',
gear:(()=>{let d='';const P2=(a,r)=>(12+r*Math.cos(a)).toFixed(3)+' '+(12+r*Math.sin(a)).toFixed(3);for(let i=0;i<8;i++)for(const [o,r] of [[-.24,7],[-.15,9.500],[.15,9.500],[.24,7]])d+=(d?'L':'M')+P2(i*Math.PI/4+o,r);return d+'ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'})(),
pin:'M9 4h6l-1 6 3 3.500H7L10 10zM12 13.500V20',smile:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM8.500 14.500c1.800 2.200 5.200 2.200 7 0M9 9v.900M15 9v.900',fork:'M6 3v18M6 14c0-5 11-2 11-9M13.500 7.500L17 4l3.500 3.500',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3.500 2',bell:'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',plan:'M4 6h16v14H4zM4 10.500h16M8 3v5M16 3v5',check:'M4 4h16v16H4zM8 12l3 3 5-6',play:'M7 5l12 7-12 7z',
clip:'M19.500 11.500l-7.300 7.300a4.600 4.600 0 0 1-6.500-6.500l7.800-7.800a3.100 3.100 0 0 1 4.400 4.400l-7.600 7.600a1.500 1.500 0 0 1-2.200-2.200l6.800-6.800',left:'M20 12H4M10 6l-6 6 6 6',right:'M4 12h16M14 6l6 6-6 6',up:'M12 20V4M6 10l6-6 6 6',down:'M12 4v16M6 14l6 6 6-6',even:'M4 4h7v7H4zM13.500 4H20v7h-6.500zM4 13.500h7V20H4zM13.500 13.500H20V20h-6.500z',art:'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5'};
const icon=n=>{const v=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(v.namespaceURI,'path');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');p.setAttribute('d',ICON[n]);v.append(p);return v};
const IB=(n,t,f,p={})=>{const b=el('button',{type:'button',className:'ic',onclick:f,...p},icon(n));b.dataset.tip=t;b.setAttribute('aria-label',t);return b};
const press=(b,v)=>{b.setAttribute('aria-pressed',v);return b};
const fold=s=>s.replace(/[İIı]/g,'i').toLowerCase().replace(/[çğöşüâîû]/g,c=>'cgosuaiu'['çğöşüâîû'.indexOf(c)]);
const mb=b=>b<1e5?Math.max(1,Math.round(b/1024))+' KB':(b/1048576).toLocaleString(loc,{maximumFractionDigits:b<1e7?1:0})+' MB';
const day=t=>new Date(t).toLocaleString(loc,{day:'numeric',month:'short',year:new Date(t).getFullYear()===new Date().getFullYear()?undefined:'numeric',hour:'2-digit',minute:'2-digit'});
let tt;const toast=(m,ms=5000,...x)=>{$('toast').replaceChildren(m,...x);$('toast').dataset.chat='';$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,ms)};
const copy=(t,m)=>navigator.clipboard.writeText(t).then(()=>toast(m),()=>toast(L('Panoya kopyalanamadı.','Could not copy.')));

const ERR={LIVE:['Oturum şu an bir terminalde açık. Önce orada kapat.','This session is open in a terminal. Close it there first.'],BUSY:['Bu oturumda Claude şu an cevap yazıyor.','Claude is replying in this session right now.'],
CHANGED:['Oturum listelendikten sonra değişmiş. Liste yenilendi, kontrol edip tekrar dene.','The session changed after it was listed. The list is refreshed; check it and try again.'],NOFILE:['Oturum dosyası bulunamadı.','The session file was not found.'],BADID:['Oturum kimliği geçersiz.','The session id is not valid.'],
BINOFF:['Geri Dönüşüm Kutusu bu bilgisayarda kapalı. Kalıcı silmemek için durdum.','The Recycle Bin is turned off on this computer. Stopped, so that nothing is deleted for good.'],TRASH:['Geri Dönüşüm Kutusu\'na taşınamadı. Dosya başka bir programda açık olabilir.','Could not move it to the Recycle Bin. A file may be open in another program.'],
NOBIN:['Bu sürücüde Geri Dönüşüm Kutusu yok (ağ sürücüsü ya da USB bellek). Kalıcı silmemek için durdum.','This drive has no Recycle Bin (a network drive or USB stick). Stopped, so that nothing is deleted for good.'],
FILES:['Seçtiğin dosyalardan biri bu arada değişmiş. Hiçbir şey silinmedi, listeye yeniden bak.','One of the chosen files has changed meanwhile. Nothing was deleted; look at the list again.'],
HISTORY:['Yazdığın mesajlar geçmişten çıkarılamadı, bu yüzden sohbet de duruyor. Tekrar dene.','Your messages could not be taken out of the history, so the chat is still there. Try again.'],
NOCLAUDE:['Claude Code bulunamadı. Kurulu olduğundan ve terminalde "claude" komutunun çalıştığından emin ol.','Claude Code was not found. Make sure it is installed and that "claude" works in a terminal.'],NOCWD:['Oturumun klasörü artık yok, bu yüzden devam edilemiyor.','The folder of this session no longer exists, so it cannot continue.'],
BADTIME:['Gelecekte bir zaman seç.','Choose a time in the future.'],NOTERM:['Terminal programı bulunamadı.','No terminal program was found.'],BADNAME:['Bir ad yaz.','Enter a name.'],NODIR:['Böyle bir klasör yok.','There is no such folder.'],
NOAUTO:['Bu Claude Code sürümünde Auto yok. Claude Code\'u güncelle ya da başka bir izin seç.','This version of Claude Code has no Auto mode. Update Claude Code or choose another permission.'],
NOTYET:['Uygulama henüz GitHub\'da yayınlanmadı.','The app is not published on GitHub yet.'],ICON:['Simge değiştirilemedi. Eski simge duruyor.','The icon could not be changed. The old one is still there.'],UPDATING:['Uygulama güncelleniyor. Birazdan tekrar dene.','The app is being updated. Try again in a moment.'],BADFILE:['İnen dosya eksik ya da bozuk. Hiçbir şey değişmedi, tekrar deneyebilirsin.','The download is incomplete or damaged. Nothing was changed; you can try again.'],INSTALL:['Kurulum tamamlanamadı. Eski sürüm geri kondu ve çalışıyor. GitHub\'dan indirip elle kurabilirsin.','The installation did not finish. The old version is back and works. You can download it from GitHub and install it by hand.'],SOURCE:['Bu kopya kurulu değil, kaynak klasöründen çalışıyor. Kendiliğinden güncellenemez.','This copy runs from its source folder and is not installed, so it cannot update itself.'],
OFFLINE:['GitHub\'a ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.','Could not reach GitHub. Check your connection and try again.'],GONE:['Bu soru artık geçerli değil.','This question is no longer open.'],EMPTY:['Mesaj boş.','The message is empty.'],TOOBIG:['Mesaj ya da resimler çok büyük.','The message or its pictures are too large.'],TAKEN:['Claude bu mesajı az önce aldı.','Claude has just received this message.'],BADPIC:['Bu resim gönderilemiyor.','This picture cannot be sent.'],
BIGFILE:['Dosya 300 MB\'tan büyük ve yeri bulunamadı. Yolunu elle yazabilirsin.','The file is larger than 300 MB and its place was not found. You can type its path.'],COPY:['Dosya okunamadı.','The file could not be read.'],DENIED:['Erişim reddedildi. Pencereyi kapatıp uygulamayı yeniden aç.','Access denied. Close the window and start the app again.']};
const say=e=>{const m=e.message||String(e);if(ERR[m])return L(...ERR[m]);return /Failed to fetch|network/i.test(m)?L('Uygulamanın arka planı kapanmış. Pencereyi kapatıp yeniden aç.','The background part of the app has stopped. Close the window and start the app again.'):m};

async function api(op,body={},on){
  const r=await fetch('/'+op,{method:'POST',headers:{'x-token':TOKEN},body:JSON.stringify(body)});
  if(!r.ok)throw new Error(await r.text());
  const rd=r.body.pipeThrough(new TextDecoderStream()).getReader();let b='',x;
  while(!(x=await rd.read()).done){b+=x.value;const a=b.split('\n');b=a.pop();for(const l of a)if(l){const m=JSON.parse(l);if(m.t==='fail')throw new Error(m.m);on?.(m)}}
}
const cwdOf=s=>info(s.id).cwd||s.cwd;
const ref=s=>({id:s.id,proj:s.proj,cwd:cwdOf(s),mtime:s.mtime,fresh:s.draft,...(s.fork?{fork:s.fork,name:s.name}:{})});

// ---- list ----
function put(m){
  const o=m.o,f=o.msgs.find(x=>x.r==='u');
  S.delete('new/'+m.id);S.set(m.key,{key:m.key,id:m.id,proj:m.proj,sig:m.sig,mtime:m.mtime,size:m.size,first:o.first,cwd:o.cwd,msgs:o.msgs,tok:o.tok,model:o.model,name:o.custom||o.ai||(f?f.t.slice(0,90):''),n:o.msgs.length,at:o.last||m.mtime,f:fold([o.custom,o.ai,...o.msgs.map(x=>x.t)].join('\n'))});
}
const title=s=>s.name||(s.draft?L('Yeni sohbet','New chat'):L('Adsız oturum','Untitled session'));
let restored=false;const scan=()=>scanning||=(async()=>{
  $('ref').disabled=true;$('go').hidden=true;
  const seen=new Set();let n=0,bad=0;const step=()=>{$('sum').textContent=$('note').textContent=`${L('Okunuyor','Reading')}: ${seen.size} / ${n}`};
  try{
    await api('scan',{known:Object.fromEntries([...S].filter(([,s])=>!s.draft).map(([k,s])=>[k,s.sig]))},m=>{
      if(m.t==='live')live=new Set(m.ids);else if(m.t==='gone')missing=new Set(m.dirs);else if(m.t==='n')n=m.n;else if(m.t==='bad')bad++;
      else if(m.key){seen.add(m.key);if(m.t==='s')put(m);step()}});
    for(const [k,s] of [...S])if(!seen.has(k)&&!s.draft){S.delete(k);sel.delete(k)}
    for(const k of [...sel])if(locked(S.get(k)))sel.delete(k);
    $('start').hidden=true;$('app').hidden=false;
    if(bad)toast(L(`${bad} oturum dosyası okunamadı.`,`${bad} session files could not be read.`));
    if(!restored){restored=true;restore()}else prune();
    draw();for(const p of P.values())fresh(p);
  }catch(e){
    const t=L('Oturumlar okunamadı: ','Could not read the sessions: ')+say(e);
    if($('app').hidden){$('note').textContent=t;$('go').hidden=false}else{sum();toast(t,9000)}
  }finally{scanning=null;$('ref').disabled=false}
})();
const TABS=[['all',['Tümü','All'],()=>1],['live',['Açık','Open'],s=>live.has(s.id)],['empty',['Boş','Empty'],s=>!s.n],['old',['30+ gün','30+ days'],s=>Date.now()-s.at>2592e6]];
const sum=()=>{const a=[...S.values()];$('sum').textContent=L(`${a.length} oturum, toplam `,`${a.length} sessions, `)+mb(a.reduce((x,s)=>x+s.size,0))+L('',' in total')};
const Q=()=>fold($('q').value.trim());
const locked=s=>live.has(s.id)||chats.has(s.id)||!!s.draft;
const byId=id=>{for(const s of S.values())if(s.id===id)return s};
const nameOf=id=>{const s=byId(id);return s?title(s):id.slice(0,8)};
const info=id=>H.chats[id]||{folder:null,role:'',report:'done',mode:null};
const folderOf=id=>H.folders.find(f=>f.id===info(id).folder);
const MODES=()=>[['auto',L('Auto: sıradan işleri sormaz','Auto: does not ask about routine work')],['default',L('Her işlemde sor','Ask for every action')],['acceptEdits',L('Dosya düzenlemelerini sorma','Do not ask for file edits')],['plan',L('Yalnız plan yap','Plan only')]];
const modeName=m=>MODES().find(x=>x[0]===m)?.[1].split(':')[0]||m;
// A select for permissions. `base` is what applies when nothing is chosen here.
function modeSelect(value,base,f,label){
  const e=el('select',{className:'fld mode',onchange:()=>f(e.value||null)},...(base?[el('option',{value:'',textContent:base})]:[]),...MODES().map(([v,t])=>el('option',{value:v,textContent:t})));e.value=value||'';e.setAttribute('aria-label',label||L('İzinler','Permissions'));return e;
}
const MODELS=()=>[['fable','Fable'],['opus','Opus'],['sonnet','Sonnet'],['haiku','Haiku']],EFFORTS=()=>[['low',L('Düşük','Low')],['medium',L('Orta','Medium')],['high',L('Yüksek','High')],['xhigh',L('Çok yüksek','Very high')],['max',L('En yüksek','Highest')]];
const optName=(k,v)=>(k==='model'?MODELS():EFFORTS()).find(x=>x[0]===v)?.[1],LBL=k=>k==='model'?L('Model','Model'):L('Düşünme düzeyi','Thinking effort');
const own0=()=>L('Claude Code\'un ayarı','Claude Code\'s own setting');
// What applies to a chat that chose nothing: its folder's choice, then the general one.
const baseOf=(k,f)=>f?.[k]?`${L('Klasörün ayarı','Folder setting')}: ${optName(k,f[k])}`:`${L('Genel ayar','General setting')}: ${optName(k,set[k])||own0()}`;
function optSelect(k,value,base,f){const e=el('select',{className:'fld mode',onchange:()=>f(e.value||null)},el('option',{value:'',textContent:base}),...(k==='model'?MODELS():EFFORTS()).map(([v,t])=>el('option',{value:v,textContent:t})));e.value=value||'';e.setAttribute('aria-label',LBL(k));return e}
const inherit=id=>{const f=folderOf(id);return f?.mode?`${L('Klasörün ayarı','Folder setting')}: ${modeName(f.mode)}`:`${L('Genel ayar','General setting')}: ${modeName(set.start)}`};
const STATE={ask:['İzin bekliyor','Needs you'],run:['Yazıyor','Replying'],live:['Terminalde açık','Open in a terminal'],wait:['Sırada','In line'],new:['Yeni cevap','New reply']};
const state=s=>{const c=chats.get(s.id);return c&&!c.over?c.asks.size?'ask':'run':live.has(s.id)?'live':H.waiting.some(w=>w.to===s.id&&w.why!=='limit')?'wait':unread.has(s.id)?'new':''};
const badge=k=>k?el('em',{className:'badge',textContent:L(...STATE[k])},...(k==='run'?[el('i',{className:'dots'},el('i'),el('i'),el('i'))]:[])):null;
const peersOf=id=>{const f=folderOf(id),r=new Set(H.pairs.flatMap(([a,b])=>a===id?[b]:b===id?[a]:[]));if(f?.talk)for(const [k,c] of Object.entries(H.chats))if(c.folder===f.id)r.add(k);r.delete(id);return[...r].filter(byId)};
const link=b=>api('links',b).catch(e=>{toast(say(e));throw e});
function draw(){
  sum();attention();const a=[...S.values()],q=Q(),so=$('sort').value;
  $('tabs').replaceChildren(...TABS.map(([k,l,f])=>press(B(L(...l)+' '+a.filter(f).length,()=>{tab=k;draw();$('tab-'+k).focus()},{id:'tab-'+k}),tab===k)));
  list=a.filter(TABS.find(t=>t[0]===tab)[2]).filter(s=>!q||s.f.includes(q)||s.id.startsWith(q)).sort((x,y)=>so==='last'?y.at-x.at:so==='old'?x.at-y.at:so==='title'?title(x).localeCompare(title(y),loc):(y[so]||0)-(x[so]||0));
  const top=$('list').scrollTop,foc=document.activeElement?.closest?.('.it')?.dataset.k;if(!sel.size&&!picking||!list.length)picking=false;
  const pickOn=picking||sel.size>0,toggle=s=>{if(locked(s))return;sel.has(s.key)?sel.delete(s.key):sel.add(s.key);if(!sel.size)picking=false;draw()},item=s=>{
    const m=info(s.id),k=state(s),full=Math.min(1,(s.tok||0)/room(s)),i=el('i',{className:full>.8?'hot':''});i.style.width=100*full+'%';let c=null;
    if(pickOn){c=el('input',{type:'checkbox',checked:sel.has(s.key),disabled:locked(s),onchange:()=>toggle(s)});c.setAttribute('aria-label',L('Seç: ','Select: ')+title(s));c=el('label',{},c)}
    const e=el('div',{className:'it'+(pickOn?' pk':'')+(m.color?' col':''),draggable:true,ondragstart(e){drag={sid:s.id};e.dataTransfer.setData('text/x-session',s.id);e.dataTransfer.effectAllowed='move'},ondragend:endDrag,oncontextmenu(e){e.preventDefault();chatMenu(s,e)}},c,
      el('button',{type:'button',className:'go',onclick(e){pickOn&&!e.ctrlKey&&!e.metaKey?toggle(s):openPane('c:'+s.id,{beside:e.ctrlKey||e.metaKey})}},badge(k),el('div',{className:'nm'},el('b',{textContent:title(s)}),m.emoji?el('i',{className:'emo',textContent:m.emoji}):null,m.pin?el('i',{className:'pinned'},icon('pin')):null),
        el('span',{},m.until>Date.now()?L('Dönüş: ','Back: ')+day(m.until):`${s.draft?L('henüz kaydedilmedi','not saved yet'):day(s.at)} · ${s.n} ${L('mesaj','messages')} · ${mb(s.size)}`),s.tok?el('div',{className:'bar'},i):null));
    if(s.tok)e.querySelector('.bar').dataset.tip=ctxText(s);if(m.color)e.style.setProperty('--cc',m.color);
    e.dataset.k=s.key;e.dataset.s=k;e.dataset.p='c:'+s.id;return e};
  const drop=(e,f)=>{e.ondragover=x=>{if(x.dataTransfer.types.includes('text/x-session')){x.preventDefault();e.classList.add('over')}};e.ondragleave=()=>e.classList.remove('over');e.ondrop=x=>{x.preventDefault();e.classList.remove('over');const id=x.dataTransfer.getData('text/x-session');if(id)link({do:'move',ids:[id],folder:f})};return e};
  const out=[],need=a.filter(s=>state(s)==='ask');
  if(need.length)out.push(el('div',{className:'fo none need'},el('b',{textContent:L('Senden izin bekleyenler','Waiting for you')+' '+need.length})),...need.map(item));
  list=list.filter(s=>!need.includes(s));
  const shown=[...need],late=list.filter(s=>info(s.id).until>Date.now()),pins=list.filter(s=>!late.includes(s)&&info(s.id).pin).sort((x,y)=>info(x.id).pin-info(y.id).pin);list=list.filter(s=>!late.includes(s)&&!pins.includes(s));
  if(pins.length){out.push(el('div',{className:'fo none'},icon('pin'),el('span',{textContent:L('Sabitlenenler','Pinned')+' '+pins.length})),...pins.map(item));shown.push(...pins)}
  for(const f of H.folders){
    const m=list.filter(s=>info(s.id).folder===f.id);if(!m.length&&(q||tab!=='all'))continue;const all=a.filter(s=>info(s.id).folder===f.id).length;
    const open=!!q||!shut.has(f.id),d=el('i',{className:'dot'});d.style.background=f.color;
    const t=B(open?'▾':'▸',()=>{open?shut.add(f.id):shut.delete(f.id);draw();keep()},{className:'tw'});t.setAttribute('aria-expanded',open);t.setAttribute('aria-label',L('Aç veya kapat: ','Open or close: ')+f.name);
    const h=drop(el('div',{className:'fo',oncontextmenu(e){e.preventDefault();folderMenu(f,e)}},t,el('button',{type:'button',className:'fn',onclick(e){openPane('f:'+f.id,{beside:e.ctrlKey||e.metaKey})}},d,el('b',{textContent:f.name}),el('span',{textContent:q||tab!=='all'?m.length:all}))),f.id);h.dataset.p='f:'+f.id;out.push(h);
    if(open){out.push(...m.map(item));shown.push(...m)}
  }
  const free=list.filter(s=>!folderOf(s.id));
  if((H.folders.length||pins.length)&&(free.length||!q))out.push(drop(el('div',{className:'fo none'},el('span',{textContent:L('Klasörsüz','No folder')+' '+free.length})),null));
  out.push(...free.map(item));shown.push(...free);
  if(late.length){const open=later||!!q,t=B((open?'▾ ':'▸ ')+L('Ertelenenler','Snoozed')+' '+late.length,()=>{later=!open;draw()},{className:'lt'});t.setAttribute('aria-expanded',open);out.push(el('div',{className:'fo none'},t));if(open){out.push(...late.map(item));shown.push(...late)}}
  if(!list.length&&!need.length&&!pins.length&&!late.length)out.push(el('p',{className:'empty',textContent:q?L('Aramayla eşleşen oturum yok.','No session matches the search.'):L('Bu grupta oturum yok.','No sessions in this group.')}));
  $('list').replaceChildren(...out);
  $('list').scrollTop=top;list=shown;bulk();marks();if(foc)$('list').querySelector(`[data-k="${CSS.escape(foc)}"] .go`)?.focus();
}
function bulk(){
  const free=list.filter(s=>!locked(s)),z=[...sel].reduce((a,k)=>a+(S.get(k)?.size||0),0);
  $('all').checked=free.length>0&&free.every(s=>sel.has(s.key));
  $('bulk').hidden=!picking&&!sel.size;$('bdel').disabled=$('bmove').disabled=!sel.size;$('cnt').textContent=L(`${sel.size} oturum seçildi, `,`${sel.size} selected, `)+mb(z);$('allbox').hidden=!free.length||!picking&&!sel.size;
}

// ---- reading ----
const md=t=>{const e=el('div',{className:'t'});e.innerHTML=DOMPurify.sanitize(marked.parse(t),{FORBID_TAGS:['style','img','form','button','textarea','select','svg','video','audio'],FORBID_ATTR:['style','class','id','color','bgcolor']});for(const a of e.querySelectorAll('a'))if(/^https?:/.test(a.href)&&!a.href.startsWith(location.origin)){a.target='_blank';a.rel='noreferrer'}else a.removeAttribute('href');return e};
const plain=t=>el('div',{className:'t',textContent:t});
const WHO=m=>({p:m?.from,u:L('Sen','You'),a:'Claude',s:L('Özet','Summary'),c:L('Komut çıktısı','Command output')});
const tools=k=>Object.entries(k).map(([n,c])=>n+(c>1?' ×'+c:'')).join(', ');
const head=(r,ts,x='')=>el('header',{},el('b',{textContent:WHO()[r]}),ts?' '+day(ts):'',x);
function mark(){
  CSS.highlights?.delete('hit');const q=Q();if(!q||!window.Highlight)return;const rs=[];
  for(const p of P.values())if(p.sid){const w=document.createTreeWalker(p.msgs,4);let n;
    while(n=w.nextNode()){const t=fold(n.data);let i=-1;while((i=t.indexOf(q,i+1))>=0&&i+q.length<=n.length){const r=new Range;r.setStart(n,i);r.setEnd(n,i+q.length);rs.push(r)}}}
  CSS.highlights.set('hit',new Highlight(...rs));
}

// ---- panes: several chats side by side ----
// A pane is 'home', 'c:<session id>' or 'f:<folder id>' or 'e:<n>' (empty, to be filled).
// The layout is a tree: a leaf {id, w} is a pane, a branch {dir:'row'|'col', kids, w} puts its kids side by side or below each other; w is the share of space.
// The tree is turned into rectangles. The panes themselves stay where they are in the page and only get a new place and size,
// so nothing flickers, and reading positions and half-written messages survive every change.
const P=new Map(),memo=new Map(),GAP=7;let root=null,mini=[],big=null,act=null,drag=null,side=BOOT.view?.side||360,closed=!!BOOT.view?.closed,guts=[];
const sess=p=>{const s=S.get(p.key)||byId(p.sid);if(s)p.key=s.key;return s};
const foldr=p=>H.folders.find(f=>f.id===p.fid);
const exists=id=>id==='home'||id.startsWith('e:')||(id.startsWith('c:')?!!byId(id.slice(2)):H.folders.some(f=>'f:'+f.id===id));
const leaves=n=>!n?[]:n.kids?n.kids.flatMap(leaves):[n.id];
const placed=()=>leaves(root);
const find=(id,n=root,up=null)=>{if(!n)return null;if(!n.kids)return n.id===id?{n,up}:null;for(const k of n.kids){const f=find(id,k,n);if(f)return f}return null};
const empty=()=>'e:'+Math.random().toString(36).slice(2,8);
const visible=id=>big?big===id:placed().includes(id);
const watching=sid=>document.hasFocus()&&visible('c:'+sid);
const paneTitle=id=>id==='home'?L('Ana sayfa','Home'):id.startsWith('e:')?L('Boş pencere','Empty window'):id.startsWith('c:')?nameOf(id.slice(2)):H.folders.find(f=>'f:'+f.id===id)?.name||'';
// A chat that stood at its end stays there when its window changes size.
const boxOf=m=>m.clientWidth+'x'+m.clientHeight;
const sizes=new ResizeObserver(L=>{for(const {target:m} of L){if(m.clientHeight&&!m.pane.hits&&(!m.was||m.end))m.scrollTop=1e9;m.was=m.clientHeight&&boxOf(m)}});
function make(id){
  const p={id,sid:id.startsWith('c:')?id.slice(2):null,fid:id.startsWith('f:')?id.slice(2):null,shown:60,only:true,acts:null};
  p.h=el('header',{className:'ph',draggable:true,ondragstart(e){if(e.target.closest?.('button'))return e.preventDefault();drag={pane:id};e.dataTransfer.setData('text/x-pane',id);e.dataTransfer.effectAllowed='move'},ondragend:endDrag,ondblclick(e){if(!e.target.closest('button'))maximise(id)},
    oncontextmenu(e){const s=p.sid&&sess(p);if(s){e.preventDefault();chatMenu(s,e)}else if(p.fid&&foldr(p)){e.preventDefault();folderMenu(foldr(p),e)}}});
  p.bar=el('div',{className:'acts row'});p.msgs=el('div',{className:'msgs',tabIndex:-1});
  p.el=el('section',{className:'pane in',onpointerdown:()=>activate(id),onfocusin:()=>activate(id)},p.h,p.bar,p.msgs);p.el.dataset.id=id;
  if(p.sid){
    p.txt=el('textarea',{className:'txt',rows:2,value:drafts.get(p.sid)||'',onkeydown(e){if(e.key==='Enter'&&!e.shiftKey&&!e.altKey&&!e.isComposing){e.preventDefault();send(p,e.ctrlKey||e.metaKey)}else recall(p,e)},onpaste(e){const F=[...e.clipboardData.files];if(F.length&&!e.clipboardData.getData('text/plain')){e.preventDefault();attach(p,F.map(f=>({f})),true)}}});
    p.pick=el('input',{type:'file',multiple:true,hidden:true,onchange(){const F=[...p.pick.files];p.pick.value='';attach(p,F.map(f=>({f})))}});p.clip=IB('clip','',()=>p.pick.click());p.wait=el('div',{className:'wait',hidden:true});p.wait.setAttribute('role','status');p.att=el('div',{className:'row att',hidden:true});
    p.mode=el('span',{className:'row opts'});p.hint=el('span',{className:'small hint'});p.ctx=el('span',{className:'small ctx'});p.stop=el('button',{type:'button',className:'del stop',hidden:true,onclick:()=>api('stop',{id:p.sid}).catch(e=>toast(say(e)))});p.send=el('button',{className:'main send'});
    p.msgs.pane=p;p.msgs.end=true;p.msgs.onscroll=()=>{if(boxOf(p.msgs)===p.msgs.was)p.msgs.end=near(p)};sizes.observe(p.msgs);
    p.lock=el('div',{className:'small lock row'});p.lock.setAttribute('role','status');p.box=el('div',{className:'box'},p.wait,p.att,p.txt,el('div',{className:'row'},p.clip,p.pick,p.mode,p.hint,p.ctx,p.stop,p.send));
    p.form=el('form',{className:'comp',onsubmit(e){e.preventDefault();send(p)}},p.lock,p.box);p.el.append(p.form);
  }
  $('panes').append(p.el);P.set(id,p);return p;
}
function destroy(id){
  const p=P.get(id);P.delete(id);memo.delete(id);if(!p)return;p.el.remove();if(!p.sid)return;sizes.unobserve(p.msgs);
  p.txt.value?drafts.set(p.sid,p.txt.value):drafts.delete(p.sid);
  const s=S.get('new/'+p.sid);if(s&&!chats.has(p.sid)&&!p.txt.value&&!atts.has(p.sid)){S.delete(s.key);setTimeout(draw)} // a new chat that was never used
}
// Weights are kept around 1 on average, so that a removed pane's place is shared by the rest.
const even=a=>{const t=a.reduce((x,y)=>x+y.w,0)/a.length;for(const x of a)x.w=t>0?x.w/t:1};
// Removes empty branches, and joins a branch into its parent when both run the same way.
function norm(n,keepIt=()=>true){
  if(!n)return null;if(!n.kids)return keepIt(n.id)?n:null;
  const kids=n.kids.map(k=>norm(k,keepIt)).filter(Boolean).flatMap(k=>{if(k.dir!==n.dir)return[k];const t=k.kids.reduce((x,y)=>x+y.w,0);return k.kids.map(g=>({...g,w:k.w*g.w/t}))});
  if(kids.length<2)return kids[0]?{...kids[0],w:n.w}:null;even(kids);return{dir:n.dir,kids,w:n.w};
}
function drop1(id){root=norm(root,x=>x!==id);mini=mini.filter(x=>x!==id);if(big===id)big=null}
const DIR={left:'row',right:'row',top:'col',bottom:'col'},before=z=>z==='left'||z==='top';
// Splits the place of pane `at` in two and puts `id` on side `z`.
function insert(id,at,z){
  const f=find(at);if(!f){root={id,w:1};return}
  const d=DIR[z],leaf={id,w:1};if(f.up?.dir===d){leaf.w=f.n.w/=2;f.up.kids.splice(f.up.kids.indexOf(f.n)+!before(z),0,leaf);return}
  const old={...f.n,w:1};delete f.n.id;Object.assign(f.n,{dir:d,kids:before(z)?[leaf,old]:[old,leaf]});
}
// Puts `id` along a whole side of the window area.
const edge=(id,z)=>{const old=root;if(!old){root={id,w:1};return}const n=old.dir===DIR[z]?old.kids.length:1,leaf={id,w:1/n};root={dir:DIR[z],w:1,kids:before(z)?[leaf,{...old,w:1}]:[{...old,w:1},leaf]}};
const slot=id=>find(id)?.n;
function shift(id,at,z){
  const side=z.startsWith('edge ')&&z.slice(5);
  if(z==='fill'){drop1(id);root={id,w:1}}
  else if(z==='mid'){const a=slot(id),b=slot(at);if(a){a.id=at;b.id=id}else{mini=mini.filter(x=>x!==id);b.id=id}}
  else{drop1(id);side?edge(id,side):insert(id,at,z)}
  root=norm(root);
}
function put2(id,at,z){if(!id||!exists(id)||id===at&&!z.startsWith('edge'))return;shift(id,at,z);big=null;act=id;layout();draw()}
// What the same move would look like: the place the window would get.
function preview(id,at,z){
  const was=[root,mini,big];root=structuredClone(root);
  try{shift(id,at,z);const [w,h]=area();return rects(root,w,h).out.get(id)}finally{[root,mini,big]=was}
}
// Two by two; with more than four windows, more rows of two. Free places wait to be filled.
const twoCols=v=>({dir:'row',w:1,kids:[0,1].map(k=>({dir:'col',w:1,kids:v.filter((_,i)=>i%2===k).map(id=>({id,w:1}))}))});
function grid(){
  const v=placed().filter(x=>x!=='home'&&!x.startsWith('e:'));while(v.length<4||v.length%2)v.push(empty());
  root=norm(twoCols(v));big=null;const e=v.find(x=>x.startsWith('e:'));if(!v.includes(act)||e)act=e||act;layout();draw();
}
// Every open window gets an equal place again; empty ones go.
function reset(){
  const v=placed().filter(x=>!x.startsWith('e:')),n=v.length;if(!n){root=null;big=null;layout();return}
  root=norm(n<4?{dir:'row',w:1,kids:v.map(id=>({id,w:1}))}:n%2?{dir:'row',w:1,kids:[...twoCols(v.slice(0,-1)).kids,{id:v.at(-1),w:1}]}:twoCols(v));big=null;layout();
}
const split=(id,z)=>{const e=empty();big=null;insert(e,id,z);act=e;layout();draw()};
const splitMenu=(b,id)=>menu(b,[['right',L('Sağa böl','Split to the right'),()=>split(id,'right'),'Alt+S'],['down',L('Aşağı böl','Split below'),()=>split(id,'bottom'),'Alt+Shift+S'],['grid',L('Dörde böl (2 × 2)','Four windows (2 × 2)'),grid,'Alt+G'],'-',
  ['even',L('Düzeni sıfırla','Reset the layout'),reset,'Alt+0'],placed().length>1&&['close',L('Diğerlerini kapat','Close the others'),()=>{root={id,w:1};big=null;act=id;layout();draw()}]]);
function openPane(id,{beside=false,focus=true}={}){
  if(!exists(id))return;
  if(placed().includes(id)){if(big)big=id}
  else{
    const wasMini=mini.includes(id),m=memo.get(id);drop1(id);const v=placed(),a=act&&v.includes(act)?act:v.at(-1),free=a?.startsWith('e:')?a:v.find(x=>x.startsWith('e:'));
    // Back from the bar below: to its old place, if the others are still as they were.
    if(wasMini&&m&&[...leaves(m)].sort().join()===[...v,id].sort().join()){root=structuredClone(m);big=null}
    else if(free&&(beside||wasMini||free===a)){slot(free).id=id;big=null}
    else if(!v.length||(v.length===1&&v[0]==='home'))root={id,w:1};
    else if(beside||wasMini){
      big=null;const n=root.dir==='row'?root.kids.length:1;
      if(root.dir!=='col'&&(n+1)*400<=$('work').clientWidth){insert(id,a,'right');root=norm(root);if(root.kids.some(k=>k.id===id))for(const k of root.kids)k.w=1}
      else{const R=rects(root,...area()).out,t=[...v].sort((x,y)=>R.get(y)[2]*R.get(y)[3]-R.get(x)[2]*R.get(x)[3])[0];insert(id,t,R.get(t)[2]>=800?'right':'bottom')}
    }else{slot(a).id=id;if(big)big=id}
  }
  act=id;document.body.classList.add('reading');layout();activate(id);if(focus&&P.get(id)?.sid&&!P.get(id).txt.disabled&&innerWidth>760)P.get(id).txt.focus({preventScroll:true});
}
const closePane=id=>{const s=chats.get(id.slice(2));drop1(id);layout();draw();if(s&&!s.over)toast(L('Pencere kapandı. Sohbet arka planda sürüyor.','The window is closed. The chat goes on in the background.'))};
const minimise=id=>{memo.set(id,structuredClone(root));drop1(id);mini.push(id);layout()};
const maximise=id=>{big=big===id?null:id;act=id;layout()};
// The neighbour on that side: the nearest one with the longest common border.
function neighbour(id,z){
  if(!root||big)return;const R=rects(root,...area()).out,m=R.get(id);if(!m)return;const h=DIR[z]==='row',lap=r=>h?Math.min(r[1]+r[3],m[1]+m[3])-Math.max(r[1],m[1]):Math.min(r[0]+r[2],m[0]+m[2])-Math.max(r[0],m[0]),
    gap=r=>z==='left'?m[0]-r[0]-r[2]:z==='right'?r[0]-m[0]-m[2]:z==='top'?m[1]-r[1]-r[3]:r[1]-m[1]-m[3];
  return[...R].filter(([x,r])=>x!==id&&gap(r)>-2&&lap(r)>0).sort((a,b)=>gap(a[1])-gap(b[1])||lap(b[1])-lap(a[1]))[0]?.[0];
}
// Changes places with the neighbour on that side; without one, moves along that whole side.
const move=(id,z)=>{const n=neighbour(id,z);if(n)put2(id,n,'mid');else put2(id,id,'edge '+z)};

// ---- from the tree to places on the screen ----
const least=(n,row)=>!n.kids?(row?280:200):(n.dir==='row')===row?n.kids.reduce((a,k)=>a+least(k,row),GAP*(n.kids.length-1)):Math.max(...n.kids.map(k=>least(k,row)));
function share(n,T){ // by weight, but nobody gets less than it needs
  const row=n.dir==='row',m=n.kids.map(k=>least(k,row)),fix=new Set();
  while(fix.size<m.length){
    let W=0,R=T;n.kids.forEach((k,i)=>fix.has(i)?R-=m[i]:W+=k.w);const low=n.kids.flatMap((k,i)=>!fix.has(i)&&R*k.w/W<m[i]-.5?[i]:[]);
    if(!low.length)return n.kids.map((k,i)=>fix.has(i)?m[i]:R*k.w/W);for(const i of low)fix.add(i);
  }
  return m;
}
function rects(n,w,h,x=0,y=0,o={out:new Map(),gs:[]}){
  if(!n)return o;if(!n.kids){o.out.set(n.id,[x,y,w,h]);return o}
  const row=n.dir==='row',z=share(n,(row?w:h)-GAP*(n.kids.length-1));
  n.kids.forEach((k,i)=>{
    if(i){o.gs.push({n,i,row,at:row?[x,y,GAP,h]:[x,y,w,GAP],size:z[i-1]+z[i]});row?x+=GAP:y+=GAP}
    row?rects(k,z[i],h,x,y,o):rects(k,w,z[i],x,y,o);row?x+=z[i]:y+=z[i];
  });
  return o;
}
// Rounded down, and with scroll bars only where the windows really do not fit. On screens scaled to 125 or 150 % the area is
// e.g. 947.55 px wide; rounding up made a scroll bar come and go on every frame.
const need=()=>root&&!big?[least(root,true),least(root,false)]:[0,0];
function bars(){
  const e=$('work'),r=e.getBoundingClientRect(),[w,h]=need(),set=(x,y)=>{e.style.overflow=(x?'scroll':'hidden')+' '+(y?'scroll':'hidden')};let x=w>Math.floor(r.width),y=h>Math.floor(r.height);
  set(x,y);if(x!==y){const [W,H2]=room4();x||=w>W;y||=h>H2;set(x,y)}
}
const room4=()=>{const e=$('work'),r=e.getBoundingClientRect();return[Math.floor(r.width-Math.max(0,e.offsetWidth-e.clientWidth)),Math.floor(r.height-Math.max(0,e.offsetHeight-e.clientHeight))]};
const area=()=>{const [w,h]=need(),[W,H2]=room4();return[Math.max(W,w),Math.max(H2,h)]};
const box4=(e,[x,y,w,h])=>Object.assign(e.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
let gt;function place(smooth){
  bars();
  const [w,h]=area(),{out,gs}=big?{out:new Map([[big,[0,0,w,h]]]),gs:[]}:rects(root,w,h),B=$('panes');B.style.width=w+'px';B.style.height=h+'px';
  if(smooth){B.classList.add('glide');clearTimeout(gt);gt=setTimeout(()=>B.classList.remove('glide'),220)}
  for(const [id,p] of P){const r=out.get(id);p.el.classList.toggle('off',!r);if(r)box4(p.el,r)}
  while(guts.length<gs.length){const g=gutter();guts.push(g);B.append(g)}while(guts.length>gs.length)guts.pop().remove();
  gs.forEach((q,i)=>{const g=guts[i];g.q=q;box4(g,q.at);g.className='gut'+(q.row?'':' h');g.setAttribute('aria-orientation',q.row?'vertical':'horizontal');const [a,b]=[q.n.kids[q.i-1],q.n.kids[q.i]];g.setAttribute('aria-valuenow',Math.round(100*a.w/(a.w+b.w)))});
}
function gutter(){
  const g=el('div',{tabIndex:0});g.dataset.tip=L('Sürükleyerek boyutlandır, çift tıklayınca eşitle','Drag to resize, double-click to make equal');g.setAttribute('role','separator');g.setAttribute('aria-label',L('Pencere sınırı','Window border'));
  const to=f=>{const {n,i,row,size}=g.q,a=n.kids[i-1],b=n.kids[i],t=a.w+b.w,lo=Math.min(.5,least(a,row)/size),hi=Math.max(.5,1-least(b,row)/size);f=Math.min(hi,Math.max(lo,f));a.w=t*f;b.w=t-a.w;place();keep()},now=()=>{const {n,i}=g.q,a=n.kids[i-1].w;return a/(a+n.kids[i].w)};
  g.onpointerdown=e=>{
    if(e.button)return;e.preventDefault();g.setPointerCapture(e.pointerId);$('panes').classList.remove('glide');$('panes').classList.add('sizing');const {row,size}=g.q,p0=row?e.clientX:e.clientY,f0=now();let raf=0,v;
    g.onpointermove=m=>{v=f0+((row?m.clientX:m.clientY)-p0)/size;raf||=requestAnimationFrame(()=>{raf=0;to(v)})};g.onpointerup=g.onpointercancel=()=>{g.onpointermove=null;$('panes').classList.remove('sizing')};
  };
  g.ondblclick=()=>{$('panes').classList.add('glide');for(const k of g.q.n.kids)k.w=1;place(true);keep()};
  g.onkeydown=e=>{const r=g.q.row,d={ArrowLeft:r&&-1,ArrowRight:r&&1,ArrowUp:!r&&-1,ArrowDown:!r&&1}[e.key];if(d&&!e.altKey){e.preventDefault();to(now()+d*.04)}};
  return g;
}
let shownOnce=false;
function layout(){
  root=norm(root);const v=placed(),all=[...v,...mini],was=new Set(P.keys());if(big&&!v.includes(big))big=null;if(!v.includes(act))act=big||v.at(-1)||null;
  for(const id of all)if(!P.has(id))make(id);for(const id of [...P.keys()])if(!all.includes(id))destroy(id);
  $('panes').dataset.tree=JSON.stringify(big?{id:big}:root);place(shownOnce);shownOnce=true;for(const id of all)if(!was.has(id))fresh(P.get(id),true);
  $('dock').hidden=!mini.length;$('dock').replaceChildren(...mini.map(id=>{
    const s=id.startsWith('c:')&&byId(id.slice(2)),k=s?state(s):'',i=s&&info(s.id),b=el('button',{type:'button',className:'dk',onclick:()=>openPane(id)},badge(k),el('span',{textContent:paneTitle(id)}),i?.emoji?el('i',{className:'emo',textContent:i.emoji}):null);
    b.dataset.s=k;b.dataset.tip=L('Pencereyi geri getir','Bring the window back');return el('span',{className:'dw',oncontextmenu(e){if(s){e.preventDefault();chatMenu(s,e)}}},b,IB('close',L('Kapat: ','Close: ')+paneTitle(id),()=>closePane(id)))}));
  if(!v.length)document.body.classList.remove('reading');
  for(const p of P.values())headOf(p);marks();keep();
}
// Dropping a window or a session: the place it would get lights up before it is let go.
function target(e){
  if(!drag||![...e.dataTransfer.types].some(t=>t==='text/x-session'||t==='text/x-pane'))return null;
  if(!root)return['','fill'];const b=$('panes').getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top,id=drag.pane||'c:'+drag.sid;
  const near2=([l,t,w,h])=>[['left',(x-l)/w,x-l],['right',(l+w-x)/w,l+w-x],['top',(y-t)/h,y-t],['bottom',(t+h-y)/h,t+h-y]],[W,H2]=area();
  if(placed().length>1&&!big){const o=near2([0,0,W,H2]).sort((a,b)=>a[2]-b[2])[0];if(o[2]<14)return[id,'edge '+o[0]]}
  const R=big?new Map([[big,[0,0,W,H2]]]):rects(root,W,H2).out,at=[...R].find(([,r])=>x>=r[0]-GAP/2&&x<=r[0]+r[2]+GAP/2&&y>=r[1]-GAP/2&&y<=r[1]+r[3]+GAP/2);
  if(!at||at[0]===id)return null;const d=near2(at[1]).sort((a,b)=>a[1]-b[1])[0];
  return[at[0],at[0]==='home'||at[0].startsWith('e:')?'mid':d[1]<.28?d[0]:'mid'];
}
let dk='';
function endDrag(){drag=null;dk='';$('edge').hidden=true}
{const w=$('work');
w.ondragover=e=>{const t=target(e);if(!t){$('edge').hidden=true;dk='';return}e.preventDefault();const k=t.join('|');if(k===dk)return;dk=k;const r=preview(drag.pane||'c:'+drag.sid,...t);if(r)box4($('edge'),r);$('edge').className='drop'+($('edge').hidden?'':' glide');$('edge').hidden=!r};
w.ondragleave=e=>{if(!w.contains(e.relatedTarget)){$('edge').hidden=true;dk=''}};
w.ondrop=e=>{const t=target(e);if(!t)return;e.preventDefault();const id=drag.pane||'c:'+drag.sid;endDrag();document.body.classList.add('reading');put2(id,...t)};
new ResizeObserver(()=>{if(P.size||guts.length)place()}).observe(w)}
function activate(id){
  if(!P.has(id))return;const u=id.startsWith('c:')&&unread.delete(id.slice(2));if(act!==id||u){act=id;if(u){draw();headOf(P.get(id))}}marks();
}
function marks(){for(const [k,p] of P)p.el.classList.toggle('act',k===act);const v=placed();for(const e of $('list').querySelectorAll('[data-p]')){e.classList.toggle('on',e.dataset.p===act);e.classList.toggle('shown',v.includes(e.dataset.p))}}
let kt,size=BOOT.view?.win;const view=()=>{
  // While a page is closing, the browser may report no size, or that of the small window.
  if(outerWidth>=560&&outerHeight>=400)size={w:outerWidth,h:outerHeight,max:outerWidth>=screen.availWidth&&outerHeight>=screen.availHeight};const win=size,no=id=>!byId(id.slice(2))?.draft;
  return{root:norm(structuredClone(root),no),mini:mini.filter(no),act,side,closed,shut:[...shut],win};
},store=()=>{if(kt)clearTimeout(kt);kt=0;if(!$('app').hidden)fetch('/view',{method:'POST',headers:{'x-token':TOKEN},body:JSON.stringify(view()),keepalive:true}).catch(()=>{})},keep=()=>{clearTimeout(kt);kt=setTimeout(store,400)};
// Closed right after a change: what was still waiting to be saved goes out now.
addEventListener('pagehide',()=>{if(kt)store()});
function restore(){
  const v=BOOT.view,seen=new Set(),good=id=>typeof id==='string'&&exists(id)&&!seen.has(id)&&!!seen.add(id),n=x=>x>0&&x<100?x:1;
  // A reload of the page always comes back as it was; the setting is for a new start.
  let how=sessionStorage.seen?'last':set.open;try{sessionStorage.seen=1}catch{}
  const old=v?.cols&&{dir:'row',w:1,kids:v.cols.map(c=>({dir:'col',w:c.w,kids:c.rows.map(r=>({id:r.id,w:r.h}))}))}; // version 1.2.0
  const load=(x,d=0)=>!x||d>12?null:Array.isArray(x.kids)?{dir:x.dir==='col'?'col':'row',w:n(x.w),kids:x.kids.map(k=>load(k,d+1)).filter(Boolean)}:good(x.id)?{id:x.id,w:n(x.w)}:null;
  if(how==='last'){if(!v)how='home';else try{root=norm(load(v.root||old));mini=(v.mini||[]).filter(good)}catch{root=null;mini=[]}}
  if(how==='home')root={id:'home',w:1};act=v?.act;layout();
  const o=new URLSearchParams(location.search).get('open');if(o){history.replaceState(null,'','/?t='+TOKEN);openPane('c:'+o,{beside:true})}else if(how==='new')newChat();
}
function prune(){const v=[...placed(),...mini].filter(id=>!exists(id));for(const id of v)drop1(id);if(v.length)layout()}
function sideBar(){
  $('side').hidden=$('sgut').hidden=closed;$('strip').hidden=!closed;$('side').style.width=side+'px';$('sgut').setAttribute('aria-valuenow',side);
  $('strip').replaceChildren(IB('unfold',L('Listeyi aç','Show the list'),()=>{closed=false;sideBar();$('fold').focus()},{id:'unfold'}),IB('add',L('Yeni sohbet','New chat'),()=>newChat()));attention();keep();
}
// How many things wait for the user: shown in the window title and on the closed list.
function attention(){
  const n=[...chats.values()].filter(c=>!c.over&&c.asks.size).length+H.paused.length+plans.filter(x=>x.missed).length;document.title=(n?`(${n}) `:'')+L('Oturum Yöneticisi','Session Manager');
  $('strip').querySelector('.cnt')?.remove();if(n&&closed)$('strip').append(el('button',{type:'button',className:'cnt',textContent:n,title:L(`${n} iş senden cevap bekliyor`,`${n} waiting for you`),onclick(){closed=false;sideBar()}}));
}
const blank=()=>el('div',{className:'blank'},el('p',{textContent:L('Soldan bir oturum seç ya da buraya sürükle.','Pick a session on the left, or drag one here.')}),B(L('Yeni sohbet','New chat'),()=>newChat()));
function home(){
  const li=a=>el('ul',{},...a.map(x=>el('li',{textContent:x})));
  return el('div',{className:'home'},
    el('h2',{textContent:L('Soldan bir oturum seç ya da yeni sohbet başlat','Pick a session on the left or start a new chat')}),
    el('p',{textContent:L('Konuşmalar bu bilgisayardaki Claude Code dosyalarından okunur. Uygulama onları hiçbir yere yüklemez; yalnız mesaj gönderdiğinde Claude Code her zamanki gibi Anthropic\'e bağlanır.','Conversations are read from the Claude Code files on this computer. The app uploads them nowhere; only when you send a message does Claude Code connect to Anthropic, as it always does.')}),
    el('h3',{textContent:L('Buradan yapabildiklerin','What you can do here')}),
    li([L('Oturumları bulmak, okumak, yeniden adlandırmak ve Geri Dönüşüm Kutusu\'na taşımak.','Find, read and rename sessions, and move them to the Recycle Bin.'),
      L('Bir oturumda sohbete devam etmek. Neyi sormadan yapabileceğini izin ayarı belirler; mesaj kutusunun altından, klasörden ya da Ayarlar\'dan seçersin.','Continue the chat in a session. The permission setting decides what it may do without asking; choose it below the message box, in the folder or in Settings.'),
      L('Birkaç sohbeti yan yana açmak. Ctrl ile tıkla ya da oturumu sağ tarafa sürükle. Pencerenin başlığındaki Böl düğmesiyle sağa, aşağı ya da dörde bölebilirsin. Başlığından tutup yerini, kenarından tutup boyutunu değiştir. Pencereyi kapatmak sohbeti durdurmaz.','Open several chats side by side. Click with Ctrl, or drag a session over here. The Split button in a window\'s title splits it to the right, below or into four. Move a window by its title and resize it at its border. Closing a window does not stop the chat.'),
      L('Bir sohbete sağ tıklamak: renk, emoji, sabitleme, çatallama, erteleme, hatırlatma ve silme oradadır. Klavyeyle Alt+K kısayolları gösterir.','Right-click a chat: colour, emoji, pinning, forking, snoozing, reminders and deleting are there. Alt+K shows the keyboard shortcuts.'),
      L('Claude\'un çalıştırdığı komutları, değiştirdiği satırları, alt ajanlarını ve düşünmelerini görmek: satıra tıklayınca açılır. Claude Code düşünmelerin çoğunu metinsiz kaydeder; onlarda yalnız "Düşündü" yazar.','See the commands Claude ran, the lines it changed, its sub-agents and its thinking: click a line to open it. Claude Code saves most of the thinking without its text; those only say "Thought".'),
      L('Hatırlatıcı kurmak ve Claude\'a zamanlanmış görev vermek. İkisi de uygulama kapalıyken çalışır; bilgisayar o sırada kapalıysa açılınca haber verilir.','Set reminders and give Claude scheduled tasks. Both work while the app is closed; if the computer is off at that time, you are told when it is on again.'),
      L('Oturumları klasörlere ayırmak: listeden sürükle ya da sağ tıklayıp Klasöre taşı\'ya bas.','Sort sessions into folders: drag them in the list, or right-click and choose Move to folder.'),
      L('Sohbetleri birbiriyle konuşturmak. Aynı klasördekiler kendiliğinden bağlıdır; ayrı duran ikisini Eşleştir ile bağlarsın. Bir sohbet diğerinden iş isteyebilir ya da herkese kısa not bırakabilir. Otomatik mesajlar sınıra gelince durur ve sana sorulur.','Let chats talk to each other. Those in one folder are linked by themselves; link any other two with Link. A chat can ask another for work, or leave a short note for all. Automatic messages stop at a limit and you are asked.'),
      L('/compact gibi menü açmayan komutları ve kendi skill\'lerini mesaj kutusundan çalıştırmak.','Run commands that open no menu, such as /compact, and your own skills from the message box.')]),
    el('h3',{textContent:L('Bilmen gerekenler','Good to know')}),
    li([L('Yeni sohbetler, sen değiştirmedikçe Auto ile çalışır: Claude sıradan işleri sormadan yapar, riskli gördüğünü durdurur ya da sana sorar. Yanılabilir; önemli dosyalarda "Her işlemde sor"u seç.','Unless you change it, chats run in Auto: Claude does routine work without asking, and stops or asks you when something looks risky. It can be wrong; for important files choose "Ask for every action".'),
      L('Her sohbet kendi izniyle çalışır. Başka bir sohbetten iş geldiğinde de öyle; bir sohbette seçtiğin izin diğerlerine geçmez. "Bu iş bitene kadar dosya düzenlemelerini sorma" düğmesi ise o işteki bütün sohbetler için geçerlidir.','Each chat works with its own permission, also when another chat sends it work; what you choose in one does not carry over to others. The button "Do not ask for file edits until this job ends" covers all chats in that job.'),
      L('Sohbetlerin birbirine gönderdiği otomatik mesajlar da Claude kotandan harcar.','Automatic messages between chats use your Claude plan too.'),
      L('Pencereyi kapatınca çalışan sohbetler durmaz; işlerini arka planda bitirir. İzin gerekirse küçük bir pencere haber verir.','Closing the window does not stop working chats; they finish in the background. If permission is needed, a small window tells you.'),
      L('Uygulamayı güncelleyince açık pencerelerini kapatıp simgeden yeniden aç.','After updating the app, close its windows and open it again from its icon.')]),
    el('h3',{textContent:L('Yalnız terminalde yapılabilenler','What only the terminal can do')}),
    li([L('Menü açan komutlar: /config, /resume, /mcp, /permissions, /agents, /login gibi. Buraya yazarsan menü açılmaz.','Commands that open a menu, such as /config, /resume, /mcp, /permissions, /agents and /login. Typed here, they open no menu.'),
      L('@ ile dosya seçmek, Esc Esc ile önceki mesaja dönmek.','Picking files with @ and going back to an earlier message with Esc Esc.'),
      L('Terminalde açık olan bir oturuma yazmak. İki taraf aynı konuşmayı karıştırmasın diye önce terminaldekini kapatman gerekir.','Writing to a session that is open in a terminal. Close it there first, so that the two do not mix up one conversation.'),
      L('Claude\'un arka planda bıraktığı işleri beklemek. Buradaki her mesaj cevabıyla birlikte biter.','Waiting for work that Claude leaves running in the background. Here, each message ends with its reply.')]),
    el('p',{className:'small',textContent:L('Bunlar için oturumu açıp terminal simgesine bas. Uzun oturumlarda her mesaj, terminalde olduğu gibi, kullanım hakkından daha çok harcar.','For these, open the session and press the terminal icon. In long sessions each message uses more of your plan, as it does in the terminal.')}));
}
// Title bar and buttons of a pane.
function headOf(p){
  const s=p.sid&&sess(p),i=s&&info(s.id),k=s?state(s):'',multi=placed().length>1&&!big;p.el.dataset.s=k;
  const sig=JSON.stringify([paneTitle(p.id),k,multi,big===p.id,p.acts,tr,i&&[i.color,i.emoji,i.pin,i.cwd],s&&[locked(s),s.cwd,s.at,s.n,s.arts?.length,folderOf(s.id)?.name,peersOf(s.id).map(nameOf)]]);if(p.hs===sig)return;p.hs=sig;
  const foc=p.h.contains(document.activeElement)&&document.activeElement.getAttribute('aria-label'),open=p.acts??placed().length+mini.length<2,t=(n,a,f,x)=>IB(n,a,f,x);
  p.el.classList.toggle('col',!!i?.color);p.el.style.setProperty('--cc',i?.color||'');
  p.h.replaceChildren(B(L('Listeye dön','Back to list'),()=>document.body.classList.remove('reading'),{className:'back'}),el('h2',{textContent:paneTitle(p.id)}),...(i?.emoji?[el('i',{className:'emo',textContent:i.emoji})]:[]),badge(k)||'',el('span',{className:'grow'}),
    ...(s?[t('more',L('Sohbetin işlemleri','Chat actions'),()=>{p.acts=!open;headOf(p)},{ariaExpanded:String(open)})]:[]),
    t('grid',L('Pencereyi böl','Split the window'),e=>splitMenu(e.currentTarget,p.id),{ariaHasPopup:'menu'}),
    ...(p.id.startsWith('e:')?[]:[t('min',L('Küçült','Minimise'),()=>minimise(p.id))]),...(multi||big===p.id?[t(big===p.id?'unmax':'max',big===p.id?L('Eski boyuna döndür','Restore size'):L('Tam boy yap','Maximise'),()=>maximise(p.id))]:[]),
    t('close',L('Pencereyi kapat','Close window'),()=>closePane(p.id)));
  if(foc)[...p.h.querySelectorAll('button')].find(b=>b.getAttribute('aria-label')===foc)?.focus();
  p.bar.hidden=!(s&&open);if(p.bar.hidden)return;
  const lk=locked(s),f=folderOf(s.id);
  p.bar.replaceChildren(el('div',{className:'small full',textContent:`${s.first?day(s.first)+' – ':''}${s.draft?'':day(s.at)+' · '}${cwdOf(s)||s.proj} · ${s.id.slice(0,8)}`}),
    ...(peersOf(s.id).length?[el('div',{className:'small full linked',textContent:L('Bağlı sohbetler: ','Linked chats: ')+peersOf(s.id).map(nameOf).join(', ')})]:[]),
    t('term',L('Terminalde devam et','Continue in terminal'),()=>toTerm(s),{disabled:lk}),t('pen',L('Yeniden adlandır','Rename'),()=>rename(sess(p)),{disabled:lk}),
    t('folder',L('Klasör','Folder')+': '+(f?.name||L('yok','none')),()=>moveTo([s.id])),t('link',L('Başka bir sohbetle eşleştir','Link with another chat'),()=>pairs(s)),t('fork',L('Çatalla','Fork'),()=>forkChat(sess(p)),{disabled:!!s.draft}),
    t('copy',L('Sohbeti kopyala','Copy the chat'),()=>copy('# '+title(sess(p))+'\n\n'+sess(p).msgs.filter(m=>m.t).map(m=>`**${WHO(m)[m.r]}** (${day(m.ts)})\n\n${m.t}`).join('\n\n---\n\n'),L('Konuşma Markdown olarak kopyalandı.','Copied the conversation as Markdown.'))),
    t('out',L('Dosyasını klasörde göster','Show its file in the folder'),()=>api('reveal',ref(s)).catch(e=>toast(say(e))),{disabled:!!s.draft}),
    ...(s.arts?.length?[t('art',L(`Artifact'lar: ${s.arts.length}`,`Artifacts: ${s.arts.length}`),e=>menu(e.currentTarget,s.arts.map(a=>['art',a.title||a.url.split('/').pop().slice(0,8),()=>openArt(a.url)])))]:[]),
    t('trash',L('Sil','Delete'),()=>ask([sess(p)]),{className:'ic del',disabled:lk}),
    ...(multi?[el('span',{className:'sep'}),t('left',L('Sola taşı','Move left'),()=>move(p.id,'left')),t('right',L('Sağa taşı','Move right'),()=>move(p.id,'right')),t('up',L('Yukarı taşı','Move up'),()=>move(p.id,'top')),t('down',L('Aşağı taşı','Move down'),()=>move(p.id,'bottom'))]:[]));
}
// Redraws a pane only where something changed, so that reading in one is not disturbed by work in another.
function fresh(p,open){
  if(p.fid&&!foldr(p)||p.sid&&!sess(p))return;
  headOf(p);const s=p.sid&&sess(p),sig=JSON.stringify(s?[s.key,s.sig,s.det,notes.get(s.id),tr]:p.fid?[foldr(p),H.limit,set.start,set.model,set.effort,tr,[...S.values()].filter(s=>info(s.id).folder===p.fid).map(s=>[s.key,title(s),info(s.id)])]:[tr]);
  if(s)composer(p);if(open||p.sig!==sig||s&&p.chat!==chats.get(s.id)){if(!open&&p.fid&&/^(INPUT|SELECT)$/.test(document.activeElement.tagName)&&p.msgs.contains(document.activeElement)){p.sig='';return}p.sig=sig;read(p,open)}
}
function read(p,open){
  const s=p.sid&&sess(p),box=p.msgs;
  if(!s){const t=box.scrollTop;box.replaceChildren(p.fid?folderPage(foldr(p)):p.id==='home'?home():blank());box.scrollTop=open?0:t;if(p.fid)feed(p);return}
  const c=chats.get(s.id),keep=box.scrollTop,end=box.clientHeight&&box.end,src={id:s.fork||s.id,proj:s.proj};p.chat=c;if(s.det!==s.sig&&!c)detail(s);
  // While a turn runs, its own box shows it; what the file already holds of it is left out.
  const all=c?s.msgs.filter(m=>!m.ts||m.ts<c.ts):s.msgs,q=Q(),hits=q?all.filter(m=>fold(m.t).includes(q)):[],f=!!(q&&p.only&&hits.length&&!c),A=f?hits:all,from=Math.max(0,A.length-p.shown),out=[];p.hits=f;
  if(hits.length)out.push(el('p',{className:'row small'},L(`${hits.length} mesaj eşleşiyor.`,`${hits.length} messages match.`),B(p.only?L('Tüm konuşmayı göster','Show the whole conversation'):L('Yalnız eşleşenleri göster','Show matches only'),()=>{p.only=!p.only;read(p)})));
  if(from)out.push(el('p',{},B(L(`Önceki ${Math.min(from,100)} mesajı göster`,`Show ${Math.min(from,100)} earlier messages`),()=>{const h=box.scrollHeight-box.scrollTop;p.shown+=100;read(p);box.scrollTop=box.scrollHeight-h})));
  for(const m of A.slice(from)){
    if(m.r==='k'){if(!f)out.push(cutLine(m));continue}
    if(m.r==='s'||m.r==='c'){out.push(el('details',{className:'m',open:f||m.r==='c'},el('summary',{textContent:m.r==='s'?L('Bağlam özeti (otomatik)','Context summary (automatic)'):WHO().c}),m.r==='s'?md(m.t):el('pre',{textContent:m.t})));continue}
    if(m.r==='p'){out.push(fromPeer(m));continue}
    out.push(el('article',{className:'m '+m.r},head(m.r,m.ts,m.k&&(!m.b||f)&&tools(m.k)?' · '+tools(m.k):''),...(m.b&&!f?blocks(m.b,src):[m.t?(m.r==='u'?plain(m.t):md(m.t)):null])));
  }
  if(!all.length&&!c)out.push(el('p',{className:'empty',textContent:s.draft?L('İlk mesajını yaz. Claude şu klasörde çalışacak: ','Write your first message. Claude will work in: ')+cwdOf(s):L('Bu oturumda hiç mesaj yok.','This session has no messages.')}));
  if(c)out.push(c.box);
  if(notes.has(s.id))out.push(el('p',{className:'err',textContent:notes.get(s.id)}));
  box.replaceChildren(...out);box.scrollTop=open||end&&!p.hits?(f?0:box.scrollHeight):keep;mark();
}

// ---- chat ----
function composer(p){
  const s=sess(p);if(!s)return;const c=chats.get(s.id),busy=!!c,lv=live.has(s.id),i=info(s.id),lost=missing.has(cwdOf(s))&&!lv,f=folderOf(s.id),sig=JSON.stringify([i.mode,i.model,i.effort,inherit(s.id),baseOf('model',f),baseOf('effort',f),busy,tr]);p.box.hidden=lv||lost;
  const ls=[lv,lost,cwdOf(s),tr].join();if(p.ls!==ls){p.ls=ls;p.lock.replaceChildren(...(lv?[L('Bu oturum şu an bir terminalde açık. Orada kapatınca buradan yazabilirsin.','This session is open in a terminal. Once it is closed there, you can write here.')]:lost?[el('span',{className:'grow',textContent:L('Proje klasörü yerinde yok: ','The project folder is not there: ')+cwdOf(s)}),B(L('Yeni yerini göster','Show where it is now'),()=>relocate(sess(p)),{className:'main'})]:[]))}
  const on=busy||!!p.sending;p.txt.placeholder=on?L('Claude çalışıyor. Enter sıraya ekler, Ctrl+Enter şimdi gönderir.','Claude is working. Enter adds to the queue, Ctrl+Enter sends now.'):L('Bu oturuma mesaj yaz','Write a message to this session');p.txt.setAttribute('aria-label',L('Bu oturuma mesaj yaz','Write a message to this session'));
  p.hint.textContent=on?L('Şimdi göndermek için Ctrl+Enter','Ctrl+Enter to send now'):L('Enter gönderir, Shift+Enter satır ekler','Enter sends, Shift+Enter adds a line');p.send.textContent=on?L('Sıraya ekle','Queue'):L('Gönder','Send');
  if(on)p.send.dataset.tip=L('Cevap bitince gönderilir. Şimdi göndermek için Ctrl+Enter.','Sent when the reply is done. Ctrl+Enter to send now.');else delete p.send.dataset.tip;p.clip.dataset.tip=L('Dosya ya da resim ekle','Add files or pictures');p.clip.setAttribute('aria-label',p.clip.dataset.tip);waits(p,s);chips(p);p.stop.textContent=L('Durdur','Stop');
  p.ctx.hidden=!s.tok;if(s.tok){p.ctx.textContent=L(`Bağlam %${Math.round(100*s.tok/room(s))}`,`Context ${Math.round(100*s.tok/room(s))}%`);p.ctx.dataset.tip=ctxText(s)+(s.model?' · '+s.model:'')}
  p.el.dataset.b=on?1:'';p.stop.hidden=!busy;
  if(p.ms!==sig){p.ms=sig;const e=modeSelect(i.mode,inherit(s.id),v=>link({do:'chat-set',sid:s.id,mode:v})),md=i.model||f?.model||set.model,ef=i.effort||f?.effort||set.effort;e.disabled=busy;
    const b=B([optName('model',md)||L('Model','Model'),optName('effort',ef)].filter(Boolean).join(' · '),()=>menu(b,[...['model','effort'].map(k=>el('label',{className:'mo'},LBL(k),optSelect(k,info(s.id)[k],baseOf(k,folderOf(s.id)),v=>chatSet(s,{[k]:v}))))]),{className:'mdl',disabled:busy});b.dataset.tip=L('Model ve düşünme düzeyi','Model and thinking effort');b.setAttribute('aria-haspopup','menu');p.mode.replaceChildren(e,b)}
}
const near=p=>p.msgs.scrollHeight-p.msgs.scrollTop-p.msgs.clientHeight<120;
const fromPeer=m=>el('article',{className:'m p'},el('header',{},el('b',{textContent:m.from}),' '+(m.kind==='reply'?L('cevap verdi','answered'):L('bu sohbetten istedi','asked this chat'))+(m.ts?' · '+day(m.ts):'')),md(m.t));
// While Claude works, a message waits for the end of the reply; with `now` Claude sees it after the step it is at.
async function send(p,now){
  const s=sess(p),text=p.txt.value.trim(),pics=atts.get(p.sid)||[];if(!s||p.box.hidden)return;
  if(p.adding)return toast(L('Dosyalar ekleniyor. Birazdan tekrar dene.','The files are being added. Try again in a moment.'));
  if(!text&&!pics.length){const x=now&&nextOf(s.id).find(x=>!x.now);if(x)nextDo(p,x,x.held?'send':'now');return}
  const busy=chats.has(s.id)||p.sending;if(!busy){askNotes();p.sending=true}notes.delete(s.id);
  const free=()=>{if(!busy&&p.sending){p.sending=false;composer(p)}}; // normally the start of the turn does this
  p.txt.value='';p.hist=null;drafts.delete(s.id);atts.delete(s.id);if(text)wrote.set(s.id,[...(wrote.get(s.id)||[]),text]);composer(p);
  try{await api('chat',{...ref(s),text,now:!!now,images:pics.map(({type,data})=>({type,data}))});if(!busy){p.only=false;setTimeout(free,5000)}}
  catch(e){free();fill(p,text,pics);notes.set(s.id,say(e));if(/^(LIVE|NOFILE)$/.test(e.message))rescan();fresh(P.get(p.id)||p,true)}
}
// Puts a text back into the box, in front of what was typed meanwhile.
function fill(p,text,pics=[]){
  const q=P.get(p.id),old=q?q.txt.value:drafts.get(p.sid)||'',v=text+(text&&old?'\n':'')+old;if(pics.length)atts.set(p.sid,[...pics,...(atts.get(p.sid)||[])]);
  if(q){q.txt.value=v;composer(q)}else drafts.set(p.sid,v);
}
const atts=new Map(),wrote=new Map(),nextOf=id=>(H.next||[]).filter(x=>x.sid===id); // pictures that go with the next message; what was sent from this page
function nextDo(p,x,what){
  return api('next',{do:what,id:p.sid,qid:x.qid},m=>{if(what==='take'){fill(p,m.text,m.images.map(i=>({...i,name:''})));P.get(p.id)?.txt.focus()}}).then(()=>{if(what==='now'&&x.text.startsWith('/'))toast(L('Komutlar iş sürerken iletilemez. Cevap bitince gidecek.','Commands cannot be sent while Claude works. It goes when the reply is done.'))}).catch(e=>toast(say(e)));
}
// The messages that wait above the box.
function waits(p,s){
  const A=nextOf(s.id),sig=JSON.stringify([A,tr]);if(p.ws===sig)return;p.ws=sig;p.wait.hidden=!A.length;
  p.wait.replaceChildren(...A.map(x=>{
    const what=x.now?L('Gönderildi. Claude bu adımı bitirince görecek.','Sent. Claude sees it when this step is done.'):x.held?x.err?say(new Error(x.err)):L('Bekliyor. Cevap yarıda kaldığı için gönderilmedi.','Waiting. Not sent, because the reply did not finish.'):L('Sırada. Cevap bitince gönderilecek.','In line. Sent when the reply is done.');
    return el('div',{className:'wi'},el('div',{className:'grow'},el('div',{className:'wt',textContent:(x.text||'')+(x.n?(x.text?' · ':'')+L(`${x.n} resim`,`${x.n} ${x.n>1?'pictures':'picture'}`):'')}),el('div',{className:'small',textContent:what})),
      x.now?null:B(x.held?L('Gönder','Send'):L('Şimdi gönder','Send now'),()=>nextDo(p,x,x.held?'send':'now')),IB('pen',L('Kutuya geri al','Back into the box'),()=>nextDo(p,x,'take')),IB('close',L('Vazgeç, gönderme','Do not send'),()=>nextDo(p,x,'del')));
  }));
}
function chips(p){
  const A=atts.get(p.sid)||[];p.att.hidden=!A.length&&!p.adding;
  p.att.replaceChildren(...A.map(a=>{const t=L('Resmi çıkar: ','Remove the picture: ')+(a.name||''),b=el('span',{className:'pic'},el('img',{src:`data:${a.type};base64,${a.data}`,alt:a.name||L('Resim','Picture')}),IB('close',t,()=>{
    atts.set(p.sid,A.filter(x=>x!==a));if(!atts.get(p.sid).length)atts.delete(p.sid);if(a.path)p.txt.value=p.txt.value.replace(quote(a.path),'').replace(/ {2,}/g,' ');hint();chips(p);p.txt.focus()}));return b}),
    ...(p.adding?[el('span',{className:'small',textContent:L('Dosyalar ekleniyor…','Adding the files…')})]:[]));
}
const quote=f=>/\s/.test(f)?`"${f}"`:f;
// A picture is sent along with the message, so it is made no larger than Claude can use.
async function picture(f){
  if(!/^image\//.test(f.type))return null;let b;try{b=await createImageBitmap(f)}catch{return null}
  const read=x=>new Promise((ok,no)=>{const r=new FileReader;r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(x)}),k=Math.min(1,2000/Math.max(b.width,b.height));
  if(k===1&&f.size<3e6&&/^image\/(png|jpeg|gif|webp)$/.test(f.type))return{type:f.type,data:await read(f)};
  const v=el('canvas',{width:Math.max(1,Math.round(b.width*k)),height:Math.max(1,Math.round(b.height*k))}),c=v.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(b,0,0,v.width,v.height);
  for(const [t,q] of [['image/png'],['image/jpeg',.9],['image/jpeg',.7]]){if(t==='image/jpeg'){c.globalCompositeOperation='destination-over';c.fillStyle='#fff';c.fillRect(0,0,v.width,v.height)}const x=await new Promise(ok=>v.toBlob(ok,t,q));if(x&&x.size<3e6)return{type:t,data:await read(x)}}return null;
}
// items: [{f: File, dir}]. The path of each file goes into the text; pictures also go along with the message.
async function attach(p,items,pasted){
  const s=sess(p);if(!s||!items.length)return;p.adding=(p.adding||0)+1;chips(p);const bad=[];
  try{
    let paths=[];await api('locate',{id:s.id,cwd:cwdOf(s),files:items.map(({f,dir})=>({name:f.name,size:f.size,mtime:f.lastModified,dir:!!dir}))},m=>paths=m.paths);
    for(const [i,{f,dir}] of items.entries()){
      let path=paths[i];
      if(dir){if(!path)bad.push(f.name+': '+L('klasörün yeri bulunamadı, yolunu elle yaz','its place was not found, type its path'));}
      const pic=dir?null:await picture(f);
      // A picture from the clipboard is no file. Anything else that was not found is copied into the folder of the app.
      if(!path&&!dir&&!(pasted&&pic))try{const r=await fetch(`/upload?id=${s.id}&name=${encodeURIComponent(f.name)}`,{method:'POST',headers:{'x-token':TOKEN},body:f});if(!r.ok)throw new Error(await r.text());path=(await r.json()).path}catch(e){bad.push(f.name+': '+(ERR[e.message]?say(e):L(...ERR.COPY)))}
      if(pic){if((atts.get(p.sid)||[]).length<20)atts.set(p.sid,[...(atts.get(p.sid)||[]),{...pic,name:f.name,path}]);else bad.push(f.name+': '+L('bir mesaja en çok 20 resim','at most 20 pictures in a message'))}
      if(path){const q=P.get(p.id);if(q){const t=q.txt,a=t.selectionStart,v=t.value;t.setRangeText((a&&!/\s/.test(v[a-1])?' ':'')+quote(path)+' ',a,t.selectionEnd,'end')}else drafts.set(p.sid,(drafts.get(p.sid)||'')+quote(path)+' ')}
    }
  }catch(e){bad.push(say(e))}
  p.adding--;const q=P.get(p.id);if(q){if(q!==p)q.adding=0;chips(q);q.txt.focus()}if(bad.length)toast(bad.join('\n'),12000);
}
// Files dragged in from outside. Without this the browser would leave the page and open the file.
{const files=e=>!drag&&e.dataTransfer?.types.includes('Files'),at=e=>{const x=e.target.closest?.('.pane'),p=x&&P.get(x.dataset.id);return p?.sid&&!p.box.hidden&&!$('dlg').open&&!$('tour').open?p:null};let lit=null;const light=p=>{if(lit===p)return;lit?.el.classList.remove('filed');lit=p;p?.el.classList.add('filed')};
addEventListener('dragover',e=>{if(!files(e))return;e.preventDefault();const p=at(e);e.dataTransfer.dropEffect=p?'copy':'none';light(p)});addEventListener('dragleave',e=>{if(!e.relatedTarget)light(null)});
addEventListener('drop',e=>{if(!files(e))return;e.preventDefault();light(null);const p=at(e);if(p){activate(p.id);attach(p,[...e.dataTransfer.items].filter(i=>i.kind==='file').map(i=>({f:i.getAsFile(),dir:!!i.webkitGetAsEntry?.()?.isDirectory})).filter(x=>x.f))}})}
// The arrow keys go through the user's own earlier messages of this chat, as in the terminal.
function recall(p,e){
  const up=e.key==='ArrowUp';if(!up&&e.key!=='ArrowDown'||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing)return;
  const t=p.txt,h=p.hist,at=t.selectionStart,put=v=>{t.value=v;t.setSelectionRange(v.length,v.length);t.scrollTop=1e6};
  if(h&&t.value===h.list[h.i]&&(at===t.value.length||!at)){e.preventDefault();const i=h.i+(up?1:-1);if(i<0){p.hist=null;put(h.draft)}else if(i<h.list.length){h.i=i;put(h.list[i])}return}
  if(!up||at!==t.selectionEnd||t.value.slice(0,at).includes('\n'))return;
  const go=()=>{const s=sess(p),list=s?[...new Set([...s.msgs.filter(m=>m.r==='u').map(m=>m.t.replace(/\n?\[image\]$/,'').trim()),...(wrote.get(s.id)||[])].filter(Boolean).reverse())]:[];if(!list.length)return;p.hist={list,i:0,draft:t.value};put(list[0])};
  if(!at){e.preventDefault();go()}else{const v=t.value;setTimeout(()=>{if(t.value===v&&t.selectionStart===at)go()})} // first to the line above, if a long line is wrapped
}

// ---- telling the user ----
// Notifications of the system. The app explains first; only then does the browser ask its own, less clear question.
const noteState=()=>'Notification'in window?Notification.permission:'none',mayNote=()=>set.perm!=='off'&&noteState()==='granted';
function allowNotes(){
  set.perm='on';save();const k=noteState(),later=L('Tarayıcı izin vermedi. Uygulamayı kapatıp yeniden açınca izin verilmiş olacak.','The browser did not allow it. Close the app and open it again; then it will be allowed.');
  if(k==='granted')return Promise.resolve();if(k!=='default'){toast(later,9000);return Promise.resolve()}
  toast(L(`Tarayıcı şimdi "${location.origin} bildirimleri göster" diye soracak. Bu adres bu uygulamanın kendisi. "İzin ver"e bas.`,`The browser now asks whether ${location.origin} may show notifications. That address is this app itself. Choose "Allow".`),30000);
  return Notification.requestPermission().then(r=>r==='granted'?toast(L('Bildirimler açık. Ayarlar\'dan kapatabilirsin.','Notifications are on. You can turn them off in the settings.')):toast(later,9000)).catch(()=>{});
}
function askNotes(){
  if(!(set.notify||set.doneNotify)||set.perm||noteState()!=='default')return;
  toast(el('span',{textContent:L('Claude işini bitirince ya da iznini isteyince, başka bir programdayken de Windows bildirimi göstereyim mi?','When Claude is done or needs your permission, shall I show a system notification, also while you use another program?').replace('Windows ',/^Win/.test(navigator.platform)?'Windows ':'')}),60000,B(L('Evet, göster','Yes, show them'),allowNotes),B(L('Hayır','No'),()=>{set.perm='off';save();toast(L('Tamam. İstersen Ayarlar\'daki Haber verme bölümünden açarsın.','All right. You can turn them on under Notices in the settings.'))}));
}
let audio;function beep(){
  try{audio||=new AudioContext();audio.resume();const t=audio.currentTime+.02;for(const [i,f] of [[0,660],[1,880]]){const o=audio.createOscillator(),g=audio.createGain(),a=t+i*.16;o.frequency.value=f;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.12,a+.02);g.gain.exponentialRampToValueAtTime(.001,a+.3);o.connect(g).connect(audio.destination);o.start(a);o.stop(a+.32)}}catch{}
}
function tell(id,what,kind){
  if(kind==='done'?set.doneSound:set.sound)beep();if(!(kind==='done'?set.doneNotify:set.notify))return;const open=()=>{window.focus();$('toast').hidden=true;openPane('c:'+id,{beside:true})};
  if(mayNote()){try{const n=new Notification(nameOf(id),{body:what,tag:id,icon:FAV.href,silent:true});n.onclick=()=>{n.close();open()};return}catch{}}
  toast(el('span',{textContent:nameOf(id)+': '+what}),20000,B(L('Göster','Show'),open));$('toast').dataset.chat=id;
}
const rescan=async()=>{while(scanning)await scanning;await scan()};
const stick=(c,f)=>{const p=P.get('c:'+c.sid),n=p&&near(p);f();if(n)p.msgs.scrollTop=p.msgs.scrollHeight};
const paint=c=>{c.raf=0;if(c.part)stick(c,()=>{const e=md(c.raw);c.part.replaceWith(e);c.part=e})};
// One event of a running turn. Turns that another chat started arrive the same way as the user's own.
function turn(m,replay){
  const id=m.sid,p=P.get('c:'+id);let c=chats.get(id);const upd=()=>{draw();if(p)headOf(p);if(mini.includes('c:'+id))layout()};
  if(m.t==='start'){
    let s0;    const body=el('div'),tl=el('div',{className:'tools',textContent:L('Claude düşünüyor…','Claude is thinking…')});s0=byId(id);
    c={sid:id,body,tl,raw:'',part:null,raf:0,used:{},rows:new Map(),th:null,src:{id,proj:s0?.proj},asks:new Map(),auto:!!m.items,ts:m.ts};
    c.box=el('div',{},...(m.items?m.items.map(x=>fromPeer({from:x.from,kind:x.kind,t:x.text,ts:m.ts})):[el('article',{className:'m u'},head('u',m.ts),plain(m.text))]),el('article',{className:'m a'},head('a',m.ts),body,tl));
    chats.set(id,c);unread.delete(id);const s=byId(id);if(s)sel.delete(s.key);notes.delete(id);upd();flow();if(p){p.sending=false;fresh(p,true)}return;
  }
  if(!c)return;
  const add=e=>stick(c,()=>c.body.append(e));
  if(m.t==='p'){c.th=null;if(c.raf){cancelAnimationFrame(c.raf);paint(c)}c.raw='';if(!Object.keys(c.used).length)c.tl.textContent='';c.part=el('div',{className:'t'});c.body.append(c.part)}
  else if(m.t==='d'){c.raw+=m.x;c.raf||=requestAnimationFrame(()=>paint(c))}
  else if(m.t==='h'){if(!c.th||c.th.txt){c.th={txt:'',e:thinkRow('')};add(c.th.e)}}
  else if(m.t==='hx'){if(!c.th)return;c.th.txt+=m.x;if(c.th.e.tagName!=='DETAILS'){const e=thinkRow(c.th.txt);c.th.e.replaceWith(e);c.th.e=e}else{c.th.e.querySelector('.tb').textContent=c.th.txt;c.th.e.querySelector('summary span').textContent=c.th.txt.trim().split('\n')[0].slice(0,140)}}
  else if(m.t==='sub'){const r=c.rows.get(m.id);if(r){r.x.subs=(r.x.subs||0)+1;r.upd()}}
  else if(m.t==='res'){const r=c.rows.get(m.id);if(r){Object.assign(r.x,{out:m.out,err:m.err,patch:m.patch,url:m.url,busy:false},m.cut?{cut:true}:{});stick(c,r.upd)}}
  else if(m.t==='took'){ // a message of the user that Claude has just read; what follows belongs under it
    if(c.raf){cancelAnimationFrame(c.raf);paint(c)}c.raw='';c.part=c.th=null;c.body=el('div');stick(c,()=>c.box.append(el('article',{className:'m u'},head('u',m.ts),plain(m.text)),el('article',{className:'m a'},head('a',m.ts),c.body,c.tl)));
  }
  else if(m.t==='compact')add(cutLine(m));
  else if(m.t==='tool'){c.th=null;if(m.id){const r=toolRow({id:m.id,name:m.name,input:m.input,busy:true},c.src);c.rows.set(m.id,r);add(r)}c.used[m.name]=(c.used[m.name]||0)+1;stick(c,()=>c.tl.textContent=L('Çalışıyor: ','Working: ')+tools(c.used))}
  else if(m.t==='ask'){const e=question({id},m);e.tool=m.tool;c.asks.set(m.rid,e);stick(c,()=>c.box.append(e));upd();if(!replay&&!watching(id))tell(id,m.tool==='AskUserQuestion'?L('Claude sana bir soru soruyor.','Claude has a question for you.'):L('Claude senden izin bekliyor.','Claude is waiting for your permission.'));else if(p)e.querySelector('button.main')?.scrollIntoView({block:'nearest'})}
  else if(m.t==='noauto')c.box.append(el('p',{className:'small',textContent:L('Auto bu hesapta ya da modelde kullanılamıyor. Bu yüzden Claude her işlemde sana sorar.','Auto is not available for this account or model, so Claude asks you about every action.')}))
  else if(m.t==='unask'){if($('toast').dataset.chat===id)$('toast').hidden=true;const e=c.asks.get(m.rid);c.asks.delete(m.rid);if(m.allow===undefined)e?.remove();else e?.replaceChildren(el('div',{className:'small',textContent:(m.allow?L('İzin verildi: ','Allowed: '):L('Reddedildi: ','Denied: '))+(e.tool==='AskUserQuestion'?L('soru','question'):e.tool)}));upd()}
  else if(m.t==='done'){
    c.over=true;c.tl.textContent=tools(c.used);if(!watching(id))unread.add(id);upd();flow();
    if(c.raf){cancelAnimationFrame(c.raf);paint(c)}
    const er=m.err?say(m.err):m.stopped?L('Cevap durduruldu.','The reply was stopped.'):'';if(er)notes.set(id,er);
    for(const r of c.rows.values())if(r.x.busy){r.x.busy=false;r.upd()}
    rescan().then(()=>P.has('c:'+id)&&detail(byId(id))).then(()=>{if(chats.get(id)!==c)return;const p=P.get('c:'+id),n=p&&near(p);chats.delete(id);upd();flow();if(p){fresh(p,n);composer(p);if(!c.auto&&act===p.id&&document.activeElement===document.body)p.txt.focus()}});
  }
}
let first=true;const rings=[];
function events(){
  const es=new EventSource('/events?t='+encodeURIComponent(TOKEN));
  es.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.t==='hello'&&m.version!==BOOT.version)reborn(m.version);
    else if(m.t==='upd')upState(m);
    else if(m.t==='icon')FAV.href=`/icon.png?t=${TOKEN}&v=${m.v}`;
    else if(m.t==='hello'){upState(m.upd);chats.clear();plans=m.plan||[];for(const r of m.runs)for(const x of r.log)turn({sid:r.sid,...x},true);hub(m.state);if(!first)rescan();first=false}
    else if(m.t==='hub')hub(m.state);
    else if(m.t==='plan'){plans=m.items;flow();attention();if($('dlg').open&&$('dlg').dataset.k==='plan')planList()}
    else if(m.t==='over'){if(!watching(m.sid))tell(m.sid,m.err?L('Bir hatayla durdu.','It stopped with an error.'):L('İş bitti.','The work is done.'),'done')}
    else if(m.t==='remind'){rings.push(m.item);flow();if(set.sound)beep();const x=m.item;if(closed)toast(L('Hatırlatma: ','Reminder: ')+x.text,20000);
      if(set.notify&&mayNote())try{const n=new Notification(L('Hatırlatma','Reminder'),{body:x.text,tag:x.id,icon:FAV.href,silent:true});n.onclick=()=>{n.close();window.focus();if(x.sid)openPane('c:'+x.sid,{beside:true})}}catch{}}
    else if(m.t==='missed'){if(set.sound)beep();toast(L('Görev çalışmadı: ','A task did not run: ')+m.item.text.slice(0,100)+(m.e!=='LATE'?' ('+say(m.e)+')':''),12000)}
    else if(m.t==='live'){const n=new Set(m.ids),gone=[...live].some(x=>!n.has(x));live=n;if($('app').hidden)return;if(gone)rescan();else{draw();for(const p of P.values())fresh(p)}}
    else turn(m);
  };
}

// ---- menus and hints ----
// items: [icon, text, action, shortcut, {off, del, on}] or '-' or an element. `at` is a button or a mouse event.
function menu(at,items){
  const m=$('menu'),L2=items.filter(Boolean),it=([n,t,f,k,o={}])=>{const b=el('button',{type:'button',disabled:!!o.off,className:o.del?'del':'',onclick(){m.hidePopover();f()}},icon(n),el('span',{textContent:t}),k?el('kbd',{textContent:k}):null);b.setAttribute('role','menuitem');if(o.on!==undefined)b.setAttribute('aria-pressed',o.on);return b};
  const back=document.activeElement;m.replaceChildren(...L2.map(x=>x==='-'?el('hr'):Array.isArray(x)?it(x):x));hint();if(m.matches(':popover-open'))m.hidePopover();m.showPopover();
  const e=at instanceof Event,r=(e?at.target:at).getBoundingClientRect(),x=e&&(at.clientX||at.clientY)?at.clientX:e?r.left+20:r.right-m.offsetWidth,y=e&&(at.clientX||at.clientY)?at.clientY:Math.min(r.bottom,innerHeight-60);
  m.style.left=Math.max(8,Math.min(x,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.max(8,Math.min(y+2,innerHeight-m.offsetHeight-8))+'px';
  const B2=()=>[...m.querySelectorAll('button:not(:disabled),select')];B2()[0]?.focus({preventScroll:true});
  m.onkeydown=k=>{const d={ArrowDown:1,ArrowUp:-1,Home:'a',End:'z'}[k.key];if(!d||k.target.matches('select'))return;k.preventDefault();const A=B2(),i=A.indexOf(document.activeElement);A[d==='a'?0:d==='z'?A.length-1:(i+d+A.length)%A.length]?.focus()};
  m.ontoggle=k=>{if(k.newState==='closed'&&(document.activeElement===document.body||m.contains(document.activeElement))&&back?.isConnected)back.focus({preventScroll:true})};
}
// The text of an icon appears at once, for the mouse and for the keyboard.
let hintFor=null;function hint(e){
  const t=$('tip');hintFor=e||null;if(!e?.dataset.tip){if(t.matches(':popover-open'))t.hidePopover();return}
  t.textContent=e.dataset.tip;if(t.matches(':popover-open'))t.hidePopover();t.showPopover();const r=e.getBoundingClientRect(),w=t.offsetWidth,h=t.offsetHeight;
  t.style.left=Math.max(6,Math.min(r.left+r.width/2-w/2,innerWidth-w-6))+'px';t.style.top=(r.bottom+h+10<innerHeight?r.bottom+6:r.top-h-6)+'px';
}
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const x=e.target.closest?.('[data-tip]');if(x!==hintFor)hint(x)});
document.addEventListener('focusin',e=>{const x=e.target.closest?.('[data-tip]');hint(x&&x.matches(':focus-visible')?x:null)});
document.addEventListener('pointerdown',()=>hint(),true);document.addEventListener('dragstart',()=>hint(),true);

// ---- what can be done with one chat ----
const EMOJI=[['İş','Work','💼📌📝📋📅📊📈📚🔬🧪🧠💻🔧🤖📁💰'],['Durum','Status','✅⏳🔥⭐❗❓🚧🎯🚀💡🔒👀'],['Konu','Topic','🎓🦷🩺🎨🎬🎵📷🌍🏠🛒🎮🍳'],['Keyif','Fun','🌱🌸🍀☕🐱🦊🐢🦉🌙🌈🎁💙']];
const chatSet=(s,o)=>link({do:'chat-set',sid:s.id,...o});
function swatches(now,f){return el('div',{className:'sws'},...[[null,'Renksiz','No colour'],...COLORS].map(([v,t,e])=>{const b=el('button',{type:'button',className:'sw s2'+(v?'':' no'),onclick(){$('menu').hidePopover();f(v)}});if(v)b.style.background=v;b.dataset.tip=L(t,e);b.setAttribute('aria-label',L('Renk: ','Colour: ')+L(t,e));press(b,(now||null)===v);return b}))}
function chatMenu(s,at){
  const i=info(s.id),lk=locked(s),d=!!s.draft,late=i.until>Date.now();
  menu(at,[['side',L('Yanda aç','Open beside'),()=>openPane('c:'+s.id,{beside:true}),L('Ctrl+tık','Ctrl+click')],['pen',L('Yeniden adlandır','Rename'),()=>rename(s),'',{off:lk}],
    ['pin',i.pin?L('Sabitlemeyi kaldır','Unpin'):L('Üste sabitle','Pin to the top'),()=>chatSet(s,{pin:!i.pin})],['smile',i.emoji?L('Emojiyi değiştir','Change emoji'):L('Emoji ekle','Add an emoji'),()=>emojis(s)],swatches(i.color,v=>chatSet(s,{color:v})),'-',
    ['fork',L('Çatalla (kopyasıyla devam et)','Fork (go on in a copy)'),()=>forkChat(s),'',{off:d}],['clock',late?L('Ertelemeyi kaldır','End the snooze'):L('Ertele','Snooze'),()=>late?chatSet(s,{until:0}):snooze(s)],['bell',L('Hatırlat','Remind me'),()=>planForm('remind',{sid:s.id}),'',{off:d}],['plan',L('Görev zamanla','Schedule a task'),()=>planForm('task',{sid:s.id}),'',{off:d}],'-',
    ['folder',L('Klasöre taşı','Move to folder'),()=>moveTo([s.id])],['term',L('Terminalde devam et','Continue in terminal'),()=>toTerm(s),'',{off:lk}],['check',L('Seç','Select'),()=>{picking=true;sel.add(s.key);draw()},'',{off:lk}],['trash',L('Sil','Delete'),()=>ask([s]),'',{off:lk,del:true}]]);
}
const folderMenu=(f,at)=>menu(at,[['side',L('Klasör sayfasını aç','Open the folder page'),()=>openPane('f:'+f.id,{beside:true})],['add',L('Bu klasörde yeni sohbet','New chat in this folder'),()=>newChat(f.id)],['pen',L('Adını değiştir','Rename'),()=>input(L('Klasörün adı','Folder name'),f.name,name=>link({do:'folder-set',id:f.id,name}))],swatches(f.color,v=>v&&link({do:'folder-set',id:f.id,color:v})),'-',['trash',L('Klasörü kaldır','Remove folder'),()=>unfolder(f),'',{del:true}]]);
const unfolder=f=>dialog(L('Klasör kaldırılsın mı?','Remove this folder?'),[el('p',{textContent:L('Yalnız klasör kalkar. İçindeki oturumlar silinmez, "Klasörsüz" altına geçer.','Only the folder goes. Its sessions are not deleted; they move to "No folder".')})],[B(L('Klasörü kaldır','Remove folder'),()=>{$('dlg').close();link({do:'folder-del',id:f.id})},{className:'del'})]);
function emojis(s){
  const now=info(s.id).emoji,go=e=>{$('dlg').close();chatSet(s,{emoji:e})},own=el('input',{className:'fld own',maxLength:12,placeholder:L('Başka bir emoji','Another emoji'),onkeydown(e){if(e.key==='Enter'){e.preventDefault();if(own.value.trim())go(own.value.trim())}}});own.setAttribute('aria-label',own.placeholder);
  dialog(L('Emoji seç','Choose an emoji'),[...EMOJI.map(([t,e,x])=>el('div',{className:'set emos'},el('b',{textContent:L(t,e)}),el('div',{className:'row'},...[...x].map(c=>press(B(c,()=>go(c),{className:'em1'}),c===now))))),el('div',{className:'row pr'},own,B(L('Ekle','Add'),()=>own.value.trim()&&go(own.value.trim())))],now?[B(L('Emojiyi kaldır','Remove the emoji'),()=>go(null),{className:'del'})]:[]);
}
const toTerm=s=>api('resume',ref(s)).then(()=>toast(L('Terminalde açılıyor.','Opening in the terminal.')),e=>toast(say(e),8000));
// The copy exists only here until its first message; then Claude Code saves it as a session of its own.
function forkChat(s){
  const id=crypto.randomUUID(),key='new/'+id,f=folderOf(s.id);
  S.set(key,{...s,key,id,size:0,name:(title(s).slice(0,180)+L(' (kopya)',' (copy)')),at:Date.now(),draft:true,fork:s.id});
  Promise.resolve(f&&link({do:'move',ids:[id],folder:f.id})).then(()=>{openPane('c:'+id,{beside:true});draw();toast(L('Kopya açıldı. İlk mesajınla ayrı bir oturum olarak kaydedilir; eskisi değişmez.','The copy is open. Your first message saves it as a session of its own; the old one does not change.'),7000)}).catch(()=>{});
}

// ---- time: snooze, reminders, scheduled tasks ----
const pad=n=>String(n).padStart(2,'0'),local=t=>{const d=new Date(t);return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`};
const at=(days,h)=>{const d=new Date();d.setDate(d.getDate()+days);d.setHours(h,0,0,0);return+d};
const SOON=()=>[[L('1 saat sonra','In 1 hour'),Date.now()+36e5],...(new Date().getHours()<18?[[L('Bu akşam 19:00','This evening, 19:00'),at(0,19)]]:[]),[L('Yarın 09:00','Tomorrow, 09:00'),at(1,9)],[L('Pazartesi 09:00','Monday, 09:00'),at((8-new Date().getDay())%7||7,9)]];
function when(t,f){
  const i=el('input',{type:'datetime-local',className:'fld',value:local(t),min:local(Date.now())});i.setAttribute('aria-label',L('Tarih ve saat','Date and time'));
  return{e:el('div',{className:'pick'},el('div',{className:'row'},...SOON().map(([n,v])=>B(n,()=>{i.value=local(v);f?.(v)}))),i),get:()=>+new Date(i.value)||0};
}
function snooze(s){
  const go=t=>{if(!(t>Date.now()))return toast(L(...ERR.BADTIME));$('dlg').close();chatSet(s,{until:t}).then(()=>{closePane('c:'+s.id);toast(L('Ertelendi: ','Snoozed until ')+day(t))})},w=when(Date.now()+36e5,go);
  dialog(L('Ne zamana ertelensin?','Snooze until when?'),[el('p',{className:'small',textContent:L('Sohbet o zamana kadar listenin altında bekler. Senden izin isterse hemen geri gelir.','Until then the chat waits at the bottom of the list. If it needs you, it comes back at once.')}),w.e],[B(L('Ertele','Snooze'),()=>go(w.get()),{className:'main'})]);
}
const REPS=()=>[['once',L('Bir kez','Once')],['day',L('Her gün','Every day')],['work',L('Hafta içi her gün','Every weekday')],['week',L('Her hafta','Every week')]];
const pick1=(o,v,label)=>{const e=el('select',{className:'fld'},...o.map(([k,t])=>el('option',{value:k,textContent:t})));e.value=v??'';e.setAttribute('aria-label',label);return e};
function planForm(kind,x={}){
  const task=kind==='task',t=el('textarea',{className:'txt',rows:task?4:2,value:x.text||'',placeholder:task?L('Claude ne yapsın?','What should Claude do?'):L('Ne hatırlatayım?','What should I remind you of?')});t.setAttribute('aria-label',t.placeholder);
  const w=when(x.at&&x.at>Date.now()?x.at:at(1,9)),rep=pick1(REPS(),x.rep||'once',L('Tekrar','Repeat')),all=[...S.values()].filter(s=>!s.draft).sort((a,b)=>b.at-a.at);
  const to=pick1([['',task?L('Her seferinde yeni sohbet','A new chat every time'):L('Sohbete bağlı değil','No chat')],...all.map(s=>[s.id,title(s)])],x.sid,L('Hangi sohbet?','Which chat?')),fp=task&&folderPick(x.cwd),fold=task&&set1(L('Yeni sohbet hangi klasörde çalışsın?','Which folder should the new chat work in?'),...fp.els),mo=task&&modeSelect(x.mode,L('Sohbetin ya da genel ayarın izni','The chat\'s own or the general permission'),()=>{});
  const upd=()=>{if(task)fold.hidden=!!to.value};to.onchange=upd;upd();
  dialog(task?L('Zamanlanmış görev','Scheduled task'):L('Hatırlatıcı','Reminder'),[t,set1(L('Ne zaman?','When?'),w.e),set1(L('Tekrar','Repeat'),rep),set1(L('Sohbet','Chat'),to),...(task?[fold,set1(L('İzin','Permission'),mo),el('p',{className:'small',textContent:L('Saati gelince mesaj kendiliğinden gider ve Claude kotandan harcar. Uygulama kapalıyken de çalışır. İzin gerekirse sana haber verilir ve sohbet bekler.','When it is due, the message is sent by itself and uses your Claude plan. It also works while the app is closed. If permission is needed, you are told and the chat waits.')})]:[])],
    [B(L('Kaydet','Save'),async()=>{if(task&&!to.value&&!await fp.ok())return;try{await api('plan',{do:'set',id:x.id,kind,text:t.value,at:w.get(),rep:rep.value,sid:to.value||null,cwd:task&&!to.value?fp.path.value:null,mode:mo?.value||null});$('dlg').close();toast(L('Kaydedildi: ','Saved: ')+day(w.get()))}catch(e){toast(say(e))}},{className:'main'})]);
  t.focus();
}
const set1=(h,...c)=>el('div',{className:'set'},el('b',{textContent:h}),...c);
function planList(){
  const row=x=>el('div',{className:'pl'},el('div',{className:'grow'},el('b',{textContent:x.text.slice(0,120)}),el('div',{className:'small',textContent:[x.kind==='task'?L('Görev','Task'):L('Hatırlatıcı','Reminder'),x.at?day(x.at):L('zamanı geçti','past'),REPS().find(r=>r[0]===x.rep)[1],x.sid?nameOf(x.sid):x.cwd?L('yeni sohbet','new chat'):''].filter(Boolean).join(' · ')})),
    ...(x.kind==='task'?[IB('play',L('Şimdi çalıştır','Run now'),()=>api('plan',{do:'run',id:x.id}).then(()=>toast(L('Görev başladı.','The task has started.')),e=>toast(say(e))))]:[]),IB('pen',L('Düzenle','Edit'),()=>planForm(x.kind,x)),IB('trash',L('Sil','Delete'),()=>api('plan',{do:'del',id:x.id}).catch(e=>toast(say(e)))));
  const A=[...plans].sort((a,b)=>(a.at||1)-(b.at||1));
  dialog(L('Hatırlatıcılar ve görevler','Reminders and tasks'),[el('div',{className:'pls'},...(A.length?A.map(row):[el('p',{className:'small',textContent:L('Henüz yok. Hatırlatıcı yalnız sana haber verir. Görev, saati gelince Claude\'a mesaj gönderir.','None yet. A reminder only tells you something. A task sends a message to Claude when it is due.')})]))],[B(L('Yeni hatırlatıcı','New reminder'),()=>planForm('remind')),B(L('Yeni görev','New task'),()=>planForm('task'))],L('Kapat','Close'));$('dlg').dataset.k='plan';
}
setInterval(()=>{for(const [id,c] of Object.entries(H.chats))if(c.until&&c.until<=Date.now()){c.until=0;const s=byId(id);if(s){unread.add(id);draw();chatSet(s,{until:0})}}},5000);

// ---- what a terminal shows: tool calls, results, changed lines, thinking, sub-agents ----
const VERB={Bash:['Komut','Command'],PowerShell:['Komut','Command'],Read:['Okudu','Read'],Edit:['Değiştirdi','Edited'],MultiEdit:['Değiştirdi','Edited'],NotebookEdit:['Değiştirdi','Edited'],Write:['Yazdı','Wrote'],Grep:['Aradı','Searched'],Glob:['Dosya aradı','Looked for files'],WebFetch:['Sayfa okudu','Read a page'],WebSearch:['Web\'de aradı','Searched the web'],Agent:['Alt ajan','Sub-agent'],Task:['Alt ajan','Sub-agent'],TodoWrite:['Yapılacaklar','To-do list'],Skill:['Skill','Skill']};
const verb=n=>VERB[n]?L(...VERB[n]):n.replace(/^mcp__(.+?)__(.+)$/,(_,a,b)=>`${b} (${a.replace(/^claude_ai_/,'').replace(/_/g,' ')})`);
const tail=p=>String(p).split(/[\\/]/).slice(-2).join('/');
const gist=x=>{const i=x.input||{},v=/^(Bash|PowerShell|Agent|Task)$/.test(x.name)&&i.description||i.command||(i.file_path||i.notebook_path)&&tail(i.file_path||i.notebook_path)||i.pattern||i.query||i.url||i.skill||i.title||i.description||Object.values(i).find(v=>typeof v==='string')||'';return String(v).trim().split('\n')[0].slice(0,160)};
function lines(x){
  const i=x.input||{},out=[];
  if(x.patch?.length)for(const h of x.patch){out.push(['@',L('satır ','line ')+h.at]);for(const l of h.lines)out.push([l[0]==='+'||l[0]==='-'?l[0]:' ',l.slice(1)])}
  else for(const e of i.edits||[i]){
    if(typeof e.old_string==='string'){const a=e.old_string.split('\n'),b=String(e.new_string??'').split('\n');let s=0,t=0;while(s<a.length&&s<b.length&&a[s]===b[s])s++;while(t<a.length-s&&t<b.length-s&&a.at(-1-t)===b.at(-1-t))t++;
      out.push(...a.slice(Math.max(0,s-3),s).map(l=>[' ',l]),...a.slice(s,a.length-t).map(l=>['-',l]),...b.slice(s,b.length-t).map(l=>['+',l]),...a.slice(a.length-t,a.length-t+3).map(l=>[' ',l]))}
    else for(const l of String(e.content??e.new_source??'').split('\n'))out.push(['+',l]);
  }
  return out;
}
const CHANGES=/^(Edit|MultiEdit|Write|NotebookEdit)$/;
function diff(x){const A=lines(x),M=3000;return el('div',{className:'diff',tabIndex:0},...A.slice(0,M).map(([c,t])=>el('div',{className:{'+':'add','-':'rem','@':'at'}[c]||'',textContent:(c==='@'?'':c+' ')+t})),A.length>M?el('div',{className:'at',textContent:'…'}):null)}
const pre=t=>{const e=el('pre',{tabIndex:0});e.textContent=t;return e};
const openArt=u=>api('artifact',{url:u}).catch(e=>toast(say(e)));
// One tool call as a line that opens. `src` says where the whole text can be read again.
function toolRow(x,src){
  const e=el('details',{className:'tl'}),h=el('summary');e.x=x;e.append(h);let body=null;
  const head2=()=>{const n=CHANGES.test(x.name)?lines(x):[],a=n.filter(l=>l[0]==='+').length,r=n.filter(l=>l[0]==='-').length;e.classList.toggle('bad',!!x.err);h.replaceChildren(el('b',{textContent:verb(x.name)}),' ',el('span',{textContent:gist(x)}),...(a||r?[el('span',{className:'cntd'},el('i',{className:'add',textContent:'+'+a+(x.cut?'…':'')}),el('i',{className:'rem',textContent:'−'+r}))]:[]),...(x.err?[el('em',{textContent:L('hata','error')})]:x.busy?[el('em',{textContent:x.subs?L(`çalışıyor, ${x.subs} işlem`,`working, ${x.subs} steps`):L('çalışıyor','working')})]:[]))};
  const fill=()=>{
    const i=x.input||{},c=[],agent=/^(Agent|Task)$/.test(x.name);
    if(CHANGES.test(x.name))c.push(el('div',{className:'small',textContent:i.file_path||i.notebook_path||''}),diff(x));
    else if(i.command!=null)c.push(pre(i.command));
    else if(agent)c.push(el('div',{className:'small',textContent:[i.subagent_type,x.agent?.desc||i.description].filter(Boolean).join(' · ')}),el('div',{className:'t pw',textContent:i.prompt||''}));
    else if(x.name==='TodoWrite'&&Array.isArray(i.todos))c.push(el('ul',{className:'todo'},...i.todos.map(t=>el('li',{textContent:({completed:'✓ ',in_progress:'▸ '}[t.status]||'○ ')+(t.content||'')}))));
    else if(Object.keys(i).length)c.push(pre(Object.entries(i).map(([k,v])=>k+': '+(typeof v==='string'?v:JSON.stringify(v,null,1))).join('\n')));
    if(x.url)c.push(el('div',{},B(L('Artifact\'i aç','Open the artifact'),()=>openArt(x.url))));
    if(x.agent&&src)c.push(agentRow(x.agent,src));
    if(x.out&&(!CHANGES.test(x.name)||x.err))c.push(el('div',{className:'small',textContent:x.err?L('Hata','Error'):L('Sonuç','Result')}),agent?md(x.out):pre(x.out));
    if(x.cut&&src&&!x.busy){const b=B(L('Tamamını göster','Show all of it'),async()=>{b.disabled=true;try{await api('detail',{...src,only:x.id},m=>{if(m.d){x={...m.d,agent:x.agent,cut:false};e.x=x}});head2();fill()}catch(z){toast(say(z));b.disabled=false}});c.push(el('div',{},b))}
    const n=el('div',{className:'tb'},...c);body?body.replaceWith(n):e.append(n);body=n;
  };
  e.ontoggle=()=>{if(e.open&&!body)fill()};e.upd=()=>{head2();if(body)fill()};head2();return e;
}
function agentRow(a,src){
  const e=el('details',{className:'tl ag'},el('summary',{},el('b',{textContent:L('Ajanın yaptıkları','What the agent did')}),' ',el('span',{textContent:a.type})));let done=false;
  e.ontoggle=()=>{if(!e.open||done)return;done=true;const q={...src,agent:a.id},w=el('div',{className:'tb'},el('p',{className:'small',textContent:L('Okunuyor…','Reading…')}));e.append(w);api('detail',q,m=>w.replaceChildren(...m.d.msgs.filter(x=>x.r==='a'||x.r==='u').map(x=>x.r==='u'?el('div',{className:'t pw small',textContent:x.t}):el('div',{},...blocks(x.b||[],q))))).catch(z=>w.replaceChildren(el('p',{className:'small',textContent:say(z)})))};
  return e;
}
const thinkRow=t=>t?el('details',{className:'tl th'},el('summary',{},el('b',{textContent:L('Düşündü','Thought')}),' ',el('span',{textContent:t.split('\n')[0].slice(0,140)})),el('div',{className:'tb t pw',textContent:t})):el('div',{className:'tl th none',textContent:L('Düşündü','Thought')});
// Texts stay open to read. A longer run of steps between two texts folds into one line.
function blocks(b,src){
  const out=[];let run=[];
  const flush=()=>{const R=run;run=[];if(!R.length)return;const mk=()=>R.map(x=>x.k==='h'?thinkRow(x.t):toolRow({...x},src));if(R.length<5)return out.push(...mk());
    const k={};for(const x of R)if(x.k==='u')k[verb(x.name)]=(k[verb(x.name)]||0)+1;const w=el('div',{className:'tb'}),bad=R.filter(x=>x.err).length;let d=false;
    out.push(el('details',{className:'tl grp',ontoggle(e){if(e.target===e.currentTarget&&!d){d=true;w.append(...mk())}}},el('summary',{},el('b',{textContent:L(`${R.length} işlem`,`${R.length} steps`)}),' ',el('span',{textContent:tools(k)}),bad?el('em',{textContent:L(`${bad} hata`,`${bad} errors`)}):null),w))};
  for(const x of b)if(x.k==='t'){flush();out.push(md(x.t))}else run.push(x);
  flush();return out;
}
const kilo=n=>n>=999500?(n/1e6).toLocaleString(loc,{maximumFractionDigits:1})+L(' milyon','M'):Math.round(n/1000)+L(' bin','k');
const room=s=>set.compact||(s.tok>2e5?1e6:2e5),ctxText=s=>L(`Bağlam: ${kilo(s.tok)} / ${kilo(room(s))} token`,`Context: ${kilo(s.tok)} / ${kilo(room(s))} tokens`);
const cutLine=m=>el('div',{className:'cut'},el('span',{textContent:(m.auto===false?L('Konuşma burada özetlendi','The conversation was summed up here'):L('Konuşma burada kendiliğinden özetlendi','The conversation was summed up here by itself'))+(m.pre?`: ${kilo(m.pre)} → ${kilo(m.post)} token`:'')}));
// The details of a conversation are read when it is opened, not for the whole list.
async function detail(s){
  if(!s||s.det===s.sig||s.loading||(s.draft&&!s.fork))return;s.loading=true;
  try{await api('detail',{id:s.fork||s.id,proj:s.proj},m=>{s.msgs=m.d.msgs;s.arts=m.d.arts;s.det=s.sig})}catch{s.det=s.sig}finally{s.loading=false}
  for(const p of P.values())if(p.sid===s.id&&sess(p)===s){p.hs='';p.sig='';fresh(p)}
}

// ---- keyboard ----
// Alt alone, never Ctrl+Alt: on many keyboards that is AltGr and writes characters.
const cur=f=>()=>{if(act&&P.has(act))f(act)},ARROW={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'top',ArrowDown:'bottom'};
const focusPane=id=>{if(!id)return;if(big)big=id;activate(id);layout();const p=P.get(id);(p.sid&&!p.box.hidden?p.txt:p.msgs).focus({preventScroll:true})};
const KEYS={KeyN:()=>newChat(),KeyS:cur(id=>split(id,'right')),'+KeyS':cur(id=>split(id,'bottom')),KeyG:()=>grid(),Digit0:()=>reset(),Enter:cur(id=>maximise(id)),KeyM:cur(id=>minimise(id)),KeyW:cur(id=>closePane(id)),KeyL:()=>{closed=!closed;sideBar()},KeyH:()=>planList(),KeyK:()=>keysHelp(),KeyO:cur(id=>{const s=id.startsWith('c:')&&sess(P.get(id));if(s)chatMenu(s,P.get(id).h.querySelector('.ic')||P.get(id).h)})};
document.addEventListener('keydown',e=>{
  if($('app').hidden||$('dlg').open||$('tour').open||e.ctrlKey||e.metaKey||!e.altKey||e.isComposing)return;let f=KEYS[(e.shiftKey?'+':'')+e.code];
  const z=ARROW[e.code],n=/^Digit([1-9])$/.exec(e.code);if(z)f=e.shiftKey?cur(id=>{if(big)big=null;move(id,z);focusPane(id)}):cur(id=>focusPane(neighbour(id,z)));else if(n&&!e.shiftKey)f=()=>{const R=root?[...rects(root,...area()).out]:[];focusPane(R[n[1]-1]?.[0])};
  if(f){e.preventDefault();e.stopPropagation();f()}
},true);
function keysHelp(){
  const K=[['Alt+N',L('Yeni sohbet','New chat')],['Ctrl+F',L('Sohbetlerde ara','Search the chats')],[L('Alt+oklar','Alt+arrows'),L('Yandaki pencereye geç','Go to the next window on that side')],['Alt+1 … 9',L('O sıradaki pencereye geç','Go to that window by number')],[L('Alt+Shift+oklar','Alt+Shift+arrows'),L('Pencereyi taşı','Move the window')],['Alt+S / Alt+Shift+S',L('Sağa / aşağı böl','Split to the right / below')],['Alt+G',L('Dörde böl','Four windows')],['Alt+0',L('Düzeni sıfırla','Reset the layout')],['Alt+Enter',L('Tam boy yap ya da eski boyuna döndür','Maximise or restore')],['Alt+M',L('Küçült','Minimise')],['Alt+W',L('Pencereyi kapat','Close the window')],['Alt+L',L('Sol listeyi aç ya da kapat','Show or hide the list')],['Alt+H',L('Hatırlatıcılar ve görevler','Reminders and tasks')],['Alt+O',L('Sohbetin menüsü (listede sağ tık)','Menu of the chat (right-click in the list)')],['Enter / Ctrl+Enter',L('Claude çalışırken: sıraya ekle / şimdi gönder','While Claude works: queue / send now')],['↑ / ↓',L('Mesaj kutusunda eski mesajların','Your earlier messages, in the message box')],['Alt+K',L('Bu liste','This list')]];
  dialog(L('Klavye kısayolları','Keyboard shortcuts'),[el('dl',{className:'keys'},...K.flatMap(([k,t])=>[el('dt',{},el('kbd',{textContent:k.replace(/Alt/g,/^Mac/.test(navigator.platform)?'⌥':'Alt')})),el('dd',{textContent:t})]))],[],L('Kapat','Close'));
}

// ---- folders and links ----
function hub(h){
  const k=()=>JSON.stringify([H.folders,H.chats,H.pairs,H.waiting.map(w=>w.to),H.limit],(n,v)=>n==='seen'?undefined:v),was=k();H=h;if($('app').hidden)return;
  flow();if(was!==k()){prune();draw();for(const p of P.values())fresh(p)}else attention();
  for(const p of P.values())if(p.fid)feed(p);else if(p.sid)composer(p);
}
const WHY={terminal:['terminalde açık, kapanınca iletilecek','open in a terminal, sent once it is closed'],busy:['sohbet meşgul, sırada','the chat is busy, in line'],folder:['aynı klasördeki işin bitmesini bekliyor','waits for work in the same project folder'],others:['diğer cevapları bekliyor','waits for the other answers'],limit:['sınır nedeniyle durdu','stopped at the limit'],gone:['sohbet bulunamadı','the chat was not found']};
function flow(){
  const w=H.waiting.filter(x=>x.why!=='limit'),n=[...chats.values()].filter(c=>c.auto&&!c.over).length,out=[];
  for(const p of H.paused)out.push(el('p',{textContent:L(`${p.n} otomatik mesajdan sonra durdu. ${p.left} mesaj bekliyor.`,`Stopped after ${p.n} automatic messages. ${p.left} waiting.`)}),el('div',{className:'row'},B(L(`${H.limit} mesaj daha`,`${H.limit} more`),()=>api('more',{id:p.id}),{className:'main'}),B(L('Bitir','End it'),()=>api('drop',{id:p.id}))));
  for(const x of rings)out.push(el('div',{className:'ring'},el('p',{},el('b',{textContent:L('Hatırlatma: ','Reminder: ')}),x.text),el('div',{className:'row'},...(x.sid&&byId(x.sid)?[B(L('Sohbeti aç','Open the chat'),()=>openPane('c:'+x.sid,{beside:true}))]:[]),B(L('10 dakika sonra','In 10 minutes'),()=>{rings.splice(rings.indexOf(x),1);flow();api('plan',{do:'set',kind:'remind',text:x.text,at:Date.now()+6e5,sid:x.sid}).catch(e=>toast(say(e)))}),B(L('Tamam','OK'),()=>{rings.splice(rings.indexOf(x),1);flow()},{className:'main'}))));
  for(const x of plans.filter(x=>x.missed))out.push(el('p',{},el('b',{textContent:L('Kaçan görev: ','Missed task: ')}),x.text.slice(0,140)+` (${day(x.missed)})`),el('div',{className:'row'},B(L('Şimdi çalıştır','Run now'),()=>api('plan',{do:'run',id:x.id}).catch(e=>toast(say(e))),{className:'main'}),B(L('Atla','Skip'),()=>api('plan',{do:'skip',id:x.id}))));
  if(n||w.length)out.push(el('p',{textContent:[n?L(`${n} sohbet diğerleri için çalışıyor.`,`${n} working for other chats.`):'',...w.slice(0,3).map(x=>`${nameOf(x.from)} → ${nameOf(x.to)}${x.why?': '+L(...WHY[x.why]):''}`)].filter(Boolean).join('\n')}),el('div',{className:'row'},B(L('Hepsini durdur','Stop all'),()=>api('stopall').catch(e=>toast(say(e))),{className:'del'})));
  $('flow').hidden=!out.length;$('flow').replaceChildren(...out);
}
const tick=(t,v,f,d)=>{const c=el('input',{type:'checkbox',checked:v,onchange:()=>f(c.checked)});return el('label',{className:'opt'},c,el('span',{},t,d?el('div',{className:'small',textContent:d}):null))};
const REP=()=>[['done',L('İş bitince haber verir','Reports when work is done')],['asked',L('Yalnız sorulunca','Only when asked')],['never',L('Haber vermez','Does not report')]];
function member(s){
  const i=info(s.id),role=el('input',{className:'fld',value:i.role,maxLength:300,placeholder:L('Rolü (örnek: kaynakları tarar, özet çıkarır)','Its role (example: searches sources and sums them up)'),onchange:()=>link({do:'chat-set',sid:s.id,role:role.value})});role.setAttribute('aria-label',L('Rol: ','Role: ')+title(s));
  const rep=el('select',{className:'fld',onchange:()=>link({do:'chat-set',sid:s.id,report:rep.value})},...REP().map(([v,t])=>el('option',{value:v,textContent:t})));rep.value=i.report;rep.setAttribute('aria-label',L('Haber verme: ','Reporting: ')+title(s));
  const mo=modeSelect(i.mode,inherit(s.id),v=>link({do:'chat-set',sid:s.id,mode:v}),L('İzinler: ','Permissions: ')+title(s));
  return[role,rep,mo];
}
function folderPage(f){
  const m=[...S.values()].filter(s=>info(s.id).folder===f.id).sort((a,b)=>b.at-a.at);
  const col=el('input',{type:'color',className:'fcol',value:f.color,onchange:()=>link({do:'folder-set',id:f.id,color:col.value})});col.setAttribute('aria-label',L('Klasör rengi','Folder colour'));
  const lim=el('input',{type:'number',min:1,max:100,value:H.limit,className:'fld lim1',onchange:()=>link({do:'limit',n:lim.value})});
  return el('div',{className:'folder'},
    el('div',{className:'row'},B(L('Adını değiştir','Rename'),()=>input(L('Klasörün adı','Folder name'),f.name,name=>link({do:'folder-set',id:f.id,name}))),col,
      B(L('Klasörü kaldır','Remove folder'),()=>unfolder(f),{className:'del'})),
    el('div',{className:'set'},el('b',{textContent:L('Klasörün izni','Folder permission')}),modeSelect(f.mode,`${L('Genel ayar','General setting')}: ${modeName(set.start)}`,v=>link({do:'folder-set',id:f.id,mode:v}),L('Klasörün izni','Folder permission')),el('div',{className:'small',textContent:L('Klasördeki sohbetler bununla çalışır. Kendi izni seçilmiş sohbet kendi seçimini kullanır.','Chats in the folder work with this. A chat with its own choice keeps it.')})),
    el('div',{className:'two'},...['model','effort'].map(k=>set1(LBL(k),optSelect(k,f[k],`${L('Genel ayar','General setting')}: ${optName(k,set[k])||own0()}`,v=>link({do:'folder-set',id:f.id,[k]:v}))))),
    tick(L('Bu klasördeki sohbetler birbiriyle konuşabilsin','Chats in this folder can talk to each other'),f.talk,v=>link({do:'folder-set',id:f.id,talk:v})),
    tick(L('Aynı proje klasöründe aynı anda çalışabilsinler','They may work in the same project folder at the same time'),f.parallel,v=>link({do:'folder-set',id:f.id,parallel:v}),L('Araştırma gibi dosya değiştirmeyen işler için uygundur. Kapalıyken sırayla çalışırlar, birbirinin dosyasını ezmezler.','Fine for work that changes no files, such as research. When off, they take turns and do not overwrite each other\'s files.')),
    el('label',{className:'opt lim'},el('span',{textContent:L('Bir işte en fazla otomatik mesaj (bütün klasörler için)','Most automatic messages in one job (for all folders)')}),lim),
    el('h3',{textContent:L('Sohbetler','Chats')}),
    ...(m.length?m.map(s=>el('div',{className:'mem'},B(title(s),()=>openPane('c:'+s.id,{beside:true}),{className:'lnk'}),...member(s))):[el('p',{className:'small',textContent:L('Klasör boş. Listeden bir oturumu klasörün üstüne sürükle ya da oturuma sağ tıklayıp Klasöre taşı\'yı seç.','The folder is empty. Drag a session onto it in the list, or right-click a session and choose Move to folder.')})]),
    el('h3',{textContent:L('Yazışma akışı','Messages')}),el('div',{className:'feed'}));
}
function feed(p){
  const box=p.msgs.querySelector('.feed'),A=H.feed.filter(e=>[e.from,e.to].some(x=>x&&info(x).folder===p.fid)).slice(-80).reverse(),sig=A.length+':'+A[0]?.ts;if(!box||box.dataset.k===sig)return;box.dataset.k=sig;
  box.replaceChildren(...(A.length?A.map(e=>el('details',{className:'fe'},el('summary',{},el('b',{textContent:nameOf(e.from)}),e.kind==='note'?L(' not bıraktı: ',' left a note: '):e.kind==='error'?L(' çalıştırılamadı: ',' could not run: '):' → '+nameOf(e.to)+(e.kind==='reply'?L(' (cevap): ',' (answer): '):': '),e.kind==='error'?say(e.text):e.text.slice(0,140)+(e.text.length>140?'…':''),el('span',{className:'small',textContent:' '+day(e.ts)})),md(e.text))):[el('p',{className:'small',textContent:L('Henüz yazışma yok. Klasördeki bir sohbete iş ver; gerekince diğerlerine buradan ulaşır.','No messages yet. Give one of the chats a job; it contacts the others when it needs them.')})]));
}
function input(h,v,f,...more){
  const i=el('input',{id:'nm',value:v,maxLength:60});i.setAttribute('aria-label',h);const go=()=>{const x=i.value.trim();if(!x)return toast(L(...ERR.BADNAME));$('dlg').close();f(x)};
  i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};dialog(h,[i,...more],[B(L('Kaydet','Save'),go,{className:'main'})]);i.select();
}
function newFolder(ids){
  const m=modeSelect(null,`${L('Genel ayar','General setting')}: ${modeName(set.start)}`,()=>{},L('Bu klasör hangi izinle çalışsın?','Which permission should this folder use?'));
  const mo=['model','effort'].map(k=>[k,optSelect(k,null,`${L('Genel ayar','General setting')}: ${optName(k,set[k])||own0()}`,()=>{})]);
  input(L('Yeni klasör','New folder'),'',name=>link({do:'folder-new',name,ids,mode:m.value||null,...Object.fromEntries(mo.map(([k,e])=>[k,e.value||null])),color:COLORS[(H.folders.length+1)%COLORS.length][0]}).then(()=>{sel.clear();picking=false;draw()}),
    el('div',{className:'set nf'},el('b',{textContent:L('Bu klasör hangi izinle çalışsın?','Which permission should this folder use?')}),m,el('div',{className:'small',textContent:L('Sonra klasör sayfasından değiştirebilirsin.','You can change it later on the folder page.')})),el('div',{className:'two'},...mo.map(([k,e])=>set1(LBL(k),e))));
}
// A chat that does not exist yet: Claude Code creates its file with the first message.
function folderPick(start){
  const recent=[...new Set([...S.values()].sort((a,b)=>b.at-a.at).map(cwdOf).filter(c=>c&&!missing.has(c)))].slice(0,12);
  const path=el('input',{id:'cw',className:'fld',value:start||recent[0]||'',spellcheck:false,onkeydown(e){if(e.key==='Enter'){e.preventDefault();show(path.value)}}}),box=el('div',{className:'dirs'}),er=el('p',{className:'small',hidden:true});er.setAttribute('role','alert');path.setAttribute('aria-label',L('Proje klasörü','Project folder'));
  const last=el('select',{className:'fld',onchange(){if(last.value)show(last.value)}},el('option',{value:'',textContent:L('Son kullanılan klasörler','Recent folders')}),...recent.map(r=>el('option',{value:r,textContent:r})));last.setAttribute('aria-label',L('Son kullanılan klasörler','Recent folders'));
  const show=p=>api('dirs',{path:p},m=>{path.value=m.path;er.hidden=true;box.replaceChildren(...(m.up?[B('↑ '+L('Üst klasör','Parent folder'),()=>show(m.up))]:[]),...m.dirs.map(d=>B(d.name,()=>show(d.path))))}).then(()=>true,e=>{er.textContent=say(e);er.hidden=false;return false});
  show(path.value);return{path,ok:()=>show(path.value),els:[...(recent.length>1?[last]:[]),path,er,box]};
}
function newChat(into){
  const fp=folderPick(),fo=el('select',{className:'fld'},el('option',{value:'',textContent:L('Klasörsüz','No folder')}),...H.folders.map(f=>el('option',{value:f.id,textContent:f.name}))),pre=foldr(P.get(act)||{});fo.value=typeof into==='string'?into:pre?.id||'';fo.setAttribute('aria-label',L('Uygulamadaki klasör','Folder in the app'));
  const w1=el('span'),w2=el('div',{className:'two'}),fd=()=>H.folders.find(x=>x.id===fo.value),base=()=>{const f=fd();return f?.mode?`${L('Klasörün ayarı','Folder setting')}: ${modeName(f.mode)}`:`${L('Genel ayar','General setting')}: ${modeName(set.start)}`};let mo,op={};
  fo.onchange=()=>{mo=modeSelect(mo?.value,base(),()=>{});w1.replaceChildren(mo);for(const k of['model','effort'])op[k]=optSelect(k,op[k]?.value,baseOf(k,fd()),()=>{});w2.replaceChildren(...['model','effort'].map(k=>set1(LBL(k),op[k])))};fo.onchange();
  dialog(L('Yeni sohbet','New chat'),[set1(L('Claude hangi klasörde çalışsın?','Which folder should Claude work in?'),...fp.els),set1(L('Uygulamadaki klasör','Folder in the app'),fo),set1(L('İzinler','Permissions'),w1),w2],
    [B(L('Sohbeti aç','Open chat'),async()=>{
      if(!await fp.ok())return;const id=crypto.randomUUID(),key='new/'+id,o={mode:mo.value||null,model:op.model.value||null,effort:op.effort.value||null};$('dlg').close();
      S.set(key,{key,id,proj:'',sig:'',size:0,first:0,cwd:fp.path.value,msgs:[],name:'',n:0,at:Date.now(),f:'',tok:0,draft:true});
      if(fo.value)await link({do:'move',ids:[id],folder:fo.value});if(o.mode||o.model||o.effort)await link({do:'chat-set',sid:id,...o});
      openPane('c:'+id,{beside:true});draw();
    },{className:'main'})]);
  fp.path.focus();
}
// The project folder was moved or renamed: from now on the chats of that folder work in its new place. No file is moved.
function relocate(s){
  const old=cwdOf(s),more=[...S.values()].filter(x=>x.id!==s.id&&cwdOf(x)===old),up=old.replace(/[\\/][^\\/]*$/,''),fp=folderPick(missing.has(up)?'':up),all=el('input',{type:'checkbox',checked:true});
  dialog(L('Klasör şimdi nerede?','Where is the folder now?'),[el('p',{className:'small',textContent:old}),...fp.els,...(more.length?[el('label',{className:'opt nf'},all,L(`Bu klasördeki diğer ${more.length} sohbet için de geçerli olsun`,`Also for the other ${more.length} chats of this folder`))]:[])],
    [B(L('Bu klasörü kullan','Use this folder'),async()=>{if(!await fp.ok())return;$('dlg').close();await link({do:'cwd',ids:[s.id,...(all.checked?more:[]).map(x=>x.id)],cwd:fp.path.value});await rescan();for(const p of P.values())fresh(p);toast(L('Sohbet bundan sonra bu klasörde çalışacak.','From now on the chat works in this folder.'))},{className:'main'})]);
}
function moveTo(ids){
  const go=f=>{$('dlg').close();link({do:'move',ids,folder:f}).then(()=>{sel.clear();picking=false;draw()})};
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
  const change=CHANGES.test(m.tool),d=plan||change?null:i.command!=null?i.command:JSON.stringify(i,null,2);
  e.append(el('h3',{textContent:'Claude '+(plan?L('planını onayına sunuyor','asks you to approve its plan'):T?L(...T):L(`"${m.tool}" aracını kullanmak istiyor`,`wants to use the tool "${m.tool}"`))}),
    ...(i.description?[el('p',{className:'small',textContent:i.description})]:[]),...(plan?[md(String(i.plan||''))]:change?[el('p',{className:'path',textContent:i.file_path||i.notebook_path||''}),diff({name:m.tool,input:i})]:[pre(d)]),
    el('div',{className:'row'},B(L('İzin ver','Allow'),()=>done({allow:true}),{className:'main'}),...(m.edit?[B(L('Bu iş bitene kadar dosya düzenlemelerini sorma','Do not ask for file edits until this job ends'),()=>done({allow:true,grant:true}))]:[]),B(L('Reddet','Deny'),()=>done({allow:false}),{className:'del'})));
  return e;
}

// ---- dialogs ----
const dialog=(h,c,btns,no=L('Vazgeç','Cancel'))=>{const d=$('dlg');d.dataset.k='';hint();d.replaceChildren(el('h2',{textContent:h}),...c,el('div',{className:'row end'},B(no,()=>d.close()),...btns));if(!d.open)d.showModal()};
function rename(s){
  const i=el('input',{id:'nm',value:s.name,maxLength:120});i.setAttribute('aria-label',L('Yeni ad','New name'));
  const go=async()=>{const name=i.value.replace(/\s+/g,' ').trim();$('dlg').close();if(!name||name===s.name)return;
    try{await api('rename',{...ref(s),name});await scan();toast(L('Yeni ad kaydedildi.','New name saved.'))}catch(e){toast(say(e),8000)}};
  i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};
  dialog(L('Yeniden adlandır','Rename'),[i],[B(L('Kaydet','Save'),go,{className:'main'})]);i.select();
}
// Files that Claude made in this chat. None is ticked at first; the user picks the ones to delete.
function madeList(s,pick,on){
  const box=el('div',{}),go=B(L('Claude\'un bu sohbette oluşturduğu dosyaları göster','Show the files Claude made in this chat'),async()=>{
    box.replaceChildren(el('p',{className:'small',role:'status',textContent:L('Aranıyor…','Searching…')}));let r;
    try{await api('made',ref(s),m=>{if(m.t==='made')r=m})}catch(e){box.replaceChildren(go,el('p',{className:'small',textContent:say(e)}));return}
    const row=x=>{const i=Math.max(x.path.lastIndexOf('/'),x.path.lastIndexOf('\\')),c=el('input',{type:'checkbox',onchange(){c.checked?pick.set(x.path,x):pick.delete(x.path);on()}});
      const warn=[x.changed?L('sonradan değişmiş','changed since'):'',x.other?L('başka sohbette de kullanılmış','also used in another chat'):''].filter(Boolean).join(', ');
      return el('label',{className:'opt mf'},c,el('span',{},el('b',{textContent:x.path.slice(i+1)}),el('div',{className:'small',textContent:`${x.path.slice(0,i)||'/'} · ${day(x.mtime)} · ${mb(x.size)}`}),warn?el('div',{className:'warn',textContent:L('Dikkat: ','Careful: ')+warn}):null))};
    box.replaceChildren(...(r.files.length?[el('p',{className:'small',textContent:L('Silmek istediklerini işaretle. Komutların oluşturduğu dosyalar burada görünmez.','Tick the ones to delete. Files made by commands are not shown here.')}),el('div',{className:'pls mfs',tabIndex:-1},...r.files.map(row))]
      :[el('p',{className:'small',textContent:L('Bu sohbette oluşturulup hâlâ yerinde duran dosya yok.','No file made in this chat is still there.')})]));box.querySelector('input')?.focus();
  });
  box.append(go);return box;
}
function ask(A){
  const one=A.length===1,pick=new Map(),msgs=el('input',{type:'checkbox',id:'dmsg'}),what=L('Geri Dönüşüm Kutusu\'na taşı','Move to the Recycle Bin'),go=B(what,()=>{$('dlg').close();trash(A,{msgs:msgs.checked,files:[...pick.values()].map(x=>({path:x.path,mtime:x.mtime}))})},{className:'del'});
  dialog(one?L('Bu oturum silinsin mi?','Delete this session?'):L(`${A.length} oturum silinsin mi?`,`Delete ${A.length} sessions?`),
    [el('ul',{},...A.map(s=>el('li',{textContent:`${title(s)} (${day(s.at)}, ${mb(s.size)})`}))),el('p',{className:'small',textContent:L('Konuşma dosyası, ona ait klasör, dosya geçmişi ve oturuma yüklenen dosyalar Geri Dönüşüm Kutusu\'na gider; oradan geri alabilirsin.','The conversation file, its folder, its file history and the files uploaded to it go to the Recycle Bin, where you can restore them.')}),
      el('label',{className:'opt'},msgs,el('span',{},L('Yazdığım mesajları da sil','Also delete the messages I wrote'),el('div',{className:'small',textContent:L('Claude Code\'un ortak geçmişinden çıkar; terminalde yukarı ok tuşuyla da gelmez.','Takes them out of Claude Code\'s shared history; the up arrow in the terminal no longer brings them back.')}))),
      ...(one&&!A[0].draft?[madeList(A[0],pick,()=>{go.textContent=what+(pick.size?L(` (+${pick.size} dosya)`,` (+${pick.size} ${pick.size>1?'files':'file'})`):'')})]:[])],[go]);
}
async function trash(A,more={}){
  let ok=0;const er=[];
  for(const [i,s] of A.entries()){toast(`${L('Siliniyor','Deleting')}: ${i+1} / ${A.length}`,6e5);try{await api('trash',{...ref(s),...more});ok++;sel.delete(s.key);if(!sel.size)picking=false}catch(e){er.push(`${title(s)}: ${say(e)}`)}}
  await scan();if(picking&&!sel.size){picking=false;draw()}
  toast((ok?L(`${ok} oturum Geri Dönüşüm Kutusu'na taşındı. `,`Moved ${ok} ${ok>1?'sessions':'session'} to the Recycle Bin. `)+(more.files?.length?L(`Yanında ${more.files.length} dosya da gitti. `,`So did ${more.files.length} ${more.files.length>1?'files':'file'}. `):''):'')+(er.length?L('Silinemeyen: ','Not deleted: ')+er.join('; '):''),er.length?12000:5000);
}
const COLORS=[['#5f7688','Çelik','Steel'],['#2f6fd6','Mavi','Blue'],['#0f8a8a','Turkuaz','Teal'],['#4b8b3b','Yeşil','Green'],['#c98a12','Hardal','Mustard'],['#d2603a','Kiremit','Brick'],['#c2477f','Gül','Rose'],['#7a57c2','Mor','Purple']];
// Fonts that are already on this computer; nothing is downloaded. A font is there if it changes the width of a sample.
const FONTS=(()=>{const c=document.createElement('canvas').getContext('2d'),w=f=>{c.font='72px '+f;return c.measureText('mmMWlli0Oğş@').width},m=w('monospace'),t=w('serif');
  return['Segoe UI','Calibri','Arial','Verdana','Tahoma','Trebuchet MS','Georgia','Cambria','Times New Roman','Comic Sans MS','Cascadia Mono','Consolas','Helvetica Neue','Avenir Next','Menlo','Ubuntu','Cantarell','Noto Sans','DejaVu Sans'].filter(f=>w(`"${f}",monospace`)!==m&&w(`"${f}",serif`)!==t)})();
const look=()=>{R.dataset.theme=set.theme;R.style.setProperty('--c',set.color);R.style.setProperty('--fs',set.size+'px');R.style.setProperty('--ff',set.font?`"${set.font}",system-ui,sans-serif`:'inherit');R.style.setProperty('--rows',set.rows);R.setAttribute('spellcheck',set.spell!=='off')};
let sv;const save=()=>{look();clearTimeout(sv);sv=setTimeout(()=>api('settings',set).catch(e=>toast(L('Ayar kaydedilemedi: ','Could not save the setting: ')+say(e))),200)};
function prefs(){
  const seg=(k,o)=>el('div',{className:'row seg'},...o.map(([v,t])=>press(B(t,()=>{set[k]=v;save();if(k==='lang'){setLang();texts();draw();layout();for(const p of P.values())fresh(p);flow()}prefs()},{id:k+'-'+v}),set[k]===v)));
  const cus=el('input',{type:'color',id:'cus',value:set.color,oninput(){set.color=cus.value;save();for(const b of document.querySelectorAll('.sw'))press(b,false)}});cus.setAttribute('aria-label',L('Başka renk seç','Pick another colour'));
  const redo=()=>{save();draw();for(const p of P.values())fresh(p)},size=el('input',{type:'range',id:'size',min:12,max:24,step:1,value:set.size,oninput(){set.size=+size.value;px.textContent=set.size;save()}}),px=el('b',{className:'px',textContent:set.size});size.setAttribute('aria-label',L('Yazı boyutu','Text size'));
  const font=pick1([['',L('Uygulamanın yazı tipi','The app\'s own font')],...FONTS.map(f=>[f,f])],set.font,L('Yazı tipi','Font'));font.onchange=()=>{set.font=font.value;save()};
  const comp=pick1([...[1e5,2e5,3e5,4e5,6e5,8e5,1e6].map(n=>[n,kilo(n)+' token'+(n===4e5?L(' (varsayılan)',' (default)'):'')]),[0,own0()]],set.compact,L('Bağlam kaç token olunca özetlensin?','At how many tokens should the context be summed up?'));comp.onchange=()=>{set.compact=+comp.value;redo()};
  const ns=noteState(),can=mayNote(),want=set.perm==='on'||can,blocked=can?'':L('Bildirim izni kapalı, o yüzden uyarı yalnız bu pencerede görünür.','Notifications are not allowed, so the notice only appears in this window.');
  const perm=set1(L('Bildirim izni','Permission for notifications'),el('div',{className:'row seg'},press(B(L('Açık','On'),()=>allowNotes().then(()=>{if($('dlg').dataset.k==='prefs')prefs()}),{id:'perm-on'}),want),press(B(L('Kapalı','Off'),()=>{set.perm='off';save();prefs()},{id:'perm-off'}),!want),can?B(L('Dene','Try it'),()=>{try{new Notification(L('Oturum Yöneticisi','Session Manager'),{body:L('Bildirimler böyle görünür.','This is what notifications look like.'),icon:FAV.href,silent:true})}catch{}}):null),
    el('div',{className:'small',textContent:can?L('Başka bir programdayken de haber alırsın. Bir şey görmüyorsan Windows\'un bildirim ayarlarına ve Rahatsız Etme\'ye bak.','You are told while you use another program too. If you see nothing, look at the notification settings of your system.'):want&&ns==='denied'?L('Tarayıcı daha önce engellemiş. Uygulamayı kapatıp yeniden açınca izin verilmiş olacak.','The browser blocked them before. Close the app and open it again; then they are allowed.'):want?L('Tarayıcının sorusuna henüz cevap verilmedi.','The question of the browser has not been answered yet.'):L('Uyarılar yalnız bu pencerede görünür. Açarsan tarayıcı bir kez izin sorabilir; sorduğu adres bu uygulamanın kendisidir.','Notices only appear in this window. If you turn them on, the browser may ask once; the address it names is this app itself.')}));
  const two=(a,b)=>[tick(L('Ses çal','Play a sound'),set[a],v=>{set[a]=v;save();if(v)beep()}),tick(L('Bildirim göster','Show a notification'),set[b],v=>{set[b]=v;save();if(v&&set.perm!=='off'&&noteState()==='default')allowNotes()},blocked)];
  const f=document.activeElement?.id,y=$('dlg').dataset.k==='prefs'?$('dlg').scrollTop:0,h3=t=>el('h3',{textContent:t});
  dialog(L('Ayarlar','Settings'),[
    h3(L('Görünüm','Look')),set1(L('Tema','Theme'),seg('theme',[['system',L('Sistem','System')],['light',L('Açık','Light')],['dark',L('Koyu','Dark')]])),
    set1(L('Renk','Colour'),el('div',{className:'row'},...COLORS.map(([v,t,e])=>{const b=press(B('',()=>{set.color=v;save();prefs()},{className:'sw',id:'c-'+v.slice(1)}),set.color===v);b.dataset.tip=L(t,e);b.setAttribute('aria-label',L(t,e));b.style.background=v;return b}),cus)),
    set1(L('Uygulamanın simgesi','Icon of the app'),el('div',{className:'row'},el('img',{src:FAV.href,alt:'',className:'icn'}),B(L('Simgeyi değiştir','Change the icon'),iconPick))),
    set1(L('Sohbet yazısı','Text of the chats'),font,el('div',{className:'row nw'},el('span',{textContent:'A',style:'font-size:12px'}),size,el('span',{textContent:'A',style:'font-size:22px'}),px)),
    set1(L('Dil','Language'),seg('lang',[['auto',L('Otomatik','Automatic')],['tr','Türkçe'],['en','English']])),
    set1(L('Yazım denetimi','Spelling check'),seg('spell',[['auto',L('Uygulamanın dili','Language of the app')],['tr','Türkçe'],['en','English'],['both',L('İkisi birden','Both')],['off',L('Kapalı','Off')]]),el('div',{className:'small',textContent:L('Dil değişikliği, uygulamayı kapatıp yeniden açınca geçerli olur.','A change of language takes effect when you close the app and open it again.')})),
    set1(L('Mesaj kutusu en çok kaç satır büyüsün?','How many lines may the message box grow to?'),seg('rows',[3,5,8,12].map(n=>[n,String(n)]))),
    set1(L('Uygulama açılınca','When the app opens'),seg('open',[['last',L('Son pencereler','Last windows')],['home',L('Ana sayfa','Home')],['empty',L('Boş ekran','Empty screen')],['new',L('Yeni sohbet','New chat')]])),
    h3(L('Sohbetler','Chats')),el('div',{className:'set'},el('b',{textContent:L('Yeni sohbet nasıl başlasın?','How should a new chat start?')}),modeSelect(set.start,null,v=>{set.start=v;save();for(const p of P.values())fresh(p)},L('Yeni sohbet nasıl başlasın?','How should a new chat start?')),
      el('div',{className:'small',textContent:L('Kendi izni ya da klasör izni seçilmemiş bütün sohbetler bununla çalışır. Auto: Claude sıradan işleri sormadan yapar, riskli gördüğünü durdurur ya da sana sorar.','Every chat without a permission of its own or of its folder works with this. Auto: Claude does routine work without asking, and stops or asks you when something looks risky.')})),
    el('div',{className:'two'},...['model','effort'].map(k=>set1(LBL(k),optSelect(k,set[k],own0(),v=>{set[k]=v;redo()})))),
    set1(L('Bağlam kaç token olunca özetlensin?','At how many tokens should the context be summed up?'),comp,el('div',{className:'small',textContent:L('Sınıra gelince Claude Code eski konuşmayı kendiliğinden özetler (autocompact). Yüksek sınırda daha çok şey hatırlar ama her mesaj kotandan daha çok harcar. 200 binden büyük sınırlar yalnız bağlamı o kadar büyük modellerde işe yarar. Terminaldeki oturumları etkilemez.','At the limit Claude Code sums up the older conversation by itself (autocompact). With a high limit it remembers more, but every message uses more of your plan. Limits above 200k only matter for models with a context that large. It does not affect sessions in a terminal.')})),
    h3(L('Haber verme','Notices')),perm,set1(L('Claude izin isteyince','When Claude needs your permission'),...two('sound','notify')),set1(L('İş bitince','When the work is done'),...two('doneSound','doneNotify')),
    set1(L('Pencereyi kapatınca','When you close the window'),tick(L('Çalışan sohbet varsa sor','Ask if chats are still working'),set.leave,v=>{set.leave=v;save()},L('Sohbetler arka planda sürer. Küçük bir pencere devam mı etsin, dursun mu diye sorar.','The chats go on in the background. A small window asks whether to keep them working or stop them.'))),
    h3(L('Yardım','Help')),el('div',{className:'row'},B(L('Klavye kısayolları','Keyboard shortcuts'),keysHelp),B(L('Tanıtımı aç','Open the tour'),()=>{$('dlg').close();tour()}),B(L('Yenilikler','What\'s new'),()=>news(true))),
    set1(L('Bize ulaşın','Contact us'),el('div',{className:'small',textContent:L('Soru, hata ya da öneri için: ','For questions, problems or ideas: ')+BOOT.mail}),el('div',{className:'row'},B(L('E-posta yaz','Write an e-mail'),()=>api('mail').catch(e=>toast(say(e)))),B(L('Adresi kopyala','Copy the address'),()=>copy(BOOT.mail,L('Adres kopyalandı.','Address copied.'))))),
    about()],[],L('Kapat','Close'));
  $('dlg').dataset.k='prefs';if(f&&$(f))$(f).focus();$('dlg').scrollTop=y;
}

// ---- icon of the app ----
// Drawn here in every size, on a square of 256. The first one is the original.
const FAV=document.querySelector('link[rel=icon]'),ICONS={
  lines:['Satırlar','Lines',(c,m,d,a)=>{for(const [y,w,f] of[[49,136,d],[93,160,m],[137,96,a],[181,128,d]]){c.fillStyle=f;c.fillRect(48,y,w,22)}}],
  chat:['Konuşma balonu','Speech bubble',(c,m,d,a)=>{c.fillStyle=m;c.beginPath();c.roundRect(46,56,164,116,30);c.moveTo(80,160);c.lineTo(80,212);c.lineTo(134,166);c.fill();}],
  panes:['Pencereler','Windows',(c,m,d,a)=>{for(const [x,y,f] of[[50,50,m],[134,50,d],[50,134,d],[134,134,a]]){c.fillStyle=f;c.beginPath();c.roundRect(x,y,72,72,12);c.fill()}}],
  prompt:['Komut satırı','Command line',(c,m,d,a)=>{c.lineWidth=24;c.lineCap=c.lineJoin='round';c.strokeStyle=m;c.beginPath();c.moveTo(64,82);c.lineTo(112,128);c.lineTo(64,174);c.stroke();c.strokeStyle=a;c.beginPath();c.moveTo(134,176);c.lineTo(192,176);c.stroke()}],
  folder:['Klasör','Folder',(c,m,d,a)=>{c.fillStyle=d;c.beginPath();c.roundRect(46,62,84,60,14);c.fill();c.fillStyle=m;c.beginPath();c.roundRect(46,84,164,112,14);c.fill()}],
  star:['Yıldız','Star',(c,m)=>{c.fillStyle=c.strokeStyle=m;c.lineWidth=14;c.lineJoin='round';c.beginPath();for(let i=0;i<10;i++){const r=i%2?38:84,w=Math.PI*(i/5-.5);c.lineTo(128+r*Math.cos(w),134+r*Math.sin(w))}c.closePath();c.fill();c.stroke()}]};
const ICON0='#0b0c0d',ICONSIZES=[16,24,32,48,64,128,256];
// `k` is one of the drawings, or a picture of the user's own, which is shown whole.
function drawIcon(k,color,n){
  const v=el('canvas',{width:n,height:n}),c=v.getContext('2d');c.scale(n/256,n/256);c.imageSmoothingQuality='high';
  if(typeof k!=='string'){const w=k.naturalWidth||256,h=k.naturalHeight||256,z=256/Math.max(w,h);c.drawImage(k,(256-w*z)/2,(256-h*z)/2,w*z,h*z);return v}
  const [r,g,b]=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)),light=r*.299+g*.587+b*.114>150,m=light?'#0b0c0d':'#fff',plain=Math.max(r,g,b)-Math.min(r,g,b)<24;
  c.fillStyle=color;c.beginPath();c.roundRect(8,8,240,240,48);c.fill();ICONS[k][2](c,m,plain&&!light?'#d5dbe0':light?'#0b0c0db0':'#ffffffb8',plain?'#e8251a':m);return v;
}
function iconPick(){
  let k=set.icon,color=set.iconc,pic=null,dirty=false;const box=el('div',{className:'row icp'}),kinds=el('div',{className:'row'}),er=el('p',{className:'small'}),file=el('input',{type:'file',accept:'image/*',hidden:true});er.setAttribute('role','alert');
  const img=(n,s)=>{const i=el('img',{alt:'',src:k==='own'?pic?drawIcon(pic,'',256).toDataURL():FAV.href:drawIcon(k,color,n*2).toDataURL()});i.style.width=i.style.height=n+'px';return i};
  const ok=B(L('Uygula','Apply'),async()=>{
    ok.disabled=true;er.textContent=L('Uygulanıyor…','Applying…');let n=0;
    try{await api('icon',k==='lines'&&color===ICON0?{reset:true}:{pngs:Object.fromEntries(ICONSIZES.map(n=>[n,drawIcon(k==='own'?pic:k,color,n).toDataURL('image/png').split(',')[1]]))},m=>{n=m.n})}catch(e){er.textContent=say(e);ok.disabled=false;return}
    set.icon=k;set.iconc=color;save();$('dlg').close();toast(n?L('Simge değişti. Masaüstünde görünmesi birkaç saniye sürebilir.','The icon is changed. It can take a few seconds to show on the desktop.'):L('Pencerenin simgesi değişti ama masaüstünde uygulamanın kısayolu bulunamadı.','The icon of the window is changed, but no shortcut of the app was found on the desktop.'),7000);
  },{className:'main'});
  const cus=el('input',{type:'color',value:color,oninput(){choose(k,cus.value)}}),sw=[[ICON0,'Siyah','Black'],['#ffffff','Beyaz','White'],...COLORS].map(([v,t,e])=>{const b=B('',()=>{cus.value=v;choose(k,v)},{className:'sw'});b.dataset.v=v;b.dataset.tip=L(t,e);b.setAttribute('aria-label',L(t,e));b.style.background=v;return b});cus.id='cus';cus.setAttribute('aria-label',L('Başka renk seç','Pick another colour'));
  const own=B(L('Kendi resmini seç…','Choose your own picture…'),()=>file.click());
  const paint=()=>{
    box.replaceChildren(img(96),img(48),img(24));for(const b of kinds.children){press(b,b.dataset.k===k);b.replaceChildren(drawIcon(b.dataset.k,color,96))}for(const b of sw)press(b,k!=='own'&&b.dataset.v===color);press(own,k==='own');ok.disabled=!dirty;
  };
  // A colour belongs to the drawings, not to a picture.
  const choose=(a,c)=>{k=a==='own'&&c!==undefined?'lines':a;if(c)color=c;dirty=k!==set.icon||k==='own'||color!==set.iconc;er.textContent='';paint()};
  for(const [n,[t,e]] of Object.entries(ICONS)){const b=B('',()=>choose(n),{className:'ick'});b.dataset.k=n;b.dataset.tip=L(t,e);b.setAttribute('aria-label',L(t,e));kinds.append(b)}
  file.onchange=async()=>{const f=file.files[0];file.value='';if(!f)return;try{const i=new Image;i.src=await new Promise((y,n)=>{const r=new FileReader;r.onload=()=>y(r.result);r.onerror=n;r.readAsDataURL(f)});await i.decode();pic=i;choose('own')}catch{er.textContent=L('Bu dosya resim olarak açılamadı.','This file could not be opened as a picture.')}};
  dialog(L('Uygulamanın simgesi','Icon of the app'),[box,set1(L('Çizim','Drawing'),kinds),set1(L('Renk','Colour'),el('div',{className:'row'},...sw,cus)),el('div',{className:'set'},el('div',{className:'row'},own),el('div',{className:'small',textContent:L('Resim yalnız bu bilgisayarda kalır. Kare ve arka planı saydam bir resim en iyi görünür.','The picture stays on this computer. A square one with a transparent background looks best.')})),file,er],
    [B(L('Varsayılan','Default'),()=>{cus.value=ICON0;choose('lines',ICON0)}),ok]);paint();
}

// ---- update ----
let U={},upT;const git=()=>B(L('GitHub\'da aç','Open on GitHub'),()=>api('github').catch(e=>toast(say(e))));
const upLook=()=>set.upd&&!U.st&&api('update',{},m=>{U={...m,st:U.st};upDraw()}).catch(()=>{});
// One line for the note above the list and for the settings; `x` adds the button that hides the note.
function upRow(x){
  const go=t=>B(t,()=>api('upgrade').catch(e=>{U={...U,st:'fail',e:e.message};upDraw()}),{className:'main'}),s=t=>el('span',{className:'grow',textContent:t}),hide=x&&IB('close',L('Bu sürümü gösterme','Hide this version'),()=>{set.skip=U.latest||'';if(U.st==='fail')U.st='';save();upDraw()});
  if(U.st==='get')return[s(L('Yeni sürüm indiriliyor…','Downloading the new version…'))];
  if(U.st==='wait')return[s(L('Yeni sürüm hazır. Çalışan sohbetler bitince kurulacak.','The new version is ready. It is installed as soon as the working chats are done.')),B(L('Vazgeç','Cancel'),()=>api('upstop').catch(()=>{}))];
  if(U.st==='put')return[s(L('Kuruluyor…','Installing…'))];
  if(U.st==='new')return[s(L('Kuruldu. Uygulama yeniden başlıyor…','Installed. The app is starting again…'))];
  if(U.st==='lost')return[s(L('Yeni sürüm kuruldu. Pencereyi kapatıp uygulamayı simgesinden yeniden aç.','The new version is installed. Close the window and start the app again from its icon.'))];
  if(U.st==='fail')return[s(say(new Error(U.e))),go(L('Tekrar dene','Try again')),git(),hide];
  return[s(L('Yeni sürüm var: ','A new version is out: ')+U.latest),U.can?go(L('Şimdi güncelle','Update now')):git(),hide];
}
function upDraw(){
  const n=$('upn'),on=!!U.st||U.newer&&set.upd&&set.skip!==U.latest;n.hidden=!on;n.replaceChildren(...on?upRow(true).filter(Boolean):[]);
  const o=document.querySelector('.about .up');if(o&&(U.st||U.newer))o.replaceChildren(...upRow().filter(Boolean));
}
function upState(m){
  if(!m.st&&!U.st)return;U={...U,st:m.st,e:m.e};upDraw();clearTimeout(upT);if(m.st==='new')upT=setTimeout(()=>{U.st='lost';upDraw()},30000);
}
// The new version answers at the same address: load its page, and keep what was typed but not sent.
function reborn(v){
  for(const p of P.values())if(p.sid)p.txt.value?drafts.set(p.sid,p.txt.value):drafts.delete(p.sid);
  try{sessionStorage.setItem('oy-keep',JSON.stringify({v,texts:[...drafts],fresh:[...S.values()].filter(s=>s.draft).map(({id,key,cwd,name,proj,fork,at})=>({id,key,cwd,name,proj,fork,at}))}))}catch{}
  location.reload();
}
const kept=(()=>{try{const k=JSON.parse(sessionStorage.getItem('oy-keep'));sessionStorage.removeItem('oy-keep');return k}catch{}})();for(const [k,t] of kept?.texts||[])drafts.set(k,t);
function back(){
  if(!kept)return;for(const s of kept.fresh)if(!byId(s.id)){const o=s.fork&&byId(s.fork);S.set(s.key,{sig:'',mtime:0,size:0,first:0,msgs:[],n:0,f:'',...(o||{}),...s,size:0,draft:true});openPane('c:'+s.id,{beside:true})}
  draw();toast(L('Uygulama güncellendi: ','The app was updated: ')+BOOT.version,8000);
}

function about(){
  const out=el('div',{className:'small up'});out.setAttribute('role','status');
  const b=B(L('Güncellemeyi denetle','Check for updates'),async()=>{b.disabled=true;out.textContent=L('Bakılıyor…','Checking…');
    try{await api('update',{},m=>{U={...m,st:U.st};if(m.newer)upDraw();else out.replaceChildren(L('En güncel sürümü kullanıyorsun.','You have the latest version.'))})}catch(e){out.textContent=say(e)}b.disabled=false},{id:'upd'});if(U.newer||U.st)out.replaceChildren(...upRow());
  return el('div',{className:'set about'},el('b',{textContent:L('Hakkında','About')}),el('div',{className:'small',textContent:`${L('Oturum Yöneticisi','Session Manager')} ${BOOT.version} · ${L('MIT lisansı, açık kaynak','MIT licence, open source')} · ${L('Anthropic\'in resmi ürünü değildir','Not an official Anthropic product')}`}),
    el('div',{className:'row'},b),out,tick(L('Yeni sürüm çıkınca haber ver','Tell me when a new version is out'),set.upd,v=>{set.upd=v;if(v)set.skip='';save();upDraw();if(v)upLook()},L('Uygulama açılınca GitHub\'dan yalnız sürüm numarasına bakar. Sen basmadan hiçbir şey kurulmaz.','When the app opens, it only looks up the version number on GitHub. Nothing is installed until you press the button.')),
    el('details',{},el('summary',{textContent:L('Nasıl çalışır?','How does it work?')}),el('ul',{className:'small'},...[
      L('Claude Code\'un bu bilgisayara kaydettiği konuşmaları okur ve listeler. Hiçbirini başka bir yere yüklemez.','It reads and lists the conversations that Claude Code saved on this computer. It uploads none of them.'),
      L('Mesaj gönderdiğinde arka planda kendi Claude Code\'unu çalıştırır; hesabın ve planın aynen kullanılır.','When you send a message, it runs your own Claude Code in the background, with your account and plan.'),
      L('Açılınca GitHub\'dan yeni sürüm var mı diye bakar; bunu yukarıdan kapatabilirsin. Güncelleme yalnız sen basınca kurulur, bozuk çıkarsa eski sürüm kalır.','When it opens, it asks GitHub whether there is a new version; you can turn that off above. An update is installed only when you press the button, and if it is damaged the old version stays.'),
      L('Yalnız bu bilgisayardan erişilir. Pencereyi kapatınca çalışan sohbetler işini bitirir, sonra arka plan da kendini kapatır.','It can only be reached from this computer. When you close the window, working chats finish first; then the background part closes too.'),
      L('Hatırlatıcı ya da görev kurarsan, işletim sisteminin zamanlayıcısına yalnız bir sonraki saat yazılır. Metinler uygulamanın kendi klasöründe kalır.','If you set a reminder or a task, only the next time is written to the system\'s scheduler. The texts stay in the app\'s own folder.'),
      L('Klasörler ve bağlantılar uygulamanın kendi ayarlarında durur. Dosyalarının yeri değişmez.','Folders and links are kept in the app\'s own settings. Your files stay where they are.')].map(t=>el('li',{textContent:t})))));
}

// ---- tour ----
// Shown at the start until it is finished or turned off; "Skip" only closes it until the app is opened again.
const TOUR=()=>[
  [null,L('Hoş geldin','Welcome'),L('Bütün Claude Code oturumların bu pencerede. Bir dakikalık turla nerede ne olduğuna bakalım.','All your Claude Code sessions are in this window. Let\'s take a minute to see what is where.')],
  [['list'],L('Oturumların','Your sessions'),L('Tıkladığın oturum sağda açılır; okur ve kaldığın yerden yazarsın. Sağ tıklayınca ad, renk, emoji, sabitleme, erteleme ve silme çıkar.','Click a session to open it on the right, read it and go on writing. Right-click it for its name, colour, emoji, pinning, snoozing and deleting.')],
  [['list'],L('Seni bekleyenler','Waiting for you'),L('İzin isteyen sohbet turuncu yanar ve en üste çıkar. Yazan, terminalde açık olan, sırada bekleyen ve okunmamış cevabı olan sohbetlerin de kendi rengi ve etiketi vardır.','A chat that needs your permission lights up in orange and moves to the top. Chats that are replying, open in a terminal, in line or unread have their own colour and label too.')],
  [['q','tabs','sort'],L('Ara ve süz','Search and filter'),L('Başlıklarda ve konuşmaların içinde ara, listeyi süz ve sırala.','Search the titles and the conversations, filter the list and sort it.')],
  [['newc','newf'],L('Yeni sohbet ve klasör','New chat and folder'),L('İstediğin proje klasöründe yeni sohbet başlat. Oturumları bir klasörde toplarsan sohbetler birbirinden iş isteyebilir ve birbirine not bırakabilir.','Start a new chat in any project folder. Put sessions into one folder, and those chats can ask each other for work and leave each other notes.')],
  [['work'],L('Yan yana pencereler','Windows side by side'),L('Listeden bir oturumu tutup buraya, bir pencerenin kenarına sürükle: yan yana açılırlar. Pencereleri başlığından taşı, aradaki çizgiden boyutlandır.','Drag a session from the list to the edge of a window here to open them side by side. Move windows by their titles and resize them with the line between them.')],
  [['pl'],L('Hatırlatıcılar ve görevler','Reminders and tasks'),L('Bir saatte hatırlatma kur ya da Claude\'a zamanı gelince yapacağı bir iş ver. Uygulama kapalıyken de çalışır.','Set a reminder, or give Claude something to do at a set time. It works while the app is closed too.')],
  [['cfg'],L('Ayarlar','Settings'),L('Tema, yazı, simge, model, izinler, bildirimler ve güncelleme burada. Bu tanıtımı da buradaki Yardım bölümünden yeniden açabilirsin.','Theme, text, icon, model, permissions, notifications and updates are here. You can also open this tour again from the Help section.')],
  [['home'],L('Hazırsın','You are ready'),L('Buraya basınca ana sayfa açılır. Kısa notlar ve yalnız terminalde yapılabilenler orada yazar.','This opens the home page. It has short notes and what only the terminal can do.')]];
function tour(){
  const d=$('tour'),A=TOUR(),was=closed;if(d.open)return;let i=0;if(closed){closed=false;sideBar()}hint();
  const h=el('h2',{id:'tour-h'}),p=el('p'),n=el('span',{className:'small'}),spot=el('div',{className:'spot'}),say1=el('div',{},h,p);say1.setAttribute('aria-live','polite');
  const end=(off,t)=>{if(off&&set.tour){set.tour=false;save()}try{sessionStorage.setItem('oy-tour','1')}catch{}d.close();if(t)toast(t,7000)};
  const skip=()=>end(false,set.tour?L('Tanıtım bir sonraki açılışta yine gelir.','The tour comes back the next time you open the app.'):''),to=k=>{i=Math.max(0,k);if(i>=A.length)return end(true);show()};
  const never=set.tour?B(L('Bir daha gösterme','Don\'t show again'),()=>end(true,L('Tanıtımı Ayarlar\'daki Yardım bölümünden açabilirsin.','You can open the tour from the Help section of the settings.')),{className:'lt'}):null;
  const sk=B(L('Atla','Skip'),skip),bk=B(L('Geri','Back'),()=>{to(i-1);if(!i)nx.focus()}),nx=B('',()=>to(i+1),{className:'main'}),card=el('div',{className:'card'},say1,el('div',{className:'row between'},n,el('div',{className:'row'},sk,bk,nx)),never);
  // Around the part that is explained, and the text beside it where there is room.
  const place=()=>{
    const R4=(A[i][0]||[]).map(k=>$(k)).filter(e=>e.checkVisibility()).map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height),W=innerWidth,H=innerHeight,w=card.offsetWidth,g=card.offsetHeight,at=(e,x,y)=>{e.style.left=x+'px';e.style.top=y+'px'},fit=(v,m)=>Math.max(12,Math.min(v,m-12));
    spot.classList.toggle('none',!R4.length);if(!R4.length){at(spot,W/2,H/2);spot.style.width=spot.style.height='0';return at(card,fit((W-w)/2,W-w),fit((H-g)/2,H-g))}
    const l=Math.max(3,Math.min(...R4.map(r=>r.left))-5),t=Math.max(3,Math.min(...R4.map(r=>r.top))-5),r=Math.min(W-3,Math.max(...R4.map(r=>r.right))+5),b=Math.min(H-3,Math.max(...R4.map(r=>r.bottom))+5);
    at(spot,l,t);spot.style.width=r-l+'px';spot.style.height=b-t+'px';
    if(r+16+w<=W-12)at(card,r+16,fit(t,H-g));else if(l-16-w>=12)at(card,l-16-w,fit(t,H-g));else if(b+16+g<=H-12)at(card,fit(l,W-w),b+16);else if(t-16-g>=12)at(card,fit(l,W-w),t-16-g);else at(card,fit((l+r-w)/2,W-w),fit((t+b-g)/2,H-g));
  };
  const show=()=>{h.textContent=A[i][1];p.textContent=A[i][2];n.textContent=`${i+1} / ${A.length}`;bk.hidden=!i;sk.hidden=i===A.length-1;nx.textContent=i===A.length-1?L('Bitir','Finish'):L('İleri','Next');place()};
  d.replaceChildren(spot,card);d.oncancel=e=>{e.preventDefault();skip()};d.onkeydown=e=>{const k={ArrowRight:1,ArrowLeft:-1}[e.key];if(k&&i+k<A.length){e.preventDefault();to(i+k);nx.focus()}};
  d.onclose=()=>{removeEventListener('resize',place);d.replaceChildren();if(was&&!closed){closed=true;sideBar()}};
  addEventListener('resize',place);d.showModal();show();nx.focus();
}
function firstTour(){
  let seen;try{seen=sessionStorage.getItem('oy-tour')}catch{}if(!set.tour||seen)return;
  if($('dlg').open)$('dlg').addEventListener('close',()=>setTimeout(firstTour),{once:true});else tour();
}

// ---- what is new ----
// Shown once after an update. The newest version comes first.
const NEWS=()=>[
  ['1.7.0',[L('Claude çalışırken de yazabilirsin. Enter mesajı sıraya ekler, Ctrl+Enter işi kesmeden hemen iletir. Bekleyen mesajı geri alabilir ya da silebilirsin.','You can write while Claude works. Enter queues the message, Ctrl+Enter sends it at once without stopping the work. A waiting message can be taken back or deleted.'),
    L('Dosya, resim ve klasörleri sohbete sürükle, yapıştır ya da ataş düğmesiyle ekle. Yolları mesaja yazılır, resimleri Claude doğrudan görür.','Drag files, pictures and folders onto a chat, paste them, or use the paperclip. Their paths go into the message, and Claude sees pictures directly.'),
    L('Mesaj kutusunda yukarı ok, bu sohbette eskiden yazdıklarını getirir.','In the message box, the up arrow brings back what you wrote in this chat before.'),
    L('Mesaj kutusu yazdıkça büyür. En çok kaç satır olacağını Ayarlar\'dan seçersin.','The message box grows as you type. Choose its largest size in the settings.'),
    L('Yazım denetiminin dili seçilebilir: Türkçe, İngilizce ya da ikisi birden. Yanlış kelimenin arkası artık kırmızı olmaz, yalnız altı çizilir.','Choose the language of the spelling check: Turkish, English or both. A misspelt word is only underlined, no longer painted red.'),
    L('Bildirim izni artık açıkça sorulur ve Ayarlar\'dan yönetilir.','The permission for notifications is asked for clearly, and managed in the settings.')]],
  ['1.6.0',[L('Bir sohbeti silerken yazdığın mesajları ve Claude\'un o sohbette oluşturduğu dosyaları da silebilirsin.','When you delete a chat, you can also delete the messages you wrote and the files Claude made in it.')]],
  ['1.5.0',[L('Uygulamanın simgesini değiştirebilirsin: hazır çizimler, renkler ya da kendi resmin.','You can change the icon of the app: drawings, colours or a picture of your own.')]]];
const after=(a,b)=>{const A=a.split('.').map(Number),B2=b.split('.').map(Number);for(let i=0;i<3;i++)if(A[i]!==B2[i])return A[i]>B2[i];return false};
function news(all){
  const A=NEWS(),seen=set.seen,fresh1=all?A.slice(0,1):A.filter(([v],i)=>seen?after(v,seen):!i),old=A.filter(x=>!fresh1.includes(x)),ul=a=>el('ul',{},...a.map(t=>el('li',{textContent:t})));if(!fresh1.length)return;
  dialog(L('Yenilikler','What\'s new'),[...fresh1.flatMap(([v,a])=>[el('h3',{textContent:L('Sürüm ','Version ')+v}),ul(a)]),...(old.length?[el('details',{},el('summary',{textContent:L('Önceki sürümler','Earlier versions')}),...old.flatMap(([v,a])=>[el('b',{textContent:v}),ul(a)]))]:[])],[],L('Tamam','OK'));$('dlg').dataset.k='news';
}
function firstNews(){
  if(set.seen===BOOT.version)return;let s;try{s=sessionStorage.getItem('oy-news')}catch{}if(s)return;
  if($('dlg').open||$('tour').open)return $($('dlg').open?'dlg':'tour').addEventListener('close',()=>setTimeout(firstNews),{once:true});
  if(BOOT.had)news();set.seen=BOOT.version;save(); // on a new computer nothing is "new": the tour is enough
}

// ---- start ----
function texts(){
  $('st').textContent=L('Oturum Yöneticisi','Session Manager');
  $('home').textContent=L('Oturumlar','Sessions');$('home').dataset.tip=L('Ana sayfa','Home');look();$('newc').textContent=L('Yeni sohbet','New chat');$('bno').textContent=L('Vazgeç','Cancel');$('alltxt').textContent=L('Hepsini seç','Select all');for(const [id,n,t] of [['fold','fold',L('Listeyi daralt','Hide the list')],['ref','refresh',L('Yenile','Refresh')],['cfg','gear',L('Ayarlar','Settings')],['pl','plan',L('Hatırlatıcılar ve görevler','Reminders and tasks')]]){$(id).replaceChildren(icon(n));$(id).dataset.tip=t;$(id).setAttribute('aria-label',t)}$('sgut').setAttribute('aria-label',L('Liste genişliği','List width'));sideBar();$('go').textContent=L('Tekrar dene','Try again');$('bdel').textContent=L('Sil','Delete');$('bmove').textContent=L('Klasöre taşı','Move to folder');$('newf').textContent=L('Yeni klasör','New folder');
  $('q').placeholder=L('Başlıkta ve konuşmalarda ara','Search titles and conversations');$('q').setAttribute('aria-label',$('q').placeholder);
  const opt=(id,o,v)=>{$(id).replaceChildren(...o.map(([k,t])=>el('option',{value:k,textContent:t})));$(id).value=v};
  opt('sort',[['last',L('Son kullanılan önce','Last used first')],['old',L('En eski önce','Oldest first')],['size',L('En çok yer kaplayan','Largest first')],['tok',L('Bağlamı en dolu','Fullest context')],['n',L('En uzun konuşma','Longest conversation')],['title',L('Ada göre','By name')]],$('sort').value||'last');$('sort').setAttribute('aria-label',L('Sıralama','Sort'));
}
texts();
$('go').onclick=$('ref').onclick=scan;$('cfg').onclick=prefs;$('pl').onclick=planList;
$('home').onclick=()=>openPane('home');$('newc').onclick=()=>newChat();
$('fold').onclick=()=>{closed=true;sideBar();$('unfold').focus()};
{const g=$('sgut'),to=w=>{side=Math.round(Math.min(640,innerWidth-340,Math.max(250,w)));$('side').style.width=side+'px';g.setAttribute('aria-valuenow',side);keep()};
g.onpointerdown=e=>{e.preventDefault();g.setPointerCapture(e.pointerId);g.onpointermove=m=>to(m.clientX);g.onpointerup=g.onpointercancel=()=>g.onpointermove=null};g.onkeydown=e=>{const d={ArrowLeft:-20,ArrowRight:20}[e.key];if(d){e.preventDefault();to(side+d)}}}
$('newf').onclick=()=>newFolder([]);$('bmove').onclick=()=>moveTo([...sel].map(k=>S.get(k)?.id).filter(Boolean));$('bno').onclick=()=>{sel.clear();picking=false;draw()};
addEventListener('resize',keep);addEventListener('focus',()=>{if(act)activate(act)});
let qt;$('q').oninput=()=>{clearTimeout(qt);qt=setTimeout(()=>{draw();for(const p of P.values())if(p.sid&&(p.id===act||p.hits)){p.only=true;read(p)}mark()},150)};
$('sort').onchange=draw;
$('all').onchange=e=>{for(const s of list)if(!locked(s))e.target.checked?sel.add(s.key):sel.delete(s.key);draw()};
$('bdel').onclick=()=>ask([...sel].map(k=>S.get(k)).filter(Boolean));
document.addEventListener('keydown',e=>{if(e.key==='f'&&(e.ctrlKey||e.metaKey)&&!$('app').hidden&&!$('dlg').open&&!$('tour').open){e.preventDefault();if(closed){closed=false;sideBar()}$('q').focus();$('q').select()}});
events();
scan().then(()=>{flow();back();upLook();firstNews();firstTour();setInterval(upLook,12*36e5)});
}
